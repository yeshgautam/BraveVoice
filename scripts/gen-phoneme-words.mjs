// Generates constants/phoneme-words-data.ts — big per-sound word banks (initial/medial/final),
// drawn from the CMU Pronouncing Dictionary and filtered to common, kid-appropriate words using a
// frequency list. Run: node scripts/gen-phoneme-words.mjs
import { writeFileSync } from 'node:fs';

const CMU = 'https://raw.githubusercontent.com/cmusphinx/cmudict/master/cmudict.dict';
const FREQ = 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/en/en_50k.txt';
const CAP = 500; // max words per position per sound

const BLOCK = new Set(
  ('ass arse damn hell crap sex sexy porn nude naked drug drugs beer wine vodka whiskey booze ' +
    'kill killed killing murder gun guns rifle pistol bullet blood bloody die died dead death ' +
    'hate hates damn bitch bastard idiot stupid dumb ugly fat fart butt poop pee penis vagina ' +
    'boob boobs breast breasts abortion rape rapist slave cocaine heroin weed marijuana cigarette ' +
    'cigar tobacco gamble casino suicide corpse coffin grave satan devil hell whore slut gay lesbian ' +
    'pregnant divorce lawyer lawsuit tax taxes mortgage bankrupt loan debt').split(/\s+/)
);

// ARPAbet (stress stripped) -> our sound key, for single consonants + simple vowels.
const CONS = {
  B: 'b', CH: 'ch', D: 'd', DH: 'th-voiced', F: 'f', G: 'g', HH: 'h', JH: 'j', K: 'k', L: 'l',
  M: 'm', N: 'n', NG: 'ng', P: 'p', R: 'r', S: 's', SH: 'sh', T: 't', TH: 'th', V: 'v', W: 'w',
  Y: 'y', Z: 'z', ZH: 'zh',
};
const VOWEL = {
  AE: 'short-a', EH: 'short-e', IH: 'short-i', AA: 'short-o', AH: 'short-u', UH: 'oo-short',
  EY: 'long-a', IY: 'long-e', AY: 'long-i', OW: 'long-o', UW: 'oo-long',
  AO: 'aw', AW: 'ow', OY: 'oi', ER: 'er',
};
// Vowel + R -> r-controlled key (overrides the base vowel when followed by R).
const RCTRL = { AA: 'ar', AO: 'or', EH: 'air', IH: 'ear', IY: 'ear', UH: 'ure', UW: 'ure', ER: 'er' };
// Initial consonant clusters -> blend key.
const BLENDS = {
  'B L': 'bl', 'K L': 'cl', 'F L': 'fl', 'G L': 'gl', 'P L': 'pl', 'S L': 'sl',
  'B R': 'br', 'K R': 'cr', 'D R': 'dr', 'F R': 'fr', 'G R': 'gr', 'P R': 'pr', 'T R': 'tr',
  'S K': 'sk', 'S M': 'sm', 'S N': 'sn', 'S P': 'sp', 'S T': 'st', 'S W': 'sw', 'T W': 'tw', 'K W': 'qu',
  'S P L': 'spl', 'S P R': 'spr', 'S T R': 'str', 'S K R': 'scr',
};
const VOWEL_SET = new Set(Object.keys(VOWEL).concat(['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW']));

const strip = (p) => p.replace(/[0-9]/g, '');
const isVowel = (p) => VOWEL_SET.has(strip(p));

async function main() {
  console.log('downloading cmudict + frequency list…');
  const [cmuText, freqText] = await Promise.all([
    fetch(CMU).then((r) => r.text()),
    fetch(FREQ).then((r) => r.text()),
  ]);

  // rank: word -> frequency rank (lower = more common)
  const rank = new Map();
  freqText.split('\n').forEach((line, i) => {
    const w = line.split(' ')[0]?.trim().toLowerCase();
    if (w && !rank.has(w)) rank.set(w, i);
  });

  // banks[key] = { initial:Set, medial:Set, final:Set }
  const banks = {};
  const add = (key, pos, word) => {
    if (!banks[key]) banks[key] = { initial: [], medial: [], final: [] };
    banks[key][pos].push(word);
  };

  const seen = new Set();
  for (const line of cmuText.split('\n')) {
    if (!line || line.startsWith(';;;')) continue;
    const parts = line.trim().split(/\s+/);
    let word = parts[0];
    const phones = parts.slice(1).map(strip).filter(Boolean);
    if (!word || !phones.length) continue;
    word = word.replace(/\(\d+\)$/, ''); // drop alt-pronunciation marker
    if (!/^[a-z]+$/.test(word)) continue; // letters only
    if (word.length < 2 || word.length > 11) continue;
    if (BLOCK.has(word)) continue;
    const r = rank.get(word);
    if (r === undefined || r > 25000) continue; // common words only
    if (seen.has(word)) continue;
    seen.add(word);

    const lastIdx = phones.length - 1;
    // Consonants (incl. digraphs): position by first/last phoneme match.
    phones.forEach((p, i) => {
      const ck = CONS[p];
      if (ck) {
        const pos = i === 0 ? 'initial' : i === lastIdx ? 'final' : 'medial';
        add(ck, pos, word);
      }
    });
    // R-controlled: a vowel immediately followed by R, OR ER itself.
    phones.forEach((p, i) => {
      if (p === 'ER') {
        const pos = i === 0 ? 'initial' : i === lastIdx ? 'final' : 'medial';
        add('er', pos, word);
      } else if (RCTRL[p] && phones[i + 1] === 'R') {
        const key = RCTRL[p];
        const pos = i === 0 ? 'initial' : i + 1 === lastIdx ? 'final' : 'medial';
        add(key, pos, word);
      }
    });
    // Plain vowels (skip if it's the r-controlled case handled above).
    phones.forEach((p, i) => {
      const vk = VOWEL[p];
      if (!vk) return;
      if (phones[i + 1] === 'R') return; // handled as r-controlled
      // long-u "yu": Y UW -> long-u
      let key = vk;
      if (p === 'UW' && phones[i - 1] === 'Y') key = 'long-u';
      const pos = i === 0 ? 'initial' : i === lastIdx ? 'final' : 'medial';
      add(key, pos, word);
    });
    // Blends: initial consonant cluster.
    const c3 = phones.slice(0, 3).join(' ');
    const c2 = phones.slice(0, 2).join(' ');
    if (BLENDS[c3] && !isVowel(phones[2])) add(BLENDS[c3], 'initial', word);
    else if (BLENDS[c2] && !isVowel(phones[1])) add(BLENDS[c2], 'initial', word);
  }

  // Order each list by frequency, cap, and emit.
  const out = {};
  for (const [key, b] of Object.entries(banks)) {
    out[key] = {};
    for (const pos of ['initial', 'medial', 'final']) {
      const uniq = [...new Set(b[pos])].sort((a, z) => (rank.get(a) ?? 1e9) - (rank.get(z) ?? 1e9));
      out[key][pos] = uniq.slice(0, CAP);
    }
  }

  const header =
    '// AUTO-GENERATED by scripts/gen-phoneme-words.mjs — do not edit by hand.\n' +
    '// Per-sound word banks (initial/medial/final) from the CMU dict, filtered to common words.\n\n' +
    'export type WordBank = { initial: string[]; medial: string[]; final: string[] };\n' +
    'export const PHONEME_WORDS: Record<string, WordBank> = ';
  writeFileSync(
    new URL('../constants/phoneme-words-data.ts', import.meta.url),
    header + JSON.stringify(out, null, 0) + ';\n'
  );

  // Report sizes.
  const rows = Object.entries(out).map(([k, v]) => `${k}: ${v.initial.length}/${v.medial.length}/${v.final.length}`);
  console.log('wrote constants/phoneme-words-data.ts');
  console.log('sounds:', rows.length, '| sample sizes (initial/medial/final):');
  console.log(rows.slice(0, 20).join('\n'));
}
main();
