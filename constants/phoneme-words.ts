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

  // --- more single consonants ---
  { key: 'w', label: 'W sound', example: 'water', initial: ['water', 'wind', 'web', 'wolf', 'wagon', 'window', 'worm', 'wave', 'witch', 'wall'], medial: ['away', 'flower', 'kiwi', 'sandwich', 'highway', 'seaweed', 'hallway', 'driveway'], final: [] },
  { key: 'y', label: 'Y sound', example: 'yoyo', initial: ['yarn', 'yellow', 'yoyo', 'yard', 'yawn', 'yes', 'yogurt', 'yak', 'yolk', 'yo-yo'], medial: ['canyon', 'lawyer', 'beyond', 'coyote'], final: [] },
  { key: 'h', label: 'H sound', example: 'hat', initial: ['hat', 'house', 'hand', 'horse', 'honey', 'hippo', 'hammer', 'heart', 'hill', 'hug'], medial: ['behind', 'ahead', 'somehow', 'inhale'], final: [] },
  { key: 'ng', label: 'NG sound', example: 'ring', initial: [], medial: ['finger', 'hungry', 'monkey', 'angry', 'jungle', 'singer', 'hanger', 'bingo'], final: ['ring', 'king', 'song', 'wing', 'swing', 'bang', 'long', 'strong', 'spring', 'sting'] },

  // --- digraphs ---
  { key: 'wh', label: 'WH sound', example: 'whale', initial: ['whale', 'wheel', 'white', 'whisper', 'wheat', 'whistle', 'whip', 'which', 'whisk', 'wheelbarrow'], medial: [], final: [] },
  { key: 'ph', label: 'PH sound', example: 'phone', initial: ['phone', 'photo', 'phonics'], medial: ['elephant', 'dolphin', 'alphabet', 'telephone', 'trophy', 'nephew', 'gopher', 'orphan'], final: ['graph'] },
  { key: 'ck', label: 'CK sound', example: 'duck', initial: [], medial: ['pocket', 'rocket', 'bucket', 'jacket', 'chicken', 'cracker', 'blanket'], final: ['duck', 'sock', 'clock', 'rock', 'truck', 'black', 'stick', 'brick', 'kick', 'lock'] },

  // --- L blends ---
  { key: 'bl', label: 'BL blend', example: 'blue', initial: ['blue', 'black', 'block', 'blanket', 'blossom', 'blink', 'blow', 'blade', 'blast', 'bluebird'], medial: [], final: [] },
  { key: 'cl', label: 'CL blend', example: 'clock', initial: ['clock', 'cloud', 'clap', 'climb', 'clown', 'clover', 'clay', 'clip', 'clean', 'class'], medial: [], final: [] },
  { key: 'fl', label: 'FL blend', example: 'flag', initial: ['flag', 'flower', 'fly', 'flip', 'float', 'flame', 'flat', 'flashlight', 'flute', 'flock'], medial: [], final: [] },
  { key: 'gl', label: 'GL blend', example: 'glue', initial: ['glad', 'glass', 'glue', 'glove', 'globe', 'glow', 'glitter', 'glider', 'gloss', 'glance'], medial: [], final: [] },
  { key: 'pl', label: 'PL blend', example: 'plane', initial: ['plane', 'plant', 'plus', 'plate', 'play', 'plum', 'plug', 'plow', 'planet', 'plankton'], medial: [], final: [] },
  { key: 'sl', label: 'SL blend', example: 'slide', initial: ['slide', 'sled', 'slow', 'sleep', 'slipper', 'slug', 'slam', 'slice', 'slim', 'slope'], medial: [], final: [] },

  // --- R blends ---
  { key: 'br', label: 'BR blend', example: 'brick', initial: ['brick', 'bread', 'brown', 'bridge', 'brush', 'branch', 'bright', 'broom', 'brave', 'breakfast'], medial: [], final: [] },
  { key: 'cr', label: 'CR blend', example: 'crab', initial: ['crab', 'crown', 'cry', 'cracker', 'crayon', 'crocodile', 'cross', 'crumb', 'crow', 'crash'], medial: [], final: [] },
  { key: 'dr', label: 'DR blend', example: 'drum', initial: ['drum', 'dragon', 'drip', 'dress', 'drive', 'draw', 'dream', 'drop', 'drink', 'drill'], medial: [], final: [] },
  { key: 'fr', label: 'FR blend', example: 'frog', initial: ['frog', 'fruit', 'free', 'friend', 'frost', 'frame', 'fries', 'front', 'frown', 'freckle'], medial: [], final: [] },
  { key: 'gr', label: 'GR blend', example: 'green', initial: ['green', 'grass', 'grape', 'grab', 'grow', 'grandma', 'grill', 'gray', 'ground', 'grin'], medial: [], final: [] },
  { key: 'pr', label: 'PR blend', example: 'prince', initial: ['present', 'prince', 'print', 'pretzel', 'pray', 'price', 'prize', 'pretty', 'prop', 'proud'], medial: [], final: [] },
  { key: 'tr', label: 'TR blend', example: 'train', initial: ['train', 'tree', 'truck', 'trap', 'trip', 'treasure', 'triangle', 'tray', 'track', 'trophy'], medial: [], final: [] },

  // --- S blends ---
  { key: 'sk', label: 'SC / SK blend', example: 'skate', initial: ['scale', 'scar', 'scoop', 'score', 'scooter', 'skate', 'skip', 'sky', 'skunk', 'skirt'], medial: [], final: [] },
  { key: 'sm', label: 'SM blend', example: 'smile', initial: ['small', 'smile', 'smell', 'smoke', 'smart', 'smash', 'smooth', 'smock', 'smudge', 'smog'], medial: [], final: [] },
  { key: 'sn', label: 'SN blend', example: 'snake', initial: ['snake', 'snail', 'snow', 'snack', 'sneeze', 'sniff', 'snap', 'snore', 'snug', 'snowman'], medial: [], final: [] },
  { key: 'sp', label: 'SP blend', example: 'spider', initial: ['spider', 'spoon', 'spot', 'spill', 'space', 'spin', 'sport', 'spark', 'speak', 'special'], medial: [], final: [] },
  { key: 'st', label: 'ST blend', example: 'star', initial: ['star', 'stop', 'stick', 'stone', 'store', 'stairs', 'stamp', 'storm', 'stove', 'stand'], medial: [], final: ['nest', 'list', 'fast', 'toast', 'ghost', 'vest', 'fist', 'mast'] },
  { key: 'sw', label: 'SW blend', example: 'swing', initial: ['swing', 'swim', 'sweet', 'swan', 'sweater', 'swirl', 'switch', 'sweep', 'swamp', 'sway'], medial: [], final: [] },

  // --- three-letter blends ---
  { key: 'spl', label: 'SPL blend', example: 'splash', initial: ['splash', 'split', 'splat', 'splatter', 'splinter', 'splendid'], medial: [], final: [] },
  { key: 'spr', label: 'SPR blend', example: 'spring', initial: ['spring', 'spray', 'sprout', 'sprinkle', 'spread', 'sprint'], medial: [], final: [] },
  { key: 'str', label: 'STR blend', example: 'street', initial: ['street', 'string', 'strong', 'straw', 'stripe', 'strawberry', 'stream', 'stretch', 'straight', 'strap'], medial: [], final: [] },
  { key: 'scr', label: 'SCR blend', example: 'scream', initial: ['scrap', 'scream', 'scratch', 'screw', 'scrub', 'scroll', 'scramble', 'scrape'], medial: [], final: [] },

  // --- short vowels ---
  { key: 'short-a', label: 'Short A', example: 'cat', initial: ['apple', 'ant', 'add', 'ax'], medial: ['cat', 'hat', 'map', 'bag', 'cap', 'ham', 'man', 'van', 'fan', 'bat'], final: [] },
  { key: 'short-e', label: 'Short E', example: 'bed', initial: ['egg', 'elf', 'end', 'exit'], medial: ['bed', 'red', 'net', 'pen', 'hen', 'jet', 'web', 'ten', 'bell', 'leg'], final: [] },
  { key: 'short-i', label: 'Short I', example: 'pig', initial: ['igloo', 'insect', 'ill', 'itch'], medial: ['pig', 'hit', 'lip', 'fin', 'sit', 'big', 'lid', 'pin', 'dig', 'wig'], final: [] },
  { key: 'short-o', label: 'Short O', example: 'dog', initial: ['octopus', 'ox', 'olive', 'otter'], medial: ['dog', 'hot', 'top', 'pot', 'mop', 'box', 'fox', 'log', 'rock', 'sock'], final: [] },
  { key: 'short-u', label: 'Short U', example: 'bug', initial: ['umbrella', 'up', 'under', 'us'], medial: ['bug', 'cup', 'sun', 'bus', 'nut', 'mud', 'cut', 'rug', 'tub', 'gum'], final: [] },

  // --- long vowels ---
  { key: 'long-a', label: 'Long A', example: 'cake', initial: ['acorn', 'apron', 'ape', 'ace'], medial: ['cake', 'rain', 'train', 'snail', 'whale', 'grape', 'gate', 'plane', 'tray', 'play'], final: ['play', 'tray', 'day', 'hay'] },
  { key: 'long-e', label: 'Long E', example: 'bee', initial: ['eagle', 'eat', 'easel', 'even'], medial: ['leaf', 'green', 'seal', 'feet', 'sheep', 'queen', 'cheese', 'team'], final: ['bee', 'tree', 'key', 'three'] },
  { key: 'long-i', label: 'Long I', example: 'kite', initial: ['ice', 'island', 'iron', 'ivy'], medial: ['kite', 'bike', 'light', 'night', 'five', 'slide', 'smile', 'time'], final: ['pie', 'fly', 'tie', 'cry'] },
  { key: 'long-o', label: 'Long O', example: 'boat', initial: ['open', 'oval', 'oak', 'oat'], medial: ['boat', 'rose', 'goat', 'bone', 'nose', 'road', 'soap', 'phone'], final: ['snow', 'rope', 'go', 'low'] },
  { key: 'long-u', label: 'Long U', example: 'cube', initial: ['unicorn', 'uniform', 'unicycle', 'ukulele'], medial: ['cube', 'mule', 'music', 'flute', 'tube', 'cute', 'suit', 'fruit'], final: ['glue', 'blue', 'few', 'cue'] },

  // --- r-controlled vowels ---
  { key: 'ar', label: 'AR sound', example: 'car', initial: ['arm', 'art', 'arch', 'ark'], medial: ['barn', 'farm', 'shark', 'cart', 'yarn', 'harp', 'scarf', 'garden'], final: ['car', 'star', 'jar', 'far'] },
  { key: 'or', label: 'OR sound', example: 'corn', initial: ['orange', 'orca', 'organ', 'orbit'], medial: ['corn', 'horse', 'fork', 'storm', 'torch', 'born', 'fort', 'porch'], final: ['for', 'door', 'floor', 'four'] },
  { key: 'er', label: 'ER / IR / UR sound', example: 'bird', initial: ['earth', 'early', 'earn'], medial: ['turtle', 'fern', 'girl', 'nurse', 'shirt', 'purple', 'germ', 'dirt'], final: ['bird', 'her', 'star', 'water'] },

  // --- diphthongs ---
  { key: 'oi', label: 'OI / OY sound', example: 'coin', initial: ['oil', 'oyster', 'ointment'], medial: ['coin', 'soil', 'point', 'boil', 'royal', 'noise', 'joint', 'spoil'], final: ['boy', 'toy', 'joy', 'enjoy'] },
  { key: 'ow', label: 'OU / OW sound', example: 'cow', initial: ['owl', 'ounce', 'out', 'outside'], medial: ['cloud', 'house', 'mouse', 'clown', 'flower', 'crown', 'mouth', 'round'], final: ['cow', 'now', 'how', 'plow'] },
  { key: 'aw', label: 'AW / AU sound', example: 'saw', initial: ['author', 'autumn', 'auto', 'awful'], medial: ['yawn', 'hawk', 'lawn', 'dawn', 'sauce', 'faucet', 'laundry', 'crawl'], final: ['saw', 'paw', 'claw', 'straw'] },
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
