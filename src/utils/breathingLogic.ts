export type BreathingPresetId = 'toddler' | 'gentle' | 'deep';
export type BreathingPhase = 'inhale' | 'hold' | 'exhale';

export interface BreathingPreset {
  id: BreathingPresetId;
  label: string;
  rhythmTag: string;
  inhaleSec: number;
  holdSec: number;
  exhaleSec: number;
}

export interface BreathingPhaseState {
  phase: BreathingPhase;
  label: string;
  guidance: string;
  remainingSec: number;
  phaseProgress: number;
  cycleProgress: number;
  haloScale: number;
  glowOpacity: number;
  completedCycles: number;
}

export const BREATHING_PRESETS: Record<BreathingPresetId, BreathingPreset> = {
  toddler: {
    id: 'toddler',
    label: '幼童轻呼',
    rhythmTag: '3-1-4 节奏',
    inhaleSec: 3,
    holdSec: 1,
    exhaleSec: 4,
  },
  gentle: {
    id: 'gentle',
    label: '舒缓伴睡',
    rhythmTag: '4-2-4 节奏',
    inhaleSec: 4,
    holdSec: 2,
    exhaleSec: 4,
  },
  deep: {
    id: 'deep',
    label: '深度安眠',
    rhythmTag: '4-4-6 节奏',
    inhaleSec: 4,
    holdSec: 4,
    exhaleSec: 6,
  },
};

export const BREATHING_PRESET_ORDER: readonly BreathingPresetId[] = [
  'toddler',
  'gentle',
  'deep',
];

const PHASE_COPY: Record<BreathingPhase, { label: string; guidance: string }> = {
  inhale: {
    label: '缓缓吸气',
    guidance: '像闻一朵香香的小花，把月光吸进肚子里',
  },
  hold: {
    label: '轻停一下',
    guidance: '轻轻抱住温暖的星光，让小肩膀放松',
  },
  exhale: {
    label: '慢慢呼气',
    guidance: '像轻轻吹走蒲公英，身体软软地飘进梦乡',
  },
};

export function easeInOutSine(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return (1 - Math.cos(Math.PI * clamped)) / 2;
}

export function getBreathingCycleDurationMs(preset: BreathingPreset): number {
  return (preset.inhaleSec + preset.holdSec + preset.exhaleSec) * 1000;
}

/**
 * Pure deterministic calculation of the guided breathing halo phase, scale,
 * glow intensity, countdown, and completed cycles for any elapsed timestamp.
 */
export function getBreathingPhaseState(
  elapsedMs: number,
  preset: BreathingPreset
): BreathingPhaseState {
  const safeElapsed = Math.max(0, elapsedMs);
  const inhaleMs = preset.inhaleSec * 1000;
  const holdMs = preset.holdSec * 1000;
  const exhaleMs = preset.exhaleSec * 1000;
  const totalMs = inhaleMs + holdMs + exhaleMs;

  const completedCycles = Math.floor(safeElapsed / totalMs);
  const cycleElapsed = safeElapsed % totalMs;
  const cycleProgress = cycleElapsed / totalMs;

  const MIN_SCALE = 0.64;
  const MAX_SCALE = 1.0;

  let phase: BreathingPhase;
  let phaseElapsed: number;
  let phaseDuration: number;
  let haloScale: number;
  let glowOpacity: number;

  if (cycleElapsed < inhaleMs) {
    phase = 'inhale';
    phaseElapsed = cycleElapsed;
    phaseDuration = inhaleMs;
    const eased = easeInOutSine(phaseElapsed / phaseDuration);
    haloScale = MIN_SCALE + (MAX_SCALE - MIN_SCALE) * eased;
    glowOpacity = 0.4 + 0.55 * eased;
  } else if (cycleElapsed < inhaleMs + holdMs) {
    phase = 'hold';
    phaseElapsed = cycleElapsed - inhaleMs;
    phaseDuration = holdMs;
    const p = phaseElapsed / phaseDuration;
    haloScale = MAX_SCALE + Math.sin(p * Math.PI) * 0.025;
    glowOpacity = 0.95;
  } else {
    phase = 'exhale';
    phaseElapsed = cycleElapsed - inhaleMs - holdMs;
    phaseDuration = exhaleMs;
    const eased = easeInOutSine(phaseElapsed / phaseDuration);
    haloScale = MAX_SCALE - (MAX_SCALE - MIN_SCALE) * eased;
    glowOpacity = 0.95 - 0.55 * eased;
  }

  const phaseProgress = Math.min(1, Math.max(0, phaseElapsed / phaseDuration));
  const remainingSec = Math.max(
    1,
    Math.ceil((phaseDuration - phaseElapsed) / 1000)
  );

  return {
    phase,
    label: PHASE_COPY[phase].label,
    guidance: PHASE_COPY[phase].guidance,
    remainingSec,
    phaseProgress,
    cycleProgress,
    haloScale,
    glowOpacity,
    completedCycles,
  };
}
