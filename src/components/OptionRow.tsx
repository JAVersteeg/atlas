import { Check } from 'lucide-react-native';
import { Pressable } from 'react-native';

import { Text } from '@/components/Text';
import { palette } from '@/theme/palette';

interface OptionRowProps {
  label: string;
  selected: boolean;
  icon?: React.ReactNode;
  onPress: () => void;
}

/** One choice in a dialog's list, the current one checked. */
export function OptionRow({ label, selected, icon, onPress }: OptionRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className="min-h-[46px] flex-row items-center gap-3 border-t border-line py-2 active:bg-line"
    >
      {icon}
      <Text className={`flex-1 ${selected ? '' : 'text-ink-muted'}`}>{label}</Text>
      {selected ? <Check size={16} color={palette.accent.DEFAULT} strokeWidth={2} /> : null}
    </Pressable>
  );
}
