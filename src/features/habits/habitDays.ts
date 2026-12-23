import { addDays, format, getDate } from 'date-fns';
import { nl } from 'date-fns/locale';

import { fromDayKey, toDayKey } from '@/lib/days';

export const HABIT_CELL_WIDTH = 40;
/** Day columns on the habits screen, whatever the screen width; the habit name truncates. */
export const HABIT_DAY_COUNT = 5;

export interface HabitDay {
  key: string;
  /** Two-letter Dutch weekday: ma, di, wo... */
  weekday: string;
  dayOfMonth: string;
  isToday: boolean;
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

/** How many of the habits were done on each day of the month so far; index 0 is the 1st. */
export function monthCounts(checkins: (HabitCheckins | undefined)[], today: string): number[] {
  return Array.from({ length: getDate(fromDayKey(today)) }, (_, index) => {
    const day = `${today.slice(0, 8)}${String(index + 1).padStart(2, '0')}`;
    return checkins.filter((days) => days?.has(day)).length;
  });
}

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
