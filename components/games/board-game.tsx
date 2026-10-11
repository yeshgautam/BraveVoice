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
const VB_H = 700;
const SPACE_COLORS = ['#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#A855F7', '#EC4899'];

/** Space centers in viewBox units: three snaking rows of ten. */
const POINTS: [number, number][] = Array.from({ length: SPACES + 1 }, (_, i) => {
  if (i === 0) return [60, 600];
  const k = i - 1;
  const row = Math.floor(k / 10);
  const col = k % 10;
  const x = 110 + (row % 2 === 0 ? col : 9 - col) * 86;
  const y = 600 - row * 225 + Math.sin(col * 0.9) * 18;
  return [x, y];
});

function trailPath() {
  let d = `M${POINTS[0][0]} ${POINTS[0][1]}`;
  for (let i = 1; i < POINTS.length; i++) {
    const [px, py] = POINTS[i - 1];
    const [x, y] = POINTS[i];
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

  const scale = Math.min(area.width / VB_W, (area.height - 10) / VB_H);
  const w = VB_W * scale;
  const h = VB_H * scale;
  const path = useMemo(trailPath, []);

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
      <View style={[styles.board, { width: w, height: h }]}>
        <Svg width={w} height={h} viewBox={`0 0 ${VB_W} ${VB_H}`}>
          <Defs>
            <LinearGradient id="bgSky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#D8F0FF" />
              <Stop offset="1" stopColor="#F4FBFF" />
            </LinearGradient>
          </Defs>
          <Rect width={VB_W} height={VB_H} rx={40} fill="url(#bgSky)" />
          {/* snowy hills + trees */}
          <Path d="M0 520 Q250 430 500 500 T1000 470 L1000 700 L0 700 Z" fill="#FFFFFF" opacity={0.8} />
          {[
            [40, 150],
            [960, 380],
            [470, 260],
            [930, 140],
            [50, 380],
          ].map(([x, y], i) => (
            <G key={i}>
              <Path d={`M${x} ${y - 46} L${x - 26} ${y} L${x + 26} ${y} Z`} fill="#16A34A" />
              <Path d={`M${x} ${y - 70} L${x - 20} ${y - 30} L${x + 20} ${y - 30} Z`} fill="#22C55E" />
              <Rect x={x - 5} y={y} width={10} height={12} fill="#92400E" />
            </G>
          ))}
          {/* trail */}
          <Path d={path} stroke="#BFDBFE" strokeWidth={66} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Path d={path} stroke="#FFFFFF" strokeWidth={50} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {/* igloo goal */}
          <G transform={`translate(${POINTS[SPACES][0]} ${POINTS[SPACES][1] - 6})`}>
            <Path d="M-60 26 A60 60 0 0 1 60 26 Z" fill="#FFFFFF" stroke="#93C5FD" strokeWidth={5} />
            <Path d="M-50 4 H50 M-58 18 H58 M-30 -20 H30" stroke="#BFDBFE" strokeWidth={4} />
            <Path d="M-16 26 V8 A16 16 0 0 1 16 8 V26 Z" fill="#1E3A8A" />
          </G>
          {POINTS.slice(1, SPACES).map(([x, y], i) => {
            const n = i + 1;
            const on = n === target;
            return (
              <G key={n}>
                <Circle cx={x} cy={y + 4} r={30} fill="#000000" opacity={0.12} />
                <Circle
                  cx={x}
                  cy={y}
                  r={on ? 34 : 29}
                  fill={SPACE_COLORS[n % SPACE_COLORS.length]}
                  stroke={on ? '#E8724A' : '#FFFFFF'}
                  strokeWidth={on ? 7 : 4}
                />
                <SvgText
                  x={x}
                  y={y + 10}
                  fontSize={28}
                  fontFamily="LuckiestGuy_400Regular"
                  fill="#FFFFFF"
                  textAnchor="middle">
                  {n}
                </SvgText>
              </G>
            );
          })}
          <SvgText
            x={POINTS[0][0]}
            y={POINTS[0][1] + 60}
            fontSize={26}
            fontFamily="Fredoka_700Bold"
            fill="#1A6FA8"
            textAnchor="middle">
            START
          </SvgText>
        </Svg>
        <Token pos={finPos} scale={scale} dx={-18}>
          <Character kind="fin" size={84 * Math.max(0.7, scale)} still action="idle" outfit={game.outfit} />
        </Token>
        <Token pos={kid} scale={scale} dx={18}>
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
function Token({ pos, scale, dx, children }: { pos: number; scale: number; dx: number; children: React.ReactNode }) {
  const prev = useRef(pos);
  const x = useSharedValue(POINTS[pos][0] * scale);
  const y = useSharedValue(POINTS[pos][1] * scale);
  useEffect(() => {
    const from = prev.current;
    prev.current = pos;
    if (pos === from) {
      x.value = POINTS[pos][0] * scale;
      y.value = POINTS[pos][1] * scale;
      return;
    }
    const step = pos > from ? 1 : -1;
    const path: number[] = [];
    for (let i = from + step; step > 0 ? i <= pos : i >= pos; i += step) path.push(i);
    const xs = path.map((i) => withTiming(POINTS[i][0] * scale, { duration: 260 }));
    const ys = path.flatMap((i) => [
      withTiming(POINTS[i][1] * scale - 40 * scale, { duration: 130, easing: Easing.out(Easing.quad) }),
      withSpring(POINTS[i][1] * scale, { damping: 9, stiffness: 260 }),
    ]);
    x.value = withSequence(...(xs as [number, ...number[]]));
    y.value = withSequence(...(ys as [number, ...number[]]));
  }, [pos, scale, x, y]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value + dx * scale - 42 }, { translateY: y.value - 70 }],
  }));
  return <Animated.View style={[styles.token, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  board: {
    borderRadius: 34,
    overflow: 'hidden',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    shadowColor: '#1A1F3A',
    shadowOpacity: 0.12,
    shadowRadius: 16,
  },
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
