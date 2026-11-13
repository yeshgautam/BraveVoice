// Quiz Show: a game-show board of 16 numbered tiles, each hiding a word and a prize. Pick a number,
// say the word, and the tile flips to show your points. Reach 1,500 points to win the badge.

import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';

import { Bouncy } from '@/components/app/glass';
import { T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords, shuffle } from '@/lib/game-words';

const TARGET = 1500;
const PRIZES = [100, 100, 150, 150, 200, 200, 200, 250, 250, 300, 300, 350, 400, 400, 500, 500];
const TILE_COLORS = ['#3B82F6', '#6366F1', '#0EA5E9', '#2563EB'];

type Tile = { word: string; points: number; open: boolean };

const deal = (): Tile[] => {
  const words = pickWords(16);
  return shuffle(PRIZES).map((points, i) => ({ word: words[i], points, open: false }));
};

export default function QuizShow({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Welcome to the Quiz Show! Pick a number!');
  const [tiles, setTiles] = useState<Tile[]>(deal);
  const [sel, setSel] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [won, setWon] = useState(false);

  const w = area.width;
  const h = area.height;
  const podiumW = 170;
  const GAP = 16;
  const board = Math.min(w - podiumW - 24, h - 10, 920);
  const tile = Math.floor((board - 3 * GAP) / 4);

  const reset = useCallback(() => {
    setTiles(deal());
    setSel(null);
    setScore(0);
    setWon(false);
    fin.say('A brand new board! Pick a number!', 'wave');
  }, [fin]);

  const onResult = (said: boolean) => {
    if (sel === null) return;
    if (!said) return fin.retry();
    const t = tiles[sel];
    setTiles((ts) => ts.map((x, i) => (i === sel ? { ...x, open: true } : x)));
    setSel(null);
    const next = score + t.points;
    setScore(next);
    if (next >= TARGET || tiles.filter((x) => !x.open).length <= 1) {
      fin.cheer(`${t.points} points — you're the champion!`);
      setTimeout(() => setWon(true), 1300);
    } else fin.cheer(t.points >= 400 ? `Big prize! ${t.points} points!` : `${t.points} points!`);
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${score} / ${TARGET}`}
      scene={<Studio width={area.fullWidth} height={area.fullHeight} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={sel !== null ? tiles[sel].word : null}
            enabled
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint="Pick a number!"
          />
        )
      }>
      <View style={[styles.row, { width: w, height: h }]}>
        <Podium score={score}>
          <Character kind="fin" size={110} still outfit={game.outfit} />
        </Podium>
        <View style={[styles.grid, { width: board, gap: GAP }]}>
          {tiles.map((t, i) => (
            <ShowTile
              key={i}
              n={i + 1}
              tile={t}
              size={tile}
              selected={sel === i}
              color={TILE_COLORS[i % TILE_COLORS.length]}
              onPress={!t.open && !voice.listening ? () => setSel(i) : undefined}
            />
          ))}
        </View>
      </View>
    </GameStage>
  );
}

function Podium({ score, children }: { score: number; children: React.ReactNode }) {
  const pop = useSharedValue(1);
  useEffect(() => {
    if (score) pop.value = withSequence(withTiming(1.2, { duration: 140 }), withSpring(1, { damping: 7 }));
  }, [score, pop]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const pct = Math.min(1, score / TARGET);
  return (
    <View style={styles.podium}>
      {children}
      <View style={styles.podiumBox}>
        <T size={18} weight="heavy" color="#FDE68A">
          SCORE
        </T>
        <Animated.View style={style}>
          <T size={44} weight="fun" color="#FFFFFF">
            {score}
          </T>
        </Animated.View>
        <View style={styles.meter}>
          <View style={[styles.meterFill, { height: `${pct * 100}%` }]} />
        </View>
        <T size={16} weight="bold" color="#C7D2FE">
          Goal {TARGET}
        </T>
      </View>
    </View>
  );
}

function ShowTile({
  n,
  tile,
  size,
  selected,
  color,
  onPress,
}: {
  n: number;
  tile: Tile;
  size: number;
  selected: boolean;
  color: string;
  onPress?: () => void;
}) {
  const flip = useSharedValue(tile.open ? 1 : 0);
  useEffect(() => {
    flip.value = withTiming(tile.open ? 1 : 0, { duration: 450 });
  }, [tile.open, flip]);
  const front = useAnimatedStyle(() => ({
    opacity: flip.value < 0.5 ? 1 : 0,
    transform: [{ perspective: 700 }, { rotateX: `${interpolate(flip.value, [0, 1], [0, 180])}deg` }],
  }));
  const back = useAnimatedStyle(() => ({
    opacity: flip.value >= 0.5 ? 1 : 0,
    transform: [{ perspective: 700 }, { rotateX: `${interpolate(flip.value, [0, 1], [-180, 0])}deg` }],
  }));
  return (
    <Bouncy
      waitForFlip={false}
      onPress={onPress}
      disabled={!onPress}
      accessibilityLabel={tile.open ? `${tile.points} points` : `Number ${n}`}>
      <View style={{ width: size, height: size }}>
        <Animated.View style={[styles.tile, { backgroundColor: color }, selected && styles.tileSel, front]}>
          <T size={size * 0.42} weight="fun" color="#FFFFFF">
            {n}
          </T>
          {selected ? (
            <T size={Math.min(30, size / 5)} weight="title" color="#FDE68A">
              {tile.word}
            </T>
          ) : null}
        </Animated.View>
        <Animated.View style={[styles.tile, styles.tileOpen, back]}>
          <Svg width={size * 0.3} height={size * 0.3} viewBox="0 0 24 24">
            <Path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9Z" fill="#F2B705" />
          </Svg>
          <T size={size * 0.24} weight="fun" color="#B45309">
            {tile.points}
          </T>
          <T size={Math.min(24, size / 6)} weight="bold" color="#92400E">
            {tile.word}
          </T>
        </Animated.View>
      </View>
    </Bouncy>
  );
}

/** The TV studio, full screen: dark stage, two spotlights, a shiny floor and blinking marquee bulbs. */
function Studio({ width, height }: { width: number; height: number }) {
  const floor = height * 0.8;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={['#1E1B4B', '#312E81', '#3730A3']} style={StyleSheet.absoluteFill} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Path
          d={`M${width * 0.12} 0 L${width * 0.02} ${floor} L${width * 0.42} ${floor} Z`}
          fill="#FDE68A"
          opacity={0.1}
        />
        <Path
          d={`M${width * 0.88} 0 L${width * 0.58} ${floor} L${width * 0.98} ${floor} Z`}
          fill="#FDE68A"
          opacity={0.1}
        />
        <Path d={`M0 ${floor} H${width} V${height} H0 Z`} fill="#1E1B4B" />
        <Path d={`M0 ${floor} H${width}`} stroke="#F2B705" strokeWidth={6} />
      </Svg>
      <Lights count={Math.ceil(width / 46)} top={floor + 14} />
    </View>
  );
}

/** Blinking marquee bulbs along the stage edge. */
function Lights({ count, top }: { count: number; top: number }) {
  const on = useSharedValue(0);
  useEffect(() => {
    const id = setInterval(() => (on.value = on.value ? 0 : 1), 500);
    return () => clearInterval(id);
  }, [on]);
  const a = useAnimatedStyle(() => ({ opacity: on.value ? 1 : 0.35 }));
  const b = useAnimatedStyle(() => ({ opacity: on.value ? 0.35 : 1 }));
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <Animated.View key={i} style={[styles.bulb, { left: 18 + i * 46, top }, i % 2 ? a : b]} />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.6)',
    backfaceVisibility: 'hidden',
  },
  tileSel: { borderColor: '#E8724A', borderWidth: 6 },
  tileOpen: { backgroundColor: '#FEF3C7', borderColor: '#F2B705' },
  bulb: { position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: '#FDE68A' },
  podium: { alignItems: 'center', width: 170 },
  podiumBox: {
    width: 170,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 14,
    borderRadius: 24,
    backgroundColor: '#312E81',
    borderWidth: 4,
    borderColor: '#F2B705',
    marginTop: -8,
  },
  meter: {
    width: 32,
    height: 170,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  meterFill: { width: '100%', backgroundColor: '#F2B705', borderRadius: 13 },
});
