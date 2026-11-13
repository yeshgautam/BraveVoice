// Butterfly Garden: a hungry caterpillar munches a leaf with each word, curls into a glowing
// chrysalis that wiggles as more words charge it, then bursts into a pastel butterfly. The last
// words power its flight from flower to flower — landing on the final bloom wins the badge.

import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import {
  GameStage,
  MicButton,
  PermissionNote,
  pick,
  useAreaSize,
  useFinMood,
  useSayWord,
  useStrategyCoach,
} from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const MUNCH = 3; // words to eat the leaf
const CHARGE = 3; // words to wake the chrysalis
const FLY = 3; // flights from flower to flower
const TOTAL = MUNCH + CHARGE + FLY;

const ART = {
  bgLandscape: require('@/assets/images/games/butterfly/bg-landscape.jpg'),
  bgPortrait: require('@/assets/images/games/butterfly/bg-portrait.jpg'),
  caterpillar: require('@/assets/images/games/butterfly/caterpillar.png'),
  chrysalis: require('@/assets/images/games/butterfly/chrysalis.png'),
  flowers: require('@/assets/images/games/butterfly/flowers.png'),
  butterflies: {
    coral: require('@/assets/images/games/butterfly/butterfly-coral.png'),
    blue: require('@/assets/images/games/butterfly/butterfly-blue.png'),
    lavender: require('@/assets/images/games/butterfly/butterfly-lavender.png'),
  },
} as const;

type Wings = keyof typeof ART.butterflies;

export default function ButterflyGarden({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const coach = useStrategyCoach();
  const fin = useFinMood('A hungry caterpillar! Say the word to feed her!');
  const [words, setWords] = useState(() => pickWords(TOTAL));
  const [step, setStep] = useState(0);
  const [wings, setWings] = useState<Wings>(() => pick(['coral', 'blue', 'lavender'] as Wings[]));
  const [won, setWon] = useState(false);

  const squash = useSharedValue(1); // caterpillar munch bounce
  const bites = useSharedValue(0); // 0..MUNCH, shrinks the leaf
  const curl = useSharedValue(0); // caterpillar -> chrysalis crossfade
  const wobble = useSharedValue(0); // chrysalis wiggle
  const glow = useSharedValue(0); // chrysalis inner light, grows per word
  const burst = useSharedValue(0); // chrysalis pop -> butterfly reveal
  const flap = useSharedValue(0); // butterfly wing beat (scaleX)
  const bob = useSharedValue(0); // idle hover
  const tx = useSharedValue(0); // butterfly flight position
  const ty = useSharedValue(0);

  const w = area.width;
  const h = area.height;
  const landscape = area.fullWidth > area.fullHeight;
  const size = Math.min(w, h);
  const sprite = Math.min(size * 0.46, 420);
  const stageCx = w / 2;
  const stageCy = h * 0.46;
  // Three blooms along the bottom the butterfly visits, then the sky finish.
  const perches = [
    { x: w * 0.16, y: h * 0.78 },
    { x: w * 0.82, y: h * 0.72 },
    { x: w * 0.5, y: h * 0.82 },
  ];

  const phase = step < MUNCH ? 'munch' : step < MUNCH + CHARGE ? 'cocoon' : 'flight';
  const flown = Math.max(0, step - MUNCH - CHARGE);

  useEffect(() => {
    // Wings beat the whole time the butterfly is out; faster while a flight is playing.
    flap.value = withRepeat(withTiming(1, { duration: 260, easing: Easing.inOut(Easing.sin) }), -1, true);
    bob.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [flap, bob]);

  const reset = useCallback(() => {
    setWords(pickWords(TOTAL));
    setStep(0);
    setWings(pick(['coral', 'blue', 'lavender'] as Wings[]));
    setWon(false);
    squash.value = 1;
    bites.value = 0;
    curl.value = 0;
    glow.value = 0;
    burst.value = 0;
    tx.value = 0;
    ty.value = 0;
    fin.say('A new caterpillar! What will she become?', 'surprised');
  }, [fin, squash, bites, curl, glow, burst, tx, ty]);

  const munchOnce = (n: number) => {
    squash.value = withSequence(withTiming(0.86, { duration: 110 }), withSpring(1, { damping: 5 }));
    bites.value = withTiming(n, { duration: 260 });
    if (n >= MUNCH) {
      fin.say('So full! Time for a cozy cocoon…', 'cheer');
      curl.value = withDelay(500, withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }));
    } else {
      fin.cheer(n === 1 ? 'Munch munch!' : 'She loves it!');
    }
  };

  const chargeOnce = (k: number) => {
    wobble.value = withSequence(
      withTiming(-7, { duration: 80 }),
      withTiming(7, { duration: 100 }),
      withTiming(-5, { duration: 100 }),
      withSpring(0, { damping: 5 })
    );
    glow.value = withTiming(k / CHARGE, { duration: 350 });
    if (k >= CHARGE) {
      fin.say('It is glowing! Here she comes!', 'surprised');
      setTimeout(() => {
        burst.value = withSpring(1, { damping: 9, stiffness: 110 });
        fin.cheer('A beautiful butterfly!');
      }, 550);
    } else {
      fin.cheer('It wiggled!');
    }
  };

  const flyOnce = (f: number) => {
    const from = f === 1 ? { x: stageCx, y: stageCy } : perches[f - 2];
    const to = perches[f - 1];
    const liftY = Math.min(from.y, to.y) - h * 0.3;
    tx.value = withTiming(to.x - stageCx, { duration: 950, easing: Easing.inOut(Easing.quad) });
    ty.value = withSequence(
      withTiming(liftY - stageCy, { duration: 450, easing: Easing.out(Easing.quad) }),
      withTiming(to.y - stageCy, { duration: 500, easing: Easing.in(Easing.quad) })
    );
    if (f >= FLY) {
      setTimeout(() => {
        fin.cheer('She found her garden home!');
        tx.value = withTiming(0, { duration: 900, easing: Easing.inOut(Easing.quad) });
        ty.value = withTiming(h * 0.2 - stageCy, { duration: 900, easing: Easing.inOut(Easing.quad) });
      }, 900);
      setTimeout(() => setWon(true), 2100);
    } else {
      fin.cheer(f === 1 ? 'Wheee! To the tulips!' : 'Flying so far!');
    }
  };

  const onResult = (said: boolean) => {
    const a = voice.lastAttempt();
    if (!said) {
      // Nothing heard. If the engine caught a bumpy start (repetition / prolongation / block),
      // Fin models the active strategy instead of a generic retry — an invitation, not a correction.
      if (a.hints.length) fin.set(coach.action, `${coach.icon} ${coach.cue}`, 2800);
      else fin.retry();
      return;
    }
    const n = step + 1;
    setStep(n);
    // A smooth easy start makes the magic bigger — never required, only extra sparkle.
    if (a.smoothStart) glow.value = withSequence(withTiming(Math.min(1, glow.value + 0.2), { duration: 200 }), withTiming(glow.value, { duration: 400 }));
    if (n <= MUNCH) munchOnce(n);
    else if (n <= MUNCH + CHARGE) chargeOnce(n - MUNCH);
    else flyOnce(n - MUNCH - CHARGE);
  };

  const caterpillarStyle = useAnimatedStyle(() => ({
    opacity: 1 - curl.value,
    transform: [
      { scaleY: squash.value },
      { scaleX: 2 - squash.value },
      { scale: 1 - curl.value * 0.3 },
      { rotate: `${curl.value * 40}deg` },
    ],
  }));
  const leafStyle = useAnimatedStyle(() => {
    const left = 1 - bites.value / MUNCH;
    return { opacity: left * (1 - curl.value), transform: [{ scale: 0.45 + 0.55 * left }] };
  });
  const chrysalisStyle = useAnimatedStyle(() => ({
    opacity: curl.value * (1 - burst.value),
    transform: [{ rotate: `${wobble.value}deg` }, { scale: (0.7 + 0.3 * curl.value) * (1 + burst.value * 0.25) }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: curl.value * (1 - burst.value) * (0.25 + glow.value * 0.75),
    transform: [{ scale: 1 + glow.value * 0.5 + burst.value } ],
  }));
  const butterflyStyle = useAnimatedStyle(() => ({
    opacity: burst.value,
    transform: [
      { translateX: tx.value },
      { translateY: ty.value + (bob.value - 0.5) * 14 },
      { scale: 0.3 + 0.7 * burst.value },
      { scaleX: 0.78 + flap.value * 0.22 },
      { rotate: `${(flap.value - 0.5) * 6}deg` },
    ],
  }));

  const progressLabel =
    phase === 'munch' ? `Munch ${step} / ${MUNCH}` : phase === 'cocoon' ? `Wiggle ${step - MUNCH} / ${CHARGE}` : `Fly ${flown} / ${FLY}`;

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={progressLabel}
      scene={
        <Image
          source={landscape ? ART.bgLandscape : ART.bgPortrait}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={300}
        />
      }
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={step < TOTAL ? words[step] : null}
            enabled={step < TOTAL}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint="She is home!"
          />
        )
      }>
      <View style={{ width: w, height: h }} pointerEvents="none">
        {/* flower perches the butterfly visits */}
        {perches.map((p, i) => (
          <Image
            key={i}
            source={ART.flowers}
            style={{
              position: 'absolute',
              left: p.x - sprite * 0.26,
              top: p.y - sprite * 0.3,
              width: sprite * 0.52,
              height: sprite * 0.52,
              opacity: phase === 'flight' || won ? 1 : 0,
            }}
            contentFit="contain"
          />
        ))}

        {/* center stage: leaf + caterpillar -> chrysalis -> butterfly */}
        <View
          style={{
            position: 'absolute',
            left: stageCx - sprite / 2,
            top: stageCy - sprite / 2,
            width: sprite,
            height: sprite,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          {/* leaf being eaten (drawn to match the pastel art) */}
          <Animated.View style={[styles.layer, { alignItems: 'flex-end', justifyContent: 'flex-end' }, leafStyle]}>
            <Svg width={sprite * 0.5} height={sprite * 0.42} viewBox="0 0 200 168">
              <Ellipse cx={104} cy={150} rx={62} ry={10} fill="#000" opacity={0.08} />
              <Path
                d="M100 150 C30 150 8 92 20 38 C78 20 168 34 180 96 C186 128 150 150 100 150 Z"
                fill="#9FE6B8"
              />
              <Path d="M34 50 C86 64 142 92 168 118" stroke="#6FCF97" strokeWidth={7} strokeLinecap="round" fill="none" />
              <Circle cx={58} cy={96} r={7} fill="#C8F4D8" />
              <Circle cx={120} cy={70} r={6} fill="#C8F4D8" />
            </Svg>
          </Animated.View>

          <Animated.View style={[styles.layer, caterpillarStyle]}>
            <Image source={ART.caterpillar} style={{ width: sprite * 0.74, height: sprite * 0.74 }} contentFit="contain" />
          </Animated.View>

          {/* chrysalis glow halo */}
          <Animated.View style={[styles.layer, glowStyle]}>
            <View
              style={{
                width: sprite * 0.6,
                height: sprite * 0.6,
                borderRadius: sprite * 0.3,
                backgroundColor: '#FFF6C9',
              }}
            />
          </Animated.View>

          <Animated.View style={[styles.layer, chrysalisStyle]}>
            <Image source={ART.chrysalis} style={{ width: sprite * 0.66, height: sprite * 0.66 }} contentFit="contain" />
          </Animated.View>

          <Animated.View style={[styles.layer, butterflyStyle]}>
            <Image
              source={ART.butterflies[wings]}
              style={{ width: sprite * 0.92, height: sprite * 0.92 }}
              contentFit="contain"
            />
          </Animated.View>
        </View>
      </View>
    </GameStage>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});
