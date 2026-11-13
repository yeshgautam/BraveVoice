// Flash Cards: a deck of 8 big picture cards. Tap the deck to flip the top card (3D flip), say the
// word on it, and the card zooms over to the "done" pile. Get through the deck to win the badge.

import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Bouncy } from '@/components/app/glass';
import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { PICTURE_WORDS, Sparkles, WordPicture } from '@/components/games/word-art';
import { GameInfo } from '@/constants/games';
import { shuffle } from '@/lib/game-words';

const COUNT = 8;
const CARD_COLORS = ['#F97316', '#3B82F6', '#22C55E', '#EC4899', '#8B5CF6', '#14B8A6', '#E5484D', '#F59E0B'];
const deal = () => shuffle(PICTURE_WORDS).slice(0, COUNT);

export default function FlashCards({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Tap the deck to flip a card!');
  const [words, setWords] = useState(deal);
  const [done, setDone] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [round, setRound] = useState(0);
  const [won, setWon] = useState(false);
  const [burst, setBurst] = useState(0);

  const cardH = Math.min(area.height - 70, 760);
  const cardW = Math.min(cardH * 0.74, (area.width - 80) * 0.6);
  const pileW = cardW * 0.42;
  // The tabletop starts a little below the middle of the deck (in screen points).
  const tableY = area.y + area.height / 2 + cardH * 0.18;

  const reset = useCallback(() => {
    setWords(deal());
    setDone(0);
    setFlipped(false);
    setLeaving(false);
    setWon(false);
    setRound((r) => r + 1);
    fin.say('A fresh deck! Tap to flip.', 'wave');
  }, [fin]);

  const flip = () => {
    if (flipped || leaving || done >= COUNT) return;
    setFlipped(true);
    fin.say('What is it? Say it out loud!', 'lookAt');
  };

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    setBurst((b) => b + 1);
    setLeaving(true);
    fin.cheer();
  };

  const landed = () => {
    const n = done + 1;
    setDone(n);
    setFlipped(false);
    setLeaving(false);
    if (n >= COUNT) {
      fin.cheer('You did the whole deck!');
      setTimeout(() => setWon(true), 600);
    }
  };

  const left = COUNT - done;
  const color = CARD_COLORS[done % CARD_COLORS.length];

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${done} / ${COUNT}`}
      scene={<Playroom width={area.fullWidth} height={area.fullHeight} tableY={tableY} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={flipped && !leaving ? words[done] : null}
            enabled={flipped && !leaving}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={done >= COUNT ? 'All done!' : 'Flip a card!'}
          />
        )
      }>
      <View style={[styles.table, { width: area.width, height: area.height }]}>
        {/* the deck */}
        <View style={{ alignItems: 'center', gap: 14 }}>
          <View style={{ width: cardW, height: cardH }}>
            {Array.from({ length: Math.max(0, Math.min(left - 1, 4)) }, (_, i) => (
              <View
                key={i}
                style={[
                  styles.stackCard,
                  {
                    width: cardW,
                    height: cardH,
                    transform: [{ translateY: (i + 1) * 6 }, { rotate: `${(i % 2 ? 1 : -1) * (i + 1)}deg` }],
                  },
                ]}
              />
            ))}
            {left > 0 ? (
              <FlipCard
                key={`${round}-${done}`}
                word={words[done]}
                color={color}
                w={cardW}
                h={cardH}
                up={flipped}
                leaving={leaving}
                flyX={area.width * 0.3}
                onFlip={flip}
                onLanded={landed}
              />
            ) : null}
            <Sparkles trigger={burst} size={cardW * 1.4} />
          </View>
          <T size={24} weight="heavy" color="#9A3412">
            {left > 0 ? `${left} card${left === 1 ? '' : 's'} left` : 'Deck done!'}
          </T>
        </View>
        {/* the done pile */}
        <View style={[styles.pile, { width: pileW + 24 }]}>
          <T size={22} weight="heavy" color="#9A3412">
            DONE
          </T>
          <View style={{ width: pileW, height: pileW * 1.35 }}>
            {done === 0 ? (
              <View style={[styles.pileEmpty, { width: pileW, height: pileW * 1.35 }]} />
            ) : (
              Array.from({ length: Math.min(done, 6) }, (_, i) => {
                const wi = done - Math.min(done, 6) + i;
                return (
                  <View
                    key={wi}
                    style={[
                      styles.miniCard,
                      {
                        width: pileW,
                        height: pileW * 1.35,
                        borderColor: CARD_COLORS[wi % CARD_COLORS.length],
                        transform: [{ rotate: `${((wi * 37) % 13) - 6}deg` }, { translateY: -i * 3 }],
                      },
                    ]}>
                    <WordPicture word={words[wi]} size={pileW * 0.7} />
                  </View>
                );
              })
            )}
          </View>
          <T size={52} weight="fun" color="#EA580C">
            {done}
          </T>
        </View>
      </View>
    </GameStage>
  );
}

/** A cozy playroom: warm wall with soft dots and a wooden tabletop running along the bottom of the screen. */
function Playroom({ width: W, height: H, tableY }: { width: number; height: number; tableY: number }) {
  const t = Math.min(tableY, H - 80);
  return (
    <>
      <LinearGradient colors={['#FFF7ED', '#FFEDD5']} style={StyleSheet.absoluteFill} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        {Array.from({ length: Math.ceil(W / 90) * Math.ceil(t / 90) }, (_, i) => {
          const perRow = Math.ceil(W / 90);
          const row = Math.floor(i / perRow);
          const col = i % perRow;
          return (
            <Circle
              key={i}
              cx={col * 90 + (row % 2 ? 45 : 0) + 20}
              cy={row * 90 + 30}
              r={6}
              fill="#FDBA74"
              opacity={0.25}
            />
          );
        })}
        <Rect x={0} y={t} width={W} height={H - t} fill="#E8B07A" />
        <Rect x={0} y={t} width={W} height={14} fill="#F5C99A" />
        {Array.from({ length: 5 }, (_, i) => (
          <Rect key={i} x={0} y={t + 40 + i * ((H - t - 40) / 5)} width={W} height={3} fill="#C98B55" opacity={0.35} />
        ))}
      </Svg>
    </>
  );
}

function FlipCard({
  word,
  color,
  w,
  h,
  up,
  leaving,
  flyX,
  onFlip,
  onLanded,
}: {
  word: string;
  color: string;
  w: number;
  h: number;
  up: boolean;
  leaving: boolean;
  flyX: number;
  onFlip: () => void;
  onLanded: () => void;
}) {
  const turn = useSharedValue(0);
  const fly = useSharedValue(0);
  const enter = useSharedValue(0);
  useEffect(() => {
    enter.value = withSpring(1, { damping: 12 });
  }, [enter]);
  useEffect(() => {
    turn.value = withTiming(up ? 1 : 0, { duration: 520, easing: Easing.out(Easing.back(1.4)) });
  }, [up, turn]);
  useEffect(() => {
    if (!leaving) return;
    fly.value = withSequence(
      withTiming(-0.08, { duration: 140 }),
      withTiming(1, { duration: 520, easing: Easing.in(Easing.cubic) }, (f) => {
        if (f) runOnJS(onLanded)();
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  const wrap = useAnimatedStyle(() => ({
    opacity: 1 - Math.max(0, fly.value - 0.85) * 6,
    transform: [
      { translateX: flyX * Math.max(0, fly.value) },
      { translateY: -60 * Math.sin(Math.PI * Math.max(0, fly.value)) },
      { rotate: `${fly.value * 18}deg` },
      { scale: (0.85 + 0.15 * enter.value) * (1 - 0.55 * Math.max(0, fly.value)) },
    ],
  }));
  const back = useAnimatedStyle(() => ({
    opacity: turn.value < 0.5 ? 1 : 0,
    transform: [{ perspective: 1000 }, { rotateY: `${interpolate(turn.value, [0, 1], [0, 180])}deg` }],
  }));
  const face = useAnimatedStyle(() => ({
    opacity: turn.value >= 0.5 ? 1 : 0,
    transform: [{ perspective: 1000 }, { rotateY: `${interpolate(turn.value, [0, 1], [-180, 0])}deg` }],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, wrap]}>
      <Bouncy waitForFlip={false} onPress={onFlip} disabled={up} accessibilityLabel={up ? word : 'Flip the card'}>
        <View style={{ width: w, height: h }}>
          <Animated.View style={[styles.card, { borderColor: color }, back]}>
            <LinearGradient colors={[color, `${color}CC`]} style={[StyleSheet.absoluteFill, { borderRadius: 30 }]} />
            <View style={[styles.backRing, { width: w * 0.55, height: w * 0.55, borderRadius: w * 0.275 }]}>
              <T size={w * 0.32} weight="fun" color="#FFFFFF">
                ?
              </T>
            </View>
            <T size={22} weight="heavy" color="#FFFFFF">
              TAP TO FLIP
            </T>
          </Animated.View>
          <Animated.View style={[styles.card, { borderColor: color, backgroundColor: '#FFFFFF' }, face]}>
            <View style={[styles.faceBand, { backgroundColor: `${color}22` }]} />
            <WordPicture word={word} size={w * 0.72} />
            <T size={Math.min(64, w * 0.2)} weight="fun" color={color}>
              {word}
            </T>
          </Animated.View>
        </View>
      </Bouncy>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  table: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },
  stackCard: {
    position: 'absolute',
    borderRadius: 30,
    backgroundColor: '#FED7AA',
    borderWidth: 4,
    borderColor: '#FDBA74',
  },
  card: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 30,
    borderWidth: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    backfaceVisibility: 'hidden',
    overflow: 'hidden',
    shadowColor: '#7C2D12',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
  },
  backRing: { borderWidth: 6, borderColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' },
  faceBand: { position: 'absolute', top: 0, left: 0, right: 0, height: '58%' },
  pile: { alignItems: 'center', gap: 10 },
  pileEmpty: { borderRadius: 18, borderWidth: 3, borderStyle: 'dashed', borderColor: '#FDBA74' },
  miniCard: {
    position: 'absolute',
    borderRadius: 18,
    borderWidth: 4,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
