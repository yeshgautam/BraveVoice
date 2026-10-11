// Answer Match: six numbered superhero cards each carry a word. A picture flashes up in a comic
// burst — tap the hero whose word matches it, then say the word out loud to send that hero
// flying. Match all 6 heroes to win the badge.

import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { Bouncy } from '@/components/app/glass';
import { T } from '@/components/app/ui';
import { GLYPHS, GlyphKey } from '@/components/characters/glyphs';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { shuffle } from '@/lib/game-words';

type Pic = { word: string; glyph: GlyphKey; color: string };
const PICS: Pic[] = [
  { word: 'rocket', glyph: 'rocket', color: '#8B5CF6' },
  { word: 'star', glyph: 'star', color: '#F59E0B' },
  { word: 'fish', glyph: 'fish', color: '#14B8A6' },
  { word: 'kite', glyph: 'kite', color: '#F97316' },
  { word: 'heart', glyph: 'heart', color: '#EC4899' },
  { word: 'gift', glyph: 'gift', color: '#E5484D' },
  { word: 'whale', glyph: 'whale', color: '#3B82F6' },
  { word: 'trophy', glyph: 'trophy', color: '#CA8A04' },
  { word: 'planet', glyph: 'planet', color: '#6366F1' },
  { word: 'bolt', glyph: 'bolt', color: '#EAB308' },
  { word: 'cloud', glyph: 'cloud', color: '#38BDF8' },
  { word: 'anchor', glyph: 'anchor', color: '#1E3A8A' },
];
const HERO_COLORS = ['#E5484D', '#3B82F6', '#22A55B', '#F97316', '#8B5CF6', '#EC4899'];
const COUNT = 6;

function deal() {
  const pics = shuffle(PICS).slice(0, COUNT);
  return { pics, order: shuffle(pics.map((_, i) => i)) };
}

export default function AnswerMatch({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Which hero has the word for this picture?');
  const [{ pics, order }, setDeal] = useState(deal);
  const [step, setStep] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);
  const [won, setWon] = useState(false);

  const target = step < COUNT ? order[step] : null;
  const landscape = area.width > area.height * 1.1;
  const cols = landscape ? 3 : 3;
  const burst = Math.min(area.height * (landscape ? 0.42 : 0.34), 300);
  const cardW = Math.min((area.width - 40 - 16 * (cols - 1)) / cols, 230);
  const cardH = Math.min(cardW * 0.78, (area.height - burst - 50) / 2 - 10);

  const reset = useCallback(() => {
    setDeal(deal());
    setStep(0);
    setSel(null);
    setDone([]);
    setWon(false);
    fin.say('New heroes are ready!', 'wave');
  }, [fin]);

  const tap = (i: number) => {
    if (target === null || done.includes(i) || voice.listening) return;
    if (i !== target) {
      setWrong(i);
      setTimeout(() => setWrong(null), 500);
      return fin.say(`That hero says "${pics[i].word}". Look again!`, 'encourage');
    }
    setSel(i);
    fin.say(`Yes! Now say "${pics[i].word}"!`, 'listening');
  };

  const onResult = (ok: boolean) => {
    if (sel === null) return;
    if (!ok) return fin.retry();
    const d = [...done, sel];
    setDone(d);
    setSel(null);
    const n = step + 1;
    setStep(n);
    if (n >= COUNT) {
      fin.cheer('All heroes matched!');
      setTimeout(() => setWon(true), 1000);
    } else fin.cheer('POW! Super match!');
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${done.length} / ${COUNT}`}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={sel !== null ? pics[sel].word : null}
            enabled={sel !== null}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={target !== null ? 'Tap the matching hero!' : 'All done!'}
          />
        )
      }>
      <View style={[styles.scene, { width: area.width, height: area.height }]}>
        <LinearGradient colors={['#60A5FA', '#93C5FD', '#DBEAFE']} style={StyleSheet.absoluteFill} />
        <Skyline width={area.width} height={area.height} />
        <View style={{ alignItems: 'center', justifyContent: 'center', height: burst + 20 }}>
          {target !== null ? <Burst key={step} pic={pics[target]} size={burst} /> : null}
        </View>
        <View style={[styles.grid, { width: cardW * cols + 16 * (cols - 1) }]}>
          {pics.map((p, i) => (
            <HeroCard
              key={p.word}
              n={i + 1}
              word={p.word}
              color={HERO_COLORS[i]}
              w={cardW}
              h={cardH}
              selected={sel === i}
              done={done.includes(i)}
              wrong={wrong === i}
              onPress={() => tap(i)}
            />
          ))}
        </View>
      </View>
    </GameStage>
  );
}

function Burst({ pic, size }: { pic: Pic; size: number }) {
  const spin = useSharedValue(0);
  useEffect(() => {
    spin.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [spin]);
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-4 + 8 * spin.value}deg` }, { scale: 1 + 0.03 * spin.value }],
  }));
  const pts = Array.from({ length: 24 }, (_, i) => {
    const r = i % 2 ? 72 : 98;
    const a = (Math.PI * 2 * i) / 24;
    return `${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`;
  });
  return (
    <Animated.View entering={ZoomIn.springify().damping(10)} style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 200 200">
        <Path d={`M${pts.join(' L')} Z`} fill="#FDE047" stroke="#1F2433" strokeWidth={5} strokeLinejoin="round" />
        <Circle cx={100} cy={100} r={64} fill="#FFFFFF" stroke="#1F2433" strokeWidth={4} />
        <G
          transform="translate(58 58) scale(3.5)"
          fill="none"
          stroke={pic.color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round">
          {GLYPHS[pic.glyph].map((d) => (
            <Path key={d} d={d} />
          ))}
        </G>
      </Svg>
    </Animated.View>
  );
}

function HeroCard({
  n,
  word,
  color,
  w,
  h,
  selected,
  done,
  wrong,
  onPress,
}: {
  n: number;
  word: string;
  color: string;
  w: number;
  h: number;
  selected: boolean;
  done: boolean;
  wrong: boolean;
  onPress: () => void;
}) {
  const shake = useSharedValue(0);
  const fly = useSharedValue(0);
  useEffect(() => {
    if (wrong)
      shake.value = withSequence(
        withTiming(-8, { duration: 60 }),
        withTiming(8, { duration: 80 }),
        withSpring(0, { damping: 5 })
      );
  }, [wrong, shake]);
  useEffect(() => {
    if (done)
      fly.value = withSequence(
        withTiming(-40, { duration: 240, easing: Easing.out(Easing.quad) }),
        withSpring(0, { damping: 8 })
      );
  }, [done, fly]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }, { translateY: fly.value }] }));
  const hero = Math.min(h * 0.62, w * 0.42);

  return (
    <Bouncy waitForFlip={false} onPress={onPress} disabled={done} accessibilityLabel={`Hero ${n}, ${word}`}>
      <Animated.View
        style={[
          styles.card,
          {
            width: w,
            height: h,
            borderColor: selected ? '#E8724A' : '#1F2433',
            backgroundColor: done ? `${color}33` : '#FFFFFF',
          },
          selected && { borderWidth: 6 },
          style,
        ]}>
        <View style={[styles.num, { backgroundColor: color }]}>
          <T size={18} weight="fun" color="#FFFFFF">
            {n}
          </T>
        </View>
        <Hero size={hero} color={color} flying={done} />
        <T size={Math.min(26, w / 6.5)} weight="fun" color={done ? color : '#1F2433'}>
          {word}
        </T>
      </Animated.View>
    </Bouncy>
  );
}

function Hero({ size, color, flying }: { size: number; color: string; flying: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d={flying ? 'M30 40 L4 86 L50 70 L96 86 L70 40 Z' : 'M28 44 L18 94 L50 86 L82 94 L72 44 Z'} fill={color} />
      <Rect x={32} y={44} width={36} height={40} rx={12} fill={color} />
      <Path d="M44 54 L50 64 L56 54 Z" fill="#FDE047" />
      <Circle cx={50} cy={30} r={20} fill="#FCD9B6" />
      <Path d="M30 26 Q50 2 70 26 Q60 18 50 18 Q40 18 30 26 Z" fill="#3B2410" />
      <Rect x={33} y={24} width={34} height={11} rx={5.5} fill="#1F2433" />
      <Circle cx={42} cy={29.5} r={3} fill="#FFFFFF" />
      <Circle cx={58} cy={29.5} r={3} fill="#FFFFFF" />
      <Path d="M43 39 Q50 45 57 39" stroke="#7F1D1D" strokeWidth={2.5} fill="none" strokeLinecap="round" />
      {flying ? (
        <Path
          d="M14 30 L26 34 M10 44 L22 46 M78 34 L90 30 M78 46 L92 44"
          stroke="#FFFFFF"
          strokeWidth={3}
          strokeLinecap="round"
        />
      ) : null}
    </Svg>
  );
}

function Skyline({ width, height }: { width: number; height: number }) {
  const blds = Math.ceil(width / 70);
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: blds }, (_, i) => {
        const bh = 90 + ((i * 53) % 110);
        return (
          <G key={i}>
            <Rect x={i * 70} y={height - bh} width={62} height={bh} fill="#1E3A8A" opacity={0.18} rx={4} />
            {Array.from({ length: Math.floor(bh / 26) }, (_, j) => (
              <Rect
                key={j}
                x={i * 70 + 12}
                y={height - bh + 12 + j * 26}
                width={12}
                height={12}
                fill="#FFFFFF"
                opacity={0.3}
              />
            ))}
          </G>
        );
      })}
    </Svg>
  );
}

const styles = StyleSheet.create({
  scene: {
    borderRadius: 34,
    overflow: 'hidden',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    paddingTop: 10,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, justifyContent: 'center' },
  card: {
    borderRadius: 22,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    shadowColor: '#1F2433',
    shadowOpacity: 1,
    shadowRadius: 0,
    shadowOffset: { width: 4, height: 5 },
  },
  num: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#1F2433',
  },
});
