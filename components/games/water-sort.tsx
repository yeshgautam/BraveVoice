// Water Sort — tubes of mixed colours. Tap a tube to pour from, tap another to pour into, then say
// a word (with your strategy) to pour. Sort every tube so it holds just one colour. Each pour is
// one brave attempt.

import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const COLORS = ['#E5484D', '#F5B301', '#22A55B', '#3B82F6', '#8B5CF6'];
const CAP = 4;
type Tube = number[]; // bottom → top

function makeTubes(seed: number): Tube[] {
  let s = seed || 1;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  const K = 4; // number of colours in play
  const pool: number[] = [];
  for (let c = 0; c < K; c++) for (let i = 0; i < CAP; i++) pool.push(c);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const tubes: Tube[] = [];
  for (let t = 0; t < K; t++) tubes.push(pool.slice(t * CAP, t * CAP + CAP));
  tubes.push([], []); // two empty tubes
  return tubes;
}

const topColor = (t: Tube) => (t.length ? t[t.length - 1] : -1);
function topRun(t: Tube) {
  if (!t.length) return 0;
  const c = topColor(t);
  let n = 0;
  for (let i = t.length - 1; i >= 0 && t[i] === c; i--) n++;
  return n;
}
const canPour = (src: Tube, dst: Tube) =>
  src.length > 0 && dst.length < CAP && (dst.length === 0 || topColor(dst) === topColor(src));
const solved = (tubes: Tube[]) =>
  tubes.every((t) => t.length === 0 || (t.length === CAP && t.every((c) => c === t[0])));

export default function WaterSort({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Tap a tube, tap another, then say the word!');
  const [seed, setSeed] = useState(9);
  const [tubes, setTubes] = useState<Tube[]>(() => makeTubes(9));
  const [src, setSrc] = useState<number | null>(null);
  const [dst, setDst] = useState<number | null>(null);
  const [words, setWords] = useState(() => pickWords(30));
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);

  const ready = src !== null && dst !== null && canPour(tubes[src], tubes[dst]);
  const word = words[moves % words.length];
  const tubeW = Math.min(64, (area.width * 0.8) / tubes.length - 10);
  const segH = Math.min(42, area.height * 0.5 / CAP);

  const reset = useCallback(() => {
    const ns = (seed * 7 + 17) % 100000;
    setSeed(ns);
    setTubes(makeTubes(ns));
    setSrc(null);
    setDst(null);
    setMoves(0);
    setWords(pickWords(30));
    setWon(false);
    fin.say('Fresh tubes!', 'wave');
  }, [fin, seed]);

  const tap = (i: number) => {
    if (won) return;
    if (src === null) {
      if (tubes[i].length) setSrc(i);
      return;
    }
    if (i === src) {
      setSrc(null);
      setDst(null);
      return;
    }
    setDst(i);
  };

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    if (src === null || dst === null || !canPour(tubes[src], tubes[dst])) return;
    const next = tubes.map((t) => [...t]);
    const move = Math.min(topRun(next[src]), CAP - next[dst].length);
    const c = topColor(next[src]);
    for (let k = 0; k < move; k++) {
      next[src].pop();
      next[dst].push(c);
    }
    setTubes(next);
    setSrc(null);
    setDst(null);
    setMoves((m) => m + 1);
    if (solved(next)) {
      fin.cheer('All sorted — you win!');
      setTimeout(() => setWon(true), 500);
    } else fin.cheer('Pour!');
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${moves} pours`}
      scene={<LinearGradient colors={['#E6F6FF', '#F7F8FC', '#EAFBF4']} style={StyleSheet.absoluteFill} />}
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
            hint={won ? 'Solved!' : src === null ? 'Tap a tube first!' : dst === null ? 'Tap where to pour!' : 'Say it to pour!'}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'center', gap: 20 }}>
        <View style={styles.row}>
          {tubes.map((t, i) => {
            const selected = src === i || dst === i;
            return (
              <Pressable key={i} onPress={() => tap(i)} style={{ alignItems: 'center' }}>
                <View
                  style={[
                    styles.tube,
                    { width: tubeW, height: segH * CAP + 10, borderColor: src === i ? '#1A6FA8' : dst === i ? '#16A34A' : '#CBD5E1' },
                    selected && { transform: [{ translateY: -10 }] },
                  ]}>
                  {Array.from({ length: CAP }, (_, slot) => {
                    const idx = CAP - 1 - slot; // render top slot first
                    const c = t[idx];
                    return (
                      <View
                        key={slot}
                        style={{
                          height: segH,
                          backgroundColor: c === undefined ? 'transparent' : COLORS[c],
                          borderTopLeftRadius: slot === 0 ? 6 : 0,
                          borderTopRightRadius: slot === 0 ? 6 : 0,
                        }}
                      />
                    );
                  })}
                </View>
              </Pressable>
            );
          })}
        </View>
        {won ? (
          <Animated.View entering={ZoomIn.springify()}>
            <T size={22} weight="fun" color="#16A34A">
              All sorted! 🎉
            </T>
          </Animated.View>
        ) : (
          <T size={16} weight="bold" color="#5A6B86">
            {src === null ? 'Tap the tube to pour from' : dst === null ? 'Tap the tube to pour into' : ready ? 'Now say your word!' : "Can't pour there — tap another"}
          </T>
        )}
      </View>
    </GameStage>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 14, alignItems: 'flex-end' },
  tube: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    overflow: 'hidden',
    justifyContent: 'flex-start',
  },
});
