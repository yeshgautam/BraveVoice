// Polar Post Office: a big arctic map with the post office in the middle and six friends' houses
// dotted around the snow. Each letter shows its address ("To Shelly at Shell Beach") and a dotted
// route to the right house. Read the address out loud and the mail sled zooms off to deliver it —
// the mailbox flag pops up and the friend says thanks. Choosing the full-sentence version ("Take
// this to Shelly at Shell Beach.") upgrades it to the ROCKET sled, and a smooth start earns a gold
// stamp — both bonuses only. Deliver all six letters to win the badge.

import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { Sparkles } from '@/components/games/word-art';
import { GameInfo } from '@/constants/games';
import { shuffle } from '@/lib/game-words';

type Friend = {
  name: string;
  place: string;
  wall: string;
  roof: string;
  /** Where the house sits on the map (fractions of the map area). */
  at: [number, number];
  kind?: 'turtle' | 'bear';
};
const FRIENDS: Friend[] = [
  { name: 'Shelly', place: 'Shell Beach', wall: '#BBF7D0', roof: '#16A34A', at: [0.1, 0.2], kind: 'turtle' },
  { name: 'Bruno', place: 'Berry Hill', wall: '#FED7AA', roof: '#9A3412', at: [0.9, 0.2], kind: 'bear' },
  { name: 'Wally', place: 'Walrus Rock', wall: '#DDD6FE', roof: '#7C3AED', at: [0.08, 0.66] },
  { name: 'Polly', place: 'Puffin Point', wall: '#FECACA', roof: '#DC2626', at: [0.92, 0.66] },
  { name: 'Sammy', place: 'Seal Cove', wall: '#BAE6FD', roof: '#0369A1', at: [0.3, 0.86] },
  { name: 'Ollie', place: 'Owl Woods', wall: '#FEF08A', roof: '#CA8A04', at: [0.7, 0.86] },
];
const PO_AT: [number, number] = [0.5, 0.42];
const GOAL = FRIENDS.length;
const short = (f: Friend) => `To ${f.name} at ${f.place}`;
const full = (f: Friend) => `Take this to ${f.name} at ${f.place}.`;

type Trip = { id: number; friend: number; fast: boolean };

export default function PolarPostOffice({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Read the address to send the letter!');
  const [order, setOrder] = useState(() => shuffle(FRIENDS.map((_, i) => i)));
  const [delivered, setDelivered] = useState<number[]>([]);
  const [fullMode, setFullMode] = useState(false);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [stamps, setStamps] = useState(0);
  const [stampNow, setStampNow] = useState(false);
  const [thanks, setThanks] = useState<number | null>(null);
  const [rockets, setRockets] = useState(0);
  const [won, setWon] = useState(false);

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  const current = delivered.length < GOAL ? order[delivered.length] : null;
  const friend = current !== null ? FRIENDS[current] : null;
  const ready = !!friend && !trip && !won;

  // Layout: the letter across the top band, the map (post office + houses) below it.
  const w = area.width;
  const h = area.height;
  const band = Math.max(170, Math.min(230, h * 0.25));
  const mapH = h - band;
  const hs = Math.min(w * 0.15, mapH * 0.22); // house size
  const pt = ([u, v]: [number, number]) => ({ x: u * w, y: band + v * mapH });
  const po = pt(PO_AT);
  const route = (i: number) => {
    const to = pt(FRIENDS[i].at);
    const from = { x: po.x, y: po.y + hs * 0.35 };
    const end = { x: to.x, y: to.y + hs * 0.38 };
    const ctrl = {
      x: (from.x + end.x) / 2,
      y: (from.y + end.y) / 2 - Math.hypot(end.x - from.x, end.y - from.y) * 0.3,
    };
    return { from, ctrl, end };
  };

  const reset = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setOrder(shuffle(FRIENDS.map((_, i) => i)));
    setDelivered([]);
    setTrip(null);
    setStamps(0);
    setStampNow(false);
    setThanks(null);
    setRockets(0);
    setWon(false);
    fin.say('A new sack of mail! Read the first address.', 'wave');
  };

  const onResult = (said: boolean) => {
    if (!said || current === null || !friend) return fin.retry();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // Bonuses only: the full sentence takes the rocket sled; a smooth start earns a gold stamp.
    const smooth = voice.lastAttempt().smoothStart;
    const fast = fullMode;
    if (smooth) {
      setStamps((s) => s + 1);
      setStampNow(true);
    }
    if (fast) setRockets((r) => r + 1);
    fin.cheer(fast ? 'ROCKET SLED! Zoom!' : smooth ? 'A gold stamp! Off it goes!' : 'Off it goes!');
    const travel = fast ? 1300 : 2700;
    later(() => setTrip({ id: Date.now(), friend: current, fast }), smooth ? 700 : 250);
    later(
      () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        const n = delivered.length + 1;
        setDelivered((d) => [...d, current]);
        setThanks(current);
        setStampNow(false);
        fin.say(
          n >= GOAL ? 'Every letter delivered!' : `Delivered to ${friend.name}! ${GOAL - n} to go.`,
          n >= GOAL ? 'celebrate' : 'clap'
        );
        later(() => {
          setTrip(null);
          setThanks(null);
          if (n >= GOAL) setWon(true);
        }, 1700);
      },
      (smooth ? 700 : 250) + travel + 80
    );
  };

  const fs = Math.min(fullMode ? 34 : 40, w / 24);
  const envW = Math.min(w - 260, 760);
  const r = current !== null ? route(current) : null;
  const tr = trip ? route(trip.friend) : null;

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${delivered.length} / ${GOAL}`}
      scene={
        <ArcticMap
          w={area.fullWidth}
          h={area.fullHeight}
          ox={area.x}
          oy={area.y}
          land={{ x: w / 2, y: band + mapH * 0.52, rx: w * 0.6, ry: mapH * 0.62 }}
          roads={FRIENDS.map((_, i) => route(i))}
        />
      }
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={ready && friend ? (fullMode ? full(friend) : short(friend)) : null}
            enabled={ready}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            showWord={false}
            hint={won || !friend ? 'All delivered!' : 'Delivering…'}
          />
        )
      }>
      <View style={{ width: w, height: h }}>
        {/* the route to the right house, highlighted */}
        <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
          {r && !trip ? (
            <Path
              d={`M${r.from.x} ${r.from.y} Q${r.ctrl.x} ${r.ctrl.y} ${r.end.x} ${r.end.y}`}
              stroke="#F97316"
              strokeWidth={8}
              strokeDasharray="4 18"
              strokeLinecap="round"
              fill="none"
            />
          ) : null}
          {tr ? (
            <Path
              d={`M${tr.from.x} ${tr.from.y} Q${tr.ctrl.x} ${tr.ctrl.y} ${tr.end.x} ${tr.end.y}`}
              stroke={trip?.fast ? '#A855F7' : '#F97316'}
              strokeWidth={10}
              strokeDasharray="1 16"
              strokeLinecap="round"
              fill="none"
              opacity={0.8}
            />
          ) : null}
        </Svg>

        {/* the post office */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: po.x - hs * 0.7,
            top: po.y - hs * 0.95,
            width: hs * 1.4,
            alignItems: 'center',
          }}>
          <PostOffice size={hs * 1.4} />
          {stamps ? (
            <Animated.View entering={FadeIn} style={styles.stampRow}>
              {Array.from({ length: stamps }, (_, i) => (
                <GoldStamp key={i} size={30} />
              ))}
            </Animated.View>
          ) : null}
        </View>

        {/* the houses */}
        {FRIENDS.map((f, i) => {
          const p = pt(f.at);
          const done = delivered.includes(i);
          return (
            <View
              key={f.name}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: p.x - hs / 2,
                top: p.y - hs * 0.62,
                width: hs,
                alignItems: 'center',
              }}>
              {i === current && !trip ? <TargetRing size={hs * 1.25} /> : null}
              <House f={f} size={hs} flag={done} />
              <View style={[styles.plate, { borderColor: f.roof }]}>
                <T size={Math.min(17, hs / 8)} weight="heavy" color={f.roof} numberOfLines={1}>
                  {f.place}
                </T>
              </View>
              {done && f.kind ? (
                <Animated.View
                  entering={ZoomIn.springify().damping(10)}
                  style={{ position: 'absolute', left: hs * 0.62, top: hs * 0.22 }}>
                  <Character kind={f.kind} size={hs * 0.62} action={thanks === i ? 'cheer' : 'idle'} />
                </Animated.View>
              ) : null}
              {thanks === i ? (
                <Animated.View
                  entering={ZoomIn.springify().damping(8)}
                  exiting={FadeOut}
                  style={[styles.thanks, { top: -hs * 0.42 }]}>
                  <T size={22} weight="fun" color="#E11D48">
                    THANK YOU!
                  </T>
                  <Sparkles
                    trigger={i + 1}
                    size={hs * 1.6}
                    colors={['#F43F5E', '#FACC15', '#FFFFFF', '#FB7185', '#F97316']}
                  />
                </Animated.View>
              ) : null}
            </View>
          );
        })}

        {/* the sled on its way */}
        {trip && tr ? <Sled key={trip.id} {...tr} fast={trip.fast} size={hs * 0.95} /> : null}

        {/* the letter to read, plus the sled choice */}
        {friend && !trip ? (
          <Animated.View
            key={current}
            entering={SlideInDown.springify().damping(14)}
            exiting={FadeOut.duration(200)}
            style={[styles.top, { height: band, width: w }]}>
            <View style={[styles.envelope, { width: envW, minHeight: band - 20 }]}>
              <Svg
                width={envW}
                height={band - 20}
                style={StyleSheet.absoluteFill}
                viewBox="0 0 100 100"
                preserveAspectRatio="none">
                <Path d="M0 0 L50 48 L100 0" stroke="#E2E8F0" strokeWidth={0.8} fill="none" />
                <Path d="M0 100 L38 52 M100 100 L62 52" stroke="#F1F5F9" strokeWidth={0.8} fill="none" />
              </Svg>
              <View style={[styles.stamp, { backgroundColor: friend.roof }]}>
                <Svg width={44} height={44} viewBox="0 0 24 24">
                  <Path d="M12 3 L21 10 H18 V20 H6 V10 H3 Z" fill="#FFFFFF" />
                </Svg>
              </View>
              {stampNow ? (
                <Animated.View entering={ZoomIn.springify().damping(6)} style={styles.goldOnLetter}>
                  <GoldStamp size={70} />
                </Animated.View>
              ) : null}
              <T size={14} weight="heavy" color="#64748B">
                {fullMode ? 'READ THE WHOLE SENTENCE' : 'READ THE ADDRESS'}
              </T>
              <T size={fs} weight="title" color="#1E3A8A" style={{ textAlign: 'center' }}>
                {fullMode ? `“${full(friend)}”` : short(friend)}
              </T>
            </View>
            <View style={styles.toggles}>
              <SledChoice
                label="Address"
                sub="Snow sled"
                on={!fullMode}
                onPress={() => setFullMode(false)}
                fast={false}
              />
              <SledChoice
                label="Full sentence"
                sub="ROCKET sled!"
                on={fullMode}
                onPress={() => {
                  setFullMode(true);
                  if (!rockets) fin.say('Read the whole sentence for the rocket sled!', 'talking');
                }}
                fast
              />
            </View>
          </Animated.View>
        ) : null}
      </View>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ */
/* Moving pieces                                                        */
/* ------------------------------------------------------------------ */

type P = { x: number; y: number };

/** The mail sled gliding along its curved route (the rocket one is twice as fast, with a flame). */
function Sled({ from, ctrl, end, fast, size }: { from: P; ctrl: P; end: P; fast: boolean; size: number }) {
  const t = useSharedValue(0);
  const jig = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: fast ? 1300 : 2700, easing: Easing.inOut(Easing.quad) });
    jig.value = withRepeat(withSequence(withTiming(1, { duration: 120 }), withTiming(-1, { duration: 120 })), -1);
  }, [t, jig, fast]);
  const flip = end.x < from.x ? -1 : 1;
  const style = useAnimatedStyle(() => {
    const k = t.value;
    const u = 1 - k;
    const x = u * u * from.x + 2 * u * k * ctrl.x + k * k * end.x;
    const y = u * u * from.y + 2 * u * k * ctrl.y + k * k * end.y;
    return {
      transform: [
        { translateX: x - size / 2 },
        { translateY: y - size * 0.8 + jig.value * 2 },
        { scaleX: flip },
        { rotate: `${jig.value * (fast ? 2 : 4)}deg` },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {fast ? (
          <G transform="translate(20 6) scale(0.8)">
            <Path
              d="M2 52 L-26 46 M2 62 L-34 62 M2 72 L-26 78"
              stroke="#C4B5FD"
              strokeWidth={4}
              strokeLinecap="round"
            />
            <Path d="M8 54 Q-14 62 8 70 Z" fill="#F97316" />
            <Path d="M8 58 Q-4 62 8 66 Z" fill="#FDE047" />
            <Rect x={8} y={44} width={70} height={34} rx={10} fill="#7C3AED" />
            <Path d="M78 44 Q98 61 78 78 Z" fill="#A78BFA" />
            <Path d="M24 44 L34 30 H46 L40 44 Z" fill="#C4B5FD" />
            <Circle cx={60} cy={58} r={7} fill="#E0E7FF" stroke="#4C1D95" strokeWidth={2} />
            <Rect x={20} y={50} width={26} height={18} rx={2} fill="#FFFFFF" />
            <Path d="M20 50 L33 60 L46 50" stroke="#94A3B8" strokeWidth={2} fill="none" />
          </G>
        ) : (
          <G>
            {/* a friendly husky pulling the sled */}
            <Ellipse cx={80} cy={66} rx={13} ry={9} fill="#94A3B8" />
            <Ellipse cx={80} cy={69} rx={9} ry={5} fill="#F1F5F9" />
            <Circle cx={92} cy={56} r={8} fill="#94A3B8" />
            <Ellipse cx={95} cy={59} rx={5} ry={3.5} fill="#F1F5F9" />
            <Path d="M86 50 L88 42 L92 49 Z M93 49 L97 42 L98 51 Z" fill="#64748B" />
            <Circle cx={93} cy={54} r={1.6} fill="#0F172A" />
            <Path d="M72 74 v8 M86 74 v8" stroke="#64748B" strokeWidth={3} strokeLinecap="round" />
            <Path d="M54 66 L70 66" stroke="#78350F" strokeWidth={2} />
          </G>
        )}
        {!fast ? (
          <G>
            <Rect x={8} y={52} width={46} height={24} rx={4} fill="#DC2626" />
            <Path d="M10 52 V36 Q30 26 50 36 V52 Z" fill="#B45309" />
            <Circle cx={30} cy={36} r={4} fill="#78350F" />
            <Rect x={20} y={56} width={22} height={14} rx={2} fill="#FFFFFF" />
            <Path d="M20 56 L31 64 L42 56" stroke="#94A3B8" strokeWidth={2} fill="none" />
          </G>
        ) : null}
        <Path
          d={fast ? 'M6 84 H80 Q90 84 92 76' : 'M4 82 H58 Q66 82 68 74'}
          stroke="#334155"
          strokeWidth={4}
          strokeLinecap="round"
          fill="none"
        />
        <Path d={fast ? 'M20 78 V84 M64 78 V84' : 'M16 76 V82 M46 76 V82'} stroke="#334155" strokeWidth={3} />
      </Svg>
    </Animated.View>
  );
}

function TargetRing({ size }: { size: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) }), -1);
  }, [p]);
  const style = useAnimatedStyle(() => ({ opacity: 1 - p.value, transform: [{ scale: 0.7 + p.value * 0.5 }] }));
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          top: -size * 0.1,
          borderRadius: size / 2,
          borderWidth: 6,
          borderColor: '#F97316',
        },
        style,
      ]}
    />
  );
}

function SledChoice({
  label,
  sub,
  on,
  fast,
  onPress,
}: {
  label: string;
  sub: string;
  on: boolean;
  fast: boolean;
  onPress: () => void;
}) {
  const c = fast ? '#7C3AED' : '#DC2626';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}
      accessibilityLabel={`${label}: ${sub}`}
      style={[styles.choice, { borderColor: c, backgroundColor: on ? c : '#FFFFFF' }]}>
      <Svg width={42} height={42} viewBox="0 0 100 100">
        <Rect x={10} y={40} width={60} height={30} rx={8} fill={on ? '#FFFFFF' : c} />
        <Path d="M6 82 H74 Q84 82 86 72" stroke={on ? '#FFFFFF' : '#334155'} strokeWidth={6} fill="none" />
        {fast ? <Path d="M10 46 Q-8 55 10 64 Z" fill="#F97316" /> : null}
      </Svg>
      <View>
        <T size={18} weight="title" color={on ? '#FFFFFF' : c}>
          {label}
        </T>
        <T size={13} weight="heavy" color={on ? '#FFFFFF' : '#64748B'}>
          {sub}
        </T>
      </View>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* Art                                                                  */
/* ------------------------------------------------------------------ */

function GoldStamp({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Circle cx={20} cy={20} r={18} fill="#FACC15" stroke="#CA8A04" strokeWidth={2} strokeDasharray="3 2" />
      <Path d="M20 9 l3.2 6.6 7.2 1 -5.2 5.1 1.2 7.2 -6.4 -3.4 -6.4 3.4 1.2 -7.2 -5.2 -5.1 7.2 -1 Z" fill="#FFFFFF" />
    </Svg>
  );
}

function House({ f, size, flag }: { f: Friend; size: number; flag: boolean }) {
  const s = useSharedValue(flag ? 1 : 0);
  useEffect(() => {
    s.value = withTiming(flag ? 1 : 0, { duration: 350, easing: Easing.out(Easing.back(2)) });
  }, [flag, s]);
  const flagStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${-90 + s.value * 90}deg` }] }));
  return (
    <View style={{ width: size, height: size * 0.92 }}>
      <Svg width={size} height={size * 0.92} viewBox="0 0 100 92">
        <Ellipse cx={50} cy={86} rx={46} ry={6} fill="#0F172A" opacity={0.1} />
        <Rect x={16} y={42} width={60} height={44} rx={3} fill={f.wall} stroke={f.roof} strokeWidth={2} />
        <Path d="M8 46 L46 14 L84 46 Z" fill={f.roof} />
        <Path d="M8 46 L46 14 L84 46 L78 48 L46 22 L14 48 Z" fill="#FFFFFF" />
        <Rect x={60} y={20} width={9} height={14} fill={f.roof} />
        <Rect x={58} y={18} width={13} height={4} rx={2} fill="#FFFFFF" />
        <Rect
          x={22}
          y={52}
          width={18}
          height={14}
          rx={2}
          fill={flag ? '#FDE047' : '#E0F2FE'}
          stroke={f.roof}
          strokeWidth={2}
        />
        <Path d="M31 52 V66 M22 59 H40" stroke={f.roof} strokeWidth={1.5} />
        <Path d="M48 86 V66 A8 8 0 0 1 64 66 V86 Z" fill={f.roof} />
        <Circle cx={60} cy={77} r={1.6} fill="#FFFFFF" />
        {/* mailbox */}
        <Rect x={89} y={66} width={3} height={20} fill="#475569" />
        <Rect x={83} y={56} width={15} height={11} rx={5} fill="#334155" />
      </Svg>
      <Animated.View
        style={[
          { position: 'absolute', left: size * 0.94, top: size * 0.44, width: 4, height: size * 0.14 },
          { transformOrigin: 'bottom' },
          flagStyle,
        ]}>
        <View style={{ flex: 1, backgroundColor: '#475569' }} />
        <View style={{ position: 'absolute', top: 0, left: 4, width: 14, height: 10, backgroundColor: '#EF4444' }} />
      </Animated.View>
    </View>
  );
}

function PostOffice({ size }: { size: number }) {
  return (
    <Svg width={size} height={size * 0.9} viewBox="0 0 120 108">
      <Ellipse cx={60} cy={102} rx={56} ry={6} fill="#0F172A" opacity={0.12} />
      <Rect x={12} y={44} width={96} height={58} rx={4} fill="#DBEAFE" stroke="#1E3A8A" strokeWidth={2.5} />
      <Path d="M4 48 L60 10 L116 48 Z" fill="#1E40AF" />
      <Path d="M4 48 L60 10 L116 48 L108 50 L60 18 L12 50 Z" fill="#FFFFFF" />
      <Rect x={30} y={50} width={60} height={16} rx={4} fill="#FACC15" />
      <Rect x={40} y={53} width={14} height={10} rx={1} fill="#FFFFFF" stroke="#CA8A04" strokeWidth={1} />
      <Path d="M40 53 L47 59 L54 53" stroke="#CA8A04" strokeWidth={1.2} fill="none" />
      <Rect x={58} y={55} width={26} height={2.6} rx={1.3} fill="#1E3A8A" />
      <Rect x={58} y={60} width={18} height={2.6} rx={1.3} fill="#1E3A8A" />
      <Path d="M48 102 V80 A12 12 0 0 1 72 80 V102 Z" fill="#1E3A8A" />
      <Rect x={20} y={74} width={18} height={16} rx={2} fill="#FEF9C3" stroke="#1E3A8A" strokeWidth={2} />
      <Rect x={82} y={74} width={18} height={16} rx={2} fill="#FEF9C3" stroke="#1E3A8A" strokeWidth={2} />
      <Rect x={58} y={0} width={3} height={14} fill="#475569" />
      <Path d="M61 1 L76 5 L61 9 Z" fill="#EF4444" />
    </Svg>
  );
}

/** The whole screen is a hand-drawn arctic map: icy sea, a snowy land, roads to every house. */
function ArcticMap({
  w,
  h,
  ox,
  oy,
  land,
  roads,
}: {
  w: number;
  h: number;
  ox: number;
  oy: number;
  land: { x: number; y: number; rx: number; ry: number };
  roads: { from: P; ctrl: P; end: P }[];
}) {
  // A wobbly coastline around the land ellipse (screen coords).
  const coast = Array.from({ length: 48 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 48;
    const k = 1 + Math.sin(a * 5) * 0.05 + Math.cos(a * 3) * 0.04;
    return `${ox + land.x + Math.cos(a) * land.rx * k},${oy + land.y + Math.sin(a) * land.ry * k}`;
  });
  const grid = 90;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={['#7DD3FC', '#38BDF8', '#0EA5E9']} style={StyleSheet.absoluteFill} />
      <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
        {Array.from({ length: Math.ceil(w / grid) }, (_, i) => (
          <Path key={`v${i}`} d={`M${i * grid} 0 V${h}`} stroke="#FFFFFF" strokeOpacity={0.18} strokeWidth={1.5} />
        ))}
        {Array.from({ length: Math.ceil(h / grid) }, (_, i) => (
          <Path key={`h${i}`} d={`M0 ${i * grid} H${w}`} stroke="#FFFFFF" strokeOpacity={0.18} strokeWidth={1.5} />
        ))}
        <Path d={`M${coast.join(' L')} Z`} fill="#BAE6FD" transform="translate(0 14)" />
        <Path d={`M${coast.join(' L')} Z`} fill="#F8FAFC" stroke="#E0F2FE" strokeWidth={4} />
        {/* ice floes and a whale tail in the sea */}
        <Ellipse cx={w * 0.06} cy={h * 0.94} rx={34} ry={12} fill="#F1F5F9" />
        <Ellipse cx={w * 0.94} cy={h * 0.08} rx={28} ry={10} fill="#F1F5F9" />
        <Path d={`M${w * 0.04} ${h * 0.3} q14 -26 0 -40 q12 10 24 0 q-14 14 0 40 Z`} fill="#1E3A8A" opacity={0.6} />
        {/* roads from the post office to every house */}
        {roads.map((r, i) => (
          <Path
            key={i}
            d={`M${ox + r.from.x} ${oy + r.from.y} Q${ox + r.ctrl.x} ${oy + r.ctrl.y} ${ox + r.end.x} ${oy + r.end.y}`}
            stroke="#CBD5E1"
            strokeWidth={12}
            strokeLinecap="round"
            fill="none"
          />
        ))}
        {/* little pines here and there */}
        {[
          [0.24, 0.32],
          [0.76, 0.34],
          [0.2, 0.62],
          [0.8, 0.6],
          [0.5, 0.82],
        ].map(([fx, fy], i) => {
          const x = ox + land.x + (fx - 0.5) * land.rx * 1.5;
          const y = oy + land.y + (fy - 0.5) * land.ry * 1.6;
          return (
            <G key={i}>
              <Path d={`M${x} ${y - 34} L${x + 16} ${y} H${x - 16} Z`} fill="#16A34A" />
              <Path d={`M${x} ${y - 34} L${x + 6} ${y - 22} H${x - 6} Z`} fill="#FFFFFF" />
              <Rect x={x - 3} y={y} width={6} height={8} fill="#78350F" />
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  top: {
    position: 'absolute',
    left: 0,
    top: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  // A real paper envelope, the letter itself.
  envelope: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 96,
    paddingVertical: 12,
    gap: 4,
    borderWidth: 3,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    transform: [{ rotate: '-1.5deg' }],
  },
  stamp: {
    position: 'absolute',
    right: 14,
    top: 12,
    width: 64,
    height: 72,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderStyle: 'dashed',
  },
  goldOnLetter: { position: 'absolute', left: 14, top: 10 },
  toggles: { gap: 12 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 70,
    minWidth: 210,
    borderRadius: 24,
    borderWidth: 4,
    paddingHorizontal: 14,
  },
  plate: {
    marginTop: 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 2.5,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  thanks: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  stampRow: { flexDirection: 'row', gap: 2, marginTop: 2 },
});
