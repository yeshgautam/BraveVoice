// Magic Word: a picture floats above empty letter slots. Bubbling potion bottles below each carry
// a letter — tap them in order to pour the letters in and spell the magic word (a wrong potion
// wobbles back). Then say the word out loud to cast the spell. 5 words wins the badge.

import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming, ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { PICTURE_WORDS, Sparkles, useBob, WobbleTile, WordPicture } from '@/components/games/word-art';
import { GameInfo } from '@/constants/games';
import { shuffle } from '@/lib/game-words';

const COUNT = 5;
const POTION_COLORS = ['#A855F7', '#22C55E', '#F97316', '#EC4899', '#0EA5E9', '#FACC15', '#14B8A6'];
const ALPHABET = 'abcdefghijklmnoprstuw';

type Potion = { letter: string; color: string; used: boolean; nope: number };

const pickWords = () => shuffle(PICTURE_WORDS.filter((w) => w.length <= 4)).slice(0, COUNT);

function brew(word: string): Potion[] {
  const decoys = shuffle(ALPHABET.split('').filter((l) => !word.includes(l))).slice(0, 2);
  return shuffle([...word.split(''), ...decoys]).map((letter, i) => ({
    letter,
    color: POTION_COLORS[i % POTION_COLORS.length],
    used: false,
    nope: 0,
  }));
}

export default function MagicWord({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Tap the potions to spell the magic word!');
  const [words, setWords] = useState(pickWords);
  const [index, setIndex] = useState(0);
  const word = words[Math.min(index, COUNT - 1)];
  const [potions, setPotions] = useState<Potion[]>(() => brew(words[0]));
  const [filled, setFilled] = useState(0);
  const [burst, setBurst] = useState(0);
  const [won, setWon] = useState(false);

  const spelled = filled >= word.length;
  const slot = Math.min(150, (area.width - 60) / Math.max(word.length, 4) - 14, area.height * 0.17);
  const potionW = Math.min(150, (area.width - 40) / potions.length - 14, (area.height * 0.24) / 1.45);
  const pic = Math.min(area.height * 0.34, 320);
  // The potions stand on a shelf that runs the full width of the screen.
  const SHELF_GAP = 28;
  const shelfY = area.y + area.height - SHELF_GAP;

  const startWord = useCallback((list: string[], i: number) => {
    setPotions(brew(list[i]));
    setFilled(0);
  }, []);

  const reset = () => {
    const w = pickWords();
    setWords(w);
    setIndex(0);
    startWord(w, 0);
    setWon(false);
    fin.say('New spells to brew!', 'wave');
  };

  const tapPotion = (i: number) => {
    const p = potions[i];
    if (p.used || spelled) return;
    if (p.letter === word[filled]) {
      setPotions((ps) => ps.map((x, j) => (j === i ? { ...x, used: true } : x)));
      const n = filled + 1;
      setFilled(n);
      if (n >= word.length) {
        setBurst((b) => b + 1);
        fin.say(`You spelled ${word}! Now say it!`, 'surprised');
      }
    } else {
      setPotions((ps) => ps.map((x, j) => (j === i ? { ...x, nope: x.nope + 1 } : x)));
      fin.say(`Which potion makes the "${word[filled]}" sound?`, 'thinking');
    }
  };

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    setBurst((b) => b + 1);
    const n = index + 1;
    setIndex(n);
    if (n >= COUNT) {
      fin.cheer('Every spell cast!');
      setTimeout(() => setWon(true), 900);
      return;
    }
    fin.cheer('Magic!');
    setTimeout(() => startWord(words, n), 700);
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${Math.min(index, COUNT)} / ${COUNT}`}
      scene={<StarrySky width={area.fullWidth} height={area.fullHeight} shelfY={shelfY} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={spelled && index < COUNT ? word : null}
            enabled={spelled && index < COUNT}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={index >= COUNT ? 'All done!' : 'Spell it first!'}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height }}>
        <View style={styles.top}>
          {/* the picture, on a glowing pedestal */}
          <View style={{ alignItems: 'center' }}>
            <View style={[styles.glow, { width: pic * 1.25, height: pic * 1.25, borderRadius: pic }]} />
            <Animated.View
              key={`${index}-${word}`}
              entering={ZoomIn.springify().damping(11)}
              style={[styles.picCard, { width: pic, height: pic }]}>
              <WordPicture word={word} size={pic * 0.8} />
            </Animated.View>
            <Sparkles trigger={burst} size={pic * 1.8} />
          </View>

          {/* letter slots */}
          <View style={styles.slots}>
            {word.split('').map((l, i) => (
              <View
                key={`${index}-${i}`}
                style={[styles.slot, { width: slot, height: slot * 1.15 }, i < filled && styles.slotFull]}>
                {i < filled ? (
                  <Animated.View entering={ZoomIn.springify().damping(9)}>
                    <T size={slot * 0.62} weight="fun" color="#4C1D95">
                      {l}
                    </T>
                  </Animated.View>
                ) : (
                  <View style={styles.slotLine} />
                )}
              </View>
            ))}
          </View>
        </View>

        {/* potions */}
        <View style={[styles.shelf, { marginBottom: SHELF_GAP }]}>
          {potions.map((p, i) => (
            <PotionBottle
              key={`${index}-${i}`}
              potion={p}
              w={potionW}
              delay={i * 140}
              onPress={p.used || spelled ? undefined : () => tapPotion(i)}
            />
          ))}
        </View>
      </View>
    </GameStage>
  );
}

function PotionBottle({
  potion,
  w,
  delay,
  onPress,
}: {
  potion: Potion;
  w: number;
  delay: number;
  onPress?: () => void;
}) {
  const bob = useBob(delay, 5);
  const h = w * 1.45;
  return (
    <WobbleTile nope={potion.nope} onPress={onPress} disabled={potion.used} label={`Potion ${potion.letter}`}>
      <Animated.View style={[{ width: w, height: h, opacity: potion.used ? 0.28 : 1 }, bob]}>
        <Svg width={w} height={h} viewBox="0 0 100 145">
          <Rect x={36} y={4} width={28} height={14} rx={4} fill="#A16207" />
          <Rect x={40} y={16} width={20} height={26} fill="#E0E7FF" opacity={0.85} />
          <Path
            d="M40 40 L60 40 L60 52 Q92 66 92 102 Q92 140 50 140 Q8 140 8 102 Q8 66 40 52 Z"
            fill="#EEF2FF"
            opacity={0.9}
          />
          <Path d="M12 98 Q30 88 50 98 Q70 108 88 96 Q92 136 50 136 Q10 136 12 98 Z" fill={potion.color} />
          <Circle cx={30} cy={112} r={5} fill="#FFFFFF" opacity={0.5} />
          <Circle cx={66} cy={120} r={3.5} fill="#FFFFFF" opacity={0.5} />
          <Path
            d="M22 72 Q16 90 20 104"
            stroke="#FFFFFF"
            strokeWidth={6}
            strokeLinecap="round"
            opacity={0.6}
            fill="none"
          />
        </Svg>
        {!potion.used ? <Bubbles color={potion.color} w={w} /> : null}
        <View
          style={[
            styles.potionLabel,
            { top: h * 0.43, width: w * 0.62, height: w * 0.62, borderRadius: w * 0.31, marginLeft: -w * 0.31 },
          ]}>
          <T size={w * 0.44} weight="fun" color={potion.color}>
            {potion.letter}
          </T>
        </View>
      </Animated.View>
    </WobbleTile>
  );
}

function Bubbles({ color, w }: { color: string; w: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 1600 + Math.random() * 800 }), -1);
  }, [t]);
  const a = useAnimatedStyle(() => ({ opacity: 1 - t.value, transform: [{ translateY: -w * 0.5 * t.value }] }));
  const b = useAnimatedStyle(() => ({
    opacity: t.value < 0.5 ? t.value * 2 : 2 - t.value * 2,
    transform: [{ translateY: -w * 0.35 * ((t.value + 0.5) % 1) }, { translateX: 6 }],
  }));
  return (
    <>
      <Animated.View style={[styles.bubble, { left: w * 0.38, top: -4, backgroundColor: color }, a]} />
      <Animated.View
        style={[styles.bubble, { left: w * 0.55, top: 2, width: 7, height: 7, backgroundColor: color }, b]}
      />
    </>
  );
}

/** The wizard's purple starry sky, with a wooden potion shelf across the whole screen. */
function StarrySky({ width: W, height: H, shelfY }: { width: number; height: number; shelfY: number }) {
  return (
    <>
      <LinearGradient colors={['#312E81', '#4C1D95', '#6D28D9']} style={StyleSheet.absoluteFill} />
      <Stars w={W} h={H} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Circle cx={W * 0.08} cy={H * 0.16} r={40} fill="#FDE68A" opacity={0.9} />
        <Circle cx={W * 0.08 + 16} cy={H * 0.16 - 10} r={36} fill="#3B2A8C" />
        <Rect x={0} y={shelfY} width={W} height={22} rx={4} fill="#78350F" />
        <Rect x={0} y={shelfY} width={W} height={6} fill="#A16207" />
        <Rect x={0} y={shelfY + 22} width={W} height={H - shelfY - 22} fill="#2E1065" opacity={0.55} />
      </Svg>
    </>
  );
}

function Stars({ w, h }: { w: number; h: number }) {
  const stars = useMemo(
    () =>
      Array.from({ length: Math.round((w * h) / 30000) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h * 0.6,
        r: 1 + Math.random() * 2.2,
      })),
    [w, h]
  );
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      {stars.map((s, i) => (
        <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" opacity={0.6} />
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  top: { flex: 1, alignItems: 'center', justifyContent: 'space-evenly' },
  glow: { position: 'absolute', alignSelf: 'center', top: '-12%', backgroundColor: '#A78BFA', opacity: 0.35 },
  picCard: {
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 5,
    borderColor: '#FDE68A',
  },
  slots: { flexDirection: 'row', gap: 14 },
  slot: {
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.5)',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotFull: { backgroundColor: '#FDE68A', borderColor: '#FACC15', borderStyle: 'solid' },
  slotLine: { width: '50%', height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.6)', marginTop: '40%' },
  shelf: { flexDirection: 'row', gap: 14, alignItems: 'flex-end', alignSelf: 'center', zIndex: 2 },
  potionLabel: {
    position: 'absolute',
    left: '50%',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: { position: 'absolute', width: 10, height: 10, borderRadius: 6 },
});
