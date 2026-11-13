// Dunk the Funnyball: a basketball court with a hoop. Each word you say sends a silly-faced
// funnyball arcing up for a SWISH — and every dunk makes the hoop grow bigger. Six dunks win.

import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
  ZoomOut,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const GOAL = 6;
const BALLS = ['#F97316', '#EC4899', '#8B5CF6', '#22C55E', '#3B82F6', '#EAB308'];
type Face = 'grin' | 'wink' | 'tongue' | 'wow';
const FACES: Face[] = ['grin', 'wink', 'tongue', 'wow', 'grin', 'tongue'];

export default function DunkTheFunnyball({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the word to dunk the funnyball!');
  const [words, setWords] = useState(() => pickWords(GOAL));
  const [dunks, setDunks] = useState(0);
  const [flying, setFlying] = useState(false);
  const [swish, setSwish] = useState(0);
  const [won, setWon] = useState(false);

  // The whole play rect is the court; the floor runs along the bottom of the screen.
  const w = area.width;
  const h = area.height;
  const floorY = area.y + h * 0.66;

  const grow = useSharedValue(1);
  const net = useSharedValue(0);
  const t = useSharedValue(0);

  const reset = useCallback(() => {
    setWords(pickWords(GOAL));
    setDunks(0);
    setFlying(false);
    setWon(false);
    grow.value = withSpring(1);
    t.value = 0;
    fin.say('New game — warm up those words!', 'wave');
  }, [fin, grow, t]);

  const landed = () => {
    const n = dunks + 1;
    setDunks(n);
    setFlying(false);
    setSwish((s) => s + 1);
    net.value = withSequence(withTiming(1, { duration: 120 }), withSpring(0, { damping: 4 }));
    grow.value = withSpring(1 + n * 0.11, { damping: 7 });
    t.value = 0;
    if (n >= GOAL) {
      fin.cheer('SLAM DUNK! The hoop is giant!');
      setTimeout(() => setWon(true), 1300);
    } else fin.cheer(n === GOAL - 1 ? 'One more dunk!' : 'SWISH!');
  };

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    setFlying(true);
    t.value = withTiming(1, { duration: 950, easing: Easing.inOut(Easing.quad) }, (done) => {
      if (done) runOnJS(landed)();
    });
  };

  // Ball path: from the bottom-left to the hoop, arcing high.
  const ball = Math.max(90, Math.min(w * 0.15, h * 0.2));
  const start = { x: w * 0.16, y: h * 0.8 };
  const end = { x: w * 0.7, y: h * 0.36 };
  const ballStyle = useAnimatedStyle(() => {
    const p = t.value;
    const x = start.x + (end.x - start.x) * p;
    const y = start.y + (end.y - start.y) * p - h * 0.55 * 4 * p * (1 - p);
    return {
      transform: [
        { translateX: x - ball / 2 },
        { translateY: y - ball / 2 },
        { rotate: `${p * 540}deg` },
        { scale: 1 - 0.45 * p },
      ],
      opacity: p > 0.97 ? 0 : 1,
    };
  });
  const hoopStyle = useAnimatedStyle(() => ({ transform: [{ scale: grow.value }] }));
  const netStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: 1 + net.value * 0.35 }, { scaleX: 1 - net.value * 0.15 }],
  }));

  // Sized so even the fully grown hoop (×1.66) stays clear of the top bar.
  const hoopW = Math.min(w * 0.28, h * 0.24);

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${dunks} / ${GOAL}`}
      scene={
        <Court width={area.fullWidth} height={area.fullHeight} floorY={floorY} hoopX={area.x + end.x} hoopR={w * 0.3} />
      }
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={dunks < GOAL && !flying ? words[dunks] : null}
            enabled={dunks < GOAL && !flying}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={flying ? 'Up it goes!' : 'Slam dunk!'}
          />
        )
      }>
      <View style={{ width: w, height: h }}>
        {/* backboard + hoop */}
        <Animated.View
          style={[
            styles.hoop,
            {
              left: end.x - hoopW / 2,
              top: end.y - hoopW * 0.74,
              width: hoopW,
              height: hoopW * 1.25,
              transformOrigin: 'bottom',
            },
            hoopStyle,
          ]}>
          <Svg width={hoopW} height={hoopW * 0.8} viewBox="0 0 300 240">
            <Rect x={20} y={0} width={260} height={170} rx={16} fill="#FFFFFF" />
            <Rect x={20} y={0} width={260} height={170} rx={16} fill="none" stroke="#E5484D" strokeWidth={10} />
            <Rect x={104} y={70} width={92} height={70} fill="none" stroke="#E5484D" strokeWidth={8} />
            {/* face on the backboard */}
            <Circle cx={124} cy={36} r={10} fill="#1F2433" />
            <Circle cx={176} cy={36} r={10} fill="#1F2433" />
            <Rect x={60} y={186} width={180} height={16} rx={8} fill="#F97316" />
          </Svg>
          <Animated.View style={[{ alignSelf: 'center', marginTop: -hoopW * 0.06, transformOrigin: 'top' }, netStyle]}>
            <Svg width={hoopW * 0.56} height={hoopW * 0.42} viewBox="0 0 170 130">
              <Path d="M5 5 L35 125 L135 125 L165 5" stroke="#FFFFFF" strokeWidth={5} fill="none" />
              <Path
                d="M45 5 L60 125 M85 5 L85 125 M125 5 L110 125 M15 45 L155 45 M25 85 L145 85"
                stroke="#FFFFFF"
                strokeWidth={4}
                fill="none"
                opacity={0.85}
              />
            </Svg>
          </Animated.View>
        </Animated.View>
        {/* dunk count balls sitting in the rack */}
        <View style={styles.rack}>
          {Array.from({ length: GOAL }, (_, i) => (
            <View
              key={i}
              style={[styles.rackBall, { backgroundColor: i < dunks ? BALLS[i] : 'rgba(255,255,255,0.2)' }]}
            />
          ))}
        </View>
        {/* the flying funnyball */}
        {dunks < GOAL ? (
          <Animated.View style={[styles.ball, { width: ball, height: ball }, ballStyle]}>
            <FunnyBall color={BALLS[dunks]} face={FACES[dunks]} size={ball} />
            {!flying ? (
              <View style={styles.tag}>
                <T size={26} weight="fun" color={BALLS[dunks]}>
                  {words[dunks]}
                </T>
              </View>
            ) : null}
          </Animated.View>
        ) : null}
        {swish > 0 ? (
          <Animated.View
            key={swish}
            entering={ZoomIn.springify().damping(8)}
            exiting={ZoomOut}
            style={[styles.swish, { left: end.x - 120, top: end.y + hoopW * 0.4 }]}>
            <SwishBurst />
          </Animated.View>
        ) : null}
      </View>
    </GameStage>
  );
}

/** Night-time arena: starry sky with crowd lights, and a wooden court floor along the bottom of the screen. */
function Court({
  width: W,
  height: H,
  floorY,
  hoopX,
  hoopR,
}: {
  width: number;
  height: number;
  floorY: number;
  hoopX: number;
  hoopR: number;
}) {
  const fy = Math.min(floorY, H - 80);
  const floorH = H - fy;
  return (
    <>
      <LinearGradient colors={['#1E1B4B', '#4338CA']} style={StyleSheet.absoluteFill} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        {/* stars + crowd lights */}
        {Array.from({ length: Math.ceil(W / 34) }, (_, i) => (
          <Circle
            key={i}
            cx={i * 34 + 10}
            cy={H * 0.04 + ((i * 7) % 5) * (fy * 0.07)}
            r={3 + (i % 3)}
            fill="#FDE68A"
            opacity={0.5}
          />
        ))}
        {/* floor */}
        <Rect x={0} y={fy} width={W} height={floorH} fill="#D97706" />
        {Array.from({ length: Math.ceil(W / 80) }, (_, i) => (
          <Rect key={i} x={i * 80} y={fy} width={4} height={floorH} fill="#B45309" opacity={0.5} />
        ))}
        <Path d={`M0 ${fy + 20} L${W} ${fy + 20}`} stroke="#FFFFFF" strokeWidth={6} />
        <Path
          d={`M${hoopX - hoopR} ${fy + 20} A${hoopR} ${floorH * 0.6} 0 0 0 ${hoopX + hoopR} ${fy + 20}`}
          stroke="#FFFFFF"
          strokeWidth={6}
          fill="none"
        />
      </Svg>
    </>
  );
}

function SwishBurst() {
  const fade = useSharedValue(1);
  useEffect(() => {
    fade.value = withTiming(0, { duration: 1400 });
  }, [fade]);
  const style = useAnimatedStyle(() => ({ opacity: fade.value, transform: [{ translateY: (1 - fade.value) * -30 }] }));
  return (
    <Animated.View style={style}>
      <T size={56} weight="fun" color="#FDE047">
        SWISH!
      </T>
    </Animated.View>
  );
}

function FunnyBall({ color, face, size }: { color: string; face: Face; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={46} fill={color} />
      <Path
        d="M4 50 L96 50 M50 4 L50 96 M14 20 C30 36 30 64 14 80 M86 20 C70 36 70 64 86 80"
        stroke="#1F2433"
        strokeWidth={2.5}
        fill="none"
        opacity={0.45}
      />
      <G>
        <Circle cx={36} cy={42} r={9} fill="#FFFFFF" />
        <Circle cx={64} cy={42} r={9} fill="#FFFFFF" />
        <Circle cx={38} cy={43} r={4.5} fill="#1F2433" />
        {face === 'wink' ? (
          <Path d="M56 43 Q64 37 72 43" stroke="#1F2433" strokeWidth={4} strokeLinecap="round" fill="none" />
        ) : (
          <Circle cx={66} cy={43} r={4.5} fill="#1F2433" />
        )}
      </G>
      {face === 'wow' ? (
        <Ellipse cx={50} cy={66} rx={8} ry={10} fill="#1F2433" />
      ) : face === 'tongue' ? (
        <G>
          <Path d="M36 60 Q50 76 64 60 Z" fill="#1F2433" />
          <Path d="M45 66 Q50 78 55 66 Z" fill="#FB7185" />
        </G>
      ) : (
        <Path d="M34 60 Q50 76 66 60" stroke="#1F2433" strokeWidth={4.5} strokeLinecap="round" fill="none" />
      )}
      <Ellipse cx={34} cy={24} rx={10} ry={6} fill="#FFFFFF" opacity={0.35} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  hoop: { position: 'absolute', alignItems: 'stretch' },
  rack: { position: 'absolute', left: 8, top: 8, flexDirection: 'row', gap: 10 },
  rackBall: { width: 36, height: 36, borderRadius: 18, borderWidth: 3, borderColor: 'rgba(255,255,255,0.6)' },
  ball: { position: 'absolute', left: 0, top: 0, alignItems: 'center' },
  tag: {
    position: 'absolute',
    bottom: -40,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  swish: { position: 'absolute', width: 240, alignItems: 'center' },
});
