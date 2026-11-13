// The game list (not built yet — only names, how each one uses speech, Fin's outfit for it and
// its badge). Listed in the order they were planned; no difficulty labels.

import type { GlyphKey } from '@/components/characters/glyphs';
import type { OutfitSpec } from '@/components/characters/outfits';

export type BadgeShape = 'circle' | 'shield' | 'hexagon' | 'star' | 'ribbon' | 'square';
export type BadgeSpec = { shape: BadgeShape; colors: readonly [string, string]; glyph?: GlyphKey; text?: string };

export type GameInfo = {
  id: string;
  n: number;
  name: string;
  how: string;
  outfit: OutfitSpec;
  badge: BadgeSpec;
  /** Premium games show a lock until unlocked. */
  premium?: boolean;
};

// palette
const RED = '#E5484D';
const ORANGE = '#F97316';
const YELLOW = '#FACC15';
const GOLD = '#F2B705';
const GREEN = '#22A55B';
const LIME = '#84CC16';
const TEAL = '#14B8A6';
const SKY = '#38BDF8';
const BLUE = '#3B82F6';
const NAVY = '#24345F';
const PURPLE = '#8B5CF6';
const PINK = '#EC4899';
const BROWN = '#9A6234';
const KHAKI = '#C8AE7D';
const BLACK = '#262A36';
const WHITE = '#F7F8FB';
const CREAM = '#FFF3D6';

type Row = [name: string, how: string, outfit: OutfitSpec, badge: BadgeSpec];

// The games — one of each kind from the reference game sites (themed repeats like Easter /
// Halloween / Christmas versions are listed once), each made voice-first: the child says words
// out loud to play.
const ROWS: Row[] = [
  [
    'Tic-Tac-Toe',
    'Say the word on a square to claim it. Get 3 in a line first!',
    { top: 'tee', color: RED, print: 'XO', hat: 'cap', hatColor: BLUE, hatAccent: WHITE },
    { shape: 'square', colors: ['#FF7A7F', RED], glyph: 'xo' },
  ],
  [
    'Four-in-a-Line',
    'Say a word to drop your chip. Get 4 in a line first!',
    {
      top: 'jersey',
      color: YELLOW,
      accent: RED,
      print: '4',
      printColor: RED,
      hat: 'headband',
      hatColor: RED,
      hatAccent: YELLOW,
    },
    { shape: 'circle', colors: [YELLOW, RED], glyph: 'chip' },
  ],
  [
    'Memory Match',
    'Say the word on a card to flip it. Make the most matches!',
    {
      top: 'sweater',
      color: PURPLE,
      accent: YELLOW,
      glyph: 'card',
      hat: 'gradcap',
      hatColor: BLACK,
      hatAccent: YELLOW,
    },
    { shape: 'hexagon', colors: ['#B79CFF', PURPLE], glyph: 'card' },
  ],
  [
    'Bingo',
    'Find the word Fin calls, say it, and stamp it. How many bingos can you get?',
    {
      top: 'vest',
      color: PURPLE,
      shirt: WHITE,
      accent: YELLOW,
      extras: ['bowtie'],
      extraColor: YELLOW,
      hat: 'headband',
      hatColor: PURPLE,
      hatAccent: YELLOW,
    },
    { shape: 'square', colors: ['#C4B5FD', PURPLE], text: 'B' },
  ],
  [
    'Feed Fin',
    'Say the word on each snack to feed Fin and make him grow!',
    {
      top: 'bib',
      color: WHITE,
      accent: BLUE,
      pattern: 'checks',
      patternColor: '#BFDBFE',
      glyph: 'fork',
      printColor: BLUE,
    },
    { shape: 'circle', colors: ['#93C5FD', BLUE], glyph: 'fork' },
  ],
  [
    'Find the Penguin',
    'Say the word on a hiding spot to search it for the hidden penguin!',
    { top: 'trench', color: KHAKI, shirt: WHITE, accent: BROWN, hat: 'deerstalker', hatColor: '#A47148' },
    { shape: 'shield', colors: ['#E7D3A8', '#7C4A21'], glyph: 'search' },
  ],
  [
    'Board Game',
    'Spin, then say the word on your space to move. First to the finish wins!',
    {
      top: 'tee',
      color: GREEN,
      pattern: 'checks',
      patternColor: '#4ADE80',
      print: '30',
      hat: 'propeller',
      hatColor: BLUE,
      hatAccent: YELLOW,
    },
    { shape: 'hexagon', colors: ['#86EFAC', GREEN], glyph: 'dice' },
  ],
  [
    'Animal Race',
    'Each word you say moves your animal closer to the finish line!',
    {
      top: 'tracksuit',
      color: '#2563EB',
      accent: WHITE,
      print: '1',
      hat: 'headband',
      hatColor: WHITE,
      hatAccent: BLUE,
    },
    { shape: 'ribbon', colors: ['#93C5FD', '#1D4ED8'], glyph: 'runner' },
  ],
  [
    'Monster Hatch',
    'Each word cracks the giant egg a little more until a silly monster hatches!',
    {
      top: 'overalls',
      color: '#F472B6',
      shirt: YELLOW,
      accent: YELLOW,
      glyph: 'star',
      hat: 'antenna',
      hatColor: '#F472B6',
      hatAccent: LIME,
    },
    { shape: 'star', colors: ['#FBCFE8', '#DB2777'], glyph: 'star' },
  ],
  [
    'Quiz Wheel',
    'Answer out loud, then spin the wheel for points. Up to 6 players!',
    {
      top: 'suit',
      color: RED,
      shirt: WHITE,
      extras: ['bowtie'],
      extraColor: GOLD,
      hat: 'tophat',
      hatColor: RED,
      hatAccent: GOLD,
    },
    { shape: 'circle', colors: ['#FCA5A5', RED], glyph: 'wheel' },
  ],
  [
    'Quiz Show',
    'Pick a number and answer out loud to earn the most points!',
    {
      top: 'vest',
      color: NAVY,
      shirt: SKY,
      accent: GOLD,
      extras: ['tie'],
      extraColor: YELLOW,
      glyph: 'mic',
      printColor: WHITE,
    },
    { shape: 'star', colors: ['#93C5FD', NAVY], glyph: 'mic' },
  ],
  [
    'Flash Cards',
    'Say the word on each card. How many can you get?',
    { top: 'sweater', color: ORANGE, accent: WHITE, print: '?', hat: 'gradcap', hatColor: BLACK, hatAccent: ORANGE },
    { shape: 'square', colors: ['#FDBA74', ORANGE], text: '?' },
  ],
  [
    'Build a Monster',
    'Each word earns a dress-up item for your silly monster!',
    {
      top: 'tunic',
      color: LIME,
      accent: PURPLE,
      pattern: 'dots',
      patternColor: '#D9F99D',
      hat: 'jester',
      hatColor: PURPLE,
      hatAccent: LIME,
    },
    { shape: 'hexagon', colors: ['#D9F99D', '#4D7C0F'], glyph: 'hat' },
  ],
  [
    'Coloring Page',
    'Each word unlocks a color. Paint the picture and watch it come alive!',
    {
      top: 'smock',
      color: '#F4EEE2',
      accent: BROWN,
      pattern: 'splats',
      glyph: 'brush',
      printColor: BROWN,
      hat: 'beret',
      hatColor: RED,
    },
    { shape: 'hexagon', colors: ['#FDBA74', PINK], glyph: 'brush' },
  ],
  [
    'Picture Maker',
    'Each word earns a sticker to design your own scene!',
    {
      top: 'overalls',
      color: WHITE,
      shirt: BLUE,
      accent: BLUE,
      pattern: 'stars',
      patternColor: '#FDE68A',
      hat: 'cap',
      hatColor: YELLOW,
      hatAccent: BLUE,
    },
    { shape: 'star', colors: [YELLOW, ORANGE], glyph: 'sticker' },
  ],
  [
    'Mystery Pictures',
    'Say the word in a color, then fill its boxes to solve the mystery picture!',
    {
      top: 'tee',
      color: WHITE,
      pattern: 'checks',
      patternColor: '#A5B4FC',
      glyph: 'question',
      printColor: '#4338CA',
      hat: 'fedora',
      hatColor: '#4338CA',
      hatAccent: YELLOW,
    },
    { shape: 'square', colors: ['#A5B4FC', '#4338CA'], glyph: 'grid4' },
  ],
  [
    'Hidden Pictures',
    'Each answer you say removes a tile to reveal the hidden picture!',
    {
      top: 'hoodie',
      color: '#58824A',
      pattern: 'camo',
      accent: CREAM,
      glyph: 'eye',
      hat: 'bucket',
      hatColor: '#58824A',
      hatAccent: '#3F6B3A',
    },
    { shape: 'shield', colors: ['#A3C585', '#3F6B3A'], glyph: 'eye' },
  ],
  [
    'Magic Word',
    'Say each sound to drop a potion and spell the magic word!',
    {
      top: 'tunic',
      color: '#4338CA',
      accent: YELLOW,
      pattern: 'stars',
      patternColor: YELLOW,
      extras: ['cape'],
      extraColor: '#312E81',
      hat: 'wizard',
      hatColor: '#4338CA',
      hatAccent: YELLOW,
    },
    { shape: 'star', colors: ['#A5B4FC', '#4338CA'], glyph: 'pot' },
  ],
  [
    'Spelling Sounds',
    'Say the missing beginning, middle or ending sound to finish the word!',
    {
      top: 'sweater',
      color: '#0EA5E9',
      accent: WHITE,
      print: 'c_t',
      hat: 'beanie',
      hatColor: YELLOW,
      hatAccent: '#0EA5E9',
    },
    { shape: 'circle', colors: ['#7DD3FC', '#0369A1'], text: 'Aa' },
  ],
  [
    'Word Scramble',
    'Say the word hidden in the scrambled letters to earn bees for your hive!',
    { top: 'hoodie', color: PINK, accent: WHITE, print: '?!', hat: 'propeller', hatColor: PINK, hatAccent: YELLOW },
    { shape: 'star', colors: ['#F9A8D4', PINK], text: '?!' },
  ],
  [
    'Sentence Scramble',
    'Read the words out loud in the right order to build a sentence!',
    {
      top: 'vest',
      color: '#0F766E',
      shirt: WHITE,
      accent: GOLD,
      pattern: 'plaid',
      patternColor: '#134E4A',
      glyph: 'list',
      printColor: WHITE,
      extras: ['tie'],
      extraColor: YELLOW,
    },
    { shape: 'square', colors: ['#5EEAD4', '#0F766E'], glyph: 'list' },
  ],
  [
    'Word Sort',
    'Say each word, then sort it into the hive where it belongs!',
    {
      top: 'tee',
      color: YELLOW,
      pattern: 'stripes',
      patternColor: BLACK,
      glyph: 'sort',
      printColor: BLACK,
      hat: 'antenna',
      hatColor: BLACK,
      hatAccent: YELLOW,
    },
    { shape: 'hexagon', colors: ['#FDE68A', '#B45309'], glyph: 'sort' },
  ],
  [
    'Scrapbook Sort',
    "Say the picture's name, then sort it by its first sound to fill your scrapbook!",
    {
      top: 'apron',
      color: '#F97316',
      shirt: WHITE,
      accent: '#FED7AA',
      glyph: 'book',
      hat: 'beret',
      hatColor: '#7C2D12',
    },
    { shape: 'square', colors: ['#FED7AA', '#C2410C'], glyph: 'book' },
  ],
  [
    'Monster Match',
    'Say the word that matches the picture to make your monster proud!',
    { top: 'jersey', color: TEAL, accent: TEAL, glyph: 'users', hat: 'ears', hatColor: TEAL, hatAccent: '#99F6E4' },
    { shape: 'circle', colors: ['#99F6E4', TEAL], glyph: 'heart' },
  ],
  [
    'Answer Match',
    'Say the answer out loud, then match it to the right superhero!',
    {
      top: 'tee',
      color: BLUE,
      print: 'F',
      printColor: YELLOW,
      extras: ['cape'],
      extraColor: RED,
      hat: 'goggles',
      hatColor: RED,
      hatAccent: '#BAE6FD',
    },
    { shape: 'shield', colors: ['#FCA5A5', BLUE], glyph: 'bolt' },
  ],
  [
    'Shape Puzzles',
    'Each word earns a shape to finish the animal puzzle!',
    {
      top: 'tee',
      color: ORANGE,
      pattern: 'split',
      patternColor: TEAL,
      glyph: 'tangram',
      hat: 'headband',
      hatColor: TEAL,
      hatAccent: ORANGE,
    },
    { shape: 'hexagon', colors: [ORANGE, TEAL], glyph: 'tangram' },
  ],
  [
    'Building Blocks',
    'Each word earns a block to build the picture puzzle!',
    {
      top: 'overalls',
      color: ORANGE,
      shirt: '#475569',
      accent: GOLD,
      glyph: 'blocks',
      hat: 'hardhat',
      hatColor: '#FDE047',
    },
    { shape: 'square', colors: ['#22D3EE', '#7C3AED'], glyph: 'blocks' },
  ],
  [
    'Sweets Creator',
    'Each word earns a topping to build your dream dessert!',
    { top: 'chefcoat', color: '#FBCFE8', accent: PINK, extras: ['scarf'], extraColor: PINK, hat: 'chef' },
    { shape: 'circle', colors: ['#FBCFE8', PINK], glyph: 'candy' },
  ],
  [
    'Decorate the Tree',
    'Each word earns an ornament to decorate the tree!',
    {
      top: 'sweater',
      color: GREEN,
      accent: WHITE,
      pattern: 'snow',
      patternColor: WHITE,
      extras: ['scarf'],
      extraColor: RED,
      hat: 'beanie',
      hatColor: RED,
      hatAccent: WHITE,
    },
    { shape: 'star', colors: ['#BBF7D0', GREEN], glyph: 'gift' },
  ],
  [
    'Dunk the Funnyball',
    'Each word dunks a ball to make the basket grow!',
    { top: 'jersey', color: ORANGE, accent: WHITE, print: '23', hat: 'headband', hatColor: WHITE, hatAccent: ORANGE },
    { shape: 'circle', colors: ['#FDBA74', ORANGE], glyph: 'basketball' },
  ],
  [
    'Surprise!',
    'Say the word, then hit STOP for a surprise score. Watch out for the monsters!',
    { top: 'racesuit', color: RED, accent: YELLOW, print: '!', hat: 'party', hatColor: YELLOW, hatAccent: RED },
    { shape: 'star', colors: ['#FDE047', RED], glyph: 'bolt' },
  ],
  [
    'Team Challenge',
    'Two teams take turns — say it first to win the point!',
    {
      top: 'tracksuit',
      color: GREEN,
      accent: YELLOW,
      extras: ['whistle'],
      extraColor: RED,
      hat: 'cap',
      hatColor: RED,
      hatAccent: WHITE,
    },
    { shape: 'shield', colors: ['#BEF264', GREEN], glyph: 'users' },
  ],
  [
    '2048',
    'Say a word to earn 3 slides, then swipe to merge matching tiles. Make the 256 tile!',
    { top: 'hoodie', color: ORANGE, accent: CREAM, glyph: 'grid4', hat: 'cap', hatColor: YELLOW, hatAccent: ORANGE },
    { shape: 'square', colors: ['#FDBA74', ORANGE], text: '2048' },
  ],
  [
    'Butterfly Garden',
    'Feed the caterpillar with your words, wake the cocoon, then fly your butterfly from flower to flower!',
    { top: 'tee', color: LIME, glyph: 'sprout', printColor: GREEN, hat: 'bandana', hatColor: PINK, hatAccent: WHITE },
    { shape: 'circle', colors: ['#C4B5FD', PURPLE], glyph: 'sprout' },
  ],
];

// Premium games taken off the list.
const REMOVED = new Set(['Sled Dog Race']);

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export const GAMES: GameInfo[] = ROWS.map(([name, how, outfit, badge], i) => ({
  id: slug(name),
  n: i + 1,
  name,
  how,
  outfit,
  badge,
}));

// Premium games — bigger arctic adventures, locked until unlocked.
const PREMIUM_ROWS: Row[] = [
  [
    "Fin's Iceberg Escape",
    'Fin sails across a frozen sea. Each word cracks ice to open a path, and stretchy speech carves longer channels.',
    { top: 'parka', color: TEAL, accent: WHITE, glyph: 'iceberg', hat: 'captain', hatColor: NAVY, hatAccent: GOLD },
    { shape: 'shield', colors: ['#A5F3FC', '#0E7490'], glyph: 'iceberg' },
  ],
  [
    'Igloo Island',
    'Build and decorate your own island town. Each sentence adds a building, and strategy use unlocks rare items.',
    {
      top: 'suit',
      color: SKY,
      shirt: WHITE,
      extras: ['bowtie', 'medal'],
      extraColor: NAVY,
      hat: 'tophat',
      hatColor: WHITE,
      hatAccent: SKY,
    },
    { shape: 'hexagon', colors: ['#E0F2FE', '#0284C7'], glyph: 'igloo' },
  ],
  [
    'Aurora Quest',
    'An adventure across the northern lights. Each level teaches one strategy, and using it lights up the sky to reveal the path.',
    {
      top: 'tunic',
      color: '#4338CA',
      accent: '#34D399',
      pattern: 'stars',
      patternColor: '#A7F3D0',
      extras: ['cape'],
      extraColor: '#10B981',
      hat: 'goggles',
      hatColor: '#7C3AED',
      hatAccent: '#6EE7B7',
    },
    { shape: 'star', colors: ['#6EE7B7', '#4338CA'], glyph: 'aurora' },
  ],
  [
    'Penguin Parade',
    'Lead a growing line of penguins through a maze. Each word adds a penguin, and smooth speech keeps the line in step.',
    {
      top: 'tunic',
      color: RED,
      accent: GOLD,
      extras: ['lanyard'],
      extraColor: GOLD,
      hat: 'tophat',
      hatColor: WHITE,
      hatAccent: GOLD,
    },
    { shape: 'ribbon', colors: ['#FCA5A5', '#B91C1C'], glyph: 'flag' },
  ],
  [
    'Snowboard Summit',
    'A downhill run that pauses at each gate. Saying the word lands the trick, and easy onset gives a bonus flip.',
    {
      top: 'hoodie',
      color: ORANGE,
      accent: WHITE,
      pattern: 'stripes',
      patternColor: '#FDBA74',
      glyph: 'snowboard',
      hat: 'goggles',
      hatColor: BLACK,
      hatAccent: '#FDE047',
    },
    { shape: 'star', colors: ['#FDBA74', '#C2410C'], glyph: 'snowboard' },
  ],
  [
    'Polar Post Office',
    'Deliver letters around the arctic by reading each address out loud. Full sentences unlock faster delivery sleds.',
    {
      top: 'polo',
      color: BLUE,
      accent: WHITE,
      glyph: 'envelope',
      extras: ['backpack'],
      extraColor: BROWN,
      hat: 'cap',
      hatColor: NAVY,
      hatAccent: RED,
    },
    { shape: 'square', colors: ['#93C5FD', '#1D4ED8'], glyph: 'envelope' },
  ],
  [
    "Fin's Fish Café",
    'Run a restaurant where seals and walruses order out loud. The kid repeats each order back to cook it, and the café grows over time.',
    { top: 'apron', color: '#7C2D12', shirt: CREAM, accent: '#FED7AA', glyph: 'fish', hat: 'beret', hatColor: BLACK },
    { shape: 'circle', colors: ['#FED7AA', '#9A3412'], glyph: 'fish' },
  ],
  [
    'Glacier Golf',
    'A full mini-golf course on ice. Breath control sets shot power, and slow speech aims the shot.',
    {
      top: 'polo',
      color: WHITE,
      accent: SKY,
      pattern: 'plaid',
      patternColor: '#7DD3FC',
      glyph: 'flag',
      printColor: '#0369A1',
      hat: 'headband',
      hatColor: SKY,
      hatAccent: WHITE,
    },
    { shape: 'ribbon', colors: ['#BAE6FD', '#0369A1'], glyph: 'flag' },
  ],
  [
    'Deep Sea Dive',
    'Fin dives for treasure. Stretchy speech is the air supply, so longer stretches mean deeper dives, and he floats back up gently, never drowning.',
    { top: 'racesuit', color: '#1E293B', accent: ORANGE, hat: 'goggles', hatColor: ORANGE, hatAccent: '#67E8F9' },
    { shape: 'circle', colors: ['#67E8F9', '#1E3A8A'], glyph: 'bubbles' },
  ],
  [
    'Snowball Fort Defense',
    'Build snow walls between waves of friendly snowball fights. Each word builds a block, and strategies make super-blocks.',
    {
      top: 'parka',
      color: '#DC2626',
      accent: WHITE,
      glyph: 'snowflake',
      extras: ['scarf'],
      extraColor: GREEN,
      hat: 'beanie',
      hatColor: WHITE,
      hatAccent: '#DC2626',
    },
    { shape: 'shield', colors: ['#E0F2FE', '#DC2626'], glyph: 'tower' },
  ],
  [
    'Penguin Kart Grand Prix',
    'A full season mode for Penguin Kart with tracks, unlockable karts, and a trophy room.',
    {
      top: 'racesuit',
      color: GOLD,
      accent: BLACK,
      print: 'GP',
      extras: ['medal'],
      extraColor: RED,
      hat: 'racehelmet',
      hatColor: BLACK,
      hatAccent: GOLD,
    },
    { shape: 'star', colors: ['#FDE68A', '#B45309'], glyph: 'trophy' },
  ],
  [
    'Whale Ride',
    'Ride a whale across the ocean while answering riddles out loud. Each answer is a splash jump to the next island.',
    {
      top: 'sailor',
      color: WHITE,
      accent: '#0EA5E9',
      extraColor: YELLOW,
      glyph: 'whale',
      printColor: '#0369A1',
      hat: 'cowboy',
      hatColor: '#D4A056',
      hatAccent: '#0EA5E9',
    },
    { shape: 'hexagon', colors: ['#7DD3FC', '#1E40AF'], glyph: 'whale' },
  ],
  [
    'Arctic Detective',
    'Solve mysteries like "Who took the fish?" by interviewing animals in full sentences.',
    {
      top: 'trench',
      color: '#E2E8F0',
      shirt: SKY,
      accent: '#64748B',
      extras: ['scarf'],
      extraColor: BLUE,
      hat: 'fedora',
      hatColor: WHITE,
      hatAccent: BLUE,
    },
    { shape: 'shield', colors: ['#E2E8F0', '#334155'], glyph: 'search' },
  ],
  [
    "Fin's Band",
    'Each word plays a note, and sentences play full songs. Smooth speech keeps the rhythm, and kids unlock instruments.',
    {
      top: 'jersey',
      color: BLACK,
      accent: PINK,
      pattern: 'notes',
      patternColor: '#4B5563',
      glyph: 'guitar',
      printColor: PINK,
      hat: 'bandana',
      hatColor: PINK,
    },
    { shape: 'star', colors: ['#F9A8D4', '#6D28D9'], glyph: 'guitar' },
  ],
  [
    'Sled Dog Race',
    'Words feed and cheer on the dog team. Light contact gives a gentle speed boost, and the race pauses while you talk.',
    {
      top: 'parka',
      color: BROWN,
      accent: CREAM,
      extras: ['scarf'],
      extraColor: RED,
      glyph: 'sled',
      hat: 'aviator',
      hatColor: '#78350F',
      hatAccent: '#7DD3FC',
    },
    { shape: 'ribbon', colors: ['#FDE68A', '#78350F'], glyph: 'sled' },
  ],
];

export const PREMIUM_GAMES: GameInfo[] = PREMIUM_ROWS.filter(([name]) => !REMOVED.has(name)).map(
  ([name, how, outfit, badge], i) => ({
    id: slug(name),
    n: i + 1,
    name,
    how,
    outfit,
    badge,
    premium: true,
  })
);

export const GAME_BY_ID = Object.fromEntries([...GAMES, ...PREMIUM_GAMES].map((g) => [g.id, g])) as Record<
  string,
  GameInfo
>;
