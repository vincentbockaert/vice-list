import React, { useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  Crosshair,
  Flame,
  Inbox,
  Map as MapIcon,
  Palette,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import type { NavView } from '../types/vice';
import { useVice } from '../store/ViceContext';
import { getTodayISO } from '../data/seedData';
import { soundEngine } from '../utils/soundEngine';
import { AVATAR_BACKDROPS, getPlayerRank } from '../utils/reputation';
import { ViceAvatar } from './ViceAvatar';
import { AvatarStudioModal } from './AvatarStudioModal';

interface SidebarProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
}

const OP_COLORS = ['#ff2e93', '#ff6b35', '#ffb830', '#00f0ff', '#a855f7', '#22c55e'];

export const Sidebar: React.FC<SidebarProps> = ({ activeView, onSelectView }) => {
  const { state, addOperation, deleteOperation, updatePlayerProfile, updateTask } =
    useVice();
  const [addingOp, setAddingOp] = useState(false);
  const [newOpName, setNewOpName] = useState('');
  const [newOpColor, setNewOpColor] = useState(OP_COLORS[0]);
  const [editingPlayer, setEditingPlayer] = useState(false);
  const [dragOverOpId, setDragOverOpId] = useState<string | null>(null);

  const today = getTodayISO();
  const activeTasks = state.tasks.filter((t) => !t.completed);
  const todayCount = activeTasks.filter((t) => t.dueDate && t.dueDate <= today).length;
  const inboxCount = activeTasks.filter((t) => t.operationId === 'inbox').length;
  const upcomingCount = activeTasks.filter((t) => t.dueDate && t.dueDate > today).length;
  const locatedTasks = activeTasks.filter((t) => Boolean(t.location));

  const player = state.playerProfile;
  const playerRank = getPlayerRank(state.totalRespect);
  const playerBackdrop =
    AVATAR_BACKDROPS.find((b) => b.id === player.avatarBackdrop) ||
    AVATAR_BACKDROPS[0];

  const handleNav = (view: NavView) => {
    soundEngine.playBlip(state.soundEnabled);
    onSelectView(view);
  };

  const handleCreateOp = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newOpName.trim();
    if (!trimmed) return;
    const created = addOperation({ name: trimmed, color: newOpColor });
    setNewOpName('');
    setAddingOp(false);
    handleNav(`operation:${created.id}`);
  };

  const navItemClass = (isActive: boolean) =>
    `group flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-all ${
      isActive
        ? 'bg-gradient-to-r from-[#ff2e93]/22 via-[#ff6b35]/12 to-transparent text-white border border-[#ff2e93]/40 shadow-[0_0_18px_rgba(255,46,147,0.16)]'
        : 'text-[#bfb4d6] hover:bg-white/5 hover:text-white border border-transparent'
    }`;

  return (
    <aside className="flex h-full w-68 shrink-0 flex-col border-r border-white/10 bg-[#10091c]/90 backdrop-blur-xl">
      {/* Brand Header */}
      <div className="relative overflow-hidden border-b border-white/10 px-5 py-3.5">
        <div className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-[#ff2e93]/25 blur-2xl" />
        <div className="flex items-baseline gap-1.5">
          <span className="font-vice-script text-3xl leading-none text-[#ff2e93] drop-shadow-[0_0_12px_rgba(255,46,147,0.65)]">
            Vice
          </span>
          <span className="font-gta text-3xl leading-none tracking-[0.12em] text-white">
            LIST
          </span>
        </div>
        <p className="mt-0.5 font-mono-hud text-[10px] uppercase tracking-[0.22em] text-[#00f0ff]/85">
          LEONIDA MISSION TRACKER
        </p>
      </div>

      {/* Player Profile Card ("You") */}
      <div className="border-b border-white/10 p-3">
        <button
          onClick={() => setEditingPlayer(true)}
          className="group relative flex w-full items-center gap-3 overflow-hidden rounded-xl border border-white/15 p-2.5 text-left transition-all hover:border-[#00f0ff]/60"
          style={{ background: playerBackdrop.gradient }}
          title="Customize Your GTA 6 Character"
        >
          <div className="pointer-events-none absolute inset-0 bg-[#0b0714]/70 group-hover:bg-[#0b0714]/55 transition-colors" />
          <ViceAvatar
            avatarUrl={player.avatarUrl}
            initials={player.initials}
            avatarColor={player.avatarColor}
            backdrop={player.avatarBackdrop}
            artFilter={player.artFilter}
            size="sm"
          />
          <div className="relative min-w-0 flex-1">
            <p className="font-gta text-lg leading-none tracking-wider text-white uppercase truncate">
              {player.name}
            </p>
            <p
              className="mt-0.5 font-mono-hud text-[9px] font-bold uppercase tracking-wider truncate"
              style={{ color: playerRank.color }}
            >
              {playerRank.title}
            </p>
          </div>
          <Palette className="relative h-3.5 w-3.5 shrink-0 text-[#bfb4d6] opacity-70 group-hover:text-[#00f0ff] group-hover:opacity-100" />
        </button>
      </div>

      {/* Primary Views */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-1">
          <button
            onClick={() => handleNav('today')}
            className={navItemClass(activeView === 'today')}
          >
            <span className="flex items-center gap-2.5">
              <Flame className="h-4 w-4 text-[#ff6b35]" />
              <span>Today&apos;s Runs</span>
            </span>
            {todayCount > 0 && (
              <span className="font-mono-hud rounded bg-[#ff2e93]/25 px-1.5 py-0.5 text-[11px] font-semibold text-[#ff9cc9]">
                {todayCount}
              </span>
            )}
          </button>

          <button
            onClick={() => handleNav('inbox')}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverOpId('inbox');
            }}
            onDragLeave={() => setDragOverOpId(null)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOverOpId(null);
              const taskId = e.dataTransfer.getData('text/vice-task-id');
              if (taskId) updateTask(taskId, { operationId: 'inbox' });
            }}
            className={`${navItemClass(activeView === 'inbox')} ${
              dragOverOpId === 'inbox' ? 'ring-2 ring-[#00f0ff] bg-[#00f0ff]/15' : ''
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Inbox className="h-4 w-4 text-[#00f0ff]" />
              <span>Inbox</span>
            </span>
            {inboxCount > 0 && (
              <span className="font-mono-hud text-xs text-[#9d8fb8]">{inboxCount}</span>
            )}
          </button>

          <button
            onClick={() => handleNav('upcoming')}
            className={navItemClass(activeView === 'upcoming')}
          >
            <span className="flex items-center gap-2.5">
              <CalendarDays className="h-4 w-4 text-[#ffb830]" />
              <span>Upcoming</span>
            </span>
            {upcomingCount > 0 && (
              <span className="font-mono-hud text-xs text-[#9d8fb8]">{upcomingCount}</span>
            )}
          </button>

          <button
            onClick={() => handleNav('map')}
            className={navItemClass(activeView === 'map')}
          >
            <span className="flex items-center gap-2.5">
              <MapIcon className="h-4 w-4 text-[#ff2e93]" />
              <span>Tactical Map</span>
            </span>
            <span className="font-mono-hud rounded bg-[#00f0ff]/15 px-1.5 py-0.5 text-[11px] font-semibold text-[#00f0ff]">
              {locatedTasks.length}
            </span>
          </button>

          <button
            onClick={() => handleNav('crew')}
            className={navItemClass(activeView === 'crew')}
          >
            <span className="flex items-center gap-2.5">
              <Users className="h-4 w-4 text-[#f5c542]" />
              <span>Crew &amp; Rep</span>
            </span>
            <span className="font-mono-hud text-xs text-[#9d8fb8]">
              {state.contacts.length}
            </span>
          </button>

          <button
            onClick={() => handleNav('stats')}
            className={navItemClass(activeView === 'stats')}
          >
            <span className="flex items-center gap-2.5">
              <BarChart3 className="h-4 w-4 text-[#a855f7]" />
              <span>Leonida Stats</span>
            </span>
          </button>
        </div>

        {/* Operations (Projects) */}
        <div>
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="font-mono-hud text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8a7ca8]">
              OPERATIONS
            </span>
            <button
              onClick={() => setAddingOp((v) => !v)}
              className="rounded p-1 text-[#9d8fb8] hover:bg-white/10 hover:text-white transition-colors"
              title="New Operation"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {addingOp && (
            <form
              onSubmit={handleCreateOp}
              className="mb-2 rounded-lg border border-[#ff2e93]/35 bg-[#19102b] p-2.5 space-y-2"
            >
              <input
                autoFocus
                value={newOpName}
                onChange={(e) => setNewOpName(e.target.value)}
                placeholder="Operation name..."
                className="w-full rounded bg-[#0b0714] px-2.5 py-1.5 text-xs text-white placeholder-[#7c6e99] border border-white/10 focus:border-[#ff2e93] focus:outline-none"
              />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {OP_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewOpColor(c)}
                      className={`h-4 w-4 rounded-full transition-transform ${
                        newOpColor === c ? 'scale-125 ring-2 ring-white' : 'opacity-70'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  className="rounded bg-[#ff2e93] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#ff4ba3]"
                >
                  Add
                </button>
              </div>
            </form>
          )}

          <div className="space-y-1">
            {state.operations.map((op) => {
              const count = activeTasks.filter((t) => t.operationId === op.id).length;
              const viewKey: NavView = `operation:${op.id}`;
              return (
                <div
                  key={op.id}
                  className="group relative flex items-center"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverOpId(op.id);
                  }}
                  onDragLeave={() => setDragOverOpId(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverOpId(null);
                    const taskId = e.dataTransfer.getData('text/vice-task-id');
                    if (taskId) updateTask(taskId, { operationId: op.id });
                  }}
                >
                  <button
                    onClick={() => handleNav(viewKey)}
                    className={`${navItemClass(activeView === viewKey)} ${
                      dragOverOpId === op.id
                        ? 'ring-2 ring-[#00f0ff] bg-[#00f0ff]/15'
                        : ''
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: op.color,
                          boxShadow: `0 0 8px ${op.color}`,
                        }}
                      />
                      <span className="truncate">{op.name}</span>
                    </span>
                    <span className="font-mono-hud text-xs text-[#9d8fb8] group-hover:opacity-0 transition-opacity">
                      {count}
                    </span>
                  </button>
                  <button
                    onClick={() => deleteOperation(op.id)}
                    className="absolute right-2 hidden rounded p-1 text-[#9d8fb8] hover:text-[#ff2a55] group-hover:block"
                    title="Delete operation"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Corner GTA Radar Minimap Widget */}
      <div className="border-t border-white/10 p-3">
        <button
          onClick={() => handleNav('map')}
          className="group relative block w-full overflow-hidden rounded-lg border border-[#00f0ff]/35 bg-[#090512] p-3 text-left transition-all hover:border-[#ff2e93]/70 hover:shadow-[0_0_24px_rgba(255,46,147,0.25)]"
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(0,240,255,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,240,255,0.18) 1px, transparent 1px)',
              backgroundSize: '18px 18px',
            }}
          />
          <div className="relative flex items-center justify-between">
            <span className="font-mono-hud text-[10px] font-bold uppercase tracking-[0.18em] text-[#00f0ff]">
              GPS RADAR
            </span>
            <Crosshair className="h-3.5 w-3.5 text-[#ff2e93] group-hover:rotate-90 transition-transform duration-300" />
          </div>

          <div className="relative mt-2 h-14 w-full overflow-hidden rounded border border-white/10 bg-[#120a24]/80">
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 200 56">
              <path
                d="M 18 42 L 62 32 L 118 18 L 172 26"
                fill="none"
                stroke="#ff2e93"
                strokeWidth="2.5"
                strokeDasharray="4 3"
                opacity="0.85"
              />
              {locatedTasks.slice(0, 5).map((task, idx) => {
                const x = 22 + ((idx * 38) % 156);
                const y = 14 + ((idx * 19) % 30);
                return (
                  <g key={task.id}>
                    <circle cx={x} cy={y} r="6" fill="#00f0ff" opacity="0.22" />
                    <circle cx={x} cy={y} r="3" fill="#ffb830" />
                  </g>
                );
              })}
            </svg>
            <div className="absolute bottom-1 right-1 rounded bg-[#090512]/85 px-1.5 py-0.5 font-mono-hud text-[9px] text-[#bfb4d6]">
              {locatedTasks.length} ACTIVE BLIPS
            </div>
          </div>
        </button>
      </div>

      {/* Player Avatar Studio Modal */}
      {editingPlayer && (
        <AvatarStudioModal
          title="Customize Your Character"
          subtitleLabel="Alias / Title"
          initial={{
            name: player.name,
            subtitle: player.alias,
            initials: player.initials,
            avatarUrl: player.avatarUrl,
            avatarBackdrop: player.avatarBackdrop,
            avatarColor: player.avatarColor,
            artFilter: Boolean(player.artFilter),
          }}
          onSave={(res) => {
            updatePlayerProfile({
              name: res.name,
              alias: res.subtitle,
              initials: res.initials,
              avatarUrl: res.avatarUrl,
              avatarBackdrop: res.avatarBackdrop,
              avatarColor: res.avatarColor,
              artFilter: res.artFilter,
            });
          }}
          onClose={() => setEditingPlayer(false)}
        />
      )}
    </aside>
  );
};
