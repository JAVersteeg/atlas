// Pure logic for the exercise picker: filtering, the Recent / Alle sections and match highlighting.
import type { Exercise } from '@/features/fitness/sets';
import type { ExerciseCategory } from '@/types/database';

/** How many recently trained exercises the Recent section shows. */
export const RECENT_COUNT = 8;

export interface PickerSection {
  key: 'recent' | 'all' | 'results';
  title: string;
  data: Exercise[];
}

/**
 * Without a search: Recent (by last trained) above everything alphabetically. While searching:
 * one list of matches, most recently trained first. The category filter applies throughout.
 */
export function pickerSections(
  exercises: readonly Exercise[],
  lastDays: ReadonlyMap<string, string>,
  query: string,
  category: ExerciseCategory | null,
): PickerSection[] {
  const needle = query.trim().toLowerCase();
  const filtered = exercises.filter(
    (exercise) =>
      (category === null || exercise.category === category) &&
      exercise.name.toLowerCase().includes(needle),
  );
  const byRecency = [...filtered].sort((a, b) => {
    const dayA = lastDays.get(a.id) ?? '';
    const dayB = lastDays.get(b.id) ?? '';
    return dayA === dayB ? a.name.localeCompare(b.name) : dayA < dayB ? 1 : -1;
  });

  if (needle) {
    return filtered.length > 0 ? [{ key: 'results', title: 'Resultaten', data: byRecency }] : [];
  }
  const recent = byRecency.filter((exercise) => lastDays.has(exercise.id)).slice(0, RECENT_COUNT);
  const all = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  return [
    ...(recent.length > 0 ? [{ key: 'recent' as const, title: 'Recent', data: recent }] : []),
    ...(all.length > 0 ? [{ key: 'all' as const, title: 'Alle oefeningen', data: all }] : []),
  ];
}

/** The name split around the first case-insensitive match, for highlighting. */
export function splitMatch(
  name: string,
  query: string,
): { before: string; match: string; after: string } {
  const needle = query.trim().toLowerCase();
  const start = needle ? name.toLowerCase().indexOf(needle) : -1;
  if (start === -1) return { before: name, match: '', after: '' };
  return {
    before: name.slice(0, start),
    match: name.slice(start, start + needle.length),
    after: name.slice(start + needle.length),
  };
}

/** Whether a typed name is new, so the picker offers to create it. */
export function isNewName(exercises: readonly Exercise[], query: string): boolean {
  const needle = query.trim().toLowerCase();
  return needle.length > 0 && !exercises.some((exercise) => exercise.name.toLowerCase() === needle);
}
