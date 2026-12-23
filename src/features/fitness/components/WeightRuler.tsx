import { Rect } from 'react-native-svg';

import { Scale, type ScaleTick } from '@/components/Scale';
import { formatStepperKg } from '@/features/fitness/sets';
import { palette } from '@/theme/palette';

interface WeightRulerProps {
  value: number;
  /** The heaviest weight of last time: the grey track runs up to it. */
  last: number | null;
}

const SPAN_KG = 30;
const TICK_KG = 2.5;
const BASE = 28;

/** The weight on a ruler in kilos that moves along with it, against last time's. */
export function WeightRuler({ value, last }: WeightRulerProps) {
  const from = Math.max(0, value - SPAN_KG / 2);
  const to = from + SPAN_KG;
  const first = Math.ceil(from / TICK_KG);
  const count = Math.floor(to / TICK_KG) - first + 1;
  const ticks = Array.from({ length: count }, (_, index): ScaleTick => {
    const at = (first + index) * TICK_KG;
    return { at, label: at % 5 === 0 ? String(at) : undefined };
  });
  const lastLabel = last === null ? '' : `, vorige keer ${formatStepperKg(last)}`;
  return (
    <Scale
      label={`Gewicht: ${formatStepperKg(value)} kilo${lastLabel}`}
      domain={[from, to]}
      ticks={ticks}
      height={54}
      baseline={BASE}
      needle={value}
      marks={(x) =>
        last !== null && last > from ? (
          <Rect
            x={x(from)}
            y={BASE - 5}
            width={x(Math.min(last, to)) - x(from)}
            height={5}
            fill={palette.calendar.fixed}
          />
        ) : null
      }
    />
  );
}
