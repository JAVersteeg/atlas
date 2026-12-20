// One-off import of a Notion "Tasks Database" CSV export (open tasks only) into Supabase. Safe to
// re-run: lists are matched on name, todos on list + title + due date.
// Usage: node --experimental-strip-types scripts/import_notion_todos.ts "<tasks csv>"
import { readFileSync } from 'node:fs';

import { createClient } from '@supabase/supabase-js';

import { parseCsv } from '../src/features/habits/loopImport.ts';
import { parseNotionTodos } from '../src/features/todos/notionImport.ts';

const file = process.argv[2];
if (!file) throw new Error('Pass the Notion tasks CSV as the first argument.');

const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.includes('=') && !line.startsWith('#'))
    .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
);
const supabase = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_ANON_KEY);

const { todos, skipped } = parseNotionTodos(parseCsv(readFileSync(file, 'utf8')));

const { data: lists, error: listsError } = await supabase
  .from('todo_lists')
  .select('id, name, position');
if (listsError) throw listsError;
const listIds = new Map(lists.map((list) => [list.name, list.id]));

let nextPosition = Math.max(-1, ...lists.map((list) => list.position)) + 1;
for (const name of new Set(todos.map((todo) => todo.list))) {
  if (listIds.has(name)) continue;
  const { data, error } = await supabase
    .from('todo_lists')
    .insert({ name, position: nextPosition++ })
    .select('id')
    .single();
  if (error) throw error;
  listIds.set(name, data.id);
}

const { data: existing, error: existingError } = await supabase
  .from('todos')
  .select('list_id, title, due_date')
  .is('completed_at', null);
if (existingError) throw existingError;
const seen = new Set(
  existing.map((todo) => `${todo.list_id}|${todo.title}|${todo.due_date ?? ''}`),
);

const rows = todos
  .map((todo) => ({
    list_id: listIds.get(todo.list)!,
    context: todo.context,
    title: todo.title,
    due_date: todo.dueDate,
    position: todo.position,
  }))
  .filter((row) => !seen.has(`${row.list_id}|${row.title}|${row.due_date ?? ''}`));

if (rows.length > 0) {
  const { error } = await supabase.from('todos').insert(rows);
  if (error) throw error;
}

console.log(
  `${rows.length} todos created, ${todos.length - rows.length} already there, ${skipped} skipped.`,
);
