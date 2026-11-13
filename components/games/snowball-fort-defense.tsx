// Snowball Fort Defense: Fin hides behind a snow fort while Shelly the turtle and Bruno the bear
// get ready for a friendly snowball fight across the yard. Build phase: every word you say drops a
// snow block onto the wall (one row of four per wave). A smooth start or a long stretchy word makes
// it a sparkly ICE super-block. Then a wave plays out: silly snowballs arc over and go POOF on the
// wall (or BOING off a super-block) — tap them in the air to burst them into snowflakes. Nobody
// gets hurt and the fort always holds. Three waves win the badge.

import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { T } from '@/components/app/ui';
import { Character, CharacterAction } from '@/components/characters/character';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { Sparkles } from '@/components/games/word-art';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const COLS = 4; // one row of blocks per wave
const WAVES = 3;
const TOTAL = COLS * WAVES;
/** A word held this long was stretched out — a super-block bonus. */
const STRETCH_MS = 2000;
const FLIGHT_MS = 1250;

type Block = { super: boolean };
type Ball = { id: number; from: 0 | 1; target: number; delay: number };
type Splat = { id: number; target: number; super: boolean };

let ballId = 1;

export default function SnowballFortDefense({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the word to build a snow block!');
  const [words, setWords] = useState(() => pickWords(TOTAL));
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [phase, setPhase] = useState<'build' | 'wave'>('build');
  const [wavesDone, setWavesDone] = useState(0);
  const [balls, setBalls] = useState<Ball[]>([]);
  const [caught, setCaught] = useState<number[]>([]);
  const [splats, setSplats] = useState<Splat[]>([]);
  const [throwing, setThrowing] = useState<[number, number]>([0, 0]);
  const [banner, setBanner] = useState<string | null>(null);
  const [won, setWon] = useState(false);
  const caughtRef = useRef(new Set<number>());

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  // Side view: the fort on the left, the friends on the right, the snowy yard between.
  const w = area.width;
  const h = area.height;
  const groundY = h * 0.86;
  const bw = Math.min(w * 0.105, h * 0.14);
  const bh = bw * 0.78;
  const wallH = bh * WAVES;
  const finSize = wallH * 1.7;
  const wallLeft = Math.max(finSize * 0.42, w * 0.15);
  const pal = Math.min(h * 0.3, w * 0.17); // Shelly & Bruno size
  const pals = [
    { kind: 'turtle' as const, x: w * 0.7 },
    { kind: 'bear' as const, x: w - pal * 0.62 },
  ];
  const slot = (i: number) => ({
    x: wallLeft + (i % COLS) * bw,
    y: groundY - (Math.floor(i / COLS) + 1) * bh,
  });

  const reset = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    caughtRef.current.clear();
    setWords(pickWords(TOTAL));
    setBlocks([]);
    setPhase('build');
    setWavesDone(0);
    setBalls([]);
    setCaught([]);
    setSplats([]);
    setThrowing([0, 0]);
    setBanner(null);
    setWon(false);
    fin.say("New fort! Let's build it up!", 'wave');
  };

  /** A friendly wave: snowballs arc over one by one and splat on the wall (or get tapped). */
  const startWave = (built: Block[], wave: number) => {
    setPhase('wave');
    setBanner(`WAVE ${wave + 1}!`);
    fin.set('surprised', 'Here they come! Tap the snowballs!', 2200);
    later(() => setBanner(null), 1300);
    const count = 5 + wave;
    const list: Ball[] = Array.from({ length: count }, (_, i) => ({
      id: ballId++,
      from: (i % 2) as 0 | 1,
      target: Math.floor(Math.random() * built.length),
      delay: 1200 + i * 850 + Math.random() * 250,
    }));
    caughtRef.current.clear();
    setCaught([]);
    setBalls(list);
    list.forEach((b) => {
      // The thrower hops as they toss it.
      later(() => setThrowing((t) => (b.from ? [t[0], t[1] + 1] : [t[0] + 1, t[1]])), b.delay - 150);
      later(() => {
        if (caughtRef.current.has(b.id)) return;
        setSplats((s) => [...s, { id: b.id, target: b.target, super: built[b.target]?.super ?? false }]);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        later(() => setSplats((s) => s.filter((x) => x.id !== b.id)), 1100);
      }, b.delay + FLIGHT_MS);
    });
    const end = list[list.length - 1].delay + FLIGHT_MS + 1300;
    later(() => {
      const n = wave + 1;
      setBalls([]);
      setWavesDone(n);
      const tapped = caughtRef.current.size;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (n >= WAVES) {
        setBanner('THE FORT HELD!');
        fin.set('celebrate', 'Best snowball fort ever!', 0);
        later(() => setWon(true), 1600);
        return;
      }
      setPhase('build');
      fin.cheer(
        tapped
          ? `The fort held! You burst ${tapped} snowball${tapped === 1 ? '' : 's'}! Build it higher!`
          : 'The fort held! Build it higher!'
      );
    }, end);
  };

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // Strategy bonus only: a smooth start or a long stretchy word makes a super-block.
    const a = voice.lastAttempt();
    const sup = a.smoothStart || a.heldMs >= STRETCH_MS;
    const next = [...blocks, { super: sup }];
    setBlocks(next);
    const inRow = next.length % COLS || COLS;
    if (inRow === COLS) {
      fin.cheer(sup ? 'A SUPER-block! The wall is ready!' : 'The wall is ready!');
      later(() => startWave(next, Math.floor(next.length / COLS) - 1), 900);
    } else
      fin.cheer(
        sup
          ? 'Ooh, a sparkly SUPER-block!'
          : `Block ${inRow}! ${COLS - inRow} more ${COLS - inRow === 1 ? 'block' : 'blocks'} for this row.`
      );
  };

  const tapBall = (b: Ball) => {
    if (caughtRef.current.has(b.id)) return;
    caughtRef.current.add(b.id);
    setCaught((c) => [...c, b.id]);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const row = Math.floor(blocks.length / COLS);
  const building = phase === 'build' && blocks.length < TOTAL;

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      sideFin={false}
      progress={`${wavesDone} / ${WAVES} waves`}
      scene={<SnowYard w={area.fullWidth} h={area.fullHeight} groundY={area.y + groundY} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={building ? words[blocks.length] : null}
            enabled={building && !won}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={phase === 'wave' ? 'Tap the snowballs!' : 'Fort built!'}
          />
        )
      }>
      <View style={{ width: w, height: h }}>
        {/* Fin, crouched behind his fort */}
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: wallLeft - finSize * 0.42, top: groundY - finSize * 0.97 }}>
          <Character kind="fin" size={finSize} action={fin.mood.action} outfit={game.outfit} />
        </View>

        {/* the wall: ghost slots for the row being built, then the blocks */}
        {building
          ? Array.from({ length: COLS }, (_, c) => {
              const i = row * COLS + c;
              if (i < blocks.length) return null;
              const p = slot(i);
              return (
                <View
                  key={`ghost-${i}`}
                  pointerEvents="none"
                  style={[styles.ghost, { left: p.x + 3, top: p.y + 3, width: bw - 6, height: bh - 6 }]}
                />
              );
            })
          : null}
        {blocks.map((b, i) => {
          const p = slot(i);
          return <SnowBlock key={i} left={p.x} top={p.y} w={bw} h={bh} super={b.super} drop={p.y + bh + 80} />;
        })}
        {/* a fort flag on top of the highest finished row */}
        {blocks.length >= COLS ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: wallLeft + COLS * bw - bw * 0.5,
              top: slot(Math.floor((blocks.length - 1) / COLS) * COLS).y - bh * 1.3,
            }}>
            <Svg width={bh * 1.3} height={bh * 1.3} viewBox="0 0 60 60">
              <Rect x={8} y={4} width={4} height={56} fill="#475569" />
              <Path d="M12 6 Q30 0 50 8 Q40 16 50 26 Q30 20 12 26 Z" fill="#DC2626" />
              <Path d="M24 10 l3 4 l-3 4 l-3 -4 Z" fill="#FFFFFF" />
            </Svg>
          </View>
        ) : null}

        {/* POOF / BOING where snowballs land */}
        {splats.map((s) => {
          const p = slot(s.target);
          return (
            <Animated.View
              key={s.id}
              entering={ZoomIn.springify().damping(8)}
              exiting={FadeOut.duration(300)}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: p.x + bw / 2 - 70,
                top: p.y + bh / 2 - 70,
                width: 140,
                height: 140,
              }}>
              {s.super ? (
                <Sparkles trigger={s.id} size={160} />
              ) : (
                <Svg width={140} height={140} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
                  <Path
                    d="M50 22 Q58 34 70 26 Q68 40 82 44 Q70 52 78 66 Q62 62 56 76 Q48 64 36 74 Q36 60 20 58 Q32 48 22 36 Q38 38 40 24 Q46 32 50 22 Z"
                    fill="#FFFFFF"
                    stroke="#BAE6FD"
                    strokeWidth={2}
                  />
                </Svg>
              )}
              <View style={styles.poof}>
                <T size={30} weight="fun" color={s.super ? '#7C3AED' : '#0369A1'}>
                  {s.super ? 'BOING!' : 'POOF!'}
                </T>
              </View>
            </Animated.View>
          );
        })}

        {/* Shelly and Bruno behind their snowy mound, with a pile of snowballs */}
        {pals.map((f, i) => (
          <Pal
            key={f.kind}
            kind={f.kind}
            left={f.x - pal / 2}
            top={groundY - pal * 0.92}
            size={pal}
            throws={throwing[i]}
            wave={phase === 'wave'}
          />
        ))}
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: pals[0].x - pal * 0.6, top: groundY - pal * 0.28 }}>
          <Svg width={pals[1].x - pals[0].x + pal * 1.2} height={pal * 0.34}>
            <Path
              d={`M0 ${pal * 0.34} Q${pal * 0.2} 0 ${pal * 0.7} ${pal * 0.08} T${pals[1].x - pals[0].x + pal * 1.2} ${pal * 0.34} Z`}
              fill="#FFFFFF"
              stroke="#E0F2FE"
              strokeWidth={3}
            />
            {[0.18, 0.28, 0.23].map((fx, k) => (
              <Circle
                key={k}
                cx={(pals[1].x - pals[0].x) * 0.5 + pal * 0.6 + (fx - 0.23) * pal * 1.2}
                cy={pal * (k === 2 ? 0.16 : 0.24)}
                r={pal * 0.06}
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth={2}
              />
            ))}
          </Svg>
        </View>

        {/* snowballs in flight */}
        {balls.map((b) => {
          const p = slot(b.target);
          return (
            <Snowball
              key={b.id}
              from={{ x: pals[b.from].x - pal * 0.25, y: groundY - pal * 0.7 }}
              to={{ x: p.x + bw / 2, y: p.y + bh / 2 }}
              arc={h * 0.32}
              delay={b.delay}
              caught={caught.includes(b.id)}
              onTap={() => tapBall(b)}
            />
          );
        })}

        {banner ? (
          <Animated.View
            key={banner}
            entering={ZoomIn.springify().damping(9)}
            exiting={FadeOut}
            pointerEvents="none"
            style={[styles.banner, { top: h * 0.12, left: w / 2 - 230 }]}>
            <T size={46} weight="fun" color="#FFFFFF">
              {banner}
            </T>
          </Animated.View>
        ) : null}
      </View>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces                                                               */
/* ------------------------------------------------------------------ */

/** A snow brick that drops out of the sky and squashes into place. Super-blocks are sparkly ice. */
function SnowBlock({
  left,
  top,
  w,
  h,
  super: sup,
  drop,
}: {
  left: number;
  top: number;
  w: number;
  h: number;
  super: boolean;
  drop: number;
}) {
  const y = useSharedValue(-drop);
  const sq = useSharedValue(1);
  const shine = useSharedValue(0);
  useEffect(() => {
    y.value = withTiming(0, { duration: 420, easing: Easing.in(Easing.quad) });
    sq.value = withDelay(420, withSequence(withTiming(0.8, { duration: 90 }), withSpring(1, { damping: 5 })));
    if (sup) shine.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [y, sq, shine, sup]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value + (1 - sq.value) * h * 0.5 }, { scaleY: sq.value }, { scaleX: 2 - sq.value }],
  }));
  const twinkle = useAnimatedStyle(() => ({
    opacity: 0.3 + shine.value * 0.7,
    transform: [{ scale: 0.7 + shine.value * 0.5 }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left, top, width: w, height: h }, style]}>
      <Svg width={w} height={h} viewBox="0 0 100 78" preserveAspectRatio="none">
        {sup ? (
          <G>
            <Rect x={2} y={2} width={96} height={74} rx={12} fill="#67E8F9" stroke="#0891B2" strokeWidth={3} />
            <Rect x={8} y={8} width={84} height={30} rx={9} fill="#CFFAFE" opacity={0.8} />
            <Path
              d="M16 60 L34 20 M40 66 L58 26"
              stroke="#FFFFFF"
              strokeWidth={5}
              strokeLinecap="round"
              opacity={0.7}
            />
            <Path
              d="M72 30 l3.4 7 7.6 1.1 -5.5 5.4 1.3 7.6 -6.8 -3.6 -6.8 3.6 1.3 -7.6 -5.5 -5.4 7.6 -1.1 Z"
              fill="#FDE047"
              stroke="#CA8A04"
              strokeWidth={1.5}
            />
          </G>
        ) : (
          <G>
            <Rect x={2} y={2} width={96} height={74} rx={14} fill="#FFFFFF" stroke="#BAE6FD" strokeWidth={3} />
            <Rect x={6} y={52} width={88} height={20} rx={10} fill="#E0F2FE" />
            <Circle cx={24} cy={22} r={5} fill="#F0F9FF" />
            <Circle cx={70} cy={30} r={3.5} fill="#F0F9FF" />
          </G>
        )}
      </Svg>
      {sup ? (
        <Animated.View style={[{ position: 'absolute', right: -8, top: -10 }, twinkle]}>
          <Svg width={26} height={26} viewBox="0 0 20 20">
            <Path d="M10 0 Q11.5 8.5 20 10 Q11.5 11.5 10 20 Q8.5 11.5 0 10 Q8.5 8.5 10 0 Z" fill="#FFFFFF" />
          </Svg>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

/** One silly snowball arcing over; tap it mid-air to burst it into snowflakes. */
function Snowball({
  from,
  to,
  arc,
  delay,
  caught,
  onTap,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  arc: number;
  delay: number;
  caught: boolean;
  onTap: () => void;
}) {
  const t = useSharedValue(0);
  const spin = useSharedValue(0);
  const shown = useSharedValue(0);
  const burst = useSharedValue(0);
  const S = 64;
  const HIT = 96;
  useEffect(() => {
    shown.value = withDelay(delay, withTiming(1, { duration: 1 }));
    t.value = withDelay(delay, withTiming(1, { duration: FLIGHT_MS, easing: Easing.linear }));
    spin.value = withDelay(delay, withTiming(2, { duration: FLIGHT_MS }));
    return () => {
      cancelAnimation(t);
      cancelAnimation(spin);
    };
  }, [delay, t, spin, shown]);
  useEffect(() => {
    if (!caught) return;
    cancelAnimation(t);
    cancelAnimation(spin);
    burst.value = withTiming(1, { duration: 450 });
  }, [caught, t, spin, burst]);
  const style = useAnimatedStyle(() => {
    const k = t.value;
    const x = from.x + (to.x - from.x) * k;
    const y = from.y + (to.y - from.y) * k - arc * 4 * k * (1 - k);
    return {
      opacity: shown.value * (k >= 1 ? 0 : 1) * (1 - burst.value),
      transform: [{ translateX: x - HIT / 2 }, { translateY: y - HIT / 2 }, { scale: 1 + burst.value * 0.8 }],
    };
  });
  const ball = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value * 360}deg` }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: HIT, height: HIT }, style]}>
      <Pressable
        onPressIn={() => {
          // Only once it has been thrown (it waits, invisible, in the thrower's paws until then).
          if (shown.value > 0 && t.value < 1) onTap();
        }}
        accessibilityRole="button"
        accessibilityLabel="Burst the snowball"
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {caught ? (
          <Svg width={HIT} height={HIT} viewBox="0 0 100 100">
            {Array.from({ length: 8 }, (_, i) => {
              const a = (Math.PI * 2 * i) / 8;
              return (
                <Path
                  key={i}
                  d={`M50 50 L${50 + Math.cos(a) * 40} ${50 + Math.sin(a) * 40}`}
                  stroke="#E0F2FE"
                  strokeWidth={6}
                  strokeLinecap="round"
                />
              );
            })}
            <Circle cx={50} cy={50} r={12} fill="#FFFFFF" />
          </Svg>
        ) : (
          <Animated.View style={ball}>
            <Svg width={S} height={S} viewBox="0 0 100 100">
              <Circle cx={50} cy={50} r={44} fill="#FFFFFF" stroke="#BAE6FD" strokeWidth={5} />
              <Ellipse cx={36} cy={34} rx={12} ry={8} fill="#F0F9FF" />
              <Circle cx={38} cy={50} r={5} fill="#1E293B" />
              <Circle cx={62} cy={50} r={5} fill="#1E293B" />
              <Path d="M36 64 Q50 76 64 64" stroke="#1E293B" strokeWidth={4} strokeLinecap="round" fill="none" />
              <Circle cx={30} cy={62} r={5} fill="#FDA4AF" opacity={0.7} />
              <Circle cx={70} cy={62} r={5} fill="#FDA4AF" opacity={0.7} />
            </Svg>
          </Animated.View>
        )}
      </Pressable>
    </Animated.View>
  );
}

/** Shelly or Bruno: hops on every toss, cheers during a wave. */
function Pal({
  kind,
  left,
  top,
  size,
  throws,
  wave,
}: {
  kind: 'turtle' | 'bear';
  left: number;
  top: number;
  size: number;
  throws: number;
  wave: boolean;
}) {
  const y = useSharedValue(0);
  const [action, setAction] = useState<CharacterAction>('idle');
  useEffect(() => {
    if (!throws) return;
    y.value = withSequence(withTiming(-size * 0.18, { duration: 160 }), withSpring(0, { damping: 7 }));
    setAction('jump');
    const id = setTimeout(() => setAction('cheer'), 500);
    return () => clearTimeout(id);
  }, [throws, size, y]);
  useEffect(() => {
    setAction(wave ? 'cheer' : 'wave');
    const id = setTimeout(() => setAction('idle'), 1600);
    return () => clearTimeout(id);
  }, [wave]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left, top }, style]}>
      <Character kind={kind} size={size} action={action} />
    </Animated.View>
  );
}

/** A bright snowy yard: blue sky, falling snow, hills and pines, the snowy ground edge to edge. */
function SnowYard({ w, h, groundY }: { w: number; h: number; groundY: number }) {
  const fall = useSharedValue(0);
  useEffect(() => {
    fall.value = withRepeat(withTiming(1, { duration: 7000, easing: Easing.linear }), -1);
  }, [fall]);
  const snow = useAnimatedStyle(() => ({ transform: [{ translateY: -80 + fall.value * 80 }] }));
  const hill = groundY - Math.min(160, h * 0.15);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={['#7DD3FC', '#BAE6FD', '#E0F2FE']} style={StyleSheet.absoluteFill} />
      <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
        <Circle cx={w * 0.5} cy={h * 0.14} r={52} fill="#FEF9C3" opacity={0.85} />
        <Path
          d={`M0 ${hill + 40} Q${w * 0.2} ${hill - 60} ${w * 0.42} ${hill + 10} T${w * 0.8} ${hill - 30} T${w} ${hill + 20} V${h} H0 Z`}
          fill="#F1F5F9"
        />
        {[0.08, 0.32, 0.55, 0.62, 0.9].map((fx, i) => {
          const x = fx * w;
          const s = 0.7 + (i % 3) * 0.2;
          const base = hill + 40 - (i % 2) * 20;
          return (
            <G key={i}>
              <Rect x={x - 5} y={base - 10} width={10} height={16} fill="#78350F" />
              <Path
                d={`M${x} ${base - 120 * s} L${x + 34 * s} ${base - 46 * s} H${x + 18 * s} L${x + 42 * s} ${base} H${x - 42 * s} L${x - 18 * s} ${base - 46 * s} H${x - 34 * s} Z`}
                fill="#15803D"
              />
              <Path
                d={`M${x} ${base - 120 * s} L${x + 14 * s} ${base - 92 * s} Q${x} ${base - 86 * s} ${x - 14 * s} ${base - 92 * s} Z`}
                fill="#FFFFFF"
              />
            </G>
          );
        })}
        <Path d={`M0 ${groundY - 12} Q${w * 0.5} ${groundY - 40} ${w} ${groundY - 8} V${h} H0 Z`} fill="#FFFFFF" />
        <Path
          d={`M0 ${groundY + 30} Q${w * 0.3} ${groundY + 12} ${w * 0.6} ${groundY + 34} T${w} ${groundY + 26}`}
          stroke="#E0F2FE"
          strokeWidth={6}
          fill="none"
        />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, snow]}>
        <Svg width={w} height={h + 80}>
          {Array.from({ length: 46 }, (_, i) => (
            <Circle
              key={i}
              cx={((i * 37) % 100) * (w / 100)}
              cy={((i * 53) % 100) * ((h + 80) / 100)}
              r={2 + (i % 3)}
              fill="#FFFFFF"
              opacity={0.85}
            />
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  ghost: {
    position: 'absolute',
    borderRadius: 14,
    borderWidth: 4,
    borderStyle: 'dashed',
    borderColor: '#38BDF8',
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  poof: { position: 'absolute', left: 0, right: 0, top: -6, alignItems: 'center' },
  banner: {
    position: 'absolute',
    width: 460,
    alignItems: 'center',
    backgroundColor: '#DC2626',
    borderRadius: 32,
    paddingVertical: 10,
    borderWidth: 5,
    borderColor: '#FFFFFF',
  },
});
