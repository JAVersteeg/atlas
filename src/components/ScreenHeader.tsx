import { ChevronLeft } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenTitle } from '@/components/Typography';
import { palette } from '@/theme/palette';

interface ScreenHeaderProps {
  title: string;
  /** Shows a back arrow before the title. */
  onBack?: () => void;
  /** Icon buttons at the right edge. */
  actions?: React.ReactNode;
}

/** The one header every screen uses: the screen title, with a back arrow on stacked screens. */
export function ScreenHeader({ title, onBack, actions }: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-row items-center gap-1 bg-surface px-4 pb-2"
      style={{ paddingTop: insets.top + 16 }}
    >
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Terug"
          onPress={onBack}
          className="-ml-2 h-11 w-11 items-center justify-center"
        >
          <ChevronLeft size={28} color={palette.white} strokeWidth={2} />
        </Pressable>
      ) : null}
      <ScreenTitle numberOfLines={1} className="flex-1 text-white">
        {title}
      </ScreenTitle>
      {actions ? <View className="flex-row">{actions}</View> : null}
    </View>
  );
}
