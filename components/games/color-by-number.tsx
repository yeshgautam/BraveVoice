// Color by Number — a pixel picture hides under numbered cells. Say a word (with your strategy) and
// the next cell fills in with its colour. Fill them all to reveal the picture. Pure speech-driven:
// every cell is one brave attempt.

import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

// Colour palette by number (1–6). 0 = empty (no cell).
const PALETTE: Record<number, string> = {
  1: '#E5484D', // red
  2: '#EC4899', // pink
  3: '#FFFFFF', // white
  4: '#FACC15', // yellow
  5: '#F2B705', // gold
  6: '#24345F', // navy
};

type Picture = { name: string; grid: number[][] };

const fromRows = (name: string, rows: string[]): Picture => ({
  name,
  grid: rows.map((r) => r.split('').map((c) => parseInt(c, 10))),
});

const PICTURES: Picture[] = [
  fromRows('a heart', [
    '0011001100',
    '0122112210',
    '1222222221',
    '1223222221',
    '1222222221',
    '0122222210',
    '0012222100',
    '0001221000',
    '0000110000',
    '0000000000',
  ]),
  fromRows('a smiley', [
    '0011111100',
    '0144444410',
    '1446446441',
    '1446446441',
    '1444444441',
    '1464444641',
    '1446666441',
    '0144444410',
    '0011111100',
    '0000000000',
  ]),
  fromRows('a star', [
    '0000110000',
    '0000440000',
    '0004444000',
    '1444444441',
    '0144444410',
    '0014444100',
    '0014444100',
    '0140440410',
    '0100000010',
    '0000000000',
  ]),
];

export default function ColorByNumber({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the word to fill a cell!');
  const [picIndex, setPicIndex] = useState(() => 0);
  const picture = PICTURES[picIndex % PICTURES.length];
  const [filledCount, setFilledCount] = useState(0);
  const [words, setWords] = useState(() => pickWords(14));
  const [won, setWon] = useState(false);

  // Flat list of cells that need colour, in reading order.
  const cells = useMemo(() => {
    const out: { r: number; c: number; color: number }[] = [];
    picture.grid.forEach((row, r) => row.forEach((v, c) => v > 0 && out.push({ r, c, color: v })));
    return out;
  }, [picture]);

  const cols = picture.grid[0].length;
  const rows = picture.grid.length;
  const board = Math.min(area.width, area.height * 0.8, 620);
  const cell = Math.floor(board / cols);
  const nextCell = cells[filledCount];
  const wordWord = words[filledCount % words.length];

  const reset = useCallback(() => {
    setPicIndex((i) => (i + 1) % PICTURES.length);
    setFilledCount(0);
    setWords(pickWords(14));
    setWon(false);
    fin.say("Let's colour a new one!", 'wave');
  }, [fin]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const n = filledCount + 1;
    setFilledCount(n);
    if (n >= cells.length) {
      fin.cheer(`It's ${picture.name}! You did it!`);
      setTimeout(() => setWon(true), 700);
    } else {
      fin.cheer('Nice colour!');
    }
  };

  const done = filledCount >= cells.length;

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${filledCount} / ${cells.length}`}
      scene={<LinearGradient colors={['#EAF6FF', '#F7F8FC', '#FDEEF6']} style={StyleSheet.absoluteFill} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={done ? null : wordWord}
            enabled={!done}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={done ? 'All coloured!' : 'Say it to colour!'}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'center' }}>
        <View style={[styles.board, { width: cell * cols, height: cell * rows }]}>
          {picture.grid.map((row, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              {row.map((v, c) => {
                if (v === 0) return <View key={c} style={{ width: cell, height: cell }} />;
                const idx = cells.findIndex((x) => x.r === r && x.c === c);
                const isFilled = idx < filledCount;
                const isNext = nextCell && nextCell.r === r && nextCell.c === c;
                return (
                  <View
                    key={c}
                    style={[
                      styles.cell,
                      { width: cell, height: cell },
                      isFilled
                        ? { backgroundColor: PALETTE[v] }
                        : { backgroundColor: '#FFFFFF' },
                      isNext && styles.next,
                    ]}>
                    {!isFilled ? (
                      <T size={Math.max(11, cell * 0.4)} weight="heavy" color={isNext ? '#1A6FA8' : '#B8C0D0'}>
                        {v}
                      </T>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ))}
        </View>
        {!done ? (
          <Animated.View key={filledCount} entering={FadeIn} style={styles.caption}>
            <T size={18} weight="bold" color="#5A6B86">
              Colouring {picture.name}…
            </T>
          </Animated.View>
        ) : (
          <Animated.View entering={ZoomIn.springify()} style={styles.caption}>
            <T size={22} weight="fun" color="#1A6FA8">
              It&apos;s {picture.name}! 🎉
            </T>
          </Animated.View>
        )}
      </View>
    </GameStage>
  );
}

const styles = StyleSheet.create({
  board: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#E3E9F2',
  },
  cell: { alignItems: 'center', justifyContent: 'center', borderWidth: 0.5, borderColor: '#EEF2F8' },
  next: { borderWidth: 3, borderColor: '#1A6FA8' },
  caption: { marginTop: 18 },
});
