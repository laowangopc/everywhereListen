import {
  MixerTrack,
  NightSchedule,
  ShelfStory,
  WeeklyListeningPoint,
} from '../types';

export function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export const SHELF_AGE_FILTERS = ['全部', '3-5岁', '6-8岁', '9-12岁'] as const;

export const SHELF_THEME_FILTERS = [
  '全部主题',
  '睡前哄睡',
  '自然童话',
  '十万个为什么',
  '科普冒险',
] as const;

export function inferStoryTheme(story: Pick<ShelfStory, 'theme' | 'meta'>): string {
  if (story.theme) return story.theme;
  if (story.meta.includes('自然童话')) return '自然童话';
  if (story.meta.includes('十万个为什么')) return '十万个为什么';
  if (story.meta.includes('科普冒险')) return '科普冒险';
  return '睡前哄睡';
}

export function filterShelfStories(
  stories: ShelfStory[],
  query: string,
  ageFilter: string,
  themeFilter: string = '全部主题'
): ShelfStory[] {
  const normalized = query.trim().toLowerCase();
  return stories.filter((s) => {
    const matchAge = ageFilter === '全部' || s.age === ageFilter;
    const resolvedTheme = inferStoryTheme(s);
    const matchTheme =
      themeFilter === '全部主题' || resolvedTheme === themeFilter;
    const matchQuery =
      !normalized ||
      s.title.toLowerCase().includes(normalized) ||
      s.tape.toLowerCase().includes(normalized) ||
      s.meta.toLowerCase().includes(normalized) ||
      resolvedTheme.toLowerCase().includes(normalized);
    return matchAge && matchTheme && matchQuery;
  });
}

export function isWithinNightSchedule(
  schedule: NightSchedule,
  date: Date = new Date()
): boolean {
  const nowMin = date.getHours() * 60 + date.getMinutes();
  if (schedule.startMin > schedule.endMin) {
    return nowMin >= schedule.startMin || nowMin < schedule.endMin;
  }
  return nowMin >= schedule.startMin && nowMin < schedule.endMin;
}

export function clampDailyLimit(current: number, delta: number): number {
  return Math.max(15, Math.min(90, current + delta));
}

export function calculateListeningProgress(
  listenedMinutes: number,
  dailyLimit: number
): { remain: number; percent: number } {
  const safeLimit = Math.max(1, dailyLimit);
  const remain = Math.max(0, safeLimit - listenedMinutes);
  const percent = Math.min(100, Math.round((listenedMinutes / safeLimit) * 100));
  return { remain, percent };
}

export function formatMixerSummary(tracks: MixerTrack[]): string {
  const activeNames = tracks.filter((m) => m.active).map((m) => m.name);
  return activeNames.length > 0 ? activeNames.join(' · ') : '未开启任何白噪音';
}

export function summarizeWeeklyListening(
  points: WeeklyListeningPoint[],
  dailyLimit: number
): {
  totalMinutes: number;
  totalHoursLabel: string;
  avgMinutes: number;
  peakDay: string;
  peakMinutes: number;
  withinLimitDays: number;
} {
  if (points.length === 0) {
    return {
      totalMinutes: 0,
      totalHoursLabel: '0.0',
      avgMinutes: 0,
      peakDay: '-',
      peakMinutes: 0,
      withinLimitDays: 0,
    };
  }
  const totalMinutes = points.reduce((sum, p) => sum + p.minutes, 0);
  const avgMinutes = Math.round(totalMinutes / points.length);
  const peak = points.reduce((best, p) =>
    p.minutes > best.minutes ? p : best
  );
  const withinLimitDays = points.filter((p) => p.minutes <= dailyLimit).length;
  return {
    totalMinutes,
    totalHoursLabel: (totalMinutes / 60).toFixed(1),
    avgMinutes,
    peakDay: peak.day,
    peakMinutes: peak.minutes,
    withinLimitDays,
  };
}
