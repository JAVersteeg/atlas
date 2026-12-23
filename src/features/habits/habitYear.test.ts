import { describe, expect, it } from 'vitest';

import { buildYear, habitStats } from '@/features/habits/habitYear';

const TODAY = '2026-03-05';
const DAYS = ['2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02', '2026-03-03', '2026-03-04'];

describe('buildYear', () => {
  const year = buildYear(2026, TODAY, DAYS);

  it('has twelve months with their own number of days', () => {
    expect(year.map((month) => month.days.length)).toEqual([
      31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31,
    ]);
    expect(year[2]).toMatchObject({ key: '2026-03', label: 'mrt' });
  });

  it('tells done, missed and days outside the history apart', () => {
    expect(year[2]!.days.slice(0, 7)).toEqual([
      'missed',
      'missed',
      'done',
      'done',
      'missed',
      'outside',
      'outside',
    ]);
    const before = buildYear(2025, TODAY, DAYS)[11]!.days;
    expect(before.slice(27)).toEqual(['outside', 'outside', 'done', 'done']);
  });

  it('joins consecutive done days into runs', () => {
    expect(year[0]!.runs).toEqual([{ from: 1, to: 2 }]);
    expect(buildYear(2026, TODAY, ['2026-01-05', '2026-01-07'])[0]!.runs).toEqual([
      { from: 5, to: 5 },
      { from: 7, to: 7 },
    ]);
  });
});

describe('habitStats', () => {
  it('counts the run up to yesterday while today is open, and runs across new year', () => {
    expect(habitStats(2026, TODAY, DAYS)).toEqual({ streak: 2, longest: 4, done: 4, total: 64 });
  });

  it('drops the streak after a missed day', () => {
    expect(habitStats(2026, '2026-03-06', DAYS).streak).toBe(0);
  });

  it('is all zeros without check-ins, but for today', () => {
    expect(habitStats(2026, TODAY, [])).toEqual({ streak: 0, longest: 0, done: 0, total: 1 });
  });
});
