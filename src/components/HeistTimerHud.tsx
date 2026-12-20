import React from 'react';
import { CheckCircle2, Flame, Pause, Play, X, Zap } from 'lucide-react';
import { useVice } from '../store/ViceContext';

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const HeistTimerHud: React.FC = () => {
  const {
    activeHeist,
    toggleHeistPause,
    abortHeist,
    completeHeistMission,
  } = useVice();

  if (!activeHeist) return null;

  const elapsed = activeHeist.durationSec - activeHeist.remainingSec;
  const pct =
    activeHeist.durationSec > 0
      ? Math.min(100, Math.round((elapsed / activeHeist.durationSec) * 100))
      : 100;

  return (
    <div className="fixed bottom-5 left-1/2 z-[1050] w-full max-w-xl -translate-x-1/2 px-4">
      <div className="overflow-hidden rounded-2xl border border-[#ff2e93]/60 bg-[#0d0818]/96 shadow-[0_18px_55px_rgba(0,0,0,0.9),0_0_32px_rgba(255,46,147,0.3)] backdrop-blur-xl">
        {/* Neon progress strip */}
        <div className="h-1 w-full bg-white/10">
          <div
            className="h-full bg-leonida-gradient transition-all duration-1000"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#ff2e93]/50 bg-[#ff2e93]/15 text-[#ff2e93]">
              <Flame className="h-5 w-5 animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono-hud text-[10px] font-bold uppercase tracking-[0.2em] text-[#00f0ff]">
                  HEIST FOCUS RUN
                </span>
                {activeHeist.remainingSec > 0 && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-[#f5c542]/15 px-1.5 py-0.5 font-mono-hud text-[9px] font-bold text-[#f5c542]">
                    <Zap className="h-2.5 w-2.5" /> +10 SPEED BONUS
                  </span>
                )}
              </div>
              <p className="text-xs font-semibold text-white truncate">
                {activeHeist.taskTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono-hud rounded-lg border border-white/10 bg-[#170f28] px-3 py-1.5 text-lg font-bold tracking-wider text-white">
              {formatClock(activeHeist.remainingSec)}
            </span>

            <button
              onClick={toggleHeistPause}
              className="rounded-lg border border-white/15 bg-white/5 p-2 text-white hover:border-[#00f0ff] hover:text-[#00f0ff]"
              title={activeHeist.running ? 'Pause Heist' : 'Resume Heist'}
            >
              {activeHeist.running ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
            </button>

            <button
              onClick={completeHeistMission}
              className="bg-leonida-gradient inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wider text-black shadow-[0_0_16px_rgba(255,46,147,0.4)]"
            >
              <CheckCircle2 className="h-4 w-4 stroke-[2.5]" />
              Finish
            </button>

            <button
              onClick={abortHeist}
              className="rounded-lg border border-white/15 bg-white/5 p-2 text-[#9d8fb8] hover:border-[#ff2a55] hover:text-[#ff2a55]"
              title="Abort Heist"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
