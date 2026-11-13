// Memory Match: 12 face-down cards, each with a word on its back. Tap a card and say its word to
// flip it over and see its picture. Find all 6 matching picture pairs to win the badge.

import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

import { Bouncy } from '@/components/app/glass';
import { T } from '@/components/app/ui';
import { GLYPHS, GlyphKey } from '@/components/characters/glyphs';
import {
  type AreaSize,
  GameStage,
  MicButton,
  PermissionNote,
  useAreaSize,
  useFinMood,
  useSayWord,
} from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords, shuffle } from '@/lib/game-words';

const PICTURES: { glyph: GlyphKey; color: string }[] = [
  { glyph: 'fish', color: '#14B8A6' },
  { glyph: 'star', color: '#F59E0B' },
  { glyph: 'heart', color: '#EC4899' },
  { glyph: 'rocket', color: '#8B5CF6' },
  { glyph: 'snowflake', color: '#0EA5E9' },
  { glyph: 'balloon', color: '#E5484D' },
  { glyph: 'kite', color: '#22A55B' },
  { glyph: 'music', color: '#F97316' },
];

const GAP = 18;

type Card = { word: string; pic: number; up: boolean; matched: boolean };

function deal(): Card[] {
  const pics = shuffle(PICTURES.map((_, i) => i)).slice(0, 6);
  const words = pickWords(12);
  return shuffle([...pics, ...pics]).map((pic, i) => ({ word: words[i], pic, up: false, matched: false }));
}

export default function MemoryMatch({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Tap a card and say its word to flip it!');
  const [cards, setCards] = useState<Card[]>(deal);
  const [sel, setSel] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [won, setWon] = useState(false);

  const pairs = cards.filter((c) => c.matched).length / 2;
  // 4 × 3 cards filling the play rect.
  const w = Math.floor(Math.min((area.width - GAP * 3) / 4, (area.height - GAP * 2) / 3 / 1.2));
  const h = Math.floor(Math.min(w * 1.2, (area.height - GAP * 2) / 3));

  const reset = useCallback(() => {
    setCards(deal());
    setSel(null);
    setBusy(false);
    setWon(false);
    fin.say('New cards! Find the pairs.', 'wave');
  }, [fin]);

  const onResult = (said: boolean) => {
    if (sel === null) return;
    if (!said) return fin.retry();
    const flipped = cards.map((c, i) => (i === sel ? { ...c, up: true } : c));
    setCards(flipped);
    setSel(null);
    const open = flipped.map((c, i) => (c.up && !c.matched ? i : -1)).filter((i) => i >= 0);
    if (open.length < 2) return fin.cheer('Now find its match!');
    const [a, b] = open;
    setBusy(true);
    if (flipped[a].pic === flipped[b].pic) {
      setTimeout(() => {
        const next = flipped.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c));
        setCards(next);
        setBusy(false);
        if (next.every((c) => c.matched)) {
          fin.cheer('You found them all!');
          setTimeout(() => setWon(true), 800);
        } else fin.cheer('A match!');
      }, 700);
    } else {
      fin.say('Not a match — remember where they are!', 'thinking');
      setTimeout(() => {
        setCards((cs) => cs.map((c, i) => (i === a || i === b ? { ...c, up: false } : c)));
        setBusy(false);
      }, 1500);
    }
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${pairs} / 6`}
      scene={<StarrySky area={area} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={sel !== null ? cards[sel].word : null}
            enabled={!busy}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint="Tap a card!"
          />
        )
      }>
      <View style={[styles.grid, { width: w * 4 + GAP * 3 }]}>
        {cards.map((c, i) => (
          <FlipCard
            key={i}
            card={c}
            w={w}
            h={h}
            selected={sel === i}
            onPress={!c.up && !busy && !voice.listening ? () => setSel(i) : undefined}
          />
        ))}
      </View>
    </GameStage>
  );
}

function FlipCard({
  card,
  w,
  h,
  selected,
  onPress,
}: {
  card: Card;
  w: number;
  h: number;
  selected: boolean;
  onPress?: () => void;
}) {
  const turn = useSharedValue(card.up ? 1 : 0);
  useEffect(() => {
    turn.value = withTiming(card.up ? 1 : 0, { duration: 420 });
  }, [card.up, turn]);
  const back = useAnimatedStyle(() => ({
    opacity: turn.value < 0.5 ? 1 : 0,
    transform: [{ perspective: 800 }, { rotateY: `${interpolate(turn.value, [0, 1], [0, 180])}deg` }],
  }));
  const face = useAnimatedStyle(() => ({
    opacity: turn.value >= 0.5 ? 1 : 0,
    transform: [{ perspective: 800 }, { rotateY: `${interpolate(turn.value, [0, 1], [-180, 0])}deg` }],
  }));
  const pic = PICTURES[card.pic];

  return (
    <Bouncy
      waitForFlip={false}
      onPress={onPress}
      disabled={!onPress}
      accessibilityLabel={card.up ? pic.glyph : card.word}>
      <View style={{ width: w, height: h }}>
        <Animated.View style={[styles.card, styles.back, selected && { borderColor: '#E8724A', borderWidth: 5 }, back]}>
          <View style={styles.backPattern}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={[styles.backDot, { opacity: 0.25 + i * 0.15 }]} />
            ))}
          </View>
          <T size={Math.min(48, w / 4.6)} weight="title" color="#FFFFFF">
            {card.word}
          </T>
        </Animated.View>
        <Animated.View
          style={[
            styles.card,
            { backgroundColor: card.matched ? `${pic.color}22` : '#FFFFFF', borderColor: pic.color },
            face,
          ]}>
          <Svg width={w * 0.55} height={w * 0.55} viewBox="0 0 24 24">
            <G fill="none" stroke={pic.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              {GLYPHS[pic.glyph].map((d) => (
                <Path key={d} d={d} />
              ))}
            </G>
          </Svg>
          {card.matched ? (
            <T size={Math.max(14, w * 0.08)} weight="heavy" color={pic.color}>
              MATCH!
            </T>
          ) : null}
        </Animated.View>
      </View>
    </Bouncy>
  );
}

/** A soft twilight sky filling the whole screen, sprinkled with twinkly stars and a moon. */
function StarrySky({ area }: { area: AreaSize }) {
  const W = area.fullWidth;
  const H = area.fullHeight;
  // Deterministic sprinkle so the stars don't jump around on re-render.
  const stars = Array.from({ length: 34 }, (_, i) => ({
    x: ((i * 397) % 1000) / 1000,
    y: ((i * 611) % 1000) / 1000,
    r: 2 + (i % 3) * 1.5,
  }));
  return (
    <>
      <LinearGradient colors={['#C7D2FE', '#E9D5FF', '#FBCFE8']} style={StyleSheet.absoluteFill} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Circle cx={W * 0.9} cy={H * 0.14} r={54} fill="#FFFFFF" fillOpacity={0.85} />
        <Circle cx={W * 0.9 + 20} cy={H * 0.14 - 12} r={48} fill="#D8CCFB" />
        {stars.map((st, i) => (
          <Circle key={i} cx={st.x * W} cy={st.y * H} r={st.r} fill="#FFFFFF" fillOpacity={0.55 + (i % 4) * 0.1} />
        ))}
        <Path
          d={`M0 ${H * 0.86} Q${W * 0.3} ${H * 0.8} ${W * 0.6} ${H * 0.86} T${W} ${H * 0.84} V${H} H0 Z`}
          fill="#F5B8DA"
          fillOpacity={0.6}
        />
      </Svg>
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  card: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 22,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backfaceVisibility: 'hidden',
    gap: 6,
  },
  back: { backgroundColor: '#8B5CF6', borderColor: '#7C3AED' },
  backPattern: { position: 'absolute', top: 16, flexDirection: 'row', gap: 8 },
  backDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#FFFFFF' },
});
