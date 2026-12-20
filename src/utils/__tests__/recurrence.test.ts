import { describe, expect, it } from 'vitest';
import { computeNextRecurrenceDate, computeStreaks } from '../recurrence';

describe('recurrence & streak utilities', () => {
  it('advances daily, weekly, and monthly dates properly', () => {
    expect(computeNextRecurrenceDate('daily', '2026-12-20', '2026-12-20')).toBe(
      '2026-12-21'
    );
    expect(computeNextRecurrenceDate('weekly', '2026-12-20', '2026-12-20')).toBe(
      '2026-12-27'
    );
    expect(computeNextRecurrenceDate('monthly', '2026-12-20', '2026-12-20')).toBe(
      '2027-01-20'
    );
    expect(computeNextRecurrenceDate('none', '2026-12-20', '2026-12-20')).toBeUndefined();
  });

  it('skips weekends for weekdays recurrence', () => {
    // 2026-12-18 is Friday -> next weekday is Monday 2026-12-21
    expect(computeNextRecurrenceDate('weekdays', '2026-12-18', '2026-12-18')).toBe(
      '2026-12-21'
    );
  });

  it('computes current and best consecutive-day streaks', () => {
    const res = computeStreaks(
      ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-19', '2026-12-20'],
      '2026-12-20'
    );
    expect(res.currentStreak).toBe(2);
    expect(res.bestStreak).toBe(4);
  });
});
