import React, { useEffect, useState } from 'react';
import { ModalId, ShelfStory, ViewId } from '../types';
import { StoryArtwork } from './StoryArtwork';

interface DetailViewProps {
  story: ShelfStory;
  onPlayEpisode: (story: ShelfStory, epIdx: number) => void;
  onToggleEpCache: (storyId: string, epIdx: number) => void;
  onOpenShare: () => void;
  onOpenModal: (modal: ModalId) => void;
  onNavigate: (view: ViewId) => void;
}

export const DetailView: React.FC<DetailViewProps> = ({
  story,
  onPlayEpisode,
  onToggleEpCache,
  onOpenShare,
  onOpenModal,
  onNavigate,
}) => {
  const [descExpanded, setDescExpanded] = useState(false);

  useEffect(() => {
    setDescExpanded(false);
  }, [story.id]);

  return (
    <section className="view-enter pb-10">
      <header className="flex items-center justify-between px-5 py-3 bg-surface/85 backdrop-blur-md sticky top-0 z-20 transition-colors duration-300">
        <button
          type="button"
          className="w-10 h-10 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface"
          onClick={() => onNavigate('view-shelf')}
          aria-label="返回故事书架"
        >
          <span className="material-symbols-outlined text-[20px]">
            arrow_back
          </span>
        </button>
        <h1 className="text-base font-extrabold tracking-tight">故事详情</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="w-10 h-10 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface-variant"
            onClick={onOpenShare}
            aria-label="分享磁带"
          >
            <span className="material-symbols-outlined text-[19px]">share</span>
          </button>
          <button
            type="button"
            className="w-10 h-10 rounded-full btn-3d-ceramic flex items-center justify-center text-secondary"
            onClick={() => onOpenModal('modal-cache-confirm')}
            aria-label="离线缓存整张磁带"
          >
            <span className="material-symbols-outlined text-[20px]">
              download
            </span>
          </button>
        </div>
      </header>

      <div className="px-5 pt-2 space-y-5">
        <div className="surface-3d rounded-[28px] p-5 text-center space-y-3.5 transition-colors duration-300">
          <StoryArtwork
            src={story.cover}
            alt={story.title}
            fallbackEmoji={story.emoji}
            className="w-full aspect-[4/3] rounded-[20px] artwork-frame"
          />

          <div className="text-xs font-semibold text-secondary flex items-center justify-center gap-2 pt-1">
            <span>{story.age}</span>
            <span aria-hidden="true" className="text-on-surface-variant/40">
              ·
            </span>
            <span className="text-on-surface-variant">{story.tape}</span>
          </div>

          <h2 className="text-xl font-extrabold text-on-surface">
            《{story.title}》
          </h2>

          <div className="space-y-1.5">
            <p
              className={`text-xs leading-relaxed text-on-surface-variant transition-all ${
                descExpanded ? '' : 'line-clamp-2'
              }`}
            >
              {story.desc}
            </p>
            <button
              type="button"
              className="text-[11px] font-bold text-primary hover:underline inline-flex items-center gap-0.5"
              onClick={() => setDescExpanded((v) => !v)}
            >
              <span>{descExpanded ? '收起简介' : '展开完整简介'}</span>
              <span className="material-symbols-outlined text-sm">
                {descExpanded ? 'expand_less' : 'expand_more'}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              className="btn-3d-primary flex-1 py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-1.5"
              onClick={() => onPlayEpisode(story, 0)}
            >
              <span className="material-symbols-outlined icon-filled text-lg">
                play_arrow
              </span>
              全部播放
            </button>
            <button
              type="button"
              className="btn-3d-ceramic px-4 py-3 rounded-2xl font-bold text-sm text-on-surface flex items-center gap-1.5"
              onClick={() => onNavigate('view-timer')}
            >
              <span className="material-symbols-outlined text-lg text-primary">
                bedtime
              </span>
              睡前定时
            </button>
          </div>
        </div>

        {/* Episode List */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-[15px] font-extrabold text-on-surface">
              剧集列表
            </h3>
            <span className="text-xs font-medium text-on-surface-variant">
              共 {story.episodes.length} 集
            </span>
          </div>
          <div className="space-y-2.5">
            {story.episodes.map((ep, idx) => (
              <div
                key={ep.name}
                className={`${
                  idx === 0
                    ? 'surface-3d ring-1 ring-primary/30'
                    : 'surface-3d'
                } rounded-2xl p-3.5 flex items-center gap-3 transition`}
              >
                <button
                  type="button"
                  onClick={() => onPlayEpisode(story, idx)}
                  className="flex-1 min-w-0 flex items-center gap-3 text-left"
                >
                  <span
                    className={`w-10 h-10 rounded-full ${
                      idx === 0
                        ? 'btn-3d-primary'
                        : 'surface-recessed text-on-surface-variant'
                    } font-bold text-xs flex items-center justify-center shrink-0 tabular-nums`}
                  >
                    {idx === 0 ? (
                      <span className="material-symbols-outlined text-lg">
                        graphic_eq
                      </span>
                    ) : (
                      `0${idx + 1}`
                    )}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm font-bold ${
                        idx === 0 ? 'text-primary' : 'text-on-surface'
                      } truncate`}
                    >
                      {ep.name}
                    </p>
                    <p className="text-xs text-on-surface-variant tabular-nums mt-0.5">
                      {ep.time} · {ep.progress}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleEpCache(story.id, idx)}
                  title={ep.cached ? '已离线缓存' : '离线缓存本集'}
                  aria-label={
                    ep.cached
                      ? `已离线缓存${ep.name}`
                      : `离线缓存${ep.name}`
                  }
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition shrink-0 ${
                    ep.cached
                      ? 'btn-3d-mint text-secondary'
                      : 'btn-3d-ceramic text-on-surface-variant hover:text-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">
                    {ep.cached ? 'check_circle' : 'download'}
                  </span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
