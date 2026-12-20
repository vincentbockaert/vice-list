import { describe, expect, it } from 'vitest';
import {
  buildCharacterChatMessages,
  buildCharacterMessages,
  getCharacterStance,
  getInstantFallbackDialogue,
  parseProposedMission,
} from '../characterPrompt';
import { createDefaultPlayerProfile } from '../../data/seedData';
import type { Contact } from '../../types/vice';

function makeContact(overrides: Partial<Contact> = {}): Contact {
  return {
    id: 'c-1',
    name: 'Lucia',
    role: 'Partner in Crime',
    category: 'romantic',
    avatarColor: '#ff2e93',
    initials: 'LU',
    avatarBackdrop: 'vice-sunset',
    trust: 15,
    completedCount: 1,
    personalityPrompt: 'Fierce, witty Latina partner who loves sunset drives.',
    ...overrides,
  };
}

describe('characterPrompt & 4-phase stance engine', () => {
  const player = createDefaultPlayerProfile();

  it('escalates Romantic tone from guarded at 1/4 to flirty & suggestive at 4/4', () => {
    const p1 = buildCharacterMessages({
      contact: makeContact({ trust: 10 }),
      player,
      eventType: 'task_completed',
      taskTitle: 'Pick up cold brew',
    });
    const p4 = buildCharacterMessages({
      contact: makeContact({ trust: 92 }),
      player,
      eventType: 'task_completed',
      taskTitle: 'Pick up cold brew',
    });

    expect(p1[0].content).toContain('strictly businesslike');
    expect(p4[0].content).toContain('boldly flirty');
    expect(p4[0].content).toContain('Fierce, witty Latina partner');
    expect(p4[p4.length - 1].content).toContain('Pick up cold brew');
  });

  it('returns distinct visual stances for each category and phase', () => {
    expect(getCharacterStance('romantic', 1).label).toBe('COLD SHOULDER');
    expect(getCharacterStance('romantic', 4).label).toBe('INSEPARABLE • HOT TOGETHER');
    expect(getCharacterStance('corporate', 1).label).toBe('ON PROBATION');
    expect(getCharacterStance('corporate', 4).label).toBe('CO-KINGPINS');
  });

  it('produces phase-aware instant fallback dialogue for positive and negative events', () => {
    const romanticMax = getInstantFallbackDialogue({
      contact: makeContact({ trust: 95 }),
      player,
      eventType: 'task_completed',
      taskTitle: 'Dinner reservations',
    });
    expect(romanticMax).toContain('Dinner reservations');

    const neg = getInstantFallbackDialogue({
      contact: makeContact({ category: 'corporate', trust: 40 }),
      player,
      eventType: 'negative_karma',
      taskTitle: 'Q4 deck',
    });
    expect(neg).toContain('Q4 deck');
  });

  it('parses [MISSION: title | priority] tags cleanly and strips them from spoken text', () => {
    const parsed = parseProposedMission(
      'Bring me iced espresso at sunset, baby.\n[MISSION: Pick up iced espresso | 1]'
    );
    expect(parsed.content).toBe('Bring me iced espresso at sunset, baby.');
    expect(parsed.proposedMission).toEqual({
      title: 'Pick up iced espresso',
      priority: 1,
    });

    const defaultPrio = parseProposedMission(
      'Do this for me [MISSION: Book Ocean Drive table]'
    );
    expect(defaultPrio.proposedMission).toEqual({
      title: 'Book Ocean Drive table',
      priority: 2,
    });

    const plain = parseProposedMission('Just checking in with you.');
    expect(plain.proposedMission).toBeUndefined();
    expect(plain.content).toBe('Just checking in with you.');
  });

  it('builds multi-turn chat messages including history and mission-proposal guidance', () => {
    const msgs = buildCharacterChatMessages({
      contact: makeContact({ trust: 88 }),
      player,
      history: [
        {
          id: 'm1',
          contactId: 'c-1',
          role: 'user',
          content: 'Hey Lucia!',
          timestamp: new Date().toISOString(),
        },
      ],
      userMessage: 'Got a mission for me?',
      activeTasks: [],
      askForMission: true,
    });

    expect(msgs[0].role).toBe('system');
    expect(msgs[0].content).toContain('[MISSION:');
    expect(msgs.some((m) => m.content === 'Hey Lucia!')).toBe(true);
    expect(msgs[msgs.length - 1].content).toBe('Got a mission for me?');
  });
});
