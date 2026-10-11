// Fin in the Practice screen's bottom-right corner. Screens drive him only through
// `playAnimation(name)` on the ref, so the character can be swapped for the Rive file later without
// touching the screen. For now each motion is the SVG character's closest action plus a Reanimated
// body move (scale / rotate / translate) on top.
//
// Fin never looks sad: "nothing heard" is just a curious head tilt.

import { Ref, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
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

import { Character, CharacterAction } from '@/components/characters/character';

export type FinAnimation =
  'idle' | 'listening' | 'headTilt' | 'fistBump' | 'flipperHighFive' | 'happyJump' | 'spin' | 'thumbsUp' | 'celebrate';

/** The success motions Practice picks from at random. */
export const SUCCESS_ANIMATIONS: FinAnimation[] = ['fistBump', 'flipperHighFive', 'happyJump', 'spin', 'thumbsUp'];

export type FinCornerHandle = { playAnimation: (name: FinAnimation) => void };

const ACTION: Record<FinAnimation, CharacterAction> = {
  idle: 'idle',
  listening: 'listening',
  headTilt: 'lookAt',
  fistBump: 'cheer',
  flipperHighFive: 'wave',
  happyJump: 'jump',
  spin: 'dance',
  thumbsUp: 'proud',
  celebrate: 'celebrate',
};

/** One-shot motions settle back to idle after this long. */
const SETTLE_MS = 1600;

export function FinCorner({ ref, size = 230 }: { ref?: Ref<FinCornerHandle>; size?: number }) {
  const [action, setAction] = useState<CharacterAction>('wave');
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const rot = useSharedValue(0);
  const spinY = useSharedValue(0);
  const scale = useSharedValue(1);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (settle.current) clearTimeout(settle.current);
    },
    []
  );

  const reset = useCallback(() => {
    for (const v of [x, y, rot, spinY]) {
      cancelAnimation(v);
      v.value = withSpring(0, { damping: 14 });
    }
    cancelAnimation(scale);
    scale.value = withSpring(1, { damping: 14 });
  }, [x, y, rot, spinY, scale]);

  const playAnimation = useCallback(
    (name: FinAnimation) => {
      if (settle.current) clearTimeout(settle.current);
      reset();
      setAction(ACTION[name]);
      const ease = { duration: 180, easing: Easing.out(Easing.quad) };
      switch (name) {
        case 'listening':
          // Head tilt toward the kid, held while the mic is on.
          rot.value = withSpring(-8, { damping: 12 });
          return;
        case 'headTilt':
          rot.value = withSequence(withSpring(-12, { damping: 10 }), withTiming(-12, { duration: 700 }), withSpring(0));
          break;
        case 'fistBump':
          x.value = withSequence(withTiming(-46, ease), withSpring(0, { damping: 8 }));
          scale.value = withSequence(withTiming(1.12, ease), withSpring(1, { damping: 8 }));
          break;
        case 'flipperHighFive':
          y.value = withSequence(withTiming(-30, ease), withSpring(0, { damping: 9 }));
          rot.value = withSequence(withTiming(-14, ease), withTiming(10, ease), withSpring(0, { damping: 9 }));
          break;
        case 'happyJump':
          y.value = withSequence(
            withTiming(-90, { duration: 260, easing: Easing.out(Easing.quad) }),
            withTiming(0, { duration: 240, easing: Easing.in(Easing.quad) }),
            withTiming(-36, { duration: 180, easing: Easing.out(Easing.quad) }),
            withSpring(0, { damping: 10 })
          );
          break;
        case 'spin':
          spinY.value = withTiming(360, { duration: 700, easing: Easing.inOut(Easing.cubic) }, () => {
            spinY.value = 0;
          });
          y.value = withSequence(withTiming(-24, { duration: 350 }), withSpring(0, { damping: 10 }));
          break;
        case 'thumbsUp':
          scale.value = withSequence(
            withSpring(1.18, { damping: 6 }),
            withTiming(1.18, { duration: 400 }),
            withSpring(1)
          );
          rot.value = withSequence(withTiming(6, ease), withSpring(0, { damping: 8 }));
          break;
        case 'celebrate':
          scale.value = withSpring(1.15, { damping: 8 });
          y.value = withRepeat(withSequence(withTiming(-40, { duration: 300 }), withTiming(0, { duration: 300 })), -1);
          return;
        case 'idle':
          return;
      }
      settle.current = setTimeout(() => setAction('idle'), SETTLE_MS);
    },
    [reset, x, y, rot, spinY, scale]
  );

  useImperativeHandle(ref, () => ({ playAnimation }), [playAnimation]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { perspective: 800 },
      { translateX: x.value },
      { translateY: y.value },
      { rotate: `${rot.value}deg` },
      { rotateY: `${spinY.value}deg` },
      { scale: scale.value },
    ],
  }));

  return (
    <Animated.View style={[styles.wrap, style]} pointerEvents="none">
      <Character kind="fin" size={size} action={action} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
});
