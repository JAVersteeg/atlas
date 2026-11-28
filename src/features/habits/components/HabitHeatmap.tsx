import { memo } from 'react';
import { FlatList, PixelRatio, View } from 'react-native';

import { Text } from '@/components/Text';
import { Metric } from '@/components/Typography';
import type { HeatmapWeek } from '@/features/habits/heatmap';

interface HabitHeatmapProps {
  weeks: HeatmapWeek[];
  /** The width the list gets on screen; the newest weeks fill it when the list opens. */
  width: number;
}

// Whole device pixels: on a 2.625x screen 1dp is 2.6px, so unsnapped gaps render 2px or 3px wide.
const SQUARE = PixelRatio.roundToNearestPixel(20);
const GAP = PixelRatio.roundToNearestPixel(1);
/** One column: a square plus the gap after it. */
const COLUMN = SQUARE + GAP;
/** Room for the last label, which is wider than its column. */
const LABEL_OVERFLOW = 48;
const LABEL_WIDTH = 64;

interface WeekColumnProps {
  week: HeatmapWeek;
}

const WeekColumn = memo(function WeekColumn({ week }: WeekColumnProps) {
  return (
    <View style={{ width: COLUMN, paddingRight: GAP, gap: GAP }}>
      <View style={{ height: 16 }}>
        {week.monthLabel ? (
          <Text
            className="absolute left-0 top-0 text-[11px] text-ink-muted"
            style={{ width: LABEL_WIDTH }}
            numberOfLines={1}
          >
            {week.monthLabel}
          </Text>
        ) : null}
      </View>
      {week.days.map((day, index) =>
        day ? (
          <View
            key={day.key}
            accessibilityLabel={`${day.key}, ${day.checked ? 'afgevinkt' : 'niet afgevinkt'}`}
            className={`items-center justify-center rounded-sm border ${
              day.checked ? 'border-accent bg-accent' : 'border-line'
            }`}
            style={{ width: SQUARE, height: SQUARE }}
          >
            <Metric
              className={`text-[11px] font-bold ${day.checked ? 'text-accent-fg' : 'text-ink-subtle'}`}
            >
              {day.dayOfMonth}
            </Metric>
          </View>
        ) : (
          <View key={`${week.key}-${index}`} style={{ width: SQUARE, height: SQUARE }} />
        ),
      )}
    </View>
  );
});

/**
 * A column per week, Monday at the top: gold and filled when checked, an outline when not. Only the
 * columns near the screen are drawn, so a habit with years of history opens at once.
 */
export function HabitHeatmap({ weeks, width }: HabitHeatmapProps) {
  const visibleColumns = Math.floor((width - LABEL_OVERFLOW) / COLUMN);
  return (
    <FlatList
      horizontal
      data={weeks}
      keyExtractor={(week) => week.key}
      renderItem={({ item }) => <WeekColumn week={item} />}
      getItemLayout={(_, index) => ({ length: COLUMN, offset: COLUMN * index, index })}
      // Open on the newest weeks; older weeks are a swipe to the right.
      initialScrollIndex={Math.max(0, weeks.length - visibleColumns)}
      initialNumToRender={visibleColumns + 4}
      windowSize={7}
      showsHorizontalScrollIndicator={false}
      ListFooterComponent={<View style={{ width: LABEL_OVERFLOW }} />}
      className="flex-grow-0"
    />
  );
}
