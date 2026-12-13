import { AmbientTrackId, MixerTrack, StoryFoleyId } from '../types';

export interface StoryFoleyDescriptor {
  id: StoryFoleyId;
  label: string;
  subtitle: string;
  icon: string;
  accentClass: string;
  durationMs: number;
  peakFreqHz: number;
}

export const STORY_FOLEY_EFFECTS: StoryFoleyDescriptor[] = [
  {
    id: 'owl',
    label: '猫头鹰',
    subtitle: '林间咕咕声',
    icon: 'visibility',
    accentClass: 'text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-900/35',
    durationMs: 1150,
    peakFreqHz: 410,
  },
  {
    id: 'whale',
    label: '鲸鱼吟唱',
    subtitle: '深海空灵回响',
    icon: 'water',
    accentClass: 'text-cyan-700 dark:text-cyan-300 bg-cyan-100/80 dark:bg-cyan-900/35',
    durationMs: 1650,
    peakFreqHz: 278,
  },
  {
    id: 'bubble',
    label: '海底泡泡',
    subtitle: '咕噜上浮音效',
    icon: 'bubble_chart',
    accentClass: 'text-sky-700 dark:text-sky-300 bg-sky-100/80 dark:bg-sky-900/35',
    durationMs: 780,
    peakFreqHz: 960,
  },
  {
    id: 'page',
    label: '翻书沙沙',
    subtitle: '绘本轻翻纸页',
    icon: 'auto_stories',
    accentClass: 'text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-900/35',
    durationMs: 320,
    peakFreqHz: 2400,
  },
  {
    id: 'chime-spark',
    label: '魔法星光',
    subtitle: '竖琴闪烁音效',
    icon: 'auto_awesome',
    accentClass: 'text-violet-700 dark:text-violet-300 bg-violet-100/80 dark:bg-violet-900/35',
    durationMs: 1200,
    peakFreqHz: 1568,
  },
  {
    id: 'footsteps',
    label: '落叶脚步',
    subtitle: '秋林踩叶沙沙',
    icon: 'footprint',
    accentClass: 'text-orange-700 dark:text-orange-300 bg-orange-100/80 dark:bg-orange-900/35',
    durationMs: 760,
    peakFreqHz: 2200,
  },
];

export type SoundscapePresetKey =
  | 'forest-night'
  | 'deep-sea'
  | 'starry-sky'
  | 'rain-fire'
  | 'brook-meadow'
  | 'sweet-lullaby';

export function mergeStoredMixerTracks(
  stored: unknown,
  defaults: MixerTrack[]
): MixerTrack[] {
  if (!Array.isArray(stored)) return defaults;

  const byId = new Map<AmbientTrackId, { active?: boolean; vol?: number }>();
  for (const item of stored) {
    if (item && typeof item === 'object' && 'id' in item) {
      const rec = item as { id?: unknown; active?: unknown; vol?: unknown };
      if (typeof rec.id === 'string') {
        byId.set(rec.id as AmbientTrackId, {
          active: typeof rec.active === 'boolean' ? rec.active : undefined,
          vol:
            typeof rec.vol === 'number' && Number.isFinite(rec.vol)
              ? Math.max(0, Math.min(100, Math.round(rec.vol)))
              : undefined,
        });
      }
    }
  }

  return defaults.map((def) => {
    const saved = byId.get(def.id);
    if (!saved) return def;
    return {
      ...def,
      active: saved.active ?? def.active,
      vol: saved.vol ?? def.vol,
    };
  });
}

export function getRecommendedSceneForTrack(
  trackTitle: string
): SoundscapePresetKey {
  const normalized = trackTitle.trim();
  if (
    normalized.includes('深海') ||
    normalized.includes('海洋') ||
    normalized.includes('鲸')
  ) {
    return 'deep-sea';
  }
  if (
    normalized.includes('月亮') ||
    normalized.includes('星空') ||
    normalized.includes('宇航员') ||
    normalized.includes('星')
  ) {
    return 'starry-sky';
  }
  if (
    normalized.includes('小熊') ||
    normalized.includes('信箱') ||
    normalized.includes('电台')
  ) {
    return 'rain-fire';
  }
  if (normalized.includes('溪') || normalized.includes('小河')) {
    return 'brook-meadow';
  }
  return 'forest-night';
}

export function buildSoundscapeStatusSummary(
  tracks: MixerTrack[],
  enabled: boolean
): {
  activeCount: number;
  summaryText: string;
  statusLabel: string;
} {
  const active = tracks.filter((t) => t.active);
  const activeCount = active.length;
  if (activeCount === 0) {
    return {
      activeCount: 0,
      summaryText: '点击开启多轨拟真环境音与互动音效',
      statusLabel: '待开启',
    };
  }
  const previewNames = active.slice(0, 3).map((t) => t.name);
  const suffix = activeCount > 3 ? ` 等${activeCount}轨` : '';
  return {
    activeCount,
    summaryText: `${previewNames.join(' · ')}${suffix}`,
    statusLabel: enabled ? '播放中' : `已选 ${activeCount} 轨`,
  };
}
