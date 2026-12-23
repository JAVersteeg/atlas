// Pure helpers for logging sets: formatting, parsing typed input, stepping and prefill.
import { differenceInCalendarDays, format } from 'date-fns';
import { nl } from 'date-fns/locale';

import { fromDayKey } from '@/lib/days';
import type { Database } from '@/types/database';

export type Exercise = Database['public']['Tables']['exercises']['Row'];
export type ExerciseSet = Database['public']['Tables']['exercise_sets']['Row'];

/** What the steppers hold: the values of one set before it is saved. */
export interface SetValues {
  weightKg: number;
  reps: number;
  seconds: number;
}

const DEFAULTS: SetValues = { weightKg: 0, reps: 10, seconds: 60 };

/** A weight, without trailing zeros ("10", "62,5", "1,25"). */
export function formatStepperKg(kg: number): string {
  return String(Math.round(kg * 100) / 100).replace('.', ',');
}

/** `m:ss`, or `h:mm:ss` from an hour. */
export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** A typed weight ("62,5", "62.5"), or null when it is not a number of zero or more. */
export function parseKg(text: string): number | null {
  const normalised = text.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalised)) return null;
  return Math.round(Number(normalised) * 100) / 100;
}

/** A typed rep count, or null when it is not a whole number above zero. */
export function parseReps(text: string): number | null {
  if (!/^\d+$/.test(text.trim())) return null;
  const reps = Number(text);
  return reps > 0 ? reps : null;
}

/** A typed time: "2:30", "1:00:05" or plain seconds ("90"); null when invalid or zero. */
export function parseTimeInput(text: string): number | null {
  const parts = text.trim().split(':');
  if (parts.length > 3 || parts.some((part) => !/^\d+$/.test(part))) return null;
  if (parts.slice(1).some((part) => part.length !== 2 || Number(part) > 59)) return null;
  const seconds = parts.reduce((total, part) => total * 60 + Number(part), 0);
  return seconds > 0 ? seconds : null;
}

/** One stepper tap, never below zero and free of float noise. */
export function stepValue(value: number, step: number, direction: 1 | -1): number {
  return Math.max(0, Math.round((value + step * direction) * 100) / 100);
}

/**
 * The weight of a set row. Bodyweight exercises log the added weight: "+10", and null for
 * bodyweight alone.
 */
export function setWeight(kg: number, bodyweight: boolean): string | null {
  if (!bodyweight) return formatStepperKg(kg);
  return kg > 0 ? `+${formatStepperKg(kg)}` : null;
}

/** Oldest first, by day and then by order within the day. */
export function sortSets<T extends Pick<ExerciseSet, 'day' | 'position'>>(sets: readonly T[]): T[] {
  return [...sets].sort((a, b) =>
    a.day === b.day ? a.position - b.position : a.day < b.day ? -1 : 1,
  );
}

/**
 * Where the steppers start: the day's last set, else the first set of the session before it, else
 * defaults. `sets` are one exercise's sets, sorted oldest first.
 */
export function prefill(sets: readonly ExerciseSet[], day: string): SetValues {
  const fromSet = (set: ExerciseSet): SetValues => ({
    weightKg: set.weight_kg,
    reps: set.reps ?? DEFAULTS.reps,
    seconds: set.seconds ?? DEFAULTS.seconds,
  });
  const ofDay = sets.filter((set) => set.day === day);
  if (ofDay.length > 0) return fromSet(ofDay[ofDay.length - 1]);
  const before = sets.filter((set) => set.day < day);
  if (before.length === 0) return DEFAULTS;
  const previousDay = before[before.length - 1].day;
  return fromSet(before.find((set) => set.day === previousDay) ?? before[0]);
}

/** The heaviest weight of the last session before `day`; null without one. */
export function lastTopWeight(sets: readonly ExerciseSet[], day: string): number | null {
  const before = sets.filter((set) => set.day < day);
  if (before.length === 0) return null;
  const lastDay = before[before.length - 1].day;
  return Math.max(...before.filter((set) => set.day === lastDay).map((set) => set.weight_kg));
}

/** The position for a new set on `day`: after the day's highest. */
export function nextPosition(sets: readonly Pick<ExerciseSet, 'day' | 'position'>[], day: string) {
  return sets.reduce((max, set) => (set.day === day ? Math.max(max, set.position) : max), 0) + 1;
}

/** Sets grouped per day, newest day first; sets within a day keep their order. */
export function groupByDay<T extends Pick<ExerciseSet, 'day' | 'position'>>(
  sets: readonly T[],
): { day: string; sets: T[] }[] {
  const groups: { day: string; sets: T[] }[] = [];
  for (const set of sortSets(sets)) {
    const last = groups[groups.length - 1];
    if (last?.day === set.day) last.sets.push(set);
    else groups.push({ day: set.day, sets: [set] });
  }
  return groups.reverse();
}

/** "Vandaag", "Gisteren", "za 21 nov", or with the year when it isn't this year's. */
export function dayLabel(day: string, today: string): string {
  const date = fromDayKey(day);
  const diff = differenceInCalendarDays(fromDayKey(today), date);
  if (diff === 0) return 'Vandaag';
  if (diff === 1) return 'Gisteren';
  const pattern = day.slice(0, 4) === today.slice(0, 4) ? 'EEEEEE d MMM' : 'EEEEEE d MMM yyyy';
  return format(date, pattern, { locale: nl }).replace(/\./g, '');
}
