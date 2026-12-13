import React, { useState } from 'react';

interface StoryArtworkProps {
  src: string;
  alt: string;
  fallbackEmoji: string;
  fallbackBg?: string;
  className?: string;
  imgClassName?: string;
  children?: React.ReactNode;
}

export const StoryArtwork: React.FC<StoryArtworkProps> = ({
  src,
  alt,
  fallbackEmoji,
  fallbackBg = 'from-[#e5f1ea] via-[#d7eadf] to-[#c7e0d3]',
  className = '',
  imgClassName = '',
  children,
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${fallbackBg} ${className}`}
    >
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover artwork-dim ${imgClassName}`}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-4xl select-none">
          {fallbackEmoji}
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/40 dark:ring-white/10" />
      {children}
    </div>
  );
};
