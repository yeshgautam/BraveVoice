// Signature onboarding animations (adapted from the BraveVoice reference file to the design
// canvas, theme tokens and Reanimated 4). Transforms/opacity only.
//
//  FinLoader       — Fin orbits a circle while dancing, stays upright, wings up
//  RunawayButton   — dodges (max 2x) while the step is incomplete, then shakes + hints;
//                    valid presses dissolve the button and advance (GradientButton)
//  SpinSelectCard  — clean Y-axis spin when a card is selected

import { ComponentProps, useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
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

import { DText, GradientButton, SelectCard, useBox } from '@/components/onboarding/design-kit';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { BV } from '@/constants/onboarding-theme';

/* ------------------------------------------------------------------ */
/* 1. FinLoader                                                        */
/* ------------------------------------------------------------------ */

export function FinLoader({ size = 160 }: { size?: number }) {
  const orbit = useSharedValue(0); // 0..1 = one revolution
  const bop = useSharedValue(0); // dance rhythm

  useEffect(() => {
    orbit.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.linear }), -1);
    bop.value = withRepeat(withTiming(1, { duration: 400, easing: Easing.inOut(Easing.quad) }), -1, true);
    return () => {
      cancelAnimation(orbit);
      cancelAnimation(bop);
    };
  }, [orbit, bop]);

  const R = size * 0.33;
  const finSize = size * 0.42;

  // Translate-only orbit keeps Fin upright; the small rotate is just the dance bop.
  const orbitStyle = useAnimatedStyle(() => {
    const a = orbit.value * Math.PI * 2;
    return {
      transform: [
        { translateX: Math.cos(a) * R },
        { translateY: Math.sin(a) * R },
        { rotate: `${Math.sin(bop.value * Math.PI * 2) * 8}deg` },
      ],
    };
  });
  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading">
      <View style={[styles.orbitTrack, { width: R * 2, height: R * 2, borderRadius: R }]} />
      <Animated.View style={orbitStyle}>
        <WavingFin size={finSize} pose="hooray" />
      </Animated.View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* 2. RunawayButton                                                    */
/* ------------------------------------------------------------------ */

export function RunawayButton({
  label,
  isValid,
  onValidPress,
  hint,
  x,
  y,
  w,
  h,
}: {
  label: string;
  isValid: boolean;
  onValidPress: () => void;
  /** Shown after the button stops running away, e.g. "Pick at least one!". */
  hint: string;
  x: number;
  y: number;
  w: number;
  h: number;
}) {
  const box = useBox();
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const wiggle = useSharedValue(0);
  const [dodges, setDodges] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [screenReader, setScreenReader] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then(setScreenReader);
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    return () => sub.remove();
  }, []);

  // Valid again → glide home and reset.
  useEffect(() => {
    if (isValid) {
      tx.value = withSpring(0);
      ty.value = withSpring(0);
      setDodges(0);
      setShowHint(false);
    }
  }, [isValid, tx, ty]);

  // Invalid presses only — valid ones dissolve the button and advance (GradientButton).
  const press = () => {
    // Never make a VoiceOver user chase the button; after two dodges it stops and helps.
    if (screenReader || dodges >= 2) {
      wiggle.value = withSequence(
        withTiming(-6, { duration: 60 }),
        withTiming(6, { duration: 60 }),
        withTiming(-4, { duration: 60 }),
        withTiming(0, { duration: 60 })
      );
      setShowHint(true);
      return;
    }
    const ang = Math.random() * Math.PI * 2;
    const dist = 40 + Math.random() * 30;
    tx.value = withSpring(Math.max(-70, Math.min(70, tx.value + Math.cos(ang) * dist)), { damping: 12 });
    ty.value = withSpring(Math.max(-40, Math.min(40, ty.value + Math.sin(ang) * dist)), { damping: 12 });
    setDodges((d) => d + 1);
  };

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { rotate: `${wiggle.value}deg` }],
  }));

  return (
    <>
      <Animated.View style={[box(x, y, w, h), style]}>
        <GradientButton
          label={label}
          onPress={isValid ? onValidPress : press}
          dimmed={!isValid}
          box={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
        />
      </Animated.View>
      {showHint ? (
        <View style={[box(x - 100, y - 120, w + 200, 90), styles.center]} pointerEvents="none">
          <View style={styles.hint}>
            <DText size={34} font="semibold">
              {hint}
            </DText>
          </View>
        </View>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 3. SpinSelectCard                                                   */
/* ------------------------------------------------------------------ */

/** SelectCard that does a clean Y-axis spin when toggled. */
export function SpinSelectCard(props: ComponentProps<typeof SelectCard>) {
  return <SelectCard {...props} spin />;
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbitTrack: {
    position: 'absolute',
    borderWidth: 3,
    borderColor: BV.border,
    borderStyle: 'dashed',
  },
  hint: {
    backgroundColor: BV.white,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: BV.gold,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
});
