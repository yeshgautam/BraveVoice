// Build a Monster: a plain, friendly monster waits to get dressed up. Each word you say unlocks the
// next dress-up item in the tray; tap it and it flies onto the monster. Dress him in 6 items to win.

import { ReactNode, useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

import { Bouncy } from '@/components/app/glass';
import { Icon } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords, shuffle } from '@/lib/game-words';

const GOAL = 6;

// Every item is drawn in the monster's viewBox (0 0 300 360); `box` crops it for the tray icon.
type Item = { key: string; name: string; box: string; art: ReactNode };
const ITEMS: Item[] = [
  {
    key: 'tophat',
    name: 'top hat',
    box: '90 -10 120 100',
    art: (
      <G>
        <Rect x={112} y={0} width={76} height={62} rx={6} fill="#1F2433" />
        <Rect x={112} y={40} width={76} height={12} fill="#E5484D" />
        <Ellipse cx={150} cy={64} rx={58} ry={10} fill="#1F2433" />
      </G>
    ),
  },
  {
    key: 'glasses',
    name: 'cool glasses',
    box: '80 90 140 60',
    art: (
      <G>
        <Rect x={92} y={104} width={52} height={34} rx={12} fill="#1F2433" />
        <Rect x={156} y={104} width={52} height={34} rx={12} fill="#1F2433" />
        <Rect x={140} y={112} width={20} height={7} fill="#1F2433" />
        <Path d="M100 112 L116 112" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.6} />
        <Path d="M164 112 L180 112" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.6} />
      </G>
    ),
  },
  {
    key: 'bowtie',
    name: 'bow tie',
    box: '100 170 100 60',
    art: (
      <G>
        <Path d="M150 200 L112 180 L112 220 Z" fill="#EC4899" />
        <Path d="M150 200 L188 180 L188 220 Z" fill="#EC4899" />
        <Circle cx={150} cy={200} r={11} fill="#BE185D" />
        <Circle cx={124} cy={194} r={4} fill="#FFFFFF" />
        <Circle cx={176} cy={206} r={4} fill="#FFFFFF" />
      </G>
    ),
  },
  {
    key: 'shoes',
    name: 'sneakers',
    box: '50 300 200 60',
    art: (
      <G>
        <Path d="M62 330 C62 312 80 306 96 310 L120 318 C134 322 140 332 140 344 L62 344 Z" fill="#3B82F6" />
        <Path d="M238 330 C238 312 220 306 204 310 L180 318 C166 322 160 332 160 344 L238 344 Z" fill="#3B82F6" />
        <Rect x={60} y={340} width={82} height={10} rx={5} fill="#FFFFFF" />
        <Rect x={158} y={340} width={82} height={10} rx={5} fill="#FFFFFF" />
        <Path d="M90 318 L112 324 M86 326 L110 332" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" />
        <Path d="M210 318 L188 324 M214 326 L190 332" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" />
      </G>
    ),
  },
  {
    key: 'wand',
    name: 'magic wand',
    box: '220 120 90 120',
    art: (
      <G>
        <Rect x={258} y={150} width={10} height={86} rx={5} fill="#1F2433" transform="rotate(20 263 193)" />
        <Path d="M282 120 l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2Z" fill="#FACC15" />
        <Circle cx={300} cy={160} r={4} fill="#FDE047" />
        <Circle cx={250} cy={130} r={3} fill="#FDE047" />
      </G>
    ),
  },
  {
    key: 'scarf',
    name: 'cozy scarf',
    box: '80 160 140 110',
    art: (
      <G>
        <Path d="M86 178 C120 200 180 200 214 178 L220 200 C182 228 118 228 80 200 Z" fill="#22C55E" />
        <Path d="M180 204 L210 200 L218 262 L188 266 Z" fill="#22C55E" />
        <Path d="M188 250 L218 246 L220 262 L190 266 Z" fill="#15803D" />
        <Path d="M104 186 L104 208 M128 192 L128 214 M152 194 L152 216" stroke="#15803D" strokeWidth={5} />
      </G>
    ),
  },
  {
    key: 'crown',
    name: 'crown',
    box: '90 -10 120 90',
    art: (
      <G>
        <Path d="M104 66 L98 14 L128 40 L150 2 L172 40 L202 14 L196 66 Z" fill="#FACC15" />
        <Rect x={104} y={54} width={92} height={14} fill="#EAB308" />
        <Circle cx={150} cy={60} r={6} fill="#E5484D" />
        <Circle cx={124} cy={60} r={5} fill="#3B82F6" />
        <Circle cx={176} cy={60} r={5} fill="#22C55E" />
      </G>
    ),
  },
  {
    key: 'balloon',
    name: 'balloon',
    box: '0 0 90 220',
    art: (
      <G>
        <Path d="M40 120 C30 160 46 190 40 216" stroke="#64748B" strokeWidth={3} fill="none" />
        <Ellipse cx={40} cy={64} rx={34} ry={42} fill="#E5484D" />
        <Path d="M36 104 L44 104 L40 114 Z" fill="#B91C1C" />
        <Ellipse cx={28} cy={50} rx={8} ry={12} fill="#FFFFFF" opacity={0.5} />
      </G>
    ),
  },
  {
    key: 'bow',
    name: 'hair bow',
    box: '170 20 100 70',
    art: (
      <G>
        <Path d="M220 50 C200 24 176 30 182 54 C176 78 200 80 220 50 Z" fill="#A855F7" />
        <Path d="M220 50 C240 24 264 30 258 54 C264 78 240 80 220 50 Z" fill="#A855F7" />
        <Circle cx={220} cy={50} r={10} fill="#7E22CE" />
      </G>
    ),
  },
];

export default function BuildAMonster({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood("Let's dress up the monster! Say a word to earn an item.");
  const [items, setItems] = useState<Item[]>(() => shuffle(ITEMS));
  const [words, setWords] = useState(() => pickWords(ITEMS.length));
  const [unlocked, setUnlocked] = useState(0);
  const [worn, setWorn] = useState<string[]>([]);
  const [won, setWon] = useState(false);

  const waiting = unlocked > worn.length; // an earned item is waiting to be tapped
  const done = worn.length >= GOAL;

  const reset = useCallback(() => {
    setItems(shuffle(ITEMS));
    setWords(pickWords(ITEMS.length));
    setUnlocked(0);
    setWorn([]);
    setWon(false);
    fin.say('A new monster to dress up!', 'wave');
  }, [fin]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    setUnlocked((u) => u + 1);
    fin.cheer(`You earned the ${items[unlocked].name}! Tap it!`);
  };

  const wear = (item: Item) => {
    const next = [...worn, item.key];
    setWorn(next);
    if (next.length >= GOAL) {
      fin.cheer('What a silly, fancy monster!');
      setTimeout(() => setWon(true), 1600);
    } else fin.cheer('Looking good! Say the next word.');
  };

  const w = area.width;
  const h = area.height;
  const landscape = area.fullWidth > area.fullHeight;
  // The item locker: a 3×3 grid beside the monster (landscape) or a 5×2 grid under him (portrait).
  const GAP = 12;
  const TRAY_PAD = 14;
  const GUTTER = 24;
  const cols = landscape ? 3 : 5;
  const rows = Math.ceil(ITEMS.length / cols);
  const traySize = Math.floor(
    Math.max(
      68,
      landscape
        ? Math.min(
            140,
            (h - TRAY_PAD * 2 - GAP * (rows - 1)) / rows,
            (w * 0.42 - TRAY_PAD * 2 - GAP * (cols - 1)) / cols
          )
        : Math.min(140, (w - TRAY_PAD * 2 - GAP * (cols - 1)) / cols, (h * 0.32 - TRAY_PAD * 2 - GAP) / rows)
    )
  );
  const trayW = cols * traySize + (cols - 1) * GAP + TRAY_PAD * 2 + 1;
  const trayH = rows * traySize + (rows - 1) * GAP + TRAY_PAD * 2;
  // The monster gets everything else, standing on the bottom of his region.
  const regionW = landscape ? w - trayW - GUTTER : w;
  const regionH = landscape ? h : h - trayH - GUTTER;
  const monsterH = Math.min(regionH - 10, (regionW - 20) * (360 / 300), 900);
  const monsterW = monsterH * (300 / 360);
  // The grass in the scene starts just above the monster's feet (in screen points).
  const groundY = area.y + regionH - monsterH * 0.07;

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${worn.length} / ${GOAL}`}
      scene={<Backyard width={area.fullWidth} height={area.fullHeight} groundY={groundY} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={!done && !waiting ? words[unlocked] : null}
            enabled={!done && !waiting}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={done ? 'All dressed up!' : 'Tap your new item!'}
          />
        )
      }>
      <View style={{ width: w, height: h }}>
        <View
          style={{
            position: 'absolute',
            left: (regionW - monsterW) / 2,
            top: regionH - monsterH,
            width: monsterW,
            height: monsterH,
          }}>
          <PlainMonster size={monsterH} worn={worn} items={items} />
        </View>
        <View
          style={[
            styles.tray,
            {
              width: trayW,
              left: landscape ? w - trayW : (w - trayW) / 2,
              top: landscape ? (h - trayH) / 2 : h - trayH,
            },
          ]}>
          {items.map((item, i) => {
            const isWorn = worn.includes(item.key);
            const open = i < unlocked && !isWorn;
            const locked = i >= unlocked;
            return (
              <TrayItem
                key={item.key}
                item={item}
                size={traySize}
                open={open}
                locked={locked}
                worn={isWorn}
                onPress={() => wear(item)}
              />
            );
          })}
        </View>
      </View>
    </GameStage>
  );
}

/** A sunny backyard: soft green sky glow and a grassy hill along the bottom of the screen. */
function Backyard({ width: W, height: H, groundY }: { width: number; height: number; groundY: number }) {
  const g = Math.min(groundY, H - 80);
  return (
    <>
      <LinearGradient
        colors={['#E0F7FF', '#ECFCCB', '#D9F99D']}
        locations={[0, 0.6, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Circle cx={W * 0.1} cy={H * 0.16} r={50} fill="#FDE047" />
        <Circle cx={W * 0.1} cy={H * 0.16} r={72} fill="#FDE047" opacity={0.25} />
        <G opacity={0.9} fill="#FFFFFF">
          <Ellipse cx={W * 0.32} cy={H * 0.12} rx={76} ry={24} />
          <Ellipse cx={W * 0.36} cy={H * 0.1} rx={48} ry={22} />
          <Ellipse cx={W * 0.6} cy={H * 0.2} rx={64} ry={20} />
        </G>
        <Path
          d={`M0 ${g} Q${W * 0.3} ${g - 60} ${W * 0.6} ${g - 10} T${W} ${g - 20} L${W} ${H} L0 ${H} Z`}
          fill="#86EFAC"
        />
        <Path
          d={`M0 ${g + 50} Q${W * 0.35} ${g + 20} ${W * 0.65} ${g + 46} T${W} ${g + 40} L${W} ${H} L0 ${H} Z`}
          fill="#4ADE80"
        />
      </Svg>
    </>
  );
}

function TrayItem({
  item,
  size,
  open,
  locked,
  worn,
  onPress,
}: {
  item: Item;
  size: number;
  open: boolean;
  locked: boolean;
  worn: boolean;
  onPress: () => void;
}) {
  const glow = useSharedValue(1);
  useEffect(() => {
    glow.value = open
      ? withRepeat(withSequence(withTiming(1.1, { duration: 400 }), withTiming(1, { duration: 400 })), -1)
      : withSpring(1);
  }, [open, glow]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: glow.value }] }));
  return (
    <Bouncy
      waitForFlip={false}
      disabled={!open}
      onPress={onPress}
      accessibilityLabel={locked ? 'Locked item' : item.name}>
      <Animated.View
        style={[styles.slot, { width: size, height: size, opacity: worn ? 0.35 : 1 }, open && styles.slotOpen, style]}>
        {locked ? (
          <Icon name="lock" size={size * 0.34} color="#94A3B8" strokeWidth={2.6} />
        ) : (
          <Svg width={size * 0.8} height={size * 0.8} viewBox={item.box}>
            {item.art}
          </Svg>
        )}
        {worn ? (
          <View style={styles.check}>
            <Icon name="check" size={18} color="#FFFFFF" strokeWidth={3.4} />
          </View>
        ) : null}
      </Animated.View>
    </Bouncy>
  );
}

function PlainMonster({ size, worn, items }: { size: number; worn: string[]; items: Item[] }) {
  const sway = useSharedValue(0);
  useEffect(() => {
    sway.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [sway]);
  const bob = useAnimatedStyle(() => ({
    transform: [{ translateY: -6 * sway.value }, { rotate: `${-2 + 4 * sway.value}deg` }],
  }));
  const w = size * (300 / 360);
  return (
    <Animated.View style={[{ width: w, height: size }, bob]}>
      <Svg width={w} height={size} viewBox="0 0 300 360" style={StyleSheet.absoluteFill}>
        <Ellipse cx={150} cy={348} rx={100} ry={10} fill="#000000" opacity={0.1} />
        <Path d="M60 220 C26 210 14 180 20 160" stroke="#F59E0B" strokeWidth={26} strokeLinecap="round" fill="none" />
        <Path
          d="M240 220 C274 210 286 180 280 160"
          stroke="#F59E0B"
          strokeWidth={26}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M150 60 C236 60 262 140 262 220 C262 300 212 342 150 342 C88 342 38 300 38 220 C38 140 64 60 150 60 Z"
          fill="#FBBF24"
        />
        <Ellipse cx={150} cy={250} rx={76} ry={70} fill="#FEF3C7" />
        <Path d="M96 72 L84 30 L118 62 Z M204 72 L216 30 L182 62 Z" fill="#F59E0B" />
        <Circle cx={118} cy={124} r={26} fill="#FFFFFF" />
        <Circle cx={182} cy={124} r={26} fill="#FFFFFF" />
        <Circle cx={122} cy={128} r={12} fill="#1F2433" />
        <Circle cx={186} cy={128} r={12} fill="#1F2433" />
        <Circle cx={126} cy={123} r={4} fill="#FFFFFF" />
        <Circle cx={190} cy={123} r={4} fill="#FFFFFF" />
        <Path d="M116 166 Q150 196 184 166" stroke="#1F2433" strokeWidth={8} strokeLinecap="round" fill="none" />
        <Circle cx={92} cy={160} r={11} fill="#FB7185" opacity={0.45} />
        <Circle cx={208} cy={160} r={11} fill="#FB7185" opacity={0.45} />
        <Ellipse cx={104} cy={340} rx={30} ry={12} fill="#F59E0B" />
        <Ellipse cx={196} cy={340} rx={30} ry={12} fill="#F59E0B" />
      </Svg>
      {items
        .filter((it) => worn.includes(it.key))
        .map((it) => (
          <FlyOn key={it.key} size={size} w={w}>
            {it.art}
          </FlyOn>
        ))}
    </Animated.View>
  );
}

function FlyOn({ size, w, children }: { size: number; w: number; children: ReactNode }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withSpring(1, { damping: 9, stiffness: 110 });
  }, [t]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, t.value * 2),
    transform: [
      { translateY: (1 - t.value) * -size * 0.5 },
      { scale: 1.6 - 0.6 * t.value },
      { rotate: `${(1 - t.value) * 40}deg` },
    ],
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <Svg width={w} height={size} viewBox="0 0 300 360">
        {children}
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tray: {
    position: 'absolute',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    padding: 14,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.88)',
    justifyContent: 'center',
    shadowColor: '#1A1F3A',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  slot: {
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
  },
  slotOpen: { backgroundColor: '#FEF9C3', borderColor: '#F59E0B' },
  check: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#22A55B',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
