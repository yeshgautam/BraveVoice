// Minesweeper (zen) — tap a square and say a word (with your strategy) to clear it. Numbers show
// how many hidden gems touch that square; empty areas open up for you. It's a zen version: tapping a
// gem just flags it with a 💎 — you never lose. Clear every safe square to win.

import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const N = 7;
const MINES = 8;
const NUM_COLORS = ['#64748B', '#2563EB', '#16A34A', '#DC2626', '#7C3AED', '#B45309', '#0891B2', '#111827'];

function makeMines(seed: number): Set<number> {
  let s = seed || 1;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  const set = new Set<number>();
  while (set.size < MINES) set.add(Math.floor(rnd() * N * N));
  return set;
}

const neighbours = (i: number) => {
  const r = Math.floor(i / N);
  const c = i % N;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nc >= 0 && nr < N && nc < N) out.push(nr * N + nc);
    }
  return out;
};

export default function Minesweeper({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Tap a square, then say the word to clear it!');
  const [seed, setSeed] = useState(2);
  const mines = useMemo(() => makeMines(seed), [seed]);
  const counts = useMemo(() => Array.from({ length: N * N }, (_, i) => (mines.has(i) ? -1 : neighbours(i).filter((n) => mines.has(n)).length)), [mines]);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [pending, setPending] = useState<number | null>(null);
  const [words, setWords] = useState(() => pickWords(60));
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);

  const board = Math.min(area.width * 0.82, area.height * 0.62, 480);
  const cell = Math.floor(board / N);
  const word = words[moves % words.length];
  const safeLeft = N * N - MINES - revealed.size;

  const reset = useCallback(() => {
    const ns = (seed * 7 + 23) % 100000;
    setSeed(ns);
    setRevealed(new Set());
    setFlagged(new Set());
    setPending(null);
    setMoves(0);
    setWords(pickWords(60));
    setWon(false);
    fin.say('A fresh board!', 'wave');
  }, [fin, seed]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    if (pending === null) return;
    const i = pending;
    setPending(null);
    setMoves((m) => m + 1);
    if (mines.has(i)) {
      const f = new Set(flagged);
      f.add(i);
      setFlagged(f);
      fin.say('A gem! Flagged it 💎', 'surprised');
      return;
    }
    // flood reveal
    const rev = new Set(revealed);
    const stack = [i];
    while (stack.length) {
      const k = stack.pop()!;
      if (rev.has(k) || mines.has(k)) continue;
      rev.add(k);
      if (counts[k] === 0) neighbours(k).forEach((n) => !rev.has(n) && !mines.has(n) && stack.push(n));
    }
    setRevealed(rev);
    if (N * N - MINES - rev.size <= 0) {
      fin.cheer('All clear — you win!');
      setTimeout(() => setWon(true), 500);
    } else fin.cheer('Clear!');
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${safeLeft} to clear`}
      scene={<LinearGradient colors={['#E2E8F0', '#F7F8FC', '#EAF6FF']} style={StyleSheet.absoluteFill} />}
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
            hint={won ? 'All clear!' : pending === null ? 'Tap a square first!' : 'Say it to clear!'}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
        <View style={[styles.board, { width: cell * N, height: cell * N }]}>
          {counts.map((v, i) => {
            const r = Math.floor(i / N);
            const c = i % N;
            const isRev = revealed.has(i);
            const isFlag = flagged.has(i);
            const isPending = pending === i;
            return (
              <Pressable
                key={i}
                onPress={() => !won && !isRev && !isFlag && setPending(i)}
                style={{
                  position: 'absolute',
                  left: c * cell,
                  top: r * cell,
                  width: cell,
                  height: cell,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: '#CBD5E1',
                  backgroundColor: isPending ? '#BAE6FD' : isRev ? '#FFFFFF' : '#CBD5E1',
                  borderRadius: 4,
                }}>
                {isFlag ? (
                  <T size={cell * 0.5}>💎</T>
                ) : isRev && v > 0 ? (
                  <T size={cell * 0.5} weight="fun" color={NUM_COLORS[v]}>
                    {v}
                  </T>
                ) : null}
              </Pressable>
            );
          })}
        </View>
        {won ? (
          <Animated.View entering={ZoomIn.springify()}>
            <T size={22} weight="fun" color="#16A34A">
              All clear! 🎉
            </T>
          </Animated.View>
        ) : (
          <T size={16} weight="bold" color="#5A6B86">
            {pending === null ? 'Tap a grey square' : 'Now say your word!'}
          </T>
        )}
      </View>
    </GameStage>
  );
}

const styles = StyleSheet.create({
  board: { backgroundColor: '#E2E8F0', borderRadius: 10, borderWidth: 3, borderColor: '#94A3B8' },
});
