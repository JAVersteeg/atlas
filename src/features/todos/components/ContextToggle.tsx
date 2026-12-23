import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Text } from '@/components/Text';
import { TODO_CONTEXT_LABELS, type TodoContext } from '@/features/todos/todoForm';

interface ContextToggleProps {
  value: TodoContext;
  onChange: (context: TodoContext) => void;
}

const CONTEXTS = ['private', 'work'] as const;

/** Each half of the toggle; the fill slides by this much. */
const TOGGLE_HALF_PX = 54;

/** Privé | Werk in a header: which items the screen shows. The fill slides between the halves. */
export function ContextToggle({ value, onChange }: ContextToggleProps) {
  const offset = useSharedValue(CONTEXTS.indexOf(value) * TOGGLE_HALF_PX);
  useEffect(() => {
    offset.value = withTiming(CONTEXTS.indexOf(value) * TOGGLE_HALF_PX, { duration: 200 });
  }, [offset, value]);
  const fill = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));

  return (
    <View className="h-8 flex-row overflow-hidden rounded border border-accent-softLine">
      <Animated.View
        className="absolute inset-y-0 left-0 bg-accent-soft"
        style={[{ width: TOGGLE_HALF_PX }, fill]}
      />
      {CONTEXTS.map((context) => {
        const selected = value === context;
        return (
          <Pressable
            key={context}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(context)}
            hitSlop={{ top: 6, bottom: 6 }}
            className="items-center justify-center"
            style={{ width: TOGGLE_HALF_PX }}
          >
            <Text className={`text-sm ${selected ? 'text-accent-softFg' : 'text-ink-subtle'}`}>
              {TODO_CONTEXT_LABELS[context]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
