import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatDateKey,
  sanitizeUserSettingsPayload,
  validateAiAskPayload,
} from './apiValidation';

test('validateAiAskPayload accepts valid child questions and normalizes whitespace', () => {
  const res = validateAiAskPayload({
    question: '  月亮   为什么  跟着我走？  ',
    style: 'explore',
    voice: '故事姐姐',
    currentStory: '《小刺猬的森林奇遇》',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.question, '月亮 为什么 跟着我走？');
    assert.equal(res.data.style, 'explore');
    assert.equal(res.data.voice, '故事姐姐');
    assert.equal(res.data.currentStory, '《小刺猬的森林奇遇》');
  }
});

test('validateAiAskPayload rejects empty or overly long questions and non-objects', () => {
  assert.equal(validateAiAskPayload(null).ok, false);
  assert.equal(validateAiAskPayload({ question: '   ' }).ok, false);
  assert.equal(validateAiAskPayload({ question: '问'.repeat(201) }).ok, false);
});

test('validateAiAskPayload falls back to allowlisted defaults for unknown style/voice', () => {
  const res = validateAiAskPayload({
    question: '小鱼会睡觉吗？',
    style: 'hacker_mode',
    voice: 'unknown_voice',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.style, 'gentle');
    assert.equal(res.data.voice, '温柔妈妈音');
  }
});

test('sanitizeUserSettingsPayload enforces Firestore blueprint bounds and deduplication', () => {
  const clean = sanitizeUserSettingsPayload({
    familyName: '家'.repeat(60),
    dailyLimit: 999,
    sleepLockEnabled: true,
    darkMode: false,
    autoNightEnabled: true,
    nightScheduleIdx: 9,
    selectedVoice: '温柔妈妈音',
    aiStyle: 'gentle',
    favoriteStoryIds: Array.from({ length: 30 }, (_, i) => `story_${i}`),
    cachedEpisodeKeys: Array.from({ length: 70 }, (_, i) => `ep_${i}`),
    mixerPreset: 'forest',
  });

  assert.equal(clean.familyName.length, 40);
  assert.equal(clean.dailyLimit, 90);
  assert.equal(clean.nightScheduleIdx, 2);
  assert.equal(clean.favoriteStoryIds.length, 20);
  assert.equal(clean.cachedEpisodeKeys.length, 50);
});

test('formatDateKey produces strict YYYY-MM-DD matching Firestore regex', () => {
  const key = formatDateKey(new Date(2026, 11, 5));
  assert.equal(key, '2026-12-05');
  assert.match(key, /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/);
});
