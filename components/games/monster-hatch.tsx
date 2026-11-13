// Monster Hatch: a giant spotted egg sits in a nest. Each word you say cracks it a little more
// (with a wobble). The 5th word bursts it open and a silly, randomly made monster pops out and
// dances — that wins the badge.

import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

import {
  GameStage,
  MicButton,
  PermissionNote,
  pick,
  useAreaSize,
  useFinMood,
  useSayWord,
} from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const CRACKS = 5;

// Crack lines on the egg (viewBox 0 0 300 380), one more per word.
const CRACK_PATHS = [
  'M70 170 L95 182 L88 200 L112 212',
  'M230 150 L210 168 L222 186 L200 200',
  'M150 90 L140 112 L158 126 L146 150',
  'M90 260 L118 250 L128 270 L150 262',
  'M60 210 L100 205 L120 225 L150 214 L180 228 L205 210 L240 218',
];

type Monster = {
  body: string;
  belly: string;
  eyes: 1 | 2 | 3;
  horns: 'horns' | 'antenna' | 'none';
  mouth: 'grin' | 'teeth' | 'tongue';
};
const BODIES = [
  ['#8B5CF6', '#C4B5FD'],
  ['#22C55E', '#BBF7D0'],
  ['#F97316', '#FED7AA'],
  ['#EC4899', '#FBCFE8'],
  ['#06B6D4', '#A5F3FC'],
  ['#EAB308', '#FEF08A'],
];

function newMonster(): Monster {
  const [body, belly] = pick(BODIES);
  return {
    body,
    belly,
    eyes: pick([1, 2, 3] as const),
    horns: pick(['horns', 'antenna', 'none'] as const),
    mouth: pick(['grin', 'teeth', 'tongue'] as const),
  };
}

export default function MonsterHatch({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('A giant egg! Say the word to crack it!');
  const [words, setWords] = useState(() => pickWords(CRACKS));
  const [cracks, setCracks] = useState(0);
  const [monster, setMonster] = useState<Monster>(newMonster);
  const [won, setWon] = useState(false);

  const wobble = useSharedValue(0);
  const squash = useSharedValue(1);
  const pop = useSharedValue(0);
  const dance = useSharedValue(0);

  const w = area.width;
  const h = area.height;
  const size = Math.min(h - 20, w - 20, 900);
  // Where the nest sits in screen points, so the meadow in the scene runs right under it.
  const groundY = area.y + h * 0.8;

  const reset = useCallback(() => {
    setWords(pickWords(CRACKS));
    setCracks(0);
    setMonster(newMonster());
    setWon(false);
    pop.value = 0;
    dance.value = 0;
    fin.say('Another egg! What could be inside?', 'surprised');
  }, [fin, pop, dance]);

  const shake = () => {
    wobble.value = withSequence(
      withTiming(-9, { duration: 70 }),
      withTiming(9, { duration: 90 }),
      withTiming(-7, { duration: 90 }),
      withTiming(5, { duration: 90 }),
      withSpring(0, { damping: 5 })
    );
    squash.value = withSequence(withTiming(0.93, { duration: 90 }), withSpring(1, { damping: 6 }));
  };

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const n = cracks + 1;
    setCracks(n);
    shake();
    if (n >= CRACKS) {
      fin.say('It is hatching!', 'surprised');
      setTimeout(() => {
        pop.value = withSpring(1, { damping: 8, stiffness: 120 });
        dance.value = withDelay(
          500,
          withRepeat(withTiming(1, { duration: 420, easing: Easing.inOut(Easing.sin) }), -1, true)
        );
        fin.cheer('A silly monster!');
      }, 650);
      setTimeout(() => setWon(true), 3200);
    } else fin.cheer(n === CRACKS - 1 ? 'One more crack!' : 'Crack!');
  };

  const eggStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${wobble.value}deg` }, { scaleY: squash.value }, { scaleX: 2 - squash.value }],
  }));
  const monsterStyle = useAnimatedStyle(() => ({
    opacity: pop.value,
    transform: [
      { translateY: (1 - pop.value) * size * 0.3 - dance.value * 18 },
      { rotate: `${(dance.value - 0.5) * 14}deg` },
      { scale: 0.4 + 0.6 * pop.value },
    ],
  }));
  const shellStyle = useAnimatedStyle(() => ({ opacity: 1 - pop.value }));

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${cracks} / ${CRACKS}`}
      scene={<Meadow width={area.fullWidth} height={area.fullHeight} groundY={groundY} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={cracks < CRACKS ? words[cracks] : null}
            enabled={cracks < CRACKS}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint="It hatched!"
          />
        )
      }>
      <View style={{ width: w, height: h, alignItems: 'center' }}>
        {/* monster (behind the shell pieces) */}
        <Animated.View style={[styles.layer, monsterStyle]} pointerEvents="none">
          <MonsterArt m={monster} size={size * 0.7} />
        </Animated.View>
        {/* egg */}
        <Animated.View style={[styles.layer, shellStyle]} pointerEvents="none">
          <Animated.View style={[{ marginTop: size * 0.06 }, eggStyle, { transformOrigin: 'bottom' }]}>
            <Svg width={size * 0.62} height={size * 0.78} viewBox="0 0 300 380">
              <Ellipse cx={150} cy={360} rx={120} ry={16} fill="#000000" opacity={0.12} />
              <Path
                d="M150 18 C230 18 278 150 278 236 C278 320 222 368 150 368 C78 368 22 320 22 236 C22 150 70 18 150 18 Z"
                fill="#FFF7E6"
              />
              <Path
                d="M244 120 C266 170 278 210 278 236 C278 320 222 368 150 368 C220 340 252 290 250 230 C248 180 244 150 236 120 Z"
                fill="#F5E3C3"
              />
              <Circle cx={100} cy={120} r={18} fill={monster.body} opacity={0.55} />
              <Circle cx={196} cy={196} r={24} fill={monster.body} opacity={0.55} />
              <Circle cx={92} cy={260} r={20} fill={monster.body} opacity={0.55} />
              <Circle cx={196} cy={300} r={14} fill={monster.body} opacity={0.55} />
              <Circle cx={150} cy={80} r={11} fill={monster.body} opacity={0.55} />
              <Path
                d="M80 70 C96 46 118 34 138 32"
                stroke="#FFFFFF"
                strokeWidth={12}
                strokeLinecap="round"
                fill="none"
              />
              {CRACK_PATHS.slice(0, cracks).map((d) => (
                <Path
                  key={d}
                  d={d}
                  stroke="#5B4636"
                  strokeWidth={6}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  fill="none"
                />
              ))}
            </Svg>
          </Animated.View>
        </Animated.View>
        {/* nest */}
        <View style={styles.nestWrap} pointerEvents="none">
          <Svg width={size * 0.8} height={size * 0.26} viewBox="0 0 320 104">
            <Path d="M10 30 C40 100 280 100 310 30 C300 70 260 92 160 92 C60 92 20 70 10 30 Z" fill="#A16207" />
            <Path d="M20 34 C60 70 260 70 300 34" stroke="#CA8A04" strokeWidth={10} strokeLinecap="round" fill="none" />
            <Path d="M30 50 C90 84 230 84 290 50" stroke="#854D0E" strokeWidth={8} strokeLinecap="round" fill="none" />
            <Path d="M50 66 C110 92 210 92 270 66" stroke="#CA8A04" strokeWidth={7} strokeLinecap="round" fill="none" />
            {[40, 90, 150, 210, 270].map((x, i) => (
              <Path
                key={x}
                d={`M${x} ${30 + (i % 2) * 6} l${i % 2 ? 22 : -22} -16`}
                stroke="#854D0E"
                strokeWidth={5}
                strokeLinecap="round"
              />
            ))}
          </Svg>
        </View>
      </View>
    </GameStage>
  );
}

/** Sunny sky with clouds and rolling green hills along the bottom of the screen. */
function Meadow({ width: W, height: H, groundY }: { width: number; height: number; groundY: number }) {
  const g = Math.min(groundY, H - 80);
  return (
    <>
      <LinearGradient colors={['#C7F0FF', '#FDF2FF', '#FFE8C2']} style={StyleSheet.absoluteFill} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Circle cx={W * 0.12} cy={H * 0.2} r={56} fill="#FDE047" />
        <Circle cx={W * 0.12} cy={H * 0.2} r={78} fill="#FDE047" opacity={0.25} />
        <G opacity={0.85} fill="#FFFFFF">
          <Ellipse cx={W * 0.3} cy={H * 0.14} rx={80} ry={26} />
          <Ellipse cx={W * 0.34} cy={H * 0.12} rx={52} ry={24} />
          <Ellipse cx={W * 0.62} cy={H * 0.24} rx={70} ry={22} />
          <Ellipse cx={W * 0.65} cy={H * 0.22} rx={44} ry={20} />
        </G>
        <Path
          d={`M0 ${g - 30} Q${W * 0.25} ${g - 90} ${W * 0.5} ${g - 40} T${W} ${g - 50} L${W} ${H} L0 ${H} Z`}
          fill="#86EFAC"
        />
        <Path
          d={`M0 ${g + 20} Q${W * 0.3} ${g - 20} ${W * 0.55} ${g + 16} T${W} ${g + 6} L${W} ${H} L0 ${H} Z`}
          fill="#4ADE80"
        />
        {Array.from({ length: Math.ceil(W / 90) }, (_, i) => (
          <G key={i} transform={`translate(${i * 90 + 30} ${g + 70 + (i % 3) * ((H - g - 90) / 3)})`}>
            <Circle r={7} fill={['#F472B6', '#FFFFFF', '#FACC15'][i % 3]} />
            <Circle r={3} fill="#F59E0B" />
          </G>
        ))}
      </Svg>
    </>
  );
}

function MonsterArt({ m, size }: { m: Monster; size: number }) {
  const eyeXs = m.eyes === 1 ? [150] : m.eyes === 2 ? [118, 182] : [100, 150, 200];
  return (
    <Svg width={size} height={size} viewBox="0 0 300 300">
      {m.horns === 'horns' ? (
        <G fill="#FFF7E6">
          <Path d="M88 70 L70 14 L118 56 Z" />
          <Path d="M212 70 L230 14 L182 56 Z" />
        </G>
      ) : m.horns === 'antenna' ? (
        <G>
          <Path d="M120 60 L104 14" stroke={m.body} strokeWidth={8} strokeLinecap="round" />
          <Path d="M180 60 L196 14" stroke={m.body} strokeWidth={8} strokeLinecap="round" />
          <Circle cx={104} cy={14} r={13} fill="#FDE047" />
          <Circle cx={196} cy={14} r={13} fill="#FDE047" />
        </G>
      ) : null}
      {/* arms */}
      <Path d="M54 170 C20 150 14 120 24 104" stroke={m.body} strokeWidth={24} strokeLinecap="round" fill="none" />
      <Path d="M246 170 C280 150 286 120 276 104" stroke={m.body} strokeWidth={24} strokeLinecap="round" fill="none" />
      {/* body */}
      <Path
        d="M150 50 C230 50 262 120 262 190 C262 260 214 290 150 290 C86 290 38 260 38 190 C38 120 70 50 150 50 Z"
        fill={m.body}
      />
      <Ellipse cx={150} cy={214} rx={74} ry={62} fill={m.belly} />
      {/* feet */}
      <Ellipse cx={104} cy={290} rx={34} ry={14} fill={m.body} />
      <Ellipse cx={196} cy={290} rx={34} ry={14} fill={m.body} />
      {/* eyes */}
      {eyeXs.map((x) => (
        <G key={x}>
          <Circle cx={x} cy={118} r={m.eyes === 1 ? 36 : 26} fill="#FFFFFF" />
          <Circle cx={x + 4} cy={122} r={m.eyes === 1 ? 16 : 12} fill="#1F2433" />
          <Circle cx={x + 8} cy={116} r={m.eyes === 1 ? 6 : 4} fill="#FFFFFF" />
        </G>
      ))}
      {/* mouth */}
      {m.mouth === 'grin' ? (
        <Path d="M108 168 Q150 212 192 168" stroke="#1F2433" strokeWidth={9} strokeLinecap="round" fill="none" />
      ) : m.mouth === 'teeth' ? (
        <G>
          <Path d="M104 164 Q150 222 196 164 Z" fill="#1F2433" />
          <Path d="M120 168 L130 184 L140 170 Z M160 170 L170 184 L180 168 Z" fill="#FFFFFF" />
        </G>
      ) : (
        <G>
          <Path d="M108 166 Q150 214 192 166 Z" fill="#1F2433" />
          <Path d="M134 188 Q150 214 166 188 Z" fill="#FB7185" />
        </G>
      )}
      <Circle cx={92} cy={160} r={12} fill="#FB7185" opacity={0.5} />
      <Circle cx={208} cy={160} r={12} fill="#FB7185" opacity={0.5} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  nestWrap: { position: 'absolute', bottom: '6%', alignSelf: 'center' },
});
