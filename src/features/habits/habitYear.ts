import { differenceInCalendarDays, format, getDaysInMonth } from 'date-fns';
import { nl } from 'date-fns/locale';

import { fromDayKey } from '@/lib/days';

/** `outside`: before the first check-in or after today. */
export type HabitDayState = 'done' | 'missed' | 'outside';

export interface HabitMonth {
  /** `yyyy-MM` */
  key: string;
  /** jan, feb, mrt... */
  label: string;
  /** Index 0 is the 1st. */
  days: HabitDayState[];
  /** Consecutive done days, as day-of-month pairs. */
  runs: { from: number; to: number }[];
}

export interface HabitStats {
  /** Days in a row up to today; today itself may still be open. */
  streak: number;
  /** The longest run ever. */
  longest: number;
  /** Done days in the year, out of the days since the first check-in. */
  done: number;
  total: number;
}

/** The twelve months of `year`; `days` are the checked days, oldest first. */
export function buildYear(year: number, today: string, days: readonly string[]): HabitMonth[] {
  const checked = new Set(days);
  const first = days[0] ?? today;
  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(year, index, 1);
    const key = format(date, 'yyyy-MM');
    const states = Array.from({ length: getDaysInMonth(date) }, (_unused, offset) => {
      const day = `${key}-${String(offset + 1).padStart(2, '0')}`;
      if (checked.has(day)) return 'done';
      return day < first || day > today ? 'outside' : 'missed';
    });
    const runs: HabitMonth['runs'] = [];
    states.forEach((state, offset) => {
      if (state !== 'done') return;
      const last = runs[runs.length - 1];
      if (last?.to === offset) last.to = offset + 1;
      else runs.push({ from: offset + 1, to: offset + 1 });
    });
    return {
      key,
      label: format(date, 'MMM', { locale: nl }).replace('.', ''),
      days: states,
      runs,
    };
  });
}

/** The numbers above the year; `days` are the checked days, oldest first. */
export function habitStats(year: number, today: string, days: readonly string[]): HabitStats {
  let longest = 0;
  let run = 0;
  let previous: Date | null = null;
  for (const day of days) {
    const date = fromDayKey(day);
    run = previous && differenceInCalendarDays(date, previous) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = date;
  }
  const sinceLast = previous ? differenceInCalendarDays(fromDayKey(today), previous) : null;

  const states = buildYear(year, today, days).flatMap((month) => month.days);
  const done = states.filter((state) => state === 'done').length;
  return {
    streak: sinceLast !== null && sinceLast <= 1 ? run : 0,
    longest,
    done,
    total: done + states.filter((state) => state === 'missed').length,
  };
}
