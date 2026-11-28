import { describe, expect, it } from 'vitest';

import { parseCheckins, parseCsv, parseHabits } from '@/features/habits/loopImport';

const HABITS = [
  'Position,Name,Type,Question,Description,FrequencyNumerator,FrequencyDenominator,Color,Unit,Target Type,Target Value,Archived?',
  '001,Read,YES_NO,"Did you read?\nTen minutes.",,2,7,#000000,,,,false',
  '002,Weight,NUMERICAL,,,1,1,#000000,kg,AT_MOST,70.0,false',
].join('\n');

const CHECKMARKS = [
  'Date,Read,Weight,',
  '2026-11-26,YES_AUTO,67800,',
  '2026-11-25,YES_MANUAL,UNKNOWN,',
  '2026-11-24,NO,0,',
].join('\n');

describe('parseCsv', () => {
  it('keeps commas, quotes and newlines inside quoted fields', () => {
    expect(parseCsv('a,"b, ""c""\nd",e\r\nf,g,h')).toEqual([
      ['a', 'b, "c"\nd', 'e'],
      ['f', 'g', 'h'],
    ]);
  });
});

describe('parseHabits', () => {
  it('reads kind and unit, also when a question spans lines', () => {
    expect(parseHabits(HABITS)).toEqual([
      { position: 1, name: 'Read', kind: 'yes_no', unit: null },
      { position: 2, name: 'Weight', kind: 'numeric', unit: 'kg' },
    ]);
  });
});

describe('parseCheckins', () => {
  it('imports manual check-ins and numeric values, skipping derived and empty days', () => {
    expect(parseCheckins(CHECKMARKS, parseHabits(HABITS))).toEqual([
      { habit: 1, day: '2026-11-26', value: 67.8 },
      { habit: 0, day: '2026-11-25', value: null },
    ]);
  });

  it('rejects a column order that does not match the habits', () => {
    expect(() => parseCheckins('Date,Weight,Read,', parseHabits(HABITS))).toThrow();
  });
});
