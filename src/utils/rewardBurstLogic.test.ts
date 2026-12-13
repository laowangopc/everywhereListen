import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCoinAudioNotes,
  calculateTotalRewardCoins,
  DAILY_CHECKIN_COINS,
  generateRewardParticles,
  getBadgeRewardCoins,
} from './rewardBurstLogic';

test('calculateTotalRewardCoins sums deduplicated badge rewards and daily flower coins', () => {
  assert.equal(getBadgeRewardCoins('early-sprout'), 10);
  assert.equal(getBadgeRewardCoins('dream-streak'), 20);
  assert.equal(getBadgeRewardCoins('star-guardian'), 30);

  const coins = calculateTotalRewardCoins(
    ['early-sprout', 'early-sprout', 'dream-streak'],
    7
  );
  assert.equal(coins, 7 * DAILY_CHECKIN_COINS + 10 + 20);
});

test('generateRewardParticles creates bounded radial bursts with varied shapes', () => {
  const particles = generateRewardParticles(24, 3);
  assert.equal(particles.length, 24);
  const shapes = new Set(particles.map((p) => p.shape));
  assert.ok(shapes.has('coin'));
  assert.ok(shapes.has('flower'));
  assert.ok(shapes.has('star'));
  assert.ok(shapes.has('confetti'));

  for (const p of particles) {
    assert.ok(Math.abs(p.tx) <= 130);
    assert.ok(p.ty >= -160 && p.ty <= 120);
    assert.ok(p.durationMs >= 600 && p.durationMs <= 920);
  }
});

test('buildCoinAudioNotes produces ascending bright coin chime notes', () => {
  const single = buildCoinAudioNotes('coin');
  assert.equal(single.length, 2);
  assert.ok(single[1].freq > single[0].freq);

  const jackpot = buildCoinAudioNotes('jackpot');
  assert.equal(jackpot.length, 4);
  for (let i = 1; i < jackpot.length; i += 1) {
    assert.ok(jackpot[i].offsetSec > jackpot[i - 1].offsetSec);
    assert.ok(jackpot[i].freq > jackpot[i - 1].freq);
  }
});
