import React, { useMemo } from 'react';
import {
  generateStarField,
  StarlightDimState,
} from '../utils/starlightDimLogic';
import { formatTime } from '../utils/storyLogic';

interface StarlightSleepOverlayProps {
  dimState: StarlightDimState;
  timerSeconds: number;
  storyTitle: string;
  onExtendTimer: () => void;
  onMinimize: () => void;
  onRestore: () => void;
  onWake: () => void;
}

export const StarlightSleepOverlay: React.FC<StarlightSleepOverlayProps> = ({
  dimState,
  timerSeconds,
  storyTitle,
  onExtendTimer,
  onMinimize,
  onRestore,
  onWake,
}) => {
  const stars = useMemo(() => generateStarField(44), []);

  // Minimized floating twilight pill while final minute continues in background
  if (dimState.minimized && dimState.phase === 'dimming') {
    return (
      <button
        type="button"
        data-testid="starlight-minimized-pill"
        onClick={onRestore}
        className="absolute top-[64px] right-4 z-40 rounded-full px-3 py-1.5 bg-[#0e1f28]/90 text-[#f5e7c2] border border-[#f5e7c2]/25 shadow-lg backdrop-blur-md flex items-center gap-1.5 text-[11px] font-bold tabular-nums transition hover:brightness-110 active:scale-95"
      >
        <span
          aria-hidden="true"
          className="material-symbols-outlined icon-filled text-[14px] text-[#ffd982]"
        >
          bedtime
        </span>
        <span>星空渐暗 {formatTime(timerSeconds)}</span>
      </button>
    );
  }

  if (!dimState.visible) return null;

  const isSleeping = dimState.phase === 'sleeping';

  return (
    <div
      data-testid="starlight-sleep-overlay"
      data-phase={dimState.phase}
      data-brightness={dimState.brightnessPct}
      aria-live="polite"
      className="absolute inset-0 z-40 overflow-hidden select-none flex flex-col justify-between transition-all duration-1000"
      style={{
        background: isSleeping
          ? 'radial-gradient(circle at 50% 28%, rgba(10, 20, 30, 0.96) 0%, rgba(3, 6, 10, 0.99) 72%)'
          : `radial-gradient(circle at 50% 24%, rgba(20, 42, 54, ${Math.min(
              0.96,
              dimState.backdropOpacity
            )}) 0%, rgba(7, 15, 23, ${Math.min(
              0.985,
              dimState.backdropOpacity + 0.08
            )}) 58%, rgba(2, 5, 9, ${Math.min(
              0.99,
              dimState.backdropOpacity + 0.12
            )}) 100%)`,
        backdropFilter: isSleeping ? 'blur(14px)' : 'blur(6px)',
      }}
    >
      {/* Subtle Constellation & Starry Dome Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
        style={{ opacity: dimState.starOpacity }}
      >
        {/* Delicate Constellation Geometry */}
        <svg
          viewBox="0 0 390 420"
          className="absolute inset-x-0 top-0 w-full h-[54%] opacity-45"
          fill="none"
        >
          <path
            d="M52 108 L106 82 L154 114 L212 72 L268 96 L328 64"
            stroke="rgba(255, 238, 198, 0.24)"
            strokeWidth="0.9"
            strokeDasharray="3 4"
          />
          <path
            d="M106 82 L126 146 L184 166 L212 72"
            stroke="rgba(205, 232, 255, 0.18)"
            strokeWidth="0.8"
          />
        </svg>

        {/* Twinkling Star Field */}
        {stars.map((star) => (
          <span
            key={star.id}
            className="star-twinkle absolute rounded-full"
            style={{
              left: `${star.xPct}%`,
              top: `${star.yPct}%`,
              width: `${star.sizePx}px`,
              height: `${star.sizePx}px`,
              backgroundColor: star.warmTint ? '#ffe8b0' : '#d9eeff',
              boxShadow: star.warmTint
                ? '0 0 6px rgba(255, 232, 176, 0.65)'
                : '0 0 5px rgba(217, 238, 255, 0.5)',
              opacity: star.baseOpacity,
              animationDelay: `${star.twinkleDelaySec}s`,
              animationDuration: `${star.twinkleDurationSec}s`,
            }}
          />
        ))}

        {/* Whisper-soft Shooting Star during active dimming */}
        {!isSleeping && (
          <div
            className="shooting-star-streak absolute top-[14%] right-[12%] w-24 h-[1.5px] rounded-full"
            style={{
              background:
                'linear-gradient(90deg, rgba(255, 244, 214, 0.95) 0%, rgba(255, 244, 214, 0.3) 45%, rgba(255, 244, 214, 0) 100%)',
            }}
          />
        )}
      </div>

      {/* Sleeping Screen-Off Full-Surface Tap-to-Wake Mode */}
      {isSleeping ? (
        <button
          type="button"
          data-testid="starlight-wake-surface"
          onClick={onWake}
          aria-label="已进入晚安熄屏，轻点唤醒随身听"
          className="relative z-10 w-full h-full flex flex-col items-center justify-center px-8 text-center cursor-pointer"
        >
          <div
            className="moon-sleep-breathe w-20 h-20 rounded-full flex items-center justify-center mb-6"
            style={{
              opacity: dimState.moonOpacity + 0.18,
              background:
                'radial-gradient(circle, rgba(255, 224, 148, 0.16) 0%, rgba(255, 224, 148, 0) 70%)',
            }}
          >
            <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
              <path
                d="M31.6 31.2A14.5 14.5 0 0 1 17.8 11.4a14.6 14.6 0 1 0 18.8 18.8 14.4 14.4 0 0 1-5 1Z"
                fill="#ffe5a3"
                opacity="0.72"
              />
            </svg>
          </div>
          <p className="text-sm font-bold tracking-wider text-[#e8dec4]/45">
            {dimState.headline}
          </p>
          <p className="text-[11px] font-medium text-[#b9cad4]/35 mt-2">
            轻点屏幕任意处唤醒随身听
          </p>
        </button>
      ) : (
        /* Progressive Dimming Final-Minute Companion HUD */
        <>
          {/* Top Subtle Status Pill */}
          <div className="relative z-10 pt-10 px-6 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#e6dfca]/75 bg-white/8 border border-white/12 px-3 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ffd982]" />
              伴睡熄屏过渡
            </span>
            <span
              data-testid="starlight-brightness-label"
              className="text-[11px] font-bold tabular-nums text-[#c4d8e2]/70"
            >
              亮度 {dimState.brightnessPct}%
            </span>
          </div>

          {/* Center Crescent Moon & Tranquil Countdown */}
          <div className="relative z-10 flex flex-col items-center text-center px-7 -mt-6">
            <div
              className="moon-sleep-breathe relative w-32 h-32 rounded-full flex items-center justify-center mb-5 transition-opacity duration-1000"
              style={{
                opacity: dimState.moonOpacity,
                background:
                  'radial-gradient(circle, rgba(255, 224, 148, 0.24) 0%, rgba(126, 199, 178, 0.08) 48%, rgba(0, 0, 0, 0) 74%)',
              }}
            >
              <svg viewBox="0 0 64 64" className="w-16 h-16" aria-hidden="true">
                <defs>
                  <linearGradient id="sleepMoonGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fff7dd" />
                    <stop offset="100%" stopColor="#f5c96e" />
                  </linearGradient>
                </defs>
                <path
                  d="M42.5 41.8A19.5 19.5 0 0 1 23.8 15.2a19.7 19.7 0 1 0 25.3 25.3 19.4 19.4 0 0 1-6.6 1.3Z"
                  fill="url(#sleepMoonGrad)"
                />
                <circle cx="44" cy="18" r="1.8" fill="#fff4cf" opacity="0.9" />
                <circle cx="51" cy="25" r="1.2" fill="#d9eeff" opacity="0.75" />
              </svg>
            </div>

            <h2
              data-testid="starlight-headline"
              className="text-lg font-extrabold tracking-tight text-[#f7eed8]/92 transition-opacity duration-1000"
            >
              {dimState.headline}
            </h2>
            <p className="text-xs font-medium text-[#bfd3de]/72 mt-1.5 max-w-[260px] leading-relaxed">
              {dimState.subtitle}
            </p>

            {/* Serene Countdown Display */}
            <div
              data-testid="starlight-countdown"
              className="mt-6 text-[52px] font-extrabold leading-none tracking-tight tabular-nums text-[#fff6df]/90"
            >
              {formatTime(timerSeconds)}
            </div>

            <p className="text-[11px] font-semibold text-[#c5d6e0]/65 mt-3 truncate max-w-[260px]">
              正在伴读：{storyTitle}
            </p>

            {/* Smooth Progressive Dimming Bar */}
            <div className="w-56 mt-5 space-y-1.5">
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-1000"
                  style={{
                    width: `${dimState.brightnessPct}%`,
                    background:
                      'linear-gradient(90deg, #5fb29a 0%, #f5cd79 100%)',
                  }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-semibold text-[#b8cbd6]/55">
                <span>熄屏休眠</span>
                <span>轻柔渐暗中</span>
              </div>
            </div>
          </div>

          {/* Bottom Low-Glare Action Controls */}
          <div className="relative z-10 pb-10 px-6 flex items-center justify-center gap-3">
            <button
              type="button"
              data-testid="starlight-extend-btn"
              onClick={onExtendTimer}
              className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/16 border border-white/16 text-[#f6ebd0]/90 text-xs font-bold flex items-center gap-1.5 backdrop-blur-md transition active:scale-95"
            >
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[16px] text-[#ffd982]"
              >
                more_time
              </span>
              <span>延长 5 分钟</span>
            </button>

            <button
              type="button"
              data-testid="starlight-minimize-btn"
              onClick={onMinimize}
              className="px-4 py-2.5 rounded-full bg-white/8 hover:bg-white/14 border border-white/12 text-[#cde0ea]/80 text-xs font-bold flex items-center gap-1.5 backdrop-blur-md transition active:scale-95"
            >
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[16px]"
              >
                visibility_off
              </span>
              <span>暂时收起</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};
