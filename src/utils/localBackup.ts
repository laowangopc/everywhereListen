import { AiHistoryRecord, AiStyle, AiVoiceOption } from '../types';
import {
  sanitizeSleepDiaryEntry,
  SleepDiaryEntry,
} from './sleepDiaryLogic';

export const BACKUP_APP_ID = 'story-walkman';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 512 * 1024; // 512 KB cap

const VALID_VOICES = new Set<AiVoiceOption>([
  '温柔妈妈音',
  '复古电台叔叔',
  '故事姐姐',
]);

export interface LocalBackupData {
  familyName: string;
  todayMinutes: number;
  dailyLimit: number;
  sleepLockEnabled: boolean;
  darkMode: boolean;
  autoNightEnabled: boolean;
  nightScheduleIdx: number;
  selectedVoice: AiVoiceOption;
  aiStyle: AiStyle;
  favoriteStoryIds: string[];
  cachedEpisodeKeys: string[];
  sleepDiaryEntries: Record<string, SleepDiaryEntry>;
  aiHistory: AiHistoryRecord[];
}

export interface StoryWalkmanBackupPayload {
  app: typeof BACKUP_APP_ID;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  data: LocalBackupData;
}

export type BackupParseResult =
  | {
      ok: true;
      data: LocalBackupData;
      summary: {
        diaryCount: number;
        favoriteCount: number;
        historyCount: number;
      };
    }
  | { ok: false; error: string };

export function buildBackupFilename(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `故事随身听_本地备份_${y}-${m}-${d}.json`;
}

export function buildLocalBackupPayload(
  data: LocalBackupData,
  exportedAt = new Date().toISOString()
): StoryWalkmanBackupPayload {
  return {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt,
    data,
  };
}

function clampInt(
  value: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function sanitizeStringArray(
  value: unknown,
  maxItems: number,
  maxLen: number
): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, maxLen);
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function parseAndValidateLocalBackup(
  rawJson: string
): BackupParseResult {
  if (typeof rawJson !== 'string' || !rawJson.trim()) {
    return { ok: false, error: '备份文件内容为空，请选择有效的 JSON 备份文件' };
  }
  if (rawJson.length > MAX_BACKUP_BYTES) {
    return { ok: false, error: '备份文件过大，请确认选择的是故事随身听导出文件' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: '备份文件格式损坏，无法解析 JSON' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: '备份数据结构无效' };
  }

  const root = parsed as Record<string, unknown>;
  if (root.app !== BACKUP_APP_ID) {
    return { ok: false, error: '该文件不是「故事随身听」生成的本地备份' };
  }
  if (
    !root.data ||
    typeof root.data !== 'object' ||
    Array.isArray(root.data)
  ) {
    return { ok: false, error: '备份缺少有效数据内容' };
  }

  const d = root.data as Record<string, unknown>;

  const rawFamilyName =
    typeof d.familyName === 'string' ? d.familyName.trim().slice(0, 40) : '';
  const familyName = rawFamilyName || '林小星的家庭电台';

  const selectedVoice: AiVoiceOption =
    typeof d.selectedVoice === 'string' &&
    VALID_VOICES.has(d.selectedVoice as AiVoiceOption)
      ? (d.selectedVoice as AiVoiceOption)
      : '温柔妈妈音';

  const aiStyle: AiStyle = d.aiStyle === 'explore' ? 'explore' : 'gentle';

  const favoriteStoryIds = sanitizeStringArray(d.favoriteStoryIds, 100, 64);
  const cachedEpisodeKeys = sanitizeStringArray(d.cachedEpisodeKeys, 500, 80);

  const sleepDiaryEntries: Record<string, SleepDiaryEntry> = {};
  if (
    d.sleepDiaryEntries &&
    typeof d.sleepDiaryEntries === 'object' &&
    !Array.isArray(d.sleepDiaryEntries)
  ) {
    const entriesObj = d.sleepDiaryEntries as Record<string, unknown>;
    let count = 0;
    for (const key of Object.keys(entriesObj)) {
      if (count >= 400) break;
      const candidate = entriesObj[key];
      if (!candidate || typeof candidate !== 'object') continue;
      const raw = candidate as Partial<SleepDiaryEntry>;
      const dateKey = typeof raw.dateKey === 'string' ? raw.dateKey.trim() : key;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) continue;
      const sanitized = sanitizeSleepDiaryEntry({
        dateKey,
        bedtime: typeof raw.bedtime === 'string' ? raw.bedtime : '21:00',
        mood:
          raw.mood === 'sweet' || raw.mood === 'calm' || raw.mood === 'coaxed'
            ? raw.mood
            : 'sweet',
        flowerEarned:
          typeof raw.flowerEarned === 'boolean' ? raw.flowerEarned : true,
        storyTitle: typeof raw.storyTitle === 'string' ? raw.storyTitle : '',
        note: typeof raw.note === 'string' ? raw.note : '',
      });
      sleepDiaryEntries[sanitized.dateKey] = sanitized;
      count += 1;
    }
  }

  const aiHistory: AiHistoryRecord[] = [];
  if (Array.isArray(d.aiHistory)) {
    for (const item of d.aiHistory) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Partial<AiHistoryRecord>;
      const q = typeof rec.q === 'string' ? rec.q.trim().slice(0, 200) : '';
      if (!q) continue;
      aiHistory.push({
        q,
        time:
          typeof rec.time === 'string' && rec.time.trim()
            ? rec.time.trim().slice(0, 32)
            : '历史记录',
        style: rec.style === '活泼探索' ? '活泼探索' : '温柔哄睡',
      });
      if (aiHistory.length >= 20) break;
    }
  }

  const normalized: LocalBackupData = {
    familyName,
    todayMinutes: clampInt(d.todayMinutes, 0, 240, 0),
    dailyLimit: clampInt(d.dailyLimit, 15, 90, 45),
    sleepLockEnabled:
      typeof d.sleepLockEnabled === 'boolean' ? d.sleepLockEnabled : true,
    darkMode: typeof d.darkMode === 'boolean' ? d.darkMode : false,
    autoNightEnabled:
      typeof d.autoNightEnabled === 'boolean' ? d.autoNightEnabled : false,
    nightScheduleIdx: clampInt(d.nightScheduleIdx, 0, 3, 0),
    selectedVoice,
    aiStyle,
    favoriteStoryIds,
    cachedEpisodeKeys,
    sleepDiaryEntries,
    aiHistory,
  };

  return {
    ok: true,
    data: normalized,
    summary: {
      diaryCount: Object.keys(sleepDiaryEntries).length,
      favoriteCount: favoriteStoryIds.length,
      historyCount: aiHistory.length,
    },
  };
}
