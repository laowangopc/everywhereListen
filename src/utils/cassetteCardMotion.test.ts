import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCassetteTilt,
  estimateTapeProgressRatio,
  getCassetteSpoolVisuals,
  isStoryMatchingTrack,
  RESTING_CASSETTE_TILT,
} from './cassetteCardMotion';
import { INITIAL_SHELF_STORIES } from '../data/stories';

test('computeCassetteTilt maps center and corners with clamped tilt angles and glare', () => {
  const center = computeCassetteTilt({
    pointerX: 150,
    pointerY: 100,
    rectLeft: 50,
    rectTop: 50,
    rectWidth: 200,
    rectHeight: 100,
    maxTiltDeg: 8,
  });
  assert.equal(center.rotateX, 0);
  assert.equal(center.rotateY, 0);
  assert.equal(center.liftY, -5);
  assert.equal(center.glareX, 50);
  assert.equal(center.glareY, 50);

  const topRight = computeCassetteTilt({
    pointerX: 300,
    pointerY: 0,
    rectLeft: 50,
    rectTop: 50,
    rectWidth: 200,
    rectHeight: 100,
    maxTiltDeg: 8,
  });
  assert.equal(topRight.rotateX, 8);
  assert.equal(topRight.rotateY, 8);
  assert.equal(topRight.glareX, 100);
  assert.equal(topRight.glareY, 0);
  assert.equal(RESTING_CASSETTE_TILT.liftY, 0);
});

test('isStoryMatchingTrack ignores Chinese book title punctuation', () => {
  assert.equal(
    isStoryMatchingTrack('森林里的小刺猬', '《森林里的小刺猬》'),
    true
  );
  assert.equal(
    isStoryMatchingTrack('深海两万里的秘密', '《森林里的小刺猬》'),
    false
  );
});

test('getCassetteSpoolVisuals spins active or engaged cassettes with asymmetric spool radii', () => {
  const hedgehog = INITIAL_SHELF_STORIES.find((s) => s.id === 'hedgehog')!;
  const star = INITIAL_SHELF_STORIES.find((s) => s.id === 'star')!;

  const activeSpools = getCassetteSpoolVisuals({
    story: hedgehog,
    currentTrackTitle: '《森林里的小刺猬》',
    isGlobalPlaying: true,
    isEngaged: false,
  });
  assert.equal(activeSpools.isSpinning, true);
  assert.equal(activeSpools.spinDurationSec, 3.8);
  assert.ok(activeSpools.rightTapeRadius > activeSpools.leftTapeRadius);

  const idleSpools = getCassetteSpoolVisuals({
    story: star,
    currentTrackTitle: '《森林里的小刺猬》',
    isGlobalPlaying: true,
    isEngaged: false,
  });
  assert.equal(idleSpools.isSpinning, false);
  assert.ok(estimateTapeProgressRatio(star) >= 0.22);

  const engagedSpools = getCassetteSpoolVisuals({
    story: star,
    currentTrackTitle: '《森林里的小刺猬》',
    isGlobalPlaying: false,
    isEngaged: true,
  });
  assert.equal(engagedSpools.isSpinning, true);
  assert.equal(engagedSpools.spinDurationSec, 2.2);
});
