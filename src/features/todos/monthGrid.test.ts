import { describe, expect, it } from 'vitest';

import { monthGrid } from '@/features/todos/monthGrid';

describe('monthGrid', () => {
  it('lays out six Monday-first weeks around the month', () => {
    const grid = monthGrid('2026-11-29');
    expect(grid).toHaveLength(6);
    expect(grid.every((week) => week.length === 7)).toBe(true);
    // 1 November 2026 is a Sunday, so the first row starts on Monday 26 October.
    expect(grid[0]?.[0]).toBe('2026-10-26');
    expect(grid[0]?.[6]).toBe('2026-11-01');
    expect(grid[5]?.[6]).toBe('2026-12-06');
  });
});
