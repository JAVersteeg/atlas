import { addDays, endOfWeek } from 'date-fns';

import { fromDayKey, toDayKey } from '@/lib/days';

export type TodoGroupKey = 'overdue' | 'today' | 'tomorrow' | 'week' | 'later' | 'none';

export interface TodoGroup<T> {
  key: TodoGroupKey;
  title: string;
  todos: T[];
}

interface Groupable {
  due_date: string | null;
  position: number;
  created_at: string;
}

const TITLES: Record<TodoGroupKey, string> = {
  overdue: 'Te laat',
  today: 'Vandaag',
  tomorrow: 'Morgen',
  week: 'Deze week',
  later: 'Later',
  none: 'Zonder datum',
};
const ORDER: TodoGroupKey[] = ['overdue', 'today', 'tomorrow', 'week', 'later', 'none'];

/** The group a due day belongs to, seen from `today`; both are `yyyy-MM-dd`. */
export function groupKeyFor(due: string | null, today: string): TodoGroupKey {
  if (!due) return 'none';
  if (due < today) return 'overdue';
  if (due === today) return 'today';
  const base = fromDayKey(today);
  if (due === toDayKey(addDays(base, 1))) return 'tomorrow';
  return due <= toDayKey(endOfWeek(base, { weekStartsOn: 1 })) ? 'week' : 'later';
}

/** Open todos grouped by due day, the empty groups left out; each group is sorted by due day. */
export function groupTodos<T extends Groupable>(
  todos: readonly T[],
  today: string,
): TodoGroup<T>[] {
  const buckets = new Map<TodoGroupKey, T[]>();
  for (const todo of todos) {
    const key = groupKeyFor(todo.due_date, today);
    buckets.set(key, [...(buckets.get(key) ?? []), todo]);
  }
  return ORDER.flatMap((key) => {
    const group = buckets.get(key);
    if (!group) return [];
    const sorted = [...group].sort(
      (a, b) =>
        (a.due_date ?? '').localeCompare(b.due_date ?? '') ||
        a.position - b.position ||
        a.created_at.localeCompare(b.created_at),
    );
    return [{ key, title: TITLES[key], todos: sorted }];
  });
}
