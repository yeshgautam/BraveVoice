// Hidden Pictures: a picture hides under 16 numbered tiles. Tap a tile and say its word to flip it
// away. Once a few tiles are gone, guess what the picture is — tap a guess and say it. Guess right
// (or uncover every tile) to reveal the whole picture and win the badge.

import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Bouncy } from '@/components/app/glass';
import { T } from '@/components/app/ui';
import {
  GameStage,
  MicButton,
  PermissionNote,
  pick,
  useAreaSize,
  useFinMood,
  useSayWord,
} from '@/components/games/kit';
import { BIG_PICTURES, BigPic, BigPicture } from '@/components/games/picture-art';
import { GameInfo } from '@/constants/games';
import { pickWords, shuffle } from '@/lib/game-words';

const N = 4;
const GUESS_AFTER = 6;
const TILE_COLORS = ['#22A55B', '#16A34A', '#15803D', '#4ADE80'];

type Sel = { kind: 'tile'; i: number } | { kind: 'guess'; word: string } | null;

export default function HiddenPictures({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('What is hiding? Tap a tile and say its word!');
  const [pic, setPic] = useState<BigPic>(() => pick(BIG_PICTURES));
  const [words, setWords] = useState(() => pickWords(N * N));
  const [open, setOpen] = useState<boolean[]>(Array(N * N).fill(false));
  const [guesses, setGuesses] = useState(() => shuffle(pic.answers));
  const [sel, setSel] = useState<Sel>(null);
  const [won, setWon] = useState(false);

  const opened = open.filter(Boolean).length;
  const canGuess = opened >= GUESS_AFTER && !won;

  const reset = useCallback(() => {
    const p = pick(BIG_PICTURES.filter((x) => x.key !== pic.key));
    setPic(p);
    setWords(pickWords(N * N));
    setOpen(Array(N * N).fill(false));
    setGuesses(shuffle(p.answers));
    setSel(null);
    setWon(false);
    fin.say("A new hidden picture! Let's peek.", 'wave');
  }, [fin, pic.key]);

  const revealAll = (line: string) => {
    setOpen(Array(N * N).fill(true));
    fin.cheer(line);
    setTimeout(() => setWon(true), 1600);
  };

  const onResult = (said: boolean) => {
    if (!sel) return;
    if (!said) return fin.retry();
    if (sel.kind === 'tile') {
      const next = open.map((x, i) => x || i === sel.i);
      setOpen(next);
      setSel(null);
      if (next.every(Boolean)) return revealAll(`It's a ${pic.name}!`);
      const n = next.filter(Boolean).length;
      fin.cheer(n === GUESS_AFTER ? 'Now you can guess! What is it?' : undefined);
      return;
    }
    setSel(null);
    if (sel.word === pic.name) revealAll(`Yes! It's a ${pic.name}!`);
    else fin.say(`Hmm, not a ${sel.word}. Uncover more tiles!`, 'thinking');
  };

  const boardW = Math.min(area.width - 10, (area.height - 110) * (4 / 3), 820);
  const tileW = boardW / N;
  const tileH = (boardW * 0.75) / N;
  const word = sel ? (sel.kind === 'tile' ? words[sel.i] : sel.word) : null;

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${opened} / ${N * N}`}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={word}
            enabled={!won}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={canGuess ? 'Tap a tile or a guess!' : 'Tap a tile!'}
          />
        )
      }>
      <View style={{ alignItems: 'center', gap: 16 }}>
        <View style={[styles.frame, { width: boardW + 16, height: boardW * 0.75 + 16 }]}>
          <View style={{ width: boardW, height: boardW * 0.75, borderRadius: 20, overflow: 'hidden' }}>
            <BigPicture pic={pic} width={boardW} />
            <View style={[StyleSheet.absoluteFill, styles.tiles]}>
              {words.map((w, i) => (
                <Tile
                  key={`${pic.key}-${i}`}
                  n={i + 1}
                  word={w}
                  w={tileW}
                  h={tileH}
                  color={TILE_COLORS[(Math.floor(i / N) + i) % TILE_COLORS.length]}
                  open={open[i]}
                  delay={open.every(Boolean) ? (i % N) * 60 + Math.floor(i / N) * 60 : 0}
                  selected={sel?.kind === 'tile' && sel.i === i}
                  onPress={!open[i] && !voice.listening && !won ? () => setSel({ kind: 'tile', i }) : undefined}
                />
              ))}
            </View>
          </View>
        </View>
        {canGuess ? (
          <Animated.View entering={FadeInDown.springify().damping(13)} style={styles.guesses}>
            <T size={17} weight="heavy" color="#475569">
              I think it&apos;s a…
            </T>
            {guesses.map((g) => {
              const on = sel?.kind === 'guess' && sel.word === g;
              return (
                <Bouncy
                  key={g}
                  waitForFlip={false}
                  onPress={() => setSel({ kind: 'guess', word: g })}
                  accessibilityLabel={`Guess ${g}`}>
                  <View style={[styles.guess, on && styles.guessOn]}>
                    <T size={22} weight="title" color={on ? '#FFFFFF' : '#15803D'}>
                      {g}
                    </T>
                  </View>
                </Bouncy>
              );
            })}
          </Animated.View>
        ) : (
          <T size={16} weight="bold" color="#64748B">
            Uncover {GUESS_AFTER - opened} more tile{GUESS_AFTER - opened === 1 ? '' : 's'} to make a guess!
          </T>
        )}
      </View>
    </GameStage>
  );
}

function Tile({
  n,
  word,
  w,
  h,
  color,
  open,
  delay,
  selected,
  onPress,
}: {
  n: number;
  word: string;
  w: number;
  h: number;
  color: string;
  open: boolean;
  delay: number;
  selected: boolean;
  onPress?: () => void;
}) {
  const flip = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    flip.value = open
      ? withDelay(
          delay,
          withSequence(
            withTiming(0.2, { duration: 90 }),
            withTiming(1, { duration: 480, easing: Easing.in(Easing.back(1.5)) })
          )
        )
      : withTiming(0, { duration: 200 });
  }, [open, delay, flip]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - flip.value,
    transform: [
      { perspective: 700 },
      { rotateY: `${flip.value * 120}deg` },
      { translateY: flip.value * h * 0.6 },
      { scale: 1 - 0.3 * flip.value },
    ],
  }));
  return (
    <Bouncy waitForFlip={false} onPress={onPress} disabled={!onPress} accessibilityLabel={`Tile ${n}, ${word}`}>
      <Animated.View
        pointerEvents={open ? 'none' : 'auto'}
        style={[
          styles.tile,
          { width: w - 4, height: h - 4, backgroundColor: color },
          selected && { borderColor: '#E8724A', borderWidth: 5 },
          style,
        ]}>
        <T size={Math.min(15, h / 6)} weight="fun" color="rgba(255,255,255,0.75)" style={styles.tileNum}>
          {n}
        </T>
        <View style={styles.tileWord}>
          <T size={Math.min(24, w / 6)} weight="title" color="#15803D">
            {word}
          </T>
        </View>
      </Animated.View>
    </Bouncy>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 8,
    shadowColor: '#14532D',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  tiles: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: {
    margin: 2,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  tileNum: { position: 'absolute', top: 4, left: 8 },
  tileWord: { backgroundColor: '#FFFFFF', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 2 },
  guesses: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap', justifyContent: 'center' },
  guess: {
    minHeight: 64,
    minWidth: 120,
    paddingHorizontal: 22,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#22A55B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guessOn: { backgroundColor: '#E8724A', borderColor: '#E8724A' },
});
