import React, { useState } from 'react';
import { COVER_IMAGES } from '../data/stories';
import { ShelfStory, Track, ViewId } from '../types';
import {
  filterShelfStories,
  formatTime,
  SHELF_AGE_FILTERS,
  SHELF_THEME_FILTERS,
} from '../utils/storyLogic';
import { CassetteTapeCard } from './CassetteTapeCard';
import { StoryArtwork } from './StoryArtwork';

interface ShelfViewProps {
  currentTrack: Track;
  isPlaying: boolean;
  stories: ShelfStory[];
  onContinueListening: () => void;
  onOpenDetail: (storyId: string) => void;
  onToggleLike: (storyId: string) => void;
  onAddToQueue: (story: ShelfStory) => void;
  onNavigate: (view: ViewId) => void;
}

export const ShelfView: React.FC<ShelfViewProps> = ({
  currentTrack,
  isPlaying,
  stories,
  onContinueListening,
  onOpenDetail,
  onToggleLike,
  onAddToQueue,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [ageFilter, setAgeFilter] = useState<string>('全部');
  const [themeFilter, setThemeFilter] = useState<string>('全部主题');
  const [poppingId, setPoppingId] = useState<string | null>(null);
  const [animKey, setAnimKey] = useState(0);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const hasActiveFilter =
    normalizedQuery.length > 0 ||
    ageFilter !== '全部' ||
    themeFilter !== '全部主题';
  const showRadioSection = !hasActiveFilter;
  const filteredStories = filterShelfStories(
    stories,
    searchQuery,
    ageFilter,
    themeFilter
  );

  const clearFilters = () => {
    setSearchQuery('');
    setAgeFilter('全部');
    setThemeFilter('全部主题');
    setAnimKey((k) => k + 1);
  };

  const handleSelectAge = (age: string) => {
    setAgeFilter(age);
    setAnimKey((k) => k + 1);
  };

  const handleSelectTheme = (theme: string) => {
    setThemeFilter(theme);
    setAnimKey((k) => k + 1);
  };

  const activeFilterSummary = [
    ageFilter !== '全部' ? ageFilter : null,
    themeFilter !== '全部主题' ? themeFilter : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <section className="view-enter pb-28">
      <header className="flex items-center justify-between px-5 py-3 bg-surface/85 backdrop-blur-md sticky top-0 z-20 transition-colors duration-300">
        <button
          type="button"
          className="w-10 h-10 rounded-full btn-3d-ceramic flex items-center justify-center text-secondary"
          onClick={() => onNavigate('view-player')}
          aria-label="返回随身听"
        >
          <span className="material-symbols-outlined text-[20px]">radio</span>
        </button>
        <div className="text-center">
          <h1 className="text-base font-extrabold tracking-tight">故事书架</h1>
          <p className="text-[10px] font-semibold text-on-surface-variant">
            精选磁带与晚安电台
          </p>
        </div>
        <button
          type="button"
          className="w-10 h-10 rounded-full btn-3d-ceramic flex items-center justify-center text-on-surface-variant"
          onClick={() => onNavigate('view-timer')}
          aria-label="睡前定时"
        >
          <span className="material-symbols-outlined text-[20px]">bedtime</span>
        </button>
      </header>

      <div className="px-5 pt-2 space-y-4">
        {/* Continue Listening Elevated Card */}
        <button
          type="button"
          className="w-full text-left surface-3d rounded-2xl p-3 flex items-center gap-3 hover:brightness-[1.01] active:scale-[0.99] transition"
          onClick={onContinueListening}
        >
          <StoryArtwork
            src={currentTrack.cover}
            alt={currentTrack.title}
            fallbackEmoji={currentTrack.emoji}
            className="w-12 h-12 rounded-xl shrink-0 shadow-sm"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-bold">
              <span className="text-primary">继续收听</span>
              <span aria-hidden="true" className="text-on-surface-variant/40">
                ·
              </span>
              <span className="text-on-surface-variant tabular-nums">
                {formatTime(currentTrack.current)} /{' '}
                {formatTime(currentTrack.duration)}
              </span>
            </div>
            <p className="text-xs font-extrabold text-on-surface truncate mt-0.5">
              {currentTrack.title} · {currentTrack.ep}
            </p>
          </div>
          <span className="btn-3d-primary px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-0.5 shrink-0">
            <span className="material-symbols-outlined icon-filled text-sm">
              play_arrow
            </span>
            继续
          </span>
        </button>

        {/* Recessed Search Bar */}
        <div className="surface-recessed flex items-center gap-2.5 rounded-2xl px-4 py-2.5 focus-within:ring-2 focus-within:ring-secondary/35 transition">
          <span className="material-symbols-outlined text-on-surface-variant text-xl">
            search
          </span>
          <input
            aria-label="搜索故事"
            className="bg-transparent text-sm w-full outline-none border-none p-0 focus:ring-0 placeholder:text-on-surface-variant/70 text-on-surface"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索故事、十万个为什么或磁带编号..."
            type="text"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              className="text-on-surface-variant hover:text-on-surface"
              onClick={() => setSearchQuery('')}
              aria-label="清空搜索"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          )}
        </div>

        {/* Quick Filter Bar: Age & Theme Classification */}
        <section
          aria-label="按年龄与主题分类筛选"
          className="surface-3d rounded-[22px] p-3.5 space-y-2.5 transition-colors duration-300"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-extrabold text-on-surface flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[16px] text-secondary"
              >
                tune
              </span>
              按年龄与主题筛选
            </h2>
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[11px] font-bold text-primary hover:opacity-80 transition whitespace-nowrap shrink-0"
              >
                重置筛选
              </button>
            ) : (
              <span className="text-[11px] font-semibold text-on-surface-variant tabular-nums">
                共 {stories.length} 张磁带
              </span>
            )}
          </div>

          {/* Age Row */}
          <div
            role="group"
            aria-label="按年龄筛选"
            className="flex items-center gap-2"
          >
            <span className="text-[11px] font-bold text-on-surface-variant shrink-0 w-7">
              年龄
            </span>
            <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {SHELF_AGE_FILTERS.map((age) => {
                const active = ageFilter === age;
                return (
                  <button
                    key={age}
                    type="button"
                    aria-pressed={active}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition shrink-0 whitespace-nowrap ${
                      active
                        ? 'bg-secondary text-white shadow-[0_6px_14px_-4px_rgba(40,122,100,0.45)]'
                        : 'surface-recessed text-on-surface-variant hover:text-on-surface'
                    }`}
                    onClick={() => handleSelectAge(age)}
                  >
                    {age}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Theme Row */}
          <div
            role="group"
            aria-label="按主题筛选"
            className="flex items-center gap-2 pt-2 border-t border-outline/60"
          >
            <span className="text-[11px] font-bold text-on-surface-variant shrink-0 w-7">
              主题
            </span>
            <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {SHELF_THEME_FILTERS.map((theme) => {
                const active = themeFilter === theme;
                return (
                  <button
                    key={theme}
                    type="button"
                    aria-pressed={active}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition shrink-0 whitespace-nowrap ${
                      active
                        ? 'btn-3d-primary'
                        : 'surface-recessed text-on-surface-variant hover:text-on-surface'
                    }`}
                    onClick={() => handleSelectTheme(theme)}
                  >
                    {theme}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Today's Recommended Radio Showcase */}
        {showRadioSection && (
          <div>
            <div className="flex items-center justify-between mb-2.5 px-0.5">
              <h2 className="text-[15px] font-extrabold text-on-surface">
                今日推荐电台
              </h2>
              <span className="text-[11px] font-semibold text-on-surface-variant">
                FM 92.6 · 每日更新
              </span>
            </div>

            <button
              type="button"
              className="w-full text-left surface-3d rounded-[24px] p-3.5 flex gap-3.5 items-center hover:brightness-[1.01] active:scale-[0.99] transition"
              onClick={() => onOpenDetail('secret-radio')}
            >
              <StoryArtwork
                src={COVER_IMAGES.secretRadio}
                alt="森林里的秘密电台"
                fallbackEmoji="🌙"
                className="w-24 h-24 rounded-[18px] shrink-0 artwork-frame"
              />
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-bold text-secondary">
                  睡前电台 · 共5集 · 4-8岁
                </p>
                <h3 className="text-base font-extrabold mt-0.5 truncate text-on-surface">
                  《森林里的秘密电台》
                </h3>
                <p className="text-xs text-on-surface-variant line-clamp-2 mt-1 leading-relaxed">
                  轻柔风铃与森林晚安故事，陪伴宝贝进入甜美梦乡。
                </p>
                <div className="flex justify-end mt-2">
                  <span className="btn-3d-primary px-3.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1">
                    <span className="material-symbols-outlined icon-filled text-sm">
                      play_arrow
                    </span>
                    立即收听
                  </span>
                </div>
              </div>
            </button>
          </div>
        )}

        {/* Tape Shelf */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5 px-0.5">
            <h2 className="text-[15px] font-extrabold text-on-surface truncate">
              {activeFilterSummary
                ? `筛选结果 · ${activeFilterSummary}`
                : '精选磁带书架'}
            </h2>
            <span className="text-[11px] font-semibold text-on-surface-variant shrink-0 tabular-nums">
              共 {filteredStories.length} 张磁带
            </span>
          </div>

          {filteredStories.length > 0 ? (
            <div key={animKey} className="space-y-3.5 shelf-fade">
              {filteredStories.map((s) => (
                <CassetteTapeCard
                  key={s.id}
                  story={s}
                  currentTrackTitle={currentTrack.title}
                  isGlobalPlaying={isPlaying}
                  isPopping={poppingId === s.id}
                  onOpenDetail={onOpenDetail}
                  onAddToQueue={onAddToQueue}
                  onToggleLike={(storyId) => {
                    setPoppingId(storyId);
                    onToggleLike(storyId);
                    window.setTimeout(() => setPoppingId(null), 360);
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="surface-3d rounded-3xl p-8 text-center space-y-3 mt-2">
              <div className="w-14 h-14 mx-auto rounded-2xl surface-recessed flex items-center justify-center text-3xl">
                📼
              </div>
              <h3 className="text-sm font-extrabold">当前筛选暂无匹配故事</h3>
              <p className="text-xs text-on-surface-variant">
                换一个年龄或主题标签试试，或一键重置查看全部晚安故事
              </p>
              <button
                type="button"
                className="btn-3d-primary px-4 py-2 rounded-full text-xs font-bold"
                onClick={clearFilters}
              >
                重置筛选条件
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
