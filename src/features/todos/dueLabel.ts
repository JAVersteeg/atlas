import { addMonths, differenceInCalendarDays, format } from 'date-fns';
import { nl } from 'date-fns/locale';

import { fromDayKey } from '@/lib/days';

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
