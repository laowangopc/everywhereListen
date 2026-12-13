import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStarlightDimState,
  generateStarField,
  STARLIGHT_DIM_WINDOW_SEC,
} from './starlightDimLogic';

test('computeStarlightDimState stays inactive outside final minute or when disabled', () => {
  const aboveMinute = computeStarlightDimState({
    timerRunning: true,
    timerSeconds: 120,
    sleepScreenOff: false,
    enabled: true,
    dismissed: false,
  });
  assert.equal(aboveMinute.phase, 'inactive');
  assert.equal(aboveMinute.visible, false);

  const paused = computeStarlightDimState({
    timerRunning: false,
    timerSeconds: 30,
    sleepScreenOff: false,
    enabled: true,
    dismissed: false,
  });
  assert.equal(paused.phase, 'inactive');

  const disabled = computeStarlightDimState({
    timerRunning: true,
    timerSeconds: 20,
    sleepScreenOff: false,
    enabled: false,
    dismissed: false,
  });
  assert.equal(disabled.phase, 'inactive');
  assert.equal(disabled.visible, false);
});

test('computeStarlightDimState progressively darkens backdrop across final 60s and enters sleeping state at 0', () => {
  const start = computeStarlightDimState({
    timerRunning: true,
    timerSeconds: STARLIGHT_DIM_WINDOW_SEC,
    sleepScreenOff: false,
    enabled: true,
    dismissed: false,
  });
  const mid = computeStarlightDimState({
    timerRunning: true,
    timerSeconds: 30,
    sleepScreenOff: false,
    enabled: true,
    dismissed: false,
  });
  const late = computeStarlightDimState({
    timerRunning: true,
    timerSeconds: 5,
    sleepScreenOff: false,
    enabled: true,
    dismissed: false,
  });
  const sleeping = computeStarlightDimState({
    timerRunning: false,
    timerSeconds: 0,
    sleepScreenOff: true,
    enabled: true,
    dismissed: false,
  });

  assert.equal(start.phase, 'dimming');
  assert.equal(start.visible, true);
  assert.equal(mid.phase, 'dimming');
  assert.equal(late.phase, 'dimming');
  assert.equal(sleeping.phase, 'sleeping');
  assert.equal(sleeping.visible, true);

  assert.ok(start.backdropOpacity < mid.backdropOpacity);
  assert.ok(mid.backdropOpacity < late.backdropOpacity);
  assert.ok(late.backdropOpacity < sleeping.backdropOpacity);
  assert.ok(start.brightnessPct > mid.brightnessPct);
  assert.ok(mid.brightnessPct > late.brightnessPct);
  assert.equal(sleeping.brightnessPct, 0);
  // Star layer dims gracefully during final seconds and sleeping screen-off
  assert.ok(mid.starOpacity > sleeping.starOpacity);
});

test('computeStarlightDimState supports minimizing during dimming without disabling final screen-off', () => {
  const minimized = computeStarlightDimState({
    timerRunning: true,
    timerSeconds: 40,
    sleepScreenOff: false,
    enabled: true,
    dismissed: true,
  });
  assert.equal(minimized.phase, 'dimming');
  assert.equal(minimized.visible, false);
  assert.equal(minimized.minimized, true);

  const sleepingStillShows = computeStarlightDimState({
    timerRunning: false,
    timerSeconds: 0,
    sleepScreenOff: true,
    enabled: true,
    dismissed: true,
  });
  assert.equal(sleepingStillShows.phase, 'sleeping');
  assert.equal(sleepingStillShows.visible, true);
});

test('generateStarField creates deterministic bounded star coordinates', () => {
  const starsA = generateStarField(42);
  const starsB = generateStarField(42);
  assert.equal(starsA.length, 42);
  assert.deepEqual(starsA, starsB);
  for (const s of starsA) {
    assert.ok(s.xPct >= 4 && s.xPct <= 96);
    assert.ok(s.yPct >= 4 && s.yPct <= 80);
    assert.ok(s.sizePx >= 1.4 && s.sizePx <= 4);
    assert.ok(s.twinkleDurationSec >= 2.6);
  }
});
