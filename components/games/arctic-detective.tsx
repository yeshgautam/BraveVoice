// Arctic Detective: Detective Fin solves three tiny snow-village mysteries ("Who took the fish?").
// Each case has three animal suspects: tap one, then hold the mic and ask them the question in a
// full sentence ("Did you see the fish?"). They answer with a clue in a speech bubble. Once all three
// have been interviewed, tap who did it. A wrong guess is never wrong-wrong — that animal just shares
// another clue ("Not me! My flippers are big!"), so every case is always solvable. The culprit is
// always friendly (the seal pup took the fish for a surprise party). A smooth start or a nice long,
// steady question earns a detective star — bonus only. Solve all three cases to win.

import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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
import Svg, { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';

import { Icon, T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { shuffle } from '@/lib/game-words';

type Kind = 'seal' | 'walrus' | 'fox' | 'owl' | 'puffin' | 'hare';
type Item = 'fish' | 'scarf' | 'carrot';
type Suspect = {
  kind: Kind;
  name: string;
  /** The question the child asks (3–7 words). */
  ask: string;
  /** Their answer: a clue. */
  clue: string;
  /** If wrongly accused: why it wasn't them (another clue). Unused for the culprit. */
  alibi: string;
};
type Case = { title: string; item: Item; culprit: Kind; suspects: Suspect[]; reveal: string };

const CASES: Case[] = [
  {
    title: 'Who took the fish?',
    item: 'fish',
    culprit: 'seal',
    suspects: [
      {
        kind: 'walrus',
        name: 'Wally Walrus',
        ask: 'Did you see the fish?',
        clue: 'I saw tiny flipper prints in the snow!',
        alibi: 'Not me! My flippers are big, not tiny.',
      },
      {
        kind: 'fox',
        name: 'Frost Fox',
        ask: 'Where did the fish go?',
        clue: 'Someone was blowing up party balloons!',
        alibi: 'Not me! I have paws, not flippers.',
      },
      {
        kind: 'seal',
        name: 'Sunny Seal',
        ask: 'What are you doing today?',
        clue: "I'm getting ready for a big surprise!",
        alibi: '',
      },
    ],
    reveal: 'Sunny took the fish for a surprise party — and you are invited!',
  },
  {
    title: 'Who took the red scarf?',
    item: 'scarf',
    culprit: 'puffin',
    suspects: [
      {
        kind: 'owl',
        name: 'Hoot Owl',
        ask: 'Did you see the red scarf?',
        clue: 'Something red flew over the hill!',
        alibi: 'Not me! I was asleep all day long.',
      },
      {
        kind: 'hare',
        name: 'Hopper Hare',
        ask: 'Where were you this morning?',
        clue: 'I was hopping around. I cannot fly!',
        alibi: 'Not me! I can only hop, not fly.',
      },
      {
        kind: 'puffin',
        name: 'Pip Puffin',
        ask: 'How is your nest today?',
        clue: 'My nest is extra warm and cozy!',
        alibi: '',
      },
    ],
    reveal: 'Pip borrowed the scarf to keep her egg warm and cozy!',
  },
  {
    title: "Who took the snowman's nose?",
    item: 'carrot',
    culprit: 'hare',
    suspects: [
      {
        kind: 'walrus',
        name: 'Wally Walrus',
        ask: 'Did you see the carrot nose?',
        clue: 'I heard hop, hop, hop by the snowman!',
        alibi: 'Not me! I can not hop — I wiggle!',
      },
      {
        kind: 'fox',
        name: 'Frost Fox',
        ask: 'Who was near the snowman?',
        clue: 'I saw long, floppy ears behind it!',
        alibi: 'Not me! My ears are short and pointy.',
      },
      {
        kind: 'hare',
        name: 'Hopper Hare',
        ask: 'Do you like carrots?',
        clue: 'Carrots are my very favorite food!',
        alibi: '',
      },
    ],
    reveal: 'Hopper made carrot soup for everyone — and gave the snowman a pinecone nose!',
  },
];

type Phase = 'ask' | 'guess' | 'solved';

const shuffledCase = (c: Case): Case => ({ ...c, suspects: shuffle(c.suspects) });

export default function ArcticDetective({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('A mystery! Tap an animal to ask them a question.');
  const [caseIx, setCaseIx] = useState(0);
  const [kase, setKase] = useState(() => shuffledCase(CASES[0]));
  const [selected, setSelected] = useState<number | null>(null);
  const [asked, setAsked] = useState<boolean[]>([false, false, false]);
  const [cleared, setCleared] = useState<boolean[]>([false, false, false]); // wrongly accused → "Not me!"
  const [phase, setPhase] = useState<Phase>('ask');
  const [stars, setStars] = useState(0);
  const [shake, setShake] = useState<{ i: number; n: number }>({ i: -1, n: 0 });
  const [solved, setSolved] = useState(0);
  const [won, setWon] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  const w = area.width;
  const h = area.height;
  const slot = w / 3;
  const animal = Math.min(slot * 0.82, h * 0.36);

  const openCase = (ix: number) => {
    setCaseIx(ix);
    setKase(shuffledCase(CASES[ix]));
    setSelected(null);
    setAsked([false, false, false]);
    setCleared([false, false, false]);
    setPhase('ask');
    fin.set('thinking', `New case: ${CASES[ix].title} Tap an animal to ask them.`, 0);
  };

  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout);
    setStars(0);
    setSolved(0);
    setWon(false);
    openCase(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tapSuspect = (i: number) => {
    const s = kase.suspects[i];
    if (phase === 'ask') {
      if (asked[i]) return fin.say(`${s.name} already gave you a clue!`, 'thinking');
      setSelected(i);
      fin.set('talking', `Hold the mic and ask ${s.name}: “${s.ask}”`, 0);
      return;
    }
    if (phase !== 'guess' || cleared[i]) return;
    if (s.kind === kase.culprit) {
      // Solved!
      setSelected(i);
      setPhase('solved');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      fin.set('celebrate', `You solved it! ${kase.reveal}`, 0);
      const n = solved + 1;
      setSolved(n);
      if (n >= CASES.length) later(() => setWon(true), 4200);
      else later(() => openCase(caseIx + 1), 4600);
      return;
    }
    // A wrong guess is just another clue.
    setCleared((c) => c.map((v, k) => (k === i ? true : v)));
    setShake({ i, n: shake.n + 1 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    fin.say('Good thinking! That’s a new clue — who else could it be?', 'thinking');
  };

  const onResult = (said: boolean) => {
    if (selected === null) return;
    if (!said) return fin.retry();
    const a = voice.lastAttempt();
    const bonus = a.smoothStart || a.heldMs >= 2600;
    const next = asked.map((v, k) => (k === selected ? true : v));
    setAsked(next);
    setSelected(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (bonus) setStars((s) => s + 1);
    if (next.every(Boolean)) {
      later(() => {
        setPhase('guess');
        fin.set('thinking', 'Hmm… look at the clues. Who did it? Tap them!', 0);
      }, 1400);
      fin.cheer(bonus ? 'Smooth question! Detective star!' : 'Great question! A clue!');
    } else fin.cheer(bonus ? 'Smooth question! Detective star!' : 'Great question! Who next?');
  };

  const current = selected !== null && phase === 'ask' ? kase.suspects[selected] : null;

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${solved} / ${CASES.length}`}
      scene={<SnowVillage width={area.fullWidth} height={area.fullHeight} groundY={area.y + h * 0.66} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={current ? current.ask : null}
            enabled={!!current && !won}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            showWord={false}
            hint={phase === 'ask' ? 'Tap an animal first!' : phase === 'guess' ? 'Tap who did it!' : 'Case closed!'}
          />
        )
      }>
      <View style={{ width: w, height: h }}>
        <CaseSign
          key={caseIx}
          n={caseIx + 1}
          title={kase.title}
          item={kase.item}
          stars={stars}
          width={Math.min(w * 0.9, 620)}
          left={(w - Math.min(w * 0.9, 620)) / 2}
        />

        {/* The question to ask, big, under the case sign */}
        {current ? (
          <Animated.View
            key={`q-${selected}`}
            entering={FadeInDown.springify().damping(13)}
            style={[styles.question, { left: w * 0.08, width: w * 0.84, top: h * 0.2 }]}>
            <MagnifierGlyph size={46} />
            <View style={{ flex: 1 }}>
              <T size={16} weight="heavy" color="#64748B">
                {`ASK ${current.name.toUpperCase()}`}
              </T>
              <T size={Math.min(40, w * 0.042)} weight="fun" color="#1E3A8A">
                {current.ask}
              </T>
            </View>
          </Animated.View>
        ) : phase === 'guess' ? (
          <Animated.View
            entering={ZoomIn.springify().damping(10)}
            style={[styles.guess, { left: w * 0.2, width: w * 0.6, top: h * 0.22 }]}>
            <T size={Math.min(38, w * 0.04)} weight="fun" color="#B45309" style={styles.center}>
              Who did it? Tap them!
            </T>
          </Animated.View>
        ) : null}

        {kase.suspects.map((s, i) => {
          const cx = slot * i + slot / 2;
          const said =
            phase === 'solved' && s.kind === kase.culprit
              ? kase.reveal
              : cleared[i]
                ? s.alibi
                : asked[i]
                  ? s.clue
                  : null;
          return (
            <SuspectView
              key={`${caseIx}-${s.kind}`}
              suspect={s}
              cx={cx}
              bottom={h * 0.96}
              size={animal}
              slot={slot}
              bubble={said}
              bubbleTop={h * 0.36}
              highlight={selected === i}
              hero={phase === 'solved' && s.kind === kase.culprit}
              dim={cleared[i] || (phase === 'solved' && s.kind !== kase.culprit)}
              shake={shake.i === i ? shake.n : 0}
              tappable={(phase === 'ask' && !asked[i]) || (phase === 'guess' && !cleared[i])}
              item={kase.item}
              onPress={() => tapSuspect(i)}
            />
          );
        })}
      </View>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces                                                               */
/* ------------------------------------------------------------------ */

/** The wooden case sign hanging at the top: case number, the mystery, the missing thing, stars. */
function CaseSign({
  n,
  title,
  item,
  stars,
  width,
  left,
}: {
  n: number;
  title: string;
  item: Item;
  stars: number;
  width: number;
  left: number;
}) {
  return (
    <Animated.View entering={FadeInDown.springify().damping(12)} style={[styles.sign, { width, left }]}>
      <View style={styles.signItem}>
        <ItemArt item={item} size={64} />
      </View>
      <View style={{ flex: 1 }}>
        <T size={15} weight="heavy" color="#FDE68A">
          {`CASE ${n} OF ${CASES.length}`}
        </T>
        <T size={30} weight="fun" color="#FFFFFF" numberOfLines={2}>
          {title}
        </T>
      </View>
      <View style={styles.starPill}>
        <Icon name="star" size={22} color="#FACC15" />
        <T size={20} weight="fun" color="#78350F">
          {stars}
        </T>
      </View>
    </Animated.View>
  );
}

function SuspectView({
  suspect,
  cx,
  bottom,
  size,
  slot,
  bubble,
  bubbleTop,
  highlight,
  hero,
  dim,
  shake,
  tappable,
  item,
  onPress,
}: {
  suspect: Suspect;
  cx: number;
  bottom: number;
  size: number;
  slot: number;
  bubble: string | null;
  bubbleTop: number;
  highlight: boolean;
  hero: boolean;
  dim: boolean;
  shake: number;
  tappable: boolean;
  item: Item;
  onPress: () => void;
}) {
  const bob = useSharedValue(0);
  const wiggle = useSharedValue(0);
  const jump = useSharedValue(0);
  useEffect(() => {
    bob.value = withRepeat(withTiming(1, { duration: 1400 + (cx % 400), easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [bob, cx]);
  useEffect(() => {
    if (!shake) return;
    wiggle.value = withSequence(
      withTiming(-12, { duration: 70 }),
      withTiming(12, { duration: 70 }),
      withTiming(-8, { duration: 70 }),
      withTiming(0, { duration: 70 })
    );
  }, [shake, wiggle]);
  useEffect(() => {
    if (!hero) return;
    jump.value = withRepeat(
      withSequence(withTiming(-size * 0.18, { duration: 260 }), withSpring(0, { damping: 6 })),
      4
    );
  }, [hero, size, jump]);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: wiggle.value },
      { translateY: jump.value + bob.value * -5 },
      { scale: highlight || hero ? 1.08 : 1 },
    ],
  }));
  const ring = useSharedValue(1);
  useEffect(() => {
    ring.value =
      tappable && !highlight
        ? withRepeat(withSequence(withTiming(1.08, { duration: 700 }), withTiming(1, { duration: 700 })), -1)
        : withTiming(1);
  }, [tappable, highlight, ring]);
  const ringStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: ring.value }] }));
  const bubbleW = slot * 0.92;

  return (
    <>
      {bubble ? (
        <Animated.View
          key={bubble}
          entering={ZoomIn.springify().damping(11)}
          style={[
            styles.bubble,
            { left: cx - bubbleW / 2, width: bubbleW, top: bubbleTop },
            hero && styles.heroBubble,
          ]}>
          <T size={Math.min(22, slot * 0.065)} weight="bold" color={hero ? '#7C2D12' : '#1E293B'} style={styles.center}>
            {bubble}
          </T>
          <View style={[styles.tail, hero && { backgroundColor: '#FEF3C7' }]} />
        </Animated.View>
      ) : null}
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={suspect.name}
        style={{ position: 'absolute', left: cx - size / 2, top: bottom - size, width: size, height: size }}>
        {/* spotlight on the snow */}
        <Animated.View
          style={[
            styles.spot,
            { left: size * 0.1, width: size * 0.8, top: size * 0.86, height: size * 0.16 },
            ringStyle,
            highlight && styles.spotOn,
          ]}
        />
        <Animated.View style={[{ width: size, height: size, opacity: dim ? 0.55 : 1 }, style]}>
          <AnimalArt kind={suspect.kind} size={size} />
          {hero ? (
            <Animated.View
              entering={ZoomIn.delay(200).springify().damping(8)}
              style={{ position: 'absolute', right: -size * 0.08, top: size * 0.32 }}>
              <ItemArt item={item} size={size * 0.34} />
            </Animated.View>
          ) : null}
          {dim && !hero ? (
            <View style={[styles.badge, { backgroundColor: '#64748B' }]}>
              <Icon name="check" size={22} color="#FFFFFF" strokeWidth={3} />
            </View>
          ) : null}
        </Animated.View>
        <View style={styles.nameTag}>
          <T size={17} weight="heavy" color="#334155" numberOfLines={1}>
            {suspect.name}
          </T>
        </View>
      </Pressable>
    </>
  );
}

function MagnifierGlyph({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d="M25 25 L36 36" stroke="#92400E" strokeWidth={6} strokeLinecap="round" />
      <Circle cx={16} cy={16} r={12} fill="#E0F2FE" stroke="#475569" strokeWidth={4} />
      <Path d="M10 13 Q12 9 16 9" stroke="#FFFFFF" strokeWidth={2.5} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

function ItemArt({ item, size }: { item: Item; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 60 60">
      {item === 'fish' ? (
        <G>
          <Ellipse cx={26} cy={30} rx={18} ry={11} fill="#38BDF8" />
          <Polygon points="42,30 56,19 56,41" fill="#0EA5E9" />
          <Circle cx={16} cy={27} r={3} fill="#0F172A" />
          <Path d="M24 22 Q28 30 24 38" stroke="#BAE6FD" strokeWidth={2} fill="none" />
        </G>
      ) : item === 'scarf' ? (
        <G>
          <Path d="M8 18 Q30 28 52 18 L52 28 Q30 38 8 28 Z" fill="#EF4444" />
          <Rect x={34} y={28} width={10} height={24} rx={3} fill="#DC2626" />
          <Path d="M36 52 L36 57 M39 52 L39 57 M42 52 L42 57" stroke="#DC2626" strokeWidth={2} />
          <Path d="M14 21 L14 29 M24 24 L24 32" stroke="#FCA5A5" strokeWidth={2} />
        </G>
      ) : (
        <G>
          <Path d="M14 46 L44 16 Q50 20 46 26 Z" fill="#F97316" />
          <Path d="M44 16 L50 6 M46 18 L56 12 M45 17 L54 4" stroke="#22C55E" strokeWidth={3} strokeLinecap="round" />
          <Path d="M24 34 L28 38 M32 28 L35 31" stroke="#C2410C" strokeWidth={2} />
        </G>
      )}
    </Svg>
  );
}

/** The six suspects, drawn simply and friendly (viewBox 100×100, sitting on the bottom edge). */
function AnimalArt({ kind, size }: { kind: Kind; size: number }) {
  const eyes = (y: number, gap: number, r = 4.5, cx = 50) => (
    <G>
      <Circle cx={cx - gap} cy={y} r={r} fill="#0F172A" />
      <Circle cx={cx + gap} cy={y} r={r} fill="#0F172A" />
      <Circle cx={cx - gap + 1.4} cy={y - 1.4} r={r * 0.35} fill="#FFFFFF" />
      <Circle cx={cx + gap + 1.4} cy={y - 1.4} r={r * 0.35} fill="#FFFFFF" />
    </G>
  );
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {kind === 'seal' ? (
        <G>
          <Ellipse cx={52} cy={80} rx={34} ry={16} fill="#94A3B8" />
          <Ellipse cx={22} cy={90} rx={10} ry={5} fill="#64748B" transform="rotate(-20 22 90)" />
          <Ellipse cx={84} cy={86} rx={11} ry={5} fill="#64748B" transform="rotate(25 84 86)" />
          <Circle cx={50} cy={50} r={24} fill="#CBD5E1" />
          {eyes(46, 9, 5.5)}
          <Ellipse cx={50} cy={58} rx={9} ry={6} fill="#F1F5F9" />
          <Ellipse cx={50} cy={55} rx={3.5} ry={2.5} fill="#0F172A" />
          <Path d="M40 58 L28 55 M40 60 L28 62 M60 58 L72 55 M60 60 L72 62" stroke="#64748B" strokeWidth={1.2} />
          {/* party hat — it's planning a party! */}
          <Polygon points="40,30 56,28 46,8" fill="#EC4899" />
          <Circle cx={46} cy={8} r={3.5} fill="#FDE047" />
        </G>
      ) : kind === 'walrus' ? (
        <G>
          <Ellipse cx={50} cy={78} rx={40} ry={22} fill="#A16207" />
          <Circle cx={50} cy={46} r={28} fill="#CA8A04" />
          {eyes(38, 11, 4.5)}
          <Ellipse cx={41} cy={57} rx={11} ry={9} fill="#FDE68A" />
          <Ellipse cx={59} cy={57} rx={11} ry={9} fill="#FDE68A" />
          <Ellipse cx={50} cy={50} rx={5} ry={3.5} fill="#78350F" />
          <Path d="M43 64 L41 84 L47 66 Z M57 64 L59 84 L53 66 Z" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth={1} />
          <Ellipse cx={14} cy={92} rx={12} ry={5} fill="#854D0E" />
          <Ellipse cx={86} cy={92} rx={12} ry={5} fill="#854D0E" />
        </G>
      ) : kind === 'fox' ? (
        <G>
          <Path d="M70 86 Q98 80 92 54 Q84 70 66 74 Z" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth={1.5} />
          <Ellipse cx={50} cy={78} rx={22} ry={18} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth={1.5} />
          <Polygon points="30,32 34,8 46,26" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth={1.5} />
          <Polygon points="70,32 66,8 54,26" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth={1.5} />
          <Polygon points="34,27 36,15 42,25" fill="#FBCFE8" />
          <Polygon points="66,27 64,15 58,25" fill="#FBCFE8" />
          <Path d="M28 34 Q50 20 72 34 Q72 54 50 64 Q28 54 28 34 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1.5} />
          {eyes(40, 10, 4)}
          <Circle cx={50} cy={56} r={4} fill="#0F172A" />
          <Circle cx={38} cy={50} r={3.5} fill="#FBCFE8" />
          <Circle cx={62} cy={50} r={3.5} fill="#FBCFE8" />
        </G>
      ) : kind === 'owl' ? (
        <G>
          <Ellipse cx={50} cy={60} rx={30} ry={36} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth={1.5} />
          <Path d="M24 52 Q14 70 26 86 Z" fill="#E2E8F0" />
          <Path d="M76 52 Q86 70 74 86 Z" fill="#E2E8F0" />
          {[
            [40, 70],
            [56, 76],
            [46, 84],
            [62, 64],
            [34, 80],
          ].map(([x, y], i) => (
            <Path
              key={i}
              d={`M${x - 3} ${y} L${x} ${y + 3} L${x + 3} ${y}`}
              stroke="#475569"
              strokeWidth={1.8}
              fill="none"
            />
          ))}
          <Circle cx={39} cy={40} r={10} fill="#FEF9C3" />
          <Circle cx={61} cy={40} r={10} fill="#FEF9C3" />
          <Circle cx={39} cy={40} r={6} fill="#FACC15" />
          <Circle cx={61} cy={40} r={6} fill="#FACC15" />
          <Circle cx={39} cy={40} r={3.4} fill="#0F172A" />
          <Circle cx={61} cy={40} r={3.4} fill="#0F172A" />
          <Polygon points="46,48 54,48 50,56" fill="#475569" />
          <Ellipse cx={40} cy={95} rx={6} ry={3} fill="#475569" />
          <Ellipse cx={60} cy={95} rx={6} ry={3} fill="#475569" />
        </G>
      ) : kind === 'puffin' ? (
        <G>
          <Ellipse cx={50} cy={64} rx={26} ry={30} fill="#1E293B" />
          <Ellipse cx={50} cy={70} rx={17} ry={22} fill="#F8FAFC" />
          <Circle cx={50} cy={34} r={21} fill="#1E293B" />
          <Ellipse cx={50} cy={36} rx={16} ry={14} fill="#F1F5F9" />
          {eyes(32, 8, 3.6)}
          <Path d="M40 40 Q50 36 60 40 L56 52 Q50 56 44 52 Z" fill="#F97316" />
          <Path d="M42 44 L58 44" stroke="#FDE047" strokeWidth={2} />
          <Path d="M45 40 L45 50" stroke="#475569" strokeWidth={1.5} />
          <Ellipse cx={40} cy={95} rx={8} ry={4} fill="#F97316" />
          <Ellipse cx={60} cy={95} rx={8} ry={4} fill="#F97316" />
        </G>
      ) : (
        <G>
          <Ellipse
            cx={38}
            cy={24}
            rx={7}
            ry={22}
            fill="#F8FAFC"
            stroke="#CBD5E1"
            strokeWidth={1.5}
            transform="rotate(-12 38 24)"
          />
          <Ellipse
            cx={62}
            cy={24}
            rx={7}
            ry={22}
            fill="#F8FAFC"
            stroke="#CBD5E1"
            strokeWidth={1.5}
            transform="rotate(12 62 24)"
          />
          <Ellipse cx={38} cy={24} rx={3.5} ry={15} fill="#FBCFE8" transform="rotate(-12 38 24)" />
          <Ellipse cx={62} cy={24} rx={3.5} ry={15} fill="#FBCFE8" transform="rotate(12 62 24)" />
          <Ellipse cx={34} cy={5} rx={4} ry={3.5} fill="#1E293B" transform="rotate(-12 34 5)" />
          <Ellipse cx={66} cy={5} rx={4} ry={3.5} fill="#1E293B" transform="rotate(12 66 5)" />
          <Ellipse cx={50} cy={78} rx={26} ry={20} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth={1.5} />
          <Circle cx={50} cy={52} r={20} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1.5} />
          {eyes(48, 8, 3.8)}
          <Ellipse cx={50} cy={58} rx={3} ry={2.2} fill="#F472B6" />
          <Path d="M50 60 Q46 65 43 62 M50 60 Q54 65 57 62" stroke="#94A3B8" strokeWidth={1.4} fill="none" />
          <Ellipse cx={38} cy={96} rx={10} ry={4} fill="#F1F5F9" stroke="#CBD5E1" strokeWidth={1} />
          <Ellipse cx={62} cy={96} rx={10} ry={4} fill="#F1F5F9" stroke="#CBD5E1" strokeWidth={1} />
        </G>
      )}
    </Svg>
  );
}

/* ------------------------------------------------------------------ */
/* Scene                                                                */
/* ------------------------------------------------------------------ */

/** A cozy snow village at sunset: pink-lilac sky, igloos, a lamp post and mysterious footprints. */
function SnowVillage({ width, height, groundY }: { width: number; height: number; groundY: number }) {
  const flakes = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        x: ((i * 53 + 17) % 100) / 100,
        y: ((i * 37 + 3) % 100) / 100,
        r: 2 + (i % 3),
      })),
    []
  );
  const fall = useSharedValue(0);
  useEffect(() => {
    fall.value = withRepeat(withTiming(1, { duration: 9000, easing: Easing.linear }), -1, false);
  }, [fall]);
  const snowStyle = useAnimatedStyle(() => ({ transform: [{ translateY: fall.value * height * 0.1 }] }));
  const prints = Array.from({ length: 9 }, (_, i) => ({
    x: width * (0.08 + i * 0.1),
    y: groundY + (height - groundY) * (0.35 + 0.18 * Math.sin(i * 0.9)),
    flip: i % 2,
  }));
  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={['#C4B5FD', '#F9A8D4', '#FDE68A']}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Circle cx={width * 0.82} cy={height * 0.3} r={Math.min(width, height) * 0.08} fill="#FEF3C7" opacity={0.85} />
        {/* far hills + igloos */}
        <Path
          d={`M0 ${groundY - height * 0.08} Q ${width * 0.25} ${groundY - height * 0.16} ${width * 0.5} ${groundY - height * 0.07} T ${width} ${groundY - height * 0.1} L ${width} ${height} L 0 ${height} Z`}
          fill="#EDE9FE"
        />
        {[0.12, 0.42, 0.9].map((fx, i) => {
          const r = Math.min(width, height) * (0.06 + i * 0.01);
          const cx = width * fx;
          const by = groundY - height * 0.06;
          return (
            <G key={i}>
              <Path
                d={`M ${cx - r} ${by} A ${r} ${r} 0 0 1 ${cx + r} ${by} Z`}
                fill="#F8FAFC"
                stroke="#C7D2FE"
                strokeWidth={2}
              />
              <Path
                d={`M ${cx - r * 0.3} ${by} A ${r * 0.3} ${r * 0.4} 0 0 1 ${cx + r * 0.3} ${by} Z`}
                fill="#F59E0B"
                opacity={0.85}
              />
            </G>
          );
        })}
        {/* lamp post */}
        <Rect x={width * 0.66} y={groundY - height * 0.3} width={8} height={height * 0.26} fill="#334155" />
        <Circle cx={width * 0.66 + 4} cy={groundY - height * 0.31} r={16} fill="#FDE68A" />
        <Circle cx={width * 0.66 + 4} cy={groundY - height * 0.31} r={34} fill="#FDE68A" opacity={0.3} />
        {/* the snowy ground where the suspects stand */}
        <Path
          d={`M0 ${groundY} Q ${width / 2} ${groundY - 26} ${width} ${groundY} L ${width} ${height} L 0 ${height} Z`}
          fill="#F8FAFC"
        />
        {prints.map((p, i) => (
          <G key={i}>
            <Ellipse cx={p.x} cy={p.y + (p.flip ? 10 : 0)} rx={7} ry={11} fill="#C7D2FE" opacity={0.7} />
          </G>
        ))}
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, snowStyle]} pointerEvents="none">
        <Svg width={width} height={height}>
          {flakes.map((f, i) => (
            <Circle key={i} cx={f.x * width} cy={f.y * height * 0.9} r={f.r} fill="#FFFFFF" opacity={0.85} />
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  sign: {
    position: 'absolute',
    top: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 18,
    backgroundColor: '#92400E',
    borderWidth: 4,
    borderColor: '#78350F',
  },
  signItem: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  starPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    borderRadius: 20,
    paddingHorizontal: 12,
    height: 40,
  },
  question: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#93C5FD',
    borderStyle: 'dashed',
  },
  guess: {
    position: 'absolute',
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 30,
    backgroundColor: '#FEF3C7',
  },
  bubble: {
    position: 'absolute',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    shadowColor: '#1E1B4B',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  heroBubble: { backgroundColor: '#FEF3C7' },
  tail: {
    position: 'absolute',
    bottom: -9,
    width: 20,
    height: 20,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '45deg' }],
  },
  spot: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(148,163,184,0.25)' },
  spotOn: { backgroundColor: 'rgba(250,204,21,0.55)' },
  badge: {
    position: 'absolute',
    right: 4,
    top: 4,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameTag: {
    position: 'absolute',
    bottom: -30,
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 2,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
});
