import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ViceDatabase } from '../db.ts';

describe('ViceDatabase (SQLite)', () => {
  const tempFiles: string[] = [];

  afterEach(() => {
    for (const file of tempFiles.splice(0)) {
      for (const suffix of ['', '-wal', '-shm']) {
        const target = `${file}${suffix}`;
        if (fs.existsSync(target)) {
          fs.unlinkSync(target);
        }
      }
    }
  });

  it('auto-seeds starter data on first initialization', () => {
    const db = new ViceDatabase(':memory:');
    const state = db.getFullState();
    expect(state.operations.length).toBeGreaterThanOrEqual(4);
    expect(state.contacts.length).toBeGreaterThanOrEqual(4);
    expect(state.tasks.length).toBeGreaterThanOrEqual(6);
    expect(state.totalRespect).toBe(145);
    db.close();
  });

  it('creates, updates, toggles subtasks, and deletes tasks', () => {
    const db = new ViceDatabase(':memory:');
    const created = db.createTask({
      title: 'Test SQLite Mission',
      priority: 1,
      operationId: 'op-main-story',
      contactId: 'contact-lucia',
      subtasks: [{ id: 'st-a', title: 'Step 1', done: false }],
      location: {
        name: 'Ocean Drive',
        lat: 25.78,
        lng: -80.13,
        blipIcon: 'star',
      },
    });

    expect(created.title).toBe('Test SQLite Mission');

    const toggledSub = db.toggleSubtask(created.id, 'st-a');
    expect(toggledSub?.subtasks[0].done).toBe(true);

    const updated = db.updateTask(created.id, { title: 'Updated Mission' });
    expect(updated?.title).toBe('Updated Mission');

    expect(db.deleteTask(created.id)).toBeTruthy();
    expect(db.getFullState().tasks.some((t) => t.id === created.id)).toBe(false);
    db.close();
  });

  it('atomically awards respect, trust, and reputation log on mission pass', () => {
    const db = new ViceDatabase(':memory:');
    const before = db.getFullState();
    const task = before.tasks.find((t) => t.contactId === 'contact-lucia' && !t.completed)!;
    const luciaBefore = before.contacts.find((c) => c.id === 'contact-lucia')!;

    const result = db.toggleTaskComplete(task.id)!;
    expect(result.completed).toBe(true);
    expect(result.respectGain).toBeGreaterThan(0);

    const luciaAfter = result.state.contacts.find((c) => c.id === 'contact-lucia')!;
    expect(luciaAfter.trust).toBeGreaterThan(luciaBefore.trust);
    expect(luciaAfter.completedCount).toBe(luciaBefore.completedCount + 1);
    expect(result.state.totalRespect).toBe(before.totalRespect + result.respectGain);
    expect(result.state.reputationLog[0].taskTitle).toBe(task.title);
    db.close();
  });

  it('persists data across database re-opens on disk', () => {
    const dbFile = path.join(os.tmpdir(), `vice-list-test-${Date.now()}.db`);
    tempFiles.push(dbFile);

    const db1 = new ViceDatabase(dbFile);
    db1.createTask({
      title: 'Survives Restart',
      priority: 2,
      operationId: 'inbox',
      subtasks: [],
    });
    db1.createContact({
      name: 'Elena',
      role: 'VP Engineering',
      category: 'corporate',
      avatarColor: '#ffb830',
      initials: 'EL',
      avatarUrl: '/avatars/kingpin-exec.jpg',
      avatarBackdrop: 'penthouse-gold',
      artFilter: false,
    });
    db1.updatePlayerProfile({
      name: 'Vince',
      alias: 'Leonida Kingpin',
      avatarUrl: '/avatars/vice-driver.jpg',
      avatarBackdrop: 'palm-highway',
    });
    db1.setSoundEnabled(false);
    db1.close();

    const db2 = new ViceDatabase(dbFile);
    const state = db2.getFullState();
    expect(state.tasks.some((t) => t.title === 'Survives Restart')).toBe(true);
    expect(state.soundEnabled).toBe(false);
    const elena = state.contacts.find((c) => c.name === 'Elena');
    expect(elena?.category).toBe('corporate');
    expect(elena?.avatarUrl).toBe('/avatars/kingpin-exec.jpg');
    expect(elena?.avatarBackdrop).toBe('penthouse-gold');
    expect(state.playerProfile.name).toBe('Vince');
    expect(state.playerProfile.avatarUrl).toBe('/avatars/vice-driver.jpg');
    db2.close();
  });

  it('clears tasks and resets seed data cleanly', () => {
    const db = new ViceDatabase(':memory:');
    const cleared = db.clearAllTasks();
    expect(cleared.tasks).toHaveLength(0);
    expect(cleared.totalRespect).toBe(0);

    const reset = db.resetSeedData();
    expect(reset.tasks.length).toBeGreaterThan(0);
    expect(reset.totalRespect).toBe(145);
    db.close();
  });

  it('supports transactional undo after completing or deleting a task', () => {
    const db = new ViceDatabase(':memory:');
    const before = db.getFullState();
    const task = before.tasks.find((t) => t.id === 'task-1')!;
    const bossBefore = before.contacts.find((c) => c.id === 'contact-boss')!;

    db.toggleTaskComplete(task.id, 10);
    const afterComplete = db.getFullState();
    expect(afterComplete.canUndo).toBe(true);
    expect(afterComplete.totalRespect).toBeGreaterThan(before.totalRespect);
    expect(afterComplete.completionEvents.length).toBe(
      before.completionEvents.length + 1
    );

    const restored = db.undo()!;
    expect(restored.totalRespect).toBe(before.totalRespect);
    expect(restored.contacts.find((c) => c.id === 'contact-boss')!.trust).toBe(
      bossBefore.trust
    );
    expect(restored.tasks.find((t) => t.id === 'task-1')!.completed).toBe(false);
    db.close();
  });

  it('advances dueDate instead of completing for recurring tasks', () => {
    const db = new ViceDatabase(':memory:');
    const recurring = db.createTask({
      title: 'Daily Cardio',
      dueDate: '2026-12-20',
      recurrence: 'daily',
      tags: ['health'],
      priority: 3,
      operationId: 'op-wellness',
      subtasks: [{ id: 's1', title: 'Warmup', done: true }],
    });

    const result = db.toggleTaskComplete(recurring.id, 0, '2026-12-20')!;
    expect(result.recurringNextDate).toBe('2026-12-21');
    const updated = result.state.tasks.find((t) => t.id === recurring.id)!;
    expect(updated.completed).toBe(false);
    expect(updated.dueDate).toBe('2026-12-21');
    expect(updated.subtasks[0].done).toBe(false);
    db.close();
  });

  it('applies negative karma on abandoned task and respects Phase 4 Forgiveness Shield', () => {
    const db = new ViceDatabase(':memory:');
    const delBoss = db.deleteTask('task-1', '2026-12-20')!;
    expect(delBoss.karmaEvent?.delta).toBe(-6);
    expect(delBoss.karmaEvent?.shieldBlocked).toBe(false);

    // Promote Lucia to Phase 4 (90%) and drop a task for her -> Shield absorbs penalty!
    db.updateContact('contact-lucia', { trust: 90, shieldUsedDate: undefined });
    const delLucia = db.deleteTask('task-2', '2026-12-20')!;
    expect(delLucia.karmaEvent?.shieldBlocked).toBe(true);
    expect(delLucia.karmaEvent?.delta).toBe(0);
    expect(delLucia.state.contacts.find((c) => c.id === 'contact-lucia')!.trust).toBe(90);
    db.close();
  });

  it('resets an individual contact bond back to Phase 1', () => {
    const db = new ViceDatabase(':memory:');
    const next = db.resetContactBond('contact-lucia')!;
    const lucia = next.contacts.find((c) => c.id === 'contact-lucia')!;
    expect(lucia.trust).toBe(15);
    expect(lucia.completedCount).toBe(0);
    db.close();
  });

  it('prevents farming Respect/Trust by toggling a task complete and incomplete in a loop', () => {
    const db = new ViceDatabase(':memory:');
    const initial = db.getFullState();
    const bossInitial = initial.contacts.find((c) => c.id === 'contact-boss')!;
    const initialLogLen = initial.reputationLog.length;
    const initialEventsLen = initial.completionEvents.length;

    // Resolve -> Unresolve -> Resolve -> Unresolve
    db.toggleTaskComplete('task-1');
    db.toggleTaskComplete('task-1');
    db.toggleTaskComplete('task-1');
    const afterLoop = db.toggleTaskComplete('task-1')!.state;

    expect(afterLoop.totalRespect).toBe(initial.totalRespect);
    const bossAfter = afterLoop.contacts.find((c) => c.id === 'contact-boss')!;
    expect(bossAfter.trust).toBe(bossInitial.trust);
    expect(bossAfter.completedCount).toBe(bossInitial.completedCount);
    expect(afterLoop.reputationLog.length).toBe(initialLogLen);
    expect(afterLoop.completionEvents.length).toBe(initialEventsLen);
    db.close();
  });

  it('persists character personalityPrompt, lastDialogue, and adminMode', () => {
    const dbFile = path.join(os.tmpdir(), `vice-list-ai-test-${Date.now()}.db`);
    tempFiles.push(dbFile);

    const db1 = new ViceDatabase(dbFile);
    db1.updateContact('contact-lucia', {
      personalityPrompt: 'Playful and fiercely loyal.',
      lastDialogue: '"See you at sunset, baby."',
    });
    db1.setAdminMode(true);
    db1.close();

    const db2 = new ViceDatabase(dbFile);
    const state = db2.getFullState();
    const lucia = state.contacts.find((c) => c.id === 'contact-lucia')!;
    expect(lucia.personalityPrompt).toBe('Playful and fiercely loyal.');
    expect(lucia.lastDialogue).toBe('"See you at sunset, baby."');
    expect(state.adminMode).toBe(true);
    db2.close();
  });

  it('persists character chat messages, proposal status, single delete, and New Session clear', () => {
    const db = new ViceDatabase(':memory:');
    const m1 = db.addChatMessage({
      contactId: 'contact-lucia',
      role: 'user',
      content: 'Got a mission for me?',
    });
    const m2 = db.addChatMessage({
      contactId: 'contact-lucia',
      role: 'assistant',
      content: 'Pick up iced coffee at sunset, baby.',
      proposedMission: { title: 'Pick up iced coffee', priority: 2 },
      proposalStatus: 'pending',
      fromAi: true,
    });

    expect(db.getFullState().chatMessages.length).toBe(2);

    const accepted = db.updateChatMessageProposal(m2.id, 'accepted');
    expect(accepted?.proposalStatus).toBe('accepted');

    expect(db.deleteChatMessage(m1.id)).toBe(true);
    expect(db.getFullState().chatMessages.length).toBe(1);

    db.clearContactChat('contact-lucia');
    expect(db.getFullState().chatMessages.length).toBe(0);
    db.close();
  });
});
