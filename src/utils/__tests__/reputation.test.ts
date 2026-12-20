import { describe, expect, it } from 'vitest';
import {
  calculateRespectGain,
  clampTrust,
  didPhaseUp,
  formatAppreciationMessage,
  getPlayerRank,
  getRelationshipPhase,
  priorityToWantedStars,
} from '../reputation';

describe('reputation & 4-phase relationship utilities', () => {
  it('maps Romantic category to the exact 4 GTA 6 phases', () => {
    expect(getRelationshipPhase('romantic', 0).name).toBe('Running on Empty');
    expect(getRelationshipPhase('romantic', 24).tier).toBe(1);
    expect(getRelationshipPhase('romantic', 25).name).toBe('Partners in Crime');
    expect(getRelationshipPhase('romantic', 49).tier).toBe(2);
    expect(getRelationshipPhase('romantic', 50).name).toBe('Crazy in Love');
    expect(getRelationshipPhase('romantic', 79).tier).toBe(3);
    expect(getRelationshipPhase('romantic', 80).name).toBe('Hot Together');
    expect(getRelationshipPhase('romantic', 100).tier).toBe(4);
  });

  it('maps Corporate category from Street Thug to Kingpin', () => {
    expect(getRelationshipPhase('corporate', 10).name).toBe('Street Thug');
    expect(getRelationshipPhase('corporate', 30).name).toBe('Made Associate');
    expect(getRelationshipPhase('corporate', 60).name).toBe('Underboss');
    expect(getRelationshipPhase('corporate', 90).name).toBe('Kingpin');
  });

  it('maps Crew, Family, and Self categories across all 4 phases', () => {
    expect(getRelationshipPhase('crew', 10).name).toBe('Stray Contact');
    expect(getRelationshipPhase('crew', 85).name).toBe('Day One');
    expect(getRelationshipPhase('family', 10).name).toBe('Ghosting Calls');
    expect(getRelationshipPhase('family', 85).name).toBe('Family Legend');
    expect(getRelationshipPhase('self', 10).name).toBe('Wasted Potential');
    expect(getRelationshipPhase('self', 85).name).toBe('Vice Legend');
  });

  it('detects phase-up transitions accurately', () => {
    expect(didPhaseUp('romantic', 20, 24)).toBe(false);
    expect(didPhaseUp('romantic', 20, 26)).toBe(true);
    expect(didPhaseUp('corporate', 45, 52)).toBe(true);
    expect(didPhaseUp('corporate', 80, 95)).toBe(false);
  });

  it('computes player Leonida rank from total respect', () => {
    expect(getPlayerRank(0).title).toBe('SMALL-TIME');
    expect(getPlayerRank(145).title).toBe('STREET RUNNER');
    expect(getPlayerRank(300).title).toBe('VICE OPERATOR');
    expect(getPlayerRank(600).title).toBe('LEONIDA ICON');
    expect(getPlayerRank(1200).title).toBe('UNTOUCHABLE LEGEND');
  });

  it('clamps trust scores between 0 and 100', () => {
    expect(clampTrust(-10)).toBe(0);
    expect(clampTrust(120)).toBe(100);
    expect(clampTrust(42.6)).toBe(43);
  });

  it('converts Todoist priority to GTA Wanted Stars', () => {
    expect(priorityToWantedStars(1)).toBe(4);
    expect(priorityToWantedStars(2)).toBe(3);
    expect(priorityToWantedStars(3)).toBe(2);
    expect(priorityToWantedStars(4)).toBe(1);
  });

  it('calculates respect gain with subtask and location bonuses', () => {
    expect(calculateRespectGain(1, 0, false)).toBe(25);
    expect(calculateRespectGain(1, 3, true)).toBe(36);
    expect(calculateRespectGain(4, 10, false)).toBe(18);
  });

  it('formats appreciation messages with custom override support', () => {
    expect(formatAppreciationMessage('Lucia')).toBe('Lucia will appreciate this.');
    expect(formatAppreciationMessage('Lucia', 'Lucia owes you one.')).toBe(
      'Lucia owes you one.'
    );
  });
});
