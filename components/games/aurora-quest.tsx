// Aurora Quest: an adventure across the northern lights. Five skies, one per BraveVoice strategy
// (Easy Onset, Stretchy Speech, Slow Speech, Light Contact, Cancellation). Each sky opens with the
// strategy's tip on a glowing star scroll and Fin acting it out. Then every word the child says
// lights a ribbon of aurora and reveals the next star stone, and Fin hops across the night sky
// toward the ice peak, where the strategy's crystal lights up. Saying the word is always enough;
// using the sky's strategy well (a smooth start, a long stretchy / slow hold) makes the lights blaze
// extra bright with a shooting star — a bonus only. Cross all five skies to win.

import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Polygon, Stop } from 'react-native-svg';

import { Bouncy } from '@/components/app/glass';
import { Icon, IconName, T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import {
  AttemptInfo,
  GameStage,
  MicButton,
  PermissionNote,
  pick,
  useAreaSize,
  useFinMood,
  useSayWord,
} from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { STRATEGY_BY_KEY, StrategyKey } from '@/constants/strategies';
import { pickWords } from '@/lib/game-words';

const PER_LEVEL = 3; // words (= star stones) per sky
const HOP_MS = 620;

type Level = {
  key: StrategyKey;
  /** The aurora's two colours for this sky. */
  sky: [string, string];
  /** Bonus only: did this attempt use the strategy well? */
  bright: (a: AttemptInfo) => boolean;
  brightLine: string;
};

const LEVELS: Level[] = [
  {
    key: 'easyOnset',
    sky: ['#34D399', '#22D3EE'],
    bright: (a) => a.smoothStart,
    brightLine: 'Soft start — the lights are blazing!',
  },
  {
    key: 'stretchySpeech',
    sky: ['#F472B6', '#FB923C'],
    bright: (a) => a.heldMs >= 2200,
    brightLine: 'What a stretch! Super bright!',
  },
  {
    key: 'slowSpeech',
    sky: ['#A3E635', '#34D399'],
    bright: (a) => a.heldMs >= 2500,
    brightLine: 'Slow and steady — so bright!',
  },
  {
    key: 'lightContact',
    sky: ['#F0ABFC', '#818CF8'],
    bright: (a) => a.smoothStart,
    brightLine: 'Light as a feather — dazzling!',
  },
  {
    key: 'cancellation',
    sky: ['#C4B5FD', '#38BDF8'],
    bright: (a) => a.heldMs >= 3000,
    brightLine: 'Calm and easy — the sky sparkles!',
  },
];
const PLAIN_LINES = ['The sky lights up!', 'A new star stone!', 'Look at those lights!', 'Hop, hop — onward!'];

type Pt = { x: number; y: number };
type Phase = 'tip' | 'play' | 'cross';

export default function AuroraQuest({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Read the tip, then tap “Let’s go!”');
  const [level, setLevel] = useState(0);
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState<Phase>('tip');
  const [glow, setGlow] = useState<number[]>(() => Array(PER_LEVEL).fill(0)); // 0 dark, 1 lit, 2 extra bright
  const [words, setWords] = useState(() => pickWords(LEVELS.length * PER_LEVEL));
  const [busy, setBusy] = useState(false);
  const [crystals, setCrystals] = useState(0); // skies crossed
  const [shoot, setShoot] = useState(0);
  const [won, setWon] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  const L = LEVELS[level];
  const strat = STRATEGY_BY_KEY[L.key];
  const w = area.width;
  const h = area.height;

  // The path: the start cliff (left), three star stones arching up through the sky, the ice peak.
  const spots: Pt[] = useMemo(() => {
    const a = { x: w * 0.1, y: h * 0.88 };
    const b = { x: w * 0.9, y: h * 0.78 };
    const mid = Array.from({ length: PER_LEVEL }, (_, i) => {
      const t = (i + 1) / (PER_LEVEL + 1);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - h * 0.26 * Math.sin(Math.PI * t) };
    });
    return [a, ...mid, b];
  }, [w, h]);
  const finSize = Math.min(w, h) * 0.2;
  const stoneR = Math.min(w, h) * 0.055;

  // Fin walks the path himself (so no side Fin): x/y glide, `lift` is the hop arc.
  const fx = useSharedValue(spots[0].x);
  const fy = useSharedValue(spots[0].y);
  const lift = useSharedValue(0);
  const fade = useSharedValue(1);
  const where = phase === 'cross' ? PER_LEVEL + 1 : step;
  const whereRef = useRef(where);
  whereRef.current = where;
  // Rotating the iPad moves the path: snap Fin to his stone.
  useEffect(() => {
    const p = spots[whereRef.current];
    fx.value = p.x;
    fy.value = p.y;
  }, [spots, fx, fy]);
  const hopTo = (p: Pt) => {
    fx.value = withTiming(p.x, { duration: HOP_MS, easing: Easing.inOut(Easing.quad) });
    fy.value = withTiming(p.y, { duration: HOP_MS, easing: Easing.inOut(Easing.quad) });
    lift.value = withSequence(
      withTiming(-h * 0.13, { duration: HOP_MS / 2, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: HOP_MS / 2, easing: Easing.in(Easing.quad) })
    );
  };
  const finStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ translateX: fx.value - finSize / 2 }, { translateY: fy.value + lift.value - finSize * 0.9 }],
  }));

  // Each new sky: Fin acts out the strategy while the tip is up.
  const setFin = fin.set;
  useEffect(() => {
    if (phase === 'tip') setFin(strat.action, `${strat.name}! ${strat.tagline}`);
  }, [phase, strat, setFin]);

  const begin = () => {
    setPhase('play');
    fin.say(`Use ${strat.name} and say the word!`, 'encourage');
  };

  const nextSky = (from: number) => {
    if (from + 1 >= LEVELS.length) {
      setWon(true);
      return;
    }
    fade.value = withTiming(0, { duration: 300 });
    later(() => {
      setLevel(from + 1);
      setStep(0);
      setGlow(Array(PER_LEVEL).fill(0));
      setPhase('tip');
      setBusy(false);
      lift.value = 0;
      fx.value = spots[0].x;
      fy.value = spots[0].y;
      fade.value = withTiming(1, { duration: 400 });
    }, 320);
  };

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const bright = L.bright(voice.lastAttempt());
    const n = step + 1;
    setGlow((g) => g.map((v, i) => (i === step ? (bright ? 2 : 1) : v)));
    setStep(n);
    setBusy(true);
    hopTo(spots[n]);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (bright) {
      setShoot((s) => s + 1);
      fin.cheer(L.brightLine);
    } else fin.cheer(pick(PLAIN_LINES));
    if (n < PER_LEVEL) {
      later(() => setBusy(false), HOP_MS + 80);
      return;
    }
    // Last stone: hop onto the peak and light this sky's crystal.
    const done = level;
    later(() => {
      setPhase('cross');
      hopTo(spots[PER_LEVEL + 1]);
      later(() => {
        setCrystals(done + 1);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        fin.cheer(done + 1 >= LEVELS.length ? 'You crossed the whole sky!' : `You learned ${strat.name}!`);
      }, HOP_MS);
      later(() => nextSky(done), HOP_MS + 2000);
    }, HOP_MS + 300);
  };

  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout);
    setLevel(0);
    setStep(0);
    setGlow(Array(PER_LEVEL).fill(0));
    setPhase('tip');
    setWords(pickWords(LEVELS.length * PER_LEVEL));
    setBusy(false);
    setCrystals(0);
    setWon(false);
    lift.value = 0;
    fade.value = 1;
    fx.value = spots[0].x;
    fy.value = spots[0].y;
  }, [spots, fx, fy, lift, fade]);

  const word = phase === 'play' && step < PER_LEVEL ? words[level * PER_LEVEL + step] : null;
  const next = spots[step + 1];
  const wordSize = Math.min(58, w * 0.065);

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      sideFin={false}
      progress={`${crystals} / ${LEVELS.length}`}
      scene={
        <NightSky
          width={area.fullWidth}
          height={area.fullHeight}
          colors={L.sky}
          glow={glow}
          shoot={shoot}
          start={{ x: area.x + spots[0].x, y: area.y + spots[0].y }}
          peak={{ x: area.x + spots[PER_LEVEL + 1].x, y: area.y + spots[PER_LEVEL + 1].y }}
        />
      }
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={word}
            enabled={!!word && !busy && !won}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            showWord={false}
            hint={phase === 'tip' ? 'Read the tip first!' : 'Off we go!'}
          />
        )
      }>
      <View style={{ width: w, height: h }}>
        {/* The five strategy crystals collected so far */}
        <View style={[styles.gems, { width: w }]} pointerEvents="none">
          {LEVELS.map((lv, i) => (
            <Gem
              key={lv.key}
              on={i < crystals}
              now={i === level}
              color={lv.sky[0]}
              icon={STRATEGY_BY_KEY[lv.key].icon}
            />
          ))}
        </View>

        {/* Star stones */}
        {Array.from({ length: PER_LEVEL }, (_, i) => (
          <StarStone
            key={`${level}-${i}`}
            at={spots[i + 1]}
            r={stoneR}
            revealed={step > i}
            next={phase === 'play' && step === i}
            bright={glow[i] === 2}
            color={L.sky[0]}
          />
        ))}

        {/* This sky's crystal on the ice peak */}
        <Crystal
          key={`crystal-${level}`}
          at={spots[PER_LEVEL + 1]}
          above={finSize}
          size={stoneR * 1.6}
          lit={crystals > level}
          color={L.sky[0]}
        />

        {/* The word floats above the next hidden stone */}
        {word && next ? (
          <Animated.View
            key={`${level}-${step}`}
            entering={ZoomIn.springify().damping(11)}
            pointerEvents="none"
            style={[styles.wordFloat, { left: next.x - 220, top: next.y - stoneR - wordSize * 2.4 }]}>
            <T size={16} weight="heavy" color="#C7D2FE">
              SAY
            </T>
            <T size={wordSize} weight="fun" color="#FFFFFF" style={styles.glowText}>
              {word}
            </T>
          </Animated.View>
        ) : null}

        <Animated.View style={[styles.fin, { width: finSize, height: finSize }, finStyle]} pointerEvents="none">
          <Character kind="fin" size={finSize} action={fin.mood.action} outfit={game.outfit} />
        </Animated.View>

        {/* The tip: a big star scroll before each sky, a slim banner while playing */}
        {phase === 'tip' ? (
          <Animated.View
            key={`tip-${level}`}
            entering={FadeInDown.springify().damping(14)}
            style={[styles.scroll, { width: Math.min(w * 0.82, 640), left: (w - Math.min(w * 0.82, 640)) / 2 }]}>
            <View style={[styles.scrollIcon, { backgroundColor: L.sky[0] }]}>
              <Icon name={strat.icon} size={40} color="#FFFFFF" strokeWidth={2.6} />
            </View>
            <T size={18} weight="heavy" color={L.sky[0]}>
              {`SKY ${level + 1} OF ${LEVELS.length}`}
            </T>
            <T size={40} weight="fun" color="#FFFFFF" style={styles.center}>
              {strat.name}
            </T>
            <T size={24} weight="bold" color="#E0E7FF" style={styles.center}>
              {strat.tagline}
            </T>
            <View style={{ gap: 8, alignSelf: 'stretch', marginTop: 4 }}>
              {strat.steps.map((s, i) => (
                <View key={s} style={styles.stepRow}>
                  <View style={[styles.stepDot, { backgroundColor: L.sky[1] }]}>
                    <T size={16} weight="heavy" color="#1E1B4B">
                      {i + 1}
                    </T>
                  </View>
                  <T size={19} weight="semibold" color="#E0E7FF" style={{ flex: 1 }}>
                    {s}
                  </T>
                </View>
              ))}
            </View>
            <Bouncy onPress={begin} waitForFlip={false} accessibilityLabel="Let's go">
              <LinearGradient colors={[L.sky[0], L.sky[1]]} style={styles.goBtn}>
                <T size={26} weight="title" color="#1E1B4B">
                  {"Let's go!"}
                </T>
              </LinearGradient>
            </Bouncy>
          </Animated.View>
        ) : (
          <Animated.View
            key={`banner-${level}`}
            entering={FadeIn}
            style={[styles.banner, { width: w }]}
            pointerEvents="none">
            <T size={24} weight="fun" color={L.sky[0]} style={styles.center}>
              {strat.name}
            </T>
            <T size={18} weight="bold" color="#E0E7FF" style={styles.center} numberOfLines={2}>
              {strat.tagline}
            </T>
          </Animated.View>
        )}
      </View>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ */
/* Path pieces                                                          */
/* ------------------------------------------------------------------ */

/** A stepping stone of starlight: a faint dotted ring until the word reveals it. */
function StarStone({
  at,
  r,
  revealed,
  next,
  bright,
  color,
}: {
  at: Pt;
  r: number;
  revealed: boolean;
  next: boolean;
  bright: boolean;
  color: string;
}) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = next
      ? withRepeat(withSequence(withTiming(1.15, { duration: 700 }), withTiming(1, { duration: 700 })), -1)
      : withSpring(1);
  }, [next, pulse]);
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const box = r * 3;
  const star = starPoints(box / 2, box / 2, r * 0.75, r * 0.32);
  return (
    <View
      style={{ position: 'absolute', left: at.x - box / 2, top: at.y - box / 2, width: box, height: box }}
      pointerEvents="none">
      {revealed ? (
        <Animated.View entering={ZoomIn.springify().damping(8)} style={StyleSheet.absoluteFill}>
          <Svg width={box} height={box}>
            <Circle
              cx={box / 2}
              cy={box / 2}
              r={r * (bright ? 1.45 : 1.2)}
              fill={color}
              opacity={bright ? 0.45 : 0.25}
            />
            <Circle cx={box / 2} cy={box / 2} r={r} fill="#F8FAFC" />
            <Circle cx={box / 2} cy={box / 2} r={r * 0.86} fill={color} opacity={0.35} />
            <Polygon points={star} fill={bright ? '#FDE047' : '#FFFFFF'} />
          </Svg>
        </Animated.View>
      ) : (
        <Animated.View style={[StyleSheet.absoluteFill, ring]}>
          <Svg width={box} height={box}>
            <Circle
              cx={box / 2}
              cy={box / 2}
              r={r}
              fill={next ? 'rgba(255,255,255,0.08)' : 'none'}
              stroke="#FFFFFF"
              strokeOpacity={next ? 0.7 : 0.25}
              strokeWidth={3}
              strokeDasharray="6 8"
            />
          </Svg>
        </Animated.View>
      )}
    </View>
  );
}

/** The sky's crystal floating over the ice peak (above Fin's head); it lights when Fin arrives. */
function Crystal({
  at,
  above,
  size,
  lit,
  color,
}: {
  at: Pt;
  above: number;
  size: number;
  lit: boolean;
  color: string;
}) {
  const glow = useSharedValue(0);
  useEffect(() => {
    glow.value = lit
      ? withSequence(withTiming(1.4, { duration: 260 }), withSpring(1, { damping: 6 }))
      : withTiming(0, { duration: 200 });
  }, [lit, glow]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 0.8 + glow.value * 0.25 }] }));
  const haloStyle = useAnimatedStyle(() => ({ opacity: glow.value * 0.6, transform: [{ scale: 0.6 + glow.value }] }));
  const s = size;
  return (
    <View
      style={{ position: 'absolute', left: at.x - s, top: at.y - above - s * 1.9, width: s * 2, height: s * 2 }}
      pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, haloStyle]}>
        <Svg width={s * 2} height={s * 2}>
          <Circle cx={s} cy={s} r={s} fill={color} />
        </Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, style]}>
        <Svg width={s * 2} height={s * 2}>
          <Polygon
            points={`${s},${s * 0.25} ${s * 1.45},${s * 0.9} ${s},${s * 1.8} ${s * 0.55},${s * 0.9}`}
            fill={lit ? color : '#64748B'}
            opacity={lit ? 1 : 0.6}
          />
          <Polygon points={`${s},${s * 0.25} ${s * 1.12},${s * 0.9} ${s},${s * 1.8}`} fill="#FFFFFF" opacity={0.35} />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** One of the five strategy crystals in the progress row along the top. */
function Gem({ on, now, color, icon }: { on: boolean; now: boolean; color: string; icon: IconName }) {
  return (
    <View
      style={[
        styles.gem,
        {
          backgroundColor: on ? color : 'rgba(255,255,255,0.12)',
          borderColor: now ? '#FFFFFF' : 'rgba(255,255,255,0.3)',
          borderWidth: now ? 3 : 2,
        },
      ]}>
      {on ? (
        <Animated.View entering={ZoomIn.springify().damping(8)}>
          <Icon name={icon} size={24} color="#1E1B4B" strokeWidth={2.6} />
        </Animated.View>
      ) : (
        <Icon name={icon} size={22} color="rgba(255,255,255,0.45)" strokeWidth={2.2} />
      )}
    </View>
  );
}

function starPoints(cx: number, cy: number, outer: number, inner: number) {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  }).join(' ');
}

/* ------------------------------------------------------------------ */
/* Scene                                                                */
/* ------------------------------------------------------------------ */

/** The night sky: twinkling stars, three aurora ribbons, snowy mountains, the cliff and the peak. */
function NightSky({
  width,
  height,
  colors,
  glow,
  shoot,
  start,
  peak,
}: {
  width: number;
  height: number;
  colors: [string, string];
  glow: number[];
  shoot: number;
  start: Pt;
  peak: Pt;
}) {
  const stars = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        x: ((i * 73 + 11) % 100) / 100,
        y: ((i * 41 + 7) % 100) / 100,
        r: 1 + ((i * 13) % 3),
      })),
    []
  );
  const twinkle = useSharedValue(0);
  useEffect(() => {
    twinkle.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [twinkle]);
  const twinkleStyle = useAnimatedStyle(() => ({ opacity: 0.3 + twinkle.value * 0.7 }));

  const ground = height * 0.86;
  const hills =
    `M0 ${ground} ` +
    `L0 ${height * 0.72} Q ${width * 0.15} ${height * 0.62} ${width * 0.3} ${height * 0.74} ` +
    `Q ${width * 0.45} ${height * 0.6} ${width * 0.62} ${height * 0.73} ` +
    `Q ${width * 0.8} ${height * 0.64} ${width} ${height * 0.72} L ${width} ${ground} Z`;
  const cliffW = Math.min(width, height) * 0.16;
  const cliff = `M ${start.x - cliffW} ${height} L ${start.x - cliffW * 0.85} ${start.y + 6} Q ${start.x} ${start.y - 8} ${start.x + cliffW * 0.8} ${start.y + 6} L ${start.x + cliffW * 0.95} ${height} Z`;
  const peakPath = `M ${peak.x - cliffW * 1.1} ${height} L ${peak.x - cliffW * 0.45} ${peak.y + 4} Q ${peak.x} ${peak.y - 10} ${peak.x + cliffW * 0.45} ${peak.y + 4} L ${peak.x + cliffW * 1.1} ${height} Z`;

  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient colors={['#070B2A', '#1E1B4B', '#312E81']} style={StyleSheet.absoluteFill} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        {stars.map((s, i) =>
          i % 3 ? (
            <Circle key={i} cx={s.x * width} cy={s.y * height * 0.75} r={s.r} fill="#FFFFFF" opacity={0.7} />
          ) : null
        )}
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, twinkleStyle]}>
        <Svg width={width} height={height}>
          {stars.map((s, i) =>
            i % 3 ? null : <Circle key={i} cx={s.x * width} cy={s.y * height * 0.75} r={s.r + 0.8} fill="#FDE68A" />
          )}
        </Svg>
      </Animated.View>

      {glow.map((g, i) => (
        <AuroraBand key={i} i={i} width={width} height={height} colors={colors} glow={g} />
      ))}

      {shoot > 0 ? <ShootingStar key={shoot} width={width} height={height} /> : null}

      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGradient id="aqIce" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#F8FAFC" />
            <Stop offset="1" stopColor="#A5B4FC" />
          </SvgGradient>
        </Defs>
        <Path d={hills} fill="#1E1B4B" opacity={0.9} />
        <Path
          d={`M0 ${ground - 4} Q ${width / 2} ${ground - 30} ${width} ${ground - 4} L ${width} ${height} L 0 ${height} Z`}
          fill="#C7D2FE"
        />
        <Path d={cliff} fill="url(#aqIce)" />
        <Path d={peakPath} fill="url(#aqIce)" />
      </Svg>
    </View>
  );
}

/** One ribbon of northern lights: faint until a word lights it; flares when extra bright. */
function AuroraBand({
  i,
  width,
  height,
  colors,
  glow,
}: {
  i: number;
  width: number;
  height: number;
  colors: [string, string];
  glow: number;
}) {
  const op = useSharedValue(0.07);
  const sway = useSharedValue(0);
  const flare = useSharedValue(1);
  useEffect(() => {
    sway.value = withRepeat(withTiming(1, { duration: 5200 + i * 1300, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [i, sway]);
  useEffect(() => {
    op.value = withTiming(glow === 0 ? 0.07 : glow === 1 ? 0.6 : 1, { duration: 900 });
    flare.value =
      glow === 2 ? withSequence(withTiming(1.35, { duration: 320 }), withDelay(200, withSpring(1.12))) : withSpring(1);
  }, [glow, op, flare]);
  const style = useAnimatedStyle(() => ({
    opacity: op.value,
    transform: [{ translateX: (sway.value - 0.5) * 70 }, { scaleY: flare.value }],
  }));

  const bandH = height * 0.3;
  const top = height * (0.02 + i * 0.12);
  // A wavy curtain: a rippling top edge, a softer bottom edge, faded by the gradient.
  const n = 8;
  const span = width + 160;
  const xs = Array.from({ length: n + 1 }, (_, k) => -80 + (span * k) / n);
  const topY = (k: number) => bandH * (0.25 + 0.16 * Math.sin(k * 1.3 + i * 2));
  const botY = (k: number) => bandH * (0.85 + 0.1 * Math.cos(k * 1.1 + i));
  let d = `M ${xs[0]} ${topY(0)}`;
  for (let k = 1; k <= n; k++) d += ` Q ${(xs[k - 1] + xs[k]) / 2} ${topY(k - 0.5) - bandH * 0.1} ${xs[k]} ${topY(k)}`;
  d += ` L ${xs[n]} ${botY(n)}`;
  for (let k = n - 1; k >= 0; k--)
    d += ` Q ${(xs[k + 1] + xs[k]) / 2} ${botY(k + 0.5) + bandH * 0.06} ${xs[k]} ${botY(k)}`;
  d += ' Z';
  const id = `aqBand${i}`;
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top, width, height: bandH }, style]} pointerEvents="none">
      <Svg width={width} height={bandH}>
        <Defs>
          <SvgGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors[i % 2]} stopOpacity={0} />
            <Stop offset="0.3" stopColor={colors[i % 2]} stopOpacity={0.9} />
            <Stop offset="1" stopColor={colors[(i + 1) % 2]} stopOpacity={0} />
          </SvgGradient>
        </Defs>
        <Path d={d} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** The extra-bright bonus: a shooting star streaks across the sky. */
function ShootingStar({ width, height }: { width: number; height: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 1200, easing: Easing.out(Easing.quad) });
  }, [t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.85 ? 1 : (1 - t.value) / 0.15,
    transform: [
      { translateX: -120 + t.value * (width + 240) },
      { translateY: height * 0.08 + t.value * height * 0.22 },
      { rotate: '14deg' },
    ],
  }));
  return (
    <Animated.View style={[styles.shoot, style]} pointerEvents="none">
      <LinearGradient
        colors={['rgba(255,255,255,0)', '#FDE68A']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.tail}
      />
      <View style={styles.head} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  glowText: {
    textShadowColor: 'rgba(167,243,208,0.9)',
    textShadowRadius: 18,
    textShadowOffset: { width: 0, height: 0 },
  },
  gems: { position: 'absolute', top: 0, left: 0, flexDirection: 'row', justifyContent: 'center', gap: 14 },
  gem: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  banner: { position: 'absolute', top: 62, left: 0, alignItems: 'center', paddingHorizontal: 40 },
  scroll: {
    position: 'absolute',
    top: 64,
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 30,
    paddingTop: 54,
    paddingBottom: 24,
    borderRadius: 36,
    backgroundColor: 'rgba(30,27,75,0.88)',
    borderWidth: 2,
    borderColor: 'rgba(199,210,254,0.45)',
    marginTop: 34,
  },
  scrollIcon: {
    position: 'absolute',
    top: -38,
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#FFFFFF',
  },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepDot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  goBtn: {
    marginTop: 12,
    minHeight: 72,
    minWidth: 220,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordFloat: { position: 'absolute', width: 440, alignItems: 'center' },
  fin: { position: 'absolute', left: 0, top: 0 },
  shoot: { position: 'absolute', left: 0, top: 0, flexDirection: 'row', alignItems: 'center' },
  tail: { width: 160, height: 4, borderRadius: 2 },
  head: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#FFFFFF', marginLeft: -4 },
});
