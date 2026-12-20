import type {
  CharacterChatMessage,
  Contact,
  Operation,
  PlayerProfile,
  Task,
  ViceState,
} from '../types/vice';

export interface ApiKarmaEvent {
  contactId: string;
  contactName: string;
  delta: number;
  oldTrust: number;
  newTrust: number;
  leveledDown: boolean;
  shieldBlocked: boolean;
  message: string;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    throw new Error(`API ${res.status}: ${await res.text()}`);
  }
  return (await res.json()) as T;
}

export const viceApi = {
  health: () =>
    request<{ ok: boolean; storage: string; dbPath: string }>('/api/health'),

  getState: () =>
    request<ViceState & { overduePenalties?: ApiKarmaEvent[] }>('/api/state'),

  undo: () => request<ViceState>('/api/undo', { method: 'POST' }),

  createTask: (task: Task) =>
    request<Task>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(task),
    }),

  updateTask: (id: string, patch: Partial<Task>) =>
    request<Task>(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deleteTask: (id: string) =>
    request<{ state: ViceState; karmaEvent?: ApiKarmaEvent }>(
      `/api/tasks/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    ),

  toggleTaskComplete: (id: string, heistBonus: number = 0) =>
    request<{
      state: ViceState;
      completed: boolean;
      respectGain: number;
      heistBonus: number;
      recurringNextDate?: string;
      leveledUp: boolean;
    }>(`/api/tasks/${encodeURIComponent(id)}/toggle`, {
      method: 'POST',
      body: JSON.stringify({ heistBonus }),
    }),

  toggleSubtask: (taskId: string, subtaskId: string) =>
    request<Task>(
      `/api/tasks/${encodeURIComponent(taskId)}/subtasks/${encodeURIComponent(
        subtaskId
      )}/toggle`,
      { method: 'POST' }
    ),

  createOperation: (op: Operation) =>
    request<Operation>('/api/operations', {
      method: 'POST',
      body: JSON.stringify(op),
    }),

  deleteOperation: (id: string) =>
    request<{ ok: boolean }>(`/api/operations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createContact: (contact: Contact) =>
    request<Contact>('/api/contacts', {
      method: 'POST',
      body: JSON.stringify(contact),
    }),

  updateContact: (id: string, patch: Partial<Contact>) =>
    request<Contact>(`/api/contacts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  resetContactBond: (id: string) =>
    request<ViceState>(
      `/api/contacts/${encodeURIComponent(id)}/reset-bond`,
      { method: 'POST' }
    ),

  deleteContact: (id: string) =>
    request<{ ok: boolean }>(`/api/contacts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  addChatMessage: (contactId: string, msg: CharacterChatMessage) =>
    request<CharacterChatMessage>(
      `/api/contacts/${encodeURIComponent(contactId)}/messages`,
      {
        method: 'POST',
        body: JSON.stringify(msg),
      }
    ),

  updateChatProposal: (
    contactId: string,
    msgId: string,
    proposalStatus: 'accepted' | 'declined'
  ) =>
    request<CharacterChatMessage>(
      `/api/contacts/${encodeURIComponent(contactId)}/messages/${encodeURIComponent(
        msgId
      )}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ proposalStatus }),
      }
    ),

  deleteChatMessage: (contactId: string, msgId: string) =>
    request<{ ok: boolean }>(
      `/api/contacts/${encodeURIComponent(contactId)}/messages/${encodeURIComponent(
        msgId
      )}`,
      { method: 'DELETE' }
    ),

  clearContactChat: (contactId: string) =>
    request<{ ok: boolean }>(
      `/api/contacts/${encodeURIComponent(contactId)}/messages`,
      { method: 'DELETE' }
    ),

  updateSettings: (patch: {
    soundEnabled?: boolean;
    bondCoolingEnabled?: boolean;
    adminMode?: boolean;
  }) =>
    request<{ ok: boolean }>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  updatePlayerProfile: (patch: Partial<PlayerProfile>) =>
    request<PlayerProfile>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  importState: (state: ViceState) =>
    request<ViceState>('/api/state/import', {
      method: 'POST',
      body: JSON.stringify(state),
    }),

  clearAllTasks: () =>
    request<ViceState>('/api/state/clear', { method: 'POST' }),

  resetSeedData: () =>
    request<ViceState>('/api/state/reset', { method: 'POST' }),
};
