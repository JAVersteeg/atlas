import { Pressable } from 'react-native';

import { Text } from '@/components/Text';

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Greyed out and not pressable. */
  disabled?: boolean;
}

/** A selectable filter or option; selected chips take the soft gold tint. */
export function Chip({ label, selected, onPress, disabled = false }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      // 36dp tall; the slop makes the tap target 48dp.
      hitSlop={{ top: 6, bottom: 6 }}
      className={`h-9 justify-center rounded border px-3 ${disabled ? 'opacity-40' : ''} ${selected ? 'border-accent-softLine bg-accent-soft' : 'border-line bg-surface-muted'}`}
    >
      <Text className={`text-sm ${selected ? 'text-accent-softFg' : 'text-ink-muted'}`}>
        {label}
      </Text>
    </Pressable>
  );
}
