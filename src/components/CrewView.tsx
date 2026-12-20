import React, { useState } from 'react';
import {
  ArrowUpRight,
  Award,
  ChevronDown,
  ChevronUp,
  History,
  Palette,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { Contact, RelationCategory } from '../types/vice';
import { useVice } from '../store/ViceContext';
import {
  AVATAR_BACKDROPS,
  AVATAR_PRESETS,
  RELATION_CATEGORIES,
  RELATION_PHASES,
  getCategoryMeta,
  getRelationshipPhase,
} from '../utils/reputation';
import { ViceAvatar } from './ViceAvatar';
import { PhaseIcon } from './PhaseIcon';
import { AvatarStudioModal } from './AvatarStudioModal';

interface CrewViewProps {
  onOpenCharacter: (contactId: string) => void;
}

export const CrewView: React.FC<CrewViewProps> = ({ onOpenCharacter }) => {
  const { state, addContact, updateContact, resetContactBond, deleteContact } =
    useVice();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [personalityPrompt, setPersonalityPrompt] = useState('');
  const [category, setCategory] = useState<RelationCategory>('romantic');
  const [selectedPresetId, setSelectedPresetId] = useState(AVATAR_PRESETS[0].id);

  const [expandedPhasesId, setExpandedPhasesId] = useState<string | null>(null);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);

  const selectedPreset =
    AVATAR_PRESETS.find((p) => p.id === selectedPresetId) || AVATAR_PRESETS[0];

  const handleRecruit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const words = trimmed.split(/\s+/);
    const initials =
      words.length >= 2
        ? `${words[0][0]}${words[1][0]}`.toUpperCase()
        : trimmed.slice(0, 2).toUpperCase();

    const catMeta = getCategoryMeta(category);
    addContact({
      name: trimmed,
      role: role.trim() || catMeta.label,
      category,
      avatarColor: selectedPreset.defaultColor,
      initials,
      avatarUrl: selectedPreset.url,
      avatarBackdrop: selectedPreset.defaultBackdrop,
      artFilter: false,
      personalityPrompt: personalityPrompt.trim() || undefined,
    });
    setName('');
    setRole('');
    setPersonalityPrompt('');
    setShowAdd(false);
  };

  const previewPhases = RELATION_PHASES[category];

  return (
    <div className="mx-auto max-w-5xl px-6 py-6 space-y-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono-hud text-xs uppercase tracking-[0.2em] text-[#00f0ff]">
            GTA 6 RELATIONSHIP PHASES &amp; CREW DOSSIERS
          </p>
          <p className="mt-1 text-sm text-[#9d8fb8]">
            Each relation category has its own{' '}
            <span className="text-white font-medium">4 progression phases</span>. Complete
            missions to advance bonds and unlock new phase tiers.
          </p>
        </div>

        <button
          onClick={() => setShowAdd((v) => !v)}
          className="bg-leonida-gradient inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider text-black shadow-[0_0_20px_rgba(255,46,147,0.35)]"
        >
          <UserPlus className="h-4 w-4 stroke-[2.5]" />
          Recruit Contact
        </button>
      </div>

      {/* Add Custom Contact Form */}
      {showAdd && (
        <form
          onSubmit={handleRecruit}
          className="rounded-2xl border border-[#ff2e93]/45 bg-[#170f28] p-5 space-y-5 shadow-[0_14px_40px_rgba(0,0,0,0.55)]"
        >
          <h3 className="font-gta text-2xl tracking-wider text-white uppercase">
            Recruit New Character to Your Crew
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-mono-hud text-[10px] uppercase tracking-[0.16em] text-[#bfb4d6] mb-1">
                Name (for &ldquo;X will appreciate this.&rdquo;)
              </label>
              <input
                autoFocus
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sarah, Manager, Alex, Sam..."
                className="w-full rounded-lg border border-white/15 bg-[#0b0714] px-3 py-2 text-sm text-white placeholder-[#7c6e99] focus:border-[#ff2e93] focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-mono-hud text-[10px] uppercase tracking-[0.16em] text-[#bfb4d6] mb-1">
                Role / Title
              </label>
              <input
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Partner, Tech Lead, Best Friend..."
                className="w-full rounded-lg border border-white/15 bg-[#0b0714] px-3 py-2 text-sm text-white placeholder-[#7c6e99] focus:border-[#00f0ff] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono-hud text-[10px] uppercase tracking-[0.16em] text-[#bfb4d6] mb-1">
              Personality &amp; Vibe Bio (for Local AI reactions)
            </label>
            <input
              value={personalityPrompt}
              onChange={(e) => setPersonalityPrompt(e.target.value)}
              placeholder="e.g. Playful, flirty, calls me babe, obsessed with sunset drives & iced coffee..."
              className="w-full rounded-lg border border-white/15 bg-[#0b0714] px-3 py-2 text-xs text-white placeholder-[#7c6e99] focus:border-[#a855f7] focus:outline-none"
            />
          </div>

          {/* Relation Category Picker */}
          <div className="space-y-2">
            <label className="block font-mono-hud text-[10px] uppercase tracking-[0.16em] text-[#bfb4d6]">
              Relation Category (Determines the 4 Phases)
            </label>
            <div className="flex flex-wrap gap-2">
              {RELATION_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-all ${
                    category === cat.id
                      ? 'text-white shadow-md'
                      : 'border-white/10 bg-[#0b0714] text-[#9d8fb8] hover:text-white'
                  }`}
                  style={
                    category === cat.id
                      ? {
                          borderColor: cat.accent,
                          backgroundColor: `${cat.accent}28`,
                        }
                      : undefined
                  }
                >
                  {cat.label}
                </button>
              ))}
            </div>
            {/* Live 4-Phase Preview */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {previewPhases.map((p) => (
                <div
                  key={p.tier}
                  className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0b0714]/80 px-2.5 py-2"
                >
                  <PhaseIcon category={category} tier={p.tier} size="sm" />
                  <div className="min-w-0">
                    <span className="font-mono-hud block text-[9px] text-[#8a7ca8]">
                      {p.tier}/4
                    </span>
                    <span className="block text-[11px] font-semibold text-white truncate">
                      {p.name}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick GTA 6 Avatar Picker */}
          <div className="space-y-2">
            <label className="block font-mono-hud text-[10px] uppercase tracking-[0.16em] text-[#bfb4d6]">
              Choose GTA 6 Portrait (You can upload custom photos anytime after)
            </label>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setSelectedPresetId(preset.id)}
                  title={preset.label}
                  className={`overflow-hidden rounded-lg border transition-all ${
                    selectedPresetId === preset.id
                      ? 'border-[#00f0ff] ring-2 ring-[#00f0ff]/60 scale-105'
                      : 'border-white/15 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    className="aspect-square w-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border border-white/15 px-3.5 py-1.5 text-xs text-[#bfb4d6] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-[#ff2e93] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#ff4ba3]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add to Crew
            </button>
          </div>
        </form>
      )}

      {/* Crew Dossier Cards */}
      <div className="grid gap-5 md:grid-cols-2">
        {state.contacts.map((contact) => {
          const cat = contact.category || 'crew';
          const catMeta = getCategoryMeta(cat);
          const phase = getRelationshipPhase(cat, contact.trust);
          const allPhases = RELATION_PHASES[cat];
          const backdropDef =
            AVATAR_BACKDROPS.find((b) => b.id === contact.avatarBackdrop) ||
            AVATAR_BACKDROPS[0];
          const pendingForContact = state.tasks.filter(
            (t) => !t.completed && t.contactId === contact.id
          ).length;
          const isExpanded = expandedPhasesId === contact.id;

          return (
            <div
              key={contact.id}
              className="group relative overflow-hidden rounded-2xl border border-white/12 bg-[#160e26]/95 shadow-[0_14px_36px_rgba(0,0,0,0.5)] transition-all hover:border-[#ff2e93]/50"
            >
              {/* GTA 6 Painted Banner Header */}
              <div
                className="relative px-5 pt-4 pb-3"
                style={{ background: backdropDef.gradient }}
              >
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#160e26] via-[#160e26]/55 to-black/25" />

                <div className="relative flex items-start justify-between gap-3">
                    <button
                      onClick={() => onOpenCharacter(contact.id)}
                      className="flex items-center gap-3.5 text-left group/open"
                      title={`Open ${contact.name}'s Character Screen`}
                    >
                      <ViceAvatar
                        avatarUrl={contact.avatarUrl}
                        initials={contact.initials}
                        avatarColor={contact.avatarColor}
                        backdrop={contact.avatarBackdrop}
                        artFilter={contact.artFilter}
                        phaseTier={phase.tier}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="font-mono-hud rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider"
                            style={{
                              color: catMeta.accent,
                              backgroundColor: 'rgba(11,7,20,0.8)',
                              border: `1px solid ${catMeta.accent}66`,
                            }}
                          >
                            {catMeta.shortLabel}
                          </span>
                        </div>
                        <h3 className="mt-1 flex items-center gap-1 font-gta text-3xl leading-none tracking-wide text-white uppercase drop-shadow group-hover/open:text-[#00f0ff] transition-colors">
                          <span>{contact.name}</span>
                          <ArrowUpRight className="h-4 w-4 opacity-70" />
                        </h3>
                        <p className="text-xs text-[#dfd5f2]">{contact.role}</p>
                      </div>
                    </button>

                  {/* Quick Edit Avatar / Reset Bond / Delete */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => resetContactBond(contact.id)}
                      className="rounded-lg border border-white/15 bg-[#0b0714]/75 p-1.5 text-[#9d8fb8] hover:border-[#ffb830] hover:text-[#ffb830] transition-colors"
                      title="Reset Bond to Phase 1/4 (Undoable)"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setEditingContact(contact)}
                      className="rounded-lg border border-white/15 bg-[#0b0714]/75 p-1.5 text-[#d4c8eb] hover:border-[#00f0ff] hover:text-[#00f0ff] transition-colors"
                      title="Customize GTA 6 Avatar & Character"
                    >
                      <Palette className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => deleteContact(contact.id)}
                      className="rounded-lg border border-white/15 bg-[#0b0714]/75 p-1.5 text-[#9d8fb8] hover:border-[#ff2a55] hover:text-[#ff2a55] transition-colors"
                      title="Remove contact"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Phase Status Body */}
              <div className="px-5 pb-5 pt-2 space-y-4">
                {/* Active Phase Callout */}
                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#0d0818]/85 p-3">
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#180f2b]">
                    <PhaseIcon category={cat} tier={phase.tier} size="lg" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-gta text-xl leading-none tracking-wider uppercase"
                        style={{ color: phase.color }}
                      >
                        {phase.name}
                      </span>
                      <span className="font-mono-hud rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        PHASE {phase.tier}/4 • {contact.trust}%
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#b2a4cc]">
                      {phase.vibe}
                    </p>
                    <p className="mt-1.5 text-xs italic text-[#e5ddf5]">
                      {phase.quote}
                    </p>
                  </div>
                </div>

                {/* Unlocked Phase Rewards & Perks (Phase 3 & 4) */}
                {(phase.perk || phase.milestoneTitle) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f5c542]/30 bg-gradient-to-r from-[#f5c542]/12 via-[#ff2e93]/10 to-transparent px-3 py-2">
                    {phase.milestoneTitle && (
                      <div className="flex items-center gap-2 min-w-0">
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#f5c542]" />
                        <div className="min-w-0">
                          <span className="font-mono-hud block text-[9px] uppercase tracking-wider text-[#f5c542]">
                            MILESTONE UNLOCKED
                          </span>
                          <span className="block text-xs font-bold text-white truncate">
                            {phase.milestoneTitle}
                          </span>
                        </div>
                      </div>
                    )}
                    {phase.perk && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#00f0ff]/40 bg-[#00f0ff]/12 px-2 py-0.5 font-mono-hud text-[10px] font-bold text-[#00f0ff]">
                        <Shield className="h-3 w-3" /> {phase.perk}
                      </span>
                    )}
                  </div>
                )}

                {/* 4-Phase Segmented Progress Bar */}
                <div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {allPhases.map((p) => {
                      const unlocked = contact.trust >= p.min;
                      const isCurrent = p.tier === phase.tier;
                      const fillPct =
                        contact.trust >= p.max
                          ? 100
                          : contact.trust <= p.min
                          ? 0
                          : Math.round(
                              ((contact.trust - p.min) / (p.max - p.min)) * 100
                            );

                      return (
                        <div key={p.tier} className="space-y-1">
                          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${unlocked ? Math.max(fillPct, isCurrent ? 18 : 100) : 0}%`,
                                backgroundColor: p.color,
                                boxShadow: isCurrent
                                  ? `0 0 10px ${p.color}`
                                  : undefined,
                              }}
                            />
                          </div>
                          <span
                            className={`block truncate font-mono-hud text-[9px] uppercase ${
                              isCurrent
                                ? 'font-bold text-white'
                                : unlocked
                                ? 'text-[#a596c2]'
                                : 'text-[#5d5175]'
                            }`}
                          >
                            {p.tier}. {p.name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Category switcher & Expand 4 Phases */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs">
                  <div className="flex items-center gap-3 text-[#9d8fb8]">
                    <span className="inline-flex items-center gap-1">
                      <Award className="h-3.5 w-3.5 text-[#f5c542]" />
                      {contact.completedCount} passed
                    </span>
                    <span className="font-mono-hud text-[11px] text-[#00f0ff]">
                      {pendingForContact} active
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={cat}
                      onChange={(e) =>
                        updateContact(contact.id, {
                          category: e.target.value as RelationCategory,
                        })
                      }
                      aria-label="Change relation category"
                      className="rounded border border-white/10 bg-[#0b0714] px-2 py-1 text-[11px] text-[#d4c8eb] focus:border-[#ff2e93] focus:outline-none"
                    >
                      {RELATION_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={() =>
                        setExpandedPhasesId(isExpanded ? null : contact.id)
                      }
                      className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-[#bfb4d6] hover:text-white"
                    >
                      <span>4 Phases</span>
                      {isExpanded ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expandable 4-Phase Roadmap */}
                {isExpanded && (
                  <div className="space-y-1.5 rounded-xl border border-white/10 bg-[#0b0714]/90 p-3">
                    {allPhases.map((p) => {
                      const active = p.tier === phase.tier;
                      return (
                        <div
                          key={p.tier}
                          className={`flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-xs ${
                            active
                              ? 'border border-[#ff2e93]/45 bg-[#ff2e93]/10'
                              : 'opacity-75'
                          }`}
                        >
                          <PhaseIcon category={cat} tier={p.tier} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between">
                              <span
                                className="font-bold uppercase tracking-wide"
                                style={{ color: p.color }}
                              >
                                {p.tier}/4 • {p.name}
                              </span>
                              <span className="font-mono-hud text-[10px] text-[#8a7ca8]">
                                {p.min}–{p.max}%
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#a99bc4]">
                              {p.vibe}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Reputation Feed */}
      <div className="rounded-xl border border-white/10 bg-[#130c21]/85 p-5">
        <div className="mb-4 flex items-center gap-2">
          <History className="h-4 w-4 text-[#ff2e93]" />
          <h3 className="font-gta text-xl tracking-wider text-white uppercase">
            Recent Reputation Feed
          </h3>
        </div>

        {state.reputationLog.length === 0 ? (
          <p className="text-xs text-[#8a7ca8]">
            Complete a mission assigned to a contact to see reputation history here.
          </p>
        ) : (
          <div className="space-y-2.5">
            {state.reputationLog.slice(0, 10).map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/5 bg-[#0b0714]/70 px-3.5 py-2.5 text-xs"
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
        )}
      </div>

      {/* Avatar Studio for Editing Existing Contact */}
      {editingContact && (
        <AvatarStudioModal
          title={`Customize ${editingContact.name}`}
          subtitleLabel="Role / Title"
          initial={{
            name: editingContact.name,
            subtitle: editingContact.role,
            initials: editingContact.initials,
            avatarUrl: editingContact.avatarUrl,
            avatarBackdrop: editingContact.avatarBackdrop || 'vice-sunset',
            avatarColor: editingContact.avatarColor,
            artFilter: Boolean(editingContact.artFilter),
          }}
          onSave={(res) => {
            updateContact(editingContact.id, {
              name: res.name,
              role: res.subtitle,
              initials: res.initials,
              avatarUrl: res.avatarUrl,
              avatarBackdrop: res.avatarBackdrop,
              avatarColor: res.avatarColor,
              artFilter: res.artFilter,
            });
          }}
          onClose={() => setEditingContact(null)}
        />
      )}
    </div>
  );
};
