// Animal Race: Fin races Shelly the turtle and Bruno the bear down a snowy track. Every word you
// say makes Fin hop forward; the others trot along on their own. Get Fin past the checkered flag
// first to win the badge.

import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { Character, CharacterAction } from '@/components/characters/character';
import { CharacterKind } from '@/components/characters/art';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const STEPS = 8;
const LANES: { kind: CharacterKind; name: string; color: string }[] = [
  { kind: 'turtle', name: 'Shelly', color: '#22C55E' },
  { kind: 'fin', name: 'You', color: '#E8724A' },
  { kind: 'bear', name: 'Bruno', color: '#A86B3C' },
];

export default function AnimalRace({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('On your marks! Say the word to run!');
  const [words, setWords] = useState(() => pickWords(STEPS));
  const [pos, setPos] = useState([0, 0, 0]);
  const [won, setWon] = useState(false);
  const [round, setRound] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const kidPos = pos[1];
  // The track runs edge to edge across the whole screen; lanes fill the play rect's height.
  const w = area.width;
  const h = area.height;
  const laneH = Math.min(220, (h - 90) / LANES.length, w * 0.2);
  const trackH = laneH * LANES.length;
  const trackTop = Math.max(70, (h - trackH) / 2 + 20);
  const racer = laneH * 1.05;
  const startX = Math.max(90, racer * 0.3 + 20);
  const runW = w - startX - racer * 0.7 - 10; // from start to the finish line

  const reset = useCallback(() => {
    setWords(pickWords(STEPS));
    setPos([0, 0, 0]);
    setWon(false);
    setRound((r) => r + 1);
    fin.say('Rematch! Say the word to run!', 'wave');
  }, [fin]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const n = kidPos + 1;
    // Friends trot along but always stay a little behind a kid who keeps talking.
    setPos((p) => [
      Math.min(n - 1, p[0] + (Math.random() < 0.6 ? 1 : 0)),
      n,
      Math.min(n - 1, p[2] + (Math.random() < 0.5 ? 1 : 0)),
    ]);
    if (n >= STEPS) {
      fin.cheer('You crossed the finish line!');
      timer.current = setTimeout(() => setWon(true), 1300);
    } else fin.cheer(n === STEPS - 1 ? 'One more word to win!' : undefined);
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${kidPos} / ${STEPS}`}
      scene={<RaceWorld width={area.fullWidth} height={area.fullHeight} top={area.y + trackTop} laneH={laneH} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={kidPos < STEPS ? words[kidPos] : null}
            enabled={kidPos < STEPS}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint="Finish!"
          />
        )
      }>
      <View style={{ width: w, height: h }}>
        {LANES.map((lane, i) => (
          <View key={lane.kind} style={[styles.lane, { top: trackTop + i * laneH, height: laneH }]}>
            <View style={[styles.tag, { backgroundColor: lane.color }]}>
              <T size={18} weight="heavy" color="#FFFFFF">
                {lane.name.toUpperCase()}
              </T>
            </View>
            {Array.from({ length: STEPS - 1 }, (_, k) => (
              <View key={k} style={[styles.tick, { left: startX + ((k + 1) * runW) / STEPS }]} />
            ))}
          </View>
        ))}
        {/* start + finish lines */}
        <View style={[styles.start, { left: startX, top: trackTop, height: trackH }]} />
        <View style={[styles.finish, { left: startX + runW, top: trackTop, height: trackH }]}>
          {Array.from({ length: Math.ceil(trackH / 14) }, (_, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              <View style={[styles.check, { backgroundColor: r % 2 ? '#1F2433' : '#FFFFFF' }]} />
              <View style={[styles.check, { backgroundColor: r % 2 ? '#FFFFFF' : '#1F2433' }]} />
            </View>
          ))}
        </View>
        <View style={[styles.goalFlag, { left: startX + runW + 6, top: trackTop - 78 }]}>
          <Svg width={80} height={80} viewBox="0 0 60 60">
            <Rect x={6} y={6} width={5} height={52} fill="#475569" />
            <Path d="M11 8 L54 18 L11 30 Z" fill="#E8724A" />
            <Circle cx={8.5} cy={6} r={5} fill="#F2B705" />
          </Svg>
        </View>
        {LANES.map((lane, i) => (
          <Racer
            key={`${round}-${lane.kind}`}
            kind={lane.kind}
            step={pos[i]}
            stepW={runW / STEPS}
            left={startX - racer * 0.3}
            top={trackTop + i * laneH + laneH - racer + 6}
            size={racer}
            outfit={lane.kind === 'fin' ? game.outfit : undefined}
            winner={won && i === 1}
          />
        ))}
      </View>
    </GameStage>
  );
}

function Racer({
  kind,
  step,
  stepW,
  left,
  top,
  size,
  outfit,
  winner,
}: {
  kind: CharacterKind;
  step: number;
  stepW: number;
  left: number;
  top: number;
  size: number;
  outfit?: GameInfo['outfit'];
  winner: boolean;
}) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const [action, setAction] = useState<CharacterAction>('idle');
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    x.value = withTiming(step * stepW, { duration: 520, easing: Easing.out(Easing.cubic) });
    y.value = withSequence(
      withTiming(-size * 0.35, { duration: 220, easing: Easing.out(Easing.quad) }),
      withSpring(0, { damping: 8 })
    );
    setAction('jump');
    const id = setTimeout(() => setAction('idle'), 700);
    return () => clearTimeout(id);
  }, [step, stepW, size, x, y]);
  useEffect(() => {
    if (winner) setAction('celebrate');
  }, [winner]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left, top, width: size, height: size }, style]}>
      <Svg width={size} height={size * 0.2} style={{ position: 'absolute', bottom: 0 }}>
        <G>
          <Rect
            x={size * 0.25}
            y={0}
            width={size * 0.5}
            height={size * 0.12}
            rx={size * 0.06}
            fill="#000000"
            opacity={0.1}
          />
        </G>
      </Svg>
      <Character kind={kind} size={size} action={action} outfit={outfit} />
    </Animated.View>
  );
}

/**
 * The race ground, edge to edge: winter sky, snowy hills, a bunting line over the track, and the
 * three lane stripes running the full width of the screen (aligned to the play-rect lanes via `top`).
 */
function RaceWorld({ width, height, top, laneH }: { width: number; height: number; top: number; laneH: number }) {
  const trackH = laneH * LANES.length;
  const flags = Math.ceil(width / 56);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={['#A8DBFF', '#DFF3FF', '#F7FCFF']} style={StyleSheet.absoluteFill} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Path
          d={`M0 ${top - 40} Q${width * 0.2} ${top - 130} ${width * 0.45} ${top - 60} T${width} ${top - 90} V${height} H0 Z`}
          fill="#FFFFFF"
          opacity={0.85}
        />
        {[0.12, 0.3, 0.68, 0.86].map((fx, i) => (
          <G key={i} transform={`translate(${fx * width} ${top - 70 - (i % 2) * 30})`}>
            <Circle cx={0} cy={0} r={34} fill="#FFFFFF" />
            <Circle cx={34} cy={8} r={26} fill="#FFFFFF" />
            <Circle cx={-32} cy={10} r={22} fill="#FFFFFF" />
          </G>
        ))}
      </Svg>
      {/* lanes, full width */}
      {LANES.map((lane, i) => (
        <View
          key={lane.kind}
          style={[
            styles.laneStripe,
            { top: top + i * laneH, height: laneH, backgroundColor: i % 2 ? '#FFFFFF' : '#EAF5FF' },
          ]}
        />
      ))}
      <View style={[styles.laneEdge, { top: top + trackH }]} />
      {/* bunting strung across the top of the track */}
      <View style={[styles.bunting, { top: top - 34 }]}>
        <View style={styles.string} />
        {Array.from({ length: flags }, (_, i) => (
          <View
            key={i}
            style={[styles.flag, { borderTopColor: ['#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#A855F7'][i % 5] }]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  laneStripe: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 3,
    borderTopColor: '#BFDBFE',
    borderStyle: 'dashed',
  },
  laneEdge: { position: 'absolute', left: 0, right: 0, height: 6, backgroundColor: '#BFDBFE' },
  bunting: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-around' },
  string: { position: 'absolute', left: 0, right: 0, top: 0, height: 3, backgroundColor: '#94A3B8' },
  flag: {
    width: 0,
    height: 0,
    borderLeftWidth: 18,
    borderRightWidth: 18,
    borderTopWidth: 32,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  lane: { position: 'absolute', left: 0, right: 0 },
  tag: {
    position: 'absolute',
    left: 10,
    top: 10,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
    zIndex: 2,
  },
  tick: { position: 'absolute', bottom: 10, width: 5, height: 22, borderRadius: 3, backgroundColor: '#BFDBFE' },
  start: { position: 'absolute', width: 6, backgroundColor: '#1A6FA8', borderRadius: 3 },
  finish: { position: 'absolute', width: 28, overflow: 'hidden' },
  check: { width: 14, height: 14 },
  goalFlag: { position: 'absolute' },
});
