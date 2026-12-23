import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { SmallHeader } from '@/components/Typography';
import { palette } from '@/theme/palette';

interface SwitcherProps {
  label: string;
  previousLabel: string;
  nextLabel: string;
  /** Omit at the end of the range; the arrow then shows dimmed. */
  onPrevious?: () => void;
  onNext?: () => void;
  /** Tapping the label, e.g. back to today. */
  onPressLabel?: () => void;
}

/** `‹ label ›`: steps through days or years. */
export function Switcher({
  label,
  previousLabel,
  nextLabel,
  onPrevious,
  onNext,
  onPressLabel,
}: SwitcherProps) {
  const arrow = (Icon: typeof ChevronLeft, name: string, onPress?: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center active:opacity-60"
    >
      <Icon
        size={18}
        color={onPress ? palette.accent.DEFAULT : palette.line.strong}
        strokeWidth={1.5}
      />
    </Pressable>
  );
  return (
    <View className="-mx-3 h-11 flex-row items-center justify-between">
      {arrow(ChevronLeft, previousLabel, onPrevious)}
      <Pressable
        accessibilityRole={onPressLabel ? 'button' : 'header'}
        disabled={!onPressLabel}
        onPress={onPressLabel}
        className="h-11 flex-1 items-center justify-center"
      >
        <SmallHeader className="text-lg">{label}</SmallHeader>
      </Pressable>
      {arrow(ChevronRight, nextLabel, onNext)}
    </View>
  );
}
