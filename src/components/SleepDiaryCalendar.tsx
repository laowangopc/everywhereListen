import React, { useEffect, useMemo, useRef, useState } from 'react';
import { formatDateKey } from '../utils/apiValidation';
import { rewardAudio } from '../utils/rewardAudio';
import {
  calculateTotalRewardCoins,
  DAILY_CHECKIN_COINS,
  generateRewardParticles,
  getBadgeRewardCoins,
} from '../utils/rewardBurstLogic';
import {
  AchievementBadge,
  buildMonthCalendarCells,
  getSleepAchievements,
  sanitizeSleepDiaryEntry,
  SLEEP_MOOD_META,
  SleepDiaryEntry,
  SleepMood,
  summarizeSleepDiary,
} from '../utils/sleepDiaryLogic';
import { ActiveRewardBurst, RewardBurstOverlay } from './RewardBurstOverlay';

interface SleepDiaryCalendarProps {
  entries: Record<string, SleepDiaryEntry>;
  currentStoryTitle: string;
  onSaveEntry: (entry: SleepDiaryEntry) => void;
  onShowToast?: (msg: string) => void;
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'] as const;
const QUICK_BEDTIMES = ['20:30', '21:00', '21:30', '22:00'] as const;

const RedFlowerSvg: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="6.2" r="4.1" fill="#ef6d4d" />
    <circle cx="17.5" cy="10.2" r="4.1" fill="#e55c3a" />
    <circle cx="15.4" cy="16.7" r="4.1" fill="#f27a58" />
    <circle cx="8.6" cy="16.7" r="4.1" fill="#e55c3a" />
    <circle cx="6.5" cy="10.2" r="4.1" fill="#ef6d4d" />
    <circle cx="12" cy="12" r="3.7" fill="#ffd466" />
    <circle cx="11.1" cy="11.1" r="1.1" fill="#fff7d6" />
  </svg>
);

function formatChineseDateLabel(dateKey: string, todayKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  return dateKey === todayKey ? `${month}月${day}日 · 今天` : `${month}月${day}日`;
}

export const SleepDiaryCalendar: React.FC<SleepDiaryCalendarProps> = ({
  entries,
  currentStoryTitle,
  onSaveEntry,
  onShowToast,
}) => {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => formatDateKey(today), [today]);

  const containerRef = useRef<HTMLDivElement>(null);
  const diaryHeaderRef = useRef<HTMLDivElement>(null);
  const burstSeqRef = useRef(0);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [isEditing, setIsEditing] = useState(false);
  const [poppedDateKey, setPoppedDateKey] = useState<string | null>(null);
  const [claimedBadgeIds, setClaimedBadgeIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('story_walkman_claimed_rewards_v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string')
        : [];
    } catch {
      return [];
    }
  });
  const [bursts, setBursts] = useState<ActiveRewardBurst[]>([]);
  const [coinPopping, setCoinPopping] = useState(false);

  const selectedEntry = entries[selectedDateKey];

  const [draftBedtime, setDraftBedtime] = useState('21:00');
  const [draftMood, setDraftMood] = useState<SleepMood>('sweet');
  const [draftNote, setDraftNote] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'story_walkman_claimed_rewards_v1',
        JSON.stringify(claimedBadgeIds)
      );
    } catch {}
  }, [claimedBadgeIds]);

  // Sync composer fields whenever selected date or its stored entry changes
  useEffect(() => {
    if (selectedEntry) {
      setDraftBedtime(selectedEntry.bedtime);
      setDraftMood(selectedEntry.mood);
      setDraftNote(selectedEntry.note);
      setIsEditing(false);
    } else {
      setDraftBedtime('21:00');
      setDraftMood('sweet');
      setDraftNote('');
      setIsEditing(true);
    }
  }, [selectedDateKey, selectedEntry]);

  const calendarCells = useMemo(
    () => buildMonthCalendarCells(viewYear, viewMonth, today),
    [viewYear, viewMonth, today]
  );

  const stats = useMemo(
    () => summarizeSleepDiary(entries, viewYear, viewMonth, today),
    [entries, viewYear, viewMonth, today]
  );

  const achievements = useMemo(() => getSleepAchievements(stats), [stats]);

  const isViewingCurrentMonth =
    viewYear === today.getFullYear() && viewMonth === today.getMonth();

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (isViewingCurrentMonth) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const totalRewardCoins = useMemo(
    () => calculateTotalRewardCoins(claimedBadgeIds, stats.totalFlowers),
    [claimedBadgeIds, stats.totalFlowers]
  );

  const triggerBurstAtElement = (
    targetEl: HTMLElement | null,
    label: string,
    particleCount: number = 24,
    yOffset: number = 0
  ) => {
    const host = containerRef.current;
    if (!host) return;
    const hostRect = host.getBoundingClientRect();
    let x = hostRect.width / 2;
    let y = hostRect.height * 0.4;
    if (targetEl) {
      const rect = targetEl.getBoundingClientRect();
      x = rect.left - hostRect.left + rect.width / 2;
      y = rect.top - hostRect.top + rect.height / 2 + yOffset;
    }

    burstSeqRef.current += 1;
    const id = burstSeqRef.current;
    const particles = generateRewardParticles(particleCount, id);
    setBursts((prev) => [...prev, { id, x, y, label, particles }]);
    setCoinPopping(true);
    window.setTimeout(() => setCoinPopping(false), 380);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 1050);
  };

  const handleClaimBadgeReward = (
    badge: AchievementBadge,
    btnEl: HTMLButtonElement
  ) => {
    if (!badge.unlocked) return;
    const rewardCoins = getBadgeRewardCoins(badge.id);
    const alreadyClaimed = claimedBadgeIds.includes(badge.id);

    if (alreadyClaimed) {
      rewardAudio.playCoinSound('coin');
      triggerBurstAtElement(btnEl, `✨ ${badge.title}`, 16);
      return;
    }

    setClaimedBadgeIds((prev) => [...prev, badge.id]);
    rewardAudio.playCoinSound('jackpot');
    triggerBurstAtElement(btnEl, `+${rewardCoins} 金币`, 26);
    onShowToast?.(`🪙 已领取「${badge.title}」奖励 +${rewardCoins} 晚安金币！`);
  };

  const handleSaveDiary = (e: React.FormEvent) => {
    e.preventDefault();
    const isNewFlower = !selectedEntry;
    const cleaned = sanitizeSleepDiaryEntry({
      dateKey: selectedDateKey,
      bedtime: draftBedtime,
      mood: draftMood,
      flowerEarned: true,
      storyTitle: selectedEntry?.storyTitle || currentStoryTitle,
      note:
        draftNote.trim() ||
        `${SLEEP_MOOD_META[draftMood].label}，听着${currentStoryTitle}进入甜甜梦乡。`,
    });

    onSaveEntry(cleaned);
    setIsEditing(false);
    setPoppedDateKey(selectedDateKey);
    window.setTimeout(() => setPoppedDateKey(null), 500);

    if (isNewFlower) {
      rewardAudio.playCoinSound('coin');
      triggerBurstAtElement(
        diaryHeaderRef.current,
        `+${DAILY_CHECKIN_COINS} 金币 🌸`,
        24,
        34
      );
    }
  };

  return (
    <div
      ref={containerRef}
      data-testid="sleep-diary-calendar"
      className="surface-3d relative rounded-[28px] p-4 space-y-4 transition-colors duration-300"
    >
      <RewardBurstOverlay bursts={bursts} />

      {/* Header Row with Month Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary-soft to-secondary-soft flex items-center justify-center shadow-inner border border-white/70 dark:border-white/10 shrink-0">
            <RedFlowerSvg className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-on-surface tracking-tight truncate">
              睡眠日记与小红花
            </h3>
            <p className="text-[11px] font-medium text-on-surface-variant tabular-nums flex items-center gap-1 flex-wrap">
              <span>
                {viewYear}年{viewMonth + 1}月
              </span>
              <span aria-hidden="true">·</span>
              <span
                data-testid="reward-coin-total"
                className={`font-extrabold text-amber-600 dark:text-amber-400 inline-block ${
                  coinPopping ? 'heart-pop' : ''
                }`}
              >
                {totalRewardCoins} 晚安金币
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="查看上个月"
            className="w-8 h-8 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface-variant hover:text-on-surface"
          >
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[18px]"
            >
              chevron_left
            </span>
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            disabled={isViewingCurrentMonth}
            aria-label="查看下个月"
            className="w-8 h-8 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface-variant hover:text-on-surface disabled:opacity-40"
          >
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[18px]"
            >
              chevron_right
            </span>
          </button>
        </div>
      </div>

      {/* 3 Compact Achievement KPIs */}
      <div className="grid grid-cols-3 gap-2">
        <div className="surface-recessed rounded-2xl px-2.5 py-2.5 text-center">
          <p className="text-[10px] font-semibold text-on-surface-variant">
            本月小红花
          </p>
          <p className="text-base font-extrabold text-primary tabular-nums mt-0.5 leading-tight">
            {stats.monthFlowers}
            <span className="text-[10px] font-bold text-on-surface-variant ml-0.5">
              朵
            </span>
          </p>
        </div>
        <div className="surface-recessed rounded-2xl px-2.5 py-2.5 text-center">
          <p className="text-[10px] font-semibold text-on-surface-variant">
            连续好眠
          </p>
          <p className="text-base font-extrabold text-secondary tabular-nums mt-0.5 leading-tight">
            {stats.currentStreak}
            <span className="text-[10px] font-bold text-on-surface-variant ml-0.5">
              天
            </span>
          </p>
        </div>
        <div className="surface-recessed rounded-2xl px-2.5 py-2.5 text-center">
          <p className="text-[10px] font-semibold text-on-surface-variant">
            乖乖入睡率
          </p>
          <p className="text-base font-extrabold text-on-surface tabular-nums mt-0.5 leading-tight">
            {stats.sweetRatePct}
            <span className="text-[10px] font-bold text-on-surface-variant ml-0.5">
              %
            </span>
          </p>
        </div>
      </div>

      {/* Little Red Flower Claimable Milestone Badges */}
      <div className="grid grid-cols-3 gap-2">
        {achievements.map((badge) => {
          const coins = getBadgeRewardCoins(badge.id);
          const claimed = claimedBadgeIds.includes(badge.id);
          const claimable = badge.unlocked && !claimed;

          return (
            <button
              key={badge.id}
              type="button"
              disabled={!badge.unlocked}
              data-testid={`reward-badge-${badge.id}`}
              data-claimed={claimed ? 'true' : 'false'}
              aria-label={
                claimable
                  ? `领取${badge.title}奖励，获得${coins}金币`
                  : claimed
                  ? `${badge.title}，已领取奖励`
                  : `${badge.title}，进度${badge.current}/${badge.target}`
              }
              onClick={(e) => handleClaimBadgeReward(badge, e.currentTarget)}
              className={`rounded-2xl px-1.5 py-2.5 flex flex-col items-center text-center border transition active:scale-[0.96] disabled:active:scale-100 ${
                claimable
                  ? 'btn-3d-mint border-primary/45 ring-1 ring-primary/25 cursor-pointer'
                  : claimed
                  ? 'btn-3d-ceramic border-secondary/30 cursor-pointer'
                  : 'surface-recessed border-transparent opacity-70 cursor-not-allowed'
              }`}
            >
              <span
                aria-hidden="true"
                className={`material-symbols-outlined icon-filled text-[17px] leading-none ${
                  claimable
                    ? 'text-amber-500'
                    : claimed
                    ? 'text-secondary'
                    : 'text-on-surface-variant'
                }`}
              >
                {claimable
                  ? 'redeem'
                  : claimed
                  ? 'workspace_premium'
                  : 'lock'}
              </span>
              <span className="text-[11px] font-extrabold text-on-surface whitespace-nowrap mt-1 leading-tight">
                {badge.title}
              </span>
              <span
                className={`text-[10px] font-extrabold tabular-nums mt-0.5 leading-none whitespace-nowrap ${
                  claimable
                    ? 'text-primary'
                    : claimed
                    ? 'text-secondary'
                    : 'text-on-surface-variant font-semibold'
                }`}
              >
                {claimable
                  ? `领 +${coins}金币`
                  : claimed
                  ? '已领取'
                  : `${badge.current}/${badge.target}`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive Monthly Check-In Calendar Tray */}
      <div className="surface-recessed rounded-[22px] p-3 space-y-2">
        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((wd) => (
            <span
              key={wd}
              className="text-[10px] font-bold text-on-surface-variant py-0.5"
            >
              {wd}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell) => {
            const entry = entries[cell.dateKey];
            const hasFlower = Boolean(entry?.flowerEarned);
            const selected = cell.dateKey === selectedDateKey;
            const isPopped = poppedDateKey === cell.dateKey;

            return (
              <button
                key={cell.dateKey}
                type="button"
                disabled={cell.isFuture || !cell.inCurrentMonth}
                onClick={() => setSelectedDateKey(cell.dateKey)}
                aria-label={`${cell.dateKey}${hasFlower ? ' 已获得小红花' : ''}`}
                aria-pressed={selected}
                className={`h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 transition relative select-none ${
                  !cell.inCurrentMonth
                    ? 'opacity-25 cursor-default'
                    : cell.isFuture
                    ? 'opacity-35 cursor-not-allowed text-on-surface-variant'
                    : selected
                    ? 'btn-3d-primary'
                    : hasFlower
                    ? 'bg-surface-low/90 dark:bg-surface-low text-on-surface shadow-xs hover:brightness-[1.02]'
                    : 'text-on-surface-variant hover:bg-surface-low/60'
                }`}
              >
                <span
                  className={`text-[11px] font-extrabold tabular-nums leading-none ${
                    selected ? 'text-white' : ''
                  }`}
                >
                  {cell.day}
                </span>

                {hasFlower ? (
                  <span className={isPopped ? 'heart-pop' : ''}>
                    <RedFlowerSvg className="w-3.5 h-3.5" />
                  </span>
                ) : cell.isToday ? (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      selected ? 'bg-white' : 'bg-secondary'
                    }`}
                  />
                ) : (
                  <span className="h-3.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Sleep Diary Viewer or Check-In Composer */}
      <div className="surface-recessed rounded-[22px] p-3.5 space-y-3">
        <div ref={diaryHeaderRef} className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[16px] text-secondary"
            >
              edit_calendar
            </span>
            <span className="text-xs font-extrabold text-on-surface tabular-nums">
              {formatChineseDateLabel(selectedDateKey, todayKey)}
            </span>
          </div>

          {selectedEntry && !isEditing ? (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="btn-3d-ceramic px-2.5 py-1 rounded-full text-[11px] font-bold text-secondary"
            >
              编辑日记
            </button>
          ) : selectedEntry && isEditing ? (
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="text-[11px] font-bold text-on-surface-variant hover:text-on-surface"
            >
              取消
            </button>
          ) : (
            <span className="text-[11px] font-bold text-primary">
              待点亮小红花
            </span>
          )}
        </div>

        {selectedEntry && !isEditing ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1 bg-surface-low dark:bg-surface-high px-2.5 py-1 rounded-xl text-primary tabular-nums shadow-xs">
                <RedFlowerSvg className="w-3.5 h-3.5" />
                {selectedEntry.bedtime} 入睡
              </span>
              <span className="inline-flex items-center gap-1 bg-surface-low dark:bg-surface-high px-2.5 py-1 rounded-xl text-secondary shadow-xs">
                {SLEEP_MOOD_META[selectedEntry.mood].emoji}{' '}
                {SLEEP_MOOD_META[selectedEntry.mood].label}
              </span>
              <span className="text-on-surface-variant font-semibold truncate max-w-full">
                听过 {selectedEntry.storyTitle}
              </span>
            </div>

            <p className="text-xs leading-relaxed text-on-surface bg-surface-low/80 dark:bg-surface-low rounded-xl px-3 py-2.5">
              {selectedEntry.note || '乖乖盖好被子，听着晚安故事进入梦乡啦。'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSaveDiary} className="space-y-3">
            {/* Quick Bedtime Row */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-on-surface-variant">
                今晚入睡时间
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {QUICK_BEDTIMES.map((time) => {
                  const active = draftBedtime === time;
                  return (
                    <button
                      key={time}
                      type="button"
                      onClick={() => setDraftBedtime(time)}
                      className={`py-1.5 rounded-xl text-[11px] font-bold tabular-nums transition ${
                        active
                          ? 'btn-3d-primary'
                          : 'btn-3d-ceramic text-on-surface'
                      }`}
                    >
                      {time}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sleep Mood Selector */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-on-surface-variant">
                宝宝入睡状态
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {(Object.keys(SLEEP_MOOD_META) as SleepMood[]).map((moodKey) => {
                  const meta = SLEEP_MOOD_META[moodKey];
                  const active = draftMood === moodKey;
                  return (
                    <button
                      key={moodKey}
                      type="button"
                      onClick={() => setDraftMood(moodKey)}
                      className={`py-2 px-1.5 rounded-xl text-[11px] font-bold transition whitespace-nowrap ${
                        active
                          ? 'btn-3d-mint text-secondary ring-1 ring-secondary/40'
                          : 'btn-3d-ceramic text-on-surface-variant'
                      }`}
                    >
                      {meta.emoji} {meta.short}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Short Journal Input */}
            <div className="space-y-1">
              <input
                type="text"
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                maxLength={120}
                placeholder="记一句今晚的乖巧瞬间，比如：听完小刺猬自己闭眼啦"
                aria-label="宝宝睡眠日记内容"
                className="w-full bg-surface-low dark:bg-surface-high rounded-xl px-3 py-2 text-xs font-medium text-on-surface placeholder:text-on-surface-variant/75 border border-outline/70 focus:outline-none focus:border-primary"
              />
            </div>

            <button
              type="submit"
              className="btn-3d-primary w-full py-2.5 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5"
            >
              <RedFlowerSvg className="w-4 h-4" />
              <span>
                {selectedEntry
                  ? '保存睡眠日记'
                  : `打卡点亮小红花 (+${DAILY_CHECKIN_COINS}金币)`}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
