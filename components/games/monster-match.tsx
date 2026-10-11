// Monster Match: a fluffy monster holds up a word. Say the word, then tap the picture that matches
// it. Every match makes the monster prouder — it grows, beams and collects stars. 6 matches win.

import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import { Bouncy } from '@/components/app/glass';
import { T } from '@/components/app/ui';
import { GLYPHS, GlyphKey } from '@/components/characters/glyphs';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { shuffle } from '@/lib/game-words';

type Pic = { word: string; glyph: GlyphKey; color: string };
const PICS: Pic[] = [
  { word: 'fish', glyph: 'fish', color: '#14B8A6' },
  { word: 'star', glyph: 'star', color: '#F59E0B' },
  { word: 'heart', glyph: 'heart', color: '#EC4899' },
  { word: 'rocket', glyph: 'rocket', color: '#8B5CF6' },
  { word: 'kite', glyph: 'kite', color: '#F97316' },
  { word: 'gift', glyph: 'gift', color: '#E5484D' },
  { word: 'whale', glyph: 'whale', color: '#3B82F6' },
  { word: 'guitar', glyph: 'guitar', color: '#B45309' },
  { word: 'key', glyph: 'key', color: '#CA8A04' },
  { word: 'planet', glyph: 'planet', color: '#6366F1' },
  { word: 'hat', glyph: 'hat', color: '#1F2433' },
  { word: 'balloon', glyph: 'balloon', color: '#E5484D' },
  { word: 'snowman', glyph: 'snowman', color: '#38BDF8' },
  { word: 'igloo', glyph: 'igloo', color: '#0EA5E9' },
];
const ROUNDS = 6;
const MONSTER = '#22C55E';

type Round = { target: Pic; choices: Pic[] };

function deal(): Round[] {
  const targets = shuffle(PICS).slice(0, ROUNDS);
  return targets.map((target) => ({
    target,
    choices: shuffle([target, ...shuffle(PICS.filter((p) => p !== target)).slice(0, 3)]),
  }));
}

export default function MonsterMatch({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say Momo’s word, then find the matching picture!');
  const [rounds, setRounds] = useState<Round[]>(deal);
  const [round, setRound] = useState(0);
  const [said, setSaid] = useState(false);
  const [wrong, setWrong] = useState<string | null>(null);
  const [right, setRight] = useState<string | null>(null);
  const [won, setWon] = useState(false);

  const r = rounds[round];
  const pride = Math.min(round, ROUNDS);
  const landscape = area.width > area.height * 1.1;
  const monsterSize = Math.min(area.height * (landscape ? 0.62 : 0.48), area.width * (landscape ? 0.42 : 0.6), 380);
  const cardSize = Math.min(
    landscape ? (area.width - monsterSize - 80) / 2 - 10 : (area.width - 70) / 4,
    170,
    area.height * 0.32
  );

  const reset = useCallback(() => {
    setRounds(deal());
    setRound(0);
    setSaid(false);
    setRight(null);
    setWon(false);
    fin.say('Momo wants to play again!', 'wave');
  }, [fin]);

  const onResult = (ok: boolean) => {
    if (!ok) return fin.retry();
    setSaid(true);
    fin.say(`Now tap the ${r.target.word}!`, 'lookAt');
  };

  const choose = (p: Pic) => {
    if (!said || right) return;
    if (p !== r.target) {
      setWrong(p.word);
      setTimeout(() => setWrong(null), 500);
      return fin.say(`That's a ${p.word}. Find the ${r.target.word}!`, 'encourage');
    }
    setRight(p.word);
    fin.cheer(round + 1 >= ROUNDS ? 'Momo is SO proud!' : 'Match! Momo is proud!');
    setTimeout(() => {
      setRight(null);
      setSaid(false);
      const n = round + 1;
      setRound(n);
      if (n >= ROUNDS) setTimeout(() => setWon(true), 400);
    }, 1100);
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${Math.min(round, ROUNDS)} / ${ROUNDS}`}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={r && !said ? r.target.word : null}
            enabled={!!r && !said}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={r ? 'Tap the matching picture!' : 'All matched!'}
          />
        )
      }>
      <View style={[styles.scene, { width: area.width, height: area.height }]}>
        <LinearGradient colors={['#FEF3C7', '#FDE68A', '#FBCFE8']} style={StyleSheet.absoluteFill} />
        <Confetti />
        <View style={[styles.layout, { flexDirection: landscape ? 'row' : 'column' }]}>
          <View style={{ alignItems: 'center' }}>
            <Monster size={monsterSize} pride={pride} happy={!!right} />
            {r ? (
              <Animated.View
                key={round}
                entering={ZoomIn.springify().damping(11)}
                style={[styles.bubble, { top: -10 }]}>
                <T size={Math.max(28, monsterSize * 0.11)} weight="fun" color="#15803D">
                  {r.target.word}
                </T>
              </Animated.View>
            ) : null}
            <View style={styles.stars}>
              {Array.from({ length: ROUNDS }, (_, i) => (
                <Svg key={i} width={30} height={30} viewBox="0 0 24 24">
                  <Path
                    d={GLYPHS.star[0]}
                    fill={i < pride ? '#F59E0B' : '#FFFFFF'}
                    stroke="#D97706"
                    strokeWidth={1.5}
                  />
                </Svg>
              ))}
            </View>
          </View>
          {r ? (
            <View style={[styles.choices, { width: landscape ? cardSize * 2 + 16 : undefined }]}>
              {r.choices.map((p, i) => (
                <Animated.View
                  key={`${round}-${p.word}`}
                  entering={FadeInDown.delay(i * 70)
                    .springify()
                    .damping(13)}>
                  <Choice
                    pic={p}
                    size={cardSize}
                    active={said}
                    wrong={wrong === p.word}
                    right={right === p.word}
                    onPress={() => choose(p)}
                  />
                </Animated.View>
              ))}
            </View>
          ) : null}
        </View>
      </View>
    </GameStage>
  );
}

function Choice({
  pic,
  size,
  active,
  wrong,
  right,
  onPress,
}: {
  pic: Pic;
  size: number;
  active: boolean;
  wrong: boolean;
  right: boolean;
  onPress: () => void;
}) {
  const shake = useSharedValue(0);
  const pop = useSharedValue(1);
  useEffect(() => {
    if (wrong)
      shake.value = withSequence(
        withTiming(-8, { duration: 60 }),
        withTiming(8, { duration: 80 }),
        withSpring(0, { damping: 5 })
      );
  }, [wrong, shake]);
  useEffect(() => {
    if (right) pop.value = withSequence(withTiming(1.18, { duration: 160 }), withSpring(1, { damping: 6 }));
  }, [right, pop]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }, { scale: pop.value }] }));

  return (
    <Bouncy waitForFlip={false} onPress={onPress} disabled={!active} accessibilityLabel={pic.word}>
      <Animated.View
        style={[
          styles.card,
          { width: size, height: size, borderColor: right ? '#22C55E' : active ? '#FFFFFF' : 'rgba(255,255,255,0.6)' },
          right && { backgroundColor: '#DCFCE7' },
          style,
        ]}>
        <Svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24">
          <G fill="none" stroke={pic.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            {GLYPHS[pic.glyph].map((d) => (
              <Path key={d} d={d} />
            ))}
          </G>
        </Svg>
        {right ? (
          <View style={styles.tick}>
            <Svg width={22} height={22} viewBox="0 0 24 24">
              <Path d="M20 6 9 17l-5-5" stroke="#FFFFFF" strokeWidth={3.5} fill="none" strokeLinecap="round" />
            </Svg>
          </View>
        ) : null}
      </Animated.View>
    </Bouncy>
  );
}

/** Momo: a round fluffy monster. Gets bigger, rosier and grinnier with each match. */
function Monster({ size, pride, happy }: { size: number; pride: number; happy: boolean }) {
  const bob = useSharedValue(0);
  const jump = useSharedValue(0);
  const grow = useSharedValue(0.8);
  useEffect(() => {
    bob.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [bob]);
  useEffect(() => {
    grow.value = withSpring(0.8 + pride * 0.035, { damping: 8 });
  }, [pride, grow]);
  useEffect(() => {
    if (happy)
      jump.value = withSequence(
        withTiming(-36, { duration: 220, easing: Easing.out(Easing.quad) }),
        withSpring(0, { damping: 7 })
      );
  }, [happy, jump]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: jump.value - 6 * bob.value }, { scale: grow.value }, { scaleY: 1 + 0.03 * bob.value }],
  }));
  const smile = 6 + pride * 3 + (happy ? 8 : 0);

  return (
    <Animated.View style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 200 200">
        <Ellipse cx={100} cy={190} rx={62} ry={8} fill="#000000" opacity={0.12} />
        {/* horns */}
        <Path d="M58 52 L46 14 L76 42 Z" fill="#FDE047" />
        <Path d="M142 52 L154 14 L124 42 Z" fill="#FDE047" />
        {/* arms */}
        <Path
          d={happy ? 'M30 110 Q8 70 22 50' : 'M32 112 Q10 128 16 150'}
          stroke={MONSTER}
          strokeWidth={16}
          fill="none"
          strokeLinecap="round"
        />
        <Path
          d={happy ? 'M170 110 Q192 70 178 50' : 'M168 112 Q190 128 184 150'}
          stroke={MONSTER}
          strokeWidth={16}
          fill="none"
          strokeLinecap="round"
        />
        {/* fluffy body */}
        <Path
          d="M100 30 C130 30 150 44 160 64 C176 70 180 92 172 108 C182 124 176 150 160 160 C152 180 128 188 100 188 C72 188 48 180 40 160 C24 150 18 124 28 108 C20 92 24 70 40 64 C50 44 70 30 100 30 Z"
          fill={MONSTER}
        />
        <Path d="M60 150 C70 176 130 176 140 150 C134 166 66 166 60 150 Z" fill="#16A34A" />
        <Ellipse cx={100} cy={136} rx={40} ry={34} fill="#BBF7D0" />
        {/* feet */}
        <Ellipse cx={74} cy={186} rx={18} ry={9} fill="#15803D" />
        <Ellipse cx={126} cy={186} rx={18} ry={9} fill="#15803D" />
        {/* one big eye */}
        <Circle cx={100} cy={80} r={30} fill="#FFFFFF" />
        <Circle cx={104} cy={84} r={15} fill="#1F2433" />
        <Circle cx={109} cy={78} r={5} fill="#FFFFFF" />
        {happy ? <Path d="M70 80 Q100 50 130 80" stroke={MONSTER} strokeWidth={10} fill={MONSTER} /> : null}
        {/* cheeks */}
        <Circle cx={56} cy={112} r={9} fill="#FB7185" opacity={0.3 + pride * 0.1} />
        <Circle cx={144} cy={112} r={9} fill="#FB7185" opacity={0.3 + pride * 0.1} />
        {/* grin */}
        <Path d={`M76 114 Q100 ${114 + smile * 1.6} 124 114 Z`} fill="#7F1D1D" />
        <Path d="M84 114 L90 122 L96 114 Z" fill="#FFFFFF" />
        <Path d="M104 114 L110 122 L116 114 Z" fill="#FFFFFF" />
        {/* crown once very proud */}
        {pride >= 4 ? (
          <Path
            d="M74 30 L80 8 L92 22 L100 2 L108 22 L120 8 L126 30 Z"
            fill="#FACC15"
            stroke="#CA8A04"
            strokeWidth={2}
          />
        ) : null}
      </Svg>
    </Animated.View>
  );
}

function Confetti() {
  const drift = useSharedValue(0);
  useEffect(() => {
    drift.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [drift]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: 10 * drift.value }] }));
  const dots = [
    [0.08, 0.1, '#F472B6'],
    [0.22, 0.85, '#60A5FA'],
    [0.5, 0.06, '#34D399'],
    [0.9, 0.2, '#A78BFA'],
    [0.94, 0.8, '#F97316'],
    [0.4, 0.92, '#FACC15'],
  ] as const;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      {dots.map(([x, y, c], i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: `${x * 100}%`,
            top: `${y * 100}%`,
            width: 18,
            height: 18,
            borderRadius: 9,
            backgroundColor: c,
            opacity: 0.6,
          }}
        />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scene: {
    borderRadius: 34,
    overflow: 'hidden',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  layout: { alignItems: 'center', justifyContent: 'center', gap: 28, padding: 16 },
  bubble: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingHorizontal: 22,
    paddingVertical: 4,
    borderWidth: 4,
    borderColor: '#22C55E',
  },
  stars: { flexDirection: 'row', gap: 4, marginTop: 6 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, justifyContent: 'center' },
  card: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 26,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7C2D12',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
  },
  tick: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
