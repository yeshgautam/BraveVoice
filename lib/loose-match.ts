// Loose target-word matching for BraveMic (pure, no React Native — unit-testable in Node).
// Kids mispronounce and stutter; a brave attempt that sounds roughly like the word counts.

/** A heard word sharing this fraction of the target's start counts as a match. */
export const MATCH_PREFIX_RATIO = 0.6;

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z\s']/g, ' ')
    .replace(/'/g, '')
    .split(/\s+/)
    .filter(Boolean);

function editDistance(a: string, b: string) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

/** Kids mispronounce — accept the target, a close prefix, or a near-miss spelling. */
export function looseMatch(heard: string, target: string): boolean {
  const goal = norm(target).join('');
  if (!goal) return false;
  const words = norm(heard);
  if (words.length === 0) return false;
  const prefixLen = Math.max(2, Math.floor(goal.length * MATCH_PREFIX_RATIO));
  const prefix = goal.slice(0, prefixLen);
  const candidates = [...words, words.join('')];
  for (let i = 0; i < words.length - 1; i++) candidates.push(words[i] + words[i + 1]);
  return candidates.some(
    (w) =>
      w === goal ||
      w.includes(goal) ||
      (w.length >= prefixLen && goal.startsWith(w)) ||
      w.startsWith(prefix) ||
      editDistance(w, goal) <= Math.max(1, Math.floor(goal.length * 0.34))
  );
}
