// Art shared by the word games (Flash Cards, Magic Word, Spelling Sounds, Word Scramble, Sentence
// Scramble): flat SVG pictures for simple kid words (no emoji), a sparkle burst, and a tile that
// wobbles "nope" when tapped out of order.

import { ReactNode, useEffect, useMemo } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { Bouncy } from '@/components/app/glass';

const INK = '#1F2433';

/** Pictures in a 100×100 box. */
const PICTURES: Record<string, ReactNode> = {
  cat: (
    <G>
      <Path d="M22 40 L28 12 L46 30 Z" fill="#F59E0B" />
      <Path d="M78 40 L72 12 L54 30 Z" fill="#F59E0B" />
      <Path d="M27 34 L30 20 L40 30 Z" fill="#FCD9A8" />
      <Path d="M73 34 L70 20 L60 30 Z" fill="#FCD9A8" />
      <Circle cx={50} cy={55} r={32} fill="#F59E0B" />
      <Ellipse cx={50} cy={66} rx={18} ry={13} fill="#FFF3DC" />
      <Circle cx={39} cy={50} r={5} fill={INK} />
      <Circle cx={61} cy={50} r={5} fill={INK} />
      <Circle cx={40.5} cy={48.5} r={1.6} fill="#FFFFFF" />
      <Circle cx={62.5} cy={48.5} r={1.6} fill="#FFFFFF" />
      <Path d="M46 60 L54 60 L50 65 Z" fill="#EC4899" />
      <Path
        d="M50 65 Q46 71 41 68 M50 65 Q54 71 59 68"
        stroke={INK}
        strokeWidth={2.2}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M30 62 L14 58 M30 67 L14 70 M70 62 L86 58 M70 67 L86 70"
        stroke={INK}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </G>
  ),
  dog: (
    <G>
      <Ellipse cx={22} cy={46} rx={12} ry={24} fill="#7C4A21" transform="rotate(18 22 46)" />
      <Ellipse cx={78} cy={46} rx={12} ry={24} fill="#7C4A21" transform="rotate(-18 78 46)" />
      <Circle cx={50} cy={52} r={30} fill="#C08552" />
      <Ellipse cx={50} cy={66} rx={17} ry={13} fill="#F3D5B5" />
      <Circle cx={39} cy={47} r={5} fill={INK} />
      <Circle cx={61} cy={47} r={5} fill={INK} />
      <Circle cx={40.5} cy={45.5} r={1.6} fill="#FFFFFF" />
      <Circle cx={62.5} cy={45.5} r={1.6} fill="#FFFFFF" />
      <Ellipse cx={50} cy={60} rx={7} ry={5} fill={INK} />
      <Path d="M44 70 Q50 76 56 70" stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <Path d="M48 74 Q50 84 54 75 Z" fill="#EC4899" />
    </G>
  ),
  sun: (
    <G>
      {Array.from({ length: 12 }, (_, i) => (
        <Rect key={i} x={47} y={4} width={6} height={16} rx={3} fill="#F59E0B" transform={`rotate(${i * 30} 50 50)`} />
      ))}
      <Circle cx={50} cy={50} r={26} fill="#FACC15" />
      <Circle cx={41} cy={46} r={3.5} fill={INK} />
      <Circle cx={59} cy={46} r={3.5} fill={INK} />
      <Path d="M41 57 Q50 65 59 57" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Circle cx={35} cy={56} r={4} fill="#FB923C" opacity={0.6} />
      <Circle cx={65} cy={56} r={4} fill="#FB923C" opacity={0.6} />
    </G>
  ),
  hat: (
    <G>
      <Ellipse cx={50} cy={80} rx={40} ry={9} fill="#312E81" />
      <Rect x={26} y={24} width={48} height={56} rx={6} fill="#4338CA" />
      <Rect x={26} y={60} width={48} height={11} fill="#EC4899" />
      <Rect x={32} y={30} width={7} height={26} rx={3.5} fill="#FFFFFF" opacity={0.2} />
    </G>
  ),
  bug: (
    <G>
      <Circle cx={50} cy={26} r={13} fill={INK} />
      <Path d="M44 15 Q38 4 32 6 M56 15 Q62 4 68 6" stroke={INK} strokeWidth={2.5} fill="none" strokeLinecap="round" />
      <Ellipse cx={50} cy={60} rx={32} ry={30} fill="#E5484D" />
      <Path d="M50 30 L50 90" stroke={INK} strokeWidth={3} />
      <Circle cx={36} cy={50} r={6} fill={INK} />
      <Circle cx={64} cy={50} r={6} fill={INK} />
      <Circle cx={34} cy={72} r={5} fill={INK} />
      <Circle cx={66} cy={72} r={5} fill={INK} />
      <Circle cx={45} cy={24} r={2.5} fill="#FFFFFF" />
      <Circle cx={55} cy={24} r={2.5} fill="#FFFFFF" />
    </G>
  ),
  pig: (
    <G>
      <Path d="M24 30 L22 12 L40 22 Z" fill="#F472B6" />
      <Path d="M76 30 L78 12 L60 22 Z" fill="#F472B6" />
      <Circle cx={50} cy={52} r={33} fill="#F9A8D4" />
      <Ellipse cx={50} cy={60} rx={15} ry={11} fill="#F472B6" />
      <Ellipse cx={45} cy={60} rx={3} ry={4} fill="#9D174D" />
      <Ellipse cx={55} cy={60} rx={3} ry={4} fill="#9D174D" />
      <Circle cx={38} cy={43} r={4.5} fill={INK} />
      <Circle cx={62} cy={43} r={4.5} fill={INK} />
    </G>
  ),
  cup: (
    <G>
      <Path
        d="M44 8 Q38 16 44 22 M56 8 Q50 16 56 22"
        stroke="#94A3B8"
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
      <Path d="M70 42 Q90 42 88 58 Q86 72 66 70" stroke="#2563EB" strokeWidth={8} fill="none" />
      <Path d="M18 32 H74 L68 82 Q66 90 58 90 H34 Q26 90 24 82 Z" fill="#3B82F6" />
      <Rect x={18} y={30} width={56} height={8} rx={4} fill="#1D4ED8" />
      <Path d="M36 56 Q46 46 46 56 Q46 66 36 66 Q26 60 36 56 Z" fill="#FFFFFF" opacity={0.85} />
    </G>
  ),
  bus: (
    <G>
      <Rect x={8} y={22} width={84} height={54} rx={10} fill="#FACC15" />
      <Rect x={8} y={58} width={84} height={6} fill="#EAB308" />
      {[16, 36, 56].map((x) => (
        <Rect key={x} x={x} y={30} width={16} height={18} rx={3} fill="#BAE6FD" />
      ))}
      <Rect x={74} y={30} width={12} height={30} rx={3} fill="#BAE6FD" />
      <Circle cx={26} cy={78} r={10} fill={INK} />
      <Circle cx={74} cy={78} r={10} fill={INK} />
      <Circle cx={26} cy={78} r={4} fill="#94A3B8" />
      <Circle cx={74} cy={78} r={4} fill="#94A3B8" />
    </G>
  ),
  fish: (
    <G>
      <Path d="M70 50 L94 30 L90 50 L94 70 Z" fill="#F97316" />
      <Ellipse cx={44} cy={50} rx={34} ry={24} fill="#FB923C" />
      <Path d="M36 30 Q48 18 60 30 Z" fill="#F97316" />
      <Path d="M40 40 Q46 50 40 60 M52 38 Q58 50 52 62" stroke="#FDBA74" strokeWidth={3} fill="none" />
      <Circle cx={24} cy={45} r={6} fill="#FFFFFF" />
      <Circle cx={23} cy={45} r={3.2} fill={INK} />
      <Path d="M12 56 Q16 60 20 58" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" />
    </G>
  ),
  star: (
    <G>
      <Path
        d="M50 6 L62 36 L94 38 L69 58 L77 90 L50 72 L23 90 L31 58 L6 38 L38 36 Z"
        fill="#FACC15"
        stroke="#EAB308"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Circle cx={42} cy={48} r={3.5} fill={INK} />
      <Circle cx={58} cy={48} r={3.5} fill={INK} />
      <Path d="M43 58 Q50 64 57 58" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    </G>
  ),
  bed: (
    <G>
      <Rect x={8} y={30} width={10} height={58} rx={4} fill="#7C4A21" />
      <Rect x={82} y={50} width={10} height={38} rx={4} fill="#7C4A21" />
      <Rect x={14} y={56} width={74} height={18} rx={4} fill="#E2E8F0" />
      <Rect x={20} y={46} width={22} height={14} rx={6} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={2} />
      <Rect x={42} y={50} width={46} height={24} rx={6} fill="#8B5CF6" />
      <Path d="M48 58 H84 M48 66 H84" stroke="#C4B5FD" strokeWidth={3} />
    </G>
  ),
  fox: (
    <G>
      <Path d="M14 18 L34 30 L24 50 Z" fill="#EA580C" />
      <Path d="M86 18 L66 30 L76 50 Z" fill="#EA580C" />
      <Path d="M14 28 Q50 12 86 28 Q86 60 50 90 Q14 60 14 28 Z" fill="#F97316" />
      <Path d="M20 48 Q36 56 50 90 Q30 72 20 48 Z M80 48 Q64 56 50 90 Q70 72 80 48 Z" fill="#FFF3DC" />
      <Circle cx={37} cy={44} r={4.5} fill={INK} />
      <Circle cx={63} cy={44} r={4.5} fill={INK} />
      <Circle cx={50} cy={80} r={5} fill={INK} />
    </G>
  ),
  hen: (
    <G>
      <Path d="M30 22 Q34 10 40 18 Q44 8 50 18 Q56 10 58 22 Z" fill="#E5484D" />
      <Ellipse cx={46} cy={58} rx={32} ry={28} fill="#FFFFFF" stroke="#E2E8F0" strokeWidth={2} />
      <Circle cx={44} cy={34} r={16} fill="#FFFFFF" stroke="#E2E8F0" strokeWidth={2} />
      <Path d="M58 34 L72 38 L58 42 Z" fill="#F59E0B" />
      <Path d="M54 44 Q58 52 52 52 Z" fill="#E5484D" />
      <Circle cx={48} cy={32} r={3.5} fill={INK} />
      <Path d="M30 58 Q46 50 56 64 Q42 72 30 58 Z" fill="#F1F5F9" />
      <Path d="M40 86 V94 M54 86 V94" stroke="#F59E0B" strokeWidth={4} strokeLinecap="round" />
    </G>
  ),
  frog: (
    <G>
      <Circle cx={30} cy={30} r={15} fill="#22C55E" />
      <Circle cx={70} cy={30} r={15} fill="#22C55E" />
      <Circle cx={30} cy={30} r={8} fill="#FFFFFF" />
      <Circle cx={70} cy={30} r={8} fill="#FFFFFF" />
      <Circle cx={31} cy={31} r={4} fill={INK} />
      <Circle cx={71} cy={31} r={4} fill={INK} />
      <Ellipse cx={50} cy={60} rx={40} ry={28} fill="#22C55E" />
      <Ellipse cx={50} cy={68} rx={24} ry={14} fill="#BBF7D0" />
      <Path d="M30 56 Q50 70 70 56" stroke="#166534" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <Circle cx={24} cy={56} r={4} fill="#F472B6" opacity={0.6} />
      <Circle cx={76} cy={56} r={4} fill="#F472B6" opacity={0.6} />
    </G>
  ),
  duck: (
    <G>
      <Ellipse cx={52} cy={66} rx={36} ry={22} fill="#FACC15" />
      <Path d="M80 56 L94 46 L88 64 Z" fill="#FACC15" />
      <Circle cx={36} cy={36} r={18} fill="#FACC15" />
      <Path d="M18 38 Q4 40 8 46 Q16 48 24 44 Z" fill="#F97316" />
      <Circle cx={32} cy={32} r={4} fill={INK} />
      <Path d="M44 64 Q58 54 70 66 Q58 74 44 64 Z" fill="#EAB308" />
    </G>
  ),
  kite: (
    <G>
      <Path d="M50 6 L78 40 L50 74 L22 40 Z" fill="#EC4899" />
      <Path d="M50 6 L50 74 M22 40 H78" stroke="#FFFFFF" strokeWidth={3} />
      <Path d="M50 6 L78 40 L50 40 Z" fill="#F472B6" />
      <Path d="M50 74 Q40 82 50 88 Q60 94 50 98" stroke="#64748B" strokeWidth={2.5} fill="none" />
      <Path d="M44 82 L50 86 L44 90 Z M56 88 L50 92 L56 96 Z" fill="#FACC15" />
    </G>
  ),
  cake: (
    <G>
      <Rect x={48} y={8} width={4} height={14} rx={2} fill="#3B82F6" />
      <Path d="M50 0 Q55 6 50 9 Q45 6 50 0 Z" fill="#F97316" />
      <Rect x={22} y={24} width={56} height={24} rx={6} fill="#F9A8D4" />
      <Rect x={12} y={48} width={76} height={36} rx={8} fill="#FBCFE8" />
      <Path d="M12 54 Q22 64 32 54 Q42 64 52 54 Q62 64 72 54 Q82 64 88 54 V48 H12 Z" fill="#FFFFFF" />
      <Path d="M22 30 Q32 38 42 30 Q52 38 62 30 Q70 36 78 30 V24 H22 Z" fill="#FFFFFF" />
      {[26, 44, 62, 78].map((x, i) => (
        <Circle key={x} cx={x} cy={72} r={3} fill={['#E5484D', '#3B82F6', '#22C55E', '#FACC15'][i]} />
      ))}
    </G>
  ),
  moon: (
    <G>
      <Path d="M62 10 A40 40 0 1 0 90 66 A32 32 0 1 1 62 10 Z" fill="#FDE68A" />
      <Circle cx={40} cy={50} r={4} fill="#FCD34D" />
      <Circle cx={52} cy={74} r={6} fill="#FCD34D" />
      <Path d="M80 18 l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1Z" fill="#FACC15" />
    </G>
  ),
  tree: (
    <G>
      <Rect x={44} y={60} width={12} height={32} rx={3} fill="#7C4A21" />
      <Circle cx={50} cy={34} r={24} fill="#22C55E" />
      <Circle cx={30} cy={50} r={18} fill="#16A34A" />
      <Circle cx={70} cy={50} r={18} fill="#16A34A" />
      <Circle cx={40} cy={30} r={4} fill="#E5484D" />
      <Circle cx={64} cy={44} r={4} fill="#E5484D" />
      <Circle cx={32} cy={52} r={4} fill="#E5484D" />
    </G>
  ),
  ship: (
    <G>
      <Path d="M48 8 V62" stroke="#7C4A21" strokeWidth={4} />
      <Path d="M52 12 L82 56 H52 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={2} />
      <Path d="M44 20 L20 56 H44 Z" fill="#F97316" />
      <Path d="M10 64 H90 L78 84 H22 Z" fill="#E5484D" />
      <Path
        d="M4 90 Q16 84 28 90 Q40 96 52 90 Q64 84 76 90 Q88 96 96 90"
        stroke="#38BDF8"
        strokeWidth={4}
        fill="none"
      />
    </G>
  ),
  ball: (
    <G>
      <Circle cx={50} cy={50} r={40} fill="#FFFFFF" stroke="#E2E8F0" strokeWidth={2} />
      <Path d="M50 10 A40 40 0 0 1 90 50 L50 50 Z" fill="#E5484D" />
      <Path d="M10 50 A40 40 0 0 0 50 90 L50 50 Z" fill="#3B82F6" />
      <Path d="M50 90 A40 40 0 0 0 90 50 L50 50 Z" fill="#FACC15" />
      <Circle cx={50} cy={50} r={7} fill="#FFFFFF" />
    </G>
  ),
  bee: (
    <G>
      <Ellipse cx={34} cy={30} rx={14} ry={18} fill="#BAE6FD" opacity={0.85} />
      <Ellipse cx={62} cy={28} rx={14} ry={18} fill="#BAE6FD" opacity={0.85} />
      <Ellipse cx={50} cy={60} rx={34} ry={24} fill="#FACC15" />
      <Rect x={38} y={37} width={8} height={46} fill={INK} />
      <Rect x={56} y={37} width={8} height={46} fill={INK} />
      <Circle cx={24} cy={56} r={4} fill={INK} />
      <Path d="M84 60 L94 60" stroke={INK} strokeWidth={4} strokeLinecap="round" />
    </G>
  ),
  car: (
    <G>
      <Path d="M18 50 L30 28 H66 L80 50 Z" fill="#E5484D" />
      <Path d="M34 32 H48 V48 H26 Z M52 32 H64 L74 48 H52 Z" fill="#BAE6FD" />
      <Rect x={6} y={48} width={88} height={24} rx={10} fill="#E5484D" />
      <Circle cx={26} cy={74} r={11} fill={INK} />
      <Circle cx={74} cy={74} r={11} fill={INK} />
      <Circle cx={26} cy={74} r={4} fill="#94A3B8" />
      <Circle cx={74} cy={74} r={4} fill="#94A3B8" />
      <Rect x={86} y={54} width={8} height={6} rx={2} fill="#FDE68A" />
    </G>
  ),
};

export const PICTURE_WORDS = Object.keys(PICTURES);

export function WordPicture({ word, size }: { word: string; size: number }) {
  const art = PICTURES[word];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {art ?? <Circle cx={50} cy={50} r={40} fill="#C4B5FD" />}
    </Svg>
  );
}

/** A ring of sparkles that bursts out once when `trigger` changes (and isn't 0). */
export function Sparkles({ trigger, size = 220, colors }: { trigger: number; size?: number; colors?: string[] }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        angle: (Math.PI * 2 * i) / 14 + Math.random() * 0.3,
        dist: 0.32 + Math.random() * 0.18,
        color: (colors ?? ['#FACC15', '#EC4899', '#22D3EE', '#A78BFA', '#4ADE80'])[i % 5],
        star: i % 2 === 0,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [trigger]
  );
  if (!trigger) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        left: '50%',
        top: '50%',
        marginLeft: -size / 2,
        marginTop: -size / 2,
      }}>
      {pieces.map((p, i) => (
        <Spark key={`${trigger}-${i}`} {...p} size={size} />
      ))}
    </View>
  );
}

function Spark({
  angle,
  dist,
  color,
  star,
  size,
}: {
  angle: number;
  dist: number;
  color: string;
  star: boolean;
  size: number;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 750, easing: Easing.out(Easing.cubic) });
  }, [t]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - t.value,
    transform: [
      { translateX: Math.cos(angle) * size * dist * t.value },
      { translateY: Math.sin(angle) * size * dist * t.value },
      { scale: 0.4 + t.value },
      { rotate: `${t.value * 180}deg` },
    ],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: size / 2 - 10, top: size / 2 - 10 }, style]}>
      <Svg width={20} height={20} viewBox="0 0 20 20">
        {star ? (
          <Path d="M10 0 Q11.5 8.5 20 10 Q11.5 11.5 10 20 Q8.5 11.5 0 10 Q8.5 8.5 10 0 Z" fill={color} />
        ) : (
          <Circle cx={10} cy={10} r={6} fill={color} />
        )}
      </Svg>
    </Animated.View>
  );
}

/** Tappable tile that wobbles when `nope` changes (wrong pick) and pops in when shown. */
export function WobbleTile({
  children,
  onPress,
  nope,
  disabled,
  label,
  style,
}: {
  children: ReactNode;
  onPress?: () => void;
  nope: number;
  disabled?: boolean;
  label: string;
  style?: StyleProp<ViewStyle>;
}) {
  const x = useSharedValue(0);
  const s = useSharedValue(0.6);
  useEffect(() => {
    s.value = withSpring(1, { damping: 9 });
  }, [s]);
  useEffect(() => {
    if (!nope) return;
    x.value = withSequence(
      withTiming(-12, { duration: 60 }),
      withTiming(12, { duration: 80 }),
      withTiming(-8, { duration: 80 }),
      withTiming(6, { duration: 70 }),
      withSpring(0, { damping: 6 })
    );
  }, [nope, x]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { scale: s.value }] }));
  return (
    <Bouncy waitForFlip={false} onPress={onPress} disabled={disabled || !onPress} accessibilityLabel={label}>
      <Animated.View style={[style, anim]}>{children}</Animated.View>
    </Bouncy>
  );
}

/** Gentle up-and-down bob, staggered by `delay`. */
export function useBob(delay = 0, amount = 6) {
  const b = useSharedValue(0);
  useEffect(() => {
    b.value = withDelay(
      delay,
      withRepeat(withTiming(-amount, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true)
    );
  }, [b, delay, amount]);
  return useAnimatedStyle(() => ({ transform: [{ translateY: b.value }] }));
}
