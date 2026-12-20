import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Cpu,
  History,
  Loader2,
  MessageSquareHeart,
  Palette,
  RotateCcw,
  Save,
  Shield,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { RelationCategory, Task } from '../types/vice';
import { useVice } from '../store/ViceContext';
import {
  AVATAR_BACKDROPS,
  RELATION_CATEGORIES,
  RELATION_PHASES,
  getCategoryMeta,
  getRelationshipPhase,
} from '../utils/reputation';
import {
  getCharacterStance,
  type ReactionEventType,
} from '../utils/characterPrompt';
import { useLocalLlm } from '../utils/localLlm';
import { ViceAvatar } from './ViceAvatar';
import { PhaseIcon } from './PhaseIcon';
import { AvatarStudioModal } from './AvatarStudioModal';
import { CharacterChatPanel } from './CharacterChatPanel';
import { TaskCard } from './TaskCard';

interface CharacterDetailViewProps {
  contactId: string;
  onBack: () => void;
  onEditTask: (task: Task) => void;
  onFocusOnMap: (task: Task) => void;
}

export const CharacterDetailView: React.FC<CharacterDetailViewProps> = ({
  contactId,
  onBack,
  onEditTask,
  onFocusOnMap,
}) => {
  const {
    state,
    updateContact,
    resetContactBond,
    triggerCharacterReaction,
  } = useVice();
  const llm = useLocalLlm();

  const contact = state.contacts.find((c) => c.id === contactId);
  const [bioDraft, setBioDraft] = useState(contact?.personalityPrompt || '');
  const [bioSaved, setBioSaved] = useState(false);
  const [editingAvatar, setEditingAvatar] = useState(false);
  const [talking, setTalking] = useState(false);
  const [lastFromAi, setLastFromAi] = useState(false);

  useEffect(() => {
    setBioDraft(contact?.personalityPrompt || '');
    setBioSaved(false);
  }, [contact?.id, contact?.personalityPrompt]);

  if (!contact) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-12 text-center">
        <p className="text-sm text-[#9d8fb8]">Character not found.</p>
        <button
          onClick={onBack}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Crew
        </button>
      </div>
    );
  }

  const cat = contact.category || 'crew';
  const catMeta = getCategoryMeta(cat);
  const phase = getRelationshipPhase(cat, contact.trust);
  const stance = getCharacterStance(cat, phase.tier);
  const allPhases = RELATION_PHASES[cat];
  const backdropDef =
    AVATAR_BACKDROPS.find((b) => b.id === contact.avatarBackdrop) ||
    AVATAR_BACKDROPS[0];

  const activeTasks = state.tasks.filter(
    (t) => !t.completed && t.contactId === contact.id
  );
  const contactLogs = state.reputationLog.filter(
    (l) => l.contactId === contact.id
  );

  const handleSaveBio = () => {
    updateContact(contact.id, { personalityPrompt: bioDraft.trim() });
    setBioSaved(true);
    window.setTimeout(() => setBioSaved(false), 1800);
  };

  const handleReact = async (
    eventType: ReactionEventType,
    sampleTaskTitle?: string
  ) => {
    // Auto-save any unsaved bio edits before generating so the LLM immediately uses them
    if (bioDraft.trim() !== (contact.personalityPrompt || '').trim()) {
      updateContact(contact.id, { personalityPrompt: bioDraft.trim() });
    }
    setTalking(true);
    try {
      const res = await triggerCharacterReaction(
        contact.id,
        eventType,
        sampleTaskTitle || activeTasks[0]?.title,
        bioDraft.trim()
      );
      setLastFromAi(res.fromAi);
    } finally {
      setTalking(false);
    }
  };

  const setTrustOverride = (trust: number) => {
    updateContact(contact.id, { trust });
  };

  const player = state.playerProfile;
  const displayDialogue = contact.lastDialogue || phase.quote;

  return (
    <div className="mx-auto max-w-5xl px-6 py-6 pb-24 space-y-6">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#130c21] px-3 py-1.5 text-xs font-semibold text-[#d4c8eb] hover:border-[#00f0ff] hover:text-white transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Crew
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={cat}
            onChange={(e) =>
              updateContact(contact.id, {
                category: e.target.value as RelationCategory,
              })
            }
            aria-label="Relation category"
            className="rounded-lg border border-white/15 bg-[#130c21] px-2.5 py-1.5 text-xs text-white focus:border-[#ff2e93] focus:outline-none"
          >
            {RELATION_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <button
            onClick={() => setEditingAvatar(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#130c21] px-3 py-1.5 text-xs font-semibold text-[#d4c8eb] hover:border-[#00f0ff] hover:text-[#00f0ff]"
          >
            <Palette className="h-3.5 w-3.5" />
            Customize Avatar
          </button>

          <button
            onClick={() => resetContactBond(contact.id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#130c21] px-3 py-1.5 text-xs font-semibold text-[#ffb830] hover:border-[#ffb830]"
            title="Reset Bond to Phase 1/4"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Bond
          </button>
        </div>
      </div>

      {/* Cinematic Duo Stage — Dynamic 4-Phase Stance */}
      <div
        className="relative overflow-hidden rounded-2xl border border-white/15 shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
        style={{ background: backdropDef.gradient }}
      >
        <div
          className="pointer-events-none absolute inset-0 transition-all duration-700"
          style={{ background: stance.stageMoodOverlay }}
        />

        <div className="relative p-6 sm:p-8">
          {/* Top Stage Badges */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span
                className="font-mono-hud rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest"
                style={{
                  color: catMeta.accent,
                  backgroundColor: 'rgba(11,7,20,0.82)',
                  border: `1px solid ${catMeta.accent}66`,
                }}
              >
                {catMeta.shortLabel}
              </span>
              <span className="font-mono-hud rounded bg-[#0b0714]/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-white border border-white/15">
                STANCE: {stance.label}
              </span>
            </div>

            <div className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0b0714]/82 px-3 py-1.5">
              <PhaseIcon category={cat} tier={phase.tier} size="md" />
              <div className="leading-none">
                <span
                  className="font-gta block text-lg tracking-wider uppercase"
                  style={{ color: phase.color }}
                >
                  {phase.name}
                </span>
                <span className="font-mono-hud text-[10px] text-[#bfb4d6]">
                  PHASE {phase.tier}/4 • {contact.trust}% TRUST
                </span>
              </div>
            </div>
          </div>

          {/* Duo Character Framing (Spacing & Aura evolve across Phases 1 → 4) */}
          <div className="my-7 flex flex-col items-center justify-center">
            <div
              className={`relative flex items-center justify-center transition-all duration-700 ${stance.stageGapClass}`}
            >
              {/* Player Avatar */}
              <div className="flex flex-col items-center">
                <ViceAvatar
                  avatarUrl={player.avatarUrl}
                  initials={player.initials}
                  avatarColor={player.avatarColor}
                  backdrop={player.avatarBackdrop}
                  artFilter={player.artFilter}
                  phaseTier={phase.tier >= 3 ? phase.tier : undefined}
                  size="xl"
                  className={phase.tier === 1 ? 'opacity-80 grayscale-[25%]' : ''}
                />
                <span className="mt-2 font-gta text-lg tracking-wider text-white uppercase drop-shadow">
                  {player.name}
                </span>
              </div>

              {/* Center Chemistry Bridge (Cracked line at 1/4 -> Glowing Emblem at 3/4 & 4/4) */}
              {phase.tier === 1 ? (
                <div className="flex flex-col items-center opacity-70">
                  <div className="h-12 w-px border-l-2 border-dashed border-[#9b8ab8]" />
                  <PhaseIcon category={cat} tier={1} size="md" />
                  <div className="h-12 w-px border-l-2 border-dashed border-[#9b8ab8]" />
                </div>
              ) : (
                <div
                  className={`z-10 flex h-12 w-12 items-center justify-center rounded-full border bg-[#0b0714]/90 backdrop-blur-md transition-all duration-500 ${
                    phase.tier === 4
                      ? 'scale-115 border-[#f5c542] shadow-[0_0_28px_rgba(255,107,53,0.85)]'
                      : phase.tier === 3
                      ? 'border-[#ff2e93] shadow-[0_0_20px_rgba(255,46,147,0.6)]'
                      : 'border-white/25'
                  }`}
                >
                  <PhaseIcon category={cat} tier={phase.tier} size="lg" />
                </div>
              )}

              {/* Character Avatar */}
              <div className="flex flex-col items-center">
                <ViceAvatar
                  avatarUrl={contact.avatarUrl}
                  initials={contact.initials}
                  avatarColor={contact.avatarColor}
                  backdrop={contact.avatarBackdrop}
                  artFilter={contact.artFilter}
                  phaseTier={phase.tier}
                  size="xl"
                  className={phase.tier === 1 ? 'opacity-80 grayscale-[25%]' : ''}
                />
                <span className="mt-2 font-gta text-lg tracking-wider text-white uppercase drop-shadow">
                  {contact.name}
                </span>
              </div>
            </div>

            <p className="mt-4 max-w-xl text-center text-xs text-[#e8e0f7] drop-shadow">
              {stance.bodyLanguage}
            </p>
          </div>

          {/* Live Character Speech Bubble */}
          <div className="rounded-xl border border-white/15 bg-[#0b0714]/88 p-4 backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquareHeart
                  className="h-4 w-4"
                  style={{ color: phase.color }}
                />
                <span className="font-mono-hud text-[10px] font-bold uppercase tracking-[0.18em] text-[#00f0ff]">
                  {contact.name} SAYS
                </span>
                {lastFromAi && (
                  <span className="rounded bg-[#a855f7]/25 px-1.5 py-0.5 font-mono-hud text-[9px] font-bold text-[#d8b4fe] border border-[#a855f7]/45">
                    LOCAL AI
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {llm.status !== 'ready' && llm.status !== 'generating' && (
                  <button
                    onClick={() => llm.loadModel(llm.modelId)}
                    disabled={llm.status === 'loading'}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#a855f7]/50 bg-[#a855f7]/20 px-2.5 py-1 text-[11px] font-bold text-[#e9d5ff] hover:bg-[#a855f7]/30 disabled:opacity-60"
                  >
                    {llm.status === 'loading' ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin" /> Loading AI {llm.progress}%
                      </>
                    ) : (
                      <>
                        <Cpu className="h-3 w-3" /> Load Local AI Brain
                      </>
                    )}
                  </button>
                )}

                <button
                  onClick={() => handleReact('check_in')}
                  disabled={talking}
                  className="bg-leonida-gradient inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-black disabled:opacity-60"
                >
                  {talking ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" /> Thinking...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3 w-3" /> Talk / Check In
                    </>
                  )}
                </button>
              </div>
            </div>

            <p className="mt-2.5 text-base font-medium italic text-white leading-relaxed">
              {displayDialogue}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Multi-Turn Safehouse Chat & Mission Proposals */}
      <CharacterChatPanel contact={contact} liveBioDraft={bioDraft} />

      {/* Admin / Cheat Mode Override Bar */}
      {state.adminMode && (
        <div className="rounded-2xl border border-[#f5c542]/50 bg-[#1a120a]/90 p-4 space-y-3 shadow-[0_0_28px_rgba(245,197,66,0.15)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#f5c542]" />
              <span className="font-mono-hud text-xs font-bold uppercase tracking-[0.18em] text-[#f5c542]">
                ADMIN OVERRIDE // RELATIONSHIP SANDBOX
              </span>
            </div>
            <span className="font-mono-hud text-xs font-bold text-white">
              TRUST: {contact.trust}% (PHASE {phase.tier}/4)
            </span>
          </div>

          {/* 0-100% Trust Slider */}
          <div className="flex items-center gap-3">
            <span className="font-mono-hud text-[10px] text-[#9d8fb8]">0%</span>
            <input
              type="range"
              min={0}
              max={100}
              value={contact.trust}
              onChange={(e) => setTrustOverride(Number(e.target.value))}
              className="flex-1 accent-[#f5c542] cursor-pointer"
            />
            <span className="font-mono-hud text-[10px] text-[#f5c542]">100%</span>
          </div>

          {/* 1-Click Phase Jumps + Simulated Reaction Triggers */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono-hud text-[10px] text-[#9d8fb8] mr-1">
                JUMP PHASE:
              </span>
              {[
                { label: '1/4 (15%)', val: 15 },
                { label: '2/4 (35%)', val: 35 },
                { label: '3/4 (65%)', val: 65 },
                { label: '4/4 MAX (100%)', val: 100 },
              ].map((btn) => (
                <button
                  key={btn.label}
                  onClick={() => setTrustOverride(btn.val)}
                  className="rounded-lg border border-[#f5c542]/40 bg-[#f5c542]/10 px-2.5 py-1 font-mono-hud text-[10px] font-bold text-[#f5c542] hover:bg-[#f5c542]/25"
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono-hud text-[10px] text-[#9d8fb8] mr-1">
                TEST VOICE:
              </span>
              <button
                onClick={() =>
                  handleReact('task_completed', 'Pick up iced espresso & flowers')
                }
                disabled={talking}
                className="rounded-lg border border-[#00f0ff]/40 bg-[#00f0ff]/10 px-2.5 py-1 font-mono-hud text-[10px] font-bold text-[#00f0ff] hover:bg-[#00f0ff]/20"
              >
                Task Passed
              </button>
              <button
                onClick={() => handleReact('phase_up', 'Sunset heist run')}
                disabled={talking}
                className="rounded-lg border border-[#ff2e93]/40 bg-[#ff2e93]/10 px-2.5 py-1 font-mono-hud text-[10px] font-bold text-[#ff9cc9] hover:bg-[#ff2e93]/20"
              >
                Phase Up
              </button>
              <button
                onClick={() => handleReact('negative_karma', 'Missed dinner run')}
                disabled={talking}
                className="rounded-lg border border-[#ff2a55]/40 bg-[#ff2a55]/10 px-2.5 py-1 font-mono-hud text-[10px] font-bold text-[#ff6b8b] hover:bg-[#ff2a55]/20"
              >
                Negative Karma
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Personality Bio Editor + 4-Phase Stance Roadmap */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Personality Bio */}
        <div className="rounded-2xl border border-white/10 bg-[#160e26]/90 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-mono-hud text-[10px] uppercase tracking-[0.18em] text-[#a855f7]">
                LOCAL AI PERSONALITY BIO
              </span>
              <h3 className="font-gta text-2xl leading-none tracking-wider text-white uppercase">
                How {contact.name} Speaks
              </h3>
            </div>
            <button
              onClick={handleSaveBio}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff2e93] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#ff4ba3]"
            >
              <Save className="h-3.5 w-3.5" />
              {bioSaved ? 'Saved!' : 'Save Bio'}
            </button>
          </div>
          <p className="text-xs text-[#9d8fb8]">
            Describe their vibe, slang, pet names, or quirks. The in-browser LLM combines
            this bio with their current phase ({phase.tier}/4 {phase.name}) every time they
            thank or react to you.
          </p>
          <textarea
            rows={4}
            value={bioDraft}
            onChange={(e) => setBioDraft(e.target.value)}
            placeholder="e.g. Playful, confident, calls me babe, obsessed with iced espresso and late-night drives..."
            className="w-full resize-none rounded-xl border border-white/15 bg-[#0b0714] p-3 text-xs text-white placeholder-[#7c6e99] focus:border-[#a855f7] focus:outline-none"
          />
        </div>

        {/* 4-Phase Stance & Rewards Ladder */}
        <div className="rounded-2xl border border-white/10 bg-[#160e26]/90 p-5 space-y-2.5">
          <span className="font-mono-hud text-[10px] uppercase tracking-[0.18em] text-[#00f0ff]">
            4-PHASE STANCE &amp; REWARDS
          </span>
          <div className="space-y-2">
            {allPhases.map((p) => {
              const isCurrent = p.tier === phase.tier;
              const unlocked = contact.trust >= p.min;
              const pStance = getCharacterStance(cat, p.tier);
              return (
                <div
                  key={p.tier}
                  className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 text-xs transition-all ${
                    isCurrent
                      ? 'border-[#ff2e93]/55 bg-[#ff2e93]/12'
                      : unlocked
                      ? 'border-white/10 bg-[#0b0714]/75'
                      : 'border-white/5 bg-[#0b0714]/40 opacity-55'
                  }`}
                >
                  <PhaseIcon category={cat} tier={p.tier} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span
                        className="font-bold uppercase tracking-wide"
                        style={{ color: p.color }}
                      >
                        {p.tier}/4 • {p.name}
                      </span>
                      <span className="font-mono-hud text-[9px] text-[#9d8fb8]">
                        {pStance.label}
                      </span>
                    </div>
                    {p.perk && (
                      <span className="mt-1 inline-flex items-center gap-1 font-mono-hud text-[10px] text-[#00f0ff]">
                        <Shield className="h-3 w-3" /> {p.perk}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Missions for this Character */}
      <div className="space-y-3">
        <h3 className="font-gta text-2xl tracking-wider text-white uppercase">
          Active Missions for {contact.name} ({activeTasks.length})
        </h3>
        {activeTasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/15 bg-[#130c21]/60 p-6 text-center text-xs text-[#9d8fb8]">
            No active missions assigned to {contact.name} right now. Press <kbd className="rounded bg-white/10 px-1.5 py-0.5">Q</kbd> to launch one!
          </p>
        ) : (
          <div className="space-y-3">
            {activeTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={onEditTask}
                onFocusOnMap={onFocusOnMap}
              />
            ))}
          </div>
        )}
      </div>

      {/* Karma History with this Character */}
      {contactLogs.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-[#130c21]/85 p-5">
          <div className="mb-3 flex items-center gap-2">
            <History className="h-4 w-4 text-[#ff2e93]" />
            <h3 className="font-gta text-xl tracking-wider text-white uppercase">
              History with {contact.name}
            </h3>
          </div>
          <div className="space-y-2">
            {contactLogs.slice(0, 6).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-[#0b0714]/70 px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-white">{entry.message}</p>
                  <p className="text-[#8a7ca8]">{entry.taskTitle}</p>
                </div>
                <span
                  className={`font-mono-hud font-bold ${
                    entry.delta < 0 ? 'text-[#ff6b8b]' : 'text-[#f5c542]'
                  }`}
                >
                  {entry.delta < 0 ? `${entry.delta} TRUST` : `+${entry.delta} REP`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {editingAvatar && (
        <AvatarStudioModal
          title={`Customize ${contact.name}`}
          subtitleLabel="Role / Title"
          initial={{
            name: contact.name,
            subtitle: contact.role,
            initials: contact.initials,
            avatarUrl: contact.avatarUrl,
            avatarBackdrop: contact.avatarBackdrop || 'vice-sunset',
            avatarColor: contact.avatarColor,
            artFilter: Boolean(contact.artFilter),
          }}
          onSave={(res) => {
            updateContact(contact.id, {
              name: res.name,
              role: res.subtitle,
              initials: res.initials,
              avatarUrl: res.avatarUrl,
              avatarBackdrop: res.avatarBackdrop,
              avatarColor: res.avatarColor,
              artFilter: res.artFilter,
            });
          }}
          onClose={() => setEditingAvatar(false)}
        />
      )}
    </div>
  );
};
