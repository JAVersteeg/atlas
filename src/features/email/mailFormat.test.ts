import { describe, expect, it } from 'vitest';

import {
  bodyText,
  folderLabel,
  folderTree,
  htmlToText,
  isUnread,
  groupMailByPeriod,
  mailDate,
  mailPeriod,
  mailTime,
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

describe('mail days', () => {
  const at = (year: number, month: number, day: number, hour = 9) =>
    new Date(year, month - 1, day, hour, 5).toISOString();

  it.each([
    [at(2026, 11, 30), 'Vandaag'],
    [at(2026, 11, 29, 0), 'Vandaag'],
    [at(2026, 11, 28, 23), 'Gisteren'],
    [at(2026, 11, 27, 23), 'Ouder'],
    [at(2025, 3, 14), 'Ouder'],
  ])('puts %s under %s', (sentAt, expected) => {
    expect(mailPeriod(sentAt, '2026-11-29')).toBe(expected);
  });

  it('dates an older message, with the year when it differs', () => {
    expect(mailDate(at(2026, 11, 3), '2026-11-29')).toBe('3 nov.');
    expect(mailDate(at(2025, 3, 14), '2026-11-29')).toBe('14 mrt. 2025');
  });

  it('shows the time a message was sent', () => {
    expect(mailTime(at(2026, 11, 29))).toBe('09:05');
  });

  it('groups messages under their headings, keeping their order', () => {
    const messages = [at(2026, 11, 29), at(2026, 11, 28), at(2026, 11, 20), at(2026, 11, 3)].map(
      (sent_at) => ({ sent_at }),
    );
    expect(groupMailByPeriod(messages, '2026-11-29')).toEqual([
      { period: 'Vandaag', messages: messages.slice(0, 1) },
      { period: 'Gisteren', messages: messages.slice(1, 2) },
      { period: 'Ouder', messages: messages.slice(2) },
    ]);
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
