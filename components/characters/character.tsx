// The character engine: renders Fin, Shelly (turtle) or Bruno (bear) from components/characters/art
// and plays any of the shared actions on them. All three share one rig, so every action works on
// every character:
//   root   — x/y/rotate/squash-stretch/turn (Y spin)/opacity
//   arms   — left/right shoulder angles (outward-positive), drawn behind or in front of the body
//   eyes   — look (x/y), open (blink/squint/closed), size (surprised), happy arcs
//   mouth  — open (lip-sync/expressions) + wide (round "O" ↔ flat)
//   fx     — Zzz, thought bubble, breath puffs, sparkles, music notes, sweat drop
//
// Pass `action` for one behavior, or `routine` (a list) to have the character keep busy, cycling
// through a shuffled mix of actions — idle gaze-wandering and blinking keep going underneath.

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Text as SvgText } from 'react-native-svg';

import { ART_H, ART_W, CHARACTER_ART, CharacterKind, MIRROR_X, Shape } from '@/components/characters/art';
import { GLYPHS } from '@/components/characters/glyphs';
import { buildOutfit, OutfitLayers, OutfitSpec } from '@/components/characters/outfits';

export type CharacterAction =
  | 'idle'
  | 'blink'
  | 'wave'
  | 'eyesCovered'
  | 'loading'
  | 'talking'
  | 'listening'
  | 'thinking'
  | 'easyOnset'
  | 'slowSpeech'
  | 'stretchySpeech'
  | 'lightContact'
  | 'cancellation'
  | 'cheer'
  | 'celebrate'
  | 'encourage'
  | 'proud'
  | 'surprised'
  | 'shrug'
  | 'lookAt'
  | 'peekIn'
  | 'waddleIn'
  | 'slideOut'
  | 'jump'
  | 'dance'
  | 'sleepy'
  | 'clap';

export const ALL_ACTIONS: CharacterAction[] = [
  'idle',
  'blink',
  'wave',
  'eyesCovered',
  'loading',
  'talking',
  'listening',
  'thinking',
  'easyOnset',
  'slowSpeech',
  'stretchySpeech',
  'lightContact',
  'cancellation',
  'cheer',
  'celebrate',
  'encourage',
  'proud',
  'surprised',
  'shrug',
  'lookAt',
  'peekIn',
  'waddleIn',
  'slideOut',
  'jump',
  'dance',
  'sleepy',
];

/** A lively default mix for screens where the character just hangs out. */
export const PLAYFUL_ROUTINE: CharacterAction[] = [
  'wave',
  'cheer',
  'dance',
  'lookAt',
  'thinking',
  'proud',
  'jump',
  'shrug',
  'encourage',
  'surprised',
  'clap',
  'listening',
];

type FX = 'zzz' | 'thought' | 'breath' | 'sparkles' | 'notes' | 'sweat' | null;

/** Actions that bring the arms across the front of the body. */
const ARMS_FRONT = new Set<CharacterAction>(['eyesCovered', 'thinking', 'lightContact', 'clap']);
/** One-shot actions; everything else loops. */
const ONE_SHOT = new Set<CharacterAction>([
  'blink',
  'surprised',
  'peekIn',
  'waddleIn',
  'slideOut',
  'jump',
  'celebrate',
]);
const ROUTINE_STEP_MS = 3600;

/** The art sits centered in a square canvas, art height = 860/1024 of the square (matches the
 * splash image and the old WavingFin sizing, so existing layouts keep working). */
const SQUARE = ART_H / (860 / 1024);
const OX = (ART_W - SQUARE) / 2;
const OY = (ART_H - SQUARE) / 2;
const VIEWBOX = `${OX} ${OY} ${SQUARE} ${SQUARE}`;
const frac = (x: number, y: number) => ({ x: (x - OX) / SQUARE, y: (y - OY) / SQUARE });

export function Character({
  kind,
  size,
  action = 'idle',
  routine,
  jaw,
  still = false,
  look,
  bob,
  outfit,
}: {
  kind: CharacterKind;
  /** Square canvas size in points (the art fills 84% of its height). */
  size: number;
  action?: CharacterAction;
  /** Keep busy: cycle through these (shuffled), one every few seconds. Overrides `action`. */
  routine?: CharacterAction[];
  /** External lower-jaw scale (Fin's lip-sync); 1 = resting smile. */
  jaw?: SharedValue<number>;
  /** Reduce Motion / static contexts: hold a calm pose. */
  still?: boolean;
  /** For `lookAt`: where to look, -1…1. */
  look?: { x: number; y: number };
  /** Extra vertical bob (Fin's talking bob from lib/fin-voice). */
  bob?: SharedValue<number>;
  /** Dress the character in a different outfit (a game's costume, a Favorites letter tee). */
  outfit?: OutfitSpec;
}) {
  const art = CHARACTER_ART[kind];
  const outfitKey = outfit ? JSON.stringify(outfit) : '';
  const clothes = useMemo<OutfitLayers>(
    () =>
      outfit
        ? buildOutfit(outfit)
        : {
            behind: [],
            body: art.outfit?.body ?? [],
            pattern: [],
            over: [],
            texts: [],
            arm: art.outfit?.arm ?? [],
            hat: [],
          },
    [outfitKey, art] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const clipId = `clip${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  // ── which action is playing ───────────────────────────────────────────
  const [current, setCurrent] = useState<CharacterAction>(routine?.[0] ?? action);
  const routineKey = routine?.join(',');
  useEffect(() => {
    if (!routine || still) {
      setCurrent(action);
      return;
    }
    let i = 0;
    const order = shuffle(routine);
    setCurrent(order[0]);
    const id = setInterval(() => {
      i = (i + 1) % order.length;
      setCurrent(order[i]);
    }, ROUTINE_STEP_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routineKey, action, still]);

  // ── rig values ────────────────────────────────────────────────────────
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const rot = useSharedValue(0);
  const sx = useSharedValue(1);
  const sy = useSharedValue(1);
  const turn = useSharedValue(0);
  const alpha = useSharedValue(1);
  const breathe = useSharedValue(0);
  const aL = useSharedValue(art.armRest);
  const aR = useSharedValue(art.armRest);
  const lookX = useSharedValue(0);
  const lookY = useSharedValue(0);
  const eyeOpen = useSharedValue(1);
  const eyeSize = useSharedValue(1);
  const happy = useSharedValue(0);
  const blinkV = useSharedValue(1);
  const mouthOpen = useSharedValue(1);
  const mouthWide = useSharedValue(1);
  const fxV = useSharedValue(0);
  const [fx, setFx] = useState<FX>(null);
  const [armsFront, setArmsFront] = useState(false);
  const all = useRef([
    x,
    y,
    rot,
    sx,
    sy,
    turn,
    alpha,
    aL,
    aR,
    lookX,
    lookY,
    eyeOpen,
    eyeSize,
    happy,
    mouthOpen,
    mouthWide,
    fxV,
  ]);

  // Always-on life: breathing + blinking.
  useEffect(() => {
    if (still) return;
    breathe.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true);
    blinkV.value = withRepeat(
      withSequence(withDelay(2900, withTiming(0.08, { duration: 70 })), withTiming(1, { duration: 90 })),
      -1
    );
    return () => {
      cancelAnimation(breathe);
      cancelAnimation(blinkV);
    };
  }, [still, breathe, blinkV]);

  // Play the current action.
  useEffect(() => {
    all.current.forEach((v) => cancelAnimation(v));
    const rest = art.armRest;
    const T = (v: SharedValue<number>, to: number, ms = 260, easing = Easing.inOut(Easing.quad)) => {
      v.value = withTiming(to, { duration: ms, easing });
    };
    const loop = (v: SharedValue<number>, steps: [number, number][], reverse = false) => {
      v.value = withRepeat(
        withSequence(...steps.map(([to, ms]) => withTiming(to, { duration: ms, easing: Easing.inOut(Easing.sin) }))),
        -1,
        reverse
      );
    };
    // neutral baseline
    T(x, 0);
    T(y, 0);
    T(rot, 0);
    T(sx, 1);
    T(sy, 1);
    T(alpha, 1);
    T(aL, rest);
    T(aR, rest);
    T(lookX, 0.25);
    T(lookY, 0.3);
    T(eyeOpen, 1);
    T(eyeSize, 1);
    T(happy, 0);
    T(mouthOpen, 1);
    T(mouthWide, 1);
    turn.value = 0;
    setArmsFront(ARMS_FRONT.has(current));
    setFx(null);
    fxV.value = 0;
    const showFx = (f: FX) => {
      setFx(f);
      fxV.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.linear }), -1);
    };

    if (still) {
      if (current === 'eyesCovered') {
        T(aL, -168);
        T(aR, -168);
      }
      return;
    }

    switch (current) {
      case 'idle':
        loop(lookX, [
          [-0.6, 900],
          [-0.6, 700],
          [0.7, 900],
          [0.7, 900],
          [0.1, 700],
        ]);
        loop(lookY, [
          [0.2, 1200],
          [-0.3, 1000],
          [0.5, 1100],
        ]);
        loop(aL, [
          [rest + 6, 1100],
          [rest - 3, 1100],
        ]);
        loop(aR, [
          [rest + 6, 1100],
          [rest - 3, 1100],
        ]);
        break;
      case 'blink':
        eyeOpen.value = withSequence(
          withTiming(0.08, { duration: 80 }),
          withTiming(1, { duration: 110 }),
          withDelay(140, withTiming(0.08, { duration: 80 })),
          withTiming(1, { duration: 110 })
        );
        break;
      case 'wave':
        T(aR, 140, 280);
        aR.value = withSequence(
          withTiming(140, { duration: 260 }),
          withRepeat(withSequence(withTiming(118, { duration: 260 }), withTiming(158, { duration: 260 })), -1, true)
        );
        loop(rot, [
          [-3, 520],
          [3, 520],
        ]);
        T(lookX, -0.2);
        T(lookY, 0.1);
        break;
      case 'eyesCovered':
        T(aL, -168, 320, Easing.out(Easing.back(1.4)));
        T(aR, -168, 320, Easing.out(Easing.back(1.4)));
        loop(rot, [
          [-2, 600],
          [2, 600],
        ]);
        T(mouthWide, 0.8);
        break;
      case 'loading':
        aR.value = withRepeat(withTiming(rest + 360, { duration: 1100, easing: Easing.inOut(Easing.sin) }), -1);
        T(lookX, 0.5);
        T(lookY, -0.8);
        loop(y, [
          [-6, 550],
          [0, 550],
        ]);
        break;
      case 'talking':
        loop(mouthOpen, [
          [0.3, 110],
          [1, 130],
          [0.45, 100],
          [0.95, 140],
          [0.25, 120],
          [1, 110],
        ]);
        loop(rot, [
          [-3, 400],
          [3, 400],
        ]);
        loop(aR, [
          [rest + 30, 500],
          [rest, 500],
        ]);
        loop(aL, [
          [rest, 600],
          [rest + 20, 600],
        ]);
        T(lookX, 0);
        T(lookY, 0.15);
        break;
      case 'listening':
        T(rot, 9, 400);
        T(aR, 165, 400);
        T(lookX, -0.7);
        T(lookY, -0.2);
        loop(sy, [
          [1.02, 800],
          [1, 800],
        ]);
        T(mouthWide, 0.75);
        T(mouthOpen, 0.5);
        break;
      case 'thinking':
        T(aR, -128, 400);
        loop(rot, [
          [-4, 900],
          [4, 900],
        ]);
        T(lookX, 0.8);
        T(lookY, -0.9);
        T(mouthWide, 0.7);
        T(mouthOpen, 0.35);
        showFx('thought');
        break;
      case 'easyOnset':
        // Breathe in (puff up), then let a gentle stream out with a soft "ahh".
        sx.value = withRepeat(
          withSequence(
            withTiming(1.06, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
            withTiming(0.98, { duration: 1600, easing: Easing.inOut(Easing.sin) })
          ),
          -1
        );
        sy.value = withRepeat(
          withSequence(
            withTiming(1.05, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
            withTiming(0.99, { duration: 1600, easing: Easing.inOut(Easing.sin) })
          ),
          -1
        );
        mouthOpen.value = withRepeat(
          withSequence(
            withTiming(0.2, { duration: 1200 }),
            withTiming(0.8, { duration: 1600, easing: Easing.out(Easing.quad) })
          ),
          -1
        );
        loop(aL, [
          [rest + 22, 1200],
          [rest, 1600],
        ]);
        loop(aR, [
          [rest + 22, 1200],
          [rest, 1600],
        ]);
        T(eyeOpen, 0.55);
        showFx('breath');
        break;
      case 'slowSpeech':
        loop(y, [
          [5, 1100],
          [0, 1100],
        ]);
        loop(rot, [
          [-2, 1100],
          [2, 1100],
        ]);
        loop(mouthOpen, [
          [0.25, 900],
          [1, 900],
        ]);
        loop(aR, [
          [rest + 40, 1100],
          [rest + 10, 1100],
        ]);
        T(eyeOpen, 0.7);
        break;
      case 'stretchySpeech':
        sy.value = withRepeat(
          withSequence(
            withTiming(1.13, { duration: 900, easing: Easing.out(Easing.quad) }),
            withDelay(400, withTiming(1, { duration: 500 }))
          ),
          -1
        );
        sx.value = withRepeat(
          withSequence(withTiming(0.93, { duration: 900 }), withDelay(400, withTiming(1, { duration: 500 }))),
          -1
        );
        aL.value = withRepeat(
          withSequence(withTiming(100, { duration: 900 }), withDelay(400, withTiming(rest, { duration: 500 }))),
          -1
        );
        aR.value = withRepeat(
          withSequence(withTiming(100, { duration: 900 }), withDelay(400, withTiming(rest, { duration: 500 }))),
          -1
        );
        mouthWide.value = withRepeat(
          withSequence(withTiming(0.65, { duration: 900 }), withDelay(400, withTiming(1, { duration: 500 }))),
          -1
        );
        mouthOpen.value = withRepeat(
          withSequence(withTiming(1.25, { duration: 900 }), withDelay(400, withTiming(1, { duration: 500 }))),
          -1
        );
        break;
      case 'lightContact':
        loop(aL, [
          [-42, 700],
          [-58, 900],
        ]);
        loop(aR, [
          [-42, 700],
          [-58, 900],
        ]);
        T(lookX, 0);
        T(lookY, 0.9);
        T(mouthOpen, 0.5);
        break;
      case 'clap': {
        const beat = (to: number) => withTiming(to, { duration: 150, easing: Easing.inOut(Easing.quad) });
        aL.value = withRepeat(withSequence(beat(-30), beat(-60)), -1);
        aR.value = withRepeat(withSequence(beat(-30), beat(-60)), -1);
        loop(y, [
          [-6, 150],
          [0, 150],
        ]);
        T(happy, 1);
        break;
      }
      case 'cancellation':
        // A bumpy word: shake it off, pause, then say it again the smooth way (a happy nod).
        rot.value = withRepeat(
          withSequence(
            withTiming(-7, { duration: 110 }),
            withTiming(7, { duration: 110 }),
            withTiming(-6, { duration: 110 }),
            withTiming(0, { duration: 110 }),
            withDelay(500, withTiming(0, { duration: 10 }))
          ),
          -1
        );
        y.value = withRepeat(
          withSequence(
            withDelay(950, withTiming(6, { duration: 250 })),
            withTiming(0, { duration: 250 }),
            withDelay(400, withTiming(0, { duration: 10 }))
          ),
          -1
        );
        happy.value = withRepeat(
          withSequence(
            withDelay(950, withTiming(1, { duration: 150 })),
            withDelay(600, withTiming(0, { duration: 150 }))
          ),
          -1
        );
        T(lookY, 0.4);
        break;
      case 'cheer':
        aL.value = withRepeat(withSequence(withTiming(150, { duration: 220 }), withTiming(125, { duration: 220 })), -1);
        aR.value = withRepeat(withSequence(withTiming(125, { duration: 220 }), withTiming(150, { duration: 220 })), -1);
        y.value = withRepeat(
          withSequence(
            withTiming(-18, { duration: 220, easing: Easing.out(Easing.quad) }),
            withTiming(0, { duration: 220, easing: Easing.in(Easing.quad) })
          ),
          -1
        );
        T(happy, 1);
        T(mouthOpen, 1.15);
        break;
      case 'celebrate':
        T(happy, 1);
        T(aL, 150, 200);
        T(aR, 150, 200);
        y.value = withSequence(
          withTiming(10, { duration: 120 }),
          withTiming(-70, { duration: 300, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) }),
          withSpring(0, { damping: 6 })
        );
        turn.value = withDelay(120, withTiming(360, { duration: 600, easing: Easing.inOut(Easing.cubic) }));
        sy.value = withSequence(
          withTiming(0.88, { duration: 120 }),
          withTiming(1.06, { duration: 300 }),
          withTiming(0.92, { duration: 300 }),
          withSpring(1, { damping: 6 })
        );
        showFx('sparkles');
        break;
      case 'encourage':
        aR.value = withRepeat(
          withSequence(
            withTiming(118, { duration: 200, easing: Easing.out(Easing.quad) }),
            withTiming(150, { duration: 260 })
          ),
          -1
        );
        loop(y, [
          [4, 230],
          [0, 230],
        ]);
        T(happy, 1);
        showFx('sparkles');
        break;
      case 'proud':
        T(sx, 1.06, 400);
        T(sy, 1.06, 400);
        T(y, -6, 400);
        T(aL, 12);
        T(aR, 12);
        T(happy, 1);
        loop(rot, [
          [-2, 900],
          [2, 900],
        ]);
        showFx('sparkles');
        break;
      case 'surprised':
        y.value = withSequence(
          withTiming(-26, { duration: 140, easing: Easing.out(Easing.quad) }),
          withSpring(0, { damping: 7 })
        );
        sy.value = withSequence(withTiming(1.1, { duration: 140 }), withSpring(1, { damping: 6 }));
        T(eyeSize, 1.3, 140);
        T(lookX, 0);
        T(lookY, 0);
        T(mouthWide, 0.55, 140);
        T(mouthOpen, 1.3, 140);
        T(aL, 70, 160);
        T(aR, 70, 160);
        showFx('sweat');
        break;
      case 'shrug':
        aL.value = withRepeat(
          withSequence(withTiming(98, { duration: 300 }), withDelay(500, withTiming(rest + 10, { duration: 300 }))),
          -1
        );
        aR.value = withRepeat(
          withSequence(withTiming(98, { duration: 300 }), withDelay(500, withTiming(rest + 10, { duration: 300 }))),
          -1
        );
        y.value = withRepeat(
          withSequence(withTiming(-8, { duration: 300 }), withDelay(500, withTiming(0, { duration: 300 }))),
          -1
        );
        T(rot, -7);
        T(lookX, -0.6);
        T(lookY, -0.7);
        T(mouthOpen, 0.25);
        T(mouthWide, 0.85);
        break;
      case 'lookAt':
        if (look) {
          T(lookX, look.x, 300);
          T(lookY, look.y, 300);
          T(rot, look.x * 6, 400);
        } else {
          loop(lookX, [
            [-1, 500],
            [-1, 600],
            [1, 500],
            [1, 600],
          ]);
          loop(rot, [
            [-6, 500],
            [-6, 600],
            [6, 500],
            [6, 600],
          ]);
          T(lookY, 0);
        }
        break;
      case 'peekIn':
        y.value = SQUARE * 0.55;
        y.value = withSequence(
          withTiming(SQUARE * 0.3, { duration: 450, easing: Easing.out(Easing.quad) }),
          withDelay(500, withSpring(0, { damping: 9 }))
        );
        lookX.value = withSequence(
          withTiming(-0.8, { duration: 300 }),
          withDelay(300, withTiming(0.8, { duration: 300 })),
          withDelay(300, withTiming(0.2, { duration: 300 }))
        );
        T(aR, 130, 900);
        break;
      case 'waddleIn':
        x.value = -SQUARE;
        x.value = withTiming(0, { duration: 1500, easing: Easing.out(Easing.quad) });
        rot.value = withSequence(
          withRepeat(withSequence(withTiming(-8, { duration: 160 }), withTiming(8, { duration: 160 })), 4, true),
          withTiming(0, { duration: 200 })
        );
        y.value = withRepeat(
          withSequence(withTiming(-6, { duration: 160 }), withTiming(0, { duration: 160 })),
          4,
          true
        );
        T(lookX, 0.8);
        aR.value = withDelay(
          1500,
          withSequence(
            withTiming(140, { duration: 250 }),
            withTiming(118, { duration: 250 }),
            withTiming(150, { duration: 250 }),
            withTiming(rest, { duration: 300 })
          )
        );
        break;
      case 'slideOut':
        T(rot, 14, 200);
        x.value = withDelay(150, withTiming(SQUARE * 1.3, { duration: 650, easing: Easing.in(Easing.cubic) }));
        alpha.value = withDelay(450, withTiming(0, { duration: 350 }));
        T(aL, 80);
        T(aR, 80);
        T(lookX, 1);
        T(happy, 1);
        break;
      case 'jump':
        sy.value = withSequence(
          withTiming(0.86, { duration: 140 }),
          withTiming(1.08, { duration: 220 }),
          withTiming(0.94, { duration: 260 }),
          withSpring(1, { damping: 6 })
        );
        y.value = withSequence(
          withTiming(8, { duration: 140 }),
          withTiming(-64, { duration: 260, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 260, easing: Easing.in(Easing.quad) })
        );
        aL.value = withSequence(
          withTiming(rest - 10, { duration: 140 }),
          withTiming(135, { duration: 220 }),
          withTiming(rest, { duration: 400 })
        );
        aR.value = withSequence(
          withTiming(rest - 10, { duration: 140 }),
          withTiming(135, { duration: 220 }),
          withTiming(rest, { duration: 400 })
        );
        T(happy, 1);
        break;
      case 'dance':
        x.value = withRepeat(
          withSequence(withTiming(-12, { duration: 330 }), withTiming(12, { duration: 330 })),
          -1,
          true
        );
        rot.value = withRepeat(
          withSequence(withTiming(-9, { duration: 330 }), withTiming(9, { duration: 330 })),
          -1,
          true
        );
        y.value = withRepeat(withSequence(withTiming(-14, { duration: 165 }), withTiming(0, { duration: 165 })), -1);
        aL.value = withRepeat(
          withSequence(withTiming(140, { duration: 330 }), withTiming(rest, { duration: 330 })),
          -1
        );
        aR.value = withRepeat(
          withSequence(withTiming(rest, { duration: 330 }), withTiming(140, { duration: 330 })),
          -1
        );
        turn.value = withRepeat(
          withSequence(withDelay(1980, withTiming(360, { duration: 520 })), withTiming(0, { duration: 0 })),
          -1
        );
        T(happy, 1);
        showFx('notes');
        break;
      case 'sleepy':
        T(eyeOpen, 0.12, 500);
        loop(rot, [
          [6, 1600],
          [3, 1600],
        ]);
        loop(sy, [
          [1.03, 1600],
          [0.99, 1600],
        ]);
        T(aL, rest - 6);
        T(aR, rest - 6);
        T(mouthOpen, 0.25);
        T(mouthWide, 0.7);
        showFx('zzz');
        break;
    }
    if (ONE_SHOT.has(current) && current !== 'slideOut') {
      // One-shots fall back to a gentle idle after a beat (unless a routine moves on first).
      const t = setTimeout(() => setCurrent((c) => (c === current ? 'idle' : c)), 1800);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, still, look?.x, look?.y]);

  // ── styles ────────────────────────────────────────────────────────────
  const canvas = { width: size, height: size };
  const k = size / SQUARE;
  const pivot = (p: { x: number; y: number }) => ({
    transformOrigin: [p.x * size, p.y * size, 0] as [number, number, number],
  });
  const center = frac(ART_W / 2, ART_H - 20);
  const eyeLine = frac((art.eyes.l.x + art.eyes.r.x) / 2, art.eyes.l.y);
  const mouthTop = frac(art.mouthTop.x, art.mouthTop.y);
  const lShoulder = frac(art.shoulder.x, art.shoulder.y);
  const rShoulder = frac(MIRROR_X - art.shoulder.x, art.shoulder.y);

  const rootStyle = useAnimatedStyle(() => ({
    opacity: alpha.value,
    transform: [
      { translateX: x.value * k },
      { translateY: (y.value - 3 * breathe.value + (bob ? bob.value : 0)) * k },
      { perspective: 900 },
      { rotateY: `${turn.value}deg` },
      { rotate: `${rot.value}deg` },
      { scaleX: sx.value },
      { scaleY: sy.value * (1 + 0.012 * breathe.value) },
    ],
  }));
  const leftArm = useAnimatedStyle(() => ({ transform: [{ rotate: `${aL.value}deg` }] }));
  const rightArm = useAnimatedStyle(() => ({ transform: [{ rotate: `${-aR.value}deg` }] }));
  const eyesStyle = useAnimatedStyle(() => ({
    opacity: 1 - happy.value,
    transform: [
      { translateX: lookX.value * 9 * k },
      { translateY: lookY.value * 7 * k },
      { scale: eyeSize.value },
      { scaleY: Math.max(0.06, eyeOpen.value * blinkV.value) },
    ],
  }));
  const happyStyle = useAnimatedStyle(() => ({ opacity: happy.value }));
  const extJaw = jaw;
  const mouthStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: mouthWide.value }, { scaleY: mouthOpen.value * (extJaw ? extJaw.value : 1) }],
  }));

  const armSvg = (mirror: boolean) => (
    <Svg {...canvas} viewBox={VIEWBOX}>
      <G
        transform={`translate(${mirror ? MIRROR_X - art.shoulder.x : art.shoulder.x} ${art.shoulder.y})${mirror ? ' scale(-1 1)' : ''}`}>
        <Shapes shapes={art.arm} />
        <Shapes shapes={clothes.arm} />
      </G>
    </Svg>
  );
  const arms = (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, pivot(lShoulder), leftArm]} pointerEvents="none">
        {armSvg(false)}
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, pivot(rShoulder), rightArm]} pointerEvents="none">
        {armSvg(true)}
      </Animated.View>
    </>
  );

  const e = art.eyes;
  const g = art.glasses;

  return (
    <View style={canvas} accessibilityRole="image" accessibilityLabel={art.name} pointerEvents="none">
      <Animated.View style={[canvas, pivot(center), rootStyle]}>
        {clothes.behind.length ? (
          <Svg {...canvas} viewBox={VIEWBOX} style={StyleSheet.absoluteFill}>
            <Shapes shapes={clothes.behind} />
          </Svg>
        ) : null}
        {armsFront ? null : arms}
        <Svg {...canvas} viewBox={VIEWBOX} style={StyleSheet.absoluteFill}>
          <Shapes shapes={art.body} />
          <Shapes shapes={clothes.body} />
          {clothes.clip ? (
            <>
              <Defs>
                <ClipPath id={clipId}>
                  <Path d={clothes.clip} />
                </ClipPath>
              </Defs>
              <G clipPath={`url(#${clipId})`}>
                <Shapes shapes={clothes.pattern} />
              </G>
            </>
          ) : null}
          <Shapes shapes={clothes.over} />
          {clothes.texts.map((t, i) => (
            <SvgText
              key={i}
              x={t.x}
              y={t.y}
              textAnchor="middle"
              fontFamily={t.font === 'fun' ? 'LuckiestGuy_400Regular' : 'Fredoka_700Bold'}
              fontSize={t.size}
              fill={t.color}
              stroke={t.stroke}
              strokeWidth={t.stroke ? 5 : 0}>
              {t.text}
            </SvgText>
          ))}
          {clothes.glyph ? (
            <G
              transform={`translate(${clothes.glyph.x - 12 * clothes.glyph.scale} ${clothes.glyph.y - 12 * clothes.glyph.scale}) scale(${clothes.glyph.scale})`}
              fill="none"
              stroke={clothes.glyph.color}
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round">
              {GLYPHS[clothes.glyph.key].map((d) => (
                <Path key={d} d={d} />
              ))}
            </G>
          ) : null}
          {art.bodyEllipses.map((el, i) => (
            <Ellipse key={i} cx={el.cx} cy={el.cy} rx={el.rx} ry={el.ry} fill={el.fill} />
          ))}
        </Svg>
        <Animated.View style={[StyleSheet.absoluteFill, pivot(eyeLine), eyesStyle]}>
          <Svg {...canvas} viewBox={VIEWBOX}>
            {[e.l, e.r].map((p, i) => (
              <G key={i}>
                <Ellipse cx={p.x} cy={p.y} rx={e.rx} ry={e.ry} fill={e.color} />
                <Circle cx={p.x - 6} cy={p.y - 8} r={6.5} fill="#FFFFFF" />
                <Circle cx={p.x + 6} cy={p.y + 8} r={2.5} fill="#FFFFFF" />
              </G>
            ))}
          </Svg>
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, happyStyle]}>
          <Svg {...canvas} viewBox={VIEWBOX}>
            {[e.l, e.r].map((p, i) => (
              <Path
                key={i}
                d={`M${p.x - 16} ${p.y + 4} Q${p.x} ${p.y - 16} ${p.x + 16} ${p.y + 4}`}
                stroke={e.color}
                strokeWidth={7}
                fill="none"
                strokeLinecap="round"
              />
            ))}
          </Svg>
        </Animated.View>
        <Svg {...canvas} viewBox={VIEWBOX} style={StyleSheet.absoluteFill}>
          <G fill="none" stroke={g.color} strokeWidth={7} strokeLinecap="round">
            <Circle cx={e.l.x - 1} cy={e.l.y} r={g.r} />
            <Circle cx={e.r.x + 1} cy={e.r.y} r={g.r} />
            <Path d={g.bridge} />
            {g.temples.map((t) => (
              <Path key={t} d={t} />
            ))}
          </G>
          <Path
            d={`M${e.l.x - 31} ${e.l.y - 22} C${e.l.x - 23} ${e.l.y - 32} ${e.l.x - 11} ${e.l.y - 36} ${e.l.x - 1} ${e.l.y - 36}`}
            stroke="#FFFFFF"
            strokeOpacity={0.75}
            strokeWidth={5}
            fill="none"
            strokeLinecap="round"
          />
          <Path
            d={`M${e.r.x - 29} ${e.r.y - 22} C${e.r.x - 21} ${e.r.y - 32} ${e.r.x - 9} ${e.r.y - 36} ${e.r.x + 1} ${e.r.y - 36}`}
            stroke="#FFFFFF"
            strokeOpacity={0.75}
            strokeWidth={5}
            fill="none"
            strokeLinecap="round"
          />
        </Svg>
        <Animated.View style={[StyleSheet.absoluteFill, pivot(mouthTop), mouthStyle]}>
          <Svg {...canvas} viewBox={VIEWBOX}>
            <Shapes shapes={art.mouth} />
          </Svg>
        </Animated.View>
        <Svg {...canvas} viewBox={VIEWBOX} style={StyleSheet.absoluteFill}>
          <Shapes shapes={art.face} />
          <Shapes shapes={clothes.hat} />
        </Svg>
        {armsFront ? arms : null}
      </Animated.View>
      {fx ? <Effect fx={fx} t={fxV} size={size} mouth={mouthTop} head={frac(ART_W * 0.78, 30)} /> : null}
    </View>
  );
}

function Shapes({ shapes }: { shapes: Shape[] }) {
  return (
    <>
      {shapes.map((s, i) => (
        <Path key={i} d={s.d} fill={s.fill} fillOpacity={s.opacity ?? 1} />
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Effects                                                              */
/* ------------------------------------------------------------------ */

function Effect({
  fx,
  t,
  size,
  mouth,
  head,
}: {
  fx: Exclude<FX, null>;
  t: SharedValue<number>;
  size: number;
  mouth: { x: number; y: number };
  head: { x: number; y: number };
}) {
  const items = useMemo(() => {
    switch (fx) {
      case 'zzz':
        return [0, 1, 2].map((i) => ({
          key: i,
          char: 'z',
          delay: i / 3,
          x: head.x,
          y: head.y,
          dx: 0.12,
          dy: -0.22,
          sz: 0.07 + i * 0.02,
          color: '#7C78A0',
        }));
      case 'notes':
        return [0, 1, 2, 3].map((i) => ({
          key: i,
          char: i % 2 ? '♪' : '♫',
          delay: i / 4,
          x: i % 2 ? 0.12 : 0.85,
          y: 0.3,
          dx: i % 2 ? -0.08 : 0.08,
          dy: -0.25,
          sz: 0.09,
          color: ['#EC4899', '#7C5CF5', '#14B8A6', '#F59E0B'][i],
        }));
      case 'sparkles':
        return [0, 1, 2, 3, 4].map((i) => ({
          key: i,
          char: '✦',
          delay: i / 5,
          x: [0.12, 0.88, 0.2, 0.8, 0.5][i],
          y: [0.25, 0.3, 0.6, 0.65, 0.05][i],
          dx: 0,
          dy: -0.05,
          sz: 0.06 + (i % 2) * 0.03,
          color: ['#FFC21A', '#F59E0B', '#FFD93D', '#FFC21A', '#F59E0B'][i],
        }));
      case 'sweat':
        return [{ key: 0, char: '💧', delay: 0, x: 0.84, y: 0.14, dx: 0.02, dy: 0.08, sz: 0.06, color: '#60A5FA' }];
      case 'breath':
        return [0, 1, 2].map((i) => ({
          key: i,
          char: '●',
          delay: i / 3,
          x: mouth.x + 0.05,
          y: mouth.y + 0.03,
          dx: 0.3,
          dy: -0.04,
          sz: 0.035 + i * 0.012,
          color: 'rgba(147,197,253,0.9)',
        }));
      case 'thought':
        return [
          { key: 0, char: '●', delay: 0, x: 0.78, y: 0.2, dx: 0, dy: -0.01, sz: 0.03, color: '#C4B5FD' },
          { key: 1, char: '●', delay: 0.15, x: 0.84, y: 0.12, dx: 0, dy: -0.01, sz: 0.045, color: '#C4B5FD' },
          { key: 2, char: '…', delay: 0.3, x: 0.9, y: 0.0, dx: 0, dy: -0.01, sz: 0.12, color: '#7C5CF5' },
        ];
    }
  }, [fx, mouth.x, mouth.y, head.x, head.y]);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {items.map((it) => (
        <Particle
          key={it.key}
          t={t}
          char={it.char}
          delay={it.delay}
          x={it.x}
          y={it.y}
          dx={it.dx}
          dy={it.dy}
          sz={it.sz}
          color={it.color}
          size={size}
          loop={fx !== 'thought'}
        />
      ))}
    </View>
  );
}

function Particle({
  t,
  char,
  delay,
  x,
  y,
  dx,
  dy,
  sz,
  color,
  size,
  loop,
}: {
  t: SharedValue<number>;
  char: string;
  delay: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  sz: number;
  color: string;
  size: number;
  loop: boolean;
}) {
  const style = useAnimatedStyle(() => {
    const p = loop ? (t.value + 1 - delay) % 1 : Math.min(1, t.value * 3);
    return {
      opacity: loop ? Math.sin(p * Math.PI) : 1 - 0.2 * Math.sin(t.value * Math.PI * 2),
      transform: [
        { translateX: (x + dx * p) * size },
        { translateY: (y + dy * p) * size },
        { scale: loop ? 0.7 + 0.5 * p : 1 },
      ],
    };
  });
  return (
    <Animated.View style={[styles.particle, style]}>
      <Text style={{ fontSize: sz * size, color, fontFamily: 'LuckiestGuy_400Regular' }}>{char}</Text>
    </Animated.View>
  );
}

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const styles = StyleSheet.create({
  particle: { position: 'absolute', left: 0, top: 0 },
});
