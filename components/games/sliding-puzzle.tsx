// Sliding Puzzle — the tiles 1–8 are jumbled with one empty space. Tap a tile next to the gap, say a
// word (with your strategy) and it slides in. Put them back in order, 1 to 8. Each slide is one
// brave attempt.

import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const SIZE = 3;
const SOLVED = [1, 2, 3, 4, 5, 6, 7, 8, 0];
const TILE_COLORS = ['', '#E5484D', '#F5B301', '#22A55B', '#3B82F6', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

const adj = (a: number, b: number) => {
  const ar = Math.floor(a / SIZE);
  const ac = a % SIZE;
  const br = Math.floor(b / SIZE);
  const bc = b % SIZE;
  return Math.abs(ar - br) + Math.abs(ac - bc) === 1;
};

function shuffle(seed: number): number[] {
  let s = seed || 1;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  const t = [...SOLVED];
  let empty = 8;
  for (let i = 0; i < 80; i++) {
    const moves = [...Array(9).keys()].filter((k) => adj(k, empty));
    const pick = moves[Math.floor(rnd() * moves.length)];
    [t[empty], t[pick]] = [t[pick], t[empty]];
    empty = pick;
  }
  return t;
}

export default function SlidingPuzzle({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Tap a tile by the gap, then say the word!');
  const [seed, setSeed] = useState(3);
  const [tiles, setTiles] = useState<number[]>(() => shuffle(3));
  const [pending, setPending] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [words, setWords] = useState(() => pickWords(80));
  const [won, setWon] = useState(false);

  const empty = tiles.indexOf(0);
  const board = Math.min(area.width * 0.7, area.height * 0.5, 380);
  const cell = board / SIZE;
  const word = words[moves % words.length];
  const solved = tiles.every((v, i) => v === SOLVED[i]);

  const reset = useCallback(() => {
    const ns = (seed * 7 + 29) % 100000;
    setSeed(ns);
    setTiles(shuffle(ns));
    setPending(null);
    setMoves(0);
    setWords(pickWords(80));
    setWon(false);
    fin.say('Jumbled again!', 'wave');
  }, [fin, seed]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    if (pending === null || !adj(pending, tiles.indexOf(0))) return;
    const e = tiles.indexOf(0);
    const next = [...tiles];
    [next[e], next[pending]] = [next[pending], next[e]];
    setTiles(next);
    setPending(null);
    setMoves((m) => m + 1);
    if (next.every((v, i) => v === SOLVED[i])) {
      fin.cheer('In order — you win!');
      setTimeout(() => setWon(true), 500);
    } else fin.cheer('Slide!');
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${moves} slides`}
      scene={<LinearGradient colors={['#FEF3C7', '#F7F8FC', '#E0F2FE']} style={StyleSheet.absoluteFill} />}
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
            hint={won ? 'Solved!' : pending === null ? 'Tap a tile first!' : 'Say it to slide!'}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'center', gap: 18 }}>
        <View style={[styles.board, { width: cell * SIZE, height: cell * SIZE }]}>
          {tiles.map((v, i) => {
            if (v === 0) return null;
            const r = Math.floor(i / SIZE);
            const c = i % SIZE;
            const canSlide = adj(i, empty);
            const isPending = pending === i;
            return (
              <Pressable
                key={v}
                onPress={() => !won && canSlide && setPending(i)}
                style={{ position: 'absolute', left: c * cell, top: r * cell, width: cell, height: cell, padding: 4 }}>
                <View
                  style={{
                    flex: 1,
                    backgroundColor: TILE_COLORS[v],
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: isPending ? 4 : 0,
                    borderColor: '#111827',
                    opacity: canSlide ? 1 : 0.9,
                  }}>
                  <T size={cell * 0.4} weight="fun" color="#FFFFFF">
                    {v}
                  </T>
                </View>
              </Pressable>
            );
          })}
        </View>
        {won ? (
          <Animated.View entering={ZoomIn.springify()}>
            <T size={22} weight="fun" color="#C2410C">
              In order! 🎉
            </T>
          </Animated.View>
        ) : (
          <T size={16} weight="bold" color="#5A6B86">
            {pending === null ? 'Tap a tile next to the gap' : 'Now say your word!'}
          </T>
        )}
      </View>
    </GameStage>
  );
}

const styles = StyleSheet.create({
  board: { backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 2, borderColor: '#E3E9F2' },
});
