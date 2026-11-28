// One-off import of a Loop Habit Tracker export into Supabase. Safe to re-run: habits are matched
// on name + position and check-ins are upserted on (habit, day).
// Usage: node --experimental-strip-types scripts/import_loop_habits.ts "<export folder>"
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createClient } from '@supabase/supabase-js';

import { parseCheckins, parseHabits } from '../src/features/habits/loopImport.ts';

const folder = process.argv[2];
if (!folder) throw new Error('Pass the Loop export folder as the first argument.');

const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.includes('=') && !line.startsWith('#'))
    .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
);
const supabase = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_ANON_KEY);

const habits = parseHabits(readFileSync(join(folder, 'Habits.csv'), 'utf8'));
const checkins = parseCheckins(readFileSync(join(folder, 'Checkmarks.csv'), 'utf8'), habits);

const { data: existing, error: existingError } = await supabase
  .from('habits')
  .select('id, name, position');
if (existingError) throw existingError;

const ids: string[] = [];
let created = 0;
for (const [index, habit] of habits.entries()) {
  const match = existing.find((row) => row.name === habit.name && row.position === habit.position);
  if (match) {
    ids[index] = match.id;
    continue;
  }
  const { data, error } = await supabase
    .from('habits')
    .insert({ name: habit.name, position: habit.position, kind: habit.kind, unit: habit.unit })
    .select('id')
    .single();
  if (error) throw error;
  ids[index] = data.id;
  created++;
}

const rows = checkins.map((checkin) => ({
  habit_id: ids[checkin.habit],
  day: checkin.day,
  value: checkin.value,
}));
const BATCH = 500;
for (let start = 0; start < rows.length; start += BATCH) {
  const { error } = await supabase
    .from('habit_checkins')
    .upsert(rows.slice(start, start + BATCH), { onConflict: 'habit_id,day' });
  if (error) throw error;
}

console.log(
  `${created} habits created (${habits.length} total), ${rows.length} check-ins upserted.`,
);
