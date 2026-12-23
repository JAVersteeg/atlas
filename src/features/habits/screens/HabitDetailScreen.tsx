import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Pencil } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ActivityIndicator, useWindowDimensions, View } from 'react-native';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { HeaderButton } from '@/components/HeaderButton';
import { Screen } from '@/components/Screen';
import { Switcher } from '@/components/Switcher';
import { Caption, Metric } from '@/components/Typography';
import { HabitEditModal } from '@/features/habits/components/HabitEditModal';
import { HabitYear } from '@/features/habits/components/HabitYear';
import { buildYear, habitStats } from '@/features/habits/habitYear';
import { useHabitEditor } from '@/features/habits/hooks/useHabitEditor';
import { useHabitHistory } from '@/features/habits/hooks/useHabitHistory';
import { useToday } from '@/hooks/useToday';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

type HabitDetailScreenProps = NativeStackScreenProps<RootStackParamList, 'HabitDetail'>;

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View className="flex-1">
      <Metric className="text-3xl">{value}</Metric>
      <Caption className="text-xs text-ink-subtle">{label}</Caption>
    </View>
  );
}

/** One habit's history a year at a time, with its streaks above it. */
export function HabitDetailScreen({ navigation, route }: HabitDetailScreenProps) {
  const { habitId, name } = route.params;
  const today = useToday();
  const { days, isLoading, error } = useHabitHistory(habitId);
  const editor = useHabitEditor(habitId);
  const [dialog, setDialog] = useState<'edit' | 'archive' | null>(null);
  const { width } = useWindowDimensions();

  const thisYear = Number(today.slice(0, 4));
  const firstYear = Number((days[0] ?? today).slice(0, 4));
  const [picked, setPicked] = useState<number | null>(null);
  const year = picked ?? thisYear;
  const months = useMemo(() => buildYear(year, today, days), [year, today, days]);
  const stats = useMemo(() => habitStats(year, today, days), [year, today, days]);
  const message = error ?? editor.error;

  return (
    <Screen
      title={editor.habit?.name ?? name}
      onBack={navigation.goBack}
      actions={
        editor.habit ? (
          <HeaderButton icon={Pencil} label="Gewoonte bewerken" onPress={() => setDialog('edit')} />
        ) : undefined
      }
    >
      {message ? <Caption className="text-danger-softFg">{message}</Caption> : null}
      {isLoading ? (
        <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />
      ) : (
        <>
          <View className="flex-row gap-3">
            <Stat value={stats.streak} label={stats.streak === 1 ? 'dag op rij' : 'dagen op rij'} />
            <Stat value={stats.longest} label="langste reeks" />
            <Stat value={stats.done} label={`van ${stats.total} dagen`} />
          </View>
          <View>
            <Switcher
              label={String(year)}
              previousLabel="Vorig jaar"
              nextLabel="Volgend jaar"
              onPrevious={year > firstYear ? () => setPicked(year - 1) : undefined}
              onNext={year < thisYear ? () => setPicked(year + 1) : undefined}
            />
            {/* The page has 20dp margins on both sides. */}
            <HabitYear months={months} today={today} width={width - 40} />
          </View>
        </>
      )}
      {editor.habit && dialog ? (
        <HabitEditModal
          habit={editor.habit}
          categories={editor.categories}
          onSave={async (changes) => {
            if (await editor.save(changes)) setDialog(null);
          }}
          onArchive={() => setDialog('archive')}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {editor.habit && dialog === 'archive' ? (
        <ConfirmDialog
          title="Gewoonte archiveren?"
          body={editor.habit.name}
          confirmLabel="Archiveren"
          onConfirm={async () => {
            if (await editor.archive()) navigation.goBack();
            else setDialog(null);
          }}
          onClose={() => setDialog('edit')}
        />
      ) : null}
    </Screen>
  );
}
