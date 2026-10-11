// Fin's wardrobe: every game dresses Fin in its own outfit (and Favorites put him in a letter tee).
// An outfit is plain data — a garment, colors, an optional hat, pattern, extra and chest print —
// and buildOutfit() turns it into layers of shapes in Fin's art coordinates (art box 395×446, head
// top at y≈6, torso from y≈212, feet below y≈392). Pure data, so the preview script can draw it too.

import type { Shape } from '@/components/characters/art';
import type { GlyphKey } from '@/components/characters/glyphs';

export type Top =
  | 'tee'
  | 'polo'
  | 'jersey'
  | 'hoodie'
  | 'sweater'
  | 'overalls'
  | 'apron'
  | 'bib'
  | 'vest'
  | 'suit'
  | 'labcoat'
  | 'parka'
  | 'raincoat'
  | 'spacesuit'
  | 'racesuit'
  | 'gi'
  | 'tracksuit'
  | 'trench'
  | 'smock'
  | 'sailor'
  | 'safetyvest'
  | 'chefcoat'
  | 'tunic'
  | 'pajamas';

export type Hat =
  | 'cap'
  | 'beanie'
  | 'propeller'
  | 'tophat'
  | 'chef'
  | 'crown'
  | 'hardhat'
  | 'party'
  | 'wizard'
  | 'cowboy'
  | 'bucket'
  | 'beret'
  | 'deerstalker'
  | 'pirate'
  | 'sunhat'
  | 'headphones'
  | 'headband'
  | 'earmuffs'
  | 'goggles'
  | 'aviator'
  | 'pith'
  | 'conductor'
  | 'captain'
  | 'nightcap'
  | 'jester'
  | 'fedora'
  | 'gradcap'
  | 'antenna'
  | 'bow'
  | 'ears'
  | 'headlamp'
  | 'knight'
  | 'bellhop'
  | 'racehelmet'
  | 'spacehelmet'
  | 'flowercrown'
  | 'souwester'
  | 'bandana'
  | 'featherhat';

export type Pattern =
  | 'stripes'
  | 'dots'
  | 'checks'
  | 'stars'
  | 'snow'
  | 'splats'
  | 'camo'
  | 'rainbow'
  | 'split'
  | 'plaid'
  | 'notes'
  | 'hearts';

export type Extra = 'scarf' | 'bowtie' | 'tie' | 'medal' | 'whistle' | 'cape' | 'belt' | 'backpack' | 'lanyard';

export type OutfitSpec = {
  top: Top;
  /** Main garment color. */
  color: string;
  /** Trim / second color (collars, cuffs, stripes, straps). */
  accent?: string;
  /** Shirt worn under open garments (vest, overalls, apron, suit, labcoat…). */
  shirt?: string;
  pattern?: Pattern;
  patternColor?: string;
  hat?: Hat;
  hatColor?: string;
  hatAccent?: string;
  extras?: Extra[];
  extraColor?: string;
  /** Big chest print (a letter, a number, "XO"…). */
  print?: string;
  /** Small label above the print. */
  label?: string;
  /** Line glyph on the chest instead of / beside the print. */
  glyph?: GlyphKey;
  printColor?: string;
};

export type OutfitText = {
  text: string;
  x: number;
  y: number;
  size: number;
  font: 'fun' | 'title';
  color: string;
  stroke?: string;
};

export type OutfitLayers = {
  /** Drawn behind the arms and body (capes). */
  behind: Shape[];
  body: Shape[];
  /** Pattern shapes, clipped to `clip`. */
  clip?: string;
  pattern: Shape[];
  /** Trims, straps and extras drawn over the pattern. */
  over: Shape[];
  texts: OutfitText[];
  glyph?: { key: GlyphKey; x: number; y: number; scale: number; color: string };
  arm: Shape[];
  /** Drawn over the head, after the face. */
  hat: Shape[];
};

/* ------------------------------------------------------------------ */
/* Color helpers                                                        */
/* ------------------------------------------------------------------ */

export function shade(hex: string, k = 0.78) {
  const n = parseInt(hex.slice(1, 7), 16);
  const f = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v * k)))
      .toString(16)
      .padStart(2, '0');
  return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`;
}
const lighten = (hex: string) => shade(hex, 1.18);
const circ = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const ell = (x: number, y: number, rx: number, ry: number) =>
  `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
const rect = (x: number, y: number, w: number, h: number, r = 0) =>
  r
    ? `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`
    : `M${x} ${y}h${w}v${h}h${-w}Z`;
/** Mirror a simple absolute path (M/L/C/Z with x,y pairs) across Fin's center line x = 195. */
const mirror = (d: string) =>
  d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${390 - parseFloat(x)} ${y}`);

/* ------------------------------------------------------------------ */
/* Garment outlines                                                     */
/* ------------------------------------------------------------------ */

// Crew-neck torso (the letter tee): shoulders at y≈212, hem at y≈394.
const TORSO =
  'M74 214 C110 204 146 206 162 212 C172 230 218 230 228 212 C244 206 280 204 316 214 C328 250 336 292 337 330 C338 360 330 380 314 394 L76 394 C60 380 52 360 52 330 C54 292 62 250 74 214 Z';
// Same torso with a V-neck.
const TORSO_V =
  'M74 214 C110 204 146 206 160 212 L195 266 L230 212 C244 206 280 204 316 214 C328 250 336 292 337 330 C338 360 330 380 314 394 L76 394 C60 380 52 360 52 330 C54 292 62 250 74 214 Z';
// Long coat torso (hem lower, over the top of the feet).
const COAT =
  'M74 214 C110 204 146 206 162 212 C172 230 218 230 228 212 C244 206 280 204 316 214 C328 250 338 300 340 340 C342 372 336 392 322 404 L68 404 C54 392 48 372 50 340 C52 300 62 250 74 214 Z';
// Open-front jacket: V down to the belly, closed below (the suit's cut).
const JACKET =
  'M74 214 C102 206 130 208 152 214 L195 330 L238 214 C260 208 288 206 316 214 C328 250 336 292 337 330 C340 384 300 414 195 414 C92 414 50 384 52 330 C54 292 62 250 74 214 Z';
const RIGHT_SHADE =
  'M296 222 C306 222 312 218 316 214 C328 250 336 292 337 330 C338 360 330 380 314 394 L290 394 C306 372 312 350 312 322 C312 286 304 252 296 222 Z';
const CREW_COLLAR = 'M162 212 C172 230 218 230 228 212 L236 214 C224 242 166 242 154 214 Z';
const HEM = 'M76 386 L314 386 C312 390 310 392 308 396 L82 396 C80 392 78 390 76 386 Z';
const LAPEL_L = 'M152 214 L195 330 L148 272 L130 258 L142 242 L128 224 C136 218 144 215 152 214 Z';

const ARM_SHORT = 'M-15 0 A15 15 0 0 1 15 0 C24 20 27 38 26 54 L-26 54 C-27 38 -24 20 -15 0 Z';
const ARM_SHORT_HEM = 'M-27 46 L27 46 L26 56 L-26 56 Z';
const ARM_LONG = 'M-15 0 A15 15 0 0 1 15 0 C27 36 27 80 23 106 L-23 106 C-27 80 -27 36 -15 0 Z';
const ARM_CUFF = 'M-24 100 L24 100 C24 106 23 112 21 118 L-21 118 C-23 112 -24 106 -24 100 Z';

type Sleeve = 'short' | 'long' | 'none';

/* ------------------------------------------------------------------ */
/* Build                                                                */
/* ------------------------------------------------------------------ */

export function buildOutfit(spec: OutfitSpec): OutfitLayers {
  const c = spec.color;
  const s = shade(c);
  const a = spec.accent ?? '#FFFFFF';
  const L: OutfitLayers = { behind: [], body: [], pattern: [], over: [], texts: [], arm: [], hat: [] };
  let clip = TORSO;
  let sleeve: Sleeve = 'short';
  let sleeveColor = c;
  let cuff: string | null = null;
  let printY = 368; // baseline of the big print
  let glyphY = 300;

  const shirtUnder = (sl: Sleeve = 'short') => {
    if (!spec.shirt) return;
    L.body.push({ d: TORSO, fill: spec.shirt }, { d: CREW_COLLAR, fill: shade(spec.shirt) });
    sleeve = sl;
    sleeveColor = spec.shirt;
  };

  switch (spec.top) {
    case 'tee':
    case 'pajamas':
      L.body.push({ d: TORSO, fill: c });
      L.over.push(
        { d: RIGHT_SHADE, fill: s, opacity: 0.6 },
        { d: CREW_COLLAR, fill: spec.top === 'pajamas' ? a : s },
        { d: HEM, fill: s }
      );
      if (spec.top === 'pajamas') {
        sleeve = 'long';
        cuff = a;
        L.over.push(
          { d: rect(192, 236, 6, 150), fill: a },
          ...[262, 300, 338].map((y) => ({ d: circ(206, y, 5), fill: a }))
        );
      }
      break;
    case 'polo':
      L.body.push({ d: TORSO, fill: c });
      L.over.push(
        { d: RIGHT_SHADE, fill: s, opacity: 0.6 },
        { d: HEM, fill: s },
        { d: 'M158 210 L195 232 L178 254 L146 220 Z', fill: a },
        { d: mirror('M158 210 L195 232 L178 254 L146 220 Z'), fill: a },
        { d: rect(190, 232, 10, 44, 4), fill: s },
        { d: circ(195, 246, 3.5), fill: a },
        { d: circ(195, 264, 3.5), fill: a }
      );
      break;
    case 'jersey':
      clip = TORSO_V;
      L.body.push({ d: TORSO_V, fill: c });
      L.over.push(
        { d: RIGHT_SHADE, fill: s, opacity: 0.6 },
        { d: 'M160 212 L195 266 L230 212 L240 214 L195 282 L150 214 Z', fill: a },
        { d: HEM, fill: a }
      );
      cuff = a;
      printY = 378;
      glyphY = 320;
      break;
    case 'hoodie':
      L.body.push({ d: TORSO, fill: c });
      L.over.push(
        { d: RIGHT_SHADE, fill: s, opacity: 0.6 },
        { d: 'M112 224 C110 196 280 196 278 224 C250 212 140 212 112 224 Z', fill: s },
        { d: CREW_COLLAR, fill: s },
        { d: rect(176, 230, 5, 42, 2.5), fill: a },
        { d: rect(209, 230, 5, 42, 2.5), fill: a },
        { d: 'M132 320 L258 320 L272 368 L118 368 Z', fill: s, opacity: 0.85 },
        { d: HEM, fill: s }
      );
      sleeve = 'long';
      cuff = s;
      printY = 306;
      glyphY = 280;
      break;
    case 'sweater':
      L.body.push({ d: TORSO, fill: c });
      L.over.push(
        { d: RIGHT_SHADE, fill: s, opacity: 0.5 },
        { d: 'M158 200 C170 214 220 214 232 200 L236 224 C222 240 168 240 154 224 Z', fill: a },
        { d: 'M62 372 L328 372 C324 384 320 390 314 396 L76 396 C70 390 66 384 62 372 Z', fill: a }
      );
      sleeve = 'long';
      cuff = a;
      break;
    case 'overalls':
      shirtUnder('short');
      clip = 'M140 262 h110 v80 h-110 Z M56 330 L334 330 C336 362 328 382 314 396 L76 396 C62 382 54 362 56 330 Z';
      L.body.push(
        { d: 'M56 330 L334 330 C336 362 328 382 314 396 L76 396 C62 382 54 362 56 330 Z', fill: c },
        { d: rect(140, 258, 110, 86, 10), fill: c }
      );
      L.over.push(
        { d: 'M140 268 L110 222 L126 214 L156 262 Z', fill: c },
        { d: mirror('M140 268 L110 222 L126 214 L156 262 Z'), fill: c },
        { d: circ(150, 272, 6), fill: a },
        { d: circ(240, 272, 6), fill: a },
        { d: rect(164, 286, 62, 40, 8), fill: s },
        { d: rect(192, 336, 6, 58), fill: s }
      );
      printY = 322;
      glyphY = 306;
      break;
    case 'apron':
      shirtUnder('short');
      clip = 'M126 252 h138 l12 144 h-162 Z';
      L.body.push({ d: 'M126 252 h138 l12 144 h-162 Z', fill: c });
      L.over.push(
        { d: 'M128 254 C128 222 142 212 160 210 L168 214 C152 220 142 232 142 254 Z', fill: c },
        { d: mirror('M128 254 C128 222 142 212 160 210 L168 214 C152 220 142 232 142 254 Z'), fill: c },
        { d: 'M126 292 L76 304 L78 314 L128 304 Z', fill: c },
        { d: mirror('M126 292 L76 304 L78 314 L128 304 Z'), fill: c },
        { d: rect(150, 334, 90, 44, 8), fill: a },
        { d: rect(192, 334, 6, 44), fill: shade(a) }
      );
      printY = 318;
      glyphY = 296;
      if (!spec.shirt) sleeve = 'none';
      break;
    case 'bib':
      clip = 'M140 212 C150 230 240 230 250 212 C276 240 270 304 195 314 C120 304 114 240 140 212 Z';
      L.body.push({ d: clip, fill: c });
      L.over.push({ d: 'M140 212 C150 230 240 230 250 212 L256 218 C240 240 150 240 134 218 Z', fill: a });
      sleeve = 'none';
      glyphY = 270;
      printY = 300;
      break;
    case 'vest':
    case 'safetyvest':
      shirtUnder('short');
      clip = JACKET;
      L.body.push({ d: JACKET, fill: c });
      L.over.push({ d: RIGHT_SHADE, fill: s, opacity: 0.6 });
      if (spec.top === 'vest') {
        L.over.push(...[350, 374].map((y) => ({ d: circ(195, y, 6), fill: a })));
        L.over.push({ d: rect(252, 290, 40, 6, 3), fill: s });
      } else {
        L.pattern.push({ d: rect(40, 296, 310, 16), fill: '#E8EEF4' }, { d: rect(40, 340, 310, 16), fill: '#E8EEF4' });
      }
      glyphY = 336;
      printY = 400;
      if (!spec.shirt) sleeve = 'none';
      break;
    case 'suit':
    case 'labcoat':
    case 'trench':
    case 'tunic': {
      const long = spec.top !== 'suit' && spec.top !== 'tunic';
      const shirt = spec.shirt ?? '#FFFFFF';
      L.body.push({ d: TORSO, fill: shirt }, { d: CREW_COLLAR, fill: shade(shirt, 0.92) });
      const body = long ? COAT.replace('L195 330', '') : JACKET;
      clip = spec.top === 'tunic' ? COAT : long ? COAT : JACKET;
      if (long) {
        // coat: open V at the top only
        L.body.push({
          d: 'M74 214 C102 206 130 208 152 214 L195 300 L238 214 C260 208 288 206 316 214 C328 250 338 300 340 340 C342 372 336 392 322 404 L68 404 C54 392 48 372 50 340 C52 300 62 250 74 214 Z',
          fill: c,
        });
      } else if (spec.top === 'tunic') {
        L.body.push({ d: COAT, fill: c });
      } else {
        L.body.push({ d: body, fill: c });
      }
      L.over.push({ d: RIGHT_SHADE, fill: s, opacity: 0.55 });
      if (spec.top !== 'tunic') {
        L.over.push({ d: LAPEL_L, fill: s }, { d: mirror(LAPEL_L), fill: s });
      }
      if (spec.top === 'labcoat') {
        L.over.push(
          { d: rect(96, 330, 56, 40, 6), fill: shade(c, 0.9) },
          { d: rect(244, 290, 44, 34, 6), fill: shade(c, 0.9) },
          { d: rect(252, 270, 6, 30, 3), fill: a },
          { d: rect(264, 274, 6, 26, 3), fill: '#E5484D' },
          ...[320, 356].map((y) => ({ d: circ(200, y, 5), fill: shade(c, 0.8) }))
        );
      }
      if (spec.top === 'trench') {
        L.pattern.push({ d: rect(40, 330, 320, 18), fill: s });
        L.over.push(
          { d: rect(184, 326, 22, 26, 3), fill: a },
          ...[300, 360, 384].flatMap((y) => [
            { d: circ(170, y, 5), fill: s },
            { d: circ(220, y, 5), fill: s },
          ])
        );
      }
      if (spec.top === 'tunic') {
        L.pattern.push({ d: rect(40, 336, 320, 18), fill: a });
        L.over.push({ d: 'M150 214 L195 250 L240 214 L246 220 L195 262 L144 220 Z', fill: a });
      }
      if (spec.top === 'suit') L.over.push(...[346, 372].map((y) => ({ d: circ(195, y, 6), fill: s })));
      sleeve = 'long';
      cuff = spec.top === 'labcoat' || spec.top === 'tunic' ? shade(c, 0.9) : '#FFFFFF';
      glyphY = spec.top === 'suit' ? 380 : 290;
      printY = 396;
      break;
    }
    case 'parka':
    case 'raincoat':
      clip = COAT;
      L.body.push({ d: COAT, fill: c });
      L.over.push({
        d: RIGHT_SHADE.replace('L290 394', 'L296 404').replace('L314 394', 'L322 404'),
        fill: s,
        opacity: 0.55,
      });
      if (spec.top === 'parka') {
        L.over.push(
          { d: 'M120 214 C140 190 250 190 270 214 C256 240 134 240 120 214 Z', fill: a },
          ...[0, 1, 2, 3, 4].map((i) => ({ d: circ(132 + i * 31, 214 + (i === 0 || i === 4 ? 0 : 8), 15), fill: a })),
          { d: rect(191, 236, 8, 166), fill: s },
          { d: rect(94, 320, 50, 44, 8), fill: s },
          { d: rect(246, 320, 50, 44, 8), fill: s }
        );
        cuff = a;
      } else {
        L.over.push(
          { d: 'M160 210 L195 232 L178 256 L142 220 Z', fill: s },
          { d: mirror('M160 210 L195 232 L178 256 L142 220 Z'), fill: s },
          ...[270, 310, 350].map((y) => ({ d: rect(184, y - 5, 22, 10, 5), fill: a }))
        );
        cuff = s;
      }
      sleeve = 'long';
      glyphY = 290;
      printY = 396;
      break;
    case 'spacesuit':
    case 'racesuit':
      L.body.push({ d: TORSO, fill: c });
      L.over.push({ d: RIGHT_SHADE, fill: s, opacity: 0.45 }, { d: HEM, fill: s });
      if (spec.top === 'spacesuit') {
        L.over.push(
          { d: 'M134 208 C150 236 240 236 256 208 L262 222 C244 252 146 252 128 222 Z', fill: '#AEB7C8' },
          { d: rect(150, 262, 90, 56, 10), fill: '#D9DEE8' },
          { d: circ(170, 282, 7), fill: '#E5484D' },
          { d: circ(195, 282, 7), fill: '#FFC93C' },
          { d: circ(220, 282, 7), fill: '#22C55E' },
          { d: rect(166, 300, 58, 8, 4), fill: '#5B6478' }
        );
        L.pattern.push({ d: rect(40, 340, 320, 16), fill: a });
        glyphY = 336;
        printY = 396;
      } else {
        L.pattern.push({ d: 'M40 250 L360 290 L360 312 L40 272 Z', fill: a }, { d: rect(40, 340, 320, 14), fill: a });
      }
      sleeve = 'long';
      cuff = a;
      break;
    case 'gi':
      L.body.push({ d: TORSO, fill: c });
      L.over.push(
        { d: RIGHT_SHADE, fill: s, opacity: 0.35 },
        { d: 'M156 212 L236 330 L226 336 L148 220 Z', fill: s },
        { d: 'M234 212 L196 268 L190 260 L226 208 Z', fill: s }
      );
      L.pattern.push({ d: rect(40, 330, 320, 22), fill: a });
      L.over.push(
        { d: 'M200 340 L214 384 L202 386 L194 346 Z', fill: a },
        { d: 'M208 340 L238 378 L228 384 L202 346 Z', fill: a }
      );
      sleeve = 'long';
      cuff = s;
      glyphY = 290;
      printY = 396;
      break;
    case 'tracksuit':
      L.body.push({ d: TORSO, fill: c });
      L.over.push(
        { d: RIGHT_SHADE, fill: s, opacity: 0.55 },
        { d: 'M158 200 C170 214 220 214 232 200 L236 224 C222 240 168 240 154 224 Z', fill: s },
        { d: rect(191, 228, 8, 166), fill: a },
        { d: HEM, fill: s }
      );
      sleeve = 'long';
      cuff = s;
      printY = 360;
      break;
    case 'smock':
      L.body.push({ d: COAT, fill: c });
      clip = COAT;
      L.over.push(
        { d: RIGHT_SHADE.replace('L290 394', 'L296 404').replace('L314 394', 'L322 404'), fill: s, opacity: 0.45 },
        { d: CREW_COLLAR, fill: s },
        { d: rect(150, 336, 90, 46, 8), fill: s }
      );
      sleeve = 'short';
      printY = 320;
      glyphY = 290;
      break;
    case 'sailor':
      L.body.push({ d: TORSO, fill: c });
      L.over.push(
        { d: RIGHT_SHADE, fill: s, opacity: 0.4 },
        { d: 'M150 210 L195 262 L240 210 L300 216 L294 258 L240 260 L195 292 L150 260 L96 258 L90 216 Z', fill: a },
        { d: 'M156 220 L195 266 L234 220', fill: c, opacity: 0 },
        { d: 'M176 262 L214 262 L195 300 Z', fill: spec.extraColor ?? '#E5484D' },
        { d: circ(195, 266, 9), fill: shade(spec.extraColor ?? '#E5484D') },
        { d: HEM, fill: a }
      );
      cuff = a;
      printY = 372;
      glyphY = 336;
      break;
    case 'chefcoat':
      L.body.push({ d: TORSO, fill: c });
      L.over.push(
        { d: RIGHT_SHADE, fill: s, opacity: 0.5 },
        { d: 'M158 200 C170 214 220 214 232 200 L236 224 C222 240 168 240 154 224 Z', fill: s },
        { d: 'M150 230 L246 230 L246 390 L150 390 Z', fill: s, opacity: 0.25 },
        ...[262, 300, 338].flatMap((y) => [
          { d: circ(172, y, 6), fill: a },
          { d: circ(222, y, 6), fill: a },
        ])
      );
      sleeve = 'long';
      cuff = s;
      glyphY = 9999;
      printY = 9999;
      break;
  }

  // ── pattern (clipped to the garment) ────────────────────────────────
  const p = spec.patternColor ?? a;
  switch (spec.pattern) {
    case 'stripes':
      for (let y = 236; y < 400; y += 34) L.pattern.push({ d: rect(40, y, 320, 14), fill: p });
      break;
    case 'dots':
      for (let y = 236, r = 0; y < 400; y += 30, r++)
        for (let x = 70 + (r % 2) * 18; x < 330; x += 36) L.pattern.push({ d: circ(x, y, 7), fill: p });
      break;
    case 'checks':
      for (let y = 206, r = 0; y < 410; y += 26, r++)
        for (let x = 46 + (r % 2) * 26; x < 350; x += 52) L.pattern.push({ d: rect(x, y, 26, 26), fill: p });
      break;
    case 'plaid':
      for (let y = 220; y < 410; y += 40) L.pattern.push({ d: rect(40, y, 320, 12), fill: p, opacity: 0.55 });
      for (let x = 60; x < 350; x += 40) L.pattern.push({ d: rect(x, 200, 12, 220), fill: p, opacity: 0.55 });
      break;
    case 'stars':
    case 'snow':
    case 'hearts':
    case 'notes':
      for (let y = 244, r = 0; y < 400; y += 40, r++)
        for (let x = 80 + (r % 2) * 30; x < 330; x += 60) L.pattern.push(...motif(spec.pattern, x, y, p));
      break;
    case 'splats': {
      const cols = ['#EF4444', '#3B82F6', '#FACC15', '#22C55E', '#EC4899', '#8B5CF6'];
      [
        [96, 250, 14],
        [270, 240, 11],
        [140, 330, 16],
        [292, 318, 13],
        [210, 372, 12],
        [100, 382, 10],
        [236, 286, 9],
        [176, 256, 8],
      ].forEach(([x, y, r], i) =>
        L.pattern.push(
          { d: circ(x, y, r), fill: cols[i % cols.length] },
          { d: circ(x + r * 1.1, y - r * 0.8, r * 0.35), fill: cols[i % cols.length] },
          { d: circ(x - r, y + r * 0.9, r * 0.28), fill: cols[i % cols.length] }
        )
      );
      break;
    }
    case 'camo':
      [
        [96, 250, 22, '#3F6B3A'],
        [250, 236, 26, '#6B8F4E'],
        [160, 300, 28, '#4E7A3F'],
        [290, 320, 22, '#3F6B3A'],
        [110, 360, 26, '#6B8F4E'],
        [220, 372, 24, '#2F5530'],
        [200, 250, 16, '#2F5530'],
      ].forEach(([x, y, r, col]) =>
        L.pattern.push({ d: ell(x as number, y as number, (r as number) * 1.4, r as number), fill: col as string })
      );
      break;
    case 'rainbow': {
      const cols = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#8B5CF6'];
      cols.forEach((col, i) => L.pattern.push({ d: rect(40, 214 + i * 32, 320, 32), fill: col }));
      break;
    }
    case 'split':
      L.pattern.push({ d: rect(195, 190, 170, 230), fill: p });
      break;
  }
  L.clip = L.pattern.length ? clip : undefined;

  // ── extras ──────────────────────────────────────────────────────────
  const x = spec.extraColor ?? '#E5484D';
  for (const extra of spec.extras ?? []) {
    switch (extra) {
      case 'scarf':
        L.over.push(
          { d: 'M138 202 C158 226 232 226 252 202 L258 226 C234 252 156 252 132 226 Z', fill: x },
          { d: 'M216 230 L246 228 L258 306 L228 310 Z', fill: x },
          { d: 'M228 300 L258 296 L260 312 L230 316 Z', fill: shade(x) },
          { d: rect(150, 214, 8, 22, 3), fill: shade(x), opacity: 0.6 },
          { d: rect(232, 214, 8, 22, 3), fill: shade(x), opacity: 0.6 }
        );
        break;
      case 'bowtie':
        L.over.push(
          { d: 'M195 224 L166 208 L166 240 Z', fill: x },
          { d: 'M195 224 L224 208 L224 240 Z', fill: x },
          { d: circ(195, 224, 8), fill: shade(x) }
        );
        break;
      case 'tie':
        L.over.push(
          { d: 'M186 232 L204 232 L213 296 L195 316 L177 296 Z', fill: x },
          { d: 'M182 212 L208 212 L203 234 L187 234 Z', fill: shade(x) }
        );
        break;
      case 'medal':
        L.over.push(
          { d: 'M168 212 L190 262 L200 262 L222 212 L212 210 L195 250 L178 210 Z', fill: x },
          { d: circ(195, 274, 18), fill: '#FFC93C' },
          { d: circ(195, 274, 12), fill: '#F2A900' },
          { d: 'M195 264 l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z', fill: '#FFE08A' }
        );
        glyphY = Math.max(glyphY, 330);
        break;
      case 'whistle':
        L.over.push(
          { d: 'M162 212 L192 290 L198 290 L228 212 L222 210 L195 280 L168 210 Z', fill: x },
          { d: rect(180, 288, 34, 18, 9), fill: '#C0C7D4' },
          { d: circ(184, 297, 4), fill: '#5B6478' }
        );
        break;
      case 'lanyard':
        L.over.push(
          { d: 'M164 212 L190 280 L200 280 L226 212 L220 210 L195 270 L170 210 Z', fill: x },
          { d: rect(174, 278, 42, 30, 5), fill: '#FFFFFF' },
          { d: rect(182, 286, 26, 6, 3), fill: x }
        );
        break;
      case 'belt':
        L.pattern.push({ d: rect(40, 338, 320, 16), fill: shade(x, 0.6) });
        L.over.push(
          { d: rect(182, 334, 26, 24, 4), fill: '#FFC93C' },
          { d: rect(188, 340, 14, 12, 2), fill: shade(x, 0.6) }
        );
        if (!L.clip) L.clip = clip;
        break;
      case 'backpack':
        L.over.push(
          { d: 'M128 214 L112 330 L124 332 L140 216 Z', fill: x },
          { d: mirror('M128 214 L112 330 L124 332 L140 216 Z'), fill: x }
        );
        break;
      case 'cape':
        L.behind.push(
          { d: 'M104 214 C64 300 40 380 28 424 L362 424 C350 380 326 300 286 214 Z', fill: x },
          { d: 'M300 250 C330 320 350 390 362 424 L320 424 C318 360 306 300 290 240 Z', fill: shade(x) }
        );
        L.over.push({ d: circ(146, 218, 10), fill: '#FFC93C' }, { d: circ(244, 218, 10), fill: '#FFC93C' });
        break;
    }
  }

  // ── chest print ─────────────────────────────────────────────────────
  const ink = spec.printColor ?? '#FFFFFF';
  if (spec.label)
    L.texts.push({
      text: spec.label.toUpperCase(),
      x: 195,
      y: printY - 112,
      size: spec.label.length > 12 ? 19 : 23,
      font: 'title',
      color: ink,
    });
  if (spec.print) {
    const n = spec.print.length;
    const size = n === 1 ? 146 : n === 2 ? 96 : n === 3 ? 72 : n === 4 ? 58 : 46;
    L.texts.push({
      text: spec.print,
      x: 195,
      y: printY - (n === 1 ? 0 : 14),
      size,
      font: 'fun',
      color: ink,
      stroke: shade(c, 0.6),
    });
  }
  if (spec.glyph && glyphY < 1000) {
    const scale = spec.print ? 2.2 : 3.4;
    L.glyph = { key: spec.glyph, x: 195, y: spec.print ? glyphY - 20 : glyphY + 20, scale, color: ink };
  }

  // ── sleeves ─────────────────────────────────────────────────────────
  if (sleeve === 'short')
    L.arm.push({ d: ARM_SHORT, fill: sleeveColor }, { d: ARM_SHORT_HEM, fill: cuff ?? shade(sleeveColor) });
  if (sleeve === 'long')
    L.arm.push(
      { d: ARM_LONG, fill: sleeveColor === c ? lighten(c) : sleeveColor },
      { d: ARM_CUFF, fill: cuff ?? shade(sleeveColor) }
    );
  if (spec.top === 'tracksuit' || spec.top === 'racesuit') L.arm.push({ d: 'M8 6 L14 6 L18 100 L12 100 Z', fill: a });

  // ── hat ─────────────────────────────────────────────────────────────
  if (spec.hat) L.hat = hatShapes(spec.hat, spec.hatColor ?? c, spec.hatAccent ?? a);
  return L;
}

function motif(kind: 'stars' | 'snow' | 'hearts' | 'notes', x: number, y: number, col: string): Shape[] {
  switch (kind) {
    case 'stars':
      return [{ d: `M${x} ${y - 10} l3 7 7.5 1-5.5 5 1.5 7.5-6.5-3.5-6.5 3.5 1.5-7.5-5.5-5 7.5-1Z`, fill: col }];
    case 'hearts':
      return [
        {
          d: `M${x} ${y + 8} C${x - 14} ${y - 2} ${x - 8} ${y - 14} ${x} ${y - 5} C${x + 8} ${y - 14} ${x + 14} ${y - 2} ${x} ${y + 8} Z`,
          fill: col,
        },
      ];
    case 'snow':
      return [rect(x - 1.5, y - 10, 3, 20), rect(x - 10, y - 1.5, 20, 3), circ(x, y, 3.5)].map((d) => ({
        d,
        fill: col,
      }));
    case 'notes':
      return [
        { d: circ(x - 4, y + 6, 5), fill: col },
        { d: rect(x, y - 12, 3, 18), fill: col },
        { d: `M${x} ${y - 12} l10 4 v5 l-10 -4 Z`, fill: col },
      ];
  }
}

/* ------------------------------------------------------------------ */
/* Hats — sit on Fin's head (top at y≈6; brim line y≈40, x≈100…290)      */
/* ------------------------------------------------------------------ */

function hatShapes(hat: Hat, c: string, a: string): Shape[] {
  const s = shade(c);
  switch (hat) {
    case 'cap':
      return [
        { d: 'M104 48 C104 -8 286 -8 286 48 Z', fill: c },
        { d: 'M232 44 C270 40 312 46 336 60 C306 68 262 62 226 56 Z', fill: s },
        { d: rect(102, 40, 186, 10, 5), fill: s },
        { d: circ(195, -6, 7), fill: a },
        { d: circ(195, 20, 13), fill: a },
      ];
    case 'beanie':
      return [
        { d: 'M100 54 C100 -14 290 -14 290 54 Z', fill: c },
        ...[130, 162, 195, 228, 260].map((x) => ({ d: rect(x - 3, 2, 6, 44, 3), fill: s, opacity: 0.5 })),
        { d: rect(90, 40, 210, 28, 12), fill: a },
        { d: circ(195, -20, 20), fill: a },
      ];
    case 'propeller':
      return [
        { d: 'M104 50 C104 -6 286 -6 286 50 Z', fill: c },
        { d: 'M104 50 C104 22 150 2 195 0 L195 50 Z', fill: a },
        { d: 'M286 50 C286 22 240 2 195 0 L195 50 Z', fill: shade(a, 0.9) },
        { d: rect(98, 42, 194, 12, 6), fill: s },
        { d: rect(191, -24, 8, 22, 3), fill: '#5B6478' },
        { d: 'M195 -28 C172 -40 140 -36 138 -28 C140 -20 172 -16 195 -28 Z', fill: '#EF4444' },
        { d: 'M195 -28 C218 -40 250 -36 252 -28 C250 -20 218 -16 195 -28 Z', fill: '#3B82F6' },
        { d: circ(195, -28, 6), fill: '#FACC15' },
      ];
    case 'tophat':
      return [
        { d: rect(138, -38, 114, 78, 8), fill: c },
        { d: rect(138, 14, 114, 16), fill: a },
        { d: 'M92 38 C92 28 298 28 298 38 C298 52 92 52 92 38 Z', fill: c },
        { d: rect(148, -32, 14, 40, 7), fill: '#FFFFFF', opacity: 0.18 },
      ];
    case 'chef':
      return [
        { d: circ(150, 0, 30), fill: '#FFFFFF' },
        { d: circ(240, 0, 30), fill: '#FFFFFF' },
        { d: circ(195, -10, 30), fill: '#FFFFFF' },
        { d: rect(126, 8, 138, 40, 8), fill: '#FFFFFF' },
        { d: rect(126, 30, 138, 18, 6), fill: '#E6EBF4' },
        { d: rect(170, 10, 4, 22, 2), fill: '#E6EBF4' },
        { d: rect(216, 10, 4, 22, 2), fill: '#E6EBF4' },
      ];
    case 'crown':
      return [
        { d: 'M116 46 L110 -10 L152 16 L195 -32 L238 16 L280 -10 L274 46 Z', fill: c },
        { d: rect(116, 30, 158, 18), fill: s },
        { d: circ(195, 39, 8), fill: '#E5484D' },
        { d: circ(152, 39, 6), fill: '#3B82F6' },
        { d: circ(238, 39, 6), fill: '#22C55E' },
        { d: circ(110, -10, 7), fill: a },
        { d: circ(195, -32, 8), fill: a },
        { d: circ(280, -10, 7), fill: a },
      ];
    case 'hardhat':
      return [
        { d: 'M106 46 C106 -18 284 -18 284 46 Z', fill: c },
        { d: rect(186, -14, 18, 60, 6), fill: s },
        { d: rect(84, 38, 222, 18, 9), fill: c },
        { d: rect(84, 48, 222, 8, 4), fill: s },
      ];
    case 'party':
      return [
        { d: 'M148 42 L195 -30 L242 42 Z', fill: c },
        { d: 'M164 18 L226 18 L232 28 L158 28 Z', fill: a },
        { d: 'M180 -6 L210 -6 L214 2 L176 2 Z', fill: a },
        { d: circ(195, -30, 11), fill: a },
      ];
    case 'wizard':
      return [
        { d: 'M118 42 C150 12 170 -16 214 -38 C214 -8 244 20 272 42 Z', fill: c },
        { d: 'M82 42 C82 28 308 28 308 42 C308 56 82 56 82 42 Z', fill: s },
        { d: 'M180 6 l3 7 7.5 1-5.5 5 1.5 7.5-6.5-3.5-6.5 3.5 1.5-7.5-5.5-5 7.5-1Z', fill: a },
        { d: 'M226 -8 l2 5 5 .7-3.6 3.4 1 5-4.4-2.4-4.4 2.4 1-5-3.6-3.4 5-.7Z', fill: a },
        { d: circ(160, 26, 4), fill: a },
      ];
    case 'cowboy':
      return [
        { d: 'M136 36 C132 -20 162 -26 195 -10 C228 -26 258 -20 254 36 Z', fill: c },
        { d: rect(136, 22, 118, 12), fill: a },
        { d: 'M58 30 C90 54 300 54 332 30 C336 50 300 66 195 66 C90 66 54 50 58 30 Z', fill: c },
        { d: 'M74 44 C120 60 270 60 316 44 C300 58 270 62 195 62 C120 62 90 58 74 44 Z', fill: s },
      ];
    case 'bucket':
      return [
        { d: 'M128 46 L142 -6 C164 -18 226 -18 248 -6 L262 46 Z', fill: c },
        { d: rect(130, 30, 130, 12), fill: a },
        { d: 'M98 40 L292 40 L314 64 L76 64 Z', fill: s },
      ];
    case 'beret':
      return [
        { d: 'M98 36 C90 2 166 -24 228 -20 C292 -16 318 16 302 40 C250 54 150 52 98 36 Z', fill: c },
        { d: 'M100 36 C150 50 250 52 302 40 L300 48 C250 60 150 58 100 44 Z', fill: s },
        { d: 'M194 -22 l4 -12 l8 2 l-4 12 Z', fill: s },
      ];
    case 'deerstalker':
      return [
        { d: 'M104 48 C104 -14 286 -14 286 48 Z', fill: c },
        ...[140, 195, 250].map((x) => ({ d: rect(x - 3, -6, 6, 54), fill: s, opacity: 0.6 })),
        { d: rect(104, 18, 182, 6), fill: s, opacity: 0.6 },
        { d: 'M106 44 C84 46 62 54 52 66 C82 68 106 62 124 52 Z', fill: c },
        { d: 'M284 44 C306 46 328 54 338 66 C308 68 284 62 266 52 Z', fill: c },
        { d: circ(195, -12, 8), fill: s },
      ];
    case 'pirate':
      return [
        { d: 'M76 52 C108 -26 282 -26 314 52 C268 32 122 32 76 52 Z', fill: c },
        { d: 'M76 52 C122 32 268 32 314 52 C268 42 122 42 76 52 Z', fill: a },
        { d: circ(195, 8, 13), fill: '#FFFFFF' },
        { d: circ(190, 6, 3), fill: c },
        { d: circ(200, 6, 3), fill: c },
        { d: 'M180 24 L210 34 L208 38 L178 28 Z', fill: '#FFFFFF' },
        { d: 'M210 24 L180 34 L182 38 L212 28 Z', fill: '#FFFFFF' },
      ];
    case 'sunhat':
      return [
        { d: 'M48 40 C48 20 342 20 342 40 C342 60 48 60 48 40 Z', fill: s },
        { d: 'M132 40 C132 -16 258 -16 258 40 Z', fill: c },
        { d: rect(132, 24, 126, 14), fill: a },
        { d: circ(246, 24, 12), fill: '#EC4899' },
        { d: circ(262, 30, 9), fill: '#FACC15' },
      ];
    case 'headphones':
      return [
        { d: 'M66 124 C60 -18 330 -18 324 124 L306 124 C310 6 80 6 84 124 Z', fill: c },
        { d: ell(66, 128, 24, 36), fill: c },
        { d: ell(324, 128, 24, 36), fill: c },
        { d: ell(72, 128, 12, 24), fill: a },
        { d: ell(318, 128, 12, 24), fill: a },
      ];
    case 'headband':
      return [
        { d: 'M88 54 C130 32 260 32 302 54 L300 74 C260 54 130 54 90 74 Z', fill: c },
        { d: 'M180 38 h30 v18 h-30 Z', fill: a },
      ];
    case 'bandana':
      return [
        { d: 'M86 54 C130 32 260 32 304 54 L302 74 C260 54 130 54 88 74 Z', fill: c },
        { d: 'M298 58 L344 44 L338 64 Z', fill: c },
        { d: 'M300 66 L340 84 L330 94 Z', fill: s },
      ];
    case 'earmuffs':
      return [
        { d: 'M80 120 C68 -8 322 -8 310 120 L296 120 C300 8 90 8 94 120 Z', fill: a },
        { d: circ(70, 126, 30), fill: c },
        { d: circ(320, 126, 30), fill: c },
        { d: circ(62, 116, 10), fill: '#FFFFFF', opacity: 0.35 },
        { d: circ(312, 116, 10), fill: '#FFFFFF', opacity: 0.35 },
      ];
    case 'goggles':
      return [
        { d: 'M74 64 C130 42 260 42 316 64 L314 80 C260 60 130 60 76 80 Z', fill: '#2B2D42' },
        { d: rect(112, 30, 80, 44, 20), fill: c },
        { d: rect(198, 30, 80, 44, 20), fill: c },
        { d: rect(120, 38, 64, 28, 14), fill: a },
        { d: rect(206, 38, 64, 28, 14), fill: a },
        { d: rect(130, 42, 20, 8, 4), fill: '#FFFFFF', opacity: 0.6 },
        { d: rect(216, 42, 20, 8, 4), fill: '#FFFFFF', opacity: 0.6 },
      ];
    case 'aviator':
      return [
        { d: 'M90 74 C82 -20 308 -20 300 74 C280 62 110 62 90 74 Z', fill: c },
        { d: 'M84 66 h30 v58 a15 15 0 0 1 -30 0 Z', fill: c },
        { d: 'M276 66 h30 v58 a15 15 0 0 1 -30 0 Z', fill: c },
        { d: rect(100, 4, 190, 12, 6), fill: '#2B2D42' },
        { d: circ(160, 10, 22), fill: '#C9A227' },
        { d: circ(230, 10, 22), fill: '#C9A227' },
        { d: circ(160, 10, 15), fill: a },
        { d: circ(230, 10, 15), fill: a },
      ];
    case 'pith':
      return [
        { d: 'M116 42 C116 -24 274 -24 274 42 Z', fill: c },
        { d: rect(116, 26, 158, 12), fill: a },
        { d: 'M76 40 C76 28 314 28 314 40 C314 56 76 56 76 40 Z', fill: s },
        { d: circ(195, -16, 7), fill: s },
      ];
    case 'conductor':
      return [
        { d: 'M112 44 L118 -6 h154 l6 50 Z', fill: c },
        { d: rect(112, 26, 166, 10), fill: a },
        { d: circ(195, 8, 9), fill: a },
        { d: 'M110 40 C150 58 240 58 280 40 L276 56 C240 70 150 70 114 56 Z', fill: '#1F2433' },
      ];
    case 'captain':
      return [
        { d: 'M104 30 C96 -12 294 -12 286 30 Z', fill: '#FFFFFF' },
        { d: rect(112, 22, 166, 22), fill: c },
        { d: rect(112, 26, 166, 4), fill: a },
        { d: circ(195, 12, 10), fill: a },
        { d: 'M110 40 C150 58 240 58 280 40 L276 56 C240 70 150 70 114 56 Z', fill: '#1F2433' },
      ];
    case 'nightcap':
      return [
        { d: 'M108 48 C118 0 214 -30 300 -24 C336 -16 340 18 320 34 C300 14 262 4 282 48 Z', fill: c },
        { d: 'M200 -12 l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1Z', fill: a },
        { d: circ(322, 34, 16), fill: '#FFFFFF' },
        { d: rect(100, 38, 190, 18, 9), fill: '#FFFFFF' },
      ];
    case 'jester':
      return [
        { d: 'M124 44 C104 4 72 -10 52 2 C76 6 98 22 140 36 Z', fill: c },
        { d: 'M266 44 C286 4 318 -10 338 2 C314 6 292 22 250 36 Z', fill: a },
        { d: 'M160 42 C168 -6 190 -34 222 -36 C214 -10 224 12 232 42 Z', fill: a },
        { d: circ(52, 4, 9), fill: '#FACC15' },
        { d: circ(338, 4, 9), fill: '#FACC15' },
        { d: circ(222, -36, 9), fill: '#FACC15' },
        { d: rect(108, 34, 87, 18), fill: a },
        { d: rect(195, 34, 87, 18), fill: c },
      ];
    case 'fedora':
      return [
        { d: 'M130 38 C126 -10 160 -20 195 -6 C230 -20 264 -10 260 38 Z', fill: c },
        { d: rect(130, 24, 130, 12), fill: a },
        { d: 'M78 36 C110 52 280 52 312 36 C314 50 280 60 195 60 C110 60 76 50 78 36 Z', fill: s },
      ];
    case 'gradcap':
      return [
        { d: 'M128 22 C128 54 262 54 262 22 Z', fill: c },
        { d: 'M195 -26 L314 6 L195 38 L76 6 Z', fill: c },
        { d: 'M195 -26 L314 6 L195 38 L76 6 Z', fill: '#FFFFFF', opacity: 0.08 },
        { d: circ(195, 6, 6), fill: a },
        { d: 'M195 4 L292 18 L292 54 L298 54 L298 14 L195 0 Z', fill: a },
        { d: rect(288, 50, 14, 22, 3), fill: a },
      ];
    case 'antenna':
      return [
        { d: 'M86 54 C130 32 260 32 304 54 L302 70 C260 50 130 50 88 70 Z', fill: c },
        { d: 'M140 42 L118 -10 L126 -14 L148 40 Z', fill: c },
        { d: 'M250 42 L272 -10 L264 -14 L242 40 Z', fill: c },
        { d: circ(120, -16, 13), fill: a },
        { d: circ(270, -16, 13), fill: a },
      ];
    case 'bow':
      return [
        { d: 'M236 22 C214 -18 172 -10 182 20 C172 50 214 58 236 22 Z', fill: c },
        { d: 'M236 22 C258 -18 300 -10 290 20 C300 50 258 58 236 22 Z', fill: c },
        { d: circ(236, 22, 12), fill: s },
      ];
    case 'ears':
      return [
        { d: 'M96 52 C130 30 260 30 294 52 L292 64 C260 44 130 44 98 64 Z', fill: s },
        { d: circ(126, 14, 28), fill: c },
        { d: circ(264, 14, 28), fill: c },
        { d: circ(126, 16, 15), fill: a },
        { d: circ(264, 16, 15), fill: a },
      ];
    case 'headlamp':
      return [
        { d: 'M78 62 C130 40 260 40 312 62 L310 80 C260 60 130 60 80 80 Z', fill: c },
        { d: rect(170, 28, 50, 36, 10), fill: '#5B6478' },
        { d: circ(195, 46, 13), fill: a },
        { d: circ(191, 42, 4), fill: '#FFFFFF' },
      ];
    case 'knight':
      return [
        { d: 'M94 82 C86 -22 304 -22 296 82 C276 66 114 66 94 82 Z', fill: c },
        { d: rect(186, -16, 18, 80, 6), fill: shade(c, 0.85) },
        { d: 'M195 -16 C188 -40 232 -44 254 -30 C232 -30 216 -22 206 -8 Z', fill: a },
        { d: 'M84 70 h26 v44 a13 13 0 0 1 -26 0 Z', fill: s },
        { d: 'M280 70 h26 v44 a13 13 0 0 1 -26 0 Z', fill: s },
      ];
    case 'bellhop':
      return [
        { d: 'M140 44 L144 -6 h102 l4 50 Z', fill: c },
        { d: ell(195, -6, 51, 9), fill: s },
        { d: rect(140, 28, 110, 10), fill: a },
        { d: circ(195, 10, 7), fill: a },
      ];
    case 'racehelmet':
      return [
        { d: 'M80 116 C66 -28 324 -28 310 116 C302 64 270 52 195 52 C120 52 88 64 80 116 Z', fill: c },
        { d: 'M182 -18 C186 -19 204 -19 208 -18 L210 54 L180 54 Z', fill: a },
        { d: 'M100 60 C140 40 250 40 290 60 L288 72 C250 54 140 54 102 72 Z', fill: '#2B2D42' },
      ];
    case 'spacehelmet':
      return [
        { d: circ(195, 150, 188), fill: '#BFE3FF', opacity: 0.22 },
        { d: 'M76 96 C96 26 160 -14 228 -18 C164 4 108 44 92 106 Z', fill: '#FFFFFF', opacity: 0.65 },
        { d: circ(290, 70, 10), fill: '#FFFFFF', opacity: 0.6 },
        { d: 'M56 262 C120 300 270 300 334 262 L330 284 C270 320 120 320 60 284 Z', fill: c },
      ];
    case 'flowercrown':
      return [110, 140, 174, 216, 250, 280].flatMap((x, i) => {
        const y = [36, 18, 8, 8, 18, 36][i];
        return [
          { d: circ(x, y, 15), fill: i % 2 ? c : a },
          { d: circ(x, y, 6), fill: '#FACC15' },
        ];
      });
    case 'souwester':
      return [
        { d: 'M118 46 C118 -14 272 -14 272 46 Z', fill: c },
        { d: 'M66 36 C100 28 290 28 324 36 C334 62 302 76 195 76 C88 76 56 62 66 36 Z', fill: s },
        { d: rect(118, 32, 154, 8), fill: a },
      ];
    case 'featherhat':
      return [
        { d: 'M98 50 C120 -10 226 -24 304 30 C250 30 150 40 98 50 Z', fill: c },
        { d: 'M98 50 C150 40 250 30 304 30 L300 40 C250 40 150 50 100 58 Z', fill: s },
        { d: 'M206 4 C236 -38 292 -40 318 -30 C288 -24 254 -8 222 12 Z', fill: a },
      ];
  }
}

/** The Favorites letter tee. */
export function letterTee(letter: string, label: string, color: string): OutfitSpec {
  return { top: 'tee', color, print: letter, label };
}
