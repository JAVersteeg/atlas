import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { NOTE_TEXT_CLASS } from '@/features/notes/noteType';
import { palette } from '@/theme/palette';

const COLUMN_PX = 26;

interface TaskBoxProps {
  checked: boolean;
  /** The task's text, for screen readers. */
  label: string;
  /** Without it the box only shows. */
  onToggle?: () => void;
}

/** The checkbox in front of a task in a note, on the first line of its text. */
export function TaskBox({ checked, label, onToggle }: TaskBoxProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      disabled={!onToggle}
      onPress={onToggle}
      hitSlop={{ top: 8, bottom: 8, left: 14, right: 4 }}
      className="self-start"
      style={{ width: COLUMN_PX }}
    >
      {/* As tall as a line of text, so the box is centred on the first one. */}
      <Text className={`opacity-0 ${NOTE_TEXT_CLASS}`}> </Text>
      <View className="absolute inset-0 justify-center">
        <View
          className={`h-4 w-4 items-center justify-center rounded-full border ${checked ? 'border-accent bg-accent' : 'border-ink-faint'}`}
        >
          {checked ? <Check size={11} color={palette.accent.fg} strokeWidth={3} /> : null}
        </View>
      </View>
    </Pressable>
  );
}
