import { differenceInCalendarDays, format } from 'date-fns';
import { nl } from 'date-fns/locale';

import { fromDayKey } from '@/lib/days';

/** "Gisteren", "Vandaag", "Morgen", "za 21 nov", or with the year when it isn't this year's. */
export function dueLabel(day: string, today: string): string {
  const date = fromDayKey(day);
  const diff = differenceInCalendarDays(date, fromDayKey(today));
  if (diff === -1) return 'Gisteren';
  if (diff === 0) return 'Vandaag';
  if (diff === 1) return 'Morgen';
  const pattern = day.slice(0, 4) === today.slice(0, 4) ? 'EEEEEE d MMM' : 'EEEEEE d MMM yyyy';
  return format(date, pattern, { locale: nl }).replace(/\./g, '');
}
