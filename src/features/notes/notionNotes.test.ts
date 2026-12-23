import { describe, expect, it } from 'vitest';

import { parseCsv } from '@/features/habits/loopImport';
import {
  convertBody,
  parseNotionNotes,
  parseNotionTime,
  splitPage,
} from '@/features/notes/notionNotes';

const body = (source: string) => convertBody(source).body;

describe('parseNotionTime', () => {
  // Tests run in Europe/Amsterdam.
  it.each([
    ['November 21, 2026 3:05 PM', '2026-11-21T14:05:00.000Z'],
    ['July 1, 2026 12:30 AM', '2026-06-30T22:30:00.000Z'],
    ['July 1, 2026 12:30 PM', '2026-07-01T10:30:00.000Z'],
    ['2026/11/21', null],
    ['', null],
  ])('%s is %s', (raw, expected) => {
    expect(parseNotionTime(raw)).toBe(expected);
  });
});

describe('convertBody', () => {
  it('keeps headings, tasks, web links and bold, and halves the nesting', () => {
    const source =
      '# Kop\n\n- [ ] taak\n    - [x] sub\n        1. diep\n[site](https://example.com/a_(b)) **vet**';
    expect(body(source)).toBe(
      '# Kop\n\n- [ ] taak\n  - [x] sub\n    1. diep\n[site](https://example.com/a_(b)) **vet**',
    );
  });

  it('drops callout tags and icons but keeps their text, and text that only looks like a tag', () => {
    const source =
      '<aside>\n<img src="https://example.com/i.svg" alt="i" width="40px" />\n\nLet op\n\n</aside>\n<naam> bellen';
    expect(body(source)).toBe('Let op\n\n<naam> bellen');
  });

  it('flattens tables, code, quotes, deep headings and separators', () => {
    const table =
      '| Wat | Prijs | Noot |\n| --- | --- | --- |\n| Tent | 20 |  |\n| Mat | 5 | oud |';
    expect(body(table)).toBe('- Tent, Prijs: 20\n- Mat, Prijs: 5, Noot: oud');
    expect(body('```html\n<div>  x</div>\n```\n> citaat\n#### Klein\n---\n`code` ***dik***')).toBe(
      '<div>  x</div>\ncitaat\n### Klein\ncode **dik**',
    );
  });

  it('drops and counts files, and reduces links to other pages to their label', () => {
    const source =
      'Zie [Plan](Plan%20abc.md)\n\n![foto](foto.png)\n\n- [schema.pdf](schema.pdf)\n\nEinde';
    expect(convertBody(source)).toEqual({ body: 'Zie Plan\n\nEinde', dropped: 2 });
  });
});

describe('splitPage', () => {
  it('strips the property lines only, not a body line that looks like one', () => {
    const page = '# Titel\n\nStatus: Active\nDate: May 1, 2026\n\nDate: morgen';
    expect(splitPage(page, ['Status', 'Date'])).toEqual({
      title: 'Titel',
      source: '\nDate: morgen',
    });
    expect(splitPage('geen kop', [])).toBeNull();
  });
});

describe('parseNotionNotes', () => {
  const csv =
    '\uFEFFNote,Created Date,Last Modified,Status,Work/Private\n' +
    '" Uitjes","May 1, 2026 9:00 AM","May 2, 2026 9:00 AM",Active,Private\n' +
    'Leeg,"May 1, 2026 9:00 AM","May 1, 2026 9:00 AM",Archived,\n' +
    'Zoek,"May 1, 2026 9:00 AM","May 1, 2026 9:00 AM",,Work\n' +
    ',"May 1, 2026 9:00 AM","May 1, 2026 9:00 AM",,\n';

  it('imports the pages that are rows of the database, empty ones too', () => {
    const pages = [
      '# Uitjes\n\nStatus: Active\n\nStrand',
      '# Leeg\n\nStatus: Archived\n',
      '# Film',
    ];
    const created = '2026-05-01T07:00:00.000Z';
    expect(parseNotionNotes(parseCsv(csv), pages)).toEqual({
      notes: [
        {
          title: 'Uitjes',
          body: 'Strand',
          context: 'private',
          createdAt: created,
          updatedAt: '2026-05-02T07:00:00.000Z',
        },
        { title: 'Leeg', body: '', context: null, createdAt: created, updatedAt: created },
      ],
      missing: ['Zoek'],
      droppedFiles: 0,
    });
  });

  it('refuses another export', () => {
    expect(() => parseNotionNotes([['Task']], [])).toThrow();
  });
});
