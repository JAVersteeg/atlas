import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo } from 'react';
import { ActivityIndicator, useWindowDimensions, View } from 'react-native';

import { ScreenHeader } from '@/components/ScreenHeader';
import { Caption } from '@/components/Typography';
import { HabitHeatmap } from '@/features/habits/components/HabitHeatmap';
import { buildWeeks } from '@/features/habits/heatmap';
import { useHabitHistory } from '@/features/habits/hooks/useHabitHistory';
import { useToday } from '@/hooks/useToday';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

type HabitDetailScreenProps = NativeStackScreenProps<RootStackParamList, 'HabitDetail'>;

/** One habit's whole history as a heatmap: a column per week, a square per day. */
export function HabitDetailScreen({ navigation, route }: HabitDetailScreenProps) {
  const today = useToday();
  const { days, isLoading, error } = useHabitHistory(route.params.habitId);
  const weeks = useMemo(() => buildWeeks(days[0] ?? today, today, new Set(days)), [days, today]);
  const { width } = useWindowDimensions();

  return (
    <View className="flex-1 bg-surface">
      <ScreenHeader title={route.params.name} onBack={navigation.goBack} />
      <View className="flex-1 px-4 pt-2">
        {error ? <Caption className="text-danger-softFg">{error}</Caption> : null}
        {isLoading ? (
          <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />
        ) : (
          // The screen has 16dp padding on both sides.
          <HabitHeatmap weeks={weeks} width={width - 32} />
        )}
      </View>
    </View>
  );
}
