import React from 'react';
import { RewardParticle } from '../utils/rewardBurstLogic';

export interface ActiveRewardBurst {
  id: number;
  x: number;
  y: number;
  label: string;
  particles: RewardParticle[];
}

interface RewardBurstOverlayProps {
  bursts: ActiveRewardBurst[];
}

const ParticleGlyph: React.FC<{ particle: RewardParticle }> = ({ particle }) => {
  if (particle.shape === 'coin') {
    return (
      <svg viewBox="0 0 20 20" className="w-4 h-4 drop-shadow-xs" aria-hidden="true">
        <circle cx="10" cy="10" r="9" fill={particle.color} stroke="#d98b16" strokeWidth="1.4" />
        <circle cx="10" cy="10" r="6.4" fill="none" stroke="#fff3c4" strokeWidth="1" opacity="0.85" />
        <path
          d="M10 5.6 L11.3 8.5 L14.4 8.9 L12.1 11 L12.7 14 L10 12.5 L7.3 14 L7.9 11 L5.6 8.9 L8.7 8.5 Z"
          fill="#fff8dc"
        />
      </svg>
    );
  }

  if (particle.shape === 'flower') {
    return (
      <svg viewBox="0 0 20 20" className="w-3.5 h-3.5" aria-hidden="true">
        <circle cx="10" cy="5.2" r="3.4" fill={particle.color} />
        <circle cx="14.6" cy="8.5" r="3.4" fill={particle.color} />
        <circle cx="12.8" cy="13.9" r="3.4" fill={particle.color} />
        <circle cx="7.2" cy="13.9" r="3.4" fill={particle.color} />
        <circle cx="5.4" cy="8.5" r="3.4" fill={particle.color} />
        <circle cx="10" cy="10" r="3" fill="#ffd466" />
      </svg>
    );
  }

  if (particle.shape === 'star') {
    return (
      <svg viewBox="0 0 16 16" className="w-3 h-3" aria-hidden="true">
        <path
          d="M8 0.5 L9.8 6.2 L15.5 8 L9.8 9.8 L8 15.5 L6.2 9.8 L0.5 8 L6.2 6.2 Z"
          fill={particle.color}
        />
      </svg>
    );
  }

  return (
    <span
      className="block w-2 h-1.5 rounded-[2px]"
      style={{ backgroundColor: particle.color }}
    />
  );
};

export const RewardBurstOverlay: React.FC<RewardBurstOverlayProps> = ({
  bursts,
}) => {
  if (bursts.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible z-30"
    >
      {bursts.map((burst) => (
        <div
          key={burst.id}
          data-testid="reward-burst"
          className="absolute"
          style={{ left: `${burst.x}px`, top: `${burst.y}px` }}
        >
          {/* Golden radial shockwave ring */}
          <span className="reward-halo-ring absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-2 border-amber-400/80" />

          {/* Floating +N Coin Celebration Callout */}
          <div className="reward-float-label absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-2.5 py-1 rounded-full bg-gradient-to-r from-[#f5b82e] to-[#ee7958] text-white text-[11px] font-extrabold shadow-md">
            {burst.label}
          </div>

          {/* Radiating Particles */}
          {burst.particles.map((particle) => (
            <span
              key={particle.id}
              className="reward-particle absolute left-0 top-0"
              style={
                {
                  '--tx': `${particle.tx}px`,
                  '--ty': `${particle.ty}px`,
                  '--rot': `${particle.rotationDeg}deg`,
                  '--sc': particle.scale,
                  animationDelay: `${particle.delayMs}ms`,
                  animationDuration: `${particle.durationMs}ms`,
                } as React.CSSProperties
              }
            >
              <ParticleGlyph particle={particle} />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
};
