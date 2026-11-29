import { addDays, startOfMonth, startOfWeek } from 'date-fns';

import { fromDayKey, toDayKey } from '@/lib/days';

/** The six Monday-first weeks (42 day keys) that show the month of `day`, with spill-over days. */
export function monthGrid(day: string): string[][] {
  const first = startOfWeek(startOfMonth(fromDayKey(day)), { weekStartsOn: 1 });
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => toDayKey(addDays(first, week * 7 + weekday))),
  );
}
