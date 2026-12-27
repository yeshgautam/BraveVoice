// Fetches homework assigned by the therapist (via the app's admin flow, written to the
// "Homework Assignments" sheet tab). Falls back to the last cached assignment (this
// device's local `homework_completions` table) whenever the server can't be reached, so
// the home screen still has something to show offline.

import {
  findHomeworkCompletion,
  insertHomeworkCompletion,
  listHomeworkCompletions,
} from '@/lib/session-sync/database';
import { studentHomeworkRpc } from '@/lib/accounts/cloud';
import { AssignedHomework, HOMEWORK_COMPLETE_SESSION_THRESHOLD, HomeworkChallenge } from '@/lib/session-sync/types';

export type FetchHomeworkResult = {
  source: 'server' | 'cache';
  challenges: HomeworkChallenge[];
};

export async function fetchHomework(studentCode: string, classCode: string): Promise<FetchHomeworkResult> {
  // The homework RPC is keyed only by the student code — a class code isn't required (and some
  // students don't have one), so don't gate the server fetch on it.
  if (!studentCode) {
    return { source: 'cache', challenges: cachedChallenges(studentCode, classCode) };
  }

  try {
    // Student is code-only (no Supabase auth), so read via the anon-granted RPC. Each cloud
    // homework row carries one or more technique items; flatten them into assignment cards.
    const rows = await studentHomeworkRpc(studentCode);
    const assigned: AssignedHomework[] = rows.flatMap((h) =>
      h.items.map((it) => ({
        strategy: it.technique,
        game: it.game,
        focus: it.difficulty,
        level: it.difficulty,
        reps: it.repetitions,
        assigned: h.assignedAt,
        due: '',
        status: 'assigned',
        grading: it.grading,
        words: it.words,
      }))
    );
    const challenges = assigned.map((item) => mergeWithLocalProgress(studentCode, classCode, item));
    return { source: 'server', challenges };
  } catch {
    // Offline or backend unreachable — fall back to what was cached from the last
    // successful fetch.
    return { source: 'cache', challenges: cachedChallenges(studentCode, classCode) };
  }
}

/** Upserts a local progress row for this assignment (if one doesn't exist yet) and merges it in. */
function mergeWithLocalProgress(studentCode: string, classCode: string, item: AssignedHomework): HomeworkChallenge {
  let local = findHomeworkCompletion(studentCode, classCode, item.game, item.strategy);
  if (!local) {
    local = insertHomeworkCompletion({
      studentCode,
      classCode,
      gameName: item.game,
      strategyName: item.strategy,
      assignedDate: item.assigned,
      completedDate: null,
      status: 'not_started',
      sessionsCompleted: 0,
      averageFluencyScore: 0,
    });
  }

  return {
    game: item.game,
    strategy: item.strategy,
    focus: item.focus,
    due: item.due,
    status: local.status,
    progress: Math.min(1, local.sessionsCompleted / HOMEWORK_COMPLETE_SESSION_THRESHOLD),
    grading: item.grading,
    words: item.words,
    assigned: item.assigned,
  };
}

function cachedChallenges(studentCode: string, classCode: string): HomeworkChallenge[] {
  if (!studentCode || !classCode) return [];

  return listHomeworkCompletions(studentCode, classCode)
    .filter((hw) => hw.status !== 'completed')
    .map((hw) => ({
      game: hw.gameName,
      strategy: hw.strategyName,
      status: hw.status,
      progress: Math.min(1, hw.sessionsCompleted / HOMEWORK_COMPLETE_SESSION_THRESHOLD),
    }));
}
