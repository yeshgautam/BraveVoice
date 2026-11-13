// Word Sort: a bee carries a word. Say the word, then tap the hive for its word family (-at, -ig,
// -op). The bee loops through the air into that hive. Sort all 9 words to win the badge.

import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { Bouncy } from '@/components/app/glass';
import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { shuffle } from '@/lib/game-words';

const FAMILIES = [
  { end: 'at', color: '#F59E0B', words: ['cat', 'bat', 'hat', 'mat', 'rat'] },
  { end: 'ig', color: '#EC4899', words: ['pig', 'dig', 'wig', 'big', 'fig'] },
  { end: 'op', color: '#8B5CF6', words: ['mop', 'hop', 'top', 'pop', 'stop'] },
];
const PER = 3;

type Item = { word: string; family: number };

function deal(): Item[] {
  return shuffle(
    FAMILIES.flatMap((f, i) =>
      shuffle(f.words)
        .slice(0, PER)
        .map((word) => ({ word, family: i }))
    )
  );
}

export default function WordSort({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the bee’s word, then pick its hive!');
  const [items, setItems] = useState<Item[]>(deal);
  const [index, setIndex] = useState(0);
  const [said, setSaid] = useState(false);
  const [counts, setCounts] = useState([0, 0, 0]);
  const [flying, setFlying] = useState<number | null>(null);
  const [wobble, setWobble] = useState<number | null>(null);
  const [won, setWon] = useState(false);

  const total = items.length;
  const current = items[index];
  const w = area.width;
  const h = area.height;
  const hiveW = Math.min(290, (w - 60) / 3);
  const hiveH = hiveW * 1.05;
  const hiveTop = h - hiveH - 10;
  const beeSize = Math.min(210, h * 0.3);
  const beeX = w / 2;
  const beeY = Math.max(beeSize / 2 + 30, hiveTop * 0.42);
  const hiveCenter = (i: number) => ({ x: (w / 3) * (i + 0.5), y: hiveTop + hiveH * 0.55 });

  const reset = useCallback(() => {
    setItems(deal());
    setIndex(0);
    setSaid(false);
    setCounts([0, 0, 0]);
    setFlying(null);
    setWon(false);
    fin.say('A new swarm of word bees!', 'wave');
  }, [fin]);

  const onResult = (ok: boolean) => {
    if (!ok) return fin.retry();
    setSaid(true);
    fin.say(`Great! Which hive does "${current.word}" belong in?`, 'thinking');
  };

  const pickHive = (i: number) => {
    if (!said || flying !== null || !current) return;
    if (i !== current.family) {
      setWobble(i);
      setTimeout(() => setWobble(null), 500);
      return fin.say(`Listen to the end: "${current.word}"… try another hive!`, 'encourage');
    }
    setFlying(i);
  };

  const landed = () => {
    const fam = flying!;
    setCounts((c) => c.map((n, i) => (i === fam ? n + 1 : n)));
    setFlying(null);
    setSaid(false);
    const next = index + 1;
    if (next >= total) {
      fin.cheer('Every bee is home!');
      setTimeout(() => setWon(true), 900);
    } else {
      fin.cheer(`Buzz! "${current.word}" ends in -${FAMILIES[fam].end}!`);
    }
    setIndex(next);
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${index} / ${total}`}
      scene={
        <>
          <LinearGradient
            colors={['#BDE7FF', '#E9F8FF', '#D7F5C2']}
            locations={[0, 0.55, 1]}
            style={StyleSheet.absoluteFill}
          />
          <Sun left={area.x + w * 0.62} top={area.y + 10} />
          <Grass width={area.fullWidth} height={area.fullHeight - (area.y + hiveTop + hiveH * 0.7)} />
        </>
      }
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={current && !said && flying === null ? current.word : null}
            enabled={!!current && !said && flying === null}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={current ? 'Now tap its hive!' : 'All sorted!'}
          />
        )
      }>
      <View style={{ width: w, height: h }}>
        {FAMILIES.map((f, i) => {
          const c = hiveCenter(i);
          return (
            <View key={f.end} style={{ position: 'absolute', left: c.x - hiveW / 2, top: hiveTop }}>
              <Bouncy
                waitForFlip={false}
                onPress={() => pickHive(i)}
                disabled={!said}
                accessibilityLabel={`${f.end} hive`}>
                <Hive
                  width={hiveW}
                  height={hiveH}
                  label={`-${f.end}`}
                  example={f.words[0]}
                  color={f.color}
                  count={counts[i]}
                  max={PER}
                  glow={said}
                  wobble={wobble === i}
                />
              </Bouncy>
            </View>
          );
        })}
        {current ? (
          <FlyingBee
            key={index}
            word={current.word}
            size={beeSize}
            from={{ x: beeX, y: beeY }}
            to={flying !== null ? hiveCenter(flying) : null}
            onLanded={landed}
            ready={said}
          />
        ) : null}
      </View>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ */

function FlyingBee({
  word,
  size,
  from,
  to,
  onLanded,
  ready,
}: {
  word: string;
  size: number;
  from: { x: number; y: number };
  to: { x: number; y: number } | null;
  onLanded: () => void;
  ready: boolean;
}) {
  const hover = useSharedValue(0);
  const t = useSharedValue(0);
  const tx = useSharedValue(from.x);
  const ty = useSharedValue(from.y);
  const flap = useSharedValue(0);

  useEffect(() => {
    hover.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true);
    flap.value = withRepeat(withTiming(1, { duration: 90 }), -1, true);
  }, [hover, flap]);

  useEffect(() => {
    if (!to) return;
    tx.value = to.x;
    ty.value = to.y;
    t.value = withTiming(1, { duration: 900, easing: Easing.inOut(Easing.cubic) }, (done) => {
      if (done) runOnJS(onLanded)();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to]);

  const style = useAnimatedStyle(() => {
    const p = t.value;
    // Quadratic curve with a loop-the-loop lift in the middle.
    const cx = (from.x + tx.value) / 2 + (tx.value > from.x ? -60 : 60);
    const cy = Math.min(from.y, ty.value) - 160;
    const x = (1 - p) * (1 - p) * from.x + 2 * (1 - p) * p * cx + p * p * tx.value;
    const y = (1 - p) * (1 - p) * from.y + 2 * (1 - p) * p * cy + p * p * ty.value;
    return {
      left: x - size / 2,
      top: y - size / 2 - (1 - p) * 10 * hover.value,
      transform: [{ scale: 1 - 0.65 * p }, { rotate: `${p * 360}deg` }],
      opacity: p > 0.95 ? 0 : 1,
    };
  });
  const wings = useAnimatedStyle(() => ({ transform: [{ scaleY: 0.6 + 0.4 * flap.value }] }));

  return (
    <Animated.View
      entering={ZoomIn.springify().damping(11)}
      style={[styles.bee, { width: size, height: size }, style]}
      pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, wings]}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Ellipse cx={38} cy={28} rx={16} ry={22} fill="#E0F2FE" opacity={0.9} stroke="#93C5FD" strokeWidth={2} />
          <Ellipse cx={62} cy={28} rx={16} ry={22} fill="#E0F2FE" opacity={0.9} stroke="#93C5FD" strokeWidth={2} />
        </Svg>
      </Animated.View>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        <Ellipse cx={50} cy={58} rx={34} ry={26} fill="#FACC15" />
        <Path d="M36 34 C32 50 32 66 36 82 L46 84 C42 66 42 50 46 32 Z" fill="#1F2433" />
        <Path d="M56 32 C60 50 60 66 56 84 L66 82 C70 66 70 50 66 34 Z" fill="#1F2433" />
        <Path d="M84 58 L97 54 L84 64 Z" fill="#1F2433" />
        <Circle cx={22} cy={52} r={14} fill="#FACC15" />
        <Circle cx={18} cy={49} r={3.5} fill="#1F2433" />
        <Circle cx={17} cy={48} r={1.2} fill="#FFFFFF" />
        <Path d="M12 58 Q18 63 24 58" stroke="#1F2433" strokeWidth={2.5} fill="none" strokeLinecap="round" />
        <Path d="M20 40 Q16 28 10 26" stroke="#1F2433" strokeWidth={2.5} fill="none" strokeLinecap="round" />
        <Circle cx={10} cy={26} r={3} fill="#1F2433" />
        <Circle cx={30} cy={60} r={4} fill="#FCA5A5" opacity={0.8} />
      </Svg>
      <View style={[styles.wordTag, ready && styles.wordTagReady]}>
        <T size={Math.max(18, size * 0.2)} weight="fun" color={ready ? '#FFFFFF' : '#92400E'}>
          {word}
        </T>
      </View>
    </Animated.View>
  );
}

function Hive({
  width,
  height,
  label,
  example,
  color,
  count,
  max,
  glow,
  wobble,
}: {
  width: number;
  height: number;
  label: string;
  example: string;
  color: string;
  count: number;
  max: number;
  glow: boolean;
  wobble: boolean;
}) {
  const shake = useSharedValue(0);
  const pop = useSharedValue(1);
  useEffect(() => {
    if (wobble)
      shake.value = withSequence(
        withTiming(-6, { duration: 60 }),
        withTiming(6, { duration: 80 }),
        withTiming(-4, { duration: 80 }),
        withSpring(0, { damping: 5 })
      );
  }, [wobble, shake]);
  useEffect(() => {
    if (count > 0) pop.value = withSequence(withTiming(1.12, { duration: 140 }), withSpring(1, { damping: 6 }));
  }, [count, pop]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${shake.value}deg` }, { scale: pop.value }] }));

  return (
    <Animated.View style={[{ width, height, alignItems: 'center' }, style]}>
      <Svg width={width} height={height} viewBox="0 0 200 210">
        <Rect x={92} y={0} width={16} height={22} rx={4} fill="#7C4A21" />
        <Path
          d="M40 40 H160 L176 74 L184 112 L176 150 L160 184 H40 L24 150 L16 112 L24 74 Z"
          fill="#FBBF24"
          stroke={glow ? color : '#D97706'}
          strokeWidth={glow ? 8 : 4}
        />
        {[56, 94, 132, 166].map((y, i) => (
          <Path
            key={y}
            d={`M${24 - (i === 3 ? -14 : 0)} ${y} H${176 + (i === 3 ? -14 : 0)}`}
            stroke="#D97706"
            strokeWidth={6}
            strokeLinecap="round"
            opacity={0.7}
          />
        ))}
        <Path d="M76 184 a24 24 0 0 1 48 0 Z" fill="#78350F" />
        {Array.from({ length: max }, (_, i) => (
          <G key={i} transform={`translate(${70 + i * 30} 196)`}>
            <Path
              d="M0 -10 l9 5 v10 l-9 5 l-9 -5 v-10 Z"
              fill={i < count ? color : '#FDE68A'}
              stroke="#B45309"
              strokeWidth={2}
            />
          </G>
        ))}
      </Svg>
      <View style={[styles.hiveLabel, { top: height * 0.24, backgroundColor: color }]}>
        <T size={Math.min(34, width / 6)} weight="fun" color="#FFFFFF">
          {label}
        </T>
      </View>
      <T
        size={Math.min(16, width / 12)}
        weight="heavy"
        color="#78350F"
        style={{ position: 'absolute', top: height * 0.56 }}>
        like {example}
      </T>
    </Animated.View>
  );
}

function Sun({ left, top }: { left: number; top: number }) {
  const spin = useSharedValue(0);
  useEffect(() => {
    spin.value = withRepeat(withTiming(360, { duration: 20000, easing: Easing.linear }), -1);
  }, [spin]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left, top }, style]}>
      <Svg width={90} height={90} viewBox="0 0 100 100">
        {Array.from({ length: 12 }, (_, i) => (
          <Rect
            key={i}
            x={47}
            y={4}
            width={6}
            height={16}
            rx={3}
            fill="#FDBA2D"
            transform={`rotate(${i * 30} 50 50)`}
          />
        ))}
        <Circle cx={50} cy={50} r={26} fill="#FDE047" />
      </Svg>
    </Animated.View>
  );
}

/** The meadow along the bottom of the screen; the hives stand on it. */
function Grass({ width, height }: { width: number; height: number }) {
  const h = Math.max(70, height);
  return (
    <Animated.View entering={FadeInDown} style={{ position: 'absolute', bottom: 0, left: 0 }}>
      <Svg width={width} height={h} viewBox={`0 0 ${width} ${h}`}>
        <Path d={`M0 30 Q${width / 4} 0 ${width / 2} 26 T${width} 22 V${h} H0 Z`} fill="#86EFAC" />
        {Array.from({ length: Math.ceil(width / 70) }, (_, i) => (
          <G key={i} transform={`translate(${i * 70 + 20} ${46 + (i % 2) * Math.min(40, h - 70)})`}>
            <Circle r={6} fill={['#F472B6', '#FFFFFF', '#FACC15'][i % 3]} />
            <Circle r={2.5} fill="#F59E0B" />
          </G>
        ))}
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bee: { position: 'absolute', alignItems: 'center', justifyContent: 'flex-end' },
  wordTag: {
    position: 'absolute',
    bottom: -20,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 2,
    borderWidth: 3,
    borderColor: '#F59E0B',
  },
  wordTagReady: { backgroundColor: '#F59E0B', borderColor: '#FFFFFF' },
  hiveLabel: {
    position: 'absolute',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 2,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
});
