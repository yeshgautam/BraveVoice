// Building Blocks: a picture (rocket, house or robot) waits as dashed block outlines on a grid.
// Each word you say earns the next block, which drops from the sky and snaps into place with a
// bounce. Finish the build and it comes alive — the rocket even blasts off — to win the badge.

import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  Keyframe,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import {
  type AreaSize,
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

const COLS = 8;
const ROWS = 10;
const TITLE_H = 60; // the "BUILD A ROCKET" label + its gap

type Deco = 'window' | 'eyes' | 'door' | 'stripe';
type Block = { x: number; y: number; w: number; h: number; color: string; deco?: Deco };
type Build = { name: string; launch?: boolean; blocks: Block[] };

const BUILDS: Build[] = [
  {
    name: 'a rocket',
    launch: true,
    blocks: [
      { x: 2, y: 8, w: 4, h: 2, color: '#94A3B8' },
      { x: 1, y: 7, w: 1, h: 3, color: '#E5484D' },
      { x: 6, y: 7, w: 1, h: 3, color: '#E5484D' },
      { x: 2, y: 6, w: 4, h: 2, color: '#F8FAFC', deco: 'stripe' },
      { x: 2, y: 4, w: 1, h: 2, color: '#F8FAFC' },
      { x: 3, y: 4, w: 2, h: 2, color: '#38BDF8', deco: 'window' },
      { x: 5, y: 4, w: 1, h: 2, color: '#F8FAFC' },
      { x: 2, y: 3, w: 4, h: 1, color: '#F8FAFC' },
      { x: 3, y: 1, w: 2, h: 2, color: '#E5484D' },
      { x: 3, y: 0, w: 2, h: 1, color: '#F59E0B' },
    ],
  },
  {
    name: 'a house',
    blocks: [
      { x: 1, y: 6, w: 2, h: 4, color: '#FACC15', deco: 'window' },
      { x: 3, y: 7, w: 2, h: 3, color: '#9A6234', deco: 'door' },
      { x: 5, y: 6, w: 2, h: 4, color: '#FACC15', deco: 'window' },
      { x: 3, y: 6, w: 2, h: 1, color: '#FACC15' },
      { x: 0, y: 4, w: 8, h: 2, color: '#E5484D', deco: 'stripe' },
      { x: 1, y: 3, w: 6, h: 1, color: '#E5484D' },
      { x: 2, y: 2, w: 4, h: 1, color: '#E5484D' },
      { x: 3, y: 1, w: 2, h: 1, color: '#E5484D' },
      { x: 6, y: 1, w: 1, h: 2, color: '#64748B' },
    ],
  },
  {
    name: 'a robot',
    blocks: [
      { x: 1, y: 9, w: 2, h: 1, color: '#475569' },
      { x: 5, y: 9, w: 2, h: 1, color: '#475569' },
      { x: 2, y: 7, w: 1, h: 2, color: '#94A3B8' },
      { x: 5, y: 7, w: 1, h: 2, color: '#94A3B8' },
      { x: 1, y: 4, w: 6, h: 3, color: '#22C55E', deco: 'stripe' },
      { x: 0, y: 4, w: 1, h: 3, color: '#14B8A6' },
      { x: 7, y: 4, w: 1, h: 3, color: '#14B8A6' },
      { x: 3, y: 3, w: 2, h: 1, color: '#94A3B8' },
      { x: 2, y: 0, w: 4, h: 3, color: '#3B82F6', deco: 'eyes' },
    ],
  },
];

function shade(hex: string, k = 0.75) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) =>
    Math.round(v * k)
      .toString(16)
      .padStart(2, '0');
  return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`;
}

const dropFrom = (dist: number) =>
  new Keyframe({
    0: { transform: [{ translateY: -dist }, { scaleY: 1 }] },
    75: { transform: [{ translateY: 0 }, { scaleY: 0.86 }], easing: Easing.in(Easing.quad) },
    88: { transform: [{ translateY: -10 }, { scaleY: 1.05 }] },
    100: { transform: [{ translateY: 0 }, { scaleY: 1 }] },
  }).duration(720);

export default function BuildingBlocks({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood("Let's build! Say the word to earn a block.");
  const [build, setBuild] = useState<Build>(() => BUILDS[0]);
  const [words, setWords] = useState(() => pickWords(BUILDS[0].blocks.length));
  const [placed, setPlaced] = useState(0);
  const [round, setRound] = useState(0);
  const [won, setWon] = useState(false);
  const total = build.blocks.length;
  const done = placed >= total;

  // The build grid fills the play rect; it stands on the ground at the bottom.
  const cell = Math.floor(Math.min(area.width / COLS, (area.height - TITLE_H) / ROWS));
  const W = cell * COLS;
  const H = cell * ROWS;

  // Finished: the rocket blasts off and floats back; everything else hops for joy.
  const lift = useSharedValue(0);
  useEffect(() => {
    if (!done) {
      lift.value = 0;
      return;
    }
    lift.value = build.launch
      ? withSequence(
          withTiming(-12, { duration: 300 }),
          withTiming(-H - 200, { duration: 900, easing: Easing.in(Easing.cubic) }),
          withTiming(-H - 200, { duration: 300 }),
          withSpring(0, { damping: 12 })
        )
      : withRepeat(withSequence(withTiming(-30, { duration: 220 }), withSpring(0, { damping: 6 })), 3);
  }, [done, build.launch, H, lift]);
  const liftStyle = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }] }));

  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(withSequence(withTiming(0.4, { duration: 600 }), withTiming(1, { duration: 600 })), -1);
  }, [pulse]);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));

  const reset = useCallback(() => {
    const next = pick(BUILDS.filter((b) => b !== build));
    setBuild(next);
    setWords(pickWords(next.blocks.length));
    setPlaced(0);
    setRound((r) => r + 1);
    setWon(false);
    fin.say('New build! What will it be?', 'thinking');
  }, [fin, build]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const n = placed + 1;
    setPlaced(n);
    if (n >= total) {
      fin.cheer(build.launch ? '3… 2… 1… blast off!' : `You built ${build.name}!`);
      setTimeout(() => setWon(true), 2600);
    } else fin.cheer(n === total - 1 ? 'Last block!' : 'Click! It snapped in!');
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${placed} / ${total}`}
      scene={<SkyScene area={area} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={!done ? words[placed] : null}
            enabled={!done}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint="All built!"
          />
        )
      }>
      <View
        style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'flex-end', gap: 12 }}>
        <View style={styles.title}>
          <T size={22} weight="heavy" color="#475569">
            {done ? `YOU BUILT ${build.name.toUpperCase()}!` : `BUILD ${build.name.toUpperCase()}`}
          </T>
        </View>
        <View style={{ width: W, height: H }}>
          <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
            {Array.from({ length: COLS + 1 }, (_, i) => (
              <Line
                key={`v${i}`}
                x1={i * cell}
                x2={i * cell}
                y1={0}
                y2={H}
                stroke="#FFFFFF"
                strokeOpacity={0.6}
                strokeWidth={1.5}
              />
            ))}
            {Array.from({ length: ROWS + 1 }, (_, i) => (
              <Line
                key={`h${i}`}
                x1={0}
                x2={W}
                y1={i * cell}
                y2={i * cell}
                stroke="#FFFFFF"
                strokeOpacity={0.6}
                strokeWidth={1.5}
              />
            ))}
          </Svg>
          <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: W, height: H }, liftStyle]}>
            {build.blocks.map((b, i) =>
              i >= placed ? (
                <Animated.View
                  key={`o${round}-${i}`}
                  style={[
                    styles.outline,
                    { left: b.x * cell + 2, top: b.y * cell + 2, width: b.w * cell - 4, height: b.h * cell - 4 },
                    i === placed
                      ? [{ borderColor: '#E8724A', backgroundColor: 'rgba(232,114,74,0.12)' }, pulseStyle]
                      : null,
                  ]}
                />
              ) : null
            )}
            {done && build.launch ? (
              <Animated.View
                entering={ZoomIn}
                style={{ position: 'absolute', left: 2 * cell, top: 10 * cell, width: 4 * cell }}>
                <Svg width={4 * cell} height={cell * 2} viewBox="0 0 100 50">
                  <Path d="M15 0 Q50 70 85 0 Z" fill="#F97316" />
                  <Path d="M32 0 Q50 40 68 0 Z" fill="#FACC15" />
                </Svg>
              </Animated.View>
            ) : null}
            {build.blocks.slice(0, placed).map((b, i) => (
              <Animated.View
                key={`${round}-${i}`}
                entering={dropFrom((b.y + b.h) * cell + 120)}
                style={[
                  styles.block,
                  {
                    left: b.x * cell + 1,
                    top: b.y * cell + 1,
                    width: b.w * cell - 2,
                    height: b.h * cell - 2,
                    backgroundColor: b.color,
                    borderColor: shade(b.color),
                  },
                ]}>
                <View style={[styles.studs, { gap: cell * 0.28 }]}>
                  {Array.from({ length: Math.max(1, Math.round(b.w)) }, (_, k) => (
                    <View
                      key={k}
                      style={{
                        width: cell * 0.42,
                        height: cell * 0.14,
                        borderRadius: 4,
                        backgroundColor: shade(b.color, 0.9),
                        marginHorizontal: cell * 0.14,
                      }}
                    />
                  ))}
                </View>
                <View style={[styles.shine, { height: cell * 0.18 }]} />
                {b.deco ? <Decoration deco={b.deco} cell={cell} color={b.color} /> : null}
              </Animated.View>
            ))}
          </Animated.View>
        </View>
      </View>
    </GameStage>
  );
}

/** A big blue sky filling the whole screen, with clouds, a sun and green ground the build stands on. */
function SkyScene({ area }: { area: AreaSize }) {
  const W = area.fullWidth;
  const H = area.fullHeight;
  const ground = area.y + area.height; // the bottom of the build grid
  return (
    <>
      <LinearGradient colors={['#A5D8FF', '#D7EEFF', '#EEF8FF']} style={StyleSheet.absoluteFill} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Circle cx={W * 0.1} cy={area.y + 70} r={50} fill="#FFE27A" />
        <Circle cx={W * 0.1} cy={area.y + 70} r={72} fill="#FFE27A" fillOpacity={0.3} />
        {[
          [0.3, 0.2, 80],
          [0.72, 0.12, 100],
          [0.86, 0.42, 70],
          [0.16, 0.5, 64],
        ].map(([fx, fy, r], i) => (
          <Ellipse key={i} cx={W * fx} cy={H * fy} rx={r} ry={r * 0.32} fill="#FFFFFF" fillOpacity={0.85} />
        ))}
        <Path d={`M0 ${ground - 6} Q${W / 2} ${ground - 26} ${W} ${ground - 6} V${H} H0 Z`} fill="#86D97B" />
        <Rect x={0} y={ground + 12} width={W} height={Math.max(0, H - ground - 12)} fill="#6CC463" />
      </Svg>
    </>
  );
}

function Decoration({ deco, cell, color }: { deco: Deco; cell: number; color: string }) {
  switch (deco) {
    case 'window':
      return (
        <View style={styles.center}>
          <View
            style={{
              width: cell * 0.9,
              height: cell * 0.9,
              borderRadius: cell * 0.45,
              backgroundColor: '#BAE6FD',
              borderWidth: cell * 0.12,
              borderColor: '#FFFFFF',
            }}
          />
        </View>
      );
    case 'door':
      return (
        <View style={[styles.center, { alignItems: 'flex-end', paddingRight: cell * 0.3 }]}>
          <View
            style={{ width: cell * 0.2, height: cell * 0.2, borderRadius: cell * 0.1, backgroundColor: '#FACC15' }}
          />
        </View>
      );
    case 'stripe':
      return <View style={[styles.stripe, { height: cell * 0.22, backgroundColor: shade(color, 0.82) }]} />;
    case 'eyes':
      return (
        <View style={[styles.center, { gap: cell * 0.2 }]}>
          <View style={{ flexDirection: 'row', gap: cell * 0.8 }}>
            {[0, 1].map((k) => (
              <View
                key={k}
                style={{
                  width: cell * 0.6,
                  height: cell * 0.6,
                  borderRadius: cell * 0.3,
                  backgroundColor: '#FFFFFF',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <View
                  style={{
                    width: cell * 0.28,
                    height: cell * 0.28,
                    borderRadius: cell * 0.14,
                    backgroundColor: '#1F2433',
                  }}
                />
              </View>
            ))}
          </View>
          <View
            style={{ width: cell * 1.4, height: cell * 0.18, borderRadius: cell * 0.09, backgroundColor: '#1F2433' }}
          />
        </View>
      );
  }
}

const styles = StyleSheet.create({
  title: { backgroundColor: '#FFFFFF', borderRadius: 20, paddingHorizontal: 22, paddingVertical: 8 },
  outline: {
    position: 'absolute',
    borderRadius: 8,
    borderWidth: 2.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(30,41,59,0.3)',
  },
  block: { position: 'absolute', borderRadius: 8, borderBottomWidth: 5, borderRightWidth: 2, overflow: 'hidden' },
  studs: { position: 'absolute', top: 4, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center' },
  shine: {
    position: 'absolute',
    left: 6,
    right: 6,
    bottom: 6,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  stripe: { position: 'absolute', left: 0, right: 0, top: '45%' },
});
