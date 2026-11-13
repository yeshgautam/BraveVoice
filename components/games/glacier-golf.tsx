// Glacier Golf: a six-hole mini-golf course on a frozen glacier. Drag on the ice to aim (the arrow
// starts pointing at the hole), then hold the mic and say the word — the longer you hold your
// breath-and-word, the harder the putt (a gentle mapping: even a quick word rolls a good way).
// Slow, steady speech (a long hold) or a smooth start gives a "Steady aim!" bonus that nudges the
// shot toward the hole. The ball slides on ice, bounces off snowbanks, ice blocks and igloos.
//
// Nobody gets stuck: from the third shot on a hole the cup turns magnetic and pulls the ball in,
// and on the fifth shot Fin's magic magnet glides it straight home. No par, no "over par" — just
// six flags to collect.

import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path, Polygon, Rect } from 'react-native-svg';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

/* ------------------------------------------------------------------ */
/* The course                                                           */
/* ------------------------------------------------------------------ */

type Pt = [number, number];
/** One hole, in 0–1 course coordinates. Blocks are [x0, y0, x1, y1]; igloos are [x, y, r] (r × the short side). */
type Hole = {
  name: string;
  tee: Pt;
  cup: Pt;
  blocks: [number, number, number, number][];
  igloos: [number, number, number][];
};

const HOLES: Hole[] = [
  { name: 'Frosty Straight', tee: [0.12, 0.5], cup: [0.86, 0.5], blocks: [], igloos: [] },
  { name: 'Ice Block Hop', tee: [0.12, 0.78], cup: [0.86, 0.24], blocks: [[0.42, 0.3, 0.56, 0.7]], igloos: [] },
  {
    name: 'Bank Shot Bay',
    tee: [0.15, 0.2],
    cup: [0.15, 0.8],
    blocks: [[0, 0.45, 0.64, 0.55]],
    igloos: [[0.86, 0.5, 0.08]],
  },
  {
    name: 'Igloo Alley',
    tee: [0.1, 0.5],
    cup: [0.9, 0.5],
    blocks: [],
    igloos: [
      [0.34, 0.27, 0.08],
      [0.34, 0.73, 0.08],
      [0.6, 0.5, 0.09],
      [0.78, 0.2, 0.06],
      [0.78, 0.8, 0.06],
    ],
  },
  {
    name: 'Zig-Zag Glacier',
    tee: [0.1, 0.15],
    cup: [0.9, 0.85],
    blocks: [
      [0.3, 0, 0.37, 0.62],
      [0.63, 0.38, 0.7, 1],
    ],
    igloos: [],
  },
  {
    name: 'Summit Green',
    tee: [0.5, 0.88],
    cup: [0.5, 0.13],
    blocks: [
      [0.16, 0.52, 0.42, 0.6],
      [0.58, 0.52, 0.84, 0.6],
    ],
    igloos: [[0.5, 0.36, 0.07]],
  },
];

const BANK = 26; // snowbank wall thickness around the course
const FRICTION = 1.15; // exponential slow-down per second (ice is slippery)
const DRAG = 55; // plus a gentle constant slow-down, pt/s²
const STOP_SPEED = 14;
const MAGNET_FROM = 2; // shots already taken on this hole before the cup turns magnetic
const MAGIC_FROM = 4; // …and before Fin's magic magnet glides it in
const FULL_HOLD_MS = 2600; // a hold this long is a full-power putt
const ROLL_MAX_MS = 7000;

type Rect4 = { x0: number; y0: number; x1: number; y1: number };
type Geo = {
  w: number;
  h: number;
  ball: number;
  cupR: number;
  tee: { x: number; y: number };
  cup: { x: number; y: number };
  blocks: Rect4[];
  igloos: { x: number; y: number; r: number }[];
};

function courseGeo(hole: Hole, w: number, h: number): Geo {
  const fx = (v: number) => BANK + v * (w - BANK * 2);
  const fy = (v: number) => BANK + v * (h - BANK * 2);
  const short = Math.min(w, h);
  const ball = Math.max(18, short * 0.028);
  return {
    w,
    h,
    ball,
    cupR: ball * 1.9,
    tee: { x: fx(hole.tee[0]), y: fy(hole.tee[1]) },
    cup: { x: fx(hole.cup[0]), y: fy(hole.cup[1]) },
    blocks: hole.blocks.map(([a, b, c, d]) => ({ x0: fx(a), y0: fy(b), x1: fx(c), y1: fy(d) })),
    igloos: hole.igloos.map(([x, y, r]) => ({ x: fx(x), y: fy(y), r: r * short })),
  };
}

type Phase = 'aim' | 'rolling' | 'sunk';

export default function GlacierGolf({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Drag on the ice to aim, then hold the mic and say the word!');
  const [words, setWords] = useState(() => pickWords(40));
  const [wordIx, setWordIx] = useState(0);
  const [holeIx, setHoleIx] = useState(0);
  const [shots, setShots] = useState(0); // on this hole
  const [phase, setPhase] = useState<Phase>('aim');
  const [flags, setFlags] = useState<number[]>([]); // shots taken on each finished hole
  const [aim, setAim] = useState(0); // radians
  const [note, setNote] = useState<{ id: number; text: string } | null>(null);
  const [won, setWon] = useState(false);

  const w = area.width;
  const h = area.height;
  const geo = useMemo(() => courseGeo(HOLES[holeIx], w, h), [holeIx, w, h]);
  const geoRef = useRef(geo);
  geoRef.current = geo;

  const bx = useSharedValue(geo.tee.x);
  const by = useSharedValue(geo.tee.y);
  const ballScale = useSharedValue(1);
  const charge = useSharedValue(0);
  const aimSv = useSharedValue(0);
  const magnetOn = useSharedValue(0);

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const frame = useRef<number | null>(null);
  const lastBump = useRef(0);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  const stopAll = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (frame.current != null) cancelAnimationFrame(frame.current);
    frame.current = null;
  };
  useEffect(() => stopAll, []);

  const aimAtCup = useCallback(
    (x: number, y: number, g: Geo) => {
      const a = Math.atan2(g.cup.y - y, g.cup.x - x);
      setAim(a);
      aimSv.value = a;
    },
    [aimSv]
  );

  // New hole: ball on the tee, pointing at the cup.
  useEffect(() => {
    stopAll();
    bx.value = geo.tee.x;
    by.value = geo.tee.y;
    ballScale.value = withSpring(1);
    magnetOn.value = 0;
    aimAtCup(geo.tee.x, geo.tee.y, geo);
    setPhase('aim');
    setShots(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo]);

  // Breath meter: while the mic is held, the putt charges up.
  useEffect(() => {
    if (voice.listening && phase === 'aim')
      charge.value = withTiming(1, { duration: FULL_HOLD_MS, easing: Easing.linear });
    else if (!voice.listening) charge.value = withTiming(0, { duration: 250 });
  }, [voice.listening, phase, charge]);

  const reset = useCallback(() => {
    stopAll();
    setWords(pickWords(40));
    setWordIx(0);
    setFlags([]);
    setWon(false);
    setNote(null);
    setHoleIx(0);
    fin.say('Fresh course! Aim and say the word!', 'wave');
  }, [fin]);

  const showNote = (text: string) => {
    const id = Date.now();
    setNote({ id, text });
    later(() => setNote((n) => (n?.id === id ? null : n)), 1800);
  };

  /* ------------------------------ sinking ------------------------------ */

  const sink = (taken: number) => {
    setPhase('sunk');
    const g = geoRef.current;
    bx.value = withTiming(g.cup.x, { duration: 160 });
    by.value = withTiming(g.cup.y, { duration: 160 });
    ballScale.value = withTiming(0, { duration: 380, easing: Easing.in(Easing.quad) });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const done = [...flags, taken];
    setFlags(done);
    showNote(taken === 1 ? 'HOLE IN ONE!' : 'In the hole!');
    if (done.length >= HOLES.length) {
      fin.cheer('You played the whole glacier!');
      later(() => setWon(true), 1800);
    } else {
      fin.cheer(taken === 1 ? 'Hole in one! Wow!' : `Sunk it! On to hole ${done.length + 1}!`);
      later(() => setHoleIx((i) => i + 1), 1900);
    }
  };

  /* ------------------------------ physics ------------------------------ */

  const roll = (speed: number, angle: number, taken: number, magnet: boolean) => {
    const g = geoRef.current;
    const s = { x: bx.value, y: by.value, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
    const started = Date.now();
    let last = started;
    const r = g.ball;

    const bump = () => {
      const now = Date.now();
      if (now - lastBump.current > 140) {
        lastBump.current = now;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    };

    const step = (dt: number): 'roll' | 'stop' | 'sink' => {
      // Pull of the cup: always a gentle lip pull nearby; everywhere once the magnet is on.
      const dxc = g.cup.x - s.x;
      const dyc = g.cup.y - s.y;
      const dc = Math.hypot(dxc, dyc) || 1;
      const pull = magnet ? 900 : dc < g.cupR * 2.4 ? 420 : 0;
      s.vx += (dxc / dc) * pull * dt;
      s.vy += (dyc / dc) * pull * dt;

      // Ice friction.
      const damp = Math.exp(-(magnet ? FRICTION * 0.8 : FRICTION) * dt);
      s.vx *= damp;
      s.vy *= damp;
      const sp = Math.hypot(s.vx, s.vy);
      if (sp > 0) {
        const k = Math.max(0, sp - DRAG * dt) / sp;
        s.vx *= k;
        s.vy *= k;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      // Snowbanks.
      const e = 0.78;
      if (s.x < BANK + r) {
        s.x = BANK + r;
        s.vx = Math.abs(s.vx) * e;
        bump();
      } else if (s.x > g.w - BANK - r) {
        s.x = g.w - BANK - r;
        s.vx = -Math.abs(s.vx) * e;
        bump();
      }
      if (s.y < BANK + r) {
        s.y = BANK + r;
        s.vy = Math.abs(s.vy) * e;
        bump();
      } else if (s.y > g.h - BANK - r) {
        s.y = g.h - BANK - r;
        s.vy = -Math.abs(s.vy) * e;
        bump();
      }

      // Ice blocks: push out along the nearest face and bounce.
      for (const b of g.blocks) {
        const cx = Math.max(b.x0, Math.min(s.x, b.x1));
        const cy = Math.max(b.y0, Math.min(s.y, b.y1));
        let nx = s.x - cx;
        let ny = s.y - cy;
        let d = Math.hypot(nx, ny);
        if (d >= r) continue;
        if (d === 0) {
          // Centre inside the block: leave through the closest side.
          const opts = [
            [s.x - b.x0, -1, 0],
            [b.x1 - s.x, 1, 0],
            [s.y - b.y0, 0, -1],
            [b.y1 - s.y, 0, 1],
          ].sort((p, q) => p[0] - q[0]);
          nx = opts[0][1];
          ny = opts[0][2];
          s.x = nx ? (nx < 0 ? b.x0 - r : b.x1 + r) : s.x;
          s.y = ny ? (ny < 0 ? b.y0 - r : b.y1 + r) : s.y;
          d = 1;
        } else {
          nx /= d;
          ny /= d;
          s.x = cx + nx * r;
          s.y = cy + ny * r;
        }
        const vn = s.vx * nx + s.vy * ny;
        if (vn < 0) {
          s.vx -= (1 + e) * vn * nx;
          s.vy -= (1 + e) * vn * ny;
          bump();
        }
      }

      // Igloos: round and bouncy.
      for (const ig of g.igloos) {
        const dx = s.x - ig.x;
        const dy = s.y - ig.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d >= ig.r + r) continue;
        const nx = dx / d;
        const ny = dy / d;
        s.x = ig.x + nx * (ig.r + r);
        s.y = ig.y + ny * (ig.r + r);
        const vn = s.vx * nx + s.vy * ny;
        if (vn < 0) {
          s.vx -= 1.9 * vn * nx;
          s.vy -= 1.9 * vn * ny;
          bump();
        }
      }

      // The cup is generous: roll over it at any sensible speed and it drops.
      const speedNow = Math.hypot(s.vx, s.vy);
      const dCup = Math.hypot(g.cup.x - s.x, g.cup.y - s.y);
      if (dCup < g.cupR && speedNow < 1300) return 'sink';
      if (speedNow < STOP_SPEED) return 'stop';
      return 'roll';
    };

    const tick = () => {
      const now = Date.now();
      const dt = Math.min(0.034, (now - last) / 1000);
      last = now;
      let res: 'roll' | 'stop' | 'sink' = 'roll';
      for (let k = 0; k < 4 && res === 'roll'; k++) res = step(dt / 4);
      bx.value = s.x;
      by.value = s.y;
      if (res === 'roll' && now - started > ROLL_MAX_MS) res = 'stop';
      if (res === 'sink') {
        frame.current = null;
        sink(taken);
      } else if (res === 'stop') {
        frame.current = null;
        setPhase('aim');
        aimAtCup(s.x, s.y, g);
        if (taken >= MAGNET_FROM) magnetOn.value = withTiming(1, { duration: 300 });
        fin.say(
          taken >= MAGIC_FROM
            ? 'Next shot, my magic magnet helps!'
            : taken >= MAGNET_FROM
              ? 'The cup is magnetic now — it pulls the ball in!'
              : 'Nice roll! Aim and go again!',
          'encourage'
        );
      } else frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  /** Fin's magic magnet: the ball floats straight into the cup. */
  const magicGlide = (taken: number) => {
    const g = geoRef.current;
    bx.value = withTiming(g.cup.x, { duration: 1300, easing: Easing.inOut(Easing.cubic) });
    by.value = withTiming(g.cup.y, { duration: 1300, easing: Easing.inOut(Easing.cubic) });
    later(() => sink(taken), 1350);
  };

  /* ------------------------------ a shot ------------------------------ */

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const { heldMs, smoothStart } = voice.lastAttempt();
    const g = geoRef.current;
    const taken = shots + 1;
    setShots(taken);
    setWordIx((i) => i + 1);
    setPhase('rolling');

    if (shots >= MAGIC_FROM) {
      fin.set('cheer', "Fin's magic magnet!", 1800);
      showNote('✨ Magic magnet!');
      return magicGlide(taken);
    }

    // Power: a gentle ramp — a quick word still rolls nicely, a long breath rolls far.
    const power = Math.min(1, 0.32 + 0.68 * (heldMs / FULL_HOLD_MS));
    const diag = Math.hypot(g.w, g.h);
    const speed = power * diag * 1.45;

    // Steady aim bonus (slow speech / smooth start): nudge the putt toward the cup.
    let angle = aim;
    const steady = heldMs >= 1500 || smoothStart;
    if (steady) {
      const toCup = Math.atan2(g.cup.y - by.value, g.cup.x - bx.value);
      let diff = toCup - angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) < Math.PI / 3) angle += diff * 0.6;
      showNote(smoothStart ? '⭐ Smooth start — steady aim!' : '⭐ Slow and steady — great aim!');
    }
    fin.set('cheer', power > 0.8 ? 'Big putt!' : 'Nice putt!', 1600);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    roll(speed, angle, taken, shots >= MAGNET_FROM);
  };

  /* ------------------------------ aiming ------------------------------ */

  const aimAt = (x: number, y: number) => {
    if (phase !== 'aim' || voice.listening) return;
    const a = Math.atan2(y - by.value, x - bx.value);
    setAim(a);
    aimSv.value = a;
  };

  const ballStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: bx.value - geo.ball }, { translateY: by.value - geo.ball }, { scale: ballScale.value }],
  }));
  const arrowStyle = useAnimatedStyle(() => ({
    width: geo.ball * 4 + charge.value * Math.min(w, h) * 0.38,
    transform: [{ translateX: bx.value }, { translateY: by.value - 14 }, { rotate: `${aimSv.value}rad` }],
  }));
  const ringStyle = useAnimatedStyle(() => {
    const s = 1 + charge.value * 1.8 + voice.level.value * 0.4;
    return {
      opacity: charge.value > 0.01 ? 0.55 : 0,
      transform: [{ translateX: bx.value - geo.ball * 2 }, { translateY: by.value - geo.ball * 2 }, { scale: s }],
    };
  });

  const word = words[wordIx % words.length];
  const canShoot = phase === 'aim' && !won;
  const hole = HOLES[holeIx];

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`Hole ${Math.min(holeIx + 1, HOLES.length)} / ${HOLES.length}`}
      scene={<Glacier width={area.fullWidth} height={area.fullHeight} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={canShoot ? word : null}
            enabled={canShoot}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={phase === 'sunk' ? 'In the hole!' : 'Rolling…'}
          />
        )
      }>
      <View
        style={{ width: w, height: h }}
        onStartShouldSetResponder={() => phase === 'aim'}
        onMoveShouldSetResponder={() => phase === 'aim'}
        onResponderGrant={(e) => aimAt(e.nativeEvent.pageX - area.x, e.nativeEvent.pageY - area.y)}
        onResponderMove={(e) => aimAt(e.nativeEvent.pageX - area.x, e.nativeEvent.pageY - area.y)}>
        <Animated.View
          key={holeIx}
          entering={FadeIn.duration(400)}
          style={StyleSheet.absoluteFill}
          pointerEvents="none">
          <Snowbanks w={w} h={h} />
          {/* tee mat */}
          <View
            style={[
              styles.tee,
              {
                left: geo.tee.x - geo.ball * 2,
                top: geo.tee.y - geo.ball * 2,
                width: geo.ball * 4,
                height: geo.ball * 4,
              },
            ]}
          />
          {geo.blocks.map((b, i) => (
            <IceBlock key={i} rect={b} />
          ))}
          {geo.igloos.map((ig, i) => (
            <Igloo key={i} x={ig.x} y={ig.y} r={ig.r} />
          ))}
          <Cup x={geo.cup.x} y={geo.cup.y} r={geo.cupR} magnet={magnetOn} />
        </Animated.View>

        {/* aim arrow + breath ring */}
        {phase === 'aim' ? (
          <Animated.View pointerEvents="none" style={[styles.arrow, arrowStyle]}>
            <View style={[styles.arrowDots, { paddingLeft: geo.ball + 10 }]}>
              {Array.from({ length: 26 }, (_, i) => (
                <View key={i} style={styles.dot} />
              ))}
            </View>
            <Svg width={28} height={28} viewBox="0 0 28 28" style={styles.arrowHead}>
              <Polygon points="0,2 28,14 0,26 6,14" fill="#0369A1" />
            </Svg>
          </Animated.View>
        ) : null}
        <Animated.View
          pointerEvents="none"
          style={[styles.ring, { width: geo.ball * 4, height: geo.ball * 4, borderRadius: geo.ball * 2 }, ringStyle]}
        />
        <Animated.View
          pointerEvents="none"
          style={[styles.ball, { width: geo.ball * 2, height: geo.ball * 2 }, ballStyle]}>
          <Svg width={geo.ball * 2} height={geo.ball * 2} viewBox="0 0 40 40">
            <Circle cx={20} cy={22} r={18} fill="#0F172A" opacity={0.15} />
            <Circle cx={20} cy={20} r={18} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1.5} />
            {[
              [13, 13],
              [22, 11],
              [28, 18],
              [12, 23],
              [20, 28],
              [28, 27],
            ].map(([x, y], i) => (
              <Circle key={i} cx={x} cy={y} r={1.8} fill="#CBD5E1" />
            ))}
            <Circle cx={14} cy={12} r={4} fill="#FFFFFF" />
          </Svg>
        </Animated.View>

        {/* hole name + flags collected */}
        <View pointerEvents="none" style={[styles.hud, { width: w }]}>
          <View style={styles.holeName}>
            <T size={22} weight="fun" color="#0369A1">
              {`Hole ${holeIx + 1}: ${hole.name}`}
            </T>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {HOLES.map((_, i) => (
                <MiniFlag key={i} got={i < flags.length} />
              ))}
            </View>
          </View>
        </View>
        {note ? (
          <Animated.View
            key={note.id}
            entering={ZoomIn.springify().damping(9)}
            exiting={FadeOut.duration(200)}
            pointerEvents="none"
            style={[styles.note, { top: h * 0.4, width: w }]}>
            <T size={48} weight="fun" color="#FFFFFF" style={styles.noteText}>
              {note.text}
            </T>
          </Animated.View>
        ) : null}
      </View>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ */
/* Course pieces                                                        */
/* ------------------------------------------------------------------ */

/** Fat, lumpy snowbanks around the course edge — the walls the ball bounces off. */
function Snowbanks({ w, h }: { w: number; h: number }) {
  const lumps = (len: number) => Math.max(4, Math.round(len / 70));
  const edge = (horizontal: boolean, len: number) => (
    <View style={{ flexDirection: horizontal ? 'row' : 'column', flex: 1 }}>
      {Array.from({ length: lumps(len) }, (_, i) => (
        <View key={i} style={[styles.lump, horizontal ? { marginHorizontal: -6 } : { marginVertical: -6 }]} />
      ))}
    </View>
  );
  return (
    <>
      <View style={[styles.bank, { left: 0, top: 0, width: w, height: BANK }]}>{edge(true, w)}</View>
      <View style={[styles.bank, { left: 0, top: h - BANK, width: w, height: BANK }]}>{edge(true, w)}</View>
      <View style={[styles.bank, { left: 0, top: 0, width: BANK, height: h }]}>{edge(false, h)}</View>
      <View style={[styles.bank, { left: w - BANK, top: 0, width: BANK, height: h }]}>{edge(false, h)}</View>
    </>
  );
}

function IceBlock({ rect }: { rect: Rect4 }) {
  const bw = rect.x1 - rect.x0;
  const bh = rect.y1 - rect.y0;
  return (
    <View style={[styles.block, { left: rect.x0, top: rect.y0, width: bw, height: bh }]}>
      <LinearGradient colors={['#E0F7FF', '#7DD3FC', '#38BDF8']} style={StyleSheet.absoluteFill} />
      <Svg width={bw} height={bh} style={StyleSheet.absoluteFill}>
        <Path
          d={`M${bw * 0.15} ${bh * 0.1} L${bw * 0.35} ${bh * 0.45} L${bw * 0.25} ${bh * 0.8} M${bw * 0.7} ${bh * 0.2} L${
            bw * 0.6
          } ${bh * 0.55}`}
          stroke="#FFFFFF"
          strokeWidth={3}
          opacity={0.7}
          fill="none"
        />
      </Svg>
    </View>
  );
}

/** An igloo seen from above: a domed snow-brick circle with a little tunnel. */
function Igloo({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <Svg
      width={r * 2.6}
      height={r * 2.6}
      viewBox="-130 -130 260 260"
      style={{ position: 'absolute', left: x - r * 1.3, top: y - r * 1.3 }}>
      <Rect x={-36} y={70} width={72} height={60} rx={20} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={5} />
      <Circle cx={0} cy={6} r={100} fill="#0F172A" opacity={0.08} />
      <Circle cx={0} cy={0} r={100} fill="#FFFFFF" stroke="#7DD3FC" strokeWidth={6} />
      <G stroke="#BAE6FD" strokeWidth={4} fill="none">
        <Circle cx={0} cy={0} r={68} />
        <Circle cx={0} cy={0} r={36} />
        <Path d="M0 -100 V-68 M70 -70 L48 -48 M100 0 H68 M-70 -70 L-48 -48 M-100 0 H-68 M0 68 V100 M48 48 L70 70 M-48 48 L-70 70" />
      </G>
      <Circle cx={-20} cy={-28} r={14} fill="#FFFFFF" />
    </Svg>
  );
}

function Cup({ x, y, r, magnet }: { x: number; y: number; r: number; magnet: SharedValue<number> }) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withRepeat(withSequence(withTiming(1, { duration: 700 }), withTiming(0, { duration: 700 })), -1);
  }, [pulse]);
  const glow = useAnimatedStyle(() => ({
    opacity: magnet.value * (0.35 + pulse.value * 0.35),
    transform: [{ scale: 1.6 + pulse.value * 0.6 }],
  }));
  const flagH = r * 4;
  return (
    <>
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: x - r,
            top: y - r,
            width: r * 2,
            height: r * 2,
            borderRadius: r,
            backgroundColor: '#A855F7',
          },
          glow,
        ]}
      />
      <View
        style={{
          position: 'absolute',
          left: x - r,
          top: y - r,
          width: r * 2,
          height: r * 2,
          borderRadius: r,
          backgroundColor: '#0C4A6E',
          borderWidth: 4,
          borderColor: '#E0F2FE',
        }}
      />
      {/* the flag leans out of the cup */}
      <Svg
        width={flagH}
        height={flagH}
        viewBox="0 0 100 100"
        style={{ position: 'absolute', left: x - 4, top: y - flagH + 6 }}>
        <Rect x={2} y={8} width={5} height={90} rx={2} fill="#475569" />
        <Path d="M7 10 L70 24 L7 40 Z" fill="#F43F5E" />
        <Circle cx={4.5} cy={8} r={5} fill="#FDE047" />
      </Svg>
    </>
  );
}

function MiniFlag({ got }: { got: boolean }) {
  return (
    <Svg width={26} height={30} viewBox="0 0 26 30">
      <Rect x={3} y={2} width={3} height={27} rx={1.5} fill={got ? '#475569' : '#CBD5E1'} />
      <Path d="M6 3 L24 9 L6 15 Z" fill={got ? '#F43F5E' : '#E2E8F0'} />
    </Svg>
  );
}

/** The glacier, edge to edge: pale ice with frosty cracks, sparkles, and a slice of sea at the edges. */
function Glacier({ width: W, height: H }: { width: number; height: number }) {
  const sparkles = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => ({ x: ((i * 137) % 100) / 100, y: ((i * 61) % 100) / 100, s: 3 + (i % 4) })),
    []
  );
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={['#E0F2FE', '#F0F9FF', '#CFFAFE']} style={StyleSheet.absoluteFill} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        {/* sea peeking in at the corners */}
        <Path d={`M0 0 H${W * 0.22} Q${W * 0.1} ${H * 0.06} 0 ${H * 0.14} Z`} fill="#38BDF8" opacity={0.7} />
        <Path d={`M${W} ${H} H${W * 0.7} Q${W * 0.9} ${H * 0.94} ${W} ${H * 0.82} Z`} fill="#38BDF8" opacity={0.7} />
        <G stroke="#BAE6FD" strokeWidth={3} fill="none" opacity={0.9}>
          <Path
            d={`M${W * 0.05} ${H * 0.4} L${W * 0.2} ${H * 0.48} L${W * 0.28} ${H * 0.44} L${W * 0.42} ${H * 0.56}`}
          />
          <Path d={`M${W * 0.55} ${H * 0.1} L${W * 0.62} ${H * 0.28} L${W * 0.74} ${H * 0.33}`} />
          <Path d={`M${W * 0.3} ${H * 0.85} L${W * 0.45} ${H * 0.78} L${W * 0.5} ${H * 0.92}`} />
          <Path d={`M${W * 0.8} ${H * 0.55} L${W * 0.92} ${H * 0.62}`} />
        </G>
        {sparkles.map((p, i) => (
          <Path
            key={i}
            d={`M${p.x * W} ${p.y * H - p.s * 2} L${p.x * W + p.s * 0.6} ${p.y * H} L${p.x * W} ${p.y * H + p.s * 2} L${
              p.x * W - p.s * 0.6
            } ${p.y * H} Z`}
            fill="#FFFFFF"
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  bank: { position: 'absolute', overflow: 'visible' },
  lump: {
    flex: 1,
    borderRadius: 40,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#DBEAFE',
    shadowColor: '#0C4A6E',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  tee: {
    position: 'absolute',
    borderRadius: 14,
    backgroundColor: 'rgba(244,63,94,0.22)',
    borderWidth: 3,
    borderColor: '#F43F5E',
  },
  block: { position: 'absolute', borderRadius: 14, overflow: 'hidden', borderWidth: 3, borderColor: '#0EA5E9' },
  arrow: {
    position: 'absolute',
    left: 0,
    top: 0,
    height: 28,
    transformOrigin: [0, 14, 0],
    flexDirection: 'row',
    alignItems: 'center',
  },
  arrowDots: { flex: 1, flexDirection: 'row', overflow: 'hidden', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#0369A1' },
  arrowHead: { marginLeft: -2 },
  ring: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderWidth: 6,
    borderColor: '#38BDF8',
    backgroundColor: 'rgba(56,189,248,0.15)',
  },
  ball: { position: 'absolute', left: 0, top: 0 },
  hud: { position: 'absolute', left: 0, top: BANK + 8, alignItems: 'center' },
  holeName: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  note: { position: 'absolute', left: 0, alignItems: 'center' },
  noteText: { textShadowColor: 'rgba(3,105,161,0.9)', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 8 },
});
