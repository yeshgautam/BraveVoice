// Bubble Pop — numbered bubbles float on screen. Say a word (with your strategy) to pop the next
// number in order, 1, 2, 3… Pop them all. Each pop is one brave attempt (and a bit of counting).

import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native'; // StyleSheet for scene absoluteFill
import Animated, { FadeOut, ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const COUNT = 10;
const COLORS = ['#E5484D', '#F5B301', '#22A55B', '#3B82F6', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

function layout(seed: number) {
  let s = seed || 1;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  // numbers 1..COUNT on a jittered grid, shuffled into cells
  const cols = 4;
  const rows = Math.ceil(COUNT / cols);
  const cells = Array.from({ length: COUNT }, (_, i) => i);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return Array.from({ length: COUNT }, (_, n) => {
    const cellIdx = cells[n];
    const cx = (cellIdx % cols) + 0.5;
    const cy = Math.floor(cellIdx / cols) + 0.5;
    return {
      num: n + 1,
      x: (cx / cols) + (rnd() - 0.5) * 0.08,
      y: (cy / rows) + (rnd() - 0.5) * 0.08,
      color: COLORS[n % COLORS.length],
    };
  });
}

export default function BubblePop({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the word to pop number 1!');
  const [seed, setSeed] = useState(4);
  const bubbles = useMemo(() => layout(seed), [seed]);
  const [popped, setPopped] = useState(0);
  const [words, setWords] = useState(() => pickWords(COUNT + 2));
  const [won, setWon] = useState(false);

  const board = Math.min(area.width * 0.9, area.height * 0.72);
  const r = board / 10;
  const target = popped + 1;
  const done = popped >= COUNT;
  const word = words[popped % words.length];

  const reset = useCallback(() => {
    setSeed((x) => (x * 7 + 13) % 100000);
    setPopped(0);
    setWords(pickWords(COUNT + 2));
    setWon(false);
    fin.say('Pop them again!', 'wave');
  }, [fin]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const n = popped + 1;
    setPopped(n);
    if (n >= COUNT) {
      fin.cheer('All popped — you win!');
      setTimeout(() => setWon(true), 500);
    } else fin.cheer('Pop!');
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${popped} / ${COUNT}`}
      scene={<LinearGradient colors={['#E0F2FE', '#F7F8FC', '#FCE7F3']} style={StyleSheet.absoluteFill} />}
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
            hint={done ? 'All popped!' : `Say it to pop ${target}!`}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: board, height: board }}>
          {bubbles.map((b) => {
            if (b.num <= popped) return null;
            const isNext = b.num === target;
            return (
              <Animated.View
                key={b.num}
                entering={ZoomIn}
                exiting={FadeOut}
                style={{
                  position: 'absolute',
                  left: b.x * board - r,
                  top: b.y * board - r,
                  width: r * 2,
                  height: r * 2,
                  borderRadius: r,
                  backgroundColor: b.color,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: isNext ? 4 : 0,
                  borderColor: '#FFFFFF',
                  opacity: isNext ? 1 : 0.55,
                  shadowColor: b.color,
                  shadowOpacity: 0.5,
                  shadowRadius: 10,
                  shadowOffset: { width: 0, height: 4 },
                }}>
                <T size={r * 0.8} weight="fun" color="#FFFFFF">
                  {b.num}
                </T>
              </Animated.View>
            );
          })}
        </View>
      </View>
    </GameStage>
  );
}
