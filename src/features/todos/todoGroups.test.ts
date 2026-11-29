import { describe, expect, it } from 'vitest';

import { groupKeyFor, groupTodos } from '@/features/todos/todoGroups';

// 2026-11-25 is a Wednesday, so the week runs to Sunday the 29th.
const TODAY = '2026-11-25';

function todo(id: string, due_date: string | null, position = 0) {
  return { id, due_date, position, created_at: `2026-11-01T00:00:0${position}Z` };
}

describe('groupKeyFor', () => {
  it.each([
    ['2026-11-24', 'overdue'],
    ['2026-11-25', 'today'],
    ['2026-11-26', 'tomorrow'],
    ['2026-11-29', 'week'],
    ['2026-11-30', 'later'],
    [null, 'none'],
  ] as const)('%s is %s', (due, expected) => {
    expect(groupKeyFor(due, TODAY)).toBe(expected);
  });

  it('skips the week group when tomorrow is already next week', () => {
    // Sunday the 29th is today: the week is over, so Monday is tomorrow and Tuesday is Later.
    expect(groupKeyFor('2026-11-30', '2026-11-29')).toBe('tomorrow');
    expect(groupKeyFor('2026-12-01', '2026-11-29')).toBe('later');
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
      'Deze week',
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
