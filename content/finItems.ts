// Unlockable Fin cosmetics for Fin's Closet (app/closet.tsx) and the Rewards screen.
//
// Each wearable maps to a real fragment of the SVG outfit engine (components/characters/outfits.ts)
// via `outfit`, so equipped items render on the actual vector Fin — not an emoji overlay. `icon` is
// a small emoji used only for the grid chips (and the legacy image Fin). `category` doubles as the
// equip SLOT: Fin wears at most one of each category at a time, and each category writes a DISJOINT
// set of OutfitSpec fields so they never fight:
//   hat → hat/hatColor · top → top · color → color (body) · pattern → pattern/patternColor ·
//   accessory → extras[] · background → closet backdrop only (no outfit field).

import type { OutfitSpec } from '@/components/characters/outfits';

export type FinItemCategory = 'hat' | 'top' | 'color' | 'pattern' | 'accessory' | 'background';

export type FinItem = {
  key: string;
  category: FinItemCategory;
  name: string;
  cost: number;
  icon: string;
  /** Fragment merged onto the base outfit when equipped (wearables only). */
  outfit?: Partial<OutfitSpec>;
  /** Closet-preview backdrop gradient (background items only). */
  bg?: [string, string];
};

export const FIN_ITEM_CATEGORY_LABELS: Record<FinItemCategory, string> = {
  hat: 'Hats',
  top: 'Outfits',
  color: 'Colors',
  pattern: 'Patterns',
  accessory: 'Accessories',
  background: 'Scenes',
};

export const FIN_ITEM_CATEGORIES: FinItemCategory[] = ['hat', 'top', 'color', 'pattern', 'accessory', 'background'];

export const FIN_ITEMS: FinItem[] = [
  // ---- Hats ------------------------------------------------------------- (legacy keys kept)
  { key: 'hat-winter-beanie', category: 'hat', name: 'Winter Beanie', cost: 15, icon: '🧢', outfit: { hat: 'beanie', hatColor: '#5BA8E0' } },
  { key: 'hat-party', category: 'hat', name: 'Party Hat', cost: 20, icon: '🎉', outfit: { hat: 'party' } },
  { key: 'hat-headphones', category: 'hat', name: 'Headphones', cost: 40, icon: '🎧', outfit: { hat: 'headphones' } },
  { key: 'hat-gradcap', category: 'hat', name: 'Grad Cap', cost: 30, icon: '🎓', outfit: { hat: 'gradcap' } },
  { key: 'hat-ears', category: 'hat', name: 'Bear Ears', cost: 25, icon: '🐻', outfit: { hat: 'ears', hatColor: '#8B5A2B' } },
  { key: 'hat-flowercrown', category: 'hat', name: 'Flower Crown', cost: 35, icon: '🌸', outfit: { hat: 'flowercrown' } },
  { key: 'hat-cowboy', category: 'hat', name: 'Cowboy Hat', cost: 45, icon: '🤠', outfit: { hat: 'cowboy', hatColor: '#B5793B' } },
  { key: 'hat-pirate', category: 'hat', name: 'Pirate Hat', cost: 50, icon: '🏴‍☠️', outfit: { hat: 'pirate' } },
  { key: 'hat-wizard', category: 'hat', name: 'Wizard Hat', cost: 55, icon: '🧙', outfit: { hat: 'wizard', hatColor: '#7C5CF5' } },
  { key: 'hat-crown', category: 'hat', name: 'Gold Crown', cost: 80, icon: '👑', outfit: { hat: 'crown', hatColor: '#F5C542' } },
  { key: 'hat-space', category: 'hat', name: 'Space Helmet', cost: 90, icon: '🚀', outfit: { hat: 'spacehelmet' } },

  // ---- Outfits (tops) --------------------------------------------------
  { key: 'top-suit', category: 'top', name: 'Classic Suit', cost: 50, icon: '🤵', outfit: { top: 'suit', color: '#24315C', shirt: '#FFFFFF', accent: '#C62B38', extras: ['tie'], extraColor: '#C62B38' } },
  { key: 'top-hoodie', category: 'top', name: 'Cozy Hoodie', cost: 30, icon: '🧥', outfit: { top: 'hoodie', color: '#4FA3E8', pattern: 'snow', patternColor: '#FFFFFF' } },
  { key: 'top-explorer', category: 'top', name: 'Explorer', cost: 45, icon: '🧭', outfit: { top: 'trench', color: '#9C7B45', accent: '#6E5431', hat: 'pith', hatColor: '#CBB07A', extras: ['backpack'], extraColor: '#7A5A34' } },
  { key: 'top-winter', category: 'top', name: 'Winter Scarf', cost: 30, icon: '🧣', outfit: { top: 'sweater', color: '#2E4272', extras: ['scarf'], extraColor: '#5BA8E0' } },
  { key: 'top-jersey', category: 'top', name: 'Sports Jersey', cost: 35, icon: '🏀', outfit: { top: 'jersey', color: '#2F6FD0', accent: '#FFFFFF', print: '1', printColor: '#FFFFFF' } },
  { key: 'top-labcoat', category: 'top', name: 'Lab Coat', cost: 45, icon: '🥼', outfit: { top: 'labcoat', color: '#FFFFFF', accent: '#2F6FD0', shirt: '#E6F0FB' } },
  { key: 'top-tee', category: 'top', name: 'Classic Tee', cost: 10, icon: '👕', outfit: { top: 'tee', color: '#5BB3F0' } },
  { key: 'top-overalls', category: 'top', name: 'Overalls', cost: 25, icon: '👖', outfit: { top: 'overalls', color: '#4F6DD6' } },
  { key: 'top-gi', category: 'top', name: 'Karate Gi', cost: 40, icon: '🥋', outfit: { top: 'gi', color: '#FFFFFF' } },
  { key: 'top-raincoat', category: 'top', name: 'Raincoat', cost: 30, icon: '🧥', outfit: { top: 'raincoat', color: '#F5C542' } },
  { key: 'top-spacesuit', category: 'top', name: 'Space Suit', cost: 90, icon: '👨‍🚀', outfit: { top: 'spacesuit', color: '#E7ECF5' } },

  // ---- Colors (recolor the current outfit) -----------------------------
  { key: 'color-red', category: 'color', name: 'Red', cost: 10, icon: '❤️', outfit: { color: '#E63946' } },
  { key: 'color-orange', category: 'color', name: 'Orange', cost: 10, icon: '🧡', outfit: { color: '#F97316' } },
  { key: 'color-yellow', category: 'color', name: 'Yellow', cost: 10, icon: '💛', outfit: { color: '#F59E0B' } },
  { key: 'color-green', category: 'color', name: 'Green', cost: 10, icon: '💚', outfit: { color: '#22C55E' } },
  { key: 'color-teal', category: 'color', name: 'Teal', cost: 10, icon: '🩵', outfit: { color: '#14B8A6' } },
  { key: 'color-purple', category: 'color', name: 'Purple', cost: 10, icon: '💜', outfit: { color: '#7C5CF5' } },
  { key: 'color-pink', category: 'color', name: 'Pink', cost: 10, icon: '💗', outfit: { color: '#EC4899' } },

  // ---- Patterns --------------------------------------------------------
  { key: 'pattern-stripes', category: 'pattern', name: 'Stripes', cost: 20, icon: '🦓', outfit: { pattern: 'stripes', patternColor: '#FFFFFF' } },
  { key: 'pattern-dots', category: 'pattern', name: 'Polka Dots', cost: 20, icon: '🔴', outfit: { pattern: 'dots', patternColor: '#FFFFFF' } },
  { key: 'pattern-snow', category: 'pattern', name: 'Snowflakes', cost: 25, icon: '❄️', outfit: { pattern: 'snow', patternColor: '#FFFFFF' } },
  { key: 'pattern-stars', category: 'pattern', name: 'Stars', cost: 30, icon: '✨', outfit: { pattern: 'stars', patternColor: '#F5C542' } },
  { key: 'pattern-hearts', category: 'pattern', name: 'Hearts', cost: 30, icon: '💗', outfit: { pattern: 'hearts', patternColor: '#F9A8D4' } },
  { key: 'pattern-camo', category: 'pattern', name: 'Camo', cost: 35, icon: '🌿', outfit: { pattern: 'camo' } },
  { key: 'pattern-rainbow', category: 'pattern', name: 'Rainbow', cost: 40, icon: '🌈', outfit: { pattern: 'rainbow' } },

  // ---- Accessories (extras) -------------------------------------------- (legacy keys kept)
  { key: 'accessory-scarf', category: 'accessory', name: 'Scarf', cost: 15, icon: '🧣', outfit: { extras: ['scarf'] } },
  { key: 'accessory-bowtie', category: 'accessory', name: 'Bow Tie', cost: 20, icon: '🎀', outfit: { extras: ['bowtie'] } },
  { key: 'accessory-tie', category: 'accessory', name: 'Necktie', cost: 20, icon: '👔', outfit: { extras: ['tie'] } },
  { key: 'accessory-whistle', category: 'accessory', name: 'Coach Whistle', cost: 25, icon: '🎽', outfit: { extras: ['whistle'] } },
  { key: 'accessory-medal', category: 'accessory', name: 'Gold Medal', cost: 30, icon: '🥇', outfit: { extras: ['medal'] } },
  { key: 'accessory-backpack', category: 'accessory', name: 'Backpack', cost: 35, icon: '🎒', outfit: { extras: ['backpack'] } },
  { key: 'accessory-cape', category: 'accessory', name: 'Hero Cape', cost: 50, icon: '🦸', outfit: { extras: ['cape'], extraColor: '#E63946' } },

  // ---- Scenes (closet backdrop) ---------------------------------------- (legacy keys kept)
  { key: 'background-meadow', category: 'background', name: 'Meadow', cost: 35, icon: '🌼', bg: ['#9BE0B0', '#E8F8EE'] },
  { key: 'background-sunset', category: 'background', name: 'Sunset', cost: 40, icon: '🌅', bg: ['#F6A35C', '#F26D6D'] },
  { key: 'background-aurora', category: 'background', name: 'Aurora Sky', cost: 50, icon: '🌌', bg: ['#2B2D6E', '#6D4AA0'] },
  { key: 'background-village', category: 'background', name: 'Snowy Village', cost: 70, icon: '🏘️', bg: ['#A9C7E8', '#E8F1FB'] },
  { key: 'background-space', category: 'background', name: 'Outer Space', cost: 80, icon: '🪐', bg: ['#0E1030', '#3A2E7A'] },
  { key: 'background-ice-cave', category: 'background', name: 'Ice Cave', cost: 90, icon: '🧊', bg: ['#6FD3E8', '#BEEAF4'] },
];

export function findFinItem(key: string): FinItem | undefined {
  return FIN_ITEMS.find((item) => item.key === key);
}

/** The outfit Fin wears when the player has equipped at least one wearable but no `top` of their
 *  own — a friendly blue tee for cosmetics to layer onto. */
export const BASE_FIN_OUTFIT: OutfitSpec = { top: 'tee', color: '#5BB3F0', accent: '#FFFFFF' };

const WEARABLE_SLOTS: FinItemCategory[] = ['top', 'color', 'pattern', 'hat', 'accessory'];

/** Merge every equipped wearable into one OutfitSpec (over BASE_FIN_OUTFIT), or null when nothing
 *  wearable is equipped (so callers can fall back to Fin's default look). Applied top→color→
 *  pattern→hat→accessory so a chosen Color overrides a top's built-in color, etc. */
export function buildEquippedOutfit(equipped: Partial<Record<FinItemCategory, string>>): OutfitSpec | null {
  const keys = WEARABLE_SLOTS.map((slot) => equipped[slot]).filter((k): k is string => !!k);
  if (keys.length === 0) return null;
  let spec: OutfitSpec = { ...BASE_FIN_OUTFIT };
  for (const slot of WEARABLE_SLOTS) {
    const key = equipped[slot];
    if (!key) continue;
    const frag = findFinItem(key)?.outfit;
    if (!frag) continue;
    const extras = frag.extras ? [...(spec.extras ?? []), ...frag.extras] : spec.extras;
    spec = { ...spec, ...frag, extras };
  }
  return spec;
}

/** The outfit to preview ONE catalog item on a mini Fin: base tee + that item's own fragment, so
 *  each closet card shows the real vector Fin actually wearing the item (not an emoji). Items with
 *  no wearable fragment (scenes) fall back to the plain base look. */
export function outfitForItem(item: FinItem): OutfitSpec {
  if (!item.outfit) return { ...BASE_FIN_OUTFIT };
  const extras = item.outfit.extras ? [...(BASE_FIN_OUTFIT.extras ?? []), ...item.outfit.extras] : BASE_FIN_OUTFIT.extras;
  return { ...BASE_FIN_OUTFIT, ...item.outfit, extras };
}

/** Closet backdrop gradient for the equipped scene, or null for the default. */
export function backgroundGradientForEquipped(equipped: Partial<Record<FinItemCategory, string>>): [string, string] | null {
  const key = equipped.background;
  return (key && findFinItem(key)?.bg) || null;
}
