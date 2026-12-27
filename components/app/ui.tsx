// UI kit for the main app (tabs, Profile, Settings) — modeled on the settings design the user
// shared: soft grey canvas, white rounded cards (dark: deep navy), small uppercase section labels,
// rows with a tinted icon tile + title + subtitle + chevron, accent toggles with a check knob, and
// a floating "N changes · Discard · Review" bar. Everything reads useAppTheme(), so dark mode,
// accent color, text size and corner style apply everywhere.

import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeOutDown,
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { Bouncy, Glass, GlassBackground } from '@/components/app/glass';
import { ICON_ART } from '@/components/app/icon-art';
import { CANDY, CandyKey, FontRole, useAppTheme } from '@/constants/app-theme';
import { useSettings } from '@/contexts/settings-context';

/* ------------------------------------------------------------------ */
/* Icons (24×24 line icons)                                            */
/* ------------------------------------------------------------------ */

const ICONS: Record<string, string[]> = {
  shirt: [
    'M8.5 3.5 L4 6.5 L6 10 L6 20.5 L18 20.5 L18 10 L20 6.5 L15.5 3.5',
    'M8.5 3.5 C9 6 10.3 7 12 7 S15 6 15.5 3.5',
  ],
  hat: [
    'M6.5 16c-.3-4 1-9 5.5-9s5.8 5 5.5 9',
    'M3 16.5a9 2.2 0 1 0 18 0 9 2.2 0 1 0-18 0',
    'M7 14.5h10',
  ],
  glasses: [
    'M3 13a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    'M15 13a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    'M9 12.5c1.5-1 4.5-1 6 0',
    'M3 11.5 1.5 10',
    'M21 11.5 22.5 10',
  ],
  mountain: [
    'M2.5 19 L9 9 L12.5 13.5 L15 10 L21.5 19 Z',
    'M8 10.5 10.5 7.5',
  ],
  sun: [
    'M12 4V2',
    'M12 22v-2',
    'M4.9 4.9 3.5 3.5',
    'M20.5 20.5l-1.4-1.4',
    'M4 12H2',
    'M22 12h-2',
    'M4.9 19.1l-1.4 1.4',
    'M20.5 3.5l-1.4 1.4',
  ],
  moon: ['M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z'],
  brush: [
    'M9.1 11.2 18 2.3a1.8 1.8 0 0 1 2.6 2.6l-8.9 8.9',
    'M7 14a3 3 0 0 0-3 3c0 1.4-1 2-2 2 1 1.3 2.6 2 4 2a4 4 0 0 0 4-4 3 3 0 0 0-3-3Z',
  ],
  language: [
    'M4 5h9',
    'M8.5 3v2',
    'M11 5c-.7 4-3.5 7-7 8.5',
    'M6.5 8.5c1 2 2.6 3.5 5 4.5',
    'M13 21l4-9 4 9',
    'M14.5 18h5',
  ],
  bell: ['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10.3 21a1.9 1.9 0 0 0 3.4 0'],
  globe: [
    'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z',
    'M2 12h20',
    'M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10Z',
  ],
  shield: [
    'M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z',
    'm9 12 2 2 4-4',
  ],
  sparkle: ['M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z', 'M19 3v4', 'M21 5h-4'],
  chevron: ['m9 18 6-6-6-6'],
  back: ['m15 18-6-6 6-6'],
  gear: [
    'M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2Z',
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  ],
  home: ['M3 10.5 12 3l9 7.5', 'M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5'],
  games: [
    'M6 11h4',
    'M8 9v4',
    'M15 12h.01',
    'M18 10h.01',
    'M17.3 5H6.7a4 4 0 0 0-4 3.6l-.7 6.8A2.6 2.6 0 0 0 4.6 18c1 0 1.8-.5 2.3-1.3L8 15h8l1.1 1.7c.5.8 1.3 1.3 2.3 1.3a2.6 2.6 0 0 0 2.6-2.6l-.7-6.8a4 4 0 0 0-4-3.6Z',
  ],
  chart: ['M3 3v18h18', 'm7 15 4-4 3 3 6-6'],
  trophy: [
    'M6 9H4.5a2.5 2.5 0 0 1 0-5H6',
    'M18 9h1.5a2.5 2.5 0 0 0 0-5H18',
    'M4 22h16',
    'M10 14.7V17c0 .6-.5 1-1 1.2C7.8 18.8 7 20.2 7 22',
    'M14 14.7V17c0 .6.5 1 1 1.2 1.2.6 2 2 2 3.8',
    'M18 2H6v7a6 6 0 0 0 12 0V2Z',
  ],
  pin: ['M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z', 'M8.2 13.9 7 22l5-3 5 3-1.2-8.1'],
  person: ['M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z'],
  lock: ['M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z', 'M7 11V7a5 5 0 0 1 10 0v4'],
  timer: ['M10 2h4', 'M12 14l3-3', 'M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z'],
  eye: ['M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'],
  flame: [
    'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4.1 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3.3.4 1.6 1.4 2.8 2.5 2.8Z',
  ],
  star: ['M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z'],
  mic: ['M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z', 'M19 10v2a7 7 0 0 1-14 0v-2', 'M12 19v3'],
  volume: ['M11 5 6 9H2v6h4l5 4V5Z', 'M15.5 8.5a5 5 0 0 1 0 7', 'M19 5a10 10 0 0 1 0 14'],
  music: ['M9 18V5l12-2v13', 'M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', 'M18 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'],
  vibrate: [
    'm2 8 2 2-2 2 2 2-2 2',
    'm22 8-2 2 2 2-2 2 2 2',
    'M9 5h6a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
  ],
  calendar: [
    'M8 2v4',
    'M16 2v4',
    'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
    'M3 10h18',
  ],
  gift: [
    'M3 8h18v4H3z',
    'M12 8v13',
    'M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7',
    'M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5',
  ],
  users: [
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
    'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
    'M22 21v-2a4 4 0 0 0-3-3.9',
    'M16 3.1a4 4 0 0 1 0 7.8',
  ],
  heart: [
    'M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z',
  ],
  book: [
    'M4 19.5A2.5 2.5 0 0 1 6.5 17H20',
    'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z',
    'M9 7h7',
    'M9 11h5',
  ],
  pencil: ['M17 3l4 4L8 20l-5 1 1-5Z', 'M14 6l4 4'],
  message: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z', 'M8 9h8', 'M8 13h5'],
  phone: [
    'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z',
  ],
  download: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
  copy: ['M9 9h11v11H9Z', 'M5 15H4V4h11v1'],
  share: ['M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8', 'M16 6l-4-4-4 4', 'M12 2v13'],
  plus: ['M12 5v14', 'M5 12h14'],
  alert: ['M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z', 'M12 9v4', 'M12 17h.01'],
  stethoscope: ['M5 3v6a5 5 0 0 0 10 0V3', 'M10 14v2a5 5 0 0 0 10 0v-2', 'M20 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z'],
  clipboard: ['M9 3h6v4H9Z', 'M16 5h2a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2', 'M9 13l2 2 4-4'],
  search: ['M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z', 'M15.5 15.5 21 21'],
  more: ['M12 5h.01', 'M12 12h.01', 'M12 19h.01'],
  location: ['M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z', 'M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z'],
  check: ['M20 6 9 17l-5-5'],
  close: ['M18 6 6 18', 'M6 6l12 12'],
  signout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'm16 17 5-5-5-5', 'M21 12H9'],
};
export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 22,
  color,
  strokeWidth = 2,
  fill = false,
  flat = false,
}: {
  name: IconName;
  size?: number;
  color: string;
  strokeWidth?: number;
  /** Solid shape instead of an outline (e.g. a favorited heart). */
  fill?: boolean;
  /** Force the plain vector glyph instead of the illustrated art (used by the bottom dock). */
  flat?: boolean;
}) {
  const art = flat ? undefined : ICON_ART[name];
  if (art) {
    return <Image source={art} style={{ width: size, height: size }} resizeMode="contain" />;
  }
  const filled = fill || name === 'star' || name === 'moon' || name === 'flame';
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round">
      {name === 'sun' ? <Circle cx={12} cy={12} r={4} fill={color} /> : null}
      {ICONS[name].map((d) => (
        <Path key={d} d={d} fill={filled ? color : 'none'} />
      ))}
    </Svg>
  );
}

/* ------------------------------------------------------------------ */
/* Text                                                                */
/* ------------------------------------------------------------------ */

export function T({
  size = 16,
  weight = 'semibold',
  color,
  style,
  children,
  numberOfLines,
}: {
  size?: number;
  weight?: FontRole;
  color?: string;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
}) {
  const t = useAppTheme();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ fontFamily: t.font[weight], fontSize: t.fs(size), color: color ?? t.text }, style]}>
      {children}
    </Text>
  );
}

/* ------------------------------------------------------------------ */
/* Screen shell                                                         */
/* ------------------------------------------------------------------ */

/** Page with optional back button, big title + subtitle, scrolling body, and the pending bar. */
export function Screen({
  title,
  subtitle,
  back = false,
  right,
  center = false,
  children,
  showPending = false,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
  /** Small centered title in the top bar instead of the big left-aligned one. */
  center?: boolean;
  children: ReactNode;
  showPending?: boolean;
}) {
  const t = useAppTheme();
  const router = useRouter();
  return (
    <View style={[styles.fill, { backgroundColor: t.bg }]}>
      <GlassBackground />
      <SafeAreaView style={styles.fill} edges={['top']}>
        <View style={styles.topBar}>
          <View style={styles.topSide}>
            {back ? <CircleButton icon="back" label="Back" onPress={() => router.back()} /> : null}
          </View>
          {center ? (
            <T size={22} weight="title">
              {title}
            </T>
          ) : null}
          <View style={[styles.topSide, styles.topRight]}>{right}</View>
        </View>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.column}>
            {center ? null : (
              <View style={styles.titleBlock}>
                <T size={44} weight="title">
                  {title}
                </T>
                {subtitle ? (
                  <T size={17} color={t.subtext} style={{ marginTop: 4 }}>
                    {subtitle}
                  </T>
                ) : null}
              </View>
            )}
            {children}
          </View>
        </ScrollView>
        {showPending ? <PendingBar /> : null}
      </SafeAreaView>
    </View>
  );
}

export function CircleButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const t = useAppTheme();
  return (
    <Bouncy accessibilityLabel={label} onPress={onPress}>
      <Glass radius={26} style={styles.circleBtn}>
        <Icon name={icon} size={22} color={t.text} strokeWidth={2.4} />
      </Glass>
    </Bouncy>
  );
}

/* ------------------------------------------------------------------ */
/* Sections, cards, rows                                               */
/* ------------------------------------------------------------------ */

export function Section({
  label,
  right,
  color = 'purple',
  children,
}: {
  label: string;
  right?: ReactNode;
  color?: CandyKey;
  children: ReactNode;
}) {
  const t = useAppTheme();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <View style={styles.sectionLeft}>
          <LinearGradient colors={CANDY[color]} style={styles.sectionDot} />
          <T size={14} weight="heavy" color={CANDY[color][1]} style={styles.sectionLabel}>
            {label.toUpperCase()}
          </T>
        </View>
        {right != null ? (
          typeof right === 'string' ? (
            <T size={15} weight="heavy" color={t.accent}>
              {right}
            </T>
          ) : (
            right
          )
        ) : null}
      </View>
      {children}
    </View>
  );
}

export function Card({
  children,
  style,
  padded = false,
  tint,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  tint?: CandyKey;
}) {
  return (
    <Glass style={[padded && styles.cardPad, style]} tint={tint ? CANDY[tint] : undefined}>
      {children}
    </Glass>
  );
}

/** Each icon gets its own candy color, so lists are colorful instead of one flat tone. */
const ICON_CANDY: Partial<Record<IconName, CandyKey>> = {
  sun: 'yellow',
  moon: 'purple',
  brush: 'pink',
  language: 'teal',
  bell: 'orange',
  globe: 'blue',
  shield: 'green',
  sparkle: 'purple',
  lock: 'pink',
  timer: 'orange',
  eye: 'blue',
  flame: 'orange',
  star: 'yellow',
  mic: 'teal',
  volume: 'blue',
  music: 'pink',
  vibrate: 'purple',
  calendar: 'teal',
  gift: 'pink',
  users: 'blue',
  heart: 'pink',
  check: 'green',
  signout: 'orange',
  chart: 'teal',
  book: 'blue',
  pencil: 'purple',
  message: 'blue',
  phone: 'green',
  download: 'teal',
  copy: 'blue',
  share: 'teal',
  alert: 'orange',
  stethoscope: 'teal',
  clipboard: 'purple',
  location: 'pink',
  person: 'blue',
};

export function candyFor(icon: IconName): CandyKey {
  return ICON_CANDY[icon] ?? 'purple';
}

export function IconTile({ icon, color, size = 48 }: { icon: IconName; color?: CandyKey; size?: number }) {
  const t = useAppTheme();
  const c = CANDY[color ?? candyFor(icon)];
  const box = { width: size, height: size, borderRadius: size * 0.32 };
  const glyph = (ink: string) => <Icon name={icon} size={size * 0.5} color={ink} strokeWidth={2.4} />;

  switch (t.surface) {
    case 'minimal':
      return <View style={[styles.tile, box, { backgroundColor: t.text }]}>{glyph(t.bg)}</View>;
    case 'flat':
      return <View style={[styles.tile, box, { backgroundColor: c[1] }]}>{glyph('#FFFFFF')}</View>;
    case 'neumorph':
      return (
        <View
          style={[
            styles.tile,
            box,
            {
              backgroundColor: t.card,
              shadowColor: t.dark ? '#000000' : '#A3B1C6',
              shadowOpacity: 0.6,
              shadowRadius: 5,
              shadowOffset: { width: 3, height: 3 },
            },
          ]}>
          {glyph(c[1])}
        </View>
      );
    case 'brutalist':
      return (
        <View
          style={[
            styles.tile,
            box,
            { borderRadius: 4, backgroundColor: c[0], borderWidth: 2.5, borderColor: t.border },
          ]}>
          {glyph('#000000')}
        </View>
      );
    case 'handdrawn':
      return (
        <View
          style={[
            styles.tile,
            box,
            {
              backgroundColor: c[0],
              borderWidth: 2,
              borderColor: t.border,
              borderTopLeftRadius: size * 0.42,
              borderBottomRightRadius: size * 0.46,
              borderTopRightRadius: size * 0.2,
              borderBottomLeftRadius: size * 0.24,
            },
          ]}>
          {glyph('#26221C')}
        </View>
      );
    default:
      return (
        <LinearGradient colors={c} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.tile, box]}>
          {glyph('#FFFFFF')}
        </LinearGradient>
      );
  }
}

/** One row inside a Card. Hover → the row wiggles; press → its icon does a somersault, then the
 * action runs. Pass `onPress` for a chevron row, or `right` for a control. */
export function Row({
  icon,
  title,
  subtitle,
  onPress,
  right,
  divider = false,
  color,
}: {
  icon?: IconName;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  right?: ReactNode;
  divider?: boolean;
  color?: CandyKey;
}) {
  const t = useAppTheme();
  const wig = useSharedValue(0);
  const flip = useSharedValue(0);
  const hop = useSharedValue(0);
  const rowStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${wig.value}deg` }, { translateY: hop.value }] }));
  const tileStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -14 * Math.sin((flip.value / 360) * Math.PI) }, { rotate: `${flip.value}deg` }],
  }));

  const jiggle = () => {
    wig.value = withSequence(
      withTiming(-0.8, { duration: 70 }),
      withTiming(0.8, { duration: 90 }),
      withTiming(-0.5, { duration: 90 }),
      withSpring(0, { damping: 6 })
    );
  };
  const press = () => {
    flip.value = 0;
    flip.value = withTiming(360, { duration: 520, easing: Easing.inOut(Easing.cubic) });
    hop.value = withSequence(withTiming(-4, { duration: 160 }), withSpring(0, { damping: 6 }));
    if (onPress) setTimeout(onPress, 440);
  };

  const body = (
    <Animated.View
      style={[
        styles.row,
        divider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.hairline },
        rowStyle,
      ]}>
      {icon ? (
        <Animated.View style={tileStyle}>
          <IconTile icon={icon} color={color} />
        </Animated.View>
      ) : null}
      <View style={styles.rowText}>
        <T size={19} weight="titleSoft">
          {title}
        </T>
        {subtitle ? (
          <T size={14.5} color={t.subtext} numberOfLines={1}>
            {subtitle}
          </T>
        ) : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron" size={20} color={t.label} strokeWidth={2.6} /> : null)}
    </Animated.View>
  );
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={title}
      onHoverIn={jiggle}
      onPress={onPress ? press : jiggle}>
      {body}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* Controls                                                            */
/* ------------------------------------------------------------------ */

/** Accent pill toggle; the knob shows a check when on. */
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const t = useAppTheme();
  const p = useDerivedValue(
    () => withTiming(value ? 1 : 0, { duration: 180, easing: Easing.out(Easing.quad) }),
    [value]
  );
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(p.value, [0, 1], [t.track, t.accent]) }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: p.value * 22 }] }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      hitSlop={8}>
      <Animated.View style={[styles.toggle, track]}>
        <Animated.View style={[styles.knob, knob]}>
          {value ? <Icon name="check" size={14} color={t.accent} strokeWidth={3} /> : null}
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

/** Day/night switch: sunny yellow knob by day, crescent moon with stars by night. */
export function DayNightSwitch({ dark, onChange }: { dark: boolean; onChange: (dark: boolean) => void }) {
  const p = useDerivedValue(
    () => withTiming(dark ? 1 : 0, { duration: 260, easing: Easing.inOut(Easing.cubic) }),
    [dark]
  );
  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(p.value, [0, 1], ['#BFE3FF', '#2A2C66']),
  }));
  const knob = useAnimatedStyle(() => ({
    transform: [{ translateX: p.value * 26 }],
    backgroundColor: interpolateColor(p.value, [0, 1], ['#FFC93C', '#F4F1FF']),
  }));
  const stars = useAnimatedStyle(() => ({ opacity: p.value }));
  const cloud = useAnimatedStyle(() => ({ opacity: 1 - p.value }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel="Dark mode"
      accessibilityState={{ checked: dark }}
      onPress={() => onChange(!dark)}
      hitSlop={8}>
      <Animated.View style={[styles.dnTrack, track]}>
        <Animated.View style={[styles.dnStars, stars]}>
          <View style={[styles.dnStar, { left: 9, top: 9 }]} />
          <View style={[styles.dnStar, { left: 16, top: 18, width: 2, height: 2 }]} />
        </Animated.View>
        <Animated.View style={[styles.dnCloud, cloud]} />
        <Animated.View style={[styles.dnKnob, knob]} />
      </Animated.View>
    </Pressable>
  );
}

/** Row of equal options (text size, UI style, privacy choices). */
export function Segmented<K extends string>({
  options,
  value,
  onChange,
  render,
  height = 52,
}: {
  options: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
  render?: (key: K, selected: boolean) => ReactNode;
  height?: number;
}) {
  const t = useAppTheme();
  return (
    <View style={styles.segRow}>
      {options.map((o) => {
        const selected = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={o.label}
            onPress={() => onChange(o.key)}
            style={({ pressed }) => [
              styles.segItem,
              {
                minHeight: height,
                borderRadius: Math.max(6, t.radius * 0.6),
                borderColor: selected ? t.accent : t.border,
                borderWidth: selected ? 2 : 1,
                backgroundColor: selected ? t.accentSoft : t.raised,
              },
              pressed && styles.pressed,
            ]}>
            {render ? (
              render(o.key, selected)
            ) : (
              <T weight="bold" color={selected ? t.accent : t.subtext}>
                {o.label}
              </T>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Radio dot used in list choices (language, location etc). */
export function Radio({ selected }: { selected: boolean }) {
  const t = useAppTheme();
  return (
    <View
      style={[
        styles.radio,
        { borderColor: selected ? t.accent : t.track, backgroundColor: selected ? t.accent : 'transparent' },
      ]}>
      {selected ? <Icon name="check" size={13} color="#FFFFFF" strokeWidth={3.2} /> : null}
    </View>
  );
}

export function Chip({ label }: { label: string }) {
  const t = useAppTheme();
  return (
    <View
      style={[styles.chip, { borderColor: t.border, backgroundColor: t.raised, borderRadius: Math.max(8, t.radius) }]}>
      <T size={13.5} weight="bold">
        {label}
      </T>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Pending changes bar                                                  */
/* ------------------------------------------------------------------ */

export function PendingBar() {
  const t = useAppTheme();
  const router = useRouter();
  const { changes, discard } = useSettings();
  if (changes.length === 0) return null;
  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      exiting={FadeOutDown.duration(180)}
      style={styles.pendingWrap}
      pointerEvents="box-none">
      <View
        style={[
          styles.pending,
          { backgroundColor: t.card, borderColor: t.border, borderRadius: t.radius },
          !t.dark && styles.cardShadow,
        ]}>
        <View style={[styles.pendingDot, { backgroundColor: t.accent }]} />
        <T weight="heavy" style={{ flex: 1 }}>
          {changes.length} {changes.length === 1 ? 'change' : 'changes'}
        </T>
        <Pressable
          accessibilityRole="button"
          onPress={discard}
          hitSlop={8}
          style={({ pressed }) => [styles.discard, pressed && styles.pressed]}>
          <T weight="bold" color={t.subtext}>
            Discard
          </T>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/profile/settings/experience')}
          style={({ pressed }) => [
            styles.review,
            { backgroundColor: t.accent, borderRadius: Math.max(8, t.radius * 0.7) },
            pressed && styles.pressed,
          ]}>
          <T weight="heavy" color="#FFFFFF">
            Review
          </T>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  pressed: { opacity: 0.7 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 40,
    paddingTop: 8,
    height: 72,
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
  },
  topSide: { width: 88, flexDirection: 'row' },
  topRight: { justifyContent: 'flex-end' },
  circleBtn: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingBottom: 230 },
  column: { width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: 40 },
  titleBlock: { marginTop: 8, marginBottom: 22 },
  section: { marginBottom: 30 },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 6,
  },
  sectionLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sectionDot: { width: 12, height: 12, borderRadius: 6 },
  sectionLabel: { letterSpacing: 1.1 },
  cardShadow: {
    shadowColor: '#1B1F3B',
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardPad: { padding: 22 },
  tile: { alignItems: 'center', justifyContent: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingVertical: 16,
    paddingHorizontal: 20,
    minHeight: 84,
  },
  rowText: { flex: 1, gap: 2 },
  toggle: { width: 52, height: 30, borderRadius: 15, padding: 3, justifyContent: 'center' },
  knob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dnTrack: { width: 60, height: 34, borderRadius: 17, padding: 4, overflow: 'hidden' },
  dnKnob: { width: 26, height: 26, borderRadius: 13 },
  dnStars: { ...StyleSheet.absoluteFillObject },
  dnStar: { position: 'absolute', width: 3, height: 3, borderRadius: 2, backgroundColor: '#FFFFFF' },
  dnCloud: {
    position: 'absolute',
    right: 8,
    top: 13,
    width: 18,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
  },
  segRow: { flexDirection: 'row', gap: 10 },
  segItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 10, paddingHorizontal: 6 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  chip: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 7 },
  pendingWrap: { position: 'absolute', left: 0, right: 0, bottom: 128, alignItems: 'center', paddingHorizontal: 24 },
  pending: {
    width: '100%',
    maxWidth: 1100,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingLeft: 18,
    paddingRight: 10,
    borderWidth: 1,
  },
  pendingDot: { width: 8, height: 8, borderRadius: 4 },
  discard: { paddingHorizontal: 10, paddingVertical: 8 },
  review: { paddingHorizontal: 18, paddingVertical: 10 },
});
