import { describe, expect, it } from 'vitest';

import {
  backspaceAtStart,
  changeBlockText,
  inputSpill,
  parseBlocks,
  pressEnter,
  serializeBlocks,
  spillAfterCaret,
  typeInBlock,
  type NoteBlock,
} from '@/features/todos/noteBlocks';

function ids() {
  let count = 0;
  return () => `n${++count}`;
}

const block = (id: string, text: string, hashes = 0): NoteBlock => ({ id, hashes, text });

describe('parseBlocks / serializeBlocks', () => {
  it('makes one block per line and round-trips', () => {
    const raw = '# Titel\nregel\n\n### Klein\n- punt';
    const blocks = parseBlocks(raw, ids());
    expect(blocks.map(({ hashes, text }) => [hashes, text])).toEqual([
      [1, 'Titel'],
      [0, 'regel'],
      [0, ''],
      [3, 'Klein'],
      [0, '- punt'],
    ]);
    expect(serializeBlocks(blocks)).toBe(raw);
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
      spill: { id: 'a', text: 'Ab\nc', cut: 'Ab\n', added: '' },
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
    expect(spill).toEqual({ id: 'a', text: 'tekst', cut: '', added: 'Regel' });
    expect(typeInBlock(joined.blocks, 'a', ' tekst', ids(), spill).edit.blocks).toEqual([
      block('a', 'Regel tekst'),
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

describe('backspaceAtStart', () => {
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
