// Pure mapping of a Notion "Tasks Database" CSV export (already split into rows, see parseCsv in
// the habits import) to Atlas todos (no I/O). It takes rows so plain Node can run it without `@/`.
export const LIST_WORK = 'Werk';
export const LIST_SOMEDAY = 'Ooit';
export const LIST_GENERAL = 'Algemeen';

export interface NotionTodo {
  title: string;
  /** `yyyy-MM-dd`, or null. */
  dueDate: string | null;
  list: string;
  /** 1-based order within its list, following the CSV order. */
  position: number;
}

export interface NotionImport {
  todos: NotionTodo[];
  /** Open rows left out: no title, or linked to a Notion project (other apps' dev tasks). */
  skipped: number;
}

/** `2026/11/21` or `2026/11/21 11:00 (GMT+1)`: the date only; reminders are set in the app. */
export function parseNotionDay(raw: string): string | null {
  const match = /^(\d{4})\/(\d{2})\/(\d{2})/.exec(raw.trim());
  return match ? `${match[1]}-${match[2]}-${match[3]}` : null;
}

function listFor(tags: string, type: string): string {
  if (tags.split(',').some((tag) => tag.trim() === 'Work')) return LIST_WORK;
  return type === 'Someday/Maybe' ? LIST_SOMEDAY : LIST_GENERAL;
}

/** Open tasks only, split into Werk / Ooit / Algemeen by tag and type. Takes `parseCsv` rows. */
export function parseNotionTodos(table: string[][]): NotionImport {
  const [rawHeader, ...rows] = table;
  if (!rawHeader) return { todos: [], skipped: 0 };
  const header = rawHeader.map((cell) => cell.replace(/^﻿/, ''));
  const column = (name: string) => header.indexOf(name);
  const [done, task, due, tags, type, project] = [
    'Done',
    'Task',
    'Due Date',
    'Tags',
    'Type',
    'Project',
  ].map(column);
  if ([done, task, due, tags, type, project].includes(-1)) {
    throw new Error(
      'Not a Notion tasks export: expected Done, Task, Due Date, Tags, Type, Project.',
    );
  }

  const todos: NotionTodo[] = [];
  const counts = new Map<string, number>();
  let skipped = 0;
  for (const row of rows) {
    if (row[done!] !== 'No') continue;
    const title = (row[task!] ?? '').trim();
    if (!title || (row[project!] ?? '').trim()) {
      skipped++;
      continue;
    }
    const list = listFor(row[tags!] ?? '', row[type!] ?? '');
    const position = (counts.get(list) ?? 0) + 1;
    counts.set(list, position);
    todos.push({ title, dueDate: parseNotionDay(row[due!] ?? ''), list, position });
  }
  return { todos, skipped };
}
