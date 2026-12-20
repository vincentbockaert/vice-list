import React from 'react';
import type { AvatarBackdrop, PhaseTier } from '../types/vice';
import { AVATAR_BACKDROPS } from '../utils/reputation';

interface ViceAvatarProps {
  avatarUrl?: string;
  initials: string;
  avatarColor: string;
  backdrop?: AvatarBackdrop;
  artFilter?: boolean;
  phaseTier?: PhaseTier;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ViceAvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[10px] rounded-md',
  sm: 'h-10 w-10 text-base rounded-lg',
  md: 'h-12 w-12 text-xl rounded-xl',
  lg: 'h-16 w-16 text-2xl rounded-xl',
  xl: 'h-24 w-24 text-4xl rounded-2xl',
};

export const ViceAvatar: React.FC<ViceAvatarProps> = ({
  avatarUrl,
  initials,
  avatarColor,
  backdrop = 'vice-sunset',
  artFilter = false,
  phaseTier,
  size = 'md',
  className = '',
}) => {
  const backdropDef =
    AVATAR_BACKDROPS.find((b) => b.id === backdrop) || AVATAR_BACKDROPS[0];

  const auraStyle =
    phaseTier === 4
      ? {
          borderColor: '#f5c542',
          boxShadow: `0 0 24px rgba(255, 107, 53, 0.7), 0 0 10px rgba(245, 197, 66, 0.9)`,
        }
      : phaseTier === 3
      ? {
          borderColor: avatarColor,
          boxShadow: `0 0 20px ${avatarColor}77`,
        }
      : {
          borderColor: `${avatarColor}88`,
          boxShadow: `0 0 14px ${avatarColor}30`,
        };

  return (
    <div
      className={`relative shrink-0 overflow-hidden border-2 ${SIZE_CLASSES[size]} ${className}`}
      style={{
        background: backdropDef.gradient,
        ...auraStyle,
      }}
    >
      {!avatarUrl && (
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <circle cx="72" cy="34" r="18" fill="#ffb830" />
          <path d="M0 78 L100 72 L100 100 L0 100 Z" fill="#0b0714" />
        </svg>
      )}

      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={initials}
          className="h-full w-full object-cover"
          style={
            artFilter
              ? {
                  filter:
                    'contrast(1.25) saturate(1.45) sepia(0.14) hue-rotate(-8deg)',
                }
              : undefined
          }
        />
      ) : (
        <div className="relative flex h-full w-full items-center justify-center font-gta tracking-wider text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
          {initials}
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-white/10" />
    </div>
  );
};
