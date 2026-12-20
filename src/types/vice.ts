export type PriorityLevel = 1 | 2 | 3 | 4; // 1 = 4 Wanted Stars (Urgent), 4 = 1 Wanted Star (Low)

export type BlipIconType = 'star' | 'dollar' | 'home' | 'briefcase' | 'heart' | 'car' | 'target';

export type RelationCategory = 'romantic' | 'corporate' | 'crew' | 'family' | 'self';

export type RecurrencePattern = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';

export type AvatarBackdrop =
  | 'vice-sunset'
  | 'downtown-neon'
  | 'penthouse-gold'
  | 'palm-highway'
  | 'safehouse-noir';

export type PhaseTier = 1 | 2 | 3 | 4;

export interface PlayerProfile {
  name: string;
  alias: string;
  avatarUrl?: string;
  avatarBackdrop: AvatarBackdrop;
  avatarColor: string;
  initials: string;
  artFilter?: boolean;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskLocation {
  name: string;
  address?: string;
  lat: number;
  lng: number;
  blipIcon: BlipIconType;
}

export interface Task {
  id: string;
  title: string;
  notes?: string;
  completed: boolean;
  completedAt?: string;
  dueDate?: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  recurrence?: RecurrencePattern;
  tags: string[];
  priority: PriorityLevel;
  operationId: string; // 'inbox' or custom operation ID
  contactId?: string; // "X will appreciate this"
  customAppreciationText?: string;
  subtasks: Subtask[];
  location?: TaskLocation;
  overduePenalizedDate?: string; // YYYY-MM-DD of last overdue karma penalty
  lastAwardedRespect?: number;
  lastAwardedTrust?: number;
  sortOrder?: number;
  createdAt: string;
}

export interface Operation {
  id: string;
  name: string;
  color: string;
  description?: string;
}

export interface Contact {
  id: string;
  name: string;
  role: string;
  category: RelationCategory;
  avatarColor: string;
  initials: string;
  avatarUrl?: string;
  avatarBackdrop: AvatarBackdrop;
  artFilter?: boolean;
  trust: number; // 0 - 100
  completedCount: number;
  lastInteractionAt?: string;
  shieldUsedDate?: string; // YYYY-MM-DD of last weekly Forgiveness Shield use
  personalityPrompt?: string;
  lastDialogue?: string;
  isPreset?: boolean;
}

export interface ReputationLogEntry {
  id: string;
  contactId: string;
  contactName: string;
  taskTitle: string;
  delta: number; // positive or negative
  message: string;
  timestamp: string;
}

export interface CompletionEvent {
  id: string;
  taskId: string;
  taskTitle: string;
  contactId?: string;
  operationId: string;
  respectGained: number;
  heistBonus: number;
  completedDate: string; // YYYY-MM-DD
  timestamp: string;
}

export interface ProposedMission {
  title: string;
  priority: PriorityLevel;
  notes?: string;
}

export interface CharacterChatMessage {
  id: string;
  contactId: string;
  role: 'user' | 'assistant';
  content: string;
  proposedMission?: ProposedMission;
  proposalStatus?: 'pending' | 'accepted' | 'declined';
  fromAi?: boolean;
  timestamp: string;
}

export interface AppreciationToastEvent {
  id: string;
  contactName: string;
  contactInitials: string;
  avatarColor: string;
  avatarUrl?: string;
  avatarBackdrop: AvatarBackdrop;
  artFilter?: boolean;
  category: RelationCategory;
  phaseTier: PhaseTier;
  phaseName: string;
  quote?: string;
  leveledUp: boolean;
  leveledDown?: boolean;
  isNegative?: boolean;
  shieldBlocked?: boolean;
  canUndo?: boolean;
  message: string;
  delta: number;
  newTrust: number;
}

export interface MissionPassedEvent {
  id: string;
  taskTitle: string;
  respectGained: number;
  heistBonus?: number;
  wantedStars: number;
  contactName?: string;
  recurringNextDate?: string;
}

export interface ActiveHeistTimer {
  taskId: string;
  taskTitle: string;
  durationSec: number;
  remainingSec: number;
  running: boolean;
}

export type NavView =
  | 'today'
  | 'inbox'
  | 'upcoming'
  | 'map'
  | 'crew'
  | 'stats'
  | `character:${string}`
  | `operation:${string}`;

export interface ViceState {
  playerProfile: PlayerProfile;
  tasks: Task[];
  operations: Operation[];
  contacts: Contact[];
  reputationLog: ReputationLogEntry[];
  completionEvents: CompletionEvent[];
  chatMessages: CharacterChatMessage[];
  totalRespect: number;
  soundEnabled: boolean;
  bondCoolingEnabled: boolean;
  adminMode: boolean;
  canUndo: boolean;
}
