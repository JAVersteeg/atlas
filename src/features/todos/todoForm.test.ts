import { describe, expect, it } from 'vitest';

import {
  buildPayload,
  emptyForm,
  formFromTodo,
  leaveOutcome,
  normalizeTime,
  parseTime,
  reminderDayChoices,
  reminderSummary,
  stepTime,
  type TodoFormValues,
} from '@/features/todos/todoForm';

// Local times, so the tests hold in any time zone.
const NOW = new Date(2026, 10, 25, 8, 0);
const at = (day: number, hours: number, minutes = 0) =>
  new Date(2026, 10, day, hours, minutes).toISOString();

function form(changes: Partial<TodoFormValues>): TodoFormValues {
  return { ...emptyForm('list-1'), title: 'Tandarts bellen', ...changes };
}

describe('parseTime', () => {
  it.each([
    ['09:00', { hours: 9, minutes: 0 }],
    ['9:05', { hours: 9, minutes: 5 }],
    ['23:59', { hours: 23, minutes: 59 }],
    [' 07:30 ', { hours: 7, minutes: 30 }],
    ['09.30', { hours: 9, minutes: 30 }],
    ['930', { hours: 9, minutes: 30 }],
    ['1745', { hours: 17, minutes: 45 }],
  ])('%s', (text, expected) => {
    expect(parseTime(text)).toEqual(expected);
  });

  it.each(['24:00', '9:60', '9', '2460', 'ab:cd', ''])('rejects %j', (text) => {
    expect(parseTime(text)).toBeNull();
  });
});

describe('buildPayload', () => {
  it('rejects an empty title and a missing list', () => {
    expect(buildPayload(form({ title: '   ' }), NOW)).toEqual({
      ok: false,
      error: 'Geef de todo een titel.',
    });
    expect(buildPayload(form({ listId: null }), NOW)).toEqual({
      ok: false,
      error: 'Kies een lijst.',
    });
  });

  it('trims the text and stores empty notes as null', () => {
    const result = buildPayload(form({ title: '  Boodschappen ', notes: '  ' }), NOW);
    expect(result).toEqual({
      ok: true,
      payload: {
        list_id: 'list-1',
        context: 'private',
        title: 'Boodschappen',
        notes: null,
        due_date: null,
        remind_at: null,
      },
    });
  });

  it('reminds at 09:00 on the due day by default', () => {
    const result = buildPayload(form({ dueDate: '2026-11-27' }), NOW);
    expect(result).toMatchObject({ ok: true, payload: { remind_at: at(27, 9) } });
  });

  it('sets no reminder without a due date, or when switched off', () => {
    expect(buildPayload(form({}), NOW)).toMatchObject({ payload: { remind_at: null } });
    expect(buildPayload(form({ dueDate: '2026-11-27', reminderMode: 'off' }), NOW)).toMatchObject({
      payload: { remind_at: null },
    });
  });

  it('drops the default reminder when 09:00 today has passed', () => {
    const late = new Date(2026, 10, 25, 10, 0);
    expect(buildPayload(form({ dueDate: '2026-11-25' }), late)).toMatchObject({
      payload: { remind_at: null },
    });
  });

  it('uses a custom day and time', () => {
    const result = buildPayload(
      form({ reminderMode: 'custom', reminderDate: '2026-11-26', reminderTime: '17:45' }),
      NOW,
    );
    expect(result).toMatchObject({ ok: true, payload: { remind_at: at(26, 17, 45) } });
  });

  it('refuses a custom reminder without a day, with a bad time, or in the past', () => {
    const custom = { reminderMode: 'custom' as const };
    expect(buildPayload(form({ ...custom, reminderDate: null }), NOW)).toMatchObject({
      ok: false,
      error: 'Kies een dag voor de herinnering.',
    });
    expect(
      buildPayload(form({ ...custom, reminderDate: '2026-11-26', reminderTime: '25:00' }), NOW),
    ).toMatchObject({ ok: false });
    expect(
      buildPayload(form({ ...custom, reminderDate: '2026-11-25', reminderTime: '07:00' }), NOW),
    ).toMatchObject({ ok: false, error: 'De herinnering ligt in het verleden.' });
  });
});

describe('formFromTodo', () => {
  const todo = {
    id: 't',
    list_id: 'list-1',
    title: 'Tandarts bellen',
    notes: null,
    due_date: '2026-11-27',
    remind_at: null as string | null,
    completed_at: null,
    opened_at: null,
    context: 'private',
    position: 0,
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
  };

  it('reads no reminder as off', () => {
    expect(formFromTodo(todo)).toMatchObject({ reminderMode: 'off', reminderDate: null });
  });

  it('reads 09:00 on the due day as the default', () => {
    expect(formFromTodo({ ...todo, remind_at: at(27, 9) })).toMatchObject({ reminderMode: 'auto' });
  });

  it('reads any other moment as custom', () => {
    expect(formFromTodo({ ...todo, remind_at: at(26, 17, 45) })).toMatchObject({
      reminderMode: 'custom',
      reminderDate: '2026-11-26',
      reminderTime: '17:45',
    });
  });
});

describe('stepTime', () => {
  it.each([
    ['09:00', 15, '09:15'],
    ['09:00', -15, '08:45'],
    ['23:50', 15, '00:05'],
    ['00:05', -15, '23:50'],
    ['nonsense', 15, '09:15'],
  ])('%s %i is %s', (time, delta, expected) => {
    expect(stepTime(time, delta)).toBe(expected);
  });
});

describe('normalizeTime', () => {
  it.each([
    ['9:5x', null],
    ['9:30', '09:30'],
    ['1745', '17:45'],
  ])('%s is %s', (text, expected) => {
    expect(normalizeTime(text)).toBe(expected);
  });
});

describe('reminderSummary', () => {
  const today = '2026-11-25';

  it('summarises each mode on one line', () => {
    expect(reminderSummary(form({ reminderMode: 'off' }), today)).toBe('Geen');
    expect(reminderSummary(form({ reminderMode: 'auto', dueDate: '2026-11-28' }), today)).toBe(
      'Op de dag, 09:00',
    );
    expect(
      reminderSummary(
        form({ reminderMode: 'custom', reminderDate: '2026-11-26', reminderTime: '14:30' }),
        today,
      ),
    ).toBe('Morgen, 14:30');
  });

  it('shows no reminder for auto without a due day', () => {
    expect(reminderSummary(form({ reminderMode: 'auto', dueDate: null }), today)).toBe('Geen');
  });
});

describe('leaveOutcome', () => {
  const initial = emptyForm('list-1');

  it('leaves when nothing changed, even with an empty title', () => {
    expect(leaveOutcome(initial, initial, NOW)).toEqual({ action: 'leave' });
  });

  it('saves a changed todo with a title', () => {
    const outcome = leaveOutcome({ ...initial, title: 'Tandarts bellen' }, initial, NOW);
    expect(outcome.action).toBe('save');
  });

  it('stays when something changed but the title is empty', () => {
    expect(leaveOutcome({ ...initial, notes: 'Eerst dit' }, initial, NOW)).toEqual({
      action: 'stay',
      error: 'Geef de todo een titel.',
    });
  });

  it('stays when an existing todo loses its title', () => {
    const existing = form({});
    expect(leaveOutcome({ ...existing, title: '  ' }, existing, NOW).action).toBe('stay');
  });
});

describe('reminderDayChoices', () => {
  it('offers today, tomorrow and the due day', () => {
    expect(reminderDayChoices('2026-12-31', '2027-01-05').map((choice) => choice.day)).toEqual([
      '2026-12-31',
      '2027-01-01',
      '2027-01-05',
    ]);
  });

  it('has no day for "op de dag zelf" without a due date', () => {
    expect(reminderDayChoices('2026-12-31', null)[2]?.day).toBeNull();
  });
});
