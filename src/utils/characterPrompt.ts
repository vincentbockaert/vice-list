import type {
  CharacterChatMessage,
  Contact,
  PhaseTier,
  PlayerProfile,
  PriorityLevel,
  ProposedMission,
  RelationCategory,
  Task,
} from '../types/vice';
import { getRelationshipPhase } from './reputation';

export type ReactionEventType =
  | 'task_completed'
  | 'phase_up'
  | 'negative_karma'
  | 'phase_down'
  | 'check_in';

export interface StanceMeta {
  label: string;
  bodyLanguage: string;
  toneDirective: string;
  stageGapClass: string;
  stageMoodOverlay: string;
}

export const STANCE_BY_CATEGORY_PHASE: Record<
  RelationCategory,
  Record<PhaseTier, StanceMeta>
> = {
  romantic: {
    1: {
      label: 'COLD SHOULDER',
      bodyLanguage: 'Arms crossed, keeping distance across the room. Strictly business.',
      toneDirective:
        'Be curt, guarded, slightly distant, and strictly businesslike. No flirting or warmth yet.',
      stageGapClass: 'gap-20 sm:gap-32',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(15,10,28,0.88) 0%, rgba(56,42,82,0.72) 100%)',
    },
    2: {
      label: 'BACK-TO-BACK DUO',
      bodyLanguage: 'Shoulder-to-shoulder smirk. Playful sparks without crossing the line.',
      toneDirective:
        'Be friendly, witty, and playfully teasing like a sharp criminal duo. Light banter, hinting at chemistry.',
      stageGapClass: 'gap-10 sm:gap-16',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(18,10,34,0.76) 0%, rgba(168,50,121,0.52) 100%)',
    },
    3: {
      label: 'CLOSE & AFFECTIONATE',
      bodyLanguage: 'Leaning in close with a warm, smitten gaze and soft sunset glow.',
      toneDirective:
        'Be warm, affectionate, sweet-talking, and clearly smitten. Use tender compliments and subtle romantic flirting.',
      stageGapClass: 'gap-4 sm:gap-6',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(42,8,45,0.68) 0%, rgba(255,46,147,0.45) 100%)',
    },
    4: {
      label: 'INSEPARABLE • HOT TOGETHER',
      bodyLanguage: 'Pulled right up against you in a blazing Leonida sunset embrace.',
      toneDirective:
        'Be boldly flirty, sweet-talking, playfully suggestive, and madly devoted—like a passionate GTA 6 power couple who cannot keep their hands off each other.',
      stageGapClass: '-space-x-3',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(255,46,147,0.52) 0%, rgba(255,107,53,0.48) 55%, rgba(245,197,66,0.38) 100%)',
    },
  },
  corporate: {
    1: {
      label: 'ON PROBATION',
      bodyLanguage: 'Watching from behind a glass desk with arms folded and skeptical eyes.',
      toneDirective:
        'Be demanding, terse, and skeptical like a ruthless boss testing a rookie street thug.',
      stageGapClass: 'gap-20 sm:gap-32',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(12,10,22,0.88) 0%, rgba(45,42,60,0.75) 100%)',
    },
    2: {
      label: 'RESPECTED OPERATOR',
      bodyLanguage: 'Nods approvingly across the boardroom table. Business is humming.',
      toneDirective:
        'Be crisp, professional, and approving—acknowledging solid execution and growing trust.',
      stageGapClass: 'gap-10 sm:gap-16',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(10,18,32,0.78) 0%, rgba(0,180,216,0.36) 100%)',
    },
    3: {
      label: 'TRUSTED UNDERBOSS',
      bodyLanguage: 'Standing beside you overlooking the Miami skyline, sharing the real playbook.',
      toneDirective:
        'Speak as an inner-circle mentor to a trusted underboss—high praise, strategic respect, big-league energy.',
      stageGapClass: 'gap-4 sm:gap-6',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(28,16,10,0.72) 0%, rgba(255,184,48,0.42) 100%)',
    },
    4: {
      label: 'CO-KINGPINS',
      bodyLanguage: 'Ruling the penthouse terrace together like untouchable Vice City royalty.',
      toneDirective:
        'Speak with total reverence and empire-building camaraderie—treating the player as an equal Kingpin who owns the skyline.',
      stageGapClass: '-space-x-2',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(124,45,18,0.62) 0%, rgba(245,197,66,0.46) 100%)',
    },
  },
  crew: {
    1: {
      label: "ARM'S LENGTH",
      bodyLanguage: 'Casual nod from across the parking lot. Still sizing you up.',
      toneDirective: 'Be brief, guarded, and low-key like a new acquaintance.',
      stageGapClass: 'gap-20 sm:gap-32',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(12,10,24,0.86) 0%, rgba(48,40,72,0.7) 100%)',
    },
    2: {
      label: 'WATCHING YOUR SIX',
      bodyLanguage: 'Leaning on the hood with keys ready—solid backup when it matters.',
      toneDirective: 'Be friendly, chill, and appreciative like a dependable teammate.',
      stageGapClass: 'gap-10 sm:gap-16',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(10,20,36,0.75) 0%, rgba(0,240,255,0.35) 100%)',
    },
    3: {
      label: 'SAFEHOUSE REGULAR',
      bodyLanguage: 'Fist bumps and late-night neon laughs—part of the inner circle.',
      toneDirective:
        'Be hype, warm, and loyal like a close best friend celebrating wins together.',
      stageGapClass: 'gap-4 sm:gap-6',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(28,12,48,0.72) 0%, rgba(255,107,53,0.42) 100%)',
    },
    4: {
      label: 'RIDE OR DIE',
      bodyLanguage: 'Unbreakable day-one loyalty—engines revving under Vice City neon.',
      toneDirective:
        'Be fiercely loyal, hilarious, and ride-or-die—treating the player like family for life.',
      stageGapClass: '-space-x-2',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(255,46,147,0.48) 0%, rgba(0,240,255,0.4) 100%)',
    },
  },
  family: {
    1: {
      label: 'MISSED CALLS',
      bodyLanguage: 'Waiting by the phone with a raised eyebrow and unread texts.',
      toneDirective:
        'Be lightly guilt-tripping and dry—glad they showed up, but reminding them they have been scarce.',
      stageGapClass: 'gap-20 sm:gap-32',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(14,10,24,0.86) 0%, rgba(62,48,74,0.7) 100%)',
    },
    2: {
      label: 'WARM CHECK-INS',
      bodyLanguage: 'Smiling over Sunday coffee on the breezy terrace.',
      toneDirective: 'Be warm, supportive, and genuinely thankful.',
      stageGapClass: 'gap-10 sm:gap-16',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(32,16,18,0.75) 0%, rgba(255,107,53,0.4) 100%)',
    },
    3: {
      label: 'PRIDE OF THE HOUSE',
      bodyLanguage: 'Beaming with pride—you are the reliable one everyone brags about.',
      toneDirective: 'Be deeply proud, affectionate, and celebratory.',
      stageGapClass: 'gap-4 sm:gap-6',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(40,20,12,0.7) 0%, rgba(255,184,48,0.45) 100%)',
    },
    4: {
      label: 'UNBREAKABLE BOND',
      bodyLanguage: 'Radiant golden-hour embrace—heart and anchor of the whole family.',
      toneDirective: 'Be overflowing with love, gratitude, and heartfelt pride.',
      stageGapClass: '-space-x-2',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(255,107,53,0.5) 0%, rgba(245,197,66,0.45) 100%)',
    },
  },
  self: {
    1: {
      label: 'DODGING THE MIRROR',
      bodyLanguage: 'Tired stare in the neon bathroom mirror. Ready to stop stalling.',
      toneDirective: 'Be bluntly honest and tough-love—pushing yourself to wake up.',
      stageGapClass: 'gap-20 sm:gap-32',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(12,8,24,0.88) 0%, rgba(56,38,82,0.72) 100%)',
    },
    2: {
      label: 'EYES ON THE PRIZE',
      bodyLanguage: 'Laced up and locked in—real momentum is kicking in.',
      toneDirective: 'Be focused, disciplined, and motivating.',
      stageGapClass: 'gap-10 sm:gap-16',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(12,14,36,0.75) 0%, rgba(0,240,255,0.38) 100%)',
    },
    3: {
      label: 'MAIN CHARACTER ENERGY',
      bodyLanguage: 'Cruising Ocean Drive in peak flow state.',
      toneDirective: 'Be hyped, confident, and energized—celebrating main-character discipline.',
      stageGapClass: 'gap-4 sm:gap-6',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(36,12,68,0.72) 0%, rgba(168,85,247,0.48) 100%)',
    },
    4: {
      label: 'LEONIDA LEGEND',
      bodyLanguage: 'Unstoppable golden aura—living entirely on your own terms.',
      toneDirective: 'Be iconic, triumphant, and electric—like a Vice City legend at the summit.',
      stageGapClass: '-space-x-2',
      stageMoodOverlay:
        'linear-gradient(135deg, rgba(168,85,247,0.5) 0%, rgba(255,46,147,0.46) 55%, rgba(255,184,48,0.4) 100%)',
    },
  },
};

export function getCharacterStance(
  category: RelationCategory,
  tier: PhaseTier
): StanceMeta {
  return (
    STANCE_BY_CATEGORY_PHASE[category]?.[tier] ||
    STANCE_BY_CATEGORY_PHASE.crew[tier]
  );
}

export interface CharacterPromptInput {
  contact: Contact;
  player: PlayerProfile;
  eventType: ReactionEventType;
  taskTitle?: string;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

const FEW_SHOT_BY_CATEGORY_PHASE: Record<
  RelationCategory,
  Record<PhaseTier, { user: string; assistant: string }>
> = {
  romantic: {
    1: {
      user: 'I finished picking up the groceries.',
      assistant: 'Good. Leave them on the counter, we can talk later.',
    },
    2: {
      user: 'I finished picking up the groceries.',
      assistant: 'Look at you actually remembering everything. Maybe we do make a solid team.',
    },
    3: {
      user: 'I finished picking up the groceries.',
      assistant: 'You really are the sweetest—come here so I can thank you properly.',
    },
    4: {
      user: 'I finished picking up the groceries.',
      assistant: 'Spoiling me again, baby? Drop those bags and come get your reward.',
    },
  },
  corporate: {
    1: {
      user: 'I finished the client deck.',
      assistant: 'About time. Let us hope the numbers actually hold up.',
    },
    2: {
      user: 'I finished the client deck.',
      assistant: 'Clean work. Keep delivering like this and we will talk bigger deals.',
    },
    3: {
      user: 'I finished the client deck.',
      assistant: 'Flawless execution as always. You are running circles around the rest of the floor.',
    },
    4: {
      user: 'I finished the client deck.',
      assistant: 'Pure mastery. The whole skyline belongs to us now.',
    },
  },
  crew: {
    1: {
      user: 'I dropped off the gear.',
      assistant: 'Cool, appreciate it. Catch you around.',
    },
    2: {
      user: 'I dropped off the gear.',
      assistant: 'Solid move, knew I could count on you.',
    },
    3: {
      user: 'I dropped off the gear.',
      assistant: 'Absolute legend! First round is on me tonight.',
    },
    4: {
      user: 'I dropped off the gear.',
      assistant: 'Day-one energy forever—you never miss, ride or die!',
    },
  },
  family: {
    1: {
      user: 'I handled the errand.',
      assistant: 'Thank you—nice to finally hear from you.',
    },
    2: {
      user: 'I handled the errand.',
      assistant: 'That was really thoughtful of you, thank you so much.',
    },
    3: {
      user: 'I handled the errand.',
      assistant: 'You are always so dependable, I am so proud of you.',
    },
    4: {
      user: 'I handled the errand.',
      assistant: 'You have the biggest heart in this family—we love you endlessly.',
    },
  },
  self: {
    1: {
      user: 'I finished my workout.',
      assistant: 'Finally showed up. Now do it again tomorrow.',
    },
    2: {
      user: 'I finished my workout.',
      assistant: 'Locked in. That is how real momentum starts.',
    },
    3: {
      user: 'I finished my workout.',
      assistant: 'Main character energy—you are operating on another level.',
    },
    4: {
      user: 'I finished my workout.',
      assistant: 'Unstoppable. You are literally living the dream you built.',
    },
  },
};

export function buildCharacterMessages(
  input: CharacterPromptInput
): ChatMessage[] {
  const { contact, player, eventType, taskTitle } = input;
  const cat = contact.category || 'crew';
  const phase = getRelationshipPhase(cat, contact.trust);
  const stance = getCharacterStance(cat, phase.tier);
  const example = FEW_SHOT_BY_CATEGORY_PHASE[cat][phase.tier];

  // Avoid "Player One" triggering video-game interview hallucinations on small LLMs
  const playerName =
    player.name.trim().toLowerCase() === 'player one' ? 'me' : player.name.trim();

  const bio =
    contact.personalityPrompt?.trim() ||
    `${contact.name} (${contact.role}) with bold, charismatic energy.`;

  const systemContent = [
    `Roleplay as ${contact.name} (${contact.role}).`,
    `Character description: ${bio}`,
    `Current relationship phase: ${phase.tier}/4 (${phase.name}).`,
    `Style: ${stance.toneDirective}`,
    'Speak directly in first person ("I", "you"). Reply with ONLY 1 or 2 short spoken sentences. Never break character, never mention games or players.',
  ].join('\n');

  let userContent: string;
  if (eventType === 'phase_up') {
    userContent = `I just completed "${taskTitle || 'our task'}" for you and we just reached ${phase.name}!`;
  } else if (eventType === 'negative_karma') {
    userContent = `I dropped "${taskTitle || 'that task'}" I was supposed to do for you.`;
  } else if (eventType === 'phase_down') {
    userContent = `I messed up "${taskTitle || 'that task'}" and our bond dropped to ${phase.name}.`;
  } else if (eventType === 'check_in') {
    userContent =
      playerName === 'me'
        ? `Hey ${contact.name}, just checking in with you.`
        : `Hey ${contact.name}, it's ${playerName} checking in with you.`;
  } else {
    userContent = `I just finished "${taskTitle || 'that task'}" for you.`;
  }

  return [
    { role: 'system', content: systemContent },
    { role: 'user', content: example.user },
    { role: 'assistant', content: example.assistant },
    { role: 'user', content: userContent },
  ];
}

export function getInstantFallbackDialogue(
  input: CharacterPromptInput
): string {
  const { contact, eventType, taskTitle } = input;
  const cat = contact.category || 'crew';
  const phase = getRelationshipPhase(cat, contact.trust);

  if (eventType === 'negative_karma' || eventType === 'phase_down') {
    if (cat === 'romantic') {
      return phase.tier >= 3
        ? `"Seriously? You bailed on ${taskTitle || 'that'}? Don't make me regret trusting you."`
        : `"Figures. I'll remember you dropped ${taskTitle || 'that'}."`;
    }
    if (cat === 'corporate') {
      return `"Unacceptable. Dropping ${taskTitle || 'that'} is how people lose their seat."`;
    }
    return `"Not cool dropping ${taskTitle || 'that'}. I'll remember this."`;
  }

  if (cat === 'romantic' && phase.tier === 4) {
    return taskTitle
      ? `"You handled ${taskTitle} just for me? Come over here—tonight is all yours, baby."`
      : `"You always know how to turn up the heat. Nobody else in Leonida even comes close."`;
  }
  if (cat === 'romantic' && phase.tier === 3) {
    return taskTitle
      ? `"Taking care of ${taskTitle} for me? Keep spoiling me like this and I'm never letting go."`
      : phase.quote;
  }

  return phase.quote;
}

/**
 * Extracts an optional inline `[MISSION: <title> | <priority 1-4>]` tag from an LLM reply.
 */
export function parseProposedMission(rawText: string): {
  content: string;
  proposedMission?: ProposedMission;
} {
  const regex = /\[MISSION:\s*([^|\]]+?)(?:\s*\|\s*([1-4]))?\s*\]/i;
  const match = rawText.match(regex);
  if (!match) {
    return { content: rawText.replace(/^["'\s]+|["'\s]+$/g, '').trim() };
  }

  const title = match[1].trim().replace(/^["']+|["']+$/g, '');
  const rawPriority = match[2] ? Number(match[2]) : 2;
  const priority = (
    rawPriority >= 1 && rawPriority <= 4 ? rawPriority : 2
  ) as PriorityLevel;

  const cleanedContent = rawText
    .replace(regex, '')
    .replace(/^["'\s]+|["'\s]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!title) {
    return { content: cleanedContent };
  }

  return {
    content: cleanedContent || `Got a move for you: ${title}.`,
    proposedMission: { title, priority },
  };
}

export interface CharacterChatPromptInput {
  contact: Contact;
  player: PlayerProfile;
  history: CharacterChatMessage[];
  userMessage: string;
  activeTasks: Task[];
  askForMission?: boolean;
}

export function shouldEncourageMissionProposal(
  userMessage: string,
  askForMission?: boolean
): boolean {
  if (askForMission) return true;
  return /\b(mission|task|errand|favor|need anything|do for you|what should i do|give me something)\b/i.test(
    userMessage
  );
}

export function buildCharacterChatMessages(
  input: CharacterChatPromptInput
): ChatMessage[] {
  const { contact, player, history, userMessage, activeTasks, askForMission } =
    input;
  const cat = contact.category || 'crew';
  const phase = getRelationshipPhase(cat, contact.trust);
  const stance = getCharacterStance(cat, phase.tier);
  const wantsMission = shouldEncourageMissionProposal(
    userMessage,
    askForMission
  );

  const bio =
    contact.personalityPrompt?.trim() ||
    `${contact.name} (${contact.role}) with bold, charismatic energy.`;

  const activeSummary =
    activeTasks.length > 0
      ? `Active tasks they owe you: ${activeTasks
          .slice(0, 3)
          .map((t) => `"${t.title}"`)
          .join(', ')}.`
      : 'They currently have no active tasks for you.';

  const playerLine =
    player.name.trim().toLowerCase() === 'player one'
      ? ''
      : `The person you are talking to is named ${player.name.trim()}.`;

  const missionRule = wantsMission
    ? 'The user is asking for a task/mission. Reply in character (1-2 short sentences), then on a new line propose ONE concrete real-life task using EXACTLY this tag: [MISSION: Short actionable task title | 2]'
    : 'Reply in character in 1-2 short spoken sentences. If it fits naturally to ask them to do a real-life task, you MAY optionally add [MISSION: Short task title | 2] at the end.';

  const systemContent = [
    `Roleplay as ${contact.name} (${contact.role}). ${playerLine}`.trim(),
    `Character bio: ${bio}`,
    `Relationship phase: ${phase.tier}/4 (${phase.name}, ${contact.trust}% trust).`,
    `Style: ${stance.toneDirective}`,
    activeSummary,
    missionRule,
    'Speak directly in first person ("I", "you"). Never break character, never mention games or players.',
  ].join('\n');

  const messages: ChatMessage[] = [{ role: 'system', content: systemContent }];

  // Anchor with a tight 1-turn example matching the exact category & phase
  const example = FEW_SHOT_BY_CATEGORY_PHASE[cat][phase.tier];
  if (wantsMission) {
    const sampleProposal = getFallbackMissionProposal(cat, phase.tier);
    messages.push({ role: 'user', content: 'Got a mission for me?' });
    messages.push({
      role: 'assistant',
      content: `${example.assistant}\n[MISSION: ${sampleProposal.title} | ${sampleProposal.priority}]`,
    });
  } else {
    messages.push({ role: 'user', content: example.user });
    messages.push({ role: 'assistant', content: example.assistant });
  }

  // Append last 6 turns of actual session history
  const recent = history.slice(-6);
  for (const m of recent) {
    messages.push({ role: m.role, content: m.content });
  }

  messages.push({ role: 'user', content: userMessage });
  return messages;
}

const FALLBACK_MISSIONS: Record<RelationCategory, ProposedMission[]> = {
  romantic: [
    { title: 'Plan a surprise sunset date night', priority: 2 },
    { title: 'Pick up iced espresso & favorite snacks', priority: 3 },
    { title: 'Book a twilight dinner table for two', priority: 2 },
    { title: 'Take a phone-free evening walk together', priority: 3 },
  ],
  corporate: [
    { title: 'Clear inbox & reply to top 3 VIP threads', priority: 1 },
    { title: 'Outline next week key deliverables', priority: 2 },
    { title: 'Review budget metrics & status deck', priority: 2 },
    { title: 'Prep agenda for tomorrow leadership sync', priority: 1 },
  ],
  crew: [
    { title: 'Text the crew to lock in weekend plans', priority: 3 },
    { title: 'Clean out the car & check tire pressure', priority: 3 },
    { title: 'Grab coffee & catch up with the squad', priority: 3 },
    { title: 'Return borrowed gear before the weekend', priority: 2 },
  ],
  family: [
    { title: 'Call family for a 15-minute catch-up', priority: 2 },
    { title: 'Send photos from this week to the family chat', priority: 4 },
    { title: 'Pick up groceries & plan Sunday dinner', priority: 2 },
    { title: 'Check in on upcoming family birthday gift', priority: 3 },
  ],
  self: [
    { title: 'Do a 30-minute focus sprint with phone away', priority: 1 },
    { title: 'Hit a 20-minute workout or sunset walk', priority: 2 },
    { title: 'Tidy desk & reset workspace for tomorrow', priority: 3 },
    { title: 'Review savings & monthly goals for 10 mins', priority: 2 },
  ],
};

function getFallbackMissionProposal(
  cat: RelationCategory,
  tier: PhaseTier
): ProposedMission {
  const pool = FALLBACK_MISSIONS[cat] || FALLBACK_MISSIONS.crew;
  return pool[(tier - 1) % pool.length];
}

export function getFallbackChatReply(input: CharacterChatPromptInput): {
  content: string;
  proposedMission?: ProposedMission;
} {
  const { contact, userMessage, askForMission } = input;
  const cat = contact.category || 'crew';
  const phase = getRelationshipPhase(cat, contact.trust);
  const wantsMission = shouldEncourageMissionProposal(
    userMessage,
    askForMission
  );

  if (wantsMission) {
    const pool = FALLBACK_MISSIONS[cat] || FALLBACK_MISSIONS.crew;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (cat === 'romantic' && phase.tier >= 3) {
      return {
        content:
          phase.tier === 4
            ? `Handle this one for me and tonight's Ocean Drive sunset run is all ours.`
            : `Take care of this for me—you always know how to come through in Leonida.`,
        proposedMission: picked,
      };
    }
    if (cat === 'corporate') {
      return {
        content:
          phase.tier >= 3
            ? `Big-league play on the board—knock this out and we own the quarter.`
            : `Prove you can handle this cleanly and we'll talk about moving you up.`,
        proposedMission: picked,
      };
    }
    return {
      content: `Got a fresh run lined up for you. Lock it in if you're ready.`,
      proposedMission: picked,
    };
  }

  return {
    content: phase.quote.replace(/^"+|"+$/g, ''),
  };
}
