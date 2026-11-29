import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChevronRight } from 'lucide-react-native';
import { useCallback, useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { SectionCard } from '@/components/SectionCard';
import { Caption, Metric, SmallHeader } from '@/components/Typography';
import { useTodos } from '@/features/todos/hooks/useTodos';
import { useToday } from '@/hooks/useToday';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

/** The dashboard card: how many todos are due today and how many are overdue. */
export function TodayTodosCard() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const today = useToday();
  const { todos, isLoading, reload } = useTodos();

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const { dueToday, overdue } = useMemo(() => {
    const open = todos.filter((todo) => todo.completed_at === null && todo.due_date !== null);
    return {
      dueToday: open.filter((todo) => todo.due_date === today).length,
      overdue: open.filter((todo) => (todo.due_date ?? today) < today).length,
    };
  }, [todos, today]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Naar je todo's"
      onPress={() => navigation.navigate('Tabs', { screen: "Todo's" })}
    >
      <SectionCard className="flex-row items-center gap-4">
        <View className="flex-1 gap-1">
          <SmallHeader>Todo&apos;s vandaag</SmallHeader>
          <Caption>
            {isLoading
              ? 'Laden…'
              : overdue > 0
                ? `${overdue} te laat`
                : dueToday === 0
                  ? 'Niets gepland voor vandaag'
                  : 'Dit staat vandaag op de planning'}
          </Caption>
        </View>
        {isLoading ? null : <Metric className="text-3xl text-accent">{dueToday}</Metric>}
        <ChevronRight size={18} color={palette.ink.faint} />
      </SectionCard>
    </Pressable>
  );
}
