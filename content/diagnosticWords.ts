// Fixed baseline word list for the Sound Diagnostic Assessment (Phase 10), tagged by
// initial-sound category so results can be broken down by which sound classes gave the most
// trouble — not a clinical instrument, a pattern snapshot for the therapist to act on.
//
// NOTE: the spec text says "24-word list" but the six category lists it provides add up to
// 26 words (Plosives alone lists 6, not 4). Kept all 26 exactly as specified rather than
// guessing which 2 to cut — flag this discrepancy if 24 was actually intended.

export type SoundCategory = 'plosives' | 'fricatives' | 'nasals' | 'vowelInitial' | 'blends' | 'liquids';

export const SOUND_CATEGORY_LABEL: Record<SoundCategory, string> = {
  plosives: 'Plosives',
  fricatives: 'Fricatives',
  nasals: 'Nasals',
  vowelInitial: 'Vowel-initial',
  blends: 'Blends',
  liquids: 'Liquids',
};

export const SOUND_CATEGORY_HINT: Record<SoundCategory, string> = {
  plosives: 'p/b/t/d/k/g — typically hardest onset',
  fricatives: 's/f/v/sh',
  nasals: 'm/n',
  vowelInitial: 'typically easiest',
  blends: 'str/tr/sn/cl — typically hardest',
  liquids: 'l/r',
};

// `emoji` is the kid-facing "picture" for each word — every word here is a concrete, picture-able
// noun a 4-8 year old knows, shown large on the prompt screen so pre-readers can play too.
export type DiagnosticWord = { word: string; category: SoundCategory; emoji: string };

export const DIAGNOSTIC_WORDS: DiagnosticWord[] = [
  { word: 'pencil', category: 'plosives', emoji: '✏️' },
  { word: 'ball', category: 'plosives', emoji: '⚽' },
  { word: 'table', category: 'plosives', emoji: '🪑' },
  { word: 'dog', category: 'plosives', emoji: '🐶' },
  { word: 'cat', category: 'plosives', emoji: '🐱' },
  { word: 'girl', category: 'plosives', emoji: '👧' },

  { word: 'sun', category: 'fricatives', emoji: '☀️' },
  { word: 'fish', category: 'fricatives', emoji: '🐟' },
  { word: 'van', category: 'fricatives', emoji: '🚐' },
  { word: 'shoe', category: 'fricatives', emoji: '👟' },

  { word: 'mouse', category: 'nasals', emoji: '🐭' },
  { word: 'nose', category: 'nasals', emoji: '👃' },
  { word: 'moon', category: 'nasals', emoji: '🌙' },
  { word: 'nest', category: 'nasals', emoji: '🪺' },

  { word: 'apple', category: 'vowelInitial', emoji: '🍎' },
  { word: 'umbrella', category: 'vowelInitial', emoji: '☂️' },
  { word: 'elephant', category: 'vowelInitial', emoji: '🐘' },
  { word: 'ice cream', category: 'vowelInitial', emoji: '🍦' },

  { word: 'star', category: 'blends', emoji: '⭐' },
  { word: 'tree', category: 'blends', emoji: '🌳' },
  { word: 'snake', category: 'blends', emoji: '🐍' },
  { word: 'cloud', category: 'blends', emoji: '☁️' },

  { word: 'lion', category: 'liquids', emoji: '🦁' },
  { word: 'rabbit', category: 'liquids', emoji: '🐰' },
  { word: 'lamp', category: 'liquids', emoji: '💡' },
  { word: 'rain', category: 'liquids', emoji: '🌧️' },
];

export const SOUND_CATEGORIES: SoundCategory[] = ['plosives', 'fricatives', 'nasals', 'vowelInitial', 'blends', 'liquids'];
