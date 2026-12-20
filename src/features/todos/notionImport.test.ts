import { describe, expect, it } from 'vitest';

import { parseCsv } from '@/features/habits/loopImport';
import { parseNotionDay, parseNotionTodos } from '@/features/todos/notionImport';

const HEADER = 'Done,Task,Due Date,Tags,Type,Project\n';

describe('parseNotionDay', () => {
  it('keeps the date and drops the time', () => {
    expect(parseNotionDay('2026/11/21')).toBe('2026-11-21');
    expect(parseNotionDay('2026/11/21 11:00 (GMT+1)')).toBe('2026-11-21');
    expect(parseNotionDay('')).toBeNull();
  });
});

describe('parseNotionTodos', () => {
  it('imports open tasks only and splits them into lists and contexts', () => {
    const csv =
      '﻿' +
      HEADER +
      'No,Odido afsluiten,2026/12/01,,,\n' +
      'Yes,Stofzuigen,2026/11/21,,,\n' +
      'No,Feedback vragen,2026/11/30,Work,,\n' +
      'No,"Magnetron, verkopen",,,Someday/Maybe,\n' +
      'No,Oortjes uitzoeken,,,,\n';
    expect(parseNotionTodos(parseCsv(csv))).toEqual({
      skipped: 0,
      todos: [
        {
          title: 'Odido afsluiten',
          dueDate: '2026-12-01',
          list: 'Algemeen',
          context: 'private',
          position: 1,
        },
        {
          title: 'Feedback vragen',
          dueDate: '2026-11-30',
          list: 'Algemeen',
          context: 'work',
          position: 2,
        },
        {
          title: 'Magnetron, verkopen',
          dueDate: null,
          list: 'Ooit',
          context: 'private',
          position: 1,
        },
        {
          title: 'Oortjes uitzoeken',
          dueDate: null,
          list: 'Algemeen',
          context: 'private',
          position: 3,
        },
      ],
    });
  });

  it('skips empty titles and tasks linked to a project', () => {
    const csv =
      HEADER +
      'No,,,,Someday/Maybe,\n' +
      'No,Create coach dashboard,,,,Untitled (https://example.com)\n' +
      'No,Keep me,,,,\n';
    const result = parseNotionTodos(parseCsv(csv));
    expect(result.skipped).toBe(2);
    expect(result.todos.map((todo) => todo.title)).toEqual(['Keep me']);
  });

  it('rejects a CSV that is not a tasks export', () => {
    expect(() => parseNotionTodos(parseCsv('a,b\n1,2\n'))).toThrow('Not a Notion tasks export');
  });
});
