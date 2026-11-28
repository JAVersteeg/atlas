export const UNASSIGNED = 'Unassigned';

export interface CategoryGroup<T> {
  /** The category label; null for habits without one. */
  category: string | null;
  habits: T[];
}

interface Groupable {
  position: number;
  category: string | null;
}

/**
 * Habits grouped by category. Categories follow the position of their first habit, and habits
 * without a category come last, so "Unassigned" always closes the list.
 */
export function groupByCategory<T extends Groupable>(habits: readonly T[]): CategoryGroup<T>[] {
  const sorted = [...habits].sort((a, b) => a.position - b.position);
  const named = new Map<string, T[]>();
  const unassigned: T[] = [];

  for (const habit of sorted) {
    const category = habit.category?.trim();
    if (!category) {
      unassigned.push(habit);
      continue;
    }
    const group = named.get(category);
    if (group) group.push(habit);
    else named.set(category, [habit]);
  }

  const groups: CategoryGroup<T>[] = [...named].map(([category, list]) => ({
    category,
    habits: list,
  }));
  if (unassigned.length > 0) groups.push({ category: null, habits: unassigned });
  return groups;
}

/** The distinct category labels in use, for picking an existing one. */
export function categoryNames(habits: readonly Groupable[]): string[] {
  return groupByCategory(habits)
    .map((group) => group.category)
    .filter((category): category is string => category !== null);
}
