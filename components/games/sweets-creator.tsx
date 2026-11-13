// Sweets Creator: an empty sundae bowl on a candy-striped counter. Each word you say earns the next
// topping — three scoops, sauce, whipped cream, sprinkles and a cherry — which drops on with a
// squish. Finish the 7-topping sundae to win the badge.

import { ReactNode, useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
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
import { pickWords, shuffle } from '@/lib/game-words';

const FLAVORS = [
  { name: 'strawberry', fill: '#FB7185', shade: '#E11D48' },
  { name: 'vanilla', fill: '#FEF3C7', shade: '#FCD34D' },
  { name: 'chocolate', fill: '#92400E', shade: '#78350F' },
  { name: 'mint', fill: '#86EFAC', shade: '#22C55E' },
  { name: 'blueberry', fill: '#A5B4FC', shade: '#6366F1' },
];
const SPRINKLES = ['#EF4444', '#3B82F6', '#FACC15', '#22C55E', '#EC4899', '#FFFFFF'];

type Topping = { name: string; art: ReactNode };

function scoop(cx: number, cy: number, f: (typeof FLAVORS)[number]): ReactNode {
  return (
    <G>
      <Circle cx={cx} cy={cy} r={62} fill={f.fill} />
      <Path
        d={`M${cx - 62} ${cy + 6} q12 22 26 6 q14 18 28 2 q14 18 30 0 q14 18 28 4 q12 10 12 -12 L${cx + 62} ${cy + 30} L${cx - 62} ${cy + 30} Z`}
        fill={f.shade}
        opacity={0.6}
      />
      <Ellipse cx={cx - 22} cy={cy - 26} rx={16} ry={10} fill="#FFFFFF" opacity={0.45} />
    </G>
  );
}

function makeToppings(): Topping[] {
  const [a, b, c] = shuffle(FLAVORS);
  const sauce = pick(['#7C2D12', '#DC2626', '#F59E0B']);
  return [
    { name: `a ${a.name} scoop`, art: scoop(140, 268, a) },
    { name: `a ${b.name} scoop`, art: scoop(260, 268, b) },
    { name: `a ${c.name} scoop`, art: scoop(200, 196, c) },
    {
      name: 'yummy sauce',
      art: (
        <Path
          d="M140 150 C170 128 230 128 260 150 C266 168 256 176 250 186 C246 206 238 210 236 190 C232 178 222 178 216 196 C212 216 202 216 200 196 C196 180 186 180 182 200 C178 222 166 222 166 200 C164 180 152 178 146 184 C134 188 132 166 140 150 Z"
          fill={sauce}
        />
      ),
    },
    {
      name: 'whipped cream',
      art: (
        <G>
          <Path d="M150 136 C150 100 176 86 200 86 C224 86 250 100 250 136 Z" fill="#FFFFFF" />
          <Path d="M166 104 C170 80 190 66 200 50 C210 66 230 80 234 104 Z" fill="#FFFFFF" />
          <Path d="M182 80 C190 64 198 54 200 36 C206 54 214 66 218 80 Z" fill="#F8FAFC" />
          <Path
            d="M160 132 C180 120 220 120 240 132"
            stroke="#E2E8F0"
            strokeWidth={5}
            fill="none"
            strokeLinecap="round"
          />
        </G>
      ),
    },
    {
      name: 'rainbow sprinkles',
      art: (
        <G>
          {Array.from({ length: 22 }, (_, i) => {
            const x = 120 + ((i * 53) % 170);
            const y = 110 + ((i * 37) % 190);
            return (
              <Rect
                key={i}
                x={x}
                y={y}
                width={14}
                height={5}
                rx={2.5}
                fill={SPRINKLES[i % SPRINKLES.length]}
                transform={`rotate(${(i * 47) % 180} ${x + 7} ${y + 2})`}
              />
            );
          })}
        </G>
      ),
    },
    {
      name: 'a cherry on top',
      art: (
        <G>
          <Path d="M204 36 C210 14 226 4 240 0" stroke="#15803D" strokeWidth={5} fill="none" strokeLinecap="round" />
          <Path d="M226 6 C236 0 248 4 250 12 C240 16 230 14 226 6 Z" fill="#22C55E" />
          <Circle cx={200} cy={44} r={22} fill="#DC2626" />
          <Ellipse cx={192} cy={36} rx={7} ry={5} fill="#FFFFFF" opacity={0.6} />
        </G>
      ),
    },
  ];
}

const plop = new Keyframe({
  0: { transform: [{ translateY: -460 }, { scaleX: 1 }, { scaleY: 1 }] },
  65: { transform: [{ translateY: 10 }, { scaleX: 1.12 }, { scaleY: 0.86 }], easing: Easing.in(Easing.quad) },
  82: { transform: [{ translateY: -10 }, { scaleX: 0.96 }, { scaleY: 1.05 }] },
  100: { transform: [{ translateY: 0 }, { scaleX: 1 }, { scaleY: 1 }] },
}).duration(700);

export default function SweetsCreator({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood("Let's build a giant sundae! Say the word.");
  const [toppings, setToppings] = useState<Topping[]>(makeToppings);
  const [words, setWords] = useState(() => pickWords(7));
  const [added, setAdded] = useState(0);
  const [round, setRound] = useState(0);
  const [won, setWon] = useState(false);
  const total = toppings.length;

  const reset = useCallback(() => {
    setToppings(makeToppings());
    setWords(pickWords(7));
    setAdded(0);
    setRound((r) => r + 1);
    setWon(false);
    fin.say('A new bowl — what flavors this time?', 'wave');
  }, [fin]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const n = added + 1;
    setAdded(n);
    if (n >= total) {
      fin.cheer('The best sundae ever!');
      setTimeout(() => setWon(true), 1400);
    } else fin.cheer(`Yum! Next: ${toppings[n].name}.`);
  };

  // The sundae (viewBox 400×480) stands at the bottom of the play rect, as big as it fits.
  const h = Math.min(area.height - 10, (area.width - 20) * (480 / 400), 1000);
  const w = h * (400 / 480);
  const sundaeTop = area.height - h;
  // The counter top sits right under the bowl's foot (viewBox y 404), in screen points.
  const counterY = area.y + sundaeTop + h * (404 / 480);

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${added} / ${total}`}
      scene={<Parlor width={area.fullWidth} height={area.fullHeight} counterY={counterY} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={added < total ? words[added] : null}
            enabled={added < total}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint="Sundae complete!"
          />
        )
      }>
      <View style={{ width: area.width, height: area.height }}>
        {added < total ? (
          <View style={styles.next}>
            <T size={22} weight="heavy" color="#BE185D">
              NEXT: {toppings[added].name.toUpperCase()}
            </T>
          </View>
        ) : null}
        <View style={{ position: 'absolute', left: (area.width - w) / 2, top: sundaeTop, width: w, height: h }}>
          {/* toppings land inside the bowl's space */}
          {toppings.slice(0, added).map((tp, i) => (
            <Animated.View key={`${round}-${i}`} entering={plop} style={StyleSheet.absoluteFill}>
              <Svg width={w} height={h} viewBox="0 0 400 480">
                {tp.art}
              </Svg>
            </Animated.View>
          ))}
          {/* bowl in front */}
          <Svg width={w} height={h} viewBox="0 0 400 480" style={StyleSheet.absoluteFill} pointerEvents="none">
            <Path d="M60 290 L340 290 C336 360 286 392 200 392 C114 392 64 360 60 290 Z" fill="#C4B5FD" />
            <Path d="M60 290 L340 290 C338 304 334 316 328 326 L72 326 C66 316 62 304 60 290 Z" fill="#A78BFA" />
            <Path d="M290 300 C300 340 280 370 250 384 C300 370 330 340 334 300 Z" fill="#8B5CF6" opacity={0.6} />
            {[110, 160, 210, 260, 300].map((x, i) => (
              <Path
                key={x}
                d={`M${x} 346 l6 12 13 2 -10 9 3 13 -12 -7 -12 7 3 -13 -10 -9 13 -2Z`}
                fill={i % 2 ? '#FDE68A' : '#FFFFFF'}
                opacity={0.9}
              />
            ))}
            <Rect x={180} y={390} width={40} height={20} fill="#A78BFA" />
            <Ellipse cx={200} cy={414} rx={70} ry={12} fill="#8B5CF6" />
            <Path
              d="M86 296 C96 318 110 330 126 338"
              stroke="#FFFFFF"
              strokeWidth={8}
              strokeLinecap="round"
              fill="none"
              opacity={0.6}
            />
          </Svg>
        </View>
      </View>
    </GameStage>
  );
}

/** The ice-cream parlor: candy-striped wall, with a pink counter along the bottom of the screen. */
function Parlor({ width: W, height: H, counterY }: { width: number; height: number; counterY: number }) {
  const c = Math.min(counterY, H - 60);
  return (
    <>
      <LinearGradient colors={['#FFE4F1', '#FFF7ED']} style={StyleSheet.absoluteFill} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        {Array.from({ length: Math.ceil(W / 64) + 1 }, (_, i) => (
          <Rect key={i} x={i * 64} y={0} width={32} height={c} fill="#FBCFE8" opacity={0.45} />
        ))}
        <Rect x={0} y={c} width={W} height={H - c} fill="#F472B6" />
        <Rect x={0} y={c - 8} width={W} height={16} fill="#FDF2F8" />
        {Array.from({ length: Math.ceil(W / 80) }, (_, i) => (
          <Circle key={i} cx={i * 80 + 40} cy={c + 34} r={7} fill="#FDF2F8" opacity={0.5} />
        ))}
      </Svg>
    </>
  );
}

const styles = StyleSheet.create({
  next: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 10,
    zIndex: 2,
    shadowColor: '#BE185D',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
});
