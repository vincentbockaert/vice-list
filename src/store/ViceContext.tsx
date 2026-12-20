import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from 'react';
import type {
  ActiveHeistTimer,
  AppreciationToastEvent,
  CharacterChatMessage,
  Contact,
  MissionPassedEvent,
  Operation,
  PlayerProfile,
  Task,
  ViceState,
} from '../types/vice';
import {
  createDefaultPlayerProfile,
  createSeedState,
  getTodayISO,
} from '../data/seedData';
import {
  calculateRespectGain,
  calculateTrustGain,
  clampTrust,
  didPhaseDown,
  didPhaseUp,
  formatAppreciationMessage,
  formatNegativeKarmaMessage,
  getRelationshipPhase,
  priorityToWantedStars,
} from '../utils/reputation';
import { computeNextRecurrenceDate } from '../utils/recurrence';
import { soundEngine } from '../utils/soundEngine';
import { viceApi, type ApiKarmaEvent } from '../api/viceApi';
import { localLlm } from '../utils/localLlm';
import {
  getInstantFallbackDialogue,
  type ReactionEventType,
} from '../utils/characterPrompt';

const STORAGE_KEY = 'vice-list-state-v1';

export type StorageMode = 'connecting' | 'sqlite' | 'offline';

interface ViceContextValue {
  state: ViceState;
  storageMode: StorageMode;
  dbPath: string | null;
  toasts: AppreciationToastEvent[];
  missionBanner: MissionPassedEvent | null;
  activeHeist: ActiveHeistTimer | null;
  dismissToast: (id: string) => void;
  dismissBanner: () => void;
  undoLastAction: () => void;
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'completed'>) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTaskComplete: (id: string, heistBonus?: number) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  reorderTasks: (sourceId: string, targetId: string) => void;
  addOperation: (op: Omit<Operation, 'id'>) => Operation;
  deleteOperation: (id: string) => void;
  addContact: (contact: Omit<Contact, 'id' | 'trust' | 'completedCount'>) => Contact;
  updateContact: (id: string, patch: Partial<Contact>) => void;
  resetContactBond: (id: string) => void;
  deleteContact: (id: string) => void;
  updatePlayerProfile: (patch: Partial<PlayerProfile>) => void;
  toggleSound: () => void;
  toggleBondCooling: () => void;
  toggleAdminMode: () => void;
  triggerCharacterReaction: (
    contactId: string,
    eventType: ReactionEventType,
    taskTitle?: string,
    personalityOverride?: string
  ) => Promise<{ text: string; fromAi: boolean }>;
  sendCharacterChatMessage: (
    contactId: string,
    userText: string,
    options?: { askForMission?: boolean; personalityOverride?: string }
  ) => Promise<void>;
  respondToProposedMission: (
    contactId: string,
    msgId: string,
    decision: 'accepted' | 'declined'
  ) => void;
  deleteCharacterChatMessage: (contactId: string, msgId: string) => void;
  regenerateLastReply: (
    contactId: string,
    personalityOverride?: string
  ) => Promise<void>;
  clearCharacterChat: (contactId: string) => void;
  startHeist: (task: Task, minutes?: number) => void;
  toggleHeistPause: () => void;
  abortHeist: () => void;
  completeHeistMission: () => void;
  clearDemoData: () => void;
  resetSeedData: () => void;
  exportJson: () => string;
  importJson: (raw: string) => { ok: boolean; error?: string };
}

const ViceContext = createContext<ViceContextValue | null>(null);

function normalizeState(raw: Partial<ViceState>): ViceState {
  const seed = createSeedState();
  return {
    playerProfile: {
      ...createDefaultPlayerProfile(),
      ...(raw.playerProfile || {}),
    },
    tasks: Array.isArray(raw.tasks)
      ? raw.tasks.map((t) => ({
          ...t,
          recurrence: t.recurrence || 'none',
          tags: Array.isArray(t.tags) ? t.tags : [],
          subtasks: Array.isArray(t.subtasks) ? t.subtasks : [],
        }))
      : seed.tasks,
    operations: Array.isArray(raw.operations) ? raw.operations : seed.operations,
    contacts: Array.isArray(raw.contacts)
      ? raw.contacts.map((c) => ({
          ...c,
          category: c.category || 'crew',
          avatarBackdrop: c.avatarBackdrop || 'vice-sunset',
        }))
      : seed.contacts,
    reputationLog: Array.isArray(raw.reputationLog) ? raw.reputationLog : [],
    completionEvents: Array.isArray(raw.completionEvents)
      ? raw.completionEvents
      : [],
    chatMessages: Array.isArray(raw.chatMessages) ? raw.chatMessages : [],
    totalRespect: typeof raw.totalRespect === 'number' ? raw.totalRespect : 0,
    soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : true,
    bondCoolingEnabled:
      typeof raw.bondCoolingEnabled === 'boolean' ? raw.bondCoolingEnabled : false,
    adminMode: typeof raw.adminMode === 'boolean' ? raw.adminMode : false,
    canUndo: Boolean(raw.canUndo),
  };
}

function loadFallbackLocalState(): ViceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ViceState>;
      if (parsed && Array.isArray(parsed.tasks) && Array.isArray(parsed.contacts)) {
        return normalizeState(parsed);
      }
    }
  } catch {
    // ignore
  }
  return createSeedState();
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const ViceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ViceState>(loadFallbackLocalState);
  const [storageMode, setStorageMode] = useState<StorageMode>('connecting');
  const [dbPath, setDbPath] = useState<string | null>(null);
  const [toasts, setToasts] = useState<AppreciationToastEvent[]>([]);
  const [missionBanner, setMissionBanner] = useState<MissionPassedEvent | null>(null);
  const [activeHeist, setActiveHeist] = useState<ActiveHeistTimer | null>(null);

  const localUndoStackRef = useRef<ViceState[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissBanner = useCallback(() => {
    setMissionBanner(null);
  }, []);

  const pushToast = useCallback((toast: AppreciationToastEvent) => {
    setToasts((prev) => [toast, ...prev].slice(0, 3));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== toast.id));
    }, 6000);
  }, []);

  const pushBanner = useCallback((banner: MissionPassedEvent) => {
    setMissionBanner(banner);
    window.setTimeout(() => {
      setMissionBanner((curr) => (curr?.id === banner.id ? null : curr));
    }, 3600);
  }, []);

  const fireKarmaToast = useCallback(
    (contact: Contact, karma: ApiKarmaEvent, canUndo: boolean) => {
      const cat = contact.category || 'crew';
      const phase = getRelationshipPhase(cat, karma.newTrust);
      soundEngine.playNegativeKarma(state.soundEnabled);
      pushToast({
        id: makeId('toast'),
        contactName: contact.name,
        contactInitials: contact.initials,
        avatarColor: contact.avatarColor,
        avatarUrl: contact.avatarUrl,
        avatarBackdrop: contact.avatarBackdrop || 'vice-sunset',
        artFilter: contact.artFilter,
        category: cat,
        phaseTier: phase.tier,
        phaseName: phase.name,
        leveledUp: false,
        leveledDown: karma.leveledDown,
        isNegative: !karma.shieldBlocked,
        shieldBlocked: karma.shieldBlocked,
        canUndo,
        message: karma.message,
        delta: karma.delta,
        newTrust: karma.newTrust,
      });
    },
    [state.soundEnabled, pushToast]
  );

  // Hydrate from SQLite backend on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [health, remoteState] = await Promise.all([
          viceApi.health(),
          viceApi.getState(),
        ]);
        if (cancelled) return;
        const normalized = normalizeState(remoteState);
        setState(normalized);
        setDbPath(health.dbPath);
        setStorageMode('sqlite');

        if (remoteState.overduePenalties && remoteState.overduePenalties.length > 0) {
          remoteState.overduePenalties.forEach((penalty) => {
            const c = normalized.contacts.find((x) => x.id === penalty.contactId);
            if (c) fireKarmaToast(c, penalty, false);
          });
        }
      } catch {
        if (cancelled) return;
        setStorageMode('offline');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep localStorage mirror
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  // Heist countdown tick
  useEffect(() => {
    if (!activeHeist || !activeHeist.running) return;
    const interval = window.setInterval(() => {
      setActiveHeist((prev) => {
        if (!prev || !prev.running) return prev;
        if (prev.remainingSec <= 1) {
          soundEngine.playAppreciation(state.soundEnabled);
          return { ...prev, remainingSec: 0, running: false };
        }
        return { ...prev, remainingSec: prev.remainingSec - 1 };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeHeist?.running, state.soundEnabled]);

  const pushLocalUndo = useCallback((snapshot: ViceState) => {
    localUndoStackRef.current.push(snapshot);
    if (localUndoStackRef.current.length > 10) {
      localUndoStackRef.current.shift();
    }
  }, []);

  const undoLastAction = useCallback(() => {
    if (storageMode === 'sqlite') {
      viceApi
        .undo()
        .then((restored) => {
          setState(normalizeState(restored));
          setToasts([]);
          setMissionBanner(null);
          soundEngine.playBlip(state.soundEnabled);
        })
        .catch(() => {});
      return;
    }

    const prev = localUndoStackRef.current.pop();
    if (!prev) return;
    setState({ ...prev, canUndo: localUndoStackRef.current.length > 0 });
    setToasts([]);
    setMissionBanner(null);
    soundEngine.playBlip(state.soundEnabled);
  }, [storageMode, state.soundEnabled]);

  const addTask = useCallback(
    (input: Omit<Task, 'id' | 'createdAt' | 'completed'>): Task => {
      const newTask: Task = {
        ...input,
        id: makeId('task'),
        completed: false,
        recurrence: input.recurrence || 'none',
        tags: input.tags ?? [],
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
      }));
      soundEngine.playBlip(state.soundEnabled);
      if (storageMode === 'sqlite') {
        viceApi.createTask(newTask).catch(() => setStorageMode('offline'));
      }
      return newTask;
    },
    [state.soundEnabled, storageMode]
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<Task>) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }));
      if (storageMode === 'sqlite') {
        viceApi.updateTask(id, patch).catch(() => setStorageMode('offline'));
      }
    },
    [storageMode]
  );

  const deleteTask = useCallback(
    (id: string) => {
      const target = state.tasks.find((t) => t.id === id);
      if (!target) return;

      pushLocalUndo(state);
      const linkedContact =
        !target.completed && target.contactId
          ? state.contacts.find((c) => c.id === target.contactId)
          : undefined;

      setState((prev) => {
        const nextTasks = prev.tasks.filter((t) => t.id !== id);
        if (!linkedContact) {
          return { ...prev, tasks: nextTasks, canUndo: true };
        }
        const newTrust = clampTrust(linkedContact.trust - 6);
        return {
          ...prev,
          tasks: nextTasks,
          contacts: prev.contacts.map((c) =>
            c.id === linkedContact.id ? { ...c, trust: newTrust } : c
          ),
          reputationLog: [
            {
              id: makeId('log'),
              contactId: linkedContact.id,
              contactName: linkedContact.name,
              taskTitle: `Abandoned: ${target.title}`,
              delta: -6,
              message: formatNegativeKarmaMessage(linkedContact.name),
              timestamp: new Date().toISOString(),
            },
            ...prev.reputationLog,
          ].slice(0, 40),
          canUndo: true,
        };
      });

      if (storageMode === 'sqlite') {
        viceApi
          .deleteTask(id)
          .then((res) => {
            setState(normalizeState(res.state));
            if (res.karmaEvent && linkedContact) {
              fireKarmaToast(linkedContact, res.karmaEvent, true);
            }
          })
          .catch(() => setStorageMode('offline'));
      } else if (linkedContact) {
        const oldTrust = linkedContact.trust;
        const newTrust = clampTrust(oldTrust - 6);
        fireKarmaToast(
          linkedContact,
          {
            contactId: linkedContact.id,
            contactName: linkedContact.name,
            delta: -6,
            oldTrust,
            newTrust,
            leveledDown: didPhaseDown(linkedContact.category || 'crew', oldTrust, newTrust),
            shieldBlocked: false,
            message: formatNegativeKarmaMessage(linkedContact.name),
          },
          true
        );
      } else {
        soundEngine.playBlip(state.soundEnabled);
      }
    },
    [state, storageMode, pushLocalUndo, fireKarmaToast]
  );

  const toggleTaskComplete = useCallback(
    (id: string, heistBonus: number = 0) => {
      const target = state.tasks.find((t) => t.id === id);
      if (!target) return;

      pushLocalUndo(state);

      const completing = !target.completed;
      const isRecurring =
        completing && target.recurrence && target.recurrence !== 'none';
      const linkedContact = target.contactId
        ? state.contacts.find((c) => c.id === target.contactId)
        : undefined;
      const cat = linkedContact?.category || 'crew';
      const currentPhase = linkedContact
        ? getRelationshipPhase(cat, linkedContact.trust)
        : undefined;

      const baseRespect = calculateRespectGain(
        target.priority,
        target.subtasks.length,
        Boolean(target.location),
        currentPhase?.tier ?? 1
      );
      const totalGain = baseRespect + heistBonus;
      const todayISO = getTodayISO();
      const nextDate = isRecurring
        ? computeNextRecurrenceDate(target.recurrence!, target.dueDate, todayISO)
        : undefined;

      setState((prev) => {
        const nowISO = new Date().toISOString();

        if (!completing) {
          const prevRespect = target.lastAwardedRespect ?? 0;
          const prevTrust = target.lastAwardedTrust ?? 0;
          const revertedTasks = prev.tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  completed: false,
                  completedAt: undefined,
                  lastAwardedRespect: 0,
                  lastAwardedTrust: 0,
                }
              : t
          );
          const revertedContacts = prev.contacts.map((c) => {
            if (c.id !== target.contactId || prevTrust <= 0) return c;
            return {
              ...c,
              trust: clampTrust(c.trust - prevTrust),
              completedCount: Math.max(0, c.completedCount - 1),
            };
          });

          const nextLog = [...prev.reputationLog];
          if (linkedContact && prevTrust > 0) {
            const logIdx = nextLog.findIndex(
              (l) =>
                l.contactId === linkedContact.id &&
                l.taskTitle === target.title &&
                l.delta > 0
            );
            if (logIdx !== -1) nextLog.splice(logIdx, 1);
          }

          const nextEvents = [...prev.completionEvents];
          const evIdx = nextEvents.findIndex((e) => e.taskId === target.id);
          if (evIdx !== -1) nextEvents.splice(evIdx, 1);

          return {
            ...prev,
            tasks: revertedTasks,
            contacts: revertedContacts,
            reputationLog: nextLog,
            completionEvents: nextEvents,
            totalRespect: Math.max(0, prev.totalRespect - prevRespect),
            canUndo: true,
          };
        }

        const trustDelta = currentPhase
          ? calculateTrustGain(baseRespect, currentPhase.tier)
          : 0;

        const updatedTasks = prev.tasks.map((t) => {
          if (t.id !== id) return t;
          if (isRecurring) {
            return {
              ...t,
              dueDate: nextDate ?? t.dueDate,
              subtasks: t.subtasks.map((st) => ({ ...st, done: false })),
            };
          }
          return {
            ...t,
            completed: true,
            completedAt: nowISO,
            lastAwardedRespect: totalGain,
            lastAwardedTrust: trustDelta,
          };
        });

        const updatedContacts = prev.contacts.map((c) => {
          if (c.id !== target.contactId || !currentPhase) return c;
          return {
            ...c,
            trust: clampTrust(c.trust + trustDelta),
            completedCount: c.completedCount + 1,
            lastInteractionAt: nowISO,
          };
        });

        const newLog = linkedContact
          ? [
              {
                id: makeId('log'),
                contactId: linkedContact.id,
                contactName: linkedContact.name,
                taskTitle: target.title,
                delta: totalGain,
                message: formatAppreciationMessage(
                  linkedContact.name,
                  target.customAppreciationText
                ),
                timestamp: nowISO,
              },
              ...prev.reputationLog,
            ].slice(0, 40)
          : prev.reputationLog;

        const newEvents = [
          {
            id: makeId('ce'),
            taskId: target.id,
            taskTitle: target.title,
            contactId: target.contactId,
            operationId: target.operationId,
            respectGained: totalGain,
            heistBonus,
            completedDate: todayISO,
            timestamp: nowISO,
          },
          ...prev.completionEvents,
        ].slice(0, 200);

        return {
          ...prev,
          tasks: updatedTasks,
          contacts: updatedContacts,
          reputationLog: newLog,
          completionEvents: newEvents,
          totalRespect: prev.totalRespect + totalGain,
          canUndo: true,
        };
      });

      if (storageMode === 'sqlite') {
        viceApi
          .toggleTaskComplete(id, heistBonus)
          .then((res) => setState(normalizeState(res.state)))
          .catch(() => setStorageMode('offline'));
      }

      if (completing) {
        soundEngine.playMissionPassed(state.soundEnabled);

        pushBanner({
          id: makeId('banner'),
          taskTitle: target.title,
          respectGained: totalGain,
          heistBonus: heistBonus > 0 ? heistBonus : undefined,
          wantedStars: priorityToWantedStars(target.priority),
          contactName: linkedContact?.name,
          recurringNextDate: nextDate,
        });

        if (linkedContact && currentPhase) {
          const oldTrust = linkedContact.trust;
          const trustDelta = calculateTrustGain(baseRespect, currentPhase.tier);
          const newTrust = clampTrust(oldTrust + trustDelta);
          const nextPhase = getRelationshipPhase(cat, newTrust);
          const leveledUp = didPhaseUp(cat, oldTrust, newTrust);

          const toastId = makeId('toast');
          const updatedContact: Contact = {
            ...linkedContact,
            trust: newTrust,
          };
          const eventType: ReactionEventType = leveledUp
            ? 'phase_up'
            : 'task_completed';
          const instantQuote = getInstantFallbackDialogue({
            contact: updatedContact,
            player: state.playerProfile,
            eventType,
            taskTitle: target.title,
          });

          window.setTimeout(() => {
            soundEngine.playAppreciation(state.soundEnabled);
            pushToast({
              id: toastId,
              contactName: linkedContact.name,
              contactInitials: linkedContact.initials,
              avatarColor: linkedContact.avatarColor,
              avatarUrl: linkedContact.avatarUrl,
              avatarBackdrop: linkedContact.avatarBackdrop || 'vice-sunset',
              artFilter: linkedContact.artFilter,
              category: cat,
              phaseTier: nextPhase.tier,
              phaseName: nextPhase.name,
              quote: instantQuote,
              leveledUp,
              canUndo: true,
              message: formatAppreciationMessage(
                linkedContact.name,
                target.customAppreciationText
              ),
              delta: totalGain,
              newTrust,
            });

            // Save instant quote and upgrade asynchronously if Local AI Brain is loaded
            updateContact(linkedContact.id, { lastDialogue: instantQuote });
            if (localLlm.isReady()) {
              localLlm
                .generateReaction({
                  contact: updatedContact,
                  player: state.playerProfile,
                  eventType,
                  taskTitle: target.title,
                })
                .then(({ text }) => {
                  updateContact(linkedContact.id, { lastDialogue: text });
                  setToasts((curr) =>
                    curr.map((t) => (t.id === toastId ? { ...t, quote: text } : t))
                  );
                })
                .catch(() => {});
            }
          }, 260);
        }
      } else {
        soundEngine.playBlip(state.soundEnabled);
      }
    },
    [state, storageMode, pushLocalUndo, pushBanner, pushToast]
  );

  const toggleSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                subtasks: t.subtasks.map((st) =>
                  st.id === subtaskId ? { ...st, done: !st.done } : st
                ),
              }
            : t
        ),
      }));
      soundEngine.playBlip(state.soundEnabled);
      if (storageMode === 'sqlite') {
        viceApi.toggleSubtask(taskId, subtaskId).catch(() => setStorageMode('offline'));
      }
    },
    [state.soundEnabled, storageMode]
  );

  const reorderTasks = useCallback(
    (sourceId: string, targetId: string) => {
      if (sourceId === targetId) return;
      setState((prev) => {
        const list = [...prev.tasks];
        const fromIdx = list.findIndex((t) => t.id === sourceId);
        const toIdx = list.findIndex((t) => t.id === targetId);
        if (fromIdx === -1 || toIdx === -1) return prev;
        const [moved] = list.splice(fromIdx, 1);
        list.splice(toIdx, 0, moved);
        const updated = list.map((t, idx) => ({ ...t, sortOrder: idx }));
        if (storageMode === 'sqlite') {
          updated.forEach((t) => {
            viceApi.updateTask(t.id, { sortOrder: t.sortOrder }).catch(() => {});
          });
        }
        return { ...prev, tasks: updated };
      });
    },
    [storageMode]
  );

  const addOperation = useCallback(
    (op: Omit<Operation, 'id'>): Operation => {
      const created: Operation = { ...op, id: makeId('op') };
      setState((prev) => ({
        ...prev,
        operations: [...prev.operations, created],
      }));
      if (storageMode === 'sqlite') {
        viceApi.createOperation(created).catch(() => setStorageMode('offline'));
      }
      return created;
    },
    [storageMode]
  );

  const deleteOperation = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        operations: prev.operations.filter((o) => o.id !== id),
        tasks: prev.tasks.map((t) =>
          t.operationId === id ? { ...t, operationId: 'inbox' } : t
        ),
      }));
      if (storageMode === 'sqlite') {
        viceApi.deleteOperation(id).catch(() => setStorageMode('offline'));
      }
    },
    [storageMode]
  );

  const addContact = useCallback(
    (input: Omit<Contact, 'id' | 'trust' | 'completedCount'>): Contact => {
      const created: Contact = {
        ...input,
        id: makeId('contact'),
        category: input.category || 'crew',
        avatarBackdrop: input.avatarBackdrop || 'vice-sunset',
        trust: 18,
        completedCount: 0,
        lastInteractionAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        contacts: [...prev.contacts, created],
      }));
      if (storageMode === 'sqlite') {
        viceApi.createContact(created).catch(() => setStorageMode('offline'));
      }
      return created;
    },
    [storageMode]
  );

  const updateContact = useCallback(
    (id: string, patch: Partial<Contact>) => {
      setState((prev) => ({
        ...prev,
        contacts: prev.contacts.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
      if (storageMode === 'sqlite') {
        viceApi.updateContact(id, patch).catch(() => setStorageMode('offline'));
      }
    },
    [storageMode]
  );

  const resetContactBond = useCallback(
    (id: string) => {
      pushLocalUndo(state);
      setState((prev) => ({
        ...prev,
        contacts: prev.contacts.map((c) =>
          c.id === id
            ? { ...c, trust: 15, completedCount: 0, shieldUsedDate: undefined }
            : c
        ),
        canUndo: true,
      }));
      soundEngine.playBlip(state.soundEnabled);
      if (storageMode === 'sqlite') {
        viceApi
          .resetContactBond(id)
          .then((next) => setState(normalizeState(next)))
          .catch(() => setStorageMode('offline'));
      }
    },
    [state, storageMode, pushLocalUndo]
  );

  const deleteContact = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        contacts: prev.contacts.filter((c) => c.id !== id),
        tasks: prev.tasks.map((t) =>
          t.contactId === id ? { ...t, contactId: undefined } : t
        ),
      }));
      if (storageMode === 'sqlite') {
        viceApi.deleteContact(id).catch(() => setStorageMode('offline'));
      }
    },
    [storageMode]
  );

  const updatePlayerProfile = useCallback(
    (patch: Partial<PlayerProfile>) => {
      setState((prev) => ({
        ...prev,
        playerProfile: { ...prev.playerProfile, ...patch },
      }));
      soundEngine.playBlip(state.soundEnabled);
      if (storageMode === 'sqlite') {
        viceApi.updatePlayerProfile(patch).catch(() => setStorageMode('offline'));
      }
    },
    [state.soundEnabled, storageMode]
  );

  const toggleSound = useCallback(() => {
    setState((prev) => {
      const next = !prev.soundEnabled;
      if (next) soundEngine.playBlip(true);
      if (storageMode === 'sqlite') {
        viceApi.updateSettings({ soundEnabled: next }).catch(() => setStorageMode('offline'));
      }
      return { ...prev, soundEnabled: next };
    });
  }, [storageMode]);

  const toggleBondCooling = useCallback(() => {
    setState((prev) => {
      const next = !prev.bondCoolingEnabled;
      if (storageMode === 'sqlite') {
        viceApi
          .updateSettings({ bondCoolingEnabled: next })
          .catch(() => setStorageMode('offline'));
      }
      return { ...prev, bondCoolingEnabled: next };
    });
  }, [storageMode]);

  const toggleAdminMode = useCallback(() => {
    setState((prev) => {
      const next = !prev.adminMode;
      if (storageMode === 'sqlite') {
        viceApi
          .updateSettings({ adminMode: next })
          .catch(() => setStorageMode('offline'));
      }
      return { ...prev, adminMode: next };
    });
  }, [storageMode]);

  const triggerCharacterReaction = useCallback(
    async (
      contactId: string,
      eventType: ReactionEventType,
      taskTitle?: string,
      personalityOverride?: string
    ): Promise<{ text: string; fromAi: boolean }> => {
      const contact = state.contacts.find((c) => c.id === contactId);
      if (!contact) return { text: '', fromAi: false };
      const effectiveContact =
        personalityOverride !== undefined
          ? { ...contact, personalityPrompt: personalityOverride }
          : contact;
      const res = await localLlm.generateReaction({
        contact: effectiveContact,
        player: state.playerProfile,
        eventType,
        taskTitle,
      });
      updateContact(contact.id, { lastDialogue: res.text });
      return res;
    },
    [state.contacts, state.playerProfile, updateContact]
  );

  const sendCharacterChatMessage = useCallback(
    async (
      contactId: string,
      userText: string,
      options?: { askForMission?: boolean; personalityOverride?: string }
    ): Promise<void> => {
      const trimmed = userText.trim();
      if (!trimmed) return;
      const contact = state.contacts.find((c) => c.id === contactId);
      if (!contact) return;

      const effectiveContact =
        options?.personalityOverride !== undefined
          ? { ...contact, personalityPrompt: options.personalityOverride }
          : contact;

      const existingHistory = (state.chatMessages || []).filter(
        (m) => m.contactId === contactId
      );
      const userMsg: CharacterChatMessage = {
        id: makeId('msg'),
        contactId,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        chatMessages: [...(prev.chatMessages || []), userMsg],
      }));
      soundEngine.playBlip(state.soundEnabled);
      if (storageMode === 'sqlite') {
        viceApi.addChatMessage(contactId, userMsg).catch(() => {});
      }

      const activeTasks = state.tasks.filter(
        (t) => !t.completed && t.contactId === contactId
      );
      const reply = await localLlm.generateChatReply({
        contact: effectiveContact,
        player: state.playerProfile,
        history: existingHistory,
        userMessage: trimmed,
        activeTasks,
        askForMission: options?.askForMission,
      });

      const assistantMsg: CharacterChatMessage = {
        id: makeId('msg'),
        contactId,
        role: 'assistant',
        content: reply.content,
        proposedMission: reply.proposedMission,
        proposalStatus: reply.proposedMission ? 'pending' : undefined,
        fromAi: reply.fromAi,
        timestamp: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        chatMessages: [...(prev.chatMessages || []), assistantMsg],
      }));
      updateContact(contactId, { lastDialogue: `"${reply.content}"` });
      soundEngine.playAppreciation(state.soundEnabled);
      if (storageMode === 'sqlite') {
        viceApi.addChatMessage(contactId, assistantMsg).catch(() => {});
      }
    },
    [
      state.contacts,
      state.chatMessages,
      state.tasks,
      state.playerProfile,
      state.soundEnabled,
      storageMode,
      updateContact,
    ]
  );

  const respondToProposedMission = useCallback(
    (contactId: string, msgId: string, decision: 'accepted' | 'declined') => {
      const msg = (state.chatMessages || []).find((m) => m.id === msgId);
      if (!msg || !msg.proposedMission || msg.proposalStatus !== 'pending') return;

      setState((prev) => ({
        ...prev,
        chatMessages: (prev.chatMessages || []).map((m) =>
          m.id === msgId ? { ...m, proposalStatus: decision } : m
        ),
      }));

      if (storageMode === 'sqlite') {
        viceApi.updateChatProposal(contactId, msgId, decision).catch(() => {});
      }

      if (decision === 'accepted') {
        const defaultOp = state.operations[0]?.id || 'inbox';
        addTask({
          title: msg.proposedMission.title,
          notes: msg.proposedMission.notes,
          dueDate: getTodayISO(),
          recurrence: 'none',
          tags: ['crew-request'],
          priority: msg.proposedMission.priority,
          operationId: defaultOp,
          contactId,
          subtasks: [],
        });
      } else {
        soundEngine.playBlip(state.soundEnabled);
      }
    },
    [state.chatMessages, state.operations, state.soundEnabled, storageMode, addTask]
  );

  const deleteCharacterChatMessage = useCallback(
    (contactId: string, msgId: string) => {
      setState((prev) => ({
        ...prev,
        chatMessages: (prev.chatMessages || []).filter((m) => m.id !== msgId),
      }));
      soundEngine.playBlip(state.soundEnabled);
      if (storageMode === 'sqlite') {
        viceApi.deleteChatMessage(contactId, msgId).catch(() => {});
      }
    },
    [state.soundEnabled, storageMode]
  );

  const regenerateLastReply = useCallback(
    async (contactId: string, personalityOverride?: string): Promise<void> => {
      const contact = state.contacts.find((c) => c.id === contactId);
      if (!contact) return;

      const thread = (state.chatMessages || []).filter(
        (m) => m.contactId === contactId
      );
      if (thread.length === 0) return;

      // Remove trailing assistant message if present, and find the last user message
      let trimmedThread = [...thread];
      const last = trimmedThread[trimmedThread.length - 1];
      if (last.role === 'assistant') {
        trimmedThread = trimmedThread.slice(0, -1);
        setState((prev) => ({
          ...prev,
          chatMessages: (prev.chatMessages || []).filter((m) => m.id !== last.id),
        }));
        if (storageMode === 'sqlite') {
          viceApi.deleteChatMessage(contactId, last.id).catch(() => {});
        }
      }

      const lastUser = [...trimmedThread].reverse().find((m) => m.role === 'user');
      if (!lastUser) return;

      const historyBeforeLastUser = trimmedThread.slice(
        0,
        trimmedThread.lastIndexOf(lastUser)
      );
      const effectiveContact =
        personalityOverride !== undefined
          ? { ...contact, personalityPrompt: personalityOverride }
          : contact;
      const activeTasks = state.tasks.filter(
        (t) => !t.completed && t.contactId === contactId
      );

      const reply = await localLlm.generateChatReply({
        contact: effectiveContact,
        player: state.playerProfile,
        history: historyBeforeLastUser,
        userMessage: lastUser.content,
        activeTasks,
      });

      const assistantMsg: CharacterChatMessage = {
        id: makeId('msg'),
        contactId,
        role: 'assistant',
        content: reply.content,
        proposedMission: reply.proposedMission,
        proposalStatus: reply.proposedMission ? 'pending' : undefined,
        fromAi: reply.fromAi,
        timestamp: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        chatMessages: [...(prev.chatMessages || []), assistantMsg],
      }));
      updateContact(contactId, { lastDialogue: `"${reply.content}"` });
      soundEngine.playAppreciation(state.soundEnabled);
      if (storageMode === 'sqlite') {
        viceApi.addChatMessage(contactId, assistantMsg).catch(() => {});
      }
    },
    [
      state.contacts,
      state.chatMessages,
      state.tasks,
      state.playerProfile,
      state.soundEnabled,
      storageMode,
      updateContact,
    ]
  );

  const clearCharacterChat = useCallback(
    (contactId: string) => {
      setState((prev) => ({
        ...prev,
        chatMessages: (prev.chatMessages || []).filter(
          (m) => m.contactId !== contactId
        ),
      }));
      soundEngine.playBlip(state.soundEnabled);
      if (storageMode === 'sqlite') {
        viceApi.clearContactChat(contactId).catch(() => {});
      }
    },
    [state.soundEnabled, storageMode]
  );

  const startHeist = useCallback(
    (task: Task, minutes: number = 25) => {
      soundEngine.playBlip(state.soundEnabled);
      setActiveHeist({
        taskId: task.id,
        taskTitle: task.title,
        durationSec: minutes * 60,
        remainingSec: minutes * 60,
        running: true,
      });
    },
    [state.soundEnabled]
  );

  const toggleHeistPause = useCallback(() => {
    setActiveHeist((prev) => (prev ? { ...prev, running: !prev.running } : null));
  }, []);

  const abortHeist = useCallback(() => {
    soundEngine.playNegativeKarma(state.soundEnabled);
    setActiveHeist(null);
  }, [state.soundEnabled]);

  const completeHeistMission = useCallback(() => {
    if (!activeHeist) return;
    const bonus = activeHeist.remainingSec > 0 ? 10 : 5;
    const taskId = activeHeist.taskId;
    setActiveHeist(null);
    toggleTaskComplete(taskId, bonus);
  }, [activeHeist, toggleTaskComplete]);

  const clearDemoData = useCallback(() => {
    pushLocalUndo(state);
    setState((prev) => ({
      ...prev,
      tasks: [],
      reputationLog: [],
      completionEvents: [],
      totalRespect: 0,
      contacts: prev.contacts.map((c) => ({
        ...c,
        trust: 18,
        completedCount: 0,
        shieldUsedDate: undefined,
      })),
      canUndo: true,
    }));
    if (storageMode === 'sqlite') {
      viceApi
        .clearAllTasks()
        .then((next) => setState(normalizeState(next)))
        .catch(() => setStorageMode('offline'));
    }
  }, [state, storageMode, pushLocalUndo]);

  const resetSeedData = useCallback(() => {
    const seeded = createSeedState();
    setState(seeded);
    if (storageMode === 'sqlite') {
      viceApi
        .resetSeedData()
        .then((next) => setState(normalizeState(next)))
        .catch(() => setStorageMode('offline'));
    }
  }, [storageMode]);

  const exportJson = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importJson = useCallback(
    (raw: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(raw) as Partial<ViceState>;
        if (!parsed || !Array.isArray(parsed.tasks) || !Array.isArray(parsed.contacts)) {
          return { ok: false, error: 'Invalid Vice List backup format.' };
        }
        const normalized = normalizeState(parsed);
        setState(normalized);
        if (storageMode === 'sqlite') {
          viceApi
            .importState(normalized)
            .then((next) => setState(normalizeState(next)))
            .catch(() => setStorageMode('offline'));
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not parse JSON file.' };
      }
    },
    [storageMode]
  );

  return (
    <ViceContext.Provider
      value={{
        state,
        storageMode,
        dbPath,
        toasts,
        missionBanner,
        activeHeist,
        dismissToast,
        dismissBanner,
        undoLastAction,
        addTask,
        updateTask,
        deleteTask,
        toggleTaskComplete,
        toggleSubtask,
        reorderTasks,
        addOperation,
        deleteOperation,
        addContact,
        updateContact,
        resetContactBond,
        deleteContact,
        updatePlayerProfile,
        toggleSound,
        toggleBondCooling,
        toggleAdminMode,
        triggerCharacterReaction,
        sendCharacterChatMessage,
        respondToProposedMission,
        deleteCharacterChatMessage,
        regenerateLastReply,
        clearCharacterChat,
        startHeist,
        toggleHeistPause,
        abortHeist,
        completeHeistMission,
        clearDemoData,
        resetSeedData,
        exportJson,
        importJson,
      }}
    >
      {children}
    </ViceContext.Provider>
  );
};

export function useVice(): ViceContextValue {
  const ctx = useContext(ViceContext);
  if (!ctx) throw new Error('useVice must be used within ViceProvider');
  return ctx;
}
