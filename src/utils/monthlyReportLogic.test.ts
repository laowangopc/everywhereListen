import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bedtimeToEveningMinutes,
  buildMonthlyGrowthReport,
  formatMinutesToClock,
} from './monthlyReportLogic';
import { buildInitialSleepDiary } from './sleepDiaryLogic';

test('bedtimeToEveningMinutes and formatMinutesToClock handle evening and after-midnight wrap', () => {
  const m1 = bedtimeToEveningMinutes('23:30');
  const m2 = bedtimeToEveningMinutes('00:30');
  const avg = (m1 + m2) / 2;
  assert.equal(formatMinutesToClock(avg), '00:00');
  assert.equal(formatMinutesToClock(bedtimeToEveningMinutes('21:05')), '21:05');
});

test('buildMonthlyGrowthReport aggregates flowers, average bedtime, top story, badges, and highlights', () => {
  const today = new Date(2026, 11, 12);
  const entries = buildInitialSleepDiary(today);
  const report = buildMonthlyGrowthReport({
    entries,
    year: 2026,
    month: 11,
    familyName: '林小星的家庭电台',
    dailyLimit: 45,
    todayMinutes: 35,
    fallbackStoryTitle: '《森林里的小刺猬》',
    today,
  });

  assert.equal(report.monthLabel, '2026年12月');
  assert.equal(report.fileDateSlug, '2026-12');
  assert.equal(report.monthFlowers, 7);
  assert.equal(report.currentStreak, 5);
  assert.match(report.averageBedtime, /^2[01]:[0-5][0-9]$/);
  assert.equal(report.topStoryTitle, '《森林里的小刺猬》');
  assert.ok(report.unlockedBadges.includes('早睡小萌芽'));
  assert.ok(report.unlockedBadges.includes('甜甜好梦王'));
  assert.equal(report.highlightEntries.length, 2);
  assert.ok(report.estimatedMonthMinutes >= 200);
});
