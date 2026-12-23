import { describe, expect, it } from 'vitest';

import { recordSetIds } from '@/features/fitness/records';
import {
  dayLabel,
  formatDuration,
  formatStepperKg,
  groupByDay,
  lastTopWeight,
  nextPosition,
  parseKg,
  parseReps,
  parseTimeInput,
  prefill,
  setWeight,
  stepValue,
  type ExerciseSet,
} from '@/features/fitness/sets';

function set(
  id: string,
  day: string,
  position: number,
  weight_kg: number,
  reps: number | null,
  seconds: number | null = null,
): ExerciseSet {
  return { id, exercise_id: 'e', day, position, weight_kg, reps, seconds, created_at: '' };
}

describe('formatting', () => {
  it('formats weights and durations the Dutch way', () => {
    expect(formatStepperKg(10)).toBe('10');
    expect(formatStepperKg(1.25)).toBe('1,25');
    expect(formatDuration(150)).toBe('2:30');
    expect(formatDuration(3605)).toBe('1:00:05');
  });

  it('shows only the added weight for bodyweight sets', () => {
    expect(setWeight(0, true)).toBeNull();
    expect(setWeight(10, true)).toBe('+10');
    expect(setWeight(0, false)).toBe('0');
    expect(setWeight(62.5, false)).toBe('62,5');
  });

  it('labels days relative to today', () => {
    expect(dayLabel('2026-11-28', '2026-11-28')).toBe('Vandaag');
    expect(dayLabel('2026-11-27', '2026-11-28')).toBe('Gisteren');
    expect(dayLabel('2026-11-21', '2026-11-28')).toBe('za 21 nov');
    expect(dayLabel('2025-12-23', '2026-11-28')).toBe('di 23 dec 2025');
  });
});

describe('parsing', () => {
  it('reads typed weights, reps and times', () => {
    expect(parseKg('62,5')).toBe(62.5);
    expect(parseKg('-1')).toBeNull();
    expect(parseReps('12')).toBe(12);
    expect(parseReps('0')).toBeNull();
    expect(parseTimeInput('2:30')).toBe(150);
    expect(parseTimeInput('90')).toBe(90);
    expect(parseTimeInput('1:00:05')).toBe(3605);
    expect(parseTimeInput('2:75')).toBeNull();
    expect(parseTimeInput('0:00')).toBeNull();
  });

  it('steps without going below zero or adding float noise', () => {
    expect(stepValue(0.1, 0.2, 1)).toBe(0.3);
    expect(stepValue(0.5, 1, -1)).toBe(0);
  });
});

describe('prefill', () => {
  const history = [
    set('a', '2026-11-20', 1, 50, 10),
    set('b', '2026-11-20', 2, 55, 8),
    set('c', '2026-11-24', 1, 60, 8),
    set('d', '2026-11-24', 2, 62.5, 6),
  ];

  it("takes the day's last set", () => {
    expect(prefill(history, '2026-11-24')).toEqual({ weightKg: 62.5, reps: 6, seconds: 60 });
  });

  it('else the first set of the session before', () => {
    expect(prefill(history, '2026-11-28')).toEqual({ weightKg: 60, reps: 8, seconds: 60 });
    expect(prefill(history, '2026-11-22')).toEqual({ weightKg: 50, reps: 10, seconds: 60 });
  });

  it('else defaults', () => {
    expect(prefill(history, '2026-11-01')).toEqual({ weightKg: 0, reps: 10, seconds: 60 });
  });

  it('finds the heaviest weight of the session before', () => {
    expect(lastTopWeight(history, '2026-11-24')).toBe(55);
    expect(lastTopWeight(history, '2026-11-28')).toBe(62.5);
    expect(lastTopWeight(history, '2026-11-20')).toBeNull();
  });

  it('numbers a new set after the highest of the day', () => {
    expect(nextPosition(history, '2026-11-24')).toBe(3);
    expect(nextPosition(history, '2026-11-28')).toBe(1);
  });

  it('groups by day, newest first', () => {
    expect(groupByDay(history).map((group) => [group.day, group.sets.length])).toEqual([
      ['2026-11-24', 2],
      ['2026-11-20', 2],
    ]);
  });
});

describe('recordSetIds', () => {
  it('marks the best weight per rep count when it was lifted', () => {
    const sets = [
      set('a', '2026-11-20', 1, 10, 20),
      set('b', '2026-11-20', 2, 10, 20),
      set('c', '2026-11-21', 1, 12.5, 20),
      set('d', '2026-11-21', 2, 12.5, 15),
      set('e', '2026-11-22', 1, 11, 20),
    ];
    expect([...recordSetIds(sets, false)].sort()).toEqual(['a', 'c', 'd']);
  });

  it('marks the longest time per weight for timed sets', () => {
    const sets = [
      set('a', '2026-11-20', 1, 0, null, 120),
      set('b', '2026-11-21', 1, 0, null, 150),
      set('c', '2026-11-22', 1, 0, null, 140),
      set('d', '2026-11-22', 2, 10, null, 60),
    ];
    expect([...recordSetIds(sets, true)].sort()).toEqual(['a', 'b', 'd']);
  });

  it('marks the most reps per added weight for bodyweight exercises', () => {
    const sets = [
      set('a', '2026-11-20', 1, 0, 15),
      set('b', '2026-11-20', 2, 0, 20),
      set('c', '2026-11-21', 1, 0, 18),
      set('d', '2026-11-21', 2, 10, 12),
      set('e', '2026-11-22', 1, 10, 12),
      set('f', '2026-11-22', 2, 10, 14),
    ];
    expect([...recordSetIds(sets, true)].sort()).toEqual(['a', 'b', 'd', 'f']);
  });
});
