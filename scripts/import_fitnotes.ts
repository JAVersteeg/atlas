// One-off import of a FitNotes CSV export into Supabase. Safe to re-run: exercises are matched on
// name and sets are upserted on (exercise, day, position).
// Usage: node --experimental-strip-types scripts/import_fitnotes.ts "<FitNotes_Export.csv>"
import { readFileSync } from 'node:fs';

import { createClient } from '@supabase/supabase-js';

import { parseFitNotes } from '../src/features/fitness/fitnotesImport.ts';
import { parseCsv } from '../src/features/habits/loopImport.ts';

const file = process.argv[2];
if (!file) throw new Error('Pass the FitNotes export CSV as the first argument.');

const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.includes('=') && !line.startsWith('#'))
    .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
);
const supabase = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_ANON_KEY);

const { exercises, sets, skipped } = parseFitNotes(parseCsv(readFileSync(file, 'utf8')));

const { data: existing, error: existingError } = await supabase
  .from('exercises')
  .select('id, name');
if (existingError) throw existingError;

const ids: string[] = [];
let created = 0;
for (const [index, exercise] of exercises.entries()) {
  const match = existing.find((row) => row.name === exercise.name);
  if (match) {
    ids[index] = match.id;
    continue;
  }
  const { data, error } = await supabase.from('exercises').insert(exercise).select('id').single();
  if (error) throw error;
  ids[index] = data.id;
  created++;
}

const rows = sets.map((set) => ({
  exercise_id: ids[set.exercise],
  day: set.day,
  position: set.position,
  weight_kg: set.weightKg,
  reps: set.reps,
  seconds: set.seconds,
}));
const BATCH = 500;
for (let start = 0; start < rows.length; start += BATCH) {
  const { error } = await supabase
    .from('exercise_sets')
    .upsert(rows.slice(start, start + BATCH), { onConflict: 'exercise_id,day,position' });
  if (error) throw error;
}

console.log(
  `${created} exercises created (${exercises.length} total), ${rows.length} sets upserted, ${skipped} rows skipped.`,
);
