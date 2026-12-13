/** One line of notes in the editor, edited in its own input: a heading or a normal line. */
export interface NoteBlock {
  /** Stable while editing: the key of the block's input. */
  id: string;
  /** 0 for a normal line, else the number of `#`s it was given (1 to 6). */
  hashes: number;
  /** The line without its `#` marker; never holds a line break. */
  text: string;
}

/** After an edit: the block to focus and where its caret goes. */
export interface Caret {
  id: string;
  at: number;
}

export interface BlockEdit {
  blocks: NoteBlock[];
  /** Null when the input that was typed in keeps the caret itself. */
  caret: Caret | null;
}

export type NewId = () => string;

/** `#`s and a space typed at the start of a line: the shortcut that makes it a heading. */
const MARKER = /^(#{1,6}) (.*)$/;
const STORED_HEADING = /^\s*(#{1,6})\s(.*)$/;

/** Stored notes as blocks, one per line; `# ` at the start of a line makes it a heading. */
export function parseBlocks(raw: string, newId: NewId): NoteBlock[] {
  return raw.split(/\r?\n/).map((line) => {
    const heading = STORED_HEADING.exec(line);
    return heading
      ? { id: newId(), hashes: heading[1]!.length, text: heading[2]! }
      : { id: newId(), hashes: 0, text: line };
  });
}

/** Blocks back to the markdown that is stored. */
export function serializeBlocks(blocks: NoteBlock[]): string {
  return blocks
    .map((block) => (block.hashes ? `${'#'.repeat(block.hashes)} ${block.text}` : block.text))
    .join('\n');
}

function sharedPrefix(a: string, b: string): number {
  const max = Math.min(a.length, b.length);
  let index = 0;
  while (index < max && a.charCodeAt(index) === b.charCodeAt(index)) index++;
  return index;
}

function sharedSuffix(a: string, b: string, max: number): number {
  let index = 0;
  while (index < max && a.charCodeAt(a.length - 1 - index) === b.charCodeAt(b.length - 1 - index)) {
    index++;
  }
  return index;
}

/** Where typing that turned `before` into `typed` ended in `typed`. */
function typingEnd(before: string, typed: string): number {
  const prefix = sharedPrefix(before, typed);
  return typed.length - sharedSuffix(before, typed, Math.min(before.length, typed.length) - prefix);
}

/**
 * A block's new text as its input reports it. Typing only updates the text, and the input keeps its
 * caret. A line break (a paste, or Enter) splits the block, and `#`s with a space typed at the start
 * of a line make it a heading of that level; those edits say where the caret goes.
 *
 * The block keeps the part the typing ended in, so the input typed in stays the one with the caret;
 * the parts before it become new blocks above it.
 *
 * `typedEnd` is where the typing ended in `typed`; without it, it is read from the difference.
 */
export function changeBlockText(
  blocks: NoteBlock[],
  id: string,
  typed: string,
  newId: NewId,
  typedEnd?: number,
): BlockEdit {
  const index = blocks.findIndex((block) => block.id === id);
  const block = blocks[index];
  if (!block || typed === block.text) return { blocks, caret: null };

  const before = block.text;
  const parts = typed.split('\n');
  // The part the typing ended in (after a typed line break: the next one), and where in it.
  let caretPart = parts.length - 1;
  let at = typedEnd ?? typingEnd(before, typed);
  for (const [part, text] of parts.entries()) {
    if (at <= text.length) {
      caretPart = part;
      break;
    }
    at -= text.length + 1;
  }

  const splitHeading = block.hashes > 0 && parts.length === 2;
  let caret: Caret | null = null;
  const made = parts.map((text, part): NoteBlock => {
    // Enter at the end of a heading starts a normal line; at its start, the empty line above is one.
    let hashes = part === 0 ? block.hashes : 0;
    if (splitHeading) {
      if (part === 0 && text === '') hashes = 0;
      if (part === 1 && text !== '') hashes = block.hashes;
    }
    let line: NoteBlock = { id: part === caretPart ? block.id : newId(), hashes, text };
    let removed = 0;
    const marker = MARKER.exec(text);
    // Only a marker typed now counts, not one the line's text already started with.
    if (marker && !(part === 0 && MARKER.test(before))) {
      line = { ...line, hashes: marker[1]!.length, text: marker[2]! };
      removed = marker[1]!.length + 1;
    }
    if (part === caretPart && (parts.length > 1 || removed > 0)) {
      caret = { id: line.id, at: Math.max(0, at - removed) };
    }
    return line;
  });

  return {
    blocks: [...blocks.slice(0, index), ...made, ...blocks.slice(index + 1)],
    caret,
  };
}

/**
 * A line the editor changed while its input may still show the old text: React Native replaces it
 * a moment later, unless a key reaches the input first. Until then the input's text is the line
 * with `cut` in front of it (moved to the lines above, or a `#` marker), or without `added` (the
 * line joined onto it).
 */
export interface Spill {
  id: string;
  /** The input's text as it last reported it. */
  text: string;
  cut: string;
  added: string;
}

/** How an input's text differs from its line, if the line's text is still in it. */
export function inputSpill(id: string, inputText: string, blocks: NoteBlock[]): Spill | null {
  const text = blocks.find((block) => block.id === id)?.text;
  if (text === undefined || text === inputText) return null;
  if (inputText.endsWith(text)) {
    return {
      id,
      text: inputText,
      cut: inputText.slice(0, inputText.length - text.length),
      added: '',
    };
  }
  if (text.endsWith(inputText)) {
    return { id, text: inputText, cut: '', added: text.slice(0, text.length - inputText.length) };
  }
  return null;
}

/**
 * The input's caret moved to `end`. A caret before the end of the cut-off part can only be in the
 * line's own text: the input shows that now, so the spill is over.
 */
export function spillAfterCaret(spill: Spill | null, id: string, end: number): Spill | null {
  return spill?.id === id && end < spill.cut.length ? null : spill;
}

/**
 * A block's input reports new text, as in `changeBlockText`. While the input still shows text the
 * editor has changed (`spill`), the new text is read against what the input showed.
 */
export function typeInBlock(
  blocks: NoteBlock[],
  id: string,
  typed: string,
  newId: NewId,
  spill: Spill | null,
): { edit: BlockEdit; spill: Spill | null } {
  // The keyboard can report the input's text again unchanged (after the editor replaced it).
  if (spill?.id === id && typed === spill.text) return { edit: { blocks, caret: null }, spill };
  let text = typed;
  if (spill?.id === id) {
    const rest = spill.text.slice(spill.cut.length);
    if (spill.cut.endsWith('\n') && typed === spill.cut.slice(0, -1) + rest) {
      // The line break was deleted again: the line joins the one above, as with Backspace.
      const edit = joinAbove(blocks, id);
      return { edit, spill: inputSpill(id, typed, edit.blocks) };
    }
    if (spill.cut && typed.startsWith(spill.cut)) text = typed.slice(spill.cut.length);
    else if (spill.added && !typed.startsWith(spill.added)) text = spill.added + typed;
  }
  const edit = changeBlockText(blocks, id, text, newId);
  return { edit, spill: inputSpill(id, typed, edit.blocks) };
}

/** Enter in a block: it splits at the selection. */
export function pressEnter(
  blocks: NoteBlock[],
  id: string,
  selection: { start: number; end: number },
  newId: NewId,
): BlockEdit {
  const block = blocks.find((item) => item.id === id);
  if (!block) return { blocks, caret: null };
  const start = Math.min(selection.start, block.text.length);
  const end = Math.min(Math.max(selection.end, start), block.text.length);
  const typed = `${block.text.slice(0, start)}\n${block.text.slice(end)}`;
  return changeBlockText(blocks, id, typed, newId, start + 1);
}

/** The line above joins onto the start of this one; an empty line above leaves its style alone. */
function joinAbove(blocks: NoteBlock[], id: string): BlockEdit {
  const index = blocks.findIndex((block) => block.id === id);
  const block = blocks[index];
  const above = blocks[index - 1];
  if (!block || !above) return { blocks, caret: null };
  const hashes = above.text === '' ? block.hashes : above.hashes;
  return {
    blocks: [
      ...blocks.slice(0, index - 1),
      { id: block.id, hashes, text: above.text + block.text },
      ...blocks.slice(index + 1),
    ],
    caret: { id: block.id, at: above.text.length },
  };
}

/**
 * Backspace with the caret at the very start of a block: a heading becomes a normal line first, a
 * normal line joins the one above it (into this block, whose input keeps the caret).
 */
export function backspaceAtStart(blocks: NoteBlock[], id: string): BlockEdit {
  const block = blocks.find((item) => item.id === id);
  if (!block) return { blocks, caret: null };
  if (block.hashes > 0) {
    return {
      blocks: blocks.map((item) => (item === block ? { ...item, hashes: 0 } : item)),
      caret: null,
    };
  }
  return joinAbove(blocks, id);
}
