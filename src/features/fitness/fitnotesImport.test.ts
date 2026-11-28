import { describe, expect, it } from 'vitest';

import { parseDuration, parseFitNotes } from '@/features/fitness/fitnotesImport';
import { parseCsv } from '@/features/habits/loopImport';

const CSV = [
  'Date,Exercise,Category,Weight,Weight Unit,Reps,Distance,Distance Unit,Time',
  '2026-11-20,Bench Press,Chest,60.0,kgs,8,,,',
  '2026-11-20,Bench Press,Chest,62.5,kgs,6,,,',
  '2026-11-20,Calf Raise (Forward Lean, Dynamic),Legs,0.0,kgs,15,,,',
  '2026-11-20,Plank,Abs,0.0,kgs,,,,0:02:30',
  '2026-11-21,Club Swinging,Shoulders,,,,0.0,m,0:05:00',
  '2026-11-21,Bench Press,Chest,60.0,kgs,10,,,',
  '2026-11-21,Push Up,Chest,0.0,kgs,20,,,',
  '2026-11-21,Push Up,Chest,10.0,kgs,20,,,',
  '2026-11-21,Push Up,Chest,0.0,kgs,20,,,',
  '2026-11-21,Rowing,Back,0.0,kgs,,1000.0,m,',
].join('\n');

describe('parseDuration', () => {
  it('reads h:mm:ss and treats zero or empty as no time', () => {
    expect(parseDuration('0:02:30')).toBe(150);
    expect(parseDuration('1:00:05')).toBe(3605);
    expect(parseDuration('0:00:00')).toBeNull();
    expect(parseDuration('')).toBeNull();
  });
});

describe('parseFitNotes', () => {
  const result = parseFitNotes(parseCsv(CSV));

  it('derives kind and bodyweight per exercise', () => {
    expect(result.exercises).toEqual([
      { name: 'Bench Press', category: 'chest', kind: 'weight_reps', bodyweight: false },
      {
        name: 'Calf Raise (Forward Lean, Dynamic)',
        category: 'legs',
        kind: 'weight_reps',
        bodyweight: true,
      },
      { name: 'Plank', category: 'abs', kind: 'time', bodyweight: true },
      { name: 'Club Swinging', category: 'shoulders', kind: 'time', bodyweight: true },
      { name: 'Push Up', category: 'chest', kind: 'weight_reps', bodyweight: true },
      { name: 'Rowing', category: 'back', kind: 'weight_reps', bodyweight: false },
    ]);
  });

  it('numbers sets per exercise per day in CSV order', () => {
    expect(result.sets.filter((set) => set.exercise === 0)).toEqual([
      { exercise: 0, day: '2026-11-20', position: 1, weightKg: 60, reps: 8, seconds: null },
      { exercise: 0, day: '2026-11-20', position: 2, weightKg: 62.5, reps: 6, seconds: null },
      { exercise: 0, day: '2026-11-21', position: 1, weightKg: 60, reps: 10, seconds: null },
    ]);
    expect(result.sets.find((set) => set.exercise === 2)).toMatchObject({
      seconds: 150,
      reps: null,
    });
  });

  it('skips rows without reps or time', () => {
    expect(result.skipped).toBe(1);
    expect(result.sets.some((set) => set.exercise === 5)).toBe(false);
  });

  it('rejects unknown categories', () => {
    expect(() =>
      parseFitNotes(
        parseCsv(
          'Date,Exercise,Category,Weight,Weight Unit,Reps,Time\n2026-11-20,Run,Cardio,0,kgs,1,',
        ),
      ),
    ).toThrow('Cardio');
  });
});
