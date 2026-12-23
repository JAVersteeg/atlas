import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { palette } from '@/theme/palette';

interface SettingFieldProps {
  label: string;
  children: React.ReactNode;
}

/** One setting on a single hairline row, with its own control beside the label. */
export function SettingField({ label, children }: SettingFieldProps) {
  return (
    <View className="min-h-[48px] flex-row items-center gap-3 border-t border-line">
      <Text className="w-24 font-display text-sm text-ink-muted">{label}</Text>
      {children}
    </View>
  );
}

interface SettingRowProps {
  label: string;
  /** What is set now, or the placeholder when nothing is. */
  value: string;
  /** Dims the value, for "nothing set". */
  empty?: boolean;
  /** An icon before the value. */
  icon?: React.ReactNode;
  onPress: () => void;
}

/** A setting that opens its picker when pressed. */
export function SettingRow({ label, value, empty = false, icon, onPress }: SettingRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      onPress={onPress}
      className="active:bg-surface-muted"
    >
      <SettingField label={label}>
        {icon}
        <Text className={`flex-1 ${empty ? 'text-ink-subtle' : ''}`} numberOfLines={1}>
          {value}
        </Text>
        <ChevronRight size={15} color={palette.ink.faint} strokeWidth={1.5} />
      </SettingField>
    </Pressable>
  );
}
