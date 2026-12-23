import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';

interface SegmentedControlProps<T extends string> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Tabs within a screen on a gold hairline, a diamond under the active one. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <View className="flex-row border-b border-accent-softLine">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            className="h-11 flex-1 items-center justify-center"
          >
            <Text className={active ? 'text-ink' : 'text-ink-subtle'}>{option.label}</Text>
            {active ? (
              <View className="absolute -bottom-1 h-[7px] w-[7px] rotate-45 bg-accent" />
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
