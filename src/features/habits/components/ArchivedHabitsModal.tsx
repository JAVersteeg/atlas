import { ActivityIndicator, Modal, Pressable, ScrollView, View } from 'react-native';

import { Text } from '@/components/Text';
import { Caption, SectionTitle } from '@/components/Typography';
import type { Habit } from '@/features/habits/hooks/useHabits';
import { palette } from '@/theme/palette';

interface ArchivedHabitsModalProps {
  habits: Habit[];
  isLoading: boolean;
  error: string | null;
  onRestore: (habit: Habit) => void;
  onClose: () => void;
}

/** The archived habits, each with a button to bring it back. */
export function ArchivedHabitsModal({
  habits,
  isLoading,
  error,
  onRestore,
  onClose,
}: ArchivedHabitsModalProps) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable className="flex-1 items-center justify-center bg-black/60 px-6" onPress={onClose}>
        <Pressable className="max-h-[70%] w-full max-w-sm gap-3 rounded-lg border border-line bg-surface-muted p-5">
          <SectionTitle>Gearchiveerd</SectionTitle>
          {error ? <Caption className="text-danger-softFg">{error}</Caption> : null}
          {isLoading ? (
            <ActivityIndicator color={palette.accent.DEFAULT} className="py-6" />
          ) : habits.length === 0 && !error ? (
            <Caption>Geen gearchiveerde gewoontes.</Caption>
          ) : (
            <ScrollView>
              {habits.map((habit) => (
                <View
                  key={habit.id}
                  className="flex-row items-center justify-between border-b border-line/60 py-1"
                >
                  <Text className="flex-1 pr-2 text-base" numberOfLines={2}>
                    {habit.name}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${habit.name} terugzetten`}
                    onPress={() => onRestore(habit)}
                    className="h-11 justify-center px-3"
                  >
                    <Text className="font-semibold text-accent">Terugzetten</Text>
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          )}
          <View className="flex-row justify-end">
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              className="h-11 justify-center px-4"
            >
              <Text className="text-ink-muted">Sluiten</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
