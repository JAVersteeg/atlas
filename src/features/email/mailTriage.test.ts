import { describe, expect, it } from 'vitest';

import {
  classifyMail,
  normalizeAddress,
  pickImportant,
  pushFor,
  suggestionTitle,
  syncIsStale,
  type TriageMessage,
} from '@functions/_shared/mailTriage';

function message(overrides: Partial<TriageMessage> = {}): TriageMessage {
  return {
    id: 'm1',
    thread_key: 't1',
    subject: 'Afspraak donderdag',
    from_name: 'Anna',
    from_address: 'anna@example.com',
    flags: [],
    class: 'personal',
    ...overrides,
  };
}

describe('classifyMail', () => {
  it('calls mail with list headers bulk', () => {
    expect(classifyMail({ 'list-id': '<news.example.com>' }, 'news@example.com')).toBe('bulk');
    expect(classifyMail({ 'list-unsubscribe': '<mailto:x@example.com>' }, 'a@example.com')).toBe(
      'bulk',
    );
    expect(classifyMail({ precedence: 'Bulk' }, 'a@example.com')).toBe('bulk');
  });

  it('calls machine-sent mail automated', () => {
    expect(classifyMail({ 'auto-submitted': 'auto-generated' }, 'a@example.com')).toBe('automated');
    expect(classifyMail({}, 'no-reply@example.com')).toBe('automated');
    expect(classifyMail({}, 'noreply+abc@example.com')).toBe('automated');
    expect(classifyMail({}, 'MAILER-DAEMON@example.com')).toBe('automated');
  });

  it('treats Auto-Submitted: no and ordinary senders as personal', () => {
    expect(classifyMail({ 'auto-submitted': 'no' }, 'anna@example.com')).toBe('personal');
    expect(classifyMail({}, 'anna@example.com')).toBe('personal');
    expect(classifyMail({}, null)).toBe('personal');
  });

  it('does not mistake a person called Noreen for a no-reply address', () => {
    expect(classifyMail({}, 'noreen@example.com')).toBe('personal');
  });
});

describe('pickImportant', () => {
  const vips = new Set(['anna@example.com']);

  it('keeps unread personal mail from a VIP', () => {
    expect(pickImportant([message()], vips, 'me@example.com')).toHaveLength(1);
  });

  it('matches the sender regardless of case', () => {
    const shouting = message({ from_address: 'Anna@Example.COM' });
    expect(pickImportant([shouting], vips, undefined)).toHaveLength(1);
  });

  it('drops mail from anyone else', () => {
    expect(pickImportant([message({ from_address: 'bob@example.com' })], vips, undefined)).toEqual(
      [],
    );
    expect(pickImportant([message({ from_address: null })], vips, undefined)).toEqual([]);
  });

  it("drops a VIP's bulk or automated mail", () => {
    expect(pickImportant([message({ class: 'bulk' })], vips, undefined)).toEqual([]);
    expect(pickImportant([message({ class: 'automated' })], vips, undefined)).toEqual([]);
  });

  it('keeps mail whose class is unknown', () => {
    expect(pickImportant([message({ class: null })], vips, undefined)).toHaveLength(1);
  });

  it('drops mail that is read, a draft or deleted', () => {
    for (const flag of [String.raw`\Seen`, String.raw`\Draft`, String.raw`\Deleted`]) {
      expect(pickImportant([message({ flags: [flag] })], vips, undefined)).toEqual([]);
    }
  });

  it("drops the owner's own mail, even if they are a VIP", () => {
    const own = new Set(['me@example.com']);
    const mine = message({ from_address: 'me@example.com' });
    expect(pickImportant([mine], own, 'Me@Example.com')).toEqual([]);
  });
});

describe('pushFor', () => {
  it('shows one message in full and links to it', () => {
    expect(pushFor([message()])).toEqual({
      title: 'Anna',
      body: 'Afspraak donderdag',
      data: { messageId: 'm1' },
    });
  });

  it('falls back to the address and a placeholder subject', () => {
    const push = pushFor([message({ from_name: null, subject: ' ' })]);
    expect(push.title).toBe('anna@example.com');
    expect(push.body).toBe('(geen onderwerp)');
  });

  it('counts several messages and lists each sender once', () => {
    const push = pushFor([
      message({ id: 'a' }),
      message({ id: 'b' }),
      message({ id: 'c', from_name: 'Bob' }),
    ]);
    expect(push).toEqual({
      title: '3 belangrijke e-mails',
      body: 'Anna, Bob',
      data: { tab: 'mail' },
    });
  });
});

describe('suggestionTitle', () => {
  it('asks to answer the subject without reply prefixes', () => {
    expect(suggestionTitle(message({ subject: 'Re: AW: Afspraak donderdag' }))).toBe(
      'Reageren op: Afspraak donderdag',
    );
  });

  it('names the sender when there is no subject', () => {
    expect(suggestionTitle(message({ subject: '' }))).toBe('Reageren op mail van Anna');
  });
});

describe('normalizeAddress', () => {
  it('trims and lowercases', () => {
    expect(normalizeAddress('  Anna@Example.COM ')).toBe('anna@example.com');
  });
});

describe('syncIsStale', () => {
  const DAY = 24 * 60 * 60_000;
  const now = 10 * DAY;

  it('is quiet while the last sync is recent', () => {
    expect(syncIsStale(now - DAY + 1, null, now, DAY)).toBe(false);
  });

  it('alerts once the last sync is a day old', () => {
    expect(syncIsStale(now - DAY, null, now, DAY)).toBe(true);
  });

  it('does not alert twice for the same outage', () => {
    expect(syncIsStale(now - 2 * DAY, now - DAY, now, DAY)).toBe(false);
  });

  it('alerts again after a sync succeeded in between', () => {
    expect(syncIsStale(now - DAY, now - 3 * DAY, now, DAY)).toBe(true);
  });
});
