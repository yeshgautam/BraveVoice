// Expo/TypeScript equivalent of the spec's `SessionDataManager` — saves a completed
// game session to local storage immediately, then attempts a sync. Never waits on the
// network: the row is durable in SQLite the instant this returns.

import { completeHomeworkCloud, recordSessionCloud } from '@/lib/accounts/cloud';
import { findHomeworkCompletion, insertSessionRecord, updateHomeworkProgress } from '@/lib/session-sync/database';
import * as syncService from '@/lib/session-sync/sync-service';
import { getClassCode, getOrCreateStudentCode } from '@/lib/session-sync/student-identity';
import {
  EMPTY_STUTTER_SUMMARY,
  HOMEWORK_COMPLETE_SESSION_THRESHOLD,
  SessionRecord,
  StutterSummary,
} from '@/lib/session-sync/types';

export type SaveSessionParams = {
  gameName: string;
  strategyName: string;
  wordsAttempted: number;
  wordsCorrect: number;
  fluencyScore: number;
  starsEarned: number;
  durationSeconds: number;
  strategyScore: number;
  stutterEvents?: StutterSummary;
  /** false = keep on-device only (the child chose not to send this run to their therapist). The row
   *  is still saved locally for their own Archives; it just isn't synced to the cloud. Default true. */
  share?: boolean;
};

export function saveSession(params: SaveSessionParams): SessionRecord {
  const studentCode = getOrCreateStudentCode();
  const classCode = getClassCode();
  const stutterEvents = params.stutterEvents ?? EMPTY_STUTTER_SUMMARY;

  const record = insertSessionRecord({
    studentCode,
    classCode,
    sessionDate: new Date().toISOString(),
    gameName: params.gameName,
    strategyName: params.strategyName,
    wordsAttempted: params.wordsAttempted,
    wordsCorrect: params.wordsCorrect,
    fluencyScore: params.fluencyScore,
    starsEarned: params.starsEarned,
    durationSeconds: params.durationSeconds,
    stutterEventsCount: stutterEvents.total,
    blockCount: stutterEvents.blocks,
    repetitionCount: stutterEvents.repetitions,
    prolongationCount: stutterEvents.prolongations,
    strategyScore: params.strategyScore,
  });

  const share = params.share !== false; // default: share to the therapist/parent

  if (classCode && share) {
    applyHomeworkProgress(studentCode, classCode, params.gameName, params.strategyName, params.fluencyScore);
  }

  // Sync to the cloud so the therapist/parent see this from any device. Fire-and-forget; the RPC
  // rejects a code-less (local-only) child harmlessly. metrics carries the full detail — fluency,
  // which strategy, words right/attempted, and the stutter breakdown (what they struggled on).
  // Skipped entirely when the child chose to keep this run private (share === false).
  if (share) {
    void recordSessionCloud(studentCode, classCode || null, params.starsEarned, Math.round(params.durationSeconds * 1000), {
      gameName: params.gameName,
      strategyName: params.strategyName,
      wordsAttempted: params.wordsAttempted,
      wordsCorrect: params.wordsCorrect,
      fluencyScore: params.fluencyScore,
      strategyScore: params.strategyScore,
      stutter: {
        total: stutterEvents.total,
        blocks: stutterEvents.blocks,
        repetitions: stutterEvents.repetitions,
        prolongations: stutterEvents.prolongations,
      },
    });

    // Legacy sync endpoint (no-ops against the undeployed URL); kept harmless.
    syncService.syncIfPossible();
  }

  return record;
}

function applyHomeworkProgress(
  studentCode: string,
  classCode: string,
  gameName: string,
  strategyName: string,
  fluencyScore: number
): void {
  const homework = findHomeworkCompletion(studentCode, classCode, gameName, strategyName);
  if (!homework || homework.status === 'completed') return;

  const sessionsCompleted = homework.sessionsCompleted + 1;
  const averageFluencyScore =
    (homework.averageFluencyScore * homework.sessionsCompleted + fluencyScore) / sessionsCompleted;
  const status = sessionsCompleted >= HOMEWORK_COMPLETE_SESSION_THRESHOLD ? 'completed' : 'partial';

  updateHomeworkProgress(homework.id, {
    sessionsCompleted,
    averageFluencyScore,
    status,
    completedDate: status === 'completed' ? new Date().toISOString() : homework.completedDate,
  });

  // When the assignment is finished, mark it done in the cloud too, so it drops off the kid's
  // list and shows as completed on the therapist/parent dashboard. Fire-and-forget.
  if (status === 'completed') {
    void completeHomeworkCloud(studentCode, gameName);
  }
}
