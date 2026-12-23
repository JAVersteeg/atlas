import { describe, expect, it } from 'vitest';

import { dueLabel } from '@/features/todos/dueLabel';

const TODAY = '2026-11-25';

describe('dueLabel', () => {
  it.each([
    ['2026-11-24', 'Gisteren'],
    ['2026-11-25', 'Vandaag'],
    ['2026-11-26', 'Morgen'],
    ['2026-11-28', 'za 28 nov'],
    ['2026-12-24', 'do 24 dec'],
    ['2026-12-25', '25 dec'],
    ['2027-01-04', '4 jan 2027'],
  ])('%s is %s', (day, expected) => {
    expect(dueLabel(day, TODAY)).toBe(expected);
  });
});
