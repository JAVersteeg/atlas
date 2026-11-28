import { View } from 'react-native';

import { Text } from '@/components/Text';

interface SectionBandProps {
  title: string;
  /** Horizontal inset, so the title lines up with the rows below it. */
  className?: string;
}

/** A narrow band with a small title, separating one group of list rows from the next. */
export function SectionBand({ title, className = 'px-4' }: SectionBandProps) {
  return (
    <View className={`h-6 justify-center bg-surface-muted ${className}`}>
      <Text className="font-display text-xs font-semibold text-ink-subtle" numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}
