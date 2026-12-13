import React from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-4 mt-1 mb-1 px-3.5 py-2 rounded-2xl bg-[#fff3e8] dark:bg-[#33241c] border border-primary/30 flex items-center justify-center gap-2 text-[11px] font-bold text-primary shrink-0 z-30"
    >
      <span
        aria-hidden="true"
        className="material-symbols-outlined text-[15px]"
      >
        cloud_off
      </span>
      <span>当前处于离线模式 · 白噪音与已缓存故事仍可正常使用</span>
    </div>
  );
};
