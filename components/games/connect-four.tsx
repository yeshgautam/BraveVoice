// Four-in-a-Line: each column has a word on top. Tap a column, say its word, and your chip drops in.
// Then Fin drops one. Four in a row (across, down or slanted) wins the badge.

import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';

import { Bouncy } from '@/components/app/glass';
import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const COLS = 7;
const ROWS = 6;
type Cell = 'kid' | 'fin' | null;
type Board = Cell[][]; // [row][col], row 0 = top

const empty = (): Board => Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(null));

function landingRow(b: Board, c: number) {
  for (let r = ROWS - 1; r >= 0; r--) if (!b[r][c]) return r;
  return -1;
}

export function fourInARow(b: Board, who: Cell) {
  const at = (r: number, c: number) => r >= 0 && r < ROWS && c >= 0 && c < COLS && b[r][c] === who;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      for (const [dr, dc] of [
        [0, 1],
        [1, 0],
        [1, 1],
        [1, -1],
      ])
        if ([0, 1, 2, 3].every((k) => at(r + dr * k, c + dc * k))) return true;
  return false;
}

function drop(b: Board, c: number, who: Cell): Board | null {
  const r = landingRow(b, c);
  if (r < 0) return null;
  const next = b.map((row) => [...row]);
  next[r][c] = who;
  return next;
}

/** Fin wins if he can, blocks some of the time, otherwise prefers the middle. */
function finColumn(b: Board): number {
  const open = [...Array(COLS).keys()].filter((c) => landingRow(b, c) >= 0);
  for (const c of open) if (fourInARow(drop(b, c, 'fin')!, 'fin')) return c;
  if (Math.random() < 0.6) for (const c of open) if (fourInARow(drop(b, c, 'kid')!, 'kid')) return c;
  const weighted = open.flatMap((c) => Array(4 - Math.abs(3 - c)).fill(c));
  return weighted[Math.floor(Math.random() * weighted.length)];
}

export default function ConnectFour({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Tap a column and say its word!');
  const [words, setWords] = useState(() => pickWords(COLS));
  const [board, setBoard] = useState<Board>(empty);
  const [sel, setSel] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [won, setWon] = useState(false);
  const [last, setLast] = useState<string>('');

  const cell = Math.min(92, (area.width - 40) / COLS, (area.height - 120) / (ROWS + 1));

  const reset = useCallback(() => {
    setWords(pickWords(COLS));
    setBoard(empty());
    setSel(null);
    setBusy(false);
    setWon(false);
    fin.say('New game! Pick a column.', 'wave');
  }, [fin]);

  const place = (b: Board, c: number, who: Cell) => {
    const r = landingRow(b, c);
    setLast(`${r}-${c}`);
    return drop(b, c, who)!;
  };

  const finTurn = (b: Board) => {
    setBusy(true);
    fin.think('My turn…');
    setTimeout(() => {
      const next = place(b, finColumn(b), 'fin');
      setBoard(next);
      if (fourInARow(next, 'fin')) {
        fin.say('Four for me! Rematch?', 'proud');
        setTimeout(reset, 2800);
      } else if (next[0].every(Boolean)) {
        fin.say('The board is full — tie! Again!', 'shrug');
        setTimeout(reset, 2600);
      } else {
        fin.say('Your turn! Pick a column.', 'encourage');
        setBusy(false);
      }
    }, 1100);
  };

  const onResult = (said: boolean) => {
    if (sel === null) return;
    if (!said) return fin.retry();
    const next = place(board, sel, 'kid');
    setBoard(next);
    // A fresh word for that column next time.
    setWords((w) => w.map((x, i) => (i === sel ? pickWords(12).find((n) => !w.includes(n))! : x)));
    setSel(null);
    if (fourInARow(next, 'kid')) {
      fin.cheer('Four in a row! You win!');
      setTimeout(() => setWon(true), 900);
    } else if (next[0].every(Boolean)) {
      fin.say('The board is full — tie! Again!', 'shrug');
      setTimeout(reset, 2600);
    } else {
      fin.cheer();
      setTimeout(() => finTurn(next), 900);
    }
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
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
            hint={busy ? "Fin's turn…" : 'Tap a column!'}
          />
        )
      }>
      <View style={{ alignItems: 'center' }}>
        <View style={[styles.heads, { gap: 6 }]}>
          {words.map((w, c) => {
            const full = landingRow(board, c) < 0;
            return (
              <Bouncy
                key={c}
                waitForFlip={false}
                disabled={full || busy || voice.listening}
                onPress={() => setSel(c)}
                accessibilityLabel={`Column ${c + 1}, ${w}`}>
                <View
                  style={[
                    styles.head,
                    { width: cell, height: cell * 0.8, opacity: full ? 0.35 : 1 },
                    sel === c && styles.headSel,
                  ]}>
                  <T size={Math.min(19, cell / 4.4)} weight="title" color={sel === c ? '#FFFFFF' : '#1A6FA8'}>
                    {w}
                  </T>
                  <T size={14} color={sel === c ? '#FFFFFF' : '#1A6FA8'}>
                    ▼
                  </T>
                </View>
              </Bouncy>
            );
          })}
        </View>
        <View style={[styles.board, { padding: 8, gap: 6 }]}>
          {board.map((row, r) => (
            <View key={r} style={{ flexDirection: 'row', gap: 6 }}>
              {row.map((v, c) => (
                <View key={c} style={[styles.hole, { width: cell, height: cell, borderRadius: cell / 2 }]}>
                  {v ? (
                    <Animated.View
                      entering={dropIn((r + 1) * (cell + 6))}
                      key={`${r}-${c}-${v}`}
                      style={[
                        styles.chip,
                        {
                          width: cell - 10,
                          height: cell - 10,
                          borderRadius: (cell - 10) / 2,
                          backgroundColor: v === 'kid' ? '#FACC15' : '#E5484D',
                          borderColor: v === 'kid' ? '#EAB308' : '#B91C1C',
                        },
                        last === `${r}-${c}` && styles.lastChip,
                      ]}>
                      <T size={cell * 0.32} weight="fun" color={v === 'kid' ? '#A16207' : '#FFFFFF'}>
                        {v === 'kid' ? '★' : 'F'}
                      </T>
                    </Animated.View>
                  ) : null}
                </View>
              ))}
            </View>
          ))}
        </View>
      </View>
    </GameStage>
  );
}

const dropIn = (dist: number) =>
  new Keyframe({
    0: { transform: [{ translateY: -dist }] },
    100: { transform: [{ translateY: 0 }], easing: Easing.bounce },
  }).duration(520);

const styles = StyleSheet.create({
  heads: { flexDirection: 'row', marginBottom: 8, paddingHorizontal: 8 },
  head: {
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(26,111,168,0.2)',
  },
  headSel: { backgroundColor: '#E8724A', borderColor: '#E8724A' },
  board: { backgroundColor: '#2563EB', borderRadius: 28, borderWidth: 4, borderColor: '#1D4ED8' },
  hole: { backgroundColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  chip: { borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  lastChip: { shadowColor: '#FFFFFF', shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
});
