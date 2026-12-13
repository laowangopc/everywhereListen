import React, { useEffect, useMemo, useState } from 'react';
import { buildMonthlyGrowthReport } from '../utils/monthlyReportLogic';
import {
  dataUrlToBlob,
  renderMonthlyReportToDataUrl,
} from '../utils/renderMonthlyReportCanvas';
import {
  isNativeApp,
  saveReportImageNative,
  shareReportNative,
  triggerHaptic,
} from '../utils/nativeBridge';
import { SleepDiaryEntry } from '../utils/sleepDiaryLogic';

interface MonthlyReportModalProps {
  open: boolean;
  entries: Record<string, SleepDiaryEntry>;
  familyName: string;
  dailyLimit: number;
  todayMinutes: number;
  currentStoryTitle: string;
  onClose: () => void;
  onShowToast: (msg: string) => void;
}

export const MonthlyReportModal: React.FC<MonthlyReportModalProps> = ({
  open,
  entries,
  familyName,
  dailyLimit,
  todayMinutes,
  currentStoryTitle,
  onClose,
  onShowToast,
}) => {
  const today = useMemo(() => new Date(), []);
  const [monthOffset, setMonthOffset] = useState(0); // 0 = current month, -1 = previous month
  const [posterUrl, setPosterUrl] = useState<string>('');
  const [exporting, setExporting] = useState(false);

  const targetDate = useMemo(
    () => new Date(today.getFullYear(), today.getMonth() + monthOffset, 1),
    [today, monthOffset]
  );

  const report = useMemo(
    () =>
      buildMonthlyGrowthReport({
        entries,
        year: targetDate.getFullYear(),
        month: targetDate.getMonth(),
        familyName,
        dailyLimit,
        todayMinutes,
        fallbackStoryTitle: currentStoryTitle,
        today,
      }),
    [
      entries,
      targetDate,
      familyName,
      dailyLimit,
      todayMinutes,
      currentStoryTitle,
      today,
    ]
  );

  useEffect(() => {
    if (!open) return;
    try {
      const url = renderMonthlyReportToDataUrl(report);
      setPosterUrl(url);
    } catch (err) {
      console.error('[MonthlyReportModal] Failed to render report card:', err);
      onShowToast('报告卡片生成失败，请稍后重试');
    }
  }, [open, report, onShowToast]);

  if (!open) return null;

  const filename = `故事随身听_${report.fileDateSlug}_宝宝睡眠成长报告.png`;

  const handleDownloadPng = async () => {
    if (!posterUrl) return;
    setExporting(true);
    try {
      if (isNativeApp()) {
        const res = await saveReportImageNative(posterUrl, filename);
        if (res.ok) {
          void triggerHaptic('success');
          onShowToast(
            `已保存 ${report.monthLabel} 报告至手机文档目录（StoryWalkman）`
          );
        } else {
          onShowToast('保存未完成，可点击右侧「分享给家人」直接转发或存图');
        }
        return;
      }

      const link = document.createElement('a');
      link.href = posterUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onShowToast(`已保存 ${report.monthLabel} 睡眠成长报告卡片！`);
    } catch {
      onShowToast('保存失败，您也可以长按上方卡片直接保存到相册');
    } finally {
      setExporting(false);
    }
  };

  const handleShareReport = async () => {
    if (!posterUrl) return;
    const summaryText = `【${report.familyName} · ${report.monthLabel}睡眠成长报告】本月获得 ${report.monthFlowers} 朵小红花，连续好眠 ${report.currentStreak} 天，月均 ${report.averageBedtime} 入睡，最爱故事 ${report.topStoryTitle}！`;

    if (isNativeApp()) {
      const shared = await shareReportNative({
        dataUrl: posterUrl,
        filename,
        title: `${report.monthLabel}宝宝睡眠成长报告`,
        text: summaryText,
      });
      if (shared) {
        void triggerHaptic('light');
        onShowToast('已调起系统分享');
        return;
      }
    }

    try {
      const blob = dataUrlToBlob(posterUrl);
      const file = new File([blob], filename, { type: 'image/png' });
      const nav = navigator as Navigator & {
        canShare?: (data: { files?: File[] }) => boolean;
      };
      if (nav.share && nav.canShare?.({ files: [file] })) {
        await nav.share({
          title: `${report.monthLabel}宝宝睡眠成长报告`,
          text: summaryText,
          files: [file],
        });
        onShowToast('已调起系统分享');
        return;
      }
    } catch {
      // User dismissed share sheet or share unavailable; fall through to clipboard
    }

    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(summaryText).catch(() => {});
      onShowToast('已复制成长报告文字摘要，可粘贴分享给家人');
    } else {
      onShowToast('可点击左侧按钮保存高清图片发送给家人');
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 bg-black/48 backdrop-blur-xs flex items-end sm:items-center justify-center p-3.5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="monthly-report-modal-title"
        className="w-full max-w-[376px] max-h-[90%] surface-3d rounded-[28px] p-4 flex flex-col gap-3.5 view-enter overflow-hidden"
      >
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div>
            <h2
              id="monthly-report-modal-title"
              className="text-sm font-extrabold text-on-surface"
            >
              月度宝宝睡眠成长报告
            </h2>
            <p className="text-[11px] font-medium text-on-surface-variant">
              高清纪念卡片 · 支持一键保存或长按存图
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭月度报告"
            className="w-8 h-8 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface-variant"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-lg">
              close
            </span>
          </button>
        </div>

        {/* Month Switcher */}
        <div className="surface-recessed rounded-2xl p-1 grid grid-cols-2 gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setMonthOffset(0)}
            className={`py-1.5 rounded-xl text-xs font-bold transition ${
              monthOffset === 0
                ? 'btn-3d-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            本月（{today.getMonth() + 1}月）
          </button>
          <button
            type="button"
            onClick={() => setMonthOffset(-1)}
            className={`py-1.5 rounded-xl text-xs font-bold transition ${
              monthOffset === -1
                ? 'btn-3d-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            上月（
            {new Date(
              today.getFullYear(),
              today.getMonth() - 1,
              1
            ).getMonth() + 1}
            月）
          </button>
        </div>

        {/* Rendered High-Res Poster Preview */}
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar rounded-2xl surface-recessed p-2 flex justify-center">
          {posterUrl ? (
            <img
              src={posterUrl}
              alt={`${report.monthLabel}宝宝睡眠成长报告卡片预览`}
              className="w-full h-auto rounded-2xl shadow-md block select-all"
            />
          ) : (
            <div className="py-20 text-xs font-semibold text-on-surface-variant">
              正在绘制精美纪念卡片...
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5 shrink-0">
          <button
            type="button"
            disabled={!posterUrl || exporting}
            onClick={() => void handleDownloadPng()}
            className="btn-3d-primary py-2.5 px-3 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
          >
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[18px]"
            >
              download
            </span>
            <span>保存精美图片</span>
          </button>
          <button
            type="button"
            disabled={!posterUrl}
            onClick={() => void handleShareReport()}
            className="btn-3d-ceramic py-2.5 px-3 rounded-2xl text-xs font-extrabold text-on-surface flex items-center justify-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
          >
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[18px] text-secondary"
            >
              share
            </span>
            <span>分享给家人</span>
          </button>
        </div>
      </div>
    </div>
  );
};
