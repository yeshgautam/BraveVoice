// The sounds of English — the 44 phonemes (consonants, short/long vowels, r-controlled, diphthongs)
// plus common consonant blends. Sound METADATA (label, example, category) lives here; the big word
// banks (initial/medial/final, hundreds of common words each) are generated from the CMU dict into
// phoneme-words-data.ts (regenerate with: node scripts/gen-phoneme-words.mjs).

import { PHONEME_WORDS, WordBank } from './phoneme-words-data';

export type PhonemePosition = 'initial' | 'medial' | 'final';
export type PhonemeGroup =
  | 'Consonants'
  | 'Short vowels'
  | 'Long vowels'
  | 'R-controlled'
  | 'Diphthongs'
  | 'Blends';

export type PhonemeBank = {
  key: string;
  label: string;
  example: string;
  group: PhonemeGroup;
  initial: string[];
  medial: string[];
  final: string[];
};

type Meta = { key: string; label: string; example: string; group: PhonemeGroup };

const META: Meta[] = [
  // Consonants (24, incl. digraphs)
  { key: 'b', label: 'B · ball', example: 'ball', group: 'Consonants' },
  { key: 'd', label: 'D · dog', example: 'dog', group: 'Consonants' },
  { key: 'f', label: 'F · fan', example: 'fan', group: 'Consonants' },
  { key: 'g', label: 'G · grapes', example: 'grapes', group: 'Consonants' },
  { key: 'h', label: 'H · hat', example: 'hat', group: 'Consonants' },
  { key: 'j', label: 'J · jam', example: 'jam', group: 'Consonants' },
  { key: 'k', label: 'K · kite', example: 'kite', group: 'Consonants' },
  { key: 'l', label: 'L · leaf', example: 'leaf', group: 'Consonants' },
  { key: 'm', label: 'M · monkey', example: 'monkey', group: 'Consonants' },
  { key: 'n', label: 'N · nest', example: 'nest', group: 'Consonants' },
  { key: 'ng', label: 'NG · ring', example: 'ring', group: 'Consonants' },
  { key: 'p', label: 'P · pig', example: 'pig', group: 'Consonants' },
  { key: 'r', label: 'R · robot', example: 'robot', group: 'Consonants' },
  { key: 's', label: 'S · sun', example: 'sun', group: 'Consonants' },
  { key: 't', label: 'T · tap', example: 'tap', group: 'Consonants' },
  { key: 'v', label: 'V · van', example: 'van', group: 'Consonants' },
  { key: 'w', label: 'W · web', example: 'web', group: 'Consonants' },
  { key: 'y', label: 'Y · yo-yo', example: 'yo-yo', group: 'Consonants' },
  { key: 'z', label: 'Z · zebra', example: 'zebra', group: 'Consonants' },
  { key: 'zh', label: 'ZH · treasure', example: 'treasure', group: 'Consonants' },
  { key: 'ch', label: 'CH · cheese', example: 'cheese', group: 'Consonants' },
  { key: 'sh', label: 'SH · shark', example: 'shark', group: 'Consonants' },
  { key: 'th', label: 'TH (unvoiced) · thumb', example: 'thumb', group: 'Consonants' },
  { key: 'th-voiced', label: 'TH (voiced) · feather', example: 'feather', group: 'Consonants' },
  // Short vowels (6)
  { key: 'short-a', label: 'Short A · cat', example: 'cat', group: 'Short vowels' },
  { key: 'short-e', label: 'Short E · egg', example: 'egg', group: 'Short vowels' },
  { key: 'short-i', label: 'Short I · igloo', example: 'igloo', group: 'Short vowels' },
  { key: 'short-o', label: 'Short O · orange', example: 'orange', group: 'Short vowels' },
  { key: 'short-u', label: 'Short U · mug', example: 'mug', group: 'Short vowels' },
  { key: 'oo-short', label: 'Short OO · book', example: 'book', group: 'Short vowels' },
  // Long vowels (6)
  { key: 'long-a', label: 'Long A · snail', example: 'snail', group: 'Long vowels' },
  { key: 'long-e', label: 'Long E · bee', example: 'bee', group: 'Long vowels' },
  { key: 'long-i', label: 'Long I · spider', example: 'spider', group: 'Long vowels' },
  { key: 'long-o', label: 'Long O · boat', example: 'boat', group: 'Long vowels' },
  { key: 'oo-long', label: 'Long OO · moon', example: 'moon', group: 'Long vowels' },
  { key: 'long-u', label: 'Long U · uniform', example: 'uniform', group: 'Long vowels' },
  // R-controlled (6)
  { key: 'air', label: 'AIR · chair', example: 'chair', group: 'R-controlled' },
  { key: 'ar', label: 'AR · car', example: 'car', group: 'R-controlled' },
  { key: 'er', label: 'ER · bird', example: 'bird', group: 'R-controlled' },
  { key: 'or', label: 'OR · fork', example: 'fork', group: 'R-controlled' },
  { key: 'ear', label: 'EAR · ear', example: 'ear', group: 'R-controlled' },
  { key: 'ure', label: 'URE · cure', example: 'cure', group: 'R-controlled' },
  // Diphthongs / other (4)
  { key: 'oi', label: 'OI · coin', example: 'coin', group: 'Diphthongs' },
  { key: 'ow', label: 'OW · cow', example: 'cow', group: 'Diphthongs' },
  { key: 'aw', label: 'AW · paw', example: 'paw', group: 'Diphthongs' },
  { key: 'schwa', label: 'Schwa · ladder', example: 'ladder', group: 'Diphthongs' },
  // Blends (bonus)
  { key: 'bl', label: 'BL blend · blue', example: 'blue', group: 'Blends' },
  { key: 'cl', label: 'CL blend · clock', example: 'clock', group: 'Blends' },
  { key: 'fl', label: 'FL blend · flag', example: 'flag', group: 'Blends' },
  { key: 'gl', label: 'GL blend · glue', example: 'glue', group: 'Blends' },
  { key: 'pl', label: 'PL blend · plane', example: 'plane', group: 'Blends' },
  { key: 'sl', label: 'SL blend · slide', example: 'slide', group: 'Blends' },
  { key: 'br', label: 'BR blend · brick', example: 'brick', group: 'Blends' },
  { key: 'cr', label: 'CR blend · crab', example: 'crab', group: 'Blends' },
  { key: 'dr', label: 'DR blend · drum', example: 'drum', group: 'Blends' },
  { key: 'fr', label: 'FR blend · frog', example: 'frog', group: 'Blends' },
  { key: 'gr', label: 'GR blend · green', example: 'green', group: 'Blends' },
  { key: 'pr', label: 'PR blend · prince', example: 'prince', group: 'Blends' },
  { key: 'tr', label: 'TR blend · train', example: 'train', group: 'Blends' },
  { key: 'sk', label: 'SK blend · skate', example: 'skate', group: 'Blends' },
  { key: 'sm', label: 'SM blend · smile', example: 'smile', group: 'Blends' },
  { key: 'sn', label: 'SN blend · snake', example: 'snake', group: 'Blends' },
  { key: 'sp', label: 'SP blend · spider', example: 'spider', group: 'Blends' },
  { key: 'st', label: 'ST blend · star', example: 'star', group: 'Blends' },
  { key: 'sw', label: 'SW blend · swing', example: 'swing', group: 'Blends' },
  { key: 'tw', label: 'TW blend · twins', example: 'twins', group: 'Blends' },
  { key: 'qu', label: 'QU blend · queen', example: 'queen', group: 'Blends' },
  { key: 'spl', label: 'SPL blend · splash', example: 'splash', group: 'Blends' },
  { key: 'spr', label: 'SPR blend · spring', example: 'spring', group: 'Blends' },
  { key: 'str', label: 'STR blend · street', example: 'street', group: 'Blends' },
  { key: 'scr', label: 'SCR blend · scream', example: 'scream', group: 'Blends' },
];

const EMPTY: WordBank = { initial: [], medial: [], final: [] };

export const PHONEME_BANKS: PhonemeBank[] = META.map((m) => {
  const w = PHONEME_WORDS[m.key] ?? EMPTY;
  return { ...m, initial: w.initial, medial: w.medial, final: w.final };
});

export const PHONEME_GROUPS: PhonemeGroup[] = [
  'Consonants',
  'Short vowels',
  'Long vowels',
  'R-controlled',
  'Diphthongs',
  'Blends',
];

export const PHONEME_BY_KEY: Record<string, PhonemeBank> = Object.fromEntries(
  PHONEME_BANKS.map((p) => [p.key, p])
);

/** Every word across every sound bank, de-duplicated and sorted — the full practice inventory. */
export const ALL_WORDS: string[] = [
  ...new Set(PHONEME_BANKS.flatMap((p) => [...p.initial, ...p.medial, ...p.final])),
].sort();

/** All words for a sound (every position), de-duplicated. */
export function wordsForSound(key: string): string[] {
  const b = PHONEME_BY_KEY[key];
  if (!b) return [];
  return [...new Set([...b.initial, ...b.medial, ...b.final])];
}
