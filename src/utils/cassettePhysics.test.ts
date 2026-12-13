import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyRubberBand,
  computeDragTransform,
  evaluateMagneticZone,
  resolveCassetteGesture,
  stepSpring2D,
} from './cassettePhysics';

test('applyRubberBand preserves sign, monotonicity, and bounded travel', () => {
  assert.equal(applyRubberBand(0, 110), 0);
  const small = applyRubberBand(30, 110);
  const large = applyRubberBand(300, 110);
  assert.ok(small > 0 && small < large);
  assert.ok(large < 110);
  assert.equal(applyRubberBand(-40, 110), -applyRubberBand(40, 110));
});

test('stepSpring2D carries inertial velocity and converges smoothly to magnetic dock origin', () => {
  let current = { x: 52, y: -34, vx: 220, vy: -140 };
  let settled = false;
  for (let i = 0; i < 180; i++) {
    const step = stepSpring2D(current, 0, 0, 1 / 60);
    current = step.state;
    if (step.settled) {
      settled = true;
      break;
    }
  }
  assert.equal(settled, true);
  assert.equal(current.x, 0);
  assert.equal(current.y, 0);
});

test('resolveCassetteGesture handles inertial flicks and magnetic snap actions cleanly', () => {
  // Small drag snaps magnetically back to bay
  assert.equal(
    resolveCassetteGesture({ dx: 24, dy: 16, vx: 0, vy: 0, deckPhase: 'loaded' }),
    'magnetic-snap'
  );
  // Upward drag or fast upward flick ejects cassette
  assert.equal(
    resolveCassetteGesture({ dx: 4, dy: -32, vx: 0, vy: -260, deckPhase: 'loaded' }),
    'eject'
  );
  // Left flick swaps to next cassette, right flick swaps to previous
  assert.equal(
    resolveCassetteGesture({ dx: -52, dy: 4, vx: -260, vy: 0, deckPhase: 'loaded' }),
    'swap-next'
  );
  assert.equal(
    resolveCassetteGesture({ dx: 52, dy: 4, vx: 260, vy: 0, deckPhase: 'loaded' }),
    'swap-prev'
  );
  // Downward drag while ejected magnetically docks/inserts
  assert.equal(
    resolveCassetteGesture({ dx: 0, dy: 48, vx: 0, vy: 120, deckPhase: 'ejected' }),
    'insert'
  );
});

test('evaluateMagneticZone and computeDragTransform produce bounded labels and 3D tilt', () => {
  const dockZone = evaluateMagneticZone({ dx: 18, dy: 12, deckPhase: 'loaded' });
  assert.equal(dockZone.zone, 'dock');
  assert.equal(dockZone.label, '松手自动磁吸归位');

  const ejectZone = evaluateMagneticZone({ dx: 0, dy: -60, deckPhase: 'loaded' });
  assert.equal(ejectZone.zone, 'eject');
  assert.ok(ejectZone.pullStrength > 0.7);

  const insertZone = evaluateMagneticZone({ dx: 0, dy: 50, deckPhase: 'ejected' });
  assert.equal(insertZone.zone, 'insert');
  assert.equal(insertZone.label, '松手磁吸放入播放仓');

  const visual = computeDragTransform({
    x: 65,
    y: -45,
    vx: 400,
    vy: -300,
    isDragging: true,
  });
  assert.ok(visual.rotateY > 0 && visual.rotateY <= 11);
  assert.ok(visual.rotateX > 0 && visual.rotateX <= 10);
  assert.ok(visual.scale >= 1 && visual.scale <= 1.03);
  assert.ok(visual.tz > 0 && visual.tz <= 22);
});
