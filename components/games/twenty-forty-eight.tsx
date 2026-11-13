// 2048: slide the number tiles — two that match merge into one (2+2 → 4, 4+4 → 8…). Saying a word
// earns 3 slides, so it goes say → slide, slide, slide → say. Make the 256 tile to win the badge
// (a full 2048 is far too long for a kid's session). A full board never ends in a loss: Fin just
// sets up a fresh one and the best tile carries on.

import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const N = 4;
const GOAL = 256;
const SLIDES_PER_WORD = 3;
const SLIDE_MS = 120;

type Dir = 'left' | 'right' | 'up' | 'down';
type Tile = { id: number; v: number; r: number; c: number; gone?: boolean; pop?: number };

let nextId = 1;

function addRandom(tiles: Tile[]): Tile[] {
  const live = tiles.filter((t) => !t.gone);
  const empty: [number, number][] = [];
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) if (!live.some((t) => t.r === r && t.c === c)) empty.push([r, c]);
  if (!empty.length) return tiles;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  return [...tiles, { id: nextId++, v: Math.random() < 0.9 ? 2 : 4, r, c }];
}

const freshBoard = () => addRandom(addRandom([]));

/** Slides every tile toward `dir`, merging equal neighbours once per move. */
function slide(tiles: Tile[], dir: Dir): { tiles: Tile[]; moved: boolean; best: number } {
  const live = tiles.filter((t) => !t.gone).map((t) => ({ ...t }));
  const out: Tile[] = [];
  let moved = false;
  for (let line = 0; line < N; line++) {
    // Tiles in this row/column, nearest the wall we slide toward first.
    const inLine = live
      .filter((t) => (dir === 'left' || dir === 'right' ? t.r === line : t.c === line))
      .sort((a, b) => {
        const ka = dir === 'left' || dir === 'right' ? a.c : a.r;
        const kb = dir === 'left' || dir === 'right' ? b.c : b.r;
        return dir === 'left' || dir === 'up' ? ka - kb : kb - ka;
      });
    const placed: { tile: Tile; merged: boolean }[] = [];
    for (const t of inLine) {
      const last = placed[placed.length - 1];
      let slot: number;
      if (last && !last.merged && last.tile.v === t.v) {
        last.tile.v *= 2;
        last.tile.pop = (last.tile.pop ?? 0) + 1;
        last.merged = true;
        slot = placed.length - 1;
        t.gone = true; // slides into the merged tile, then disappears
        moved = true;
      } else {
        slot = placed.length;
        placed.push({ tile: t, merged: false });
      }
      const pos = dir === 'left' || dir === 'up' ? slot : N - 1 - slot;
      const [r, c] = dir === 'left' || dir === 'right' ? [line, pos] : [pos, line];
      if (t.r !== r || t.c !== c) moved = true;
      t.r = r;
      t.c = c;
      out.push(t);
    }
  }
  return { tiles: out, moved, best: Math.max(...out.filter((t) => !t.gone).map((t) => t.v)) };
}

function canMove(tiles: Tile[]): boolean {
  const live = tiles.filter((t) => !t.gone);
  if (live.length < N * N) return true;
  const at = (r: number, c: number) => live.find((t) => t.r === r && t.c === c)?.v;
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) if (at(r, c) === at(r, c + 1) || at(r, c) === at(r + 1, c)) return true;
  return false;
}

const TILE_COLORS: Record<number, [string, string]> = {
  2: ['#FFF4D6', '#7A5A2E'],
  4: ['#FFE3A3', '#7A5A2E'],
  8: ['#FDBA74', '#FFFFFF'],
  16: ['#FB923C', '#FFFFFF'],
  32: ['#F87171', '#FFFFFF'],
  64: ['#EF4444', '#FFFFFF'],
  128: ['#A78BFA', '#FFFFFF'],
  256: ['#8B5CF6', '#FFFFFF'],
  512: ['#38BDF8', '#FFFFFF'],
  1024: ['#14B8A6', '#FFFFFF'],
  2048: ['#22C55E', '#FFFFFF'],
};
const colorsFor = (v: number) => TILE_COLORS[v] ?? ['#1F2937', '#FFFFFF'];

export default function TwentyFortyEight({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the word to earn 3 slides!');
  const [tiles, setTiles] = useState<Tile[]>(freshBoard);
  const [slides, setSlides] = useState(0);
  const [best, setBest] = useState(2);
  const [words, setWords] = useState(() => pickWords(60));
  const [wordIx, setWordIx] = useState(0);
  const [won, setWon] = useState(false);
  const [nudge, setNudge] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  // The board is the star: as big a square as the play rect allows.
  const board = Math.min(area.width, area.height) - 8;
  const gap = Math.round(board * 0.03);
  const cell = (board - gap * (N + 1)) / N;
  const word = words[wordIx % words.length];

  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout);
    setTiles(freshBoard());
    setSlides(0);
    setBest(2);
    setWords(pickWords(60));
    setWordIx(0);
    setWon(false);
    fin.say('A brand-new board! Say the word to start.', 'wave');
  }, [fin]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    setSlides((s) => s + SLIDES_PER_WORD);
    setWordIx((i) => i + 1);
    fin.cheer(`${SLIDES_PER_WORD} slides! Swipe the board to match tiles.`);
  };

  // Latest state for the swipe handler (the PanResponder is created once).
  const live = useRef({ tiles, slides, won, best });
  live.current = { tiles, slides, won, best };

  const move = (dir: Dir) => {
    const { tiles: now, slides: left, won: done, best: prevBest } = live.current;
    if (done) return;
    if (left <= 0) {
      setNudge((n) => n + 1);
      return fin.say('Say the word to earn more slides!', 'encourage');
    }
    const res = slide(now, dir);
    if (!res.moved) return fin.say('Nothing moves that way — try another way!', 'thinking');
    setTiles(res.tiles);
    setSlides(left - 1);
    later(() => {
      const settled = addRandom(res.tiles.filter((t) => !t.gone));
      setTiles(settled);
      if (res.best >= GOAL) {
        fin.cheer(`You made ${GOAL}!`);
        later(() => setWon(true), 900);
      } else if (!canMove(settled)) {
        fin.say('The board is full — here comes a fresh one!', 'encourage');
        later(() => setTiles(freshBoard()), 1400);
      }
    }, SLIDE_MS + 20);
    if (res.best > prevBest) {
      setBest(res.best);
      if (res.best >= 16) fin.cheer(`New best tile: ${res.best}!`);
    }
  };
  const moveRef = useRef(move);
  moveRef.current = move;

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 || Math.abs(g.dy) > 10,
        onPanResponderRelease: (_, g) => {
          if (Math.max(Math.abs(g.dx), Math.abs(g.dy)) < 30) return;
          const dir: Dir = Math.abs(g.dx) > Math.abs(g.dy) ? (g.dx > 0 ? 'right' : 'left') : g.dy > 0 ? 'down' : 'up';
          moveRef.current(dir);
        },
      }),
    []
  );

  const shake = useSharedValue(0);
  useEffect(() => {
    if (!nudge) return;
    shake.value = withSequence(
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 50 }),
      withTiming(-6, { duration: 50 }),
      withTiming(0, { duration: 50 })
    );
  }, [nudge, shake]);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${best} / ${GOAL}`}
      scene={<Arcade width={area.fullWidth} height={area.fullHeight} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          // Counter above the mic in landscape; beside it in portrait (the bottom row is short).
          <View
            style={{
              alignItems: 'center',
              gap: 10,
              flexDirection: area.fullWidth > area.fullHeight ? 'column' : 'row',
            }}>
            <SlideCounter slides={slides} />
            <MicButton
              word={slides === 0 ? word : null}
              enabled={slides === 0 && !won}
              say={voice.say}
              listening={voice.listening}
              onResult={onResult}
              hint="Swipe the board!"
            />
          </View>
        )
      }>
      <View style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          {...pan.panHandlers}
          accessibilityLabel="2048 board. Swipe to slide the tiles."
          style={[styles.board, { width: board, height: board, borderRadius: gap * 1.6 }, shakeStyle]}>
          {Array.from({ length: N * N }, (_, i) => (
            <View
              key={i}
              style={[
                styles.cell,
                {
                  width: cell,
                  height: cell,
                  borderRadius: cell * 0.16,
                  left: gap + (i % N) * (cell + gap),
                  top: gap + Math.floor(i / N) * (cell + gap),
                },
              ]}
            />
          ))}
          {tiles.map((t) => (
            <TileView key={t.id} tile={t} cell={cell} gap={gap} />
          ))}
        </Animated.View>
      </View>
    </GameStage>
  );
}

function TileView({ tile, cell, gap }: { tile: Tile; cell: number; gap: number }) {
  const x = useSharedValue(gap + tile.c * (cell + gap));
  const y = useSharedValue(gap + tile.r * (cell + gap));
  const scale = useSharedValue(1);
  useEffect(() => {
    x.value = withTiming(gap + tile.c * (cell + gap), { duration: SLIDE_MS });
    y.value = withTiming(gap + tile.r * (cell + gap), { duration: SLIDE_MS });
  }, [tile.r, tile.c, cell, gap, x, y]);
  useEffect(() => {
    if (!tile.pop) return;
    scale.value = withDelay(
      SLIDE_MS,
      withSequence(withTiming(1.15, { duration: 90 }), withTiming(1, { duration: 130 }))
    );
  }, [tile.pop, scale]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));
  const [bg, fg] = colorsFor(tile.v);
  const digits = String(tile.v).length;
  // Position on the outer view, pop-in on the inner one (an entering animation would override the
  // outer view's transform).
  return (
    <Animated.View style={[styles.tileSlot, { width: cell, height: cell, zIndex: tile.gone ? 0 : 1 }, style]}>
      {/* Colour on a plain inner view: a view with an entering animation keeps its first background. */}
      <Animated.View entering={ZoomIn.delay(60).springify().damping(12)}>
        <View style={[styles.tile, { width: cell, height: cell, borderRadius: cell * 0.16, backgroundColor: bg }]}>
          <T size={cell * (digits <= 2 ? 0.46 : digits === 3 ? 0.38 : 0.3)} weight="fun" color={fg}>
            {tile.v}
          </T>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

function SlideCounter({ slides }: { slides: number }) {
  const bump = useSharedValue(1);
  useEffect(() => {
    bump.value = withSequence(withSpring(1.2, { damping: 6 }), withSpring(1));
  }, [slides, bump]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));
  return (
    <Animated.View style={[styles.counter, style]}>
      <T size={14} weight="heavy" color="#7A5A2E">
        SLIDES
      </T>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {slides > 6 ? (
          <T size={26} weight="fun" color="#F97316">
            {slides}
          </T>
        ) : (
          Array.from({ length: Math.max(SLIDES_PER_WORD, slides) }, (_, i) => (
            <View key={i} style={[styles.pip, { backgroundColor: i < slides ? '#F97316' : '#F3E3C3' }]} />
          ))
        )}
      </View>
    </Animated.View>
  );
}

/** A warm arcade: sunset gradient with soft floating number bubbles. */
function Arcade({ width, height }: { width: number; height: number }) {
  const drift = useSharedValue(0);
  useEffect(() => {
    drift.value = withRepeat(withTiming(1, { duration: 6000 }), -1, true);
  }, [drift]);
  const float = useAnimatedStyle(() => ({ transform: [{ translateY: drift.value * -18 }] }));
  const bubbles = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        x: ((i * 97) % 100) / 100,
        y: ((i * 61 + 13) % 100) / 100,
        r: 18 + ((i * 37) % 40),
        v: [2, 4, 8, 16, 32, 64, 128][i % 7],
      })),
    []
  );
  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient colors={['#FFE7C2', '#FFD1A8', '#FDB8A8']} style={StyleSheet.absoluteFill} />
      <Animated.View style={[StyleSheet.absoluteFill, float]}>
        <Svg width={width} height={height}>
          {bubbles.map((b, i) => (
            <Circle key={i} cx={b.x * width} cy={b.y * height} r={b.r} fill="#FFFFFF" opacity={0.28} />
          ))}
        </Svg>
        {bubbles.map((b, i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: b.x * width - b.r,
              top: b.y * height - b.r,
              width: b.r * 2,
              height: b.r * 2,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <T size={b.r * 0.8} weight="fun" color="rgba(255,255,255,0.65)">
              {b.v}
            </T>
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    backgroundColor: '#C9A27A',
    shadowColor: '#7A4A1E',
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  cell: { position: 'absolute', backgroundColor: 'rgba(255,244,214,0.45)' },
  tileSlot: { position: 'absolute', left: 0, top: 0 },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7A4A1E',
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  counter: {
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  pip: { width: 22, height: 22, borderRadius: 11 },
});
