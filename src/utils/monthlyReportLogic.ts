import {
  getSleepAchievements,
  SLEEP_MOOD_META,
  SleepDiaryEntry,
  summarizeSleepDiary,
} from './sleepDiaryLogic';

export interface MonthlyGrowthReport {
  year: number;
  month: number; // 0-based
  monthLabel: string;
  fileDateSlug: string;
  familyName: string;
  dailyLimit: number;
  monthFlowers: number;
  currentStreak: number;
  sweetRatePct: number;
  averageBedtime: string;
  estimatedMonthMinutes: number;
  topStoryTitle: string;
  unlockedBadges: string[];
  highlightEntries: Array<{
    dateLabel: string;
    bedtime: string;
    moodLabel: string;
    note: string;
  }>;
  warmComment: string;
}

/**
 * Converts HH:mm bedtime string to minutes since noon-shifted midnight so late
 * bedtimes (e.g. 00:15) average accurately with evening bedtimes (e.g. 21:30).
 */
export function bedtimeToEveningMinutes(bedtime: string): number {
  const parts = bedtime.split(':');
  if (parts.length !== 2) return 21 * 60;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 21 * 60;
  // Hours 00..05 count as after-midnight (24..29)
  const adjustedHour = h < 6 ? h + 24 : h;
  return adjustedHour * 60 + m;
}

/**
 * Formats evening-shifted minutes back into HH:mm.
 */
export function formatMinutesToClock(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Aggregates sleep diary entries and family listening preferences into a
 * structured monthly baby sleep growth report ready for visual card rendering.
 */
export function buildMonthlyGrowthReport(params: {
  entries: Record<string, SleepDiaryEntry>;
  year: number;
  month: number;
  familyName: string;
  dailyLimit: number;
  todayMinutes: number;
  fallbackStoryTitle: string;
  today?: Date;
}): MonthlyGrowthReport {
  const {
    entries,
    year,
    month,
    familyName,
    dailyLimit,
    todayMinutes,
    fallbackStoryTitle,
    today = new Date(),
  } = params;

  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
  const monthLabel = `${year}年${month + 1}月`;
  const fileDateSlug = `${year}-${String(month + 1).padStart(2, '0')}`;

  const stats = summarizeSleepDiary(entries, year, month, today);
  const achievements = getSleepAchievements(stats);
  const unlockedBadges = achievements
    .filter((b) => b.unlocked)
    .map((b) => b.title);

  const monthEntries = Object.values(entries)
    .filter((e) => e.dateKey.startsWith(monthPrefix))
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  // Average bedtime across the month
  let averageBedtime = '21:05';
  if (monthEntries.length > 0) {
    const sum = monthEntries.reduce(
      (acc, e) => acc + bedtimeToEveningMinutes(e.bedtime),
      0
    );
    averageBedtime = formatMinutesToClock(sum / monthEntries.length);
  }

  // Most frequently enjoyed bedtime story
  const storyCounts = new Map<string, number>();
  monthEntries.forEach((e) => {
    const title = e.storyTitle.trim();
    if (title) {
      storyCounts.set(title, (storyCounts.get(title) || 0) + 1);
    }
  });
  let topStoryTitle = fallbackStoryTitle;
  let maxStoryCount = 0;
  storyCounts.forEach((count, title) => {
    if (count > maxStoryCount) {
      maxStoryCount = count;
      topStoryTitle = title;
    }
  });

  // Estimated total monthly bedtime story listening minutes
  const avgPerNight = Math.min(dailyLimit, Math.max(24, todayMinutes));
  const estimatedMonthMinutes = Math.max(
    todayMinutes,
    monthEntries.length * avgPerNight
  );

  // Pick up to 2 heartwarming highlights with non-empty notes
  const highlightEntries = monthEntries
    .filter((e) => e.note.trim().length > 0)
    .slice(0, 2)
    .map((e) => {
      const [, mStr, dStr] = e.dateKey.split('-');
      return {
        dateLabel: `${Number(mStr)}月${Number(dStr)}日`,
        bedtime: e.bedtime,
        moodLabel: SLEEP_MOOD_META[e.mood].label,
        note: e.note.trim(),
      };
    });

  let warmComment: string;
  if (stats.currentStreak >= 5 && stats.sweetRatePct >= 80) {
    warmComment = `本月宝贝表现超棒！已连续 ${stats.currentStreak} 天乖乖打卡好眠，在柔和的晚安故事与呼吸陪伴下养成了稳定的睡前节律。`;
  } else if (stats.monthFlowers >= 3) {
    warmComment = `这个月已经收集了 ${stats.monthFlowers} 朵小红花，每一次温柔的晚安故事和睡前深呼吸，都在帮宝贝更安心地进入甜美梦乡。`;
  } else {
    warmComment = `新的一月刚刚启程，坚持每天睡前听一集温暖童话并点亮小红花，很快就能看到宝贝更安稳的睡眠习惯啦。`;
  }

  return {
    year,
    month,
    monthLabel,
    fileDateSlug,
    familyName: familyName.trim() || '林小星的家庭电台',
    dailyLimit,
    monthFlowers: stats.monthFlowers,
    currentStreak: stats.currentStreak,
    sweetRatePct: stats.sweetRatePct,
    averageBedtime,
    estimatedMonthMinutes,
    topStoryTitle,
    unlockedBadges,
    highlightEntries,
    warmComment,
  };
}
