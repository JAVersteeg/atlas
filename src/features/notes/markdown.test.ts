import { describe, expect, it } from 'vitest';

import { parseMarkdown, toggleTask } from '@/features/notes/markdown';

describe('parseMarkdown', () => {
  it('reads headings, capped at level 3', () => {
    expect(parseMarkdown('# Groot\n#### Klein')).toEqual([
      { type: 'heading', level: 1, spans: [{ text: 'Groot' }] },
      { type: 'heading', level: 3, spans: [{ text: 'Klein' }] },
    ]);
  });

  it('reads bullets and numbered lists with their depth', () => {
    expect(parseMarkdown('- een\n  * twee\n1. eerst\n2) dan')).toEqual([
      { type: 'bullet', depth: 0, spans: [{ text: 'een' }] },
      { type: 'bullet', depth: 1, spans: [{ text: 'twee' }] },
      { type: 'numbered', depth: 0, number: '1', spans: [{ text: 'eerst' }] },
      { type: 'numbered', depth: 0, number: '2', spans: [{ text: 'dan' }] },
    ]);
  });

  it('reads tasks, with and without text', () => {
    expect(parseMarkdown('- [ ] melk\n  * [X] **brood**\n- [x]\n- [ ]geen taak')).toEqual([
      { type: 'task', depth: 0, checked: false, spans: [{ text: 'melk' }] },
      { type: 'task', depth: 1, checked: true, spans: [{ text: 'brood', bold: true }] },
      { type: 'task', depth: 0, checked: true, spans: [] },
      { type: 'bullet', depth: 0, spans: [{ text: '[ ]geen taak' }] },
    ]);
  });

  it('keeps one block per line, blank lines included', () => {
    expect(parseMarkdown('a\n\nb').map((block) => block.type)).toEqual([
      'paragraph',
      'blank',
      'paragraph',
    ]);
    expect(parseMarkdown('   \n')).toEqual([{ type: 'blank' }, { type: 'blank' }]);
  });

  it('reads bold and italic', () => {
    expect(parseMarkdown('een **dikke** en *schuine* regel')).toEqual([
      {
        type: 'paragraph',
        spans: [
          { text: 'een ' },
          { text: 'dikke', bold: true },
          { text: ' en ' },
          { text: 'schuine', italic: true },
          { text: ' regel' },
        ],
      },
    ]);
  });

  it('reads links and bare URLs, leaving trailing punctuation out of the URL', () => {
    expect(parseMarkdown('zie [Atlas](https://example.com/a) of https://example.com/b.')).toEqual([
      {
        type: 'paragraph',
        spans: [
          { text: 'zie ' },
          { text: 'Atlas', href: 'https://example.com/a' },
          { text: ' of ' },
          { text: 'https://example.com/b', href: 'https://example.com/b' },
          { text: '.' },
        ],
      },
    ]);
  });

  it('only links http, https and mailto', () => {
    const [block] = parseMarkdown('[x](javascript:alert(1))');
    expect(block).toEqual({ type: 'paragraph', spans: [{ text: '[x](javascript:alert(1))' }] });
  });

  it('treats a lone asterisk or a star before a space as text', () => {
    expect(parseMarkdown('2 * 3 = 6')).toEqual([
      { type: 'paragraph', spans: [{ text: '2 * 3 = 6' }] },
    ]);
  });
});

describe('toggleTask', () => {
  it('checks and unchecks only the given line', () => {
    const source = '# Lijst\n- [ ] melk\n- [ ] brood';
    const checked = toggleTask(source, 2);
    expect(checked).toBe('# Lijst\n- [ ] melk\n- [x] brood');
    expect(toggleTask(checked, 2)).toBe(source);
  });

  it('leaves line endings, brackets in the text and other lines alone', () => {
    expect(toggleTask('- [X] een [x] twee\r\nregel', 0)).toBe('- [ ] een [x] twee\r\nregel');
    expect(toggleTask('- punt', 0)).toBe('- punt');
  });
});
