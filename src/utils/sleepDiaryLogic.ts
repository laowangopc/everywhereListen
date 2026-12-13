import { formatDateKey } from './apiValidation';

export type SleepMood = 'sweet' | 'calm' | 'coaxed';

export interface SleepDiaryEntry {
  dateKey: string; // YYYY-MM-DD
  bedtime: string; // HH:mm
  mood: SleepMood;
  flowerEarned: boolean;
  storyTitle: string;
  note: string;
}

export interface SleepDiaryStats {
  monthFlowers: number;
  totalFlowers: number;
  currentStreak: number;
  sweetRatePct: number;
}

export interface AchievementBadge {
  id: string;
  title: string;
  subtitle: string;
  target: number;
  current: number;
  unlocked: boolean;
}

export interface CalendarCell {
  dateKey: string;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export const SLEEP_MOOD_META: Record<
  SleepMood,
  { label: string; emoji: string; short: string }
> = {
  sweet: { label: '甜甜入睡', emoji: '🌙', short: '甜甜睡' },
  calm: { label: '安稳好梦', emoji: '☁️', short: '安稳睡' },
  coaxed: { label: '轻哄入眠', emoji: '🧸', short: '轻哄睡' },
};

export const ALLOWED_SLEEP_MOODS: readonly SleepMood[] = [
  'sweet',
  'calm',
  'coaxed',
];

/**
 * Generates cozy default sleep diary entries for recent past days of the current
 * month while keeping today open so parents can tap to earn today's flower.
 */
export function buildInitialSleepDiary(
  today: Date = new Date()
): Record<string, SleepDiaryEntry> {
  const presets: Array<{
    daysAgo: number;
    bedtime: string;
    mood: SleepMood;
    storyTitle: string;
    note: string;
  }> = [
    {
      daysAgo: 1,
      bedtime: '21:05',
      mood: 'sweet',
      storyTitle: '《森林里的小刺猬》',
      note: '听完会唱歌的蘑菇自己乖乖闭眼睛啦，还说了晚安小鹿姐姐。',
    },
    {
      daysAgo: 2,
      bedtime: '21:15',
      mood: 'calm',
      storyTitle: '《小熊的秘密邮局》',
      note: '配合细雨白噪音和呼吸光环，不到十分钟就安稳睡着了。',
    },
    {
      daysAgo: 3,
      bedtime: '20:55',
      mood: 'sweet',
      storyTitle: '《小月亮不想睡觉》',
      note: '今天早早刷完牙躺进被窝，奖励一朵大大的小红花！',
    },
    {
      daysAgo: 4,
      bedtime: '21:20',
      mood: 'coaxed',
      storyTitle: '《深海里的泡泡鱼》',
      note: '向小鹿姐姐问了两个太空问题，轻拍后背一会儿就入睡了。',
    },
    {
      daysAgo: 5,
      bedtime: '21:00',
      mood: 'sweet',
      storyTitle: '《太空漫游小宇航员》',
      note: '抱着小熊听着星空音乐，全程没有踢被子，睡得可香了。',
    },
    {
      daysAgo: 7,
      bedtime: '21:10',
      mood: 'calm',
      storyTitle: '《森林里的小刺猬》',
      note: '听了一集就打哈欠，今晚护耳时长控制得刚刚好。',
    },
    {
      daysAgo: 9,
      bedtime: '20:50',
      mood: 'sweet',
      storyTitle: '《神秘电台信号》',
      note: '准时上床听晚安电台，主动要求开启夜间护眼模式。',
    },
  ];

  const entries: Record<string, SleepDiaryEntry> = {};
  for (const item of presets) {
    const d = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - item.daysAgo
    );
    const key = formatDateKey(d);
    entries[key] = {
      dateKey: key,
      bedtime: item.bedtime,
      mood: item.mood,
      flowerEarned: true,
      storyTitle: item.storyTitle,
      note: item.note,
    };
  }
  return entries;
}

/**
 * Builds the 7-column calendar cells for a given year and 0-based month.
 */
export function buildMonthCalendarCells(
  year: number,
  month: number,
  today: Date = new Date()
): CalendarCell[] {
  const firstDay = new Date(year, month, 1);
  const startWeekday = firstDay.getDay(); // 0 = Sun ... 6 = Sat
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const todayMidnight = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  ).getTime();
  const todayKey = formatDateKey(today);

  const cells: CalendarCell[] = [];

  // Leading days from previous month
  for (let i = startWeekday - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    const d = new Date(year, month - 1, day);
    const dateKey = formatDateKey(d);
    cells.push({
      dateKey,
      day,
      inCurrentMonth: false,
      isToday: dateKey === todayKey,
      isFuture: d.getTime() > todayMidnight,
    });
  }

  // Days in target month
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month, day);
    const dateKey = formatDateKey(d);
    cells.push({
      dateKey,
      day,
      inCurrentMonth: true,
      isToday: dateKey === todayKey,
      isFuture: d.getTime() > todayMidnight,
    });
  }

  // Trailing days to complete the final week row
  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const needed = 7 - remainder;
    for (let day = 1; day <= needed; day++) {
      const d = new Date(year, month + 1, day);
      const dateKey = formatDateKey(d);
      cells.push({
        dateKey,
        day,
        inCurrentMonth: false,
        isToday: dateKey === todayKey,
        isFuture: d.getTime() > todayMidnight,
      });
    }
  }

  return cells;
}

/**
 * Computes monthly & overall Little Red Flower counts, consecutive check-in streak,
 * and sweet/calm sleep rate.
 */
export function summarizeSleepDiary(
  entries: Record<string, SleepDiaryEntry>,
  year: number,
  month: number,
  today: Date = new Date()
): SleepDiaryStats {
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
  const allList = Object.values(entries);
  const monthList = allList.filter((e) => e.dateKey.startsWith(monthPrefix));

  const monthFlowers = monthList.filter((e) => e.flowerEarned).length;
  const totalFlowers = allList.filter((e) => e.flowerEarned).length;

  const calmOrSweet = allList.filter(
    (e) => e.mood === 'sweet' || e.mood === 'calm'
  ).length;
  const sweetRatePct =
    allList.length > 0 ? Math.round((calmOrSweet / allList.length) * 100) : 0;

  // Streak counts backwards starting from today if checked in, otherwise yesterday
  const todayKey = formatDateKey(today);
  let cursorOffset = entries[todayKey]?.flowerEarned ? 0 : 1;
  let currentStreak = 0;

  while (cursorOffset < 365) {
    const d = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - cursorOffset
    );
    const key = formatDateKey(d);
    if (entries[key]?.flowerEarned) {
      currentStreak += 1;
      cursorOffset += 1;
    } else {
      break;
    }
  }

  return {
    monthFlowers,
    totalFlowers,
    currentStreak,
    sweetRatePct,
  };
}

/**
 * Evaluates Little Red Flower achievement badges from sleep diary statistics.
 */
export function getSleepAchievements(stats: SleepDiaryStats): AchievementBadge[] {
  return [
    {
      id: 'early-sprout',
      title: '早睡小萌芽',
      subtitle: '累计 3 朵花',
      target: 3,
      current: Math.min(3, stats.totalFlowers),
      unlocked: stats.totalFlowers >= 3,
    },
    {
      id: 'dream-streak',
      title: '甜甜好梦王',
      subtitle: '连续 5 天打卡',
      target: 5,
      current: Math.min(5, stats.currentStreak),
      unlocked: stats.currentStreak >= 5,
    },
    {
      id: 'star-guardian',
      title: '晚安守护星',
      subtitle: '累计 10 朵花',
      target: 10,
      current: Math.min(10, stats.totalFlowers),
      unlocked: stats.totalFlowers >= 10,
    },
  ];
}

/**
 * Enforces Firestore blueprint boundaries on SleepDiaryEntry fields.
 */
export function sanitizeSleepDiaryEntry(entry: SleepDiaryEntry): SleepDiaryEntry {
  const validDate = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(entry.dateKey)
    ? entry.dateKey
    : formatDateKey();
  const validTime = /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(entry.bedtime)
    ? entry.bedtime
    : '21:00';
  const mood: SleepMood = (ALLOWED_SLEEP_MOODS as readonly string[]).includes(
    entry.mood
  )
    ? entry.mood
    : 'sweet';

  return {
    dateKey: validDate,
    bedtime: validTime,
    mood,
    flowerEarned: Boolean(entry.flowerEarned),
    storyTitle: (entry.storyTitle || '').trim().slice(0, 60) || '《晚安故事电台》',
    note: (entry.note || '').trim().slice(0, 120),
  };
}
