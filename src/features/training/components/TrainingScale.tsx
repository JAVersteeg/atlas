import { differenceInCalendarDays } from 'date-fns';
import { Rect } from 'react-native-svg';

import { HORIZON_DAYS, HorizonScale } from '@/components/HorizonScale';
import { Diamond } from '@/components/Scale';
import type { PlannedTraining } from '@/features/training/nextTrainings';
import { fromDayKey } from '@/lib/days';
import { palette } from '@/theme/palette';

interface TrainingScaleProps {
  trainings: PlannedTraining[];
  /** The day in the form, marked with a gold diamond. */
  day: string;
  today: string;
}

const MAX_STACK = 3;
const SIZE = 9;

/** The planned trainings of the coming two weeks as squares, and the day being planned. */
export function TrainingScale({ trainings, day, today }: TrainingScaleProps) {
  const start = fromDayKey(today);
  const offset = (key: string) => differenceInCalendarDays(fromDayKey(key), start);
  const counts = new Map<number, number>();
  for (const training of trainings) {
    const at = offset(training.day);
    if (at < HORIZON_DAYS) counts.set(at, Math.min(MAX_STACK, (counts.get(at) ?? 0) + 1));
  }
  const chosen = offset(day);
  const isShown = chosen >= 0 && chosen < HORIZON_DAYS;

  return (
    <HorizonScale
      label={`Geplande trainingen in de komende twee weken: ${trainings.filter((t) => offset(t.day) < HORIZON_DAYS).length}`}
      today={today}
      highlight={isShown ? chosen : undefined}
      marks={(x, baseline) => (
        <>
          {[...counts].flatMap(([at, count]) =>
            Array.from({ length: count }, (_, index) => (
              <Rect
                key={`${at}-${index}`}
                x={x(at) - SIZE / 2 + (at === 0 ? SIZE : 0)}
                y={baseline - 4 - SIZE - index * (SIZE + 3)}
                width={SIZE}
                height={SIZE}
                fill={palette.calendar.sportSoft}
                stroke={palette.calendar.sport}
                strokeWidth={1}
              />
            )),
          )}
          {isShown ? (
            <Diamond
              cx={x(chosen)}
              cy={baseline}
              fill={palette.accent.DEFAULT}
              stroke={palette.accent.DEFAULT}
            />
          ) : null}
        </>
      )}
    />
  );
}
