import React, { useRef, useState } from 'react';
import { NIGHT_SCHEDULES } from '../data/stories';
import { AiVoiceOption, ModalId, ViewId } from '../types';
import { SleepDiaryEntry } from '../utils/sleepDiaryLogic';
import { calculateListeningProgress } from '../utils/storyLogic';
import { PWAInstallCard } from './PWAInstallCard';
import { SleepDiaryCalendar } from './SleepDiaryCalendar';
import { TactileSwitch } from './TactileSwitch';
import { WeeklyListeningChart } from './WeeklyListeningChart';

interface ProfileViewProps {
  familyName: string;
  todayMinutes: number;
  dailyLimit: number;
  sleepLockEnabled: boolean;
  darkMode: boolean;
  autoNightEnabled: boolean;
  nightScheduleIdx: number;
  selectedVoice: AiVoiceOption;
  cachedCount: number;
  cacheSizeMb: number;
  sleepDiaryEntries: Record<string, SleepDiaryEntry>;
  currentStoryTitle: string;
  onUpdateFamilyName: (nextName: string) => void;
  onExportLocalBackup: () => void;
  onImportLocalBackup: (rawJson: string) => void;
  onSaveSleepDiary: (entry: SleepDiaryEntry) => void;
  onAdjustLimit: (delta: number) => void;
  onToggleSleepLock: (checked: boolean) => void;
  onToggleDarkMode: (checked: boolean) => void;
  onToggleAutoNight: (checked: boolean) => void;
  onCycleNightSchedule: () => void;
  onSimulateAutoNightTrigger: () => void;
  onSelectVoice: (voice: AiVoiceOption) => void;
  onOpenModal: (modal: ModalId) => void;
  onOpenMonthlyReport: () => void;
  onNavigate: (view: ViewId) => void;
  onShowToast: (msg: string) => void;
}

const VOICE_OPTIONS: Array<{
  name: AiVoiceOption;
  desc: string;
  icon: string;
}> = [
  {
    name: '温柔妈妈音',
    desc: '温暖柔和，适合睡前童话与安抚故事',
    icon: 'favorite',
  },
  {
    name: '复古电台叔叔',
    desc: '磁性低沉，适合科普探索与历史冒险',
    icon: 'radio',
  },
  {
    name: '故事姐姐',
    desc: '清脆活泼，适合奇幻冒险与互动问答',
    icon: 'auto_awesome',
  },
];

export const ProfileView: React.FC<ProfileViewProps> = ({
  familyName,
  todayMinutes,
  dailyLimit,
  sleepLockEnabled,
  darkMode,
  autoNightEnabled,
  nightScheduleIdx,
  selectedVoice,
  cachedCount,
  cacheSizeMb,
  sleepDiaryEntries,
  currentStoryTitle,
  onUpdateFamilyName,
  onExportLocalBackup,
  onImportLocalBackup,
  onSaveSleepDiary,
  onAdjustLimit,
  onToggleSleepLock,
  onToggleDarkMode,
  onToggleAutoNight,
  onCycleNightSchedule,
  onSimulateAutoNightTrigger,
  onSelectVoice,
  onOpenModal,
  onOpenMonthlyReport,
  onNavigate,
  onShowToast,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(familyName);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { remain, percent: earPct } = calculateListeningProgress(
    todayMinutes,
    dailyLimit
  );
  const limitPct = Math.round((dailyLimit / 90) * 100);
  const currentSchedule = NIGHT_SCHEDULES[nightScheduleIdx];

  const handleCommitName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftName.trim().slice(0, 40);
    if (!trimmed) {
      onShowToast('电台名称不能为空哦');
      return;
    }
    onUpdateFamilyName(trimmed);
    setEditingName(false);
  };

  const handleBackupFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      onImportLocalBackup(text);
    } catch {
      onShowToast('读取备份文件失败，请重试');
    }
  };

  return (
    <section className="view-enter pb-28">
      <header className="flex items-center justify-between px-5 py-3 bg-surface/85 backdrop-blur-md sticky top-0 z-20 transition-colors duration-300">
        <button
          type="button"
          className="w-10 h-10 rounded-full btn-3d-ceramic flex items-center justify-center text-secondary"
          onClick={() => onNavigate('view-player')}
          aria-label="返回随身听"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
            radio
          </span>
        </button>
        <div className="text-center">
          <h1 className="text-base font-extrabold tracking-tight">
            我的与家长设置
          </h1>
          <p className="text-[10px] font-semibold text-on-surface-variant">
            本机隐私存储 · 护耳守护 · 音色定制
          </p>
        </div>
        <button
          type="button"
          className="w-10 h-10 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface-variant"
          onClick={() => onNavigate('view-timer')}
          aria-label="睡前定时"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
            bedtime
          </span>
        </button>
      </header>

      <div className="px-5 pt-2 space-y-5">
        {/* Elevated Local Family Radio Card */}
        <div className="surface-3d rounded-[28px] p-4 space-y-4 transition-colors duration-300">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-secondary-soft to-primary-soft flex items-center justify-center text-2xl shadow-inner border border-white/70 dark:border-white/10 shrink-0">
              👧
            </div>
            <div className="flex-1 min-w-0">
              {editingName ? (
                <form
                  onSubmit={handleCommitName}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    maxLength={40}
                    aria-label="家庭电台名称"
                    className="flex-1 min-w-0 surface-recessed rounded-xl px-2.5 py-1.5 text-xs font-bold text-on-surface focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="btn-3d-primary px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0"
                  >
                    保存
                  </button>
                </form>
              ) : (
                <>
                  <h2 className="text-[15px] font-extrabold text-on-surface truncate">
                    {familyName}
                  </h2>
                  <p className="text-[11px] text-on-surface-variant mt-0.5 truncate">
                    <span className="font-bold text-secondary">本机离线存储</span>
                    {' · '}
                    无需登录 · 保护宝宝隐私
                  </p>
                </>
              )}
            </div>
            {!editingName && (
              <button
                type="button"
                onClick={() => {
                  setDraftName(familyName);
                  setEditingName(true);
                }}
                className="btn-3d-ceramic px-3 py-1.5 rounded-xl text-[11px] font-bold text-on-surface-variant hover:text-on-surface shrink-0 whitespace-nowrap"
              >
                改名称
              </button>
            )}
          </div>

          <div className="surface-recessed rounded-2xl p-3.5 space-y-2 transition-colors duration-300">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold flex items-center gap-1.5 text-on-surface">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-base text-primary"
                >
                  headphones
                </span>
                今日已听 {todayMinutes} 分钟
              </span>
              <span className="font-bold text-secondary tabular-nums">
                剩余 {remain} 分钟
              </span>
            </div>
            <div className="w-full h-2 bg-surface-high rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-secondary to-primary rounded-full transition-all"
                style={{ width: `${earPct}%` }}
              />
            </div>
          </div>

          {/* Quick Links: 我的收藏 & 最近播放 */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              className="btn-3d-ceramic py-2.5 px-3 rounded-2xl flex items-center justify-center gap-1.5 text-xs font-bold text-on-surface"
              onClick={() => onOpenModal('modal-favorites')}
            >
              <span
                aria-hidden="true"
                className="material-symbols-outlined icon-filled text-base text-primary"
              >
                favorite
              </span>
              <span>我的收藏</span>
            </button>
            <button
              type="button"
              className="btn-3d-ceramic py-2.5 px-3 rounded-2xl flex items-center justify-center gap-1.5 text-xs font-bold text-on-surface"
              onClick={() => onOpenModal('modal-recent')}
            >
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-base text-secondary"
              >
                history
              </span>
              <span>最近播放</span>
            </button>
          </div>
        </div>

        {/* Android Installable PWA Card */}
        <PWAInstallCard onShowToast={onShowToast} />

        {/* Weekly Bedtime Story Listening Trend Chart (Recharts) */}
        <WeeklyListeningChart
          dailyLimit={dailyLimit}
          onOpenReportModal={() => onOpenModal('modal-weekly-report')}
        />

        {/* Baby Sleep Diary & Little Red Flower Check-in Calendar */}
        <SleepDiaryCalendar
          entries={sleepDiaryEntries}
          currentStoryTitle={currentStoryTitle}
          onSaveEntry={onSaveSleepDiary}
          onShowToast={onShowToast}
        />

        {/* Monthly Sleep Growth Report Export Card */}
        <div className="surface-3d rounded-[24px] p-4 space-y-3 transition-colors duration-300">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary-soft to-secondary-soft flex items-center justify-center shrink-0 shadow-inner border border-white/70 dark:border-white/10">
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[22px] text-primary"
              >
                auto_awesome
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-extrabold text-on-surface">
                月度睡眠成长纪念卡
              </h3>
              <p className="text-[11px] font-medium text-on-surface-variant mt-0.5 leading-snug">
                一键汇总本月小红花、入睡规律与睡前日记，生成高清长图保存留念
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenMonthlyReport}
            className="w-full btn-3d-primary py-3 px-4 rounded-2xl text-[13px] font-extrabold flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[19px]"
            >
              photo_library
            </span>
            <span>导出月度宝宝睡眠成长报告</span>
          </button>
        </div>

        {/* Parent Guard Settings */}
        <div className="space-y-3">
          <h3 className="text-sm font-extrabold flex items-center gap-1.5 px-0.5 text-on-surface">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-lg text-secondary"
            >
              shield
            </span>
            家长守护设置
          </h3>

          <div className="surface-3d rounded-[24px] p-4 space-y-4 transition-colors duration-300">
            {/* Daily Limit */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-on-surface">
                    每日收听时长限制
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    到达上限后将自动暂停播放
                  </p>
                </div>
                <span className="text-xs font-extrabold text-primary tabular-nums">
                  {dailyLimit} 分钟
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  className="w-9 h-9 rounded-full btn-3d-ceramic flex items-center justify-center font-extrabold text-on-surface"
                  onClick={() => onAdjustLimit(-5)}
                  aria-label="减少每日时长限制"
                >
                  -
                </button>
                <div className="flex-1 h-2.5 surface-recessed rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-secondary to-primary rounded-full transition-all"
                    style={{ width: `${limitPct}%` }}
                  />
                </div>
                <button
                  type="button"
                  className="w-9 h-9 rounded-full btn-3d-ceramic flex items-center justify-center font-extrabold text-on-surface"
                  onClick={() => onAdjustLimit(5)}
                  aria-label="增加每日时长限制"
                >
                  +
                </button>
              </div>
            </div>

            {/* Sleep Lock */}
            <div className="pt-3 border-t border-outline/70 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-on-surface">
                  睡前自动锁屏时段
                </p>
                <p className="text-xs text-on-surface-variant">
                  21:30 - 07:00 仅保留哄睡白噪音
                </p>
              </div>
              <TactileSwitch
                checked={sleepLockEnabled}
                onChange={onToggleSleepLock}
                ariaLabel="睡前自动锁屏时段"
              />
            </div>

            {/* Dark Mode */}
            <div className="pt-3 border-t border-outline/70 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-on-surface">
                  夜间深色护眼模式
                </p>
                <p className="text-xs text-on-surface-variant">
                  低蓝光深绿暖调，夜晚伴读不刺眼
                </p>
              </div>
              <TactileSwitch
                checked={darkMode}
                onChange={onToggleDarkMode}
                ariaLabel="夜间深色护眼模式"
              />
            </div>

            {/* Auto Night Mode Schedule */}
            <div className="pt-3 border-t border-outline/70 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-on-surface">
                    定时自动开启夜间模式
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    到达设定时段自动切换深色护眼
                  </p>
                </div>
                <TactileSwitch
                  checked={autoNightEnabled}
                  onChange={onToggleAutoNight}
                  ariaLabel="定时自动开启夜间模式"
                />
              </div>

              <div className="surface-recessed flex items-center justify-between gap-2 rounded-xl px-3 py-2 transition-colors duration-300">
                <button
                  type="button"
                  className="flex items-center gap-1.5 text-xs font-bold text-on-surface hover:text-primary transition text-left"
                  onClick={onCycleNightSchedule}
                  title="点击切换生效时段"
                >
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined text-base text-secondary"
                  >
                    schedule
                  </span>
                  <span className="tabular-nums">{currentSchedule.label}</span>
                  <span className="text-[10px] text-on-surface-variant font-normal">
                    (切换)
                  </span>
                </button>
                <button
                  type="button"
                  className="btn-3d-ceramic px-2.5 py-1 rounded-full text-primary text-[11px] font-bold shrink-0"
                  onClick={onSimulateAutoNightTrigger}
                >
                  模拟到达定时
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* AI Voice Selection */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-extrabold flex items-center gap-1.5 px-0.5 text-on-surface">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-lg text-primary"
            >
              graphic_eq
            </span>
            AI 音色选择（点击试听切换）
          </h3>

          {VOICE_OPTIONS.map((voice) => {
            const active = selectedVoice === voice.name;
            return (
              <button
                key={voice.name}
                type="button"
                onClick={() => onSelectVoice(voice.name)}
                className={`w-full text-left surface-3d rounded-[22px] p-3.5 flex items-center justify-between transition ${
                  active ? 'ring-2 ring-primary' : 'hover:brightness-[1.01]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                      active
                        ? 'btn-3d-primary'
                        : 'surface-recessed text-on-surface-variant'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="material-symbols-outlined text-[20px]"
                    >
                      {voice.icon}
                    </span>
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-on-surface">
                      {voice.name}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {voice.desc}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-xs shrink-0 ${
                    active
                      ? 'font-extrabold text-primary'
                      : 'font-semibold text-on-surface-variant'
                  }`}
                >
                  {active ? '使用中' : '试听'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Local Data Backup & Restore for Switching Phones */}
        <div className="surface-3d rounded-[24px] p-4 space-y-3 transition-colors duration-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl surface-recessed flex items-center justify-center shrink-0">
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[20px] text-secondary"
              >
                inventory_2
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-extrabold text-on-surface">
                本地数据备份与换机迁移
              </p>
              <p className="text-[11px] text-on-surface-variant mt-0.5 leading-snug">
                睡眠日记、小红花与收藏保存在本机，换手机时可一键导出或导入恢复
              </p>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => void handleBackupFileSelected(e)}
            aria-label="选择本地备份文件"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onExportLocalBackup}
              className="btn-3d-ceramic py-2.5 px-3 rounded-2xl text-xs font-extrabold text-on-surface flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[17px] text-secondary"
              >
                download
              </span>
              <span>导出本地备份</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-3d-ceramic py-2.5 px-3 rounded-2xl text-xs font-extrabold text-on-surface flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[17px] text-primary"
              >
                upload_file
              </span>
              <span>导入恢复备份</span>
            </button>
          </div>
        </div>

        {/* Cache Management */}
        <div className="surface-3d rounded-[22px] p-4 flex items-center justify-between transition-colors duration-300">
          <div>
            <p className="text-sm font-extrabold text-on-surface">
              离线缓存管理
            </p>
            <p className="text-xs text-on-surface-variant tabular-nums mt-0.5">
              已缓存 {cachedCount} 个故事 · 占用 {cacheSizeMb} MB
            </p>
          </div>
          <button
            type="button"
            className="btn-3d-ceramic px-3.5 py-2 rounded-xl text-xs font-bold text-on-surface"
            onClick={() => onOpenModal('modal-clear-cache')}
          >
            清理缓存
          </button>
        </div>
      </div>
    </section>
  );
};
