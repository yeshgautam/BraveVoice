// Word Search — a grid of letters hides a themed word list. Say the highlighted word (with your
// strategy) and it's found and lights up in the grid. Find them all. Each word is one brave attempt
// — and the puzzle word is exactly the word they practise saying.

import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';

const THEMES: { name: string; words: string[] }[] = [
  { name: 'Animals', words: ['CAT', 'DOG', 'FISH', 'FROG', 'BIRD'] },
  { name: 'Food', words: ['APPLE', 'MILK', 'EGG', 'CAKE', 'PEAR'] },
  { name: 'Ocean', words: ['WHALE', 'CRAB', 'SHELL', 'WAVE', 'SEAL'] },
];

const COLS = 8;
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

type Built = { grid: string[][]; cellsFor: Record<string, [number, number][]> };

function build(themeIdx: number, seed: number): Built {
  let s = seed || 1;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  const words = THEMES[themeIdx % THEMES.length].words;
  const rows = Math.max(COLS, words.length);
  const grid: string[][] = Array.from({ length: rows }, () => Array.from({ length: COLS }, () => ''));
  const cellsFor: Record<string, [number, number][]> = {};
  words.forEach((w, i) => {
    const r = i; // one word per row, horizontal
    const off = Math.floor(rnd() * (COLS - w.length + 1));
    const cells: [number, number][] = [];
    for (let k = 0; k < w.length; k++) {
      grid[r][off + k] = w[k];
      cells.push([r, off + k]);
    }
    cellsFor[w] = cells;
  });
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < COLS; c++) if (!grid[r][c]) grid[r][c] = ALPHA[Math.floor(rnd() * 26)];
  return { grid, cellsFor };
}

export default function WordSearch({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the word to find it!');
  const [themeIdx, setThemeIdx] = useState(0);
  const [seed, setSeed] = useState(3);
  const theme = THEMES[themeIdx % THEMES.length];
  const { grid, cellsFor } = useMemo(() => build(themeIdx, seed), [themeIdx, seed]);
  const [found, setFound] = useState(0);
  const [won, setWon] = useState(false);

  const target = theme.words[found];
  const done = found >= theme.words.length;
  const foundCells = useMemo(() => {
    const set = new Set<string>();
    theme.words.slice(0, found).forEach((w) => cellsFor[w].forEach(([r, c]) => set.add(`${r},${c}`)));
    return set;
  }, [theme, found, cellsFor]);

  const cell = Math.min((area.width * 0.82) / COLS, (area.height * 0.55) / grid.length, 56);

  const reset = useCallback(() => {
    setThemeIdx((i) => (i + 1) % THEMES.length);
    setSeed((x) => (x * 5 + 7) % 100000);
    setFound(0);
    setWon(false);
    fin.say('A new word list!', 'wave');
  }, [fin]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const n = found + 1;
    setFound(n);
    if (n >= theme.words.length) {
      fin.cheer('You found them all!');
      setTimeout(() => setWon(true), 600);
    } else fin.cheer('Found it!');
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${found} / ${theme.words.length}`}
      scene={<LinearGradient colors={['#FFF4E6', '#F7F8FC', '#EAF6FF']} style={StyleSheet.absoluteFill} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={done ? null : target}
            enabled={!done}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={done ? 'All found!' : 'Say it to find!'}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <T size={18} weight="heavy" color="#C2410C">
          {theme.name}
        </T>
        <View style={styles.grid}>
          {grid.map((row, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              {row.map((ch, c) => {
                const isFound = foundCells.has(`${r},${c}`);
                return (
                  <View
                    key={c}
                    style={[
                      styles.cell,
                      { width: cell, height: cell },
                      isFound && { backgroundColor: '#FDE68A', borderColor: '#F59E0B' },
                    ]}>
                    <T size={Math.max(14, cell * 0.44)} weight="heavy" color={isFound ? '#92400E' : '#475569'}>
                      {ch}
                    </T>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
        {/* word list */}
        <View style={styles.words}>
          {theme.words.map((w, i) => (
            <T key={w} size={16} weight="bold" color={i < found ? '#16A34A' : i === found ? '#1A6FA8' : '#94A3B8'} style={i < found ? styles.struck : undefined}>
              {w}
            </T>
          ))}
        </View>
        {won ? (
          <Animated.View entering={ZoomIn.springify()}>
            <T size={22} weight="fun" color="#16A34A">
              All found! 🎉
            </T>
          </Animated.View>
        ) : null}
      </View>
    </GameStage>
  );
}

const styles = StyleSheet.create({
  grid: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 6, borderWidth: 2, borderColor: '#E3E9F2' },
  cell: { alignItems: 'center', justifyContent: 'center', borderWidth: 0.5, borderColor: '#EEF2F8' },
  words: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, justifyContent: 'center', maxWidth: 520 },
  struck: { textDecorationLine: 'line-through' },
});
