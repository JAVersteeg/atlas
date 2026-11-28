import { describe, expect, it } from 'vitest';

import { isNewName, pickerSections, splitMatch } from '@/features/fitness/picker';
import type { Exercise } from '@/features/fitness/sets';
import type { ExerciseCategory } from '@/types/database';

function exercise(id: string, name: string, category: ExerciseCategory = 'chest'): Exercise {
  return {
    id,
    name,
    category,
    kind: 'weight_reps',
    bodyweight: false,
    weight_step: 1,
    archived_at: null,
    created_at: '',
  };
}

const EXERCISES = [
  exercise('bench', 'Bench Press'),
  exercise('row', 'Barbell Row', 'back'),
  exercise('curl', 'Biceps Curl', 'biceps'),
  exercise('fly', 'Cable Fly'),
];
const LAST_DAYS = new Map([
  ['row', '2026-11-27'],
  ['bench', '2026-11-25'],
]);

const titles = (sections: ReturnType<typeof pickerSections>) =>
  sections.map((section) => [section.title, section.data.map((entry) => entry.id)]);

describe('pickerSections', () => {
  it('shows Recent by last trained above everything alphabetically', () => {
    expect(titles(pickerSections(EXERCISES, LAST_DAYS, '', null))).toEqual([
      ['Recent', ['row', 'bench']],
      ['Alle oefeningen', ['row', 'bench', 'curl', 'fly']],
    ]);
  });

  it('filters both sections by category', () => {
    expect(titles(pickerSections(EXERCISES, LAST_DAYS, '', 'chest'))).toEqual([
      ['Recent', ['bench']],
      ['Alle oefeningen', ['bench', 'fly']],
    ]);
  });

  it('lists search matches in one section, recent first', () => {
    expect(titles(pickerSections(EXERCISES, LAST_DAYS, ' b', null))).toEqual([
      ['Resultaten', ['row', 'bench', 'curl', 'fly']],
    ]);
    expect(pickerSections(EXERCISES, LAST_DAYS, 'squat', null)).toEqual([]);
  });
});

describe('splitMatch', () => {
  it('splits around the first case-insensitive match', () => {
    expect(splitMatch('Bench Press', 'PRESS')).toEqual({
      before: 'Bench ',
      match: 'Press',
      after: '',
    });
    expect(splitMatch('Bench Press', '')).toEqual({ before: 'Bench Press', match: '', after: '' });
  });
});

describe('isNewName', () => {
  it('is true only for a typed name that does not exist yet', () => {
    expect(isNewName(EXERCISES, 'bench press ')).toBe(false);
    expect(isNewName(EXERCISES, 'Squat')).toBe(true);
    expect(isNewName(EXERCISES, '  ')).toBe(false);
  });
});
