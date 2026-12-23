import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { palette } from '@/theme/palette';

export interface ScaleTick {
  at: number;
  /** A labelled tick is a long gold one; without a label it is short and faint. */
  label?: string;
  /** The label's colour; subtle by default. */
  color?: string;
}

interface ScaleProps {
  /** What the scale shows, for screen readers. */
  label: string;
  /** The values at the left and right end of the line. */
  domain: readonly [number, number];
  ticks: ScaleTick[];
  height: number;
  /** The line's distance from the top. */
  baseline: number;
  /** Where "now" (or the current value) is. */
  needle?: number | null;
  /** Marks on the line; `x` turns a value into a horizontal position. */
  marks?: (x: (value: number) => number) => React.ReactNode;
  /** Lifts the scale over the content below it, while its overlay hangs out of it. */
  raised?: boolean;
  /** Views on top of the drawing, e.g. tap areas. */
  overlay?: (x: (value: number) => number, width: number) => React.ReactNode;
}

const INSET = 8;
const LABEL_DROP = 22;

interface DiamondProps {
  cx: number;
  cy: number;
  /** Half its width. */
  size?: number;
  fill?: string;
  stroke?: string;
}

/** The mark for one thing on a scale: open by default, filled when it counts. */
export function Diamond({
  cx,
  cy,
  size = 4.5,
  fill = palette.surface.DEFAULT,
  stroke = palette.ink.DEFAULT,
}: DiamondProps) {
  return (
    <Path
      d={`M${cx} ${cy - size} L${cx + size} ${cy} L${cx} ${cy + size} L${cx - size} ${cy} Z`}
      fill={fill}
      stroke={stroke}
      strokeWidth={1.25}
    />
  );
}

/** An ivory pin standing on the line. */
export function Needle({ cx, top = 6, bottom }: { cx: number; top?: number; bottom: number }) {
  return (
    <>
      <Line x1={cx} x2={cx} y1={top} y2={bottom} stroke={palette.ink.DEFAULT} strokeWidth={1.5} />
      <Circle cx={cx} cy={top} r={3.5} fill={palette.ink.DEFAULT} />
    </>
  );
}

/** The app's measuring line: a gold hairline with ticks, marks above it and a needle at now. */
export function Scale({
  label,
  domain: [from, to],
  ticks,
  height,
  baseline,
  needle = null,
  marks,
  raised = false,
  overlay,
}: ScaleProps) {
  const [width, setWidth] = useState(0);
  const x = (value: number) => INSET + ((value - from) / (to - from)) * (width - INSET * 2);

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ height, zIndex: raised ? 10 : 0, elevation: raised ? 10 : 0 }}
    >
      {width > 0 ? (
        <>
          <View accessible accessibilityRole="image" accessibilityLabel={label}>
            <Svg width={width} height={height}>
              <Line
                x1={INSET}
                x2={width - INSET}
                y1={baseline}
                y2={baseline}
                stroke={palette.accent.strong}
                strokeWidth={1}
              />
              {ticks.map((tick) => (
                <Line
                  key={tick.at}
                  x1={x(tick.at)}
                  x2={x(tick.at)}
                  y1={baseline}
                  y2={baseline + (tick.label ? 7 : 4)}
                  stroke={tick.label ? palette.accent.DEFAULT : palette.line.strong}
                  strokeWidth={1}
                />
              ))}
              {ticks.map((tick) =>
                tick.label ? (
                  <SvgText
                    key={`label-${tick.at}`}
                    x={x(tick.at)}
                    y={baseline + LABEL_DROP}
                    fill={tick.color ?? palette.ink.subtle}
                    fontSize={11}
                    fontFamily="Marcellus"
                    textAnchor="middle"
                  >
                    {tick.label}
                  </SvgText>
                ) : null,
              )}
              {marks?.(x)}
              {needle === null ? null : <Needle cx={x(needle)} bottom={baseline + 14} />}
            </Svg>
          </View>
          {overlay?.(x, width)}
        </>
      ) : null}
    </View>
  );
}
