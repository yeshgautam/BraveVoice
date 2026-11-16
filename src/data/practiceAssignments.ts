// Practice mode: the assignment a speech therapist set for a student code. Each item is one thing
// to say — a word, a phrase or a sentence — practiced with one fluency strategy. Sample data for
// the test student code YG011 until assignments sync from the therapist app.
//
// Each item's `voice` is the Fin clip that reads it aloud (speaker button). The clips are generated
// by scripts/generate_fin_voice.py — keep its practice_XX lines in sync with these texts.

import type { FinLineKey } from '@/lib/fin-voice-clips';

export type PracticeItemType = 'word' | 'phrase' | 'sentence';
export type PracticeStrategy = 'easyOnset' | 'slowSpeech' | 'stretchySpeech' | 'lightContact' | 'cancellation';

export type PracticeItem = {
  id: string;
  type: PracticeItemType;
  text: string;
  strategy: PracticeStrategy;
  voice?: FinLineKey;
};

export type PracticeAssignment = {
  studentCode: string;
  title: string;
  therapist: string;
  items: PracticeItem[];
};

export const ITEM_TYPE_LABEL: Record<PracticeItemType, string> = {
  word: 'Word',
  phrase: 'Phrase',
  sentence: 'Sentence',
};

const ASSIGNMENTS: PracticeAssignment[] = [
  {
    studentCode: 'YG011',
    title: "Today's practice",
    therapist: 'Dr. Johnson',
    items: [
      { id: 'yg011-01', type: 'word', text: 'apple', strategy: 'easyOnset', voice: 'practice_01' },
      { id: 'yg011-02', type: 'word', text: 'sun', strategy: 'stretchySpeech', voice: 'practice_02' },
      { id: 'yg011-03', type: 'word', text: 'butterfly', strategy: 'cancellation', voice: 'practice_03' },
      { id: 'yg011-04', type: 'phrase', text: 'big blue ball', strategy: 'lightContact', voice: 'practice_04' },
      { id: 'yg011-05', type: 'phrase', text: 'my turn to play', strategy: 'easyOnset', voice: 'practice_05' },
      { id: 'yg011-06', type: 'phrase', text: 'slow and steady', strategy: 'slowSpeech', voice: 'practice_06' },
      { id: 'yg011-07', type: 'word', text: 'moon', strategy: 'stretchySpeech', voice: 'practice_07' },
      {
        id: 'yg011-08',
        type: 'sentence',
        text: 'I like to swim in the pool.',
        strategy: 'slowSpeech',
        voice: 'practice_08',
      },
      {
        id: 'yg011-09',
        type: 'sentence',
        text: 'The penguin slides on the ice.',
        strategy: 'lightContact',
        voice: 'practice_09',
      },
      {
        id: 'yg011-10',
        type: 'sentence',
        text: 'Can we go to the park today?',
        strategy: 'cancellation',
        voice: 'practice_10',
      },
    ],
  },
];

/** The assignment for a student code (case-insensitive), or null when there's nothing assigned. */
export function getAssignmentFor(studentCode: string | null | undefined): PracticeAssignment | null {
  const code = (studentCode ?? '').trim().toUpperCase();
  if (!code) return null;
  return ASSIGNMENTS.find((a) => a.studentCode === code) ?? null;
}

/** A built-in daily practice (real words/phrases with Fin audio) so Practice is never empty, even
 *  before a therapist assigns anything. */
export function defaultAssignment(code: string | null | undefined): PracticeAssignment {
  return {
    studentCode: (code ?? '').trim() || 'practice',
    title: "Today's practice",
    therapist: 'BraveVoice',
    items: ASSIGNMENTS[0].items,
  };
}

/** The therapist's assignment for this code, or the built-in daily practice if none. Always set. */
export function resolveAssignment(code: string | null | undefined): PracticeAssignment {
  return getAssignmentFor(code) ?? defaultAssignment(code);
}
