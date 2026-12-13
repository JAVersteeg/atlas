/** A run of text with one style; `href` makes it a link. */
export interface Span {
  text: string;
  bold?: boolean;
  italic?: boolean;
  href?: string;
}

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3; spans: Span[] }
  | { type: 'bullet'; depth: number; spans: Span[] }
  | { type: 'numbered'; depth: number; number: string; spans: Span[] }
  | { type: 'paragraph'; spans: Span[] }
  | { type: 'blank' };

/** Nesting deeper than this is drawn at this depth. */
const MAX_DEPTH = 3;

// Link, bare URL, bold, italic: the first that matches earliest in the text wins.
const INLINE =
  /\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)|(https?:\/\/[^\s<>]*[^\s<>.,;:!?)])|\*\*(.+?)\*\*|\*([^\s*](?:.*?[^\s*])?)\*/g;

function parseInline(text: string, style: Omit<Span, 'text'> = {}): Span[] {
  const spans: Span[] = [];
  const plain = (end: number, from: number) => {
    if (end > from) spans.push({ ...style, text: text.slice(from, end) });
  };
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    plain(match.index, last);
    const [whole, label, linkUrl, url, bold, italic] = match;
    if (label !== undefined && linkUrl !== undefined) {
      spans.push(...parseInline(label, { ...style, href: linkUrl }));
    } else if (url !== undefined) {
      spans.push({ ...style, text: url, href: url });
    } else if (bold !== undefined) {
      spans.push(...parseInline(bold, { ...style, bold: true }));
    } else if (italic !== undefined) {
      spans.push(...parseInline(italic, { ...style, italic: true }));
    }
    last = match.index + whole.length;
  }
  plain(text.length, last);
  return spans;
}

const HEADING = /^\s*(#{1,6})\s+(.*)$/;
const BULLET = /^(\s*)[-*+]\s+(.*)$/;
const NUMBERED = /^(\s*)(\d+)[.)]\s+(.*)$/;

const depthOf = (indent: string) =>
  Math.min(MAX_DEPTH, Math.floor(indent.replace(/\t/g, '  ').length / 2));

function parseLine(line: string): MarkdownBlock {
  const heading = HEADING.exec(line);
  if (heading) {
    const level = Math.min(3, heading[1]!.length) as 1 | 2 | 3;
    return { type: 'heading', level, spans: parseInline(heading[2]!.trim()) };
  }
  const bullet = BULLET.exec(line);
  if (bullet) return { type: 'bullet', depth: depthOf(bullet[1]!), spans: parseInline(bullet[2]!) };
  const numbered = NUMBERED.exec(line);
  if (numbered) {
    return {
      type: 'numbered',
      depth: depthOf(numbered[1]!),
      number: numbered[2]!,
      spans: parseInline(numbered[3]!),
    };
  }
  return { type: 'paragraph', spans: parseInline(line.trim()) };
}

/**
 * Notes as blocks: headings (`#`), bullets (`-`, `*`, `+`), numbered lists (`1.`) and paragraphs,
 * with bold, italic and links inside. One block per line, blank lines too, so block `n` is line `n`.
 */
export function parseMarkdown(source: string): MarkdownBlock[] {
  return source
    .split(/\r?\n/)
    .map((line): MarkdownBlock => (line.trim() ? parseLine(line) : { type: 'blank' }));
}
