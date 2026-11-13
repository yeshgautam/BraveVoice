// Fin's Iceberg Escape: Fin's little boat is frozen in at the edge of a sea of ice floes. Tap an
// arrow to aim, then say the word: CRACK — the ice splits open and Fin sails into the new channel.
// Every word cracks at least two floes; stretchy speech (holding the word longer) carves a longer
// channel, shown live as the dashed path lights up while you hold. Big icebergs can't be cracked,
// so pick a way around them. Reach the open sea three times to win the badge. Fish frozen in the
// ice leap free when you crack past them (a bonus — nothing is ever lost).

import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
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

const LEGS = 3; // seas to escape
const MAX_STEPS = 5;
// How long the mic must be held for each step of the channel: the first two always crack, the
// rest are the stretchy-speech bonus.
const STEP_AT = [0, 0, 1500, 2500, 3500];
const HOLD_MAX = STEP_AT[MAX_STEPS - 1];
const STEP_MS = 360;
const SEA = '#1E8FD0';
const SEA_DEEP = '#1572AE';
const CORAL = '#E8724A';

type Cell = 'ice' | 'water' | 'berg';
type Dir = 'up' | 'down' | 'left' | 'right';
const DIRS: Record<Dir, [number, number]> = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
const ARROW_ROT: Record<Dir, number> = { right: 0, down: 90, left: 180, up: 270 };

type Sea = {
  cols: number;
  rows: number;
  /** Landscape seas run left → right; portrait seas run bottom → top. */
  across: boolean;
  cells: Cell[];
  fish: number[];
  start: number;
  /** A tiny shuffle so each sea's floes look a little different. */
  seed: number;
};

const isGoal = (sea: Sea, i: number) => (sea.across ? i % sea.cols === sea.cols - 1 : Math.floor(i / sea.cols) === 0);

function step(sea: Sea, i: number, d: Dir): number | null {
  const r = Math.floor(i / sea.cols) + DIRS[d][0];
  const c = (i % sea.cols) + DIRS[d][1];
  if (r < 0 || c < 0 || r >= sea.rows || c >= sea.cols) return null;
  const j = r * sea.cols + c;
  return sea.cells[j] === 'berg' ? null : j;
}

/** The cells a channel of `n` steps from `i` toward `d` would open (stops at icebergs, edges, the open sea). */
function trace(sea: Sea, i: number, d: Dir, n: number): number[] {
  const path: number[] = [];
  let cur = i;
  for (let k = 0; k < n; k++) {
    const next = step(sea, cur, d);
    if (next === null) break;
    path.push(next);
    cur = next;
    if (isGoal(sea, next)) break;
  }
  return path;
}

/** Can the open sea be reached from the start at all (going round the icebergs)? */
function reachable(sea: Sea): boolean {
  const seen = new Set([sea.start]);
  const queue = [sea.start];
  while (queue.length) {
    const i = queue.shift()!;
    if (isGoal(sea, i)) return true;
    for (const d of Object.keys(DIRS) as Dir[]) {
      const j = step(sea, i, d);
      if (j !== null && !seen.has(j)) {
        seen.add(j);
        queue.push(j);
      }
    }
  }
  return false;
}

function makeSea(cols: number, rows: number, across: boolean): Sea {
  for (;;) {
    const start = across ? Math.floor(rows / 2) * cols : (rows - 1) * cols + Math.floor(cols / 2);
    const cells: Cell[] = Array.from({ length: cols * rows }, (_, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      if (i === start) return 'water';
      if (across ? c === cols - 1 : r === 0) return 'water'; // the open sea
      const nearStart = Math.abs(r - Math.floor(start / cols)) + Math.abs(c - (start % cols)) <= 1;
      return !nearStart && Math.random() < 0.17 ? 'berg' : 'ice';
    });
    const sea: Sea = { cols, rows, across, cells, fish: [], start, seed: Math.random() };
    if (!reachable(sea)) continue;
    const ice = cells.map((c, i) => (c === 'ice' ? i : -1)).filter((i) => i >= 0);
    for (let k = 0; k < 4 && ice.length; k++) sea.fish.push(ice.splice(Math.floor(Math.random() * ice.length), 1)[0]);
    return sea;
  }
}

/** Aim forward if we can, else sideways, else back the way we came (there's always water behind). */
function bestDir(sea: Sea, i: number): Dir {
  const order: Dir[] = sea.across ? ['right', 'up', 'down', 'left'] : ['up', 'right', 'left', 'down'];
  if (sea.across && Math.random() < 0.5) [order[1], order[2]] = [order[2], order[1]];
  return order.find((d) => step(sea, i, d) !== null) ?? order[0];
}

const stepsForHold = (ms: number) => STEP_AT.filter((at) => ms >= at).length;

export default function FinsIcebergEscape({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Tap an arrow, then say the word to crack the ice!');
  const across = area.fullWidth > area.fullHeight;

  // The ice sheet fills the play rect: 10 floes across in landscape, 7 in portrait.
  const cols = across ? 10 : 7;
  const rows = Math.max(5, Math.min(across ? 7 : 8, Math.floor(area.height / (area.width / cols))));
  const cell = Math.floor(Math.min(area.width / cols, area.height / rows));
  // Hug the open-sea edge so the goal column / row meets the open water drawn in the scene.
  const ox = across ? area.width - cell * cols : (area.width - cell * cols) / 2;
  const oy = across ? (area.height - cell * rows) / 2 : 0;

  const [sea, setSea] = useState(() => makeSea(cols, rows, across));
  const [boat, setBoat] = useState(sea.start);
  const [dir, setDir] = useState<Dir>(() => bestDir(sea, sea.start));
  const [facing, setFacing] = useState(1);
  const [moving, setMoving] = useState(false);
  const [legs, setLegs] = useState(0);
  const [fishGot, setFishGot] = useState(0);
  const [bursts, setBursts] = useState<{ i: number; key: number; fish: boolean }[]>([]);
  const [words, setWords] = useState(() => pickWords(60));
  const [wordIx, setWordIx] = useState(0);
  const [won, setWon] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  const seaRef = useRef(sea);
  seaRef.current = sea;

  const center = useCallback(
    (i: number) => ({ x: ox + (i % cols) * cell + cell / 2, y: oy + Math.floor(i / cols) * cell + cell / 2 }),
    [ox, oy, cols, cell]
  );
  const bx = useSharedValue(center(boat).x);
  const by = useSharedValue(center(boat).y);

  const newSea = useCallback(() => {
    const s = makeSea(cols, rows, across);
    setSea(s);
    setBoat(s.start);
    setDir(bestDir(s, s.start));
    setFacing(1);
    setBursts([]);
    setMoving(false);
  }, [cols, rows, across]);

  // Rotating the iPad changes the sheet's shape: start this sea again in the new shape.
  useEffect(() => {
    if (sea.cols !== cols || sea.rows !== rows) newSea();
  }, [cols, rows, sea.cols, sea.rows, newSea]);

  // Keep the boat on its floe when the layout changes (not while it's sailing).
  useEffect(() => {
    if (moving) return;
    bx.value = center(boat).x;
    by.value = center(boat).y;
  }, [boat, center, moving, bx, by]);

  // While the mic is held, `held` counts up so the dashed channel lights up step by step.
  const held = useSharedValue(0);
  useEffect(() => {
    if (voice.listening) {
      held.value = 0;
      held.value = withTiming(HOLD_MAX, { duration: HOLD_MAX, easing: Easing.linear });
    } else cancelAnimation(held);
  }, [voice.listening, held]);

  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout);
    newSea();
    setLegs(0);
    setFishGot(0);
    setWords(pickWords(60));
    setWordIx(0);
    setWon(false);
    fin.say('A new frozen sea! Tap an arrow and say the word.', 'wave');
  }, [fin, newSea]);

  const crack = (i: number) => {
    const s = seaRef.current;
    const fish = s.fish.includes(i);
    setSea((prev) => ({
      ...prev,
      cells: prev.cells.map((c, j) => (j === i && c === 'ice' ? 'water' : c)),
      fish: prev.fish.filter((f) => f !== i),
    }));
    if (s.cells[i] === 'ice') {
      setBursts((b) => [...b.slice(-8), { i, key: Date.now() + i, fish }]);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    if (fish) {
      setFishGot((n) => n + 1);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const arrive = (i: number, n: number, gotFish: boolean) => {
    setBoat(i);
    const s = seaRef.current;
    // Reaching the open sea keeps the mic resting until the next sea appears.
    if (isGoal(s, i)) {
      const done = legs + 1;
      setLegs(done);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (done >= LEGS) {
        fin.cheer('Open sea! Fin escaped the ice!');
        later(() => setWon(true), 1400);
      } else {
        fin.cheer(`Open sea! ${LEGS - done} more frozen ${LEGS - done === 1 ? 'sea' : 'seas'} to go!`);
        later(newSea, 1800);
      }
      return;
    }
    setMoving(false);
    setDir(bestDir(s, i));
    if (gotFish) fin.cheer('A fish leapt free!');
    else if (n >= 3) fin.cheer(`Stretchy speech! ${n} floes cracked!`);
    else fin.cheer('CRACK! Keep sailing!');
  };

  const onResult = (said: boolean) => {
    if (!said) {
      held.value = withTiming(0);
      return fin.retry();
    }
    const { heldMs, smoothStart } = voice.lastAttempt();
    // Stretchy speech carves further; a smooth start adds one more floe. Never fewer than two.
    const n = Math.min(MAX_STEPS, stepsForHold(heldMs) + (smoothStart ? 1 : 0));
    const path = trace(sea, boat, dir, n);
    held.value = withTiming(0, { duration: 600 });
    setWordIx((w) => w + 1);
    if (!path.length) return setDir(bestDir(sea, boat)); // can't happen: arrows only point at open ways
    setMoving(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (dir === 'left' || dir === 'right') setFacing(dir === 'left' ? -1 : 1);
    const ease = { duration: STEP_MS, easing: Easing.inOut(Easing.quad) };
    bx.value = withSequence(...path.map((p) => withTiming(center(p).x, ease)));
    by.value = withSequence(...path.map((p) => withTiming(center(p).y, ease)));
    const gotFish = path.some((p) => sea.fish.includes(p));
    path.forEach((p, k) => later(() => crack(p), k * STEP_MS + STEP_MS * 0.25));
    later(() => arrive(path[path.length - 1], path.length, gotFish), path.length * STEP_MS + 120);
  };

  const ways = useMemo(() => (Object.keys(DIRS) as Dir[]).filter((d) => step(sea, boat, d) !== null), [sea, boat]);
  const preview = useMemo(() => trace(sea, boat, dir, MAX_STEPS), [sea, boat, dir]);
  const word = words[wordIx % words.length];
  const canTalk = !moving && !won && ways.includes(dir);

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`Sea ${Math.min(legs + 1, LEGS)} / ${LEGS}`}
      scene={
        <FrozenSea
          width={area.fullWidth}
          height={area.fullHeight}
          across={across}
          // Where the open sea begins, in screen coords.
          edge={across ? area.x + ox + (cols - 1) * cell : area.y + oy + cell}
        />
      }
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <View style={{ alignItems: 'center', gap: 10, flexDirection: across ? 'column' : 'row' }}>
            <FishCounter n={fishGot} />
            <MicButton
              word={canTalk ? word : null}
              enabled={canTalk}
              say={voice.say}
              listening={voice.listening}
              onResult={onResult}
              hint={moving ? 'Crack, crack, crack!' : 'Tap an arrow!'}
            />
          </View>
        )
      }>
      <View style={{ width: area.width, height: area.height }}>
        {sea.cells.map((c, i) =>
          isGoal(sea, i) ? null : (
            <Floe
              key={`${sea.seed}-${i}`}
              kind={c}
              size={cell}
              x={ox + (i % cols) * cell}
              y={oy + Math.floor(i / cols) * cell}
              fish={sea.fish.includes(i)}
              tilt={((i * 37 + Math.round(sea.seed * 100)) % 7) - 3}
            />
          )
        )}

        {/* the channel this word would carve: two floes for sure, more with a stretchy word */}
        {canTalk &&
          preview.map((p, k) => (
            <PreviewStep key={`${boat}-${dir}-${p}`} at={STEP_AT[k]} held={held} size={cell} {...center(p)} />
          ))}

        {bursts.map((b) => (
          <Burst key={b.key} size={cell} fish={b.fish} {...center(b.i)} />
        ))}

        <Boat x={bx} y={by} size={cell} facing={facing} action={fin.mood.action} outfit={game.outfit} />

        {/* aim arrows on the floes next to the boat */}
        {!moving &&
          !won &&
          ways.map((d) => {
            const j = step(sea, boat, d)!;
            const c = center(j);
            return (
              <AimArrow
                key={`${boat}-${d}`}
                x={c.x}
                y={c.y}
                d={d}
                cell={cell}
                on={d === dir}
                onPress={() => setDir(d)}
              />
            );
          })}
      </View>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces                                                               */
/* ------------------------------------------------------------------ */

/** One square of the sheet: a chunky ice floe, an uncrackable iceberg, or open water. */
function Floe({
  kind,
  size,
  x,
  y,
  fish,
  tilt,
}: {
  kind: Cell;
  size: number;
  x: number;
  y: number;
  fish: boolean;
  tilt: number;
}) {
  if (kind === 'water')
    return (
      <View style={{ position: 'absolute', left: x - 1, top: y - 1, width: size + 2, height: size + 2 }}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: SEA, borderRadius: size * 0.12 }]} />
        <Svg width={size + 2} height={size + 2} viewBox="0 0 100 100">
          <Path d="M18 40 q8 -6 16 0 t16 0" stroke="#7CC8F0" strokeWidth={3} fill="none" strokeLinecap="round" />
          <Path d="M50 68 q8 -6 16 0 t16 0" stroke="#7CC8F0" strokeWidth={3} fill="none" strokeLinecap="round" />
        </Svg>
      </View>
    );
  if (kind === 'berg')
    return (
      <View style={{ position: 'absolute', left: x, top: y, width: size, height: size }}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Ellipse cx={50} cy={86} rx={44} ry={10} fill={SEA_DEEP} opacity={0.5} />
          <Polygon points="8,86 24,40 40,52 54,8 72,44 84,34 94,86" fill="#F4FBFF" />
          <Polygon points="54,8 72,44 84,34 94,86 60,86" fill="#BFE3F7" />
          <Polygon points="24,40 40,52 30,86 8,86" fill="#DDF1FC" />
          <Path d="M46 30 L54 8 L60 22" stroke="#FFFFFF" strokeWidth={4} fill="none" strokeLinecap="round" />
        </Svg>
      </View>
    );
  return (
    <View style={{ position: 'absolute', left: x, top: y, width: size, height: size }}>
      <View
        style={[
          styles.floe,
          { margin: size * 0.04, borderRadius: size * 0.16, transform: [{ rotate: `${tilt}deg` }] },
        ]}>
        <View style={[styles.floeTop, { borderRadius: size * 0.14 }]} />
        <Svg width="100%" height="100%" viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
          <Path d="M22 30 l14 10 l-4 14" stroke="#B9DDF2" strokeWidth={2.5} fill="none" strokeLinecap="round" />
          <Path d="M64 70 l10 -8 l12 4" stroke="#B9DDF2" strokeWidth={2.5} fill="none" strokeLinecap="round" />
          {fish ? (
            <G opacity={0.75}>
              <Ellipse cx={50} cy={52} rx={18} ry={10} fill="#FB923C" />
              <Path d="M66 52 l12 -9 l0 18 z" fill="#FB923C" />
              <Circle cx={41} cy={49} r={2.6} fill="#1F2433" />
            </G>
          ) : null}
        </Svg>
      </View>
    </View>
  );
}

/** A dashed square showing where the channel will go; bonus squares light up as the hold gets longer. */
function PreviewStep({
  x,
  y,
  size,
  at,
  held,
}: {
  x: number;
  y: number;
  size: number;
  at: number;
  held: SharedValue<number>;
}) {
  const bonus = at > 0;
  const style = useAnimatedStyle(() => {
    const on = held.value >= at;
    return {
      opacity: withTiming(on ? 1 : 0.35, { duration: 160 }),
      transform: [{ scale: withSpring(on && bonus ? 1 : 0.86, { damping: 9 }) }],
    };
  });
  const s = size * 0.78;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.preview,
        {
          left: x - s / 2,
          top: y - s / 2,
          width: s,
          height: s,
          borderRadius: s * 0.2,
          borderColor: bonus ? '#FACC15' : CORAL,
          backgroundColor: bonus ? 'rgba(250,204,21,0.18)' : 'rgba(232,114,74,0.16)',
        },
        style,
      ]}
    />
  );
}

/** Ice shards flying apart (and a fish leaping out) where a floe just cracked. */
function Burst({ x, y, size, fish }: { x: number; y: number; size: number; fish: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [t]);
  const shards = [0, 60, 120, 180, 240, 300];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x, top: y }}>
      {shards.map((deg) => (
        <Shard key={deg} t={t} deg={deg} dist={size * 0.7} size={size * 0.22} />
      ))}
      {fish ? <LeapingFish t={t} size={size} /> : null}
    </View>
  );
}

function Shard({ t, deg, dist, size }: { t: SharedValue<number>; deg: number; dist: number; size: number }) {
  const rad = (deg * Math.PI) / 180;
  const style = useAnimatedStyle(() => ({
    opacity: 1 - t.value,
    transform: [
      { translateX: Math.cos(rad) * dist * t.value - size / 2 },
      { translateY: Math.sin(rad) * dist * t.value - size / 2 },
      { rotate: `${deg + t.value * 200}deg` },
    ],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 20 20">
        <Polygon points="2,18 10,1 19,14" fill="#F4FBFF" stroke="#9FD3F0" strokeWidth={1.5} />
      </Svg>
    </Animated.View>
  );
}

function LeapingFish({ t, size }: { t: SharedValue<number>; size: number }) {
  const s = size * 0.7;
  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.85 ? 1 : (1 - t.value) / 0.15,
    transform: [
      { translateX: -s / 2 + t.value * size * 0.5 },
      { translateY: -s / 2 - Math.sin(t.value * Math.PI) * size * 1.1 },
      { rotate: `${-40 + t.value * 100}deg` },
    ],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', width: s, height: s }, style]}>
      <Svg width={s} height={s} viewBox="0 0 100 100">
        <Ellipse cx={46} cy={50} rx={30} ry={18} fill="#FB923C" />
        <Path d="M72 50 l20 -16 l0 32 z" fill="#F97316" />
        <Circle cx={30} cy={45} r={5} fill="#FFFFFF" />
        <Circle cx={30} cy={45} r={2.6} fill="#1F2433" />
      </Svg>
    </Animated.View>
  );
}

/** Fin's little sailing boat, bobbing on the water. */
function Boat({
  x,
  y,
  size,
  facing,
  action,
  outfit,
}: {
  x: SharedValue<number>;
  y: SharedValue<number>;
  size: number;
  facing: number;
  action: CharacterAction;
  outfit: GameInfo['outfit'];
}) {
  const bob = useSharedValue(0);
  useEffect(() => {
    bob.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [bob]);
  const w = size * 1.25;
  const pos = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value - w / 2 },
      { translateY: y.value - w * 0.78 + bob.value * 4 },
      { rotate: `${(bob.value - 0.5) * 6}deg` },
    ],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.boat, { width: w, height: w }, pos]}>
      {/* Fin sits in the boat, behind the hull; the mast is at his back */}
      <View
        style={{
          position: 'absolute',
          left: facing > 0 ? w * 0.1 : w * 0.3,
          top: w * 0.16,
          transform: [{ scaleX: facing }],
        }}>
        <Character kind="fin" size={w * 0.6} action={action} outfit={outfit} />
      </View>
      <Svg width={w} height={w} viewBox="0 0 100 100" style={{ transform: [{ scaleX: facing }] }}>
        <Path d="M74 14 L74 66" stroke="#7A4A1E" strokeWidth={3} />
        <Path d="M76 16 L96 56 L76 56 Z" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth={1.5} />
        <Path d="M76 26 L88 50 L76 50 Z" fill={CORAL} opacity={0.85} />
        <Path d="M8 66 L92 66 L80 88 Q50 94 20 88 Z" fill={CORAL} />
        <Path d="M8 66 L92 66 L90 72 L10 72 Z" fill="#FFFFFF" opacity={0.9} />
        <Circle cx={34} cy={79} r={3.5} fill="#FFF4D6" />
        <Circle cx={50} cy={80} r={3.5} fill="#FFF4D6" />
        <Circle cx={66} cy={79} r={3.5} fill="#FFF4D6" />
      </Svg>
    </Animated.View>
  );
}

/** A big tappable arrow on a floe next to the boat: tap to aim the next crack. */
function AimArrow({
  x,
  y,
  d,
  cell,
  on,
  onPress,
}: {
  x: number;
  y: number;
  d: Dir;
  cell: number;
  on: boolean;
  onPress: () => void;
}) {
  const s = Math.max(64, cell * 0.62);
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = on
      ? withRepeat(withSequence(withTiming(1.1, { duration: 500 }), withTiming(1, { duration: 500 })), -1)
      : withSpring(1);
  }, [on, pulse]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  return (
    <Animated.View
      entering={ZoomIn.springify().damping(12)}
      style={{ position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Aim ${d}`} onPress={onPress} hitSlop={8}>
        <Animated.View
          style={[
            styles.arrow,
            { width: s, height: s, borderRadius: s / 2, backgroundColor: on ? CORAL : 'rgba(255,255,255,0.88)' },
            style,
          ]}>
          <Svg
            width={s * 0.56}
            height={s * 0.56}
            viewBox="0 0 40 40"
            style={{ transform: [{ rotate: `${ARROW_ROT[d]}deg` }] }}>
            <Path
              d="M8 20 L30 20 M20 10 L30 20 L20 30"
              stroke={on ? '#FFFFFF' : CORAL}
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </Svg>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

function FishCounter({ n }: { n: number }) {
  const bump = useSharedValue(1);
  useEffect(() => {
    if (n) bump.value = withSequence(withSpring(1.3, { damping: 5 }), withSpring(1));
  }, [n, bump]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));
  return (
    <Animated.View style={[styles.counter, style]}>
      <Svg width={40} height={28} viewBox="0 0 100 70">
        <Ellipse cx={44} cy={35} rx={30} ry={18} fill="#FB923C" />
        <Path d="M70 35 l22 -16 l0 32 z" fill="#F97316" />
        <Circle cx={28} cy={30} r={4} fill="#1F2433" />
      </Svg>
      <T size={24} weight="fun" color="#C2410C">
        {n}
      </T>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Scene                                                                */
/* ------------------------------------------------------------------ */

/** The frozen sea seen from above, with the open water (and a lighthouse) beyond the ice. */
function FrozenSea({ width, height, across, edge }: { width: number; height: number; across: boolean; edge: number }) {
  const cracks = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const x = ((i * 131) % 97) / 97;
        const y = ((i * 71 + 19) % 89) / 89;
        return { x: x * width, y: y * height, a: (i * 47) % 360 };
      }),
    [width, height]
  );
  const wave = useSharedValue(0);
  useEffect(() => {
    wave.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [wave]);
  const waveStyle = useAnimatedStyle(() => ({
    transform: [across ? { translateY: wave.value * 10 } : { translateX: wave.value * 14 }],
  }));
  // Open sea: everything past the goal edge.
  const sea = across ? { left: edge, top: 0, width: width - edge, height } : { left: 0, top: 0, width, height: edge };
  const lh = across ? { x: edge + (width - edge) * 0.5, y: height * 0.18 } : { x: width * 0.84, y: edge * 0.62 };
  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient colors={['#EEF9FF', '#D4EDFA', '#BFE3F5']} style={StyleSheet.absoluteFill} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        {cracks.map((c, i) => (
          <G key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.a})`}>
            <Path d="M0 0 l26 8 l12 -10 l22 6" stroke="#A9D6EE" strokeWidth={2.5} fill="none" strokeLinecap="round" />
            <Circle cx={-18} cy={22} r={3} fill="#FFFFFF" opacity={0.9} />
          </G>
        ))}
      </Svg>
      <View style={[{ position: 'absolute', overflow: 'hidden', backgroundColor: SEA }, sea]}>
        <LinearGradient
          colors={across ? [SEA, SEA_DEEP] : [SEA_DEEP, SEA]}
          start={{ x: 0, y: 0 }}
          end={across ? { x: 1, y: 0 } : { x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View style={[StyleSheet.absoluteFill, waveStyle]}>
          <Svg width={sea.width} height={sea.height}>
            {Array.from({ length: 14 }, (_, i) => (
              <Path
                key={i}
                d={`M${((i * 83) % 100) * sea.width * 0.01} ${((i * 53 + 7) % 100) * sea.height * 0.01} q10 -8 20 0 t20 0`}
                stroke="#8FD3F5"
                strokeWidth={3}
                fill="none"
                strokeLinecap="round"
                opacity={0.8}
              />
            ))}
          </Svg>
        </Animated.View>
      </View>
      {/* a little lighthouse rock out in the open sea, waiting for Fin */}
      <Svg
        width={90}
        height={120}
        viewBox="0 0 90 120"
        style={{ position: 'absolute', left: lh.x - 45, top: lh.y - 60 }}>
        <Ellipse cx={45} cy={108} rx={40} ry={10} fill="#64748B" />
        <Path d="M30 108 L36 30 L54 30 L60 108 Z" fill="#FFFFFF" />
        <Rect x={33} y={50} width={24} height={10} fill={CORAL} />
        <Rect x={32} y={78} width={26} height={10} fill={CORAL} />
        <Rect x={34} y={14} width={22} height={16} rx={3} fill="#FDE68A" />
        <Path d="M30 14 L45 2 L60 14 Z" fill={CORAL} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  floe: {
    flex: 1,
    backgroundColor: '#E3F4FD',
    borderWidth: 2,
    borderColor: '#B4DCF2',
    overflow: 'hidden',
    shadowColor: '#4A90B8',
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 3 },
  },
  floeTop: {
    position: 'absolute',
    left: '8%',
    top: '8%',
    right: '22%',
    bottom: '40%',
    backgroundColor: '#FFFFFF',
    opacity: 0.75,
  },
  preview: { position: 'absolute', borderWidth: 4, borderStyle: 'dashed' },
  boat: { position: 'absolute', left: 0, top: 0 },
  arrow: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#1A1F3A',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
});
