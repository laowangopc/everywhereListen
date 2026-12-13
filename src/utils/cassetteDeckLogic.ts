export type DeckPhase = 'loaded' | 'ejecting' | 'ejected' | 'inserting';

export const DECK_TIMING_MS = {
  ejectMs: 460,
  insertMs: 500,
  swapPauseMs: 140,
} as const;

export interface DeckPhasePresentation {
  phase: DeckPhase;
  statusLabel: string;
  ejectButtonLabel: string;
  canPlayAudio: boolean;
  reelsSpinning: boolean;
  doorOpen: boolean;
  cartridgeElevated: boolean;
  isBusy: boolean;
}

/**
 * Pure presentation resolver for the mechanical cassette deck state machine.
 */
export function getDeckPhasePresentation(
  phase: DeckPhase,
  isPlaying: boolean
): DeckPhasePresentation {
  switch (phase) {
    case 'ejecting':
      return {
        phase,
        statusLabel: '正在弹出磁带...',
        ejectButtonLabel: '弹出中...',
        canPlayAudio: false,
        reelsSpinning: false,
        doorOpen: true,
        cartridgeElevated: true,
        isBusy: true,
      };
    case 'ejected':
      return {
        phase,
        statusLabel: '仓门已打开',
        ejectButtonLabel: '放入磁带',
        canPlayAudio: false,
        reelsSpinning: false,
        doorOpen: true,
        cartridgeElevated: true,
        isBusy: false,
      };
    case 'inserting':
      return {
        phase,
        statusLabel: '磁带装入中...',
        ejectButtonLabel: '放入中...',
        canPlayAudio: false,
        reelsSpinning: false,
        doorOpen: false,
        cartridgeElevated: false,
        isBusy: true,
      };
    case 'loaded':
    default:
      return {
        phase: 'loaded',
        statusLabel: isPlaying ? 'HI-FI · 磁带运转中' : 'HI-FI · 磁带已就绪',
        ejectButtonLabel: '弹出磁带',
        canPlayAudio: true,
        reelsSpinning: isPlaying,
        doorOpen: false,
        cartridgeElevated: false,
        isBusy: false,
      };
  }
}

export type MechanicalFoleyKind = 'eject' | 'insert' | 'button';

export interface FoleyStep {
  offsetSec: number;
  kind: 'tone' | 'noise';
  startFreq: number;
  endFreq: number;
  durationSec: number;
  gain: number;
  wave?: OscillatorType;
  q?: number;
}

/**
 * Returns deterministic acoustic synthesis envelopes for realistic vintage
 * cassette deck mechanical foley (latch clicks, damped door spring, rail slide,
 * and housing clunk).
 */
export function buildMechanicalFoleySteps(
  action: MechanicalFoleyKind
): FoleyStep[] {
  if (action === 'button') {
    return [
      {
        offsetSec: 0,
        kind: 'tone',
        startFreq: 1450,
        endFreq: 420,
        durationSec: 0.022,
        gain: 0.14,
        wave: 'triangle',
      },
      {
        offsetSec: 0.004,
        kind: 'noise',
        startFreq: 2400,
        endFreq: 1200,
        durationSec: 0.018,
        gain: 0.09,
        q: 1.8,
      },
    ];
  }

  if (action === 'eject') {
    return [
      // 1. Metallic spring latch release click
      {
        offsetSec: 0,
        kind: 'tone',
        startFreq: 1950,
        endFreq: 580,
        durationSec: 0.026,
        gain: 0.2,
        wave: 'triangle',
      },
      {
        offsetSec: 0.004,
        kind: 'noise',
        startFreq: 3100,
        endFreq: 1600,
        durationSec: 0.024,
        gain: 0.14,
        q: 2.2,
      },
      // 2. Damped hinge pop & low housing resonance
      {
        offsetSec: 0.048,
        kind: 'tone',
        startFreq: 195,
        endFreq: 78,
        durationSec: 0.075,
        gain: 0.22,
        wave: 'sine',
      },
      {
        offsetSec: 0.055,
        kind: 'noise',
        startFreq: 1200,
        endFreq: 640,
        durationSec: 0.15,
        gain: 0.11,
        q: 1.4,
      },
      // 3. Polycarbonate cartridge slide-out & upper rail stop
      {
        offsetSec: 0.165,
        kind: 'noise',
        startFreq: 2150,
        endFreq: 1450,
        durationSec: 0.14,
        gain: 0.09,
        q: 1.6,
      },
      {
        offsetSec: 0.305,
        kind: 'tone',
        startFreq: 540,
        endFreq: 210,
        durationSec: 0.032,
        gain: 0.12,
        wave: 'triangle',
      },
    ];
  }

  // 'insert': rail slide -> spindle engagement -> heavy door latch clunk -> motor spin-up
  return [
    {
      offsetSec: 0,
      kind: 'noise',
      startFreq: 1750,
      endFreq: 920,
      durationSec: 0.135,
      gain: 0.1,
      q: 1.5,
    },
    {
      offsetSec: 0.14,
      kind: 'tone',
      startFreq: 1280,
      endFreq: 480,
      durationSec: 0.024,
      gain: 0.15,
      wave: 'triangle',
    },
    {
      offsetSec: 0.235,
      kind: 'tone',
      startFreq: 165,
      endFreq: 56,
      durationSec: 0.095,
      gain: 0.28,
      wave: 'sine',
    },
    {
      offsetSec: 0.242,
      kind: 'tone',
      startFreq: 2180,
      endFreq: 720,
      durationSec: 0.025,
      gain: 0.19,
      wave: 'triangle',
    },
    {
      offsetSec: 0.245,
      kind: 'noise',
      startFreq: 2600,
      endFreq: 1100,
      durationSec: 0.03,
      gain: 0.14,
      q: 2.0,
    },
    {
      offsetSec: 0.35,
      kind: 'tone',
      startFreq: 115,
      endFreq: 235,
      durationSec: 0.13,
      gain: 0.055,
      wave: 'sine',
    },
  ];
}
