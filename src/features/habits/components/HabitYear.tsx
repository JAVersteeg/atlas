import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { Needle } from '@/components/Scale';
import type { HabitMonth } from '@/features/habits/habitYear';
import { palette } from '@/theme/palette';

interface HabitYearProps {
  months: HabitMonth[];
  today: string;
  width: number;
}

const ROW = 32;
const MIDDLE = 16;
/** Room for the month names in front of the days. */
const NAMES = 40;
const AXIS_DAYS = [1, 7, 14, 21, 28];

interface MonthRowProps {
  month: HabitMonth;
  /** Today's day of the month, in the current month only. */
  todayDay: number | null;
  width: number;
}

const dayX = (day: number, width: number) => NAMES + ((day - 1) / 30) * (width - NAMES - 5);

/** One month: a gold diamond per done day, joined where days follow each other. */
const MonthRow = memo(function MonthRow({ month, todayDay, width }: MonthRowProps) {
  const x = (day: number) => dayX(day, width);
  const done = month.days.filter((state) => state === 'done').length;
  const diamonds = month.days
    .map((state, index) =>
      state === 'done' ? `M${x(index + 1)} ${MIDDLE - 3.4} l3.4 3.4 l-3.4 3.4 l-3.4 -3.4 Z` : '',
    )
    .join(' ')
    .trim();
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${month.label}: ${done} dagen gedaan`}
    >
      <Svg width={width} height={ROW}>
        <SvgText
          x={0}
          y={MIDDLE + 5}
          fill={todayDay === null ? palette.ink.muted : palette.ink.DEFAULT}
          fontSize={13}
          fontFamily="Marcellus"
        >
          {month.label}
        </SvgText>
        {month.days.map((state, index) =>
          state === 'done' ? null : (
            <Circle
              key={index}
              cx={x(index + 1)}
              cy={MIDDLE}
              r={1}
              fill={state === 'missed' ? palette.ink.faint : palette.line.strong}
            />
          ),
        )}
        {month.runs.map((run) =>
          run.to > run.from ? (
            <Line
              key={run.from}
              x1={x(run.from)}
              x2={x(run.to)}
              y1={MIDDLE}
              y2={MIDDLE}
              stroke={palette.accent.strong}
              strokeWidth={1}
            />
          ) : null,
        )}
        {diamonds ? <Path d={diamonds} fill={palette.accent.DEFAULT} /> : null}
        {todayDay === null ? null : <Needle cx={x(todayDay)} top={4} bottom={ROW - 4} />}
      </Svg>
    </View>
  );
});

/** A year as twelve lines, one per month, with the days of the month above them. */
export function HabitYear({ months, today, width }: HabitYearProps) {
  return (
    <View>
      <Svg width={width} height={18} accessibilityElementsHidden>
        {AXIS_DAYS.map((day) => (
          <SvgText
            key={day}
            x={dayX(day, width)}
            y={12}
            fill={palette.ink.subtle}
            fontSize={11}
            fontFamily="Marcellus"
            textAnchor="middle"
          >
            {day}
          </SvgText>
        ))}
      </Svg>
      {months.map((month) => (
        <MonthRow
          key={month.key}
          month={month}
          todayDay={today.startsWith(month.key) ? Number(today.slice(8)) : null}
          width={width}
        />
      ))}
    </View>
  );
}
