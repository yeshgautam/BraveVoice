// Deep Sea Dive: Fin stands on an ice floe above a deep blue sea with treasure scattered all the
// way down to a chest on the seabed. Say the word and Fin dives: every word reaches at least the
// next treasure. Stretchy speech is his air — hold the word longer and the air tank fills, so the
// same dive swims on to one or two bonus treasures deeper down. Then he floats gently back up and
// adds his finds to the pile on the floe (no running out of air, no danger). Bring up the chest
// from the very bottom to win.

import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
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
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { Character, CharacterAction } from '@/components/characters/character';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

type Kind = 'shell' | 'star' | 'coin' | 'pearl' | 'gem' | 'bottle' | 'crown' | 'chest';
const TREASURES: { kind: Kind; name: string }[] = [
  { kind: 'shell', name: 'a seashell' },
  { kind: 'star', name: 'a starfish' },
  { kind: 'coin', name: 'a gold coin' },
  { kind: 'pearl', name: 'a pearl' },
  { kind: 'gem', name: 'a sparkly gem' },
  { kind: 'bottle', name: 'a message in a bottle' },
  { kind: 'crown', name: 'a crown' },
  { kind: 'chest', name: 'the TREASURE CHEST' },
];
const GOAL = TREASURES.length;
// Across the sea (fraction of the play width) so the dives zig-zag.
const XS = [0.62, 0.38, 0.74, 0.46, 0.82, 0.34, 0.66, 0.5];
// Air: holding the word this long carries the dive on to 1 or 2 bonus treasures.
const AIR_AT = [0, 2000, 3200];
const AIR_MAX = AIR_AT[AIR_AT.length - 1];

export default function DeepSeaDive({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the word and Fin dives for treasure!');
  const [words, setWords] = useState(() => pickWords(40));
  const [wordIx, setWordIx] = useState(0);
  const [taken, setTaken] = useState(0); // treasures picked up (some may still be on the way up)
  const [banked, setBanked] = useState(0); // treasures on the pile
  const [diving, setDiving] = useState(false);
  const [won, setWon] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  // The sea fills the play rect: surface near the top, seabed along the bottom.
  const w = area.width;
  const h = area.height;
  const surfaceY = h * 0.15;
  const bedY = h * 0.94;
  const finSize = Math.max(110, Math.min(w, h) * 0.17);
  const item = Math.max(70, Math.min(110, ((bedY - surfaceY) / GOAL) * 1.05));
  const spot = useCallback(
    (k: number) => ({ x: w * XS[k], y: surfaceY + ((bedY - surfaceY - item * 0.5) * (k + 1)) / GOAL }),
    [w, surfaceY, bedY, item]
  );
  const home = useMemo(() => ({ x: w * 0.12, y: surfaceY - finSize * 0.36 }), [w, surfaceY, finSize]);

  const fx = useSharedValue(home.x);
  const fy = useSharedValue(home.y);
  const rot = useSharedValue(0);
  useEffect(() => {
    if (diving) return;
    fx.value = home.x;
    fy.value = home.y;
  }, [home, diving, fx, fy]);

  // The air tank fills while the mic is held.
  const air = useSharedValue(0);
  useEffect(() => {
    if (voice.listening) {
      air.value = 0;
      air.value = withTiming(AIR_MAX, { duration: AIR_MAX, easing: Easing.linear });
    } else cancelAnimation(air);
  }, [voice.listening, air]);

  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout);
    setWords(pickWords(40));
    setWordIx(0);
    setTaken(0);
    setBanked(0);
    setDiving(false);
    setWon(false);
    air.value = 0;
    fin.say('The treasure is back on the seabed. Dive in!', 'wave');
  }, [fin, air]);

  const onResult = (said: boolean) => {
    if (!said) {
      air.value = withTiming(0);
      return fin.retry();
    }
    const { heldMs, smoothStart } = voice.lastAttempt();
    // Always the next treasure; stretchy speech (and a smooth start) swims on to bonus ones.
    const bonus = Math.min(2, AIR_AT.filter((at) => at > 0 && heldMs >= at).length + (smoothStart ? 1 : 0));
    const from = taken;
    const to = Math.min(GOAL, from + 1 + bonus); // exclusive
    setWordIx((i) => i + 1);
    setDiving(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    fin.set('jump', bonus ? 'Big breath — a deep dive!' : 'Splash! Down he goes!');

    // Path: hop off the floe into the water, then treasure to treasure.
    const pts = [{ x: w * 0.44, y: surfaceY + finSize * 0.2 }];
    for (let k = from; k < to; k++) pts.push(spot(k));
    const durs: number[] = [];
    let prev = { x: fx.value, y: fy.value };
    for (const p of pts) {
      durs.push(Math.max(420, Math.min(950, Math.hypot(p.x - prev.x, p.y - prev.y) * 2.4)));
      prev = p;
    }
    const swim = (i: number) => ({ duration: durs[i], easing: Easing.inOut(Easing.quad) });
    // Then a slow, gentle float up, and a hop back onto the floe.
    const up = { x: prev.x, y: surfaceY + finSize * 0.1 };
    const floatMs = 1500 + (to - from) * 350;
    fx.value = withSequence(
      ...pts.map((p, i) => withTiming(p.x, swim(i))),
      withTiming(up.x + 30, { duration: floatMs, easing: Easing.inOut(Easing.sin) }),
      withTiming(home.x, { duration: 650, easing: Easing.out(Easing.quad) })
    );
    fy.value = withSequence(
      ...pts.map((p, i) => withTiming(p.y, swim(i))),
      withTiming(up.y, { duration: floatMs, easing: Easing.out(Easing.quad) }),
      withTiming(home.y - finSize * 0.3, { duration: 380, easing: Easing.out(Easing.quad) }),
      withSpring(home.y, { damping: 9 })
    );
    rot.value = withSequence(
      withTiming(28, { duration: 300 }),
      withDelay(
        durs.reduce((a, b) => a + b, 0) - 300,
        withSequence(
          withTiming(-10, { duration: 500 }),
          withRepeat(withTiming(8, { duration: 500, easing: Easing.inOut(Easing.sin) }), 3, true)
        )
      ),
      withTiming(0, { duration: 400 })
    );

    // Pick each treasure up as Fin reaches it.
    let t = 0;
    durs.forEach((d, i) => {
      t += d;
      if (i === 0) return;
      const k = from + i - 1;
      later(() => {
        setTaken(k + 1);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        fin.set('cheer', k === GOAL - 1 ? 'The treasure chest!' : `Got ${TREASURES[k].name}!`);
      }, t);
    });
    later(() => fin.set('proud', 'Floating up nice and slow…'), t + 200);
    later(
      () => {
        setBanked(to);
        setDiving(false);
        air.value = withTiming(0);
        if (to >= GOAL) {
          fin.cheer('Fin brought up the treasure chest!');
          later(() => setWon(true), 1400);
        } else if (to - from > 1) fin.cheer(`Stretchy speech! ${to - from} treasures in one dive!`);
        else fin.cheer(to === GOAL - 1 ? 'Only the chest is left!' : 'Treasure! Dive again!');
      },
      t + floatMs + 1100
    );
  };

  const word = words[wordIx % words.length];
  const canTalk = !diving && !won && taken < GOAL;

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      sideFin={false}
      progress={`${taken} / ${GOAL}`}
      scene={<Ocean width={area.fullWidth} height={area.fullHeight} surface={area.y + surfaceY} bed={area.y + bedY} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <View
            style={{
              alignItems: 'center',
              gap: 12,
              flexDirection: area.fullWidth > area.fullHeight ? 'column' : 'row',
            }}>
            <AirTank air={air} />
            <MicButton
              word={canTalk ? word : null}
              enabled={canTalk}
              say={voice.say}
              listening={voice.listening}
              onResult={onResult}
              hint={taken >= GOAL ? 'Treasure!' : 'Diving…'}
            />
          </View>
        )
      }>
      <View style={{ width: w, height: h }}>
        {/* the treasures still down there; the ones this breath can reach glow */}
        {TREASURES.map((tr, k) =>
          k < taken ? null : (
            <Treasure
              key={k}
              kind={tr.kind}
              size={k === GOAL - 1 ? item * 1.35 : item}
              {...spot(k)}
              glowAt={k - taken < AIR_AT.length && canTalk ? AIR_AT[k - taken] : -1}
              air={air}
            />
          )
        )}

        {/* Fin's floe with the treasure pile */}
        <View
          style={{ position: 'absolute', left: -area.x - 10, top: surfaceY - item * 0.32, width: w * 0.38 + area.x }}>
          <Svg width="100%" height={item * 0.9} viewBox="0 0 300 80" preserveAspectRatio="none">
            <Path d="M0 18 Q150 4 300 22 L280 60 Q150 76 0 64 Z" fill="#BFE3F7" />
            <Path d="M0 18 Q150 4 300 22 L296 32 Q150 18 0 30 Z" fill="#FFFFFF" />
          </Svg>
        </View>
        <Pile n={banked} x={w * 0.26} y={surfaceY - item * 0.2} size={item * 0.55} />

        <Diver
          x={fx}
          y={fy}
          rot={rot}
          size={finSize}
          action={fin.mood.action}
          outfit={game.outfit}
          level={voice.level}
        />
        {diving ? <BubbleTrail x={fx} y={fy} /> : null}
      </View>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces                                                               */
/* ------------------------------------------------------------------ */

/** Fin in the water, tilting as he swims; little breath bubbles rise while the mic hears him. */
function Diver({
  x,
  y,
  rot,
  size,
  action,
  outfit,
  level,
}: {
  x: SharedValue<number>;
  y: SharedValue<number>;
  rot: SharedValue<number>;
  size: number;
  action: CharacterAction;
  outfit: GameInfo['outfit'];
  level: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value - size / 2 }, { translateY: y.value - size / 2 }, { rotate: `${rot.value}deg` }],
  }));
  const breath = useAnimatedStyle(() => ({
    opacity: Math.min(1, level.value * 3),
    transform: [{ translateY: -level.value * 30 }, { scale: 0.6 + level.value * 1.2 }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.abs, { width: size, height: size }, style]}>
      <Character kind="fin" size={size} action={action} outfit={outfit} />
      <Animated.View style={[styles.abs, { left: size * 0.62, top: size * 0.02 }, breath]}>
        <Svg width={40} height={40} viewBox="0 0 40 40">
          <Circle cx={12} cy={28} r={8} fill="#E0F7FF" opacity={0.9} stroke="#FFFFFF" strokeWidth={2} />
          <Circle cx={28} cy={12} r={6} fill="#E0F7FF" opacity={0.9} stroke="#FFFFFF" strokeWidth={2} />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

/** Bubbles that pop out behind Fin while he swims, wobble up and fade. */
function BubbleTrail({ x, y }: { x: SharedValue<number>; y: SharedValue<number> }) {
  const [bubbles, setBubbles] = useState<{ id: number; x: number; y: number; r: number }[]>([]);
  useEffect(() => {
    let id = 0;
    const timer = setInterval(() => {
      id += 1;
      const b = { id, x: x.value + (Math.random() - 0.5) * 30, y: y.value - 20, r: 6 + Math.random() * 10 };
      setBubbles((list) => [...list.slice(-11), b]);
    }, 220);
    return () => clearInterval(timer);
  }, [x, y]);
  return (
    <>
      {bubbles.map((b) => (
        <Bubble key={b.id} {...b} />
      ))}
    </>
  );
}

function Bubble({ x, y, r }: { x: number; y: number; r: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) });
  }, [t]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.9 * (1 - t.value),
    transform: [{ translateX: Math.sin(t.value * 9) * 8 }, { translateY: -t.value * 110 }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.bubble,
        { left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, borderWidth: Math.max(2, r / 4) },
        style,
      ]}
    />
  );
}

/**
 * One treasure resting in the deep. The next one always glows; deeper ones start glowing as the air
 * tank fills (`glowAt` = how much air reaches it, -1 = out of this breath's reach).
 */
function Treasure({
  kind,
  x,
  y,
  size,
  glowAt,
  air,
}: {
  kind: Kind;
  x: number;
  y: number;
  size: number;
  glowAt: number;
  air: SharedValue<number>;
}) {
  const bob = useSharedValue(0);
  useEffect(() => {
    bob.value = withRepeat(withTiming(1, { duration: 1800 + size * 4, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [bob, size]);
  const float = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value * 6 }] }));
  const glow = useAnimatedStyle(() => {
    const on = glowAt >= 0 && air.value >= glowAt;
    return {
      opacity: withTiming(on ? 1 : glowAt >= 0 ? 0.25 : 0, { duration: 200 }),
      transform: [{ scale: withSpring(on ? 1.05 + bob.value * 0.12 : 0.8, { damping: 10 }) }],
    };
  });
  const ring = size * 1.35;
  return (
    <View
      pointerEvents="none"
      style={[styles.abs, { left: x - size / 2, top: y - size / 2, width: size, height: size }]}>
      <Animated.View
        style={[
          styles.glow,
          {
            left: (size - ring) / 2,
            top: (size - ring) / 2,
            width: ring,
            height: ring,
            borderRadius: ring / 2,
            borderColor: glowAt > 0 ? '#FACC15' : '#FFFFFF',
          },
          glow,
        ]}
      />
      <Animated.View style={float}>
        <TreasureArt kind={kind} size={size} />
      </Animated.View>
    </View>
  );
}

function TreasureArt({ kind, size }: { kind: Kind; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {kind === 'shell' && (
        <G>
          <Path d="M50 14 C80 16 92 52 84 74 L16 74 C8 52 20 16 50 14 Z" fill="#FDA4AF" />
          {[24, 37, 50, 63, 76].map((x) => (
            <Path key={x} d={`M50 20 L${x} 72`} stroke="#FB7185" strokeWidth={3} />
          ))}
          <Path d="M38 74 L62 74 L56 86 L44 86 Z" fill="#FB7185" />
        </G>
      )}
      {kind === 'star' && (
        <G>
          <Polygon points="50,8 61,38 93,38 67,58 77,90 50,70 23,90 33,58 7,38 39,38" fill="#FB923C" />
          {[
            [50, 30],
            [40, 50],
            [60, 50],
            [44, 64],
            [56, 64],
          ].map(([cx, cy]) => (
            <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={3} fill="#FED7AA" />
          ))}
        </G>
      )}
      {kind === 'coin' && (
        <G>
          <Circle cx={50} cy={52} r={36} fill="#EAB308" />
          <Circle cx={50} cy={50} r={36} fill="#FACC15" />
          <Circle cx={50} cy={50} r={27} fill="none" stroke="#EAB308" strokeWidth={4} />
          <Polygon points="50,32 55,45 68,45 58,53 62,66 50,58 38,66 42,53 32,45 45,45" fill="#FEF3C7" />
        </G>
      )}
      {kind === 'pearl' && (
        <G>
          <Path d="M10 60 Q50 92 90 60 Q50 74 10 60 Z" fill="#A78BFA" />
          <Path d="M10 58 Q50 10 90 58 Q50 44 10 58 Z" fill="#C4B5FD" />
          <Circle cx={50} cy={58} r={14} fill="#FFFFFF" />
          <Circle cx={45} cy={53} r={4} fill="#F5F3FF" />
        </G>
      )}
      {kind === 'gem' && (
        <G>
          <Polygon points="24,34 38,18 62,18 76,34 50,86" fill="#22D3EE" />
          <Polygon points="24,34 76,34 50,86" fill="#06B6D4" />
          <Polygon points="38,18 50,34 62,18" fill="#A5F3FC" />
          <Path d="M30 30 L40 22" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" />
        </G>
      )}
      {kind === 'bottle' && (
        <G transform="rotate(-25 50 50)">
          <Rect x={30} y={34} width={40} height={52} rx={12} fill="#86EFAC" opacity={0.85} />
          <Rect x={42} y={18} width={16} height={20} rx={4} fill="#86EFAC" opacity={0.85} />
          <Rect x={42} y={12} width={16} height={9} rx={3} fill="#A16207" />
          <Rect x={38} y={48} width={24} height={26} rx={3} fill="#FEF3C7" />
          <Path d="M42 56 L58 56 M42 63 L54 63" stroke="#A16207" strokeWidth={2.5} />
        </G>
      )}
      {kind === 'crown' && (
        <G>
          <Path d="M14 74 L18 32 L34 52 L50 24 L66 52 L82 32 L86 74 Z" fill="#FACC15" />
          <Rect x={14} y={70} width={72} height={12} rx={4} fill="#EAB308" />
          <Circle cx={50} cy={58} r={6} fill="#EF4444" />
          <Circle cx={30} cy={64} r={4.5} fill="#3B82F6" />
          <Circle cx={70} cy={64} r={4.5} fill="#22C55E" />
        </G>
      )}
      {kind === 'chest' && (
        <G>
          <Path d="M12 44 Q12 16 50 16 Q88 16 88 44 Z" fill="#B45309" />
          <Rect x={12} y={44} width={76} height={42} rx={4} fill="#92400E" />
          <Rect x={12} y={40} width={76} height={8} fill="#FACC15" />
          <Rect x={44} y={16} width={12} height={70} fill="#FACC15" />
          <Rect x={42} y={44} width={16} height={16} rx={3} fill="#FDE68A" />
          <Circle cx={50} cy={52} r={3} fill="#92400E" />
          <Circle cx={24} cy={36} r={4} fill="#FEF3C7" opacity={0.8} />
        </G>
      )}
    </Svg>
  );
}

/** The treasure pile on Fin's floe: each find hops on top. */
function Pile({ n, x, y, size }: { n: number; x: number; y: number; size: number }) {
  return (
    <>
      {TREASURES.slice(0, n).map((tr, k) => (
        <Animated.View
          key={k}
          entering={ZoomIn.springify().damping(9)}
          pointerEvents="none"
          style={[
            styles.abs,
            {
              left: x + ((k % 4) - 1.5) * size * 0.75 - size / 2,
              top: y - Math.floor(k / 4) * size * 0.6 - size / 2,
            },
          ]}>
          <TreasureArt kind={tr.kind} size={size} />
        </Animated.View>
      ))}
    </>
  );
}

/** Fin's air tank: it fills while the mic is held; the marks are the bonus treasures. */
function AirTank({ air }: { air: SharedValue<number> }) {
  const H = 112;
  const fill = useAnimatedStyle(() => ({ height: (Math.min(air.value, AIR_MAX) / AIR_MAX) * (H - 12) }));
  return (
    <View style={styles.tankWrap}>
      <T size={13} weight="heavy" color="#0E7490">
        AIR
      </T>
      <View style={[styles.tank, { height: H }]}>
        <Animated.View style={[styles.tankFill, fill]}>
          <LinearGradient colors={['#A5F3FC', '#22D3EE']} style={StyleSheet.absoluteFill} />
        </Animated.View>
        {AIR_AT.slice(1).map((at, i) => (
          <View key={at} style={[styles.tankMark, { bottom: 6 + (at / AIR_MAX) * (H - 12) - 2 }]}>
            <T size={11} weight="heavy" color="#0E7490" style={styles.tankLabel}>
              +{i + 1}
            </T>
          </View>
        ))}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Scene                                                                */
/* ------------------------------------------------------------------ */

/** Sky and floating ice above, the sea getting deeper and darker, and a sandy seabed with weeds. */
function Ocean({ width, height, surface, bed }: { width: number; height: number; surface: number; bed: number }) {
  const fish = useMemo(
    () => [
      { y: surface + (bed - surface) * 0.22, size: 46, color: '#FDE047', ms: 14000, dir: 1 },
      { y: surface + (bed - surface) * 0.48, size: 60, color: '#F472B6', ms: 18000, dir: -1 },
      { y: surface + (bed - surface) * 0.7, size: 40, color: '#4ADE80', ms: 12000, dir: 1 },
      { y: surface + (bed - surface) * 0.86, size: 54, color: '#FB923C', ms: 21000, dir: -1 },
    ],
    [surface, bed]
  );
  const sand = bed - 10;
  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={['#BFE9FF', '#E6F7FF']}
        style={[styles.abs, { left: 0, top: 0, width, height: surface }]}
      />
      <LinearGradient
        colors={['#5CC8F2', '#1F86C9', '#145EA0', '#0E3F75']}
        style={[styles.abs, { left: 0, top: surface, width, height: height - surface }]}
      />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        {/* sun + distant icebergs */}
        <Circle cx={width * 0.86} cy={surface * 0.42} r={Math.min(46, surface * 0.3)} fill="#FFE08A" />
        <Path
          d={`M${width * 0.5} ${surface} l40 -50 l30 24 l26 -38 l46 64 Z`}
          fill="#FFFFFF"
          stroke="#CFEAF8"
          strokeWidth={2}
        />
        {/* sunbeams into the water */}
        {[0.3, 0.55, 0.8].map((f) => (
          <Polygon
            key={f}
            points={`${width * f},${surface} ${width * f + 70},${surface} ${width * f + 10},${bed} ${width * f - 120},${bed}`}
            fill="#FFFFFF"
            opacity={0.06}
          />
        ))}
        {/* wave line on the surface */}
        <Path
          d={`M0 ${surface} ${Array.from({ length: Math.ceil(width / 40) + 1 }, (_, i) => `Q${i * 40 + 20} ${surface - 8} ${i * 40 + 40} ${surface}`).join(' ')}`}
          stroke="#FFFFFF"
          strokeWidth={4}
          fill="none"
          opacity={0.8}
        />
        {/* the seabed */}
        <Path
          d={`M0 ${sand} Q${width * 0.25} ${sand - 30} ${width * 0.5} ${sand} T${width} ${sand - 10} L${width} ${height} L0 ${height} Z`}
          fill="#E9CF9A"
        />
        <Path
          d={`M0 ${sand + 18} Q${width * 0.3} ${sand} ${width * 0.6} ${sand + 20} T${width} ${sand + 10} L${width} ${height} L0 ${height} Z`}
          fill="#D9B97A"
        />
        <Ellipse cx={width * 0.18} cy={sand + 6} rx={46} ry={24} fill="#64748B" />
        <Ellipse cx={width * 0.9} cy={sand} rx={60} ry={30} fill="#475569" />
      </Svg>
      {[0.06, 0.28, 0.42, 0.7, 0.96].map((f, i) => (
        <Seaweed key={f} x={width * f} y={sand + 12} h={70 + (i % 3) * 30} delay={i * 300} />
      ))}
      {fish.map((f, i) => (
        <SwimmingFish key={i} {...f} width={width} />
      ))}
      <Jelly x={width * 0.9} y={surface + (bed - surface) * 0.35} />
    </View>
  );
}

function Seaweed({ x, y, h, delay }: { x: number; y: number; h: number; delay: number }) {
  const sway = useSharedValue(0);
  useEffect(() => {
    sway.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }), -1, true)
    );
  }, [sway, delay]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${(sway.value - 0.5) * 16}deg` }] }));
  return (
    <Animated.View
      style={[styles.abs, { left: x - 20, top: y - h, width: 40, height: h, transformOrigin: 'bottom' }, style]}>
      <Svg width={40} height={h} viewBox={`0 0 40 ${h}`}>
        <Path
          d={`M20 ${h} C4 ${h * 0.7} 36 ${h * 0.45} 18 ${h * 0.2} C14 ${h * 0.1} 22 0 22 0`}
          stroke="#22C55E"
          strokeWidth={9}
          fill="none"
          strokeLinecap="round"
        />
      </Svg>
    </Animated.View>
  );
}

function SwimmingFish({
  y,
  size,
  color,
  ms,
  dir,
  width,
}: {
  y: number;
  size: number;
  color: string;
  ms: number;
  dir: number;
  width: number;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: ms, easing: Easing.linear }), -1);
  }, [t, ms]);
  const style = useAnimatedStyle(() => {
    const p = dir > 0 ? t.value : 1 - t.value;
    return {
      transform: [
        { translateX: -size + p * (width + size * 2) },
        { translateY: Math.sin(t.value * 20) * 6 },
        { scaleX: dir },
      ],
    };
  });
  return (
    <Animated.View style={[styles.abs, { left: 0, top: y - size / 2 }, style]}>
      <Svg width={size} height={size * 0.7} viewBox="0 0 100 70">
        <Ellipse cx={44} cy={35} rx={32} ry={20} fill={color} />
        <Path d="M72 35 l24 -18 l0 36 z" fill={color} />
        <Circle cx={26} cy={30} r={5} fill="#FFFFFF" />
        <Circle cx={25} cy={30} r={2.6} fill="#1F2433" />
      </Svg>
    </Animated.View>
  );
}

function Jelly({ x, y }: { x: number; y: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [t]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -t.value * 30 }, { scaleY: 1 - t.value * 0.1 }] }));
  return (
    <Animated.View style={[styles.abs, { left: x - 30, top: y - 30, opacity: 0.85 }, style]}>
      <Svg width={60} height={80} viewBox="0 0 60 80">
        <Path d="M6 34 Q6 6 30 6 Q54 6 54 34 Z" fill="#F0ABFC" />
        {[14, 24, 36, 46].map((tx) => (
          <Path key={tx} d={`M${tx} 34 q-5 10 0 20 t0 20`} stroke="#F0ABFC" strokeWidth={3} fill="none" />
        ))}
        <Circle cx={22} cy={24} r={3} fill="#701A75" />
        <Circle cx={38} cy={24} r={3} fill="#701A75" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute', left: 0, top: 0 },
  bubble: { position: 'absolute', borderColor: 'rgba(255,255,255,0.85)', backgroundColor: 'rgba(224,247,255,0.25)' },
  glow: { position: 'absolute', borderWidth: 5, backgroundColor: 'rgba(255,255,255,0.18)' },
  tankWrap: {
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 20,
    paddingLeft: 14,
    paddingRight: 36,
    paddingVertical: 8,
  },
  tank: {
    width: 48,
    borderRadius: 24,
    borderWidth: 4,
    borderColor: '#0E7490',
    backgroundColor: '#E0F2FE',
    overflow: 'visible',
    justifyContent: 'flex-end',
    padding: 2,
  },
  tankFill: { width: '100%', borderRadius: 18, overflow: 'hidden' },
  tankMark: { position: 'absolute', left: -6, right: -6, height: 4, backgroundColor: '#0E7490', borderRadius: 2 },
  tankLabel: { position: 'absolute', right: -30, top: -9 },
});
