// Decorate the Tree: a big pine tree in the snow. Each word you say earns an ornament — tap a
// glowing spot on the tree to hang it. The last word earns the star for the top; then the lights
// switch on and twinkle. A fully decorated tree wins the badge.

import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords, shuffle } from '@/lib/game-words';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// Spots on the tree (viewBox 0 0 400 500). The top one is for the star.
const SPOTS: [number, number][] = [
  [200, 150],
  [160, 220],
  [240, 220],
  [130, 300],
  [200, 290],
  [272, 300],
  [110, 380],
  [190, 372],
  [290, 380],
];
const STAR_SPOT: [number, number] = [200, 52];
const GOAL = 8; // 7 ornaments + the star

type Kind = 'ball' | 'cane' | 'bell' | 'gift' | 'heart';
type Ornament = { kind: Kind; color: string };
const ORNAMENTS: Ornament[] = [
  { kind: 'ball', color: '#E5484D' },
  { kind: 'cane', color: '#FFFFFF' },
  { kind: 'bell', color: '#FACC15' },
  { kind: 'ball', color: '#3B82F6' },
  { kind: 'gift', color: '#A855F7' },
  { kind: 'heart', color: '#EC4899' },
  { kind: 'ball', color: '#F97316' },
  { kind: 'bell', color: '#E5E7EB' },
];
const LIGHTS: [number, number, string][] = [
  [150, 128, '#EF4444'],
  [250, 130, '#22C55E'],
  [118, 200, '#3B82F6'],
  [282, 204, '#FACC15'],
  [96, 272, '#EC4899'],
  [304, 272, '#22C55E'],
  [80, 352, '#FACC15'],
  [320, 352, '#EF4444'],
  [146, 260, '#22C55E'],
  [250, 260, '#3B82F6'],
  [150, 340, '#EF4444'],
  [244, 342, '#EC4899'],
];

function OrnamentArt({ o, x, y }: { o: Ornament; x: number; y: number }) {
  switch (o.kind) {
    case 'ball':
      return (
        <G>
          <Rect x={x - 6} y={y - 26} width={12} height={8} rx={2} fill="#CBD5E1" />
          <Circle cx={x} cy={y} r={20} fill={o.color} />
          <Path
            d={`M${x - 20} ${y} Q${x} ${y + 10} ${x + 20} ${y}`}
            stroke="#FFFFFF"
            strokeWidth={3}
            fill="none"
            opacity={0.7}
          />
          <Circle cx={x - 7} cy={y - 8} r={5} fill="#FFFFFF" opacity={0.7} />
        </G>
      );
    case 'cane':
      return (
        <G>
          <Path
            d={`M${x + 6} ${y + 26} L${x + 6} ${y - 10} A10 10 0 0 0 ${x - 14} ${y - 10}`}
            stroke="#E5484D"
            strokeWidth={10}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d={`M${x + 6} ${y + 26} L${x + 6} ${y - 10} A10 10 0 0 0 ${x - 14} ${y - 10}`}
            stroke="#FFFFFF"
            strokeWidth={10}
            strokeDasharray="6 8"
            strokeLinecap="butt"
            fill="none"
          />
        </G>
      );
    case 'bell':
      return (
        <G>
          <Path
            d={`M${x - 18} ${y + 14} C${x - 18} ${y - 4} ${x - 14} ${y - 22} ${x} ${y - 22} C${x + 14} ${y - 22} ${x + 18} ${y - 4} ${x + 18} ${y + 14} Z`}
            fill={o.color}
          />
          <Rect x={x - 22} y={y + 12} width={44} height={6} rx={3} fill={o.color} />
          <Circle cx={x} cy={y + 20} r={5} fill="#B45309" />
          <Path
            d={`M${x - 6} ${y - 30} Q${x} ${y - 20} ${x + 6} ${y - 30}`}
            stroke="#E5484D"
            strokeWidth={5}
            fill="none"
          />
        </G>
      );
    case 'gift':
      return (
        <G>
          <Rect x={x - 18} y={y - 14} width={36} height={32} rx={4} fill={o.color} />
          <Rect x={x - 4} y={y - 14} width={8} height={32} fill="#FDE68A" />
          <Rect x={x - 18} y={y - 2} width={36} height={8} fill="#FDE68A" />
          <Path
            d={`M${x} ${y - 14} C${x - 12} ${y - 30} ${x - 20} ${y - 18} ${x} ${y - 14} C${x + 20} ${y - 18} ${x + 12} ${y - 30} ${x} ${y - 14} Z`}
            fill="#FDE68A"
          />
        </G>
      );
    case 'heart':
      return (
        <Path
          d={`M${x} ${y + 18} C${x - 26} ${y + 2} ${x - 18} ${y - 22} ${x} ${y - 8} C${x + 18} ${y - 22} ${x + 26} ${y + 2} ${x} ${y + 18} Z`}
          fill={o.color}
        />
      );
  }
}

function StarArt({ x, y, r = 34 }: { x: number; y: number; r?: number }) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const rr = i % 2 ? r * 0.45 : r;
    const a = (Math.PI * 2 * i) / 10 - Math.PI / 2;
    return `${x + rr * Math.cos(a)},${y + rr * Math.sin(a)}`;
  });
  return (
    <G>
      <Path d={`M${pts.join(' L')} Z`} fill="#FACC15" stroke="#EAB308" strokeWidth={3} strokeLinejoin="round" />
      <Circle cx={x - 8} cy={y - 8} r={5} fill="#FFFFFF" opacity={0.7} />
    </G>
  );
}

export default function DecorateTheTree({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the word to earn an ornament!');
  const [words, setWords] = useState(() => pickWords(GOAL));
  const [ornaments, setOrnaments] = useState(() => shuffle(ORNAMENTS).slice(0, GOAL - 1));
  const [earned, setEarned] = useState(0);
  const [placed, setPlaced] = useState<{ spot: number; o: Ornament }[]>([]);
  const [star, setStar] = useState(false);
  const [lit, setLit] = useState(false);
  const [won, setWon] = useState(false);

  const placedCount = placed.length + (star ? 1 : 0);
  const waiting = earned > placedCount;
  const nextIsStar = placedCount === GOAL - 1;
  const done = placedCount >= GOAL;

  const reset = useCallback(() => {
    setWords(pickWords(GOAL));
    setOrnaments(shuffle(ORNAMENTS).slice(0, GOAL - 1));
    setEarned(0);
    setPlaced([]);
    setStar(false);
    setLit(false);
    setWon(false);
    fin.say("Let's decorate another tree!", 'wave');
  }, [fin]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    setEarned((e) => e + 1);
    fin.cheer(nextIsStar ? 'The star! Tap the top of the tree!' : 'You earned an ornament! Tap a glowing spot.');
  };

  const place = (spot: number) => {
    if (!waiting || nextIsStar) return;
    setPlaced((p) => [...p, { spot, o: ornaments[p.length] }]);
    fin.cheer(placedCount + 1 === GOAL - 1 ? 'One more word for the star!' : 'So pretty! Say the next word.');
  };

  const placeStar = () => {
    if (!waiting || !nextIsStar) return;
    setStar(true);
    setLit(true);
    fin.cheer('Lights on! What a beautiful tree!');
    setTimeout(() => setWon(true), 2200);
  };

  // The tree (viewBox 400×500) stands at the bottom of the play rect, as big as it fits.
  const h = Math.min(area.height - 10, (area.width - 20) * 1.25, 1000);
  const w = h * 0.8;
  const k = w / 400;
  const treeTop = area.height - h;
  const spotSize = Math.max(68, 50 * k);
  const starSize = Math.max(80, 62 * k);
  // The snowy ground starts at the tree's snow mound (viewBox y 452), in screen points.
  const groundY = area.y + treeTop + h * (452 / 500);
  const used = new Set(placed.map((p) => p.spot));

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${placedCount} / ${GOAL}`}
      scene={<WinterNight lit={lit} width={area.fullWidth} height={area.fullHeight} groundY={groundY} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={!done && !waiting ? words[earned] : null}
            enabled={!done && !waiting}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={done ? 'Merry and bright!' : nextIsStar ? 'Tap the top for the star!' : 'Tap a glowing spot!'}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height }}>
        <View style={{ position: 'absolute', left: (area.width - w) / 2, top: treeTop, width: w, height: h }}>
          <Svg width={w} height={h} viewBox="0 0 400 500" style={StyleSheet.absoluteFill}>
            <Ellipse cx={200} cy={478} rx={200} ry={34} fill="#FFFFFF" />
            <Rect x={176} y={420} width={48} height={52} rx={6} fill="#92400E" />
            <Path
              d="M200 60 L300 170 L262 170 L340 270 L296 270 L370 400 L30 400 L104 270 L60 270 L138 170 L100 170 Z"
              fill="#15803D"
            />
            <Path d="M200 60 L300 170 L262 170 L340 270 L296 270 L370 400 L250 400 Z" fill="#166534" opacity={0.6} />
            <Path
              d="M100 170 Q200 200 300 170 M60 270 Q200 300 340 270 M30 400 Q200 430 370 400"
              stroke="#14532D"
              strokeWidth={6}
              fill="none"
              opacity={0.4}
            />
            {/* light string */}
            <Path
              d="M150 128 Q200 150 250 130 M118 200 Q200 240 282 204 M96 272 Q200 312 304 272 M80 352 Q200 392 320 352"
              stroke="#334155"
              strokeWidth={2.5}
              fill="none"
            />
            {LIGHTS.map(([x, y, c], i) => (
              <Bulb key={i} x={x} y={y} color={c} lit={lit} delay={i * 130} />
            ))}
            {placed.map((p) => (
              <OrnamentArt key={p.spot} o={p.o} x={SPOTS[p.spot][0]} y={SPOTS[p.spot][1]} />
            ))}
            {star ? <StarArt x={STAR_SPOT[0]} y={STAR_SPOT[1]} r={40} /> : null}
          </Svg>
          {/* tap spots */}
          {waiting && !nextIsStar
            ? SPOTS.map(([x, y], i) =>
                used.has(i) ? null : (
                  <Spot
                    key={i}
                    left={x * k - spotSize / 2}
                    top={y * k - spotSize / 2}
                    size={spotSize}
                    onPress={() => place(i)}
                  />
                )
              )
            : null}
          {waiting && nextIsStar ? (
            <Spot
              left={STAR_SPOT[0] * k - starSize / 2}
              top={STAR_SPOT[1] * k - starSize / 2}
              size={starSize}
              onPress={placeStar}
              star
            />
          ) : null}
        </View>
        {waiting && !nextIsStar ? (
          <Animated.View entering={ZoomIn} style={styles.holding}>
            <Svg width={84} height={84} viewBox="170 110 60 70">
              <OrnamentArt o={ornaments[placed.length]} x={200} y={150} />
            </Svg>
            <T size={20} weight="heavy" color="#15803D">
              TAP A SPOT
            </T>
          </Animated.View>
        ) : null}
      </View>
    </GameStage>
  );
}

function Spot({
  left,
  top,
  size = 68,
  onPress,
  star,
}: {
  left: number;
  top: number;
  size?: number;
  onPress: () => void;
  star?: boolean;
}) {
  const p = useSharedValue(0.9);
  useEffect(() => {
    p.value = withRepeat(withSequence(withTiming(1.1, { duration: 450 }), withTiming(0.9, { duration: 450 })), -1);
  }, [p]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: p.value }] }));
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={star ? 'Place the star' : 'Hang the ornament here'}
      style={{ position: 'absolute', left, top, width: size, height: size }}>
      <Animated.View
        style={[
          {
            flex: 1,
            borderRadius: size / 2,
            borderWidth: 4,
            borderStyle: 'dashed',
            borderColor: star ? '#FACC15' : '#FFFFFF',
            backgroundColor: 'rgba(255,255,255,0.25)',
          },
          style,
        ]}
      />
    </Pressable>
  );
}

function Bulb({ x, y, color, lit, delay }: { x: number; y: number; color: string; lit: boolean; delay: number }) {
  const glow = useSharedValue(0);
  useEffect(() => {
    glow.value = lit
      ? withDelay(
          delay,
          withRepeat(withSequence(withTiming(1, { duration: 500 }), withTiming(0.35, { duration: 500 })), -1)
        )
      : withSpring(0);
  }, [lit, delay, glow]);
  const halo = useAnimatedProps(() => ({ opacity: glow.value * 0.55, r: 9 + glow.value * 7 }));
  return (
    <G>
      <AnimatedCircle cx={x} cy={y} fill={color} animatedProps={halo} />
      <Ellipse cx={x} cy={y} rx={5} ry={7} fill={lit ? color : '#94A3B8'} />
    </G>
  );
}

/** Snowy winter sky (night once the lights are on) with snowy ground along the bottom of the screen. */
function WinterNight({
  lit,
  width: W,
  height: H,
  groundY,
}: {
  lit: boolean;
  width: number;
  height: number;
  groundY: number;
}) {
  const g = Math.min(groundY, H - 60);
  return (
    <>
      <LinearGradient colors={lit ? ['#1E1B4B', '#312E81'] : ['#BFDBFE', '#E0F2FE']} style={StyleSheet.absoluteFill} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        {lit ? <Circle cx={W * 0.12} cy={H * 0.18} r={44} fill="#FEF9C3" opacity={0.9} /> : null}
        <Path
          d={`M0 ${g - 10} Q${W * 0.25} ${g - 50} ${W * 0.5} ${g - 14} T${W} ${g - 24} L${W} ${H} L0 ${H} Z`}
          fill={lit ? '#E0E7FF' : '#F8FAFC'}
        />
        <Path
          d={`M0 ${g + 40} Q${W * 0.3} ${g + 10} ${W * 0.6} ${g + 36} T${W} ${g + 30} L${W} ${H} L0 ${H} Z`}
          fill="#FFFFFF"
        />
      </Svg>
      <Snow lit={lit} />
    </>
  );
}

function Snow({ lit }: { lit: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.linear }), -1);
  }, [t]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -60 + t.value * 60 }] }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <Svg width="100%" height="110%">
        {Array.from({ length: 40 }, (_, i) => (
          <Circle
            key={i}
            cx={`${(i * 37) % 100}%`}
            cy={`${(i * 53) % 100}%`}
            r={2 + (i % 3)}
            fill="#FFFFFF"
            opacity={lit ? 0.9 : 0.75}
          />
        ))}
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  holding: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 12,
    alignItems: 'center',
    shadowColor: '#1A1F3A',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
});
