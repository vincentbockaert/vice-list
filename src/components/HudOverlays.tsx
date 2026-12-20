import React from 'react';
import {
  AlertTriangle,
  Repeat,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  X,
  Zap,
} from 'lucide-react';
import { useVice } from '../store/ViceContext';
import { ViceAvatar } from './ViceAvatar';
import { PhaseIcon } from './PhaseIcon';

export const HudOverlays: React.FC = () => {
  const {
    toasts,
    missionBanner,
    dismissToast,
    dismissBanner,
    undoLastAction,
  } = useVice();

  return (
    <>
      {/* Iconic "X WILL APPRECIATE THIS." / "X WILL REMEMBER THAT." HUD Toasts */}
      <div className="pointer-events-none fixed top-5 left-5 z-[1200] flex flex-col gap-3 max-w-sm w-full">
        {toasts.map((toast) => {
          const isNeg = Boolean(toast.isNegative);
          const isShield = Boolean(toast.shieldBlocked);
          const borderClass = isNeg
            ? 'border-[#ff2a55] shadow-[0_14px_45px_rgba(0,0,0,0.88),0_0_28px_rgba(255,42,85,0.42)]'
            : isShield
            ? 'border-[#00f0ff] shadow-[0_14px_45px_rgba(0,0,0,0.88),0_0_28px_rgba(0,240,255,0.35)]'
            : toast.leveledUp
            ? 'border-[#f5c542] shadow-[0_14px_45px_rgba(0,0,0,0.85),0_0_32px_rgba(245,197,66,0.38)]'
            : 'border-[#ff2e93]/50 shadow-[0_12px_40px_rgba(0,0,0,0.8),0_0_24px_rgba(255,46,147,0.28)]';

          const accentBar = isNeg
            ? '#ff2a55'
            : isShield
            ? '#00f0ff'
            : toast.leveledUp
            ? '#f5c542'
            : toast.avatarColor;

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto animate-hud-slide relative overflow-hidden rounded-xl border bg-[#0d0818]/96 backdrop-blur-md ${borderClass}`}
            >
              <div
                className="absolute inset-y-0 left-0 w-1.5"
                style={{ backgroundColor: accentBar }}
              />
              <div className="vice-scanlines p-3.5 pl-4">
                <div className="flex items-start gap-3">
                  <ViceAvatar
                    avatarUrl={toast.avatarUrl}
                    initials={toast.contactInitials}
                    avatarColor={toast.avatarColor}
                    backdrop={toast.avatarBackdrop}
                    artFilter={toast.artFilter}
                    phaseTier={toast.phaseTier}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      {toast.leveledDown ? (
                        <span className="inline-flex items-center gap-1 rounded bg-[#ff2a55]/25 px-1.5 py-0.5 font-mono-hud text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#ff6b8b]">
                          <AlertTriangle className="h-3 w-3" /> PHASE DOWN
                        </span>
                      ) : isNeg ? (
                        <span className="inline-flex items-center gap-1 font-mono-hud text-[10px] font-bold uppercase tracking-[0.18em] text-[#ff6b8b]">
                          <AlertTriangle className="h-3 w-3" /> NEGATIVE KARMA
                        </span>
                      ) : isShield ? (
                        <span className="inline-flex items-center gap-1 font-mono-hud text-[10px] font-bold uppercase tracking-[0.18em] text-[#00f0ff]">
                          <Shield className="h-3 w-3" /> SHIELD ACTIVE
                        </span>
                      ) : toast.leveledUp ? (
                        <span className="inline-flex items-center gap-1 rounded bg-[#f5c542]/20 px-1.5 py-0.5 font-mono-hud text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#f5c542]">
                          <Sparkles className="h-3 w-3" /> PHASE UP!
                        </span>
                      ) : (
                        <span className="font-mono-hud text-[10px] font-semibold uppercase tracking-[0.2em] text-[#00f0ff]">
                          REPUTATION UPDATED
                        </span>
                      )}
                      <button
                        onClick={() => dismissToast(toast.id)}
                        className="text-[#9d8fb8] hover:text-white transition-colors"
                        aria-label="Dismiss notification"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <p className="mt-1 font-gta text-xl leading-tight tracking-wide text-white uppercase">
                      {toast.message}
                    </p>

                    {toast.quote && !isNeg && (
                      <p className="mt-0.5 text-[11px] italic text-[#c4b5df]">
                        {toast.quote}
                      </p>
                    )}

                    <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-mono-hud font-bold ${
                          isNeg
                            ? 'text-[#ff6b8b]'
                            : isShield
                            ? 'text-[#00f0ff]'
                            : 'text-[#f5c542]'
                        }`}
                      >
                        {isNeg
                          ? `${toast.delta} TRUST`
                          : isShield
                          ? '0 LOSS'
                          : `+${toast.delta} RESPECT`}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono-hud text-[10px] uppercase tracking-wider text-[#d4c8eb]">
                        <PhaseIcon
                          category={toast.category}
                          tier={toast.phaseTier}
                          size="sm"
                        />
                        <span>
                          {toast.phaseTier}/4 • {toast.phaseName}
                        </span>
                      </span>
                    </div>

                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${toast.newTrust}%`,
                          background: isNeg
                            ? '#ff2a55'
                            : `linear-gradient(90deg, ${toast.avatarColor}, #ffb830)`,
                        }}
                      />
                    </div>

                    {toast.canUndo && (
                      <div className="mt-2 flex justify-end">
                        <button
                          onClick={undoLastAction}
                          className="inline-flex items-center gap-1 rounded border border-white/15 bg-white/10 px-2 py-0.5 font-mono-hud text-[10px] font-bold uppercase tracking-wider text-white hover:border-[#00f0ff] hover:text-[#00f0ff] transition-colors"
                        >
                          <RotateCcw className="h-3 w-3" /> Undo (Ctrl+Z)
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Iconic GTA "MISSION PASSED / RESPECT +" Center-Top Banner */}
      {missionBanner && (
        <div
          key={missionBanner.id}
          onClick={dismissBanner}
          className="pointer-events-auto fixed top-6 left-1/2 z-[1150] -translate-x-1/2 cursor-pointer select-none"
        >
          <div className="animate-mission-banner flex flex-col items-center rounded-xl border border-[#f5c542]/40 bg-[#0b0714]/92 px-10 py-4 text-center shadow-[0_20px_60px_rgba(0,0,0,0.85),0_0_40px_rgba(245,197,66,0.25)] backdrop-blur-md">
            <div className="flex items-center gap-1.5 mb-1">
              {Array.from({ length: missionBanner.wantedStars }).map((_, idx) => (
                <Star
                  key={idx}
                  className="h-4 w-4 fill-[#f5c542] text-[#f5c542] drop-shadow-[0_0_6px_rgba(245,197,66,0.8)]"
                />
              ))}
            </div>
            <h2 className="font-gta text-5xl leading-none tracking-[0.12em] text-[#f5c542] drop-shadow-[0_3px_18px_rgba(245,197,66,0.55)]">
              MISSION PASSED!
            </h2>
            <div className="mt-1 flex items-center gap-3">
              <p className="font-gta text-2xl tracking-[0.18em] text-leonida-gradient">
                RESPECT +{missionBanner.respectGained}
              </p>
              {missionBanner.heistBonus && (
                <span className="inline-flex items-center gap-1 rounded bg-[#00f0ff]/20 px-2 py-0.5 font-mono-hud text-[10px] font-bold text-[#00f0ff]">
                  <Zap className="h-3 w-3" /> +{missionBanner.heistBonus} HEIST
                </span>
              )}
            </div>
            <p className="mt-1 max-w-md truncate text-xs font-medium text-[#d4c8eb]">
              {missionBanner.taskTitle}
            </p>
            {missionBanner.recurringNextDate && (
              <p className="mt-1 inline-flex items-center gap-1 font-mono-hud text-[10px] text-[#00f0ff]">
                <Repeat className="h-3 w-3" /> NEXT RUN: {missionBanner.recurringNextDate}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
};
