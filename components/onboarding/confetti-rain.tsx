// Endless, randomized confetti fall, entirely on the UI thread. One frame clock drives every
// piece: each falls from above the top edge to below the bottom while swaying (sine) and
// spinning, and when its fall completes an animated reaction re-rolls its start x, fall time,
// sway and spin from the current clock time — no React state per frame or per respawn,
// transforms only.

import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
} from 'react-native-reanimated';

import { BV } from '@/constants/onboarding-theme';

const COLORS = [BV.coral, BV.gold, BV.success, BV.primary, BV.purple, BV.orange];
const MARGIN = 30; // spawn/despawn this far beyond the screen edges

type Motion = {
  /** clock time (ms) this fall started */
  start: number;
  x: number;
  /** ms to fall the full height */
  duration: number;
  amplitude: number;
  phase: number;
  /** ms per sway cycle */
  swayPeriod: number;
  /** ms per full rotation */
  spinPeriod: number;
  direction: 1 | -1;
};

function rollMotion(width: number, start: number): Motion {
  'worklet';
  return {
    start,
    x: Math.random() * width,
    duration: 4000 + Math.random() * 4000,
    amplitude: 10 + Math.random() * 30,
    phase: Math.random() * Math.PI * 2,
    swayPeriod: 1400 + Math.random() * 1600,
    spinPeriod: 1000 + Math.random() * 2000,
    direction: Math.random() < 0.5 ? 1 : -1,
  };
}

export function ConfettiRain({
  count = 40,
  burst = false,
}: {
  count?: number;
  /** Start every piece just above the top edge (a celebratory drop) instead of mid-rain. */
  burst?: boolean;
}) {
  const { width, height } = useWindowDimensions();
  const screenW = useSharedValue(width);
  const screenH = useSharedValue(height);
  const clock = useSharedValue(0);

  // Accumulate frame deltas rather than reading timeSinceFirstFrame: the frame callback is
  // re-registered on re-render (e.g. rotation), which would reset that to 0 and strand every
  // piece above the screen until the clock caught up again.
  useFrameCallback((frame) => {
    clock.value += Math.min(frame.timeSincePreviousFrame ?? 0, 100);
  });

  useEffect(() => {
    screenW.value = width;
    screenH.value = height;
  }, [width, height, screenW, screenH]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => (
        <Piece key={i} burst={burst} initialWidth={width} clock={clock} screenW={screenW} screenH={screenH} />
      ))}
    </View>
  );
}

function Piece({
  burst,
  initialWidth,
  clock,
  screenW,
  screenH,
}: {
  burst: boolean;
  initialWidth: number;
  clock: SharedValue<number>;
  screenW: SharedValue<number>;
  screenH: SharedValue<number>;
}) {
  // Look is fixed per piece; motion is re-rolled on every fall.
  const [look] = useState(() => {
    const size = 6 + Math.random() * 6;
    const round = Math.random() < 0.4;
    return {
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      w: size,
      h: round ? size : size * 1.7,
      radius: round ? size / 2 : 2,
    };
  });

  // Start mid-rain: backdate the first fall by a random fraction so pieces are spread over
  // the whole height instead of entering as a curtain. Bursts start near the top, lightly
  // staggered so they don't arrive as one line.
  const [initialMotion] = useState(() => {
    const m = rollMotion(initialWidth, 0);
    return { ...m, start: burst ? Math.random() * 600 - m.duration * 0.05 : -Math.random() * m.duration };
  });
  const motion = useSharedValue<Motion>(initialMotion);

  useAnimatedReaction(
    () => clock.value,
    (now) => {
      if (now - motion.value.start >= motion.value.duration) {
        motion.value = rollMotion(screenW.value, now);
      }
    }
  );

  const style = useAnimatedStyle(() => {
    const m = motion.value;
    const elapsed = Math.min(Math.max(clock.value - m.start, 0), m.duration);
    const progress = elapsed / m.duration;
    const y = -MARGIN + progress * (screenH.value + MARGIN * 2);
    const sway = m.amplitude * Math.sin(m.phase + (elapsed / m.swayPeriod) * Math.PI * 2);
    const spin = (elapsed / m.spinPeriod) * 360 * m.direction;
    return {
      transform: [{ translateX: m.x + sway }, { translateY: y }, { rotate: `${spin}deg` }],
    };
  });

  return (
    <Animated.View
      style={[
        styles.piece,
        { width: look.w, height: look.h, borderRadius: look.radius, backgroundColor: look.color },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  piece: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
