import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BREATHING_PRESETS,
  easeInOutSine,
  getBreathingCycleDurationMs,
  getBreathingPhaseState,
} from './breathingLogic';

test('getBreathingCycleDurationMs sums inhale, hold, and exhale durations accurately', () => {
  assert.equal(getBreathingCycleDurationMs(BREATHING_PRESETS.toddler), 8000);
  assert.equal(getBreathingCycleDurationMs(BREATHING_PRESETS.gentle), 10000);
  assert.equal(getBreathingCycleDurationMs(BREATHING_PRESETS.deep), 14000);
});

test('easeInOutSine clamps inputs and returns smooth endpoints', () => {
  assert.equal(easeInOutSine(-0.5), 0);
  assert.equal(easeInOutSine(0), 0);
  assert.ok(Math.abs(easeInOutSine(0.5) - 0.5) < 1e-6);
  assert.equal(easeInOutSine(1), 1);
  assert.equal(easeInOutSine(2), 1);
});

test('getBreathingPhaseState transitions cleanly across inhale, hold, exhale, and cycle wrap', () => {
  const preset = BREATHING_PRESETS.gentle; // 4s inhale, 2s hold, 4s exhale

  const start = getBreathingPhaseState(0, preset);
  assert.equal(start.phase, 'inhale');
  assert.equal(start.remainingSec, 4);
  assert.equal(start.completedCycles, 0);
  assert.ok(start.haloScale < 0.66);

  const midInhale = getBreathingPhaseState(2000, preset);
  assert.equal(midInhale.phase, 'inhale');
  assert.equal(midInhale.remainingSec, 2);
  assert.ok(midInhale.haloScale > start.haloScale && midInhale.haloScale < 1);

  const hold = getBreathingPhaseState(5000, preset);
  assert.equal(hold.phase, 'hold');
  assert.equal(hold.remainingSec, 1);
  assert.ok(hold.haloScale >= 1);

  const exhale = getBreathingPhaseState(8000, preset);
  assert.equal(exhale.phase, 'exhale');
  assert.equal(exhale.remainingSec, 2);
  assert.ok(exhale.haloScale < 1 && exhale.haloScale > 0.64);

  const nextCycle = getBreathingPhaseState(20500, preset);
  assert.equal(nextCycle.phase, 'inhale');
  assert.equal(nextCycle.completedCycles, 2);
});
