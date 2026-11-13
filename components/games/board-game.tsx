// Board Game: a winding 30-space trail through the snow. Spin the spinner (1–3), then say the word
// on the space you land on to hop there. Fin races too (he moves on his own, gently). First to the
// igloo at space 30 wins the badge.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { Bouncy } from '@/components/app/glass';
import { T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const SPACES = 30;
const VB_W = 1000;
const SPACE_COLORS = ['#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#A855F7', '#EC4899'];

type Pt = [number, number];

/**
 * Space centers in viewBox units: three snaking rows of ten. The viewBox is always 1000 wide; its
 * height follows the play rect's shape so the trail fills it in landscape and portrait alike.
 */
function makePoints(vbH: number): Pt[] {
  const bottom = vbH - 100;
  const gap = (vbH - 250) / 2;
  return Array.from({ length: SPACES + 1 }, (_, i) => {
    if (i === 0) return [60, bottom] as Pt;
    const k = i - 1;
    const row = Math.floor(k / 10);
    const col = k % 10;
    const x = 110 + (row % 2 === 0 ? col : 9 - col) * 86;
    const y = bottom - row * gap + Math.sin(col * 0.9) * 18;
    return [x, y] as Pt;
  });
}

function trailPath(points: Pt[]) {
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [px, py] = points[i - 1];
    const [x, y] = points[i];
    if (Math.abs(py - y) > 100) {
      const side = x > 500 ? 1 : -1;
      d += ` C${px + side * 110} ${py} ${x + side * 110} ${y} ${x} ${y}`;
    } else d += ` Q${(px + x) / 2} ${(py + y) / 2 - 14} ${x} ${y}`;
  }
  return d;
}

export default function BoardGame({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Tap Spin to start your trip to the igloo!');
  const [words, setWords] = useState(() => pickWords(SPACES + 1));
  const [kid, setKid] = useState(0);
  const [finPos, setFinPos] = useState(0);
  const [target, setTarget] = useState<number | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [finTurn, setFinTurn] = useState(false);
  const [won, setWon] = useState(false);
  const [lastSpin, setLastSpin] = useState<number | null>(null);
  const spin = useSharedValue(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  const vbH = Math.round(Math.min(1300, Math.max(640, (VB_W * area.height) / area.width)));
  const scale = Math.min(area.width / VB_W, area.height / vbH);
  const w = VB_W * scale;
  const h = vbH * scale;
  const points = useMemo(() => makePoints(vbH), [vbH]);
  const path = useMemo(() => trailPath(points), [points]);

  const reset = useCallback(() => {
    setWords(pickWords(SPACES + 1));
    setKid(0);
    setFinPos(0);
    setTarget(null);
    setFinTurn(false);
    setWon(false);
    setLastSpin(null);
    fin.say('New race to the igloo! Tap Spin.', 'wave');
  }, [fin]);

  const doSpin = () => {
    if (spinning || target !== null || finTurn) return;
    const n = 1 + Math.floor(Math.random() * 3);
    setSpinning(true);
    // Spinner has 3 slices of 120°; land slice n under the pointer.
    const base = Math.ceil(spin.value / 360) * 360 + 360 * 3;
    spin.value = withTiming(base - (n - 1) * 120, { duration: 1400, easing: Easing.out(Easing.cubic) });
    later(() => {
      setSpinning(false);
      setLastSpin(n);
      const t = Math.min(SPACES, kid + n);
      setTarget(t);
      fin.say(`${n}! Say the word on space ${t}.`, 'talking');
    }, 1450);
  };

  const finMoves = (kidNow: number) => {
    setFinTurn(true);
    fin.think('My turn… spin!');
    later(() => {
      const n = 1 + Math.floor(Math.random() * 2);
      // Fin is a gentle racer: he never reaches the igloo before you.
      setFinPos((p) => Math.min(SPACES - 1, Math.max(p, Math.min(p + n, kidNow + 2))));
      fin.say(`I moved ${n}! Your turn — tap Spin.`, 'encourage');
      later(() => setFinTurn(false), 600);
    }, 1300);
  };

  const onResult = (said: boolean) => {
    if (target === null) return;
    if (!said) return fin.retry();
    const t = target;
    setKid(t);
    setTarget(null);
    if (t >= SPACES) {
      fin.cheer('You made it to the igloo!');
      later(() => setWon(true), 1400);
      return;
    }
    fin.cheer();
    later(() => finMoves(t), 1200);
  };

  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  const ready = target === null && !spinning && !finTurn && !won;

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${kid} / ${SPACES}`}
      scene={<SnowWorld width={area.fullWidth} height={area.fullHeight} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : target === null ? (
          <View style={styles.spinBox}>
            <View style={styles.spinner}>
              <Animated.View style={[StyleSheet.absoluteFill, spinStyle]}>
                <Svg width={150} height={150} viewBox="-75 -75 150 150">
                  {[0, 1, 2].map((i) => {
                    const a0 = ((i * 120 - 60 - 90) * Math.PI) / 180;
                    const a1 = ((i * 120 + 60 - 90) * Math.PI) / 180;
                    const r = 70;
                    const mid = ((i * 120 - 90) * Math.PI) / 180;
                    return (
                      <G key={i}>
                        <Path
                          d={`M0 0 L${r * Math.cos(a0)} ${r * Math.sin(a0)} A${r} ${r} 0 0 1 ${r * Math.cos(a1)} ${r * Math.sin(a1)} Z`}
                          fill={['#22C55E', '#3B82F6', '#F59E0B'][i]}
                          stroke="#FFFFFF"
                          strokeWidth={4}
                        />
                        <SvgText
                          x={44 * Math.cos(mid)}
                          y={44 * Math.sin(mid) + 12}
                          fontSize={34}
                          fontFamily="LuckiestGuy_400Regular"
                          fill="#FFFFFF"
                          textAnchor="middle">
                          {i + 1}
                        </SvgText>
                      </G>
                    );
                  })}
                  <Circle r={14} fill="#FFFFFF" />
                </Svg>
              </Animated.View>
              <View style={styles.pointer} />
            </View>
            <Bouncy waitForFlip={false} onPress={doSpin} disabled={!ready} accessibilityLabel="Spin">
              <View style={[styles.spinBtn, !ready && { opacity: 0.45 }]}>
                <T size={26} weight="title" color="#FFFFFF">
                  {spinning ? 'Spinning…' : finTurn ? "Fin's turn" : 'Spin!'}
                </T>
              </View>
            </Bouncy>
            {lastSpin && !spinning ? (
              <T size={15} weight="bold" color="#6E6B88">
                Last spin: {lastSpin}
              </T>
            ) : null}
          </View>
        ) : (
          <MicButton word={words[target]} enabled say={voice.say} listening={voice.listening} onResult={onResult} />
        )
      }>
      <View style={{ width: w, height: h }}>
        <Svg width={w} height={h} viewBox={`0 0 ${VB_W} ${vbH}`}>
          {/* trail */}
          <Path d={path} stroke="#93C5FD" strokeWidth={80} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Path d={path} stroke="#FFFFFF" strokeWidth={62} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {/* igloo goal */}
          <G transform={`translate(${points[SPACES][0]} ${points[SPACES][1] - 6}) scale(1.2)`}>
            <Path d="M-60 26 A60 60 0 0 1 60 26 Z" fill="#FFFFFF" stroke="#93C5FD" strokeWidth={5} />
            <Path d="M-50 4 H50 M-58 18 H58 M-30 -20 H30" stroke="#BFDBFE" strokeWidth={4} />
            <Path d="M-16 26 V8 A16 16 0 0 1 16 8 V26 Z" fill="#1E3A8A" />
          </G>
          {points.slice(1, SPACES).map(([x, y], i) => {
            const n = i + 1;
            const on = n === target;
            return (
              <G key={n}>
                <Circle cx={x} cy={y + 5} r={35} fill="#000000" opacity={0.12} />
                <Circle
                  cx={x}
                  cy={y}
                  r={on ? 40 : 35}
                  fill={SPACE_COLORS[n % SPACE_COLORS.length]}
                  stroke={on ? '#E8724A' : '#FFFFFF'}
                  strokeWidth={on ? 8 : 5}
                />
                <SvgText
                  x={x}
                  y={y + 12}
                  fontSize={34}
                  fontFamily="LuckiestGuy_400Regular"
                  fill="#FFFFFF"
                  textAnchor="middle">
                  {n}
                </SvgText>
              </G>
            );
          })}
          <SvgText
            x={points[0][0]}
            y={points[0][1] + 64}
            fontSize={30}
            fontFamily="Fredoka_700Bold"
            fill="#1A6FA8"
            textAnchor="middle">
            START
          </SvgText>
        </Svg>
        <Token points={points} pos={finPos} scale={scale} dx={-18}>
          <Character kind="fin" size={84 * Math.max(0.7, scale)} still action="idle" outfit={game.outfit} />
        </Token>
        <Token points={points} pos={kid} scale={scale} dx={18}>
          <View style={[styles.kid, { transform: [{ scale: Math.max(0.7, scale) }] }]}>
            <T size={28} weight="fun" color="#FFFFFF">
              ★
            </T>
          </View>
        </Token>
      </View>
    </GameStage>
  );
}

/** A piece on the board that hops space by space when `pos` changes. */
function Token({
  points,
  pos,
  scale,
  dx,
  children,
}: {
  points: Pt[];
  pos: number;
  scale: number;
  dx: number;
  children: React.ReactNode;
}) {
  const prev = useRef(pos);
  const x = useSharedValue(points[pos][0] * scale);
  const y = useSharedValue(points[pos][1] * scale);
  useEffect(() => {
    const from = prev.current;
    prev.current = pos;
    if (pos === from) {
      x.value = points[pos][0] * scale;
      y.value = points[pos][1] * scale;
      return;
    }
    const step = pos > from ? 1 : -1;
    const path: number[] = [];
    for (let i = from + step; step > 0 ? i <= pos : i >= pos; i += step) path.push(i);
    const xs = path.map((i) => withTiming(points[i][0] * scale, { duration: 260 }));
    const ys = path.flatMap((i) => [
      withTiming(points[i][1] * scale - 40 * scale, { duration: 130, easing: Easing.out(Easing.quad) }),
      withSpring(points[i][1] * scale, { damping: 9, stiffness: 260 }),
    ]);
    x.value = withSequence(...(xs as [number, ...number[]]));
    y.value = withSequence(...(ys as [number, ...number[]]));
  }, [points, pos, scale, x, y]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value + dx * scale - 42 }, { translateY: y.value - 70 }],
  }));
  return <Animated.View style={[styles.token, style]}>{children}</Animated.View>;
}

/** The snowy world behind the trail: sky, far mountains, rolling snow, pines and falling snow. */
function SnowWorld({ width, height }: { width: number; height: number }) {
  const horizon = height * 0.42;
  const trees: [number, number, number][] = [
    [0.03, 0.5, 1],
    [0.075, 0.47, 0.75],
    [0.93, 0.46, 1.1],
    [0.975, 0.5, 0.8],
    [0.97, 0.94, 1.3],
  ];
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id="snowSky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#B9E2FF" />
          <Stop offset="0.6" stopColor="#E3F4FF" />
          <Stop offset="1" stopColor="#F7FCFF" />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#snowSky)" />
      {/* far mountains */}
      <Path
        d={`M0 ${horizon} L${width * 0.14} ${horizon - 150} L${width * 0.27} ${horizon - 40} L${width * 0.42} ${horizon - 190} L${width * 0.58} ${horizon - 30} L${width * 0.74} ${horizon - 170} L${width * 0.88} ${horizon - 50} L${width} ${horizon - 120} V${height} H0 Z`}
        fill="#C7DDF5"
      />
      {/* rolling snow */}
      <Path
        d={`M0 ${horizon + 40} Q${width * 0.25} ${horizon - 20} ${width * 0.5} ${horizon + 30} T${width} ${horizon + 10} V${height} H0 Z`}
        fill="#F1F8FF"
      />
      <Path
        d={`M0 ${height * 0.78} Q${width * 0.3} ${height * 0.7} ${width * 0.6} ${height * 0.77} T${width} ${height * 0.74} V${height} H0 Z`}
        fill="#FFFFFF"
      />
      {trees.map(([fx, fy, k], i) => {
        const x = fx * width;
        const y = fy * height;
        return (
          <G key={i} transform={`translate(${x} ${y}) scale(${k * 1.4})`}>
            <Path d="M0 -46 L-26 0 L26 0 Z" fill="#16A34A" />
            <Path d="M0 -70 L-20 -30 L20 -30 Z" fill="#22C55E" />
            <Path d="M0 -70 L-8 -55 L8 -55 Z" fill="#FFFFFF" />
            <Rect x={-5} y={0} width={10} height={12} fill="#92400E" />
          </G>
        );
      })}
      {Array.from({ length: 40 }, (_, i) => (
        <Circle
          key={`f${i}`}
          cx={((i * 137) % 100) * 0.01 * width}
          cy={((i * 61) % 100) * 0.01 * height * 0.8}
          r={3 + (i % 3) * 1.5}
          fill="#FFFFFF"
          opacity={0.8}
        />
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  token: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 84,
    height: 84,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  kid: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#E8724A',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  spinBox: { alignItems: 'center', gap: 10 },
  spinner: { width: 150, height: 150 },
  pointer: {
    position: 'absolute',
    top: -8,
    left: 63,
    width: 0,
    height: 0,
    borderLeftWidth: 12,
    borderRightWidth: 12,
    borderTopWidth: 22,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#1F2433',
  },
  spinBtn: {
    minWidth: 180,
    minHeight: 68,
    borderRadius: 34,
    backgroundColor: '#1A6FA8',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    borderBottomWidth: 6,
    borderBottomColor: '#155C8C',
  },
});
