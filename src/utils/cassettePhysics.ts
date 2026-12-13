import { DeckPhase } from './cassetteDeckLogic';

export interface Spring2DState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface SpringConfig {
  stiffness: number;
  damping: number;
  mass: number;
  precision: number;
}

export const MAGNETIC_SPRING_CONFIG: SpringConfig = {
  stiffness: 295,
  damping: 22,
  mass: 1,
  precision: 0.35,
};

export type CassetteGestureAction =
  | 'magnetic-snap'
  | 'eject'
  | 'insert'
  | 'swap-next'
  | 'swap-prev';

export type MagneticZoneKind = 'dock' | 'eject' | 'insert' | 'next' | 'prev';

export interface MagneticZoneFeedback {
  zone: MagneticZoneKind;
  pullStrength: number;
  label: string;
}

export interface DragTransformVisual {
  tx: number;
  ty: number;
  tz: number;
  rotateX: number;
  rotateY: number;
  rotateZ: number;
  scale: number;
  shadowElevation: number;
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Tactile hyperbolic rubber-band resistance for physical cassette dragging.
 */
export function applyRubberBand(delta: number, maxTravel: number): number {
  if (!Number.isFinite(delta) || maxTravel <= 0) return 0;
  const sign = delta < 0 ? -1 : 1;
  const abs = Math.abs(delta);
  const damped = (abs * maxTravel) / (abs + maxTravel * 0.82);
  return Number((sign * damped).toFixed(2));
}

/**
 * Semi-implicit Euler 2D underdamped spring integrator with safe dt clamping.
 */
export function stepSpring2D(
  state: Spring2DState,
  targetX: number,
  targetY: number,
  dtSec: number,
  config: SpringConfig = MAGNETIC_SPRING_CONFIG
): { state: Spring2DState; settled: boolean } {
  const dt = clamp(dtSec, 0.001, 0.032);
  const ax =
    (-config.stiffness * (state.x - targetX) - config.damping * state.vx) /
    config.mass;
  const ay =
    (-config.stiffness * (state.y - targetY) - config.damping * state.vy) /
    config.mass;

  const vx = state.vx + ax * dt;
  const vy = state.vy + ay * dt;
  const x = state.x + vx * dt;
  const y = state.y + vy * dt;

  const dist = Math.hypot(x - targetX, y - targetY);
  const speed = Math.hypot(vx, vy);

  if (dist < config.precision && speed < config.precision * 6) {
    return {
      state: { x: targetX, y: targetY, vx: 0, vy: 0 },
      settled: true,
    };
  }

  return {
    state: { x, y, vx, vy },
    settled: false,
  };
}

/**
 * Evaluates live magnetic zone guidance while the user drags the cassette.
 */
export function evaluateMagneticZone(params: {
  dx: number;
  dy: number;
  deckPhase: DeckPhase;
}): MagneticZoneFeedback {
  const { dx, dy, deckPhase } = params;
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);

  if (deckPhase === 'ejected') {
    if (dy >= 28 && absY >= absX * 0.85) {
      return {
        zone: 'insert',
        pullStrength: clamp((dy - 14) / 48, 0, 1),
        label: dy >= 42 ? '松手磁吸放入播放仓' : '继续下拉磁吸放入',
      };
    }
    if (dx <= -42 && absX > absY) {
      return {
        zone: 'next',
        pullStrength: clamp((absX - 24) / 56, 0, 1),
        label: '松手换下一盘磁带',
      };
    }
    if (dx >= 42 && absX > absY) {
      return {
        zone: 'prev',
        pullStrength: clamp((absX - 24) / 56, 0, 1),
        label: '松手换上一盘磁带',
      };
    }
    return {
      zone: 'dock',
      pullStrength: clamp(Math.hypot(dx, dy) / 60, 0.15, 0.85),
      label: '下拉放入 · 左右切盘',
    };
  }

  // Loaded cassette bay
  if (dy <= -40 && absY >= absX * 0.9) {
    return {
      zone: 'eject',
      pullStrength: clamp((absY - 22) / 48, 0, 1),
      label: dy <= -54 ? '松手弹出磁带' : '继续上拉弹出磁带',
    };
  }

  if (dx <= -48 && absX > absY * 1.1) {
    return {
      zone: 'next',
      pullStrength: clamp((absX - 28) / 56, 0, 1),
      label: dx <= -64 ? '松手换下一盘磁带' : '左滑切换下一盘',
    };
  }

  if (dx >= 48 && absX > absY * 1.1) {
    return {
      zone: 'prev',
      pullStrength: clamp((absX - 28) / 56, 0, 1),
      label: dx >= 64 ? '松手换上一盘磁带' : '右滑切换上一盘',
    };
  }

  const dist = Math.hypot(dx, dy);
  return {
    zone: 'dock',
    pullStrength: clamp(1 - dist / 95, 0.25, 1),
    label: '松手自动磁吸归位',
  };
}

/**
 * Resolves inertial release outcome using displacement + momentum projection.
 */
export function resolveCassetteGesture(params: {
  dx: number;
  dy: number;
  vx: number;
  vy: number;
  deckPhase: DeckPhase;
}): CassetteGestureAction {
  const { dx, dy, vx, vy, deckPhase } = params;
  // Inertial momentum projection (~140ms lookahead)
  const projectedX = dx + clamp(vx, -1200, 1200) * 0.14;
  const projectedY = dy + clamp(vy, -1200, 1200) * 0.14;
  const absX = Math.abs(projectedX);
  const absY = Math.abs(projectedY);

  if (deckPhase === 'ejected') {
    if (projectedY >= 42 && absY >= absX * 0.85) {
      return 'insert';
    }
    if (projectedX <= -66 && absX > absY) {
      return 'swap-next';
    }
    if (projectedX >= 66 && absX > absY) {
      return 'swap-prev';
    }
    return 'magnetic-snap';
  }

  if (deckPhase === 'loaded') {
    if (projectedY <= -56 && absY >= absX * 0.9) {
      return 'eject';
    }
    if (projectedX <= -70 && absX > absY * 1.05) {
      return 'swap-next';
    }
    if (projectedX >= 70 && absX > absY * 1.05) {
      return 'swap-prev';
    }
  }

  return 'magnetic-snap';
}

/**
 * Maps current spring/drag position & velocity into GPU 3D transform values.
 */
export function computeDragTransform(params: {
  x: number;
  y: number;
  vx: number;
  vy: number;
  isDragging: boolean;
}): DragTransformVisual {
  const { x, y, vx, vy, isDragging } = params;
  const dist = Math.hypot(x, y);
  const liftRatio = clamp(dist / 75 + (isDragging ? 0.22 : 0), 0, 1);

  const rotateY = clamp(x * 0.11 + vx * 0.008, -11, 11);
  const rotateX = clamp(-y * 0.1 - vy * 0.006, -10, 10);
  const rotateZ = clamp(x * 0.045 + vx * 0.004, -6.5, 6.5);
  const tz = Number((liftRatio * 22).toFixed(2));
  const scale = Number((1 + liftRatio * 0.025).toFixed(4));
  const shadowElevation = Number(liftRatio.toFixed(3));

  return {
    tx: Number(x.toFixed(2)),
    ty: Number(y.toFixed(2)),
    tz,
    rotateX: Number(rotateX.toFixed(2)),
    rotateY: Number(rotateY.toFixed(2)),
    rotateZ: Number(rotateZ.toFixed(2)),
    scale,
    shadowElevation,
  };
}
