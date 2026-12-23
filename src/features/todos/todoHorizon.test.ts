import { describe, expect, it } from 'vitest';

import { rowDay } from '@/features/todos/dueLabel';
import { todoHorizon } from '@/features/todos/todoHorizon';

const TODAY = '2026-12-23';

describe('todoHorizon', () => {
  it('counts late todos apart and the rest per day, up to the horizon', () => {
    const due = ['2026-12-01', '2026-12-22', TODAY, '2026-12-25', '2026-12-25', '2026-12-27', null];
    expect(
      todoHorizon(
        due.map((due_date) => ({ due_date })),
        TODAY,
        4,
      ),
    ).toEqual({ late: 2, perDay: [1, 0, 2, 0] });
  });
});

describe('rowDay', () => {
  const at = (hour: number) => new Date(2026, 11, 23, hour, 30).toISOString();
  it.each([
    [null, null, '–'],
    [TODAY, null, '–'],
    [TODAY, at(16), '16:30'],
    ['2026-12-24', at(16), '–'],
    ['2026-12-21', at(16), 'ma 21'],
    ['2026-12-26', null, 'za 26'],
    ['2026-12-01', null, '1 dec'],
    ['2027-02-03', null, '3 feb'],
    ['2028-02-03', null, '2028'],
  ])('due %s, reminder %s: %s', (due_date, remind_at, expected) => {
    expect(rowDay({ due_date, remind_at }, TODAY)).toBe(expected);
  });
});
