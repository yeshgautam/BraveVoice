// The 5 fluency strategies kids learn in BraveVoice. In the Library the child opens a strategy,
// picks a letter A–Z (the sound to practice) and where it sits in the word (beginning / middle /
// end / all); words come from the word bank (constants/word-bank.ts).

import type { CharacterAction } from '@/components/characters/character';
import type { IconName } from '@/components/app/ui';
import type { CandyKey } from '@/constants/app-theme';
import { WORD_BANK } from '@/constants/word-bank';

export type StrategyKey = 'cancellation' | 'easyOnset' | 'lightContact' | 'slowSpeech' | 'stretchySpeech';
export type WordPosition = 'beginning' | 'middle' | 'end' | 'all';

export const WORD_POSITIONS: { key: WordPosition; label: string; hint: string }[] = [
  { key: 'beginning', label: 'Beginning', hint: 'Sound at the start of the word' },
  { key: 'middle', label: 'Middle', hint: 'Sound in the middle of the word' },
  { key: 'end', label: 'End', hint: 'Sound at the end of the word' },
  { key: 'all', label: 'All', hint: 'Anywhere in the word' },
];

export type Strategy = {
  key: StrategyKey;
  name: string;
  /** One kid-friendly line. */
  tagline: string;
  steps: string[];
  /** What Fin acts out on the strategy's page. */
  action: CharacterAction;
  color: CandyKey;
  icon: IconName;
};

const LIST: Strategy[] = [
  {
    key: 'cancellation',
    name: 'Cancellation',
    tagline: 'Got stuck? Pause, breathe, and say it again smoothly.',
    steps: [
      'Finish the word, even if it was bumpy',
      'Pause and take a calm breath',
      'Say the word again, nice and easy',
    ],
    action: 'cancellation',
    color: 'purple',
    icon: 'sparkle',
  },
  {
    key: 'easyOnset',
    name: 'Easy Onset',
    tagline: 'Start your words with a soft, gentle breath.',
    steps: ['Breathe in like you smell a flower', 'Let a little air out first', 'Slide gently into the word'],
    action: 'easyOnset',
    color: 'teal',
    icon: 'sun',
  },
  {
    key: 'lightContact',
    name: 'Light Contact',
    tagline: 'Touch your lips and tongue together like a feather.',
    steps: ['Get ready to say the sound', 'Let lips or tongue barely touch', 'Keep the sound soft and bouncy'],
    action: 'lightContact',
    color: 'pink',
    icon: 'heart',
  },
  {
    key: 'slowSpeech',
    name: 'Slow Speech',
    tagline: 'Talk like a turtle — slow and steady wins!',
    steps: ['Take a calm breath', 'Say each part of the word slowly', 'Keep your voice smooth all the way'],
    action: 'slowSpeech',
    color: 'green',
    icon: 'timer',
  },
  {
    key: 'stretchySpeech',
    name: 'Stretchy Speech',
    tagline: 'Stretch your sounds like bubblegum!',
    steps: ['Pick the first sound', 'Stretch it out long — ffff-ish', 'Glide into the rest of the word'],
    action: 'stretchySpeech',
    color: 'orange',
    icon: 'music',
  },
];

/** A–Z by name. */
export const STRATEGIES: Strategy[] = [...LIST].sort((a, b) => a.name.localeCompare(b.name));
export const STRATEGY_BY_KEY = Object.fromEntries(LIST.map((s) => [s.key, s])) as Record<StrategyKey, Strategy>;

/** Practice words for a letter at a position ('all' = every position). */
export function wordsFor(letter: string, position: WordPosition): string[] {
  const bank = WORD_BANK[letter];
  if (!bank) return [];
  return position === 'all' ? [...bank.beginning, ...bank.middle, ...bank.end] : bank[position];
}

/** False for combos with no words (e.g. words ending in J). */
export function hasWords(letter: string, position: WordPosition) {
  return wordsFor(letter, position).length > 0;
}
