// Badges the child has earned by winning a game. Saved on this iPad in the identity store.

import { getIdentityValue, setIdentityValue } from '@/lib/session-sync/database';

const KEY = 'earnedGameBadges';

export function earnedBadges(): Set<string> {
  try {
    return new Set(JSON.parse(getIdentityValue(KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

/** Returns true the first time this badge is earned. */
export function earnBadge(gameId: string): boolean {
  const set = earnedBadges();
  if (set.has(gameId)) return false;
  set.add(gameId);
  try {
    setIdentityValue(KEY, JSON.stringify([...set]));
  } catch {
    // Storage unavailable — the badge just won't persist.
  }
  return true;
}
