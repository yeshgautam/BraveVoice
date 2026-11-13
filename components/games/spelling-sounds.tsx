// Spelling Sounds: a picture and its word with one sound missing — at the beginning, middle or
// end (_at, c_t, fi__). Four bees buzz below, each carrying a sound. Tap the bee with the missing
// sound to fill the gap, then say the whole word. 6 words (beginning, middle and end sounds) wins.

import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { Sparkles, useBob, WobbleTile, WordPicture } from '@/components/games/word-art';
import { GameInfo } from '@/constants/games';
import { shuffle } from '@/lib/game-words';

type Item = { word: string; parts: string[]; gap: number; options: string[] };
type Where = 'beginning' | 'middle' | 'end';

const BANK: Record<Where, Item[]> = {
  beginning: [
    { word: 'cat', parts: ['c', 'a', 't'], gap: 0, options: ['c', 'b', 'h', 'm'] },
    { word: 'sun', parts: ['s', 'u', 'n'], gap: 0, options: ['s', 'r', 'f', 'p'] },
    { word: 'frog', parts: ['fr', 'o', 'g'], gap: 0, options: ['fr', 'tr', 'dr', 'gr'] },
    { word: 'star', parts: ['st', 'ar'], gap: 0, options: ['st', 'sp', 'sn', 'sm'] },
    { word: 'dog', parts: ['d', 'o', 'g'], gap: 0, options: ['d', 'l', 'f', 'h'] },
  ],
  middle: [
    { word: 'bug', parts: ['b', 'u', 'g'], gap: 1, options: ['u', 'a', 'i', 'o'] },
    { word: 'hen', parts: ['h', 'e', 'n'], gap: 1, options: ['e', 'a', 'o', 'i'] },
    { word: 'pig', parts: ['p', 'i', 'g'], gap: 1, options: ['i', 'e', 'a', 'u'] },
    { word: 'hat', parts: ['h', 'a', 't'], gap: 1, options: ['a', 'o', 'i', 'u'] },
    { word: 'fox', parts: ['f', 'o', 'x'], gap: 1, options: ['o', 'a', 'e', 'u'] },
  ],
  end: [
    { word: 'fish', parts: ['f', 'i', 'sh'], gap: 2, options: ['sh', 'ch', 'th', 'ck'] },
    { word: 'duck', parts: ['d', 'u', 'ck'], gap: 2, options: ['ck', 'sh', 'ch', 'th'] },
    { word: 'cup', parts: ['c', 'u', 'p'], gap: 2, options: ['p', 'b', 't', 'n'] },
    { word: 'bus', parts: ['b', 'u', 's'], gap: 2, options: ['s', 'g', 'd', 'n'] },
    { word: 'bed', parts: ['b', 'e', 'd'], gap: 2, options: ['d', 't', 'g', 'n'] },
  ],
};
const ORDER: Where[] = ['beginning', 'middle', 'end', 'beginning', 'middle', 'end'];
const BEE_COLORS = ['#FACC15', '#FB923C', '#F472B6', '#60A5FA'];

function deal(): (Item & { where: Where })[] {
  const pools = { beginning: shuffle(BANK.beginning), middle: shuffle(BANK.middle), end: shuffle(BANK.end) };
  const used = { beginning: 0, middle: 0, end: 0 };
  return ORDER.map((w) => ({ ...pools[w][used[w]++], where: w, options: shuffle(pools[w][used[w] - 1].options) }));
}

export default function SpellingSounds({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Which bee has the missing sound?');
  const [items, setItems] = useState(deal);
  const [index, setIndex] = useState(0);
  const [found, setFound] = useState(false);
  const [nopes, setNopes] = useState<number[]>([0, 0, 0, 0]);
  const [burst, setBurst] = useState(0);
  const [won, setWon] = useState(false);

  const item = items[Math.min(index, items.length - 1)];
  const pic = Math.min(area.height * 0.32, 320);
  const chunk = Math.min(170, (area.width - 80) / 4, area.height * 0.19);
  const bee = Math.min(200, (area.width - 60) / 4 - 14, area.height * 0.24);
  // Bees buzz just above the bottom of the play rect; the meadow grass starts behind their middle.
  const BEE_GAP = 16;
  const grassY = area.y + area.height - BEE_GAP - bee * 1.05 * 0.45;

  const reset = () => {
    setItems(deal());
    setIndex(0);
    setFound(false);
    setNopes([0, 0, 0, 0]);
    setWon(false);
    fin.say('More sounds to find!', 'wave');
  };

  const tapBee = (i: number) => {
    if (found) return;
    if (item.options[i] === item.parts[item.gap]) {
      setFound(true);
      setBurst((b) => b + 1);
      fin.say(`Yes! Now say the whole word: ${item.word}!`, 'surprised');
    } else {
      setNopes((n) => n.map((x, j) => (j === i ? x + 1 : x)));
      fin.say(`Listen: "${item.word}". Which sound is missing?`, 'thinking');
    }
  };

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const n = index + 1;
    setIndex(n);
    setBurst((b) => b + 1);
    if (n >= items.length) {
      fin.cheer('You found every sound!');
      setTimeout(() => setWon(true), 900);
      return;
    }
    fin.cheer();
    setTimeout(() => {
      setFound(false);
      setNopes([0, 0, 0, 0]);
    }, 500);
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${Math.min(index, items.length)} / ${items.length}`}
      scene={<SunnyMeadow width={area.fullWidth} height={area.fullHeight} grassY={grassY} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={found && index < items.length ? item.word : null}
            enabled={found && index < items.length}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={index >= items.length ? 'All done!' : 'Tap the right bee!'}
          />
        )
      }>
      <View style={[styles.meadow, { width: area.width, height: area.height, paddingBottom: BEE_GAP }]}>
        <Hive done={Math.min(index, items.length)} total={items.length} />

        <View style={styles.tag}>
          <T size={22} weight="heavy" color="#FFFFFF">
            {item.where.toUpperCase()} SOUND
          </T>
        </View>

        <View style={styles.wordRow}>
          <Animated.View
            key={item.word}
            entering={ZoomIn.springify().damping(11)}
            style={[styles.picCard, { width: pic, height: pic }]}>
            <WordPicture word={item.word} size={pic * 0.82} />
          </Animated.View>
          <View style={styles.chunks}>
            {item.parts.map((p, i) => {
              const gap = i === item.gap;
              return (
                <View
                  key={`${item.word}-${i}`}
                  style={[
                    styles.chunk,
                    { minWidth: chunk, height: chunk * 1.05 },
                    gap && (found ? styles.chunkFound : styles.chunkGap),
                  ]}>
                  {gap && !found ? (
                    <T size={chunk * 0.5} weight="fun" color="#F59E0B">
                      ?
                    </T>
                  ) : (
                    <Animated.View entering={gap ? ZoomIn.springify().damping(8) : undefined}>
                      <T size={chunk * 0.55} weight="fun" color={gap ? '#B45309' : '#1F2433'}>
                        {p}
                      </T>
                    </Animated.View>
                  )}
                </View>
              );
            })}
            <Sparkles trigger={burst} size={chunk * 3} />
          </View>
        </View>

        <View style={styles.bees}>
          {item.options.map((o, i) => (
            <Bee
              key={`${item.word}-${o}`}
              sound={o}
              size={bee}
              color={BEE_COLORS[i]}
              delay={i * 220}
              nope={nopes[i]}
              hidden={found && o === item.parts[item.gap]}
              onPress={found ? undefined : () => tapBee(i)}
            />
          ))}
        </View>
      </View>
    </GameStage>
  );
}

function Bee({
  sound,
  size,
  color,
  delay,
  nope,
  hidden,
  onPress,
}: {
  sound: string;
  size: number;
  color: string;
  delay: number;
  nope: number;
  hidden: boolean;
  onPress?: () => void;
}) {
  const bob = useBob(delay, 9);
  return (
    <WobbleTile nope={nope} onPress={onPress} label={`Sound ${sound}`}>
      <Animated.View
        style={[{ width: size, height: size * 1.05, alignItems: 'center', opacity: hidden ? 0.2 : 1 }, bob]}>
        <Svg width={size} height={size * 0.62} viewBox="0 0 100 62">
          <Ellipse cx={34} cy={16} rx={16} ry={14} fill="#E0F2FE" opacity={0.9} />
          <Ellipse cx={64} cy={14} rx={16} ry={14} fill="#E0F2FE" opacity={0.9} />
          <Ellipse cx={50} cy={40} rx={36} ry={20} fill={color} />
          <Rect x={38} y={21} width={7} height={38} fill="#1F2433" />
          <Rect x={56} y={21} width={7} height={38} fill="#1F2433" />
          <Circle cx={20} cy={36} r={4} fill="#1F2433" />
          <Circle cx={21} cy={34.5} r={1.4} fill="#FFFFFF" />
          <Path d="M14 44 Q18 48 22 45" stroke="#1F2433" strokeWidth={2} fill="none" strokeLinecap="round" />
          <Path d="M84 40 L95 42" stroke="#1F2433" strokeWidth={3} strokeLinecap="round" />
        </Svg>
        <View style={[styles.beeSign, { borderColor: color, minWidth: size * 0.62 }]}>
          <T size={size * 0.3} weight="fun" color="#1F2433">
            {sound}
          </T>
        </View>
      </Animated.View>
    </WobbleTile>
  );
}

/** Blue sky with a sun and clouds, and a flowery meadow along the bottom of the screen. */
function SunnyMeadow({ width: W, height: H, grassY }: { width: number; height: number; grassY: number }) {
  const g = Math.min(grassY, H - 80);
  return (
    <>
      <LinearGradient colors={['#BAE6FD', '#E0F2FE', '#DCFCE7']} style={StyleSheet.absoluteFill} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Circle cx={W * 0.1} cy={H * 0.18} r={48} fill="#FDE047" />
        <Circle cx={W * 0.1} cy={H * 0.18} r={70} fill="#FDE047" opacity={0.25} />
        <Ellipse cx={W * 0.36} cy={H * 0.12} rx={78} ry={24} fill="#FFFFFF" opacity={0.85} />
        <Ellipse cx={W * 0.4} cy={H * 0.1} rx={48} ry={22} fill="#FFFFFF" opacity={0.85} />
        <Path
          d={`M0 ${g} Q${W * 0.25} ${g - 50} ${W * 0.5} ${g - 8} T${W} ${g - 18} L${W} ${H} L0 ${H} Z`}
          fill="#86EFAC"
        />
        {Array.from({ length: Math.ceil(W / 80) }, (_, i) => (
          <G key={i} transform={`translate(${i * 80 + 30} ${g + 40 + (i % 3) * Math.max(0, (H - g - 70) / 3)})`}>
            <Circle r={7} fill={['#F472B6', '#FFFFFF', '#FACC15'][i % 3]} />
            <Circle r={3} fill="#F59E0B" />
          </G>
        ))}
      </Svg>
    </>
  );
}

function Hive({ done, total }: { done: number; total: number }) {
  return (
    <View style={styles.hive}>
      <Svg width={96} height={96} viewBox="0 0 70 70">
        <Path d="M35 4 Q60 8 62 30 Q66 56 35 66 Q4 56 8 30 Q10 8 35 4 Z" fill="#F59E0B" />
        <Path d="M10 22 H60 M7 36 H63 M10 50 H60" stroke="#B45309" strokeWidth={3} />
        <Circle cx={35} cy={56} r={6} fill="#78350F" />
      </Svg>
      <T size={28} weight="fun" color="#B45309">
        {done}/{total}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  meadow: { alignItems: 'center', justifyContent: 'space-between' },
  hive: { position: 'absolute', top: 0, right: 8, alignItems: 'center' },
  tag: { backgroundColor: '#F59E0B', borderRadius: 20, paddingHorizontal: 22, paddingVertical: 8, marginTop: 8 },
  wordRow: { flexDirection: 'row', alignItems: 'center', gap: 26, flexWrap: 'wrap', justifyContent: 'center' },
  picCard: {
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#FDE68A',
  },
  chunks: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  chunk: {
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderWidth: 3,
    borderColor: '#E2E8F0',
  },
  chunkGap: { backgroundColor: '#FFFBEB', borderColor: '#F59E0B', borderStyle: 'dashed', borderWidth: 4 },
  chunkFound: { backgroundColor: '#FEF3C7', borderColor: '#F59E0B', borderWidth: 4 },
  bees: { flexDirection: 'row', gap: 18 },
  beeSign: {
    marginTop: -4,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 3,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
});
