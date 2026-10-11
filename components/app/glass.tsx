// Glass + motion building blocks for the main app.
//
//   GlassBackground — pearly gradient with big soft color blobs that drift slowly (what the
//                     frosted cards blur and pick their tint up from)
//   Glass           — every card in the app. Drawn in the chosen UI design (Settings → Appearance):
//                     glass = real blur + milky wash + bright edge; flat = solid card, soft shadow;
//                     minimal = hairline border; neumorph = twin light/dark soft shadows; skeuo =
//                     brushed-metal gradient with a bevel; brutalist = thick ink border + hard
//                     offset shadow; hand-drawn = wobbly ink outline on paper
//   Bouncy          — makes anything playful for kids: wiggles when the pointer hovers it, and
//                     on press does a hop-and-somersault, then runs the action

import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, useEffect, useRef } from 'react';
import { Pressable, StyleProp, StyleSheet, useWindowDimensions, View, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/constants/app-theme';

/* ------------------------------------------------------------------ */
/* Background                                                           */
/* ------------------------------------------------------------------ */

const BLOB_SPOTS = [
  { x: 0.08, y: 0.12, r: 0.42, dx: 40, dy: 30, ms: 9000 },
  { x: 0.88, y: 0.28, r: 0.36, dx: -50, dy: 40, ms: 11000 },
  { x: 0.2, y: 0.72, r: 0.4, dx: 50, dy: -30, ms: 12000 },
  { x: 0.82, y: 0.86, r: 0.38, dx: -40, dy: -40, ms: 10000 },
];

export function GlassBackground() {
  const t = useAppTheme();
  const { width, height } = useWindowDimensions();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={t.bgGradient} style={StyleSheet.absoluteFill} />
      {t.surface === 'handdrawn' ? <NotebookLines color={t.hairline} /> : null}
      {t.surface === 'brutalist' ? <BrutalGrid color={t.dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)'} /> : null}
      {!t.showBlobs
        ? null
        : BLOB_SPOTS.map((b, i) => (
            <Blob
              key={i}
              color={t.blobs[i % t.blobs.length]}
              size={Math.max(width, height) * b.r}
              left={b.x * width}
              top={b.y * height}
              dx={b.dx}
              dy={b.dy}
              ms={b.ms}
            />
          ))}
    </View>
  );
}

/** Faint ruled lines, like notebook paper. */
function NotebookLines({ color }: { color: string }) {
  const { height } = useWindowDimensions();
  const lines = Math.ceil(height / 44);
  return (
    <>
      {Array.from({ length: lines }, (_, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 30 + i * 44,
            height: 1,
            backgroundColor: color,
            opacity: 0.5,
          }}
        />
      ))}
    </>
  );
}

/** A blueprint-style grid for the brutalist look. */
function BrutalGrid({ color }: { color: string }) {
  const { width, height } = useWindowDimensions();
  const step = 64;
  return (
    <>
      {Array.from({ length: Math.ceil(width / step) }, (_, i) => (
        <View
          key={`v${i}`}
          style={{ position: 'absolute', top: 0, bottom: 0, left: i * step, width: 1, backgroundColor: color }}
        />
      ))}
      {Array.from({ length: Math.ceil(height / step) }, (_, i) => (
        <View
          key={`h${i}`}
          style={{ position: 'absolute', left: 0, right: 0, top: i * step, height: 1, backgroundColor: color }}
        />
      ))}
    </>
  );
}

function Blob({
  color,
  size,
  left,
  top,
  dx,
  dy,
  ms,
}: {
  color: string;
  size: number;
  left: number;
  top: number;
  dx: number;
  dy: number;
  ms: number;
}) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withTiming(1, { duration: ms, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(p);
  }, [p, ms]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: dx * p.value }, { translateY: dy * p.value }, { scale: 1 + 0.08 * p.value }],
  }));
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: left - size / 2,
          top: top - size / 2,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity: 0.55,
        },
        style,
      ]}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Frosted card                                                         */
/* ------------------------------------------------------------------ */

export function Glass({
  children,
  style,
  radius,
  tint,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  /** Optional color wash (gradient pair) for colorful glass. */
  tint?: readonly [string, string];
}) {
  const t = useAppTheme();
  const r = radius ?? t.radius;

  switch (t.surface) {
    case 'flat':
      return (
        <View style={[styles.flatShadow, { borderRadius: r, backgroundColor: t.card }, style]}>
          {tint ? <TintFill tint={tint} r={r} strength={['33', '22']} /> : null}
          {children}
        </View>
      );

    case 'minimal':
      return (
        <View style={[{ borderRadius: r, backgroundColor: t.card, borderWidth: 1, borderColor: t.border }, style]}>
          {children}
        </View>
      );

    case 'neumorph': {
      // Two stacked shadows — light from the top-left, shade to the bottom-right — so the card
      // looks pushed up out of the page.
      const light = t.dark ? 'rgba(255,255,255,0.07)' : '#FFFFFF';
      const shade = t.dark ? '#000000' : '#A3B1C6';
      return (
        <View
          style={[
            { borderRadius: r, backgroundColor: t.card },
            {
              shadowColor: shade,
              shadowOpacity: t.dark ? 0.6 : 0.55,
              shadowRadius: 14,
              shadowOffset: { width: 9, height: 9 },
            },
            style,
          ]}>
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { borderRadius: r, backgroundColor: t.card },
              { shadowColor: light, shadowOpacity: 1, shadowRadius: 14, shadowOffset: { width: -8, height: -8 } },
            ]}
          />
          {tint ? <TintFill tint={tint} r={r} strength={['22', '11']} /> : null}
          {children}
        </View>
      );
    }

    case 'skeuo': {
      const metal: readonly [string, string, string] = t.dark
        ? ['#3A3D45', '#2A2C33', '#202227']
        : ['#FAFAFC', '#E9EAEF', '#D6D8DF'];
      return (
        <View style={[styles.skeuoShadow, { borderRadius: r }, style]}>
          <View style={[StyleSheet.absoluteFill, { borderRadius: r, overflow: 'hidden' }]} pointerEvents="none">
            <LinearGradient colors={metal} style={StyleSheet.absoluteFill} />
            {tint ? (
              <LinearGradient
                colors={[`${tint[0]}66`, `${tint[1]}44`]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            {/* glossy top half */}
            <LinearGradient
              colors={[t.dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.8)', 'rgba(255,255,255,0)']}
              style={[StyleSheet.absoluteFill, { bottom: '50%' }]}
            />
          </View>
          {/* bevel: bright top edge, dark bottom edge */}
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: r,
                borderWidth: 1.5,
                borderTopColor: t.dark ? 'rgba(255,255,255,0.22)' : '#FFFFFF',
                borderLeftColor: t.dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.8)',
                borderRightColor: t.dark ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.12)',
                borderBottomColor: t.dark ? 'rgba(0,0,0,0.7)' : 'rgba(0,0,0,0.22)',
              },
            ]}
          />
          {children}
        </View>
      );
    }

    case 'brutalist':
      return (
        <View
          style={[
            {
              borderRadius: Math.min(r, 6),
              backgroundColor: tint ? tint[0] : t.card,
              borderWidth: 3,
              borderColor: t.border,
              shadowColor: t.border,
              shadowOpacity: 1,
              shadowRadius: 0,
              shadowOffset: { width: 6, height: 6 },
            },
            style,
          ]}>
          {children}
        </View>
      );

    case 'handdrawn':
      // Uneven corners + a slightly offset second outline read as a quick pen sketch.
      return (
        <View
          style={[
            {
              backgroundColor: t.card,
              borderTopLeftRadius: r + 10,
              borderTopRightRadius: Math.max(6, r - 8),
              borderBottomRightRadius: r + 16,
              borderBottomLeftRadius: Math.max(6, r - 4),
              borderWidth: 2.5,
              borderColor: t.border,
              shadowColor: t.border,
              shadowOpacity: 0.9,
              shadowRadius: 0,
              shadowOffset: { width: 3, height: 4 },
            },
            style,
          ]}>
          {tint ? <TintFill tint={tint} r={r} strength={['44', '33']} /> : null}
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                top: 3,
                left: -2,
                right: 2,
                bottom: -3,
                borderTopLeftRadius: Math.max(6, r - 6),
                borderTopRightRadius: r + 12,
                borderBottomRightRadius: Math.max(6, r - 2),
                borderBottomLeftRadius: r + 14,
                borderWidth: 1.2,
                borderColor: t.border,
                opacity: 0.35,
              },
            ]}
          />
          {children}
        </View>
      );

    default:
      return (
        <View style={[styles.glassShadow, { borderRadius: r }, style]}>
          <View style={[StyleSheet.absoluteFill, { borderRadius: r, overflow: 'hidden' }]} pointerEvents="none">
            <BlurView intensity={t.dark ? 40 : 30} tint={t.dark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: t.card }]} />
            {tint ? <TintFill tint={tint} r={r} strength={['55', '33']} /> : null}
            {/* glossy top highlight */}
            <LinearGradient
              colors={[t.dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.7)', 'rgba(255,255,255,0)']}
              style={[StyleSheet.absoluteFill, { bottom: '55%' }]}
            />
          </View>
          <View
            style={[StyleSheet.absoluteFill, { borderRadius: r, borderWidth: 1.5, borderColor: t.border }]}
            pointerEvents="none"
          />
          {children}
        </View>
      );
  }
}

function TintFill({ tint, r, strength }: { tint: readonly [string, string]; r: number; strength: [string, string] }) {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[`${tint[0]}${strength[0]}`, `${tint[1]}${strength[1]}`]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[StyleSheet.absoluteFill, { borderRadius: r }]}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Bouncy: hover wiggle + press somersault                              */
/* ------------------------------------------------------------------ */

const FLIP_MS = 520;

export function Bouncy({
  children,
  onPress,
  style,
  /** Run the action after the somersault lands (navigation), or right away (toggles). */
  waitForFlip = true,
  disabled = false,
  accessibilityLabel,
  accessibilityRole = 'button',
  accessibilityState,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  waitForFlip?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'switch' | 'radio' | 'tab' | 'checkbox';
  accessibilityState?: { selected?: boolean; checked?: boolean; disabled?: boolean };
}) {
  const rot = useSharedValue(0);
  const wig = useSharedValue(0);
  const hop = useSharedValue(0);
  const squash = useSharedValue(1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const jiggle = () => {
    wig.value = withSequence(
      withTiming(-3.5, { duration: 70 }),
      withTiming(3.5, { duration: 90 }),
      withTiming(-2.5, { duration: 90 }),
      withTiming(2, { duration: 90 }),
      withSpring(0, { damping: 6 })
    );
  };

  const flip = () => {
    // Crouch, hop up while rolling all the way round, land with a squish.
    squash.value = withSequence(
      withTiming(0.9, { duration: 90 }),
      withTiming(1.04, { duration: 200 }),
      withTiming(0.94, { duration: FLIP_MS - 290 }),
      withSpring(1, { damping: 7 })
    );
    hop.value = withSequence(
      withTiming(-22, { duration: FLIP_MS * 0.45, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: FLIP_MS * 0.55, easing: Easing.in(Easing.quad) })
    );
    rot.value = 0;
    rot.value = withTiming(360, { duration: FLIP_MS, easing: Easing.inOut(Easing.cubic) });
  };

  const style2 = useAnimatedStyle(() => ({
    transform: [
      { translateY: hop.value },
      { rotate: `${rot.value + wig.value}deg` },
      { scaleX: 2 - squash.value },
      { scaleY: squash.value },
    ],
  }));

  return (
    <Pressable
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityState}
      onHoverIn={jiggle}
      onPress={() => {
        flip();
        if (!onPress) return;
        if (waitForFlip) timer.current = setTimeout(onPress, FLIP_MS - 80);
        else onPress();
      }}
      style={style}>
      <Animated.View style={style2}>{children}</Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flatShadow: {
    shadowColor: '#3B3F5C',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  skeuoShadow: {
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  glassShadow: {
    shadowColor: '#5B4FA8',
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
});
