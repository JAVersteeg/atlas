/** The marker in front of a list line: a bullet, or the checkbox of a task. */
export interface ListMark {
  /** The white space the line starts with: how deep the line is nested. */
  indent: string;
  /** Only on a task. */
  checked?: boolean;
}

/** One line of notes in the editor, edited in its own input: a heading, a list line or a normal one. */
export interface NoteBlock {
  /** Stable while editing: the key of the block's input. */
  id: string;
  /** 0 for a normal line, else the number of `#`s it was given (1 to 6). */
  hashes: number;
  /** The line without its `#`, bullet or checkbox; never holds a line break. */
  text: string;
  /** Only on a list line, which is never a heading. */
  mark?: ListMark;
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
/** `[]` and a space typed at the start of a line, after a bullet or not: makes it a task. */
const TASK_SHORTCUT = /^(\s*)(?:[-*+] )?\[([ xX]?)\] (.*)$/;
/** The same without the space, which Enter turns into a task as well. */
const TASK_BEFORE_ENTER = /^(\s*)(?:[-*+] )?\[([ xX]?)\]$/;
/** `-` or `*` and a space typed at the start of a line: makes it a bullet. */
const BULLET_SHORTCUT = /^(\s*)[-*] (.*)$/;
const STORED_HEADING = /^\s*(#{1,6})\s(.*)$/;
const STORED_TASK = /^(\s*)[-*+]\s+\[([ xX])\](?:\s(.*))?$/;

/** A lone `-` is an empty bullet whose space was trimmed. */
const STORED_BULLET = /^(\s*)(?:[-*+]\s+(.*)|-)$/;

const taskMark = (indent: string, mark: string): ListMark => ({
  indent,
  checked: mark.toLowerCase() === 'x',
});

/** Stored notes as blocks, one per line: `# ` starts a heading, `- ` a bullet, `- [ ] ` a task. */
export function parseBlocks(raw: string, newId: NewId): NoteBlock[] {
  return raw.split(/\r?\n/).map((line) => {
    const task = STORED_TASK.exec(line);
    if (task) {
      return { id: newId(), hashes: 0, text: task[3] ?? '', mark: taskMark(task[1]!, task[2]!) };
    }
    const bullet = STORED_BULLET.exec(line);
    if (bullet) {
      return { id: newId(), hashes: 0, text: bullet[2] ?? '', mark: { indent: bullet[1]! } };
    }
    const heading = STORED_HEADING.exec(line);
    return heading
      ? { id: newId(), hashes: heading[1]!.length, text: heading[2]! }
      : { id: newId(), hashes: 0, text: line };
  });
}

/** Blocks back to the markdown that is stored. */
export function serializeBlocks(blocks: NoteBlock[]): string {
  return blocks
    .map(({ hashes, text, mark }) => {
      if (!mark) return hashes ? `${'#'.repeat(hashes)} ${text}` : text;
      const box = mark.checked === undefined ? '' : `[${mark.checked ? 'x' : ' '}] `;
      return `${mark.indent}- ${box}${text}`;
    })
    .join('\n');
}

/** The blocks with the task `id` checked, or unchecked again. */
export function toggleBlock(blocks: NoteBlock[], id: string): NoteBlock[] {
  return blocks.map((block) =>
    block.id === id && block.mark?.checked !== undefined
      ? { ...block, mark: { ...block.mark, checked: !block.mark.checked } }
      : block,
  );
}

function sharedPrefix(a: string, b: string): number {
  const max = Math.min(a.length, b.length);
  let index = 0;
  while (index < max && a.charCodeAt(index) === b.charCodeAt(index)) index++;
  return index;
}

/**
 * Enter on a list line without text: `[]` just typed becomes a task, and an empty bullet or task ends
 * the list. The first task of a list stays, so Enter right after `[] ` keeps its box. Null for any
 * other Enter, which splits the line.
 */
function enterOnEmptyLine(blocks: NoteBlock[], index: number, typed: string): BlockEdit | null {
  const block = blocks[index]!;
  const { id } = block;
  let line: NoteBlock;
  const isTask = block.mark?.checked !== undefined;
  if (block.mark && typed === '\n') {
    const followsTask = blocks[index - 1]?.mark?.checked !== undefined;
    if (isTask && !followsTask) return { blocks, caret: null };
    line = { id, hashes: 0, text: '' };
  } else {
    const box = !isTask && !block.hashes && typed.endsWith('\n') ? typed.slice(0, -1) : '';
    const match = TASK_BEFORE_ENTER.exec(box);
    if (!match) return null;
    const indent = (block.mark?.indent ?? '') + match[1]!;
    line = { id, hashes: 0, text: '', mark: taskMark(indent, match[2]!) };
  }
  return { blocks: blocks.map((item) => (item === block ? line : item)), caret: { id, at: 0 } };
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
 * caret. A line break (a paste, or Enter) splits the block, `#`s with a space typed at the start of a
 * line make it a heading of that level, `-` or `*` with a space a bullet, and `[]` with a space or
 * Enter a task; those edits say where the caret goes.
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

  const entered = enterOnEmptyLine(blocks, index, typed);
  if (entered) return entered;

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

  const isSplit = parts.length === 2;
  const splitHeading = block.hashes > 0 && isSplit;
  const isTask = block.mark?.checked !== undefined;
  const nextMark = block.mark && isTask ? { ...block.mark, checked: false } : block.mark;
  // A paste into an empty line brings its own markers.
  const isPasteInEmpty = parts.length > 1 && before === '';
  let caret: Caret | null = null;
  const made = parts.map((text, part): NoteBlock => {
    // Enter at the end of a heading starts a normal line; at its start, the empty line above is one.
    let hashes = part === 0 ? block.hashes : 0;
    if (splitHeading) {
      if (part === 0 && text === '') hashes = 0;
      if (part === 1 && text !== '') hashes = block.hashes;
    }
    // Enter in a list line makes another; a new task is open, the text that was checked stays so.
    let mark = part === 0 ? block.mark : undefined;
    if (isSplit) mark = (parts[0] === '') === (part === 0) ? nextMark : block.mark;
    let line: NoteBlock = { id: part === caretPart ? block.id : newId(), hashes, text };
    if (mark) line.mark = mark;
    let removed = 0;
    const marker = mark ? null : MARKER.exec(text);
    // Only a marker typed now counts, not one the line's text already started with.
    if (marker && !(part === 0 && MARKER.test(before))) {
      line = { ...line, hashes: marker[1]!.length, text: marker[2]! };
      removed = marker[1]!.length + 1;
    }
    // The line keeps the marker it has, but a bullet can still get a box.
    const isMarked = part === 0 && mark !== undefined && !isPasteInEmpty;
    const box = line.hashes || (isMarked && isTask) ? null : TASK_SHORTCUT.exec(text);
    const bullet = line.hashes || isMarked || box ? null : BULLET_SHORTCUT.exec(text);
    if (box && !(part === 0 && TASK_SHORTCUT.test(before))) {
      const indent = (isMarked ? mark!.indent : '') + box[1]!;
      line = { ...line, text: box[3]!, mark: taskMark(indent, box[2]!) };
      removed = text.length - line.text.length;
    } else if (bullet && !(part === 0 && BULLET_SHORTCUT.test(before))) {
      line = { ...line, text: bullet[2]!, mark: { indent: bullet[1]! } };
      removed = text.length - line.text.length;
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
 * with `cut` in front of it (moved to the lines above, or a marker), or without `added` (the
 * line joined onto it).
 */
export interface Spill {
  id: string;
  /** The input's text as it last reported it. */
  text: string;
  cut: string;
  added: string;
  /** Where the caret is in `text`; it only matters with `added`. */
  caret: number;
}

/** How an input's text differs from its line, if the line's text is still in it. */
export function inputSpill(
  id: string,
  inputText: string,
  blocks: NoteBlock[],
  caret = 0,
): Spill | null {
  const text = blocks.find((block) => block.id === id)?.text;
  if (text === undefined || text === inputText) return null;
  if (inputText.endsWith(text)) {
    return {
      id,
      text: inputText,
      cut: inputText.slice(0, inputText.length - text.length),
      added: '',
      caret,
    };
  }
  if (text.endsWith(inputText)) {
    const added = text.slice(0, text.length - inputText.length);
    return { id, text: inputText, cut: '', added, caret };
  }
  return null;
}

/**
 * The input's caret moved to `end`. A caret before the end of the cut-off part can only be in the
 * line's own text, and so can one behind the added part or past the end of the old text: the input
 * shows the line now, so the spill is over.
 */
export function spillAfterCaret(spill: Spill | null, id: string, end: number): Spill | null {
  if (spill?.id !== id) return spill;
  const showsLine = spill.added
    ? end === spill.added.length + spill.caret || end > spill.text.length
    : end < spill.cut.length;
  return showsLine ? null : spill;
}

/** How many characters typing changed to turn `before` into `typed`. */
function typedSize(before: string, typed: string): number {
  const shortest = Math.min(before.length, typed.length);
  const prefix = sharedPrefix(before, typed);
  const kept = prefix + sharedSuffix(before, typed, shortest - prefix);
  return Math.max(before.length, typed.length) - kept;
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
      // The line break was deleted again: the line joins the one above, as with Backspace, or an
      // empty list line loses its marker.
      const line = blocks.find((block) => block.id === id);
      const edit = line?.mark && !line.text ? backspaceAtStart(blocks, id) : joinAbove(blocks, id);
      return { edit, spill: inputSpill(id, typed, edit.blocks) };
    }
    if (spill.cut && typed.startsWith(spill.cut)) text = typed.slice(spill.cut.length);
    else if (spill.added && !typed.startsWith(spill.added)) {
      // A key changes one character, so whichever text is closest is the one the input showed.
      const showsLine = typedSize(spill.added + spill.text, typed) < typedSize(spill.text, typed);
      if (!showsLine) text = spill.added + typed;
    }
  }
  const shown = spill?.id === id ? spill.text : (blocks.find((b) => b.id === id)?.text ?? '');
  const edit = changeBlockText(blocks, id, text, newId);
  return { edit, spill: inputSpill(id, typed, edit.blocks, typingEnd(shown, typed)) };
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
  const isAboveEmpty = above.text === '';
  // A marker survives the join, from either line.
  const mark = isAboveEmpty ? (block.mark ?? above.mark) : above.mark;
  const hashes = mark ? 0 : isAboveEmpty ? block.hashes : above.hashes;
  const joined: NoteBlock = { id: block.id, hashes, text: above.text + block.text };
  if (mark) joined.mark = mark;
  return {
    blocks: [...blocks.slice(0, index - 1), joined, ...blocks.slice(index + 1)],
    caret: { id: block.id, at: above.text.length },
  };
}

/**
 * Backspace with the caret at the very start of a block: a heading or list line becomes a normal line
 * first, a normal line joins the one above it (into this block, whose input keeps the caret).
 */
export function backspaceAtStart(blocks: NoteBlock[], id: string): BlockEdit {
  const block = blocks.find((item) => item.id === id);
  if (!block) return { blocks, caret: null };
  if (block.hashes > 0 || block.mark) {
    const plain: NoteBlock = { id, hashes: 0, text: block.text };
    return {
      blocks: blocks.map((item) => (item === block ? plain : item)),
      caret: null,
    };
  }
  return joinAbove(blocks, id);
}
