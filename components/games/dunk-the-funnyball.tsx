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

  const w = Math.min(area.width - 10, (area.height - 10) * 1.3, 900);
  const h = Math.min(area.height - 10, w * 0.78);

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
  const ball = Math.max(90, w * 0.15);
  const start = { x: w * 0.16, y: h * 0.78 };
  const end = { x: w * 0.7, y: h * 0.3 };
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

  const hoopW = w * 0.3;

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${dunks} / ${GOAL}`}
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
      <View style={[styles.court, { width: w, height: h }]}>
        <LinearGradient colors={['#1E1B4B', '#4338CA']} style={StyleSheet.absoluteFill} />
        {/* crowd lights */}
        <Svg width={w} height={h * 0.45} style={StyleSheet.absoluteFill}>
          {Array.from({ length: 26 }, (_, i) => (
            <Circle
              key={i}
              cx={(i * w) / 25}
              cy={h * (0.06 + ((i * 7) % 5) * 0.03)}
              r={3 + (i % 3)}
              fill="#FDE68A"
              opacity={0.5}
            />
          ))}
        </Svg>
        {/* floor */}
        <Svg
          width={w}
          height={h * 0.32}
          viewBox="0 0 900 300"
          preserveAspectRatio="none"
          style={[styles.floor, { height: h * 0.32 }]}>
          <Rect x={0} y={0} width={900} height={300} fill="#D97706" />
          {Array.from({ length: 12 }, (_, i) => (
            <Rect key={i} x={i * 80} y={0} width={4} height={300} fill="#B45309" opacity={0.5} />
          ))}
          <Path d="M0 20 L900 20" stroke="#FFFFFF" strokeWidth={6} />
          <Path d="M520 20 A190 140 0 0 0 900 160" stroke="#FFFFFF" strokeWidth={6} fill="none" />
        </Svg>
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
                <T size={18} weight="fun" color={BALLS[dunks]}>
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
            style={[styles.swish, { left: end.x - 80, top: end.y + hoopW * 0.4 }]}>
            <SwishBurst />
          </Animated.View>
        ) : null}
      </View>
    </GameStage>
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
      <T size={40} weight="fun" color="#FDE047">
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
  court: { borderRadius: 34, overflow: 'hidden', borderWidth: 4, borderColor: '#FFFFFF' },
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  hoop: { position: 'absolute', alignItems: 'stretch' },
  rack: { position: 'absolute', left: 16, top: 14, flexDirection: 'row', gap: 6 },
  rackBall: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)' },
  ball: { position: 'absolute', left: 0, top: 0, alignItems: 'center' },
  tag: {
    position: 'absolute',
    bottom: -30,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 2,
  },
  swish: { position: 'absolute', width: 160, alignItems: 'center' },
});
