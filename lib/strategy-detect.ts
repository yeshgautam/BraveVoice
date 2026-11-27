// Turns one BraveMic attempt's raw signals into a pass/fail verdict for the chosen fluency
// strategy. This is the rule the app now ENFORCES (see useSayWord in components/games/kit.tsx):
// the word must be right AND the chosen strategy must actually be heard. Plain, strategy-free
// speech does not pass — that was the whole point of the change.
//
// Reliability: Easy Onset, Stretchy Speech, Slow Speech and Cancellation each map to a real
// acoustic signal the native engine produces (smooth onset, prolongation, long duration, a bump
// that recovers smoothly). Light Contact — soft lip/tongue contact — is NOT recoverable from the
// loudness/pitch envelope, so when the child has specifically chosen Light Contact we accept any
// calm, fluent, correct attempt rather than fail them unfairly. In "all" mode only the four
// verifiable strategies count, so a plain word still does not pass.
//
// Thresholds live in STRATEGY_TUNING and will need a little tuning on a real device (the simulator
// can't feed real speech).

import type { Strategy } from '@/contexts/strategy-context';
import type { FluencyHint } from '@/lib/brave-mic';

export type StrategyChoice = Strategy | 'all';

export type AttemptSignals = {
  /** On-device speech recognition matched the target word (loose match). */
  matched: boolean;
  /** Whether word matching could even run (speech recognition permitted + available). When false
   *  we cannot check the word, so the word gate is skipped and only the strategy is judged. */
  canMatchWord: boolean;
  /** The engine heard a gentle, gradual voice onset (no hard glottal attack / block). */
  smoothStart: boolean;
  /** Disfluency signals heard this attempt. */
  hints: FluencyHint[];
  /** How long the word was held, ms — a proxy for slow / stretched speech. */
  heldMs: number;
  /** Acoustic onset time (ms) from brave-mic's amplitude envelope — a gentle Easy Onset rises
   *  gradually; a hard glottal attack spikes in well under this. Optional: absent on the simulator
   *  or before calibration, where the coarse onset flag / hold time are used instead. */
  attackMs?: number | null;
  /** Continuous voiced duration of the first syllable (ms), from the envelope. Optional. */
  firstVoicedMs?: number;
};

export type Verdict = 'success' | 'wrongWord' | 'noStrategy' | 'nothing';

export const STRATEGY_TUNING = {
  /** A hold at least this long (ms) reads as deliberately slow speech. */
  slowMinMs: 1300,
  /** Extra hold beyond slowMinMs that reads as a stretched/prolonged sound. */
  stretchExtraMs: 400,
  /** Easy Onset: an attack this slow (ms) or slower reads as a gentle, gradual onset. A hard
   *  glottal attack peaks in well under this (~30ms). Envelope-measured; tune on device. */
  easyMinAttackMs: 50,
  /** Stretchy Speech: first-syllable voicing held at least this long (ms). */
  stretchMinVoicedMs: 300,
};

const VERIFIABLE: Strategy[] = ['easyOnset', 'stretchySpeech', 'slowSpeech', 'cancellation'];

/** Did this attempt use the given strategy? */
export function usedStrategy(strategy: Strategy, a: AttemptSignals): boolean {
  const has = (h: FluencyHint) => a.hints.includes(h);
  switch (strategy) {
    case 'easyOnset':
      // Gentle, GRADUAL onset — the real acoustic signature. With the envelope we time the attack
      // slope (a hard glottal attack spikes to peak almost instantly); without it we fall back to
      // the engine's onset flag or a calm held word. A hard block never counts.
      if (has('block')) return false;
      if (a.attackMs != null) return a.attackMs >= STRATEGY_TUNING.easyMinAttackMs;
      return a.smoothStart || a.heldMs >= 450;
    case 'stretchySpeech':
      // Continuous voicing held on the first syllable — envelope-measured when available, else the
      // prolongation hint or a long hold.
      if (a.firstVoicedMs != null && a.firstVoicedMs > 0) return a.firstVoicedMs >= STRATEGY_TUNING.stretchMinVoicedMs;
      return has('prolongation') || a.heldMs >= STRATEGY_TUNING.slowMinMs + STRATEGY_TUNING.stretchExtraMs;
    case 'slowSpeech':
      // The whole word taken slowly.
      return a.heldMs >= STRATEGY_TUNING.slowMinMs;
    case 'cancellation':
      // A bump (block / repetition / prolongation) followed by a smooth recovery.
      return (has('block') || has('repetition') || has('prolongation')) && a.smoothStart;
    case 'lightContact':
      // Not recoverable from audio — accept a calm, fluent attempt (no hard block).
      return !has('block');
  }
}

/** Any of the four verifiable strategies clearly used (Light Contact excluded on purpose). */
export function anyVerifiableStrategy(a: AttemptSignals): boolean {
  return VERIFIABLE.some((s) => usedStrategy(s, a));
}

/**
 * Judge an attempt against the active strategy choice.
 * - `wrongWord`   — word could be checked and did not match (gentle retry).
 * - `noStrategy`  — word is right (or uncheckable) but the chosen strategy was not heard (cue + retry).
 * - `success`     — word right + strategy heard (Fin claps).
 */
export function judgeAttempt(choice: StrategyChoice, a: AttemptSignals): Verdict {
  if (a.canMatchWord && !a.matched) return 'wrongWord';
  const ok = choice === 'all' ? anyVerifiableStrategy(a) : usedStrategy(choice, a);
  return ok ? 'success' : 'noStrategy';
}
