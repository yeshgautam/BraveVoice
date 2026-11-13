// Shape Puzzles: a tangram-style animal (bird, cat or fish) waits as dashed outlines. Each word
// you say earns the next colored shape, which flies in, spins and snaps into its slot. Place all
// 7 pieces and the animal comes alive with a wiggle — that wins the badge.

import { useCallback, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  Keyframe,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';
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

type Piece = { points: string; color: string };
type Animal = {
  name: string;
  bg: readonly [string, string];
  pieces: Piece[];
  eyes: [number, number][];
  smile?: string;
};

const ANIMALS: Animal[] = [
  {
    name: 'a bird',
    bg: ['#E0F2FE', '#BAE6FD'],
    pieces: [
      { points: '110,230 270,230 190,140', color: '#F97316' },
      { points: '40,150 112,172 72,205', color: '#8B5CF6' },
      { points: '150,192 214,160 232,200 168,216', color: '#F59E0B' },
      { points: '226,176 262,130 282,176', color: '#14B8A6' },
      { points: '255,75 305,75 305,125 255,125', color: '#FACC15' },
      { points: '305,90 348,100 305,113', color: '#E5484D' },
      { points: '170,230 192,230 204,272 182,272', color: '#EC4899' },
    ],
    eyes: [[284, 96]],
  },
  {
    name: 'a cat',
    bg: ['#FCE7F3', '#FBCFE8'],
    pieces: [
      { points: '105,90 215,90 215,170 105,170', color: '#F97316' },
      { points: '108,90 128,38 152,90', color: '#FB923C' },
      { points: '168,90 192,38 212,90', color: '#FB923C' },
      { points: '160,170 320,260 160,260', color: '#8B5CF6' },
      { points: '300,250 342,196 358,210 318,262', color: '#22A55B' },
      { points: '160,260 205,260 182,288', color: '#3B82F6' },
      { points: '128,170 192,170 160,192', color: '#E5484D' },
    ],
    eyes: [
      [140, 122],
      [182, 122],
    ],
    smile: 'M150 145 Q160 155 170 145',
  },
  {
    name: 'a fish',
    bg: ['#CCFBF1', '#99F6E4'],
    pieces: [
      { points: '120,150 210,80 300,150 210,220', color: '#3B82F6' },
      { points: '300,150 362,95 362,150', color: '#F97316' },
      { points: '300,150 362,150 362,205', color: '#FB923C' },
      { points: '168,104 198,52 242,90', color: '#EC4899' },
      { points: '182,198 215,248 240,202', color: '#8B5CF6' },
      { points: '120,150 162,117 162,183', color: '#FACC15' },
      { points: '230,96 258,118 258,182 230,204', color: '#14B8A6' },
    ],
    eyes: [[145, 146]],
  },
];

const flyIn = new Keyframe({
  0: { transform: [{ translateY: 320 }, { rotate: '-140deg' }, { scale: 0.4 }] },
  70: { transform: [{ translateY: -14 }, { rotate: '12deg' }, { scale: 1.08 }], easing: Easing.out(Easing.cubic) },
  100: { transform: [{ translateY: 0 }, { rotate: '0deg' }, { scale: 1 }] },
}).duration(760);

function bbox(points: string) {
  const xy = points.split(' ').map((p) => p.split(',').map(Number));
  const xs = xy.map((p) => p[0]);
  const ys = xy.map((p) => p[1]);
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  return `${x0 - 4} ${y0 - 4} ${Math.max(...xs) - x0 + 8} ${Math.max(...ys) - y0 + 8}`;
}

export default function ShapePuzzles({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the word to earn a shape for the puzzle!');
  const [animal, setAnimal] = useState<Animal>(() => pick(ANIMALS));
  const [words, setWords] = useState(() => pickWords(7));
  const [placed, setPlaced] = useState(0);
  const [round, setRound] = useState(0);
  const [won, setWon] = useState(false);
  const total = animal.pieces.length;
  const done = placed >= total;

  const wiggle = useSharedValue(0);
  useEffect(() => {
    wiggle.value = done
      ? withRepeat(withSequence(withTiming(-5, { duration: 160 }), withTiming(5, { duration: 160 })), 6, true, () => {
          wiggle.value = withTiming(0);
        })
      : 0;
  }, [done, wiggle]);
  const wiggleStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${wiggle.value}deg` }] }));

  const reset = useCallback(() => {
    setAnimal((a) => pick(ANIMALS.filter((x) => x !== a)));
    setWords(pickWords(7));
    setPlaced(0);
    setRound((r) => r + 1);
    setWon(false);
    fin.say('A new puzzle! What animal could it be?', 'thinking');
  }, [fin]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const n = placed + 1;
    setPlaced(n);
    if (n >= total) {
      fin.cheer(`It's ${animal.name}!`);
      setTimeout(() => setWon(true), 2200);
    } else fin.cheer(n === total - 1 ? 'Just one more shape!' : 'Snap! It fits!');
  };

  // The 4:3 puzzle fills the play rect.
  const w = Math.floor(Math.min(area.width, area.height / 0.75));
  const h = w * 0.75;
  const next = animal.pieces[placed];

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${placed} / ${total}`}
      scene={<PuzzleScene area={area} bg={animal.bg} />}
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
            hint="Puzzle done!"
          />
        )
      }>
      <Animated.View style={[{ width: w, height: h }, wiggleStyle]}>
        <Svg width={w} height={h} viewBox="0 0 400 300" style={StyleSheet.absoluteFill}>
          {animal.pieces.map((p, i) =>
            i >= placed ? (
              <Polygon
                key={`o${i}`}
                points={p.points}
                fill={i === placed ? `${p.color}26` : 'rgba(255,255,255,0.55)'}
                stroke={i === placed ? p.color : '#64748B'}
                strokeWidth={i === placed ? 3 : 2}
                strokeDasharray="7 6"
                strokeLinejoin="round"
              />
            ) : null
          )}
        </Svg>
        {animal.pieces.slice(0, placed).map((p, i) => (
          <Animated.View key={`${round}-${i}`} entering={flyIn} style={StyleSheet.absoluteFill}>
            <Svg width={w} height={h} viewBox="0 0 400 300">
              <Polygon points={p.points} fill={p.color} stroke="#FFFFFF" strokeWidth={3} strokeLinejoin="round" />
            </Svg>
          </Animated.View>
        ))}
        {done ? (
          <Animated.View entering={ZoomIn.delay(300).springify()} style={StyleSheet.absoluteFill}>
            <Svg width={w} height={h} viewBox="0 0 400 300">
              {animal.eyes.map(([x, y], i) => (
                <Circle key={i} cx={x} cy={y} r={8} fill="#FFFFFF" />
              ))}
              {animal.eyes.map(([x, y], i) => (
                <Circle key={`p${i}`} cx={x + 1.5} cy={y + 1} r={4.5} fill="#1F2433" />
              ))}
              {animal.smile ? (
                <Path d={animal.smile} stroke="#1F2433" strokeWidth={3} fill="none" strokeLinecap="round" />
              ) : null}
            </Svg>
          </Animated.View>
        ) : null}
        {next ? (
          <Animated.View key={`n${placed}`} entering={FadeIn} style={styles.next}>
            <T size={18} weight="heavy" color="#475569">
              NEXT SHAPE
            </T>
            <Svg width={110} height={96} viewBox={bbox(next.points)}>
              <Polygon points={next.points} fill={next.color} stroke="#FFFFFF" strokeWidth={3} strokeLinejoin="round" />
            </Svg>
          </Animated.View>
        ) : (
          <Animated.View entering={ZoomIn.delay(500)} style={styles.reveal}>
            <T size={44} weight="fun" color="#1A6FA8">
              {animal.name}!
            </T>
          </Animated.View>
        )}
      </Animated.View>
    </GameStage>
  );
}

/** The animal's colored world, filling the whole screen: a soft sky, a sun and rolling hills. */
function PuzzleScene({ area, bg }: { area: AreaSize; bg: readonly [string, string] }) {
  const W = area.fullWidth;
  const H = area.fullHeight;
  return (
    <>
      <LinearGradient colors={[bg[0], '#FFFFFF', bg[0]]} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Circle cx={area.x + area.width - 70} cy={area.y + 60} r={44} fill="#FFFFFF" fillOpacity={0.7} />
        <Circle cx={W * 0.06} cy={H * 0.98} r={H * 0.2} fill={bg[1]} />
        <Circle cx={W * 0.97} cy={H * 1.02} r={H * 0.16} fill={bg[1]} />
        <Circle cx={W * 0.5} cy={H * 1.12} r={H * 0.18} fill={bg[1]} fillOpacity={0.6} />
      </Svg>
    </>
  );
}

const styles = StyleSheet.create({
  next: {
    position: 'absolute',
    top: 14,
    left: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 14,
    alignItems: 'center',
    gap: 6,
    minWidth: 140,
  },
  reveal: {
    position: 'absolute',
    bottom: 14,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 28,
    paddingVertical: 6,
  },
});
