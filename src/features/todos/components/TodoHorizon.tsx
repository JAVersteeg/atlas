import { useMemo } from 'react';
import { Text as SvgText } from 'react-native-svg';

import { HORIZON_DAYS, HorizonScale } from '@/components/HorizonScale';
import { Diamond } from '@/components/Scale';
import type { Todo } from '@/features/todos/todoForm';
import { todoHorizon } from '@/features/todos/todoHorizon';
import { palette } from '@/theme/palette';

interface TodoHorizonProps {
  /** The open todos on screen. */
  todos: Todo[];
  today: string;
}

/** A taller stack ends in a count. */
const MAX_STACK = 3;
const STEP = 11;

interface StackProps {
  cx: number;
  baseline: number;
  count: number;
  late?: boolean;
}

function Stack({ cx, baseline, count, late = false }: StackProps) {
  const shown = count > MAX_STACK ? MAX_STACK - 1 : count;
  const y = (index: number) => baseline - 8 - index * STEP;
  const color = late ? palette.danger.softFg : palette.ink.DEFAULT;
  return (
    <>
      {Array.from({ length: shown }, (_, index) => (
        <Diamond key={index} cx={cx} cy={y(index)} stroke={color} fill={late ? color : undefined} />
      ))}
      {count > shown ? (
        <SvgText
          x={cx}
          y={y(shown) + 4}
          fill={color}
          fontSize={10}
          fontFamily="Marcellus"
          textAnchor="middle"
        >
          {`+${count - shown}`}
        </SvgText>
      ) : null}
    </>
  );
}

/** The coming two weeks with a diamond per todo on its day; late ones are red, left of today. */
export function TodoHorizon({ todos, today }: TodoHorizonProps) {
  const { late, perDay } = useMemo(() => todoHorizon(todos, today, HORIZON_DAYS), [todos, today]);
  return (
    <HorizonScale
      label={`Todo's in de komende twee weken: ${late} te laat, ${perDay[0]} vandaag, ${perDay[1]} morgen`}
      today={today}
      marks={(x, baseline) => (
        <>
          {late > 0 ? <Stack cx={x(-0.75)} baseline={baseline} count={late} late /> : null}
          {perDay.map((count, day) =>
            count > 0 ? (
              // Today's stack stands beside the needle, not on it.
              <Stack
                key={day}
                cx={x(day) + (day === 0 ? 9 : 0)}
                baseline={baseline}
                count={count}
              />
            ) : null,
          )}
        </>
      )}
    />
  );
}
