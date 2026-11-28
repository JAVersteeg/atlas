import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';

interface SegmentedControlProps<T extends string> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Tabs within a screen: equal segments, the active one underlined in gold. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <View className="flex-row border-b border-line">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            className={`h-12 flex-1 items-center justify-center border-b-2 ${active ? 'border-accent' : 'border-transparent'}`}
          >
            <Text className={`font-semibold ${active ? 'text-ink' : 'text-ink-muted'}`}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
