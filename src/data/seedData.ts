import type { PlayerProfile, ViceState } from '../types/vice';

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getOffsetDateISO(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDefaultPlayerProfile(): PlayerProfile {
  return {
    name: 'Player One',
    alias: 'Vice Protagonist',
    avatarUrl: '/avatars/cyber-hustler.jpg',
    avatarBackdrop: 'downtown-neon',
    avatarColor: '#00f0ff',
    initials: 'P1',
    artFilter: false,
  };
}

export function createSeedState(): ViceState {
  const today = getTodayISO();
  const tomorrow = getOffsetDateISO(1);
  const inThreeDays = getOffsetDateISO(3);
  const yesterday = getOffsetDateISO(-1);
  const twoDaysAgo = getOffsetDateISO(-2);
  const threeDaysAgo = getOffsetDateISO(-3);
  const nowISO = new Date().toISOString();

  return {
    playerProfile: createDefaultPlayerProfile(),
    totalRespect: 145,
    soundEnabled: true,
    bondCoolingEnabled: false,
    adminMode: false,
    canUndo: false,
    operations: [
      {
        id: 'op-main-story',
        name: 'Main Story',
        color: '#ff2e93',
        description: 'High-stakes life & career milestones',
      },
      {
        id: 'op-side-hustles',
        name: 'Side Hustles',
        color: '#ffb830',
        description: 'Money moves, freelance, and creative projects',
      },
      {
        id: 'op-safehouse',
        name: 'Safehouse',
        color: '#00f0ff',
        description: 'Home upkeep, groceries, and errands',
      },
      {
        id: 'op-wellness',
        name: 'Vice Beach Club',
        color: '#a855f7',
        description: 'Gym, health, and downtime',
      },
    ],
    contacts: [
      {
        id: 'contact-lucia',
        name: 'Lucia',
        role: 'Partner in Crime',
        category: 'romantic',
        avatarColor: '#ff2e93',
        initials: 'LU',
        avatarUrl: '/avatars/vice-queen.jpg',
        avatarBackdrop: 'vice-sunset',
        trust: 62,
        completedCount: 6,
        lastInteractionAt: nowISO,
        personalityPrompt:
          'Fierce, witty, loyal Latina partner who loves sunset drives along Ocean Drive, iced espresso, and playful Vice City banter.',
        lastDialogue: '"You always come through when it counts."',
        isPreset: true,
      },
      {
        id: 'contact-boss',
        name: 'The Boss',
        role: 'VP / Executive',
        category: 'corporate',
        avatarColor: '#ffb830',
        initials: 'TB',
        avatarUrl: '/avatars/kingpin-exec.jpg',
        avatarBackdrop: 'penthouse-gold',
        trust: 22,
        completedCount: 3,
        lastInteractionAt: nowISO,
        personalityPrompt:
          'Razor-sharp Miami penthouse executive who speaks in crisp corporate-syndicate metaphors and respects flawless execution above all.',
        lastDialogue: '"Do not make me regret hiring you."',
        isPreset: true,
      },
      {
        id: 'contact-jason',
        name: 'Jason',
        role: 'Wheelman & Crew',
        category: 'crew',
        avatarColor: '#ff6b35',
        initials: 'JA',
        avatarUrl: '/avatars/vice-driver.jpg',
        avatarBackdrop: 'palm-highway',
        trust: 54,
        completedCount: 4,
        lastInteractionAt: nowISO,
        personalityPrompt:
          'Laid-back, reliable getaway driver and loyal crewmate who talks cars, late-night diner runs, and always has your back.',
        lastDialogue: '"Legend. Drinks are on me tonight."',
        isPreset: true,
      },
      {
        id: 'contact-future-you',
        name: 'Future You',
        role: 'Self / Long Game',
        category: 'self',
        avatarColor: '#a855f7',
        initials: 'FY',
        avatarUrl: '/avatars/beach-runner.jpg',
        avatarBackdrop: 'vice-sunset',
        trust: 45,
        completedCount: 5,
        lastInteractionAt: nowISO,
        personalityPrompt:
          'Your ambitious future self from five years ahead—disciplined, hyped on momentum, pushing you to build your Leonida empire.',
        lastDialogue: '"Momentum is real. Do not break the chain."',
        isPreset: true,
      },
    ],
    tasks: [
      {
        id: 'task-1',
        title: 'Ship Q4 proposal deck before sunset',
        notes: 'Double-check metrics slide and export PDF before sending.',
        completed: false,
        dueDate: today,
        dueTime: '17:00',
        recurrence: 'none',
        tags: ['deep-work', 'vip'],
        priority: 1,
        operationId: 'op-main-story',
        contactId: 'contact-boss',
        subtasks: [
          { id: 'st-1', title: 'Finalize revenue chart', done: true },
          { id: 'st-2', title: 'Polish executive summary', done: false },
          { id: 'st-3', title: 'Send deck to stakeholders', done: false },
        ],
        location: {
          name: 'Downtown Financial Plaza',
          address: 'Brickell Ave, Miami, FL',
          lat: 25.7652,
          lng: -80.1918,
          blipIcon: 'briefcase',
        },
        createdAt: nowISO,
      },
      {
        id: 'task-2',
        title: 'Pick up cold brew & groceries for the week',
        notes: 'Oat milk, avocados, chicken, sparkling water.',
        completed: false,
        dueDate: today,
        dueTime: '18:30',
        recurrence: 'weekly',
        tags: ['errand'],
        priority: 2,
        operationId: 'op-safehouse',
        contactId: 'contact-lucia',
        subtasks: [
          { id: 'st-4', title: 'Grab espresso beans', done: false },
          { id: 'st-5', title: 'Fresh produce run', done: false },
        ],
        location: {
          name: 'Wynwood Market',
          address: 'NW 2nd Ave, Miami, FL',
          lat: 25.8007,
          lng: -80.1991,
          blipIcon: 'home',
        },
        createdAt: nowISO,
      },
      {
        id: 'task-3',
        title: 'Sunset run along Ocean Drive',
        notes: '5km easy pace, stretch afterwards.',
        completed: false,
        dueDate: today,
        dueTime: '19:30',
        recurrence: 'daily',
        tags: ['health', 'quick-win'],
        priority: 3,
        operationId: 'op-wellness',
        contactId: 'contact-future-you',
        subtasks: [],
        location: {
          name: 'Vice Beach Boardwalk',
          address: 'Ocean Drive, Miami Beach, FL',
          lat: 25.7806,
          lng: -80.1304,
          blipIcon: 'heart',
        },
        createdAt: nowISO,
      },
      {
        id: 'task-4',
        title: 'Drop car off for tire rotation & wash',
        notes: 'Ask them to check brake pads too.',
        completed: false,
        dueDate: tomorrow,
        dueTime: '10:00',
        recurrence: 'none',
        tags: ['errand'],
        priority: 2,
        operationId: 'op-safehouse',
        contactId: 'contact-jason',
        subtasks: [],
        location: {
          name: 'Little Havana Auto Customs',
          address: 'SW 8th St, Miami, FL',
          lat: 25.7655,
          lng: -80.2201,
          blipIcon: 'car',
        },
        createdAt: nowISO,
      },
      {
        id: 'task-5',
        title: 'Invoice freelance client for landing page',
        notes: 'Send Stripe link & archive Figma handoff.',
        completed: false,
        dueDate: tomorrow,
        recurrence: 'none',
        tags: ['money', 'quick-win'],
        priority: 1,
        operationId: 'op-side-hustles',
        contactId: 'contact-future-you',
        customAppreciationText: 'Your bank account will appreciate this.',
        subtasks: [],
        createdAt: nowISO,
      },
      {
        id: 'task-6',
        title: 'Brainstorm weekend getaway spots',
        notes: 'Check Key West hotels and sunset boat rentals.',
        completed: false,
        dueDate: inThreeDays,
        recurrence: 'none',
        tags: ['vip'],
        priority: 4,
        operationId: 'inbox',
        contactId: 'contact-lucia',
        subtasks: [],
        createdAt: nowISO,
      },
    ],
    reputationLog: [
      {
        id: 'log-1',
        contactId: 'contact-lucia',
        contactName: 'Lucia',
        taskTitle: 'Booked dinner reservations at Ocean View',
        delta: 23,
        message: 'Lucia will appreciate this.',
        timestamp: nowISO,
      },
      {
        id: 'log-2',
        contactId: 'contact-future-you',
        contactName: 'Future You',
        taskTitle: 'Automated monthly savings transfer',
        delta: 20,
        message: 'Future You will appreciate this.',
        timestamp: nowISO,
      },
    ],
    completionEvents: [
      {
        id: 'ce-1',
        taskId: 'seed-old-1',
        taskTitle: 'Booked dinner reservations at Ocean View',
        contactId: 'contact-lucia',
        operationId: 'op-main-story',
        respectGained: 23,
        heistBonus: 0,
        completedDate: yesterday,
        timestamp: nowISO,
      },
      {
        id: 'ce-2',
        taskId: 'seed-old-2',
        taskTitle: 'Automated monthly savings transfer',
        contactId: 'contact-future-you',
        operationId: 'op-side-hustles',
        respectGained: 30,
        heistBonus: 10,
        completedDate: yesterday,
        timestamp: nowISO,
      },
      {
        id: 'ce-3',
        taskId: 'seed-old-3',
        taskTitle: 'Morning espresso & inbox zero',
        contactId: 'contact-boss',
        operationId: 'op-main-story',
        respectGained: 18,
        heistBonus: 0,
        completedDate: twoDaysAgo,
        timestamp: nowISO,
      },
      {
        id: 'ce-4',
        taskId: 'seed-old-4',
        taskTitle: 'Helped Jason move studio gear',
        contactId: 'contact-jason',
        operationId: 'op-safehouse',
        respectGained: 28,
        heistBonus: 0,
        completedDate: threeDaysAgo,
        timestamp: nowISO,
      },
    ],
    chatMessages: [],
  };
}
