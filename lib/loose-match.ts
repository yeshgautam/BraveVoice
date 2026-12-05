// Loose target-word matching for BraveMic (pure, no React Native — unit-testable in Node).
// Kids mispronounce and stutter; a brave attempt that sounds roughly like the word counts.
//
// On-device speech recognition (SFSpeechRecognizer) does NOT know names / uncommon words, so for a
// quieter or less typical voice it transcribes the SAME sound as a different spelling ("Aneetha" →
// "anita"/"aneeta"/"a near"). So beyond spelling-distance we also compare how the words SOUND via a
// phonetic key — short words stay strict (the word must be right), longer/harder words get phonetic
// slack so a correctly-said hard word isn't rejected just because the recognizer spelled it its way.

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

/** Reduce a word to how it SOUNDS: canonicalize the consonant sounds the recognizer confuses, then
 *  collapse every vowel run to one slot (so ee/ea/i/eigh all read the same) and drop doubles. Two
 *  words with the same (or nearly the same) key are heard as the same word. */
export function phoneticKey(s: string): string {
  let x = s.toLowerCase().replace(/[^a-z]/g, '');
  if (!x) return '';
  x = x
    .replace(/ph/g, 'f')
    .replace(/sch/g, 'sk')
    .replace(/sh/g, '$') // single-sound tokens (digits/symbols never collide with letters)
    .replace(/ch/g, '%')
    .replace(/th/g, '@')
    .replace(/ng/g, '&')
    .replace(/wh/g, 'w')
    .replace(/gh/g, '') // usually silent (night, light, high)
    .replace(/qu/g, 'kw')
    .replace(/ck/g, 'k')
    .replace(/x/g, 'ks')
    .replace(/c([eiy])/g, 's$1') // soft c
    .replace(/c/g, 'k') // hard c
    .replace(/z/g, 's')
    .replace(/[aeiou]+/g, 'a') // every vowel run → one vowel slot
    .replace(/(.)\1+/g, '$1'); // collapse doubled letters
  return x;
}

/** Same sound? Exact phonetic key, or within a small phonetic edit distance that scales with length:
 *  short words need an exact sound match (keeps "cat" from passing "cap"); longer/harder words
 *  tolerate a slip or two (so "Aneetha" matches the recognizer's "anita"/"aneeta"). */
function soundsLike(heardKey: string, goalKey: string): boolean {
  if (!heardKey || !goalKey) return false;
  if (heardKey === goalKey) return true;
  const slack = Math.floor(goalKey.length / 5); // len ≤4→0 (exact only), 5–9→1, 10+→2
  return slack > 0 && editDistance(heardKey, goalKey) <= slack;
}

/** Kids mispronounce — accept the target, a close prefix, a near-miss spelling, or a near-miss SOUND. */
export function looseMatch(heard: string, target: string): boolean {
  const goal = norm(target).join('');
  if (!goal) return false;
  const words = norm(heard);
  if (words.length === 0) return false;
  const prefixLen = Math.max(2, Math.floor(goal.length * MATCH_PREFIX_RATIO));
  const prefix = goal.slice(0, prefixLen);
  const goalKey = phoneticKey(goal);
  const candidates = [...words, words.join('')];
  for (let i = 0; i < words.length - 1; i++) candidates.push(words[i] + words[i + 1]);
  return candidates.some(
    (w) =>
      w === goal ||
      w.includes(goal) ||
      (w.length >= prefixLen && goal.startsWith(w)) ||
      w.startsWith(prefix) ||
      editDistance(w, goal) <= Math.max(1, Math.floor(goal.length * 0.34)) ||
      soundsLike(phoneticKey(w), goalKey)
  );
}
