import { type CalendarEvent, isImported } from '@/features/calendar/calendarEvent';
import type { TodoContext } from '@/features/todos/todoForm';

type WorkEvent = Pick<CalendarEvent, 'title' | 'all_day' | 'starts_at' | 'ends_at' | 'calendar_id'>;

/** `work` while one of the owner's own agenda blocks titled "Werk" is on at `now`, else `private`. */
export function autoTodoContext(events: readonly WorkEvent[], now: Date): TodoContext {
  const at = now.getTime();
  const working = events.some(
    (event) =>
      !event.all_day &&
      !isImported(event) &&
      event.title.trim().toLowerCase() === 'werk' &&
      event.starts_at !== null &&
      event.ends_at !== null &&
      new Date(event.starts_at).getTime() <= at &&
      at < new Date(event.ends_at).getTime(),
  );
  return working ? 'work' : 'private';
}
