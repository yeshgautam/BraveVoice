// Gradient — the tiles make a smooth colour blend, but they've been shuffled. Tap two tiles, say a
// word (with your strategy) to swap them, and rebuild the gradient. The four corners are locked to
// guide you. Each swap is one brave attempt.

import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const COLS = 5;
const ROWS = 4;
const N = COLS * ROWS;

const CORNERS = { tl: [253, 230, 138], tr: [244, 114, 182], bl: [110, 231, 183], br: [129, 140, 248] };

function colorAt(r: number, c: number): string {
  const u = c / (COLS - 1);
  const v = r / (ROWS - 1);
  const mix = (i: number) =>
    Math.round(
      CORNERS.tl[i] * (1 - u) * (1 - v) + CORNERS.tr[i] * u * (1 - v) + CORNERS.bl[i] * (1 - u) * v + CORNERS.br[i] * u * v
    );
  return `rgb(${mix(0)},${mix(1)},${mix(2)})`;
}

const isCorner = (i: number) => {
  const r = Math.floor(i / COLS);
  const c = i % COLS;
  return (r === 0 || r === ROWS - 1) && (c === 0 || c === COLS - 1);
};

function shuffle(seed: number): number[] {
  let s = seed || 1;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  const pos = Array.from({ length: N }, (_, i) => i);
  const movable = pos.map((_, i) => i).filter((i) => !isCorner(i));
  // shuffle only the movable cells' contents
  const vals = movable.map((i) => pos[i]);
  for (let i = vals.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [vals[i], vals[j]] = [vals[j], vals[i]];
  }
  movable.forEach((cell, k) => (pos[cell] = vals[k]));
  return pos;
}

const COLORS = Array.from({ length: N }, (_, i) => colorAt(Math.floor(i / COLS), i % COLS));

export default function GradientPuzzle({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Tap two tiles, then say the word to swap!');
  const [seed, setSeed] = useState(6);
  const [pos, setPos] = useState<number[]>(() => shuffle(6));
  const [a, setA] = useState<number | null>(null);
  const [b, setB] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [words, setWords] = useState(() => pickWords(40));
  const [won, setWon] = useState(false);

  const solved = useMemo(() => pos.every((v, i) => v === i), [pos]);
  const ready = a !== null && b !== null;
  const board = Math.min(area.width * 0.86, area.height * 0.6);
  const cw = board / COLS;
  const word = words[moves % words.length];

  const reset = useCallback(() => {
    const ns = (seed * 5 + 9) % 100000;
    setSeed(ns);
    setPos(shuffle(ns));
    setA(null);
    setB(null);
    setMoves(0);
    setWords(pickWords(40));
    setWon(false);
    fin.say('New blend!', 'wave');
  }, [fin, seed]);

  const tap = (i: number) => {
    if (won || isCorner(i)) return;
    if (a === null) setA(i);
    else if (i === a) setA(null);
    else setB(i);
  };

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    if (a === null || b === null) return;
    const next = [...pos];
    [next[a], next[b]] = [next[b], next[a]];
    setPos(next);
    setA(null);
    setB(null);
    setMoves((m) => m + 1);
    if (next.every((v, i) => v === i)) {
      fin.cheer('Beautiful — you did it!');
      setTimeout(() => setWon(true), 500);
    } else fin.cheer('Swap!');
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${moves} swaps`}
      scene={<LinearGradient colors={['#F7F8FC', '#EEF2FF', '#FCE7F3']} style={StyleSheet.absoluteFill} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={won || !ready ? null : word}
            enabled={!won && ready}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={won ? 'Solved!' : a === null ? 'Tap a tile first!' : b === null ? 'Tap another tile!' : 'Say it to swap!'}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <View style={[styles.board, { width: cw * COLS, height: cw * ROWS }]}>
          {pos.map((tileId, i) => {
            const r = Math.floor(i / COLS);
            const c = i % COLS;
            const sel = a === i || b === i;
            const corner = isCorner(i);
            return (
              <Pressable key={i} onPress={() => tap(i)} style={{ position: 'absolute', left: c * cw, top: r * cw, width: cw, height: cw, padding: 2 }}>
                <View
                  style={{
                    flex: 1,
                    backgroundColor: COLORS[tileId],
                    borderRadius: 8,
                    borderWidth: sel ? 4 : corner ? 2 : 0,
                    borderColor: sel ? '#111827' : corner ? 'rgba(255,255,255,0.9)' : 'transparent',
                  }}
                />
              </Pressable>
            );
          })}
        </View>
        {won ? (
          <Animated.View entering={ZoomIn.springify()}>
            <T size={22} weight="fun" color="#7C3AED">
              Perfect gradient! 🎨
            </T>
          </Animated.View>
        ) : (
          <T size={16} weight="bold" color="#5A6B86">
            {a === null ? 'Tap a tile to move' : b === null ? 'Tap the tile to swap with' : 'Now say your word!'}
          </T>
        )}
      </View>
    </GameStage>
  );
}

const styles = StyleSheet.create({
  board: { borderRadius: 12, overflow: 'hidden' },
});
