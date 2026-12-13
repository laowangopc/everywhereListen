import React, { useEffect, useRef, useState } from 'react';
import { formatTime } from '../utils/storyLogic';
import {
  AmbientTrackId,
  MixerTrack,
  ModalId,
  StoryFoleyId,
  Track,
  ViewId,
} from '../types';
import { DeckPhase } from '../utils/cassetteDeckLogic';
import { BreathingHaloCard } from './BreathingHaloCard';
import { ImmersiveSoundscapeCard } from './ImmersiveSoundscapeCard';
import { PlayerCassetteDeck } from './PlayerCassetteDeck';

interface PlayerViewProps {
  track: Track;
  isPlaying: boolean;
  deckPhase: DeckPhase;
  deckSfxEnabled: boolean;
  timerSeconds: number;
  timerRunning: boolean;
  starlightDimEnabled: boolean;
  mixerTracks: MixerTrack[];
  ambientEnabled: boolean;
  activeMixerPreset: string | null;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onEjectTape: () => void;
  onInsertTape: () => void;
  onToggleDeckSfx: () => void;
  onToggleAmbientAudio: () => void;
  onApplyMixerPreset: (presetKey: string) => void;
  onToggleMixerTrack: (id: AmbientTrackId, checked: boolean) => void;
  onUpdateMixerVol: (id: AmbientTrackId, vol: number) => void;
  onPlayStoryFoley: (sfxId: StoryFoleyId, label: string) => void;
  onStartLastMinuteStarlight: () => void;
  onSeek: (newTime: number) => void;
  onNavigate: (view: ViewId) => void;
  onOpenModal: (modal: ModalId) => void;
}

export const PlayerView: React.FC<PlayerViewProps> = ({
  track,
  isPlaying,
  deckPhase,
  deckSfxEnabled,
  timerSeconds,
  timerRunning,
  starlightDimEnabled,
  mixerTracks,
  ambientEnabled,
  activeMixerPreset,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onEjectTape,
  onInsertTape,
  onToggleDeckSfx,
  onToggleAmbientAudio,
  onApplyMixerPreset,
  onToggleMixerTrack,
  onUpdateMixerVol,
  onPlayStoryFoley,
  onStartLastMinuteStarlight,
  onSeek,
  onNavigate,
  onOpenModal,
}) => {
  const progressTrackRef = useRef<HTMLDivElement>(null);
  const [isSeeking, setIsSeeking] = useState(false);

  const seekFromClientX = (clientX: number) => {
    const el = progressTrackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    onSeek(Math.floor(ratio * track.duration));
  };

  useEffect(() => {
    if (!isSeeking) return;
    const handleMouseMove = (e: MouseEvent) => seekFromClientX(e.clientX);
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) seekFromClientX(e.touches[0].clientX);
    };
    const handleEnd = () => setIsSeeking(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleEnd);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleEnd);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleEnd);
    };
  });

  const progressPct = Math.min(
    100,
    Math.max(0, (track.current / track.duration) * 100)
  );

  return (
    <section className="view-enter pb-28">
      <header className="flex items-center justify-between px-5 py-3 bg-surface/85 backdrop-blur-md sticky top-0 z-20 transition-colors duration-300">
        <button
          type="button"
          className="w-10 h-10 rounded-full btn-3d-ceramic flex items-center justify-center text-secondary"
          onClick={() => onNavigate('view-shelf')}
          title="故事书架"
          aria-label="打开故事书架"
        >
          <span className="material-symbols-outlined text-[20px]">radio</span>
        </button>
        <div className="text-center">
          <h1 className="text-base font-extrabold tracking-tight text-on-surface">
            随身听
          </h1>
          <p className="text-[10px] font-semibold text-on-surface-variant tracking-wide">
            A面 · 晚安故事电台
          </p>
        </div>
        <button
          type="button"
          className="w-10 h-10 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface-variant relative"
          onClick={() => onOpenModal('modal-sleep-tip')}
          title="护耳与睡前提醒"
          aria-label="护耳与睡前提醒"
        >
          <span className="material-symbols-outlined text-[20px]">bedtime</span>
          <span className="w-2 h-2 rounded-full bg-primary ring-2 ring-surface-low absolute top-2 right-2" />
        </button>
      </header>

      <div className="px-5 pt-2 space-y-5">
        {/* Mechanical 3D Cassette Deck with Realistic Eject/Insert & Magnetic Drag Physics */}
        <PlayerCassetteDeck
          track={track}
          isPlaying={isPlaying}
          deckPhase={deckPhase}
          deckSfxEnabled={deckSfxEnabled}
          onEject={onEjectTape}
          onInsert={onInsertTape}
          onSwapPrev={onPrevTrack}
          onSwapNext={onNextTrack}
          onToggleDeckSfx={onToggleDeckSfx}
        />

        {/* Recessed Sculpted Progress Bar */}
        <div className="px-1 space-y-2 select-none">
          <div
            ref={progressTrackRef}
            className="w-full h-5 flex items-center cursor-pointer group relative"
            onMouseDown={(e) => {
              setIsSeeking(true);
              seekFromClientX(e.clientX);
            }}
            onTouchStart={(e) => {
              setIsSeeking(true);
              if (e.touches[0]) seekFromClientX(e.touches[0].clientX);
            }}
          >
            <div className="w-full h-2.5 surface-recessed rounded-full overflow-hidden relative">
              <div
                className="h-full rounded-full bg-gradient-to-r from-secondary via-primary-accent to-primary transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            {/* Raised tactile knob */}
            <div
              className="w-4 h-4 rounded-full bg-white border-[2.5px] border-primary shadow-[0_2px_8px_rgba(20,44,36,0.25)] absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-transform group-hover:scale-110 pointer-events-none"
              style={{ left: `${progressPct}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] font-bold text-on-surface-variant tabular-nums">
            <span>{formatTime(track.current)}</span>
            <span>{formatTime(track.duration)}</span>
          </div>
        </div>

        {/* Sculpted Hardware Playback Controls */}
        <div className="flex items-center justify-center gap-7 py-0.5">
          <button
            type="button"
            className="w-14 h-14 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface"
            onClick={onPrevTrack}
            aria-label="上一集"
          >
            <span className="material-symbols-outlined text-[24px]">
              skip_previous
            </span>
          </button>

          <div className="relative">
            {isPlaying && (
              <div className="pointer-events-none absolute -inset-2 rounded-full bg-primary/15 blur-md transition-opacity" />
            )}
            <button
              type="button"
              className="relative w-20 h-20 rounded-full btn-3d-primary flex items-center justify-center"
              onClick={onTogglePlay}
              aria-label={isPlaying ? '暂停' : '播放'}
            >
              <span className="material-symbols-outlined icon-filled text-[38px]">
                {isPlaying ? 'pause' : 'play_arrow'}
              </span>
            </button>
          </div>

          <button
            type="button"
            className="w-14 h-14 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface"
            onClick={onNextTrack}
            aria-label="下一集"
          >
            <span className="material-symbols-outlined text-[24px]">
              skip_next
            </span>
          </button>
        </div>

        {/* Tactile Quick Action Cards */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            className="btn-3d-mint flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl text-secondary font-bold text-[13px] whitespace-nowrap"
            onClick={() => onNavigate('view-ai')}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
              mic
            </span>
            <span>AI 对话打断</span>
          </button>
          <button
            type="button"
            className="btn-3d-ceramic flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl text-on-surface font-bold text-[13px] tabular-nums whitespace-nowrap"
            onClick={() => onNavigate('view-timer')}
          >
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[20px] text-primary"
            >
              bedtime
            </span>
            <span>定时 · {formatTime(timerSeconds)}</span>
          </button>
        </div>

        {/* Collapsible Immersive Story Soundscape & Foley Studio */}
        <ImmersiveSoundscapeCard
          trackTitle={track.title}
          mixerTracks={mixerTracks}
          ambientEnabled={ambientEnabled}
          activePresetKey={activeMixerPreset}
          onToggleAmbientAudio={onToggleAmbientAudio}
          onApplyScenePreset={onApplyMixerPreset}
          onToggleTrack={onToggleMixerTrack}
          onUpdateTrackVol={onUpdateMixerVol}
          onPlayFoley={onPlayStoryFoley}
        />

        {/* Last-Minute Starry Sky Bedtime Dimming & Screen-Off Entry Card */}
        <div
          data-testid="starlight-sleep-strip"
          className="surface-3d rounded-[26px] px-4 py-3.5 flex items-center justify-between gap-2.5 transition-colors duration-300"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#1b3442] to-[#0f1f2a] text-[#ffe19c] flex items-center justify-center shrink-0 shadow-inner border border-white/20">
              <span
                aria-hidden="true"
                className="material-symbols-outlined icon-filled text-[20px]"
              >
                nights_stay
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <h3 className="text-[13px] font-extrabold text-on-surface tracking-tight whitespace-nowrap">
                  星空伴睡熄屏
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary-soft text-secondary shrink-0 whitespace-nowrap">
                  {starlightDimEnabled ? '最后1分钟' : '已关闭'}
                </span>
              </div>
              <p className="text-[11px] font-medium text-on-surface-variant truncate mt-0.5">
                {timerRunning && timerSeconds <= 60
                  ? `星空渐暗过渡中 · 剩余 ${formatTime(timerSeconds)}`
                  : '最后 60 秒星空渐暗并温柔熄屏'}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="start-starlight-countdown"
            onClick={onStartLastMinuteStarlight}
            className="btn-3d-mint px-3 h-8 rounded-full text-[11px] font-extrabold text-secondary shrink-0 whitespace-nowrap flex items-center gap-1"
          >
            <span
              aria-hidden="true"
              className="material-symbols-outlined icon-filled text-[14px]"
            >
              auto_awesome
            </span>
            <span>体验 60s</span>
          </button>
        </div>

        {/* Collapsible Baby Bedtime Guided Breathing Halo */}
        <BreathingHaloCard isStoryPlaying={isPlaying} />
      </div>
    </section>
  );
};
