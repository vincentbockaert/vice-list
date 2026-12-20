import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Loader2,
  MessageSquareHeart,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Target,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { Contact } from '../types/vice';
import { useVice } from '../store/ViceContext';
import { useLocalLlm } from '../utils/localLlm';
import { getRelationshipPhase } from '../utils/reputation';
import { ViceAvatar } from './ViceAvatar';
import { WantedStars } from './WantedStars';

interface CharacterChatPanelProps {
  contact: Contact;
  liveBioDraft: string;
}

export const CharacterChatPanel: React.FC<CharacterChatPanelProps> = ({
  contact,
  liveBioDraft,
}) => {
  const {
    state,
    sendCharacterChatMessage,
    respondToProposedMission,
    deleteCharacterChatMessage,
    regenerateLastReply,
    clearCharacterChat,
    updateContact,
  } = useVice();
  const llm = useLocalLlm();

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const thread = (state.chatMessages || []).filter(
    (m) => m.contactId === contact.id
  );
  const cat = contact.category || 'crew';
  const phase = getRelationshipPhase(cat, contact.trust);
  const player = state.playerProfile;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [thread.length, sending]);

  const syncBioIfDirty = () => {
    if (liveBioDraft.trim() !== (contact.personalityPrompt || '').trim()) {
      updateContact(contact.id, { personalityPrompt: liveBioDraft.trim() });
    }
  };

  const handleSend = async (
    textToSend: string,
    askForMission: boolean = false
  ) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;
    syncBioIfDirty();
    setInput('');
    setSending(true);
    try {
      await sendCharacterChatMessage(contact.id, trimmed, {
        askForMission,
        personalityOverride: liveBioDraft.trim(),
      });
    } finally {
      setSending(false);
    }
  };

  const handleRegenerate = async () => {
    if (sending) return;
    syncBioIfDirty();
    setSending(true);
    try {
      await regenerateLastReply(contact.id, liveBioDraft.trim());
    } finally {
      setSending(false);
    }
  };

  const lastAssistantId = [...thread]
    .reverse()
    .find((m) => m.role === 'assistant')?.id;

  return (
    <div className="rounded-2xl border border-white/12 bg-[#130c21]/95 overflow-hidden shadow-[0_14px_40px_rgba(0,0,0,0.5)]">
      {/* Chat Header + Session Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#180f2b] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <MessageSquareHeart
            className="h-4 w-4"
            style={{ color: phase.color }}
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono-hud text-[10px] font-bold uppercase tracking-[0.18em] text-[#00f0ff]">
                SAFEHOUSE BURNER CHAT
              </span>
              <span className="font-mono-hud text-[10px] text-[#8a7ca8]">
                ({thread.length} msgs)
              </span>
            </div>
            <p className="text-[11px] text-[#9d8fb8]">
              Talk with {contact.name} or ask for a mission — they react at Phase{' '}
              {phase.tier}/4 ({phase.name})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {llm.status !== 'ready' && llm.status !== 'generating' ? (
            <button
              onClick={() => llm.loadModel(llm.modelId)}
              disabled={llm.status === 'loading'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#a855f7]/50 bg-[#a855f7]/20 px-2.5 py-1.5 text-[11px] font-bold text-[#e9d5ff] hover:bg-[#a855f7]/30 disabled:opacity-60"
            >
              {llm.status === 'loading' ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" /> Loading AI {llm.progress}%
                </>
              ) : (
                <>
                  <Cpu className="h-3 w-3" /> Load Local AI
                </>
              )}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#22c55e]/40 bg-[#22c55e]/15 px-2 py-1 font-mono-hud text-[10px] font-bold text-[#4ade80]">
              <Sparkles className="h-3 w-3" /> LOCAL AI READY
            </span>
          )}

          {thread.length > 0 && (
            <button
              onClick={() => clearCharacterChat(contact.id)}
              disabled={sending}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-[#d4c8eb] hover:border-[#ff2a55] hover:text-[#ff6b8b] transition-colors disabled:opacity-50"
              title="Clear chat history and start a fresh LLM session"
            >
              <RotateCcw className="h-3 w-3" />
              New Session
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Message Thread */}
      <div
        ref={scrollRef}
        className="max-h-96 min-h-52 overflow-y-auto p-5 space-y-4 bg-[#0b0714]/75"
      >
        {thread.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-sm italic text-[#d4c8eb]">
              {contact.lastDialogue || phase.quote}
            </p>
            <p className="mt-2 font-mono-hud text-[10px] uppercase tracking-wider text-[#7c6e99]">
              Start a session below or ask {contact.name} to propose a mission
            </p>
          </div>
        ) : (
          thread.map((msg) => {
            const isUser = msg.role === 'user';
            const isLatestAssistant = msg.id === lastAssistantId;

            return (
              <div
                key={msg.id}
                className={`group flex items-start gap-3 ${
                  isUser ? 'flex-row-reverse' : ''
                }`}
              >
                {isUser ? (
                  <ViceAvatar
                    avatarUrl={player.avatarUrl}
                    initials={player.initials}
                    avatarColor={player.avatarColor}
                    backdrop={player.avatarBackdrop}
                    artFilter={player.artFilter}
                    size="sm"
                  />
                ) : (
                  <ViceAvatar
                    avatarUrl={contact.avatarUrl}
                    initials={contact.initials}
                    avatarColor={contact.avatarColor}
                    backdrop={contact.avatarBackdrop}
                    artFilter={contact.artFilter}
                    phaseTier={phase.tier}
                    size="sm"
                  />
                )}

                <div
                  className={`max-w-[78%] space-y-2 ${
                    isUser ? 'items-end flex flex-col' : ''
                  }`}
                >
                  <div
                    className={`relative rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-gradient-to-br from-[#ff2e93]/30 to-[#ff6b35]/20 border border-[#ff2e93]/40 text-white'
                        : 'bg-[#180f2b] border border-white/10 text-[#f2ecff]'
                    }`}
                  >
                    <p className="break-words [overflow-wrap:anywhere]">{msg.content}</p>

                    <div className="mt-1.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-1.5">
                        {!isUser && msg.fromAi && (
                          <span className="rounded bg-[#a855f7]/25 px-1.5 py-0.5 font-mono-hud text-[9px] font-bold text-[#d8b4fe]">
                            LOCAL AI
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {isLatestAssistant && !sending && (
                          <button
                            onClick={handleRegenerate}
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono-hud text-[9px] text-[#00f0ff] hover:bg-[#00f0ff]/15"
                            title="Regenerate this reply"
                          >
                            <RefreshCw className="h-2.5 w-2.5" /> Retry
                          </button>
                        )}
                        <button
                          onClick={() =>
                            deleteCharacterChatMessage(contact.id, msg.id)
                          }
                          className="rounded p-0.5 text-[#8a7ca8] hover:text-[#ff2a55]"
                          title="Delete message from session"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Interactive Proposed Mission Contract Card */}
                  {msg.proposedMission && (
                    <div className="w-full max-w-sm rounded-xl border border-[#f5c542]/45 bg-gradient-to-br from-[#1d132f] to-[#120a21] p-3.5 shadow-[0_10px_28px_rgba(0,0,0,0.45)]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 font-mono-hud text-[10px] font-bold uppercase tracking-[0.16em] text-[#f5c542]">
                          <Target className="h-3 w-3" /> MISSION PROPOSAL
                        </span>
                        <WantedStars
                          priority={msg.proposedMission.priority}
                          size="sm"
                        />
                      </div>

                      <p className="mt-1.5 text-sm font-bold text-white">
                        {msg.proposedMission.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#9d8fb8]">
                        Assigned for Today • {contact.name} will appreciate this.
                      </p>

                      <div className="mt-3 flex items-center gap-2">
                        {msg.proposalStatus === 'accepted' ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#22c55e]/45 bg-[#22c55e]/15 px-3 py-1.5 font-mono-hud text-[11px] font-bold text-[#4ade80]">
                            <CheckCircle2 className="h-3.5 w-3.5" /> MISSION ACCEPTED
                          </span>
                        ) : msg.proposalStatus === 'declined' ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 font-mono-hud text-[11px] text-[#8a7ca8]">
                            <XCircle className="h-3.5 w-3.5" /> DECLINED
                          </span>
                        ) : (
                          <>
                            <button
                              onClick={() =>
                                respondToProposedMission(
                                  contact.id,
                                  msg.id,
                                  'accepted'
                                )
                              }
                              className="bg-leonida-gradient flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-black shadow-[0_0_16px_rgba(255,46,147,0.35)]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 stroke-[2.5]" />
                              Accept Mission
                            </button>
                            <button
                              onClick={() =>
                                respondToProposedMission(
                                  contact.id,
                                  msg.id,
                                  'declined'
                                )
                              }
                              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#bfb4d6] hover:text-white"
                            >
                              Pass
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {sending && (
          <div className="flex items-center gap-2.5 text-xs text-[#00f0ff]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span className="font-mono-hud text-[11px]">
              {contact.name} is typing...
            </span>
          </div>
        )}
      </div>

      {/* Quick Prompt Chips + Message Input */}
      <div className="border-t border-white/10 bg-[#150d24] p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={sending}
            onClick={() => handleSend('Got a mission for me?', true)}
            className="rounded-full border border-[#f5c542]/45 bg-[#f5c542]/12 px-3 py-1 text-[11px] font-semibold text-[#f5c542] hover:bg-[#f5c542]/22 disabled:opacity-50"
          >
            🎯 Got a mission for me?
          </button>
          <button
            type="button"
            disabled={sending}
            onClick={() => handleSend('How are we doing?')}
            className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] text-[#d4c8eb] hover:border-[#ff2e93]/50 hover:text-white disabled:opacity-50"
          >
            💬 How are we doing?
          </button>
          <button
            type="button"
            disabled={sending}
            onClick={() => handleSend("What's the move tonight?")}
            className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] text-[#d4c8eb] hover:border-[#00f0ff]/50 hover:text-white disabled:opacity-50"
          >
            🔥 What&apos;s the move tonight?
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
          className="flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
            placeholder={`Message ${contact.name}... (or ask for a mission)`}
            className="flex-1 rounded-xl border border-white/15 bg-[#0b0714] px-4 py-2.5 text-sm text-white placeholder-[#7c6e99] focus:border-[#ff2e93] focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="bg-leonida-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-black shadow-[0_0_18px_rgba(255,46,147,0.35)] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
};
