import {
  AiHistoryRecord,
  MixerTrack,
  NightSchedule,
  ShelfStory,
  Track,
  WeeklyListeningPoint,
  WeeklyPeriod,
} from '../types';

export const COVER_IMAGES = {
  hedgehog: '/src/assets/images/story_hedgehog_forest_1797088813581.jpg',
  moon: '/src/assets/images/story_little_moon_1797088817625.jpg',
  whale: '/src/assets/images/story_deep_sea_1797088817784.jpg',
  bear: '/src/assets/images/story_bear_mailbox_1797088820923.jpg',
  star: '/src/assets/images/story_space_astronaut_1797088820176.jpg',
  secretRadio: '/src/assets/images/story_secret_radio_1797088821442.jpg',
} as const;

export const INITIAL_TRACKS: Track[] = [
  {
    id: 'hedgehog-3',
    title: '《森林里的小刺猬》',
    sub: '第3集 · 寻找会唱歌的蘑菇',
    ep: '第 3 集',
    emoji: '🦔',
    cover: COVER_IMAGES.hedgehog,
    en: 'Autumn Forest Walk',
    cn: '秋日森林漫步 · 暖心伴读',
    bg: 'from-[#e5f1ea] via-[#d7eadf] to-[#c7e0d3]',
    duration: 765,
    current: 333,
  },
  {
    id: 'moon-1',
    title: '《晚安，小月亮》',
    sub: '第1集 · 星星被子盖好啦',
    ep: '第 1 集',
    emoji: '🌙',
    cover: COVER_IMAGES.moon,
    en: 'Goodnight Little Moon',
    cn: '星光摇篮曲 · 睡前安抚',
    bg: 'from-[#e6ecf8] via-[#d8e3f4] to-[#c7d6ee]',
    duration: 620,
    current: 95,
  },
  {
    id: 'whale-2',
    title: '《深海两万里的秘密》',
    sub: '第2集 · 会发光的灯笼鱼',
    ep: '第 2 集',
    emoji: '🐳',
    cover: COVER_IMAGES.whale,
    en: 'Deep Sea Adventure',
    cn: '十万个为什么 · 海洋探索',
    bg: 'from-[#daf2f0] via-[#c3e9e6] to-[#a9ded9]',
    duration: 840,
    current: 180,
  },
];

export const INITIAL_SHELF_STORIES: ShelfStory[] = [
  {
    id: 'bear',
    tape: 'TAPE-01 · SIDE A · 12集',
    title: '小熊帕丁的晚安信箱',
    meta: '3-5岁 · 睡前哄睡 · 45分钟',
    age: '3-5岁',
    theme: '睡前哄睡',
    emoji: '🐻',
    cover: COVER_IMAGES.bear,
    bg: 'bg-emerald-50',
    liked: false,
    desc: '小熊帕丁每天晚上都会收到森林小伙伴们的来信，每一个信封里都藏着一个温暖的晚安故事。当月光洒在木屋窗台，帕丁就会点亮小台灯，把这些温柔的信件一封一封读给大家听。',
    episodes: [
      { name: '第1集：寄给月亮的信', time: '07:40', progress: '已收听 100%', cached: true },
      { name: '第2集：小松鼠的松果枕头', time: '08:15', progress: '未收听', cached: false },
    ],
  },
  {
    id: 'whale',
    tape: 'TAPE-02 · SIDE B · 20集',
    title: '深海两万里的秘密',
    meta: '6-8岁 · 十万个为什么 · 68分钟',
    age: '6-8岁',
    theme: '十万个为什么',
    emoji: '🐳',
    cover: COVER_IMAGES.whale,
    bg: 'bg-teal-50',
    liked: true,
    desc: '潜入神秘的蓝色大海，认识会发光的灯笼鱼、聪明的章鱼先生，解答小朋友的海洋十万个为什么！每一集都有生动的水下音效，带你一起探索奇妙的珊瑚城堡。',
    episodes: [
      { name: '第1集：为什么海水是咸的', time: '09:10', progress: '已收听 80%', cached: true },
      { name: '第2集：会发光的灯笼鱼', time: '14:00', progress: '未收听', cached: false },
    ],
  },
  {
    id: 'hedgehog',
    tape: 'TAPE-03 · SIDE A · 8集',
    title: '森林里的小刺猬',
    meta: '3-5岁 · 自然童话 · 38分钟',
    age: '3-5岁',
    theme: '自然童话',
    emoji: '🦔',
    cover: COVER_IMAGES.hedgehog,
    bg: 'bg-orange-50',
    liked: true,
    desc: '秋天的森林里落满了金黄色的叶子，小刺猬背着红苹果，去寻找传说中会唱歌的蘑菇。一路上它遇见了打瞌睡的松鼠、爱收集露珠的蜘蛛，收获了满满的友谊与温暖。',
    episodes: [
      { name: '第1集：红苹果出发啦', time: '08:05', progress: '已收听 100%', cached: true },
      { name: '第3集：寻找会唱歌的蘑菇', time: '12:45', progress: '正在播放 43%', cached: true },
    ],
  },
  {
    id: 'star',
    tape: 'TAPE-04 · SIDE B · 15集',
    title: '小小宇航员的星空日记',
    meta: '9-12岁 · 科普冒险 · 75分钟',
    age: '9-12岁',
    theme: '科普冒险',
    emoji: '🚀',
    cover: COVER_IMAGES.star,
    bg: 'bg-slate-100',
    liked: false,
    desc: '坐上银色小飞船，飞过火星的红色峡谷和土星的漂亮光环，开启一场真实的宇宙科学大冒险。用孩子听得懂的语言，揭开黑洞、彗星和银河系的神秘面纱。',
    episodes: [
      { name: '第1集：土星光环是什么做的', time: '11:20', progress: '未收听', cached: false },
      { name: '第2集：月球上的脚印会消失吗', time: '10:45', progress: '未收听', cached: false },
    ],
  },
  {
    id: 'moon',
    tape: 'TAPE-05 · SIDE A · 10集',
    title: '晚安，小月亮',
    meta: '3-5岁 · 睡前哄睡 · 32分钟',
    age: '3-5岁',
    theme: '睡前哄睡',
    emoji: '🌙',
    cover: COVER_IMAGES.moon,
    bg: 'bg-indigo-50',
    liked: false,
    desc: '夜空里的小月亮轻轻哼起星光摇篮曲，帮小云朵盖好软绵绵的星星被子。轻柔缓慢的朗读节奏，特别适合低龄宝宝睡前安抚入眠。',
    episodes: [
      { name: '第1集：星星被子盖好啦', time: '06:50', progress: '已收听 40%', cached: true },
      { name: '第2集：云朵枕头的秘密', time: '07:15', progress: '未收听', cached: false },
    ],
  },
  {
    id: 'secret-radio',
    tape: 'FM 92.6 · 睡前电台 · 5集',
    title: '森林里的秘密电台',
    meta: '6-8岁 · 睡前哄睡 · 42分钟',
    age: '6-8岁',
    theme: '睡前哄睡',
    emoji: '🌙',
    cover: COVER_IMAGES.secretRadio,
    bg: 'bg-amber-50',
    liked: true,
    desc: '每当夜幕降临，老橡树洞里的复古电台就会准时亮起暖黄色的信号灯。跟着小松鼠主播一起收听奇幻晚安故事吧，轻柔风铃声伴你一夜好眠。',
    episodes: [
      { name: '第1集：松鼠邮差的夜班', time: '08:24', progress: '正在播放 65%', cached: true },
      { name: '第2集：猫头鹰博士的深夜问答', time: '09:15', progress: '已收听 30%', cached: false },
    ],
  },
];

export const INITIAL_MIXER_TRACKS: MixerTrack[] = [
  {
    id: 'cricket',
    name: '夏夜虫鸣',
    desc: '林间草丛轻鸣',
    icon: 'nights_stay',
    color: 'bg-primary-soft text-primary',
    active: true,
    vol: 45,
  },
  {
    id: 'fire',
    name: '温暖壁炉',
    desc: '噼啪木柴与暖焰',
    icon: 'local_fire_department',
    color: 'bg-amber-100/90 text-amber-700 dark:bg-amber-900/35 dark:text-amber-300',
    active: true,
    vol: 60,
  },
  {
    id: 'rain',
    name: '细雨沙沙',
    desc: '窗棂温柔雨滴声',
    icon: 'rainy',
    color: 'bg-secondary-soft text-secondary',
    active: false,
    vol: 35,
  },
  {
    id: 'lullaby',
    name: '轻柔摇篮曲',
    desc: '八音盒晚安旋律',
    icon: 'music_note',
    color: 'bg-sky-100/90 text-sky-700 dark:bg-sky-900/35 dark:text-sky-300',
    active: false,
    vol: 50,
  },
  {
    id: 'ocean',
    name: '深海海浪',
    desc: '潮汐涌动与海风',
    icon: 'waves',
    color: 'bg-cyan-100/90 text-cyan-700 dark:bg-cyan-900/35 dark:text-cyan-300',
    active: false,
    vol: 55,
  },
  {
    id: 'wind',
    name: '森林微风',
    desc: '松涛与落叶沙沙',
    icon: 'air',
    color: 'bg-emerald-100/90 text-emerald-700 dark:bg-emerald-900/35 dark:text-emerald-300',
    active: false,
    vol: 50,
  },
  {
    id: 'stream',
    name: '山涧溪流',
    desc: '潺潺流水与水滴',
    icon: 'water_drop',
    color: 'bg-teal-100/90 text-teal-700 dark:bg-teal-900/35 dark:text-teal-300',
    active: false,
    vol: 45,
  },
  {
    id: 'chime',
    name: '星空风铃',
    desc: '晚安玻璃风铃声',
    icon: 'auto_awesome',
    color: 'bg-violet-100/90 text-violet-700 dark:bg-violet-900/35 dark:text-violet-300',
    active: false,
    vol: 40,
  },
];

export const MIXER_PRESETS: Record<
  string,
  {
    label: string;
    emoji: string;
    tracks: Record<MixerTrack['id'], { active: boolean; vol: number }>;
  }
> = {
  'forest-night': {
    label: '森林夏夜',
    emoji: '🌲',
    tracks: {
      cricket: { active: true, vol: 55 },
      fire: { active: false, vol: 30 },
      rain: { active: false, vol: 25 },
      lullaby: { active: false, vol: 35 },
      ocean: { active: false, vol: 20 },
      wind: { active: true, vol: 60 },
      stream: { active: true, vol: 35 },
      chime: { active: false, vol: 30 },
    },
  },
  'deep-sea': {
    label: '深海潜航',
    emoji: '🐳',
    tracks: {
      cricket: { active: false, vol: 20 },
      fire: { active: false, vol: 20 },
      rain: { active: false, vol: 25 },
      lullaby: { active: false, vol: 35 },
      ocean: { active: true, vol: 72 },
      wind: { active: false, vol: 25 },
      stream: { active: true, vol: 40 },
      chime: { active: true, vol: 28 },
    },
  },
  'starry-sky': {
    label: '星光夜空',
    emoji: '🌙',
    tracks: {
      cricket: { active: true, vol: 35 },
      fire: { active: false, vol: 20 },
      rain: { active: false, vol: 20 },
      lullaby: { active: true, vol: 52 },
      ocean: { active: false, vol: 20 },
      wind: { active: true, vol: 38 },
      stream: { active: false, vol: 20 },
      chime: { active: true, vol: 58 },
    },
  },
  'rain-fire': {
    label: '雨夜壁炉',
    emoji: '🌧️',
    tracks: {
      cricket: { active: false, vol: 20 },
      fire: { active: true, vol: 68 },
      rain: { active: true, vol: 58 },
      lullaby: { active: false, vol: 30 },
      ocean: { active: false, vol: 20 },
      wind: { active: true, vol: 32 },
      stream: { active: false, vol: 20 },
      chime: { active: false, vol: 25 },
    },
  },
  'brook-meadow': {
    label: '溪畔花香',
    emoji: '💧',
    tracks: {
      cricket: { active: true, vol: 42 },
      fire: { active: false, vol: 20 },
      rain: { active: false, vol: 25 },
      lullaby: { active: false, vol: 30 },
      ocean: { active: false, vol: 20 },
      wind: { active: true, vol: 48 },
      stream: { active: true, vol: 68 },
      chime: { active: true, vol: 30 },
    },
  },
  'sweet-lullaby': {
    label: '温柔摇篮',
    emoji: '🎵',
    tracks: {
      cricket: { active: true, vol: 28 },
      fire: { active: false, vol: 30 },
      rain: { active: true, vol: 28 },
      lullaby: { active: true, vol: 65 },
      ocean: { active: false, vol: 20 },
      wind: { active: false, vol: 25 },
      stream: { active: false, vol: 20 },
      chime: { active: true, vol: 42 },
    },
  },
};

export const AI_QA_BANK = {
  dinosaur: {
    label: '为什么恐龙会灭绝呀？',
    emoji: '🦕',
    q: '为什么恐龙会灭绝呀？',
    gentle:
      '很久很久以前，有一颗大大的小行星撞到了地球，扬起了厚厚的灰尘遮住了太阳，地球变得好冷好冷，恐龙找不到食物就慢慢消失啦。现在它们变成了博物馆里的化石，安安静静地睡在那里呢。',
    explore:
      '哇，这个问题超酷！大约6600万年前，一颗像城市一样大的小行星撞击了地球，掀起了遮天蔽日的尘埃！地球进入漫长的“冬天”，不过有一小部分长羽毛的小恐龙进化成了今天的小鸟哦！',
  },
  moon: {
    label: '月亮为什么会跟着我走？',
    emoji: '🌙',
    q: '月亮为什么会跟着我走？',
    gentle:
      '其实月亮离我们非常非常远，无论你走多远，它和你的角度几乎不会变，就像一位温柔的夜空好朋友，一直悄悄陪着你散步、护送你回家睡觉哦！',
    explore:
      '哈哈，这是个有趣的科学小现象！因为月亮离地球足足有38万公里远，相比之下我们散步走的距离太小啦，所以从你的眼睛看过去，月亮就像一直跟着你跑一样！',
  },
  hedgehog: {
    label: '小刺猬冬天睡在哪里？',
    emoji: '🦔',
    q: '小刺猬冬天睡在哪里？',
    gentle:
      '小刺猬会在软绵绵的落叶堆下面，或者暖呼呼的树洞里铺一张干草床，把自己蜷成毛茸茸的小球，盖好落叶被子，舒舒服服地冬眠到春天！',
    explore:
      '小刺猬可是厉害的建筑师！冬天来临前，它会收集好多干燥的树叶和苔藓，在树根下搭一个防风又保暖的小窝，心跳还会变慢来节省能量呢！',
  },
} as const;

export const INITIAL_AI_HISTORY: AiHistoryRecord[] = [
  { time: '20:24', q: '为什么恐龙会灭绝呀？', style: '温柔哄睡' },
  { time: '昨天 20:15', q: '月亮为什么会跟着我走？', style: '温柔哄睡' },
  { time: '前天 19:50', q: '小刺猬冬天睡在哪里？', style: '活泼探索' },
];

export const NIGHT_SCHEDULES: NightSchedule[] = [
  { label: '20:00 - 次日 07:00', startMin: 20 * 60, endMin: 7 * 60 },
  { label: '19:30 - 次日 07:00', startMin: 19 * 60 + 30, endMin: 7 * 60 },
  { label: '21:00 - 次日 06:30', startMin: 21 * 60, endMin: 6 * 60 + 30 },
];

export const WEEKLY_LISTENING_DATA: Record<
  WeeklyPeriod,
  WeeklyListeningPoint[]
> = {
  thisWeek: [
    { day: '周一', minutes: 25, bedtime: '20:45', topStory: '《小熊帕丁的晚安信箱》' },
    { day: '周二', minutes: 30, bedtime: '20:35', topStory: '《森林里的秘密电台》' },
    { day: '周三', minutes: 22, bedtime: '20:50', topStory: '《晚安，小月亮》' },
    { day: '周四', minutes: 34, bedtime: '20:30', topStory: '《深海两万里的秘密》' },
    { day: '周五', minutes: 28, bedtime: '20:40', topStory: '《森林里的小刺猬》' },
    { day: '周六', minutes: 36, bedtime: '21:00', topStory: '《小小宇航员的星空日记》' },
    { day: '周日', minutes: 35, bedtime: '20:30', topStory: '《森林里的小刺猬》' },
  ],
  lastWeek: [
    { day: '周一', minutes: 20, bedtime: '20:55', topStory: '《晚安，小月亮》' },
    { day: '周二', minutes: 24, bedtime: '20:45', topStory: '《小熊帕丁的晚安信箱》' },
    { day: '周三', minutes: 30, bedtime: '20:35', topStory: '《深海两万里的秘密》' },
    { day: '周四', minutes: 22, bedtime: '20:50', topStory: '《森林里的秘密电台》' },
    { day: '周五', minutes: 35, bedtime: '20:40', topStory: '《森林里的小刺猬》' },
    { day: '周六', minutes: 40, bedtime: '21:05', topStory: '《深海两万里的秘密》' },
    { day: '周日', minutes: 25, bedtime: '20:35', topStory: '《晚安，小月亮》' },
  ],
};

export const DEER_AVATAR_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrDMhhuPuV2l2JcwphKOCFInh6fQNrmPJOQiDBkyx8owrP_9yIOxMwPV3KN6OlQ_pEtzTijkCbSiev6TmgloR-oU2jGXvdVUUypRhiwPU-GDBEkhOcrxU0h0PxLj9-ZVDXuJy4KWpDzwZv-H6O4DzL3dS61g6h19xRHq9OnFeBX0GSWNcZBoiPSfTMLQFvGhmV3ED0eImSScmEKzxgTWs8wGAjXPgeqBn2N2_id4n1Q';

export { formatTime } from '../utils/storyLogic';
