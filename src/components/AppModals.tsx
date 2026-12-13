import React from 'react';
import { COVER_IMAGES } from '../data/stories';
import { ModalId, ShelfStory } from '../types';
import { StoryArtwork } from './StoryArtwork';
import { TactileSwitch } from './TactileSwitch';

interface AppModalsProps {
  activeModal: ModalId | null;
  darkMode: boolean;
  cacheSizeMb: number;
  activeStory: ShelfStory;
  favoriteStories: ShelfStory[];
  onClose: () => void;
  onToggleDarkMode: (checked: boolean) => void;
  onConfirmClearCache: () => void;
  onConfirmCacheStory: () => void;
  onCopyShareCode: (code: string) => void;
  onShowToast: (msg: string) => void;
  onOpenStoryDetail: (storyId: string) => void;
  onPlayTrackIndex: (trackIdx: number) => void;
}

export const AppModals: React.FC<AppModalsProps> = ({
  activeModal,
  darkMode,
  cacheSizeMb,
  activeStory,
  favoriteStories,
  onClose,
  onToggleDarkMode,
  onConfirmClearCache,
  onConfirmCacheStory,
  onCopyShareCode,
  onShowToast,
  onOpenStoryDetail,
  onPlayTrackIndex,
}) => {
  if (!activeModal) return null;

  const shareCode = `#随身听磁带# ￥${activeStory.id.toUpperCase()}926￥`;

  return (
    <div
      className="absolute inset-0 bg-black/35 backdrop-blur-sm z-50 flex items-center justify-center px-6"
      onClick={onClose}
    >
      {/* Sleep Tip Modal */}
      {activeModal === 'modal-sleep-tip' && (
        <div
          className="surface-3d rounded-[28px] p-6 max-w-sm w-full text-center space-y-4 transition-colors duration-300"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-14 h-14 mx-auto rounded-2xl btn-3d-mint text-secondary flex items-center justify-center text-2xl">
            🌙
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-on-surface">
              晚安哄睡模式已开启
            </h3>
            <p className="text-xs text-on-surface-variant leading-relaxed mt-1.5">
              护耳音量已锁定，将在倒计时结束后温柔淡出音量并自动暂停播放，祝宝贝做个甜甜的好梦。
            </p>
          </div>
          <div className="surface-recessed rounded-2xl px-4 py-3 flex items-center justify-between text-left gap-3">
            <div>
              <p className="text-xs font-bold text-on-surface">
                夜间深色护眼模式
              </p>
              <p className="text-[11px] text-on-surface-variant">
                低蓝光深绿暖调，夜晚更护眼
              </p>
            </div>
            <TactileSwitch
              checked={darkMode}
              onChange={onToggleDarkMode}
              ariaLabel="夜间深色护眼模式"
            />
          </div>
          <button
            type="button"
            className="btn-3d-primary w-full py-2.5 rounded-full font-bold text-sm"
            onClick={onClose}
          >
            好的，晚安
          </button>
        </div>
      )}

      {/* Clear Cache Modal */}
      {activeModal === 'modal-clear-cache' && (
        <div
          className="surface-3d rounded-[28px] p-6 max-w-sm w-full text-center space-y-3.5 transition-colors duration-300"
          onClick={(e) => e.stopPropagation()}
        >
          <h3 className="text-lg font-extrabold text-on-surface">
            确认清理离线缓存？
          </h3>
          <p className="text-xs text-on-surface-variant tabular-nums">
            将释放 {cacheSizeMb} MB 存储空间，已订阅的故事仍可在线收听。
          </p>
          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              className="btn-3d-ceramic flex-1 py-2.5 rounded-full font-bold text-sm text-on-surface"
              onClick={onClose}
            >
              取消
            </button>
            <button
              type="button"
              className="btn-3d-primary flex-1 py-2.5 rounded-full font-bold text-sm"
              onClick={onConfirmClearCache}
            >
              确认清理
            </button>
          </div>
        </div>
      )}

      {/* Cache Story Confirm Modal */}
      {activeModal === 'modal-cache-confirm' && (
        <div
          className="surface-3d rounded-[28px] p-6 max-w-sm w-full text-center space-y-3.5 transition-colors duration-300"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-12 h-12 mx-auto rounded-2xl btn-3d-mint text-secondary flex items-center justify-center">
            <span className="material-symbols-outlined">download</span>
          </div>
          <h3 className="text-lg font-extrabold text-on-surface">
            离线缓存整张磁带？
          </h3>
          <p className="text-xs text-on-surface-variant">
            约占用 24 MB 空间，断网或户外出行也能随时收听。
          </p>
          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              className="btn-3d-ceramic flex-1 py-2.5 rounded-full font-bold text-sm text-on-surface"
              onClick={onClose}
            >
              取消
            </button>
            <button
              type="button"
              className="btn-3d-primary flex-1 py-2.5 rounded-full font-bold text-sm"
              onClick={onConfirmCacheStory}
            >
              立即缓存
            </button>
          </div>
        </div>
      )}

      {/* Retro Cassette Share Card Modal */}
      {activeModal === 'modal-share' && (
        <div
          className="surface-3d rounded-[28px] p-5 max-w-sm w-full space-y-4 transition-colors duration-300"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-secondary flex items-center gap-1.5">
              <span className="material-symbols-outlined text-base">radio</span>
              复古磁带分享卡
            </span>
            <button
              type="button"
              className="w-8 h-8 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface-variant hover:text-on-surface"
              onClick={onClose}
              aria-label="关闭分享卡"
            >
              <span className="material-symbols-outlined text-base">close</span>
            </button>
          </div>

          <div className="surface-recessed rounded-2xl p-4 space-y-3 transition-colors duration-300">
            <div className="flex items-center justify-between text-[10px] font-bold text-on-surface-variant">
              <span>{activeStory.tape}</span>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-full border border-outline inline-block" />
                <span className="w-3 h-1 rounded-full bg-outline inline-block" />
                <span className="w-3.5 h-3.5 rounded-full border border-outline inline-block" />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <StoryArtwork
                src={activeStory.cover}
                alt={activeStory.title}
                fallbackEmoji={activeStory.emoji}
                className="w-16 h-16 rounded-xl shrink-0 shadow-sm"
              />
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-extrabold text-on-surface truncate">
                  《{activeStory.title}》
                </h4>
                <p className="text-[11px] text-on-surface-variant line-clamp-2 mt-0.5 leading-relaxed">
                  {activeStory.desc}
                </p>
              </div>
            </div>

            <div className="bg-surface-low border border-dashed border-outline rounded-xl px-3 py-2 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-on-surface-variant truncate">
                {shareCode}
              </span>
              <button
                type="button"
                className="btn-3d-primary px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0"
                onClick={() => onCopyShareCode(shareCode)}
              >
                复制口令
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <button
              type="button"
              className="btn-3d-ceramic p-2.5 rounded-2xl flex flex-col items-center gap-1"
              onClick={() => {
                onClose();
                onShowToast('已分享给微信好友');
              }}
            >
              <span className="text-xl">💬</span>
              <span className="text-[11px] font-bold text-on-surface">
                微信好友
              </span>
            </button>
            <button
              type="button"
              className="btn-3d-ceramic p-2.5 rounded-2xl flex flex-col items-center gap-1"
              onClick={() => {
                onClose();
                onShowToast('已保存磁带分享海报');
              }}
            >
              <span className="text-xl">🖼️</span>
              <span className="text-[11px] font-bold text-on-surface">
                保存海报
              </span>
            </button>
            <button
              type="button"
              className="btn-3d-ceramic p-2.5 rounded-2xl flex flex-col items-center gap-1"
              onClick={() => onCopyShareCode(shareCode)}
            >
              <span className="text-xl">🔗</span>
              <span className="text-[11px] font-bold text-on-surface">
                复制口令
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Weekly Listening Report Modal */}
      {activeModal === 'modal-weekly-report' && (
        <div
          className="surface-3d rounded-[28px] p-5 max-w-sm w-full space-y-4 transition-colors duration-300"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl btn-3d-mint text-secondary flex items-center justify-center">
                <span className="material-symbols-outlined text-lg">
                  bar_chart
                </span>
              </span>
              <h3 className="text-base font-extrabold text-on-surface">
                本周收听报告
              </h3>
            </div>
            <button
              type="button"
              className="w-8 h-8 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface-variant"
              onClick={onClose}
              aria-label="关闭收听报告"
            >
              <span className="material-symbols-outlined text-base">close</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="surface-recessed rounded-2xl p-3 text-center">
              <p className="text-[11px] text-on-surface-variant">
                本周累计收听
              </p>
              <p className="text-xl font-extrabold text-primary mt-0.5 tabular-nums">
                210 <span className="text-xs font-bold">分钟</span>
              </p>
            </div>
            <div className="surface-recessed rounded-2xl p-3 text-center">
              <p className="text-[11px] text-on-surface-variant">
                日均护耳时长
              </p>
              <p className="text-xl font-extrabold text-secondary mt-0.5 tabular-nums">
                30 <span className="text-xs font-bold">分钟</span>
              </p>
            </div>
          </div>

          <div className="surface-recessed rounded-2xl p-3.5 space-y-2.5">
            <p className="text-xs font-extrabold text-on-surface">
              偏好故事类型
            </p>
            <div className="space-y-2">
              <div>
                <div className="flex justify-between text-[11px] font-bold mb-1">
                  <span>🌙 睡前童话</span>
                  <span className="text-primary tabular-nums">62%</span>
                </div>
                <div className="w-full h-2 bg-surface-high rounded-full overflow-hidden">
                  <div className="w-[62%] h-full bg-primary rounded-full" />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] font-bold mb-1">
                  <span>🐳 自然科普</span>
                  <span className="text-secondary tabular-nums">28%</span>
                </div>
                <div className="w-full h-2 bg-surface-high rounded-full overflow-hidden">
                  <div className="w-[28%] h-full bg-secondary rounded-full" />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] font-bold mb-1">
                  <span>🚀 宇宙冒险</span>
                  <span className="text-on-surface-variant tabular-nums">
                    10%
                  </span>
                </div>
                <div className="w-full h-2 bg-surface-high rounded-full overflow-hidden">
                  <div className="w-[10%] h-full bg-primary-accent rounded-full" />
                </div>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-on-surface-variant text-center">
            林小星本周睡前伴读非常规律，继续保持哦 ✨
          </p>
          <button
            type="button"
            className="btn-3d-primary w-full py-2.5 rounded-full font-bold text-sm"
            onClick={onClose}
          >
            我知道了
          </button>
        </div>
      )}

      {/* Favorites Modal */}
      {activeModal === 'modal-favorites' && (
        <div
          className="surface-3d rounded-[28px] p-5 max-w-sm w-full space-y-3 transition-colors duration-300"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-on-surface">
              我的收藏
            </h3>
            <button
              type="button"
              className="w-8 h-8 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface-variant"
              onClick={onClose}
              aria-label="关闭"
            >
              <span className="material-symbols-outlined text-base">close</span>
            </button>
          </div>
          <div className="space-y-2 text-left max-h-72 overflow-y-auto no-scrollbar">
            {favoriteStories.length === 0 ? (
              <p className="text-xs text-on-surface-variant text-center py-6">
                还没有收藏的故事，去故事书架点亮小红心吧
              </p>
            ) : (
              favoriteStories.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="w-full text-left p-2.5 rounded-2xl surface-recessed flex items-center gap-3 hover:brightness-95 transition"
                  onClick={() => {
                    onClose();
                    onOpenStoryDetail(s.id);
                  }}
                >
                  <StoryArtwork
                    src={s.cover}
                    alt={s.title}
                    fallbackEmoji={s.emoji}
                    className="w-11 h-11 rounded-xl shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate text-on-surface">
                      《{s.title}》
                    </p>
                    <p className="text-xs text-on-surface-variant truncate">
                      {s.episodes[0]?.name || s.meta}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-primary">
                    play_circle
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Recent Modal */}
      {activeModal === 'modal-recent' && (
        <div
          className="surface-3d rounded-[28px] p-5 max-w-sm w-full space-y-3 transition-colors duration-300"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-on-surface">
              最近播放
            </h3>
            <button
              type="button"
              className="w-8 h-8 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface-variant"
              onClick={onClose}
              aria-label="关闭"
            >
              <span className="material-symbols-outlined text-base">close</span>
            </button>
          </div>
          <div className="space-y-2 text-left">
            <button
              type="button"
              className="w-full text-left p-2.5 rounded-2xl surface-recessed flex items-center gap-3 hover:brightness-95 transition"
              onClick={() => {
                onClose();
                onPlayTrackIndex(0);
              }}
            >
              <StoryArtwork
                src={COVER_IMAGES.hedgehog}
                alt="森林里的小刺猬"
                fallbackEmoji="🦔"
                className="w-11 h-11 rounded-xl shrink-0"
              />
              <div className="flex-1">
                <p className="text-sm font-bold text-on-surface">
                  《森林里的小刺猬》
                </p>
                <p className="text-xs text-on-surface-variant">
                  刚刚收听 · 第3集
                </p>
              </div>
              <span className="material-symbols-outlined text-secondary">
                graphic_eq
              </span>
            </button>
            <button
              type="button"
              className="w-full text-left p-2.5 rounded-2xl surface-recessed flex items-center gap-3 hover:brightness-95 transition"
              onClick={() => {
                onClose();
                onPlayTrackIndex(2);
              }}
            >
              <StoryArtwork
                src={COVER_IMAGES.whale}
                alt="深海两万里的秘密"
                fallbackEmoji="🐳"
                className="w-11 h-11 rounded-xl shrink-0"
              />
              <div className="flex-1">
                <p className="text-sm font-bold text-on-surface">
                  《深海两万里的秘密》
                </p>
                <p className="text-xs text-on-surface-variant">昨天 · 第2集</p>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant">
                play_circle
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
