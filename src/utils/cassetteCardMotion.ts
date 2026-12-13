import { ShelfStory } from '../types';

export interface CassetteTiltInput {
  pointerX: number;
  pointerY: number;
  rectLeft: number;
  rectTop: number;
  rectWidth: number;
  rectHeight: number;
  maxTiltDeg?: number;
}

export interface CassetteTiltState {
  rotateX: number;
  rotateY: number;
  liftY: number;
  glareX: number;
  glareY: number;
}

export const RESTING_CASSETTE_TILT: CassetteTiltState = {
  rotateX: 0,
  rotateY: 0,
  liftY: 0,
  glareX: 50,
  glareY: 20,
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round2(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Computes physical 3D perspective tilt, floating lift, and specular sheen
 * coordinates for a cassette card from pointer coordinates within its bounds.
 */
export function computeCassetteTilt(
  input: CassetteTiltInput
): CassetteTiltState {
  const maxTilt = input.maxTiltDeg ?? 7;
  const safeWidth = Math.max(1, input.rectWidth);
  const safeHeight = Math.max(1, input.rectHeight);

  const normX = clamp((input.pointerX - input.rectLeft) / safeWidth, 0, 1);
  const normY = clamp((input.pointerY - input.rectTop) / safeHeight, 0, 1);

  // Center-origin [-1, 1]
  const offsetX = normX * 2 - 1;
  const offsetY = normY * 2 - 1;

  return {
    rotateX: round2(-offsetY * maxTilt),
    rotateY: round2(offsetX * maxTilt),
    liftY: -5,
    glareX: round2(normX * 100),
    glareY: round2(normY * 100),
  };
}

/**
 * Estimates magnetic tape spool pack ratio [0.25, 0.85] on the left supply reel
 * based on story episode progress so each cassette displays authentic asymmetric spools.
 */
export function estimateTapeProgressRatio(
  story: Pick<ShelfStory, 'id' | 'episodes'>
): number {
  const percentages: number[] = [];
  for (const ep of story.episodes) {
    const match = ep.progress.match(/(\d{1,3})%/);
    if (match) {
      percentages.push(clamp(Number(match[1]), 0, 100) / 100);
    } else {
      percentages.push(0);
    }
  }
  if (percentages.length > 0) {
    const avg =
      percentages.reduce((sum, v) => sum + v, 0) / percentages.length;
    if (avg > 0) {
      return round2(clamp(avg, 0.18, 0.85));
    }
  }
  // Deterministic gentle variety for unlistened cassettes
  let hash = 0;
  for (let i = 0; i < story.id.length; i += 1) {
    hash = (hash * 31 + story.id.charCodeAt(i)) % 100;
  }
  return round2(0.22 + (hash % 45) / 100);
}

/**
 * Matches whether a shelf story corresponds to the currently loaded player track.
 */
export function isStoryMatchingTrack(
  storyTitle: string,
  currentTrackTitle: string
): boolean {
  const cleanTrack = currentTrackTitle.replace(/[《》\s]/g, '');
  const cleanStory = storyTitle.replace(/[《》\s]/g, '');
  return cleanStory.length > 0 && cleanTrack === cleanStory;
}

export interface CassetteSpoolVisuals {
  isSpinning: boolean;
  spinDurationSec: number;
  leftTapeRadius: number;
  rightTapeRadius: number;
}

/**
 * Resolves reel spin state, speed, and left/right magnetic tape pack radii
 * (in SVG units inside a 28x28 reel viewBox) for realistic playback physics.
 */
export function getCassetteSpoolVisuals(params: {
  story: Pick<ShelfStory, 'id' | 'title' | 'episodes'>;
  currentTrackTitle: string;
  isGlobalPlaying: boolean;
  isEngaged: boolean;
}): CassetteSpoolVisuals {
  const isCurrent = isStoryMatchingTrack(
    params.story.title,
    params.currentTrackTitle
  );
  const progress = estimateTapeProgressRatio(params.story);
  // As tape plays from left supply reel to right take-up reel, left shrinks and right grows
  const leftTapeRadius = round2(12.2 - progress * 3.0);
  const rightTapeRadius = round2(9.2 + progress * 3.0);

  if (params.isEngaged) {
    return {
      isSpinning: true,
      spinDurationSec: 2.2,
      leftTapeRadius,
      rightTapeRadius,
    };
  }

  if (isCurrent && params.isGlobalPlaying) {
    return {
      isSpinning: true,
      spinDurationSec: 3.8,
      leftTapeRadius,
      rightTapeRadius,
    };
  }

  return {
    isSpinning: false,
    spinDurationSec: 3.8,
    leftTapeRadius,
    rightTapeRadius,
  };
}
