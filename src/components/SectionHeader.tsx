import { ChevronDown, ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { SmallHeader } from '@/components/Typography';
import { palette } from '@/theme/palette';

interface SectionHeaderProps {
  title: string;
  /** Extra classes, e.g. room above it. */
  className?: string;
  /** The title's colour class. */
  titleClassName?: string;
  /** Makes the header a button that folds the rows below it; `open` says whether they show. */
  onToggle?: () => void;
  open?: boolean;
  /** Shown at the right edge, e.g. when the rows are folded away. */
  count?: number;
}

/** A compact heading over a group of list rows, on the hairline the rows hang from. */
export function SectionHeader({
  title,
  className = '',
  titleClassName = '',
  onToggle,
  open = true,
  count,
}: SectionHeaderProps) {
  const Icon = open ? ChevronDown : ChevronRight;
  const content = (
    <>
      <SmallHeader className={`flex-1 ${titleClassName}`} numberOfLines={1}>
        {title}
      </SmallHeader>
      {count === undefined ? null : <Text className="text-xs text-ink-subtle">{count}</Text>}
      {onToggle ? <Icon size={14} color={palette.ink.faint} strokeWidth={1.5} /> : null}
    </>
  );
  const style = `h-[34px] flex-row items-end gap-2 border-b border-line bg-surface pb-1.5 ${className}`;

  return onToggle ? (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      onPress={onToggle}
      hitSlop={{ top: 5, bottom: 5 }}
      className={style}
    >
      {content}
    </Pressable>
  ) : (
    <View className={style}>{content}</View>
  );
}
