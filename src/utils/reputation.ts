import type {
  AvatarBackdrop,
  PhaseTier,
  PriorityLevel,
  RelationCategory,
} from '../types/vice';

export interface RelationshipPhase {
  tier: PhaseTier;
  name: string;
  vibe: string;
  quote: string;
  perk?: string;
  milestoneTitle?: string;
  milestoneDesc?: string;
  color: string;
  min: number;
  max: number;
}

export interface CategoryMeta {
  id: RelationCategory;
  label: string;
  shortLabel: string;
  accent: string;
  description: string;
}

export const STARTER_TAGS = [
  'quick-win',
  'deep-work',
  'errand',
  'calls',
  'money',
  'health',
  'vip',
];

export const RELATION_CATEGORIES: CategoryMeta[] = [
  {
    id: 'romantic',
    label: 'Romantic Partner',
    shortLabel: 'ROMANTIC',
    accent: '#ff2e93',
    description: 'GTA 6 4-phase bond — Running on Empty to Hot Together',
  },
  {
    id: 'corporate',
    label: 'Corporate / Work',
    shortLabel: 'CORPORATE',
    accent: '#ffb830',
    description: 'Climb the Vice syndicate ladder — Street Thug to Kingpin',
  },
  {
    id: 'crew',
    label: 'Crew / Friends',
    shortLabel: 'CREW',
    accent: '#00f0ff',
    description: 'Your ride-or-die circle — Stray Contact to Day One',
  },
  {
    id: 'family',
    label: 'Family',
    shortLabel: 'FAMILY',
    accent: '#ff6b35',
    description: 'Keep the safehouse tight — Ghosting Calls to Family Legend',
  },
  {
    id: 'self',
    label: 'Self / Future You',
    shortLabel: 'SELF',
    accent: '#a855f7',
    description: 'Personal evolution — Wasted Potential to Vice Legend',
  },
];

export const RELATION_PHASES: Record<RelationCategory, RelationshipPhase[]> = {
  romantic: [
    {
      tier: 1,
      name: 'Running on Empty',
      vibe: 'Strictly business. Conversations are tense and distant, and romantic interactions are unavailable.',
      quote: '"Just get it done. We can talk later."',
      color: '#9b8ab8',
      min: 0,
      max: 24,
    },
    {
      tier: 2,
      name: 'Partners in Crime',
      vibe: 'Friendly colleagues. You work well together as a duo, though romantic affection stays locked.',
      quote: '"Not bad. We actually make a solid team."',
      color: '#d977b8',
      min: 25,
      max: 49,
    },
    {
      tier: 3,
      name: 'Crazy in Love',
      vibe: 'Genuinely together. Unlocks casual affection, shared moments, and warm safehouse scenes.',
      quote: '"You always come through when it counts."',
      perk: '+25% Respect Multiplier',
      milestoneTitle: 'Midnight Rooftop Toast',
      milestoneDesc: 'Unlocked neon portrait aura & warm safehouse banter.',
      color: '#ff2e93',
      min: 50,
      max: 79,
    },
    {
      tier: 4,
      name: 'Hot Together',
      vibe: 'Madly in love. Constant open affection, warmer dialogue, and full ride-or-die chemistry.',
      quote: '"You and me against all of Leonida. Always."',
      perk: '+50% Respect + Weekly Forgiveness Shield',
      milestoneTitle: 'Sunset Drive on Ocean Blvd',
      milestoneDesc: 'Unlocked flaming Vice aura, golden map blips & Forgiveness Shield.',
      color: '#ff6b35',
      min: 80,
      max: 100,
    },
  ],
  corporate: [
    {
      tier: 1,
      name: 'Street Thug',
      vibe: 'Just another hired gun on probation. Keep your head down and hit your quotas.',
      quote: '"Do not make me regret hiring you."',
      color: '#9d8fb8',
      min: 0,
      max: 24,
    },
    {
      tier: 2,
      name: 'Made Associate',
      vibe: 'Proven you can deliver under pressure. Trusted with real contracts and key accounts.',
      quote: '"Clean execution. Keep this pace up."',
      color: '#00f0ff',
      min: 25,
      max: 49,
    },
    {
      tier: 3,
      name: 'Underboss',
      vibe: 'Running the floor. Your word carries serious weight in every boardroom.',
      quote: '"You run this operation better than half the execs."',
      perk: '+25% Respect Multiplier',
      milestoneTitle: 'Executive Keycard Access',
      milestoneDesc: 'Unlocked neon dossier frame & high-roller briefing lines.',
      color: '#ffb830',
      min: 50,
      max: 79,
    },
    {
      tier: 4,
      name: 'Kingpin',
      vibe: 'Untouchable. You practically own the skyline and call every major play.',
      quote: '"The skyline is yours. Name your terms."',
      perk: '+50% Respect + Weekly Forgiveness Shield',
      milestoneTitle: 'Penthouse Corner Office',
      milestoneDesc: 'Unlocked golden crown aura & executive Forgiveness Shield.',
      color: '#f5c542',
      min: 80,
      max: 100,
    },
  ],
  crew: [
    {
      tier: 1,
      name: 'Stray Contact',
      vibe: 'Just a name in your burner phone. Barely past small talk.',
      quote: '"Alright, I owe you a small one."',
      color: '#9d8fb8',
      min: 0,
      max: 24,
    },
    {
      tier: 2,
      name: 'Backup',
      vibe: 'Reliable when you need a ride, a favor, or a second pair of hands.',
      quote: '"Appreciate it — call me when you need wheels."',
      color: '#00f0ff',
      min: 25,
      max: 49,
    },
    {
      tier: 3,
      name: 'Inner Circle',
      vibe: 'Invited to the safehouse. Always has your back when things heat up.',
      quote: '"Legend. Drinks are on me tonight."',
      perk: '+25% Respect Multiplier',
      milestoneTitle: 'Safehouse Spare Key',
      milestoneDesc: 'Unlocked cyan aura & inner-circle banter.',
      color: '#ffb830',
      min: 50,
      max: 79,
    },
    {
      tier: 4,
      name: 'Day One',
      vibe: 'Ride or die. No questions asked, anytime across Leonida.',
      quote: '"Say the word and I am already in the car."',
      perk: '+50% Respect + Weekly Forgiveness Shield',
      milestoneTitle: 'Midnight Garage Pact',
      milestoneDesc: 'Unlocked flaming Day One aura & Forgiveness Shield.',
      color: '#ff2e93',
      min: 80,
      max: 100,
    },
  ],
  family: [
    {
      tier: 1,
      name: 'Ghosting Calls',
      vibe: 'Missed voicemails piling up. You definitely owe them a call back.',
      quote: '"Oh, so you DO remember our number!"',
      color: '#9d8fb8',
      min: 0,
      max: 24,
    },
    {
      tier: 2,
      name: 'Sunday Dinner',
      vibe: 'Checking in regularly and keeping the peace at the family table.',
      quote: '"That was really thoughtful of you."',
      color: '#ff6b35',
      min: 25,
      max: 49,
    },
    {
      tier: 3,
      name: 'Golden Child',
      vibe: 'Always reliable. The first one everyone brags about.',
      quote: '"I was just telling everyone how dependable you are."',
      perk: '+25% Respect Multiplier',
      milestoneTitle: 'Head of the Table',
      milestoneDesc: 'Unlocked warm amber aura & proud family lines.',
      color: '#ffb830',
      min: 50,
      max: 79,
    },
    {
      tier: 4,
      name: 'Family Legend',
      vibe: 'Unbreakable bond. The pride and anchor of the whole bloodline.',
      quote: '"We are endlessly proud of who you are."',
      perk: '+50% Respect + Weekly Forgiveness Shield',
      milestoneTitle: 'Vice Terrace Reunion',
      milestoneDesc: 'Unlocked golden family aura & Forgiveness Shield.',
      color: '#f5c542',
      min: 80,
      max: 100,
    },
  ],
  self: [
    {
      tier: 1,
      name: 'Wasted Potential',
      vibe: 'Snoozing alarms and putting off the real moves. Time to wake up.',
      quote: '"Finally getting off the couch."',
      color: '#9d8fb8',
      min: 0,
      max: 24,
    },
    {
      tier: 2,
      name: 'Locked In',
      vibe: 'Building real momentum. Showing up even when the grind gets tough.',
      quote: '"Momentum is real. Do not break the chain."',
      color: '#00f0ff',
      min: 25,
      max: 49,
    },
    {
      tier: 3,
      name: 'Main Character',
      vibe: 'Operating at peak form. Every day feels like a Leonida highlight reel.',
      quote: '"This is the version of you they warned them about."',
      perk: '+25% Respect Multiplier',
      milestoneTitle: 'Ocean Drive Flow State',
      milestoneDesc: 'Unlocked neon aura & peak-form self banter.',
      color: '#a855f7',
      min: 50,
      max: 79,
    },
    {
      tier: 4,
      name: 'Vice Legend',
      vibe: 'Unstoppable. Living the Vice City dream completely on your own terms.',
      quote: '"Built different. The whole city is your playground."',
      perk: '+50% Respect + Weekly Forgiveness Shield',
      milestoneTitle: 'Leonida Legend Status',
      milestoneDesc: 'Unlocked flaming aura & weekly Forgiveness Shield.',
      color: '#ff2e93',
      min: 80,
      max: 100,
    },
  ],
};

export interface AvatarPreset {
  id: string;
  label: string;
  roleHint: string;
  url: string;
  defaultBackdrop: AvatarBackdrop;
  defaultColor: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'vice-queen',
    label: 'Vice Queen',
    roleHint: 'Partner / Protagonist',
    url: '/avatars/vice-queen.jpg',
    defaultBackdrop: 'vice-sunset',
    defaultColor: '#ff2e93',
  },
  {
    id: 'vice-driver',
    label: 'Getaway Driver',
    roleHint: 'Wheelman / Protagonist',
    url: '/avatars/vice-driver.jpg',
    defaultBackdrop: 'palm-highway',
    defaultColor: '#ff6b35',
  },
  {
    id: 'kingpin-exec',
    label: 'Penthouse Kingpin',
    roleHint: 'Corporate / Boss',
    url: '/avatars/kingpin-exec.jpg',
    defaultBackdrop: 'penthouse-gold',
    defaultColor: '#ffb830',
  },
  {
    id: 'cyber-hustler',
    label: 'Neon Operator',
    roleHint: 'Tech / Hustler',
    url: '/avatars/cyber-hustler.jpg',
    defaultBackdrop: 'downtown-neon',
    defaultColor: '#00f0ff',
  },
  {
    id: 'beach-runner',
    label: 'Ocean Drive Runner',
    roleHint: 'Self / Wellness',
    url: '/avatars/beach-runner.jpg',
    defaultBackdrop: 'vice-sunset',
    defaultColor: '#a855f7',
  },
  {
    id: 'safehouse-mentor',
    label: 'Safehouse Mentor',
    roleHint: 'Family / Advisor',
    url: '/avatars/safehouse-mentor.jpg',
    defaultBackdrop: 'palm-highway',
    defaultColor: '#f5c542',
  },
  {
    id: 'street-enforcer',
    label: 'Street Enforcer',
    roleHint: 'Crew / Backup',
    url: '/avatars/street-enforcer.jpg',
    defaultBackdrop: 'safehouse-noir',
    defaultColor: '#ff2a55',
  },
  {
    id: 'penthouse-vip',
    label: 'Marina VIP',
    roleHint: 'High Roller / Partner',
    url: '/avatars/penthouse-vip.jpg',
    defaultBackdrop: 'penthouse-gold',
    defaultColor: '#ff2e93',
  },
];

export const AVATAR_BACKDROPS: {
  id: AvatarBackdrop;
  label: string;
  gradient: string;
}[] = [
  {
    id: 'vice-sunset',
    label: 'Vice Beach Sunset',
    gradient: 'linear-gradient(135deg, #2a0845 0%, #ff2e93 52%, #ff8c42 100%)',
  },
  {
    id: 'downtown-neon',
    label: 'Downtown Neon',
    gradient: 'linear-gradient(135deg, #09051a 0%, #3b0764 48%, #00f0ff 100%)',
  },
  {
    id: 'penthouse-gold',
    label: 'Penthouse Gold',
    gradient: 'linear-gradient(135deg, #1a0f0a 0%, #7c2d12 48%, #f5c542 100%)',
  },
  {
    id: 'palm-highway',
    label: 'Palm Highway',
    gradient: 'linear-gradient(135deg, #0f172a 0%, #c026d3 50%, #fb923c 100%)',
  },
  {
    id: 'safehouse-noir',
    label: 'Safehouse Noir',
    gradient: 'linear-gradient(135deg, #090512 0%, #311042 55%, #ff2a55 100%)',
  },
];

export function clampTrust(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getRelationshipPhase(
  category: RelationCategory,
  trust: number
): RelationshipPhase {
  const phases = RELATION_PHASES[category] || RELATION_PHASES.crew;
  const clamped = clampTrust(trust);
  for (let i = phases.length - 1; i >= 0; i--) {
    if (clamped >= phases[i].min) {
      return phases[i];
    }
  }
  return phases[0];
}

export function didPhaseUp(
  category: RelationCategory,
  oldTrust: number,
  newTrust: number
): boolean {
  return (
    getRelationshipPhase(category, newTrust).tier >
    getRelationshipPhase(category, oldTrust).tier
  );
}

export function didPhaseDown(
  category: RelationCategory,
  oldTrust: number,
  newTrust: number
): boolean {
  return (
    getRelationshipPhase(category, newTrust).tier <
    getRelationshipPhase(category, oldTrust).tier
  );
}

/**
 * Crew Buff Respect Multiplier unlocked at Phase 3 (1.25x) and Phase 4 (1.5x).
 */
export function getPhaseRespectMultiplier(tier: PhaseTier): number {
  if (tier === 4) return 1.5;
  if (tier === 3) return 1.25;
  return 1.0;
}

/**
 * Slower trust scaling at higher phases so 4/4 takes meaningful consistency.
 */
export function calculateTrustGain(
  baseRespect: number,
  currentTier: PhaseTier
): number {
  const pacingByTier: Record<PhaseTier, number> = {
    1: 0.55,
    2: 0.42,
    3: 0.3,
    4: 0.22,
  };
  return Math.max(3, Math.round(baseRespect * pacingByTier[currentTier]));
}

export function getCategoryMeta(category: RelationCategory): CategoryMeta {
  return (
    RELATION_CATEGORIES.find((c) => c.id === category) || RELATION_CATEGORIES[2]
  );
}

export function getPlayerRank(totalRespect: number): {
  title: string;
  color: string;
  nextThreshold: number | null;
} {
  if (totalRespect >= 1000) {
    return { title: 'UNTOUCHABLE LEGEND', color: '#f5c542', nextThreshold: null };
  }
  if (totalRespect >= 500) {
    return { title: 'LEONIDA ICON', color: '#ff2e93', nextThreshold: 1000 };
  }
  if (totalRespect >= 250) {
    return { title: 'VICE OPERATOR', color: '#ffb830', nextThreshold: 500 };
  }
  if (totalRespect >= 100) {
    return { title: 'STREET RUNNER', color: '#00f0ff', nextThreshold: 250 };
  }
  return { title: 'SMALL-TIME', color: '#9d8fb8', nextThreshold: 100 };
}

export function getTrustRank(trust: number) {
  const phase = getRelationshipPhase('crew', trust);
  return { label: phase.name.toUpperCase(), color: phase.color, min: phase.min, max: phase.max };
}

export function priorityToWantedStars(priority: PriorityLevel): number {
  return 5 - priority;
}

export function calculateRespectGain(
  priority: PriorityLevel,
  subtaskCount: number,
  hasLocation: boolean,
  phaseTier: PhaseTier = 1
): number {
  const baseByPriority: Record<PriorityLevel, number> = {
    1: 25,
    2: 18,
    3: 12,
    4: 8,
  };
  const subtaskBonus = Math.min(subtaskCount * 2, 10);
  const locationBonus = hasLocation ? 5 : 0;
  const raw = baseByPriority[priority] + subtaskBonus + locationBonus;
  return Math.round(raw * getPhaseRespectMultiplier(phaseTier));
}

export function formatAppreciationMessage(contactName: string, customText?: string): string {
  if (customText && customText.trim().length > 0) {
    return customText.trim();
  }
  return `${contactName} will appreciate this.`;
}

export function formatNegativeKarmaMessage(contactName: string): string {
  return `${contactName} will remember that.`;
}
