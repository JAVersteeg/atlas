import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import {
  CircleCheckBig,
  Ellipsis,
  LayoutDashboard,
  ListTodo,
  type LucideIcon,
  Mail,
} from 'lucide-react-native';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/components/Text';
import type { RootTabParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

const ICONS: Record<keyof RootTabParamList, LucideIcon> = {
  'E-mail': Mail,
  Gewoontes: CircleCheckBig,
  Dashboard: LayoutDashboard,
  "Todo's": ListTodo,
  Meer: Ellipsis,
};

const CENTRE: keyof RootTabParamList = 'Dashboard';
const BAR_HEIGHT = 58;
/** How far the line rises over the centre disc. */
const RISE = 18;
const DISC = 44;
const RIPPLE = { color: palette.line.strong, borderless: true, radius: 28 };

/** The bar's top edge: a straight line that arcs over the disc in the middle. */
function edgePath(width: number): string {
  const c = width / 2;
  return (
    `M0 ${RISE} H${c - 33} Q${c - 26.5} ${RISE} ${c - 23} ${RISE - 5} ` +
    `A28 28 0 0 1 ${c + 23} ${RISE - 5} Q${c + 26.5} ${RISE} ${c + 33} ${RISE} H${width}`
  );
}

/** The bottom tabs: Dashboard in a gold disc, and a diamond on the gold line above the active tab. */
export function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const height = BAR_HEIGHT + insets.bottom;
  const tabWidth = width / state.routes.length;
  const activeName = state.routes[state.index].name;
  const edge = edgePath(width);
  const DiscIcon = ICONS[CENTRE];

  // The disc sinks and darkens under the finger, instead of a ripple around it.
  const pressed = useSharedValue(0);
  const discStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - 0.1 * pressed.value }],
  }));
  const shadeStyle = useAnimatedStyle(() => ({ opacity: 0.28 * pressed.value }));
  const discFeedback = {
    onPressIn: () => pressed.set(withTiming(1, { duration: 70 })),
    onPressOut: () => pressed.set(withTiming(0, { duration: 180 })),
  };

  function open(index: number) {
    const route = state.routes[index];
    const event = navigation.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });
    if (state.index !== index && !event.defaultPrevented) navigation.navigate(route.name);
  }

  return (
    <View style={{ height }}>
      <View pointerEvents="none" className="absolute left-0 right-0" style={{ top: -RISE }}>
        <Svg width={width} height={height + RISE}>
          <Path d={`${edge} V${height + RISE} H0 Z`} fill={palette.surface.muted} />
          <Path d={edge} fill="none" stroke={palette.accent.softLine} strokeWidth={1} />
        </Svg>
        {activeName === CENTRE ? null : (
          <View
            className="absolute h-[6px] w-[6px] rotate-45 bg-accent"
            style={{ top: RISE - 3, left: tabWidth * (state.index + 0.5) - 3 }}
          />
        )}
      </View>
      {/* Clipped, so a press ripple never runs past the bar's edges. */}
      <View className="flex-row overflow-hidden" style={{ height }}>
        {state.routes.map((route, index) => {
          const name = route.name as keyof RootTabParamList;
          const focused = state.index === index;
          const Icon = ICONS[name];
          const color = focused ? palette.accent.DEFAULT : palette.ink.subtle;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              {...(name === CENTRE ? discFeedback : { android_ripple: RIPPLE })}
              onPress={() => open(index)}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
              className="flex-1 items-center justify-end gap-1.5 pb-1"
              style={{ height: BAR_HEIGHT }}
            >
              {name === CENTRE ? null : <Icon size={21} color={color} strokeWidth={1.5} />}
              <Text
                className={`text-2xs font-medium ${focused ? 'text-accent' : 'text-ink-subtle'}`}
              >
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Animated.View
        className="absolute"
        style={[{ width: DISC, height: DISC, top: 7 - RISE, left: (width - DISC) / 2 }, discStyle]}
      >
        {/* The disc rises out of the bar, so it takes its own presses; screen readers use the tab. */}
        <Pressable
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          {...discFeedback}
          onPress={() => open(state.routes.findIndex((route) => route.name === CENTRE))}
          className={`h-full w-full items-center justify-center overflow-hidden rounded-full ${activeName === CENTRE ? 'bg-accent' : 'bg-accent-strong'}`}
        >
          <DiscIcon size={21} color={palette.accent.fg} strokeWidth={2} />
          <Animated.View
            pointerEvents="none"
            className="absolute inset-0 bg-black"
            style={shadeStyle}
          />
        </Pressable>
      </Animated.View>
    </View>
  );
}
