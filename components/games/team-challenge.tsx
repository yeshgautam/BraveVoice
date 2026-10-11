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

  const w = Math.min(area.width - 10, 1000);
  const h = Math.min(area.height - 10, 620);
  const charSize = Math.min(h * 0.32, 190);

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
        <Side
          name="TEAM PENGUIN"
          colors={['#FF8A5B', '#E8724A']}
          score={kid}
          cheering={cheer === 'kid' || won}
          align="left">
          <Character
            kind="fin"
            size={charSize}
            action={cheer === 'kid' || won ? 'cheer' : 'idle'}
            outfit={game.outfit}
          />
          <Character kind="turtle" size={charSize * 0.8} action={cheer === 'kid' || won ? 'clap' : 'idle'} />
        </Side>
        <Side name="TEAM BEAR" colors={['#4ADE80', '#16A34A']} score={rival} cheering={cheer === 'rival'} align="right">
          <Character kind="bear" size={charSize} action={cheer === 'rival' ? 'cheer' : won ? 'clap' : 'idle'} />
        </Side>
        <View style={[styles.center, { top: h * 0.08 }]} pointerEvents="none">
          <Animated.View key={round} entering={ZoomIn.springify().damping(11)} style={styles.wordBox}>
            <T size={14} weight="heavy" color="#6E6B88">
              ROUND {round + 1}
            </T>
            <T size={44} weight="fun" color="#1A6FA8">
              {words[round % words.length]}
            </T>
          </Animated.View>
          <Svg width={80} height={80} viewBox="0 0 80 80" style={{ marginTop: 6 }}>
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
  colors,
  score,
  cheering,
  align,
  children,
}: {
  name: string;
  colors: [string, string];
  score: number;
  cheering: boolean;
  align: 'left' | 'right';
  children: React.ReactNode;
}) {
  const pop = useSharedValue(1);
  useEffect(() => {
    if (score) pop.value = withSequence(withTiming(1.25, { duration: 150 }), withSpring(1, { damping: 6 }));
  }, [score, pop]);
  const scoreStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return (
    <LinearGradient
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={[styles.side, cheering && styles.sideOn]}>
      <View style={[styles.teamHead, align === 'right' && { alignItems: 'flex-end' }]}>
        <T size={18} weight="heavy" color="#FFFFFF" style={{ letterSpacing: 1 }}>
          {name}
        </T>
        <Animated.View style={[styles.scoreBox, scoreStyle]}>
          <T size={54} weight="fun" color={colors[1]}>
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
      {/* podium */}
      <View style={styles.podium} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  stage: { flexDirection: 'row', borderRadius: 34, overflow: 'hidden', borderWidth: 4, borderColor: '#FFFFFF' },
  side: { flex: 1, padding: 18, justifyContent: 'space-between' },
  sideOn: { borderWidth: 6, borderColor: '#FDE68A' },
  teamHead: { gap: 6 },
  scoreBox: {
    width: 96,
    height: 96,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pips: { flexDirection: 'row', gap: 6 },
  pip: { width: 18, height: 18, borderRadius: 9 },
  crew: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', marginBottom: 6 },
  podium: { height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.15)', marginHorizontal: 20 },
  center: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  wordBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    paddingHorizontal: 30,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#F2B705',
    minWidth: 220,
  },
});
