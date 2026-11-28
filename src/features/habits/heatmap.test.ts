import { describe, expect, it } from 'vitest';

import { buildWeeks } from '@/features/habits/heatmap';

describe('buildWeeks', () => {
  // 2026-11-02 is a Monday.
  it('makes Monday-first columns from the first day to today, blanking days outside', () => {
    const weeks = buildWeeks('2026-11-04', '2026-11-10', new Set(['2026-11-05', '2026-11-10']));
    expect(weeks.map((week) => week.key)).toEqual(['2026-11-02', '2026-11-09']);
    expect(weeks[0].days.map((day) => day?.dayOfMonth ?? null)).toEqual([
      null,
      null,
      '4',
      '5',
      '6',
      '7',
      '8',
    ]);
    expect(weeks[0].days[3]?.checked).toBe(true);
    expect(weeks[0].days[2]?.checked).toBe(false);
    expect(weeks[1].days.map((day) => day?.checked ?? null)).toEqual([
      false,
      true,
      null,
      null,
      null,
      null,
      null,
    ]);
  });

  it('labels the week where a month starts, with the year for January', () => {
    const weeks = buildWeeks('2026-12-14', '2027-01-12', new Set());
    const labels = weeks.map((week) => week.monthLabel);
    // First week has no 1st, so it takes its own month; 2026-12-28..2027-01-03 holds 1 Jan.
    expect(labels).toEqual(['dec', null, 'jan 2027', null, null]);
  });

  it('shows just the current week for a habit without history', () => {
    const weeks = buildWeeks('2026-11-27', '2026-11-27', new Set());
    expect(weeks).toHaveLength(1);
    expect(weeks[0].days.filter((day) => day !== null)).toHaveLength(1);
  });
});
