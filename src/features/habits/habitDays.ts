import { addDays, format } from 'date-fns';
import { nl } from 'date-fns/locale';

import { fromDayKey, toDayKey } from '@/lib/days';

export const HABIT_CELL_WIDTH = 44;
const NAME_MIN_WIDTH = 164;
/** Screen padding, both sides. */
const HORIZONTAL_CHROME = 32;
const MIN_DAYS = 3;
export const MAX_DAYS = 6;

export interface HabitDay {
  key: string;
  /** Two-letter Dutch weekday: ma, di, wo... */
  weekday: string;
  dayOfMonth: string;
  isToday: boolean;
}

/** How many day columns fit next to the habit name on a screen this wide. */
export function visibleDayCount(width: number): number {
  const fit = Math.floor((width - HORIZONTAL_CHROME - NAME_MIN_WIDTH) / HABIT_CELL_WIDTH);
  return Math.min(MAX_DAYS, Math.max(MIN_DAYS, fit));
}

/** The last `count` days starting at `today`, newest first, so today is the left-most column. */
export function recentDays(today: string, count: number): HabitDay[] {
  const end = fromDayKey(today);
  return Array.from({ length: count }, (_, index) => {
    const date = addDays(end, -index);
    const key = toDayKey(date);
    return {
      key,
      weekday: format(date, 'EEEEEE', { locale: nl }),
      dayOfMonth: format(date, 'd'),
      isToday: key === today,
    };
  });
}

/** One habit's check-ins by day: null is a plain check-in, a number a numeric habit's value. */
export type HabitCheckins = ReadonlyMap<string, number | null>;

/** A copy of `days` with `day` set to `value`, or removed when `value` is undefined. */
export function withDay(
  days: HabitCheckins | undefined,
  day: string,
  value: number | null | undefined,
): HabitCheckins {
  const next = new Map(days);
  if (value === undefined) next.delete(day);
  else next.set(day, value);
  return next;
}

/** A value as shown in a cell or field: Dutch decimal comma, at most one decimal. */
export function formatValue(value: number): string {
  return String(Math.round(value * 10) / 10).replace('.', ',');
}

/** What the user typed into the value field, or null when it is not a number of zero or more. */
export function parseValue(text: string): number | null {
  const normalised = text.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalised)) return null;
  return Number(normalised);
}
