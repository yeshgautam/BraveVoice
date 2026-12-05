// Loose target-word matching for BraveMic (pure, no React Native — unit-testable in Node).
// Kids mispronounce and stutter; a brave attempt that sounds roughly like the word counts — but it
// must still be THE WORD, not merely rhyme with it. The balance:
//   • accept the recognizer's spelling of the SAME sounds ("elephant" ← "elefant", "Aneetha" ← "anita")
//   • accept a solid prefix of a LONGER word (a stutterer trailing off: "penguin" ← "pengu")
//   • reject different words that merely share a skeleton ("sun" ✗ "soon", "cat" ✗ "cap", "house" ✗ "mouse")
// We compare a PHONETIC KEY (how the word sounds), require the first sound to agree, and allow only a
// small, length-scaled number of slips. Vowels are normalized by SOUND FAMILY (so ee≈ea≈ie) but NOT
// flattened to one symbol (that merged sun/soon/seen and was far too loose).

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

/** Reduce a word to how it SOUNDS. Vowel digraphs collapse to their sound family; distinct vowel
 *  sounds stay distinct (u ≠ oo). Confused consonants are canonicalized. Doubles collapse. The result
 *  keeps enough vowel identity that "sun" and "soon" are different, while "ee" and "ea" read alike. */
export function phoneticKey(s: string): string {
  let x = s.toLowerCase().replace(/[^a-z]/g, '');
  if (!x) return '';
  x = x
    // vowel sound-families (distinct uppercase tokens so they don't collide with single vowels)
    .replace(/ee|ea|ie|ey/g, 'E') // long-e: see/sea/field/key
    .replace(/oo/g, 'U') // long-oo: moon (stays distinct from short u)
    .replace(/ou|ow/g, 'O') // out/cow
    .replace(/au|aw/g, 'A') // paw/haul
    .replace(/oi|oy/g, 'Y') // coin/toy
    // confused consonants
    .replace(/ph/g, 'f')
    .replace(/sch/g, 'sk')
    .replace(/sh/g, '$')
    .replace(/ch/g, '%')
    .replace(/th/g, 't') // th is routinely heard as t/d
    .replace(/ng/g, '&')
    .replace(/wh/g, 'w')
    .replace(/gh/g, '') // usually silent (night, light)
    .replace(/qu/g, 'kw')
    .replace(/ck/g, 'k')
    .replace(/x/g, 'ks')
    .replace(/c([eiy])/g, 's$1') // soft c
    .replace(/c/g, 'k') // hard c
    .replace(/z/g, 's')
    .replace(/(.)\1+/g, '$1'); // collapse doubled letters
  return x;
}

/** Same word by sound? Requires the first sound to agree, then exact key or a small length-scaled
 *  edit distance (short words must be exact; longer words tolerate the odd recognizer slip). */
function soundsLike(heardKey: string, goalKey: string, goalLen: number): boolean {
  if (!heardKey || !goalKey) return false;
  if (heardKey[0] !== goalKey[0]) return false; // onset must match — kills cat/bat, sun/fun, house/mouse
  if (heardKey === goalKey) return true;
  const tol = goalLen >= 8 ? 2 : goalLen >= 5 ? 1 : 0; // ≤4 chars: exact only
  return tol > 0 && editDistance(heardKey, goalKey) <= tol;
}

/** Does a heard attempt count as the target word? */
export function looseMatch(heard: string, target: string): boolean {
  const goal = norm(target).join('');
  if (!goal) return false;
  const words = norm(heard);
  if (words.length === 0) return false;
  const goalKey = phoneticKey(goal);
  // Candidates: each heard word, the whole thing joined, and adjacent pairs (the recognizer often
  // splits one spoken word into two).
  const candidates = [...words, words.join('')];
  for (let i = 0; i < words.length - 1; i++) candidates.push(words[i] + words[i + 1]);
  // Trailing-off: a stutterer may get out only the first part of a LONGER word. Accept a solid prefix
  // (≥60% of the letters, and the word has to be reasonably long to begin with).
  const minPrefix = Math.ceil(goal.length * 0.6);
  return candidates.some(
    (w) =>
      w === goal ||
      (goal.length >= 4 && w.includes(goal)) || // recognizer returned the word inside a phrase
      (goal.length >= 5 && w.length >= minPrefix && goal.startsWith(w)) ||
      soundsLike(phoneticKey(w), goalKey, goal.length)
  );
}
