import { addDays, format, startOfWeek } from 'date-fns';
import { nl } from 'date-fns/locale';

import { fromDayKey, toDayKey } from '@/lib/days';

export interface HeatmapDay {
  key: string;
  dayOfMonth: string;
  checked: boolean;
}

export interface HeatmapWeek {
  /** The Monday of the week. */
  key: string;
  /** The month abbreviation when a month starts in this week (with the year for January). */
  monthLabel: string | null;
  /** Monday to Sunday; null outside the range from the first day to today. */
  days: (HeatmapDay | null)[];
}

function monthLabel(date: Date): string {
  // date-fns' Dutch abbreviations end in a dot ("dec.").
  return format(date, date.getMonth() === 0 ? 'MMM yyyy' : 'MMM', { locale: nl }).replaceAll(
    '.',
    '',
  );
}

/**
 * Every week from the one holding `first` up to the one holding `today`, as columns of seven days
 * (Monday first). A week that holds the 1st of a month carries that month's label; the first week
 * is labelled with its own month when it holds no 1st.
 */
export function buildWeeks(
  first: string,
  today: string,
  checkedDays: ReadonlySet<string>,
): HeatmapWeek[] {
  const weeks: HeatmapWeek[] = [];
  const end = fromDayKey(today);

  for (
    let monday = startOfWeek(fromDayKey(first), { weekStartsOn: 1 });
    monday <= end;
    monday = addDays(monday, 7)
  ) {
    let label: string | null = null;
    const days = Array.from({ length: 7 }, (_, offset) => {
      const date = addDays(monday, offset);
      const key = toDayKey(date);
      if (date.getDate() === 1) label = monthLabel(date);
      if (key < first || key > today) return null;
      return { key, dayOfMonth: String(date.getDate()), checked: checkedDays.has(key) };
    });

    if (weeks.length === 0 && label === null) {
      label = monthLabel(fromDayKey(days.find((day) => day !== null)?.key ?? first));
    }
    weeks.push({ key: toDayKey(monday), monthLabel: label, days });
  }
  return weeks;
}
