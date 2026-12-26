// Renders the REAL app Fin (components/characters) wearing each closet outfit to SVG.
// Run: bun run scripts/render-fin-outfits.ts
import { CHARACTER_ART, ART_W, ART_H, MIRROR_X, type Shape, type Ellipse } from '@/components/characters/art';
import { buildOutfit, type OutfitSpec } from '@/components/characters/outfits';
import { GLYPHS } from '@/components/characters/glyphs';
import { mkdirSync, writeFileSync } from 'fs';

const art = CHARACTER_ART.fin;
const SQUARE = ART_H / (860 / 1024);
const OX = (ART_W - SQUARE) / 2;
const OY = (ART_H - SQUARE) / 2;
const VB = `${OX} ${OY} ${SQUARE} ${SQUARE}`;

const paths = (s: Shape[]) => s.map((p) => `<path d="${p.d}" fill="${p.fill}" fill-opacity="${p.opacity ?? 1}"/>`).join('');
const ells = (s: Ellipse[]) => s.map((e) => `<ellipse cx="${e.cx}" cy="${e.cy}" rx="${e.rx}" ry="${e.ry}" fill="${e.fill}"/>`).join('');

function svgFor(spec: OutfitSpec): string {
  const c = buildOutfit(spec);
  const Sx = art.shoulder.x, Sy = art.shoulder.y, Rx = MIRROR_X - art.shoulder.x, rest = art.armRest;
  const e = art.eyes, g = art.glasses;
  const armInner = paths(art.arm) + paths(c.arm);
  const leftArm = `<g transform="rotate(${rest} ${Sx} ${Sy})"><g transform="translate(${Sx} ${Sy})">${armInner}</g></g>`;
  const rightArm = `<g transform="rotate(${-rest} ${Rx} ${Sy})"><g transform="translate(${Rx} ${Sy}) scale(-1 1)">${armInner}</g></g>`;
  const eyes = [e.l, e.r]
    .map((p) => `<ellipse cx="${p.x}" cy="${p.y}" rx="${e.rx}" ry="${e.ry}" fill="${e.color}"/><circle cx="${p.x - 6}" cy="${p.y - 8}" r="6.5" fill="#FFFFFF"/><circle cx="${p.x + 6}" cy="${p.y + 8}" r="2.5" fill="#FFFFFF"/>`)
    .join('');
  const glasses =
    `<g fill="none" stroke="${g.color}" stroke-width="7" stroke-linecap="round"><circle cx="${e.l.x - 1}" cy="${e.l.y}" r="${g.r}"/><circle cx="${e.r.x + 1}" cy="${e.r.y}" r="${g.r}"/><path d="${g.bridge}"/>${g.temples.map((t) => `<path d="${t}"/>`).join('')}</g>` +
    `<path d="M${e.l.x - 31} ${e.l.y - 22} C${e.l.x - 23} ${e.l.y - 32} ${e.l.x - 11} ${e.l.y - 36} ${e.l.x - 1} ${e.l.y - 36}" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<path d="M${e.r.x - 29} ${e.r.y - 22} C${e.r.x - 21} ${e.r.y - 32} ${e.r.x - 9} ${e.r.y - 36} ${e.r.x + 1} ${e.r.y - 36}" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  const texts = c.texts
    .map((t) => `<text x="${t.x}" y="${t.y}" text-anchor="middle" font-family="${t.font === 'fun' ? 'Luckiest Guy, Fredoka' : 'Fredoka'}" font-weight="700" font-size="${t.size}" fill="${t.color}"${t.stroke ? ` stroke="${t.stroke}" stroke-width="5" paint-order="stroke"` : ''}>${t.text}</text>`)
    .join('');
  let glyph = '';
  if (c.glyph) {
    const gi = c.glyph;
    glyph = `<g transform="translate(${gi.x - 12 * gi.scale} ${gi.y - 12 * gi.scale}) scale(${gi.scale})" fill="none" stroke="${gi.color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[gi.key].map((d) => `<path d="${d}"/>`).join('')}</g>`;
  }
  let clip = '';
  if (c.clip) clip = `<defs><clipPath id="cp"><path d="${c.clip}"/></clipPath></defs><g clip-path="url(#cp)">${paths(c.pattern)}</g>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VB}" width="640" height="640">` +
    paths(c.behind) + leftArm + rightArm +
    paths(art.body) + paths(c.body) + clip + paths(c.over) + texts + glyph + ells(art.bodyEllipses) +
    eyes + glasses + paths(art.mouth) + paths(art.face) + paths(c.hat) +
    `</svg>`
  );
}

const OUTFITS: { name: string; spec: OutfitSpec }[] = [
  { name: 'classic-suit', spec: { top: 'suit', color: '#24315C', shirt: '#FFFFFF', accent: '#C62B38', extras: ['tie'], extraColor: '#C62B38' } },
  { name: 'cozy-hoodie', spec: { top: 'hoodie', color: '#4FA3E8', pattern: 'snow', patternColor: '#FFFFFF' } },
  { name: 'explorer', spec: { top: 'trench', color: '#9C7B45', accent: '#6E5431', hat: 'pith', hatColor: '#CBB07A', extras: ['backpack'], extraColor: '#7A5A34' } },
  { name: 'winter-scarf', spec: { top: 'sweater', color: '#2E4272', extras: ['scarf'], extraColor: '#5BA8E0' } },
  { name: 'sports-jersey', spec: { top: 'jersey', color: '#2F6FD0', accent: '#FFFFFF', print: '1', printColor: '#FFFFFF' } },
  { name: 'lab-coat', spec: { top: 'labcoat', color: '#FFFFFF', accent: '#2F6FD0', shirt: '#E6F0FB' } },
];

mkdirSync('marketing/mockups/finsvg', { recursive: true });
for (const o of OUTFITS) {
  writeFileSync(`marketing/mockups/finsvg/${o.name}.svg`, svgFor(o.spec));
  console.log('wrote', o.name);
}
