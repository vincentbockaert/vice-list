import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  AvatarBackdrop,
  CharacterChatMessage,
  CompletionEvent,
  Contact,
  Operation,
  PlayerProfile,
  PriorityLevel,
  ProposedMission,
  RecurrencePattern,
  RelationCategory,
  ReputationLogEntry,
  Subtask,
  Task,
  TaskLocation,
  ViceState,
} from '../src/types/vice.ts';
import {
  createDefaultPlayerProfile,
  createSeedState,
  getTodayISO,
} from '../src/data/seedData.ts';
import {
  calculateRespectGain,
  calculateTrustGain,
  clampTrust,
  didPhaseDown,
  didPhaseUp,
  formatAppreciationMessage,
  formatNegativeKarmaMessage,
  getRelationshipPhase,
} from '../src/utils/reputation.ts';
import {
  computeNextRecurrenceDate,
  parseLocalDateISO,
} from '../src/utils/recurrence.ts';

interface TaskRow {
  id: string;
  title: string;
  notes: string | null;
  completed: number;
  completed_at: string | null;
  due_date: string | null;
  due_time: string | null;
  recurrence: string | null;
  tags_json: string | null;
  priority: number;
  operation_id: string;
  contact_id: string | null;
  custom_appreciation_text: string | null;
  subtasks_json: string;
  location_json: string | null;
  overdue_penalized_date: string | null;
  last_awarded_respect: number | null;
  last_awarded_trust: number | null;
  sort_order: number | null;
  created_at: string;
}

interface OperationRow {
  id: string;
  name: string;
  color: string;
  description: string | null;
}

interface ContactRow {
  id: string;
  name: string;
  role: string;
  category: string | null;
  avatar_color: string;
  initials: string;
  avatar_url: string | null;
  avatar_backdrop: string | null;
  art_filter: number | null;
  trust: number;
  completed_count: number;
  last_interaction_at: string | null;
  shield_used_date: string | null;
  personality_prompt: string | null;
  last_dialogue: string | null;
  is_preset: number;
}

interface LogRow {
  id: string;
  contact_id: string;
  contact_name: string;
  task_title: string;
  delta: number;
  message: string;
  timestamp: string;
}

interface CompletionEventRow {
  id: string;
  task_id: string;
  task_title: string;
  contact_id: string | null;
  operation_id: string;
  respect_gained: number;
  heist_bonus: number;
  completed_date: string;
  timestamp: string;
}

interface ChatMessageRow {
  id: string;
  contact_id: string;
  role: string;
  content: string;
  proposed_mission_json: string | null;
  proposal_status: string | null;
  from_ai: number | null;
  timestamp: string;
}

export interface KarmaEventInfo {
  contactId: string;
  contactName: string;
  delta: number;
  oldTrust: number;
  newTrust: number;
  leveledDown: boolean;
  shieldBlocked: boolean;
  message: string;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function isShieldAvailable(contact: ContactRow, todayISO: string): boolean {
  const cat = (contact.category as RelationCategory) || 'crew';
  const phase = getRelationshipPhase(cat, contact.trust);
  if (phase.tier < 4) return false;
  if (!contact.shield_used_date) return true;
  const last = parseLocalDateISO(contact.shield_used_date);
  const today = parseLocalDateISO(todayISO);
  const diffDays = Math.round(
    (today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)
  );
  return diffDays >= 7;
}

function rowToTask(row: TaskRow): Task {
  let subtasks: Subtask[] = [];
  let location: TaskLocation | undefined;
  let tags: string[] = [];
  try {
    subtasks = JSON.parse(row.subtasks_json) as Subtask[];
  } catch {
    subtasks = [];
  }
  if (row.location_json) {
    try {
      location = JSON.parse(row.location_json) as TaskLocation;
    } catch {
      location = undefined;
    }
  }
  if (row.tags_json) {
    try {
      tags = JSON.parse(row.tags_json) as string[];
    } catch {
      tags = [];
    }
  }
  return {
    id: row.id,
    title: row.title,
    notes: row.notes ?? undefined,
    completed: row.completed === 1,
    completedAt: row.completed_at ?? undefined,
    dueDate: row.due_date ?? undefined,
    dueTime: row.due_time ?? undefined,
    recurrence: (row.recurrence as RecurrencePattern) || 'none',
    tags,
    priority: row.priority as PriorityLevel,
    operationId: row.operation_id,
    contactId: row.contact_id ?? undefined,
    customAppreciationText: row.custom_appreciation_text ?? undefined,
    subtasks,
    location,
    overduePenalizedDate: row.overdue_penalized_date ?? undefined,
    lastAwardedRespect: row.last_awarded_respect ?? 0,
    lastAwardedTrust: row.last_awarded_trust ?? 0,
    sortOrder: row.sort_order ?? 0,
    createdAt: row.created_at,
  };
}

function rowToOperation(row: OperationRow): Operation {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    description: row.description ?? undefined,
  };
}

function rowToContact(row: ContactRow): Contact {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    category: (row.category as RelationCategory) || 'crew',
    avatarColor: row.avatar_color,
    initials: row.initials,
    avatarUrl: row.avatar_url ?? undefined,
    avatarBackdrop: (row.avatar_backdrop as AvatarBackdrop) || 'vice-sunset',
    artFilter: row.art_filter === 1,
    trust: row.trust,
    completedCount: row.completed_count,
    lastInteractionAt: row.last_interaction_at ?? undefined,
    shieldUsedDate: row.shield_used_date ?? undefined,
    personalityPrompt: row.personality_prompt ?? undefined,
    lastDialogue: row.last_dialogue ?? undefined,
    isPreset: row.is_preset === 1,
  };
}

function rowToLog(row: LogRow): ReputationLogEntry {
  return {
    id: row.id,
    contactId: row.contact_id,
    contactName: row.contact_name,
    taskTitle: row.task_title,
    delta: row.delta,
    message: row.message,
    timestamp: row.timestamp,
  };
}

function rowToCompletionEvent(row: CompletionEventRow): CompletionEvent {
  return {
    id: row.id,
    taskId: row.task_id,
    taskTitle: row.task_title,
    contactId: row.contact_id ?? undefined,
    operationId: row.operation_id,
    respectGained: row.respect_gained,
    heistBonus: row.heist_bonus,
    completedDate: row.completed_date,
    timestamp: row.timestamp,
  };
}

function rowToChatMessage(row: ChatMessageRow): CharacterChatMessage {
  let proposedMission: ProposedMission | undefined;
  if (row.proposed_mission_json) {
    try {
      proposedMission = JSON.parse(row.proposed_mission_json) as ProposedMission;
    } catch {
      proposedMission = undefined;
    }
  }
  return {
    id: row.id,
    contactId: row.contact_id,
    role: row.role === 'user' ? 'user' : 'assistant',
    content: row.content,
    proposedMission,
    proposalStatus:
      (row.proposal_status as 'pending' | 'accepted' | 'declined' | null) ??
      undefined,
    fromAi: row.from_ai === 1,
    timestamp: row.timestamp,
  };
}

export class ViceDatabase {
  public readonly dbPath: string;
  private readonly db: DatabaseSync;
  private undoStack: ViceState[] = [];

  constructor(dbPath: string = path.resolve(process.cwd(), 'data', 'vice-list.db')) {
    this.dbPath = dbPath;
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.initSchema();
    this.seedIfEmpty();
  }

  private initSchema(): void {
    if (this.dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;');
    }
    this.db.exec('PRAGMA foreign_keys = ON;');

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS operations (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        color TEXT NOT NULL,
        description TEXT
      );

      CREATE TABLE IF NOT EXISTS contacts (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'crew',
        avatar_color TEXT NOT NULL,
        initials TEXT NOT NULL,
        avatar_url TEXT,
        avatar_backdrop TEXT NOT NULL DEFAULT 'vice-sunset',
        art_filter INTEGER NOT NULL DEFAULT 0,
        trust INTEGER NOT NULL DEFAULT 20,
        completed_count INTEGER NOT NULL DEFAULT 0,
        last_interaction_at TEXT,
        shield_used_date TEXT,
        personality_prompt TEXT,
        last_dialogue TEXT,
        is_preset INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        notes TEXT,
        completed INTEGER NOT NULL DEFAULT 0,
        completed_at TEXT,
        due_date TEXT,
        due_time TEXT,
        recurrence TEXT NOT NULL DEFAULT 'none',
        tags_json TEXT NOT NULL DEFAULT '[]',
        priority INTEGER NOT NULL DEFAULT 2,
        operation_id TEXT NOT NULL,
        contact_id TEXT,
        custom_appreciation_text TEXT,
        subtasks_json TEXT NOT NULL DEFAULT '[]',
        location_json TEXT,
        overdue_penalized_date TEXT,
        last_awarded_respect INTEGER NOT NULL DEFAULT 0,
        last_awarded_trust INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS reputation_log (
        id TEXT PRIMARY KEY,
        contact_id TEXT NOT NULL,
        contact_name TEXT NOT NULL,
        task_title TEXT NOT NULL,
        delta INTEGER NOT NULL,
        message TEXT NOT NULL,
        timestamp TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS completion_events (
        id TEXT PRIMARY KEY,
        task_id TEXT NOT NULL,
        task_title TEXT NOT NULL,
        contact_id TEXT,
        operation_id TEXT NOT NULL,
        respect_gained INTEGER NOT NULL,
        heist_bonus INTEGER NOT NULL DEFAULT 0,
        completed_date TEXT NOT NULL,
        timestamp TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS character_messages (
        id TEXT PRIMARY KEY,
        contact_id TEXT NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        proposed_mission_json TEXT,
        proposal_status TEXT,
        from_ai INTEGER NOT NULL DEFAULT 0,
        timestamp TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS app_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);

    // Safe idempotent column migrations for existing DBs
    const contactCols = (
      this.db.prepare('PRAGMA table_info(contacts)').all() as unknown as Array<{
        name: string;
      }>
    ).map((c) => c.name);

    if (!contactCols.includes('category')) {
      this.db.exec("ALTER TABLE contacts ADD COLUMN category TEXT NOT NULL DEFAULT 'crew';");
    }
    if (!contactCols.includes('avatar_url')) {
      this.db.exec('ALTER TABLE contacts ADD COLUMN avatar_url TEXT;');
    }
    if (!contactCols.includes('avatar_backdrop')) {
      this.db.exec(
        "ALTER TABLE contacts ADD COLUMN avatar_backdrop TEXT NOT NULL DEFAULT 'vice-sunset';"
      );
    }
    if (!contactCols.includes('art_filter')) {
      this.db.exec('ALTER TABLE contacts ADD COLUMN art_filter INTEGER NOT NULL DEFAULT 0;');
    }
    if (!contactCols.includes('last_interaction_at')) {
      this.db.exec('ALTER TABLE contacts ADD COLUMN last_interaction_at TEXT;');
    }
    if (!contactCols.includes('shield_used_date')) {
      this.db.exec('ALTER TABLE contacts ADD COLUMN shield_used_date TEXT;');
    }
    if (!contactCols.includes('personality_prompt')) {
      this.db.exec('ALTER TABLE contacts ADD COLUMN personality_prompt TEXT;');
    }
    if (!contactCols.includes('last_dialogue')) {
      this.db.exec('ALTER TABLE contacts ADD COLUMN last_dialogue TEXT;');
    }

    const taskCols = (
      this.db.prepare('PRAGMA table_info(tasks)').all() as unknown as Array<{
        name: string;
      }>
    ).map((c) => c.name);

    if (!taskCols.includes('recurrence')) {
      this.db.exec("ALTER TABLE tasks ADD COLUMN recurrence TEXT NOT NULL DEFAULT 'none';");
    }
    if (!taskCols.includes('tags_json')) {
      this.db.exec("ALTER TABLE tasks ADD COLUMN tags_json TEXT NOT NULL DEFAULT '[]';");
    }
    if (!taskCols.includes('overdue_penalized_date')) {
      this.db.exec('ALTER TABLE tasks ADD COLUMN overdue_penalized_date TEXT;');
    }
    if (!taskCols.includes('sort_order')) {
      this.db.exec('ALTER TABLE tasks ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;');
    }
    if (!taskCols.includes('last_awarded_respect')) {
      this.db.exec(
        'ALTER TABLE tasks ADD COLUMN last_awarded_respect INTEGER NOT NULL DEFAULT 0;'
      );
    }
    if (!taskCols.includes('last_awarded_trust')) {
      this.db.exec(
        'ALTER TABLE tasks ADD COLUMN last_awarded_trust INTEGER NOT NULL DEFAULT 0;'
      );
    }
  }

  private getMeta(key: string): string | undefined {
    const row = this.db
      .prepare('SELECT value FROM app_meta WHERE key = ?')
      .get(key) as { value: string } | undefined;
    return row?.value;
  }

  private setMeta(key: string, value: string): void {
    this.db
      .prepare(
        'INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
      )
      .run(key, value);
  }

  private runTransaction<T>(fn: () => T): T {
    this.db.exec('BEGIN');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  private pushUndoSnapshot(): void {
    const snapshot = this.getFullState();
    this.undoStack.push(snapshot);
    if (this.undoStack.length > 10) {
      this.undoStack.shift();
    }
  }

  private seedIfEmpty(): void {
    if (this.getMeta('seeded') === '1') return;
    this.replaceFullState(createSeedState());
    this.setMeta('seeded', '1');
  }

  public close(): void {
    this.db.close();
  }

  public getFullState(): ViceState {
    const operations = (
      this.db.prepare('SELECT * FROM operations').all() as unknown as OperationRow[]
    ).map(rowToOperation);

    const contacts = (
      this.db.prepare('SELECT * FROM contacts').all() as unknown as ContactRow[]
    ).map(rowToContact);

    const tasks = (
      this.db
        .prepare('SELECT * FROM tasks ORDER BY sort_order ASC, created_at DESC, rowid DESC')
        .all() as unknown as TaskRow[]
    ).map(rowToTask);

    const reputationLog = (
      this.db
        .prepare(
          'SELECT * FROM reputation_log ORDER BY timestamp DESC, rowid DESC LIMIT 40'
        )
        .all() as unknown as LogRow[]
    ).map(rowToLog);

    const completionEvents = (
      this.db
        .prepare(
          'SELECT * FROM completion_events ORDER BY timestamp DESC, rowid DESC LIMIT 200'
        )
        .all() as unknown as CompletionEventRow[]
    ).map(rowToCompletionEvent);

    const chatMessages = (
      this.db
        .prepare('SELECT * FROM character_messages ORDER BY timestamp ASC, rowid ASC')
        .all() as unknown as ChatMessageRow[]
    ).map(rowToChatMessage);

    const totalRespect = Number(this.getMeta('totalRespect') ?? '0');
    const soundEnabled = (this.getMeta('soundEnabled') ?? 'true') === 'true';
    const bondCoolingEnabled =
      (this.getMeta('bondCoolingEnabled') ?? 'false') === 'true';
    const adminMode = (this.getMeta('adminMode') ?? 'false') === 'true';

    let playerProfile = createDefaultPlayerProfile();
    const rawProfile = this.getMeta('playerProfile');
    if (rawProfile) {
      try {
        playerProfile = {
          ...playerProfile,
          ...(JSON.parse(rawProfile) as Partial<PlayerProfile>),
        };
      } catch {
        // use default
      }
    }

    return {
      playerProfile,
      tasks,
      operations,
      contacts,
      reputationLog,
      completionEvents,
      chatMessages,
      totalRespect,
      soundEnabled,
      bondCoolingEnabled,
      adminMode,
      canUndo: this.undoStack.length > 0,
    };
  }

  public undo(): ViceState | null {
    const previous = this.undoStack.pop();
    if (!previous) return null;
    return this.replaceFullState(previous);
  }

  public replaceFullState(state: ViceState): ViceState {
    return this.runTransaction(() => {
      this.db.exec(`
        DELETE FROM tasks;
        DELETE FROM operations;
        DELETE FROM contacts;
        DELETE FROM reputation_log;
        DELETE FROM completion_events;
        DELETE FROM character_messages;
      `);

      const insertOp = this.db.prepare(
        'INSERT INTO operations (id, name, color, description) VALUES (?, ?, ?, ?)'
      );
      for (const op of state.operations) {
        insertOp.run(op.id, op.name, op.color, op.description ?? null);
      }

      const insertContact = this.db.prepare(
        `INSERT INTO contacts (
          id, name, role, category, avatar_color, initials, avatar_url,
          avatar_backdrop, art_filter, trust, completed_count,
          last_interaction_at, shield_used_date, personality_prompt, last_dialogue, is_preset
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const c of state.contacts) {
        insertContact.run(
          c.id,
          c.name,
          c.role,
          c.category || 'crew',
          c.avatarColor,
          c.initials,
          c.avatarUrl ?? null,
          c.avatarBackdrop || 'vice-sunset',
          c.artFilter ? 1 : 0,
          c.trust,
          c.completedCount,
          c.lastInteractionAt ?? null,
          c.shieldUsedDate ?? null,
          c.personalityPrompt ?? null,
          c.lastDialogue ?? null,
          c.isPreset ? 1 : 0
        );
      }

      const insertTask = this.db.prepare(`
        INSERT INTO tasks (
          id, title, notes, completed, completed_at, due_date, due_time,
          recurrence, tags_json, priority, operation_id, contact_id,
          custom_appreciation_text, subtasks_json, location_json,
          overdue_penalized_date, last_awarded_respect, last_awarded_trust,
          sort_order, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const t of state.tasks) {
        insertTask.run(
          t.id,
          t.title,
          t.notes ?? null,
          t.completed ? 1 : 0,
          t.completedAt ?? null,
          t.dueDate ?? null,
          t.dueTime ?? null,
          t.recurrence || 'none',
          JSON.stringify(t.tags ?? []),
          t.priority,
          t.operationId,
          t.contactId ?? null,
          t.customAppreciationText ?? null,
          JSON.stringify(t.subtasks ?? []),
          t.location ? JSON.stringify(t.location) : null,
          t.overduePenalizedDate ?? null,
          t.lastAwardedRespect ?? 0,
          t.lastAwardedTrust ?? 0,
          t.sortOrder ?? 0,
          t.createdAt
        );
      }

      const insertLog = this.db.prepare(
        'INSERT INTO reputation_log (id, contact_id, contact_name, task_title, delta, message, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)'
      );
      for (const log of state.reputationLog ?? []) {
        insertLog.run(
          log.id,
          log.contactId,
          log.contactName,
          log.taskTitle,
          log.delta,
          log.message,
          log.timestamp
        );
      }

      const insertEvent = this.db.prepare(
        `INSERT INTO completion_events (
          id, task_id, task_title, contact_id, operation_id,
          respect_gained, heist_bonus, completed_date, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const ev of state.completionEvents ?? []) {
        insertEvent.run(
          ev.id,
          ev.taskId,
          ev.taskTitle,
          ev.contactId ?? null,
          ev.operationId,
          ev.respectGained,
          ev.heistBonus ?? 0,
          ev.completedDate,
          ev.timestamp
        );
      }

      const insertChat = this.db.prepare(
        `INSERT INTO character_messages (
          id, contact_id, role, content, proposed_mission_json,
          proposal_status, from_ai, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const m of state.chatMessages ?? []) {
        insertChat.run(
          m.id,
          m.contactId,
          m.role,
          m.content,
          m.proposedMission ? JSON.stringify(m.proposedMission) : null,
          m.proposalStatus ?? null,
          m.fromAi ? 1 : 0,
          m.timestamp
        );
      }

      this.setMeta('totalRespect', String(state.totalRespect ?? 0));
      this.setMeta('soundEnabled', String(state.soundEnabled ?? true));
      this.setMeta(
        'bondCoolingEnabled',
        String(state.bondCoolingEnabled ?? false)
      );
      this.setMeta('adminMode', String(state.adminMode ?? false));
      this.setMeta(
        'playerProfile',
        JSON.stringify(state.playerProfile || createDefaultPlayerProfile())
      );
      this.setMeta('seeded', '1');

      return this.getFullState();
    });
  }

  /**
   * Checks overdue active tasks (once per day) and optional inactivity bond cooling.
   */
  public evaluateDailyKarma(todayISO: string = getTodayISO()): {
    state: ViceState;
    penalties: KarmaEventInfo[];
  } {
    const penalties: KarmaEventInfo[] = [];

    this.runTransaction(() => {
      const overdueRows = this.db
        .prepare(
          `SELECT * FROM tasks
           WHERE completed = 0
             AND due_date IS NOT NULL
             AND due_date < ?
             AND contact_id IS NOT NULL
             AND (overdue_penalized_date IS NULL OR overdue_penalized_date != ?)`
        )
        .all(todayISO, todayISO) as unknown as TaskRow[];

      for (const row of overdueRows) {
        const contactRow = this.db
          .prepare('SELECT * FROM contacts WHERE id = ?')
          .get(row.contact_id!) as unknown as ContactRow | undefined;

        this.db
          .prepare('UPDATE tasks SET overdue_penalized_date = ? WHERE id = ?')
          .run(todayISO, row.id);

        if (!contactRow) continue;

        const cat = (contactRow.category as RelationCategory) || 'crew';
        if (isShieldAvailable(contactRow, todayISO)) {
          this.db
            .prepare('UPDATE contacts SET shield_used_date = ? WHERE id = ?')
            .run(todayISO, contactRow.id);
          penalties.push({
            contactId: contactRow.id,
            contactName: contactRow.name,
            delta: 0,
            oldTrust: contactRow.trust,
            newTrust: contactRow.trust,
            leveledDown: false,
            shieldBlocked: true,
            message: `${contactRow.name}'s Forgiveness Shield absorbed an overdue penalty.`,
          });
        } else {
          const oldTrust = contactRow.trust;
          const newTrust = clampTrust(oldTrust - 8);
          this.db
            .prepare('UPDATE contacts SET trust = ? WHERE id = ?')
            .run(newTrust, contactRow.id);

          const message = formatNegativeKarmaMessage(contactRow.name);
          this.db
            .prepare(
              'INSERT INTO reputation_log (id, contact_id, contact_name, task_title, delta, message, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)'
            )
            .run(
              makeId('log'),
              contactRow.id,
              contactRow.name,
              `Overdue: ${row.title}`,
              -8,
              message,
              new Date().toISOString()
            );

          penalties.push({
            contactId: contactRow.id,
            contactName: contactRow.name,
            delta: -8,
            oldTrust,
            newTrust,
            leveledDown: didPhaseDown(cat, oldTrust, newTrust),
            shieldBlocked: false,
            message,
          });
        }
      }
    });

    return { state: this.getFullState(), penalties };
  }

  public createTask(
    input: Omit<Task, 'id' | 'createdAt' | 'completed'> & {
      id?: string;
      createdAt?: string;
    }
  ): Task {
    const task: Task = {
      ...input,
      id: input.id || makeId('task'),
      completed: false,
      recurrence: input.recurrence || 'none',
      tags: input.tags ?? [],
      subtasks: input.subtasks ?? [],
      sortOrder: input.sortOrder ?? 0,
      createdAt: input.createdAt || new Date().toISOString(),
    };

    this.db
      .prepare(
        `INSERT INTO tasks (
          id, title, notes, completed, completed_at, due_date, due_time,
          recurrence, tags_json, priority, operation_id, contact_id,
          custom_appreciation_text, subtasks_json, location_json,
          overdue_penalized_date, sort_order, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        task.id,
        task.title,
        task.notes ?? null,
        0,
        null,
        task.dueDate ?? null,
        task.dueTime ?? null,
        task.recurrence || 'none',
        JSON.stringify(task.tags),
        task.priority,
        task.operationId,
        task.contactId ?? null,
        task.customAppreciationText ?? null,
        JSON.stringify(task.subtasks),
        task.location ? JSON.stringify(task.location) : null,
        null,
        task.sortOrder ?? 0,
        task.createdAt
      );

    return task;
  }

  public updateTask(id: string, patch: Partial<Task>): Task | null {
    const existingRow = this.db
      .prepare('SELECT * FROM tasks WHERE id = ?')
      .get(id) as unknown as TaskRow | undefined;
    if (!existingRow) return null;

    const merged: Task = { ...rowToTask(existingRow), ...patch, id };

    this.db
      .prepare(
        `UPDATE tasks SET
          title = ?, notes = ?, completed = ?, completed_at = ?,
          due_date = ?, due_time = ?, recurrence = ?, tags_json = ?,
          priority = ?, operation_id = ?, contact_id = ?,
          custom_appreciation_text = ?, subtasks_json = ?, location_json = ?,
          sort_order = ?
        WHERE id = ?`
      )
      .run(
        merged.title,
        merged.notes ?? null,
        merged.completed ? 1 : 0,
        merged.completedAt ?? null,
        merged.dueDate ?? null,
        merged.dueTime ?? null,
        merged.recurrence || 'none',
        JSON.stringify(merged.tags ?? []),
        merged.priority,
        merged.operationId,
        merged.contactId ?? null,
        merged.customAppreciationText ?? null,
        JSON.stringify(merged.subtasks ?? []),
        merged.location ? JSON.stringify(merged.location) : null,
        merged.sortOrder ?? 0,
        id
      );

    return merged;
  }

  public deleteTask(
    id: string,
    todayISO: string = getTodayISO()
  ): { state: ViceState; karmaEvent?: KarmaEventInfo } | null {
    const existingRow = this.db
      .prepare('SELECT * FROM tasks WHERE id = ?')
      .get(id) as unknown as TaskRow | undefined;
    if (!existingRow) return null;

    this.pushUndoSnapshot();

    const task = rowToTask(existingRow);
    let karmaEvent: KarmaEventInfo | undefined;

    this.runTransaction(() => {
      this.db.prepare('DELETE FROM tasks WHERE id = ?').run(id);

      // Negative karma when abandoning an active task linked to a contact
      if (!task.completed && task.contactId) {
        const contactRow = this.db
          .prepare('SELECT * FROM contacts WHERE id = ?')
          .get(task.contactId) as unknown as ContactRow | undefined;

        if (contactRow) {
          const cat = (contactRow.category as RelationCategory) || 'crew';
          if (isShieldAvailable(contactRow, todayISO)) {
            this.db
              .prepare('UPDATE contacts SET shield_used_date = ? WHERE id = ?')
              .run(todayISO, contactRow.id);
            karmaEvent = {
              contactId: contactRow.id,
              contactName: contactRow.name,
              delta: 0,
              oldTrust: contactRow.trust,
              newTrust: contactRow.trust,
              leveledDown: false,
              shieldBlocked: true,
              message: `${contactRow.name}'s Forgiveness Shield absorbed the dropped mission.`,
            };
          } else {
            const oldTrust = contactRow.trust;
            const newTrust = clampTrust(oldTrust - 6);
            this.db
              .prepare('UPDATE contacts SET trust = ? WHERE id = ?')
              .run(newTrust, contactRow.id);

            const message = formatNegativeKarmaMessage(contactRow.name);
            this.db
              .prepare(
                'INSERT INTO reputation_log (id, contact_id, contact_name, task_title, delta, message, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)'
              )
              .run(
                makeId('log'),
                contactRow.id,
                contactRow.name,
                `Abandoned: ${task.title}`,
                -6,
                message,
                new Date().toISOString()
              );

            karmaEvent = {
              contactId: contactRow.id,
              contactName: contactRow.name,
              delta: -6,
              oldTrust,
              newTrust,
              leveledDown: didPhaseDown(cat, oldTrust, newTrust),
              shieldBlocked: false,
              message,
            };
          }
        }
      }
    });

    return { state: this.getFullState(), karmaEvent };
  }

  public toggleTaskComplete(
    id: string,
    heistBonus: number = 0,
    todayISO: string = getTodayISO()
  ): {
    state: ViceState;
    completed: boolean;
    respectGain: number;
    heistBonus: number;
    recurringNextDate?: string;
    leveledUp: boolean;
  } | null {
    const existingRow = this.db
      .prepare('SELECT * FROM tasks WHERE id = ?')
      .get(id) as unknown as TaskRow | undefined;
    if (!existingRow) return null;

    this.pushUndoSnapshot();

    const target = rowToTask(existingRow);
    const completing = !target.completed;
    const isRecurring =
      completing && target.recurrence && target.recurrence !== 'none';

    const contactRow = target.contactId
      ? (this.db
          .prepare('SELECT * FROM contacts WHERE id = ?')
          .get(target.contactId) as unknown as ContactRow | undefined)
      : undefined;

    const contactCat =
      (contactRow?.category as RelationCategory) || 'crew';
    const currentPhase = contactRow
      ? getRelationshipPhase(contactCat, contactRow.trust)
      : undefined;

    const baseRespect = calculateRespectGain(
      target.priority,
      target.subtasks.length,
      Boolean(target.location),
      currentPhase?.tier ?? 1
    );
    const totalGain = baseRespect + heistBonus;

    let recurringNextDate: string | undefined;
    let leveledUp = false;

    return this.runTransaction(() => {
      const nowISO = new Date().toISOString();

      if (!completing) {
        // Unresolving a completed task: roll back the exact Respect, Trust, and logs awarded
        const prevRespect = target.lastAwardedRespect ?? 0;
        const prevTrust = target.lastAwardedTrust ?? 0;

        this.db
          .prepare(
            'UPDATE tasks SET completed = 0, completed_at = NULL, last_awarded_respect = 0, last_awarded_trust = 0 WHERE id = ?'
          )
          .run(id);

        if (prevRespect > 0) {
          const currentTotal = Number(this.getMeta('totalRespect') ?? '0');
          this.setMeta('totalRespect', String(Math.max(0, currentTotal - prevRespect)));
        }

        if (contactRow && prevTrust > 0) {
          const revertedTrust = clampTrust(contactRow.trust - prevTrust);
          const revertedCount = Math.max(0, contactRow.completed_count - 1);
          this.db
            .prepare('UPDATE contacts SET trust = ?, completed_count = ? WHERE id = ?')
            .run(revertedTrust, revertedCount, contactRow.id);

          this.db
            .prepare(
              `DELETE FROM reputation_log WHERE rowid = (
                SELECT rowid FROM reputation_log
                WHERE contact_id = ? AND task_title = ? AND delta > 0
                ORDER BY timestamp DESC, rowid DESC LIMIT 1
              )`
            )
            .run(contactRow.id, target.title);
        }

        this.db
          .prepare(
            `DELETE FROM completion_events WHERE rowid = (
              SELECT rowid FROM completion_events
              WHERE task_id = ?
              ORDER BY timestamp DESC, rowid DESC LIMIT 1
            )`
          )
          .run(target.id);

        return {
          state: this.getFullState(),
          completed: false,
          respectGain: 0,
          heistBonus: 0,
          recurringNextDate: undefined,
          leveledUp: false,
        };
      }

      const trustDelta =
        contactRow && currentPhase
          ? calculateTrustGain(baseRespect, currentPhase.tier)
          : 0;

      if (isRecurring) {
        recurringNextDate = computeNextRecurrenceDate(
          target.recurrence!,
          target.dueDate,
          todayISO
        );
        const resetSubtasks = target.subtasks.map((st) => ({
          ...st,
          done: false,
        }));
        this.db
          .prepare(
            'UPDATE tasks SET due_date = ?, subtasks_json = ?, overdue_penalized_date = NULL WHERE id = ?'
          )
          .run(
            recurringNextDate ?? target.dueDate ?? null,
            JSON.stringify(resetSubtasks),
            id
          );
      } else {
        this.db
          .prepare(
            'UPDATE tasks SET completed = 1, completed_at = ?, last_awarded_respect = ?, last_awarded_trust = ? WHERE id = ?'
          )
          .run(nowISO, totalGain, trustDelta, id);
      }

      const currentTotal = Number(this.getMeta('totalRespect') ?? '0');
      this.setMeta('totalRespect', String(currentTotal + totalGain));

      this.db
        .prepare(
          `INSERT INTO completion_events (
            id, task_id, task_title, contact_id, operation_id,
            respect_gained, heist_bonus, completed_date, timestamp
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          makeId('ce'),
          target.id,
          target.title,
          target.contactId ?? null,
          target.operationId,
          totalGain,
          heistBonus,
          todayISO,
          nowISO
        );

      if (contactRow && currentPhase) {
        const newTrust = clampTrust(contactRow.trust + trustDelta);
        leveledUp = didPhaseUp(contactCat, contactRow.trust, newTrust);

        this.db
          .prepare(
            'UPDATE contacts SET trust = ?, completed_count = completed_count + 1, last_interaction_at = ? WHERE id = ?'
          )
          .run(newTrust, nowISO, contactRow.id);

        const message = formatAppreciationMessage(
          contactRow.name,
          target.customAppreciationText
        );
        this.db
          .prepare(
            'INSERT INTO reputation_log (id, contact_id, contact_name, task_title, delta, message, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)'
          )
          .run(
            makeId('log'),
            contactRow.id,
            contactRow.name,
            target.title,
            totalGain,
            message,
            nowISO
          );
      }

      return {
        state: this.getFullState(),
        completed: true,
        respectGain: totalGain,
        heistBonus,
        recurringNextDate,
        leveledUp,
      };
    });
  }

  public toggleSubtask(taskId: string, subtaskId: string): Task | null {
    const existingRow = this.db
      .prepare('SELECT * FROM tasks WHERE id = ?')
      .get(taskId) as unknown as TaskRow | undefined;
    if (!existingRow) return null;

    const task = rowToTask(existingRow);
    const updatedSubtasks = task.subtasks.map((st) =>
      st.id === subtaskId ? { ...st, done: !st.done } : st
    );

    return this.updateTask(taskId, { subtasks: updatedSubtasks });
  }

  public createOperation(input: Omit<Operation, 'id'> & { id?: string }): Operation {
    const op: Operation = {
      id: input.id || makeId('op'),
      name: input.name,
      color: input.color,
      description: input.description,
    };
    this.db
      .prepare(
        'INSERT INTO operations (id, name, color, description) VALUES (?, ?, ?, ?)'
      )
      .run(op.id, op.name, op.color, op.description ?? null);
    return op;
  }

  public deleteOperation(id: string): void {
    this.runTransaction(() => {
      this.db.prepare('DELETE FROM operations WHERE id = ?').run(id);
      this.db
        .prepare("UPDATE tasks SET operation_id = 'inbox' WHERE operation_id = ?")
        .run(id);
    });
  }

  public createContact(
    input: Omit<Contact, 'id' | 'trust' | 'completedCount'> & { id?: string }
  ): Contact {
    const nowISO = new Date().toISOString();
    const contact: Contact = {
      ...input,
      id: input.id || makeId('contact'),
      category: input.category || 'crew',
      avatarBackdrop: input.avatarBackdrop || 'vice-sunset',
      trust: 18,
      completedCount: 0,
      lastInteractionAt: nowISO,
    };
    this.db
      .prepare(
        `INSERT INTO contacts (
          id, name, role, category, avatar_color, initials, avatar_url,
          avatar_backdrop, art_filter, trust, completed_count,
          last_interaction_at, shield_used_date, personality_prompt, last_dialogue, is_preset
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        contact.id,
        contact.name,
        contact.role,
        contact.category,
        contact.avatarColor,
        contact.initials,
        contact.avatarUrl ?? null,
        contact.avatarBackdrop,
        contact.artFilter ? 1 : 0,
        contact.trust,
        contact.completedCount,
        contact.lastInteractionAt ?? null,
        null,
        contact.personalityPrompt ?? null,
        contact.lastDialogue ?? null,
        contact.isPreset ? 1 : 0
      );
    return contact;
  }

  public updateContact(id: string, patch: Partial<Contact>): Contact | null {
    const existingRow = this.db
      .prepare('SELECT * FROM contacts WHERE id = ?')
      .get(id) as unknown as ContactRow | undefined;
    if (!existingRow) return null;

    const merged: Contact = { ...rowToContact(existingRow), ...patch, id };
    this.db
      .prepare(
        `UPDATE contacts SET
          name = ?, role = ?, category = ?, avatar_color = ?, initials = ?,
          avatar_url = ?, avatar_backdrop = ?, art_filter = ?, trust = ?,
          completed_count = ?, last_interaction_at = ?, shield_used_date = ?,
          personality_prompt = ?, last_dialogue = ?
        WHERE id = ?`
      )
      .run(
        merged.name,
        merged.role,
        merged.category,
        merged.avatarColor,
        merged.initials,
        merged.avatarUrl ?? null,
        merged.avatarBackdrop,
        merged.artFilter ? 1 : 0,
        merged.trust,
        merged.completedCount,
        merged.lastInteractionAt ?? null,
        merged.shieldUsedDate ?? null,
        merged.personalityPrompt ?? null,
        merged.lastDialogue ?? null,
        id
      );
    return merged;
  }

  public resetContactBond(id: string): ViceState | null {
    const existingRow = this.db
      .prepare('SELECT * FROM contacts WHERE id = ?')
      .get(id) as unknown as ContactRow | undefined;
    if (!existingRow) return null;

    this.pushUndoSnapshot();
    this.db
      .prepare(
        'UPDATE contacts SET trust = 15, completed_count = 0, shield_used_date = NULL WHERE id = ?'
      )
      .run(id);
    return this.getFullState();
  }

  public deleteContact(id: string): void {
    this.runTransaction(() => {
      this.db.prepare('DELETE FROM contacts WHERE id = ?').run(id);
      this.db.prepare('DELETE FROM character_messages WHERE contact_id = ?').run(id);
      this.db
        .prepare('UPDATE tasks SET contact_id = NULL WHERE contact_id = ?')
        .run(id);
    });
  }

  public addChatMessage(
    input: Omit<CharacterChatMessage, 'id' | 'timestamp'> & {
      id?: string;
      timestamp?: string;
    }
  ): CharacterChatMessage {
    const msg: CharacterChatMessage = {
      ...input,
      id: input.id || makeId('msg'),
      timestamp: input.timestamp || new Date().toISOString(),
    };
    this.db
      .prepare(
        `INSERT INTO character_messages (
          id, contact_id, role, content, proposed_mission_json,
          proposal_status, from_ai, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        msg.id,
        msg.contactId,
        msg.role,
        msg.content,
        msg.proposedMission ? JSON.stringify(msg.proposedMission) : null,
        msg.proposalStatus ?? null,
        msg.fromAi ? 1 : 0,
        msg.timestamp
      );
    return msg;
  }

  public updateChatMessageProposal(
    msgId: string,
    proposalStatus: 'accepted' | 'declined'
  ): CharacterChatMessage | null {
    const existing = this.db
      .prepare('SELECT * FROM character_messages WHERE id = ?')
      .get(msgId) as unknown as ChatMessageRow | undefined;
    if (!existing) return null;
    this.db
      .prepare('UPDATE character_messages SET proposal_status = ? WHERE id = ?')
      .run(proposalStatus, msgId);
    return rowToChatMessage({ ...existing, proposal_status: proposalStatus });
  }

  public deleteChatMessage(msgId: string): boolean {
    const res = this.db
      .prepare('DELETE FROM character_messages WHERE id = ?')
      .run(msgId);
    return Number(res.changes) > 0;
  }

  public clearContactChat(contactId: string): void {
    this.db
      .prepare('DELETE FROM character_messages WHERE contact_id = ?')
      .run(contactId);
  }

  public updatePlayerProfile(patch: Partial<PlayerProfile>): PlayerProfile {
    const current = this.getFullState().playerProfile;
    const updated: PlayerProfile = { ...current, ...patch };
    this.setMeta('playerProfile', JSON.stringify(updated));
    return updated;
  }

  public setSoundEnabled(enabled: boolean): void {
    this.setMeta('soundEnabled', String(enabled));
  }

  public setBondCoolingEnabled(enabled: boolean): void {
    this.setMeta('bondCoolingEnabled', String(enabled));
  }

  public setAdminMode(enabled: boolean): void {
    this.setMeta('adminMode', String(enabled));
  }

  public clearAllTasks(): ViceState {
    this.pushUndoSnapshot();
    return this.runTransaction(() => {
      this.db.exec(`
        DELETE FROM tasks;
        DELETE FROM reputation_log;
        DELETE FROM completion_events;
        UPDATE contacts SET trust = 18, completed_count = 0, shield_used_date = NULL;
      `);
      this.setMeta('totalRespect', '0');
      return this.getFullState();
    });
  }

  public resetSeedData(): ViceState {
    this.undoStack = [];
    return this.replaceFullState(createSeedState());
  }
}
