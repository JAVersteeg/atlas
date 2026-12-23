import { Pressable, View } from 'react-native';

import { SettingField } from '@/components/SettingRow';
import { Text } from '@/components/Text';
import { TODO_CONTEXT_LABELS, type TodoContext } from '@/features/todos/todoForm';

interface ContextFieldProps {
  /** Null when neither is set. */
  value: TodoContext | null;
  onPress: (context: TodoContext) => void;
}

/** Private or work, two buttons on one hairline row. */
export function ContextField({ value, onPress }: ContextFieldProps) {
  return (
    <SettingField label="Soort">
      <View className="flex-1 flex-row gap-2 py-2">
        {(['private', 'work'] as const).map((option) => {
          const selected = value === option;
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onPress(option)}
              hitSlop={{ top: 6, bottom: 6 }}
              className={`h-8 justify-center rounded border px-3 ${selected ? 'border-accent-strong bg-accent-soft' : 'border-line'}`}
            >
              <Text className={`text-sm ${selected ? 'text-accent-softFg' : 'text-ink-subtle'}`}>
                {TODO_CONTEXT_LABELS[option]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SettingField>
  );
}
