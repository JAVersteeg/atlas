import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Bell, CircleCheckBig, Plus } from 'lucide-react-native';
import { Fragment, useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, useWindowDimensions, View } from 'react-native';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { SectionBand } from '@/components/SectionBand';
import { Caption } from '@/components/Typography';
import { AddHabitModal } from '@/features/habits/components/AddHabitModal';
import { ArchivedHabitsModal } from '@/features/habits/components/ArchivedHabitsModal';
import { HabitDaysHeader } from '@/features/habits/components/HabitDaysHeader';
import { HabitEditModal } from '@/features/habits/components/HabitEditModal';
import { HabitRemindersModal } from '@/features/habits/components/HabitRemindersModal';
import { HabitRow } from '@/features/habits/components/HabitRow';
import { HabitValueModal } from '@/features/habits/components/HabitValueModal';
import { categoryNames, groupByCategory, UNASSIGNED } from '@/features/habits/habitCategories';
import { recentDays, visibleDayCount, type HabitDay } from '@/features/habits/habitDays';
import { useArchivedHabits } from '@/features/habits/hooks/useArchivedHabits';
import { useHabits, type Habit } from '@/features/habits/hooks/useHabits';
import { useToday } from '@/hooks/useToday';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

export function HabitsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const today = useToday();
  const { width } = useWindowDimensions();
  const days = useMemo(() => recentDays(today, visibleDayCount(width)), [today, width]);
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
  } = useHabits(today);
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
  // Category bands only appear once at least one habit has a category.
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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Herinneringen"
            onPress={() => setShowReminders(true)}
            className="h-11 w-11 items-center justify-center"
          >
            <Bell size={24} color={palette.white} strokeWidth={2.25} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Gewoonte toevoegen"
            onPress={() => setShowAdd(true)}
            className="h-11 w-11 items-center justify-center"
          >
            <Plus size={26} color={palette.white} strokeWidth={2.5} />
          </Pressable>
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
          body="Voeg hieronder je eerste gewoonte toe."
        />
      ) : (
        <View>
          <HabitDaysHeader days={days} />
          {groups.map((group, groupIndex) => (
            <Fragment key={group.category ?? UNASSIGNED}>
              {showCategories ? ( // -mx/px 14px: the band reaches 2px from the screen edge; the title lines up with the habit names.
                <SectionBand
                  title={group.category ?? UNASSIGNED}
                  className="-mx-[14px] px-[14px]"
                />
              ) : null}
              {group.habits.map((habit, index) => (
                <HabitRow
                  key={habit.id}
                  habit={habit}
                  days={days}
                  checkins={checkins[habit.id]}
                  onToggle={toggle}
                  onEditValue={editValue}
                  onOpen={openHabit}
                  onEdit={editHabit}
                  isLast={groupIndex === groups.length - 1 && index === group.habits.length - 1}
                />
              ))}
            </Fragment>
          ))}
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        onPress={() => setShowArchived(true)}
        className="items-center py-2"
      >
        <Caption className="text-xs text-ink-faint">Gearchiveerde gewoontes</Caption>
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
