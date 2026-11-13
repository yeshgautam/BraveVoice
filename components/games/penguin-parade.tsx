// Penguin Parade: Fin leads a parade through an ice-block maze to the party igloo. Every word the
// child says adds a baby penguin (each in its own party hat) to the conga line and earns 3 steps;
// tap a glowing tile next to Fin to step, and the whole line follows his footsteps exactly. A smooth
// start is a bonus only: the parade does a synchronized hop-dance and earns an extra step. Nobody
// ever gets lost — the line just follows Fin. March everyone into the igloo to win.

import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Polygon, Rect } from 'react-native-svg';

import { T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import {
  GameStage,
  MicButton,
  PermissionNote,
  pick,
  useAreaSize,
  useFinMood,
  useSayWord,
} from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const STEPS_PER_WORD = 3;
const STEP_MS = 260;
const HATS = ['#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#A855F7', '#EC4899', '#14B8A6', '#F97316'];

// Landscape mazes (S start, G igloo, # ice block). Portrait plays the same maze turned on its side.
// Each has a short way (18–21 steps ≈ 6–7 words) and longer wanders — wandering only grows the parade.
const MAZES = [
  ['S...#...', '###.#.#.', '....#.#.', '.####.#.', '......#.', '#####..G'],
  ['S.#...#.', '..#.#.#.', '.##.#.#.', '....#...', '#####.#.', 'G.......'],
];

type Cell = { r: number; c: number };
const same = (a: Cell, b: Cell) => a.r === b.r && a.c === b.c;

function buildMaze(rows: string[], portrait: boolean) {
  const grid = portrait ? rows[0].split('').map((_, c) => rows.map((row) => row[c]).join('')) : rows;
  let start: Cell = { r: 0, c: 0 };
  let goal: Cell = { r: 0, c: 0 };
  grid.forEach((row, r) =>
    row.split('').forEach((ch, c) => {
      if (ch === 'S') start = { r, c };
      if (ch === 'G') goal = { r, c };
    })
  );
  return { grid, R: grid.length, C: grid[0].length, start, goal };
}

export default function PenguinParade({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the word to start the parade!');
  const portrait = area.fullHeight > area.fullWidth;
  const [mazeIx, setMazeIx] = useState(() => Math.floor(Math.random() * MAZES.length));
  const maze = useMemo(() => buildMaze(MAZES[mazeIx], portrait), [mazeIx, portrait]);
  const [pos, setPos] = useState<Cell>(maze.start);
  const [trail, setTrail] = useState<Cell[]>([]); // Fin's earlier tiles, newest first
  const [babies, setBabies] = useState(0);
  const [steps, setSteps] = useState(0);
  const [dance, setDance] = useState(0);
  const [words, setWords] = useState(() => pickWords(60));
  const [wordIx, setWordIx] = useState(0);
  const [home, setHome] = useState(false);
  const [won, setWon] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  // Turning the iPad turns the maze: carry Fin and the line over (swap rows and columns).
  const lastPortrait = useRef(portrait);
  useEffect(() => {
    if (lastPortrait.current === portrait) return;
    lastPortrait.current = portrait;
    const flip = (p: Cell) => ({ r: p.c, c: p.r });
    setPos(flip);
    setTrail((t) => t.map(flip));
  }, [portrait]);

  const cell = Math.floor(Math.min(area.width / maze.C, area.height / maze.R));
  const ox = (area.width - cell * maze.C) / 2;
  const oy = (area.height - cell * maze.R) / 2;
  const open = (p: Cell) => p.r >= 0 && p.c >= 0 && p.r < maze.R && p.c < maze.C && maze.grid[p.r][p.c] !== '#';
  const near = [
    { r: pos.r - 1, c: pos.c },
    { r: pos.r + 1, c: pos.c },
    { r: pos.r, c: pos.c - 1 },
    { r: pos.r, c: pos.c + 1 },
  ].filter(open);

  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout);
    const ix = (mazeIx + 1) % MAZES.length;
    setMazeIx(ix);
    setPos(buildMaze(MAZES[ix], portrait).start);
    setTrail([]);
    setBabies(0);
    setSteps(0);
    setWords(pickWords(60));
    setWordIx(0);
    setHome(false);
    setWon(false);
    fin.say('A new maze! Say the word to start the parade.', 'wave');
  }, [fin, mazeIx, portrait]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const smooth = voice.lastAttempt().smoothStart;
    const earned = STEPS_PER_WORD + (smooth ? 1 : 0);
    setBabies((b) => b + 1);
    setSteps(earned);
    setWordIx((i) => i + 1);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (smooth) {
      setDance((d) => d + 1);
      fin.set('dance', `Smooth start! Parade dance — ${earned} steps!`, 2200);
    } else fin.cheer(babies === 0 ? 'A baby penguin joined! Tap a glowing tile.' : pick(JOIN_LINES));
  };

  const step = (to: Cell) => {
    if (steps <= 0 || home) return;
    setTrail((t) => [pos, ...t].slice(0, babies + 1));
    setPos(to);
    const left = steps - 1;
    setSteps(left);
    Haptics.selectionAsync();
    if (same(to, maze.goal)) {
      setHome(true);
      setSteps(0);
      fin.cheer(`You led ${babies} ${babies === 1 ? 'penguin' : 'penguins'} to the party!`);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      later(() => setWon(true), 2400);
    } else if (left === 0) fin.say('Say the next word for more steps!', 'encourage');
  };

  // Where each baby stands: on Fin's footsteps, oldest baby at the back. Before the line has
  // stretched out, the newest ones wait on the last tile walked.
  const spotFor = (k: number) => trail[k] ?? trail[trail.length - 1] ?? pos;
  const xy = (p: Cell) => ({ x: ox + p.c * cell + cell / 2, y: oy + p.r * cell + cell / 2 });
  const word = words[wordIx % words.length];
  const finSize = cell * 1.3;
  const goal = xy(maze.goal);

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      sideFin={false}
      progress={`Parade: ${babies}`}
      scene={<ParadeField width={area.fullWidth} height={area.fullHeight} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <View style={{ alignItems: 'center', gap: 10, flexDirection: portrait ? 'row' : 'column' }}>
            <StepCounter steps={steps} babies={babies} />
            <MicButton
              word={steps === 0 && !home ? word : null}
              enabled={steps === 0 && !home && !won}
              say={voice.say}
              listening={voice.listening}
              onResult={onResult}
              hint={home ? 'Party time!' : 'Tap a glowing tile!'}
            />
          </View>
        )
      }>
      <View style={{ width: area.width, height: area.height }}>
        {/* The maze: packed-snow floor and chunky ice blocks */}
        {maze.grid.map((row, r) =>
          row.split('').map((ch, c) => (
            <View
              key={`${r}-${c}`}
              pointerEvents="none"
              style={{ position: 'absolute', left: ox + c * cell, top: oy + r * cell, width: cell, height: cell }}>
              {ch === '#' ? <IceBlock size={cell} /> : <SnowTile size={cell} shade={(r + c) % 2 === 0} />}
            </View>
          ))
        )}

        <Igloo x={goal.x} y={goal.y} size={cell} party={home} />

        {/* Glowing tiles Fin can step to */}
        {steps > 0 && !home
          ? near.map((p) => (
              <GlowTile
                key={`${p.r}-${p.c}-${pos.r}-${pos.c}`}
                left={ox + p.c * cell}
                top={oy + p.r * cell}
                size={cell}
                onPress={() => step(p)}
              />
            ))
          : null}

        {/* The parade: the back of the line first so the front draws on top */}
        {Array.from({ length: babies }, (_, i) => babies - 1 - i).map((k) => (
          <Baby
            key={k}
            k={k}
            at={xy(spotFor(k))}
            size={cell * 0.62}
            hat={HATS[k % HATS.length]}
            dance={dance}
            home={home}
            door={goal}
          />
        ))}
        <Leader at={xy(pos)} size={finSize} home={home}>
          <Character kind="fin" size={finSize} action={fin.mood.action} outfit={game.outfit} />
        </Leader>
      </View>
    </GameStage>
  );
}

const JOIN_LINES = ['Another penguin joined!', 'The parade grows!', 'Welcome to the line!', 'Left, right, left!'];

/* ------------------------------------------------------------------ */
/* Walkers                                                              */
/* ------------------------------------------------------------------ */

/** Fin at the front: glides tile to tile with a little waddle. */
function Leader({
  at,
  size,
  home,
  children,
}: {
  at: { x: number; y: number };
  size: number;
  home: boolean;
  children: ReactNode;
}) {
  const x = useSharedValue(at.x);
  const y = useSharedValue(at.y);
  const tilt = useSharedValue(0);
  const fade = useSharedValue(1);
  useEffect(() => {
    fade.value = home ? withDelay(STEP_MS + 200, withTiming(0, { duration: 300 })) : withTiming(1, { duration: 200 });
  }, [home, fade]);
  useEffect(() => {
    x.value = withTiming(at.x, { duration: STEP_MS });
    y.value = withTiming(at.y, { duration: STEP_MS });
    tilt.value = withSequence(withTiming(8, { duration: STEP_MS / 2 }), withTiming(0, { duration: STEP_MS / 2 }));
  }, [at.x, at.y, x, y, tilt]);
  const style = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [
      { translateX: x.value - size / 2 },
      { translateY: y.value - size * 0.8 },
      { rotate: `${tilt.value}deg` },
    ],
  }));
  return (
    <Animated.View style={[styles.walker, { width: size, height: size }, style]} pointerEvents="none">
      {children}
    </Animated.View>
  );
}

/** One baby penguin in the conga line. Follows its tile, hop-dances on a smooth start, marches home. */
function Baby({
  k,
  at,
  size,
  hat,
  dance,
  home,
  door,
}: {
  k: number;
  at: { x: number; y: number };
  size: number;
  hat: string;
  dance: number;
  home: boolean;
  door: { x: number; y: number };
}) {
  const x = useSharedValue(at.x);
  const y = useSharedValue(at.y);
  const hop = useSharedValue(0);
  const spin = useSharedValue(0);
  const fade = useSharedValue(1);
  useEffect(() => {
    if (home) return;
    x.value = withDelay(k * 30, withTiming(at.x, { duration: STEP_MS }));
    y.value = withDelay(k * 30, withTiming(at.y, { duration: STEP_MS }));
    hop.value = withDelay(
      k * 30,
      withSequence(withTiming(-size * 0.12, { duration: STEP_MS / 2 }), withTiming(0, { duration: STEP_MS / 2 }))
    );
  }, [at.x, at.y, k, size, home, x, y, hop]);
  // All together now: a synchronized hop and twirl, rippling down the line.
  useEffect(() => {
    if (!dance) return;
    hop.value = withDelay(
      k * 70,
      withSequence(
        withTiming(-size * 0.5, { duration: 200, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 200, easing: Easing.in(Easing.quad) }),
        withTiming(-size * 0.3, { duration: 160 }),
        withTiming(0, { duration: 160 })
      )
    );
    spin.value = withDelay(k * 70, withSequence(withTiming(360, { duration: 520 }), withTiming(0, { duration: 0 })));
  }, [dance, k, size, hop, spin]);
  // Party time: everyone waddles into the igloo, front of the line first.
  useEffect(() => {
    if (!home) return;
    x.value = withDelay(k * 160, withTiming(door.x, { duration: 500 }));
    y.value = withDelay(k * 160, withTiming(door.y, { duration: 500 }));
    fade.value = withDelay(k * 160 + 420, withTiming(0, { duration: 200 }));
  }, [home, k, door.x, door.y, x, y, fade]);
  const style = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [
      { translateX: x.value - size / 2 },
      { translateY: y.value - size * 0.7 + hop.value },
      { rotateY: `${spin.value}deg` },
    ],
  }));
  return (
    <Animated.View style={[styles.walker, { width: size, height: size }, style]} pointerEvents="none">
      <Animated.View entering={ZoomIn.springify().damping(9)}>
        <BabyPenguin size={size} hat={hat} />
      </Animated.View>
    </Animated.View>
  );
}

function BabyPenguin({ size, hat }: { size: number; hat: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Ellipse cx={50} cy={95} rx={26} ry={5} fill="#0F172A" opacity={0.15} />
      <Ellipse cx={38} cy={92} rx={9} ry={5} fill="#F59E0B" />
      <Ellipse cx={62} cy={92} rx={9} ry={5} fill="#F59E0B" />
      <Ellipse cx={50} cy={64} rx={28} ry={30} fill="#1E293B" />
      <Ellipse cx={24} cy={66} rx={7} ry={16} fill="#1E293B" transform="rotate(18 24 66)" />
      <Ellipse cx={76} cy={66} rx={7} ry={16} fill="#1E293B" transform="rotate(-18 76 66)" />
      <Ellipse cx={50} cy={70} rx={19} ry={22} fill="#F8FAFC" />
      <Circle cx={50} cy={40} r={22} fill="#1E293B" />
      <Ellipse cx={50} cy={44} rx={16} ry={13} fill="#F8FAFC" />
      <Circle cx={43} cy={41} r={3.4} fill="#0F172A" />
      <Circle cx={57} cy={41} r={3.4} fill="#0F172A" />
      <Circle cx={44} cy={40} r={1.1} fill="#FFFFFF" />
      <Circle cx={58} cy={40} r={1.1} fill="#FFFFFF" />
      <Polygon points="45,47 55,47 50,54" fill="#F97316" />
      <Circle cx={38} cy={49} r={3} fill="#FDA4AF" opacity={0.7} />
      <Circle cx={62} cy={49} r={3} fill="#FDA4AF" opacity={0.7} />
      {/* party hat */}
      <Polygon points="40,22 60,22 52,0" fill={hat} />
      <Path d="M43 16 L57 16" stroke="#FFFFFF" strokeWidth={2.5} />
      <Circle cx={52} cy={1} r={4} fill="#FDE047" />
    </Svg>
  );
}

/* ------------------------------------------------------------------ */
/* Maze pieces                                                          */
/* ------------------------------------------------------------------ */

function SnowTile({ size, shade }: { size: number; shade: boolean }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: 2,
        top: 2,
        width: size - 4,
        height: size - 4,
        borderRadius: size * 0.14,
        backgroundColor: shade ? '#F8FAFC' : '#EEF6FC',
      }}
    />
  );
}

function IceBlock({ size }: { size: number }) {
  return (
    <View style={{ position: 'absolute', left: 3, top: 3, width: size - 6, height: size - 6 }}>
      <LinearGradient colors={['#BAE6FD', '#38BDF8', '#0284C7']} style={[styles.ice, { borderRadius: size * 0.16 }]}>
        <View style={[styles.iceShine, { width: size * 0.42, height: size * 0.1, borderRadius: size * 0.05 }]} />
        <View
          style={[
            styles.iceShine,
            { width: size * 0.16, height: size * 0.1, borderRadius: size * 0.05, top: size * 0.24, opacity: 0.45 },
          ]}
        />
      </LinearGradient>
    </View>
  );
}

/** A tile Fin can step to: a pulsing glow with footprints. */
function GlowTile({ left, top, size, onPress }: { left: number; top: number; size: number; onPress: () => void }) {
  const pulse = useSharedValue(0.4);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 650, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [pulse]);
  const style = useAnimatedStyle(() => ({ opacity: 0.45 + pulse.value * 0.55 }));
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Step here"
      style={{ position: 'absolute', left, top, width: size, height: size }}>
      <Animated.View style={[styles.glow, { borderRadius: size * 0.16, margin: 4 }, style]}>
        <Svg width={size * 0.4} height={size * 0.4} viewBox="0 0 40 40">
          <Ellipse cx={13} cy={24} rx={6} ry={9} fill="#F59E0B" />
          <Ellipse cx={27} cy={16} rx={6} ry={9} fill="#F59E0B" />
        </Svg>
      </Animated.View>
    </Pressable>
  );
}

/** The party igloo at the end of the maze, with bunting; balloons pop out when the parade arrives. */
function Igloo({ x, y, size, party }: { x: number; y: number; size: number; party: boolean }) {
  const s = size * 1.25;
  return (
    <View
      style={{ position: 'absolute', left: x - s / 2, top: y - s * 0.72, width: s, height: s }}
      pointerEvents="none">
      <Svg width={s} height={s} viewBox="0 0 100 100">
        <Path d="M50 4 L50 30" stroke="#64748B" strokeWidth={2.5} />
        <Polygon points="50,4 72,11 50,18" fill="#EF4444" />
        <Path d="M8 90 A42 42 0 0 1 92 90 Z" fill="#F8FAFC" stroke="#93C5FD" strokeWidth={2.5} />
        <Path d="M20 62 L80 62 M13 76 L87 76 M30 48 L70 48" stroke="#BFDBFE" strokeWidth={2} />
        <Path d="M36 90 A14 16 0 0 1 64 90 Z" fill="#1E3A8A" />
        <Path d="M18 56 Q50 70 82 56" stroke="#F59E0B" strokeWidth={1.5} fill="none" />
        <Polygon points="28,60 34,60 31,67" fill="#22C55E" />
        <Polygon points="47,63 53,63 50,70" fill="#EC4899" />
        <Polygon points="66,60 72,60 69,67" fill="#3B82F6" />
      </Svg>
      {party ? (
        <Animated.View entering={ZoomIn.springify().damping(7)} style={StyleSheet.absoluteFill}>
          <Svg width={s} height={s} viewBox="0 0 100 100">
            <Circle cx={14} cy={20} r={10} fill="#EC4899" />
            <Path d="M14 30 Q18 40 12 50" stroke="#94A3B8" strokeWidth={1.2} fill="none" />
            <Circle cx={86} cy={16} r={10} fill="#22C55E" />
            <Path d="M86 26 Q82 38 88 48" stroke="#94A3B8" strokeWidth={1.2} fill="none" />
            <Circle cx={74} cy={30} r={8} fill="#F59E0B" />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

function StepCounter({ steps, babies }: { steps: number; babies: number }) {
  const bump = useSharedValue(1);
  useEffect(() => {
    bump.value = withSequence(withSpring(1.15, { damping: 6 }), withSpring(1));
  }, [babies, bump]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));
  return (
    <Animated.View style={[styles.counter, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <BabyPenguin size={34} hat={HATS[Math.max(0, babies - 1) % HATS.length]} />
        <T size={24} weight="fun" color="#B91C1C">
          {`× ${babies}`}
        </T>
      </View>
      <T size={13} weight="heavy" color="#7F1D1D">
        STEPS
      </T>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {Array.from({ length: Math.max(STEPS_PER_WORD, steps) }, (_, i) => (
          <View key={i} style={[styles.pip, { backgroundColor: i < steps ? '#F59E0B' : '#FDE7C4' }]} />
        ))}
      </View>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Scene                                                                */
/* ------------------------------------------------------------------ */

/** A bright parade day on the ice: blue sky, snowy hills, and strings of bunting waving overhead. */
function ParadeField({ width, height }: { width: number; height: number }) {
  const wave = useSharedValue(0);
  useEffect(() => {
    wave.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [wave]);
  const sway = useAnimatedStyle(() => ({
    transform: [{ translateY: wave.value * 6 }, { rotate: `${(wave.value - 0.5) * 1.2}deg` }],
  }));
  const flags = Math.ceil(width / 56);
  const sparkles = useMemo(
    () => Array.from({ length: 30 }, (_, i) => ({ x: ((i * 67 + 5) % 100) / 100, y: 0.35 + ((i * 29) % 60) / 100 })),
    []
  );
  const bunting = (y0: number, sag: number, offset: number) => {
    const pts = Array.from({ length: flags }, (_, i) => {
      const x = (i + 0.5) * (width / flags);
      const t = x / width;
      const y = y0 + sag * 4 * t * (1 - t);
      return { x, y };
    });
    return (
      <>
        <Path
          d={`M0 ${y0} Q ${width / 2} ${y0 + sag * 2} ${width} ${y0}`}
          stroke="#7C2D12"
          strokeWidth={2}
          fill="none"
        />
        {pts.map((p, i) => (
          <Polygon
            key={i}
            points={`${p.x - 16},${p.y} ${p.x + 16},${p.y} ${p.x},${p.y + 30}`}
            fill={HATS[(i + offset) % HATS.length]}
          />
        ))}
      </>
    );
  };
  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={['#7DD3FC', '#BAE6FD', '#E0F2FE', '#F8FAFC']}
        locations={[0, 0.3, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Circle cx={width * 0.12} cy={height * 0.1} r={Math.min(width, height) * 0.07} fill="#FDE68A" opacity={0.9} />
        <Path
          d={`M0 ${height * 0.34} Q ${width * 0.2} ${height * 0.22} ${width * 0.4} ${height * 0.32} T ${width * 0.8} ${height * 0.3} T ${width} ${height * 0.28} L ${width} ${height} L 0 ${height} Z`}
          fill="#E0F2FE"
        />
        <Path
          d={`M0 ${height * 0.42} Q ${width * 0.3} ${height * 0.34} ${width * 0.6} ${height * 0.42} T ${width} ${height * 0.4} L ${width} ${height} L 0 ${height} Z`}
          fill="#F1F8FD"
        />
        {sparkles.map((s, i) => (
          <Rect
            key={i}
            x={s.x * width}
            y={s.y * height}
            width={5}
            height={5}
            fill="#BAE6FD"
            transform={`rotate(45 ${s.x * width} ${s.y * height})`}
          />
        ))}
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, sway]} pointerEvents="none">
        <Svg width={width} height={height * 0.2}>
          {bunting(-4, height * 0.03, 0)}
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  walker: { position: 'absolute', left: 0, top: 0 },
  ice: {
    flex: 1,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.7)',
    shadowColor: '#0C4A6E',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
  },
  iceShine: { backgroundColor: '#FFFFFF', opacity: 0.75, position: 'absolute', left: '14%', top: '12%' },
  glow: {
    flex: 1,
    backgroundColor: 'rgba(253,224,71,0.45)',
    borderWidth: 4,
    borderColor: '#FACC15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counter: {
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  pip: { width: 20, height: 20, borderRadius: 10 },
});
