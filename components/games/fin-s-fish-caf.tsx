// Fin's Fish Café: seals and walruses waddle up to Fin's counter and order out loud ("Two fish
// tacos, please!"). The kid says the order back, Fin flips it in the pan, the plate slides down the
// counter, and the happy customer pays in fish coins. Coins grow the café — a cozy table, bunting
// and pictures, a big sign, then lanterns and an aquarium. Serve 8 customers (the café is fully
// grown by then) to win the badge.
//
// Any heard attempt cooks the order — a bumpy or repeated order is a perfect order. A smooth start
// adds a tip coin on top (bonus only; nothing is ever taken away).

import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';

import { T } from '@/components/app/ui';
import {
  AreaSize,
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

const GOAL = 8; // customers to serve
const COINS_PER_ORDER = 3;
const TIP = 1; // smooth-start bonus
const COUNTER = 0.7; // counter top, as a fraction of the play height
const STRIP = 0.15; // the top wall strip (bunting, sign, pictures) above the order bubble
/** Coins needed for each café upgrade (8 orders × 3 coins always reaches the last one). */
const UPGRADES = [
  { at: 6, name: 'a cozy table' },
  { at: 12, name: 'bunting and pictures' },
  { at: 18, name: 'a big shiny sign' },
  { at: 24, name: 'lanterns and an aquarium' },
];

type Food = 'taco' | 'soup' | 'sticks' | 'pie' | 'icecream' | 'sushi' | 'burger' | 'pancake';
type Order = { text: string; food: Food; n: number };

const ORDERS: Order[] = [
  { text: 'Two fish tacos, please!', food: 'taco', n: 2 },
  { text: 'One fish soup, please!', food: 'soup', n: 1 },
  { text: 'Three fish sticks, please!', food: 'sticks', n: 3 },
  { text: 'A fish pie, please!', food: 'pie', n: 1 },
  { text: 'Two ice creams, please!', food: 'icecream', n: 2 },
  { text: 'Sushi rolls, please!', food: 'sushi', n: 3 },
  { text: 'One fish burger, please!', food: 'burger', n: 1 },
  { text: 'Pancakes, please!', food: 'pancake', n: 2 },
  { text: 'Two fish sticks, please!', food: 'sticks', n: 2 },
  { text: 'One ice cream, please!', food: 'icecream', n: 1 },
  { text: 'Two fish burgers, please!', food: 'burger', n: 2 },
  { text: 'A bowl of soup, please!', food: 'soup', n: 1 },
];

type Kind = 'seal' | 'walrus';
type Customer = { kind: Kind; name: string; tint: string; hat: 'bow' | 'cap' | 'scarf' | 'none'; hatColor: string };

const SEAL_NAMES = ['Sammy', 'Selma', 'Sunny', 'Skip', 'Sadie', 'Splash'];
const WALRUS_NAMES = ['Wally', 'Wanda', 'Waldo', 'Winnie', 'Walter', 'Willa'];
const SEAL_TINTS = ['#9AA9B8', '#B7C3CF', '#8C99A8', '#A7B4C2'];
const WALRUS_TINTS = ['#B07A5A', '#A26C4E', '#C08A69', '#9A6447'];
const HAT_COLORS = ['#EC4899', '#F59E0B', '#10B981', '#6366F1', '#EF4444'];

function makeCustomers(n: number): Customer[] {
  const seals = shuffle(SEAL_NAMES);
  const walruses = shuffle(WALRUS_NAMES);
  return Array.from({ length: n }, (_, i) => {
    const kind: Kind = i % 2 === 0 ? 'seal' : 'walrus';
    return {
      kind,
      name: kind === 'seal' ? seals[((i / 2) % seals.length) | 0] : walruses[(((i - 1) / 2) % walruses.length) | 0],
      tint: pick(kind === 'seal' ? SEAL_TINTS : WALRUS_TINTS),
      hat: pick(['bow', 'cap', 'scarf', 'none'] as const),
      hatColor: pick(HAT_COLORS),
    };
  });
}

type Phase = 'arriving' | 'ordering' | 'cooking' | 'serving' | 'happy' | 'leaving';

const stageFor = (coins: number) => UPGRADES.filter((u) => coins >= u.at).length;

export default function FinsFishCafe({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Welcome to my café! Here comes a customer…');
  const [orders, setOrders] = useState(() => shuffle(ORDERS).slice(0, GOAL));
  const [customers, setCustomers] = useState(() => makeCustomers(GOAL));
  const [served, setServed] = useState(0);
  const [coins, setCoins] = useState(0);
  const [phase, setPhase] = useState<Phase>('arriving');
  const [earned, setEarned] = useState<{ n: number; tip: boolean; at: number } | null>(null);
  const [won, setWon] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  const order = orders[served % orders.length];
  const customer = customers[served % customers.length];
  const stage = stageFor(coins);

  // Each new customer waddles in, then orders.
  useEffect(() => {
    if (phase !== 'arriving' || won) return;
    const t = setTimeout(() => {
      setPhase('ordering');
      fin.set('listening', `Say ${customer.name}'s order back to cook it!`);
    }, 1100);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, served, won]);

  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setOrders(shuffle(ORDERS).slice(0, GOAL));
    setCustomers(makeCustomers(GOAL));
    setServed(0);
    setCoins(0);
    setEarned(null);
    setPhase('arriving');
    setWon(false);
    fin.say('The café is open again!', 'wave');
  }, [fin]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const { smoothStart } = voice.lastAttempt();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    fin.set('cheer', 'Order up! Into the pan it goes!', 1600);
    setPhase('cooking');
    later(() => setPhase('serving'), 2000);
    later(() => {
      const gain = COINS_PER_ORDER + (smoothStart ? TIP : 0);
      const before = stageFor(coins);
      const after = stageFor(coins + gain);
      setPhase('happy');
      setCoins((c) => c + gain);
      setEarned({ n: gain, tip: smoothStart, at: Date.now() });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      if (after > before) fin.set('celebrate', `The café grew — ${UPGRADES[after - 1].name}!`, 2400);
      else if (smoothStart) fin.set('proud', `Smooth start! ${customer.name} left a tip!`, 2000);
      else fin.cheer(`${customer.name} loves it! Yum!`);
    }, 2800);
    later(() => setPhase('leaving'), 4300);
    later(() => {
      const next = served + 1;
      setServed(next);
      setEarned(null);
      if (next >= GOAL) {
        fin.set('celebrate', 'Every customer is happy — what a café!');
        later(() => setWon(true), 600);
      } else {
        setPhase('arriving');
        fin.say('Here comes the next customer!', 'wave');
      }
    }, 5100);
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${Math.min(served, GOAL)} / ${GOAL}`}
      scene={<CafeScene area={area} stage={stage} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={phase === 'ordering' ? order.text : null}
            enabled={phase === 'ordering' && !won}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            showWord={false}
            hint={phase === 'arriving' ? 'A customer is coming…' : 'Cooking…'}
          />
        )
      }>
      <Counter
        area={area}
        phase={phase}
        order={order}
        customer={customer}
        served={served}
        coins={coins}
        earned={earned}
        stage={stage}
      />
    </GameStage>
  );
}

/* ------------------------------------------------------------------ */
/* The counter: customer, order bubble, Fin's stove, the plate          */
/* ------------------------------------------------------------------ */

function Counter({
  area,
  phase,
  order,
  customer,
  served,
  coins,
  earned,
  stage,
}: {
  area: AreaSize;
  stage: number;
  phase: Phase;
  order: Order;
  customer: Customer;
  served: number;
  coins: number;
  earned: { n: number; tip: boolean; at: number } | null;
}) {
  const pw = area.width;
  const ph = area.height;
  const counterTop = ph * COUNTER;
  const cust = Math.min(pw * 0.4, ph * 0.62);
  const custX = pw * 0.22;
  const stoveX = pw * 0.8;
  const pan = Math.min(pw * 0.26, ph * 0.3);
  const plate = Math.min(pw * 0.2, ph * 0.2);
  const bubbleX = custX + cust * 0.42;

  // Customer waddles in from the left and out to the right.
  const cx = useSharedValue(-pw * 0.6);
  const hop = useSharedValue(0);
  useEffect(() => {
    if (phase === 'arriving') {
      cx.value = -pw * 0.6;
      cx.value = withTiming(0, { duration: 1000, easing: Easing.out(Easing.back(1.2)) });
      hop.value = withRepeat(withSequence(withTiming(-14, { duration: 160 }), withTiming(0, { duration: 160 })), 3);
    } else if (phase === 'happy') {
      hop.value = withRepeat(withSequence(withTiming(-26, { duration: 180 }), withTiming(0, { duration: 200 })), 3);
    } else if (phase === 'leaving') {
      // A happy little turn toward the window, then off they waddle.
      cx.value = withSequence(
        withTiming(pw * 0.04, { duration: 200 }),
        withTiming(-pw * 0.7, { duration: 600, easing: Easing.in(Easing.quad) })
      );
    }
  }, [phase, served, pw, cx, hop]);
  const custStyle = useAnimatedStyle(() => ({ transform: [{ translateX: cx.value }, { translateY: hop.value }] }));

  // The plate slides from the stove down the counter to the customer.
  const px = useSharedValue(0);
  useEffect(() => {
    if (phase === 'serving') {
      px.value = 0;
      px.value = withTiming(custX + cust * 0.25 - stoveX, { duration: 700, easing: Easing.out(Easing.cubic) });
    }
  }, [phase, custX, cust, stoveX, px]);
  const plateStyle = useAnimatedStyle(() => ({ transform: [{ translateX: px.value }] }));
  const showPlate = phase === 'serving' || phase === 'happy';

  const next = UPGRADES.find((u) => coins < u.at);
  const prevAt = [...UPGRADES].reverse().find((u) => coins >= u.at)?.at ?? 0;
  const fill = next ? (coins - prevAt) / (next.at - prevAt) : 1;

  return (
    <View style={{ width: pw, height: ph }}>
      {/* Customer, standing behind the counter */}
      <Animated.View
        style={[
          { position: 'absolute', left: custX - cust / 2, top: counterTop - cust * 0.78, width: cust, height: cust },
          custStyle,
        ]}>
        <CustomerArt c={customer} size={cust} happy={phase === 'happy' || phase === 'leaving'} />
        <View style={[styles.nameRow, { top: -cust * 0.06 }]}>
          <View style={styles.nameTag}>
            <T size={16} weight="heavy" color="#7C2D12">
              {customer.name} the {customer.kind}
            </T>
          </View>
        </View>
      </Animated.View>

      {/* The order bubble */}
      {phase !== 'arriving' && phase !== 'leaving' ? (
        <Animated.View
          key={`bubble-${served}`}
          entering={ZoomIn.springify().damping(12)}
          style={[
            styles.bubble,
            {
              left: bubbleX,
              top: ph * (STRIP + 0.03),
              width: Math.min(pw - bubbleX, 560),
              opacity: phase === 'ordering' ? 1 : 0.75,
            },
          ]}>
          <T size={Math.min(40, pw / 18)} weight="fun" color="#7C2D12" style={{ textAlign: 'center' }}>
            {order.text}
          </T>
          <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'center', marginTop: 8 }}>
            {Array.from({ length: order.n }, (_, i) => (
              <FoodArt key={i} food={order.food} size={Math.min(84, pw / 10)} />
            ))}
          </View>
          {phase === 'ordering' ? (
            <T size={16} weight="bold" color="#9A3412" style={{ textAlign: 'center', marginTop: 6 }}>
              Say it back to cook it!
            </T>
          ) : null}
          <Svg width={40} height={30} style={styles.bubbleTail}>
            <Polygon points="40,0 0,30 22,0" fill="#FFFFFF" />
          </Svg>
        </Animated.View>
      ) : null}

      {/* Counter top + front */}
      <View
        style={{ position: 'absolute', left: -area.x, top: counterTop, width: area.fullWidth, height: ph * 0.3 + 40 }}>
        <Svg width={area.fullWidth} height={ph * 0.3 + 40}>
          <Rect x={0} y={0} width={area.fullWidth} height={22} fill="#B45309" />
          <Rect x={0} y={18} width={area.fullWidth} height={6} fill="#92400E" />
          <Rect x={0} y={24} width={area.fullWidth} height={ph * 0.3 + 16} fill="#E9B98B" />
          {Array.from({ length: Math.ceil(area.fullWidth / 120) + 1 }, (_, i) => (
            <G key={i}>
              <Rect x={i * 120 + 10} y={40} width={100} height={ph * 0.3 - 40} rx={14} fill="#DDA56F" />
              <Path
                d={`M${i * 120 + 35} ${40 + (ph * 0.3 - 40) / 2} q15 -14 30 0 q-15 14 -30 0 Z M${i * 120 + 65} ${40 + (ph * 0.3 - 40) / 2} l12 -9 v18 Z`}
                fill="#C98A52"
              />
            </G>
          ))}
        </Svg>
      </View>

      {/* Coins + next upgrade, on the counter front */}
      <View style={[styles.wallet, { top: counterTop + ph * 0.3 * 0.3 }]}>
        <CoinCounter coins={coins} />
        <View style={{ gap: 4 }}>
          <T size={15} weight="heavy" color="#7C2D12">
            {next ? `NEXT: ${next.name.toUpperCase()}` : 'CAFÉ FULLY GROWN!'}
          </T>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${Math.round(fill * 100)}%` }]} />
          </View>
        </View>
      </View>

      {/* Upgrade 4: fairy lights along the counter */}
      {stage >= 4 ? <FairyLights left={-area.x} top={counterTop - 6} width={area.fullWidth} /> : null}

      {/* Fin's stove and pan */}
      <Stove x={stoveX} counterTop={counterTop} size={pan} phase={phase} food={order.food} n={order.n} />

      {/* The plate, sliding to the customer */}
      {showPlate ? (
        <Animated.View
          entering={FadeIn.duration(120)}
          style={[
            {
              position: 'absolute',
              left: stoveX - plate / 2,
              top: counterTop - plate * 0.55,
              width: plate,
              height: plate * 0.7,
            },
            plateStyle,
          ]}>
          <Plate food={order.food} n={order.n} size={plate} />
        </Animated.View>
      ) : null}

      {/* Coins popping up over the happy customer */}
      {earned ? (
        <CoinBurst key={earned.at} x={custX} y={counterTop - cust * 0.75} n={earned.n} tip={earned.tip} />
      ) : null}
    </View>
  );
}

function CoinCounter({ coins }: { coins: number }) {
  const bump = useSharedValue(1);
  useEffect(() => {
    if (coins) bump.value = withSequence(withSpring(1.3, { damping: 5 }), withSpring(1));
  }, [coins, bump]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));
  return (
    <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, style]}>
      <Coin size={44} />
      <T size={34} weight="fun" color="#7C2D12">
        {coins}
      </T>
    </Animated.View>
  );
}

function CoinBurst({ x, y, n, tip }: { x: number; y: number; n: number; tip: boolean }) {
  return (
    <View style={{ position: 'absolute', left: x - 120, top: y - 40, width: 240, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {Array.from({ length: n }, (_, i) => (
          <FlyingCoin key={i} delay={i * 120} gold={tip && i === n - 1} />
        ))}
      </View>
      <Animated.View entering={ZoomIn.delay(200).springify().damping(9)}>
        <T size={30} weight="fun" color="#B45309">
          +{n} {tip ? '(tip!)' : ''}
        </T>
      </Animated.View>
    </View>
  );
}

function FlyingCoin({ delay, gold }: { delay: number; gold: boolean }) {
  const y = useSharedValue(30);
  const o = useSharedValue(0);
  const spin = useSharedValue(1);
  useEffect(() => {
    o.value = withDelay(delay, withTiming(1, { duration: 120 }));
    y.value = withDelay(delay, withSpring(-40, { damping: 7 }));
    spin.value = withDelay(delay, withRepeat(withTiming(-1, { duration: 260 }), 6, true));
  }, [delay, y, o, spin]);
  const style = useAnimatedStyle(() => ({
    opacity: o.value,
    transform: [{ translateY: y.value }, { scaleX: spin.value }],
  }));
  return (
    <Animated.View style={style}>
      <Coin size={gold ? 54 : 46} star={gold} />
    </Animated.View>
  );
}

function Coin({ size, star = false }: { size: number; star?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={46} fill="#D97706" />
      <Circle cx={50} cy={47} r={42} fill="#FBBF24" />
      <Circle cx={50} cy={47} r={32} fill="#FCD34D" stroke="#F59E0B" strokeWidth={3} />
      {star ? (
        <Polygon points="50,24 57,40 74,41 61,52 65,69 50,60 35,69 39,52 26,41 43,40" fill="#F59E0B" />
      ) : (
        <Path d="M30 47 q16 -16 32 0 q-16 16 -32 0 Z M62 47 l12 -9 v18 Z" fill="#F59E0B" />
      )}
    </Svg>
  );
}

/* ------------------------------------------------------------------ */
/* Stove + cooking                                                      */
/* ------------------------------------------------------------------ */

function Stove({
  x,
  counterTop,
  size,
  phase,
  food,
  n,
}: {
  x: number;
  counterTop: number;
  size: number;
  phase: Phase;
  food: Food;
  n: number;
}) {
  const cooking = phase === 'cooking';
  const flip = useSharedValue(0);
  const turn = useSharedValue(0);
  const shake = useSharedValue(0);
  const flame = useSharedValue(0.6);
  useEffect(() => {
    if (cooking) {
      // Two big flips, a little pan jiggle, and the flames roar.
      flip.value = withSequence(
        withTiming(-size * 0.9, { duration: 380, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 380, easing: Easing.in(Easing.quad) }),
        withTiming(-size * 1.1, { duration: 420, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 420, easing: Easing.in(Easing.quad) })
      );
      turn.value = 0;
      turn.value = withTiming(720, { duration: 1600 });
      shake.value = withRepeat(
        withSequence(withTiming(-6, { duration: 70 }), withTiming(6, { duration: 70 })),
        12,
        true
      );
      flame.value = withRepeat(withSequence(withTiming(1.2, { duration: 120 }), withTiming(0.8, { duration: 120 })), 8);
      const t1 = setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), 760);
      const t2 = setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), 1600);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
    flame.value = withTiming(0.6, { duration: 300 });
    shake.value = withTiming(0);
  }, [cooking, size, flip, turn, shake, flame]);
  const foodStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: flip.value }, { rotate: `${turn.value}deg` }],
  }));
  const panStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const flameStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: flame.value }] }));

  const w = size * 1.5;
  return (
    <View
      style={{ position: 'absolute', left: x - w / 2, top: counterTop - size * 0.95, width: w, height: size }}
      pointerEvents="none">
      {/* Hob */}
      <Svg width={w} height={size} style={StyleSheet.absoluteFill}>
        <Rect x={w * 0.1} y={size * 0.8} width={w * 0.8} height={size * 0.2} rx={10} fill="#475569" />
        <Rect x={w * 0.1} y={size * 0.8} width={w * 0.8} height={size * 0.06} rx={4} fill="#64748B" />
        <Circle cx={w * 0.2} cy={size * 0.92} r={size * 0.035} fill="#F87171" />
        <Circle cx={w * 0.8} cy={size * 0.92} r={size * 0.035} fill="#FBBF24" />
      </Svg>
      {/* Flames */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: w * 0.17,
            top: size * 0.62,
            width: w * 0.4,
            height: size * 0.2,
            transformOrigin: 'bottom',
          },
          flameStyle,
        ]}>
        <Svg width={w * 0.4} height={size * 0.2} viewBox="0 0 100 40">
          {[10, 30, 50, 70, 90].map((fx) => (
            <G key={fx}>
              <Path d={`M${fx - 9} 40 Q${fx - 8} 14 ${fx} 2 Q${fx + 8} 14 ${fx + 9} 40 Z`} fill="#F97316" />
              <Path d={`M${fx - 5} 40 Q${fx - 4} 22 ${fx} 14 Q${fx + 4} 22 ${fx + 5} 40 Z`} fill="#FDE047" />
            </G>
          ))}
        </Svg>
      </Animated.View>
      {/* Pan */}
      <Animated.View
        style={[{ position: 'absolute', left: 0, top: size * 0.5, width: w, height: size * 0.2 }, panStyle]}>
        <Svg width={w} height={size * 0.2} viewBox="0 0 150 20">
          <Rect x={95} y={4} width={55} height={7} rx={3.5} fill="#1F2937" />
          <Path d="M12 2 H100 Q98 18 82 18 H30 Q14 18 12 2 Z" fill="#334155" />
          <Rect x={10} y={0} width={92} height={5} rx={2.5} fill="#64748B" />
        </Svg>
      </Animated.View>
      {/* The food, flipping */}
      {cooking ? (
        <Animated.View
          entering={FadeIn.duration(150)}
          style={[
            {
              position: 'absolute',
              left: w * 0.37 - size * 0.25,
              top: size * 0.18,
              width: size * 0.5,
              height: size * 0.4,
              alignItems: 'center',
              justifyContent: 'center',
            },
            foodStyle,
          ]}>
          <FoodArt food={food} size={size * (n > 1 ? 0.38 : 0.45)} />
        </Animated.View>
      ) : null}
      {/* Steam puffs while cooking */}
      {cooking ? [0, 1, 2].map((i) => <Steam key={i} x={w * (0.2 + i * 0.13)} y={size * 0.4} delay={i * 260} />) : null}
    </View>
  );
}

function Steam({ x, y, delay }: { x: number; y: number; delay: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration: 900 }), -1));
  }, [t, delay]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.8 * (1 - t.value),
    transform: [{ translateY: -t.value * 70 }, { scale: 0.6 + t.value }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x, top: y }, style]}>
      <Svg width={34} height={34}>
        <Circle cx={17} cy={17} r={14} fill="#FFFFFF" />
      </Svg>
    </Animated.View>
  );
}

function Plate({ food, n, size }: { food: Food; n: number; size: number }) {
  const item = size * (n === 1 ? 0.6 : n === 2 ? 0.46 : 0.36);
  return (
    <View style={{ width: size, height: size * 0.7, alignItems: 'center', justifyContent: 'flex-end' }}>
      <Svg width={size} height={size * 0.3} style={{ position: 'absolute', bottom: 0 }} viewBox="0 0 100 30">
        <Ellipse cx={50} cy={17} rx={49} ry={12} fill="#CBD5E1" />
        <Ellipse cx={50} cy={14} rx={47} ry={11} fill="#FFFFFF" />
        <Ellipse cx={50} cy={14} rx={32} ry={7} fill="#F1F5F9" />
      </Svg>
      <View style={{ flexDirection: 'row', marginBottom: size * 0.1, marginLeft: -item * 0.15 * (n - 1) }}>
        {Array.from({ length: n }, (_, i) => (
          <View key={i} style={{ marginLeft: i ? -item * 0.15 : 0 }}>
            <FoodArt food={food} size={item} />
          </View>
        ))}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Food                                                                 */
/* ------------------------------------------------------------------ */

function FoodArt({ food, size }: { food: Food; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {food === 'taco' ? (
        <G>
          <Path d="M10 72 A40 40 0 0 1 90 72 Z" fill="#FBBF24" />
          <Path d="M18 66 Q30 40 50 38 Q70 40 82 66" fill="none" stroke="#22C55E" strokeWidth={9} />
          <Path d="M30 56 q20 -16 40 0 q-20 10 -40 0 Z" fill="#FB923C" />
          <Path d="M10 72 A40 40 0 0 1 90 72" fill="none" stroke="#D97706" strokeWidth={4} />
          <Circle cx={40} cy={50} r={3} fill="#EF4444" />
          <Circle cx={60} cy={48} r={3} fill="#EF4444" />
        </G>
      ) : food === 'soup' ? (
        <G>
          <Path
            d="M36 30 q-6 -8 0 -16 M50 30 q-6 -8 0 -16 M64 30 q-6 -8 0 -16"
            stroke="#CBD5E1"
            strokeWidth={4}
            fill="none"
          />
          <Ellipse cx={50} cy={46} rx={42} ry={10} fill="#F59E0B" />
          <Path d="M8 46 Q10 86 50 86 Q90 86 92 46 Z" fill="#3B82F6" />
          <Path d="M8 46 Q50 60 92 46" fill="none" stroke="#1D4ED8" strokeWidth={3} />
          <Path d="M36 44 q10 -8 20 0 q-10 6 -20 0 Z M56 44 l7 -5 v10 Z" fill="#FB923C" />
        </G>
      ) : food === 'sticks' ? (
        <G>
          <Rect x={20} y={30} width={60} height={40} rx={12} fill="#F59E0B" transform="rotate(-12 50 50)" />
          <Rect x={24} y={36} width={52} height={28} rx={10} fill="#FBBF24" transform="rotate(-12 50 50)" />
          <Circle cx={36} cy={52} r={2.5} fill="#D97706" />
          <Circle cx={52} cy={46} r={2.5} fill="#D97706" />
          <Circle cx={64} cy={50} r={2.5} fill="#D97706" />
        </G>
      ) : food === 'pie' ? (
        <G>
          <Path d="M8 56 Q50 40 92 56 L84 80 Q50 90 16 80 Z" fill="#D97706" />
          <Ellipse cx={50} cy={56} rx={42} ry={14} fill="#FCD34D" />
          <Line x1={22} y1={56} x2={78} y2={56} stroke="#D97706" strokeWidth={4} />
          <Line x1={40} y1={44} x2={40} y2={68} stroke="#D97706" strokeWidth={4} />
          <Line x1={60} y1={44} x2={60} y2={68} stroke="#D97706" strokeWidth={4} />
          <Path d="M70 40 l14 -14 l2 16 Z" fill="#FB923C" />
        </G>
      ) : food === 'icecream' ? (
        <G>
          <Polygon points="30,52 70,52 50,96" fill="#F59E0B" />
          <Path d="M36 60 L60 80 M64 60 L42 82" stroke="#D97706" strokeWidth={3} />
          <Circle cx={38} cy={46} r={16} fill="#F9A8D4" />
          <Circle cx={62} cy={46} r={16} fill="#A7F3D0" />
          <Circle cx={50} cy={28} r={16} fill="#FEF3C7" />
          <Circle cx={50} cy={13} r={5} fill="#EF4444" />
        </G>
      ) : food === 'sushi' ? (
        <G>
          <Circle cx={50} cy={54} r={36} fill="#1F2937" />
          <Circle cx={50} cy={54} r={28} fill="#FFFFFF" />
          <Circle cx={50} cy={54} r={13} fill="#FB923C" />
          <Circle cx={45} cy={50} r={4} fill="#86EFAC" />
        </G>
      ) : food === 'burger' ? (
        <G>
          <Path d="M14 48 Q14 18 50 18 Q86 18 86 48 Z" fill="#F59E0B" />
          <Circle cx={36} cy={30} r={2.5} fill="#FEF3C7" />
          <Circle cx={56} cy={26} r={2.5} fill="#FEF3C7" />
          <Circle cx={66} cy={36} r={2.5} fill="#FEF3C7" />
          <Path d="M10 52 Q30 44 50 52 Q70 44 90 52 L88 58 H12 Z" fill="#22C55E" />
          <Rect x={12} y={56} width={76} height={12} rx={6} fill="#FB923C" />
          <Rect x={14} y={70} width={72} height={14} rx={7} fill="#F59E0B" />
        </G>
      ) : (
        <G>
          <Ellipse cx={50} cy={78} rx={40} ry={10} fill="#D97706" />
          <Ellipse cx={50} cy={66} rx={40} ry={10} fill="#F59E0B" />
          <Ellipse cx={50} cy={54} rx={40} ry={10} fill="#FBBF24" />
          <Ellipse cx={50} cy={42} rx={40} ry={10} fill="#FCD34D" />
          <Path d="M24 40 Q50 30 76 40 L72 52 Q66 44 60 56 Q54 46 46 54 Q40 44 30 50 Z" fill="#92400E" />
          <Rect x={42} y={30} width={16} height={10} rx={3} fill="#FEF9C3" />
        </G>
      )}
    </Svg>
  );
}

/* ------------------------------------------------------------------ */
/* Customers                                                            */
/* ------------------------------------------------------------------ */

function CustomerArt({ c, size, happy }: { c: Customer; size: number; happy: boolean }) {
  const walrus = c.kind === 'walrus';
  const dark = walrus ? '#6B4430' : '#5B6876';
  const belly = walrus ? '#D6A285' : '#DCE3EA';
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      {/* Body */}
      <Ellipse cx={100} cy={160} rx={walrus ? 80 : 66} ry={70} fill={c.tint} />
      <Ellipse cx={100} cy={170} rx={walrus ? 52 : 42} ry={50} fill={belly} />
      {/* Flippers, waving when happy */}
      <Path
        d={happy ? 'M34 140 Q4 104 22 92 Q40 104 48 132 Z' : 'M36 140 Q10 160 18 176 Q40 170 50 148 Z'}
        fill={dark}
      />
      <Path
        d={happy ? 'M166 140 Q196 104 178 92 Q160 104 152 132 Z' : 'M164 140 Q190 160 182 176 Q160 170 150 148 Z'}
        fill={dark}
      />
      {/* Head */}
      <Circle cx={100} cy={80} r={walrus ? 56 : 50} fill={c.tint} />
      {c.hat === 'scarf' ? (
        <G>
          <Path d="M50 116 Q100 136 150 116 L150 130 Q100 150 50 130 Z" fill={c.hatColor} />
          <Rect x={124} y={124} width={16} height={34} rx={6} fill={c.hatColor} />
        </G>
      ) : null}
      {/* Eyes */}
      {happy ? (
        <G stroke="#1F2937" strokeWidth={6} strokeLinecap="round" fill="none">
          <Path d="M66 70 Q76 58 86 70" />
          <Path d="M114 70 Q124 58 134 70" />
        </G>
      ) : (
        <G>
          <Circle cx={76} cy={68} r={walrus ? 8 : 13} fill="#1F2937" />
          <Circle cx={124} cy={68} r={walrus ? 8 : 13} fill="#1F2937" />
          <Circle cx={80} cy={63} r={walrus ? 3 : 5} fill="#FFFFFF" />
          <Circle cx={128} cy={63} r={walrus ? 3 : 5} fill="#FFFFFF" />
        </G>
      )}
      {/* Cheeks */}
      <Circle cx={62} cy={92} r={8} fill="#F9A8D4" opacity={0.6} />
      <Circle cx={138} cy={92} r={8} fill="#F9A8D4" opacity={0.6} />
      {walrus ? (
        <G>
          {/* Tusks + moustache pads */}
          <Path d="M84 104 Q80 132 86 146 Q92 132 94 106 Z" fill="#FFFBEB" stroke="#E7D8B5" strokeWidth={2} />
          <Path d="M116 104 Q120 132 114 146 Q108 132 106 106 Z" fill="#FFFBEB" stroke="#E7D8B5" strokeWidth={2} />
          <Ellipse cx={86} cy={98} rx={20} ry={14} fill={belly} />
          <Ellipse cx={114} cy={98} rx={20} ry={14} fill={belly} />
          {[0, 1, 2].map((i) => (
            <G key={i}>
              <Circle cx={78 + i * 7} cy={98 + (i % 2) * 5} r={1.8} fill={dark} />
              <Circle cx={108 + i * 7} cy={98 + (i % 2) * 5} r={1.8} fill={dark} />
            </G>
          ))}
          <Ellipse cx={100} cy={86} rx={10} ry={7} fill="#3F2A1E" />
        </G>
      ) : (
        <G>
          <Ellipse cx={100} cy={88} rx={9} ry={6} fill="#1F2937" />
          <Path
            d={happy ? 'M86 98 Q100 114 114 98' : 'M90 100 Q100 106 110 100'}
            stroke="#1F2937"
            strokeWidth={4}
            fill={happy ? '#F87171' : 'none'}
            strokeLinecap="round"
          />
          <G stroke={dark} strokeWidth={2.5} strokeLinecap="round">
            <Line x1={82} y1={92} x2={52} y2={86} />
            <Line x1={82} y1={96} x2={52} y2={98} />
            <Line x1={118} y1={92} x2={148} y2={86} />
            <Line x1={118} y1={96} x2={148} y2={98} />
          </G>
        </G>
      )}
      {/* Hats */}
      {c.hat === 'bow' ? (
        <G>
          <Path d="M100 34 L74 20 L76 48 Z" fill={c.hatColor} />
          <Path d="M100 34 L126 20 L124 48 Z" fill={c.hatColor} />
          <Circle cx={100} cy={34} r={8} fill={c.hatColor} stroke="#FFFFFF" strokeWidth={2} />
        </G>
      ) : c.hat === 'cap' ? (
        <G>
          <Path d="M56 46 Q100 0 144 46 Z" fill={c.hatColor} />
          <Path d="M130 44 Q160 40 172 50 Q150 54 130 50 Z" fill={c.hatColor} />
          <Circle cx={100} cy={24} r={5} fill="#FFFFFF" />
        </G>
      ) : null}
      {happy ? (
        <G fill="#F43F5E">
          <Path d="M160 40 c-6 -10 -20 -4 -14 8 l14 12 l14 -12 c6 -12 -8 -18 -14 -8 Z" />
          <Path d="M30 30 c-4 -7 -14 -3 -10 5 l10 8 l10 -8 c4 -8 -6 -12 -10 -5 Z" />
        </G>
      ) : null}
    </Svg>
  );
}

/* ------------------------------------------------------------------ */
/* The café (full screen), growing with each upgrade                     */
/* ------------------------------------------------------------------ */

function CafeScene({ area, stage }: { area: AreaSize; stage: number }) {
  const W = area.fullWidth;
  const H = area.fullHeight;
  const ph = area.height;
  const pw = area.width;
  const counterY = area.y + ph * COUNTER; // matches Counter's counterTop
  const strip = area.y + ph * STRIP; // bottom of the top wall strip (bunting, sign, pictures)
  const winBottom = area.y + ph * 0.44;
  const wallBottom = area.y + ph * 0.6;

  const bobble = useSharedValue(0);
  useEffect(() => {
    bobble.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [bobble]);
  const sway = useAnimatedStyle(() => ({ transform: [{ rotate: `${(bobble.value - 0.5) * 8}deg` }] }));
  const floaty = useAnimatedStyle(() => ({ transform: [{ translateY: bobble.value * -5 }] }));

  const pic = Math.min(ph * 0.12, 120);
  const signW = Math.min(pw * 0.4, ph * 0.36, 440);
  const table = Math.min(pw * 0.2, ph * 0.28);
  const tiles = 70;
  const cols = Math.ceil(W / tiles);
  const rows = Math.ceil((H - wallBottom) / tiles);

  return (
    <View style={StyleSheet.absoluteFill}>
      {/* Warm wall, a panoramic window onto the Arctic sea, wood panels, checker floor */}
      <LinearGradient colors={['#FFEFD9', '#FFE1BF']} style={StyleSheet.absoluteFill} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        {Array.from({ length: Math.ceil(W / 60) }, (_, i) => (
          <Rect key={i} x={i * 60} y={0} width={30} height={strip} fill="#FFD9AE" opacity={0.35} />
        ))}
        <Rect x={0} y={strip} width={W} height={winBottom - strip} fill="#BAE6FD" />
        <Rect
          x={0}
          y={strip + (winBottom - strip) * 0.62}
          width={W}
          height={(winBottom - strip) * 0.38}
          fill="#38BDF8"
        />
        <Circle cx={W * 0.62} cy={strip + (winBottom - strip) * 0.3} r={(winBottom - strip) * 0.16} fill="#FDE68A" />
        {[0.08, 0.3, 0.5, 0.78, 0.92].map((ix, i) => {
          const base = strip + (winBottom - strip) * 0.62;
          const h = (winBottom - strip) * (0.22 + (i % 3) * 0.1);
          return (
            <Polygon
              key={ix}
              points={`${W * ix - h * 0.7},${base} ${W * ix},${base - h} ${W * ix + h * 0.6},${base}`}
              fill={i % 2 ? '#F0F9FF' : '#FFFFFF'}
            />
          );
        })}
        <Rect x={0} y={strip - 12} width={W} height={14} fill="#92400E" />
        <Rect x={0} y={winBottom - 2} width={W} height={14} fill="#92400E" />
        {Array.from({ length: Math.ceil(W / 220) + 1 }, (_, i) => (
          <Rect key={i} x={i * 220 - 5} y={strip} width={10} height={winBottom - strip} fill="#92400E" />
        ))}
        <Rect x={0} y={winBottom + 12} width={W} height={wallBottom - winBottom - 12} fill="#C2733F" />
        {Array.from({ length: Math.ceil(W / 90) }, (_, i) => (
          <Rect
            key={i}
            x={i * 90 + 8}
            y={winBottom + 24}
            width={74}
            height={Math.max(0, wallBottom - winBottom - 36)}
            rx={8}
            fill="#B4652F"
          />
        ))}
        <Rect x={0} y={wallBottom} width={W} height={H - wallBottom} fill="#E0F2FE" />
        {Array.from({ length: cols * rows }, (_, i) => {
          const c = i % cols;
          const r = Math.floor(i / cols);
          return (c + r) % 2 ? (
            <Rect
              key={i}
              x={c * tiles}
              y={wallBottom + r * tiles}
              width={tiles}
              height={tiles}
              fill="#7DD3FC"
              opacity={0.5}
            />
          ) : null;
        })}
      </Svg>

      {/* 1: a cozy table with a seal diner (4 adds a walrus friend) */}
      {stage >= 1 ? (
        <Animated.View
          entering={ZoomIn.springify().damping(11)}
          style={{ position: 'absolute', left: area.x + pw * 0.53 - table * 0.65, top: counterY - table * 0.92 }}>
          <Table size={table} cloth="#EF4444" friend={stage >= 4} />
        </Animated.View>
      ) : null}

      {/* 2: bunting + fish pictures in the top strip */}
      {stage >= 2 ? (
        <Animated.View entering={FadeInDown.springify()} style={{ position: 'absolute', left: 0, top: strip - 14 }}>
          <Svg width={W} height={44}>
            {Array.from({ length: Math.ceil(W / 46) }, (_, i) => (
              <Polygon
                key={i}
                points={`${i * 46 + 4},2 ${i * 46 + 42},2 ${i * 46 + 23},40`}
                fill={['#F43F5E', '#FBBF24', '#22C55E', '#38BDF8', '#A78BFA'][i % 5]}
              />
            ))}
          </Svg>
        </Animated.View>
      ) : null}
      {stage >= 2
        ? [area.x + 10, area.x + pw - pic - 10].map((px, i) => (
            <Animated.View
              key={px}
              entering={ZoomIn.delay(200 + i * 150).springify()}
              style={[{ position: 'absolute', left: px, top: strip - pic - 18, transformOrigin: 'top' }, sway]}>
              <FishPicture size={pic} color={i ? '#F43F5E' : '#FB923C'} />
            </Animated.View>
          ))
        : null}

      {/* 3: the big sign, centred in the top strip */}
      {stage >= 3 ? (
        <Animated.View
          entering={ZoomIn.springify().damping(9)}
          style={[{ position: 'absolute', left: area.x + pw / 2 - signW / 2, top: strip - signW * 0.34 - 26 }, floaty]}>
          <Sign w={signW} />
        </Animated.View>
      ) : null}

      {/* 4: lanterns hanging in the window */}
      {stage >= 4
        ? [0.12, 0.34, 0.66, 0.88].map((lx, i) => (
            <Animated.View
              key={lx}
              entering={FadeInDown.delay(i * 150).springify()}
              style={[{ position: 'absolute', left: area.x + pw * lx - 28, top: strip, transformOrigin: 'top' }, sway]}>
              <Lantern color={['#F43F5E', '#FBBF24', '#22C55E', '#A78BFA'][i]} />
            </Animated.View>
          ))
        : null}
    </View>
  );
}

function Table({ size, cloth, friend }: { size: number; cloth: string; friend: boolean }) {
  return (
    <View style={{ width: size * 1.3, height: size }}>
      <View style={{ position: 'absolute', left: size * 0.0, top: size * 0.06 }}>
        <CustomerArt
          c={{ kind: 'seal', name: '', tint: '#A7B4C2', hat: 'bow', hatColor: '#F59E0B' }}
          size={size * 0.62}
          happy
        />
      </View>
      {friend ? (
        <Animated.View
          entering={ZoomIn.springify()}
          style={{ position: 'absolute', left: size * 0.62, top: size * 0.02 }}>
          <CustomerArt
            c={{ kind: 'walrus', name: '', tint: '#B07A5A', hat: 'cap', hatColor: '#6366F1' }}
            size={size * 0.66}
            happy
          />
        </Animated.View>
      ) : null}
      <Svg width={size * 1.3} height={size} style={StyleSheet.absoluteFill} viewBox="0 0 130 100">
        <Rect x={61} y={60} width={8} height={40} fill="#92400E" />
        <Path d="M10 58 H120 L112 76 H18 Z" fill={cloth} />
        <Path d="M10 58 H120" stroke="#FFFFFF" strokeWidth={3} strokeDasharray="8 8" />
        <Ellipse cx={40} cy={55} rx={14} ry={4} fill="#FFFFFF" />
        <Path d="M32 52 q8 -8 16 0 q-8 6 -16 0 Z" fill="#FB923C" />
        <Ellipse cx={92} cy={55} rx={14} ry={4} fill="#FFFFFF" />
        <Path d="M84 52 q8 -8 16 0 q-8 6 -16 0 Z" fill="#FBBF24" />
        <Rect x={61} y={38} width={8} height={18} rx={3} fill="#BAE6FD" />
        <Circle cx={65} cy={36} r={5} fill="#F43F5E" />
      </Svg>
    </View>
  );
}

function FishPicture({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d="M50 0 L30 18 M50 0 L70 18" stroke="#7C2D12" strokeWidth={3} />
      <Rect x={10} y={16} width={80} height={76} rx={8} fill="#92400E" />
      <Rect x={18} y={24} width={64} height={60} rx={4} fill="#E0F2FE" />
      <Path d="M28 54 q18 -18 36 0 q-18 16 -36 0 Z M64 54 l12 -10 v20 Z" fill={color} />
      <Circle cx={36} cy={52} r={2.5} fill="#1F2937" />
    </Svg>
  );
}

function Sign({ w }: { w: number }) {
  const h = w * 0.34;
  return (
    <Svg width={w} height={h + 20} viewBox={`0 0 ${w} ${h + 20}`}>
      <Line x1={w * 0.2} y1={0} x2={w * 0.2} y2={20} stroke="#7C2D12" strokeWidth={4} />
      <Line x1={w * 0.8} y1={0} x2={w * 0.8} y2={20} stroke="#7C2D12" strokeWidth={4} />
      <Rect x={0} y={20} width={w} height={h} rx={h * 0.3} fill="#7C2D12" />
      <Rect x={8} y={28} width={w - 16} height={h - 16} rx={h * 0.25} fill="#F97316" />
      {Array.from({ length: 12 }, (_, i) => (
        <Circle key={i} cx={20 + (i * (w - 40)) / 11} cy={34} r={4} fill={i % 2 ? '#FEF08A' : '#FFFFFF'} />
      ))}
      <SvgText x={w / 2} y={20 + h * 0.68} fontSize={h * 0.36} fontWeight="bold" fill="#FFFFFF" textAnchor="middle">
        {"FIN'S FISH CAFÉ"}
      </SvgText>
    </Svg>
  );
}

function Lantern({ color }: { color: string }) {
  return (
    <Svg width={56} height={110} viewBox="0 0 56 110">
      <Line x1={28} y1={0} x2={28} y2={34} stroke="#7C2D12" strokeWidth={2} />
      <Circle cx={28} cy={66} r={30} fill={color} opacity={0.25} />
      <Rect x={18} y={32} width={20} height={8} rx={3} fill="#7C2D12" />
      <Ellipse cx={28} cy={64} rx={20} ry={24} fill={color} />
      <Path d="M18 48 Q28 64 18 82 M38 48 Q28 64 38 82" stroke="#FFFFFF" strokeWidth={2} opacity={0.6} fill="none" />
      <Rect x={20} y={86} width={16} height={6} rx={3} fill="#7C2D12" />
    </Svg>
  );
}

function FairyLights({ left, top, width }: { left: number; top: number; width: number }) {
  const twinkle = useSharedValue(0);
  useEffect(() => {
    twinkle.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, [twinkle]);
  const odd = useAnimatedStyle(() => ({ opacity: 0.45 + twinkle.value * 0.55 }));
  const even = useAnimatedStyle(() => ({ opacity: 1 - twinkle.value * 0.55 }));
  const n = Math.ceil(width / 56);
  const bulbs = (phase: number) => (
    <Svg width={width} height={30} style={StyleSheet.absoluteFill}>
      {Array.from({ length: n }, (_, i) =>
        i % 2 === phase ? (
          <G key={i}>
            <Circle
              cx={i * 56 + 28}
              cy={16}
              r={12}
              fill={['#FDE047', '#F472B6', '#4ADE80', '#60A5FA'][i % 4]}
              opacity={0.35}
            />
            <Circle cx={i * 56 + 28} cy={16} r={7} fill={['#FDE047', '#F472B6', '#4ADE80', '#60A5FA'][i % 4]} />
          </G>
        ) : null
      )}
    </Svg>
  );
  return (
    <Animated.View
      entering={FadeIn.duration(500)}
      pointerEvents="none"
      style={{ position: 'absolute', left, top, width, height: 30 }}>
      <Svg width={width} height={30} style={StyleSheet.absoluteFill}>
        <Path
          d={Array.from({ length: n }, (_, i) => `${i ? 'Q' : 'M0 8 Q'}${i * 56 + 28} 22 ${(i + 1) * 56} 8`).join(' ')}
          stroke="#334155"
          strokeWidth={2}
          fill="none"
        />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, odd]}>{bulbs(1)}</Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, even]}>{bulbs(0)}</Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wallet: {
    position: 'absolute',
    left: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  barTrack: { width: 180, height: 14, borderRadius: 7, backgroundColor: '#FED7AA', overflow: 'hidden' },
  barFill: { height: 14, borderRadius: 7, backgroundColor: '#F97316' },
  nameRow: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  nameTag: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: '#FFFFFFE6',
  },
  bubble: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    paddingHorizontal: 24,
    paddingVertical: 18,
    shadowColor: '#7C2D12',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  bubbleTail: { position: 'absolute', left: -24, bottom: 24 },
});
