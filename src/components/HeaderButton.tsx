import type { LucideIcon } from 'lucide-react-native';
import { Pressable } from 'react-native';

import { palette } from '@/theme/palette';

interface HeaderButtonProps {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  color?: string;
  /** Fills the icon, for one that is switched on. */
  fill?: string;
}

/** An icon button at the right end of a screen's header. */
export function HeaderButton({
  icon: Icon,
  label,
  onPress,
  color = palette.ink.DEFAULT,
  fill = 'none',
}: HeaderButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center active:opacity-60"
    >
      <Icon size={20} color={color} fill={fill} strokeWidth={1.5} />
    </Pressable>
  );
}
