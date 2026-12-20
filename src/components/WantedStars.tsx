import React from 'react';
import { Star } from 'lucide-react';
import type { PriorityLevel } from '../types/vice';
import { priorityToWantedStars } from '../utils/reputation';

interface WantedStarsProps {
  priority: PriorityLevel;
  size?: 'sm' | 'md';
  interactive?: boolean;
  onChange?: (priority: PriorityLevel) => void;
}

const LABELS: Record<PriorityLevel, string> = {
  1: '4-Star Urgent',
  2: '3-Star High',
  3: '2-Star Normal',
  4: '1-Star Chill',
};

export const WantedStars: React.FC<WantedStarsProps> = ({
  priority,
  size = 'sm',
  interactive = false,
  onChange,
}) => {
  const activeStars = priorityToWantedStars(priority);
  const iconClass = size === 'sm' ? 'h-3.5 w-3.5' : 'h-5 w-5';

  if (!interactive) {
    return (
      <div
        className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 ${
          priority === 1
            ? 'bg-[#ff2a55]/15 border border-[#ff2a55]/45 animate-wanted-flash'
            : 'bg-white/5 border border-white/10'
        }`}
        title={LABELS[priority]}
      >
        {[1, 2, 3, 4].map((starIdx) => {
          const filled = starIdx <= activeStars;
          return (
            <Star
              key={starIdx}
              className={`${iconClass} transition-colors ${
                filled
                  ? priority === 1
                    ? 'fill-[#ff2a55] text-[#ff2a55]'
                    : priority === 2
                    ? 'fill-[#ffb830] text-[#ffb830]'
                    : priority === 3
                    ? 'fill-[#00f0ff] text-[#00f0ff]'
                    : 'fill-[#9d8fb8] text-[#9d8fb8]'
                  : 'text-white/15'
              }`}
            />
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <div className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#0b0714] px-2.5 py-1.5">
        {[1, 2, 3, 4].map((starIdx) => {
          const targetPriority = (5 - starIdx) as PriorityLevel;
          const filled = starIdx <= activeStars;
          return (
            <button
              key={starIdx}
              type="button"
              onClick={() => onChange?.(targetPriority)}
              className="p-0.5 transition-transform hover:scale-115 focus:outline-none"
              title={LABELS[targetPriority]}
            >
              <Star
                className={`${iconClass} ${
                  filled
                    ? priority === 1
                      ? 'fill-[#ff2a55] text-[#ff2a55] drop-shadow-[0_0_6px_rgba(255,42,85,0.7)]'
                      : 'fill-[#ffb830] text-[#ffb830] drop-shadow-[0_0_6px_rgba(255,184,48,0.6)]'
                    : 'text-white/20 hover:text-white/50'
                }`}
              />
            </button>
          );
        })}
      </div>
      <span className="font-mono-hud text-xs text-[#9d8fb8]">{LABELS[priority]}</span>
    </div>
  );
};
