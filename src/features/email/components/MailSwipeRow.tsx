import { Archive, Trash2 } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { type SharedValue, interpolate, useAnimatedStyle } from 'react-native-reanimated';

import { palette } from '@/theme/palette';

interface MailSwipeRowProps {
  children: ReactNode;
  /** Swiped right. */
  onDelete: () => void;
  /** Swiped left; omit in the archive itself, where there is nothing to archive to. */
  onArchive?: () => void;
}

interface SwipePanelProps {
  progress: SharedValue<number>;
  className: string;
  children: ReactNode;
}

/** The colour behind a dragged row; invisible until the row has moved. */
function SwipePanel({ progress, className, children }: SwipePanelProps) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.05, 0.3], [0, 0.6, 1], 'clamp'),
  }));
  return (
    <Animated.View style={[{ flex: 1 }, style]} className={className}>
      {children}
    </Animated.View>
  );
}

/** Swipe a row right to delete it, left to archive it; the action runs when the swipe opens. */
export function MailSwipeRow({ children, onDelete, onArchive }: MailSwipeRowProps) {
  return (
    <ReanimatedSwipeable
      friction={2}
      overshootLeft={false}
      overshootRight={false}
      leftThreshold={96}
      rightThreshold={96}
      renderLeftActions={(progress) => (
        <SwipePanel progress={progress} className="items-center justify-center bg-danger">
          <Trash2 size={22} color={palette.white} strokeWidth={2} />
        </SwipePanel>
      )}
      renderRightActions={
        onArchive
          ? (progress) => (
              <SwipePanel progress={progress} className="items-center justify-center bg-success">
                <Archive size={22} color={palette.white} strokeWidth={2} />
              </SwipePanel>
            )
          : undefined
      }
      onSwipeableOpen={(direction) => {
        // `left` is the panel on the left, which a swipe to the right reveals.
        if (direction === 'left') onDelete();
        else onArchive?.();
      }}
    >
      {/* Opaque, so the action panels behind the row stay hidden until it is dragged aside. */}
      <View className="bg-surface-muted">{children}</View>
    </ReanimatedSwipeable>
  );
}
