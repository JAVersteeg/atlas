import { differenceInCalendarDays } from 'date-fns';

import { fromDayKey } from '@/lib/days';

/** How many todos are late, and how many are due on each of the coming `days` days, today first. */
export function todoHorizon(
  todos: readonly { due_date: string | null }[],
  today: string,
  days: number,
): { late: number; perDay: number[] } {
  const base = fromDayKey(today);
  const perDay = Array.from({ length: days }, () => 0);
  let late = 0;
  for (const { due_date: due } of todos) {
    if (!due) continue;
    const offset = differenceInCalendarDays(fromDayKey(due), base);
    if (offset < 0) late += 1;
    else if (offset < days) perDay[offset]! += 1;
  }
  return { late, perDay };
}
