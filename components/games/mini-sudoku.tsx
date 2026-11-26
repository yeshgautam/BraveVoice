// Mini Sudoku — a 4×4 grid where every row, column and 2×2 box holds 1–4. Tap an empty square, tap
// a number, then say a word (with your strategy) to place it. Forgiving: only the correct number
// sticks, so there's no way to get stuck. Each number is one brave attempt.

import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

type Puzzle = { solution: number[]; given: number[] }; // 16 cells, given 0 = blank

const PUZZLES: Puzzle[] = [
  { solution: [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1], given: [1, 0, 0, 4, 0, 4, 0, 0, 0, 0, 4, 0, 4, 0, 0, 1] },
  { solution: [2, 1, 4, 3, 4, 3, 2, 1, 1, 2, 3, 4, 3, 4, 1, 2], given: [2, 0, 0, 3, 0, 3, 0, 0, 0, 0, 3, 0, 3, 0, 0, 2] },
  { solution: [4, 3, 2, 1, 2, 1, 4, 3, 3, 4, 1, 2, 1, 2, 3, 4], given: [0, 3, 2, 0, 2, 0, 0, 3, 3, 0, 0, 2, 0, 2, 3, 0] },
];

export default function MiniSudoku({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Tap a square, tap a number, then say the word!');
  const [pIdx, setPIdx] = useState(0);
  const puzzle = PUZZLES[pIdx % PUZZLES.length];
  const [filled, setFilled] = useState<number[]>(() => [...puzzle.given]);
  const [selCell, setSelCell] = useState<number | null>(null);
  const [selNum, setSelNum] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [words, setWords] = useState(() => pickWords(40));
  const [won, setWon] = useState(false);

  const solved = useMemo(() => filled.every((v, i) => v === puzzle.solution[i]), [filled, puzzle]);
  const ready = selCell !== null && selNum !== null;
  const board = Math.min(area.width * 0.7, area.height * 0.5, 420);
  const cell = board / 4;
  const word = words[moves % words.length];

  const reset = useCallback(() => {
    const np = (pIdx + 1) % PUZZLES.length;
    setPIdx(np);
    setFilled([...PUZZLES[np].given]);
    setSelCell(null);
    setSelNum(null);
    setMoves(0);
    setWords(pickWords(40));
    setWon(false);
    fin.say('A new puzzle!', 'wave');
  }, [fin, pIdx]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    if (selCell === null || selNum === null) return;
    if (puzzle.solution[selCell] === selNum) {
      const next = [...filled];
      next[selCell] = selNum;
      setFilled(next);
      setSelCell(null);
      setSelNum(null);
      setMoves((m) => m + 1);
      if (next.every((v, i) => v === puzzle.solution[i])) {
        fin.cheer('Solved — amazing!');
        setTimeout(() => setWon(true), 500);
      } else fin.cheer('Nice!');
    } else {
      setSelNum(null);
      fin.say('Not that number — try another!', 'thinking');
    }
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${filled.filter(Boolean).length} / 16`}
      scene={<LinearGradient colors={['#EAF6FF', '#F7F8FC', '#F3EEFF']} style={StyleSheet.absoluteFill} />}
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
            hint={won ? 'Solved!' : selCell === null ? 'Tap a square!' : selNum === null ? 'Tap a number!' : 'Say it to place!'}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'center', gap: 20 }}>
        <View style={[styles.board, { width: cell * 4, height: cell * 4 }]}>
          {filled.map((v, i) => {
            const r = Math.floor(i / 4);
            const c = i % 4;
            const given = puzzle.given[i] !== 0;
            const sel = selCell === i;
            return (
              <Pressable
                key={i}
                onPress={() => !won && !given && v === 0 && setSelCell(i)}
                style={{
                  position: 'absolute',
                  left: c * cell,
                  top: r * cell,
                  width: cell,
                  height: cell,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 0.5,
                  borderColor: '#CBD5E1',
                  borderRightWidth: c === 1 ? 2.5 : 0.5,
                  borderBottomWidth: r === 1 ? 2.5 : 0.5,
                  borderRightColor: '#64748B',
                  borderBottomColor: '#64748B',
                  backgroundColor: sel ? '#DBEAFE' : given ? '#F1F5F9' : '#FFFFFF',
                }}>
                <T size={cell * 0.44} weight={given ? 'heavy' : 'fun'} color={given ? '#334155' : '#1A6FA8'}>
                  {v || ''}
                </T>
              </Pressable>
            );
          })}
        </View>
        {!won ? (
          <View style={styles.pad}>
            {[1, 2, 3, 4].map((n) => (
              <Pressable
                key={n}
                onPress={() => selCell !== null && setSelNum(n)}
                style={[styles.num, { backgroundColor: selNum === n ? '#1A6FA8' : '#FFFFFF', opacity: selCell === null ? 0.4 : 1 }]}>
                <T size={26} weight="fun" color={selNum === n ? '#FFFFFF' : '#1A6FA8'}>
                  {n}
                </T>
              </Pressable>
            ))}
          </View>
        ) : (
          <Animated.View entering={ZoomIn.springify()}>
            <T size={22} weight="fun" color="#7C3AED">
              Solved! 🎉
            </T>
          </Animated.View>
        )}
      </View>
    </GameStage>
  );
}

const styles = StyleSheet.create({
  board: { backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 2.5, borderColor: '#64748B', overflow: 'hidden' },
  pad: { flexDirection: 'row', gap: 14 },
  num: { width: 58, height: 58, borderRadius: 14, borderWidth: 2, borderColor: '#BFDBFE', alignItems: 'center', justifyContent: 'center' },
});
