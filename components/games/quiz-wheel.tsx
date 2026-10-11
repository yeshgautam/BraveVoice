// Quiz Wheel: say the word on the card, then spin the big prize wheel for points. Fin takes a spin
// after you. Five rounds — the most points wins the badge (Fin is a gentle player).

import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';

import { Bouncy } from '@/components/app/glass';
import { T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const ROUNDS = 5;
const VALUES = [100, 250, 50, 400, 150, 300, 75, 500, 200, 350];
const COLORS = [
  '#EF4444',
  '#3B82F6',
  '#F59E0B',
  '#22C55E',
  '#A855F7',
  '#EC4899',
  '#14B8A6',
  '#F97316',
  '#6366F1',
  '#84CC16',
];
const SEG = 360 / VALUES.length;

type Phase = 'say' | 'spin' | 'spinning' | 'fin';

export default function QuizWheel({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the word, then spin the wheel!');
  const [words, setWords] = useState(() => pickWords(ROUNDS));
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<Phase>('say');
  const [kidScore, setKidScore] = useState(0);
  const [finScore, setFinScore] = useState(0);
  const [lastWin, setLastWin] = useState<{ who: 'kid' | 'fin'; value: number } | null>(null);
  const [won, setWon] = useState(false);
  const rot = useSharedValue(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  const size = Math.min(area.width - 220, area.height - 30, 560);

  const reset = useCallback(() => {
    setWords(pickWords(ROUNDS));
    setRound(0);
    setPhase('say');
    setKidScore(0);
    setFinScore(0);
    setLastWin(null);
    setWon(false);
    fin.say('New game! Say the word to earn a spin.', 'wave');
  }, [fin]);

  /** Spin so segment `i` stops under the pointer; returns after the animation. */
  const spinTo = (i: number, done: () => void) => {
    const turns = Math.ceil(rot.value / 360) * 360 + 360 * 4;
    rot.value = withTiming(turns - i * SEG - SEG / 2 + (Math.random() - 0.5) * SEG * 0.6, {
      duration: 2600,
      easing: Easing.out(Easing.cubic),
    });
    later(done, 2650);
  };

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    setPhase('spin');
    fin.cheer('You earned a spin! Tap Spin!');
  };

  const kidSpin = () => {
    if (phase !== 'spin') return;
    setPhase('spinning');
    const i = Math.floor(Math.random() * VALUES.length);
    spinTo(i, () => {
      const v = VALUES[i];
      const kid = kidScore + v;
      setKidScore(kid);
      setLastWin({ who: 'kid', value: v });
      fin.cheer(`${v} points!`);
      later(() => finTurn(kid), 1300);
    });
  };

  const finTurn = (kid: number) => {
    setPhase('fin');
    fin.think('My spin!');
    // Fin only lands on smaller prizes, and never passes you.
    const options = VALUES.map((v, i) => [v, i]).filter(([v]) => finScore + v < kid);
    const [v, i] = options.length ? options[Math.floor(Math.random() * options.length)] : [0, VALUES.indexOf(50)];
    spinTo(i, () => {
      const val = options.length ? v : 0;
      setFinScore((s) => s + val);
      setLastWin({ who: 'fin', value: val });
      const next = round + 1;
      if (next >= ROUNDS) {
        fin.cheer('You have the most points!');
        later(() => setWon(true), 1400);
        return;
      }
      fin.say(val ? `I got ${val}. Your turn!` : 'Oops, a miss! Your turn!', 'encourage');
      setRound(next);
      later(() => setPhase('say'), 900);
    });
  };

  const wheelStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.value}deg` }] }));

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`Round ${Math.min(round + 1, ROUNDS)} / ${ROUNDS}`}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : phase === 'say' ? (
          <MicButton word={words[round]} enabled say={voice.say} listening={voice.listening} onResult={onResult} />
        ) : (
          <Bouncy waitForFlip={false} onPress={kidSpin} disabled={phase !== 'spin'} accessibilityLabel="Spin the wheel">
            <View style={[styles.spinBtn, phase !== 'spin' && { opacity: 0.45 }]}>
              <T size={28} weight="title" color="#FFFFFF">
                {phase === 'spin' ? 'SPIN!' : phase === 'fin' ? "Fin's spin…" : 'Spinning…'}
              </T>
            </View>
          </Bouncy>
        )
      }>
      <View style={styles.row}>
        <ScoreCard label="YOU" score={kidScore} color="#E8724A" flash={lastWin?.who === 'kid' ? lastWin.value : null}>
          <View style={styles.kidBadge}>
            <T size={30} weight="fun" color="#FFFFFF">
              ★
            </T>
          </View>
        </ScoreCard>

        <View style={{ width: size, height: size + 20, alignItems: 'center' }}>
          <View style={[styles.pointer]}>
            <Svg width={44} height={52} viewBox="0 0 44 52">
              <Path d="M22 50 L4 10 A20 20 0 0 1 40 10 Z" fill="#1F2433" />
              <Circle cx={22} cy={16} r={7} fill="#F2B705" />
            </Svg>
          </View>
          <Animated.View style={[{ width: size, height: size, marginTop: 16 }, wheelStyle]}>
            <Svg width={size} height={size} viewBox="-110 -110 220 220">
              <Defs>
                <RadialGradient id="hub" cx="50%" cy="40%" r="60%">
                  <Stop offset="0" stopColor="#FFF4C2" />
                  <Stop offset="1" stopColor="#E0A21B" />
                </RadialGradient>
              </Defs>
              <Circle r={108} fill="#1F2433" />
              <Circle r={103} fill="#F2B705" />
              {VALUES.map((v, i) => {
                const a0 = ((i * SEG - 90) * Math.PI) / 180;
                const a1 = (((i + 1) * SEG - 90) * Math.PI) / 180;
                const mid = i * SEG + SEG / 2;
                const r = 96;
                return (
                  <G key={i}>
                    <Path
                      d={`M0 0 L${r * Math.cos(a0)} ${r * Math.sin(a0)} A${r} ${r} 0 0 1 ${r * Math.cos(a1)} ${r * Math.sin(a1)} Z`}
                      fill={COLORS[i]}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                    <G transform={`rotate(${mid})`}>
                      <SvgText
                        x={0}
                        y={-62}
                        fontSize={17}
                        fontFamily="LuckiestGuy_400Regular"
                        fill="#FFFFFF"
                        textAnchor="middle"
                        stroke="#00000033"
                        strokeWidth={0.6}>
                        {v}
                      </SvgText>
                    </G>
                  </G>
                );
              })}
              {VALUES.map((_, i) => {
                const a = ((i * SEG - 90) * Math.PI) / 180;
                return <Circle key={`p${i}`} cx={100 * Math.cos(a)} cy={100 * Math.sin(a)} r={3.5} fill="#FFFFFF" />;
              })}
              <Circle r={26} fill="url(#hub)" stroke="#FFFFFF" strokeWidth={4} />
              <Path d="M0 -14 l4 9 10 1-7.5 7 2 10-8.5-5-8.5 5 2-10-7.5-7 10-1Z" fill="#FFFFFF" />
            </Svg>
          </Animated.View>
        </View>

        <ScoreCard label="FIN" score={finScore} color="#1A6FA8" flash={lastWin?.who === 'fin' ? lastWin.value : null}>
          <Character kind="fin" size={72} still outfit={game.outfit} />
        </ScoreCard>
      </View>
    </GameStage>
  );
}

function ScoreCard({
  label,
  score,
  color,
  flash,
  children,
}: {
  label: string;
  score: number;
  color: string;
  flash: number | null;
  children: React.ReactNode;
}) {
  const pop = useSharedValue(1);
  useEffect(() => {
    pop.value = withSequence(withTiming(1.18, { duration: 140 }), withTiming(1, { duration: 220 }));
  }, [score, pop]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return (
    <View style={[styles.card, { borderColor: color }]}>
      {children}
      <T size={15} weight="heavy" color={color}>
        {label}
      </T>
      <Animated.View style={style}>
        <T size={34} weight="fun" color={color}>
          {score}
        </T>
      </Animated.View>
      {flash ? (
        <Animated.View
          key={`${score}`}
          entering={ZoomIn.springify()}
          style={[styles.flash, { backgroundColor: color }]}>
          <T size={15} weight="heavy" color="#FFFFFF">
            +{flash}
          </T>
        </Animated.View>
      ) : (
        <Animated.View entering={FadeInDown} style={{ height: 26 }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  pointer: { position: 'absolute', top: 0, zIndex: 3 },
  card: {
    width: 96,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 4,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    gap: 2,
  },
  kidBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#E8724A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  flash: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2, height: 26, justifyContent: 'center' },
  spinBtn: {
    minWidth: 200,
    minHeight: 76,
    borderRadius: 38,
    backgroundColor: '#E5484D',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 6,
    borderBottomColor: '#B91C1C',
  },
});
