import React, { useState } from 'react';
import { MIXER_PRESETS } from '../data/stories';
import { MixerTrack, ModalId } from '../types';
import { formatMixerSummary, formatTime } from '../utils/storyLogic';
import { TactileSwitch } from './TactileSwitch';

interface TimerViewProps {
  timerSeconds: number;
  timerMaxSeconds: number;
  timerRunning: boolean;
  timerHasStarted: boolean;
  fadeEnabled: boolean;
  starlightDimEnabled: boolean;
  mixerTracks: MixerTrack[];
  ambientEnabled: boolean;
  onGoBack: () => void;
  onToggleTimerRunning: () => void;
  onSelectPresetMinutes: (mins: number, customLabel?: string) => void;
  onToggleFade: (checked: boolean) => void;
  onToggleStarlightDim: (checked: boolean) => void;
  onPreviewLastMinuteStarlight: () => void;
  onApplyMixerPreset: (presetKey: string) => void;
  onToggleMixerTrack: (id: MixerTrack['id'], checked: boolean) => void;
  onUpdateMixerVol: (id: MixerTrack['id'], vol: number) => void;
  onStartSleepMode: () => void;
  onToggleAmbientAudio: () => void;
  onOpenModal: (modal: ModalId) => void;
}

const TIMER_PRESETS = [
  { label: '1分钟体验', mins: 1, custom: '最后1分钟星空伴睡' },
  { label: '15分钟', mins: 15 },
  { label: '30分钟', mins: 30 },
  { label: '45分钟', mins: 45 },
  { label: '播完当前故事', mins: 12, custom: '播完当前故事' },
];

export const TimerView: React.FC<TimerViewProps> = ({
  timerSeconds,
  timerMaxSeconds,
  timerRunning,
  timerHasStarted,
  fadeEnabled,
  starlightDimEnabled,
  mixerTracks,
  ambientEnabled,
  onGoBack,
  onToggleTimerRunning,
  onSelectPresetMinutes,
  onToggleFade,
  onToggleStarlightDim,
  onPreviewLastMinuteStarlight,
  onApplyMixerPreset,
  onToggleMixerTrack,
  onUpdateMixerVol,
  onStartSleepMode,
  onToggleAmbientAudio,
  onOpenModal,
}) => {
  const [selectedPresetLabel, setSelectedPresetLabel] = useState('30分钟');
  const [selectedRecipe, setSelectedRecipe] = useState<string | null>(null);

  const mixerSummary = formatMixerSummary(mixerTracks);
  const progressRatio =
    timerMaxSeconds > 0
      ? Math.min(1, Math.max(0, timerSeconds / timerMaxSeconds))
      : 0;
  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <section className="view-enter pb-6">
      <header className="flex items-center justify-between px-5 py-3 bg-surface/85 backdrop-blur-md sticky top-0 z-20 transition-colors duration-300">
        <button
          type="button"
          className="w-10 h-10 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface"
          onClick={onGoBack}
          aria-label="返回"
        >
          <span className="material-symbols-outlined text-[20px]">
            arrow_back
          </span>
        </button>
        <div className="text-center">
          <h1 className="text-base font-extrabold tracking-tight">
            睡前定时与助眠
          </h1>
          <p className="text-[10px] font-semibold text-on-surface-variant">
            轻柔白噪音与定时关闭
          </p>
        </div>
        <button
          type="button"
          className="btn-3d-mint px-3 h-9 rounded-full text-secondary text-xs font-bold flex items-center gap-1"
          onClick={() => onOpenModal('modal-sleep-tip')}
        >
          <span className="material-symbols-outlined text-sm">bedtime</span>
          哄睡
        </button>
      </header>

      <div className="px-5 pt-2 space-y-5">
        {/* Sculpted 3D Radial Countdown Dial */}
        <div className="surface-3d rounded-[28px] p-5 text-center space-y-4 transition-colors duration-300">
          <div className="relative w-44 h-44 mx-auto flex items-center justify-center">
            {/* Recessed dial ring */}
            <div className="absolute inset-1 rounded-full surface-recessed" />

            <svg
              className="w-44 h-44 -rotate-90 relative z-10"
              viewBox="0 0 160 160"
              aria-hidden="true"
            >
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke="currentColor"
                className="text-outline/50"
                strokeWidth="7"
              />
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke="url(#timerGrad)"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-300"
              />
              <defs>
                <linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="var(--c-secondary)" />
                  <stop offset="100%" stopColor="var(--c-primary)" />
                </linearGradient>
              </defs>
            </svg>

            {/* Inner elevated porcelain core */}
            <div className="absolute inset-5 rounded-full surface-3d flex flex-col items-center justify-center z-20">
              <span className="text-[10px] text-on-surface-variant font-bold">
                倒计时关闭
              </span>
              <span className="text-[28px] font-extrabold my-0.5 tabular-nums tracking-tight text-on-surface">
                {formatTime(timerSeconds)}
              </span>
              <button
                type="button"
                className="btn-3d-primary px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-0.5"
                onClick={onToggleTimerRunning}
              >
                <span className="material-symbols-outlined icon-filled text-[14px]">
                  {timerRunning ? 'pause' : 'play_arrow'}
                </span>
                <span>
                  {timerRunning
                    ? '暂停'
                    : timerHasStarted
                      ? '继续'
                      : '开始'}
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {TIMER_PRESETS.map((p) => {
              const isSelected = selectedPresetLabel === p.label;
              return (
                <button
                  key={p.label}
                  type="button"
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap ${
                    isSelected
                      ? 'bg-secondary text-white shadow-[0_6px_14px_-4px_rgba(40,122,100,0.42)]'
                      : 'btn-3d-ceramic text-on-surface'
                  }`}
                  onClick={() => {
                    setSelectedPresetLabel(p.label);
                    onSelectPresetMinutes(p.mins, p.custom);
                  }}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-outline/70 flex items-center justify-between text-left gap-3">
            <div>
              <p className="text-xs font-bold text-on-surface">
                倒计时结束前音量渐弱
              </p>
              <p className="text-[11px] text-on-surface-variant mt-0.5">
                最后 60 秒温柔淡出，护耳不惊醒宝贝
              </p>
            </div>
            <TactileSwitch
              checked={fadeEnabled}
              onChange={onToggleFade}
              ariaLabel="倒计时结束前音量渐弱"
            />
          </div>

          <div className="pt-3 border-t border-outline/70 flex items-center justify-between text-left gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-on-surface">
                  最后 1 分钟星空渐暗熄屏
                </p>
                <button
                  type="button"
                  onClick={onPreviewLastMinuteStarlight}
                  className="text-[10px] font-extrabold text-secondary bg-secondary-soft px-2 py-0.5 rounded-full hover:brightness-95 transition whitespace-nowrap"
                >
                  预览
                </button>
              </div>
              <p className="text-[11px] text-on-surface-variant mt-0.5">
                繁星渐暗过渡至伴睡熄屏，守护宝宝视觉
              </p>
            </div>
            <TactileSwitch
              checked={starlightDimEnabled}
              onChange={onToggleStarlightDim}
              ariaLabel="最后 1 分钟星空渐暗熄屏"
            />
          </div>
        </div>

        {/* 8-Track Realistic Ambient Sound Mixer */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-sm font-extrabold flex items-center gap-1.5 text-on-surface">
              <span className="material-symbols-outlined text-lg text-secondary">
                graphic_eq
              </span>
              拟真环境音混音台
            </h3>
            <button
              type="button"
              onClick={onToggleAmbientAudio}
              className={`px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition ${
                ambientEnabled
                  ? 'btn-3d-mint text-secondary'
                  : 'btn-3d-ceramic text-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-sm">
                {ambientEnabled ? 'volume_up' : 'volume_off'}
              </span>
              {ambientEnabled ? '声音已开启' : '试听混音'}
            </button>
          </div>

          {/* Sleep Recipe Presets */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <span className="text-[11px] font-bold text-on-surface-variant shrink-0">
              配方
            </span>
            {Object.entries(MIXER_PRESETS).map(([key, preset]) => {
              const active = selectedRecipe === key;
              return (
                <button
                  key={key}
                  type="button"
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition shrink-0 whitespace-nowrap ${
                    active
                      ? 'bg-secondary text-white shadow-[0_6px_14px_-4px_rgba(40,122,100,0.42)]'
                      : 'btn-3d-ceramic text-on-surface'
                  }`}
                  onClick={() => {
                    setSelectedRecipe(key);
                    onApplyMixerPreset(key);
                  }}
                >
                  {preset.emoji} {preset.label}
                </button>
              );
            })}
          </div>

          {/* 4 Tracks */}
          <div className="space-y-2.5">
            {mixerTracks.map((t) => (
              <div
                key={t.id}
                className="surface-3d rounded-[22px] p-3.5 space-y-3 transition-colors duration-300"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-10 h-10 rounded-2xl ${t.color} flex items-center justify-center shrink-0 shadow-inner`}
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {t.icon}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-on-surface">
                        {t.name}
                      </p>
                      <p className="text-xs text-on-surface-variant tabular-nums">
                        {t.desc} · {t.vol}%
                      </p>
                    </div>
                  </div>
                  <TactileSwitch
                    checked={t.active}
                    onChange={(checked) => {
                      setSelectedRecipe(null);
                      onToggleMixerTrack(t.id, checked);
                    }}
                    ariaLabel={`启用${t.name}`}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={t.vol}
                  className={`w-full mixer-slider ${
                    t.active ? '' : 'opacity-40'
                  }`}
                  onChange={(e) => {
                    setSelectedRecipe(null);
                    onUpdateMixerVol(t.id, Number(e.target.value));
                  }}
                  aria-label={`${t.name}音量`}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Floating Frosted Glass Sticky Bottom CTA */}
      <div className="sticky bottom-3 mx-4 mt-5 glass-float rounded-2xl px-4 py-3 flex items-center justify-between z-30 transition-colors duration-300">
        <div className="min-w-0 pr-3">
          <p className="text-[10px] font-bold text-on-surface-variant">
            当前混音组合
          </p>
          <p className="text-xs font-extrabold truncate text-on-surface mt-0.5">
            {mixerSummary}
          </p>
        </div>
        <button
          type="button"
          className="btn-3d-primary px-5 py-2.5 rounded-full text-sm font-bold flex items-center gap-1.5 shrink-0"
          onClick={onStartSleepMode}
        >
          <span className="material-symbols-outlined text-lg">bedtime</span>
          开始哄睡
        </button>
      </div>
    </section>
  );
};
