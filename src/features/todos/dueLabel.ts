import { addDays, addMonths, differenceInCalendarDays, format } from 'date-fns';
import { nl } from 'date-fns/locale';

import { fromDayKey, shortDay, toDayKey } from '@/lib/days';

/**
 * "Gisteren", "Vandaag", "Morgen", "za 21 nov", or with the year when it isn't this year's. The
 * weekday is left out from a month ahead on: nobody plans by it that far out.
 */
export function dueLabel(day: string, today: string): string {
  const date = fromDayKey(day);
  const diff = differenceInCalendarDays(date, fromDayKey(today));
  if (diff === -1) return 'Gisteren';
  if (diff === 0) return 'Vandaag';
  if (diff === 1) return 'Morgen';
  const weekday = date < addMonths(fromDayKey(today), 1) ? 'EEEEEE ' : '';
  const pattern = `${weekday}d MMM${day.slice(0, 4) === today.slice(0, 4) ? '' : ' yyyy'}`;
  return format(date, pattern, { locale: nl }).replace(/\./g, '');
}

interface Timed {
  due_date: string | null;
  remind_at: string | null;
}

/**
 * The narrow column in front of a todo, under a heading that already names its group: the reminder's
 * time for today and tomorrow, "ma 21" when overdue or within a week, "3 feb" later on, and just the
 * year from a year ahead. A dash when there is nothing to add.
 */
export function rowDay(todo: Timed, today: string): string {
  const { due_date: due, remind_at: remindAt } = todo;
  if (!due) return '–';
  const base = fromDayKey(today);
  if (due === today || due === toDayKey(addDays(base, 1))) {
    const at = remindAt ? new Date(remindAt) : null;
    return at && toDayKey(at) === due ? format(at, 'HH:mm') : '–';
  }
  const days = differenceInCalendarDays(fromDayKey(due), base);
  if (Math.abs(days) <= 7) return shortDay(due);
  if (days >= 365) return due.slice(0, 4);
  return format(fromDayKey(due), 'd MMM', { locale: nl }).replace('.', '');
}
