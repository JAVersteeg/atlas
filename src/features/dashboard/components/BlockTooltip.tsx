import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { BLOCK_COLOURS, blockTime } from '@/features/dashboard/blockStyle';
import type { DayBlock } from '@/features/dashboard/daySchedule';
import { palette } from '@/theme/palette';

interface BlockTooltipProps {
  block: DayBlock;
  /** Horizontal centre of the tapped block, where the pointer goes. */
  anchorX: number;
  containerWidth: number;
  top: number;
  onClose: () => void;
}

const WIDTH = 220;
const POINTER = 9;

/** The kind's swatch: a filled square, the grey track, or the partner's outline. */
function swatch(kind: DayBlock['kind']) {
  if (kind === 'fixed')
    return { backgroundColor: palette.calendar.fixed, borderColor: palette.calendar.fixed };
  if (kind === 'partner')
    return { backgroundColor: 'transparent', borderColor: palette.ink.subtle };
  return { backgroundColor: BLOCK_COLOURS[kind].fill, borderColor: BLOCK_COLOURS[kind].stroke };
}

/**
 * A small engraved plate under the scale: the event's hours in Marcellus, its title and place in
 * Jost, framed by the gold hairline, with a pointer up to the block. Tap it to close.
 */
export function BlockTooltip({ block, anchorX, containerWidth, top, onClose }: BlockTooltipProps) {
  const width = Math.min(WIDTH, containerWidth);
  const left = Math.min(Math.max(anchorX - width / 2, 0), containerWidth - width);
  const pointerLeft = Math.min(Math.max(anchorX - left - POINTER / 2, 8), width - 8 - POINTER);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Sluiten"
      onPress={onClose}
      style={{ position: 'absolute', top, left, width, elevation: 10 }}
    >
      {/* Pointer: a rotated square whose top corner pokes through the plate's border. */}
      <View
        className="absolute border-l border-t border-accent-softLine bg-surface-raised"
        style={{
          top: -POINTER / 2,
          left: pointerLeft,
          width: POINTER,
          height: POINTER,
          transform: [{ rotate: '45deg' }],
          zIndex: 1,
        }}
      />
      <View className="gap-1 border border-accent-softLine bg-surface-raised px-3 py-2.5">
        <View className="flex-row items-center gap-2">
          <View className="h-2.5 w-2.5 border" style={swatch(block.kind)} />
          <Text className="font-engraved text-sm font-normal text-accent-softFg">
            {blockTime(block)}
          </Text>
        </View>
        <Text className="font-geo text-base font-normal" numberOfLines={2}>
          {block.title || 'Afspraak'}
        </Text>
        {block.location ? (
          <Text className="font-geo text-xs font-normal text-ink-subtle" numberOfLines={1}>
            {block.location}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
