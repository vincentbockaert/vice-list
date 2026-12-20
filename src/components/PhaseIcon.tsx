import React from 'react';
import {
  Briefcase,
  Crown,
  Flame,
  Home,
  PhoneOff,
  Radio,
  Shield,
  Skull,
  Sparkles,
  Star,
  Target,
  Users,
  Zap,
} from 'lucide-react';
import type { PhaseTier, RelationCategory } from '../types/vice';

interface PhaseIconProps {
  category: RelationCategory;
  tier: PhaseTier;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Renders category- and tier-specific GTA 6 relationship phase icons.
 * Romantic uses the exact 4 heart states:
 * 1/4 Grey/purple broken heart
 * 2/4 Half-broken pink & grey heart
 * 3/4 Solid pink heart
 * 4/4 Flaming heart
 */
export const PhaseIcon: React.FC<PhaseIconProps> = ({
  category,
  tier,
  size = 'md',
}) => {
  const dim = size === 'sm' ? 18 : size === 'lg' ? 28 : 22;

  if (category === 'romantic') {
    if (tier === 1) {
      // Grey / purple broken heart
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 24 24"
          fill="none"
          aria-label="Running on Empty"
        >
          <path
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            fill="#6b5c85"
            stroke="#9b8ab8"
            strokeWidth="1.2"
          />
          <path
            d="M12.5 5.2L10.3 9.5L13.6 12.2L11.2 17.5"
            stroke="#0b0714"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    }
    if (tier === 2) {
      // Half-broken pink & grey heart
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 24 24"
          fill="none"
          aria-label="Partners in Crime"
        >
          <defs>
            <linearGradient id="halfHeartGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="50%" stopColor="#ff2e93" />
              <stop offset="50%" stopColor="#6b5c85" />
            </linearGradient>
          </defs>
          <path
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            fill="url(#halfHeartGrad)"
            stroke="#f472b6"
            strokeWidth="1.1"
          />
          <path
            d="M12.2 6L10.8 10L13.2 12.5L11.8 16.5"
            stroke="#0b0714"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    }
    if (tier === 3) {
      // Solid pink heart
      return (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 24 24"
          fill="none"
          className="drop-shadow-[0_0_8px_rgba(255,46,147,0.8)]"
          aria-label="Crazy in Love"
        >
          <path
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            fill="#ff2e93"
            stroke="#ff9cc9"
            strokeWidth="1.1"
          />
        </svg>
      );
    }
    // Tier 4: Flaming heart
    return (
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 24 24"
        fill="none"
        className="drop-shadow-[0_0_10px_rgba(255,107,53,0.9)]"
        aria-label="Hot Together"
      >
        <defs>
          <linearGradient id="flameHeartGrad" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#ff2e93" />
            <stop offset="55%" stopColor="#ff6b35" />
            <stop offset="100%" stopColor="#ffb830" />
          </linearGradient>
        </defs>
        {/* Outer flames */}
        <path
          d="M12 1.2C13.6 3.2 14.4 4.8 14.2 6.5C15.8 5.2 17 3.8 17.4 2.5C19.8 4.8 21.5 7.6 21.5 10.6C21.5 15.2 17.5 19.2 12 22.5C6.5 19.2 2.5 15.2 2.5 10.6C2.5 7.2 4.6 4.4 7.2 2.4C7.5 4 8.4 5.2 9.6 6.1C9.5 4.2 10.4 2.6 12 1.2Z"
          fill="url(#flameHeartGrad)"
        />
        {/* Inner glowing heart core */}
        <path
          d="M12 19.5l-.95-.88C7.6 15.5 5.4 13.5 5.4 11c0-2 1.55-3.55 3.55-3.55 1.15 0 2.25.55 3.05 1.4.8-.85 1.9-1.4 3.05-1.4 2 0 3.55 1.55 3.55 3.55 0 2.5-2.2 4.5-5.65 7.62L12 19.5z"
          fill="#fff1f7"
          opacity="0.92"
        />
      </svg>
    );
  }

  const cls =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';

  if (category === 'corporate') {
    if (tier === 1) return <Skull className={`${cls} text-[#9d8fb8]`} />;
    if (tier === 2) return <Briefcase className={`${cls} text-[#00f0ff]`} />;
    if (tier === 3) return <Shield className={`${cls} text-[#ffb830]`} />;
    return (
      <Crown
        className={`${cls} fill-[#f5c542]/30 text-[#f5c542] drop-shadow-[0_0_8px_rgba(245,197,66,0.8)]`}
      />
    );
  }

  if (category === 'crew') {
    if (tier === 1) return <Radio className={`${cls} text-[#9d8fb8]`} />;
    if (tier === 2) return <Users className={`${cls} text-[#00f0ff]`} />;
    if (tier === 3) return <Star className={`${cls} fill-[#ffb830] text-[#ffb830]`} />;
    return (
      <Flame
        className={`${cls} fill-[#ff2e93]/40 text-[#ff2e93] drop-shadow-[0_0_8px_rgba(255,46,147,0.85)]`}
      />
    );
  }

  if (category === 'family') {
    if (tier === 1) return <PhoneOff className={`${cls} text-[#9d8fb8]`} />;
    if (tier === 2) return <Home className={`${cls} text-[#ff6b35]`} />;
    if (tier === 3) return <Sparkles className={`${cls} text-[#ffb830]`} />;
    return (
      <Crown
        className={`${cls} fill-[#f5c542]/30 text-[#f5c542] drop-shadow-[0_0_8px_rgba(245,197,66,0.8)]`}
      />
    );
  }

  // Self / Future You
  if (tier === 1) return <Skull className={`${cls} text-[#9d8fb8]`} />;
  if (tier === 2) return <Target className={`${cls} text-[#00f0ff]`} />;
  if (tier === 3) return <Zap className={`${cls} fill-[#a855f7] text-[#a855f7]`} />;
  return (
    <Flame
      className={`${cls} fill-[#ff2e93]/40 text-[#ffb830] drop-shadow-[0_0_8px_rgba(255,184,48,0.85)]`}
    />
  );
};
