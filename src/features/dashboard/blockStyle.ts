import { format } from 'date-fns';

import type { DayBlock } from '@/features/dashboard/daySchedule';
import { palette } from '@/theme/palette';

/** Fill and outline of the coloured calendar kinds, on the scale and as list markers. */
export const BLOCK_COLOURS: Record<
  'appointment' | 'sport' | 'vitesse',
  { fill: string; stroke: string }
> = {
  appointment: { fill: palette.calendar.appointmentSoft, stroke: palette.calendar.appointment },
  sport: { fill: palette.calendar.sportSoft, stroke: palette.calendar.sport },
  vitesse: { fill: palette.calendar.vitesseSoft, stroke: palette.calendar.vitesse },
};

/** "12:30 – 13:15" from the event's real times. */
export function blockTime(block: Pick<DayBlock, 'startsAt' | 'endsAt'>): string {
  return `${format(block.startsAt, 'HH:mm')} – ${format(block.endsAt, 'HH:mm')}`;
}
