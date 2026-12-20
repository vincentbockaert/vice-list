import React, { useMemo } from 'react';
import {
  Flame,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useVice } from '../store/ViceContext';
import { computeStreaks } from '../utils/recurrence';

interface TopHudBarProps {
  title: string;
  subtitle?: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenNewTask: () => void;
  onOpenSettings: () => void;
}

export const TopHudBar: React.FC<TopHudBarProps> = ({
  title,
  subtitle,
  searchQuery,
  onSearchChange,
  onOpenNewTask,
  onOpenSettings,
}) => {
  const { state, toggleSound, undoLastAction } = useVice();

  const currentStreak = useMemo(
    () =>
      computeStreaks((state.completionEvents || []).map((e) => e.completedDate))
        .currentStreak,
    [state.completionEvents]
  );

  return (
    <header className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 bg-[#120a20]/80 px-6 py-3.5 backdrop-blur-md">
      {/* View Title */}
      <div className="min-w-0">
        <h1 className="font-gta text-3xl leading-none tracking-[0.08em] text-white uppercase truncate">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-0.5 text-xs text-[#9d8fb8] truncate">{subtitle}</p>
        )}
      </div>

      {/* Right HUD Controls */}
      <div className="flex items-center gap-2.5">
        {/* Search */}
        <div className="relative hidden lg:block w-52">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8a7ca8]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search missions..."
            className="w-full rounded-lg border border-white/10 bg-[#0b0714]/90 py-1.5 pl-8 pr-3 text-xs text-white placeholder-[#7c6e99] focus:border-[#00f0ff]/60 focus:outline-none"
          />
        </div>

        {/* Undo Button */}
        {state.canUndo && (
          <button
            onClick={undoLastAction}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 font-mono-hud text-xs font-bold text-[#d4c8eb] hover:border-[#00f0ff] hover:text-[#00f0ff] transition-colors"
            title="Undo last action (Ctrl+Z)"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">UNDO</span>
          </button>
        )}

        {/* Daily Streak Flame */}
        <div
          className="hidden sm:flex items-center gap-1.5 rounded-lg border border-[#ff6b35]/35 bg-[#ff6b35]/10 px-2.5 py-1.5"
          title="Consecutive Days Completing Missions"
        >
          <Flame className="h-3.5 w-3.5 text-[#ff6b35]" />
          <span className="font-mono-hud text-xs font-bold text-[#ffb830]">
            {currentStreak}D
          </span>
        </div>

        {/* Respect Counter */}
        <div
          className="hidden sm:flex items-center gap-1.5 rounded-lg border border-[#f5c542]/35 bg-[#f5c542]/10 px-2.5 py-1.5"
          title="Total Respect Earned"
        >
          <Trophy className="h-3.5 w-3.5 text-[#f5c542]" />
          <span className="font-mono-hud text-xs font-bold text-[#f5c542]">
            {state.totalRespect} REP
          </span>
        </div>

        {/* Sound Toggle */}
        <button
          onClick={toggleSound}
          className={`rounded-lg border p-2 transition-colors ${
            state.soundEnabled
              ? 'border-[#00f0ff]/35 bg-[#00f0ff]/10 text-[#00f0ff] hover:bg-[#00f0ff]/20'
              : 'border-white/10 bg-white/5 text-[#8a7ca8] hover:text-white'
          }`}
          title={state.soundEnabled ? 'Mute GTA Sound FX' : 'Enable GTA Sound FX'}
        >
          {state.soundEnabled ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4" />
          )}
        </button>

        {/* Settings */}
        <button
          onClick={onOpenSettings}
          className="rounded-lg border border-white/10 bg-white/5 p-2 text-[#bfb4d6] hover:border-white/25 hover:text-white transition-colors"
          title="Settings & Backup"
        >
          <Settings className="h-4 w-4" />
        </button>

        {/* New Mission CTA */}
        <button
          onClick={onOpenNewTask}
          className="bg-leonida-gradient flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-black shadow-[0_0_20px_rgba(255,46,147,0.4)] transition-transform hover:scale-[1.03] active:scale-[0.98]"
        >
          <Plus className="h-4 w-4 stroke-[2.8]" />
          <span>New Mission</span>
          <kbd className="ml-1 hidden lg:inline rounded bg-black/20 px-1 py-0.5 font-mono-hud text-[10px]">
            Q
          </kbd>
        </button>
      </div>
    </header>
  );
};
