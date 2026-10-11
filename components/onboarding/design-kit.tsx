// Building blocks for the onboarding screens, reproduced from the iPad design export.
//
// Every screen lays out on a fixed design canvas (2000×1500 mockup units in landscape,
// 1500×2000 in portrait — see DESIGN_LANDSCAPE / DESIGN_PORTRAIT) that is scaled to fit the
// window and centered. Coordinates passed to these components are mockup units measured
// straight off the PNGs, so a screen file reads like the mockup it reproduces. Orientation
// changes swap to the other canvas + layout table automatically via useWindowDimensions.

import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { createContext, ReactNode, Ref, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardEvent,
  KeyboardTypeOptions,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path, Polygon } from 'react-native-svg';

import { FIN_ART_ASPECT, FIN_ART_HEIGHT, FinPose, WavingFin } from '@/components/onboarding/waving-fin';
import { useSettings } from '@/contexts/settings-context';
import {
  BV,
  BV_BG_GRADIENT,
  BV_BLUE_GRADIENT,
  BV_GREEN_GRADIENT,
  BVType,
  DESIGN_LANDSCAPE,
  DESIGN_PORTRAIT,
  ONBOARDING_STEPS,
  OnboardingStep,
} from '@/constants/onboarding-theme';

// ─── Canvas ─────────────────────────────────────────────────────────────────────────────────

type Canvas = {
  landscape: boolean;
  /** points per mockup unit */
  s: number;
  /** Re-run the keyboard lift for the newly focused field (focus can move between fields
   * while the keyboard stays up, which fires no keyboard event). */
  refitKeyboard: () => void;
};

const CanvasContext = createContext<Canvas>({ landscape: true, s: 0.683, refitKeyboard: () => {} });

export function useCanvas(): Canvas {
  return useContext(CanvasContext);
}

type AbsoluteBox = {
  position: 'absolute';
  left: number;
  top: number;
  width?: number;
  height?: number;
};

/** Absolute box in mockup units. */
export function useBox() {
  const { s } = useCanvas();
  return (x: number, y: number, w?: number, h?: number): AbsoluteBox => ({
    position: 'absolute',
    left: x * s,
    top: y * s,
    ...(w !== undefined ? { width: w * s } : null),
    ...(h !== undefined ? { height: h * s } : null),
  });
}

/** Pick the landscape or portrait value of a layout table. */
export function useLayout<T>(table: { land: T; port: T }): T {
  return useCanvas().landscape ? table.land : table.port;
}

export type Decor =
  | { t: 'circle'; x: number; y: number; r: number }
  | {
      t: 'star';
      x: number;
      y: number;
      size: number;
      color: string;
      rot?: number;
      opacity?: number;
    }
  | { t: 'dot'; x: number; y: number; d: number; color: string };

export function OnboardingCanvas({
  step,
  decor,
  backdrop,
  overlay,
  children,
}: {
  /** Numbered step for the progress dots; omit for screens outside the numbered flow (auth). */
  step?: OnboardingStep;
  decor: { land: Decor[]; port: Decor[] };
  /** Full-window layer behind the canvas content (e.g. <ConfettiRain />). */
  backdrop?: ReactNode;
  /** Full-window layer above everything (e.g. the All Set exit transition). */
  overlay?: ReactNode;
  children: ReactNode;
}) {
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const design = landscape ? DESIGN_LANDSCAPE : DESIGN_PORTRAIT;
  const s = Math.min(width / design.width, height / design.height);
  const canvasW = design.width * s;
  const canvasH = design.height * s;
  const { liftStyle, refitKeyboard } = useKeyboardLift();

  return (
    <CanvasContext.Provider value={{ landscape, s, refitKeyboard }}>
      <LinearGradient colors={BV_BG_GRADIENT} start={{ x: 0.2, y: 0 }} end={{ x: 0.6, y: 1 }} style={styles.fill}>
        {backdrop}
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: (width - canvasW) / 2,
              top: (height - canvasH) / 2,
              width: canvasW,
              height: canvasH,
            },
            liftStyle,
          ]}>
          <DecorLayer items={landscape ? decor.land : decor.port} />
          {step ? <ProgressDots step={step} /> : null}
          <FinMuteToggle />
          {children}
        </Animated.View>
        {overlay}
      </LinearGradient>
    </CanvasContext.Provider>
  );
}

/** Slides the whole canvas up just enough to keep the focused text field above the keyboard
 * (the canvas is fixed-layout, so it can't reflow around the keyboard). */
function useKeyboardLift() {
  const lift = useSharedValue(0);
  const keyboardTop = useRef<number | null>(null);

  const fitFocused = useCallback(
    (duration: number) => {
      const top = keyboardTop.current;
      if (top === null) return;
      const input = TextInput.State.currentlyFocusedInput() as unknown as View | null;
      if (!input?.measureInWindow) return;
      input.measureInWindow((_x, y, _w, h) => {
        const MARGIN = 24;
        const unliftedBottom = y - lift.value + h;
        const overlap = unliftedBottom + MARGIN - top;
        const target = overlap > 0 ? -overlap : 0;
        if (Math.abs(target - lift.value) > 1) lift.value = withTiming(target, { duration });
      });
    },
    [lift]
  );

  useEffect(() => {
    // Re-measured on every keyboard frame event: willShow can fire before the tapped field has
    // registered as focused, so didShow / frame changes catch up.
    const onFrame = (e: KeyboardEvent) => {
      keyboardTop.current = e.endCoordinates.screenY;
      fitFocused(e.duration || 250);
    };
    const subs = [
      Keyboard.addListener('keyboardWillShow', onFrame),
      Keyboard.addListener('keyboardDidShow', onFrame),
      Keyboard.addListener('keyboardWillChangeFrame', onFrame),
      Keyboard.addListener('keyboardWillHide', (e) => {
        keyboardTop.current = null;
        lift.value = withTiming(0, { duration: e.duration || 250 });
      }),
    ];
    return () => subs.forEach((sub) => sub.remove());
  }, [lift, fitFocused]);

  // Focus has to settle before the newly focused input can be found and measured.
  const refitKeyboard = useCallback(() => {
    setTimeout(() => fitFocused(220), 0);
  }, [fitFocused]);

  const liftStyle = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }] }));
  return { liftStyle, refitKeyboard };
}

function DecorLayer({ items }: { items: Decor[] }) {
  const { s } = useCanvas();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {items.map((d, i) => {
        switch (d.t) {
          case 'circle':
            return (
              <View
                key={i}
                style={{
                  position: 'absolute',
                  left: (d.x - d.r) * s,
                  top: (d.y - d.r) * s,
                  width: d.r * 2 * s,
                  height: d.r * 2 * s,
                  borderRadius: d.r * s,
                  backgroundColor: BV.softCircle,
                }}
              />
            );
          case 'dot':
            return (
              <View
                key={i}
                style={{
                  position: 'absolute',
                  left: (d.x - d.d / 2) * s,
                  top: (d.y - d.d / 2) * s,
                  width: d.d * s,
                  height: d.d * s,
                  borderRadius: d.d * s,
                  backgroundColor: d.color,
                }}
              />
            );
          case 'star':
            return (
              <View
                key={i}
                style={{
                  position: 'absolute',
                  left: (d.x - d.size / 2) * s,
                  top: (d.y - d.size / 2) * s,
                  opacity: d.opacity ?? 1,
                  transform: [{ rotate: `${d.rot ?? 0}deg` }],
                }}>
                <Star size={d.size * s} color={d.color} />
              </View>
            );
        }
      })}
    </View>
  );
}

function ProgressDots({ step }: { step: OnboardingStep }) {
  const { s, landscape } = useCanvas();
  const index = ONBOARDING_STEPS.indexOf(step);
  const total = ONBOARDING_STEPS.length;
  const last = index === total - 1;
  const spacing = 41;
  const rowW = spacing * (total - 1) + 30;
  const left = (landscape ? 1000 : 750) - rowW / 2;
  const top = (landscape ? 104 : 128) - 15;
  return (
    <View
      style={{ position: 'absolute', left: left * s, top: top * s, width: rowW * s, height: 36 * s }}
      pointerEvents="none"
      accessible
      accessibilityLabel={`Step ${index + 1} of ${total}`}>
      {ONBOARDING_STEPS.map((key, i) => {
        const active = i === index;
        const d = active ? 30 : 20;
        const cx = 15 + i * spacing;
        return (
          <View
            key={key}
            style={{
              position: 'absolute',
              left: (cx - d / 2) * s,
              top: (15 + (active ? 3 : 0) - d / 2) * s,
              width: d * s,
              height: d * s,
              borderRadius: d * s,
              backgroundColor: active ? (last ? BV.success : BV.primary) : BV.border,
            }}
          />
        );
      })}
    </View>
  );
}

// ─── Text ───────────────────────────────────────────────────────────────────────────────────

// Fredoka sizes were measured from cap height; Fredoka One's caps run taller than that estimate,
// so title sizes are scaled to match rendered text widths against the mockups.
const TITLE_SIZE_CORRECTION = 0.89;

/** Text whose fontSize / lineHeight are given in mockup units. */
export function DText({
  size,
  font = 'body',
  color = BV.text,
  align,
  lineHeight,
  style,
  children,
  numberOfLines,
}: {
  size: number;
  font?: 'title' | 'body' | 'semibold';
  color?: string;
  align?: TextStyle['textAlign'];
  lineHeight?: number;
  style?: TextStyle;
  children: ReactNode;
  numberOfLines?: number;
}) {
  const { s } = useCanvas();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        {
          fontFamily: font === 'title' ? BVType.title : font === 'semibold' ? BVType.bodySemiBold : BVType.body,
          fontSize: size * (font === 'title' ? TITLE_SIZE_CORRECTION : 1) * s,
          color,
          textAlign: align,
          lineHeight: lineHeight ? lineHeight * s : undefined,
        },
        style,
      ]}>
      {children}
    </Text>
  );
}

// ─── Buttons ────────────────────────────────────────────────────────────────────────────────

const DISSOLVE_MS = 280;

export function GradientButton({
  label,
  onPress,
  disabled = false,
  dimmed = false,
  variant = 'blue',
  box,
  fontSize = 53,
  dissolve = true,
  validate,
}: {
  label: string;
  /** Advance action; with `dissolve` it runs once the button has faded away. */
  onPress: () => void;
  disabled?: boolean;
  /** Looks disabled but still receives presses (RunawayButton). */
  dimmed?: boolean;
  variant?: 'blue' | 'green';
  box: ViewStyle;
  fontSize?: number;
  /** Fade + shrink the button away before running onPress (off for non-navigating actions). */
  dissolve?: boolean;
  /** Return false to stay put (no dissolve, no advance), e.g. a form with errors. */
  validate?: () => boolean;
}) {
  const radius = 999;
  const fade = useSharedValue(1);
  const [leaving, setLeaving] = useState(false);

  // Coming back to this screen (Back) restores a button that dissolved earlier.
  useFocusEffect(
    useCallback(() => {
      fade.value = 1;
      setLeaving(false);
    }, [fade])
  );

  const fadeStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ scale: 0.9 + 0.1 * fade.value }],
  }));

  const handlePress = () => {
    if (validate && !validate()) return;
    if (!dissolve || dimmed) {
      onPress();
      return;
    }
    if (leaving) return;
    setLeaving(true);
    fade.value = withTiming(0, { duration: DISSOLVE_MS, easing: Easing.out(Easing.quad) }, (done) => {
      if (done) runOnJS(onPress)();
    });
  };

  const isDisabled = disabled || leaving;
  return (
    <Animated.View style={[box, fadeStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: isDisabled }}
        disabled={isDisabled}
        onPress={handlePress}
        style={({ pressed }) => [
          StyleSheet.absoluteFill,
          styles.buttonShadow,
          {
            shadowColor: variant === 'green' ? BV.success : BV.shadow,
            borderRadius: radius,
          },
          (disabled || dimmed) && styles.buttonDisabled,
          pressed && !isDisabled && styles.pressed,
        ]}>
        <LinearGradient
          colors={variant === 'green' ? BV_GREEN_GRADIENT : BV_BLUE_GRADIENT}
          style={[styles.fill, styles.center, { borderRadius: radius }]}>
          <DText size={fontSize} font="title" color={variant === 'green' ? BV.successInk : BV.white}>
            {label}
          </DText>
        </LinearGradient>
        {disabled || dimmed ? (
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: 'rgba(255,255,255,0.45)' }]}
          />
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

/** Low-emphasis text action ("Back", "Skip — I'll do this later"), centered on `cx`. */
export function TextLink({
  label,
  onPress,
  cx,
  cy,
  color = BV.muted,
  size = 40,
}: {
  label: string;
  onPress: () => void;
  cx: number;
  cy: number;
  color?: string;
  size?: number;
}) {
  const box = useBox();
  const w = 700;
  const h = 90;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [box(cx - w / 2, cy - h / 2, w, h), styles.center, pressed && styles.pressed]}>
      <DText size={size} font="title" color={color}>
        {label}
      </DText>
    </Pressable>
  );
}

/** Speaker toggle pinned top-right on every onboarding screen — mutes/unmutes Fin's voice. */
function FinMuteToggle() {
  const { s, landscape } = useCanvas();
  const box = useBox();
  const { finMuted, setFinVoiceMuted } = useSettings();
  const d = 96;
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel="Fin's voice"
      accessibilityState={{ checked: !finMuted }}
      hitSlop={10}
      onPress={() => setFinVoiceMuted(!finMuted)}
      style={({ pressed }) => [
        box(landscape ? 1830 : 1340, landscape ? 64 : 74, d, d),
        styles.center,
        { borderRadius: d * s, backgroundColor: BV.white, borderWidth: 4 * s, borderColor: BV.border },
        pressed && styles.pressed,
      ]}>
      <Svg
        width={46 * s}
        height={46 * s}
        viewBox="0 0 24 24"
        fill="none"
        stroke={finMuted ? BV.muted : BV.primary}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round">
        <Path d="M11 5 6 9H2v6h4l5 4V5z" fill={finMuted ? BV.muted : BV.primary} />
        {finMuted ? (
          <>
            <Line x1={23} y1={9} x2={17} y2={15} />
            <Line x1={17} y1={9} x2={23} y2={15} />
          </>
        ) : (
          <>
            <Path d="M15.5 8.5a5 5 0 0 1 0 7" />
            <Path d="M19 5a10 10 0 0 1 0 14" />
          </>
        )}
      </Svg>
    </Pressable>
  );
}

/** Round back-arrow button pinned to the canvas's top-left (auth screens). */
export function BackArrow({ onPress }: { onPress: () => void }) {
  const { s, landscape } = useCanvas();
  const box = useBox();
  const d = 104;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      hitSlop={10}
      onPress={onPress}
      style={({ pressed }) => [
        box(landscape ? 70 : 60, landscape ? 60 : 70, d, d),
        styles.center,
        styles.bubbleShadow,
        {
          borderRadius: d * s,
          backgroundColor: BV.white,
          borderWidth: 4 * s,
          borderColor: BV.border,
        },
        pressed && styles.pressed,
      ]}>
      <Svg
        width={46 * s}
        height={46 * s}
        viewBox="0 0 24 24"
        fill="none"
        stroke={BV.primary}
        strokeWidth={2.8}
        strokeLinecap="round"
        strokeLinejoin="round">
        <Path d="m15 18-6-6 6-6" />
      </Svg>
    </Pressable>
  );
}

/** Label + white rounded input, positioned in card-local mockup units. */
export function Field({
  x,
  y,
  w,
  h = 120,
  label,
  inputRef,
  error = false,
  ...input
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  label: string;
  inputRef?: Ref<TextInput>;
  error?: boolean;
  keyboardType?: KeyboardTypeOptions;
} & Omit<TextInputProps, 'style'>) {
  const { s, refitKeyboard } = useCanvas();
  const box = useBox();
  return (
    <>
      <View style={box(x, y, w, 50)}>
        <DText size={38} font="title" color={BV.primary}>
          {label}
        </DText>
      </View>
      <TextInput
        ref={inputRef}
        placeholderTextColor={BV.placeholder}
        accessibilityLabel={label}
        {...input}
        onFocus={(e) => {
          input.onFocus?.(e);
          refitKeyboard();
        }}
        style={[
          box(x, y + 58, w, h),
          {
            backgroundColor: BV.white,
            borderRadius: 50 * s,
            borderWidth: 4 * s,
            borderColor: error ? BV.coral : BV.border,
            paddingHorizontal: 34 * s,
            fontFamily: BVType.body,
            fontSize: 42 * s,
            color: BV.text,
          },
        ]}
      />
    </>
  );
}

// ─── Bubble / Fin ───────────────────────────────────────────────────────────────────────────

/** White speech bubble with blue glow. `tail` is the tail's x as a 0–1 fraction of the width
 * (pointing down), or omitted for a plain card. */
export function Bubble({
  x,
  y,
  w,
  h,
  text,
  size = 63,
  tail,
  radius = 75,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  size?: number;
  tail?: number;
  radius?: number;
}) {
  const { s } = useCanvas();
  const box = useBox();
  const tailW = 64;
  const tailH = 56;
  return (
    <View style={box(x, y, w, h)} pointerEvents="none">
      <View
        style={[
          styles.fill,
          styles.center,
          styles.bubbleShadow,
          {
            backgroundColor: BV.white,
            borderRadius: radius * s,
            borderWidth: 4 * s,
            borderColor: BV.border,
            paddingHorizontal: 30 * s,
          },
        ]}>
        <DText size={size} font="title" align="center">
          {text}
        </DText>
      </View>
      {tail !== undefined ? (
        <Svg
          width={tailW * s}
          height={tailH * s}
          style={{
            position: 'absolute',
            left: (w * tail - tailW / 2) * s,
            top: (h - 5) * s,
          }}>
          <Polygon points={`0,0 ${tailW * s},0 ${tailW * 0.45 * s},${tailH * s}`} fill={BV.white} />
        </Svg>
      ) : null}
    </View>
  );
}

/** Fin (rigged vector art — see waving-fin.tsx), posed and lip-synced. Same placement props as Fin:
 * `cx`/`bottom` anchor his feet, `width` is the width of his art in mockup units. */
export function FinArt({
  cx,
  bottom,
  width,
  bounce = false,
  jaw,
  pose = 'wave',
}: {
  cx: number;
  bottom: number;
  width: number;
  bounce?: boolean;
  /** Lower-jaw scale from useFinLine — makes his mouth move with his voice line. */
  jaw?: SharedValue<number>;
  pose?: FinPose;
}) {
  const { s } = useCanvas();
  const box = useBox();
  const artH = width / FIN_ART_ASPECT;
  const canvas = artH / FIN_ART_HEIGHT;
  const bounceStyle = useBounce(bounce);
  // The art is centered in its square canvas, so its feet sit (canvas - artH) / 2 above the edge.
  const top = bottom - artH - (canvas - artH) / 2;
  return (
    <Animated.View style={[box(cx - canvas / 2, top, canvas, canvas), bounceStyle]} pointerEvents="none">
      <WavingFin size={canvas * s} jaw={jaw} pose={pose} />
    </Animated.View>
  );
}

function useBounce(enabled: boolean) {
  const y = useSharedValue(0);
  const r = useSharedValue(0);
  useEffect(() => {
    if (!enabled) return;
    y.value = withRepeat(
      withSequence(
        withTiming(-16, { duration: 600, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 600, easing: Easing.in(Easing.quad) })
      ),
      -1
    );
    r.value = withRepeat(
      withSequence(
        withTiming(-3, { duration: 600, easing: Easing.inOut(Easing.sin) }),
        withTiming(3, { duration: 600, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
  }, [enabled, y, r]);
  return useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }, { rotate: `${r.value}deg` }],
  }));
}

/** Concentric ring behind Fin (welcome / all-set). */
export function Ring({ cx, cy, outer, inner }: { cx: number; cy: number; outer: number; inner: number }) {
  const { s } = useCanvas();
  const box = useBox();
  return (
    <View
      pointerEvents="none"
      style={[
        box(cx - outer, cy - outer, outer * 2, outer * 2),
        styles.center,
        { borderRadius: outer * s, backgroundColor: BV.ring },
      ]}>
      <View
        style={{
          width: inner * 2 * s,
          height: inner * 2 * s,
          borderRadius: inner * s,
          backgroundColor: BV.ringInner,
        }}
      />
    </View>
  );
}

/** Solid soft-blue disc (who-are-you / name screens). */
export function Disc({ cx, cy, r, color = BV.finCircle }: { cx: number; cy: number; r: number; color?: string }) {
  const { s } = useCanvas();
  const box = useBox();
  return (
    <View
      pointerEvents="none"
      style={[box(cx - r, cy - r, r * 2, r * 2), { borderRadius: r * s, backgroundColor: color }]}
    />
  );
}

// ─── Selectable card ────────────────────────────────────────────────────────────────────────

/** White rounded card; selected = thick blue border + green check badge on the top-right
 * corner. `check` is the badge center relative to the card's top-right corner. */
export function SelectCard({
  x,
  y,
  w,
  h,
  selected,
  onPress,
  label,
  check,
  radius = 75,
  accent = BV.primary,
  glow = false,
  multi = false,
  spin = false,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  selected: boolean;
  onPress: () => void;
  label: string;
  check: { dx: number; dy: number };
  radius?: number;
  /** Selected border (and glow) color. */
  accent?: string;
  glow?: boolean;
  /** Multi-select (checkbox semantics) instead of single choice. */
  multi?: boolean;
  /** Y-axis spin when toggled (SpinSelectCard). */
  spin?: boolean;
  children: ReactNode;
}) {
  const { s } = useCanvas();
  const box = useBox();
  const badge = 88;
  const turn = useSharedValue(0);
  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 900 }, { rotateY: `${turn.value}deg` }],
  }));
  // Content shows only while the card faces forward (cos > 0), so its back reads as blank.
  const faceStyle = useAnimatedStyle(() => ({
    opacity: Math.cos((turn.value * Math.PI) / 180) > 0 ? 1 : 0,
  }));

  const press = () => {
    if (spin) {
      // Full turns only, so the card always lands face-up (no mirrored back side).
      turn.value = 0;
      turn.value = selected
        ? withTiming(-360, { duration: 380, easing: Easing.out(Easing.cubic) })
        : withTiming(360, { duration: 500, easing: Easing.out(Easing.cubic) });
    }
    onPress();
  };

  return (
    <>
      <Animated.View style={[box(x, y, w, h), spinStyle]}>
        <Pressable
          accessibilityRole={multi ? 'checkbox' : 'radio'}
          accessibilityState={multi ? { checked: selected } : { selected }}
          accessibilityLabel={label}
          onPress={press}
          style={({ pressed }) => [
            StyleSheet.absoluteFill,
            {
              backgroundColor: BV.white,
              borderRadius: radius * s,
              borderWidth: (selected ? 7 : 4) * s,
              borderColor: selected ? accent : BV.border,
            },
            selected &&
              glow && {
                shadowColor: accent,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.45,
                shadowRadius: 22 * s,
                elevation: 8,
              },
            pressed && styles.pressed,
          ]}>
          {/* Children use card-local coordinates from the outer edge, regardless of border width.
              Hidden while the card faces away mid-spin, so its back reads as a blank card. */}
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                left: -(selected ? 7 : 4) * s,
                top: -(selected ? 7 : 4) * s,
                width: w * s,
                height: h * s,
              },
              faceStyle,
            ]}>
            {children}
          </Animated.View>
        </Pressable>
      </Animated.View>
      {selected ? (
        <View
          pointerEvents="none"
          style={[
            box(x + w + check.dx - badge / 2, y + check.dy - badge / 2, badge, badge),
            styles.center,
            { borderRadius: badge * s, backgroundColor: BV.success },
          ]}>
          <CheckCircleIcon size={52 * s} color={BV.white} strokeWidth={2} />
        </View>
      ) : null}
    </>
  );
}

// ─── Icons (Lucide geometry, 24×24 viewBox) ────────────────────────────────────────────────

type IconProps = { size: number; color: string; strokeWidth?: number };

export function SmileIcon({ size, color, strokeWidth = 2 }: IconProps) {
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
      <Circle cx={12} cy={12} r={10} />
      <Path d="M8 14s1.5 2 4 2 4-2 4-2" />
      <Line x1={9} y1={9} x2={9.01} y2={9} />
      <Line x1={15} y1={9} x2={15.01} y2={9} />
    </Svg>
  );
}

export function UsersIcon({ size, color, strokeWidth = 2 }: IconProps) {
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
      <Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <Circle cx={9} cy={7} r={4} />
      <Path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <Path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </Svg>
  );
}

export function HandHeartIcon({ size, color, strokeWidth = 2 }: IconProps) {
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
      <Path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16" />
      <Path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9" />
      <Path d="m2 15 6 6" />
      <Path d="M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7A2.73 2.73 0 0 0 16 4a2.78 2.78 0 0 0-5 1.8c0 1.2.8 2 1.5 2.8L16 12Z" />
    </Svg>
  );
}

export function KeyIcon({ size, color, strokeWidth = 2 }: IconProps) {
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
      <Path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" />
      <Circle cx={16.5} cy={7.5} r={0.5} fill={color} />
    </Svg>
  );
}

export function CheckCircleIcon({ size, color, strokeWidth = 2 }: IconProps) {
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
      <Circle cx={12} cy={12} r={10} />
      <Path d="m9 12 2 2 4-4" />
    </Svg>
  );
}

export function MicIcon({ size, color, strokeWidth = 2 }: IconProps) {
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
      <Path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
      <Path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <Line x1={12} y1={19} x2={12} y2={22} />
    </Svg>
  );
}

export function WindIcon({ size, color, strokeWidth = 2 }: IconProps) {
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
      <Path d="M12.8 19.6A2 2 0 1 0 14 16H2" />
      <Path d="M17.5 8a2.5 2.5 0 1 1 2 4H2" />
      <Path d="M9.8 4.4A2 2 0 1 1 11 8H2" />
    </Svg>
  );
}

export function TypeIcon({ size, color, strokeWidth = 2 }: IconProps) {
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
      <Path d="M4 7V4h16v3" />
      <Line x1={9} y1={20} x2={15} y2={20} />
      <Line x1={12} y1={4} x2={12} y2={20} />
    </Svg>
  );
}

export function WavesIcon({ size, color, strokeWidth = 2 }: IconProps) {
  const wave = 'c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1';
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
      <Path d={`M2 6${wave}`} />
      <Path d={`M2 12${wave}`} />
      <Path d={`M2 18${wave}`} />
    </Svg>
  );
}

export function GaugeIcon({ size, color, strokeWidth = 2 }: IconProps) {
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
      <Path d="m12 14 4-4" />
      <Path d="M3.34 19a10 10 0 1 1 17.32 0" />
    </Svg>
  );
}

export function LockIcon({ size, color, strokeWidth = 2 }: IconProps) {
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
      <Path d="M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z" />
      <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </Svg>
  );
}

export function Star({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Polygon
        points="12,1.8 15.1,8.4 22.2,9.2 16.9,14 18.4,21.1 12,17.5 5.6,21.1 7.1,14 1.8,9.2 8.9,8.4"
        fill={color}
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  buttonShadow: {
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 6,
  },
  buttonDisabled: {
    shadowOpacity: 0,
    elevation: 0,
  },
  bubbleShadow: {
    shadowColor: BV.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 5,
  },
});
