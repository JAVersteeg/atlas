import { describe, expect, it } from 'vitest';

import {
  backspaceAtStart,
  changeBlockText,
  inputSpill,
  parseBlocks,
  pressEnter,
  serializeBlocks,
  spillAfterCaret,
  toggleBlock,
  typeInBlock,
  type NoteBlock,
} from '@/features/notes/noteBlocks';

function ids() {
  let count = 0;
  return () => `n${++count}`;
}

const block = (id: string, text: string, hashes = 0): NoteBlock => ({ id, hashes, text });
const task = (id: string, text: string, checked = false, indent = ''): NoteBlock => ({
  id,
  hashes: 0,
  text,
  mark: { indent, checked },
});
const bullet = (id: string, text: string, indent = ''): NoteBlock => ({
  id,
  hashes: 0,
  text,
  mark: { indent },
});

describe('parseBlocks / serializeBlocks', () => {
  it('makes one block per line and round-trips', () => {
    const raw = '# Titel\nregel\n\n### Klein\n- punt';
    const blocks = parseBlocks(raw, ids());
    expect(blocks.map(({ hashes, text }) => [hashes, text])).toEqual([
      [1, 'Titel'],
      [0, 'regel'],
      [0, ''],
      [3, 'Klein'],
      [0, 'punt'],
    ]);
    expect(serializeBlocks(blocks)).toBe(raw);
  });

  it('reads tasks apart from their box, and writes them back', () => {
    const raw = '- [ ] melk\n  - [x] brood\n- [ ] ';
    const blocks = parseBlocks(raw, ids());
    expect(blocks).toEqual([task('n1', 'melk'), task('n2', 'brood', true, '  '), task('n3', '')]);
    expect(serializeBlocks(blocks)).toBe(raw);
    expect(serializeBlocks(toggleBlock(blocks, 'n2'))).toBe('- [ ] melk\n  - [ ] brood\n- [ ] ');
    // Saving trims the space behind an empty last box.
    expect(parseBlocks('- [ ]', ids())).toEqual([task('n1', '')]);
  });

  it('reads bullets apart from their marker, and writes them with a dash', () => {
    const blocks = parseBlocks('- een\n  * twee\n-\n-geen', ids());
    expect(blocks).toEqual([
      bullet('n1', 'een'),
      bullet('n2', 'twee', '  '),
      bullet('n3', ''),
      block('n4', '-geen'),
    ]);
    expect(serializeBlocks(blocks)).toBe('- een\n  - twee\n- \n-geen');
    expect(toggleBlock(blocks, 'n1')).toEqual(blocks);
  });

  it('gives empty notes one empty line', () => {
    expect(parseBlocks('', ids())).toEqual([block('n1', '')]);
  });
});

describe('changeBlockText', () => {
  const lines = [block('a', 'eerste'), block('b', 'Tit', 1)];

  it('only changes the text while typing, leaving the caret to the input', () => {
    expect(changeBlockText(lines, 'b', 'Titel', ids())).toEqual({
      blocks: [lines[0], block('b', 'Titel', 1)],
      caret: null,
    });
  });

  it.each(['-', '*'])('turns a typed "%s " into a bullet at once', (sign) => {
    expect(changeBlockText([block('a', sign)], 'a', `${sign} `, ids())).toEqual({
      blocks: [bullet('a', '')],
      caret: { id: 'a', at: 0 },
    });
    expect(changeBlockText([block('a', `  ${sign}melk`)], 'a', `  ${sign} melk`, ids())).toEqual({
      blocks: [bullet('a', 'melk', '  ')],
      caret: { id: 'a', at: 0 },
    });
  });

  it('leaves a dash or star elsewhere alone', () => {
    for (const typed of ['a - ', '2 * ', '-- ', '-5', '**vet** ']) {
      const edit = changeBlockText([block('a', typed.slice(0, -1))], 'a', typed, ids());
      expect(edit.blocks).toEqual([block('a', typed)]);
    }
    expect(changeBlockText([block('a', '-', 1)], 'a', '- ', ids()).blocks).toEqual([
      block('a', '- ', 1),
    ]);
    expect(changeBlockText([bullet('a', '-')], 'a', '- ', ids()).blocks).toEqual([
      bullet('a', '- '),
    ]);
  });

  it('gives a bullet a checkbox when "[] " is typed in it', () => {
    const typed = changeBlockText([bullet('a', '[]', '  ')], 'a', '[] ', ids());
    expect(typed.blocks).toEqual([task('a', '', false, '  ')]);
    const entered = changeBlockText([bullet('a', '[]')], 'a', '[]\n', ids());
    expect(entered.blocks).toEqual([task('a', '')]);
  });

  it('turns a typed "[] " into a checkbox, with the caret at the start of its text', () => {
    expect(changeBlockText([block('a', '[]')], 'a', '[] ', ids())).toEqual({
      blocks: [task('a', '')],
      caret: { id: 'a', at: 0 },
    });
    expect(changeBlockText([block('a', '  - []melk')], 'a', '  - [] melk', ids())).toEqual({
      blocks: [task('a', 'melk', false, '  ')],
      caret: { id: 'a', at: 0 },
    });
    expect(changeBlockText([block('a', '- [x]')], 'a', '- [x] ', ids()).blocks).toEqual([
      task('a', '', true),
    ]);
  });

  it('turns "[]" and Enter into a checkbox on the same line', () => {
    expect(changeBlockText([block('a', '[]')], 'a', '[]\n', ids())).toEqual({
      blocks: [task('a', '')],
      caret: { id: 'a', at: 0 },
    });
  });

  it('keeps the checkbox when Enter follows "[] ", unless it ends a list', () => {
    const first = [block('a', 'x'), task('b', '')];
    expect(changeBlockText(first, 'b', '\n', ids())).toEqual({ blocks: first, caret: null });
    expect(changeBlockText([task('a', 'x'), task('b', '')], 'b', '\n', ids())).toEqual({
      blocks: [task('a', 'x'), block('b', '')],
      caret: { id: 'b', at: 0 },
    });
  });

  it('keeps a first checkbox under a bullet on Enter', () => {
    const lines = [bullet('a', 'x'), task('b', '')];
    expect(changeBlockText(lines, 'b', '\n', ids()).blocks).toBe(lines);
  });

  it('makes bullets of pasted lines, also in an empty bullet', () => {
    for (const start of [block('a', ''), bullet('a', '')]) {
      expect(changeBlockText([start], 'a', '- een\n* twee\n- drie', ids()).blocks).toEqual([
        bullet('n1', 'een'),
        bullet('n2', 'twee'),
        bullet('a', 'drie'),
      ]);
    }
  });

  it('makes tasks of pasted task lines', () => {
    const pasted = '- [ ] een\n  - [x] twee\ndrie';
    expect(changeBlockText([block('a', '')], 'a', pasted, ids()).blocks).toEqual([
      task('n1', 'een'),
      task('n2', 'twee', true, '  '),
      block('a', 'drie'),
    ]);
  });

  it('leaves "[] " alone inside a line, in a heading, and when it was already there', () => {
    const inside = changeBlockText([block('a', 'x[]')], 'a', 'x[] ', ids());
    expect(inside.blocks[0]!.text).toBe('x[] ');
    const heading = changeBlockText([block('a', '[]', 1)], 'a', '[] ', ids());
    expect(heading.blocks[0]!.text).toBe('[] ');
    const stored = changeBlockText([block('a', '[] oud')], 'a', '[] oude', ids());
    expect(stored.blocks[0]!.text).toBe('[] oude');
  });

  it('keeps the task when the next key still comes with the text from before it', () => {
    const first = typeInBlock([block('a', '[]')], 'a', '[] ', ids(), null);
    const next = typeInBlock(first.edit.blocks, 'a', '[] m', ids(), first.spill);
    expect(next.edit.blocks).toEqual([task('a', 'm')]);
    const dash = typeInBlock([block('a', '-')], 'a', '- ', ids(), null);
    expect(typeInBlock(dash.edit.blocks, 'a', '- m', ids(), dash.spill).edit.blocks).toEqual([
      bullet('a', 'm'),
    ]);
    const entered = typeInBlock([block('a', '[]')], 'a', '[]\n', ids(), null);
    expect(
      typeInBlock(entered.edit.blocks, 'a', '[]\nm', ids(), entered.spill).edit.blocks,
    ).toEqual([task('a', 'm')]);
  });

  it('turns a typed "# " into a heading with the caret at its start', () => {
    expect(changeBlockText([block('a', '#')], 'a', '# ', ids())).toEqual({
      blocks: [block('a', '', 1)],
      caret: { id: 'a', at: 0 },
    });
    expect(changeBlockText([block('a', '#Titel')], 'a', '# Titel', ids())).toEqual({
      blocks: [block('a', 'Titel', 1)],
      caret: { id: 'a', at: 0 },
    });
  });

  it('changes the level when #s and a space are typed at the start of a heading', () => {
    expect(changeBlockText([block('a', '##Titel', 1)], 'a', '## Titel', ids())).toEqual({
      blocks: [block('a', 'Titel', 2)],
      caret: { id: 'a', at: 0 },
    });
  });

  it('leaves a marker the text already started with alone', () => {
    expect(changeBlockText([block('a', '# a', 2)], 'a', '# ab', ids()).blocks).toEqual([
      block('a', '# ab', 2),
    ]);
  });

  it('splits a paste with line breaks and converts its headings', () => {
    expect(changeBlockText([block('a', 'x')], 'a', 'x# Een\ntekst\n## Twee', ids())).toEqual({
      blocks: [block('n1', 'x# Een'), block('n2', 'tekst'), block('a', 'Twee', 2)],
      caret: { id: 'a', at: 4 },
    });
  });

  it('puts the caret after a paste that ends inside the old text', () => {
    expect(changeBlockText([block('a', 'abcd')], 'a', 'ab1\n2cd', ids())).toEqual({
      blocks: [block('n1', 'ab1'), block('a', '2cd')],
      caret: { id: 'a', at: 1 },
    });
  });
});

describe('typeInBlock', () => {
  it('remembers what the input still shows above the line after a split', () => {
    expect(typeInBlock([block('a', 'Abc')], 'a', 'Ab\nc', ids(), null)).toEqual({
      edit: { blocks: [block('n1', 'Ab'), block('a', 'c')], caret: { id: 'a', at: 0 } },
      spill: { id: 'a', text: 'Ab\nc', cut: 'Ab\n', added: '', caret: 3 },
    });
  });

  it('reads keys typed before the input caught up against what it showed', () => {
    const newId = ids();
    const first = typeInBlock([block('a', 'Regel')], 'a', 'Regel\n', newId, null);
    const second = typeInBlock(first.edit.blocks, 'a', 'Regel\nyz', newId, first.spill);
    expect(second.edit.blocks).toEqual([block('n1', 'Regel'), block('a', 'yz')]);
    const third = typeInBlock(second.edit.blocks, 'a', 'Regel\nyz\n', newId, second.spill);
    expect(third.edit).toEqual({
      blocks: [block('n1', 'Regel'), block('n2', 'yz'), block('a', '')],
      caret: { id: 'a', at: 0 },
    });
    expect(third.spill).toMatchObject({ cut: 'Regel\nyz\n' });
  });

  it('joins the line above again when the line break is deleted before the input caught up', () => {
    const first = typeInBlock([block('a', 'Regel')], 'a', 'Regel\n', ids(), null);
    expect(typeInBlock(first.edit.blocks, 'a', 'Regel', ids(), first.spill)).toEqual({
      edit: { blocks: [block('a', 'Regel')], caret: { id: 'a', at: 5 } },
      spill: null,
    });
  });

  it('puts a joined line back in front of keys typed before the input caught up', () => {
    const joined = backspaceAtStart([block('n1', 'Regel'), block('a', 'tekst')], 'a');
    const spill = inputSpill('a', 'tekst', joined.blocks);
    expect(spill).toEqual({ id: 'a', text: 'tekst', cut: '', added: 'Regel', caret: 0 });
    expect(typeInBlock(joined.blocks, 'a', ' tekst', ids(), spill).edit.blocks).toEqual([
      block('a', 'Regel tekst'),
    ]);
  });

  it('deletes from a joined line once the input shows it', () => {
    // Enter after a bullet, Backspace twice (the bullet, then the line), and one more Backspace.
    const entered = pressEnter([bullet('a', 'melk')], 'a', { start: 4, end: 4 }, ids());
    const plain = backspaceAtStart(entered.blocks, 'a');
    const joined = backspaceAtStart(plain.blocks, 'a');
    expect(joined.blocks).toEqual([bullet('a', 'melk')]);
    const spill = inputSpill('a', '', joined.blocks);

    const shown = spillAfterCaret(spill, 'a', 4);
    expect(typeInBlock(joined.blocks, 'a', 'mel', ids(), shown).edit.blocks).toEqual([
      bullet('a', 'mel'),
    ]);
    // Also when the caret was never reported.
    expect(typeInBlock(joined.blocks, 'a', 'mel', ids(), spill).edit.blocks).toEqual([
      bullet('a', 'mel'),
    ]);
  });

  it('can empty a joined line of one character', () => {
    const joined = backspaceAtStart([bullet('n1', 'm'), block('a', '')], 'a');
    const shown = spillAfterCaret(inputSpill('a', '', joined.blocks), 'a', 1);
    expect(typeInBlock(joined.blocks, 'a', '', ids(), shown).edit.blocks).toEqual([
      bullet('a', ''),
    ]);
  });

  it('keeps the joined line while the caret is still in the old text', () => {
    const joined = backspaceAtStart([block('n1', 'ab'), block('a', 'tekst')], 'a');
    const spill = inputSpill('a', 'tekst', joined.blocks);
    const first = typeInBlock(joined.blocks, 'a', 'xtekst', ids(), spill);
    // Two keys typed before the input caught up: its caret is at 1, then at 2.
    const second = typeInBlock(
      first.edit.blocks,
      'a',
      'xytekst',
      ids(),
      spillAfterCaret(first.spill, 'a', 1),
    );
    const still = spillAfterCaret(second.spill, 'a', 2);
    expect(typeInBlock(second.edit.blocks, 'a', 'xyztekst', ids(), still).edit.blocks).toEqual([
      block('a', 'abxyztekst'),
    ]);
  });

  it('ignores the same text reported again', () => {
    const first = typeInBlock([block('a', 'Regel')], 'a', 'Regel\n', ids(), null);
    expect(typeInBlock(first.edit.blocks, 'a', 'Regel\n', ids(), first.spill)).toEqual({
      edit: { blocks: first.edit.blocks, caret: null },
      spill: first.spill,
    });
  });

  it('ends the spill once the caret is back in the line itself', () => {
    const first = typeInBlock([block('a', '')], 'a', '\n', ids(), null);
    expect(spillAfterCaret(first.spill, 'a', 1)).toBe(first.spill);
    expect(spillAfterCaret(first.spill, 'a', 0)).toBeNull();
    // So a second Enter on the new empty line splits again.
    expect(typeInBlock(first.edit.blocks, 'a', '\n', ids(), null).edit.blocks).toHaveLength(3);
  });

  it('types normally once the input shows the line again', () => {
    const first = typeInBlock([block('a', 'Regel')], 'a', 'Regel\n', ids(), null);
    expect(typeInBlock(first.edit.blocks, 'a', 'x', ids(), first.spill)).toEqual({
      edit: { blocks: [block('n1', 'Regel'), block('a', 'x')], caret: null },
      spill: null,
    });
  });
});

describe('pressEnter', () => {
  it('splits a line at the caret; the line keeps the part after it', () => {
    expect(pressEnter([block('a', 'Titel')], 'a', { start: 2, end: 2 }, ids())).toEqual({
      blocks: [block('n1', 'Ti'), block('a', 'tel')],
      caret: { id: 'a', at: 0 },
    });
  });

  it('replaces a selection', () => {
    expect(pressEnter([block('a', 'abcdef')], 'a', { start: 2, end: 4 }, ids()).blocks).toEqual([
      block('n1', 'ab'),
      block('a', 'ef'),
    ]);
  });

  it('starts a normal line after a heading, and keeps the heading when it moves down', () => {
    expect(pressEnter([block('a', 'Titel', 1)], 'a', { start: 5, end: 5 }, ids()).blocks).toEqual([
      block('n1', 'Titel', 1),
      block('a', ''),
    ]);
    expect(pressEnter([block('a', 'Titel', 1)], 'a', { start: 0, end: 0 }, ids()).blocks).toEqual([
      block('n1', ''),
      block('a', 'Titel', 1),
    ]);
    expect(pressEnter([block('a', 'Titel', 2)], 'a', { start: 2, end: 2 }, ids()).blocks).toEqual([
      block('n1', 'Ti', 2),
      block('a', 'tel', 2),
    ]);
  });
});

describe('pressEnter in a bullet', () => {
  it('starts another bullet at the same depth, and ends the list on an empty one', () => {
    const next = pressEnter([bullet('a', 'melk', '  ')], 'a', { start: 4, end: 4 }, ids());
    expect(next.blocks).toEqual([bullet('n1', 'melk', '  '), bullet('a', '', '  ')]);
    expect(pressEnter(next.blocks, 'a', { start: 0, end: 0 }, ids())).toEqual({
      blocks: [bullet('n1', 'melk', '  '), block('a', '')],
      caret: { id: 'a', at: 0 },
    });
  });

  it('splits a bullet in two', () => {
    expect(pressEnter([bullet('a', 'abcd')], 'a', { start: 2, end: 2 }, ids()).blocks).toEqual([
      bullet('n1', 'ab'),
      bullet('a', 'cd'),
    ]);
  });
});

describe('pressEnter in a task', () => {
  it('starts another open task, at the same depth', () => {
    const line = [task('a', 'melk', true, '  ')];
    expect(pressEnter(line, 'a', { start: 4, end: 4 }, ids())).toEqual({
      blocks: [task('n1', 'melk', true, '  '), task('a', '', false, '  ')],
      caret: { id: 'a', at: 0 },
    });
  });

  it('puts an open task above when pressed at the start', () => {
    const line = [task('a', 'melk', true)];
    expect(pressEnter(line, 'a', { start: 0, end: 0 }, ids()).blocks).toEqual([
      task('n1', ''),
      task('a', 'melk', true),
    ]);
  });
});

describe('backspaceAtStart', () => {
  it('takes the bullet off first', () => {
    expect(backspaceAtStart([bullet('a', 'x'), bullet('b', 'melk')], 'b').blocks).toEqual([
      bullet('a', 'x'),
      block('b', 'melk'),
    ]);
  });

  it('takes the box off a task first, then joins the line above', () => {
    const plain = backspaceAtStart([task('a', 'melk'), task('b', 'brood')], 'b');
    expect(plain).toEqual({ blocks: [task('a', 'melk'), block('b', 'brood')], caret: null });
    expect(backspaceAtStart(plain.blocks, 'b')).toEqual({
      blocks: [task('b', 'melkbrood')],
      caret: { id: 'b', at: 4 },
    });
  });

  it('turns a heading into a normal line first', () => {
    expect(backspaceAtStart([block('a', 'x'), block('b', 'Titel', 1)], 'b')).toEqual({
      blocks: [block('a', 'x'), block('b', 'Titel')],
      caret: null,
    });
  });

  it('joins a normal line to the one above, with the caret at the join', () => {
    expect(backspaceAtStart([block('a', 'Kop', 1), block('b', 'tekst')], 'b')).toEqual({
      blocks: [block('b', 'Koptekst', 1)],
      caret: { id: 'b', at: 3 },
    });
  });

  it('keeps the style of a line when the empty line above it goes', () => {
    expect(backspaceAtStart([block('a', '', 1), block('b', 'tekst')], 'b').blocks).toEqual([
      block('b', 'tekst'),
    ]);
  });

  it('does nothing on the first line', () => {
    const lines = [block('a', 'tekst')];
    expect(backspaceAtStart(lines, 'a')).toEqual({ blocks: lines, caret: null });
  });
});
