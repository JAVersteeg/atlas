import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { palette } from '@/theme/palette';

interface SettingRowProps {
  label: string;
  /** What is set now, or the placeholder when nothing is. */
  value: string;
  /** Dims the value, for "nothing set". */
  empty?: boolean;
  onPress: () => void;
}

/** One setting on a single hairline row; pressing it opens its picker. */
export function SettingRow({ label, value, empty = false, onPress }: SettingRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      onPress={onPress}
      className="min-h-12 flex-row items-center gap-2.5 border-t border-line py-2.5 active:bg-surface-muted"
    >
      <Text className="w-28 font-engraved text-sm font-normal text-ink-muted">{label}</Text>
      <View className="flex-1">
        <Text
          className={`font-geo text-base font-normal ${empty ? 'text-ink-subtle' : 'text-ink'}`}
          numberOfLines={1}
        >
          {value}
        </Text>
      </View>
      <ChevronRight size={16} color={palette.ink.faint} strokeWidth={2} />
    </Pressable>
  );
}
