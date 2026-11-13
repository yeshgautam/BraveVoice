// Find the Penguin: 10 numbered hiding spots (igloos and snowdrifts) on a snowy hill. Three baby
// penguins are hiding. Tap a spot and say its word to search it — the snow puffs away to show a
// penguin or a funny decoy. Find all three penguins to win the badge.

import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { Bouncy } from '@/components/app/glass';
import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { Pic, SmallPic } from '@/components/games/picture-art';
import { GameInfo } from '@/constants/games';
import { pickWords, shuffle } from '@/lib/game-words';

const SPOTS = 10;
const PENGUINS = 3;
const DECOYS: SmallPic[] = ['fish', 'starfish', 'mitten', 'ball', 'snowman', 'crab', 'boot', 'seal'];
const DECOY_LINE: Partial<Record<SmallPic, string>> = {
  fish: 'Just a fish! Not a penguin.',
  starfish: 'A starfish says hi!',
  mitten: 'Someone lost a mitten!',
  ball: 'A beach ball? Brr!',
  snowman: 'A tiny snowman! Keep looking.',
  crab: 'A crab! Pinch pinch!',
  boot: 'Just an old boot!',
  seal: 'A seal! Close, but not a penguin.',
};

type Spot = { word: string; hides: SmallPic; kind: 'igloo' | 'drift'; open: boolean };

function hide(): Spot[] {
  const words = pickWords(SPOTS);
  const decoys = shuffle(DECOYS);
  const contents: SmallPic[] = shuffle([
    ...Array<SmallPic>(PENGUINS).fill('penguin'),
    ...decoys.slice(0, SPOTS - PENGUINS),
  ]);
  return words.map((word, i) => ({ word, hides: contents[i], kind: i % 3 === 1 ? 'igloo' : 'drift', open: false }));
}

export default function FindThePenguin({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Three baby penguins are hiding! Tap a spot and say its word.');
  const [spots, setSpots] = useState<Spot[]>(hide);
  const [sel, setSel] = useState<number | null>(null);
  const [won, setWon] = useState(false);

  const found = spots.filter((s) => s.open && s.hides === 'penguin').length;

  const reset = useCallback(() => {
    setSpots(hide());
    setSel(null);
    setWon(false);
    fin.say('They hid again! Can you find them?', 'wave');
  }, [fin]);

  const onResult = (said: boolean) => {
    if (sel === null) return;
    if (!said) return fin.retry();
    const next = spots.map((s, i) => (i === sel ? { ...s, open: true } : s));
    const spot = next[sel];
    setSpots(next);
    setSel(null);
    if (spot.hides === 'penguin') {
      const n = next.filter((s) => s.open && s.hides === 'penguin').length;
      if (n >= PENGUINS) {
        fin.cheer('You found all three penguins!');
        setTimeout(() => setWon(true), 1100);
      } else fin.cheer(`A penguin! ${PENGUINS - n} more to find!`);
    } else {
      fin.say(DECOY_LINE[spot.hides] ?? 'Not here! Keep looking.', 'surprised');
    }
  };

  const cols = 5;
  const w = area.width;
  const h = area.height;
  const topRow = 90; // the found-penguin slots along the top of the play rect
  const spotW = Math.min(220, (w - 24) / cols - 16, (h - topRow) / 2.7);
  const gridH = 2 * spotW * 1.08 + 16;
  const gridTop = topRow + Math.max(0, (h - topRow - gridH) / 2);

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${found} / ${PENGUINS}`}
      scene={
        <>
          <LinearGradient colors={['#BFE3FF', '#E8F6FF']} style={StyleSheet.absoluteFill} />
          <Backdrop
            w={area.fullWidth}
            h={area.fullHeight}
            sunY={area.y + 40}
            horizon={area.y + gridTop - spotW * 0.3}
          />
          <Snowfall w={area.fullWidth} h={area.fullHeight} />
        </>
      }
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={sel !== null ? spots[sel].word : null}
            enabled={!won}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint="Tap a hiding spot!"
          />
        )
      }>
      <View style={{ width: w, height: h }}>
        <View style={[styles.grid, { paddingTop: topRow }]}>
          {spots.map((s, i) => (
            <SpotView
              key={`${s.word}-${i}`}
              n={i + 1}
              spot={s}
              size={spotW}
              selected={sel === i}
              onPress={!s.open && !voice.listening && !won ? () => setSel(i) : undefined}
            />
          ))}
        </View>
        <View style={styles.found}>
          {Array.from({ length: PENGUINS }, (_, i) => (
            <View key={i} style={[styles.foundSlot, i < found && styles.foundOn]}>
              {i < found ? (
                <Animated.View entering={ZoomIn.springify().damping(9)}>
                  <Pic name="penguin" size={56} />
                </Animated.View>
              ) : (
                <T size={28} weight="fun" color="#94A3B8">
                  ?
                </T>
              )}
            </View>
          ))}
        </View>
      </View>
    </GameStage>
  );
}

function SpotView({
  n,
  spot,
  size,
  selected,
  onPress,
}: {
  n: number;
  spot: Spot;
  size: number;
  selected: boolean;
  onPress?: () => void;
}) {
  const shake = useSharedValue(0);
  const lift = useSharedValue(spot.open ? 1 : 0);
  useEffect(() => {
    if (selected) {
      shake.value = withRepeat(
        withSequence(withTiming(-3, { duration: 90 }), withTiming(3, { duration: 90 })),
        -1,
        true
      );
    } else shake.value = withTiming(0);
  }, [selected, shake]);
  useEffect(() => {
    if (spot.open) {
      shake.value = withTiming(0);
      lift.value = withSequence(
        withTiming(0.15, { duration: 120 }),
        withDelay(60, withTiming(1, { duration: 420, easing: Easing.out(Easing.back(1.6)) }))
      );
    }
  }, [spot.open, lift, shake]);

  const cover = useAnimatedStyle(() => ({
    opacity: 1 - lift.value,
    transform: [
      { rotate: `${shake.value}deg` },
      { translateY: -size * 0.5 * lift.value },
      { scale: 1 + 0.35 * lift.value },
    ],
  }));
  const inside = useAnimatedStyle(() => ({
    opacity: lift.value,
    transform: [{ translateY: size * 0.18 * (1 - lift.value) }, { scale: 0.6 + 0.4 * lift.value }],
  }));
  const isPenguin = spot.hides === 'penguin';

  return (
    <Bouncy waitForFlip={false} onPress={onPress} disabled={!onPress} accessibilityLabel={`Spot ${n}, ${spot.word}`}>
      <View style={{ width: size, height: size * 1.08, alignItems: 'center', justifyContent: 'flex-end' }}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.center, inside]}>
          {spot.open && isPenguin ? <Glow size={size} /> : null}
          <Pic name={spot.hides} size={size * 0.72} />
        </Animated.View>
        <Animated.View style={[{ width: size, height: size * 0.82 }, cover]}>
          <Svg width={size} height={size * 0.82} viewBox="0 0 100 82">
            {spot.kind === 'igloo' ? (
              <>
                <Path
                  d="M6 80 A44 44 0 0 1 94 80 Z"
                  fill="#FFFFFF"
                  stroke={selected ? '#E8724A' : '#A9CBEB'}
                  strokeWidth={selected ? 5 : 3}
                />
                <Path d="M10 60 L90 60 M18 44 L82 44 M30 30 L70 30" stroke="#CFE2F5" strokeWidth={2.5} />
                <Path
                  d="M50 36 L50 44 M34 44 L34 60 M66 44 L66 60 M42 60 L42 80 M58 60 L58 80"
                  stroke="#CFE2F5"
                  strokeWidth={2.5}
                />
                <Path d="M36 80 L36 66 C36 54 64 54 64 66 L64 80 Z" fill="#2B5A88" />
              </>
            ) : (
              <>
                <Path
                  d="M2 80 C4 56 18 46 30 48 C34 30 56 22 68 36 C84 30 98 48 96 80 Z"
                  fill="#FFFFFF"
                  stroke={selected ? '#E8724A' : '#A9CBEB'}
                  strokeWidth={selected ? 5 : 3}
                />
                <Path
                  d="M24 62 C34 56 44 58 50 64 M60 52 C70 48 80 54 84 62"
                  stroke="#D6E7F7"
                  strokeWidth={4}
                  fill="none"
                  strokeLinecap="round"
                />
              </>
            )}
            <Circle cx={18} cy={18} r={13} fill={selected ? '#E8724A' : '#1A6FA8'} />
          </Svg>
          <View style={styles.num}>
            <T size={size * 0.13} weight="fun" color="#FFFFFF">
              {n}
            </T>
          </View>
        </Animated.View>
        <View style={[styles.label, selected && styles.labelSel, spot.open && { opacity: 0.4 }]}>
          <T size={Math.min(28, size / 6.5)} weight="title" color={selected ? '#FFFFFF' : '#1A6FA8'}>
            {spot.word}
          </T>
        </View>
      </View>
    </Bouncy>
  );
}

function Glow({ size }: { size: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [p]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: 0.85 + 0.2 * p.value }, { rotate: `${p.value * 40}deg` }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute' }, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {Array.from({ length: 8 }, (_, i) => {
          const a = (Math.PI * 2 * i) / 8;
          return (
            <Path
              key={i}
              d={`M50 50 L${50 + 48 * Math.cos(a - 0.15)} ${50 + 48 * Math.sin(a - 0.15)} L${50 + 48 * Math.cos(a + 0.15)} ${50 + 48 * Math.sin(a + 0.15)} Z`}
              fill="#FDE047"
              opacity={0.55}
            />
          );
        })}
      </Svg>
    </Animated.View>
  );
}

/**
 * The snowy world filling the whole screen: rolling hills from `horizon` down to a white snowfield
 * along the bottom, a sun and pine trees. Drawn in screen points so it never stretches.
 */
function Backdrop({ w, h, sunY, horizon }: { w: number; h: number; sunY: number; horizon: number }) {
  const k = Math.min(w, h) / 300; // tree scale
  const y1 = horizon;
  const y2 = horizon + (h - horizon) * 0.32;
  const y3 = h - (h - horizon) * 0.18;
  const trees = [0.04, 0.11, 0.2, 0.62, 0.7].map((x, i) => ({ x: x * w, y: y1 - (i % 2) * 10 * k + 6 * k }));
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      <Circle cx={w * 0.5} cy={sunY} r={30 * k} fill="#FDE68A" />
      <Path
        d={`M0 ${y1 + 20 * k} C${w * 0.15} ${y1 - 10 * k} ${w * 0.3} ${y1 + 10 * k} ${w * 0.47} ${y1 - 4 * k} C${w * 0.65} ${y1 - 18 * k} ${w * 0.8} ${y1 + 8 * k} ${w} ${y1 - 4 * k} L${w} ${h} L0 ${h} Z`}
        fill="#DCEEFC"
      />
      {trees.map((t) => (
        <Path key={t.x} d={`M${t.x} ${t.y - 34 * k} l${14 * k} ${34 * k} h${-28 * k} Z`} fill="#22A55B" opacity={0.8} />
      ))}
      <Path
        d={`M0 ${y2 + 10 * k} C${w * 0.2} ${y2 - 20 * k} ${w * 0.4} ${y2} ${w * 0.58} ${y2 - 6 * k} C${w * 0.75} ${y2 - 16 * k} ${w * 0.88} ${y2 + 2 * k} ${w} ${y2 - 4 * k} L${w} ${h} L0 ${h} Z`}
        fill="#EFF7FF"
      />
      <Ellipse cx={w / 2} cy={y3} rx={w * 0.6} ry={18 * k} fill="#FFFFFF" />
      <Rect x={0} y={y3} width={w} height={h - y3} fill="#FFFFFF" />
    </Svg>
  );
}

function Snowfall({ w, h }: { w: number; h: number }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: Math.round(w / 60) }, (_, i) => (
        <Flake key={i} x={(((i * 73) % 100) / 100) * w} h={h} delay={i * 380} r={3 + (i % 3)} />
      ))}
    </View>
  );
}

function Flake({ x, h, delay, r }: { x: number; h: number; delay: number; r: number }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(delay, withRepeat(withTiming(1, { duration: 6000 + r * 600, easing: Easing.linear }), -1));
  }, [y, delay, r]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -10 + (h + 20) * y.value }, { translateX: 8 * Math.sin(y.value * 12) }],
    opacity: 0.85,
  }));
  return (
    <Animated.View
      entering={FadeIn}
      style={[
        {
          position: 'absolute',
          left: x,
          top: 0,
          width: r * 2,
          height: r * 2,
          borderRadius: r,
          backgroundColor: '#FFFFFF',
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  grid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignContent: 'center',
    gap: 16,
  },
  center: { alignItems: 'center', justifyContent: 'center' },
  num: { position: 'absolute', left: '5.5%', top: '10%', width: '25%', alignItems: 'center' },
  label: {
    marginTop: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 3,
    borderWidth: 2,
    borderColor: 'rgba(26,111,168,0.2)',
  },
  labelSel: { backgroundColor: '#E8724A', borderColor: '#E8724A' },
  found: { position: 'absolute', top: 0, right: 0, flexDirection: 'row', gap: 10 },
  foundSlot: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
  },
  foundOn: { borderStyle: 'solid', borderColor: '#22A55B', backgroundColor: '#FFFFFF' },
});
