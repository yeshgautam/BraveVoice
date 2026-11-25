// Flood Fill — the board starts as a jumble of colours. Pick a colour, then say a word (with your
// strategy) to flood it out from your corner, swallowing every touching cell of that colour. Make
// the whole board one colour before you run out of moves. Every move is one brave attempt.

import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const COLORS = ['#E5484D', '#F5B301', '#22A55B', '#3B82F6', '#8B5CF6'];
const N = 6;
const MOVES = 22;

// Deterministic-ish starting board that still varies per game via a seed.
function makeBoard(seed: number): number[][] {
  let s = seed || 1;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  return Array.from({ length: N }, () => Array.from({ length: N }, () => Math.floor(rnd() * COLORS.length)));
}

/** Cells connected to the top-left corner sharing its colour. */
function ownedSet(grid: number[][]): Set<string> {
  const target = grid[0][0];
  const seen = new Set<string>();
  const stack = [[0, 0]];
  while (stack.length) {
    const [r, c] = stack.pop()!;
    const key = `${r},${c}`;
    if (r < 0 || c < 0 || r >= N || c >= N || seen.has(key) || grid[r][c] !== target) continue;
    seen.add(key);
    stack.push([r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]);
  }
  return seen;
}

export default function FloodFill({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Pick a colour, then say the word!');
  const [seed, setSeed] = useState(7);
  const [grid, setGrid] = useState<number[][]>(() => makeBoard(7));
  const [moves, setMoves] = useState(MOVES);
  const [pending, setPending] = useState<number | null>(null);
  const [words, setWords] = useState(() => pickWords(MOVES + 2));
  const [won, setWon] = useState(false);
  const [lost, setLost] = useState(false);

  const owned = useMemo(() => ownedSet(grid), [grid]);
  const complete = owned.size === N * N;
  const board = Math.min(area.width * 0.82, area.height * 0.6, 520);
  const cell = Math.floor(board / N);
  const over = won || lost;
  const word = words[(MOVES - moves) % words.length];

  const reset = useCallback(() => {
    const ns = (seed * 7 + 13) % 100000;
    setSeed(ns);
    setGrid(makeBoard(ns));
    setMoves(MOVES);
    setPending(null);
    setWords(pickWords(MOVES + 2));
    setWon(false);
    setLost(false);
    fin.say('New board!', 'wave');
  }, [fin, seed]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    if (pending === null) return;
    if (pending === grid[0][0]) {
      fin.say('Pick a different colour!', 'thinking');
      return;
    }
    const nextGrid = grid.map((row) => [...row]);
    owned.forEach((k) => {
      const [r, c] = k.split(',').map(Number);
      nextGrid[r][c] = pending;
    });
    const nextOwned = ownedSet(nextGrid);
    setGrid(nextGrid);
    setPending(null);
    const left = moves - 1;
    setMoves(left);
    if (nextOwned.size === N * N) {
      fin.cheer('All one colour — you win!');
      setTimeout(() => setWon(true), 500);
    } else if (left <= 0) {
      setLost(true);
      fin.say('Out of moves — try again!', 'encourage');
    } else {
      fin.cheer('Spreading!');
    }
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${moves} moves left`}
      scene={<LinearGradient colors={['#F3EEFF', '#F7F8FC', '#EAF6FF']} style={StyleSheet.absoluteFill} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={over || pending === null ? null : word}
            enabled={!over && pending !== null}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={over ? 'Game over' : pending === null ? 'Pick a colour first!' : 'Say it to flood!'}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'center', gap: 18 }}>
        <View style={[styles.board, { width: cell * N, height: cell * N }]}>
          {grid.map((row, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              {row.map((v, c) => (
                <View
                  key={c}
                  style={{
                    width: cell,
                    height: cell,
                    backgroundColor: COLORS[v],
                    borderWidth: owned.has(`${r},${c}`) ? 2 : 0,
                    borderColor: 'rgba(255,255,255,0.8)',
                  }}
                />
              ))}
            </View>
          ))}
        </View>

        {!over ? (
          <View style={styles.swatches}>
            {COLORS.map((col, i) => (
              <Pressable
                key={i}
                onPress={() => setPending(i)}
                accessibilityLabel={`Colour ${i + 1}`}
                style={[
                  styles.swatch,
                  { backgroundColor: col },
                  pending === i && styles.swatchActive,
                  i === grid[0][0] && { opacity: 0.4 },
                ]}
              />
            ))}
          </View>
        ) : null}

        {lost ? (
          <Animated.View entering={ZoomIn.springify()}>
            <Pressable onPress={reset} style={styles.again}>
              <T size={22} weight="fun" color="#FFFFFF">
                Try again
              </T>
            </Pressable>
          </Animated.View>
        ) : (
          <T size={16} weight="bold" color="#5A6B86">
            {complete ? 'All one colour!' : pending === null ? 'Tap a colour below' : 'Now say your word!'}
          </T>
        )}
      </View>
    </GameStage>
  );
}

const styles = StyleSheet.create({
  board: { borderRadius: 14, overflow: 'hidden', borderWidth: 3, borderColor: '#FFFFFF' },
  swatches: { flexDirection: 'row', gap: 14 },
  swatch: { width: 58, height: 58, borderRadius: 16, borderWidth: 3, borderColor: 'rgba(0,0,0,0.08)' },
  swatchActive: { borderColor: '#1A6FA8', borderWidth: 5, transform: [{ scale: 1.12 }] },
  again: { backgroundColor: '#E8724A', borderRadius: 999, paddingHorizontal: 30, paddingVertical: 12 },
});
