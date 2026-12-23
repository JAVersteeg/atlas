import { addDays } from 'date-fns';
import { useMemo } from 'react';

import { Scale, type ScaleTick } from '@/components/Scale';
import { fromDayKey } from '@/lib/days';
import { palette } from '@/theme/palette';

interface HorizonScaleProps {
  label: string;
  today: string;
  /** The day, counted from today, whose number is gold. */
  highlight?: number;
  /** Marks; `x(0)` is today, `x(-1)` the room for what is late. Stack them up from `baseline`. */
  marks: (x: (day: number) => number, baseline: number) => React.ReactNode;
}

/** Days shown, today included. */
export const HORIZON_DAYS = 14;

const BASE = 44;

/** The coming two weeks: a tick per day, every third day numbered, the needle at today. */
export function HorizonScale({ label, today, highlight, marks }: HorizonScaleProps) {
  const ticks = useMemo(
    () =>
      Array.from({ length: HORIZON_DAYS }, (_, day): ScaleTick => ({
        at: day,
        label:
          day % 3 === 0 || day === highlight
            ? String(addDays(fromDayKey(today), day).getDate())
            : undefined,
        color:
          day === highlight ? palette.accent.DEFAULT : day === 0 ? palette.ink.DEFAULT : undefined,
      })),
    [today, highlight],
  );
  return (
    <Scale
      label={label}
      domain={[-1.1, HORIZON_DAYS - 0.8]}
      ticks={ticks}
      height={70}
      baseline={BASE}
      needle={0}
      marks={(x) => marks(x, BASE)}
    />
  );
}
