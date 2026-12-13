export type ViewId =
  | 'view-player'
  | 'view-ai'
  | 'view-shelf'
  | 'view-profile'
  | 'view-detail'
  | 'view-timer';

export type ModalId =
  | 'modal-sleep-tip'
  | 'modal-clear-cache'
  | 'modal-cache-confirm'
  | 'modal-share'
  | 'modal-weekly-report'
  | 'modal-favorites'
  | 'modal-recent';

export interface Track {
  id: string;
  title: string;
  sub: string;
  ep: string;
  emoji: string;
  cover: string;
  en: string;
  cn: string;
  bg: string;
  duration: number;
  current: number;
}

export interface Episode {
  name: string;
  time: string;
  progress: string;
  cached: boolean;
}

export type StoryTheme =
  | '睡前哄睡'
  | '自然童话'
  | '十万个为什么'
  | '科普冒险';

export interface ShelfStory {
  id: string;
  tape: string;
  title: string;
  meta: string;
  age: string;
  theme: StoryTheme;
  emoji: string;
  cover: string;
  bg: string;
  liked: boolean;
  desc: string;
  episodes: Episode[];
}

export type AmbientTrackId =
  | 'cricket'
  | 'fire'
  | 'rain'
  | 'lullaby'
  | 'ocean'
  | 'wind'
  | 'stream'
  | 'chime';

export type StoryFoleyId =
  | 'owl'
  | 'whale'
  | 'bubble'
  | 'page'
  | 'chime-spark'
  | 'footsteps';

export interface MixerTrack {
  id: AmbientTrackId;
  name: string;
  desc: string;
  icon: string;
  color: string;
  active: boolean;
  vol: number;
}

export interface AiHistoryRecord {
  time: string;
  q: string;
  style: string;
}

export interface NightSchedule {
  label: string;
  startMin: number;
  endMin: number;
}

export interface WeeklyListeningPoint {
  day: string;
  minutes: number;
  bedtime: string;
  topStory: string;
}

export type WeeklyPeriod = 'thisWeek' | 'lastWeek';
export type AiStyle = 'gentle' | 'explore';
export type AiVoiceOption = '温柔妈妈音' | '复古电台叔叔' | '故事姐姐';
