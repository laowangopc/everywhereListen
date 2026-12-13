export const STARLIGHT_DIM_WINDOW_SEC = 60;

export type StarlightPhase = 'inactive' | 'dimming' | 'sleeping';

export interface StarlightDimInput {
  timerRunning: boolean;
  timerSeconds: number;
  sleepScreenOff: boolean;
  enabled: boolean;
  dismissed: boolean;
}

export interface StarlightDimState {
  phase: StarlightPhase;
  visible: boolean;
  minimized: boolean;
  /** 0 at 60s remaining -> 1 at 0s / sleeping */
  progress: number;
  /** Progressive midnight veil opacity (0 -> 0.985) */
  backdropOpacity: number;
  /** Star layer opacity: brightens through dusk, softens near sleep */
  starOpacity: number;
  /** Crescent moon opacity: gently fades toward rest */
  moonOpacity: number;
  /** Remaining brightness percentage (100 -> 0) */
  brightnessPct: number;
  headline: string;
  subtitle: string;
}

export interface StarPoint {
  id: number;
  xPct: number;
  yPct: number;
  sizePx: number;
  twinkleDelaySec: number;
  twinkleDurationSec: number;
  baseOpacity: number;
  warmTint: boolean;
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function computeStarlightDimState(
  input: StarlightDimInput
): StarlightDimState {
  const { timerRunning, timerSeconds, sleepScreenOff, enabled, dismissed } =
    input;

  if (!enabled) {
    return {
      phase: 'inactive',
      visible: false,
      minimized: false,
      progress: 0,
      backdropOpacity: 0,
      starOpacity: 0,
      moonOpacity: 0,
      brightnessPct: 100,
      headline: '',
      subtitle: '',
    };
  }

  if (sleepScreenOff) {
    return {
      phase: 'sleeping',
      visible: true,
      minimized: false,
      progress: 1,
      backdropOpacity: 0.985,
      starOpacity: 0.16,
      moonOpacity: 0.22,
      brightnessPct: 0,
      headline: '晚安好梦 · 已伴睡熄屏',
      subtitle: '故事与环境音已温柔暂停，轻点屏幕即可唤醒',
    };
  }

  const inFinalMinute =
    timerRunning &&
    timerSeconds > 0 &&
    timerSeconds <= STARLIGHT_DIM_WINDOW_SEC;

  if (!inFinalMinute) {
    return {
      phase: 'inactive',
      visible: false,
      minimized: false,
      progress: 0,
      backdropOpacity: 0,
      starOpacity: 0,
      moonOpacity: 0,
      brightnessPct: 100,
      headline: '',
      subtitle: '',
    };
  }

  // progress: 0 at 60s remaining, approaching 1 at 1s remaining
  const progress = clamp01(
    (STARLIGHT_DIM_WINDOW_SEC - timerSeconds) / STARLIGHT_DIM_WINDOW_SEC
  );
  // Smooth ease-in-out curve for eye-friendly dimming
  const eased = Math.pow(progress, 0.85);
  const backdropOpacity = Number((0.46 + eased * 0.5).toFixed(3));

  // Stars appear softly, peak around mid-minute, then gently dim in last 15s
  let starOpacity: number;
  if (progress <= 0.65) {
    starOpacity = 0.5 + (progress / 0.65) * 0.42;
  } else {
    const tail = (progress - 0.65) / 0.35;
    starOpacity = 0.92 - tail * 0.64;
  }

  const moonOpacity = Number((0.94 - eased * 0.62).toFixed(3));
  const brightnessPct = Math.max(2, Math.round((1 - progress) * 100));

  const headline =
    timerSeconds <= 15
      ? '即将熄屏 · 宝贝晚安'
      : timerSeconds <= 35
        ? '夜色渐浓 · 伴睡渐暗'
        : '星空伴睡 · 屏幕渐暗中';

  const subtitle =
    timerSeconds <= 15
      ? '屏幕与声音正温柔淡出，守护整夜好梦'
      : '倒计时最后 1 分钟，屏幕亮度与助眠音同步渐弱';

  return {
    phase: 'dimming',
    visible: !dismissed,
    minimized: dismissed,
    progress: Number(progress.toFixed(4)),
    backdropOpacity,
    starOpacity: Number(starOpacity.toFixed(3)),
    moonOpacity,
    brightnessPct,
    headline,
    subtitle,
  };
}

/**
 * Deterministic golden-angle star field so stars stay stable across renders
 * without jitter or hydration mismatch.
 */
export function generateStarField(count: number = 42): StarPoint[] {
  const safeCount = Math.max(8, Math.min(80, Math.floor(count)));
  const stars: StarPoint[] = [];

  for (let i = 0; i < safeCount; i++) {
    const h1 = ((i * 2654435761) >>> 0) / 4294967295;
    const h2 = (((i + 17) * 2246822519) >>> 0) / 4294967295;
    const h3 = (((i + 53) * 3266489917) >>> 0) / 4294967295;

    const xPct = Number((4 + h1 * 92).toFixed(2));
    // Concentrate slightly more stars in upper 76% sky dome
    const yPct = Number((4 + Math.pow(h2, 0.9) * 76).toFixed(2));
    const sizePx = Number((1.4 + (i % 4 === 0 ? 1.8 : h3 * 1.4)).toFixed(2));
    const twinkleDelaySec = Number((h3 * 4.2).toFixed(2));
    const twinkleDurationSec = Number((2.6 + h1 * 2.8).toFixed(2));
    const baseOpacity = Number((0.45 + h2 * 0.55).toFixed(2));

    stars.push({
      id: i,
      xPct,
      yPct,
      sizePx,
      twinkleDelaySec,
      twinkleDurationSec,
      baseOpacity,
      warmTint: i % 5 === 0,
    });
  }

  return stars;
}
