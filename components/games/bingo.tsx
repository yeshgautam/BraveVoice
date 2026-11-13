// Bingo: a 4×4 card of words. Fin calls a word — find it on your card, tap it and say it to stamp
// it. Four stamps in a row (across, down or corner to corner) is BINGO and wins the badge.

import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import {
  type AreaSize,
  GameStage,
  MicButton,
  PermissionNote,
  pick,
  useAreaSize,
  useFinMood,
  useSayWord,
  WordTile,
} from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const N = 4;
const LINES: number[][] = [
  ...[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => r * N + c)),
  ...[0, 1, 2, 3].map((c) => [0, 1, 2, 3].map((r) => r * N + c)),
  [0, 5, 10, 15],
  [3, 6, 9, 12],
];
const GAP = 14;
const STAMPS = ['#E5484D', '#8B5CF6', '#F59E0B', '#14B8A6', '#EC4899', '#3B82F6'];

export default function Bingo({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood("Listen for Fin's word!");
  const [words, setWords] = useState(() => pickWords(N * N));
  const [marked, setMarked] = useState<boolean[]>(Array(N * N).fill(false));
  const [call, setCall] = useState<number | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [line, setLine] = useState<number[] | null>(null);
  const [won, setWon] = useState(false);

  const nextCall = useCallback((m: boolean[]) => {
    const open = m.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
    const i = pick(open);
    setCall(i);
    return i;
  }, []);

  useEffect(() => {
    if (call === null && !won) {
      const i = nextCall(marked);
      fin.say(`Find… ${words[i]}!`, 'talking');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [call, won]);

  const reset = () => {
    const w = pickWords(N * N);
    setWords(w);
    setMarked(Array(N * N).fill(false));
    setSel(null);
    setLine(null);
    setWon(false);
    setCall(null);
  };

  const tap = (i: number) => {
    if (i === call) setSel(i);
    else fin.say(`Look for "${words[call!]}"!`, 'lookAt');
  };

  const onResult = (said: boolean) => {
    if (sel === null) return;
    if (!said) return fin.retry();
    const m = marked.map((x, i) => x || i === sel);
    setMarked(m);
    setSel(null);
    const done = LINES.find((l) => l.every((i) => m[i]));
    if (done) {
      setLine(done);
      setCall(-1);
      fin.cheer('BINGO!');
      setTimeout(() => setWon(true), 1100);
      return;
    }
    fin.cheer();
    setTimeout(() => {
      const i = nextCall(m);
      fin.say(`Next… ${words[i]}!`, 'talking');
    }, 1300);
  };

  // The BINGO letters (0.36 of a tile, at least 64) + the 4 × 4 card, filling the play rect.
  const size = Math.floor(Math.min((area.width - GAP * (N - 1)) / N, (area.height - 16 - GAP * (N - 1)) / (N + 0.36)));
  const letter = Math.max(64, Math.round(size * 0.36));
  const stamps = marked.filter(Boolean).length;

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${stamps} stamped`}
      scene={<PartyScene area={area} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={sel !== null ? words[sel] : null}
            enabled
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={call !== null && call >= 0 ? `Find "${words[call]}"!` : ' '}
          />
        )
      }>
      <View style={{ alignItems: 'center', gap: 16 }}>
        <View style={styles.title}>
          {'BINGO'.split('').map((l, i) => (
            <View
              key={i}
              style={[
                styles.letter,
                { width: letter, height: letter, borderRadius: letter * 0.3, backgroundColor: STAMPS[i] },
              ]}>
              <T size={letter * 0.56} weight="fun" color="#FFFFFF">
                {l}
              </T>
            </View>
          ))}
        </View>
        <View style={[styles.grid, { width: size * N + GAP * (N - 1) }]}>
          {words.map((w, i) => (
            <WordTile
              key={i}
              word={w}
              size={size}
              selected={sel === i}
              done={marked[i]}
              color={line?.includes(i) ? '#16A34A' : '#1A6FA8'}
              onPress={!marked[i] && !voice.listening && call !== null && call >= 0 ? () => tap(i) : undefined}>
              {marked[i] ? (
                <View style={{ alignItems: 'center' }}>
                  <Animated.View
                    entering={ZoomIn.springify().damping(9)}
                    style={[
                      styles.stamp,
                      { width: size * 0.62, height: size * 0.62, borderRadius: size * 0.31 },
                      { backgroundColor: line?.includes(i) ? '#16A34A' : STAMPS[i % STAMPS.length] },
                    ]}>
                    <T size={size * 0.28} weight="fun" color="#FFFFFF">
                      ★
                    </T>
                  </Animated.View>
                  <T size={Math.min(30, size / 6)} weight="title" color="#6E6B88">
                    {w}
                  </T>
                </View>
              ) : (
                <T size={Math.min(52, size / 4.6)} weight="title" color="#1A6FA8">
                  {w}
                </T>
              )}
            </WordTile>
          ))}
        </View>
      </View>
    </GameStage>
  );
}

/** A party room filling the whole screen: bunting along the top, confetti, and a stage floor. */
function PartyScene({ area }: { area: AreaSize }) {
  const W = area.fullWidth;
  const H = area.fullHeight;
  const flags = Math.ceil(W / 70);
  const sag = 34;
  const ropeY = (x: number) => 18 + sag * Math.sin((Math.PI * x) / W);
  const confetti = Array.from({ length: 30 }, (_, i) => ({
    x: ((i * 433) % 1000) / 1000,
    y: 0.18 + (((i * 271) % 1000) / 1000) * 0.7,
  }));
  return (
    <>
      <LinearGradient colors={['#FFF7D6', '#FFE8EF', '#E6F0FF']} style={StyleSheet.absoluteFill} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        {confetti.map((c, i) =>
          i % 2 ? (
            <Circle key={i} cx={c.x * W} cy={c.y * H} r={6} fill={STAMPS[i % STAMPS.length]} fillOpacity={0.35} />
          ) : (
            <Rect
              key={i}
              x={c.x * W}
              y={c.y * H}
              width={12}
              height={6}
              rx={2}
              fill={STAMPS[i % STAMPS.length]}
              fillOpacity={0.35}
              transform={`rotate(${(i * 37) % 90} ${c.x * W} ${c.y * H})`}
            />
          )
        )}
        <Path d={`M0 18 Q${W / 2} ${18 + sag * 2} ${W} 18`} stroke="#94A3B8" strokeWidth={2} fill="none" />
        {Array.from({ length: flags }, (_, i) => {
          const x = i * 70 + 10;
          const y = ropeY(x + 20);
          return (
            <Polygon
              key={i}
              points={`${x},${y} ${x + 44},${y} ${x + 22},${y + 40}`}
              fill={STAMPS[i % STAMPS.length]}
              fillOpacity={0.85}
            />
          );
        })}
        <Path d={`M0 ${H * 0.9} Q${W / 2} ${H * 0.86} ${W} ${H * 0.9} V${H} H0 Z`} fill="#FBD38D" fillOpacity={0.55} />
      </Svg>
    </>
  );
}

const styles = StyleSheet.create({
  title: { flexDirection: 'row', gap: 10 },
  letter: { alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  stamp: { alignItems: 'center', justifyContent: 'center', opacity: 0.9 },
});
