import { getDaysInMonth } from 'date-fns';
import { useMemo } from 'react';
import { Rect } from 'react-native-svg';

import { Scale, type ScaleTick } from '@/components/Scale';
import { fromDayKey } from '@/lib/days';
import { palette } from '@/theme/palette';

interface HabitMonthScaleProps {
  /** Habits done per day of the month so far; index 0 is the 1st. */
  counts: number[];
  /** How many habits there are: a full bar. */
  total: number;
  today: string;
}

const BASE = 38;
const FULL_BAR = 28;

/** The month so far: a bar per day for the habits done, today's in gold. */
export function HabitMonthScale({ counts, total, today }: HabitMonthScaleProps) {
  const dayCount = getDaysInMonth(fromDayKey(today));
  const ticks = useMemo(
    (): ScaleTick[] =>
      Array.from({ length: dayCount }, (_, index) => {
        const at = index + 1;
        return { at, label: at === 1 || at % 7 === 0 ? String(at) : undefined };
      }),
    [dayCount],
  );
  return (
    <Scale
      label={`Gewoontes per dag deze maand, vandaag ${counts[counts.length - 1] ?? 0} van ${total}`}
      domain={[1, dayCount]}
      ticks={ticks}
      height={64}
      baseline={BASE}
      needle={counts.length}
      marks={(x) =>
        counts.map((count, index) => {
          const height = (count / Math.max(1, total)) * FULL_BAR;
          return height > 0 ? (
            <Rect
              key={index}
              x={x(index + 1) - 2.5}
              y={BASE - height}
              width={5}
              height={height}
              fill={index === counts.length - 1 ? palette.accent.DEFAULT : palette.accent.softLine}
            />
          ) : null;
        })
      }
    />
  );
}
