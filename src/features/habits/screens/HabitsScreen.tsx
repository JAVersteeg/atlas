import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Bell, CircleCheckBig, Plus } from 'lucide-react-native';
import { Fragment, useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { HeaderButton } from '@/components/HeaderButton';
import { Screen } from '@/components/Screen';
import { Caption, SmallHeader } from '@/components/Typography';
import { AddHabitModal } from '@/features/habits/components/AddHabitModal';
import { ArchivedHabitsModal } from '@/features/habits/components/ArchivedHabitsModal';
import { HabitDaysHeader } from '@/features/habits/components/HabitDaysHeader';
import { HabitEditModal } from '@/features/habits/components/HabitEditModal';
import { HabitMonthScale } from '@/features/habits/components/HabitMonthScale';
import { HabitRemindersModal } from '@/features/habits/components/HabitRemindersModal';
import { HabitRow } from '@/features/habits/components/HabitRow';
import { HabitValueModal } from '@/features/habits/components/HabitValueModal';
import { categoryNames, groupByCategory, UNASSIGNED } from '@/features/habits/habitCategories';
import {
  HABIT_DAY_COUNT,
  monthCounts,
  recentDays,
  type HabitDay,
} from '@/features/habits/habitDays';
import { useArchivedHabits } from '@/features/habits/hooks/useArchivedHabits';
import { useHabits, type Habit } from '@/features/habits/hooks/useHabits';
import { useToday } from '@/hooks/useToday';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

export function HabitsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const today = useToday();
  const days = useMemo(() => recentDays(today, HABIT_DAY_COUNT), [today]);
  const {
    habits,
    checkins,
    isLoading,
    error,
    toggle,
    setDay,
    addHabit,
    updateHabit,
    archiveHabit,
    restoreHabit,
    reloadIfChanged,
  } = useHabits(today);
  useFocusEffect(reloadIfChanged);
  const [editingValue, setEditingValue] = useState<{ habit: Habit; day: HabitDay } | null>(null);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showReminders, setShowReminders] = useState(false);
  const archived = useArchivedHabits(showArchived);
  const editValue = useCallback(
    (habit: Habit, day: HabitDay) => setEditingValue({ habit, day }),
    [],
  );
  const editHabit = useCallback((habit: Habit) => setEditingHabit(habit), []);
  const groups = useMemo(() => groupByCategory(habits), [habits]);
  const categories = useMemo(() => categoryNames(habits), [habits]);
  const counts = useMemo(
    () =>
      monthCounts(
        habits.map((habit) => checkins[habit.id]),
        today,
      ),
    [habits, checkins, today],
  );
  // Category headings only appear once at least one habit has a category.
  const showCategories = categories.length > 0;

  const openHabit = useCallback(
    (habit: Habit) => navigation.navigate('HabitDetail', { habitId: habit.id, name: habit.name }),
    [navigation],
  );

  // Asked on top of the edit dialog, which stays open if the archive is cancelled.
  const [confirmingArchive, setConfirmingArchive] = useState(false);

  return (
    <Screen
      title="Gewoontes"
      actions={
        <>
          <HeaderButton icon={Bell} label="Herinneringen" onPress={() => setShowReminders(true)} />
          <HeaderButton icon={Plus} label="Gewoonte toevoegen" onPress={() => setShowAdd(true)} />
        </>
      }
    >
      {error ? <Caption className="text-danger-softFg">{error}</Caption> : null}
      {isLoading ? (
        <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />
      ) : habits.length === 0 ? (
        <EmptyState
          icon={CircleCheckBig}
          title="Nog geen gewoontes"
          body="Voeg met de plus je eerste gewoonte toe."
        />
      ) : (
        <View>
          <HabitMonthScale counts={counts} total={habits.length} today={today} />
          <View className="h-3" />
          <HabitDaysHeader
            days={days}
            done={counts[counts.length - 1] ?? 0}
            total={habits.length}
          />
          {groups.map((group) => (
            <Fragment key={group.category ?? UNASSIGNED}>
              {showCategories ? (
                <SmallHeader className="border-b border-line pb-1.5 pt-4" numberOfLines={1}>
                  {group.category ?? UNASSIGNED}
                </SmallHeader>
              ) : null}
              {group.habits.map((habit) => (
                <HabitRow
                  key={habit.id}
                  habit={habit}
                  days={days}
                  checkins={checkins[habit.id]}
                  onToggle={toggle}
                  onEditValue={editValue}
                  onOpen={openHabit}
                  onEdit={editHabit}
                />
              ))}
            </Fragment>
          ))}
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        onPress={() => setShowArchived(true)}
        className="h-11 justify-center"
      >
        <Caption className="text-xs text-ink-subtle">Gearchiveerde gewoontes</Caption>
      </Pressable>
      {editingValue ? (
        <HabitValueModal
          title={editingValue.habit.name}
          subtitle={`${editingValue.day.weekday} ${editingValue.day.dayOfMonth}`}
          unit={editingValue.habit.unit}
          initial={checkins[editingValue.habit.id]?.get(editingValue.day.key) ?? null}
          onSave={(value) => {
            void setDay(editingValue.habit.id, editingValue.day.key, value);
            setEditingValue(null);
          }}
          onClose={() => setEditingValue(null)}
        />
      ) : null}
      {showAdd ? <AddHabitModal onAdd={addHabit} onClose={() => setShowAdd(false)} /> : null}
      {showReminders ? <HabitRemindersModal onClose={() => setShowReminders(false)} /> : null}
      {showArchived ? (
        <ArchivedHabitsModal
          habits={archived.habits}
          isLoading={archived.isLoading}
          error={archived.error}
          onRestore={async (habit) => {
            if (await restoreHabit(habit.id)) archived.remove(habit.id);
          }}
          onClose={() => setShowArchived(false)}
        />
      ) : null}
      {editingHabit ? (
        <HabitEditModal
          habit={editingHabit}
          categories={categories}
          onSave={async (changes) => {
            if (await updateHabit(editingHabit.id, changes)) setEditingHabit(null);
          }}
          onArchive={() => setConfirmingArchive(true)}
          onClose={() => setEditingHabit(null)}
        />
      ) : null}
      {editingHabit && confirmingArchive ? (
        <ConfirmDialog
          title="Gewoonte archiveren?"
          body={editingHabit.name}
          confirmLabel="Archiveren"
          onConfirm={() => {
            void archiveHabit(editingHabit.id);
            setConfirmingArchive(false);
            setEditingHabit(null);
          }}
          onClose={() => setConfirmingArchive(false)}
        />
      ) : null}
    </Screen>
  );
}
