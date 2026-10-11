// Saves a finished Practice run on this device so it can sync to the therapist sheet later.
//
// Two places: a SessionRecord in the existing session store (the same table the sync pipeline
// sends), and a small practice log with what the record has no column for — attempts per item.
// Numbers only: never audio, never a transcript.

import { STRATEGY_BY_KEY } from '@/constants/strategies';
import { getIdentityValue, insertSessionRecord, setIdentityValue } from '@/lib/session-sync/database';
import { getOrCreateStudentCode } from '@/lib/session-sync/student-identity';
import type { PracticeAssignment } from '@/src/data/practiceAssignments';

export type PracticeSessionLog = {
  date: string; // ISO 8601
  studentCode: string; // the assignment's code (e.g. YG011)
  itemsCompleted: number;
  itemsTotal: number;
  /** Mic tries per item id (a "nothing heard" retry counts as a try). */
  attempts: Record<string, number>;
  durationSeconds: number;
};

const LOG_KEY = 'practiceSessions';
const MAX_LOGS = 200;

export function savePracticeSession(
  assignment: PracticeAssignment,
  completedIds: string[],
  attempts: Record<string, number>,
  startedAt: number
) {
  const date = new Date().toISOString();
  const durationSeconds = Math.round((Date.now() - startedAt) / 1000);
  const strategies = [...new Set(assignment.items.map((i) => STRATEGY_BY_KEY[i.strategy].name))].join(', ');

  try {
    insertSessionRecord({
      studentCode: getOrCreateStudentCode(),
      classCode: assignment.studentCode,
      sessionDate: date,
      gameName: 'Practice',
      strategyName: strategies,
      wordsAttempted: assignment.items.length,
      wordsCorrect: completedIds.length,
      // Practice never grades fluency; stars are one per item said.
      fluencyScore: 0,
      starsEarned: completedIds.length,
      durationSeconds,
      stutterEventsCount: 0,
      blockCount: 0,
      repetitionCount: 0,
      prolongationCount: 0,
      strategyScore: 0,
    });
  } catch (e) {
    console.warn('[practice] could not save session record', e);
  }

  const log: PracticeSessionLog = {
    date,
    studentCode: assignment.studentCode,
    itemsCompleted: completedIds.length,
    itemsTotal: assignment.items.length,
    attempts,
    durationSeconds,
  };
  try {
    const prev = JSON.parse(getIdentityValue(LOG_KEY) ?? '[]') as PracticeSessionLog[];
    setIdentityValue(LOG_KEY, JSON.stringify([...prev, log].slice(-MAX_LOGS)));
  } catch (e) {
    console.warn('[practice] could not save practice log', e);
  }
}

/** The most recent practice run for a code, if any (for "done today" on the Practice tab). */
export function lastPracticeSession(studentCode: string): PracticeSessionLog | null {
  try {
    const logs = JSON.parse(getIdentityValue(LOG_KEY) ?? '[]') as PracticeSessionLog[];
    return [...logs].reverse().find((l) => l.studentCode === studentCode) ?? null;
  } catch {
    return null;
  }
}
