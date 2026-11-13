// Scrapbook Sort: an open scrapbook with two pages — "Begins with B" and "Begins with C" (or
// another pair of sounds). Say the name of the picture on top of the pile, then tap the page for
// its first sound; it gets taped into the next slot. Fill both pages (8 pictures) to win.

import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { G, Line, Path, Rect } from 'react-native-svg';

import { Bouncy } from '@/components/app/glass';
import { T } from '@/components/app/ui';
import { GLYPHS, GlyphKey } from '@/components/characters/glyphs';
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
import { shuffle } from '@/lib/game-words';

type Pic = { word: string; glyph: GlyphKey; color: string };
type SoundSet = { sounds: [string, string]; colors: [string, string]; pics: [Pic[], Pic[]] };

const SETS: SoundSet[] = [
  {
    sounds: ['B', 'C'],
    colors: ['#3B82F6', '#F97316'],
    pics: [
      [
        { word: 'balloon', glyph: 'balloon', color: '#E5484D' },
        { word: 'book', glyph: 'book', color: '#8B5CF6' },
        { word: 'box', glyph: 'box', color: '#B45309' },
        { word: 'bridge', glyph: 'bridge', color: '#0EA5E9' },
        { word: 'bubbles', glyph: 'bubbles', color: '#14B8A6' },
      ],
      [
        { word: 'candy', glyph: 'candy', color: '#EC4899' },
        { word: 'card', glyph: 'card', color: '#E5484D' },
        { word: 'cloud', glyph: 'cloud', color: '#38BDF8' },
        { word: 'city', glyph: 'city', color: '#475569' },
        { word: 'compass', glyph: 'compass', color: '#22A55B' },
      ],
    ],
  },
  {
    sounds: ['S', 'P'],
    colors: ['#22A55B', '#8B5CF6'],
    pics: [
      [
        { word: 'star', glyph: 'star', color: '#F59E0B' },
        { word: 'snowman', glyph: 'snowman', color: '#38BDF8' },
        { word: 'sled', glyph: 'sled', color: '#E5484D' },
        { word: 'scissors', glyph: 'scissors', color: '#475569' },
        { word: 'sprout', glyph: 'sprout', color: '#22A55B' },
      ],
      [
        { word: 'pin', glyph: 'pin', color: '#E5484D' },
        { word: 'pencil', glyph: 'pencil', color: '#F59E0B' },
        { word: 'planet', glyph: 'planet', color: '#8B5CF6' },
        { word: 'pawn', glyph: 'pawn', color: '#1F2433' },
        { word: 'pot', glyph: 'pot', color: '#F97316' },
      ],
    ],
  },
  {
    sounds: ['G', 'K'],
    colors: ['#14B8A6', '#E5484D'],
    pics: [
      [
        { word: 'gift', glyph: 'gift', color: '#EC4899' },
        { word: 'gem', glyph: 'gem', color: '#8B5CF6' },
        { word: 'globe', glyph: 'globe', color: '#0EA5E9' },
        { word: 'guitar', glyph: 'guitar', color: '#B45309' },
      ],
      [
        { word: 'kite', glyph: 'kite', color: '#F97316' },
        { word: 'key', glyph: 'key', color: '#F59E0B' },
        { word: 'kart', glyph: 'kart', color: '#E5484D' },
        { word: 'kitten', glyph: 'paw', color: '#B45309' },
      ],
    ],
  },
];
const PER_PAGE = 4;

type Card = Pic & { page: 0 | 1 };

function deal(prev?: SoundSet) {
  const set = pick(SETS.filter((s) => s !== prev));
  const cards: Card[] = shuffle([
    ...shuffle(set.pics[0])
      .slice(0, PER_PAGE)
      .map((p) => ({ ...p, page: 0 as const })),
    ...shuffle(set.pics[1])
      .slice(0, PER_PAGE)
      .map((p) => ({ ...p, page: 1 as const })),
  ]);
  return { set, cards };
}

export default function ScrapbookSort({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the picture’s name, then stick it on the right page!');
  const [{ set, cards }, setDeal] = useState(() => deal());
  const [index, setIndex] = useState(0);
  const [said, setSaid] = useState(false);
  const [placed, setPlaced] = useState<[Card[], Card[]]>([[], []]);
  const [shakePage, setShakePage] = useState<number | null>(null);
  const [won, setWon] = useState(false);

  const current = cards[index];
  const trayH = Math.min(240, area.height * 0.26);
  const bookW = Math.min(area.width - 10, 1200);
  const pageW = (bookW - 36) / 2;
  const bookH = Math.min(area.height - trayH - 20, pageW * 1.25);
  const slot = Math.min((pageW - 60) / 2, (bookH - 130) / 2);

  const reset = useCallback(() => {
    setDeal(deal(set));
    setIndex(0);
    setSaid(false);
    setPlaced([[], []]);
    setWon(false);
    fin.say('A fresh scrapbook! Let’s fill it.', 'wave');
  }, [fin, set]);

  const onResult = (ok: boolean) => {
    if (!ok) return fin.retry();
    setSaid(true);
    fin.say(`"${current.word}" — what sound does it start with?`, 'thinking');
  };

  const choose = (page: 0 | 1) => {
    if (!said || !current) return;
    if (page !== current.page) {
      setShakePage(page);
      setTimeout(() => setShakePage(null), 500);
      return fin.say(`Say it slowly: "${current.word}"… which sound comes first?`, 'encourage');
    }
    const next: [Card[], Card[]] = [placed[0], placed[1]];
    next[page] = [...next[page], current];
    setPlaced(next);
    setSaid(false);
    const n = index + 1;
    setIndex(n);
    if (n >= cards.length) {
      fin.cheer('Your scrapbook is full!');
      setTimeout(() => setWon(true), 1000);
    } else fin.cheer(`"${current.word}" begins with ${set.sounds[page]}!`);
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${index} / ${cards.length}`}
      scene={<CraftTable width={area.fullWidth} height={area.fullHeight} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={current && !said ? current.word : null}
            enabled={!!current && !said}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={current ? 'Now tap its page!' : 'All done!'}
          />
        )
      }>
      <View style={{ alignItems: 'center', gap: 14 }}>
        <View style={[styles.book, { width: bookW, height: bookH }]}>
          {[0, 1].map((p) => (
            <Page
              key={p}
              width={pageW}
              height={bookH - 24}
              sound={set.sounds[p]}
              color={set.colors[p]}
              cards={placed[p]}
              slot={slot}
              glow={said}
              shake={shakePage === p}
              onPress={() => choose(p as 0 | 1)}
            />
          ))}
          <View style={styles.spine}>
            {Array.from({ length: 7 }, (_, i) => (
              <View key={i} style={styles.ring} />
            ))}
          </View>
        </View>

        <View style={[styles.pile, { width: bookW, height: trayH }]}>
          {cards.slice(index, index + 5).map((c, i) => (
            <View
              key={c.word}
              style={{ marginLeft: i === 0 ? 0 : -trayH * 0.38, zIndex: 10 - i, opacity: i === 0 ? 1 : 0.85 }}>
              <PicCard
                pic={c}
                size={i === 0 ? trayH - 20 : trayH - 50}
                lifted={i === 0}
                tilt={i === 0 ? 0 : i % 2 ? 6 : -6}
                glow={i === 0 && said}
              />
            </View>
          ))}
        </View>
      </View>
    </GameStage>
  );
}

function Page({
  width,
  height,
  sound,
  color,
  cards,
  slot,
  glow,
  shake,
  onPress,
}: {
  width: number;
  height: number;
  sound: string;
  color: string;
  cards: Card[];
  slot: number;
  glow: boolean;
  shake: boolean;
  onPress: () => void;
}) {
  const s = useSharedValue(0);
  useEffect(() => {
    if (shake)
      s.value = withSequence(
        withTiming(-5, { duration: 60 }),
        withTiming(5, { duration: 80 }),
        withSpring(0, { damping: 5 })
      );
  }, [shake, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${s.value}deg` }] }));

  return (
    <Bouncy waitForFlip={false} onPress={onPress} disabled={!glow} accessibilityLabel={`Begins with ${sound}`}>
      <Animated.View style={[styles.page, { width, height, borderColor: glow ? color : '#E7DCC8' }, style]}>
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          {Array.from({ length: Math.floor(height / 28) }, (_, i) => (
            <Line
              key={i}
              x1={14}
              x2={width - 14}
              y1={40 + i * 28}
              y2={40 + i * 28}
              stroke="#E9DFCC"
              strokeWidth={1.5}
            />
          ))}
        </Svg>
        <View style={[styles.header, { backgroundColor: color }]}>
          <T size={20} weight="heavy" color="#FFFFFF">
            Begins with
          </T>
          <T size={44} weight="fun" color="#FFFFFF">
            {sound}
            {sound.toLowerCase()}
          </T>
        </View>
        <View style={styles.slots}>
          {Array.from({ length: PER_PAGE }, (_, i) => {
            const c = cards[i];
            return (
              <View key={i} style={[styles.slot, { width: slot, height: slot * 1.08 }]}>
                {c ? (
                  <Animated.View entering={ZoomIn.springify().damping(9)}>
                    <PicCard pic={c} size={slot} tilt={i % 2 ? 4 : -4} taped />
                  </Animated.View>
                ) : (
                  <View style={[styles.empty, { borderColor: `${color}66` }]} />
                )}
              </View>
            );
          })}
        </View>
      </Animated.View>
    </Bouncy>
  );
}

function PicCard({
  pic,
  size,
  tilt = 0,
  taped = false,
  lifted = false,
  glow = false,
}: {
  pic: Pic;
  size: number;
  tilt?: number;
  taped?: boolean;
  lifted?: boolean;
  glow?: boolean;
}) {
  return (
    <View
      style={[
        styles.card,
        { width: size, height: size * 1.08, transform: [{ rotate: `${tilt}deg` }] },
        lifted && styles.lifted,
        glow && { borderColor: '#E8724A', borderWidth: 4 },
      ]}>
      <View style={[styles.picBox, { backgroundColor: `${pic.color}1A` }]}>
        <Svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24">
          <G fill="none" stroke={pic.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            {GLYPHS[pic.glyph].map((d) => (
              <Path key={d} d={d} />
            ))}
          </G>
        </Svg>
      </View>
      <T size={Math.max(12, size * 0.13)} weight="bold" color="#3B3550" numberOfLines={1}>
        {pic.word}
      </T>
      {taped ? (
        <Animated.View entering={FadeIn.delay(250)} style={styles.tapeWrap} pointerEvents="none">
          <Svg width={size * 0.5} height={22}>
            <Rect x={0} y={0} width={size * 0.5} height={22} fill="#FDE68A" opacity={0.85} rx={2} />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** The craft table the scrapbook lies on, edge to edge: warm wood planks with a few craft bits. */
function CraftTable({ width, height }: { width: number; height: number }) {
  const plank = 120;
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
      <Rect width={width} height={height} fill="#E9C995" />
      {Array.from({ length: Math.ceil(height / plank) }, (_, i) => (
        <G key={i}>
          <Rect y={i * plank} width={width} height={plank} fill={i % 2 ? '#E3BF87' : '#EDCF9F'} />
          <Line x1={0} x2={width} y1={i * plank} y2={i * plank} stroke="#C99A5B" strokeWidth={3} />
          <Path
            d={`M${(i * 211) % width} ${i * plank + 40} q60 -14 120 0 t120 0`}
            stroke="#D6AC72"
            strokeWidth={3}
            fill="none"
          />
          <Path
            d={`M${(i * 389 + 500) % width} ${i * plank + 80} q50 10 100 0 t100 0`}
            stroke="#D6AC72"
            strokeWidth={2.5}
            fill="none"
          />
        </G>
      ))}
      {/* washi tape strips in the corners */}
      <Rect
        x={width - 170}
        y={height - 70}
        width={140}
        height={30}
        fill="#F9A8D4"
        opacity={0.8}
        transform={`rotate(-12 ${width - 100} ${height - 55})`}
      />
      <Rect
        x={30}
        y={height - 90}
        width={130}
        height={28}
        fill="#93C5FD"
        opacity={0.8}
        transform={`rotate(10 95 ${height - 76})`}
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  book: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#8B5A2B',
    borderRadius: 28,
    padding: 12,
    shadowColor: '#3B2410',
    shadowOpacity: 0.3,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
  },
  spine: { position: 'absolute', left: '50%', marginLeft: -10, top: 24, bottom: 24, justifyContent: 'space-between' },
  ring: { width: 20, height: 12, borderRadius: 6, backgroundColor: '#CBD5E1', borderWidth: 2, borderColor: '#94A3B8' },
  page: { backgroundColor: '#FFFBF0', borderRadius: 18, borderWidth: 4, overflow: 'hidden', alignItems: 'center' },
  header: { marginTop: 14, borderRadius: 16, paddingHorizontal: 22, paddingVertical: 4, alignItems: 'center' },
  slots: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignContent: 'center',
    gap: 14,
    padding: 10,
  },
  slot: { alignItems: 'center', justifyContent: 'center' },
  empty: { width: '86%', height: '86%', borderRadius: 14, borderWidth: 3, borderStyle: 'dashed' },
  pile: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 8,
    alignItems: 'center',
    gap: 2,
    borderWidth: 2,
    borderColor: '#EDE4D3',
    shadowColor: '#3B2410',
    shadowOpacity: 0.15,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
  },
  lifted: { shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 8 } },
  picBox: { flex: 1, alignSelf: 'stretch', borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tapeWrap: { position: 'absolute', top: -10, transform: [{ rotate: '-6deg' }] },
});
