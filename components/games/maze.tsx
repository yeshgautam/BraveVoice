// Maze — guide Fin to the flag. Tap a square next to you that isn't blocked by a wall, then say a
// word (with your strategy) to step there. Reach the exit. Mazes are generated so there's always a
// path. Each step is one brave attempt.

import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const N = 6;
type Walls = { N: boolean; E: boolean; S: boolean; W: boolean }[][];

function genMaze(seed: number): Walls {
  let s = seed || 1;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  const walls: Walls = Array.from({ length: N }, () => Array.from({ length: N }, () => ({ N: true, E: true, S: true, W: true })));
  const visited = Array.from({ length: N }, () => Array(N).fill(false));
  const dirs: [keyof Walls[0][0], number, number, keyof Walls[0][0]][] = [
    ['N', -1, 0, 'S'],
    ['E', 0, 1, 'W'],
    ['S', 1, 0, 'N'],
    ['W', 0, -1, 'E'],
  ];
  const stack: [number, number][] = [[0, 0]];
  visited[0][0] = true;
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const opts = dirs.filter(([, dr, dc]) => {
      const nr = r + dr;
      const nc = c + dc;
      return nr >= 0 && nc >= 0 && nr < N && nc < N && !visited[nr][nc];
    });
    if (!opts.length) {
      stack.pop();
      continue;
    }
    const [dir, dr, dc, opp] = opts[Math.floor(rnd() * opts.length)];
    const nr = r + dr;
    const nc = c + dc;
    walls[r][c][dir] = false;
    walls[nr][nc][opp] = false;
    visited[nr][nc] = true;
    stack.push([nr, nc]);
  }
  return walls;
}

export default function Maze({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Tap a square to move, then say the word!');
  const [seed, setSeed] = useState(8);
  const walls = useMemo(() => genMaze(seed), [seed]);
  const [pos, setPos] = useState<[number, number]>([0, 0]);
  const [pending, setPending] = useState<[number, number] | null>(null);
  const [steps, setSteps] = useState(0);
  const [words, setWords] = useState(() => pickWords(60));
  const [won, setWon] = useState(false);

  const board = Math.min(area.width * 0.78, area.height * 0.6, 460);
  const cell = board / N;
  const word = words[steps % words.length];
  const [pr, pc] = pos;

  const canMove = (tr: number, tc: number) => {
    if (tr < 0 || tc < 0 || tr >= N || tc >= N) return false;
    if (tr === pr && tc === pc + 1) return !walls[pr][pc].E;
    if (tr === pr && tc === pc - 1) return !walls[pr][pc].W;
    if (tc === pc && tr === pr + 1) return !walls[pr][pc].S;
    if (tc === pc && tr === pr - 1) return !walls[pr][pc].N;
    return false;
  };

  const reset = useCallback(() => {
    const ns = (seed * 7 + 19) % 100000;
    setSeed(ns);
    setPos([0, 0]);
    setPending(null);
    setSteps(0);
    setWords(pickWords(60));
    setWon(false);
    fin.say('A new maze!', 'wave');
  }, [fin, seed]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    if (!pending) return;
    setPos(pending);
    setPending(null);
    setSteps((s) => s + 1);
    if (pending[0] === N - 1 && pending[1] === N - 1) {
      fin.cheer('You made it out!');
      setTimeout(() => setWon(true), 500);
    } else fin.cheer('Step!');
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${steps} steps`}
      scene={<LinearGradient colors={['#ECFCCB', '#F7F8FC', '#E0F2FE']} style={StyleSheet.absoluteFill} />}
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
            hint={won ? 'You won!' : pending === null ? 'Tap where to go!' : 'Say it to step!'}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <View style={[styles.board, { width: cell * N, height: cell * N }]}>
          {walls.map((row, r) =>
            row.map((w, c) => {
              const here = r === pr && c === pc;
              const goal = r === N - 1 && c === N - 1;
              const movable = canMove(r, c);
              const isPending = pending && pending[0] === r && pending[1] === c;
              return (
                <Pressable
                  key={`${r}-${c}`}
                  onPress={() => !won && movable && setPending([r, c])}
                  style={{
                    position: 'absolute',
                    left: c * cell,
                    top: r * cell,
                    width: cell,
                    height: cell,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderTopWidth: w.N ? 3 : 0,
                    borderRightWidth: w.E ? 3 : 0,
                    borderBottomWidth: w.S ? 3 : 0,
                    borderLeftWidth: w.W ? 3 : 0,
                    borderColor: '#334155',
                    backgroundColor: isPending ? '#BBF7D0' : movable ? '#ECFDF5' : goal ? '#FEF3C7' : 'transparent',
                  }}>
                  {here ? <T size={cell * 0.5}>🐧</T> : goal ? <T size={cell * 0.5}>🚩</T> : null}
                </Pressable>
              );
            })
          )}
        </View>
        {won ? (
          <Animated.View entering={ZoomIn.springify()}>
            <T size={22} weight="fun" color="#16A34A">
              Out of the maze! 🎉
            </T>
          </Animated.View>
        ) : (
          <T size={16} weight="bold" color="#5A6B86">
            {pending === null ? 'Tap a green square next to Fin' : 'Now say your word!'}
          </T>
        )}
      </View>
    </GameStage>
  );
}

const styles = StyleSheet.create({
  board: { backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 3, borderColor: '#334155' },
});
