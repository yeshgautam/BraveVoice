// Kid-friendly practice words for every letter A–Z, by where the letter sits in the word.
// A few letters have no everyday words ending in them (J, Q, V) — those lists are empty and the
// "End" choice is switched off for them.

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
export type Letter = (typeof LETTERS)[number];

type Bank = { beginning: string[]; middle: string[]; end: string[] };

export const WORD_BANK: Record<string, Bank> = {
  A: { beginning: ['apple', 'ant', 'astronaut'], middle: ['cat', 'hat', 'snack'], end: ['pizza', 'banana', 'panda'] },
  B: { beginning: ['ball', 'bear', 'boat'], middle: ['rabbit', 'baby', 'robot'], end: ['crab', 'web', 'tub'] },
  C: {
    beginning: ['cat', 'cake', 'cookie'],
    middle: ['pencil', 'bicycle', 'rocket'],
    end: ['magic', 'music', 'picnic'],
  },
  D: { beginning: ['dog', 'duck', 'dinosaur'], middle: ['ladder', 'spider', 'candy'], end: ['bed', 'bird', 'cloud'] },
  E: { beginning: ['egg', 'elephant', 'elf'], middle: ['bed', 'red', 'ten'], end: ['cake', 'kite', 'bike'] },
  F: {
    beginning: ['fish', 'frog', 'feather'],
    middle: ['waffle', 'coffee', 'muffin'],
    end: ['leaf', 'giraffe', 'scarf'],
  },
  G: { beginning: ['goat', 'game', 'garden'], middle: ['tiger', 'wagon', 'dragon'], end: ['dog', 'frog', 'bag'] },
  H: { beginning: ['hat', 'horse', 'happy'], middle: ['ahead', 'behind', 'beehive'], end: ['fish', 'peach', 'wash'] },
  I: { beginning: ['igloo', 'insect', 'ink'], middle: ['fish', 'pig', 'kite'], end: ['taxi', 'ski', 'kiwi'] },
  J: { beginning: ['jam', 'jelly', 'juice'], middle: ['pajamas', 'enjoy', 'banjo'], end: [] },
  K: {
    beginning: ['kite', 'kangaroo', 'kitten'],
    middle: ['monkey', 'baker', 'cookie'],
    end: ['book', 'duck', 'milk'],
  },
  L: { beginning: ['lion', 'lemon', 'leaf'], middle: ['balloon', 'yellow', 'jelly'], end: ['ball', 'doll', 'owl'] },
  M: { beginning: ['moon', 'monkey', 'milk'], middle: ['lemon', 'hammer', 'camel'], end: ['drum', 'ham', 'gum'] },
  N: { beginning: ['nest', 'nose', 'nut'], middle: ['banana', 'peanut', 'dinner'], end: ['sun', 'fan', 'lion'] },
  O: { beginning: ['octopus', 'otter', 'orange'], middle: ['dog', 'frog', 'robot'], end: ['hippo', 'piano', 'zoo'] },
  P: { beginning: ['pizza', 'panda', 'pig'], middle: ['happy', 'puppy', 'apple'], end: ['cup', 'map', 'sheep'] },
  Q: { beginning: ['queen', 'quack', 'quiet'], middle: ['square', 'liquid', 'squid'], end: [] },
  R: { beginning: ['rabbit', 'rain', 'robot'], middle: ['carrot', 'zebra', 'parrot'], end: ['car', 'star', 'door'] },
  S: { beginning: ['sun', 'seal', 'soup'], middle: ['messy', 'lesson', 'castle'], end: ['bus', 'glass', 'dress'] },
  T: { beginning: ['tiger', 'toy', 'train'], middle: ['kitten', 'button', 'water'], end: ['cat', 'hat', 'boat'] },
  U: { beginning: ['umbrella', 'up', 'unicorn'], middle: ['bus', 'duck', 'sun'], end: ['menu', 'emu', 'tofu'] },
  V: { beginning: ['van', 'violin', 'vest'], middle: ['seven', 'river', 'oven'], end: [] },
  W: { beginning: ['water', 'wagon', 'worm'], middle: ['flower', 'sandwich', 'tower'], end: ['cow', 'snow', 'bow'] },
  X: { beginning: ['x-ray', 'xylophone'], middle: ['taxi', 'oxen', 'mixer'], end: ['box', 'fox', 'six'] },
  Y: { beginning: ['yo-yo', 'yellow', 'yak'], middle: ['crayon', 'kayak', 'coyote'], end: ['happy', 'toy', 'bunny'] },
  Z: { beginning: ['zebra', 'zoo', 'zipper'], middle: ['pizza', 'lizard', 'puzzle'], end: ['quiz', 'buzz', 'fizz'] },
};
