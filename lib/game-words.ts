// Practice words for the voice games: short, picturable kid words (no hyphens, no names).

const WORDS = [
  'apple',
  'ball',
  'bear',
  'boat',
  'bus',
  'cake',
  'cat',
  'cookie',
  'cow',
  'cup',
  'dog',
  'duck',
  'egg',
  'fan',
  'fish',
  'frog',
  'goat',
  'hat',
  'horse',
  'jam',
  'juice',
  'kite',
  'leaf',
  'lemon',
  'lion',
  'map',
  'milk',
  'monkey',
  'moon',
  'nest',
  'nose',
  'owl',
  'panda',
  'pig',
  'pizza',
  'queen',
  'rabbit',
  'rain',
  'robot',
  'rocket',
  'seal',
  'sock',
  'soup',
  'star',
  'sun',
  'tiger',
  'toy',
  'train',
  'tree',
  'van',
  'water',
  'web',
  'whale',
  'yak',
  'zebra',
  'zoo',
  'bird',
  'cloud',
  'drum',
  'snow',
  'shell',
  'boot',
  'bike',
  'book',
  'bell',
  'corn',
  'crab',
];

// When a therapist assigns specific words (a sound bank or custom list), every game draws from them
// instead of the default pool. Set before launching a homework game; cleared back Home.
let _active: string[] | null = null;
export function setActiveWords(words: string[] | null): void {
  _active = words && words.length ? words.slice() : null;
}
export function hasActiveWords(): boolean {
  return _active != null;
}

/** `n` words, shuffled. Cycles the pool if it's smaller than n so grids always fill. */
export function pickWords(n: number): string[] {
  const base = _active && _active.length ? _active : WORDS;
  const out: string[] = [];
  while (out.length < n) {
    const pool = [...base];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    out.push(...pool);
  }
  return out.slice(0, n);
}

export function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
