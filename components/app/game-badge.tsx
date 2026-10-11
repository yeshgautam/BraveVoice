// A game's badge, drawn like a real enamel pin: a gold metallic rim, a colored body with sunburst
// rays, a stitched inner ring, the game's glyph (or short text) with a soft shadow, a glossy
// shine and sparkles. Large badges also get a ribbon banner with the game's name. Shapes:
// circle, shield, hexagon, star burst, ribbon (medal with tails) or rounded square.

import Svg, {
  ClipPath,
  Defs,
  G,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { GLYPHS } from '@/components/characters/glyphs';
import { shade } from '@/components/characters/outfits';
import type { BadgeShape, BadgeSpec } from '@/constants/games';

/** Outline in a 100×100 box. */
function outline(shape: BadgeShape): string {
  switch (shape) {
    case 'circle':
      return 'M50 4a46 46 0 1 0 0.01 0Z';
    case 'shield':
      return 'M50 3 L90 15 V47 C90 73 71 89 50 97 C29 89 10 73 10 47 V15 Z';
    case 'hexagon':
      return 'M50 3 L91 26.5 V73.5 L50 97 L9 73.5 V26.5 Z';
    case 'square':
      return 'M24 5h52a19 19 0 0 1 19 19v52a19 19 0 0 1-19 19H24A19 19 0 0 1 5 76V24A19 19 0 0 1 24 5Z';
    case 'ribbon':
      return 'M50 6a38 38 0 1 0 0.01 0Z';
    case 'star': {
      const pts = Array.from({ length: 24 }, (_, i) => {
        const r = i % 2 ? 40 : 48;
        const a = (Math.PI * 2 * i) / 24 - Math.PI / 2;
        return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
      });
      return `M${pts.join(' L')} Z`;
    }
  }
}

/** Scale the 100-box outline about its center. */
const at = (k: number) => `translate(${50 - 50 * k} ${50 - 50 * k}) scale(${k})`;

const sparkle = (x: number, y: number, r: number) =>
  `M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} Z`;

export function GameBadge({
  badge,
  size = 72,
  id,
  name,
}: {
  badge: BadgeSpec;
  size?: number;
  id: string;
  /** Shown on a ribbon banner when the badge is big enough. */
  name?: string;
}) {
  const [c1, c2] = badge.colors;
  const g = id.replace(/[^a-zA-Z0-9]/g, '');
  const d = outline(badge.shape);
  const ribbon = badge.shape === 'ribbon';
  const cy = ribbon ? 46 : 50;
  const banner = !!name && size >= 120;
  const detailed = size >= 56;
  const dark = shade(c2, 0.62);

  return (
    <Svg width={size} height={size} viewBox="-10 -6 120 120">
      <Defs>
        <LinearGradient id={`b${g}`} x1="0" y1="0" x2="0.5" y2="1">
          <Stop offset="0" stopColor={c1} />
          <Stop offset="1" stopColor={c2} />
        </LinearGradient>
        <LinearGradient id={`m${g}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFF4C2" />
          <Stop offset="0.35" stopColor="#F6C445" />
          <Stop offset="0.65" stopColor="#E0A21B" />
          <Stop offset="1" stopColor="#FFE58A" />
        </LinearGradient>
        <RadialGradient id={`r${g}`} cx="50%" cy="38%" r="60%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </RadialGradient>
        <ClipPath id={`c${g}`}>
          <Path d={d} transform={at(0.86)} />
        </ClipPath>
      </Defs>

      {/* medal tails */}
      {ribbon ? (
        <G>
          <Path d="M28 72 L18 106 L33 98 L42 109 L49 80 Z" fill={shade(c2, 0.82)} />
          <Path d="M72 72 L82 106 L67 98 L58 109 L51 80 Z" fill={shade(c2, 0.82)} />
          <Path d="M28 72 L23 90 L46 84 L49 80 Z" fill={dark} opacity={0.35} />
          <Path d="M72 72 L77 90 L54 84 L51 80 Z" fill={dark} opacity={0.35} />
        </G>
      ) : null}

      {/* shadow, metal rim, colored body */}
      <Path d={d} transform={`translate(0 3.5)`} fill="#000000" opacity={0.18} />
      <Path d={d} fill={`url(#m${g})`} />
      <Path d={d} fill="none" stroke="#B57F0E" strokeWidth={1.2} />
      <Path d={d} transform={at(0.86)} fill={`url(#b${g})`} />

      {detailed ? (
        <G clipPath={`url(#c${g})`}>
          {/* sunburst rays */}
          {Array.from({ length: 12 }, (_, i) => {
            const a1 = (Math.PI * 2 * i) / 12;
            const a2 = a1 + Math.PI / 24;
            return (
              <Polygon
                key={i}
                points={`50,${cy} ${50 + 80 * Math.cos(a1)},${cy + 80 * Math.sin(a1)} ${50 + 80 * Math.cos(a2)},${cy + 80 * Math.sin(a2)}`}
                fill="#FFFFFF"
                opacity={0.1}
              />
            );
          })}
          <Path d={d} fill={`url(#r${g})`} />
          {/* lower shade for depth */}
          <Path d="M-10 70 Q50 92 110 70 L110 120 L-10 120 Z" fill={dark} opacity={0.18} />
        </G>
      ) : null}

      {/* stitched inner ring */}
      {detailed ? (
        <Path
          d={d}
          transform={at(0.74)}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={0.7}
          strokeWidth={1.6}
          strokeDasharray="3 3.2"
          strokeLinecap="round"
        />
      ) : null}

      {/* glyph or text, with a soft shadow */}
      {badge.text ? (
        <G>
          <SvgText
            x={51.5}
            y={cy + (badge.text.length > 2 ? 9.5 : 14.5)}
            textAnchor="middle"
            fontFamily="LuckiestGuy_400Regular"
            fontSize={badge.text.length > 3 ? 21 : badge.text.length > 1 ? 29 : 38}
            fill={dark}
            opacity={0.45}>
            {badge.text}
          </SvgText>
          <SvgText
            x={50}
            y={cy + (badge.text.length > 2 ? 8 : 13)}
            textAnchor="middle"
            fontFamily="LuckiestGuy_400Regular"
            fontSize={badge.text.length > 3 ? 21 : badge.text.length > 1 ? 29 : 38}
            fill="#FFFFFF">
            {badge.text}
          </SvgText>
        </G>
      ) : badge.glyph ? (
        <G>
          <G
            transform={`translate(${51.4 - 12 * 1.5} ${cy + 1.8 - 12 * 1.5}) scale(1.5)`}
            fill="none"
            stroke={dark}
            strokeOpacity={0.5}
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round">
            {GLYPHS[badge.glyph].map((p) => (
              <Path key={p} d={p} />
            ))}
          </G>
          <G
            transform={`translate(${50 - 12 * 1.5} ${cy - 12 * 1.5}) scale(1.5)`}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round">
            {GLYPHS[badge.glyph].map((p) => (
              <Path key={p} d={p} />
            ))}
          </G>
        </G>
      ) : null}

      {/* gloss + sparkles */}
      <G clipPath={`url(#c${g})`}>
        <Path d="M6 30 C20 6 70 0 94 22 C70 14 34 16 6 38 Z" fill="#FFFFFF" opacity={0.3} />
      </G>
      {detailed ? (
        <G fill="#FFFFFF">
          <Path d={sparkle(80, 14, 6)} />
          <Path d={sparkle(16, 78, 4)} opacity={0.85} />
          <Path d={sparkle(88, 30, 3)} opacity={0.7} />
        </G>
      ) : null}

      {/* name banner */}
      {banner ? (
        <G>
          <Path d="M2 84 L10 80 L10 100 L2 104 L6 92 Z" fill={shade(c2, 0.55)} />
          <Path d="M98 84 L90 80 L90 100 L98 104 L94 92 Z" fill={shade(c2, 0.55)} />
          <Path d="M8 80 Q50 88 92 80 L92 98 Q50 106 8 98 Z" fill={shade(c2, 0.8)} stroke="#F6C445" strokeWidth={1.2} />
          <SvgText
            x={50}
            y={95}
            textAnchor="middle"
            fontFamily="Fredoka_700Bold"
            fontSize={name!.length > 14 ? 6.4 : name!.length > 10 ? 7.6 : 9}
            fill="#FFFFFF">
            {name!.toUpperCase()}
          </SvgText>
        </G>
      ) : null}
    </Svg>
  );
}
