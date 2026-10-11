// Word Scramble: the letters of a word are mixed up on buzzing bees. Tap the bees in the right
// order to fill the honeycomb, then say the word — a bee flies home to your hive. Fill the hive
// with 5 bees to win the badge.

import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { Bouncy } from '@/components/app/glass';
import { Icon, T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { PICTURE_WORDS, Sparkles, useBob, WobbleTile, WordPicture } from '@/components/games/word-art';
import { GameInfo } from '@/constants/games';
import { shuffle } from '@/lib/game-words';

const COUNT = 5;
const HEX = 'M50 2 L93 26 L93 74 L50 98 L7 74 L7 26 Z';

type Tile = { letter: string; used: boolean; nope: number };

const pickWords = () => shuffle(PICTURE_WORDS.filter((w) => w.length >= 3 && w.length <= 4)).slice(0, COUNT);

/** Scrambled tiles — never left in the original order. */
function scramble(word: string): Tile[] {
  let letters = shuffle(word.split(''));
  for (let i = 0; i < 5 && letters.join('') === word; i++) letters = shuffle(word.split(''));
  return letters.map((letter) => ({ letter, used: false, nope: 0 }));
}

export default function WordScramble({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Unscramble the bees to make the word!');
  const [words, setWords] = useState(pickWords);
  const [index, setIndex] = useState(0);
  const word = words[Math.min(index, COUNT - 1)];
  const [tiles, setTiles] = useState<Tile[]>(() => scramble(words[0]));
  const [placed, setPlaced] = useState<number[]>([]);
  const [burst, setBurst] = useState(0);
  const [won, setWon] = useState(false);

  const solved = placed.length >= word.length;
  const cell = Math.min(120, (area.width - 120) / 4);
  const bee = Math.min(132, (area.width - 60) / 4 - 10);
  const pic = Math.min(area.height * 0.28, 190);

  const begin = (list: string[], i: number) => {
    setTiles(scramble(list[i]));
    setPlaced([]);
  };

  const reset = () => {
    const w = pickWords();
    setWords(w);
    setIndex(0);
    begin(w, 0);
    setWon(false);
    fin.say('A new swarm of letters!', 'wave');
  };

  const tap = (i: number) => {
    if (tiles[i].used || solved) return;
    if (tiles[i].letter === word[placed.length]) {
      setTiles((ts) => ts.map((t, j) => (j === i ? { ...t, used: true } : t)));
      const next = [...placed, i];
      setPlaced(next);
      if (next.length >= word.length) {
        setBurst((b) => b + 1);
        fin.say(`It says "${word}"! Say it out loud!`, 'surprised');
      }
    } else {
      setTiles((ts) => ts.map((t, j) => (j === i ? { ...t, nope: t.nope + 1 } : t)));
      fin.say('Buzz! Try a different bee.', 'shrug');
    }
  };

  const clear = () => {
    setTiles((ts) => ts.map((t) => ({ ...t, used: false })));
    setPlaced([]);
  };

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const n = index + 1;
    setIndex(n);
    setBurst((b) => b + 1);
    if (n >= COUNT) {
      fin.cheer('Your hive is full!');
      setTimeout(() => setWon(true), 900);
      return;
    }
    fin.cheer('A bee for your hive!');
    setTimeout(() => begin(words, n), 700);
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${Math.min(index, COUNT)} / ${COUNT}`}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={solved && index < COUNT ? word : null}
            enabled={solved && index < COUNT}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={index >= COUNT ? 'All done!' : 'Unscramble it first!'}
          />
        )
      }>
      <View style={[styles.field, { width: area.width - 10, height: area.height - 10 }]}>
        <LinearGradient colors={['#FEF9C3', '#FDE68A', '#FCD34D']} style={StyleSheet.absoluteFill} />
        <Honeycomb w={area.width} h={area.height} />
        <HiveMeter filled={Math.min(index, COUNT)} />

        <Animated.View
          key={`${index}-${word}`}
          entering={ZoomIn.springify().damping(11)}
          style={[styles.picCard, { width: pic, height: pic }]}>
          <WordPicture word={word} size={pic * 0.82} />
        </Animated.View>

        <View style={styles.slots}>
          {word.split('').map((_, i) => {
            const tile = placed[i] !== undefined ? tiles[placed[i]] : null;
            return (
              <View key={`${index}-${i}`} style={{ width: cell, height: cell }}>
                <Svg width={cell} height={cell} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
                  <Path
                    d={HEX}
                    fill={tile ? '#F59E0B' : 'rgba(255,255,255,0.55)'}
                    stroke={tile ? '#B45309' : '#F59E0B'}
                    strokeWidth={5}
                    strokeDasharray={tile ? undefined : '10 8'}
                  />
                </Svg>
                {tile ? (
                  <Animated.View entering={ZoomIn.springify().damping(8)} style={styles.center}>
                    <T size={cell * 0.5} weight="fun" color="#FFFFFF">
                      {tile.letter}
                    </T>
                  </Animated.View>
                ) : null}
              </View>
            );
          })}
          <Sparkles trigger={burst} size={cell * 4} colors={['#FACC15', '#F97316', '#FFFFFF', '#FDE68A', '#FB923C']} />
        </View>

        <View style={styles.bees}>
          {tiles.map((t, i) => (
            <LetterBee
              key={`${index}-${i}`}
              tile={t}
              size={bee}
              delay={i * 180}
              onPress={t.used || solved ? undefined : () => tap(i)}
            />
          ))}
        </View>

        {placed.length > 0 && !solved ? (
          <Bouncy waitForFlip={false} onPress={clear} accessibilityLabel="Start this word over" style={styles.undo}>
            <View style={styles.undoInner}>
              <Icon name="back" size={20} color="#92400E" strokeWidth={2.6} />
              <T size={15} weight="heavy" color="#92400E">
                Start over
              </T>
            </View>
          </Bouncy>
        ) : null}
      </View>
    </GameStage>
  );
}

function LetterBee({ tile, size, delay, onPress }: { tile: Tile; size: number; delay: number; onPress?: () => void }) {
  const bob = useBob(delay, 10);
  return (
    <WobbleTile nope={tile.nope} onPress={onPress} label={`Letter ${tile.letter}`}>
      <Animated.View style={[{ width: size, height: size, opacity: tile.used ? 0.22 : 1 }, bob]}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Ellipse cx={36} cy={22} rx={17} ry={15} fill="#FFFFFF" opacity={0.9} />
          <Ellipse cx={64} cy={20} rx={17} ry={15} fill="#FFFFFF" opacity={0.9} />
          <Ellipse cx={50} cy={58} rx={40} ry={32} fill="#FACC15" stroke="#B45309" strokeWidth={3} />
          <Rect x={30} y={30} width={8} height={56} fill="#1F2433" opacity={0.9} />
          <Rect x={62} y={30} width={8} height={56} fill="#1F2433" opacity={0.9} />
          <Circle cx={50} cy={58} r={20} fill="#FFFFFF" />
          <Path d="M90 58 L99 60" stroke="#1F2433" strokeWidth={4} strokeLinecap="round" />
          <Circle cx={18} cy={52} r={4} fill="#1F2433" />
        </Svg>
        <View
          style={[
            StyleSheet.absoluteFill,
            { alignItems: 'center', justifyContent: 'center', paddingTop: size * 0.14 },
          ]}>
          <T size={size * 0.3} weight="fun" color="#B45309">
            {tile.letter}
          </T>
        </View>
      </Animated.View>
    </WobbleTile>
  );
}

function HiveMeter({ filled }: { filled: number }) {
  return (
    <View style={styles.hive}>
      <Svg width={86} height={96} viewBox="0 0 86 96">
        <Path
          d="M43 6 Q74 10 78 40 Q82 78 43 92 Q4 78 8 40 Q12 10 43 6 Z"
          fill="#F59E0B"
          stroke="#B45309"
          strokeWidth={3}
        />
        <Path d="M12 28 H74 M8 46 H78 M10 64 H76" stroke="#B45309" strokeWidth={3} />
        <Circle cx={43} cy={80} r={8} fill="#78350F" />
      </Svg>
      <View style={styles.hiveDots}>
        {Array.from({ length: COUNT }, (_, i) => (
          <View key={i} style={[styles.hiveDot, i < filled && { backgroundColor: '#1F2433' }]} />
        ))}
      </View>
    </View>
  );
}

function Honeycomb({ w, h }: { w: number; h: number }) {
  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < h; y += 52) for (let x = (y / 52) % 2 ? 30 : 0; x < w; x += 60) cells.push({ x, y });
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      {cells.map((c, i) => (
        <Path
          key={i}
          d={`M${c.x + 30} ${c.y} l26 15 v30 l-26 15 l-26 -15 v-30 Z`}
          fill="none"
          stroke="#F59E0B"
          strokeOpacity={0.25}
          strokeWidth={2}
        />
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  field: {
    borderRadius: 34,
    overflow: 'hidden',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },
  picCard: {
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#F59E0B',
  },
  slots: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  bees: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'center' },
  hive: { position: 'absolute', top: 12, right: 16, alignItems: 'center', gap: 4 },
  hiveDots: { flexDirection: 'row', gap: 4 },
  hiveDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#1F2433',
    backgroundColor: '#FFFFFF',
  },
  undo: { position: 'absolute', bottom: 14, left: 16 },
  undoInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    paddingHorizontal: 18,
    minHeight: 64,
  },
});
