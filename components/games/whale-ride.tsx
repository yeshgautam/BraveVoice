// Whale Ride: Fin rides a big friendly whale across the ocean, hopping from island to island on the
// way home. Each island holds a riddle on a scroll ("I'm cold and white and fall from the sky…").
// Guess out loud if you like — then the island's signpost flips to show the answer as a picture and
// a word (after a short think, or tap the "?" to peek), so nobody is ever stuck on a guess. Say the
// answer and the whale makes a splash jump to that island. Eight islands bring Fin home to win.
// Bonus only: a smooth start makes the whale blow a rainbow spout (+1 star), and a long stretchy
// word turns the jump into a flip.

import * as Haptics from 'expo-haptics';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { Character, CharacterAction } from '@/components/characters/character';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { shuffle } from '@/lib/game-words';

const HOPS = 8;
const THINK_MS = 4500; // time to guess before the signpost shows the answer by itself
const JUMP_MS = 1300;
const FLIP_HOLD_MS = 2200; // a word stretched this long earns a flip (bonus only)

type Hint = 'snow' | 'sun' | 'moon' | 'star' | 'fish' | 'ball' | 'egg' | 'apple' | 'rain' | 'cake' | 'tree' | 'ice';
const RIDDLES: { q: string; a: Hint }[] = [
  { q: "I'm cold and white and I fall from the sky.", a: 'snow' },
  { q: 'I shine in the sky all day and keep you warm.', a: 'sun' },
  { q: "I come out at night. I'm round and bright.", a: 'moon' },
  { q: 'I twinkle, twinkle in the night sky.', a: 'star' },
  { q: 'I swim in the sea and Fin loves to eat me!', a: 'fish' },
  { q: "I'm round. You can bounce me and kick me.", a: 'ball' },
  { q: 'A hen lays me. I have a shell.', a: 'egg' },
  { q: "I'm red and crunchy and I grow on a tree.", a: 'apple' },
  { q: 'I fall from the clouds and make puddles.', a: 'rain' },
  { q: 'I have candles on top on your birthday.', a: 'cake' },
  { q: "I'm tall, with a trunk and lots of leaves.", a: 'tree' },
  { q: "I'm cold and hard, and I melt in the sun.", a: 'ice' },
];

type IslandKind = 'dock' | 'igloo' | 'pines' | 'snowman' | 'seals' | 'home';
const MIDDLE: IslandKind[] = ['igloo', 'pines', 'snowman', 'seals'];
const ISLAND_COLORS = ['#FDE68A', '#BBF7D0', '#FBCFE8', '#BAE6FD', '#DDD6FE', '#FED7AA'];

export default function WhaleRide({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('All aboard the whale! Can you guess the riddle?');
  const [riddles, setRiddles] = useState(() => shuffle(RIDDLES).slice(0, HOPS));
  const [hops, setHops] = useState(0);
  const [shown, setShown] = useState(false); // the answer is showing on the signpost
  const [jumping, setJumping] = useState(false);
  const [stars, setStars] = useState(0);
  const [won, setWon] = useState(false);
  const [splash, setSplash] = useState<{ key: number; x: number } | null>(null);
  const [rainbow, setRainbow] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  const w = area.width;
  const h = area.height;
  const seaY = h * 0.68; // the waterline in the play rect
  const spacing = w * 0.62;
  const baseX = w * 0.17; // the island Fin just reached
  const islandW = Math.min(w * 0.34, 380);
  const islandH = Math.min(h * 0.17, islandW * 0.45);
  const whaleW = Math.min(w * 0.34, h * 0.46, 420);
  const whaleX = baseX + spacing * 0.46;
  const card = Math.max(150, Math.min(h * 0.25, 230));

  const scroll = useSharedValue(0);
  const jump = useSharedValue(0);
  const flip = useSharedValue(0);
  useEffect(() => {
    if (!jumping) scroll.value = hops * spacing; // keep the world lined up after a rotation
  }, [spacing, hops, jumping, scroll]);

  // Each new riddle: a moment to think and guess, then the signpost shows the answer.
  const riddle = riddles[Math.min(hops, HOPS - 1)];
  useEffect(() => {
    if (won || hops >= HOPS) return;
    setShown(false);
    const ask = hops > 0 ? setTimeout(() => fin.think('Hmm… what could it be? Guess out loud!'), 1800) : undefined;
    const t = setTimeout(() => setShown(true), THINK_MS);
    return () => {
      clearTimeout(t);
      if (ask) clearTimeout(ask);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hops, won]);
  useEffect(() => {
    if (shown && !jumping && !won) fin.set('talking', `It's "${riddle.a}"! Say it to jump!`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout);
    setRiddles(shuffle(RIDDLES).slice(0, HOPS));
    setHops(0);
    setJumping(false);
    setStars(0);
    setWon(false);
    scroll.value = 0;
    fin.say('Back to the start dock — all aboard!', 'wave');
  }, [fin, scroll]);

  const peek = () => {
    if (shown) return;
    setShown(true);
    Haptics.selectionAsync();
  };

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const { heldMs, smoothStart } = voice.lastAttempt();
    const n = hops + 1;
    setJumping(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSplash({ key: Date.now(), x: whaleX });
    if (smoothStart) {
      setStars((s) => s + 1);
      setRainbow((r) => r + 1);
    }
    const flipping = heldMs >= FLIP_HOLD_MS;
    fin.set('jump', flipping ? 'Stretchy word — a whale FLIP!' : 'SPLASH! Jump!');
    scroll.value = withTiming(n * spacing, { duration: JUMP_MS, easing: Easing.inOut(Easing.quad) });
    jump.value = 0;
    jump.value = withTiming(1, { duration: JUMP_MS, easing: Easing.linear });
    flip.value = 0;
    if (flipping) flip.value = withTiming(1, { duration: JUMP_MS, easing: Easing.inOut(Easing.cubic) });
    later(() => {
      setSplash({ key: Date.now(), x: whaleX });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      setHops(n);
      setJumping(false);
      if (n >= HOPS) {
        fin.cheer('Home sweet home! What a ride!');
        later(() => setWon(true), 1400);
      } else fin.cheer(n === HOPS - 1 ? 'One more island to home!' : 'Land ho! Here comes a new riddle…');
    }, JUMP_MS);
  };

  const canTalk = shown && !jumping && !won && hops < HOPS;

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      sideFin={false}
      progress={`${hops} / ${HOPS}`}
      scene={<OceanSky width={area.fullWidth} height={area.fullHeight} seaY={area.y + seaY} scroll={scroll} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <View
            style={{
              alignItems: 'center',
              gap: 10,
              flexDirection: area.fullWidth > area.fullHeight ? 'column' : 'row',
            }}>
            <StarCounter n={stars} />
            <MicButton
              word={canTalk ? riddle.a : null}
              enabled={canTalk}
              say={voice.say}
              listening={voice.listening}
              onResult={onResult}
              showWord={false}
              hint="Guess the riddle!"
            />
          </View>
        )
      }>
      <View style={{ width: w, height: h }}>
        {/* the islands, scrolling past as the whale jumps */}
        <World scroll={scroll}>
          {Array.from({ length: HOPS + 1 }, (_, i) => {
            if (i < hops - 1 || i > hops + 2) return null;
            const kind: IslandKind = i === 0 ? 'dock' : i === HOPS ? 'home' : MIDDLE[(i - 1) % MIDDLE.length];
            const cx = baseX + i * spacing;
            return (
              <View key={i} pointerEvents="box-none">
                <Island kind={kind} x={cx} y={seaY} width={islandW} height={islandH} color={ISLAND_COLORS[i % 6]} />
                {i === hops + 1 && !won ? (
                  <Signpost
                    x={cx}
                    bottom={seaY - islandH * 0.55}
                    size={card}
                    hint={riddles[i - 1].a}
                    shown={shown}
                    onPeek={peek}
                  />
                ) : null}
              </View>
            );
          })}
        </World>

        <Whale
          x={whaleX}
          y={seaY}
          width={whaleW}
          jump={jump}
          flip={flip}
          height={h}
          action={fin.mood.action}
          outfit={game.outfit}
          rainbow={rainbow}
        />
        {splash ? <Splash key={splash.key} x={splash.x} y={seaY} size={whaleW} /> : null}

        {/* the riddle scroll */}
        {hops < HOPS && !won ? (
          <Animated.View
            key={hops}
            entering={FadeInDown.delay(jumping ? 0 : 250)
              .springify()
              .damping(14)}
            style={[styles.scroll, { left: (w - Math.min(w * 0.94, 760)) / 2, width: Math.min(w * 0.94, 760) }]}>
            <ScrollArt />
            <T size={15} weight="heavy" color="#92400E">
              RIDDLE {hops + 1}
            </T>
            <T size={w < 700 ? 26 : 32} weight="title" color="#4A2E0E" style={{ textAlign: 'center' }}>
              {riddle.q}
            </T>
          </Animated.View>
        ) : null}
      </View>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces                                                               */
/* ------------------------------------------------------------------ */

function World({ scroll, children }: { scroll: SharedValue<number>; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: -scroll.value }] }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="box-none">
      {children}
    </Animated.View>
  );
}

/** A snowy little island sitting on the waterline. */
function Island({
  kind,
  x,
  y,
  width,
  height,
  color,
}: {
  kind: IslandKind;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}) {
  const H = height * 2.2; // room above for whatever stands on it
  return (
    <View
      pointerEvents="none"
      style={[styles.abs, { left: x - width / 2, top: y - H + height * 0.3, width, height: H }]}>
      <Svg width={width} height={H} viewBox="0 0 200 220">
        {/* ground */}
        <Ellipse cx={100} cy={196} rx={98} ry={18} fill="#0E6BA8" opacity={0.35} />
        <Path d="M6 192 Q30 140 100 136 Q170 140 194 192 Z" fill={color} />
        <Path d="M30 160 Q100 128 170 160 Q150 146 100 144 Q50 146 30 160 Z" fill="#FFFFFF" />
        <Path d="M20 172 Q100 134 180 172 Q166 152 100 144 Q34 152 20 172 Z" fill="#FFFFFF" opacity={0.9} />
        {kind === 'dock' && (
          <G>
            <Rect x={120} y={150} width={80} height={10} fill="#A16207" />
            {[128, 150, 172, 194].map((px) => (
              <Rect key={px} x={px - 3} y={150} width={6} height={40} fill="#854D0E" />
            ))}
            <Path d="M60 150 L60 92" stroke="#854D0E" strokeWidth={5} />
            <Path d="M62 94 L96 104 L62 116 Z" fill="#E8724A" />
          </G>
        )}
        {kind === 'igloo' && (
          <G>
            <Path d="M54 150 Q54 92 100 92 Q146 92 146 150 Z" fill="#F0F9FF" stroke="#BAE6FD" strokeWidth={3} />
            <Path d="M60 120 L140 120 M56 136 L144 136 M78 104 L122 104" stroke="#BAE6FD" strokeWidth={3} />
            <Path d="M86 150 Q86 124 100 124 Q114 124 114 150 Z" fill="#1E3A5F" />
          </G>
        )}
        {kind === 'pines' && (
          <G>
            {[
              [70, 1],
              [104, 1.25],
              [138, 0.95],
            ].map(([px, s]) => (
              <G key={px} transform={`translate(${px} 150) scale(${s})`}>
                <Rect x={-4} y={-14} width={8} height={14} fill="#854D0E" />
                <Polygon points="0,-74 -24,-14 24,-14" fill="#16A34A" />
                <Polygon points="0,-74 -14,-46 14,-46" fill="#FFFFFF" />
              </G>
            ))}
          </G>
        )}
        {kind === 'snowman' && (
          <G>
            <Circle cx={100} cy={130} r={22} fill="#FFFFFF" stroke="#E0F2FE" strokeWidth={3} />
            <Circle cx={100} cy={96} r={16} fill="#FFFFFF" stroke="#E0F2FE" strokeWidth={3} />
            <Circle cx={94} cy={92} r={2.5} fill="#1F2433" />
            <Circle cx={106} cy={92} r={2.5} fill="#1F2433" />
            <Path d="M100 98 L114 101 L100 102 Z" fill="#F97316" />
            <Rect x={88} y={70} width={24} height={12} fill="#1F2433" />
            <Rect x={84} y={80} width={32} height={4} fill="#1F2433" />
            <Path d="M86 110 Q100 116 114 110" stroke="#EF4444" strokeWidth={5} fill="none" />
          </G>
        )}
        {kind === 'seals' && (
          <G>
            {[
              [76, 1],
              [126, -1],
            ].map(([px, d]) => (
              <G key={px} transform={`translate(${px} 148) scale(${d} 1)`}>
                <Path d="M-26 0 Q-24 -30 6 -34 Q20 -36 22 -22 Q16 -4 -26 0 Z" fill="#94A3B8" />
                <Circle cx={12} cy={-26} r={2.5} fill="#1F2433" />
                <Circle cx={20} cy={-22} r={2} fill="#1F2433" />
                <Path d="M-26 0 L-34 -8 L-34 6 Z" fill="#64748B" />
              </G>
            ))}
            <Circle cx={100} cy={96} r={10} fill="#EF4444" />
            <Path d="M92 92 Q100 100 108 92" stroke="#FFFFFF" strokeWidth={3} fill="none" />
          </G>
        )}
        {kind === 'home' && (
          <G>
            <Path d="M40 150 Q40 104 76 104 Q112 104 112 150 Z" fill="#F0F9FF" stroke="#BAE6FD" strokeWidth={3} />
            <Path d="M66 150 Q66 128 76 128 Q86 128 86 150 Z" fill="#1E3A5F" />
            <Path d="M134 150 L140 48 L160 48 L166 150 Z" fill="#FFFFFF" />
            <Rect x={137} y={78} width={26} height={12} fill="#E8724A" />
            <Rect x={135} y={112} width={30} height={12} fill="#E8724A" />
            <Rect x={138} y={30} width={24} height={18} rx={3} fill="#FDE68A" />
            <Path d="M134 30 L150 16 L166 30 Z" fill="#E8724A" />
            {[60, 84, 108].map((px, k) => (
              <Path key={px} d={`M${px} 60 l10 14 l-20 0 z`} fill={['#F472B6', '#FACC15', '#60A5FA'][k]} />
            ))}
            <Line x1={50} y1={60} x2={118} y2={60} stroke="#94A3B8" strokeWidth={2} />
          </G>
        )}
      </Svg>
    </View>
  );
}

/** The signpost on the next island: "?" while you think, then the answer as a picture and a word. */
function Signpost({
  x,
  bottom,
  size,
  hint,
  shown,
  onPeek,
}: {
  x: number;
  bottom: number;
  size: number;
  hint: Hint;
  shown: boolean;
  onPeek: () => void;
}) {
  const wob = useSharedValue(0);
  useEffect(() => {
    wob.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [wob]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${(wob.value - 0.5) * (shown ? 2 : 6)}deg` }] }));
  const post = size * 0.35;
  return (
    <View
      pointerEvents="box-none"
      style={[styles.abs, { left: x - size / 2, top: bottom - size - post, width: size, height: size + post }]}>
      <View style={[styles.post, { left: size / 2 - 7, top: size - 6, height: post + 6 }]} />
      <Animated.View style={[{ width: size, height: size, transformOrigin: 'bottom' }, style]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={shown ? `The answer is ${hint}` : 'Peek at the answer'}
          onPress={onPeek}
          style={[styles.sign, { width: size, height: size, borderRadius: size * 0.16 }]}>
          {shown ? (
            <Animated.View key="a" entering={ZoomIn.springify().damping(10)} style={{ alignItems: 'center' }}>
              <HintArt hint={hint} size={size * 0.56} />
              <T size={size * 0.2} weight="fun" color="#1A6FA8">
                {hint}
              </T>
            </Animated.View>
          ) : (
            <Animated.View key="q" entering={FadeIn} style={{ alignItems: 'center' }}>
              <T size={size * 0.5} weight="fun" color="#E8724A">
                ?
              </T>
              <T size={15} weight="heavy" color="#6E6B88">
                tap to peek
              </T>
            </Animated.View>
          )}
        </Pressable>
      </Animated.View>
    </View>
  );
}

/** Big friendly whale with Fin on its back. Bobs on the waves; jumps (and maybe flips) on a word. */
function Whale({
  x,
  y,
  width,
  jump,
  flip,
  height,
  action,
  outfit,
  rainbow,
}: {
  x: number;
  y: number;
  width: number;
  jump: SharedValue<number>;
  flip: SharedValue<number>;
  height: number;
  action: CharacterAction;
  outfit: GameInfo['outfit'];
  rainbow: number;
}) {
  const bob = useSharedValue(0);
  useEffect(() => {
    bob.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [bob]);
  const H = width * 0.62;
  const style = useAnimatedStyle(() => {
    const p = jump.value;
    const arc = p > 0 && p < 1 ? Math.sin(p * Math.PI) : 0;
    return {
      transform: [
        { translateX: x - width / 2 },
        { translateY: y - H * 0.62 + bob.value * 6 - arc * height * 0.3 },
        { rotate: `${arc > 0 ? (p - 0.5) * 40 - flip.value * 360 : (bob.value - 0.5) * 4}deg` },
      ],
    };
  });
  const finSize = width * 0.42;
  return (
    <Animated.View pointerEvents="none" style={[styles.abs, { width, height: H }, style]}>
      <Spout size={width * 0.3} left={width * 0.6} />
      {rainbow ? <Spout key={rainbow} rainbow size={width * 0.34} left={width * 0.58} /> : null}
      <View style={[styles.abs, { left: width * 0.3, top: -finSize * 0.42 }]}>
        <Character kind="fin" size={finSize} action={action} outfit={outfit} />
      </View>
      <Svg width={width} height={H} viewBox="0 0 300 186">
        {/* tail */}
        <Path d="M40 96 Q14 70 4 40 Q26 54 40 62 Q50 40 70 30 Q62 64 70 96 Z" fill="#3B82C4" />
        {/* body */}
        <Path d="M40 104 Q50 40 160 40 Q270 40 290 110 Q296 150 240 162 L90 162 Q50 150 40 104 Z" fill="#4A9AD8" />
        <Path d="M70 128 Q160 172 284 128 Q290 156 240 164 L96 164 Q70 152 70 128 Z" fill="#DCEFFC" />
        {[120, 150, 180, 210, 240].map((gx) => (
          <Path key={gx} d={`M${gx} 136 L${gx + 6} 160`} stroke="#B9DDF2" strokeWidth={4} strokeLinecap="round" />
        ))}
        {/* flipper */}
        <Path d="M150 126 Q140 160 112 166 Q130 140 136 120 Z" fill="#3B82C4" />
        {/* face */}
        <Circle cx={244} cy={96} r={9} fill="#1F2433" />
        <Circle cx={247} cy={92} r={3} fill="#FFFFFF" />
        <Ellipse cx={262} cy={114} rx={10} ry={6} fill="#F9A8D4" opacity={0.8} />
        <Path d="M232 124 Q254 138 278 122" stroke="#1F2433" strokeWidth={4} fill="none" strokeLinecap="round" />
        <Path d="M200 52 Q212 46 222 54" stroke="#7DB9E8" strokeWidth={4} fill="none" strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

/** The whale's spout: a puff every few seconds; a rainbow one after a smooth start. */
function Spout({ rainbow = false, size, left }: { rainbow?: boolean; size: number; left: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = rainbow
      ? withSequence(withTiming(1, { duration: 900 }), withDelay(900, withTiming(0, { duration: 500 })))
      : withRepeat(
          withSequence(
            withDelay(3200, withTiming(1, { duration: 500 })),
            withTiming(0, { duration: 700, easing: Easing.in(Easing.quad) })
          ),
          -1
        );
  }, [t, rainbow]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value,
    transform: [{ translateY: (1 - t.value) * size * 0.5 }, { scaleY: 0.3 + t.value * 0.7 }],
  }));
  const colors = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#8B5CF6'];
  return (
    <Animated.View
      style={[styles.abs, { left, top: -size * 1.05, width: size, height: size, transformOrigin: 'bottom' }, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {rainbow ? (
          colors.map((c, i) => (
            <Path
              key={c}
              d={`M50 100 Q${20 - i * 3} ${50 - i * 4} ${6 + i * 2} ${20 + i * 6}`}
              stroke={c}
              strokeWidth={6}
              fill="none"
              strokeLinecap="round"
            />
          ))
        ) : (
          <G>
            <Path d="M50 100 Q46 50 24 24" stroke="#BFE9FF" strokeWidth={9} fill="none" strokeLinecap="round" />
            <Path d="M50 100 Q54 50 76 24" stroke="#BFE9FF" strokeWidth={9} fill="none" strokeLinecap="round" />
            <Circle cx={22} cy={20} r={8} fill="#E0F7FF" />
            <Circle cx={78} cy={20} r={8} fill="#E0F7FF" />
            <Circle cx={50} cy={30} r={7} fill="#E0F7FF" />
          </G>
        )}
      </Svg>
    </Animated.View>
  );
}

/** A big white splash ring when the whale leaves or lands in the water. */
function Splash({ x, y, size }: { x: number; y: number; size: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [t]);
  const drops = [-70, -45, -20, 0, 20, 45, 70];
  return (
    <View pointerEvents="none" style={[styles.abs, { left: x, top: y }]}>
      {drops.map((deg) => (
        <Drop key={deg} t={t} deg={deg} dist={size * 0.45} />
      ))}
    </View>
  );
}

function Drop({ t, deg, dist }: { t: SharedValue<number>; deg: number; dist: number }) {
  const rad = ((deg - 90) * Math.PI) / 180;
  const style = useAnimatedStyle(() => ({
    opacity: 1 - t.value,
    transform: [
      { translateX: Math.cos(rad) * dist * t.value - 14 },
      { translateY: Math.sin(rad) * dist * t.value + t.value * t.value * dist * 0.6 - 14 },
      { scale: 1.2 - t.value * 0.5 },
    ],
  }));
  return <Animated.View style={[styles.drop, style]} />;
}

function StarCounter({ n }: { n: number }) {
  const bump = useSharedValue(1);
  useEffect(() => {
    if (n) bump.value = withSequence(withSpring(1.3, { damping: 5 }), withSpring(1));
  }, [n, bump]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));
  return (
    <Animated.View style={[styles.counter, style]}>
      <Svg width={30} height={30} viewBox="0 0 100 100">
        <Polygon points="50,6 62,38 96,38 68,58 79,92 50,72 21,92 32,58 4,38 38,38" fill="#FACC15" />
      </Svg>
      <T size={24} weight="fun" color="#B45309">
        {n}
      </T>
    </Animated.View>
  );
}

/** Parchment behind the riddle (a real scroll, curled ends and all). */
function ScrollArt() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 400 100" preserveAspectRatio="none">
        <Rect x={10} y={4} width={380} height={92} rx={10} fill="#FEF3C7" />
        <Rect x={0} y={0} width={18} height={100} rx={9} fill="#FCD34D" />
        <Rect x={382} y={0} width={18} height={100} rx={9} fill="#FCD34D" />
      </Svg>
    </View>
  );
}

/** Simple pictures for the answers. */
function HintArt({ hint, size }: { hint: Hint; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {hint === 'snow' && (
        <G stroke="#38BDF8" strokeWidth={6} strokeLinecap="round">
          {[0, 60, 120].map((a) => (
            <G key={a} transform={`rotate(${a} 50 50)`}>
              <Line x1={50} y1={10} x2={50} y2={90} />
              <Line x1={50} y1={22} x2={40} y2={12} />
              <Line x1={50} y1={22} x2={60} y2={12} />
              <Line x1={50} y1={78} x2={40} y2={88} />
              <Line x1={50} y1={78} x2={60} y2={88} />
            </G>
          ))}
        </G>
      )}
      {hint === 'sun' && (
        <G>
          {Array.from({ length: 8 }, (_, i) => (
            <Line
              key={i}
              x1={50}
              y1={6}
              x2={50}
              y2={20}
              stroke="#F59E0B"
              strokeWidth={6}
              strokeLinecap="round"
              transform={`rotate(${i * 45} 50 50)`}
            />
          ))}
          <Circle cx={50} cy={50} r={24} fill="#FACC15" />
        </G>
      )}
      {hint === 'moon' && (
        <Path d="M62 12 A40 40 0 1 0 88 66 A32 32 0 1 1 62 12 Z" fill="#FDE68A" stroke="#F59E0B" strokeWidth={3} />
      )}
      {hint === 'star' && (
        <Polygon
          points="50,6 62,38 96,38 68,58 79,92 50,72 21,92 32,58 4,38 38,38"
          fill="#FACC15"
          stroke="#F59E0B"
          strokeWidth={3}
        />
      )}
      {hint === 'fish' && (
        <G>
          <Ellipse cx={44} cy={50} rx={32} ry={20} fill="#FB923C" />
          <Path d="M72 50 l22 -18 l0 36 z" fill="#F97316" />
          <Circle cx={28} cy={45} r={5} fill="#FFFFFF" />
          <Circle cx={27} cy={45} r={2.6} fill="#1F2433" />
        </G>
      )}
      {hint === 'ball' && (
        <G>
          <Circle cx={50} cy={50} r={38} fill="#EF4444" />
          <Path d="M12 50 Q50 30 88 50" stroke="#FFFFFF" strokeWidth={7} fill="none" />
          <Path d="M14 62 Q50 46 86 62" stroke="#FACC15" strokeWidth={7} fill="none" />
        </G>
      )}
      {hint === 'egg' && (
        <Path
          d="M50 8 C76 8 86 50 86 64 C86 84 70 94 50 94 C30 94 14 84 14 64 C14 50 24 8 50 8 Z"
          fill="#FFF7ED"
          stroke="#FDBA74"
          strokeWidth={4}
        />
      )}
      {hint === 'apple' && (
        <G>
          <Path
            d="M50 30 C30 18 10 30 14 56 C18 80 36 94 50 86 C64 94 82 80 86 56 C90 30 70 18 50 30 Z"
            fill="#EF4444"
          />
          <Path d="M50 30 L54 12" stroke="#854D0E" strokeWidth={5} strokeLinecap="round" />
          <Path d="M56 18 Q70 8 78 18 Q66 26 56 18 Z" fill="#22C55E" />
        </G>
      )}
      {hint === 'rain' && (
        <G>
          <Path
            d="M24 56 Q10 56 12 42 Q14 30 28 32 Q32 14 52 16 Q70 16 72 32 Q90 30 90 46 Q88 58 74 56 Z"
            fill="#94A3B8"
          />
          {[30, 50, 70].map((dx, i) => (
            <Path
              key={dx}
              d={`M${dx} ${66 + (i % 2) * 6} q-5 10 0 14 q5 -4 0 -14 z`}
              fill="#38BDF8"
              stroke="#38BDF8"
              strokeWidth={4}
            />
          ))}
        </G>
      )}
      {hint === 'cake' && (
        <G>
          <Rect x={16} y={50} width={68} height={38} rx={6} fill="#F9A8D4" />
          <Path d="M16 58 Q25 66 33 58 Q42 66 50 58 Q58 66 67 58 Q76 66 84 58 L84 50 L16 50 Z" fill="#FFFFFF" />
          {[34, 50, 66].map((cx) => (
            <G key={cx}>
              <Rect x={cx - 3} y={30} width={6} height={20} fill="#60A5FA" />
              <Path d={`M${cx} 18 q6 6 0 12 q-6 -6 0 -12 z`} fill="#F97316" />
            </G>
          ))}
        </G>
      )}
      {hint === 'tree' && (
        <G>
          <Rect x={42} y={58} width={16} height={34} rx={3} fill="#92400E" />
          <Circle cx={50} cy={40} r={30} fill="#22C55E" />
          <Circle cx={30} cy={52} r={18} fill="#16A34A" />
          <Circle cx={70} cy={52} r={18} fill="#16A34A" />
        </G>
      )}
      {hint === 'ice' && (
        <G>
          <Polygon points="20,36 56,24 84,38 48,52" fill="#E0F7FF" stroke="#7DD3FC" strokeWidth={3} />
          <Polygon points="20,36 48,52 48,88 20,72" fill="#BAE6FD" stroke="#7DD3FC" strokeWidth={3} />
          <Polygon points="48,52 84,38 84,74 48,88" fill="#93D7F7" stroke="#7DD3FC" strokeWidth={3} />
          <Path d="M28 46 L36 50" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" />
        </G>
      )}
    </Svg>
  );
}

/* ------------------------------------------------------------------ */
/* Scene                                                                */
/* ------------------------------------------------------------------ */

/** Big sky over a wide ocean; distant icebergs and clouds drift slower than the islands (parallax). */
function OceanSky({
  width,
  height,
  seaY,
  scroll,
}: {
  width: number;
  height: number;
  seaY: number;
  scroll: SharedValue<number>;
}) {
  const far = useAnimatedStyle(() => ({ transform: [{ translateX: -((scroll.value * 0.15) % width) }] }));
  const near = useAnimatedStyle(() => ({ transform: [{ translateX: -((scroll.value * 0.6) % 160) }] }));
  const horizon = seaY - (height - seaY) * 0.35;
  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient colors={['#7DD3FC', '#BAE6FD', '#FDE7D6']} style={[styles.abs, { width, height: horizon + 2 }]} />
      <LinearGradient
        colors={['#3BA7E0', '#1F7FC2', '#145C99']}
        style={[styles.abs, { top: horizon, width, height: height - horizon }]}
      />
      <Svg width={width} height={horizon} style={styles.abs}>
        <Circle cx={width * 0.12} cy={horizon * 0.3} r={40} fill="#FFF3B0" />
      </Svg>
      {/* far away: clouds and icebergs, two screens wide so they can loop */}
      <Animated.View style={[styles.abs, { width: width * 2, height }, far]}>
        <Svg width={width * 2} height={height}>
          {[0, 1].map((k) => (
            <G key={k} transform={`translate(${k * width} 0)`}>
              {[0.2, 0.55, 0.85].map((f, i) => (
                <G key={f} transform={`translate(${width * f} ${horizon * (0.22 + i * 0.12)})`}>
                  <Ellipse cx={0} cy={0} rx={60} ry={20} fill="#FFFFFF" opacity={0.85} />
                  <Ellipse cx={30} cy={-12} rx={36} ry={20} fill="#FFFFFF" opacity={0.85} />
                </G>
              ))}
              {[0.1, 0.45, 0.78].map((f, i) => (
                <Path
                  key={f}
                  d={`M${width * f} ${horizon} l${30 + i * 10} -${40 + i * 14} l20 14 l24 -30 l${40 + i * 8} ${56 + i * 16} Z`}
                  fill="#F0F9FF"
                  stroke="#BAE6FD"
                  strokeWidth={2}
                />
              ))}
            </G>
          ))}
        </Svg>
      </Animated.View>
      {/* wave rows on the water */}
      <Animated.View style={[styles.abs, { top: horizon, width: width + 160, height: height - horizon }, near]}>
        <Svg width={width + 160} height={height - horizon}>
          {Array.from({ length: 7 }, (_, row) =>
            Array.from({ length: Math.ceil((width + 160) / 160) }, (_, i) => (
              <Path
                key={`${row}-${i}`}
                d={`M${i * 160 + (row % 2) * 80} ${30 + row * ((height - horizon) / 7)} q20 -12 40 0 t40 0`}
                stroke="#9BD8F5"
                strokeWidth={3}
                fill="none"
                strokeLinecap="round"
                opacity={0.7}
              />
            ))
          )}
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute', left: 0, top: 0 },
  scroll: {
    position: 'absolute',
    top: 4,
    alignItems: 'center',
    paddingHorizontal: 44,
    paddingVertical: 16,
    gap: 4,
  },
  sign: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 6,
    borderColor: '#A16207',
    shadowColor: '#1A1F3A',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  post: { position: 'absolute', width: 14, backgroundColor: '#854D0E', borderRadius: 4 },
  drop: { position: 'absolute', width: 28, height: 28, borderRadius: 14, backgroundColor: '#E0F7FF' },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
});
