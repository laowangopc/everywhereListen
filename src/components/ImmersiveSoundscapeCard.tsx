import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MIXER_PRESETS } from '../data/stories';
import { AmbientTrackId, MixerTrack, StoryFoleyId } from '../types';
import {
  buildSoundscapeStatusSummary,
  getRecommendedSceneForTrack,
  STORY_FOLEY_EFFECTS,
} from '../utils/soundscapeLogic';

interface ImmersiveSoundscapeCardProps {
  trackTitle: string;
  mixerTracks: MixerTrack[];
  ambientEnabled: boolean;
  activePresetKey: string | null;
  onToggleAmbientAudio: () => void;
  onApplyScenePreset: (presetKey: string) => void;
  onToggleTrack: (id: AmbientTrackId, checked: boolean) => void;
  onUpdateTrackVol: (id: AmbientTrackId, vol: number) => void;
  onPlayFoley: (sfxId: StoryFoleyId, label: string) => void;
}

export const ImmersiveSoundscapeCard: React.FC<ImmersiveSoundscapeCardProps> = ({
  trackTitle,
  mixerTracks,
  ambientEnabled,
  activePresetKey,
  onToggleAmbientAudio,
  onApplyScenePreset,
  onToggleTrack,
  onUpdateTrackVol,
  onPlayFoley,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [activeFoleyId, setActiveFoleyId] = useState<StoryFoleyId | null>(null);
  const [lastFoleyLabel, setLastFoleyLabel] = useState<string | null>(null);
  const foleyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (foleyTimerRef.current) {
        window.clearTimeout(foleyTimerRef.current);
      }
    };
  }, []);

  const status = useMemo(
    () => buildSoundscapeStatusSummary(mixerTracks, ambientEnabled),
    [mixerTracks, ambientEnabled]
  );

  const recommendedKey = useMemo(
    () => getRecommendedSceneForTrack(trackTitle),
    [trackTitle]
  );
  const recommendedPreset = MIXER_PRESETS[recommendedKey];
  const activeTracks = useMemo(
    () => mixerTracks.filter((t) => t.active),
    [mixerTracks]
  );

  const handleTriggerFoley = (
    sfxId: StoryFoleyId,
    label: string,
    durationMs: number
  ) => {
    onPlayFoley(sfxId, label);
    setActiveFoleyId(sfxId);
    setLastFoleyLabel(label);
    if (foleyTimerRef.current) {
      window.clearTimeout(foleyTimerRef.current);
    }
    foleyTimerRef.current = window.setTimeout(() => {
      setActiveFoleyId(null);
    }, Math.max(450, Math.min(1200, durationMs)));
  };

  return (
    <div
      data-testid="immersive-soundscape-card"
      data-ambient-enabled={ambientEnabled ? 'true' : 'false'}
      className="surface-3d rounded-[26px] overflow-hidden transition-colors duration-300"
    >
      {/* Collapsible Header Bar (No nested buttons) */}
      <div className="px-4 py-3.5 flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid="soundscape-expand-toggle"
          aria-expanded={expanded}
          aria-controls="immersive-soundscape-panel"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex-1 min-w-0 flex items-center gap-3 text-left"
        >
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-inner border border-white/60 dark:border-white/10 transition-colors ${
              ambientEnabled
                ? 'bg-gradient-to-br from-secondary/20 to-primary/20 text-secondary'
                : 'surface-recessed text-on-surface-variant'
            }`}
          >
            {ambientEnabled ? (
              <div
                aria-hidden="true"
                className="flex items-end gap-[3px] h-4"
              >
                <span
                  className="eq-bar w-[3px] h-3 rounded-full bg-secondary"
                  style={{ animationDelay: '0s' }}
                />
                <span
                  className="eq-bar w-[3px] h-4 rounded-full bg-primary"
                  style={{ animationDelay: '0.2s' }}
                />
                <span
                  className="eq-bar w-[3px] h-2.5 rounded-full bg-secondary"
                  style={{ animationDelay: '0.4s' }}
                />
              </div>
            ) : (
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[20px]"
              >
                spatial_audio_off
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <h3 className="text-[13px] font-extrabold text-on-surface tracking-tight whitespace-nowrap">
                沉浸故事音景
              </h3>
              <span
                data-testid="soundscape-status-badge"
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap ${
                  ambientEnabled
                    ? 'bg-secondary-soft text-secondary'
                    : 'bg-surface-high text-on-surface-variant'
                }`}
              >
                {status.statusLabel}
              </span>
            </div>
            <p
              data-testid="soundscape-summary-text"
              className="text-[11px] font-medium text-on-surface-variant truncate mt-0.5"
            >
              {status.summaryText}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="soundscape-quick-toggle"
            aria-pressed={ambientEnabled}
            aria-label={ambientEnabled ? '静音背景环境音' : '开启背景环境音'}
            onClick={onToggleAmbientAudio}
            className={`px-2.5 h-8 rounded-full text-[11px] font-extrabold flex items-center gap-1 transition whitespace-nowrap ${
              ambientEnabled
                ? 'btn-3d-mint text-secondary'
                : 'btn-3d-ceramic text-on-surface-variant'
            }`}
          >
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[15px]"
            >
              {ambientEnabled ? 'volume_up' : 'volume_off'}
            </span>
            <span>{ambientEnabled ? '开启中' : '开启'}</span>
          </button>

          <button
            type="button"
            aria-expanded={expanded}
            aria-controls="immersive-soundscape-panel"
            aria-label={expanded ? '收起沉浸式音效面板' : '展开沉浸式音效面板'}
            onClick={() => setExpanded((prev) => !prev)}
            className="w-8 h-8 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface-variant"
          >
            <span
              aria-hidden="true"
              className={`material-symbols-outlined text-[18px] transition-transform duration-300 ${
                expanded ? 'rotate-180' : ''
              }`}
            >
              expand_more
            </span>
          </button>
        </div>
      </div>

      {/* Expanded Immersive Studio Body */}
      {expanded && (
        <div
          id="immersive-soundscape-panel"
          className="px-4 pb-4 pt-3 space-y-4 border-t border-outline/60"
        >
          {/* Smart Story-Aware Scene Match Row */}
          {recommendedPreset && (
            <div className="surface-recessed rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-on-surface-variant">
                  智能匹配当前故事氛围
                </p>
                <p className="text-xs font-extrabold text-on-surface truncate mt-0.5">
                  {recommendedPreset.emoji} 推荐「{recommendedPreset.label}」音景
                </p>
              </div>
              <button
                type="button"
                data-testid="soundscape-smart-match"
                onClick={() => onApplyScenePreset(recommendedKey)}
                className="btn-3d-primary px-3 py-1.5 rounded-full text-[11px] font-extrabold shrink-0 whitespace-nowrap"
              >
                一键匹配
              </button>
            </div>
          )}

          {/* 6 Immersive Scene Presets */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold text-on-surface">
                拟真场景音景
              </span>
              <span className="text-[10px] font-semibold text-on-surface-variant">
                点选即刻混音
              </span>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {Object.entries(MIXER_PRESETS).map(([key, preset]) => {
                const isSelected = activePresetKey === key && ambientEnabled;
                return (
                  <button
                    key={key}
                    type="button"
                    data-testid={`scene-preset-${key}`}
                    onClick={() => onApplyScenePreset(key)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition shrink-0 whitespace-nowrap ${
                      isSelected
                        ? 'bg-secondary text-white shadow-[0_6px_14px_-4px_rgba(40,122,100,0.42)]'
                        : 'btn-3d-ceramic text-on-surface'
                    }`}
                  >
                    {preset.emoji} {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6 Interactive Story Foley Sound Effects Pad */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-on-surface">
                故事互动音效板
              </span>
              <span
                data-testid="foley-last-played"
                className="text-[10px] font-bold text-secondary truncate"
              >
                {lastFoleyLabel ? `正在融入：${lastFoleyLabel}` : '轻点加入拟真剧情音效'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {STORY_FOLEY_EFFECTS.map((item) => {
                const isFiring = activeFoleyId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`foley-btn-${item.id}`}
                    onClick={() =>
                      handleTriggerFoley(item.id, item.label, item.durationMs)
                    }
                    className={`rounded-2xl px-2 py-2.5 flex flex-col items-center text-center transition active:scale-[0.95] border ${
                      isFiring
                        ? 'btn-3d-mint border-primary/50 ring-2 ring-primary/25 scale-[0.98]'
                        : 'btn-3d-ceramic border-transparent'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-xl ${item.accentClass} flex items-center justify-center shadow-inner ${
                        isFiring ? 'heart-pop' : ''
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="material-symbols-outlined text-[18px]"
                      >
                        {item.icon}
                      </span>
                    </span>
                    <span className="text-[11px] font-extrabold text-on-surface mt-1.5 leading-tight whitespace-nowrap">
                      {item.label}
                    </span>
                    <span className="text-[9px] font-semibold text-on-surface-variant mt-0.5 leading-none whitespace-nowrap">
                      {item.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 8-Track Ambient Sound Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold text-on-surface">
                8轨环境音自由叠加
              </span>
              <span className="text-[10px] font-bold text-on-surface-variant tabular-nums">
                已开启 {activeTracks.length}/8
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {mixerTracks.map((track) => (
                <button
                  key={track.id}
                  type="button"
                  data-testid={`ambient-chip-${track.id}`}
                  aria-pressed={track.active}
                  onClick={() => onToggleTrack(track.id, !track.active)}
                  className={`rounded-2xl p-2.5 flex items-center gap-2.5 text-left transition border ${
                    track.active
                      ? 'btn-3d-mint border-secondary/35'
                      : 'surface-recessed border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-xl ${track.color} flex items-center justify-center shrink-0 shadow-inner`}
                  >
                    <span
                      aria-hidden="true"
                      className="material-symbols-outlined text-[17px]"
                    >
                      {track.icon}
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-extrabold text-on-surface truncate leading-tight">
                      {track.name}
                    </p>
                    <p className="text-[10px] font-semibold text-on-surface-variant truncate mt-0.5 leading-none tabular-nums">
                      {track.active ? `音量 ${track.vol}%` : track.desc}
                    </p>
                  </div>
                </button>
              ))}
            </div>

            {/* Compact Volume Sliders for Active Tracks */}
            {activeTracks.length > 0 ? (
              <div className="surface-recessed rounded-2xl p-3 space-y-2.5">
                {activeTracks.map((track) => (
                  <div key={track.id} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-on-surface flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="material-symbols-outlined text-[14px] text-secondary"
                        >
                          {track.icon}
                        </span>
                        {track.name}
                      </span>
                      <span className="text-on-surface-variant tabular-nums">
                        {track.vol}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={track.vol}
                      onChange={(e) =>
                        onUpdateTrackVol(track.id, Number(e.target.value))
                      }
                      aria-label={`${track.name}音量`}
                      className="w-full mixer-slider"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-center text-on-surface-variant font-medium py-1">
                轻点上方任意环境音即可叠加入睡声场
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
