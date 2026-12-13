import { AiStyle, AiVoiceOption } from '../types';

export const ALLOWED_AI_STYLES: readonly AiStyle[] = ['gentle', 'explore'];
export const ALLOWED_AI_VOICES: readonly AiVoiceOption[] = [
  '温柔妈妈音',
  '复古电台叔叔',
  '故事姐姐',
];

export interface ValidatedAskPayload {
  question: string;
  style: AiStyle;
  voice: AiVoiceOption;
  currentStory?: string;
}

export type AskValidationResult =
  | { ok: true; data: ValidatedAskPayload }
  | { ok: false; error: string };

/**
 * Pure validator for POST /api/ai/ask requests.
 * Enforces strict types, trimmed lengths, and allowlisted enums.
 */
export function validateAiAskPayload(body: unknown): AskValidationResult {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: '请求格式不正确，请提交 JSON 对象。' };
  }

  const raw = body as Record<string, unknown>;
  if (typeof raw.question !== 'string') {
    return { ok: false, error: '请输入你想问小鹿的问题。' };
  }

  const question = raw.question.trim().replace(/\s+/g, ' ');
  if (question.length === 0) {
    return { ok: false, error: '问题内容不能为空哦。' };
  }
  if (question.length > 200) {
    return { ok: false, error: '问题太长啦，请控制在 200 字以内。' };
  }

  const style: AiStyle =
    raw.style === 'explore' || raw.style === 'gentle' ? raw.style : 'gentle';

  const voice: AiVoiceOption =
    typeof raw.voice === 'string' &&
    (ALLOWED_AI_VOICES as readonly string[]).includes(raw.voice)
      ? (raw.voice as AiVoiceOption)
      : '温柔妈妈音';

  let currentStory: string | undefined;
  if (typeof raw.currentStory === 'string') {
    const trimmedStory = raw.currentStory.trim();
    if (trimmedStory.length > 0) {
      currentStory = trimmedStory.slice(0, 80);
    }
  }

  return {
    ok: true,
    data: {
      question,
      style,
      voice,
      currentStory,
    },
  };
}

/**
 * Enforces blueprint volumetric limits on outgoing Firestore UserSettings fields.
 */
export function sanitizeUserSettingsPayload(input: {
  familyName: string;
  dailyLimit: number;
  sleepLockEnabled: boolean;
  darkMode: boolean;
  autoNightEnabled: boolean;
  nightScheduleIdx: number;
  selectedVoice: AiVoiceOption;
  aiStyle: AiStyle;
  favoriteStoryIds: string[];
  cachedEpisodeKeys: string[];
  mixerPreset: string;
}) {
  const cleanFamily = input.familyName.trim().slice(0, 40) || '林小星的家庭电台';
  const clampedLimit = Math.max(15, Math.min(90, Math.round(input.dailyLimit)));
  const clampedSchedule = Math.max(0, Math.min(2, Math.round(input.nightScheduleIdx)));
  const voice: AiVoiceOption = (ALLOWED_AI_VOICES as readonly string[]).includes(
    input.selectedVoice
  )
    ? input.selectedVoice
    : '温柔妈妈音';
  const style: AiStyle = (ALLOWED_AI_STYLES as readonly string[]).includes(
    input.aiStyle
  )
    ? input.aiStyle
    : 'gentle';

  const favoriteStoryIds = Array.from(
    new Set(
      input.favoriteStoryIds
        .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        .map((id) => id.trim().slice(0, 64))
    )
  ).slice(0, 20);

  const cachedEpisodeKeys = Array.from(
    new Set(
      input.cachedEpisodeKeys
        .filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
        .map((k) => k.trim().slice(0, 64))
    )
  ).slice(0, 50);

  const mixerPreset = input.mixerPreset.trim().slice(0, 24) || 'forest';

  return {
    familyName: cleanFamily,
    dailyLimit: clampedLimit,
    sleepLockEnabled: Boolean(input.sleepLockEnabled),
    darkMode: Boolean(input.darkMode),
    autoNightEnabled: Boolean(input.autoNightEnabled),
    nightScheduleIdx: clampedSchedule,
    selectedVoice: voice,
    aiStyle: style,
    favoriteStoryIds,
    cachedEpisodeKeys,
    mixerPreset,
  };
}

/**
 * Formats a Date into a YYYY-MM-DD key matching the Firestore ListeningLog pattern.
 */
export function formatDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
