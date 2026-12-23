import { addDays } from 'date-fns';

import { type CalendarEvent, isBirthday, isImported } from '@/features/calendar/calendarEvent';
import { type CalendarKind, calendarKind } from '@/features/calendar/calendarKind';
import type { Todo } from '@/features/todos/todoForm';
import { fromDayKey, toDayKey } from '@/lib/days';

/**
 * A calendar block on the day scale, in hours since midnight (0–24), clipped to the day.
 * `partner` is an event from a subscribed calendar (the girlfriend's): drawn, never listed.
 */
export interface DayBlock {
  id: string;
  kind: CalendarKind | 'partner';
  start: number;
  end: number;
  title: string;
  location: string | null;
  /** The event's real times, for the tooltip; `start`/`end` are clipped to the day. */
  startsAt: Date;
  endsAt: Date;
}

export type AgendaItem =
  | {
      type: 'event';
      id: string;
      title: string;
      location: string | null;
      kind: Exclude<CalendarKind, 'fixed'>;
      start: Date;
      end: Date;
      isPast: boolean;
    }
  | {
      type: 'todo';
      todo: Todo;
      /** The reminder time on the day, or null for an untimed todo. */
      at: Date | null;
      overdue: boolean;
    };

/** An all-day event: a birthday or another note above the scale. */
export interface DayNote {
  id: string;
  title: string;
  isBirthday: boolean;
}

export interface DaySchedule {
  blocks: DayBlock[];
  /** Hours of open todos with a reminder on the day. */
  todoMarks: number[];
  /** Overdue todos (today only), then appointments and timed todos by time, then untimed todos. */
  agenda: AgendaItem[];
  /** Where the "now" line goes in `agenda`: before the item at this index; null on another day. */
  nowIndex: number | null;
  notes: DayNote[];
}

interface DayInput {
  events: CalendarEvent[];
  todos: Todo[];
  /** The day to show: today or a later one. */
  day: string;
  today: string;
  now: Date;
}

const HOUR = 3_600_000;

/** Everything the dashboard shows about a day, from calendar events and todos. */
export function buildDaySchedule({ events, todos, day, today, now }: DayInput): DaySchedule {
  const isToday = day === today;
  const dayStart = fromDayKey(day);
  const dayEnd = addDays(dayStart, 1);
  const hours = (date: Date) =>
    Math.min(24, Math.max(0, (date.getTime() - dayStart.getTime()) / HOUR));

  const blocks: DayBlock[] = [];
  const notes: DayNote[] = [];
  const timed: AgendaItem[] = [];

  for (const event of events) {
    if (event.all_day) {
      // Subscribed feeds fill all-day slots with noise (e.g. a training app's paywall notice).
      if (isImported(event)) continue;
      if (event.start_day && event.end_day && event.start_day <= day && day < event.end_day) {
        notes.push({ id: event.id, title: event.title, isBirthday: isBirthday(event) });
      }
      continue;
    }
    if (!event.starts_at || !event.ends_at) continue;
    const start = new Date(event.starts_at);
    const end = new Date(event.ends_at);
    if (end <= dayStart || start >= dayEnd) continue;
    const block = {
      id: event.id,
      start: hours(start),
      end: hours(end),
      title: event.title,
      location: event.location,
      startsAt: start,
      endsAt: end,
    };
    if (isImported(event)) {
      blocks.push({ ...block, kind: 'partner' });
      continue;
    }
    const kind = calendarKind(event.color);
    blocks.push({ ...block, kind });
    if (kind !== 'fixed') {
      timed.push({
        type: 'event',
        id: event.id,
        title: event.title,
        location: event.location,
        kind,
        start,
        end,
        isPast: end <= now,
      });
    }
  }

  const overdue: AgendaItem[] = [];
  const untimed: AgendaItem[] = [];
  const todoMarks: number[] = [];
  for (const todo of todos) {
    if (todo.due_date === null) continue;
    // Overdue todos belong to today; any other day shows only its own.
    if (isToday ? todo.due_date > day : todo.due_date !== day) continue;
    const done = todo.completed_at !== null;
    // Done todos stay in the list for the day they were checked off, so a mistap can be undone.
    if (done && toDayKey(new Date(todo.completed_at!)) !== today) continue;
    const isOverdue = !done && todo.due_date < today;
    const remind = todo.remind_at ? new Date(todo.remind_at) : null;
    const at = remind && remind >= dayStart && remind < dayEnd ? remind : null;
    if (isOverdue) {
      overdue.push({ type: 'todo', todo, at: null, overdue: true });
    } else if (at) {
      timed.push({ type: 'todo', todo, at, overdue: false });
      if (!done) todoMarks.push(hours(at));
    } else {
      untimed.push({ type: 'todo', todo, at: null, overdue: false });
    }
  }

  const timeOf = (item: AgendaItem) =>
    item.type === 'event' ? item.start.getTime() : (item.at?.getTime() ?? 0);
  timed.sort((a, b) => timeOf(a) - timeOf(b));
  const firstUpcoming = timed.findIndex((item) => timeOf(item) > now.getTime());
  const nowIndex = isToday
    ? overdue.length + (firstUpcoming === -1 ? timed.length : firstUpcoming)
    : null;

  return {
    blocks,
    todoMarks,
    agenda: [...overdue, ...timed, ...untimed],
    nowIndex,
    notes,
  };
}

/** Hours since midnight of `now` on `today`, 0–24. */
export function hourOfDay(now: Date, today: string): number {
  return Math.min(24, Math.max(0, (now.getTime() - fromDayKey(today).getTime()) / HOUR));
}
