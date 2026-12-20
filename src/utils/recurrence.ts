import type { RecurrencePattern } from '../types/vice';

export const RECURRENCE_OPTIONS: {
  id: RecurrencePattern;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'none', label: 'One-Time Mission', shortLabel: '' },
  { id: 'daily', label: 'Daily Grind', shortLabel: 'DAILY' },
  { id: 'weekdays', label: 'Weekdays (Mon–Fri)', shortLabel: 'WEEKDAYS' },
  { id: 'weekly', label: 'Weekly Run', shortLabel: 'WEEKLY' },
  { id: 'monthly', label: 'Monthly Contract', shortLabel: 'MONTHLY' },
];

export function formatLocalDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/**
 * Computes the next YYYY-MM-DD occurrence for a recurring task.
 * Advances from max(dueDate, today) so overdue recurring tasks jump cleanly forward.
 */
export function computeNextRecurrenceDate(
  pattern: RecurrencePattern,
  currentDueDate?: string,
  todayISO: string = formatLocalDateISO(new Date())
): string | undefined {
  if (!pattern || pattern === 'none') return undefined;

  const baseISO =
    currentDueDate && currentDueDate > todayISO ? currentDueDate : todayISO;
  const date = parseLocalDateISO(baseISO);

  if (pattern === 'daily') {
    date.setDate(date.getDate() + 1);
  } else if (pattern === 'weekdays') {
    do {
      date.setDate(date.getDate() + 1);
    } while (date.getDay() === 0 || date.getDay() === 6);
  } else if (pattern === 'weekly') {
    date.setDate(date.getDate() + 7);
  } else if (pattern === 'monthly') {
    date.setMonth(date.getMonth() + 1);
  }

  return formatLocalDateISO(date);
}

/**
 * Computes current and best consecutive-day completion streaks from YYYY-MM-DD dates.
 */
export function computeStreaks(
  completedDates: string[],
  todayISO: string = formatLocalDateISO(new Date())
): { currentStreak: number; bestStreak: number } {
  const uniqueSorted = Array.from(new Set(completedDates)).sort();
  if (uniqueSorted.length === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  // Best streak
  let best = 1;
  let run = 1;
  for (let i = 1; i < uniqueSorted.length; i++) {
    const prev = parseLocalDateISO(uniqueSorted[i - 1]);
    const curr = parseLocalDateISO(uniqueSorted[i]);
    const diffDays = Math.round(
      (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays === 1) {
      run += 1;
      if (run > best) best = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }

  // Current streak (counts backwards from today or yesterday)
  const dateSet = new Set(uniqueSorted);
  const cursor = parseLocalDateISO(todayISO);
  if (!dateSet.has(todayISO)) {
    cursor.setDate(cursor.getDate() - 1);
    if (!dateSet.has(formatLocalDateISO(cursor))) {
      return { currentStreak: 0, bestStreak: best };
    }
  }

  let current = 0;
  while (dateSet.has(formatLocalDateISO(cursor))) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { currentStreak: current, bestStreak: Math.max(best, current) };
}
