// Entrance loading screen: a light sky-blue screen with Fin, Shelly and Bruno and the wordmark,
// shown over the app on every launch. It picks up exactly where the native splash leaves off
// (same color, same Fin image at the same size and position — see app.json →
// expo-splash-screen), Shelly and Bruno pop in beside him while the app gets ready, then the
// sky closes into a circle toward the center, revealing the first screen underneath.

import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Character } from '@/components/characters/character';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { BV, BVType } from '@/constants/onboarding-theme';

/** Must match expo-splash-screen's backgroundColor in app.json. */
const SPLASH_BG = '#EAF5FF';

const MIN_LAUNCH_MS = 2200;
/** Must match expo-splash-screen's imageWidth in app.json so the hand-off doesn't jump. */
const SPLASH_IMAGE_PT = 240;
/** Shelly and Bruno stand a little smaller, tucked in on either side of Fin. */
const FRIEND_PT = SPLASH_IMAGE_PT * 0.85;
const FRIEND_OFFSET = SPLASH_IMAGE_PT * 0.8;

export function LaunchLoadingScreen({ onDone, ready = true }: { onDone: () => void; ready?: boolean }) {
  const { width, height } = useWindowDimensions();
  const [minTimeMet, setMinTimeMet] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const leaving = useRef(false);

  const pop = useSharedValue(0); // logo intro
  const friends = useSharedValue(0); // Shelly + Bruno pop in beside Fin
  const bob = useSharedValue(0); // idle bounce
  const exitLogo = useSharedValue(0); // logo zooms + fades
  const cover = useSharedValue(1); // blue circle scale: 1 = fills screen, 0 = gone
  const fade = useSharedValue(1); // reduce-motion exit

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const t = setTimeout(() => setMinTimeMet(true), MIN_LAUNCH_MS);
    pop.value = withSpring(1, { damping: 11, stiffness: 140 });
    friends.value = withDelay(250, withSpring(1, { damping: 16, stiffness: 120 }));
    bob.value = withDelay(
      500,
      withRepeat(withTiming(1, { duration: 650, easing: Easing.inOut(Easing.sin) }), -1, true)
    );
    return () => {
      clearTimeout(t);
      cancelAnimation(bob);
    };
  }, [pop, bob, friends]);

  const finish = useCallback(() => onDone(), [onDone]);

  useEffect(() => {
    if (!ready || !minTimeMet || leaving.current) return;
    leaving.current = true;
    if (reduceMotion) {
      fade.value = withTiming(0, { duration: 300 }, (done) => {
        if (done) runOnJS(finish)();
      });
      return;
    }
    cancelAnimation(bob);
    exitLogo.value = withTiming(1, { duration: 260, easing: Easing.in(Easing.quad) });
    cover.value = withDelay(
      120,
      withTiming(0, { duration: 650, easing: Easing.inOut(Easing.cubic) }, (done) => {
        if (done) runOnJS(finish)();
      })
    );
  }, [ready, minTimeMet, reduceMotion, bob, exitLogo, cover, fade, finish]);

  // A circle big enough to cover every corner; shrinking it reveals the app from the edges in.
  const diameter = Math.hypot(width, height) * 1.04;
  const circleStyle = useAnimatedStyle(() => ({ transform: [{ scale: cover.value }] }));
  const rootStyle = useAnimatedStyle(() => ({ opacity: fade.value }));

  const finStyle = useAnimatedStyle(() => ({
    opacity: 1 - exitLogo.value,
    transform: [{ translateY: -14 * bob.value * pop.value }, { scale: 1 + 0.25 * exitLogo.value }],
  }));
  const shellyStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, friends.value) * (1 - exitLogo.value),
    transform: [
      { translateX: -FRIEND_OFFSET * friends.value },
      { translateY: (SPLASH_IMAGE_PT - FRIEND_PT) * 0.42 - 10 * bob.value * friends.value },
      { scale: (0.6 + 0.4 * friends.value) * (1 + 0.25 * exitLogo.value) },
    ],
  }));
  const brunoStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, friends.value) * (1 - exitLogo.value),
    transform: [
      { translateX: FRIEND_OFFSET * friends.value },
      { translateY: (SPLASH_IMAGE_PT - FRIEND_PT) * 0.42 - 10 * bob.value * friends.value },
      { scale: (0.6 + 0.4 * friends.value) * (1 + 0.25 * exitLogo.value) },
    ],
  }));
  const dotsStyle = useAnimatedStyle(() => ({
    opacity: pop.value * (1 - exitLogo.value),
    transform: [{ translateY: 24 * (1 - pop.value) }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.7 * pop.value * (1 - exitLogo.value),
    transform: [{ scale: 0.7 + 0.3 * pop.value + 0.06 * bob.value }],
  }));

  const glow = SPLASH_IMAGE_PT * 1.25;
  const glowW = SPLASH_IMAGE_PT * 2.3;

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, rootStyle]}
      pointerEvents={leaving.current ? 'none' : 'auto'}
      accessible
      accessibilityLabel="Loading BraveVoice">
      <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
        <Animated.View
          style={[
            styles.circle,
            { width: diameter, height: diameter, borderRadius: diameter / 2 },
            reduceMotion ? null : circleStyle,
          ]}
        />
      </View>

      {/* Fin sits exactly where the native splash drew him; his friends pop in on each side. */}
      <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
        <Animated.View style={[styles.glow, { width: glowW, height: glow, borderRadius: glow / 2 }, glowStyle]} />
        <Animated.View style={[styles.friend, shellyStyle]}>
          <Character kind="turtle" size={FRIEND_PT} action="wave" still={reduceMotion} />
        </Animated.View>
        <Animated.View style={[styles.friend, brunoStyle]}>
          <Character kind="bear" size={FRIEND_PT} action="wave" still={reduceMotion} />
        </Animated.View>
        <Animated.View style={finStyle}>
          <WavingFin size={SPLASH_IMAGE_PT} still={reduceMotion} />
        </Animated.View>
      </View>

      {/* Wordmark + dots start just below Fin's feet (Fin art fills ~84% of the image's height). */}
      <View
        style={[StyleSheet.absoluteFill, styles.top, { paddingTop: height / 2 + SPLASH_IMAGE_PT * 0.42 + 28 }]}
        pointerEvents="none">
        <Animated.View style={[styles.below, dotsStyle]}>
          <Animated.Text style={styles.word}>BraveVoice</Animated.Text>
          <LoadingDots still={reduceMotion} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

function LoadingDots({ still }: { still: boolean }) {
  return (
    <View style={styles.dots}>
      {[0, 1, 2].map((i) => (
        <Dot key={i} index={i} still={still} />
      ))}
    </View>
  );
}

function Dot({ index, still }: { index: number; still: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    t.value = withDelay(
      index * 150,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) }),
          withTiming(0, { duration: 300 })
        ),
        -1
      )
    );
    return () => cancelAnimation(t);
  }, [t, index, still]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.55 + 0.45 * t.value,
    transform: [{ translateY: -10 * t.value }],
  }));
  return <Animated.View style={[styles.dot, style]} />;
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  top: {
    alignItems: 'center',
  },
  circle: {
    backgroundColor: SPLASH_BG,
  },
  friend: {
    position: 'absolute',
  },
  glow: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
  },
  word: {
    fontFamily: BVType.title,
    fontSize: 64,
    color: BV.primary,
  },
  below: {
    alignItems: 'center',
    gap: 18,
  },
  dots: {
    flexDirection: 'row',
    gap: 12,
    height: 24,
    alignItems: 'flex-end',
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: BV.primary,
  },
});
