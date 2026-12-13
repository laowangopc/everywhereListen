import React, { useEffect, useRef, useState } from 'react';
import {
  BREATHING_PRESET_ORDER,
  BREATHING_PRESETS,
  BreathingPresetId,
  getBreathingPhaseState,
} from '../utils/breathingLogic';

interface BreathingHaloCardProps {
  isStoryPlaying?: boolean;
}

const PHASE_ACCENT = {
  inhale: {
    ring: '#287a64',
    badgeText: 'text-secondary',
    orbGradient:
      'radial-gradient(circle at 36% 30%, #ffffff 0%, #dcf4ea 52%, #9ad6c0 100%)',
    orbDarkGradient:
      'radial-gradient(circle at 36% 30%, #3d6b5c 0%, #24473c 58%, #162d26 100%)',
    haloGlow: 'rgba(40, 122, 100, 0.28)',
  },
  hold: {
    ring: '#ee7958',
    badgeText: 'text-primary',
    orbGradient:
      'radial-gradient(circle at 36% 30%, #fffdf9 0%, #fde9df 52%, #f4b69e 100%)',
    orbDarkGradient:
      'radial-gradient(circle at 36% 30%, #6b4335 0%, #442921 58%, #291813 100%)',
    haloGlow: 'rgba(238, 121, 88, 0.3)',
  },
  exhale: {
    ring: '#53a88e',
    badgeText: 'text-secondary',
    orbGradient:
      'radial-gradient(circle at 36% 30%, #ffffff 0%, #e7f6f1 55%, #b9dfd2 100%)',
    orbDarkGradient:
      'radial-gradient(circle at 36% 30%, #31544a 0%, #1d352e 58%, #13231e 100%)',
    haloGlow: 'rgba(83, 168, 142, 0.24)',
  },
} as const;

export const BreathingHaloCard: React.FC<BreathingHaloCardProps> = ({
  isStoryPlaying = false,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [presetId, setPresetId] = useState<BreathingPresetId>('gentle');
  const [isRunning, setIsRunning] = useState(true);
  const [elapsedMs, setElapsedMs] = useState(0);

  const lastFrameRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const preset = BREATHING_PRESETS[presetId];
  const state = getBreathingPhaseState(elapsedMs, preset);
  const accent = PHASE_ACCENT[state.phase];

  // Smooth 60fps animation loop active only while expanded and running
  useEffect(() => {
    if (!expanded || !isRunning) {
      lastFrameRef.current = null;
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      } else {
        const delta = Math.min(100, now - lastFrameRef.current);
        lastFrameRef.current = now;
        setElapsedMs((prev) => prev + delta);
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastFrameRef.current = null;
    };
  }, [expanded, isRunning]);

  const handleToggleExpand = () => {
    setExpanded((prev) => !prev);
  };

  const handleSelectPreset = (nextId: BreathingPresetId) => {
    setPresetId(nextId);
    setElapsedMs(0);
    setIsRunning(true);
  };

  const handleReset = () => {
    setElapsedMs(0);
    setIsRunning(true);
  };

  // SVG progress ring geometry
  const ringRadius = 82;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = ringCircumference * (1 - state.cycleProgress);

  return (
    <div className="surface-3d rounded-[26px] overflow-hidden transition-colors duration-300">
      {/* Collapsible Header Bar */}
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="bedtime-breathing-halo-panel"
        onClick={handleToggleExpand}
        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-surface-container/35 transition"
      >
        <div className="flex items-center gap-3 min-w-0">
          {/* Miniature Tactile Glowing Breathing Badge */}
          <div className="relative w-10 h-10 rounded-2xl surface-recessed flex items-center justify-center shrink-0">
            <span
              aria-hidden="true"
              className={`absolute inset-1.5 rounded-full bg-secondary/20 ${
                expanded && isRunning ? 'breathing-mini-pulse' : ''
              }`}
            />
            <span
              aria-hidden="true"
              className="relative material-symbols-outlined text-[20px] text-secondary"
            >
              air
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold text-on-surface tracking-tight truncate">
                睡前引导呼吸光环
              </h3>
              <span className="text-[10px] font-bold text-secondary shrink-0">
                {preset.rhythmTag}
              </span>
            </div>
            <p className="text-[11px] font-medium text-on-surface-variant truncate mt-0.5">
              {expanded
                ? isRunning
                  ? `${state.label} · ${state.remainingSec}s · 已伴睡 ${state.completedCycles} 轮`
                  : '已暂停 · 随时点击继续引导宝宝放松'
                : isStoryPlaying
                ? '配合晚安故事展开光环，轻柔引导宝宝入睡'
                : '展开光环动画，陪伴宝宝平稳呼吸入眠'}
            </p>
          </div>
        </div>

        <span
          aria-hidden="true"
          className="w-8 h-8 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface-variant shrink-0 transition-transform duration-300"
          style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
        >
          <span className="material-symbols-outlined text-[18px]">
            expand_more
          </span>
        </span>
      </button>

      {/* Expandable Bedtime Breathing Halo Stage */}
      {expanded && (
        <div
          id="bedtime-breathing-halo-panel"
          className="px-4 pb-4 pt-2 border-t border-outline/65 space-y-4 view-enter"
        >
          {/* Rhythm Preset Segmented Switcher */}
          <div
            role="group"
            aria-label="选择睡前呼吸节奏"
            className="surface-recessed rounded-2xl p-1 grid grid-cols-3 gap-1"
          >
            {BREATHING_PRESET_ORDER.map((id) => {
              const item = BREATHING_PRESETS[id];
              const active = presetId === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectPreset(id)}
                  className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition whitespace-nowrap ${
                    active
                      ? 'btn-3d-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* 3D Sculpted Luminous Breathing Halo Sanctuary */}
          <div className="surface-recessed rounded-[24px] py-5 px-4 flex flex-col items-center relative overflow-hidden">
            {/* Soft ambient firefly stars */}
            <span
              aria-hidden="true"
              className="star-twinkle absolute top-5 left-7 w-1.5 h-1.5 rounded-full bg-primary/55"
            />
            <span
              aria-hidden="true"
              className="star-twinkle absolute top-9 right-8 w-2 h-2 rounded-full bg-secondary/45"
              style={{ animationDelay: '0.9s' }}
            />
            <span
              aria-hidden="true"
              className="star-twinkle absolute bottom-10 left-10 w-1.5 h-1.5 rounded-full bg-secondary/40"
              style={{ animationDelay: '1.6s' }}
            />
            <span
              aria-hidden="true"
              className="star-twinkle absolute bottom-8 right-11 w-1.5 h-1.5 rounded-full bg-primary/50"
              style={{ animationDelay: '2.2s' }}
            />

            {/* Interactive Breathing Ring Stage */}
            <div
              className="relative w-48 h-48 flex items-center justify-center select-none"
              aria-live="polite"
            >
              {/* Soft Diffuse Halo Aura */}
              <div
                aria-hidden="true"
                className="absolute inset-2 rounded-full blur-xl pointer-events-none"
                style={{
                  transform: `scale(${state.haloScale})`,
                  opacity: state.glowOpacity,
                  background: `radial-gradient(circle, ${accent.haloGlow} 0%, transparent 72%)`,
                }}
              />

              {/* Outer Breath-Synced Frosted Ring */}
              <div
                aria-hidden="true"
                className="absolute inset-3 rounded-full border border-secondary/30 dark:border-secondary/35 bg-gradient-to-br from-secondary-soft/75 via-surface-low/50 to-primary-soft/75 shadow-[inset_0_2px_10px_rgba(255,255,255,0.75)] dark:shadow-none pointer-events-none"
                style={{
                  transform: `scale(${state.haloScale})`,
                  opacity: 0.55 + state.glowOpacity * 0.45,
                }}
              />

              {/* Middle Translucent Ripple Ring */}
              <div
                aria-hidden="true"
                className="absolute inset-6 rounded-full border border-white/80 dark:border-white/10 bg-surface-low/55 dark:bg-surface-low/35 pointer-events-none"
                style={{
                  transform: `scale(${0.74 + (state.haloScale - 0.64) * 0.85})`,
                }}
              />

              {/* Precision SVG Cycle Progress Arc */}
              <svg
                viewBox="0 0 192 192"
                className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                aria-hidden="true"
              >
                <circle
                  cx="96"
                  cy="96"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  className="text-outline/50"
                  strokeWidth="3.5"
                />
                <circle
                  cx="96"
                  cy="96"
                  r={ringRadius}
                  fill="none"
                  stroke={accent.ring}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>

              {/* Sculpted Central Pearl Orb */}
              <div
                className="relative w-28 h-28 rounded-full flex flex-col items-center justify-center text-center border border-white/90 dark:border-white/15 shadow-[0_14px_28px_-8px_rgba(20,44,36,0.22),inset_0_2px_6px_rgba(255,255,255,0.9)] dark:shadow-[0_14px_28px_-8px_rgba(0,0,0,0.6)]"
                style={{
                  transform: `scale(${0.86 + (state.haloScale - 0.64) * 0.42})`,
                  background: accent.orbGradient,
                }}
              >
                <div
                  className="hidden dark:block absolute inset-0 rounded-full pointer-events-none"
                  style={{ background: accent.orbDarkGradient }}
                />
                <span
                  aria-hidden="true"
                  className={`relative material-symbols-outlined icon-filled text-[20px] ${accent.badgeText}`}
                >
                  {state.phase === 'hold' ? 'bedtime' : 'spa'}
                </span>
                <span className="relative text-[15px] font-extrabold tracking-tight text-on-surface mt-0.5 leading-tight">
                  {state.label}
                </span>
                <span
                  className={`relative text-xs font-extrabold tabular-nums mt-0.5 ${accent.badgeText}`}
                >
                  {state.remainingSec}s
                </span>
              </div>
            </div>

            {/* Child-Friendly Bedtime Guidance Copy */}
            <p className="text-xs font-semibold text-on-surface text-center mt-2 leading-relaxed max-w-[260px]">
              {state.guidance}
            </p>
            <p className="text-[11px] font-medium text-on-surface-variant tabular-nums mt-1">
              吸 {preset.inhaleSec} 秒 · 停 {preset.holdSec} 秒 · 呼{' '}
              {preset.exhaleSec} 秒
            </p>
          </div>

          {/* Bottom Tactile Controls */}
          <div className="flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className={`flex-1 py-2.5 px-4 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                isRunning
                  ? 'btn-3d-ceramic text-on-surface'
                  : 'btn-3d-primary'
              }`}
            >
              <span
                aria-hidden="true"
                className="material-symbols-outlined icon-filled text-[18px]"
              >
                {isRunning ? 'pause' : 'play_arrow'}
              </span>
              <span>{isRunning ? '暂停呼吸引导' : '继续伴睡呼吸'}</span>
            </button>

            <div className="surface-recessed rounded-2xl px-3.5 py-2.5 text-center shrink-0">
              <p className="text-[10px] font-semibold text-on-surface-variant leading-none">
                伴睡轮次
              </p>
              <p className="text-xs font-extrabold text-secondary tabular-nums mt-1 leading-none">
                第 {state.completedCycles + 1} 轮
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              aria-label="重置呼吸引导"
              title="重新开始"
              className="w-10 h-10 rounded-2xl btn-3d-ceramic flex items-center justify-center text-on-surface-variant hover:text-on-surface shrink-0"
            >
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[18px]"
              >
                replay
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
