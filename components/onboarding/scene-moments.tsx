// Screen-level onboarding moments:
//
//  Enter             — staggered bounce-in for a screen's elements (title → cards → button)
//  BalloonAgePicker  — ages 4–12 as floating balloons; the picked one bounces up, the rest settle
//  ModeBackdrop      — Little Voices tints the world to a bright arctic day, Big Voices to an
//                      aurora evening
//  IceCaveExit       — All Set transition: Fin belly-slides in on the ice, snow bursts, an
//                      ice-cave door swings open and the app is behind it
//  VoiceRipples      — rings pulse from the mic in rhythm with the child's voice level

import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeInDown,
  interpolate,
  runOnJS,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import { DText, useCanvas } from '@/components/onboarding/design-kit';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { BV, MAX_AGE, MIN_AGE, SCENE } from '@/constants/onboarding-theme';

/* ------------------------------------------------------------------ */
/* Enter                                                               */
/* ------------------------------------------------------------------ */

const STAGGER_MS = 90;

/** Wraps canvas-positioned children in a full-canvas layer that bounces in after `i` steps. */
export function Enter({ i, children }: { i: number; children: ReactNode }) {
  return (
    <Animated.View
      style={StyleSheet.absoluteFill}
      pointerEvents="box-none"
      entering={FadeInDown.springify().damping(13).stiffness(170).delay(60 + i * STAGGER_MS)}>
      {children}
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* BalloonAgePicker                                                    */
/* ------------------------------------------------------------------ */

const AGES = Array.from({ length: MAX_AGE - MIN_AGE + 1 }, (_, i) => MIN_AGE + i);
const BALLOON_COLORS = [BV.coral, BV.gold, BV.success, BV.primary, BV.purple, BV.orange];
const PICK_SETTLE_MS = 650;

export function BalloonAgePicker({
  visible,
  selected,
  onPick,
  onClose,
}: {
  visible: boolean;
  selected: number | null;
  onPick: (age: number) => void;
  onClose: () => void;
}) {
  const { s } = useCanvas();
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    if (visible) setPicked(null);
  }, [visible]);

  const pick = (age: number) => {
    if (picked !== null) return;
    setPicked(age);
    setTimeout(() => onPick(age), PICK_SETTLE_MS);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close age picker">
        <Pressable style={[styles.sheet, { borderRadius: 75 * s, paddingHorizontal: 60 * s, paddingTop: 50 * s, paddingBottom: 40 * s, borderWidth: 4 * s }]}>
          <DText size={63} font="title" align="center">
            How old are you?
          </DText>
          <DText size={31} color={BV.subtext} align="center">
            Pop a balloon!
          </DText>
          <View style={[styles.balloons, { width: 5 * 150 * s, marginTop: 30 * s, rowGap: 10 * s }]}>
            {AGES.map((age, i) => (
              <Balloon
                key={age}
                age={age}
                color={BALLOON_COLORS[i % BALLOON_COLORS.length]}
                s={s}
                current={selected === age}
                state={picked === null ? 'float' : picked === age ? 'lift' : 'settle'}
                onPress={() => pick(age)}
              />
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Balloon({
  age,
  color,
  s,
  current,
  state,
  onPress,
}: {
  age: number;
  color: string;
  s: number;
  current: boolean;
  state: 'float' | 'lift' | 'settle';
  onPress: () => void;
}) {
  const [phase] = useState(() => Math.random() * 900);
  const bob = useSharedValue(0);
  const lift = useSharedValue(0);
  const settle = useSharedValue(0);

  useEffect(() => {
    bob.value = withDelay(phase, withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(bob);
  }, [bob, phase]);

  useEffect(() => {
    if (state === 'lift') {
      lift.value = withSequence(withSpring(-0.25, { damping: 6 }), withTiming(1, { duration: 420, easing: Easing.in(Easing.quad) }));
    } else if (state === 'settle') {
      settle.value = withTiming(1, { duration: 300 });
    } else {
      lift.value = 0;
      settle.value = 0;
    }
  }, [state, lift, settle]);

  const w = 120 * s;
  const h = 150 * s;
  const style = useAnimatedStyle(() => ({
    opacity: 1 - settle.value * 0.6,
    transform: [
      { translateY: (bob.value * 14 - 7) * (1 - settle.value) * s + settle.value * 12 * s - lift.value * 240 * s },
      { rotate: `${(bob.value * 6 - 3) * (1 - settle.value)}deg` },
      { scale: 1 + Math.max(0, lift.value) * 0.18 },
    ],
  }));

  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected: current }} accessibilityLabel={`${age}`} onPress={onPress} hitSlop={6}>
      <Animated.View style={[{ width: 150 * s, alignItems: 'center' }, style]}>
        <Svg width={w} height={h + 46 * s} viewBox="0 0 120 196">
          <Path d="M60 150 Q50 168 62 178 Q72 188 58 196" stroke={BV.subtext} strokeWidth={2.5} fill="none" />
          <Path d="M60 4 C94 4 116 30 116 66 C116 104 88 140 60 146 C32 140 4 104 4 66 C4 30 26 4 60 4 Z" fill={color} />
          <Path d="M52 146 L68 146 L64 156 L56 156 Z" fill={color} />
          <Path d="M30 40 Q36 22 54 18" stroke="rgba(255,255,255,0.55)" strokeWidth={8} strokeLinecap="round" fill="none" />
          {current ? <Path d="M60 4 C94 4 116 30 116 66 C116 104 88 140 60 146 C32 140 4 104 4 66 C4 30 26 4 60 4 Z" stroke={BV.text} strokeWidth={5} fill="none" /> : null}
        </Svg>
        <View style={[StyleSheet.absoluteFill, { height: h, alignItems: 'center', justifyContent: 'center' }]}>
          <DText size={58} font="title" color={BV.white}>
            {age}
          </DText>
        </View>
      </Animated.View>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* ModeBackdrop                                                        */
/* ------------------------------------------------------------------ */

export function ModeBackdrop({ mode }: { mode: 'young' | 'older' | null }) {
  const day = useSharedValue(mode === 'young' ? 1 : 0);
  const night = useSharedValue(mode === 'older' ? 1 : 0);
  const drift = useSharedValue(0);

  useEffect(() => {
    day.value = withTiming(mode === 'young' ? 1 : 0, { duration: 600 });
    night.value = withTiming(mode === 'older' ? 1 : 0, { duration: 600 });
  }, [mode, day, night]);

  useEffect(() => {
    drift.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(drift);
  }, [drift]);

  const dayStyle = useAnimatedStyle(() => ({ opacity: day.value }));
  const nightStyle = useAnimatedStyle(() => ({ opacity: night.value }));
  const band1 = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(drift.value, [0, 1], [-60, 60]) }, { rotate: '-12deg' }],
  }));
  const band2 = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(drift.value, [0, 1], [40, -40]) }, { rotate: '-9deg' }],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, dayStyle]}>
        <LinearGradient colors={SCENE.day} style={StyleSheet.absoluteFill} />
        <View style={[styles.sun, { backgroundColor: SCENE.sun }]} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, nightStyle]}>
        <LinearGradient colors={SCENE.night} style={StyleSheet.absoluteFill} />
        <Animated.View style={[styles.aurora, { top: '8%' }, band1]}>
          <LinearGradient colors={SCENE.auroraA} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Animated.View style={[styles.aurora, { top: '20%', opacity: 0.7 }, band2]}>
          <LinearGradient colors={SCENE.auroraB} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* IceCaveExit                                                         */
/* ------------------------------------------------------------------ */

const SNOW_COUNT = 22;

export function IceCaveExit({ onDone }: { onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  const wall = useSharedValue(0);
  const slide = useSharedValue(0);
  const doors = useSharedValue(0);
  const enter = useSharedValue(0);

  useEffect(() => {
    wall.value = withTiming(1, { duration: 260 });
    slide.value = withDelay(150, withTiming(1, { duration: 950, easing: Easing.out(Easing.cubic) }));
    doors.value = withDelay(750, withTiming(1, { duration: 520, easing: Easing.out(Easing.back(1.2)) }));
    enter.value = withDelay(
      1250,
      withTiming(1, { duration: 450, easing: Easing.in(Easing.quad) }, (done) => {
        if (done) runOnJS(onDone)();
      })
    );
  }, [wall, slide, doors, enter, onDone]);

  const doorW = Math.min(width, height) * 0.42;
  const doorH = doorW * 1.25;
  const doorLeft = (width - doorW) / 2;
  const doorTop = height * 0.62 - doorH;
  const floorY = height * 0.62;
  const finSize = Math.min(width, height) * 0.2;

  const wallStyle = useAnimatedStyle(() => ({ opacity: wall.value }));
  const zoomStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + enter.value * 2.4 }],
    opacity: 1 - Math.max(0, enter.value - 0.6) * 2.5,
  }));
  const leftDoor = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${-doors.value * 105}deg` }],
  }));
  const rightDoor = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${doors.value * 105}deg` }],
  }));
  const finStyle = useAnimatedStyle(() => ({
    opacity: 1 - enter.value,
    transform: [
      // slides in from off the left edge to the doorway, lying on his belly
      { translateX: interpolate(slide.value, [0, 1], [-finSize * 1.6, width / 2 - finSize * 0.6]) },
      { translateY: floorY - finSize * 0.72 },
      { rotate: '-78deg' },
      { scale: 1 - enter.value * 0.5 },
    ],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, wallStyle]} accessibilityLabel="Opening BraveVoice">
      <Animated.View style={[StyleSheet.absoluteFill, zoomStyle, { transformOrigin: [width / 2, doorTop + doorH / 2, 0] }]}>
        <LinearGradient colors={SCENE.iceWall} style={StyleSheet.absoluteFill} />
        <IceBricks width={width} height={floorY} />
        <LinearGradient colors={SCENE.iceFloor} style={{ position: 'absolute', left: 0, right: 0, top: floorY, bottom: 0 }} />

        {/* glowing doorway behind the doors */}
        <View style={{ position: 'absolute', left: doorLeft, top: doorTop, width: doorW, height: doorH, borderTopLeftRadius: doorW / 2, borderTopRightRadius: doorW / 2, overflow: 'hidden' }}>
          <LinearGradient colors={SCENE.caveGlow} style={StyleSheet.absoluteFill} />
        </View>
        <Animated.View
          style={[
            styles.door,
            { left: doorLeft, top: doorTop, width: doorW / 2, height: doorH, borderTopLeftRadius: doorW / 2, transformOrigin: 'left center' },
            leftDoor,
          ]}
        />
        <Animated.View
          style={[
            styles.door,
            { left: doorLeft + doorW / 2, top: doorTop, width: doorW / 2, height: doorH, borderTopRightRadius: doorW / 2, transformOrigin: 'right center' },
            rightDoor,
          ]}
        />

        {Array.from({ length: SNOW_COUNT }, (_, i) => (
          <SnowPuff key={i} index={i} slide={slide} startX={-finSize} endX={width / 2} floorY={floorY} />
        ))}

        <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, finStyle]}>
          <WavingFin size={finSize} pose="idle" />
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

function IceBricks({ width, height }: { width: number; height: number }) {
  const rows = 7;
  const rowH = height / rows;
  const brickW = rowH * 2.2;
  const bricks = [];
  for (let r = 0; r < rows; r++) {
    for (let x = r % 2 ? -brickW / 2 : 0; x < width; x += brickW) {
      bricks.push(<Rect key={`${r}-${x}`} x={x + 3} y={r * rowH + 3} width={brickW - 6} height={rowH - 6} rx={10} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth={2} />);
    }
  }
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      {bricks}
    </Svg>
  );
}

/** Snow kicked up behind Fin as he slides; each puff launches as he passes its spot. */
function SnowPuff({ index, slide, startX, endX, floorY }: { index: number; slide: SharedValue<number>; startX: number; endX: number; floorY: number }) {
  const [p] = useState(() => ({
    at: index / SNOW_COUNT, // when along the slide this puff launches
    dx: -20 - Math.random() * 50,
    dy: 30 + Math.random() * 70,
    size: 6 + Math.random() * 10,
  }));
  const style = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (slide.value - p.at) / 0.25)); // 0..1 life of the puff
    const x = startX + (endX - startX) * p.at;
    return {
      opacity: t > 0 && t < 1 ? 1 - t : 0,
      transform: [
        { translateX: x + p.dx * t },
        { translateY: floorY - 6 - p.dy * Math.sin(t * Math.PI) },
        { scale: 0.6 + t * 0.8 },
      ],
    };
  });
  return <Animated.View style={[styles.snow, { width: p.size, height: p.size, borderRadius: p.size }, style]} />;
}

/* ------------------------------------------------------------------ */
/* VoiceRipples                                                        */
/* ------------------------------------------------------------------ */

const RIPPLE_COLORS = [BV.primary, BV.purple, BV.success];

/** Rings that pulse outward from a center; size/opacity follow `level` (0..1). */
export function VoiceRipples({ size, level, active }: { size: number; level: SharedValue<number>; active: boolean }) {
  return (
    <View style={{ position: 'absolute', width: size, height: size, alignItems: 'center', justifyContent: 'center' }} pointerEvents="none">
      {RIPPLE_COLORS.map((color, i) => (
        <Ripple key={color} color={color} index={i} size={size} level={level} active={active} />
      ))}
    </View>
  );
}

function Ripple({ color, index, size, level, active }: { color: string; index: number; size: number; level: SharedValue<number>; active: boolean }) {
  const phase = useSharedValue(0);
  useEffect(() => {
    if (!active) {
      cancelAnimation(phase);
      phase.value = withTiming(0, { duration: 200 });
      return;
    }
    phase.value = withDelay(index * 380, withRepeat(withTiming(1, { duration: 1150, easing: Easing.out(Easing.quad) }), -1));
    return () => cancelAnimation(phase);
  }, [active, index, phase]);

  const style = useAnimatedStyle(() => {
    const l = Math.min(1, Math.max(0, level.value));
    return {
      opacity: active ? (1 - phase.value) * (0.25 + l * 0.75) : 0,
      transform: [{ scale: 0.45 + phase.value * (0.35 + l * 0.75) }],
    };
  });
  return (
    <Animated.View
      style={[{ position: 'absolute', width: size, height: size, borderRadius: size, borderWidth: Math.max(3, size * 0.035), borderColor: color }, style]}
    />
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(26,42,58,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheet: {
    backgroundColor: BV.white,
    borderColor: BV.border,
    alignItems: 'center',
  },
  balloons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  sun: {
    position: 'absolute',
    right: '8%',
    top: '6%',
    width: 160,
    height: 160,
    borderRadius: 160,
    opacity: 0.55,
  },
  aurora: {
    position: 'absolute',
    left: '-20%',
    width: '140%',
    height: '14%',
    borderRadius: 999,
    opacity: 0.85,
  },
  door: {
    position: 'absolute',
    backgroundColor: BV.white,
    borderWidth: 4,
    borderColor: SCENE.doorEdge,
  },
  snow: {
    position: 'absolute',
    left: 0,
    top: 0,
    backgroundColor: BV.white,
  },
});
