import { Pressable } from 'react-native';
import { Rect } from 'react-native-svg';

import { Diamond, Scale, type ScaleTick } from '@/components/Scale';
import { BLOCK_COLOURS, blockTime } from '@/features/dashboard/blockStyle';
import { BlockTooltip } from '@/features/dashboard/components/BlockTooltip';
import type { DayBlock } from '@/features/dashboard/daySchedule';
import { palette } from '@/theme/palette';

interface DayScaleProps {
  blocks: DayBlock[];
  todoMarks: number[];
  /** Hours since midnight, 0–24; null on another day than today. */
  now: number | null;
  /** The block whose tooltip is open; the screen owns it so any tap there can close it. */
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
}

const FIRST_HOUR = 6;
const LAST_HOUR = 24;
const HEIGHT = 66;
const BASE = 36;
/** Blocks shorter than this still get a finger-sized tap area. */
const MIN_TAP_WIDTH = 16;

const TICKS: ScaleTick[] = Array.from({ length: LAST_HOUR - FIRST_HOUR + 1 }, (_, i) => {
  const at = FIRST_HOUR + i;
  return { at, label: at % 3 === 0 ? String(at) : undefined };
});

const clampHour = (hour: number) => Math.min(LAST_HOUR, Math.max(FIRST_HOUR, hour));

/**
 * The day from 06:00 to 24:00: fixed calendar blocks as a grey track on the line, appointments as
 * coloured blocks above it (the partner's as outlines underneath), todos with a reminder as
 * diamonds below, and today an ivory needle at now. Tapping a block shows what it is.
 */
export function DayScale({ blocks, todoMarks, now, selectedId, onSelect, onClose }: DayScaleProps) {
  const shown = blocks.filter(
    (block) => block.end > FIRST_HOUR && clampHour(block.end) > clampHour(block.start),
  );
  const fixed = shown.filter((block) => block.kind === 'fixed');
  const partner = shown.filter((block) => block.kind === 'partner');
  const own = shown.filter((block) => block.kind !== 'fixed' && block.kind !== 'partner');
  const selected = shown.find((block) => block.id === selectedId) ?? null;

  // The block's drawn box: the lane above the line, or the grey track on it.
  const box = (block: DayBlock, x: (hour: number) => number) => {
    const left = x(clampHour(block.start));
    const width = x(clampHour(block.end)) - left;
    return block.kind === 'fixed'
      ? { left, top: BASE - 5, width, height: 5 }
      : { left, top: 13, width: Math.max(2, width), height: 15 };
  };

  return (
    <Scale
      label="Dagschaal van 6 tot 24 uur"
      domain={[FIRST_HOUR, LAST_HOUR]}
      ticks={TICKS}
      height={HEIGHT}
      baseline={BASE}
      needle={now === null ? null : clampHour(now)}
      raised={selected !== null}
      marks={(x) => (
        <>
          {fixed.map((block) => {
            const b = box(block, x);
            return (
              <Rect
                key={block.id}
                x={b.left}
                y={b.top}
                width={b.width}
                height={b.height}
                fill={palette.calendar.fixed}
              />
            );
          })}
          {partner.map((block) => {
            const b = box(block, x);
            return (
              <Rect
                key={block.id}
                x={b.left + 0.5}
                y={b.top + 0.5}
                width={Math.max(2, b.width - 1)}
                height={b.height - 1}
                fill="none"
                stroke={palette.ink.subtle}
                strokeWidth={1}
              />
            );
          })}
          {own.map((block) => {
            const b = box(block, x);
            const colours = BLOCK_COLOURS[block.kind as keyof typeof BLOCK_COLOURS];
            return (
              <Rect
                key={block.id}
                x={b.left}
                y={b.top}
                width={b.width}
                height={b.height}
                fill={colours.fill}
                stroke={colours.stroke}
                strokeWidth={1}
              />
            );
          })}
          {todoMarks.map((hour, index) => (
            <Diamond key={`todo-${index}`} cx={x(clampHour(hour))} cy={47} size={4} />
          ))}
          {/* The hours already gone, dimmed from the lanes down through the labels. */}
          {now === null ? null : (
            <Rect
              x={0}
              y={8}
              width={x(clampHour(now))}
              height={HEIGHT - 8}
              fill={palette.surface.DEFAULT}
              opacity={0.5}
            />
          )}
          {/* The tapped block, ringed in ivory above the dimming. */}
          {selected ? (
            <Rect
              x={box(selected, x).left - 2}
              y={box(selected, x).top - 2}
              width={box(selected, x).width + 4}
              height={box(selected, x).height + 4}
              fill="none"
              stroke={palette.ink.DEFAULT}
              strokeWidth={1}
            />
          ) : null}
        </>
      )}
      overlay={(x, width) => (
        <>
          {/* Tap areas, own appointments last so they win where blocks overlap. */}
          {[...fixed, ...partner, ...own].map((block) => {
            const b = box(block, x);
            const tapWidth = Math.max(MIN_TAP_WIDTH, b.width);
            const lane = block.kind === 'fixed' ? { top: 29, height: 14 } : { top: 2, height: 27 };
            return (
              <Pressable
                key={`tap-${block.id}`}
                accessibilityRole="button"
                accessibilityLabel={`${block.title || 'Afspraak'}, ${blockTime(block)}`}
                accessibilityState={{ selected: block.id === selectedId }}
                onPress={() => onSelect(block.id)}
                style={{
                  position: 'absolute',
                  left: b.left + b.width / 2 - tapWidth / 2,
                  width: tapWidth,
                  ...lane,
                }}
              />
            );
          })}
          {selected ? (
            <BlockTooltip
              block={selected}
              anchorX={box(selected, x).left + box(selected, x).width / 2}
              containerWidth={width}
              top={HEIGHT - 6}
              onClose={onClose}
            />
          ) : null}
        </>
      )}
    />
  );
}
