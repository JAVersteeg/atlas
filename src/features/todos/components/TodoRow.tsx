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
import { Caption } from '@/components/Typography';
import { dueLabel } from '@/features/todos/dueLabel';
import type { Todo } from '@/features/todos/todoForm';
import { palette } from '@/theme/palette';

interface TodoRowProps {
  todo: Todo;
  today: string;
  /** The list's name, shown when todos of several lists are on screen. */
  listName: string | null;
  onToggle: (todoId: string, done: boolean) => void;
  onOpen: (todoId: string) => void;
  /** The last row of its group has no divider under it. */
  isLast?: boolean;
}

/** One todo: a check-off box, the title, and its due day, list and reminder. */
export const TodoRow = memo(function TodoRow({
  todo,
  today,
  listName,
  onToggle,
  onOpen,
  isLast = false,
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
  const meta = [todo.due_date ? dueLabel(todo.due_date, today) : null, listName].filter(Boolean);

  return (
    <View className={`flex-row items-center ${isLast ? '' : 'border-b border-line'}`}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={todo.title}
        onPress={() => onToggle(todo.id, !done)}
        className="h-12 w-12 items-center justify-center"
      >
        <Animated.View
          className={`h-6 w-6 items-center justify-center rounded-sm border-2 ${done ? 'border-accent bg-accent' : 'border-ink-subtle'}`}
          style={boxStyle}
        >
          {done ? <Check size={16} color={palette.accent.fg} strokeWidth={3} /> : null}
        </Animated.View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => onOpen(todo.id)}
        className="min-h-12 flex-1 justify-center py-2 pr-4"
      >
        <Animated.View style={dimStyle}>
          <View className="flex-row items-center gap-2">
            {unread ? (
              <View accessibilityLabel="Ongelezen" className="h-2.5 w-2.5 rounded-full bg-accent" />
            ) : null}
            <Text
              className={`flex-1 text-base ${done ? 'text-ink-muted line-through' : ''}`}
              numberOfLines={2}
            >
              {todo.title}
            </Text>
          </View>
          {meta.length > 0 || todo.remind_at ? (
            <View className="flex-row items-center gap-1.5">
              {meta.length > 0 ? (
                <Caption className={`text-xs ${overdue ? 'text-danger-softFg' : ''}`}>
                  {meta.join(' · ')}
                </Caption>
              ) : null}
              {todo.remind_at && !done ? (
                <Bell size={12} color={palette.ink.subtle} strokeWidth={2} />
              ) : null}
            </View>
          ) : null}
        </Animated.View>
      </Pressable>
    </View>
  );
});
