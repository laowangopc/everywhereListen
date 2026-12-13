import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildInitialSleepDiary,
  buildMonthCalendarCells,
  getSleepAchievements,
  sanitizeSleepDiaryEntry,
  summarizeSleepDiary,
} from './sleepDiaryLogic';

test('buildMonthCalendarCells produces complete 7-column weeks with today and future markers', () => {
  const today = new Date(2026, 11, 12); // 2026-12-12
  const cells = buildMonthCalendarCells(2026, 11, today);

  assert.equal(cells.length % 7, 0);
  const inMonth = cells.filter((c) => c.inCurrentMonth);
  assert.equal(inMonth.length, 31);

  const todayCell = cells.find((c) => c.dateKey === '2026-12-12');
  assert.ok(todayCell);
  assert.equal(todayCell.isToday, true);
  assert.equal(todayCell.isFuture, false);

  const futureCell = cells.find((c) => c.dateKey === '2026-12-15');
  assert.ok(futureCell);
  assert.equal(futureCell.isFuture, true);
});

test('summarizeSleepDiary computes monthly flowers, streak from yesterday/today, and sweet rate', () => {
  const today = new Date(2026, 11, 12);
  const entries = buildInitialSleepDiary(today);
  const stats = summarizeSleepDiary(entries, 2026, 11, today);

  // Initial diary has daysAgo 1,2,3,4,5,7,9 (all in Dec 2026) -> 7 flowers, streak 5
  assert.equal(stats.monthFlowers, 7);
  assert.equal(stats.totalFlowers, 7);
  assert.equal(stats.currentStreak, 5);
  assert.ok(stats.sweetRatePct >= 80 && stats.sweetRatePct <= 100);

  // Checking in today increases streak to 6 and monthFlowers to 8
  entries['2026-12-12'] = {
    dateKey: '2026-12-12',
    bedtime: '21:00',
    mood: 'sweet',
    flowerEarned: true,
    storyTitle: '《森林里的小刺猬》',
    note: '乖乖入睡啦',
  };
  const updated = summarizeSleepDiary(entries, 2026, 11, today);
  assert.equal(updated.monthFlowers, 8);
  assert.equal(updated.currentStreak, 6);
});

test('getSleepAchievements unlocks badges based on flower and streak thresholds', () => {
  const badges = getSleepAchievements({
    monthFlowers: 7,
    totalFlowers: 7,
    currentStreak: 5,
    sweetRatePct: 86,
  });
  assert.equal(badges[0].unlocked, true); // >= 3 flowers
  assert.equal(badges[1].unlocked, true); // >= 5 day streak
  assert.equal(badges[2].unlocked, false); // < 10 flowers
});

test('sanitizeSleepDiaryEntry enforces blueprint regex, enums, and length limits', () => {
  const clean = sanitizeSleepDiaryEntry({
    dateKey: 'invalid-date',
    bedtime: '99:99',
    mood: 'invalid' as 'sweet',
    flowerEarned: true,
    storyTitle: '故'.repeat(80),
    note: '记'.repeat(200),
  });
  assert.match(clean.dateKey, /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/);
  assert.equal(clean.bedtime, '21:00');
  assert.equal(clean.mood, 'sweet');
  assert.equal(clean.storyTitle.length, 60);
  assert.equal(clean.note.length, 120);
});
