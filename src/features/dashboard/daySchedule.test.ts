import { describe, expect, it } from 'vitest';

import type { CalendarEvent } from '@/features/calendar/calendarEvent';
import { buildDaySchedule } from '@/features/dashboard/daySchedule';
import type { Todo } from '@/features/todos/todoForm';

// Tests run in Europe/Amsterdam (UTC+1 in November).
const TODAY = '2026-11-27';
const NOW = new Date('2026-11-27T09:12:00+01:00');

function timed(id: string, start: string, end: string, color: string): CalendarEvent {
  return {
    id,
    calendar_id: 'primary',
    event_id: id,
    title: id,
    location: null,
    all_day: false,
    starts_at: `${start}+01:00`,
    ends_at: `${end}+01:00`,
    start_day: null,
    end_day: null,
    color,
    event_type: 'default',
    synced_at: '',
  };
}

function allDay(id: string, start: string, end: string, eventType = 'default'): CalendarEvent {
  return {
    ...timed(id, '', '', '#e1e1e1'),
    all_day: true,
    starts_at: null,
    ends_at: null,
    start_day: start,
    end_day: end,
    event_type: eventType,
  };
}

function todo(id: string, due: string | null, extra: Partial<Todo> = {}): Todo {
  return {
    id,
    list_id: 'l',
    title: id,
    notes: null,
    due_date: due,
    remind_at: null,
    completed_at: null,
    opened_at: null,
    context: 'private',
    position: 0,
    created_at: '',
    updated_at: '',
    ...extra,
  };
}

const GREY = '#e1e1e1';
const PURPLE = '#dbadff';
const GREEN = '#51b749';

describe('buildDaySchedule', () => {
  it('clips blocks to the day and keeps fixed blocks off the agenda', () => {
    const day = buildDaySchedule({
      events: [
        timed('sleep', '2026-11-26T23:30:00', '2026-11-27T06:45:00', GREY),
        timed('work', '2026-11-27T09:00:00', '2026-11-27T17:00:00', GREY),
        timed('lunch', '2026-11-27T12:30:00', '2026-11-27T13:15:00', PURPLE),
        timed('tomorrow', '2026-11-28T10:00:00', '2026-11-28T11:00:00', PURPLE),
        {
          ...timed('hers', '2026-11-27T18:00:00', '2026-11-27T19:00:00', GREEN),
          calendar_id: 'x@import.calendar.google.com',
        },
      ],
      todos: [],
      day: TODAY,
      today: TODAY,
      now: NOW,
    });
    expect(day.blocks.map(({ id, kind, start, end }) => ({ id, kind, start, end }))).toEqual([
      { id: 'sleep', kind: 'fixed', start: 0, end: 6.75 },
      { id: 'work', kind: 'fixed', start: 9, end: 17 },
      { id: 'lunch', kind: 'appointment', start: 12.5, end: 13.25 },
      { id: 'hers', kind: 'partner', start: 18, end: 19 },
    ]);
    // The tooltip shows the real times, not the clipped ones.
    expect(day.blocks[0].startsAt).toEqual(new Date('2026-11-26T23:30:00+01:00'));
    expect(day.agenda.map((item) => (item.type === 'event' ? item.id : item.todo.id))).toEqual([
      'lunch',
    ]);
  });

  it('orders overdue, timed, untimed and puts now between past and upcoming', () => {
    const day = buildDaySchedule({
      events: [
        timed('run', '2026-11-27T07:00:00', '2026-11-27T07:45:00', GREEN),
        timed('lunch', '2026-11-27T12:30:00', '2026-11-27T13:15:00', PURPLE),
      ],
      todos: [
        todo('rent', '2026-11-26'),
        todo('plants', TODAY, { remind_at: '2026-11-27T08:30:00+01:00' }),
        todo('gift', TODAY),
        todo('parcel', TODAY, { remind_at: '2026-11-27T17:30:00+01:00' }),
        todo('later', '2026-11-30'),
        todo('undated', null),
      ],
      day: TODAY,
      today: TODAY,
      now: NOW,
    });
    const ids = day.agenda.map((item) => (item.type === 'event' ? item.id : item.todo.id));
    expect(ids).toEqual(['rent', 'run', 'plants', 'lunch', 'parcel', 'gift']);
    expect(day.nowIndex).toBe(3);
    expect(day.todoMarks).toEqual([8.5, 17.5]);
    expect(day.agenda[1]).toMatchObject({ type: 'event', isPast: true });
  });

  it('keeps todos checked off today and drops older completed ones', () => {
    const day = buildDaySchedule({
      events: [],
      todos: [
        todo('today', TODAY, { completed_at: '2026-11-27T08:00:00+01:00' }),
        todo('yesterday', '2026-11-26', { completed_at: '2026-11-26T20:00:00+01:00' }),
      ],
      day: TODAY,
      today: TODAY,
      now: NOW,
    });
    expect(day.agenda).toHaveLength(1);
  });

  it('turns all-day events into notes for the days they cover', () => {
    const day = buildDaySchedule({
      events: [
        allDay('daan', TODAY, '2026-11-28', 'birthday'),
        allDay('trip', '2026-11-25', '2026-11-27'),
        { ...allDay('feed', TODAY, '2026-11-28'), calendar_id: 'x@import.calendar.google.com' },
        { ...allDay('oma', TODAY, '2026-11-28'), title: '🎉 Oma' },
        { ...allDay('holiday', TODAY, '2026-11-28'), color: '#16a765' },
      ],
      todos: [],
      day: TODAY,
      today: TODAY,
      now: NOW,
    });
    expect(day.notes).toEqual([
      { id: 'daan', title: 'daan', isBirthday: true },
      { id: 'oma', title: '🎉 Oma', isBirthday: true },
      { id: 'holiday', title: 'holiday', isBirthday: false },
    ]);
  });

  it("shows only that day's own items on a later day, without a now line", () => {
    const day = buildDaySchedule({
      events: [
        timed('lunch', '2026-11-27T12:30:00', '2026-11-27T13:15:00', PURPLE),
        timed('ride', '2026-11-30T10:00:00', '2026-11-30T12:00:00', GREEN),
        allDay('oma', '2026-11-30', '2026-12-01', 'birthday'),
      ],
      todos: [
        todo('rent', '2026-11-26'),
        todo('gift', TODAY),
        todo('later', '2026-11-30', { remind_at: '2026-11-30T09:00:00+01:00' }),
        todo('mistap', '2026-11-30', { completed_at: '2026-11-27T08:00:00+01:00' }),
      ],
      day: '2026-11-30',
      today: TODAY,
      now: NOW,
    });
    const ids = day.agenda.map((item) => (item.type === 'event' ? item.id : item.todo.id));
    expect(ids).toEqual(['later', 'ride', 'mistap']);
    expect(day.nowIndex).toBeNull();
    expect(day.todoMarks).toEqual([9]);
    expect(day.blocks.map((block) => block.id)).toEqual(['ride']);
    expect(day.notes.map((note) => note.id)).toEqual(['oma']);
    expect(day.agenda.every((item) => (item.type === 'todo' ? !item.overdue : !item.isPast))).toBe(
      true,
    );
  });
});
