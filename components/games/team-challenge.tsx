// Team Challenge: Team Penguin (you + Shelly) vs Team Bear (Bruno + Fin's buddy) on a split
// stage. Each round a word pops up — say it to win the point for your team! Sometimes Team Bear
// buzzes in first. First team to 5 points wins (Team Bear is a friendly rival).

import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const GOAL = 5;

export default function TeamChallenge({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the word to win the point for your team!');
  const [words, setWords] = useState(() => pickWords(14));
  const [round, setRound] = useState(0);
  const [kid, setKid] = useState(0);
  const [rival, setRival] = useState(0);
  const [busy, setBusy] = useState(false);
  const [cheer, setCheer] = useState<'kid' | 'rival' | null>(null);
  const [won, setWon] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  const w = area.width;
  const h = area.height;
  const charSize = Math.min(h * 0.4, w * 0.21, 290);

  const reset = useCallback(() => {
    setWords(pickWords(14));
    setRound(0);
    setKid(0);
    setRival(0);
    setBusy(false);
    setCheer(null);
    setWon(false);
    fin.say('New challenge! Ready, set, talk!', 'wave');
  }, [fin]);

  const nextRound = () => {
    setCheer(null);
    setRound((r) => r + 1);
    setBusy(false);
  };

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    setBusy(true);
    const k = kid + 1;
    setKid(k);
    setCheer('kid');
    if (k >= GOAL) {
      fin.cheer('Team Penguin wins!');
      later(() => setWon(true), 1400);
      return;
    }
    fin.cheer('Point for Team Penguin!');
    // Now and then Team Bear answers a bonus word too (but never reaches 5 first).
    if (Math.random() < 0.4 && rival < GOAL - 1) {
      later(() => {
        setRival((r) => r + 1);
        setCheer('rival');
        fin.say('Team Bear got a bonus point!', 'surprised');
      }, 1400);
      later(nextRound, 2800);
    } else later(nextRound, 1500);
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${kid} – ${rival}`}
      scene={
        <TeamStage
          width={area.fullWidth}
          height={area.fullHeight}
          split={area.x + w / 2}
          floor={area.y + h - 30}
          cheer={cheer === 'kid' || won ? 'kid' : cheer === 'rival' ? 'rival' : null}
        />
      }
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={busy ? null : words[round % words.length]}
            enabled={!busy}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint="Next word…"
          />
        )
      }>
      <View style={[styles.stage, { width: w, height: h }]}>
        <Side name="TEAM PENGUIN" color="#E8724A" score={kid} align="left">
          <Character
            kind="fin"
            size={charSize}
            action={cheer === 'kid' || won ? 'cheer' : 'idle'}
            outfit={game.outfit}
          />
          <Character kind="turtle" size={charSize * 0.8} action={cheer === 'kid' || won ? 'clap' : 'idle'} />
        </Side>
        <Side name="TEAM BEAR" color="#16A34A" score={rival} align="right">
          <Character kind="bear" size={charSize} action={cheer === 'rival' ? 'cheer' : won ? 'clap' : 'idle'} />
        </Side>
        <View style={[styles.center, { top: h * 0.08 }]} pointerEvents="none">
          <Animated.View key={round} entering={ZoomIn.springify().damping(11)} style={styles.wordBox}>
            <T size={18} weight="heavy" color="#6E6B88">
              ROUND {round + 1}
            </T>
            <T size={60} weight="fun" color="#1A6FA8">
              {words[round % words.length]}
            </T>
          </Animated.View>
          <Svg width={100} height={100} viewBox="0 0 80 80" style={{ marginTop: 8 }}>
            <Circle cx={40} cy={40} r={36} fill="#FFFFFF" stroke="#1F2433" strokeWidth={5} />
            <Path d="M40 40 L40 14" stroke="#E5484D" strokeWidth={5} strokeLinecap="round" />
            <Path d="M40 40 L58 48" stroke="#1F2433" strokeWidth={5} strokeLinecap="round" />
            <Rect x={34} y={0} width={12} height={8} rx={3} fill="#1F2433" />
          </Svg>
        </View>
      </View>
    </GameStage>
  );
}

function Side({
  name,
  color,
  score,
  align,
  children,
}: {
  name: string;
  color: string;
  score: number;
  align: 'left' | 'right';
  children: React.ReactNode;
}) {
  const pop = useSharedValue(1);
  useEffect(() => {
    if (score) pop.value = withSequence(withTiming(1.25, { duration: 150 }), withSpring(1, { damping: 6 }));
  }, [score, pop]);
  const scoreStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return (
    <View style={styles.side}>
      <View style={[styles.teamHead, align === 'right' && { alignItems: 'flex-end' }]}>
        <T size={24} weight="heavy" color="#FFFFFF" style={{ letterSpacing: 1 }}>
          {name}
        </T>
        <Animated.View style={[styles.scoreBox, scoreStyle]}>
          <T size={68} weight="fun" color={color}>
            {score}
          </T>
        </Animated.View>
        <View style={styles.pips}>
          {Array.from({ length: GOAL }, (_, i) => (
            <View key={i} style={[styles.pip, { backgroundColor: i < score ? '#FFFFFF' : 'rgba(255,255,255,0.3)' }]} />
          ))}
        </View>
      </View>
      <View style={styles.crew}>{children}</View>
    </View>
  );
}

/**
 * The split stage, edge to edge: Team Penguin's orange half and Team Bear's green half meet at
 * `split`; a spotlight falls on whichever team just scored, and both crews stand on a podium.
 */
function TeamStage({
  width,
  height,
  split,
  floor,
  cheer,
}: {
  width: number;
  height: number;
  split: number;
  floor: number;
  cheer: 'kid' | 'rival' | null;
}) {
  const leftMid = split / 2;
  const rightMid = split + (width - split) / 2;
  const beam = (cx: number) =>
    `M${cx - 60} 0 L${cx + 60} 0 L${cx + width * 0.2} ${floor} L${cx - width * 0.2} ${floor} Z`;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={['#FF9F75', '#E8724A']}
        style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: split }}
      />
      <LinearGradient
        colors={['#4ADE80', '#16A34A']}
        style={{ position: 'absolute', left: split, top: 0, bottom: 0, right: 0 }}
      />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        {cheer ? <Path d={beam(cheer === 'kid' ? leftMid : rightMid)} fill="#FEF9C3" opacity={0.35} /> : null}
        {/* the line between the teams */}
        <Rect x={split - 4} y={0} width={8} height={height} fill="#FFFFFF" opacity={0.7} />
        {/* stage floor + podiums */}
        <Rect x={0} y={floor} width={width} height={height - floor} fill="#000000" opacity={0.12} />
        <Rect
          x={leftMid - split * 0.38}
          y={floor - 14}
          width={split * 0.76}
          height={28}
          rx={14}
          fill="#000000"
          opacity={0.15}
        />
        <Rect
          x={rightMid - (width - split) * 0.38}
          y={floor - 14}
          width={(width - split) * 0.76}
          height={28}
          rx={14}
          fill="#000000"
          opacity={0.15}
        />
        {Array.from({ length: 14 }, (_, i) => (
          <Circle
            key={i}
            cx={((i * 157) % 100) * 0.01 * width}
            cy={((i * 71) % 100) * 0.01 * floor * 0.9}
            r={4 + (i % 3) * 2}
            fill="#FFFFFF"
            opacity={0.25}
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flexDirection: 'row' },
  side: { flex: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 18, justifyContent: 'space-between' },
  teamHead: { gap: 8 },
  scoreBox: {
    width: 120,
    height: 120,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pips: { flexDirection: 'row', gap: 8 },
  pip: { width: 24, height: 24, borderRadius: 12 },
  crew: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  center: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  wordBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    paddingHorizontal: 40,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 5,
    borderColor: '#F2B705',
    minWidth: 280,
  },
});
