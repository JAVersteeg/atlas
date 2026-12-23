import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { addDays } from 'date-fns';
import { Dumbbell } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { Switcher } from '@/components/Switcher';
import { Caption } from '@/components/Typography';
import { DayExerciseRow } from '@/features/fitness/components/DayExerciseRow';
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
      <View>
        <Switcher
          label={dayLabel(day, today)}
          previousLabel="Vorige dag"
          nextLabel="Volgende dag"
          onPrevious={() => shift(-1)}
          onNext={day < today ? () => shift(1) : undefined}
          onPressLabel={() => setSelection({ day: today, today })}
        />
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
            <DayExerciseRow key={entry.exercise.id} entry={entry} onPress={openExercise} />
          ))
        )}
      </View>
      <Button
        label="Oefening toevoegen"
        onPress={() => navigation.navigate('ExercisePicker', { day })}
      />
    </Screen>
  );
}
