import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallCardProps {
  onShowToast: (msg: string) => void;
}

export const PWAInstallCard: React.FC<PWAInstallCardProps> = ({
  onShowToast,
}) => {
  const { canNativeInstall, isInstalled, isIos, promptInstall } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (canNativeInstall) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        onShowToast('正在安装到手机桌面，请稍候查看桌面图标');
      } else if (outcome === 'dismissed') {
        onShowToast('已取消本次安装，随时可再次点击安装');
      }
      return;
    }
    setShowGuide((prev) => !prev);
  };

  return (
    <div className="surface-3d rounded-[24px] p-4 space-y-3 transition-colors duration-300">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-secondary to-[#216652] flex items-center justify-center text-white shadow-md shrink-0">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[22px]"
            >
              install_mobile
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-on-surface truncate">
              安装到安卓手机桌面
            </p>
            <p className="text-xs text-on-surface-variant mt-0.5">
              独立图标全屏运行 · 离线可听白噪音
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn-3d-primary px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 whitespace-nowrap"
          onClick={handleInstallClick}
        >
          {canNativeInstall ? '一键安装' : '安装指引'}
        </button>
      </div>

      {showGuide && !canNativeInstall && (
        <div className="surface-recessed rounded-2xl p-3 space-y-2 text-xs text-on-surface-variant leading-relaxed">
          {isIos ? (
            <>
              <p className="font-bold text-on-surface">
                Safari 添加到主屏幕步骤：
              </p>
              <p>1. 点击浏览器底部「分享」图标</p>
              <p>2. 向下滑动选择「添加到主屏幕」即可独立全屏打开</p>
            </>
          ) : (
            <>
              <p className="font-bold text-on-surface">
                安卓 Chrome / Edge 安装为独立 App：
              </p>
              <p>1. 用安卓手机 Chrome 或 Edge 浏览器打开本应用独立网址</p>
              <p>2. 点击右上角「⋮ 菜单」→ 选择「安装应用」或「添加到主屏幕」</p>
              <p>3. 安装后将在桌面生成独立图标，支持全屏无地址栏启动与离线缓存</p>
            </>
          )}
        </div>
      )}
    </div>
  );
};
