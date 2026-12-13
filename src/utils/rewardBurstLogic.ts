export type RewardParticleShape = 'coin' | 'flower' | 'star' | 'confetti';

export interface RewardParticle {
  id: number;
  shape: RewardParticleShape;
  color: string;
  tx: number;
  ty: number;
  rotationDeg: number;
  scale: number;
  delayMs: number;
  durationMs: number;
}

export const DAILY_CHECKIN_COINS = 5;

export const BADGE_REWARD_COINS: Record<string, number> = {
  'early-sprout': 10,
  'dream-streak': 20,
  'star-guardian': 30,
};

export function getBadgeRewardCoins(badgeId: string): number {
  return BADGE_REWARD_COINS[badgeId] ?? 10;
}

export function calculateTotalRewardCoins(
  claimedBadgeIds: readonly string[],
  totalFlowers: number
): number {
  const uniqueBadges = new Set(claimedBadgeIds);
  let badgeCoins = 0;
  uniqueBadges.forEach((id) => {
    badgeCoins += getBadgeRewardCoins(id);
  });
  return Math.max(0, totalFlowers) * DAILY_CHECKIN_COINS + badgeCoins;
}

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const PARTICLE_COLORS: Record<RewardParticleShape, readonly string[]> = {
  coin: ['#f5b82e', '#ffd452', '#e89d1c'],
  flower: ['#ef6d4d', '#f4896a', '#e05836'],
  star: ['#ffd15c', '#53a88e', '#f28261'],
  confetti: ['#287a64', '#ee7958', '#f5b82e', '#6cc4a8'],
};

/**
 * Generates an upward-biased radial scatter of gold coins, mini red flowers,
 * stars, and confetti for celebratory reward claiming.
 */
export function generateRewardParticles(
  count: number = 24,
  seedOffset: number = 1
): RewardParticle[] {
  const safeCount = Math.max(8, Math.min(40, Math.floor(count)));
  const shapes: RewardParticleShape[] = [
    'coin',
    'flower',
    'star',
    'coin',
    'confetti',
    'star',
  ];

  const particles: RewardParticle[] = [];
  for (let i = 0; i < safeCount; i += 1) {
    const r1 = seededUnit(seedOffset * 97 + i * 13 + 1);
    const r2 = seededUnit(seedOffset * 97 + i * 13 + 2);
    const r3 = seededUnit(seedOffset * 97 + i * 13 + 3);

    const shape = shapes[i % shapes.length];
    const palette = PARTICLE_COLORS[shape];
    const color = palette[Math.floor(r1 * palette.length) % palette.length];

    // Evenly distributed radial angle with organic jitter
    const baseAngle = (i / safeCount) * Math.PI * 2;
    const angle = baseAngle + (r1 - 0.5) * 0.32;
    const distance = 46 + r2 * 74; // 46px to 120px scatter radius

    const tx = Math.round(Math.cos(angle) * distance);
    // Slight upward fountain bias so particles arch gracefully above the button
    const ty = Math.round(Math.sin(angle) * distance - 24);
    const rotationDeg = Math.round((r3 - 0.5) * 420);
    const scale = Math.round((0.78 + r2 * 0.48) * 100) / 100;
    const delayMs = Math.round(r1 * 80);
    const durationMs = Math.round(640 + r3 * 240);

    particles.push({
      id: i,
      shape,
      color,
      tx,
      ty,
      rotationDeg,
      scale,
      delayMs,
      durationMs,
    });
  }

  return particles;
}

export interface CoinChimeNote {
  offsetSec: number;
  freq: number;
  overtoneFreq: number;
  durationSec: number;
  gain: number;
}

/**
 * Produces bright metallic gold coin chime envelopes for Web Audio synthesis.
 */
export function buildCoinAudioNotes(
  kind: 'coin' | 'jackpot'
): CoinChimeNote[] {
  if (kind === 'coin') {
    // Classic bright two-tone coin pickup shimmer (B5 -> E6)
    return [
      {
        offsetSec: 0,
        freq: 987.77,
        overtoneFreq: 1995.3,
        durationSec: 0.14,
        gain: 0.17,
      },
      {
        offsetSec: 0.075,
        freq: 1318.51,
        overtoneFreq: 2663.4,
        durationSec: 0.34,
        gain: 0.2,
      },
    ];
  }

  // Celebratory rising golden coin cascade for milestone badge claims
  return [
    {
      offsetSec: 0,
      freq: 783.99, // G5
      overtoneFreq: 1583.7,
      durationSec: 0.12,
      gain: 0.15,
    },
    {
      offsetSec: 0.065,
      freq: 987.77, // B5
      overtoneFreq: 1995.3,
      durationSec: 0.14,
      gain: 0.17,
    },
    {
      offsetSec: 0.13,
      freq: 1318.51, // E6
      overtoneFreq: 2663.4,
      durationSec: 0.2,
      gain: 0.19,
    },
    {
      offsetSec: 0.205,
      freq: 1567.98, // G6
      overtoneFreq: 3167.3,
      durationSec: 0.42,
      gain: 0.21,
    },
  ];
}
