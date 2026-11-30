// Curated word banks per speech sound, grouped by the sound's position in the word
// (initial / medial / final). A clean, common, kid-friendly starter set (~10 per position); meant
// to grow toward ~100 per position over time. Used when a therapist assigns a sound to practice.

export type PhonemePosition = 'initial' | 'medial' | 'final';

export type PhonemeBank = {
  key: string; // stable id
  label: string; // e.g. "S sound"
  example: string; // a one-word example
  initial: string[];
  medial: string[];
  final: string[];
};

export const PHONEME_BANKS: PhonemeBank[] = [
  {
    key: 's', label: 'S sound', example: 'sun',
    initial: ['sun', 'sock', 'soap', 'soup', 'sand', 'seal', 'sink', 'saw', 'sail', 'six'],
    medial: ['pencil', 'basket', 'dinosaur', 'eraser', 'whisper', 'lesson', 'castle', 'messy', 'tissue', 'racer'],
    final: ['bus', 'grass', 'dress', 'house', 'mouse', 'glass', 'class', 'dice', 'ice', 'moss'],
  },
  {
    key: 'z', label: 'Z sound', example: 'zoo',
    initial: ['zebra', 'zoo', 'zipper', 'zero', 'zigzag', 'zone', 'zap', 'zoom', 'zinc', 'zodiac'],
    medial: ['scissors', 'lizard', 'puzzle', 'blizzard', 'dizzy', 'wizard', 'buzzer', 'nozzle', 'desert', 'museum'],
    final: ['buzz', 'nose', 'rose', 'cheese', 'bees', 'keys', 'shoes', 'maze', 'prize', 'fizz'],
  },
  {
    key: 'r', label: 'R sound', example: 'rabbit',
    initial: ['rabbit', 'rain', 'robot', 'rocket', 'ring', 'road', 'rope', 'rat', 'red', 'rug'],
    medial: ['carrot', 'arrow', 'parrot', 'cherry', 'berry', 'zero', 'mirror', 'orange', 'squirrel', 'giraffe'],
    final: ['car', 'star', 'door', 'bear', 'chair', 'four', 'deer', 'floor', 'jar', 'pear'],
  },
  {
    key: 'l', label: 'L sound', example: 'lion',
    initial: ['lion', 'leaf', 'lamp', 'leg', 'lock', 'log', 'lid', 'lime', 'letter', 'ladder'],
    medial: ['balloon', 'yellow', 'pillow', 'color', 'jelly', 'pilot', 'salad', 'melon', 'violin', 'igloo'],
    final: ['ball', 'bell', 'doll', 'seal', 'snail', 'pool', 'owl', 'apple', 'table', 'pencil'],
  },
  {
    key: 'sh', label: 'SH sound', example: 'shoe',
    initial: ['shoe', 'ship', 'shark', 'shell', 'sheep', 'shirt', 'shovel', 'shower', 'shed', 'shop'],
    medial: ['fishing', 'ocean', 'washer', 'cushion', 'machine', 'dishes', 'motion', 'lotion', 'ashes', 'tissue'],
    final: ['fish', 'dish', 'brush', 'wish', 'trash', 'bush', 'leash', 'crash', 'wash', 'cash'],
  },
  {
    key: 'ch', label: 'CH sound', example: 'chair',
    initial: ['chair', 'cheese', 'chicken', 'cherry', 'chin', 'chip', 'chalk', 'church', 'cheek', 'chain'],
    medial: ['teacher', 'kitchen', 'matches', 'catcher', 'pitcher', 'nachos', 'benches', 'hatchet', 'witches', 'armchair'],
    final: ['beach', 'peach', 'watch', 'lunch', 'bench', 'branch', 'couch', 'match', 'torch', 'witch'],
  },
  {
    key: 'th', label: 'TH sound', example: 'thumb',
    initial: ['thumb', 'thin', 'think', 'thick', 'thorn', 'three', 'thread', 'thunder', 'thermos', 'thistle'],
    medial: ['bathtub', 'toothbrush', 'nothing', 'birthday', 'python', 'author', 'panther', 'marathon', 'earthworm', 'healthy'],
    final: ['tooth', 'bath', 'math', 'mouth', 'path', 'moth', 'teeth', 'cloth', 'booth', 'north'],
  },
  {
    key: 'k', label: 'K sound', example: 'cat',
    initial: ['cat', 'key', 'king', 'kite', 'cup', 'car', 'cake', 'cow', 'corn', 'candy'],
    medial: ['monkey', 'cookie', 'bucket', 'rocket', 'pumpkin', 'blanket', 'basket', 'jacket', 'pocket', 'napkin'],
    final: ['book', 'duck', 'sock', 'clock', 'truck', 'snake', 'lake', 'cake', 'rock', 'milk'],
  },
  {
    key: 'g', label: 'G sound', example: 'goat',
    initial: ['goat', 'girl', 'gum', 'gate', 'game', 'gift', 'ghost', 'garden', 'gorilla', 'goose'],
    medial: ['tiger', 'wagon', 'dragon', 'sugar', 'magnet', 'finger', 'eagle', 'bugle', 'igloo', 'maggot'],
    final: ['dog', 'pig', 'bug', 'frog', 'flag', 'bag', 'egg', 'leg', 'rug', 'mug'],
  },
  {
    key: 'f', label: 'F sound', example: 'fish',
    initial: ['fish', 'fan', 'fox', 'fire', 'foot', 'farm', 'feather', 'fork', 'four', 'frog'],
    medial: ['elephant', 'muffin', 'coffee', 'telephone', 'sofa', 'dolphin', 'trophy', 'waffle', 'giraffe', 'confetti'],
    final: ['leaf', 'roof', 'cuff', 'scarf', 'wolf', 'knife', 'laugh', 'chef', 'half', 'life'],
  },
  {
    key: 'v', label: 'V sound', example: 'van',
    initial: ['van', 'vase', 'vest', 'violin', 'vacuum', 'village', 'volcano', 'vine', 'voice', 'vegetable'],
    medial: ['oven', 'seven', 'river', 'driver', 'shovel', 'cover', 'beaver', 'clover', 'gravel', 'travel'],
    final: ['five', 'cave', 'dove', 'glove', 'stove', 'wave', 'hive', 'give', 'love', 'move'],
  },
  {
    key: 'b', label: 'B sound', example: 'ball',
    initial: ['ball', 'bear', 'bus', 'boat', 'book', 'bird', 'bee', 'box', 'banana', 'bread'],
    medial: ['rabbit', 'baby', 'robot', 'ribbon', 'zebra', 'table', 'bubble', 'cabin', 'lobster', 'number'],
    final: ['crab', 'web', 'cub', 'tub', 'cab', 'globe', 'robe', 'cube', 'knob', 'club'],
  },
  {
    key: 'p', label: 'P sound', example: 'pig',
    initial: ['pig', 'pan', 'pen', 'pie', 'pot', 'pizza', 'panda', 'pencil', 'puppy', 'popcorn'],
    medial: ['apple', 'happy', 'zipper', 'paper', 'napkin', 'hippo', 'spider', 'diaper', 'slipper', 'puppet'],
    final: ['cup', 'map', 'cap', 'top', 'mop', 'sheep', 'soap', 'jeep', 'rope', 'lamp'],
  },
  {
    key: 't', label: 'T sound', example: 'top',
    initial: ['top', 'toy', 'ten', 'tent', 'table', 'tiger', 'turtle', 'tomato', 'towel', 'tooth'],
    medial: ['water', 'butter', 'letter', 'guitar', 'potato', 'mitten', 'button', 'kitten', 'winter', 'pretzel'],
    final: ['cat', 'hat', 'boat', 'goat', 'kite', 'net', 'pot', 'foot', 'gate', 'robot'],
  },
  {
    key: 'd', label: 'D sound', example: 'dog',
    initial: ['dog', 'duck', 'doll', 'door', 'dig', 'desk', 'deer', 'dish', 'dad', 'dinosaur'],
    medial: ['ladder', 'spider', 'pudding', 'window', 'body', 'radio', 'soda', 'medal', 'cider', 'ladybug'],
    final: ['bed', 'red', 'sled', 'bird', 'road', 'hand', 'cloud', 'bread', 'food', 'seed'],
  },
  {
    key: 'm', label: 'M sound', example: 'moon',
    initial: ['moon', 'mop', 'map', 'milk', 'mouse', 'monkey', 'mitten', 'mug', 'man', 'mountain'],
    medial: ['hammer', 'camel', 'lemon', 'summer', 'tomato', 'camera', 'drummer', 'swimmer', 'salmon', 'hamster'],
    final: ['drum', 'ham', 'gum', 'broom', 'worm', 'room', 'jam', 'time', 'home', 'farm'],
  },
  {
    key: 'n', label: 'N sound', example: 'nose',
    initial: ['nose', 'net', 'nut', 'nail', 'nest', 'nine', 'needle', 'noodle', 'napkin', 'nurse'],
    medial: ['banana', 'peanut', 'dinner', 'tuna', 'planet', 'honey', 'bunny', 'pony', 'snowman', 'window'],
    final: ['sun', 'moon', 'pan', 'ten', 'bun', 'rain', 'train', 'bone', 'coin', 'spoon'],
  },
];

export const PHONEME_BY_KEY: Record<string, PhonemeBank> = Object.fromEntries(
  PHONEME_BANKS.map((p) => [p.key, p])
);

/** All words for a sound (every position), de-duplicated. */
export function wordsForSound(key: string): string[] {
  const b = PHONEME_BY_KEY[key];
  if (!b) return [];
  return [...new Set([...b.initial, ...b.medial, ...b.final])];
}
