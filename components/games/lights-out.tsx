// Lights Out — tap a light, say a word (with your strategy) and it flips, along with its four
// neighbours. Turn every light off to win. Each flip is one brave attempt.

import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

import { Icon, T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const N = 5;
type Grid = boolean[][];

const neighbours = (r: number, c: number) => [
  [r, c],
  [r + 1, c],
  [r - 1, c],
  [r, c + 1],
  [r, c - 1],
];

function flip(grid: Grid, r: number, c: number): Grid {
  const g = grid.map((row) => [...row]);
  neighbours(r, c).forEach(([rr, cc]) => {
    if (rr >= 0 && cc >= 0 && rr < N && cc < N) g[rr][cc] = !g[rr][cc];
  });
  return g;
}

// A solvable board: start all-off, then apply a handful of random flips.
function makeBoard(seed: number): Grid {
  let s = seed || 1;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  let g: Grid = Array.from({ length: N }, () => Array.from({ length: N }, () => false));
  for (let i = 0; i < 6; i++) g = flip(g, Math.floor(rnd() * N), Math.floor(rnd() * N));
  return g;
}

const allOff = (g: Grid) => g.every((row) => row.every((v) => !v));

export default function LightsOut({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Tap a light, then say the word!');
  const [seed, setSeed] = useState(5);
  const [grid, setGrid] = useState<Grid>(() => makeBoard(5));
  const [pending, setPending] = useState<[number, number] | null>(null);
  const [moves, setMoves] = useState(0);
  const [words, setWords] = useState(() => pickWords(30));
  const [won, setWon] = useState(false);

  const board = Math.min(area.width * 0.82, area.height * 0.62, 480);
  const cell = Math.floor(board / N);
  const word = words[moves % words.length];

  const reset = useCallback(() => {
    const ns = (seed * 7 + 11) % 100000;
    setSeed(ns);
    setGrid(makeBoard(ns));
    setPending(null);
    setMoves(0);
    setWords(pickWords(30));
    setWon(false);
    fin.say('New puzzle!', 'wave');
  }, [fin, seed]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    if (!pending) return;
    const g = flip(grid, pending[0], pending[1]);
    setGrid(g);
    setPending(null);
    setMoves((m) => m + 1);
    if (allOff(g)) {
      fin.cheer('All off — you win!');
      setTimeout(() => setWon(true), 500);
    } else fin.cheer('Flip!');
  };

  const lit = grid.flat().filter(Boolean).length;

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${lit} lit · ${moves} moves`}
      scene={<LinearGradient colors={['#10172A', '#1E293B', '#0F172A']} style={StyleSheet.absoluteFill} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={won || pending === null ? null : word}
            enabled={!won && pending !== null}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={won ? 'Solved!' : pending === null ? 'Tap a light first!' : 'Say it to flip!'}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <View style={[styles.board, { width: cell * N, height: cell * N }]}>
          {grid.map((row, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              {row.map((on, c) => {
                const isPending = pending && pending[0] === r && pending[1] === c;
                return (
                  <Pressable key={c} onPress={() => !won && setPending([r, c])} style={{ padding: cell * 0.08 }}>
                    <View
                      style={[
                        { width: cell * 0.84, height: cell * 0.84, borderRadius: cell * 0.2 },
                        on ? styles.on : styles.off,
                        isPending && styles.pending,
                      ]}
                    />
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
        {won ? (
          <Animated.View entering={ZoomIn.springify()} style={styles.doneRow}>
            <Icon name="check" size={24} color="#FDE047" strokeWidth={3} />
            <T size={18} weight="fun" color="#FDE047">
              Lights out!
            </T>
          </Animated.View>
        ) : (
          <T size={16} weight="bold" color="#C7D2FE">
            {pending === null ? 'Tap a light to pick it' : 'Now say your word!'}
          </T>
        )}
      </View>
    </GameStage>
  );
}

const styles = StyleSheet.create({
  board: { padding: 6 },
  on: { backgroundColor: '#FDE047', shadowColor: '#FDE047', shadowOpacity: 0.9, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } },
  off: { backgroundColor: '#334155', borderWidth: 1, borderColor: '#475569' },
  pending: { borderWidth: 3, borderColor: '#60A5FA' },
  doneRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
