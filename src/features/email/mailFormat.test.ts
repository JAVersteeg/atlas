import { describe, expect, it } from 'vitest';

import {
  bodyText,
  folderLabel,
  folderTree,
  htmlToText,
  isUnread,
  mailDate,
  senderKey,
  senderLabel,
} from '@/features/email/mailFormat';

describe('folderLabel', () => {
  it.each([
    ['INBOX', 'Postvak IN'],
    ['Sent', 'Verzonden'],
    ['INBOX.Nieuwsbrieven', 'Nieuwsbrieven'],
    ['INBOX.a.b', 'b'],
    ['Klaverstraat', 'Klaverstraat'],
  ])('%s is %s', (path, expected) => {
    expect(folderLabel(path)).toBe(expected);
  });
});

describe('folderTree', () => {
  const tree = (paths: string[]) =>
    folderTree(paths.map((path) => ({ path }))).map((f) => [f.path, f.depth]);

  it('puts the usual folders first, the rest alphabetically, subfolders under their parent', () => {
    expect(
      tree([
        'Pakketjes',
        'INBOX.Nieuwsbrieven',
        'Archive',
        'INBOX.Bonnen',
        'Sent',
        'INBOX',
        'JADS',
      ]),
    ).toEqual([
      ['INBOX', 0],
      ['INBOX.Bonnen', 1],
      ['INBOX.Nieuwsbrieven', 1],
      ['Sent', 0],
      ['Archive', 0],
      ['JADS', 0],
      ['Pakketjes', 0],
    ]);
  });

  it('nests deeper levels', () => {
    expect(tree(['INBOX.a.b', 'INBOX', 'INBOX.a'])).toEqual([
      ['INBOX', 0],
      ['INBOX.a', 1],
      ['INBOX.a.b', 2],
    ]);
  });

  it('shows a folder at the top when its parent is not there', () => {
    expect(tree(['INBOX.a.b', 'Sent'])).toEqual([
      ['Sent', 0],
      ['INBOX.a.b', 0],
    ]);
  });
});

describe('isUnread', () => {
  it('is unread without the Seen flag', () => {
    expect(isUnread([])).toBe(true);
    expect(isUnread(['\\Flagged'])).toBe(true);
    expect(isUnread(['\\Seen'])).toBe(false);
  });
});

describe('senderLabel', () => {
  it('prefers the name, then the address', () => {
    expect(senderLabel('Anna', 'anna@example.com')).toBe('Anna');
    expect(senderLabel(' ', 'anna@example.com')).toBe('anna@example.com');
    expect(senderLabel(null, null)).toBe('Onbekende afzender');
  });
});

describe('mailDate', () => {
  const at = (year: number, month: number, day: number) =>
    new Date(year, month - 1, day, 9, 5).toISOString();

  it('shows the time for today', () => {
    expect(mailDate(at(2026, 11, 29), '2026-11-29')).toBe('09:05');
  });
  it('shows day and month earlier this year', () => {
    expect(mailDate(at(2026, 11, 3), '2026-11-29')).toBe('3 nov');
  });
  it('adds the year for earlier years', () => {
    expect(mailDate(at(2025, 3, 14), '2026-11-29')).toBe('14 mrt 2025');
  });
});

describe('htmlToText', () => {
  it('turns blocks into lines and drops tags, styles and scripts', () => {
    const html =
      '<html><head><style>p{color:red}</style></head><body><p>Hallo <b>Jochem</b></p><div>Tot ziens<br>Anna</div></body></html>';
    expect(htmlToText(html)).toBe('Hallo Jochem\nTot ziens\nAnna');
  });
  it('decodes entities', () => {
    expect(htmlToText('<p>Fish &amp; chips &#8364;5 &#x41; &nbsp;&unknown;</p>')).toBe(
      'Fish & chips €5 A &unknown;',
    );
  });
  it('collapses runs of blank lines', () => {
    expect(htmlToText('<p>a</p><p></p><p></p><p>b</p>')).toBe('a\n\nb');
  });
});

describe('bodyText', () => {
  it('prefers the plain-text part', () => {
    expect(bodyText(' Hoi ', '<p>Hallo</p>')).toBe('Hoi');
  });
  it('falls back to the HTML part, then to nothing', () => {
    expect(bodyText(null, '<p>Hallo</p>')).toBe('Hallo');
    expect(bodyText(' ', null)).toBe('');
  });
});

describe('senderKey', () => {
  it('trims and lowercases the address', () => {
    expect(senderKey('  Anna@Example.COM ')).toBe('anna@example.com');
  });
});
