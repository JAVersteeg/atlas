import { ChevronDown, ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { palette } from '@/theme/palette';

interface SectionBandProps {
  title: string;
  /** Horizontal inset, so the title lines up with the rows below it. */
  className?: string;
  /** The title's colour class. */
  titleClassName?: string;
  /** Makes the band a button that folds the rows below it; `open` says whether they show. */
  onToggle?: () => void;
  open?: boolean;
  /** Shown after the title, e.g. when the rows are folded away. */
  count?: number;
}

/** A narrow band with a small title, separating one group of list rows from the next. */
export function SectionBand({
  title,
  className = 'px-4',
  titleClassName = 'text-ink-subtle',
  onToggle,
  open = true,
  count,
}: SectionBandProps) {
  const Icon = open ? ChevronDown : ChevronRight;
  const label = count === undefined ? title : `${title} (${count})`;
  const content = (
    <>
      {onToggle ? <Icon size={14} color={palette.ink.subtle} strokeWidth={2.5} /> : null}
      <Text className={`font-display text-xs font-semibold ${titleClassName}`} numberOfLines={1}>
        {label}
      </Text>
    </>
  );
  const style = `h-6 flex-row items-center gap-1 bg-surface-muted ${className}`;

  return onToggle ? (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      onPress={onToggle}
      className={style}
    >
      {content}
    </Pressable>
  ) : (
    <View className={style}>{content}</View>
  );
}
