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

/** `n` different words, shuffled. */
export function pickWords(n: number): string[] {
  const pool = [...WORDS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
}

export function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
