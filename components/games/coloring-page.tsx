// Coloring Page: a line-art picture waits to be colored. Each paint pot is locked with a word — tap
// a pot and say its word to unlock that color. Then tap any part of the picture to paint it (with
// a sparkle!). Color every part to bring the picture to life and win the badge.

import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { Bouncy } from '@/components/app/glass';
import { Icon, T } from '@/components/app/ui';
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
import { pickWords } from '@/lib/game-words';

type Region = { id: string; d: string; cx: number; cy: number };
type Page = { name: string; regions: Region[]; details: string[] };

const circ = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;

const PAGES: Page[] = [
  {
    name: 'the house',
    regions: [
      { id: 'sky', d: rect(4, 4, 392, 292), cx: 230, cy: 40 },
      { id: 'sun', d: circ(334, 62, 32), cx: 334, cy: 62 },
      {
        id: 'cloud',
        d: 'M120 74 C104 74 102 56 116 52 C116 36 138 32 146 44 C154 30 178 34 178 52 C192 52 192 74 178 74 Z',
        cx: 148,
        cy: 60,
      },
      { id: 'grass', d: 'M4 228 C80 206 160 222 230 214 C300 206 350 220 396 214 L396 296 L4 296 Z', cx: 300, cy: 262 },
      { id: 'wall', d: rect(70, 150, 130, 100), cx: 100, cy: 225 },
      { id: 'roof', d: 'M56 152 L135 88 L214 152 Z', cx: 135, cy: 128 },
      { id: 'door', d: 'M118 250 L118 200 C118 186 152 186 152 200 L152 250 Z', cx: 135, cy: 222 },
      { id: 'window', d: rect(160, 168, 28, 26), cx: 174, cy: 181 },
      { id: 'trunk', d: rect(296, 170, 20, 66), cx: 306, cy: 210 },
      {
        id: 'leaves',
        d: 'M306 176 C266 176 260 138 282 128 C278 100 312 90 324 108 C348 102 358 136 342 150 C356 170 334 182 306 176 Z',
        cx: 308,
        cy: 140,
      },
      {
        id: 'flower',
        d: 'M232 236 C224 226 236 216 242 226 C244 214 260 216 256 228 C268 228 266 244 254 242 C256 254 240 256 240 244 C228 248 224 236 232 236 Z',
        cx: 244,
        cy: 236,
      },
    ],
    details: ['M174 168 L174 194 M160 181 L188 181', 'M244 246 L244 280', 'M146 222 L146 224'],
  },
  {
    name: 'Fin on the ice',
    regions: [
      { id: 'sky', d: rect(4, 4, 392, 292), cx: 60, cy: 50 },
      { id: 'sun', d: circ(66, 64, 30), cx: 66, cy: 64 },
      { id: 'mountain', d: 'M240 220 L310 96 L380 220 Z', cx: 330, cy: 180 },
      { id: 'snowcap', d: 'M290 132 L310 96 L330 132 L318 124 L310 136 L300 124 Z', cx: 310, cy: 118 },
      { id: 'ice', d: 'M4 220 L396 220 L396 296 L4 296 Z', cx: 330, cy: 262 },
      {
        id: 'body',
        d: 'M200 70 C244 70 256 120 256 168 C256 212 236 238 200 238 C164 238 144 212 144 168 C144 120 156 70 200 70 Z',
        cx: 236,
        cy: 120,
      },
      {
        id: 'belly',
        d: 'M200 120 C226 120 236 150 236 178 C236 210 222 228 200 228 C178 228 164 210 164 178 C164 150 174 120 200 120 Z',
        cx: 200,
        cy: 190,
      },
      { id: 'beak', d: 'M188 108 L212 108 L200 124 Z', cx: 200, cy: 112 },
      {
        id: 'scarf',
        d: 'M160 132 C180 142 220 142 240 132 L242 146 C222 158 178 158 158 146 Z M220 148 L236 146 L242 186 L226 188 Z',
        cx: 228,
        cy: 162,
      },
      { id: 'footL', d: 'M168 236 C168 226 196 226 196 236 C196 244 168 244 168 236 Z', cx: 182, cy: 236 },
      { id: 'footR', d: 'M204 236 C204 226 232 226 232 236 C232 244 204 244 204 236 Z', cx: 218, cy: 236 },
      {
        id: 'fish',
        d: 'M60 250 C72 236 96 236 106 248 L118 240 L116 252 L118 264 L106 256 C96 268 72 266 60 250 Z',
        cx: 86,
        cy: 250,
      },
    ],
    details: [circ(186, 94, 5), circ(214, 94, 5), circ(78, 248, 3)],
  },
];

const PAINTS = ['#E5484D', '#F97316', '#FACC15', '#22A55B', '#3B82F6', '#8B5CF6', '#EC4899', '#8B5A2B'];

export default function ColoringPage({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Unlock a paint pot by saying its word!');
  const [page, setPage] = useState<Page>(() => pick(PAGES));
  const [words, setWords] = useState(() => pickWords(PAINTS.length));
  const [unlocked, setUnlocked] = useState<boolean[]>(Array(PAINTS.length).fill(false));
  const [brush, setBrush] = useState<number | null>(null);
  const [asking, setAsking] = useState<number | null>(null);
  const [fills, setFills] = useState<Record<string, string>>({});
  const [spark, setSpark] = useState<{ x: number; y: number; color: string; k: number } | null>(null);
  const [won, setWon] = useState(false);

  const total = page.regions.length;
  const filled = Object.keys(fills).length;

  const reset = useCallback(() => {
    const p = pick(PAGES.filter((x) => x !== page));
    setPage(p);
    setWords(pickWords(PAINTS.length));
    setUnlocked(Array(PAINTS.length).fill(false));
    setBrush(null);
    setAsking(null);
    setFills({});
    setWon(false);
    fin.say('A fresh page! Unlock your paints.', 'wave');
  }, [fin, page]);

  const tapPot = (i: number) => {
    if (unlocked[i]) {
      setBrush(i);
      setAsking(null);
    } else setAsking(i);
  };

  const onResult = (said: boolean) => {
    if (asking === null) return;
    if (!said) return fin.retry();
    setUnlocked((u) => u.map((x, i) => x || i === asking));
    setBrush(asking);
    setAsking(null);
    fin.cheer('New color! Tap the picture to paint.');
  };

  const paint = (r: Region) => {
    if (won) return;
    if (brush === null) return fin.say('Unlock a color first — tap a paint pot!', 'encourage');
    const next = { ...fills, [r.id]: PAINTS[brush] };
    setFills(next);
    setSpark({ x: r.cx, y: r.cy, color: PAINTS[brush], k: Date.now() });
    if (Object.keys(next).length === total && !fills[r.id]) {
      fin.cheer(`What a beautiful picture of ${page.name}!`);
      setTimeout(() => setWon(true), 1500);
    }
  };

  const potRow = 112; // the paint pots under the canvas
  const gap = 20;
  const picW = Math.min(area.width, (area.height - potRow - gap) * (4 / 3));
  const picH = picW * 0.75;
  const k = picW / 400;
  // where the canvas sits on screen, so the easel in the scene lines up behind it
  const picTop = area.y + (area.height - (picH + gap + potRow)) / 2;
  const picLeft = area.x + (area.width - picW) / 2;

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${filled} / ${total}`}
      scene={
        <StudioScene w={area.fullWidth} h={area.fullHeight} canvas={{ x: picLeft, y: picTop, w: picW, h: picH }} />
      }
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={asking !== null ? words[asking] : null}
            enabled={!won}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={brush !== null ? 'Tap the picture to paint!' : 'Tap a paint pot!'}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'center', gap }}>
        <View style={[styles.paper, { width: picW, height: picH }]}>
          <Svg width={picW} height={picH} viewBox="0 0 400 300">
            {page.regions.map((r) => (
              <Path
                key={r.id}
                d={r.d}
                fill={fills[r.id] ?? '#FFFFFF'}
                stroke="#1F2433"
                strokeWidth={3}
                strokeLinejoin="round"
                onPress={() => paint(r)}
              />
            ))}
            <G stroke="#1F2433" strokeWidth={3} fill="none" strokeLinecap="round">
              {page.details.map((d) => (
                <Path key={d} d={d} fill={d.includes('a') ? '#1F2433' : 'none'} />
              ))}
            </G>
          </Svg>
          {spark ? <Sparkle key={spark.k} x={spark.x * k} y={spark.y * k} color={spark.color} /> : null}
        </View>

        <View style={[styles.pots, { minHeight: potRow }]}>
          {PAINTS.map((c, i) => {
            const open = unlocked[i];
            const on = brush === i || asking === i;
            return (
              <Bouncy
                key={c}
                waitForFlip={false}
                disabled={voice.listening}
                onPress={() => tapPot(i)}
                accessibilityLabel={open ? 'Paint' : `Unlock with ${words[i]}`}>
                <View style={[styles.pot, on && { borderColor: '#E8724A', borderWidth: 4 }]}>
                  <View style={[styles.potColor, { backgroundColor: open ? c : '#E2E8F0' }]}>
                    {open ? (
                      brush === i ? (
                        <Animated.View entering={ZoomIn}>
                          <Icon name="brush" size={30} color="#FFFFFF" strokeWidth={2.6} />
                        </Animated.View>
                      ) : null
                    ) : (
                      <Icon name="lock" size={26} color="#94A3B8" strokeWidth={2.6} />
                    )}
                  </View>
                  {!open ? (
                    <T size={20} weight="title" color="#475569">
                      {words[i]}
                    </T>
                  ) : null}
                </View>
              </Bouncy>
            );
          })}
        </View>
      </View>
    </GameStage>
  );
}

/**
 * The art studio filling the whole screen: a warm wall, a wooden floor and an easel whose legs and
 * ledge stand behind the canvas (`canvas` is the canvas rect in screen points).
 */
function StudioScene({
  w,
  h,
  canvas,
}: {
  w: number;
  h: number;
  canvas: { x: number; y: number; w: number; h: number };
}) {
  const floor = Math.max(canvas.y + canvas.h * 0.7, h * 0.78);
  const wood = '#B7793F';
  const cx = canvas.x + canvas.w / 2;
  const top = canvas.y - 36;
  const ledge = canvas.y + canvas.h + 2;
  return (
    <>
      <LinearGradient colors={['#FFF7ED', '#FFEDD5']} style={StyleSheet.absoluteFill} />
      <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
        {/* wallpaper dots */}
        {Array.from({ length: Math.ceil(w / 90) * Math.ceil(floor / 90) }, (_, i) => {
          const cols = Math.ceil(w / 90);
          const row = Math.floor(i / cols);
          return (
            <Circle
              key={i}
              cx={(i % cols) * 90 + (row % 2 ? 45 : 0) + 20}
              cy={row * 90 + 30}
              r={5}
              fill="#FDBA74"
              opacity={0.3}
            />
          );
        })}
        <Rect x={0} y={floor} width={w} height={h - floor} fill="#E3B27A" />
        {Array.from({ length: 4 }, (_, i) => (
          <Path
            key={i}
            d={`M0 ${floor + ((h - floor) * (i + 1)) / 5} H${w}`}
            stroke="#C98E52"
            strokeWidth={3}
            opacity={0.5}
          />
        ))}
        <Rect x={0} y={floor - 10} width={w} height={14} fill="#FFFFFF" opacity={0.7} />
        {/* easel: back leg, two front legs, the top post and the ledge the canvas rests on */}
        <Path d={`M${cx} ${top} L${cx} ${floor + (h - floor) * 0.3}`} stroke="#9A5B26" strokeWidth={16} />
        <Path
          d={`M${cx - 30} ${top} L${canvas.x + canvas.w * 0.12} ${h - 12}`}
          stroke={wood}
          strokeWidth={22}
          strokeLinecap="round"
        />
        <Path
          d={`M${cx + 30} ${top} L${canvas.x + canvas.w * 0.88} ${h - 12}`}
          stroke={wood}
          strokeWidth={22}
          strokeLinecap="round"
        />
        <Rect x={cx - 34} y={top - 14} width={68} height={30} rx={10} fill={wood} />
        <Rect x={canvas.x - 24} y={ledge} width={canvas.w + 48} height={20} rx={8} fill="#9A5B26" />
        {/* paint drips on the floor */}
        <Circle cx={w * 0.08} cy={h - (h - floor) * 0.35} r={26} fill="#3B82F6" opacity={0.45} />
        <Circle cx={w * 0.13} cy={h - (h - floor) * 0.2} r={12} fill="#EC4899" opacity={0.45} />
        <Circle cx={w * 0.9} cy={h - (h - floor) * 0.5} r={20} fill="#FACC15" opacity={0.5} />
      </Svg>
    </>
  );
}

function Sparkle({ x, y, color }: { x: number; y: number; color: string }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withSequence(
      withTiming(1, { duration: 650, easing: Easing.out(Easing.quad) }),
      withTiming(1.2, { duration: 150 })
    );
  }, [t]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x, top: y }}>
      {Array.from({ length: 10 }, (_, i) => (
        <Ray key={i} angle={(Math.PI * 2 * i) / 10} t={t} color={i % 2 ? '#FDE047' : color} />
      ))}
    </View>
  );
}

function Ray({ angle, t, color }: { angle: number; t: SharedValue<number>; color: string }) {
  const style = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - t.value),
    transform: [
      { translateX: Math.cos(angle) * 54 * t.value - 7 },
      { translateY: Math.sin(angle) * 54 * t.value - 7 },
      { rotate: `${t.value * 180}deg` },
      { scale: 1.2 - 0.6 * t.value },
    ],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', width: 14, height: 14 }, style]}>
      <Svg width={14} height={14} viewBox="0 0 20 20">
        <Path d="M10 0 Q12 8 20 10 Q12 12 10 20 Q8 12 0 10 Q8 8 10 0 Z" fill={color} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  paper: {
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    shadowColor: '#9A3412',
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  pots: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center', alignItems: 'center' },
  pot: {
    minWidth: 96,
    minHeight: 96,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: 'rgba(154,52,18,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  potColor: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(0,0,0,0.1)',
  },
});
