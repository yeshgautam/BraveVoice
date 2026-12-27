// "Liquid Floating Bar" dock: a floating rounded bar with a glossy accent blob behind the active
// tab. The blob never sits still — its outline is rebuilt every frame from 8 points whose radii
// drift on slow sine waves, so it wobbles like liquid. Switching tabs springs the blob to the new
// tab, and it stretches sideways with its speed (and squashes vertically) while it travels, then
// jiggles back into shape. Everything runs on the UI thread (frame callback + animated SVG path).

import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  withSequence,
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { Icon, IconName } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';
import { useSettings } from '@/contexts/settings-context';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const ITEM_W = 128;
const BAR_H = 84;
const PAD = 10;
/** How far the blob may spill above/below the bar. */
const SPILL = 14;
const BLOB_RX = 58;
const BLOB_RY = 44;
const POINTS = 8;
const POGO_MS = 500;

export function LiquidDock({
  state,
  descriptors,
  navigation,
  icons,
  hidden,
}: BottomTabBarProps & { icons: Record<string, IconName>; hidden?: Set<string> }) {
  const t = useAppTheme();
  const { settings } = useSettings();
  const insets = useSafeAreaInsets();
  // Hidden tabs keep their routes but get no dock button; the blob indexes visible tabs only.
  const visible = state.routes.filter((r) => !hidden?.has(r.name));
  const activeKey = state.routes[state.index]?.key;
  const activeVisible = Math.max(
    0,
    visible.findIndex((r) => r.key === activeKey)
  );
  const count = visible.length;
  // Shrink the buttons when there are many tabs so the dock always fits the screen.
  const { width: screenW } = useWindowDimensions();
  const itemW = Math.min(ITEM_W, Math.floor((screenW - 48 - PAD * 2) / count));
  const barW = count * itemW + PAD * 2;
  const blobRx = BLOB_RX * (itemW / ITEM_W);
  const canvasH = BAR_H + SPILL * 2;
  const centerOf = (i: number) => PAD + itemW * i + itemW / 2;

  const pos = useSharedValue(centerOf(activeVisible));
  const last = useSharedValue(centerOf(activeVisible));
  const stretch = useSharedValue(0);
  const clock = useSharedValue(0);

  useEffect(() => {
    pos.value = withSpring(centerOf(activeVisible), { damping: 13, stiffness: 120, mass: 0.9 });
  }, [activeVisible, pos]);

  // Time + speed-driven stretch, every frame.
  useFrameCallback((f) => {
    const dt = Math.max(1, f.timeSincePreviousFrame ?? 16);
    clock.value += dt / 1000;
    const speed = Math.abs(pos.value - last.value) / dt; // px per ms
    last.value = pos.value;
    const target = Math.min(1, speed / 1.2);
    stretch.value += (target - stretch.value) * 0.2;
  });

  const blobProps = useAnimatedProps(() => {
    const cx = pos.value;
    const cy = canvasH / 2;
    const s = stretch.value;
    const time = clock.value;
    const rx = blobRx * (1 + 0.55 * s);
    const ry = BLOB_RY * (1 - 0.18 * s);
    const pts: number[][] = [];
    for (let i = 0; i < POINTS; i++) {
      const a = (i / POINTS) * Math.PI * 2;
      // Two slow waves per point → organic, never-repeating wobble.
      const wob = 1 + 0.085 * Math.sin(time * 1.7 + i * 1.9) + 0.05 * Math.sin(time * 2.9 + i * 3.7);
      pts.push([cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob]);
    }
    // Closed Catmull-Rom spline through the points → smooth cubic Béziers.
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < POINTS; i++) {
      const p0 = pts[(i - 1 + POINTS) % POINTS];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % POINTS];
      const p3 = pts[(i + 2) % POINTS];
      const c1x = p1[0] + (p2[0] - p0[0]) / 6;
      const c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6;
      const c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return { d: d + ' Z' };
  });

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(16, insets.bottom + 4) }]}>
      <View
        style={[
          styles.bar,
          {
            width: barW,
            height: BAR_H,
            borderColor: t.border,
          },
          (t.surface === 'brutalist' || t.surface === 'handdrawn') && {
            borderWidth: 3,
            shadowColor: t.border,
            shadowOpacity: 1,
            shadowRadius: 0,
            shadowOffset: { width: 5, height: 5 },
          },
        ]}>
        <View style={[StyleSheet.absoluteFill, { borderRadius: 32, overflow: 'hidden' }]} pointerEvents="none">
          {t.surface === 'glass' ? (
            <BlurView intensity={t.dark ? 45 : 35} tint={t.dark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
          ) : null}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: t.card }]} />
        </View>
        <Svg width={barW} height={canvasH} style={{ position: 'absolute', top: -SPILL, left: 0 }} pointerEvents="none">
          <Defs>
            <LinearGradient id="blob" x1="0" y1="0" x2="0.4" y2="1">
              <Stop offset="0" stopColor={lighten(t.accent)} />
              <Stop offset="1" stopColor={t.accent} />
            </LinearGradient>
          </Defs>
          <AnimatedPath animatedProps={blobProps} fill="url(#blob)" />
        </Svg>

        {visible.map((route) => {
          const focused = route.key === activeKey;
          const { options } = descriptors[route.key];
          const label = typeof options.title === 'string' ? options.title : route.name;
          return (
            <DockItem
              width={itemW}
              key={route.key}
              label={label}
              icon={icons[route.name] ?? 'home'}
              focused={focused}
              inactive={t.subtext}
              fontScale={t.fs(1)}
              font={t.font.bold}
              haptics={settings.notifications.haptics}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
              }}
            />
          );
        })}
      </View>
    </View>
  );
}

function DockItem({
  label,
  icon,
  focused,
  inactive,
  fontScale,
  font,
  haptics,
  onPress,
  width,
}: {
  label: string;
  icon: IconName;
  focused: boolean;
  inactive: string;
  fontScale: number;
  font: string;
  width: number;
  haptics: boolean;
  onPress: () => void;
}) {
  const on = useDerivedValue(() => withTiming(focused ? 1 : 0, { duration: 220 }), [focused]);
  // Pogo jump: y 0 → -48 → 0, a full spin, scale 1 → 1.2 → 1 over 0.5s; the tab activates when
  // it lands (like the "Pogo Bottom Bar" reference).
  const jumpY = useSharedValue(0);
  const jumpR = useSharedValue(0);
  const jumpS = useSharedValue(1);
  const lift = useAnimatedStyle(() => ({
    transform: [
      { translateY: -3 * on.value + jumpY.value },
      { rotate: `${jumpR.value}deg` },
      { scale: (1 + 0.06 * on.value) * jumpS.value },
    ],
  }));
  const labelStyle = useAnimatedStyle(() => ({ color: interpolateColor(on.value, [0, 1], [inactive, '#FFFFFF']) }));

  const pogo = () => {
    const half = { duration: POGO_MS / 2, easing: Easing.out(Easing.quad) };
    const down = { duration: POGO_MS / 2, easing: Easing.in(Easing.quad) };
    jumpY.value = withSequence(withTiming(-48, half), withTiming(0, down));
    jumpS.value = withSequence(withTiming(1.2, half), withTiming(1, down));
    jumpR.value = 0;
    jumpR.value = withTiming(360, { duration: POGO_MS, easing: Easing.out(Easing.quad) }, (done) => {
      if (done) runOnJS(onPress)();
    });
  };

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      onPress={() => {
        if (haptics) Haptics.selectionAsync().catch(() => {});
        if (focused) onPress();
        else pogo();
      }}
      style={[styles.item, { width }]}>
      <Animated.View style={[styles.itemInner, lift]}>
        <Icon name={icon} size={28} color={focused ? '#FFFFFF' : inactive} strokeWidth={focused ? 2.4 : 2} flat />
        <Animated.Text
          style={[styles.label, { fontFamily: font, fontSize: 14 * fontScale }, labelStyle]}
          numberOfLines={1}>
          {label}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

/** Mix a #RRGGBB toward white for the blob's highlight. */
function lighten(hex: string, amount = 0.35) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  return `rgb(${mix((n >> 16) & 255)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: PAD,
    borderRadius: 32,
    borderWidth: 1.5,
    shadowColor: '#1B1F3B',
    shadowOpacity: 0.14,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  item: { width: ITEM_W, height: BAR_H, alignItems: 'center', justifyContent: 'center' },
  itemInner: { alignItems: 'center', gap: 4 },
  label: {},
});
