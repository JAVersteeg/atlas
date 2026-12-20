import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import type { DayBlock } from '@/features/dashboard/daySchedule';
import { BlockTooltip } from '@/features/dashboard/components/BlockTooltip';
import { BLOCK_COLOURS, blockTime } from '@/features/dashboard/blockStyle';
import { palette } from '@/theme/palette';

interface DayScaleProps {
  blocks: DayBlock[];
  todoMarks: number[];
  /** Hours since midnight, 0–24. */
  now: number;
  /** The block whose tooltip is open; the screen owns it so any tap there can close it. */
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
}

const FIRST_HOUR = 6;
const LAST_HOUR = 24;
const HEIGHT = 66;
const INSET = 8;
const BASE = 36;
/** Blocks shorter than this still get a finger-sized tap area. */
const MIN_TAP_WIDTH = 16;

/**
 * Today from 06:00 to 24:00: fixed calendar blocks as a grey track on the line, appointments as
 * coloured blocks above it (the partner's as outlines underneath), todos with a reminder as
 * diamonds below, and an ivory needle at now. Tapping a block shows what it is.
 */
export function DayScale({ blocks, todoMarks, now, selectedId, onSelect, onClose }: DayScaleProps) {
  const [width, setWidth] = useState(0);
  const span = width - INSET * 2;
  const x = (hour: number) =>
    INSET +
    ((Math.min(LAST_HOUR, Math.max(FIRST_HOUR, hour)) - FIRST_HOUR) / (LAST_HOUR - FIRST_HOUR)) *
      span;
  const hours = Array.from({ length: LAST_HOUR - FIRST_HOUR + 1 }, (_, i) => FIRST_HOUR + i);
  const shown = blocks.filter(
    (block) => block.end > FIRST_HOUR && x(block.end) - x(block.start) > 0,
  );
  const fixed = shown.filter((block) => block.kind === 'fixed');
  const partner = shown.filter((block) => block.kind === 'partner');
  const own = shown.filter((block) => block.kind !== 'fixed' && block.kind !== 'partner');
  const selected = shown.find((block) => block.id === selectedId) ?? null;

  // The block's drawn box: the lane above the line, or the grey track on it.
  const box = (block: DayBlock) =>
    block.kind === 'fixed'
      ? { left: x(block.start), top: BASE - 5, width: x(block.end) - x(block.start), height: 5 }
      : {
          left: x(block.start),
          top: 13,
          width: Math.max(2, x(block.end) - x(block.start)),
          height: 15,
        };

  return (
    // Above the content below it, so the tooltip can overlap the counts.
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ height: HEIGHT, zIndex: 10, elevation: selected ? 10 : 0 }}
    >
      {width > 0 ? (
        <>
          <Svg width={width} height={HEIGHT} accessible={false}>
            {fixed.map((block) => {
              const b = box(block);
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
            <Line
              x1={INSET}
              x2={INSET + span}
              y1={BASE}
              y2={BASE}
              stroke={palette.accent.softLine}
              strokeWidth={1}
            />
            {hours.map((hour) => {
              const major = hour % 3 === 0;
              return (
                <Line
                  key={hour}
                  x1={x(hour)}
                  x2={x(hour)}
                  y1={BASE}
                  y2={BASE + (major ? 7 : 4)}
                  stroke={major ? palette.accent.strong : palette.line.strong}
                  strokeWidth={1}
                />
              );
            })}
            {hours
              .filter((hour) => hour % 3 === 0)
              .map((hour) => (
                <SvgText
                  key={`label-${hour}`}
                  x={x(hour)}
                  y={58}
                  fill={palette.ink.subtle}
                  fontSize={11}
                  fontFamily="Marcellus"
                  textAnchor="middle"
                >
                  {hour}
                </SvgText>
              ))}
            {partner.map((block) => {
              const b = box(block);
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
              const b = box(block);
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
            {todoMarks.map((hour, index) => {
              const cx = x(hour);
              const cy = 47;
              return (
                <Path
                  key={`todo-${index}`}
                  d={`M${cx} ${cy - 4.5} L${cx + 4.5} ${cy} L${cx} ${cy + 4.5} L${cx - 4.5} ${cy} Z`}
                  fill={palette.surface.DEFAULT}
                  stroke={palette.ink.DEFAULT}
                  strokeWidth={1.25}
                />
              );
            })}
            {/* The hours already gone, dimmed from the lanes down through the labels. */}
            <Rect
              x={0}
              y={8}
              width={x(now)}
              height={HEIGHT - 8}
              fill={palette.surface.DEFAULT}
              opacity={0.55}
            />
            <Line
              x1={x(now)}
              x2={x(now)}
              y1={6}
              y2={53}
              stroke={palette.ink.DEFAULT}
              strokeWidth={1.5}
            />
            <Circle cx={x(now)} cy={6} r={3.5} fill={palette.ink.DEFAULT} />
            {/* The tapped block, ringed in ivory above the dimming. */}
            {selected ? (
              <Rect
                x={box(selected).left - 2}
                y={box(selected).top - 2}
                width={box(selected).width + 4}
                height={box(selected).height + 4}
                fill="none"
                stroke={palette.ink.DEFAULT}
                strokeWidth={1}
              />
            ) : null}
          </Svg>

          {/* Tap areas, own appointments last so they win where blocks overlap. */}
          {[...fixed, ...partner, ...own].map((block) => {
            const b = box(block);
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
              anchorX={box(selected).left + box(selected).width / 2}
              containerWidth={width}
              top={HEIGHT - 6}
              onClose={onClose}
            />
          ) : null}
        </>
      ) : null}
    </View>
  );
}
