// Snowboard Summit: Fin snowboards down a big mountain run that stops at every gate. Say the word on
// the gate's banner and Fin rides off the kicker and lands a trick (points!). An easy, smooth start
// earns a bonus double flip and extra points. Clear all 8 gates and glide through the FINISH arch.
//
// The run is side-on: the camera follows Fin, so the whole mountain (snow face, gates, kickers,
// trees) slides up-left past him while he stays put on screen.

import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeOut,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';

import { T } from '@/components/app/ui';
import { Character, CharacterAction } from '@/components/characters/character';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const GATES = 8;
const SLOPE = 0.3; // how far the mountain drops per point across
const ANGLE = (Math.atan(SLOPE) * 180) / Math.PI;
const TRICK_POINTS = 100;
const BONUS_POINTS = 50;
const TRICKS = [
  'Spin 360!',
  'Tail grab!',
  'Method air!',
  'Nose grab!',
  'Big air!',
  'Indy grab!',
  'Shifty!',
  'Stalefish!',
];
const BANNERS = ['#F97316', '#0EA5E9', '#A855F7', '#22C55E'];

// Ride timing: speed up to the kicker, then fly + land and carve to the next gate.
const TO_KICKER_MS = 750;
const AIR_MS = 1050;
const CARVE_MS = 1500;

type Pop = { id: number; text: string; sub?: string };

export default function SnowboardSummit({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the word on the gate to land a trick!');
  const [words, setWords] = useState(() => pickWords(GATES));
  const [gate, setGate] = useState(0);
  const [riding, setRiding] = useState(false);
  const [score, setScore] = useState(0);
  const [pop, setPop] = useState<Pop | null>(null);
  const [landings, setLandings] = useState(0);
  const [rider, setRider] = useState<CharacterAction>('idle');
  const [won, setWon] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  // Geometry, all in screen points. Fin rides at (fx, fy); something `d` points further down the
  // run sits at (fx + d, fy + d * SLOPE) before the camera moves.
  const w = area.width;
  const h = area.height;
  const fx = area.x + w * 0.2;
  const fy = area.y + h * 0.6;
  const SP = w * 0.95; // distance between gates
  const GATE_AT = w * 0.3; // gate, relative to where Fin waits for it
  const KICK_AT = w * 0.44; // kicker ramp
  const riderSize = Math.min(w, h) * 0.27;

  const dist = useSharedValue(0); // camera: how far down the run Fin is
  const jump = useSharedValue(0);
  const spin = useSharedValue(0);

  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setWords(pickWords(GATES));
    setGate(0);
    setRiding(false);
    setScore(0);
    setPop(null);
    setRider('idle');
    setWon(false);
    dist.value = withTiming(0, { duration: 600 });
    jump.value = 0;
    spin.value = 0;
    fin.say('Back to the top! Say the word to ride!', 'wave');
  }, [fin, dist, jump, spin]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const { smoothStart } = voice.lastAttempt();
    const i = gate;
    const flips = smoothStart ? 2 : 1;
    const trick = smoothStart ? 'Double flip!' : TRICKS[i % TRICKS.length];
    setRiding(true);
    fin.set('cheer', smoothStart ? 'Smooth start — bonus flip!' : 'Here we go!', 0);

    // Speed down to the kicker, launch, then carve on to the next gate.
    dist.value = withSequence(
      withTiming(i * SP + KICK_AT, { duration: TO_KICKER_MS, easing: Easing.in(Easing.quad) }),
      withTiming((i + 1) * SP, { duration: CARVE_MS, easing: Easing.out(Easing.cubic) })
    );
    jump.value = withDelay(
      TO_KICKER_MS,
      withSequence(
        withTiming(-h * 0.3, { duration: AIR_MS * 0.5, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: AIR_MS * 0.5, easing: Easing.in(Easing.quad) }),
        withSpring(0, { damping: 6, velocity: 400 })
      )
    );
    spin.value = withDelay(
      TO_KICKER_MS + 80,
      withSequence(
        withTiming(-360 * flips, { duration: AIR_MS - 160, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 0 })
      )
    );
    later(() => setRider('jump'), TO_KICKER_MS);

    // Landed!
    later(() => {
      const pts = TRICK_POINTS + (smoothStart ? BONUS_POINTS : 0);
      setScore((s) => s + pts);
      setLandings((n) => n + 1);
      setPop({ id: Date.now(), text: trick, sub: smoothStart ? `+${pts}  ⭐ smooth start bonus` : `+${pts}` });
      later(() => setPop(null), 1700);
      setRider(smoothStart ? 'celebrate' : 'cheer');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const next = i + 1;
      fin.cheer(next >= GATES ? 'Last trick! Ride to the finish!' : next === GATES - 1 ? 'One more gate!' : undefined);
    }, TO_KICKER_MS + AIR_MS);

    // At the next gate (or the finish).
    later(() => {
      const next = i + 1;
      setGate(next);
      setRiding(next >= GATES);
      setRider('idle');
      if (next >= GATES) {
        dist.value = withTiming(GATES * SP + w * 0.6, { duration: 1400, easing: Easing.inOut(Easing.quad) });
        later(() => {
          setRider('celebrate');
          fin.cheer('You conquered Snowboard Summit!');
        }, 1300);
        later(() => setWon(true), 2600);
      }
    }, TO_KICKER_MS + CARVE_MS);
  };

  const riderStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: jump.value }, { rotate: `${ANGLE + spin.value}deg` }],
  }));

  const done = gate >= GATES;
  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      sideFin={false}
      progress={`${gate} / ${GATES} gates`}
      scene={
        <Mountain
          width={area.fullWidth}
          height={area.fullHeight}
          fx={fx}
          fy={fy}
          sp={SP}
          gateAt={GATE_AT}
          kickAt={KICK_AT}
          playW={w}
          playH={h}
          words={words}
          cleared={gate}
          dist={dist}>
          {/* Fin on his board — fixed on screen while the mountain moves */}
          <Animated.View
            style={[
              {
                position: 'absolute',
                left: fx - riderSize / 2,
                top: fy - riderSize,
                width: riderSize,
                height: riderSize,
                transformOrigin: [riderSize / 2, riderSize, 0],
              },
              riderStyle,
            ]}>
            <View style={{ position: 'absolute', left: 0, right: 0, top: -riderSize * 0.04 }}>
              <Character kind="fin" size={riderSize} action={rider} outfit={game.outfit} />
            </View>
            <Svg
              width={riderSize * 1.1}
              height={riderSize * 0.12}
              viewBox="0 0 110 12"
              style={{ position: 'absolute', left: -riderSize * 0.05, bottom: -riderSize * 0.04 }}>
              <Rect x={2} y={2} width={106} height={8} rx={4} fill="#F97316" />
              <Rect x={14} y={4} width={82} height={2.5} rx={1.2} fill="#FDE047" />
              <Rect x={30} y={0} width={10} height={4} rx={1.5} fill="#1F2937" />
              <Rect x={70} y={0} width={10} height={4} rx={1.5} fill="#1F2937" />
            </Svg>
          </Animated.View>
          {landings > 0 ? <SnowSpray key={landings} x={fx} y={fy} size={riderSize} /> : null}
        </Mountain>
      }
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={!done && !riding ? words[gate] : null}
            enabled={!done && !riding}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            showWord={false}
            hint={done ? 'Finish!' : 'Wheee!'}
          />
        )
      }>
      <View style={{ width: w, height: h }} pointerEvents="none">
        <View style={styles.score}>
          <T size={18} weight="heavy" color="#9A3412">
            TRICK POINTS
          </T>
          <T size={40} weight="fun" color="#C2410C">
            {score}
          </T>
        </View>
        {pop ? (
          <Animated.View
            key={pop.id}
            entering={ZoomIn.springify().damping(9)}
            exiting={FadeOut.duration(250)}
            style={[styles.pop, { top: h * 0.08, width: w }]}>
            <TrickPop text={pop.text} sub={pop.sub} />
          </Animated.View>
        ) : null}
      </View>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ */
/* The mountain                                                         */
/* ------------------------------------------------------------------ */

/**
 * The whole run, edge to edge: a sunrise sky with far peaks (slow parallax), and the snow face with
 * its gates, kickers and pines riding on a camera (`dist`). `children` (Fin) float on top, fixed.
 */
function Mountain({
  width: W,
  height: H,
  fx,
  fy,
  sp,
  gateAt,
  kickAt,
  playW,
  playH,
  words,
  cleared,
  dist,
  children,
}: {
  width: number;
  height: number;
  fx: number;
  fy: number;
  sp: number;
  gateAt: number;
  kickAt: number;
  playW: number;
  playH: number;
  words: string[];
  cleared: number;
  dist: SharedValue<number>;
  children: ReactNode;
}) {
  const runLen = GATES * sp + W * 2;
  const rad = Math.atan(SLOPE);
  const at = (d: number) => ({ x: fx + d, y: fy + d * SLOPE });

  const camera = useAnimatedStyle(() => ({
    transform: [{ translateX: -dist.value }, { translateY: -dist.value * SLOPE }],
  }));
  const farPeaks = useAnimatedStyle(() => ({ transform: [{ translateX: -dist.value * 0.05 }] }));

  // Pines scattered down the run: some standing on the skyline behind, some out on the snow face.
  const pines = useMemo(() => {
    const out: { d: number; depth: number; s: number }[] = [];
    for (let k = 0; k < GATES * 5 + 8; k++) {
      const d = -W * 0.4 + k * (sp / 5) + ((k * 53) % 37) * 2;
      const front = k % 3 === 0;
      out.push({ d, depth: front ? playH * (0.22 + ((k * 17) % 10) / 40) : 0, s: front ? 1.3 : 0.7 + (k % 4) * 0.1 });
    }
    return out;
  }, [W, sp, playH]);

  const pole = playH * 0.36;
  const halfGate = playW * 0.12;
  const kickW = playW * 0.12;
  const kickH = playW * 0.045;
  const finishAt = GATES * sp + gateAt;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={['#FDBA74', '#FBCFE8', '#BAE6FD', '#E0F2FE']} style={StyleSheet.absoluteFill} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Circle cx={W * 0.78} cy={H * 0.16} r={Math.min(W, H) * 0.08} fill="#FEF3C7" opacity={0.9} />
        <Circle cx={W * 0.78} cy={H * 0.16} r={Math.min(W, H) * 0.12} fill="#FEF3C7" opacity={0.25} />
      </Svg>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, farPeaks]}>
        <Svg width={W * 1.7} height={H}>
          <Path
            d={`M0 ${H * 0.55} L${W * 0.18} ${H * 0.22} L${W * 0.32} ${H * 0.4} L${W * 0.5} ${H * 0.14} L${W * 0.7} ${
              H * 0.42
            } L${W * 0.9} ${H * 0.2} L${W * 1.1} ${H * 0.38} L${W * 1.3} ${H * 0.18} L${W * 1.5} ${H * 0.4} L${W * 1.7} ${
              H * 0.26
            } V${H} H0 Z`}
            fill="#A5B4FC"
            opacity={0.55}
          />
          {[0.18, 0.5, 0.9, 1.3].map((p, i) => (
            <Path
              key={i}
              d={`M${W * p} ${H * [0.22, 0.14, 0.2, 0.18][i]} l${-W * 0.05} ${H * 0.08} l${W * 0.03} ${-H * 0.02} l${
                W * 0.02
              } ${H * 0.03} l${W * 0.025} ${-H * 0.04} Z`}
              fill="#FFFFFF"
              opacity={0.9}
            />
          ))}
        </Svg>
      </Animated.View>

      {/* the run, on the camera */}
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: W, height: H }, camera]}>
        {/* distant pines on the skyline (behind the snow face) */}
        {pines
          .filter((p) => p.depth === 0)
          .map((p, k) => (
            <Pine
              key={`b${k}`}
              x={at(p.d).x - playW * 0.06}
              y={at(p.d).y + playH * 0.03}
              size={playH * 0.14 * p.s}
              far
            />
          ))}
        {/* the snow face: one long rotated slab, its top edge is the run */}
        <View
          style={{
            position: 'absolute',
            left: at(-W).x,
            top: at(-W).y,
            width: runLen / Math.cos(rad) + W,
            height: H * 3,
            transformOrigin: [0, 0, 0],
            transform: [{ rotate: `${ANGLE}deg` }],
            overflow: 'hidden',
          }}>
          {/* depth bands (solid colours — a gradient this huge would be a heavy layer) */}
          {[
            [0, '#FFFFFF'],
            [playH * 0.12, '#F3F9FF'],
            [playH * 0.3, '#E2EFFA'],
            [playH * 0.55, '#D2E6F7'],
            [playH * 0.85, '#C3DDF3'],
          ].map(([t, c]) => (
            <View
              key={c}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: t as number,
                bottom: 0,
                backgroundColor: c as string,
              }}
            />
          ))}
          {[10, 26, playH * 0.2, playH * 0.42, playH * 0.7].map((t, i) => (
            <View
              key={i}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: t,
                height: i < 2 ? 3 : 5,
                backgroundColor: i < 2 ? '#DCEBF8' : '#E6F1FB',
              }}
            />
          ))}
        </View>
        {/* kickers + gates */}
        {Array.from({ length: GATES }, (_, i) => {
          const g = at(i * sp + gateAt);
          const kl = at(i * sp + kickAt - kickW);
          const color = BANNERS[i % BANNERS.length];
          const passed = i < cleared;
          return (
            <View key={i} style={StyleSheet.absoluteFill}>
              <Svg
                width={kickW}
                height={kickH + kickW * SLOPE + 4}
                style={{ position: 'absolute', left: kl.x, top: kl.y - kickH }}>
                <Polygon
                  points={`0,${kickH} ${kickW},${kickH + kickW * SLOPE} ${kickW},${kickW * SLOPE * 0.2} `}
                  fill="#E0F2FE"
                  stroke="#93C5FD"
                  strokeWidth={3}
                />
              </Svg>
              <Gate
                x={g.x}
                y={g.y}
                half={halfGate}
                pole={pole}
                color={color}
                word={words[i]}
                passed={passed}
                width={playW * 0.3}
              />
            </View>
          );
        })}
        <FinishArch x={at(finishAt).x} y={at(finishAt).y} half={halfGate * 1.3} pole={pole} />
        {/* foreground pines out on the snow face */}
        {pines
          .filter((p) => p.depth > 0)
          .map((p, k) => (
            <Pine key={`f${k}`} x={at(p.d).x - playW * 0.06} y={at(p.d).y + p.depth} size={playH * 0.14 * p.s} />
          ))}
      </Animated.View>
      {children}
    </View>
  );
}

function Gate({
  x,
  y,
  half,
  pole,
  color,
  word,
  passed,
  width,
}: {
  x: number;
  y: number;
  half: number;
  pole: number;
  color: string;
  word: string;
  passed: boolean;
  width: number;
}) {
  // Poles stand on the slope, so the far one is a little lower.
  const top = y - pole;
  return (
    <>
      <View
        style={[styles.pole, { left: x - half - 5, top: top - half * SLOPE, height: pole, backgroundColor: color }]}
      />
      <View
        style={[styles.pole, { left: x + half - 5, top: top + half * SLOPE, height: pole, backgroundColor: color }]}
      />
      <View style={[styles.banner, { left: x - width / 2, top: top - 46, width, borderColor: color }]}>
        {passed ? (
          <T size={34} weight="fun" color={color}>
            ★ ★ ★
          </T>
        ) : (
          <T size={44} weight="fun" color={color} numberOfLines={1}>
            {word}
          </T>
        )}
      </View>
    </>
  );
}

function FinishArch({ x, y, half, pole }: { x: number; y: number; half: number; pole: number }) {
  const cells = 12;
  const bw = half * 2.4;
  return (
    <>
      <View style={[styles.pole, { left: x - half - 6, top: y - pole - half * SLOPE, height: pole, width: 12 }]} />
      <View style={[styles.pole, { left: x + half - 6, top: y - pole + half * SLOPE, height: pole, width: 12 }]} />
      <View style={{ position: 'absolute', left: x - bw / 2, top: y - pole - 50, width: bw, alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', borderRadius: 10, overflow: 'hidden' }}>
          {Array.from({ length: cells }, (_, i) => (
            <View key={i} style={{ width: bw / cells, height: 14, backgroundColor: i % 2 ? '#1F2937' : '#FFFFFF' }} />
          ))}
        </View>
        <View style={styles.finish}>
          <T size={40} weight="fun" color="#FFFFFF">
            FINISH
          </T>
        </View>
      </View>
      {/* a cosy lodge just past the line */}
      <Svg
        width={half * 2.6}
        height={half * 2}
        viewBox="0 0 130 100"
        style={{ position: 'absolute', left: x + half * 2, top: y + half * 2.6 * SLOPE + 12 - half * 2 }}>
        <Rect x={15} y={45} width={100} height={52} fill="#B45309" />
        <Path d="M5 50 L65 8 L125 50 Z" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth={3} />
        <Rect x={55} y={65} width={20} height={32} fill="#78350F" />
        <Rect x={25} y={60} width={20} height={16} fill="#FDE68A" />
        <Rect x={85} y={60} width={20} height={16} fill="#FDE68A" />
      </Svg>
    </>
  );
}

function Pine({ x, y, size, far }: { x: number; y: number; size: number; far?: boolean }) {
  return (
    <Svg
      width={size * 0.8}
      height={size}
      viewBox="0 0 80 100"
      style={{ position: 'absolute', left: x, top: y - size, opacity: far ? 0.75 : 1 }}>
      <Rect x={35} y={78} width={10} height={20} fill="#7C4A1E" />
      <Polygon points="40,4 70,46 10,46" fill={far ? '#5B8C85' : '#15803D'} />
      <Polygon points="40,24 76,80 4,80" fill={far ? '#4D7C75' : '#166534'} />
      <Path d="M40 4 L52 21 Q40 26 28 21 Z" fill="#FFFFFF" />
      <Path d="M18 46 Q40 54 62 46" stroke="#FFFFFF" strokeWidth={5} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

/** A puff of powder kicked up on landing. */
function SnowSpray({ x, y, size }: { x: number; y: number; size: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) });
  }, [t]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - t.value,
    transform: [{ scale: 0.4 + t.value * 1.1 }, { translateY: -t.value * 20 }],
  }));
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: x - size * 0.8, top: y - size * 0.35, width: size * 1.6, height: size * 0.5 },
        style,
      ]}>
      <Svg width={size * 1.6} height={size * 0.5} viewBox="0 0 160 50">
        <G fill="#FFFFFF">
          <Ellipse cx={30} cy={32} rx={22} ry={14} />
          <Ellipse cx={60} cy={24} rx={18} ry={16} />
          <Ellipse cx={100} cy={26} rx={20} ry={15} />
          <Ellipse cx={132} cy={34} rx={20} ry={12} />
          <Circle cx={12} cy={14} r={6} />
          <Circle cx={150} cy={12} r={5} />
          <Circle cx={82} cy={6} r={5} />
        </G>
      </Svg>
    </Animated.View>
  );
}

function TrickPop({ text, sub }: { text: string; sub?: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <T size={64} weight="fun" color="#FFFFFF" style={styles.trickText}>
        {text}
      </T>
      {sub ? (
        <View style={styles.sub}>
          <T size={24} weight="heavy" color="#C2410C">
            {sub}
          </T>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  score: {
    position: 'absolute',
    left: 4,
    top: 4,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.88)',
    alignItems: 'center',
  },
  pop: { position: 'absolute', left: 0, alignItems: 'center' },
  trickText: {
    textShadowColor: 'rgba(194,65,12,0.9)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 8,
  },
  sub: { marginTop: 6, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 4, backgroundColor: '#FFFFFF' },
  pole: { position: 'absolute', width: 10, borderRadius: 5, backgroundColor: '#475569' },
  banner: {
    position: 'absolute',
    height: 84,
    borderRadius: 22,
    borderWidth: 5,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  finish: {
    marginTop: 4,
    borderRadius: 18,
    paddingHorizontal: 26,
    paddingVertical: 4,
    backgroundColor: '#C2410C',
  },
});
