import { describe, expect, it } from 'vitest';

import { groupKeyFor, groupTodos } from '@/features/todos/todoGroups';

// Later starts more than 7 days out: 2026-12-02 is the last day of the week group.
const TODAY = '2026-11-25';

function todo(id: string, due_date: string | null, position = 0) {
  return { id, due_date, position, created_at: `2026-11-01T00:00:0${position}Z` };
}

describe('groupKeyFor', () => {
  it.each([
    ['2026-11-24', 'overdue'],
    ['2026-11-25', 'today'],
    ['2026-11-26', 'tomorrow'],
    ['2026-11-27', 'week'],
    ['2026-12-02', 'week'],
    ['2026-12-03', 'later'],
    [null, 'none'],
  ] as const)('%s is %s', (due, expected) => {
    expect(groupKeyFor(due, TODAY)).toBe(expected);
  });

  it('counts 7 days from today, not the calendar week', () => {
    expect(groupKeyFor('2026-12-06', '2026-11-29')).toBe('week');
    expect(groupKeyFor('2026-12-07', '2026-11-29')).toBe('later');
  });
});

describe('groupTodos', () => {
  it('orders the groups, drops empty ones and sorts within a group', () => {
    const groups = groupTodos(
      [todo('a', null), todo('b', '2026-11-27'), todo('c', '2026-11-24'), todo('d', '2026-11-26')],
      TODAY,
    );
    expect(groups.map((group) => group.title)).toEqual([
      'Te laat',
      'Morgen',
      'Komende 7 dagen',
      'Zonder datum',
    ]);
    expect(groups.map((group) => group.todos.map((item) => item.id))).toEqual([
      ['c'],
      ['d'],
      ['b'],
      ['a'],
    ]);
  });

  it('keeps position order on the same day', () => {
    const [group] = groupTodos([todo('b', '2026-11-25', 2), todo('a', '2026-11-25', 1)], TODAY);
    expect(group?.todos.map((item) => item.id)).toEqual(['a', 'b']);
  });
});
