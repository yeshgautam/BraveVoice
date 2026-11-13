// Hidden Pictures: a picture hides under 16 numbered tiles. Tap a tile and say its word to flip it
// away. Once a few tiles are gone, guess what the picture is — tap a guess and say it. Guess right
// (or uncover every tile) to reveal the whole picture and win the badge.

import { LinearGradient } from 'expo-linear-gradient';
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
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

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

  const guessRow = 100; // room under the picture for the guesses
  const boardW = Math.min(area.width, (area.height - guessRow) * (4 / 3));
  const boardTop = (area.height - guessRow - boardW * 0.75) / 2;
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
      scene={<GardenScene w={area.fullWidth} h={area.fullHeight} ground={area.y + boardTop + boardW * 0.5} />}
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
      <View style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'center' }}>
        <View style={[styles.board, { width: boardW, height: boardW * 0.75 }]}>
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
        <View style={{ height: guessRow, justifyContent: 'center' }}>
          {canGuess ? (
            <Animated.View entering={FadeInDown.springify().damping(13)} style={styles.guesses}>
              <T size={24} weight="heavy" color="#14532D">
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
                      <T size={28} weight="title" color={on ? '#FFFFFF' : '#15803D'}>
                        {g}
                      </T>
                    </View>
                  </Bouncy>
                );
              })}
            </Animated.View>
          ) : (
            <View style={styles.hint}>
              <T size={22} weight="bold" color="#14532D">
                Uncover {GUESS_AFTER - opened} more tile{GUESS_AFTER - opened === 1 ? '' : 's'} to make a guess!
              </T>
            </View>
          )}
        </View>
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
        <T size={Math.min(22, h / 6)} weight="fun" color="rgba(255,255,255,0.75)" style={styles.tileNum}>
          {n}
        </T>
        <View style={styles.tileWord}>
          <T size={Math.min(36, w / 6)} weight="title" color="#15803D">
            {word}
          </T>
        </View>
      </Animated.View>
    </Bouncy>
  );
}

/** A sunny garden filling the whole screen; the hedge-green tiles hide the picture in the middle of it. */
function GardenScene({ w, h, ground }: { w: number; h: number; ground: number }) {
  const k = Math.min(w, h) / 400;
  const low = ground + (h - ground) * 0.4;
  return (
    <>
      <LinearGradient
        colors={['#BAE6FD', '#E0F2FE', '#F0FDF4']}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
        {[
          [0.3, 0.16],
          [0.78, 0.1],
        ].map(([x, y]) => (
          <G key={x} x={x * w} y={y * h}>
            <Ellipse cx={0} cy={0} rx={46 * k} ry={18 * k} fill="#FFFFFF" opacity={0.9} />
            <Ellipse cx={26 * k} cy={-10 * k} rx={30 * k} ry={16 * k} fill="#FFFFFF" opacity={0.9} />
          </G>
        ))}
        <Path
          d={`M0 ${ground} C${w * 0.25} ${ground - 40 * k} ${w * 0.5} ${ground + 20 * k} ${w * 0.75} ${ground - 16 * k} S${w} ${ground} ${w} ${ground} L${w} ${h} L0 ${h} Z`}
          fill="#BBF7D0"
        />
        <Path
          d={`M0 ${low} C${w * 0.3} ${low - 30 * k} ${w * 0.6} ${low + 24 * k} ${w} ${low - 10 * k} L${w} ${h} L0 ${h} Z`}
          fill="#86EFAC"
        />
        {[0.04, 0.16, 0.84, 0.96].map((x) => (
          <G key={x} x={x * w} y={ground + 14 * k}>
            <Circle cx={-22 * k} cy={0} r={22 * k} fill="#22A55B" />
            <Circle cx={18 * k} cy={-4 * k} r={26 * k} fill="#16A34A" />
            <Circle cx={0} cy={-20 * k} r={22 * k} fill="#4ADE80" />
          </G>
        ))}
      </Svg>
    </>
  );
}

const styles = StyleSheet.create({
  board: { borderRadius: 24, overflow: 'hidden' },
  hint: { backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: 26, paddingHorizontal: 22, paddingVertical: 10 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: {
    margin: 2,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  tileNum: { position: 'absolute', top: 6, left: 10 },
  tileWord: { backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 4 },
  guesses: { flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap', justifyContent: 'center' },
  guess: {
    minHeight: 72,
    minWidth: 140,
    paddingHorizontal: 26,
    borderRadius: 36,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#22A55B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guessOn: { backgroundColor: '#E8724A', borderColor: '#E8724A' },
});
