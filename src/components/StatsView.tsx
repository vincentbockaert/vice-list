import React, { useMemo } from 'react';
import { Award, CheckCircle2, Flame, Trophy, Zap } from 'lucide-react';
import { useVice } from '../store/ViceContext';
import { computeStreaks, formatLocalDateISO } from '../utils/recurrence';
import { getPlayerRank, getRelationshipPhase } from '../utils/reputation';
import { ViceAvatar } from './ViceAvatar';
import { PhaseIcon } from './PhaseIcon';

export const StatsView: React.FC = () => {
  const { state } = useVice();

  const {
    currentStreak,
    bestStreak,
    totalPassed,
    totalHeistBonuses,
    last7Days,
    maxDayRespect,
    mvpContact,
    operationStats,
  } = useMemo(() => {
    const events = state.completionEvents || [];
    const { currentStreak, bestStreak } = computeStreaks(
      events.map((e) => e.completedDate)
    );
    const totalHeistBonuses = events.reduce((s, e) => s + (e.heistBonus || 0), 0);

    // Build last 7 days buckets
    const days: { date: string; label: string; respect: number; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = formatLocalDateISO(d);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      const dayEvents = events.filter((e) => e.completedDate === iso);
      days.push({
        date: iso,
        label,
        respect: dayEvents.reduce((s, e) => s + e.respectGained, 0),
        count: dayEvents.length,
      });
    }

    const maxDayRespect = Math.max(40, ...days.map((d) => d.respect));

    const mvp = [...state.contacts].sort((a, b) => b.trust - a.trust)[0] || null;

    const opStats = state.operations.map((op) => {
      const passed = events.filter((e) => e.operationId === op.id).length;
      const active = state.tasks.filter(
        (t) => !t.completed && t.operationId === op.id
      ).length;
      return { op, passed, active };
    });

    return {
      currentStreak,
      bestStreak,
      totalPassed: events.length,
      totalHeistBonuses,
      last7Days: days,
      maxDayRespect,
      mvpContact: mvp,
      operationStats: opStats,
    };
  }, [state.completionEvents, state.contacts, state.operations, state.tasks]);

  const playerRank = getPlayerRank(state.totalRespect);
  const mvpPhase = mvpContact
    ? getRelationshipPhase(mvpContact.category || 'crew', mvpContact.trust)
    : null;

  return (
    <div className="mx-auto max-w-5xl px-6 py-6 space-y-6">
      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#ff6b35]/35 bg-[#160e26]/90 p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono-hud text-[10px] uppercase tracking-[0.18em] text-[#ffb830]">
              DAILY STREAK
            </span>
            <Flame className="h-4 w-4 text-[#ff6b35]" />
          </div>
          <p className="mt-2 font-gta text-4xl leading-none text-white">
            {currentStreak} DAYS
          </p>
          <p className="mt-1 font-mono-hud text-[11px] text-[#9d8fb8]">
            BEST: {bestStreak} DAYS
          </p>
        </div>

        <div className="rounded-2xl border border-[#f5c542]/35 bg-[#160e26]/90 p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono-hud text-[10px] uppercase tracking-[0.18em] text-[#f5c542]">
              TOTAL RESPECT
            </span>
            <Trophy className="h-4 w-4 text-[#f5c542]" />
          </div>
          <p className="mt-2 font-gta text-4xl leading-none text-white">
            {state.totalRespect} REP
          </p>
          <p
            className="mt-1 font-mono-hud text-[11px] font-bold"
            style={{ color: playerRank.color }}
          >
            {playerRank.title}
          </p>
        </div>

        <div className="rounded-2xl border border-[#00f0ff]/35 bg-[#160e26]/90 p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono-hud text-[10px] uppercase tracking-[0.18em] text-[#00f0ff]">
              MISSIONS PASSED
            </span>
            <CheckCircle2 className="h-4 w-4 text-[#00f0ff]" />
          </div>
          <p className="mt-2 font-gta text-4xl leading-none text-white">
            {totalPassed}
          </p>
          <p className="mt-1 font-mono-hud text-[11px] text-[#9d8fb8]">
            {state.tasks.filter((t) => !t.completed).length} ACTIVE ON BOARD
          </p>
        </div>

        <div className="rounded-2xl border border-[#ff2e93]/35 bg-[#160e26]/90 p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono-hud text-[10px] uppercase tracking-[0.18em] text-[#ff9cc9]">
              HEIST BONUSES
            </span>
            <Zap className="h-4 w-4 text-[#ff2e93]" />
          </div>
          <p className="mt-2 font-gta text-4xl leading-none text-white">
            +{totalHeistBonuses} REP
          </p>
          <p className="mt-1 font-mono-hud text-[11px] text-[#9d8fb8]">
            FROM FOCUS TIMERS
          </p>
        </div>
      </div>

      {/* 7-Day Neon Respect Chart + MVP Contact */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-[#160e26]/90 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <span className="font-mono-hud text-[10px] uppercase tracking-[0.2em] text-[#00f0ff]">
                LAST 7 DAYS ACTIVITY
              </span>
              <h2 className="font-gta text-2xl leading-none tracking-wider text-white uppercase">
                Leonida Respect Velocity
              </h2>
            </div>
            <span className="font-mono-hud text-xs text-[#9d8fb8]">
              REP / DAY
            </span>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-48 pt-6">
            {last7Days.map((day) => {
              const heightPct = Math.max(
                8,
                Math.round((day.respect / maxDayRespect) * 100)
              );
              return (
                <div
                  key={day.date}
                  className="flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <span className="font-mono-hud text-[10px] font-bold text-[#f5c542]">
                    {day.respect > 0 ? `+${day.respect}` : '0'}
                  </span>
                  <div className="relative flex w-full flex-1 items-end">
                    <div
                      className="w-full rounded-t-lg transition-all duration-500"
                      style={{
                        height: `${heightPct}%`,
                        background:
                          day.respect > 0
                            ? 'linear-gradient(180deg, #ff2e93 0%, #ff6b35 60%, #ffb830 100%)'
                            : 'rgba(255,255,255,0.06)',
                        boxShadow:
                          day.respect > 0
                            ? '0 0 18px rgba(255,46,147,0.35)'
                            : undefined,
                      }}
                    />
                  </div>
                  <span className="font-mono-hud text-[10px] uppercase text-[#9d8fb8]">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* MVP Contact Spotlight */}
        <div className="rounded-2xl border border-[#f5c542]/35 bg-[#160e26]/90 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-[#f5c542]">
              <Award className="h-4 w-4" />
              <span className="font-mono-hud text-[10px] font-bold uppercase tracking-[0.2em]">
                TOP BOND / MVP
              </span>
            </div>

            {mvpContact && mvpPhase ? (
              <div className="mt-4 flex flex-col items-center text-center">
                <ViceAvatar
                  avatarUrl={mvpContact.avatarUrl}
                  initials={mvpContact.initials}
                  avatarColor={mvpContact.avatarColor}
                  backdrop={mvpContact.avatarBackdrop}
                  artFilter={mvpContact.artFilter}
                  phaseTier={mvpPhase.tier}
                  size="xl"
                />
                <h3 className="mt-3 font-gta text-3xl leading-none tracking-wider text-white uppercase">
                  {mvpContact.name}
                </h3>
                <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0b0714]/80 px-2.5 py-1 text-xs">
                  <PhaseIcon
                    category={mvpContact.category || 'crew'}
                    tier={mvpPhase.tier}
                    size="sm"
                  />
                  <span
                    className="font-bold uppercase"
                    style={{ color: mvpPhase.color }}
                  >
                    {mvpPhase.tier}/4 • {mvpPhase.name}
                  </span>
                </div>
                <p className="mt-2.5 text-xs italic text-[#c4b5df]">
                  {mvpPhase.quote}
                </p>
              </div>
            ) : (
              <p className="mt-4 text-xs text-[#8a7ca8]">No crew contacts yet.</p>
            )}
          </div>

          {mvpContact && (
            <div className="mt-4 border-t border-white/10 pt-3 flex items-center justify-between font-mono-hud text-xs text-[#9d8fb8]">
              <span>TRUST: {mvpContact.trust}%</span>
              <span className="text-[#00f0ff]">
                {mvpContact.completedCount} PASSED
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Operations Breakdown */}
      <div className="rounded-2xl border border-white/10 bg-[#160e26]/90 p-5">
        <h3 className="font-gta text-2xl tracking-wider text-white uppercase mb-4">
          Operations Breakdown
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {operationStats.map(({ op, passed, active }) => (
            <div
              key={op.id}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0b0714]/75 px-4 py-3"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{
                    backgroundColor: op.color,
                    boxShadow: `0 0 10px ${op.color}`,
                  }}
                />
                <span className="text-sm font-semibold text-white">{op.name}</span>
              </div>
              <div className="font-mono-hud text-xs space-x-3">
                <span className="text-[#00f0ff]">{active} active</span>
                <span className="text-[#f5c542]">{passed} passed</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
