import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { addDays } from 'date-fns';
import { ChevronLeft, ChevronRight, Dumbbell } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Caption, SectionTitle } from '@/components/Typography';
import { DayExerciseCard } from '@/features/fitness/components/DayExerciseCard';
import { useDaySets, type DayExercise } from '@/features/fitness/hooks/useDaySets';
import { dayLabel } from '@/features/fitness/sets';
import { useToday } from '@/hooks/useToday';
import { fromDayKey, toDayKey } from '@/lib/days';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

/** One training day: its exercises with their sets, and the way to log another exercise. */
export function FitnessScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const today = useToday();
  // The chosen day, remembered with the today it was chosen on: past midnight it resets to today.
  const [selection, setSelection] = useState({ day: today, today });
  const day = selection.today === today ? selection.day : today;
  const { exercises, isLoading, error } = useDaySets(day);
  const shift = (days: number) =>
    setSelection({ day: toDayKey(addDays(fromDayKey(day), days)), today });

  const openExercise = useCallback(
    (entry: DayExercise) =>
      navigation.navigate('Exercise', {
        exerciseId: entry.exercise.id,
        name: entry.exercise.name,
        day,
      }),
    [navigation, day],
  );

  return (
    <Screen title="Fitness" onBack={navigation.goBack}>
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Vorige dag"
          onPress={() => shift(-1)}
          className="h-11 w-11 items-center justify-center rounded"
        >
          <ChevronLeft size={24} color={palette.ink.DEFAULT} strokeWidth={2} />
        </Pressable>
        <SectionTitle>{dayLabel(day, today)}</SectionTitle>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volgende dag"
          disabled={day >= today}
          onPress={() => shift(1)}
          className={`h-11 w-11 items-center justify-center rounded ${day >= today ? 'opacity-30' : ''}`}
        >
          <ChevronRight size={24} color={palette.ink.DEFAULT} strokeWidth={2} />
        </Pressable>
      </View>

      {error ? <Caption className="text-danger-softFg">{error}</Caption> : null}
      {isLoading ? (
        <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />
      ) : exercises.length === 0 ? (
        <EmptyState
          icon={Dumbbell}
          title="Geen training"
          body="Er zijn op deze dag geen oefeningen gelogd."
        />
      ) : (
        exercises.map((entry) => (
          <DayExerciseCard key={entry.exercise.id} entry={entry} onPress={openExercise} />
        ))
      )}

      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate('ExercisePicker', { day })}
        className="h-12 items-center justify-center rounded bg-accent active:bg-accent-strong"
      >
        <Text className="font-semibold text-accent-fg">+ Oefening</Text>
      </Pressable>
    </Screen>
  );
}
