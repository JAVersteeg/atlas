import { Bell, Check } from 'lucide-react-native';
import { memo, useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Text } from '@/components/Text';
import { rowDay } from '@/features/todos/dueLabel';
import type { Todo } from '@/features/todos/todoForm';
import { palette } from '@/theme/palette';

interface TodoRowProps {
  todo: Todo;
  today: string;
  /** The list's name, shown when todos of several lists are on screen. */
  listName: string | null;
  onToggle: (todoId: string, done: boolean) => void;
  onOpen: (todoId: string) => void;
}

/** One todo: its day or time, the title with its list and a bell, and a circle to check it off. */
export const TodoRow = memo(function TodoRow({
  todo,
  today,
  listName,
  onToggle,
  onOpen,
}: TodoRowProps) {
  const done = todo.completed_at !== null;
  const unread = todo.opened_at === null && !done;
  const overdue = !done && todo.due_date !== null && todo.due_date < today;
  // Checking off pops the box and dims the row, so the tap is seen before the row goes.
  const pop = useSharedValue(1);
  const dim = useSharedValue(done ? 0.55 : 1);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (done) pop.value = withSequence(withTiming(1.3, { duration: 90 }), withSpring(1));
    dim.value = withTiming(done ? 0.55 : 1, { duration: 220 });
  }, [done, pop, dim]);
  const boxStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const dimStyle = useAnimatedStyle(() => ({ opacity: dim.value }));

  return (
    <View className="flex-row items-center border-b border-line">
      <Pressable
        accessibilityRole="button"
        onPress={() => onOpen(todo.id)}
        className="flex-1 active:opacity-60"
      >
        <Animated.View className="min-h-[38px] flex-row items-center gap-3 py-1" style={dimStyle}>
          <Text
            className={`w-12 font-display text-sm ${overdue ? 'text-danger-softFg' : 'text-ink-muted'}`}
          >
            {rowDay(todo, today)}
          </Text>
          <View className="flex-1 flex-row items-center gap-2">
            {unread ? (
              <View
                accessibilityLabel="Ongelezen"
                className="ml-px h-[6px] w-[6px] rotate-45 bg-accent"
              />
            ) : null}
            <Text
              className={`flex-1 ${done ? 'text-ink-muted line-through' : ''}`}
              numberOfLines={2}
            >
              {todo.title}
            </Text>
          </View>
          {listName ? <Text className="text-xs text-ink-subtle">{listName}</Text> : null}
          {todo.remind_at && !done ? (
            <Bell size={13} color={palette.ink.subtle} strokeWidth={1.5} />
          ) : null}
        </Animated.View>
      </Pressable>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={todo.title}
        onPress={() => onToggle(todo.id, !done)}
        className="-mr-3 w-11 items-center justify-center self-stretch"
      >
        <Animated.View
          className={`h-[18px] w-[18px] items-center justify-center rounded-full border ${done ? 'border-accent bg-accent' : 'border-ink-faint'}`}
          style={boxStyle}
        >
          {done ? <Check size={12} color={palette.accent.fg} strokeWidth={3} /> : null}
        </Animated.View>
      </Pressable>
    </View>
  );
});
