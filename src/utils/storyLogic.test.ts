import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateListeningProgress,
  clampDailyLimit,
  filterShelfStories,
  formatMixerSummary,
  formatTime,
  isWithinNightSchedule,
  summarizeWeeklyListening,
} from './storyLogic';
import {
  INITIAL_MIXER_TRACKS,
  INITIAL_SHELF_STORIES,
  WEEKLY_LISTENING_DATA,
} from '../data/stories';

test('formatTime formats minutes and seconds with zero padding', () => {
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(333), '05:33');
  assert.equal(formatTime(765), '12:45');
  assert.equal(formatTime(-10), '00:00');
});

test('filterShelfStories filters by age, theme, and search query', () => {
  const all = filterShelfStories(INITIAL_SHELF_STORIES, '', '全部', '全部主题');
  assert.equal(all.length, 6);

  const age3to5 = filterShelfStories(INITIAL_SHELF_STORIES, '', '3-5岁', '全部主题');
  assert.equal(age3to5.length, 3);
  assert.ok(age3to5.every((s) => s.age === '3-5岁'));

  const bedtimeTheme = filterShelfStories(INITIAL_SHELF_STORIES, '', '全部', '睡前哄睡');
  assert.equal(bedtimeTheme.length, 3);
  assert.ok(bedtimeTheme.every((s) => s.theme === '睡前哄睡'));

  const combined = filterShelfStories(INITIAL_SHELF_STORIES, '', '3-5岁', '睡前哄睡');
  assert.equal(combined.length, 2);
  assert.deepEqual(
    combined.map((s) => s.id),
    ['bear', 'moon']
  );

  const noMatch = filterShelfStories(INITIAL_SHELF_STORIES, '', '9-12岁', '自然童话');
  assert.equal(noMatch.length, 0);

  const tapeMatch = filterShelfStories(INITIAL_SHELF_STORIES, 'TAPE-02', '全部');
  assert.equal(tapeMatch.length, 1);
  assert.equal(tapeMatch[0].id, 'whale');
});

test('isWithinNightSchedule handles overnight window correctly', () => {
  const schedule = { label: '20:00 - 次日 07:00', startMin: 1200, endMin: 420 };
  assert.equal(isWithinNightSchedule(schedule, new Date(2026, 0, 1, 21, 15)), true);
  assert.equal(isWithinNightSchedule(schedule, new Date(2026, 0, 1, 3, 30)), true);
  assert.equal(isWithinNightSchedule(schedule, new Date(2026, 0, 1, 14, 0)), false);
});

test('clampDailyLimit and calculateListeningProgress enforce bounds', () => {
  assert.equal(clampDailyLimit(45, 5), 50);
  assert.equal(clampDailyLimit(15, -10), 15);
  assert.equal(clampDailyLimit(90, 10), 90);

  const progress = calculateListeningProgress(35, 45);
  assert.equal(progress.remain, 10);
  assert.equal(progress.percent, 78);
});

test('formatMixerSummary joins active track names or shows fallback', () => {
  assert.equal(formatMixerSummary(INITIAL_MIXER_TRACKS), '夏夜虫鸣 · 温暖壁炉');
  const muted = INITIAL_MIXER_TRACKS.map((t) => ({ ...t, active: false }));
  assert.equal(formatMixerSummary(muted), '未开启任何白噪音');
});

test('summarizeWeeklyListening computes total, average, peak, and limit compliance', () => {
  const thisWeek = summarizeWeeklyListening(WEEKLY_LISTENING_DATA.thisWeek, 45);
  assert.equal(thisWeek.totalMinutes, 210);
  assert.equal(thisWeek.totalHoursLabel, '3.5');
  assert.equal(thisWeek.avgMinutes, 30);
  assert.equal(thisWeek.peakDay, '周六');
  assert.equal(thisWeek.peakMinutes, 36);
  assert.equal(thisWeek.withinLimitDays, 7);

  const strictLimit = summarizeWeeklyListening(WEEKLY_LISTENING_DATA.thisWeek, 30);
  assert.equal(strictLimit.withinLimitDays, 4);
});
