// Sentence Scramble: a picture and a jumble of word cards. Tap the cards in order to build the
// sentence on the strip (a wrong card wobbles back), then read the whole sentence out loud.
// Build 4 sentences to win the badge.

import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Bouncy } from '@/components/app/glass';
import { Icon, T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { Sparkles, WobbleTile, WordPicture } from '@/components/games/word-art';
import { GameInfo } from '@/constants/games';
import { shuffle } from '@/lib/game-words';

const COUNT = 4;
const SENTENCES: { text: string; pic: string }[] = [
  { text: 'The cat is big.', pic: 'cat' },
  { text: 'I see the sun.', pic: 'sun' },
  { text: 'My dog can run.', pic: 'dog' },
  { text: 'The frog can hop.', pic: 'frog' },
  { text: 'A duck can swim.', pic: 'duck' },
  { text: 'I like my hat.', pic: 'hat' },
  { text: 'The fish is red.', pic: 'fish' },
  { text: 'We ride the bus.', pic: 'bus' },
  { text: 'The kite is up.', pic: 'kite' },
];
const CARD_COLORS = ['#14B8A6', '#8B5CF6', '#F97316', '#EC4899', '#3B82F6'];

type Card = { word: string; color: string; used: boolean; nope: number };

const pickSentences = () => shuffle(SENTENCES).slice(0, COUNT);
function jumble(text: string): Card[] {
  const words = text.split(' ');
  let order = shuffle(words.map((_, i) => i));
  for (let i = 0; i < 5 && order.every((v, j) => v === j); i++) order = shuffle(order);
  return order.map((i, k) => ({ word: words[i], color: CARD_COLORS[k % CARD_COLORS.length], used: false, nope: 0 }));
}

export default function SentenceScramble({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Tap the words in order to build the sentence!');
  const [list, setList] = useState(pickSentences);
  const [index, setIndex] = useState(0);
  const s = list[Math.min(index, COUNT - 1)];
  const words = s.text.split(' ');
  const [cards, setCards] = useState<Card[]>(() => jumble(list[0].text));
  const [built, setBuilt] = useState<string[]>([]);
  const [burst, setBurst] = useState(0);
  const [won, setWon] = useState(false);

  const done = built.length >= words.length;
  const pic = Math.min(area.height * 0.32, 280);
  const cardH = Math.max(76, Math.min(110, area.height * 0.11));
  const fs = Math.min(46, area.width / 20, cardH * 0.45);

  const begin = (l: typeof list, i: number) => {
    setCards(jumble(l[i].text));
    setBuilt([]);
  };

  const reset = () => {
    const l = pickSentences();
    setList(l);
    setIndex(0);
    begin(l, 0);
    setWon(false);
    fin.say('New sentences to build!', 'wave');
  };

  const tap = (i: number) => {
    if (cards[i].used || done) return;
    if (cards[i].word === words[built.length]) {
      setCards((cs) => cs.map((c, j) => (j === i ? { ...c, used: true } : c)));
      const next = [...built, cards[i].word];
      setBuilt(next);
      if (next.length >= words.length) {
        setBurst((b) => b + 1);
        fin.say('You built it! Now read it out loud!', 'surprised');
      }
    } else {
      setCards((cs) => cs.map((c, j) => (j === i ? { ...c, nope: c.nope + 1 } : c)));
      fin.say(built.length === 0 ? 'Which word starts the sentence?' : 'Hmm, what comes next?', 'thinking');
    }
  };

  const clear = () => {
    setCards((cs) => cs.map((c) => ({ ...c, used: false })));
    setBuilt([]);
  };

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const n = index + 1;
    setIndex(n);
    setBurst((b) => b + 1);
    if (n >= COUNT) {
      fin.cheer('Super sentence builder!');
      setTimeout(() => setWon(true), 900);
      return;
    }
    fin.cheer('Great reading!');
    setTimeout(() => begin(list, n), 800);
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${Math.min(index, COUNT)} / ${COUNT}`}
      scene={<NotebookScene w={area.fullWidth} h={area.fullHeight} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={done && index < COUNT ? 'it!' : null}
            enabled={done && index < COUNT}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={index >= COUNT ? 'All done!' : 'Build the sentence!'}
          />
        )
      }>
      <View style={[styles.board, { width: area.width, height: area.height }]}>
        <Stars filled={Math.min(index, COUNT)} />

        <Animated.View
          key={`${index}-${s.pic}`}
          entering={ZoomIn.springify().damping(11)}
          style={[styles.picCard, { width: pic, height: pic }]}>
          <WordPicture word={s.pic} size={pic * 0.84} />
        </Animated.View>

        {/* the sentence strip, like a line in a notebook */}
        <View style={[styles.strip, done && styles.stripDone]}>
          <View style={styles.stripLine} />
          {words.map((w, i) => (
            <View
              key={`${index}-${i}`}
              style={[styles.blank, { minWidth: fs * 2.6, height: cardH - 10 }, built[i] ? styles.blankFull : null]}>
              {built[i] ? (
                <Animated.View entering={ZoomIn.springify().damping(9)}>
                  <T size={fs} weight="title" color="#0F766E">
                    {built[i]}
                  </T>
                </Animated.View>
              ) : (
                <T size={fs * 0.7} weight="heavy" color="#94A3B8">
                  {i + 1}
                </T>
              )}
            </View>
          ))}
          <Sparkles trigger={burst} size={480} />
        </View>
        {done ? (
          <Animated.View entering={FadeIn} style={styles.readHint}>
            <Icon name="mic" size={26} color="#0F766E" strokeWidth={2.6} />
            <T size={24} weight="heavy" color="#0F766E">
              Read it: “{s.text}”
            </T>
          </Animated.View>
        ) : null}

        <View style={styles.cards}>
          {cards.map((c, i) => (
            <WobbleTile
              key={`${index}-${i}`}
              nope={c.nope}
              onPress={c.used || done ? undefined : () => tap(i)}
              label={c.word}
              style={[
                styles.card,
                {
                  height: cardH,
                  minWidth: fs * 3,
                  borderColor: c.color,
                  opacity: c.used ? 0.25 : 1,
                },
              ]}>
              <View style={[styles.cardTab, { backgroundColor: c.color }]} />
              <T size={fs} weight="title" color="#1F2433">
                {c.word}
              </T>
            </WobbleTile>
          ))}
        </View>

        {built.length > 0 && !done ? (
          <Bouncy waitForFlip={false} onPress={clear} accessibilityLabel="Start this sentence over" style={styles.undo}>
            <View style={styles.undoInner}>
              <Icon name="back" size={20} color="#0F766E" strokeWidth={2.6} />
              <T size={15} weight="heavy" color="#0F766E">
                Start over
              </T>
            </View>
          </Bouncy>
        ) : null}
      </View>
    </GameStage>
  );
}

/** The whole screen is a pastel page of lined notebook paper. */
function NotebookScene({ w, h }: { w: number; h: number }) {
  const lines = Array.from({ length: Math.ceil(h / 56) }, (_, i) => 120 + i * 56).filter((y) => y < h);
  return (
    <>
      <LinearGradient colors={['#CCFBF1', '#E0F2FE', '#EDE9FE']} style={StyleSheet.absoluteFill} />
      <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
        {lines.map((y) => (
          <Path key={y} d={`M0 ${y} H${w}`} stroke="#7DD3FC" strokeOpacity={0.35} strokeWidth={2} />
        ))}
        <Path d={`M64 0 V${h}`} stroke="#FCA5A5" strokeOpacity={0.6} strokeWidth={3} />
      </Svg>
    </>
  );
}

function Stars({ filled }: { filled: number }) {
  return (
    <View style={styles.stars}>
      {Array.from({ length: COUNT }, (_, i) => (
        <Svg key={i} width={44} height={44} viewBox="0 0 24 24">
          <Path
            d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9Z"
            fill={i < filled ? '#FACC15' : '#FFFFFF'}
            stroke={i < filled ? '#EAB308' : '#CBD5E1'}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
        </Svg>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { alignItems: 'center', justifyContent: 'space-evenly' },
  stars: { position: 'absolute', top: 0, right: 0, flexDirection: 'row', gap: 4 },
  picCard: {
    borderRadius: 36,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#5EEAD4',
  },
  strip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderWidth: 3,
    borderColor: '#99F6E4',
  },
  stripDone: { borderColor: '#14B8A6', backgroundColor: '#F0FDFA' },
  stripLine: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: 16,
    height: 2,
    backgroundColor: '#FCA5A5',
    opacity: 0.6,
  },
  blank: {
    borderRadius: 16,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  blankFull: { borderStyle: 'solid', borderColor: '#5EEAD4', backgroundColor: '#CCFBF1' },
  readHint: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 18 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 4,
    paddingHorizontal: 28,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#1A1F3A',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
  },
  cardTab: { position: 'absolute', top: 0, left: 0, right: 0, height: 10 },
  undo: { position: 'absolute', bottom: 0, left: 0 },
  undoInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    paddingHorizontal: 18,
    minHeight: 64,
  },
});
