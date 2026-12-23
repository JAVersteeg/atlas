// Pure mapping of a Notion "Notes Database" export to Atlas notes (no I/O). It takes CSV rows (see
// parseCsv in the habits import) and page texts, so plain Node can run it without `@/`.

export interface NotionNote {
  title: string;
  body: string;
  context: 'private' | 'work' | null;
  /** ISO timestamps. */
  createdAt: string;
  updatedAt: string;
}

export interface NotionNotesImport {
  notes: NotionNote[];
  /** Titles in the database without a page file; nothing is imported for them. */
  missing: string[];
  /** Images and attachments left out of the bodies. */
  droppedFiles: number;
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** `November 21, 2026 3:05 PM` in this computer's time zone, as an ISO timestamp. */
export function parseNotionTime(raw: string): string | null {
  const match = /^([A-Z][a-z]+) (\d{1,2}), (\d{4}) (\d{1,2}):(\d{2}) (AM|PM)$/.exec(raw.trim());
  const month = match ? MONTHS.indexOf(match[1]!) : -1;
  if (!match || month === -1) return null;
  const hour = (Number(match[4]) % 12) + (match[6] === 'PM' ? 12 : 0);
  return new Date(Number(match[3]), month, Number(match[2]), hour, Number(match[5])).toISOString();
}

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((cell) => cell.replace(/<br\s*\/?>/gi, ' ').trim());

/** A table as bullets: the first cell, then the others behind their column's heading. */
function flattenTable(rows: string[]): string[] {
  const [head = [], ...body] = rows.map(cells);
  return body
    .filter((row) => !row.every((cell) => /^:?-*:?$/.test(cell)))
    .map((row) => {
      const parts = row.flatMap((cell, index) => {
        if (!cell) return [];
        return index > 0 && head[index] ? `${head[index]}: ${cell}` : cell;
      });
      return `- ${parts.join(', ')}`;
    });
}

const LINK = /(!?)\[([^\]]*)\]\(((?:[^()]|\([^()]*\))*)\)/g;
const isWeb = (url: string) => /^(https?:|mailto:)/i.test(url);
const isPage = (url: string) => /\.(md|csv)$/i.test(url) || url.startsWith('/');

/** One page's markdown in what Atlas can show; `dropped` counts its images and attachments. */
export function convertBody(source: string): { body: string; dropped: number } {
  let dropped = 0;
  const lines: string[] = [];
  let table: string[] = [];
  let inCode = false;

  const endTable = () => {
    lines.push(...flattenTable(table));
    table = [];
  };

  for (const raw of source.split(/\r?\n/)) {
    if (/^\s*```/.test(raw)) {
      endTable();
      inCode = !inCode;
      continue;
    }
    if (inCode) {
      lines.push(raw);
      continue;
    }
    if (/^\s*\|.*\|\s*$/.test(raw)) {
      table.push(raw);
      continue;
    }
    endTable();

    const text = raw
      .replace(/<img\b[^>]*>|<\/?(?:aside|div)\b[^>]*>/gi, '')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(LINK, (whole, image: string, label: string, url: string) => {
        if (!image && isWeb(url)) return whole;
        if (!image && isPage(url)) return label;
        dropped += 1;
        return '';
      })
      .replace(/\*\*\*(.+?)\*\*\*/g, '**$1**')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/^(\s*)>\s?/, '$1')
      .replace(/^(\s*)#{4,}\s/, '$1### ')
      .trimEnd();
    // A line that only held tags, an image or a separator leaves nothing behind.
    if (raw.trim() && (!text.trim() || /^\s*(-{3,}|\*{3,}|[-*+]|\d+\.)$/.test(text))) continue;

    // Notion nests lists by four spaces, Atlas by two.
    const indent = /^\s*/.exec(text)![0].replace(/\t/g, '    ').length;
    const isList = /^\s*([-*+]|\d+[.)])\s/.test(text);
    lines.push((isList ? '  '.repeat(Math.round(indent / 4)) : '') + text.trimStart());
  }
  endTable();

  const body = lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { body, dropped };
}

/** A page file: `# Title`, a block of `Key: value` lines for the database's columns, the body. */
export function splitPage(
  page: string,
  columns: readonly string[],
): { title: string; source: string } | null {
  const [first = '', ...rest] = page.replace(/^\uFEFF/, '').split(/\r?\n/);
  const heading = /^# (.*)$/.exec(first);
  if (!heading) return null;
  let start = 0;
  while (rest[start]?.trim() === '') start += 1;
  while (columns.some((column) => rest[start]?.startsWith(`${column}: `))) start += 1;
  return { title: heading[1]!.trim(), source: rest.slice(start).join('\n') };
}

/** The pages that are rows of the notes database, with that row's context and timestamps. */
export function parseNotionNotes(table: string[][], pages: readonly string[]): NotionNotesImport {
  const [rawHeader = [], ...rows] = table;
  const header = rawHeader.map((cell) => cell.replace(/^\uFEFF/, ''));
  const [name, created, modified, context] = [
    'Note',
    'Created Date',
    'Last Modified',
    'Work/Private',
  ].map((column) => header.indexOf(column));
  if ([name, created, modified, context].includes(-1)) {
    throw new Error(
      'Not a Notion notes export: expected Note, Created Date, Last Modified, Work/Private.',
    );
  }

  const sources = new Map<string, string>();
  for (const page of pages) {
    const split = splitPage(page, header);
    if (split) sources.set(split.title, split.source);
  }

  const result: NotionNotesImport = { notes: [], missing: [], droppedFiles: 0 };
  for (const row of rows) {
    const title = (row[name!] ?? '').trim();
    if (!title) continue;
    const source = sources.get(title);
    if (source === undefined) {
      result.missing.push(title);
      continue;
    }
    const createdAt = parseNotionTime(row[created!] ?? '');
    const updatedAt = parseNotionTime(row[modified!] ?? '');
    if (!createdAt || !updatedAt) throw new Error(`Unreadable date in the row of "${title}".`);
    const { body, dropped } = convertBody(source);
    result.droppedFiles += dropped;
    const label = (row[context!] ?? '').trim();
    result.notes.push({
      title,
      body,
      context: label === 'Work' ? 'work' : label === 'Private' ? 'private' : null,
      createdAt,
      updatedAt,
    });
  }
  return result;
}
