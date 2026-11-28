import { supabase } from '@/lib/supabase';

/** PostgREST returns at most this many rows per request. */
const PAGE = 1000;

/** Every day each habit was checked, oldest first, kept in memory so a habit opens instantly. */
const history = new Map<string, string[]>();
let preloaded = false;

export function cachedHistory(habitId: string): string[] | undefined {
  return history.get(habitId);
}

/** Fetches one habit's whole history, refreshes the cache and returns it; null on an error. */
export async function loadHistory(habitId: string): Promise<string[] | null> {
  const days: string[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('habit_checkins')
      .select('day')
      .eq('habit_id', habitId)
      .order('day')
      .range(from, from + PAGE - 1);
    if (error) return null;
    days.push(...data.map((row) => row.day));
    if (data.length < PAGE) break;
  }
  history.set(habitId, days);
  return days;
}

/** Fetches every habit's history in one pass, once per app start, so each opens from the cache. */
export async function preloadHistory(): Promise<void> {
  if (preloaded) return;
  preloaded = true;

  const loaded = new Map<string, string[]>();
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('habit_checkins')
      .select('habit_id, day')
      .order('habit_id')
      .order('day')
      .range(from, from + PAGE - 1);
    if (error) {
      preloaded = false;
      return;
    }
    for (const row of data) {
      const days = loaded.get(row.habit_id);
      if (days) days.push(row.day);
      else loaded.set(row.habit_id, [row.day]);
    }
    if (data.length < PAGE) break;
  }
  for (const [habitId, days] of loaded) history.set(habitId, days);
}

/** Keeps the cache in step with a tick on the main screen. */
export function noteCheckin(habitId: string, day: string, checked: boolean): void {
  const days = history.get(habitId);
  if (!days) return;
  const without = days.filter((existing) => existing !== day);
  history.set(habitId, checked ? [...without, day].sort() : without);
}
