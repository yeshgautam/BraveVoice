// Tic-Tac-Toe: every square has a word. Tap a square, say its word to claim it (your star), then
// Fin takes a turn (his fish). Three in a row wins the badge. Fin plays gently, never to crush.

import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import {
  type AreaSize,
  GameStage,
  MicButton,
  PermissionNote,
  useAreaSize,
  useFinMood,
  useSayWord,
  WordTile,
} from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

type Cell = 'kid' | 'fin' | null;
const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function winnerOf(board: Cell[]): Cell {
  for (const [a, b, c] of LINES) if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  return null;
}

/** Fin: takes a win if he sees one, blocks half the time, otherwise picks a random square. */
function finMove(board: Cell[]): number {
  const empty = board.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
  const tryFor = (who: Cell) =>
    empty.find((i) => {
      const b = [...board];
      b[i] = who;
      return winnerOf(b) === who;
    });
  const win = tryFor('fin');
  if (win !== undefined) return win;
  const block = tryFor('kid');
  if (block !== undefined && Math.random() < 0.5) return block;
  return empty[Math.floor(Math.random() * empty.length)];
}

export default function TicTacToe({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Tap a square and say its word!');
  const [words, setWords] = useState(() => pickWords(9));
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [sel, setSel] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [won, setWon] = useState(false);

  const reset = useCallback(() => {
    setWords(pickWords(9));
    setBoard(Array(9).fill(null));
    setSel(null);
    setBusy(false);
    setWon(false);
    fin.say('New game! Tap a square.', 'wave');
  }, [fin]);

  const finTurn = (b: Cell[]) => {
    setBusy(true);
    fin.think('My turn… hmm…');
    setTimeout(() => {
      const i = finMove(b);
      const next = [...b];
      next[i] = 'fin';
      setBoard(next);
      if (winnerOf(next) === 'fin') {
        fin.say('I got three! Want a rematch?', 'proud');
        setTimeout(reset, 2600);
      } else if (next.every(Boolean)) {
        fin.say("It's a tie! Let's go again.", 'shrug');
        setTimeout(reset, 2400);
      } else {
        fin.say('Your turn! Pick a square.', 'encourage');
        setBusy(false);
      }
    }, 1100);
  };

  const onResult = (said: boolean) => {
    if (sel === null) return;
    if (!said) return fin.retry();
    const next = [...board];
    next[sel] = 'kid';
    setBoard(next);
    setSel(null);
    if (winnerOf(next) === 'kid') {
      fin.cheer('Three in a row! You win!');
      setTimeout(() => setWon(true), 700);
    } else if (next.every(Boolean)) {
      fin.say("It's a tie! Let's go again.", 'shrug');
      setTimeout(reset, 2400);
    } else {
      fin.cheer();
      setTimeout(() => finTurn(next), 900);
    }
  };

  const GAP = 16;
  const size = Math.floor((Math.min(area.width, area.height) - GAP * 2) / 3);

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      scene={<BeachScene area={area} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={sel !== null ? words[sel] : null}
            enabled={!busy}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={busy ? "Fin's turn…" : 'Tap a square!'}
          />
        )
      }>
      <View style={[styles.grid, { width: size * 3 + GAP * 2, gap: GAP }]}>
        {board.map((cell, i) => (
          <WordTile
            key={i}
            word={words[i]}
            size={size}
            selected={sel === i}
            done={!!cell}
            onPress={!cell && !busy && !voice.listening ? () => setSel(i) : undefined}>
            {cell ? (
              <Animated.View entering={ZoomIn.springify().damping(10)} style={{ alignItems: 'center' }}>
                <T size={size * 0.5} weight="fun" color={cell === 'kid' ? '#E8724A' : '#1A6FA8'}>
                  {cell === 'kid' ? '★' : 'O'}
                </T>
                <T size={Math.max(13, size * 0.08)} weight="heavy" color="#6E6B88">
                  {cell === 'kid' ? 'YOU' : 'FIN'}
                </T>
              </Animated.View>
            ) : (
              <T size={Math.min(56, size / 5)} weight="title" color="#1A6FA8">
                {words[i]}
              </T>
            )}
          </WordTile>
        ))}
      </View>
    </GameStage>
  );
}

/** A sunny beach filling the whole screen: sky, sea, a sandy shore and a few shells. */
function BeachScene({ area }: { area: AreaSize }) {
  const W = area.fullWidth;
  const H = area.fullHeight;
  const sea = H * 0.42;
  const sand = H * 0.62;
  return (
    <>
      <LinearGradient colors={['#9BD8FF', '#D6F0FF', '#EAF8FF']} style={StyleSheet.absoluteFill} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Circle cx={W * 0.12} cy={H * 0.16} r={46} fill="#FFE27A" />
        <Circle cx={W * 0.12} cy={H * 0.16} r={66} fill="#FFE27A" fillOpacity={0.3} />
        <Ellipse cx={W * 0.36} cy={H * 0.13} rx={70} ry={22} fill="#FFFFFF" fillOpacity={0.85} />
        <Ellipse cx={W * 0.78} cy={H * 0.22} rx={90} ry={26} fill="#FFFFFF" fillOpacity={0.75} />
        <Path d={`M0 ${sea} Q${W * 0.25} ${sea - 14} ${W * 0.5} ${sea} T${W} ${sea} V${H} H0 Z`} fill="#5BC0EB" />
        <Path
          d={`M0 ${sea + 40} Q${W * 0.3} ${sea + 22} ${W * 0.6} ${sea + 42} T${W} ${sea + 36} V${H} H0 Z`}
          fill="#7DD3F5"
        />
        <Path
          d={`M0 ${sand} Q${W * 0.25} ${sand - 30} ${W * 0.55} ${sand - 6} T${W} ${sand - 20} V${H} H0 Z`}
          fill="#FBE3B0"
        />
        <Path
          d={`M0 ${sand + 60} Q${W * 0.4} ${sand + 30} ${W * 0.7} ${sand + 56} T${W} ${sand + 48} V${H} H0 Z`}
          fill="#F8D898"
        />
        {[0.08, 0.3, 0.52, 0.9].map((fx, i) => (
          <Circle
            key={i}
            cx={W * fx}
            cy={H * (0.8 + (i % 2) * 0.1)}
            r={9}
            fill={['#FDA4AF', '#FFFFFF', '#FDBA74', '#C4B5FD'][i]}
            fillOpacity={0.8}
          />
        ))}
      </Svg>
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
