// Surprise!: a board of 16 prize tiles. Each round you say the word, then a light races around
// the board — tap the big STOP button to land on a tile. Points add up, x2 doubles your score,
// and silly monsters just pull a funny face (no points lost, ever). 6 rounds, then the badge.

import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Polygon, Text as SvgText } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

import { Bouncy } from '@/components/app/glass';
import { T } from '@/components/app/ui';
import {
  type AreaSize,
  GameStage,
  MicButton,
  PermissionNote,
  useAreaSize,
  useFinMood,
  useSayWord,
} from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords, shuffle } from '@/lib/game-words';

const ROUNDS = 6;
const GAP = 16; // between tiles
const STOP = 210; // STOP button size
const SIDE_COL = 250; // score + STOP column, beside the board
const SIDE_ROW = STOP + 10; // score + STOP row, under the board
type Tile = { kind: 'points'; value: number } | { kind: 'double' } | { kind: 'monster'; color: string };

const POINT_VALUES = [150, 250, 300, 400, 450, 500, 550, 750, 900, 1000, 1250];
const TILE_COLORS = ['#3B82F6', '#22C55E', '#F97316', '#EC4899', '#14B8A6', '#8B5CF6', '#F59E0B', '#E5484D'];
const MONSTER_COLORS = ['#84CC16', '#A855F7', '#06B6D4'];

function dealBoard(): Tile[] {
  const tiles: Tile[] = [
    ...shuffle(POINT_VALUES).map((value) => ({ kind: 'points' as const, value })),
    { kind: 'double' },
    { kind: 'double' },
    ...MONSTER_COLORS.map((color) => ({ kind: 'monster' as const, color })),
  ];
  return shuffle(tiles).slice(0, 16);
}

// The light travels clockwise around the edge, then the middle four.
const ORDER = [0, 1, 2, 3, 7, 11, 15, 14, 13, 12, 8, 4, 5, 6, 10, 9];

export default function Surprise({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the word, then hit STOP for a surprise!');
  const [tiles, setTiles] = useState<Tile[]>(dealBoard);
  const [words, setWords] = useState(() => pickWords(ROUNDS));
  const [used, setUsed] = useState<boolean[]>(Array(16).fill(false));
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<'say' | 'spin' | 'landed'>('say');
  const [light, setLight] = useState<number | null>(null);
  const [landed, setLanded] = useState<number | null>(null);
  const [won, setWon] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const step = useRef(0);

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
    },
    []
  );

  const reset = useCallback(() => {
    setTiles(dealBoard());
    setWords(pickWords(ROUNDS));
    setUsed(Array(16).fill(false));
    setRound(0);
    setScore(0);
    setPhase('say');
    setLight(null);
    setLanded(null);
    setWon(false);
    fin.say('New board! Say the word to spin.', 'wave');
  }, [fin]);

  const startSpin = () => {
    setPhase('spin');
    fin.say('Ready… tap STOP!', 'surprised');
    timer.current = setInterval(() => {
      // Skip tiles that were already won.
      for (let k = 0; k < 16; k++) {
        step.current = (step.current + 1) % 16;
        const idx = ORDER[step.current];
        if (!usedRef.current[idx]) {
          setLight(idx);
          break;
        }
      }
    }, 120);
  };
  const usedRef = useRef(used);
  usedRef.current = used;

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    fin.cheer('Great saying! Now spin!');
    setTimeout(startSpin, 700);
  };

  const stop = () => {
    if (phase !== 'spin' || light === null) return;
    if (timer.current) clearInterval(timer.current);
    const idx = light;
    const tile = tiles[idx];
    setLanded(idx);
    setUsed((u) => u.map((x, i) => x || i === idx));
    setPhase('landed');
    let next = score;
    if (tile.kind === 'points') {
      next = score + tile.value;
      fin.cheer(`+${tile.value} points!`);
    } else if (tile.kind === 'double') {
      next = Math.max(score * 2, 200);
      fin.cheer(score > 0 ? 'Double points!' : 'A starter bonus — 200!');
    } else {
      fin.say('A silly monster! Haha — no points, no problem!', 'surprised');
    }
    setScore(next);
    const r = round + 1;
    setRound(r);
    setTimeout(() => {
      setLanded(null);
      setLight(null);
      if (r >= ROUNDS) {
        fin.cheer(`${next} points — amazing!`);
        setTimeout(() => setWon(true), 900);
      } else {
        setPhase('say');
        fin.say('Next word!', 'encourage');
      }
    }, 1900);
  };

  // The board fills the play rect, with the score + STOP beside it (wide) or under it (tall).
  const besideSide = Math.min(area.width - SIDE_COL - 24, area.height);
  const underSide = Math.min(area.width, area.height - SIDE_ROW - 20);
  const stacked = underSide > besideSide;
  const side = Math.floor(Math.max(besideSide, underSide));
  const tileSize = (side - GAP * 3) / 4;

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`Round ${Math.min(round + 1, ROUNDS)} / ${ROUNDS}`}
      scene={<ShowStage area={area} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={phase === 'say' && round < ROUNDS ? words[round] : null}
            enabled={phase === 'say' && round < ROUNDS}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={phase === 'spin' ? 'Tap STOP!' : 'Surprise!'}
          />
        )
      }>
      <View style={[styles.row, stacked && styles.column]}>
        <View style={[styles.board, { width: side, height: side }]}>
          {tiles.map((t, i) => (
            <TileView
              key={i}
              tile={t}
              size={tileSize}
              lit={light === i && phase === 'spin'}
              landed={landed === i}
              used={used[i] && landed !== i}
            />
          ))}
        </View>
        <View style={[styles.side, stacked && styles.sideRow]}>
          <View style={styles.score}>
            <T size={20} weight="heavy" color="#7C2D12">
              SCORE
            </T>
            <Animated.View key={score} entering={ZoomIn.springify().damping(10)}>
              <T size={60} weight="fun" color="#E5484D">
                {score}
              </T>
            </Animated.View>
          </View>
          <StopButton enabled={phase === 'spin'} onPress={stop} />
        </View>
      </View>
    </GameStage>
  );
}

function TileView({
  tile,
  size,
  lit,
  landed,
  used,
}: {
  tile: Tile;
  size: number;
  lit: boolean;
  landed: boolean;
  used: boolean;
}) {
  const color =
    tile.kind === 'points'
      ? TILE_COLORS[(tile.value / 50) % TILE_COLORS.length]
      : tile.kind === 'double'
        ? '#7C3AED'
        : tile.color;
  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          backgroundColor: used ? '#E2E8F0' : color,
          borderColor: lit || landed ? '#FFFFFF' : 'rgba(255,255,255,0.35)',
          borderWidth: lit || landed ? 6 : 3,
          transform: [{ scale: lit ? 1.08 : landed ? 1.12 : 1 }],
        },
        (lit || landed) && styles.glow,
      ]}>
      {used ? (
        <Svg width={size * 0.4} height={size * 0.4} viewBox="0 0 24 24">
          <Path d="M20 6 9 17l-5-5" stroke="#94A3B8" strokeWidth={3} fill="none" strokeLinecap="round" />
        </Svg>
      ) : tile.kind === 'monster' ? (
        <Monster size={size * 0.8} silly={landed} />
      ) : (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <SvgText
            x={50}
            y={tile.kind === 'double' ? 64 : 60}
            textAnchor="middle"
            fontFamily="LuckiestGuy_400Regular"
            fontSize={tile.kind === 'double' ? 40 : tile.value >= 1000 ? 25 : 31}
            fill="#FFFFFF">
            {tile.kind === 'double' ? 'x2' : tile.value}
          </SvgText>
        </Svg>
      )}
    </View>
  );
}

function Monster({ size, silly }: { size: number; silly: boolean }) {
  const wob = useSharedValue(0);
  useEffect(() => {
    wob.value = silly
      ? withRepeat(withSequence(withTiming(-12, { duration: 120 }), withTiming(12, { duration: 120 })), 6, true)
      : withTiming(0);
  }, [silly, wob]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${wob.value}deg` }] }));
  return (
    <Animated.View style={style}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path d="M30 22 L24 6 L40 18 Z M70 22 L76 6 L60 18 Z" fill="#FFFFFF" fillOpacity={0.9} />
        <Ellipse cx={50} cy={55} rx={38} ry={36} fill="#FFFFFF" fillOpacity={0.25} />
        <Circle cx={36} cy={44} r={11} fill="#FFFFFF" />
        <Circle cx={64} cy={44} r={11} fill="#FFFFFF" />
        <Circle cx={silly ? 33 : 38} cy={silly ? 40 : 46} r={5} fill="#1F2433" />
        <Circle cx={silly ? 67 : 62} cy={silly ? 49 : 46} r={5} fill="#1F2433" />
        {silly ? (
          <>
            <Path d="M30 66 Q50 86 70 66 Z" fill="#1F2433" />
            <Path d="M44 72 Q50 90 58 72 Z" fill="#FB7185" />
          </>
        ) : (
          <Path d="M34 68 Q50 78 66 68" stroke="#1F2433" strokeWidth={4} fill="none" strokeLinecap="round" />
        )}
        <Polygon points="40,66 44,72 48,66" fill="#FFFFFF" />
        <Polygon points="52,66 56,72 60,66" fill="#FFFFFF" />
      </Svg>
    </Animated.View>
  );
}

function StopButton({ enabled, onPress }: { enabled: boolean; onPress: () => void }) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = enabled
      ? withRepeat(withSequence(withTiming(1.08, { duration: 380 }), withTiming(1, { duration: 380 })), -1)
      : withTiming(1);
  }, [enabled, pulse]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const oct = Array.from({ length: 8 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 8 + Math.PI / 8;
    return `${(50 + 46 * Math.cos(a)).toFixed(1)},${(50 + 46 * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  return (
    <Bouncy waitForFlip={false} onPress={onPress} disabled={!enabled} accessibilityLabel="Stop">
      <Animated.View style={[{ opacity: enabled ? 1 : 0.4 }, style]}>
        <Svg width={STOP} height={STOP} viewBox="0 0 100 100">
          <Polygon points={oct} fill="#B91C1C" transform="translate(0 3)" />
          <Polygon points={oct} fill="#E5484D" stroke="#FFFFFF" strokeWidth={4} />
          <Path
            d="M20 34 C30 18 60 12 78 22"
            stroke="#FFFFFF"
            strokeOpacity={0.35}
            strokeWidth={6}
            fill="none"
            strokeLinecap="round"
          />
          <SvgText x={50} y={61} textAnchor="middle" fontFamily="LuckiestGuy_400Regular" fontSize={27} fill="#FFFFFF">
            STOP
          </SvgText>
        </Svg>
      </Animated.View>
    </Bouncy>
  );
}

/** A game-show stage filling the whole screen: deep purple, spotlights, sparkles and marquee bulbs. */
function ShowStage({ area }: { area: AreaSize }) {
  const W = area.fullWidth;
  const H = area.fullHeight;
  const bulbs = Math.ceil(W / 56);
  const sparkles = Array.from({ length: 22 }, (_, i) => ({
    x: ((i * 457) % 1000) / 1000,
    y: 0.12 + (((i * 677) % 1000) / 1000) * 0.72,
  }));
  return (
    <>
      <LinearGradient colors={['#1E1B4B', '#312E81', '#4C1D95']} style={StyleSheet.absoluteFill} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Path
          d={`M${W * 0.12} 0 L${W * 0.2} 0 L${W * 0.42} ${H} L${W * 0.02} ${H} Z`}
          fill="#FDE047"
          fillOpacity={0.07}
        />
        <Path
          d={`M${W * 0.8} 0 L${W * 0.88} 0 L${W * 0.98} ${H} L${W * 0.58} ${H} Z`}
          fill="#F0ABFC"
          fillOpacity={0.07}
        />
        {sparkles.map((sp, i) => (
          <Circle
            key={i}
            cx={sp.x * W}
            cy={sp.y * H}
            r={2 + (i % 3)}
            fill="#FFFFFF"
            fillOpacity={0.35 + (i % 3) * 0.15}
          />
        ))}
        <Ellipse cx={W / 2} cy={H + 30} rx={W * 0.6} ry={H * 0.12} fill="#6D28D9" fillOpacity={0.6} />
        {Array.from({ length: bulbs }, (_, i) => (
          <Circle
            key={`b${i}`}
            cx={i * 56 + 28}
            cy={H - 14}
            r={7}
            fill={i % 2 ? '#FDE047' : '#FFFFFF'}
            fillOpacity={0.85}
          />
        ))}
      </Svg>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 24 },
  column: { flexDirection: 'column', gap: 20 },
  board: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
    alignContent: 'center',
    justifyContent: 'center',
  },
  tile: { borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  glow: { shadowColor: '#FDE047', shadowOpacity: 1, shadowRadius: 16, shadowOffset: { width: 0, height: 0 } },
  side: { alignItems: 'center', gap: 24 },
  sideRow: { flexDirection: 'row', gap: 40 },
  score: {
    backgroundColor: '#FFF7ED',
    borderRadius: 28,
    paddingHorizontal: 26,
    paddingVertical: 12,
    alignItems: 'center',
    minWidth: 200,
  },
});
