// One-off import of a Notion "Notes Database" export (Markdown & CSV) into Supabase. Safe to
// re-run: notes are matched on title + created date. `--dry-run` converts without a database.
// Usage: node --experimental-strip-types scripts/import_notion_notes.ts "<export folder>" [--dry-run]
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createClient } from '@supabase/supabase-js';

import { parseCsv } from '../src/features/habits/loopImport.ts';
import { parseNotionNotes } from '../src/features/notes/notionNotes.ts';

const folder = process.argv[2];
if (!folder) throw new Error('Pass the folder of the Notion export as the first argument.');

const files = readdirSync(folder);
const database = files.find((file) => /^Notes Database .*_all\.csv$/.test(file));
if (!database) throw new Error('No "Notes Database ..._all.csv" in that folder.');
const read = (file: string) => readFileSync(join(folder, file), 'utf8');

const { notes, missing, droppedFiles } = parseNotionNotes(
  parseCsv(read(database)),
  files.filter((file) => file.endsWith('.md')).map(read),
);
console.log(
  `${notes.length} notes read (${notes.filter((note) => !note.body).length} empty), ` +
    `${missing.length} without a page, ${droppedFiles} images and attachments dropped.`,
);
if (process.argv.includes('--dry-run')) process.exit();

const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.includes('=') && !line.startsWith('#'))
    .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
);
const supabase = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_ANON_KEY);

const { data: existing, error: existingError } = await supabase
  .from('notes')
  .select('title, created_at');
if (existingError) throw existingError;
const keyOf = (title: string, createdAt: string) => `${title}|${new Date(createdAt).getTime()}`;
const seen = new Set(existing.map((note) => keyOf(note.title, note.created_at)));

const rows = notes
  .filter((note) => !seen.has(keyOf(note.title, note.createdAt)))
  .map((note) => ({
    title: note.title,
    body: note.body,
    context: note.context,
    created_at: note.createdAt,
    updated_at: note.updatedAt,
  }));

if (rows.length > 0) {
  const { error } = await supabase.from('notes').insert(rows);
  if (error) throw error;
}

console.log(`${rows.length} notes created, ${notes.length - rows.length} already there.`);
