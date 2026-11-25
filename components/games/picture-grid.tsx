// Picture Grid — a Picross/nonogram. Number clues on each row and column tell how many cells fill
// in. Say a word (with your strategy) to fill the next cell; the hidden pixel picture appears. Kept
// forgiving for young voices: the next cell to fill is highlighted, so every brave word makes
// progress and nothing is "wrong".

import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

type Pic = { name: string; rows: string[] };

const PICTURES: Pic[] = [
  { name: 'a heart', rows: ['01101100', '11111110', '11111110', '11111110', '01111100', '00111000', '00010000', '00000000'] },
  { name: 'a house', rows: ['00011000', '00111100', '01111110', '11111111', '01011010', '01011010', '01111110', '00000000'] },
  { name: 'a cat', rows: ['10000010', '11000110', '11111110', '10111010', '11111110', '11111110', '01111100', '00000000'] },
];

// Run-length clues for a line of 0/1.
function clues(line: number[]): number[] {
  const out: number[] = [];
  let run = 0;
  line.forEach((v) => {
    if (v) run++;
    else if (run) {
      out.push(run);
      run = 0;
    }
  });
  if (run) out.push(run);
  return out.length ? out : [0];
}

export default function PictureGrid({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the word to fill a cell!');
  const [picIndex, setPicIndex] = useState(0);
  const pic = PICTURES[picIndex % PICTURES.length];
  const grid = useMemo(() => pic.rows.map((r) => r.split('').map(Number)), [pic]);
  const size = grid.length;
  const [filled, setFilled] = useState(0);
  const [words, setWords] = useState(() => pickWords(14));
  const [won, setWon] = useState(false);

  const cells = useMemo(() => {
    const out: { r: number; c: number }[] = [];
    grid.forEach((row, r) => row.forEach((v, c) => v && out.push({ r, c })));
    return out;
  }, [grid]);

  const rowClues = useMemo(() => grid.map(clues), [grid]);
  const colClues = useMemo(
    () => Array.from({ length: size }, (_, c) => clues(grid.map((row) => row[c]))),
    [grid, size]
  );

  const board = Math.min(area.width * 0.78, area.height * 0.66, 520);
  const cell = Math.floor(board / size);
  const clueW = cell * 1.6;
  const next = cells[filled];
  const word = words[filled % words.length];
  const done = filled >= cells.length;

  const reset = useCallback(() => {
    setPicIndex((i) => (i + 1) % PICTURES.length);
    setFilled(0);
    setWords(pickWords(14));
    setWon(false);
    fin.say('A new picture!', 'wave');
  }, [fin]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const n = filled + 1;
    setFilled(n);
    if (n >= cells.length) {
      fin.cheer(`It's ${pic.name}!`);
      setTimeout(() => setWon(true), 700);
    } else fin.cheer('Fill!');
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${filled} / ${cells.length}`}
      scene={<LinearGradient colors={['#E8FBF6', '#F7F8FC', '#EAF6FF']} style={StyleSheet.absoluteFill} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={done ? null : word}
            enabled={!done}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={done ? 'Solved!' : 'Say it to fill!'}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row' }}>
          {/* top-left corner spacer */}
          <View style={{ width: clueW, height: clueW }} />
          {/* column clues */}
          {colClues.map((cl, c) => (
            <View key={c} style={{ width: cell, height: clueW, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 3 }}>
              {cl.map((n, i) => (
                <T key={i} size={Math.max(10, cell * 0.34)} weight="heavy" color="#5A6B86">
                  {n}
                </T>
              ))}
            </View>
          ))}
        </View>
        {grid.map((row, r) => (
          <View key={r} style={{ flexDirection: 'row' }}>
            <View style={{ width: clueW, height: cell, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 5, paddingRight: 6 }}>
              {rowClues[r].map((n, i) => (
                <T key={i} size={Math.max(10, cell * 0.34)} weight="heavy" color="#5A6B86">
                  {n}
                </T>
              ))}
            </View>
            {row.map((v, c) => {
              const idx = v ? cells.findIndex((x) => x.r === r && x.c === c) : -1;
              const isFilled = idx >= 0 && idx < filled;
              const isNext = next && next.r === r && next.c === c;
              return (
                <View
                  key={c}
                  style={[
                    styles.cell,
                    { width: cell, height: cell },
                    isFilled && { backgroundColor: '#24345F' },
                    isNext && styles.next,
                  ]}
                />
              );
            })}
          </View>
        ))}
        <Animated.View key={done ? 'done' : filled} entering={done ? ZoomIn.springify() : FadeIn} style={{ marginTop: 16 }}>
          <T size={done ? 22 : 18} weight={done ? 'fun' : 'bold'} color={done ? '#0E7490' : '#5A6B86'}>
            {done ? `It's ${pic.name}! 🎉` : `What could it be?`}
          </T>
        </Animated.View>
      </View>
    </GameStage>
  );
}

const styles = StyleSheet.create({
  cell: {
    backgroundColor: '#FFFFFF',
    borderWidth: 0.5,
    borderColor: '#D9E1EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  next: { borderWidth: 3, borderColor: '#14B8A6' },
});
