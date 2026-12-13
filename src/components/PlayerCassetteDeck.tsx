import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Track } from '../types';
import { cassetteAudio } from '../utils/cassetteAudio';
import {
  DeckPhase,
  getDeckPhasePresentation,
} from '../utils/cassetteDeckLogic';
import {
  applyRubberBand,
  computeDragTransform,
  evaluateMagneticZone,
  MagneticZoneFeedback,
  resolveCassetteGesture,
  Spring2DState,
  stepSpring2D,
} from '../utils/cassettePhysics';
import { triggerHaptic } from '../utils/nativeBridge';
import { StoryArtwork } from './StoryArtwork';

interface PlayerCassetteDeckProps {
  track: Track;
  isPlaying: boolean;
  deckPhase: DeckPhase;
  deckSfxEnabled: boolean;
  onEject: () => void;
  onInsert: () => void;
  onSwapPrev: () => void;
  onSwapNext: () => void;
  onToggleDeckSfx: () => void;
}

const SPOKE_ANGLES = [0, 60, 120, 180, 240, 300] as const;
const WINDOW_ANGLES = [0, 120, 240] as const;

const DeckMiniReel: React.FC<{ spinning: boolean; offsetDeg?: number }> = ({
  spinning,
  offsetDeg = 0,
}) => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
    <circle
      cx="12"
      cy="12"
      r="10.2"
      fill="#2d2622"
      className="dark:fill-[#191513]"
    />
    <g
      className="cassette-reel-rotor"
      style={
        {
          animationDuration: '3.6s',
          animationPlayState: spinning ? 'running' : 'paused',
        } as React.CSSProperties
      }
    >
      <g transform={`rotate(${offsetDeg} 12 12)`}>
        <circle
          cx="12"
          cy="12"
          r="6.4"
          fill="#f7fbf9"
          stroke="#b8cac2"
          strokeWidth="0.8"
          className="dark:fill-[#2c3a35] dark:stroke-[#4a6259]"
        />
        {WINDOW_ANGLES.map((deg) => (
          <path
            key={deg}
            d="M10.9 6.9 A4.8 4.8 0 0 1 13.1 6.9 L12.7 9.1 A2.7 2.7 0 0 0 11.3 9.1 Z"
            fill="#5e726b"
            opacity="0.58"
            transform={`rotate(${deg} 12 12)`}
          />
        ))}
        {SPOKE_ANGLES.map((deg) => (
          <rect
            key={deg}
            x="11.45"
            y="8.2"
            width="1.1"
            height="1.9"
            rx="0.45"
            fill="#287a64"
            className="dark:fill-[#53a88e]"
            transform={`rotate(${deg} 12 12)`}
          />
        ))}
        <circle cx="12" cy="12" r="1.45" fill="#d95b38" />
      </g>
    </g>
  </svg>
);

const ChassisDriveSpindle: React.FC<{ active: boolean }> = ({ active }) => (
  <div className="w-11 h-11 rounded-full bg-gradient-to-b from-[#2f3d38] to-[#1a2320] border border-white/10 shadow-inner flex items-center justify-center relative">
    <div
      className={`w-6 h-6 rounded-full bg-gradient-to-br from-[#d9e4df] to-[#8ea19a] border border-white/40 flex items-center justify-center transition-transform duration-300 ${
        active ? 'scale-110 ring-2 ring-[#53a88e]/60' : ''
      }`}
    >
      <div className="w-2.5 h-2.5 rounded-full bg-[#24302c]" />
    </div>
    <span className="w-1.5 h-1.5 rounded-full bg-[#e6b36a] absolute top-1.5 left-1/2 -translate-x-1/2 opacity-80" />
    <span className="w-1.5 h-1.5 rounded-full bg-[#e6b36a] absolute bottom-1.5 left-1/2 -translate-x-1/2 opacity-80" />
  </div>
);

export const PlayerCassetteDeck: React.FC<PlayerCassetteDeckProps> = ({
  track,
  isPlaying,
  deckPhase,
  deckSfxEnabled,
  onEject,
  onInsert,
  onSwapPrev,
  onSwapNext,
  onToggleDeckSfx,
}) => {
  const presentation = getDeckPhasePresentation(deckPhase, isPlaying);

  const dragLayerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const prevDeckPhaseRef = useRef<DeckPhase>(deckPhase);

  const physicsRef = useRef<Spring2DState>({ x: 0, y: 0, vx: 0, vy: 0 });
  const pointerRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    maxDist: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    maxDist: 0,
  });

  const [isDragging, setIsDragging] = useState(false);
  const [isSpringing, setIsSpringing] = useState(false);
  const [magneticZone, setMagneticZone] = useState<MagneticZoneFeedback | null>(
    null
  );
  const [magneticPulseKey, setMagneticPulseKey] = useState(0);
  const [magneticPulseActive, setMagneticPulseActive] = useState(false);

  const triggerMagneticPulse = useCallback((withClick = false) => {
    setMagneticPulseKey((k) => k + 1);
    setMagneticPulseActive(true);
    if (withClick) {
      cassetteAudio.playButtonClick();
      void triggerHaptic('light');
    }
    if (pulseTimerRef.current) {
      window.clearTimeout(pulseTimerRef.current);
    }
    pulseTimerRef.current = window.setTimeout(() => {
      setMagneticPulseActive(false);
    }, 500);
  }, []);

  const applyVisualTransform = useCallback((draggingNow: boolean) => {
    const el = dragLayerRef.current;
    if (!el) return;
    const { x, y, vx, vy } = physicsRef.current;
    if (!draggingNow && x === 0 && y === 0 && vx === 0 && vy === 0) {
      el.style.transform = '';
      el.style.filter = '';
      return;
    }
    const visual = computeDragTransform({
      x,
      y,
      vx,
      vy,
      isDragging: draggingNow,
    });
    el.style.transform = `translate3d(${visual.tx}px, ${visual.ty}px, ${visual.tz}px) rotateX(${visual.rotateX}deg) rotateY(${visual.rotateY}deg) rotateZ(${visual.rotateZ}deg) scale(${visual.scale})`;
    const shadowBlur = Math.round(14 + visual.shadowElevation * 22);
    const shadowY = Math.round(8 + visual.shadowElevation * 16);
    const shadowAlpha = (0.24 + visual.shadowElevation * 0.28).toFixed(2);
    el.style.filter = `drop-shadow(0 ${shadowY}px ${shadowBlur}px rgba(10, 28, 22, ${shadowAlpha}))`;
  }, []);

  const stopSpringLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastFrameTimeRef.current = null;
  }, []);

  const startSpringBack = useCallback(
    (playDockFeedback: boolean) => {
      stopSpringLoop();
      setIsSpringing(true);
      let dockFeedbackFired = false;

      const tick = (now: number) => {
        if (lastFrameTimeRef.current === null) {
          lastFrameTimeRef.current = now;
        }
        const dtSec = (now - lastFrameTimeRef.current) / 1000;
        lastFrameTimeRef.current = now;

        const next = stepSpring2D(physicsRef.current, 0, 0, dtSec);
        physicsRef.current = next.state;
        applyVisualTransform(false);

        if (
          playDockFeedback &&
          !dockFeedbackFired &&
          Math.hypot(next.state.x, next.state.y) < 10
        ) {
          dockFeedbackFired = true;
          triggerMagneticPulse(true);
        }

        if (next.settled) {
          physicsRef.current = { x: 0, y: 0, vx: 0, vy: 0 };
          applyVisualTransform(false);
          setIsSpringing(false);
          stopSpringLoop();
          return;
        }

        rafRef.current = window.requestAnimationFrame(tick);
      };

      rafRef.current = window.requestAnimationFrame(tick);
    },
    [applyVisualTransform, stopSpringLoop, triggerMagneticPulse]
  );

  // Trigger magnetic lock pulse whenever cartridge completes mechanical insertion
  useEffect(() => {
    if (prevDeckPhaseRef.current === 'inserting' && deckPhase === 'loaded') {
      triggerMagneticPulse(false);
    }
    prevDeckPhaseRef.current = deckPhase;
  }, [deckPhase, triggerMagneticPulse]);

  // Reset physics safely if mechanical animation starts
  useEffect(() => {
    if (deckPhase === 'ejecting' || deckPhase === 'inserting') {
      pointerRef.current.active = false;
      setIsDragging(false);
      setIsSpringing(false);
      setMagneticZone(null);
      stopSpringLoop();
      physicsRef.current = { x: 0, y: 0, vx: 0, vy: 0 };
      applyVisualTransform(false);
    }
  }, [deckPhase, stopSpringLoop, applyVisualTransform]);

  useEffect(() => {
    return () => {
      stopSpringLoop();
      if (pulseTimerRef.current) {
        window.clearTimeout(pulseTimerRef.current);
      }
    };
  }, [stopSpringLoop]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (presentation.isBusy) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    // Allow bay action buttons beneath ejected cartridge to be clicked normally
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest('[data-bay-control="true"]')) return;

    stopSpringLoop();
    setIsSpringing(false);
    const now = performance.now();
    pointerRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: now,
      maxDist: 0,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = pointerRef.current;
    if (!p.active || p.pointerId !== e.pointerId) return;

    const rawDx = e.clientX - p.startX;
    const rawDy = e.clientY - p.startY;
    const dist = Math.hypot(rawDx, rawDy);
    if (dist > p.maxDist) {
      p.maxDist = dist;
    }

    // Wait for small 5px slop before lifting cartridge so taps stay crisp
    if (!isDragging && dist < 5) return;
    if (!isDragging) {
      setIsDragging(true);
    }

    const now = performance.now();
    const dtSec = Math.max(0.008, (now - p.lastTime) / 1000);
    const instVx = (e.clientX - p.lastX) / dtSec;
    const instVy = (e.clientY - p.lastY) / dtSec;
    p.lastX = e.clientX;
    p.lastY = e.clientY;
    p.lastTime = now;

    const dampedX = applyRubberBand(rawDx, 118);
    const dampedY = applyRubberBand(rawDy, 108);

    physicsRef.current = {
      x: dampedX,
      y: dampedY,
      vx: physicsRef.current.vx * 0.45 + instVx * 0.55,
      vy: physicsRef.current.vy * 0.45 + instVy * 0.55,
    };
    applyVisualTransform(true);

    const nextZone = evaluateMagneticZone({
      dx: dampedX,
      dy: dampedY,
      deckPhase,
    });
    setMagneticZone((prev) =>
      prev &&
      prev.zone === nextZone.zone &&
      prev.label === nextZone.label &&
      Math.abs(prev.pullStrength - nextZone.pullStrength) < 0.08
        ? prev
        : nextZone
    );
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = pointerRef.current;
    if (!p.active || p.pointerId !== e.pointerId) return;

    p.active = false;
    p.pointerId = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}

    const wasDragging = p.maxDist >= 5;
    setIsDragging(false);
    setMagneticZone(null);

    if (!wasDragging) {
      // Gentle tap on ejected cartridge pushes it back into the bay
      if (deckPhase === 'ejected') {
        onInsert();
      }
      return;
    }

    const now = performance.now();
    const staleMs = now - p.lastTime;
    const vx = staleMs > 95 ? 0 : physicsRef.current.vx;
    const vy = staleMs > 95 ? 0 : physicsRef.current.vy;
    const { x, y } = physicsRef.current;

    const action = resolveCassetteGesture({
      dx: x,
      dy: y,
      vx,
      vy,
      deckPhase,
    });

    if (action === 'eject') {
      physicsRef.current = { x: 0, y: 0, vx: 0, vy: 0 };
      applyVisualTransform(false);
      onEject();
      return;
    }

    if (action === 'insert') {
      physicsRef.current = { x: 0, y: 0, vx: 0, vy: 0 };
      applyVisualTransform(false);
      triggerMagneticPulse(false);
      onInsert();
      return;
    }

    if (action === 'swap-next') {
      startSpringBack(false);
      onSwapNext();
      return;
    }

    if (action === 'swap-prev') {
      startSpringBack(false);
      onSwapPrev();
      return;
    }

    // Smooth inertial spring snap back into magnetic docking origin
    physicsRef.current = { x, y, vx: vx * 0.42, vy: vy * 0.42 };
    startSpringBack(p.maxDist >= 16);
  };

  const handleEjectOrInsertClick = () => {
    if (presentation.isBusy) return;
    if (deckPhase === 'ejected') {
      onInsert();
    } else {
      onEject();
    }
  };

  return (
    <div
      data-testid="player-cassette-deck"
      data-deck-phase={deckPhase}
      data-reels-spinning={presentation.reelsSpinning ? 'true' : 'false'}
      data-dragging={isDragging ? 'true' : 'false'}
      data-magnetic-zone={magneticZone?.zone ?? 'idle'}
      data-magnetic-pulse={magneticPulseActive ? 'true' : 'false'}
      className="surface-3d rounded-[28px] p-4 space-y-3.5 transition-colors duration-300"
    >
      {/* Top Hardware Deck Strip: Status + Dual Magnetic Reels + Eject & SFX Keys */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-bold">
            <span
              className={`truncate whitespace-nowrap ${
                deckPhase === 'ejected' || deckPhase === 'ejecting'
                  ? 'text-primary'
                  : 'text-secondary'
              }`}
            >
              {presentation.statusLabel}
            </span>
          </div>
          <p className="text-[10px] font-medium text-on-surface-variant truncate mt-0.5">
            {track.cn}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Compact Dual Magnetic Reel Window */}
          <div className="surface-recessed rounded-full px-2 py-1 flex items-center gap-1.5">
            <DeckMiniReel spinning={presentation.reelsSpinning} offsetDeg={0} />
            <div className="w-3.5 h-1 rounded-full bg-on-surface-variant/25" />
            <DeckMiniReel
              spinning={presentation.reelsSpinning}
              offsetDeg={35}
            />
          </div>

          {/* Mechanical Sound Effect Toggle */}
          <button
            type="button"
            onClick={onToggleDeckSfx}
            aria-label={deckSfxEnabled ? '关闭机械音效' : '开启机械音效'}
            aria-pressed={deckSfxEnabled}
            title={deckSfxEnabled ? '机械音效：开' : '机械音效：关'}
            className={`w-8 h-8 rounded-full btn-3d-ceramic flex items-center justify-center transition ${
              deckSfxEnabled ? 'text-secondary' : 'text-on-surface-variant/55'
            }`}
          >
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[16px]"
            >
              {deckSfxEnabled ? 'volume_up' : 'volume_off'}
            </span>
          </button>

          {/* Tactile Hardware Eject / Insert Latch Button */}
          <button
            type="button"
            disabled={presentation.isBusy}
            onClick={handleEjectOrInsertClick}
            aria-label={presentation.ejectButtonLabel}
            className={`px-2.5 h-8 rounded-full text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap transition disabled:opacity-60 ${
              deckPhase === 'ejected'
                ? 'btn-3d-primary'
                : 'btn-3d-ceramic text-on-surface'
            }`}
          >
            <span
              aria-hidden="true"
              className={`material-symbols-outlined text-[15px] transition-transform duration-300 ${
                deckPhase === 'ejected' ? 'rotate-180' : ''
              }`}
            >
              eject
            </span>
            <span>{deckPhase === 'ejected' ? '放入' : '弹出'}</span>
          </button>
        </div>
      </div>

      {/* 3D Physical Cassette Drive Bay Stage with Magnetic Dock Field */}
      <div className="cassette-deck-bay relative">
        <div
          className={`relative aspect-[4/3] rounded-[22px] bg-[#17211e] shadow-[inset_0_10px_24px_rgba(0,0,0,0.65)] ${
            isDragging || isSpringing ? 'overflow-visible' : 'overflow-hidden'
          }`}
        >
          {/* Recessed Interior Metallic Drive Cavity (Always clipped cleanly inside bay) */}
          <div
            aria-hidden={deckPhase !== 'ejected'}
            className="absolute inset-0 rounded-[22px] overflow-hidden bg-gradient-to-b from-[#151f1c] via-[#1e2c27] to-[#121b18] border border-black/35 flex flex-col justify-end gap-3 p-3.5"
          >
            {/* Luminous Magnetic Docking Alignment Frame (Appears during drag) */}
            {isDragging && magneticZone && (
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-2 rounded-[16px] border-2 border-dashed transition-colors duration-150 ${
                  magneticZone.zone === 'eject'
                    ? 'border-[#f08b6d]/75 bg-[#f08b6d]/8'
                    : magneticZone.zone === 'insert' ||
                        magneticZone.zone === 'dock'
                      ? 'border-[#53a88e]/80 bg-[#53a88e]/10'
                      : 'border-[#ffd982]/75 bg-[#ffd982]/8'
                }`}
                style={{ opacity: 0.35 + magneticZone.pullStrength * 0.65 }}
              />
            )}

            {/* Dual Metallic Capstan Spindles inside Lower Exposed Drive Bay */}
            <div className="flex items-center justify-center gap-16">
              <ChassisDriveSpindle
                active={
                  deckPhase === 'inserting' ||
                  magneticZone?.zone === 'insert' ||
                  magneticZone?.zone === 'dock'
                }
              />
              <ChassisDriveSpindle
                active={
                  deckPhase === 'inserting' ||
                  magneticZone?.zone === 'insert' ||
                  magneticZone?.zone === 'dock'
                }
              />
            </div>

            {/* Magnetic Read Head Bar + Open-Bay Quick Actions */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-center gap-2 px-6">
                <div className="flex-1 h-1.5 rounded-full bg-gradient-to-r from-[#283631] via-[#758a82] to-[#283631] opacity-80 shadow-inner" />
                <span className="w-5 h-2.5 rounded-sm bg-gradient-to-b from-[#a8bcb4] to-[#566962] border border-white/25 shrink-0" />
                <div className="flex-1 h-1.5 rounded-full bg-gradient-to-r from-[#283631] via-[#758a82] to-[#283631] opacity-80 shadow-inner" />
              </div>
              {deckPhase === 'ejected' && (
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    data-bay-control="true"
                    onClick={onInsert}
                    className="btn-3d-primary px-3.5 py-1.5 rounded-full text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap"
                  >
                    <span
                      aria-hidden="true"
                      className="material-symbols-outlined text-[15px] rotate-180"
                    >
                      eject
                    </span>
                    放入当前磁带
                  </button>
                  <button
                    type="button"
                    data-bay-control="true"
                    onClick={onSwapNext}
                    className="px-3.5 py-1.5 rounded-full bg-white/14 hover:bg-white/22 text-white border border-white/20 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition"
                  >
                    <span
                      aria-hidden="true"
                      className="material-symbols-outlined text-[15px]"
                    >
                      swap_horiz
                    </span>
                    换下一盘
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 3D Hinged Smoked-Acrylic Glass Lid Reflection (Behind lifted cartridge while dragging) */}
          <div
            aria-hidden="true"
            data-open={presentation.doorOpen || isDragging ? 'true' : 'false'}
            className={`cassette-hinged-lid pointer-events-none absolute inset-0 rounded-[22px] border border-white/55 dark:border-white/15 bg-gradient-to-tr from-transparent via-white/25 to-white/45 ${
              isDragging || isSpringing ? 'z-10' : 'z-20'
            }`}
          />

          {/* 60fps Inertial Drag & Magnetic Spring Layer */}
          <div
            ref={dragLayerRef}
            data-testid="cassette-drag-surface"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishPointerDrag}
            onPointerCancel={finishPointerDrag}
            className={`relative w-full h-full touch-none select-none ${
              isDragging || isSpringing ? 'z-20' : 'z-10'
            } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
            style={{ willChange: 'transform' }}
          >
            {/* Physical Animated Cassette Cartridge */}
            <div
              data-phase={deckPhase}
              className="cassette-cartridge-shell relative w-full h-full rounded-[22px]"
            >
              <StoryArtwork
                src={track.cover}
                alt={track.title}
                fallbackEmoji={track.emoji}
                fallbackBg={track.bg}
                className="rounded-[22px] w-full h-full artwork-frame pointer-events-none"
              >
                {/* Subtle bottom gradient scrim for effortless legibility */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 via-black/20 to-transparent" />

                {/* When ejected, push-in pill affordance (tapping or dragging down locks cassette back in) */}
                {deckPhase === 'ejected' && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] z-20 flex items-end justify-center pb-3 bg-gradient-to-t from-black/45 to-transparent rounded-b-[22px]">
                    <span className="glass-float px-3 py-1 rounded-full text-[11px] font-extrabold text-on-surface flex items-center gap-1 shadow-md">
                      <span
                        aria-hidden="true"
                        className="material-symbols-outlined text-[15px] text-primary"
                      >
                        arrow_downward
                      </span>
                      下拉或轻点磁吸推入
                    </span>
                  </div>
                )}

                {/* Floating Frosted Glass Episode & EQ HUD (hidden while ejected) */}
                {deckPhase !== 'ejected' && (
                  <div className="pointer-events-none absolute bottom-3 left-3 right-3 glass-float rounded-2xl px-3.5 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-extrabold text-on-surface whitespace-nowrap">
                        {track.ep}
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-on-surface-variant/40 text-xs"
                      >
                        /
                      </span>
                      <span className="text-[11px] font-semibold text-on-surface-variant truncate">
                        {track.en}
                      </span>
                    </div>

                    <div
                      className={`flex items-end gap-[3px] h-4 shrink-0 ${
                        presentation.reelsSpinning ? '' : 'eq-paused'
                      }`}
                    >
                      <span
                        className="w-[3px] bg-primary rounded-full eq-bar"
                        style={{ height: '10px', animationDelay: '0s' }}
                      />
                      <span
                        className="w-[3px] bg-secondary rounded-full eq-bar"
                        style={{ height: '16px', animationDelay: '0.15s' }}
                      />
                      <span
                        className="w-[3px] bg-primary-accent rounded-full eq-bar"
                        style={{ height: '12px', animationDelay: '0.3s' }}
                      />
                      <span
                        className="w-[3px] bg-secondary rounded-full eq-bar"
                        style={{ height: '15px', animationDelay: '0.45s' }}
                      />
                      <span
                        className="w-[3px] bg-primary rounded-full eq-bar"
                        style={{ height: '8px', animationDelay: '0.2s' }}
                      />
                    </div>
                  </div>
                )}
              </StoryArtwork>
            </div>
          </div>

          {/* Live Magnetic Zone Guidance Pill (Visible while actively dragging) */}
          {isDragging && magneticZone && (
            <div
              data-testid="cassette-magnetic-hint"
              className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-30 px-3 py-1 rounded-full bg-[#13241e]/88 text-[#f7f4ec] border border-white/20 shadow-lg backdrop-blur-md flex items-center gap-1.5 text-[11px] font-extrabold whitespace-nowrap"
            >
              <span
                aria-hidden="true"
                className={`material-symbols-outlined text-[14px] ${
                  magneticZone.zone === 'eject'
                    ? 'text-[#f4957a]'
                    : magneticZone.zone === 'insert' ||
                        magneticZone.zone === 'dock'
                      ? 'text-[#67c7aa]'
                      : 'text-[#ffd982]'
                }`}
              >
                {magneticZone.zone === 'eject'
                  ? 'eject'
                  : magneticZone.zone === 'insert'
                    ? 'south'
                    : magneticZone.zone === 'next' ||
                        magneticZone.zone === 'prev'
                      ? 'swap_horiz'
                      : 'adjust'}
              </span>
              <span>{magneticZone.label}</span>
            </div>
          )}

          {/* Magnetic Lock Glow Pulse Ring on Snap / Insert */}
          {magneticPulseActive && (
            <div
              key={magneticPulseKey}
              aria-hidden="true"
              className="magnetic-dock-pulse pointer-events-none absolute inset-0 rounded-[22px] z-30"
            />
          )}
        </div>
      </div>

      {/* Story Title & Subtitle */}
      <div className="text-center pt-0.5 pb-1">
        <h2 className="text-[20px] font-extrabold tracking-tight text-on-surface">
          {track.title}
        </h2>
        <p className="text-[13px] font-medium text-on-surface-variant mt-1">
          {track.sub}
        </p>
      </div>
    </div>
  );
};
