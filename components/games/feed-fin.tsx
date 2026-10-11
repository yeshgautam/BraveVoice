// Feed Fin: a fish dangles above Fin with a word on it. Say the word and the fish drops right into
// his mouth — yum! Feed him 6 fish to win the badge.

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
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

const COUNT = 6;
const FISH_COLORS = ['#F97316', '#14B8A6', '#EC4899', '#8B5CF6', '#F59E0B', '#3B82F6'];
const YUMS = ['Yum!', 'Mmm, fishy!', 'Delicious!', 'Crunchy!', 'More please!', 'So tasty!'];

export default function FeedFin({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood("I'm hungry! Say the word on the fish!");
  const [words, setWords] = useState(() => pickWords(COUNT));
  const [fed, setFed] = useState(0);
  const [dropping, setDropping] = useState(false);
  const [won, setWon] = useState(false);

  const finSize = Math.min(area.height - 170, area.width * 0.8, 620);
  const fishTop = 10;
  // Fin's mouth sits ~37% down his canvas (see the art box in components/characters/art.ts).
  const mouthY = 150 + finSize * 0.366;

  const reset = useCallback(() => {
    setWords(pickWords(COUNT));
    setFed(0);
    setWon(false);
    fin.say('Snack time again!', 'wave');
  }, [fin]);

  const eaten = () => {
    const n = fed + 1;
    setFed(n);
    setDropping(false);
    if (n >= COUNT) {
      fin.cheer("I'm so full! Thank you!");
      setTimeout(() => setWon(true), 900);
    } else fin.cheer(YUMS[n % YUMS.length]);
  };

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    fin.say('Here it comes…', 'surprised');
    setDropping(true);
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      sideFin={false}
      progress={`${fed} / ${COUNT}`}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={fed < COUNT && !dropping ? words[fed] : null}
            enabled={fed < COUNT && !dropping}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={dropping ? 'Yum!' : 'All done!'}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height, alignItems: 'center' }}>
        <View style={[styles.belly, { top: 150 + finSize * 0.93 }]}>
          {Array.from({ length: COUNT }, (_, i) => (
            <View
              key={i}
              style={[styles.pip, { backgroundColor: i < fed ? FISH_COLORS[i] : 'rgba(26,111,168,0.15)' }]}
            />
          ))}
        </View>
        <View style={{ position: 'absolute', top: 150 }}>
          <Character kind="fin" size={finSize} action={fin.mood.action} outfit={game.outfit} />
        </View>
        {fed < COUNT ? (
          <Fish
            key={fed}
            word={words[fed]}
            color={FISH_COLORS[fed]}
            top={fishTop}
            dropTo={mouthY - fishTop - 60}
            dropping={dropping}
            onEaten={eaten}
          />
        ) : null}
      </View>
    </GameStage>
  );
}

function Fish({
  word,
  color,
  top,
  dropTo,
  dropping,
  onEaten,
}: {
  word: string;
  color: string;
  top: number;
  dropTo: number;
  dropping: boolean;
  onEaten: () => void;
}) {
  const swing = useSharedValue(0);
  const fall = useSharedValue(0);
  useEffect(() => {
    swing.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [swing]);
  useEffect(() => {
    if (!dropping) return;
    fall.value = withSequence(
      withTiming(-0.06, { duration: 160 }),
      withTiming(1, { duration: 620, easing: Easing.in(Easing.quad) }, (done) => {
        if (done) runOnJS(onEaten)();
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dropping]);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: dropTo * fall.value },
      { rotate: `${(1 - fall.value) * (-8 + 16 * swing.value) + fall.value * 90}deg` },
      { scale: 1 - 0.55 * Math.max(0, fall.value) },
    ],
    opacity: fall.value > 0.92 ? 0 : 1,
  }));
  const line = useAnimatedStyle(() => ({ opacity: dropping ? 0 : 1 }));

  return (
    <Animated.View entering={FadeInDown.springify().damping(12)} style={[styles.fishWrap, { top }]}>
      <Animated.View style={[styles.string, line]} />
      <Animated.View style={[{ alignItems: 'center' }, style]}>
        <Svg width={150} height={84} viewBox="0 0 150 84">
          <Path d="M10 42 C30 6 92 2 120 34 L146 14 L142 42 L146 70 L120 50 C92 82 30 78 10 42 Z" fill={color} />
          <Path d="M58 22 C70 16 84 16 92 22 L84 30 C76 26 66 26 58 30 Z" fill="#FFFFFF" fillOpacity={0.35} />
          <Circle cx={36} cy={38} r={7} fill="#FFFFFF" />
          <Circle cx={37} cy={38} r={4} fill="#1F2433" />
        </Svg>
        <View style={[styles.tag, { borderColor: color }]}>
          <T size={26} weight="fun" color={color}>
            {word}
          </T>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fishWrap: { position: 'absolute', alignItems: 'center', zIndex: 2 },
  string: { width: 3, height: 26, backgroundColor: '#94A3B8', marginBottom: -4 },
  tag: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 3,
    paddingHorizontal: 14,
    paddingVertical: 2,
    marginTop: -6,
  },
  belly: { position: 'absolute', flexDirection: 'row', gap: 10 },
  pip: { width: 26, height: 14, borderRadius: 7 },
});
