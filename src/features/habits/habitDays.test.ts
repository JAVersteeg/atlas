import { describe, expect, it } from 'vitest';

import {
  formatValue,
  MAX_DAYS,
  parseValue,
  recentDays,
  visibleDayCount,
  withDay,
} from '@/features/habits/habitDays';

describe('recentDays', () => {
  it('starts on today, newest first, with Dutch weekdays', () => {
    const days = recentDays('2026-11-27', 3);
    expect(days.map((day) => day.key)).toEqual(['2026-11-27', '2026-11-26', '2026-11-25']);
    expect(days.map((day) => day.weekday)).toEqual(['vr', 'do', 'wo']);
    expect(days.map((day) => day.isToday)).toEqual([true, false, false]);
  });

  it('crosses a month boundary', () => {
    const days = recentDays('2026-12-01', 3);
    expect(days.map((day) => day.key)).toEqual(['2026-12-01', '2026-11-30', '2026-11-29']);
    expect(days.map((day) => day.dayOfMonth)).toEqual(['1', '30', '29']);
  });
});

describe('visibleDayCount', () => {
  it('fits columns next to the name and stays within bounds', () => {
    expect(visibleDayCount(360)).toBe(3);
    expect(visibleDayCount(412)).toBe(4);
    expect(visibleDayCount(1000)).toBe(MAX_DAYS);
    expect(visibleDayCount(300)).toBe(3);
  });
});

describe('withDay', () => {
  it('sets and removes a day without mutating the original', () => {
    const original = new Map<string, number | null>();
    const added = withDay(original, '2026-11-27', 5);
    expect(added.get('2026-11-27')).toBe(5);
    expect(original.size).toBe(0);
    expect(withDay(added, '2026-11-27', undefined).has('2026-11-27')).toBe(false);
    expect(withDay(undefined, '2026-11-27', null).get('2026-11-27')).toBeNull();
  });
});

describe('formatValue', () => {
  it('uses a decimal comma and at most one decimal', () => {
    expect(formatValue(67.8)).toBe('67,8');
    expect(formatValue(120)).toBe('120');
    expect(formatValue(5.25)).toBe('5,3');
  });
});

describe('parseValue', () => {
  it('accepts a comma or a point and rejects anything else', () => {
    expect(parseValue(' 67,5 ')).toBe(67.5);
    expect(parseValue('12')).toBe(12);
    expect(parseValue('')).toBeNull();
    expect(parseValue('-3')).toBeNull();
    expect(parseValue('abc')).toBeNull();
  });
});
