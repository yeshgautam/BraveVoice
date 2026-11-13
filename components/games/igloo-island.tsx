// Igloo Island: a snowy island floats in a twilight sea under the aurora. Pick what to build next
// from three cards, read that building's sentence out loud ("I want a big igloo."), then tap a
// glowing spot on the island to drop it in. Starting smoothly or stretching the sentence out also
// earns a RARE decoration (rainbow ice tower, aurora lamp…) that pops onto the island as a bonus.
// A town of six buildings wins the badge.

import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { Bouncy } from '@/components/app/glass';
import { Icon, T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { Sparkles } from '@/components/games/word-art';
import { GameInfo } from '@/constants/games';
import { shuffle } from '@/lib/game-words';

const GOAL = 6;
/** A sentence held this long was stretched out (or said nice and slow) — a rare-item bonus. */
const STRETCH_MS = 4200;

type Kind = 'igloo' | 'lighthouse' | 'fishShop' | 'iceCream' | 'school' | 'cabin' | 'trees' | 'rink';
const BUILDINGS: { kind: Kind; name: string; sentence: string; color: string }[] = [
  { kind: 'igloo', name: 'Igloo', sentence: 'I want a big igloo.', color: '#0EA5E9' },
  { kind: 'lighthouse', name: 'Lighthouse', sentence: "Let's build a tall lighthouse.", color: '#E5484D' },
  { kind: 'fishShop', name: 'Fish Shop', sentence: 'We need a fish shop.', color: '#2563EB' },
  { kind: 'iceCream', name: 'Ice Cream Hut', sentence: 'I love the ice cream hut.', color: '#EC4899' },
  { kind: 'school', name: 'Snow School', sentence: 'Here is the snow school.', color: '#F97316' },
  { kind: 'cabin', name: 'Cozy Cabin', sentence: 'My cabin is nice and warm.', color: '#9A6234' },
  { kind: 'trees', name: 'Snowy Trees', sentence: "Let's plant some snowy trees.", color: '#16A34A' },
  { kind: 'rink', name: 'Skating Rink', sentence: 'We can skate on the rink.', color: '#06B6D4' },
];
type Building = (typeof BUILDINGS)[number];

type Rare = 'rainbowTower' | 'auroraLamp' | 'goldFish' | 'fountain' | 'starFlag' | 'kingSnowman';
const RARES: { kind: Rare; name: string }[] = [
  { kind: 'rainbowTower', name: 'Rainbow Ice Tower' },
  { kind: 'auroraLamp', name: 'Aurora Lamp' },
  { kind: 'goldFish', name: 'Golden Fish Statue' },
  { kind: 'fountain', name: 'Crystal Fountain' },
  { kind: 'starFlag', name: 'Star Flag' },
  { kind: 'kingSnowman', name: 'Snowman King' },
];

// Building lots and decoration spots, in island units (-1…1 across the island's ellipse).
const LOTS: [number, number][] = [
  [-0.56, -0.42],
  [0.04, -0.5],
  [0.6, -0.42],
  [-0.62, 0.36],
  [0, 0.4],
  [0.62, 0.36],
];
const DECO_SPOTS: [number, number][] = [
  [-0.9, 0.02],
  [0.9, 0.02],
  [-0.31, 0.12],
  [0.31, 0.12],
  [-0.32, 0.82],
  [0.32, 0.82],
];

type Phase = 'choose' | 'say' | 'place';
type Placed = { lot: number; b: Building };
type Deco = { spot: number; r: (typeof RARES)[number] };

/** Three building choices, never one that's already on the island if it can be helped. */
function offer(built: Placed[]): Building[] {
  const used = new Set(built.map((p) => p.b.kind));
  const fresh = shuffle(BUILDINGS.filter((b) => !used.has(b.kind)));
  return [...fresh, ...shuffle(BUILDINGS.filter((b) => used.has(b.kind)))].slice(0, 3);
}

export default function IglooIsland({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Pick something to build on your island!');
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [decos, setDecos] = useState<Deco[]>([]);
  const [rares, setRares] = useState(() => shuffle(RARES));
  const [choices, setChoices] = useState<Building[]>(() => offer([]));
  const [chosen, setChosen] = useState<Building | null>(null);
  const [phase, setPhase] = useState<Phase>('choose');
  const [rarePending, setRarePending] = useState(false);
  const [rareShow, setRareShow] = useState<Deco | null>(null);
  const [burst, setBurst] = useState(0);
  const [won, setWon] = useState(false);

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  // Layout: choice cards / the sentence across the top band, the island below it.
  const w = area.width;
  const h = area.height;
  const band = Math.max(150, Math.min(220, h * 0.24));
  const below = h - band;
  const rx = Math.min(w * 0.46, below * 0.85);
  const ry = Math.min(rx * 0.42, below * 0.36);
  const cx = w / 2;
  const cy = band + below * 0.58;
  const bs = rx * 0.42; // building size
  const ds = bs * 0.62; // decoration size
  const at = ([u, v]: [number, number]) => ({ x: cx + u * rx, y: cy + v * ry });

  const reset = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPlaced([]);
    setDecos([]);
    setRares(shuffle(RARES));
    setChoices(offer([]));
    setChosen(null);
    setPhase('choose');
    setRarePending(false);
    setRareShow(null);
    setWon(false);
    fin.say("A brand-new island! What's first?", 'wave');
  };

  const choose = (b: Building) => {
    setChosen(b);
    setPhase('say');
    fin.say(`Read it out loud to build the ${b.name.toLowerCase()}!`, 'talking');
  };

  const onResult = (said: boolean) => {
    if (!said || !chosen) return fin.retry();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // Strategy bonus (never a penalty): a smooth start or a long stretchy sentence earns a rare item.
    const a = voice.lastAttempt();
    const rare = (a.smoothStart || a.heldMs >= STRETCH_MS) && decos.length < DECO_SPOTS.length;
    setRarePending(rare);
    setPhase('place');
    fin.cheer(rare ? 'Wow, a RARE treasure too! Tap a glowing spot!' : 'Built! Tap a glowing spot to put it down.');
  };

  const place = (lot: number) => {
    if (phase !== 'place' || !chosen) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const next = [...placed, { lot, b: chosen }];
    setPlaced(next);
    setBurst((x) => x + 1);
    setChosen(null);
    const finished = next.length >= GOAL;
    let wait = 900;
    if (rarePending) {
      // The rare decoration pops onto the next free decoration spot.
      const used = new Set(decos.map((d) => d.spot));
      const spot = DECO_SPOTS.findIndex((_, i) => !used.has(i));
      const deco: Deco = { spot, r: rares[decos.length % rares.length] };
      later(() => {
        setDecos((d) => [...d, deco]);
        setRareShow(deco);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        fin.set('celebrate', `RARE! A ${deco.r.name}!`, 2000);
      }, 650);
      later(() => setRareShow(null), 2900);
      wait = 3000;
      setRarePending(false);
    } else
      fin.cheer(
        finished ? 'What a town!' : `${next.length} ${next.length === 1 ? 'building' : 'buildings'}! What next?`
      );
    setPhase('choose');
    if (finished) {
      later(() => fin.set('celebrate', 'Your island town is finished!', 0), wait - 400);
      later(() => setWon(true), wait + 600);
    } else setChoices(offer(next));
  };

  const usedLots = new Set(placed.map((p) => p.lot));
  // Buildings and decorations drawn back to front (by their ground point).
  const pieces = [
    ...placed.map((p) => ({ key: `b${p.lot}`, ...at(LOTS[p.lot]), b: p.b as Building | null, d: null as Deco | null })),
    ...decos.map((d) => ({ key: `d${d.spot}`, ...at(DECO_SPOTS[d.spot]), b: null, d })),
  ].sort((p, q) => p.y - q.y);

  const fs = Math.min(40, w / 22);
  const cardW = Math.min((w - 40) / 3, 300);

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${placed.length} / ${GOAL}`}
      scene={
        <IslandScene
          w={area.fullWidth}
          h={area.fullHeight}
          horizon={area.y + band * 0.82}
          cx={area.x + cx}
          cy={area.y + cy}
          rx={rx}
          ry={ry}
        />
      }
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={phase === 'say' && chosen ? chosen.sentence : null}
            enabled={phase === 'say' && !won}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            showWord={false}
            hint={phase === 'place' ? 'Tap a glowing spot!' : 'Pick a building!'}
          />
        )
      }>
      <View style={{ width: w, height: h }}>
        {/* the top band: three building cards, the sentence to read, or the building in hand */}
        <View style={[styles.band, { height: band, width: w }]}>
          {phase === 'choose' && placed.length < GOAL ? (
            <View style={styles.cards}>
              {choices.map((b, i) => (
                <Animated.View key={`${placed.length}-${b.kind}`} entering={FadeInDown.delay(i * 90).springify()}>
                  <Bouncy waitForFlip={false} onPress={() => choose(b)} accessibilityLabel={`Build the ${b.name}`}>
                    <View style={[styles.card, { width: cardW, height: band - 12, borderColor: b.color }]}>
                      <BuildingArt kind={b.kind} size={(band - 12) * 0.62} />
                      <T size={Math.min(24, cardW / 9)} weight="title" color={b.color} numberOfLines={1}>
                        {b.name}
                      </T>
                    </View>
                  </Bouncy>
                </Animated.View>
              ))}
            </View>
          ) : null}
          {phase === 'say' && chosen ? (
            <Animated.View entering={ZoomIn.springify().damping(12)} style={[styles.sign, { maxWidth: w }]}>
              <BuildingArt kind={chosen.kind} size={band * 0.66} />
              <View style={{ flexShrink: 1, gap: 4 }}>
                <T size={15} weight="heavy" color="#64748B">
                  SAY IT TO BUILD
                </T>
                <T size={fs} weight="title" color="#0F3B63">
                  “{chosen.sentence}”
                </T>
                <T size={15} weight="bold" color="#7C3AED">
                  ★ Smooth start or a long stretch = rare treasure!
                </T>
              </View>
              <Bouncy
                waitForFlip={false}
                onPress={() => {
                  setChosen(null);
                  setPhase('choose');
                }}
                accessibilityLabel="Pick a different building">
                <View style={styles.swap}>
                  <Icon name="back" size={22} color="#0F3B63" strokeWidth={2.6} />
                  <T size={13} weight="heavy" color="#0F3B63">
                    Swap
                  </T>
                </View>
              </Bouncy>
            </Animated.View>
          ) : null}
          {phase === 'place' && chosen ? (
            <Animated.View entering={ZoomIn.springify().damping(10)} style={styles.sign}>
              <Floaty>
                <BuildingArt kind={chosen.kind} size={band * 0.7} />
              </Floaty>
              <View style={{ gap: 2 }}>
                <T size={fs * 0.9} weight="title" color="#0F3B63">
                  Tap a glowing spot!
                </T>
                {rarePending ? (
                  <T size={18} weight="heavy" color="#7C3AED">
                    + a rare treasure is coming!
                  </T>
                ) : null}
              </View>
            </Animated.View>
          ) : null}
        </View>

        {/* placed buildings and rare decorations */}
        {pieces.map((p) =>
          p.b ? (
            <Animated.View
              key={p.key}
              entering={ZoomIn.springify().damping(8).stiffness(160)}
              pointerEvents="none"
              style={{ position: 'absolute', left: p.x - bs / 2, top: p.y - bs * 0.95, width: bs, height: bs }}>
              <BuildingArt kind={p.b.kind} size={bs} />
            </Animated.View>
          ) : p.d ? (
            <Animated.View
              key={p.key}
              entering={ZoomIn.springify().damping(6)}
              pointerEvents="none"
              style={{ position: 'absolute', left: p.x - ds / 2, top: p.y - ds * 0.95, width: ds, height: ds }}>
              <RareGlow size={ds} />
              <RareArt kind={p.d.r.kind} size={ds} />
            </Animated.View>
          ) : null
        )}

        {/* glowing lots to tap while a building is in hand */}
        {phase === 'place'
          ? LOTS.map((l, i) => {
              if (usedLots.has(i)) return null;
              const p = at(l);
              const s = Math.max(84, bs * 0.66);
              return <LotSpot key={i} left={p.x - s / 2} top={p.y - s * 0.5} size={s} onPress={() => place(i)} />;
            })
          : null}

        {/* snow puff where the newest building landed */}
        {placed.length ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: at(LOTS[placed[placed.length - 1].lot]).x - bs,
              top: at(LOTS[placed[placed.length - 1].lot]).y - bs,
              width: bs * 2,
              height: bs * 2,
            }}>
            <Sparkles
              trigger={burst}
              size={bs * 1.8}
              colors={['#FFFFFF', '#BAE6FD', '#E0F2FE', '#FFFFFF', '#A5F3FC']}
            />
          </View>
        ) : null}
        {rareShow ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: at(DECO_SPOTS[rareShow.spot]).x - ds * 1.5,
              top: at(DECO_SPOTS[rareShow.spot]).y - ds * 2,
              width: ds * 3,
              height: ds * 3,
            }}>
            <Sparkles trigger={rareShow.spot + 1} size={ds * 2.8} />
          </View>
        ) : null}

        {/* the rare-treasure banner */}
        {rareShow ? (
          <Animated.View
            key={`rare-${rareShow.spot}`}
            entering={ZoomIn.springify().damping(9)}
            pointerEvents="none"
            style={[styles.rareBanner, { top: band + 8, left: w / 2 - 210 }]}>
            <T size={18} weight="heavy" color="#FDE68A">
              ★ RARE TREASURE ★
            </T>
            <T size={30} weight="fun" color="#FFFFFF">
              {rareShow.r.name}
            </T>
          </Animated.View>
        ) : null}

        {/* treasure count, bottom-left of the sea */}
        {decos.length ? (
          <Animated.View entering={FadeIn} style={styles.treasures} pointerEvents="none">
            {decos.map((d) => (
              <RareArt key={d.spot} kind={d.r.kind} size={44} />
            ))}
          </Animated.View>
        ) : null}
      </View>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ */
/* Little animated bits                                                 */
/* ------------------------------------------------------------------ */

function LotSpot({ left, top, size, onPress }: { left: number; top: number; size: number; onPress: () => void }) {
  const p = useSharedValue(0.88);
  useEffect(() => {
    p.value = withRepeat(withSequence(withTiming(1.08, { duration: 480 }), withTiming(0.88, { duration: 480 })), -1);
  }, [p]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: p.value }, { scaleY: p.value * 0.55 }] }));
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Build here"
      style={{
        position: 'absolute',
        left,
        top,
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Animated.View
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: 6,
            borderStyle: 'dashed',
            borderColor: '#FACC15',
            backgroundColor: 'rgba(254,240,138,0.45)',
          },
          style,
        ]}
      />
    </Pressable>
  );
}

function Floaty({ children }: { children: ReactNode }) {
  const b = useSharedValue(0);
  useEffect(() => {
    b.value = withRepeat(withTiming(-8, { duration: 700, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [b]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: b.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

function RareGlow({ size }: { size: number }) {
  const g = useSharedValue(0.4);
  useEffect(() => {
    g.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [g]);
  const style = useAnimatedStyle(() => ({ opacity: g.value * 0.7, transform: [{ scale: 0.9 + g.value * 0.2 }] }));
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: size * 0.1,
          top: size * 0.15,
          width: size * 0.8,
          height: size * 0.8,
          borderRadius: size * 0.4,
          backgroundColor: '#FDE68A',
        },
        style,
      ]}
    />
  );
}

/* ------------------------------------------------------------------ */
/* The world                                                            */
/* ------------------------------------------------------------------ */

/** Twilight sky with a dancing aurora, the sea edge to edge, and the snowy island itself. */
function IslandScene({
  w,
  h,
  horizon,
  cx,
  cy,
  rx,
  ry,
}: {
  w: number;
  h: number;
  horizon: number;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}) {
  const sway = useSharedValue(0);
  const wave = useSharedValue(0);
  useEffect(() => {
    sway.value = withRepeat(withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.sin) }), -1, true);
    wave.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [sway, wave]);
  const aurora = useAnimatedStyle(() => ({
    opacity: 0.55 + sway.value * 0.4,
    transform: [{ translateX: -40 + sway.value * 80 }],
  }));
  const waves = useAnimatedStyle(() => ({ transform: [{ translateX: -30 + wave.value * 60 }] }));
  const bob = useAnimatedStyle(() => ({ transform: [{ translateY: wave.value * 5 }] }));
  const stars = Array.from({ length: 34 }, (_, i) => [((i * 97) % 100) / 100, ((i * 61) % 100) / 100, 1 + (i % 3)]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={['#1E1B4B', '#3730A3', '#6366F1']}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, height: horizon + 2 }}
      />
      <Svg width={w} height={horizon} style={StyleSheet.absoluteFill}>
        {stars.map(([x, y, r], i) => (
          <Circle key={i} cx={x * w} cy={y * horizon * 0.9} r={r} fill="#FFFFFF" opacity={0.7} />
        ))}
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, aurora]}>
        <Svg width={w + 80} height={horizon} style={{ marginLeft: -40 }}>
          <Path
            d={`M0 ${horizon * 0.55} C${w * 0.2} ${horizon * 0.2} ${w * 0.4} ${horizon * 0.75} ${w * 0.62} ${horizon * 0.35} S${w * 0.9} ${horizon * 0.15} ${w + 80} ${horizon * 0.45}`}
            stroke="#4ADE80"
            strokeWidth={horizon * 0.16}
            strokeLinecap="round"
            fill="none"
            opacity={0.55}
          />
          <Path
            d={`M0 ${horizon * 0.72} C${w * 0.25} ${horizon * 0.45} ${w * 0.45} ${horizon * 0.9} ${w * 0.7} ${horizon * 0.5} S${w} ${horizon * 0.4} ${w + 80} ${horizon * 0.65}`}
            stroke="#22D3EE"
            strokeWidth={horizon * 0.1}
            strokeLinecap="round"
            fill="none"
            opacity={0.45}
          />
          <Path
            d={`M0 ${horizon * 0.35} C${w * 0.3} ${horizon * 0.1} ${w * 0.5} ${horizon * 0.5} ${w * 0.8} ${horizon * 0.2} S${w} ${horizon * 0.1} ${w + 80} ${horizon * 0.25}`}
            stroke="#E879F9"
            strokeWidth={horizon * 0.07}
            strokeLinecap="round"
            fill="none"
            opacity={0.35}
          />
        </Svg>
      </Animated.View>
      <LinearGradient
        colors={['#38BDF8', '#0284C7', '#075985']}
        style={{ position: 'absolute', left: 0, right: 0, top: horizon, bottom: 0 }}
      />
      {/* rolling wave lines */}
      <Animated.View style={[StyleSheet.absoluteFill, waves]}>
        <Svg width={w + 60} height={h} style={{ marginLeft: -30 }}>
          {Array.from({ length: 9 }, (_, i) => {
            const y = horizon + 30 + i * ((h - horizon) / 9);
            const off = (i % 2) * 70;
            return Array.from({ length: Math.ceil(w / 140) + 1 }, (_, k) => (
              <Path
                key={`${i}-${k}`}
                d={`M${off + k * 140} ${y} q18 -10 36 0 q18 10 36 0`}
                stroke="#E0F2FE"
                strokeWidth={3}
                strokeLinecap="round"
                fill="none"
                opacity={0.35}
              />
            ));
          })}
        </Svg>
      </Animated.View>
      {/* the island, gently bobbing */}
      <Animated.View style={[StyleSheet.absoluteFill, bob]}>
        <Svg width={w} height={h}>
          <Ellipse cx={cx} cy={cy + ry * 0.2} rx={rx * 1.16} ry={ry * 1.22} fill="#7DD3FC" opacity={0.7} />
          <Ellipse cx={cx} cy={cy + ry * 0.24} rx={rx * 1.01} ry={ry * 1.06} fill="#60A5FA" />
          <Ellipse cx={cx} cy={cy + ry * 0.12} rx={rx * 1.0} ry={ry * 1.02} fill="#BAE6FD" />
          <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#F8FAFC" />
          <Ellipse cx={cx - rx * 0.3} cy={cy - ry * 0.3} rx={rx * 0.45} ry={ry * 0.35} fill="#FFFFFF" />
          <Ellipse cx={cx + rx * 0.4} cy={cy + ry * 0.35} rx={rx * 0.35} ry={ry * 0.28} fill="#EFF6FF" />
          {/* a little dock and some floes */}
          <Rect x={cx + rx * 0.9} y={cy + ry * 0.45} width={rx * 0.22} height={ry * 0.12} rx={4} fill="#A16207" />
          <Ellipse cx={cx - rx * 1.25} cy={cy + ry * 0.9} rx={rx * 0.1} ry={ry * 0.07} fill="#F1F5F9" />
          <Ellipse cx={cx + rx * 1.3} cy={cy - ry * 0.4} rx={rx * 0.08} ry={ry * 0.06} fill="#F1F5F9" />
          <Ellipse cx={cx - rx * 1.1} cy={cy - ry * 0.85} rx={rx * 0.06} ry={ry * 0.05} fill="#F1F5F9" />
        </Svg>
      </Animated.View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Buildings (viewBox 0 0 100 100, standing on y ≈ 96)                  */
/* ------------------------------------------------------------------ */

function BuildingArt({ kind, size }: { kind: Kind; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Ellipse cx={50} cy={95} rx={40} ry={5} fill="#0F172A" opacity={0.12} />
      {BUILDING_ART[kind]}
    </Svg>
  );
}

const BUILDING_ART: Record<Kind, ReactNode> = {
  igloo: (
    <G>
      <Path d="M8 94 A42 42 0 0 1 92 94 Z" fill="#FFFFFF" stroke="#7DD3FC" strokeWidth={2.5} />
      <Path
        d="M14 78 H86 M22 64 H78 M34 52 H66 M30 94 V78 M50 94 V78 M70 94 V78 M40 78 V64 M60 78 V64 M30 64 V52 M50 64 V52 M70 64 V54"
        stroke="#BAE6FD"
        strokeWidth={2}
      />
      <Path d="M36 94 V80 A14 14 0 0 1 64 80 V94 Z" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth={2.5} />
      <Path d="M42 94 V83 A8 8 0 0 1 58 83 V94 Z" fill="#1E3A5F" />
      <Circle cx={30} cy={44} r={3} fill="#FFFFFF" />
    </G>
  ),
  lighthouse: (
    <G>
      <Path d="M20 30 L36 22 L36 30 Z M80 30 L64 22 L64 30 Z" fill="#FEF08A" opacity={0.75} />
      <Path d="M36 94 L42 34 L58 34 L64 94 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1.5} />
      <Path d="M40.6 48 L59.4 48 L60.4 58 L39.6 58 Z M38.6 68 L61.4 68 L62.4 78 L37.6 78 Z" fill="#E5484D" />
      <Rect x={39} y={30} width={22} height={5} rx={2} fill="#334155" />
      <Rect x={42} y={16} width={16} height={14} rx={3} fill="#FDE047" stroke="#334155" strokeWidth={2} />
      <Path d="M38 17 L50 4 L62 17 Z" fill="#E5484D" />
      <Path d="M45 94 V84 A5 5 0 0 1 55 84 V94 Z" fill="#475569" />
      <Rect x={30} y={90} width={40} height={6} rx={3} fill="#94A3B8" />
    </G>
  ),
  fishShop: (
    <G>
      <Rect x={14} y={46} width={72} height={48} rx={3} fill="#FEF3C7" stroke="#D97706" strokeWidth={2} />
      <Path d="M10 46 L18 34 H82 L90 46 Z" fill="#2563EB" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <Path
          key={i}
          d={`M${10 + i * 10} 46 q5 8 10 0`}
          fill={i % 2 ? '#FFFFFF' : '#2563EB'}
          stroke="#1D4ED8"
          strokeWidth={1}
        />
      ))}
      <Path d="M30 22 Q50 8 66 22 Q50 34 30 22 Z" fill="#FB923C" />
      <Path d="M66 22 L76 14 L76 30 Z" fill="#FB923C" />
      <Circle cx={38} cy={20} r={2.5} fill="#1E293B" />
      <Rect x={48} y={30} width={4} height={6} fill="#78350F" />
      <Rect x={22} y={60} width={24} height={18} rx={2} fill="#BAE6FD" stroke="#D97706" strokeWidth={2} />
      <Rect x={56} y={64} width={18} height={30} rx={2} fill="#B45309" />
      <Circle cx={70} cy={80} r={1.8} fill="#FDE68A" />
    </G>
  ),
  iceCream: (
    <G>
      <Rect x={20} y={56} width={60} height={38} rx={4} fill="#FBCFE8" stroke="#DB2777" strokeWidth={2} />
      <Path d="M16 58 H84 L80 50 H20 Z" fill="#F472B6" />
      <Path d="M42 50 L50 26 L58 50 Z" fill="#F59E0B" stroke="#B45309" strokeWidth={1.5} />
      <Path d="M45 42 L55 42 M47 36 L53 36" stroke="#B45309" strokeWidth={1.5} />
      <Circle cx={44} cy={24} r={8} fill="#FDF2F8" />
      <Circle cx={56} cy={24} r={8} fill="#A7F3D0" />
      <Circle cx={50} cy={15} r={8} fill="#F9A8D4" />
      <Circle cx={50} cy={7} r={3} fill="#E5484D" />
      <Rect x={28} y={66} width={20} height={14} rx={3} fill="#FFFFFF" stroke="#DB2777" strokeWidth={2} />
      <Rect x={56} y={68} width={16} height={26} rx={3} fill="#DB2777" />
    </G>
  ),
  school: (
    <G>
      <Rect x={14} y={48} width={72} height={46} rx={2} fill="#FED7AA" stroke="#C2410C" strokeWidth={2} />
      <Path d="M8 50 L50 26 L92 50 Z" fill="#C2410C" />
      <Path d="M8 50 L50 26 L92 50" stroke="#FFFFFF" strokeWidth={3} fill="none" />
      <Rect x={42} y={10} width={16} height={18} fill="#FED7AA" stroke="#C2410C" strokeWidth={2} />
      <Path d="M40 12 L50 2 L60 12 Z" fill="#C2410C" />
      <Path d="M46 24 Q50 14 54 24 Z" fill="#FACC15" />
      <Rect x={20} y={58} width={16} height={14} fill="#BAE6FD" stroke="#C2410C" strokeWidth={2} />
      <Rect x={64} y={58} width={16} height={14} fill="#BAE6FD" stroke="#C2410C" strokeWidth={2} />
      <Path d="M42 94 V72 A8 8 0 0 1 58 72 V94 Z" fill="#7C2D12" />
      <Path d="M86 30 V48 M86 30 L96 34 L86 38" stroke="#334155" strokeWidth={1.5} fill="#22C55E" />
    </G>
  ),
  cabin: (
    <G>
      <Circle cx={72} cy={10} r={4} fill="#E2E8F0" />
      <Circle cx={76} cy={4} r={3} fill="#E2E8F0" />
      <Rect x={66} y={16} width={10} height={20} fill="#78350F" />
      <Rect x={18} y={52} width={64} height={42} fill="#B45309" />
      {[58, 66, 74, 82, 90].map((y) => (
        <Path key={y} d={`M18 ${y} H82`} stroke="#78350F" strokeWidth={2} />
      ))}
      <Path d="M10 54 L50 22 L90 54 Z" fill="#7C2D12" />
      <Path d="M10 54 L50 22 L90 54 L84 56 L50 30 L16 56 Z" fill="#FFFFFF" />
      <Rect x={26} y={62} width={16} height={14} fill="#FDE047" stroke="#78350F" strokeWidth={2} />
      <Path d="M34 62 V76 M26 69 H42" stroke="#78350F" strokeWidth={1.5} />
      <Rect x={54} y={64} width={16} height={30} rx={2} fill="#451A03" />
    </G>
  ),
  trees: (
    <G>
      {(
        [
          [28, 0.8],
          [72, 0.85],
          [50, 1],
        ] as [number, number][]
      ).map(([x, s], i) => (
        <G key={i}>
          <Rect x={x - 4} y={84} width={8} height={10} fill="#78350F" />
          <Path
            d={`M${x} ${94 - 88 * s} L${x + 22 * s} ${94 - 40 * s} H${x + 12 * s} L${x + 26 * s} ${88} H${x - 26 * s} L${x - 12 * s} ${94 - 40 * s} H${x - 22 * s} Z`}
            fill={i === 2 ? '#15803D' : '#16A34A'}
          />
          <Path
            d={`M${x} ${94 - 88 * s} L${x + 9 * s} ${94 - 68 * s} Q${x} ${94 - 64 * s} ${x - 9 * s} ${94 - 68 * s} Z`}
            fill="#FFFFFF"
          />
          <Path d={`M${x - 20 * s} 88 Q${x} ${82} ${x + 20 * s} 88`} stroke="#FFFFFF" strokeWidth={3} fill="none" />
        </G>
      ))}
    </G>
  ),
  rink: (
    <G>
      <Ellipse cx={50} cy={80} rx={44} ry={15} fill="#E0F2FE" stroke="#0891B2" strokeWidth={3} />
      <Ellipse cx={50} cy={80} rx={36} ry={10} fill="#A5F3FC" opacity={0.6} />
      <Path d="M28 80 q8 -6 14 0 q6 6 12 0 M56 84 q6 -4 12 0" stroke="#FFFFFF" strokeWidth={2} fill="none" />
      {[10, 30, 50, 70, 90].map((x, i) => (
        <Rect key={x} x={x - 1.5} y={i % 4 ? 52 : 60} width={3} height={i % 4 ? 26 : 20} fill="#475569" />
      ))}
      <Path d="M8 60 Q30 46 50 52 Q70 46 92 60" stroke="#475569" strokeWidth={1.5} fill="none" />
      {[16, 26, 36, 46, 56, 66, 76, 86].map((x, i) => (
        <Path
          key={x}
          d={`M${x - 4} ${55 - Math.sin((x / 100) * Math.PI) * 6} l4 8 l4 -8 Z`}
          fill={['#E5484D', '#FACC15', '#22C55E', '#3B82F6'][i % 4]}
        />
      ))}
      <Circle cx={40} cy={66} r={6} fill="#1E293B" />
      <Circle cx={40} cy={58} r={4.5} fill="#1E293B" />
      <Ellipse cx={40} cy={67} rx={3.5} ry={4.5} fill="#FFFFFF" />
      <Path d="M43 58 l4 1 l-4 1 Z" fill="#F97316" />
      <Path d="M36 73 h5 M41 73 h5" stroke="#94A3B8" strokeWidth={2} />
    </G>
  ),
};

/* ------------------------------------------------------------------ */
/* Rare decorations (viewBox 0 0 100 100)                               */
/* ------------------------------------------------------------------ */

function RareArt({ kind, size }: { kind: Rare; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {RARE_ART[kind]}
    </Svg>
  );
}

const RAINBOW = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#8B5CF6'];
const RARE_ART: Record<Rare, ReactNode> = {
  rainbowTower: (
    <G>
      {RAINBOW.map((c, i) => {
        const half = 26 - i * 3.4;
        const y = 82 - i * 13;
        return <Rect key={c} x={50 - half} y={y} width={half * 2} height={13} rx={3} fill={c} opacity={0.9} />;
      })}
      <Path d="M50 2 L56 10 L50 14 L44 10 Z" fill="#FFFFFF" />
      <Path d="M30 90 h40" stroke="#FFFFFF" strokeWidth={2} opacity={0.6} />
    </G>
  ),
  auroraLamp: (
    <G>
      <Circle cx={50} cy={26} r={20} fill="#4ADE80" opacity={0.35} />
      <Circle cx={50} cy={26} r={12} fill="#A7F3D0" />
      <Circle cx={46} cy={22} r={4} fill="#F0ABFC" />
      <Path d="M40 36 H60 L56 42 H44 Z" fill="#334155" />
      <Rect x={47} y={42} width={6} height={46} fill="#334155" />
      <Rect x={38} y={88} width={24} height={6} rx={3} fill="#334155" />
    </G>
  ),
  goldFish: (
    <G>
      <Path d="M22 40 Q46 14 70 40 Q46 62 22 40 Z" fill="#FACC15" stroke="#CA8A04" strokeWidth={2} />
      <Path d="M70 40 L86 26 L86 54 Z" fill="#FACC15" stroke="#CA8A04" strokeWidth={2} />
      <Circle cx={32} cy={36} r={3} fill="#78350F" />
      <Path d="M44 30 Q50 40 44 50" stroke="#CA8A04" strokeWidth={2} fill="none" />
      <Rect x={36} y={60} width={28} height={28} rx={3} fill="#CBD5E1" />
      <Rect x={30} y={86} width={40} height={8} rx={3} fill="#94A3B8" />
    </G>
  ),
  fountain: (
    <G>
      <Path d="M50 30 Q34 30 26 62 M50 30 Q66 30 74 62" stroke="#67E8F9" strokeWidth={4} fill="none" />
      <Path d="M50 30 V10" stroke="#67E8F9" strokeWidth={5} strokeLinecap="round" />
      <Circle cx={50} cy={8} r={5} fill="#CFFAFE" />
      <Path d="M44 30 L50 18 L56 30 L50 44 Z" fill="#A5F3FC" stroke="#0891B2" strokeWidth={1.5} />
      <Ellipse cx={50} cy={74} rx={34} ry={12} fill="#BAE6FD" stroke="#0891B2" strokeWidth={2} />
      <Path d="M16 74 V84 Q50 98 84 84 V74" fill="#E0F2FE" stroke="#0891B2" strokeWidth={2} />
      <Rect x={46} y={44} width={8} height={28} fill="#E0F2FE" stroke="#0891B2" strokeWidth={1.5} />
    </G>
  ),
  starFlag: (
    <G>
      <Rect x={30} y={8} width={4} height={86} fill="#475569" />
      <Circle cx={32} cy={7} r={4} fill="#FACC15" />
      <Path d="M34 12 Q56 6 80 14 Q72 26 80 40 Q56 32 34 38 Z" fill="#8B5CF6" />
      <Path d="M56 15 l2.6 5.4 5.9 .8 -4.3 4.1 1 5.9 -5.2 -2.8 -5.2 2.8 1 -5.9 -4.3 -4.1 5.9 -.8 Z" fill="#FDE047" />
      <Ellipse cx={32} cy={94} rx={12} ry={3} fill="#FFFFFF" />
    </G>
  ),
  kingSnowman: (
    <G>
      <Circle cx={50} cy={74} r={20} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={2} />
      <Circle cx={50} cy={42} r={15} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={2} />
      <Circle cx={45} cy={39} r={2} fill="#1E293B" />
      <Circle cx={55} cy={39} r={2} fill="#1E293B" />
      <Path d="M50 43 L60 46 L50 47 Z" fill="#F97316" />
      <Path d="M44 49 Q50 53 56 49" stroke="#1E293B" strokeWidth={1.5} fill="none" />
      <Path d="M38 28 L40 14 L46 22 L50 10 L54 22 L60 14 L62 28 Z" fill="#FACC15" stroke="#CA8A04" strokeWidth={1.5} />
      <Circle cx={50} cy={20} r={2} fill="#E5484D" />
      <Path d="M36 56 Q50 62 64 56 L62 62 Q50 66 38 62 Z" fill="#E5484D" />
      <Circle cx={50} cy={70} r={2} fill="#1E293B" />
      <Circle cx={50} cy={80} r={2} fill="#1E293B" />
    </G>
  ),
};

const styles = StyleSheet.create({
  band: { position: 'absolute', left: 0, top: 0, alignItems: 'center', justifyContent: 'center' },
  cards: { flexDirection: 'row', gap: 20, alignItems: 'center' },
  card: {
    borderRadius: 28,
    borderWidth: 5,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 10,
    shadowColor: '#0F172A',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  },
  // A wooden-sign style board in the sky for the sentence to read.
  sign: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: '#FFFBEB',
    borderRadius: 30,
    borderWidth: 5,
    borderColor: '#F59E0B',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  swap: {
    minWidth: 70,
    minHeight: 70,
    borderRadius: 35,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rareBanner: {
    position: 'absolute',
    width: 420,
    alignItems: 'center',
    backgroundColor: '#7C3AED',
    borderRadius: 26,
    paddingVertical: 10,
    borderWidth: 4,
    borderColor: '#FDE68A',
  },
  treasures: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 4,
    padding: 8,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
});
