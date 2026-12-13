import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMechanicalFoleySteps,
  DECK_TIMING_MS,
  getDeckPhasePresentation,
} from './cassetteDeckLogic';

test('getDeckPhasePresentation resolves loaded, ejecting, ejected, and inserting states', () => {
  const playing = getDeckPhasePresentation('loaded', true);
  assert.equal(playing.canPlayAudio, true);
  assert.equal(playing.reelsSpinning, true);
  assert.equal(playing.doorOpen, false);
  assert.equal(playing.ejectButtonLabel, '弹出磁带');

  const paused = getDeckPhasePresentation('loaded', false);
  assert.equal(paused.canPlayAudio, true);
  assert.equal(paused.reelsSpinning, false);

  const ejecting = getDeckPhasePresentation('ejecting', false);
  assert.equal(ejecting.doorOpen, true);
  assert.equal(ejecting.cartridgeElevated, true);
  assert.equal(ejecting.isBusy, true);

  const ejected = getDeckPhasePresentation('ejected', false);
  assert.equal(ejected.doorOpen, true);
  assert.equal(ejected.canPlayAudio, false);
  assert.equal(ejected.ejectButtonLabel, '放入磁带');
  assert.equal(ejected.isBusy, false);

  const inserting = getDeckPhasePresentation('inserting', false);
  assert.equal(inserting.doorOpen, false);
  assert.equal(inserting.isBusy, true);
});

test('buildMechanicalFoleySteps outputs ordered, safe acoustic envelopes for eject, insert, and button', () => {
  for (const kind of ['eject', 'insert', 'button'] as const) {
    const steps = buildMechanicalFoleySteps(kind);
    assert.ok(steps.length >= 2);
    let prevOffset = -1;
    for (const s of steps) {
      assert.ok(s.offsetSec >= prevOffset);
      assert.ok(s.durationSec > 0 && s.durationSec <= 0.3);
      assert.ok(s.gain > 0 && s.gain <= 0.35);
      assert.ok(s.startFreq > 20 && s.endFreq > 20);
      prevOffset = s.offsetSec;
    }
  }
  assert.ok(DECK_TIMING_MS.ejectMs >= 300);
  assert.ok(DECK_TIMING_MS.insertMs >= 350);
});
