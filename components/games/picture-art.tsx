// SVG art for the picture games (Find the Penguin, Hidden Pictures, Picture Maker): little
// characters, decoys, stickers and full-color reveal pictures. All drawn in a 100×100 box (the big
// pictures in 400×300) so they scale cleanly. No emoji — everything is vector.

import { ReactNode } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

/* ------------------------------------------------------------------ */
/* Small pictures (100×100)                                             */
/* ------------------------------------------------------------------ */

export type SmallPic =
  | 'penguin'
  | 'fish'
  | 'starfish'
  | 'mitten'
  | 'ball'
  | 'snowman'
  | 'crab'
  | 'boot'
  | 'seal'
  | 'tree'
  | 'sun'
  | 'flower'
  | 'kite'
  | 'house'
  | 'boat'
  | 'cloud'
  | 'rainbow'
  | 'balloon'
  | 'whale'
  | 'heart'
  | 'star';

const PICS: Record<SmallPic, ReactNode> = {
  penguin: (
    <G>
      <Ellipse cx={50} cy={92} rx={26} ry={5} fill="#000" opacity={0.12} />
      <Path d="M50 10 C72 10 80 32 80 56 C80 80 68 92 50 92 C32 92 20 80 20 56 C20 32 28 10 50 10 Z" fill="#2F3B63" />
      <Path d="M50 30 C64 30 70 46 70 62 C70 80 62 88 50 88 C38 88 30 80 30 62 C30 46 36 30 50 30 Z" fill="#FFFFFF" />
      <Path d="M22 50 C10 58 10 70 16 74 C20 70 24 62 26 56 Z" fill="#2F3B63" />
      <Path d="M78 50 C90 58 90 70 84 74 C80 70 76 62 74 56 Z" fill="#2F3B63" />
      <Circle cx={41} cy={34} r={5} fill="#1F2433" />
      <Circle cx={59} cy={34} r={5} fill="#1F2433" />
      <Circle cx={39.5} cy={32.5} r={1.8} fill="#FFF" />
      <Circle cx={57.5} cy={32.5} r={1.8} fill="#FFF" />
      <Path d="M44 42 L56 42 L50 50 Z" fill="#FF9F1C" />
      <Ellipse cx={34} cy={45} rx={5} ry={3} fill="#FFB3BE" />
      <Ellipse cx={66} cy={45} rx={5} ry={3} fill="#FFB3BE" />
      <Ellipse cx={40} cy={92} rx={9} ry={4} fill="#FF9F1C" />
      <Ellipse cx={60} cy={92} rx={9} ry={4} fill="#FF9F1C" />
    </G>
  ),
  fish: (
    <G>
      <Path d="M10 50 C24 26 62 24 78 46 L94 32 L92 50 L94 68 L78 54 C62 76 24 74 10 50 Z" fill="#F97316" />
      <Path d="M40 32 C48 28 58 28 64 32 L58 40 C52 37 46 37 40 40 Z" fill="#FDBA74" />
      <Circle cx={28} cy={46} r={6} fill="#FFF" />
      <Circle cx={29} cy={46} r={3.4} fill="#1F2433" />
      <Path d="M44 56 Q52 62 60 56" stroke="#C2410C" strokeWidth={3} fill="none" strokeLinecap="round" />
    </G>
  ),
  starfish: (
    <G>
      <Path d="M50 8 L61 38 L93 40 L68 60 L77 92 L50 74 L23 92 L32 60 L7 40 L39 38 Z" fill="#F472B6" />
      <Circle cx={43} cy={46} r={4} fill="#1F2433" />
      <Circle cx={57} cy={46} r={4} fill="#1F2433" />
      <Path d="M44 56 Q50 62 56 56" stroke="#1F2433" strokeWidth={3} fill="none" strokeLinecap="round" />
      {[
        [50, 22],
        [72, 44],
        [64, 76],
        [36, 76],
        [28, 44],
      ].map(([x, y]) => (
        <Circle key={`${x}${y}`} cx={x} cy={y} r={2.5} fill="#FBCFE8" />
      ))}
    </G>
  ),
  mitten: (
    <G>
      <Path d="M30 86 L30 40 C30 22 42 14 54 14 C66 14 74 24 74 38 L74 86 Z" fill="#E5484D" />
      <Path d="M30 52 C18 50 12 40 16 32 C20 26 28 30 30 38 Z" fill="#E5484D" />
      <Rect x={26} y={76} width={52} height={16} rx={6} fill="#FFFFFF" />
      {[38, 50, 62].map((x) => (
        <Circle key={x} cx={x} cy={50} r={4} fill="#FFFFFF" opacity={0.8} />
      ))}
    </G>
  ),
  ball: (
    <G>
      <Circle cx={50} cy={50} r={40} fill="#FFFFFF" />
      <Path d="M50 10 A40 40 0 0 1 90 50 L50 50 Z" fill="#E5484D" />
      <Path d="M50 90 A40 40 0 0 1 10 50 L50 50 Z" fill="#3B82F6" />
      <Path d="M10 50 A40 40 0 0 1 50 10 L50 50 Z" fill="#FACC15" />
      <Circle cx={50} cy={50} r={10} fill="#FFFFFF" />
      <Circle cx={36} cy={30} r={6} fill="#FFFFFF" opacity={0.6} />
    </G>
  ),
  snowman: (
    <G>
      <Circle cx={50} cy={72} r={24} fill="#FFFFFF" stroke="#BFD6EE" strokeWidth={3} />
      <Circle cx={50} cy={34} r={18} fill="#FFFFFF" stroke="#BFD6EE" strokeWidth={3} />
      <Circle cx={44} cy={30} r={3} fill="#1F2433" />
      <Circle cx={56} cy={30} r={3} fill="#1F2433" />
      <Path d="M49 36 L66 40 L49 41 Z" fill="#F97316" />
      <Rect x={36} y={10} width={28} height={8} rx={3} fill="#1F2433" />
      <Rect x={41} y={0} width={18} height={14} rx={3} fill="#1F2433" />
      <Path d="M34 50 C44 56 56 56 66 50 L66 56 C56 62 44 62 34 56 Z" fill="#E5484D" />
      {[64, 74, 84].map((y) => (
        <Circle key={y} cx={50} cy={y} r={3} fill="#1F2433" />
      ))}
    </G>
  ),
  crab: (
    <G>
      <Ellipse cx={50} cy={60} rx={32} ry={22} fill="#EF4444" />
      <Path d="M18 50 C6 44 6 28 16 24 C14 32 22 34 24 30 C26 38 24 46 18 50 Z" fill="#EF4444" />
      <Path d="M82 50 C94 44 94 28 84 24 C86 32 78 34 76 30 C74 38 76 46 82 50 Z" fill="#EF4444" />
      <Path d="M40 40 L38 26" stroke="#EF4444" strokeWidth={4} strokeLinecap="round" />
      <Path d="M60 40 L62 26" stroke="#EF4444" strokeWidth={4} strokeLinecap="round" />
      <Circle cx={38} cy={24} r={6} fill="#FFF" />
      <Circle cx={62} cy={24} r={6} fill="#FFF" />
      <Circle cx={38} cy={25} r={3} fill="#1F2433" />
      <Circle cx={62} cy={25} r={3} fill="#1F2433" />
      <Path d="M42 64 Q50 70 58 64" stroke="#7F1D1D" strokeWidth={3} fill="none" strokeLinecap="round" />
      {[24, 34, 66, 76].map((x) => (
        <Path
          key={x}
          d={`M${x} 76 L${x + (x < 50 ? -8 : 8)} 88`}
          stroke="#EF4444"
          strokeWidth={4}
          strokeLinecap="round"
        />
      ))}
    </G>
  ),
  boot: (
    <G>
      <Path d="M30 12 L58 12 L58 60 L86 64 C92 66 92 82 86 84 L30 84 Z" fill="#8B5CF6" />
      <Rect x={26} y={8} width={36} height={12} rx={5} fill="#C4B5FD" />
      <Rect x={28} y={80} width={62} height={10} rx={4} fill="#4C1D95" />
      {[30, 42].map((y) => (
        <Path key={y} d={`M36 ${y} L52 ${y + 4}`} stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
      ))}
    </G>
  ),
  seal: (
    <G>
      <Path d="M14 80 C14 50 30 26 54 24 C76 22 88 40 86 58 C84 76 70 84 50 84 Z" fill="#8A94A6" />
      <Path d="M70 76 C82 80 92 76 96 70 C88 70 80 68 74 64 Z" fill="#6B7280" />
      <Circle cx={56} cy={42} r={5} fill="#1F2433" />
      <Circle cx={72} cy={42} r={5} fill="#1F2433" />
      <Circle cx={55} cy={40.5} r={1.8} fill="#FFF" />
      <Circle cx={71} cy={40.5} r={1.8} fill="#FFF" />
      <Ellipse cx={64} cy={52} rx={6} ry={4} fill="#1F2433" />
      <Path d="M58 56 L44 54 M58 58 L44 60 M70 56 L84 54 M70 58 L84 60" stroke="#4B5563" strokeWidth={1.5} />
    </G>
  ),
  tree: (
    <G>
      <Rect x={44} y={66} width={12} height={26} rx={3} fill="#92400E" />
      <Polygon points="50,6 82,48 18,48" fill="#16A34A" />
      <Polygon points="50,24 88,72 12,72" fill="#22A55B" />
      {[
        [40, 40, '#FACC15'],
        [60, 58, '#E5484D'],
        [36, 62, '#3B82F6'],
        [56, 34, '#EC4899'],
      ].map(([x, y, c]) => (
        <Circle key={`${x}${y}`} cx={x as number} cy={y as number} r={4} fill={c as string} />
      ))}
    </G>
  ),
  sun: (
    <G>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 12;
        return (
          <Path
            key={i}
            d={`M${50 + 30 * Math.cos(a)} ${50 + 30 * Math.sin(a)} L${50 + 44 * Math.cos(a)} ${50 + 44 * Math.sin(a)}`}
            stroke="#F59E0B"
            strokeWidth={6}
            strokeLinecap="round"
          />
        );
      })}
      <Circle cx={50} cy={50} r={26} fill="#FACC15" />
      <Circle cx={42} cy={46} r={3.5} fill="#7C2D12" />
      <Circle cx={58} cy={46} r={3.5} fill="#7C2D12" />
      <Path d="M40 56 Q50 66 60 56" stroke="#7C2D12" strokeWidth={3} fill="none" strokeLinecap="round" />
    </G>
  ),
  flower: (
    <G>
      <Path d="M50 56 L50 94" stroke="#16A34A" strokeWidth={6} strokeLinecap="round" />
      <Path d="M50 80 C60 70 72 72 74 78 C64 84 56 84 50 80 Z" fill="#22A55B" />
      {Array.from({ length: 6 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 6;
        return <Circle key={i} cx={50 + 16 * Math.cos(a)} cy={36 + 16 * Math.sin(a)} r={12} fill="#EC4899" />;
      })}
      <Circle cx={50} cy={36} r={11} fill="#FACC15" />
    </G>
  ),
  kite: (
    <G>
      <Polygon points="50,6 80,40 50,80 20,40" fill="#3B82F6" />
      <Polygon points="50,6 80,40 50,40" fill="#E5484D" />
      <Polygon points="50,40 20,40 50,80" fill="#FACC15" />
      <Path d="M50 80 C44 86 56 90 50 96" stroke="#475569" strokeWidth={2} fill="none" />
      <Path d="M46 88 L54 86 M46 94 L54 92" stroke="#EC4899" strokeWidth={4} strokeLinecap="round" />
    </G>
  ),
  house: (
    <G>
      <Rect x={20} y={44} width={60} height={46} rx={4} fill="#FDE68A" />
      <Polygon points="12,48 50,12 88,48" fill="#E5484D" />
      <Rect x={42} y={62} width={16} height={28} rx={3} fill="#92400E" />
      <Rect x={26} y={54} width={12} height={12} rx={2} fill="#7DD3FC" />
      <Rect x={62} y={54} width={12} height={12} rx={2} fill="#7DD3FC" />
    </G>
  ),
  boat: (
    <G>
      <Path d="M10 64 L90 64 L76 86 L24 86 Z" fill="#E5484D" />
      <Rect x={48} y={14} width={4} height={50} fill="#92400E" />
      <Polygon points="52,16 84,56 52,56" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={2} />
      <Polygon points="48,24 22,56 48,56" fill="#FACC15" />
      <Path d="M6 90 Q18 84 30 90 T54 90 T78 90 T98 90" stroke="#38BDF8" strokeWidth={4} fill="none" />
    </G>
  ),
  cloud: (
    <G>
      <Path
        d="M24 70 C10 70 8 52 22 48 C22 32 42 26 50 38 C58 24 82 30 80 48 C94 50 92 70 78 70 Z"
        fill="#FFFFFF"
        stroke="#BAE6FD"
        strokeWidth={3}
      />
      <Circle cx={42} cy={56} r={3} fill="#1F2433" />
      <Circle cx={60} cy={56} r={3} fill="#1F2433" />
      <Path d="M46 62 Q51 66 56 62" stroke="#1F2433" strokeWidth={2.5} fill="none" strokeLinecap="round" />
    </G>
  ),
  rainbow: (
    <G>
      {['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#8B5CF6'].map((c, i) => (
        <Path
          key={c}
          d={`M${8 + i * 6} 80 A${42 - i * 6} ${42 - i * 6} 0 0 1 ${92 - i * 6} 80`}
          stroke={c}
          strokeWidth={6}
          fill="none"
        />
      ))}
      <Ellipse cx={14} cy={82} rx={12} ry={7} fill="#FFFFFF" />
      <Ellipse cx={86} cy={82} rx={12} ry={7} fill="#FFFFFF" />
    </G>
  ),
  balloon: (
    <G>
      <Path d="M50 70 C30 70 20 52 20 38 A30 30 0 0 1 80 38 C80 52 70 70 50 70 Z" fill="#EC4899" />
      <Path d="M46 70 L54 70 L50 76 Z" fill="#BE185D" />
      <Path d="M50 76 C44 84 56 88 50 96" stroke="#475569" strokeWidth={2} fill="none" />
      <Ellipse cx={38} cy={30} rx={6} ry={10} fill="#FFFFFF" opacity={0.5} />
    </G>
  ),
  whale: (
    <G>
      <Path
        d="M8 58 C8 36 30 26 52 26 C74 26 84 40 86 52 L96 40 L94 60 L84 66 C78 80 62 86 46 86 C24 86 8 76 8 58 Z"
        fill="#3B82F6"
      />
      <Path d="M14 66 C24 80 56 82 76 70 C66 84 50 86 40 86 C28 86 18 80 14 66 Z" fill="#BFDBFE" />
      <Circle cx={30} cy={50} r={4} fill="#1F2433" />
      <Path
        d="M44 14 C44 6 52 6 52 14 M52 14 C52 4 60 4 60 12"
        stroke="#7DD3FC"
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
    </G>
  ),
  heart: (
    <G>
      <Path d="M50 88 C20 66 8 48 14 32 C20 16 42 14 50 30 C58 14 80 16 86 32 C92 48 80 66 50 88 Z" fill="#E5484D" />
      <Ellipse cx={32} cy={34} rx={6} ry={9} fill="#FFFFFF" opacity={0.45} />
    </G>
  ),
  star: (
    <G>
      <Path
        d="M50 6 L62 36 L94 38 L69 58 L78 90 L50 72 L22 90 L31 58 L6 38 L38 36 Z"
        fill="#FACC15"
        stroke="#F59E0B"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Circle cx={43} cy={46} r={3.5} fill="#7C2D12" />
      <Circle cx={57} cy={46} r={3.5} fill="#7C2D12" />
      <Path d="M44 56 Q50 62 56 56" stroke="#7C2D12" strokeWidth={3} fill="none" strokeLinecap="round" />
    </G>
  ),
};

export function Pic({ name, size }: { name: SmallPic; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {PICS[name]}
    </Svg>
  );
}

/* ------------------------------------------------------------------ */
/* Big reveal pictures (400×300)                                        */
/* ------------------------------------------------------------------ */

export type BigPic = { key: string; name: string; answers: string[]; draw: ReactNode };

export const BIG_PICTURES: BigPic[] = [
  {
    key: 'whale',
    name: 'whale',
    answers: ['whale', 'rocket', 'castle'],
    draw: (
      <G>
        <Defs>
          <LinearGradient id="bp-sea" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#7DD3FC" />
            <Stop offset="1" stopColor="#0369A1" />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={400} height={300} fill="url(#bp-sea)" />
        <Circle cx={340} cy={50} r={28} fill="#FDE047" />
        <Path
          d="M40 190 C40 130 110 100 190 100 C270 100 310 140 316 176 L362 130 L356 196 L320 214 C300 250 250 268 190 268 C110 268 40 240 40 190 Z"
          fill="#2563EB"
        />
        <Path d="M60 210 C90 254 210 262 290 222 C254 260 210 268 180 268 C120 268 76 246 60 210 Z" fill="#BFDBFE" />
        <Circle cx={120} cy={170} r={10} fill="#1F2433" />
        <Circle cx={117} cy={166} r={3.5} fill="#FFFFFF" />
        <Path
          d="M150 70 C150 40 176 40 176 70 M176 70 C176 30 204 30 204 64"
          stroke="#E0F2FE"
          strokeWidth={9}
          fill="none"
          strokeLinecap="round"
        />
        <Path d="M0 280 Q50 264 100 280 T200 280 T300 280 T400 280 L400 300 L0 300 Z" fill="#0EA5E9" />
      </G>
    ),
  },
  {
    key: 'rocket',
    name: 'rocket',
    answers: ['rocket', 'tree', 'boat'],
    draw: (
      <G>
        <Rect x={0} y={0} width={400} height={300} fill="#1E1B4B" />
        {[
          [40, 40],
          [90, 120],
          [330, 60],
          [360, 200],
          [60, 240],
          [280, 30],
          [180, 20],
        ].map(([x, y]) => (
          <Circle key={`${x}${y}`} cx={x} cy={y} r={3} fill="#FDE68A" />
        ))}
        <Circle cx={320} cy={230} r={44} fill="#F97316" />
        <Path d="M296 214 C306 206 322 210 326 220" stroke="#C2410C" strokeWidth={6} fill="none" />
        <Path d="M200 30 C236 60 248 120 236 200 L164 200 C152 120 164 60 200 30 Z" fill="#F1F5F9" />
        <Path d="M164 200 L134 236 L134 180 L160 160 Z" fill="#E5484D" />
        <Path d="M236 200 L266 236 L266 180 L240 160 Z" fill="#E5484D" />
        <Circle cx={200} cy={110} r={22} fill="#38BDF8" stroke="#475569" strokeWidth={6} />
        <Path d="M176 200 L224 200 L214 240 L200 280 L186 240 Z" fill="#FACC15" />
        <Path d="M188 200 L212 200 L206 230 L200 252 L194 230 Z" fill="#F97316" />
      </G>
    ),
  },
  {
    key: 'castle',
    name: 'castle',
    answers: ['castle', 'whale', 'cake'],
    draw: (
      <G>
        <Rect x={0} y={0} width={400} height={300} fill="#BAE6FD" />
        <Rect x={0} y={240} width={400} height={60} fill="#4ADE80" />
        <Rect x={90} y={120} width={220} height={130} fill="#C4B5FD" />
        <Rect x={60} y={80} width={60} height={170} fill="#A78BFA" />
        <Rect x={280} y={80} width={60} height={170} fill="#A78BFA" />
        <Polygon points="60,80 90,30 120,80" fill="#EC4899" />
        <Polygon points="280,80 310,30 340,80" fill="#EC4899" />
        <Polygon points="160,120 200,60 240,120" fill="#F472B6" />
        <Path d="M176 250 L176 200 C176 176 224 176 224 200 L224 250 Z" fill="#6D28D9" />
        {[80, 300].map((x) => (
          <Rect key={x} x={x} y={120} width={20} height={26} rx={10} fill="#FDE68A" />
        ))}
        <Path d="M90 30 L90 6 L112 14 L90 20" fill="#FACC15" />
        <Path d="M310 30 L310 6 L332 14 L310 20" fill="#FACC15" />
      </G>
    ),
  },
  {
    key: 'cake',
    name: 'cake',
    answers: ['cake', 'house', 'rocket'],
    draw: (
      <G>
        <Rect x={0} y={0} width={400} height={300} fill="#FCE7F3" />
        <Rect x={60} y={250} width={280} height={18} rx={9} fill="#F9A8D4" />
        <Rect x={90} y={170} width={220} height={84} rx={14} fill="#FDE68A" />
        <Path d="M90 186 Q112 206 134 186 T178 186 T222 186 T266 186 T310 186 L310 176 L90 176 Z" fill="#FFFFFF" />
        <Rect x={120} y={110} width={160} height={64} rx={12} fill="#F472B6" />
        <Path d="M120 124 Q140 140 160 124 T200 124 T240 124 T280 124 L280 116 L120 116 Z" fill="#FFFFFF" />
        {[160, 200, 240].map((x) => (
          <G key={x}>
            <Rect x={x - 5} y={70} width={10} height={42} rx={4} fill="#60A5FA" />
            <Path d={`M${x} 48 C${x + 10} 60 ${x + 6} 70 ${x} 70 C${x - 6} 70 ${x - 10} 60 ${x} 48 Z`} fill="#F97316" />
          </G>
        ))}
        {[
          [110, 220, '#E5484D'],
          [170, 230, '#22C55E'],
          [250, 224, '#3B82F6'],
          [290, 214, '#8B5CF6'],
        ].map(([x, y, c]) => (
          <Circle key={`${x}`} cx={x as number} cy={y as number} r={6} fill={c as string} />
        ))}
      </G>
    ),
  },
];

export function BigPicture({ pic, width }: { pic: BigPic; width: number }) {
  return (
    <Svg width={width} height={(width * 3) / 4} viewBox="0 0 400 300">
      {pic.draw}
    </Svg>
  );
}
