import React, { useRef, useState } from 'react';
import { ShelfStory } from '../types';
import {
  CassetteTiltState,
  computeCassetteTilt,
  getCassetteSpoolVisuals,
  isStoryMatchingTrack,
  RESTING_CASSETTE_TILT,
} from '../utils/cassetteCardMotion';
import { StoryArtwork } from './StoryArtwork';

interface CassetteTapeCardProps {
  story: ShelfStory;
  currentTrackTitle: string;
  isGlobalPlaying: boolean;
  isPopping: boolean;
  onOpenDetail: (storyId: string) => void;
  onAddToQueue: (story: ShelfStory) => void;
  onToggleLike: (storyId: string) => void;
}

const SPOKE_ANGLES = [0, 60, 120, 180, 240, 300] as const;
const WINDOW_ANGLES = [0, 120, 240] as const;

interface MagneticReelSvgProps {
  tapeRadius: number;
  isSpinning: boolean;
  spinDurationSec: number;
  phaseOffsetDeg?: number;
}

const MagneticReelSvg: React.FC<MagneticReelSvgProps> = ({
  tapeRadius,
  isSpinning,
  spinDurationSec,
  phaseOffsetDeg = 0,
}) => {
  return (
    <div className="relative w-7 h-7 shrink-0 flex items-center justify-center">
      <svg
        viewBox="0 0 28 28"
        className="w-7 h-7 overflow-visible"
        aria-hidden="true"
      >
        {/* Wound dark magnetic oxide tape pack */}
        <circle
          cx="14"
          cy="14"
          r={tapeRadius}
          fill="#2d2622"
          className="dark:fill-[#1d1917]"
        />
        {/* Subtle wound magnetic ribbon groove highlight */}
        <circle
          cx="14"
          cy="14"
          r={Math.max(7.6, tapeRadius - 1.3)}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="0.65"
        />

        {/* Rotating precision-toothed sprocket hub */}
        <g
          className="cassette-reel-rotor"
          style={
            {
              animationDuration: `${spinDurationSec}s`,
              animationPlayState: isSpinning ? 'running' : 'paused',
            } as React.CSSProperties
          }
        >
          <g transform={`rotate(${phaseOffsetDeg} 14 14)`}>
            {/* Ceramic-ivory hub flange */}
            <circle
              cx="14"
              cy="14"
              r="7.4"
              fill="#f7fbf9"
              stroke="#bfd0c8"
              strokeWidth="0.9"
              className="dark:fill-[#2c3a35] dark:stroke-[#475d55]"
            />

            {/* 3 radial tension windows for vivid rotational readability */}
            {WINDOW_ANGLES.map((deg) => (
              <path
                key={deg}
                d="M12.7 8.1 A5.6 5.6 0 0 1 15.3 8.1 L14.8 10.6 A3.2 3.2 0 0 0 13.2 10.6 Z"
                fill="#5e726b"
                opacity="0.58"
                transform={`rotate(${deg} 14 14)`}
              />
            ))}

            {/* 6 precision sprocket drive teeth */}
            {SPOKE_ANGLES.map((deg) => (
              <rect
                key={deg}
                x="13.35"
                y="9.6"
                width="1.3"
                height="2.1"
                rx="0.5"
                fill="#287a64"
                className="dark:fill-[#53a88e]"
                transform={`rotate(${deg} 14 14)`}
              />
            ))}

            {/* Inner spindle ring + metallic center pin */}
            <circle
              cx="14"
              cy="14"
              r="3.2"
              fill="#dfe9e4"
              stroke="#9eb5ab"
              strokeWidth="0.7"
              className="dark:fill-[#1b2421] dark:stroke-[#536c63]"
            />
            <circle cx="14" cy="14" r="1.4" fill="#d95b38" />
          </g>
        </g>
      </svg>
    </div>
  );
};

export const CassetteTapeCard: React.FC<CassetteTapeCardProps> = ({
  story,
  currentTrackTitle,
  isGlobalPlaying,
  isPopping,
  onOpenDetail,
  onAddToQueue,
  onToggleLike,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isEngaged, setIsEngaged] = useState(false);
  const [tilt, setTilt] = useState<CassetteTiltState>(RESTING_CASSETTE_TILT);

  const isCurrent = isStoryMatchingTrack(story.title, currentTrackTitle);
  const spools = getCassetteSpoolVisuals({
    story,
    currentTrackTitle,
    isGlobalPlaying,
    isEngaged,
  });

  const updateTiltFromPointer = (clientX: number, clientY: number) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setTilt(
      computeCassetteTilt({
        pointerX: clientX,
        pointerY: clientY,
        rectLeft: rect.left,
        rectTop: rect.top,
        rectWidth: rect.width,
        rectHeight: rect.height,
        maxTiltDeg: 6.5,
      })
    );
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsEngaged(true);
    updateTiltFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isEngaged) setIsEngaged(true);
    updateTiltFromPointer(e.clientX, e.clientY);
  };

  const handlePointerLeave = () => {
    setIsEngaged(false);
    setTilt(RESTING_CASSETTE_TILT);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsEngaged(true);
    updateTiltFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    // Keep hover state on desktop mouse; reset cleanly for touch pointers
    setIsEngaged(false);
    setTilt(RESTING_CASSETTE_TILT);
  };

  const transformStyle = isEngaged
    ? `perspective(920px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) translate3d(0, ${tilt.liftY}px, 0) scale(1.015)`
    : 'perspective(920px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0) scale(1)';

  return (
    <div className="cassette-3d-stage">
      <div
        ref={cardRef}
        data-testid="cassette-card"
        data-story-id={story.id}
        data-engaged={isEngaged ? 'true' : 'false'}
        data-spinning={spools.isSpinning ? 'true' : 'false'}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerLeave}
        style={{ transform: transformStyle }}
        className={`cassette-3d-card surface-3d relative rounded-[22px] p-3 overflow-hidden ${
          isCurrent ? 'ring-1 ring-secondary/35' : ''
        }`}
      >
        {/* Dynamic 3D Specular Sheen Layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[22px] transition-opacity duration-300"
          style={{
            opacity: isEngaged ? 1 : 0,
            background: `radial-gradient(240px circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.14) 38%, transparent 72%)`,
          }}
        />

        {/* Subtle Hardware Micro-Screws in top corners */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 left-2 w-1.5 h-1.5 rounded-full bg-on-surface-variant/20 shadow-inner"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-on-surface-variant/20 shadow-inner"
        />

        {/* Top Cassette Header: Tape Label + Recessed Dual Magnetic Reel Window */}
        <div className="relative z-10 flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-outline/60 px-0.5">
          <div className="min-w-0 flex items-center gap-1.5">
            <span className="text-[10px] font-extrabold text-secondary tracking-wide truncate">
              {story.tape}
            </span>
            {isCurrent && isGlobalPlaying && (
              <>
                <span
                  aria-hidden="true"
                  className="text-on-surface-variant/35 text-[10px]"
                >
                  ·
                </span>
                <span className="text-[10px] font-extrabold text-primary shrink-0">
                  播放中
                </span>
              </>
            )}
          </div>

          {/* Recessed Smoked-Acrylic Cassette Window with Dual Rotating Reels */}
          <div className="cassette-window surface-recessed rounded-full px-2 py-0.5 flex items-center gap-1.5 shrink-0 relative overflow-hidden">
            <MagneticReelSvg
              tapeRadius={spools.leftTapeRadius}
              isSpinning={spools.isSpinning}
              spinDurationSec={spools.spinDurationSec}
              phaseOffsetDeg={0}
            />

            {/* Central Tape Bridge & Scale Window */}
            <div className="w-7 flex flex-col items-center justify-center gap-[3px]">
              <div className="flex items-center justify-between w-full px-0.5 opacity-45">
                <span className="w-[1px] h-1 bg-on-surface-variant" />
                <span className="w-[1px] h-1.5 bg-on-surface-variant" />
                <span className="w-[1px] h-1 bg-on-surface-variant" />
                <span className="w-[1px] h-1.5 bg-on-surface-variant" />
                <span className="w-[1px] h-1 bg-on-surface-variant" />
              </div>
              <div className="w-full h-[3px] rounded-full bg-[#3a312c]/70 dark:bg-[#1a1614] overflow-hidden relative">
                <div
                  className={`h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-amber-200/75 to-transparent ${
                    spools.isSpinning ? 'cassette-tape-shimmer' : 'opacity-20'
                  }`}
                />
              </div>
            </div>

            <MagneticReelSvg
              tapeRadius={spools.rightTapeRadius}
              isSpinning={spools.isSpinning}
              spinDurationSec={spools.spinDurationSec}
              phaseOffsetDeg={35}
            />

            {/* Subtle Acrylic Glass Diagonal Highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/25 to-transparent"
            />
          </div>
        </div>

        {/* Bottom Main Content Row: Artwork + Title/Meta + Action Buttons */}
        <div className="relative z-10 flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenDetail(story.id)}
            className="flex-1 min-w-0 flex items-center gap-3 text-left active:scale-[0.99] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/45 rounded-xl"
          >
            <StoryArtwork
              src={story.cover}
              alt={story.title}
              fallbackEmoji={story.emoji}
              className={`w-15 h-15 rounded-2xl shrink-0 shadow-sm transition-transform duration-300 ${
                isEngaged ? 'scale-[1.04]' : ''
              }`}
            />
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-extrabold truncate text-on-surface">
                {story.title}
              </h3>
              <p className="text-xs text-on-surface-variant truncate mt-1">
                {story.meta}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onAddToQueue(story)}
              title="加入下一首"
              aria-label={`将${story.title}加入播放队列`}
              className="w-9 h-9 rounded-full btn-3d-ceramic flex items-center justify-center text-secondary"
            >
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[18px]"
              >
                playlist_add
              </span>
            </button>
            <button
              type="button"
              onClick={() => onToggleLike(story.id)}
              title="收藏"
              aria-label={
                story.liked ? `取消收藏${story.title}` : `收藏${story.title}`
              }
              className="w-9 h-9 rounded-full btn-3d-ceramic flex items-center justify-center text-primary"
            >
              <span
                aria-hidden="true"
                className={`material-symbols-outlined text-[18px] ${
                  story.liked ? 'icon-filled' : ''
                } ${isPopping ? 'heart-pop' : ''}`}
              >
                {story.liked ? 'favorite' : 'favorite_border'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
