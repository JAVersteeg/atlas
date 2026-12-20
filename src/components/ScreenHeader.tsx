import { ChevronDown, ChevronLeft } from 'lucide-react-native';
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
  /** Makes the title a button with a chevron, e.g. to switch what the screen shows. */
  onTitlePress?: () => void;
  /** Centred in the header across its full width, e.g. a small switch. */
  center?: React.ReactNode;
}

/** The one header every screen uses: the screen title, with a back arrow on stacked screens. */
export function ScreenHeader({ title, onBack, actions, onTitlePress, center }: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <View className="bg-surface px-4 pb-2" style={{ paddingTop: insets.top + 16 }}>
      {/* Fixed row height (= icon button size) so every header is equally tall. */}
      <View className="h-11 flex-row items-center gap-1">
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
        {onTitlePress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${title}, kies een andere`}
            onPress={onTitlePress}
            className="h-11 flex-1 flex-row items-center gap-1"
          >
            <ScreenTitle numberOfLines={1} className="shrink text-white">
              {title}
            </ScreenTitle>
            <ChevronDown size={28} color={palette.white} strokeWidth={2} />
          </Pressable>
        ) : (
          <ScreenTitle numberOfLines={1} className="flex-1 text-white">
            {title}
          </ScreenTitle>
        )}
        {actions ? <View className="flex-row">{actions}</View> : null}
        {/* Last, so it sits above the title's touch area. */}
        {center ? (
          <View pointerEvents="box-none" className="absolute inset-0 items-center justify-center">
            {center}
          </View>
        ) : null}
      </View>
    </View>
  );
}
