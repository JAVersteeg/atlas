import { calendarKind } from '@/features/calendar/calendarKind';
import type { Database } from '@/types/database';

export type CalendarEvent = Database['public']['Tables']['calendar_events']['Row'];

/** A calendar the owner subscribed to by URL (ICS), rather than one of their own. */
export function isImported(event: Pick<CalendarEvent, 'calendar_id'>): boolean {
  return event.calendar_id.endsWith('@import.calendar.google.com');
}

/** One of Google's own public calendars: national holidays, contacts' birthdays. */
export function isGoogleCalendar(event: Pick<CalendarEvent, 'calendar_id'>): boolean {
  return event.calendar_id.endsWith('@group.v.calendar.google.com');
}

/**
 * A green event in one of the owner's own calendars. Subscribed and Google's public calendars
 * never count, whatever colour they were given.
 */
export function isOwnSport(event: Pick<CalendarEvent, 'calendar_id' | 'color'>): boolean {
  return !isImported(event) && !isGoogleCalendar(event) && calendarKind(event.color) === 'sport';
}

/** Birthdays: Google's birthday events, grey all-day events (the owner's habit), or named so. */
export function isBirthday(
  event: Pick<CalendarEvent, 'event_type' | 'title' | 'all_day' | 'color'>,
): boolean {
  return (
    event.event_type === 'birthday' ||
    (event.all_day && calendarKind(event.color) === 'fixed') ||
    /jarig|verjaardag|birthday/i.test(event.title)
  );
}
