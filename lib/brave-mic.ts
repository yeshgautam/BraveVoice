// BraveMic — the one microphone service for the whole app (games, onboarding, practice).
//
// Core principle: the mic DETECTS speech effort and REWARDS it. It never grades, corrects or
// punishes. Privacy is absolute: the native engine (modules/stutter-detector) streams loudness from
// the live buffer and analyses it in memory — nothing is recorded, stored, or sent anywhere, and
// speech recognition runs on-device only.
//
// Layers, all fed by the same native tap:
//   1. Voice activity — ~1s ambient calibration, then voice = sustained loudness above the floor
//      plus a margin. A smoothed 0–1 `micVolume` drives ripples and Fin's reactions.
//   2. Word units — voiced bursts → onWord(count). Generous: an unsure split counts as two, and a
//      long continuous utterance ticks a word every ~1.2s.
//   3. Target word — on-device SFSpeechRecognizer, matched LOOSELY. A brave attempt that doesn't
//      match is still an attempt (heardSomething), never an error.
//   4. Fluency hints — the native stutter engine's signals surfaced only as positive extras
//      (e.g. 'smoothStart'). They never change rewards and are never shown as mistakes.
//
// Ownership: exactly one consumer owns the mic at a time; a new start() takes it over. The mic is
// held while Fin speaks (lib/mic-activity) and stops the instant the app leaves the foreground.
//
// Hold-to-talk: sessions with `holdToTalk` only listen while the child holds the mic button down.
// Pauses don't end the attempt; letting go does (finishHeldAttempt), and the mic turns off then.

import { AppState, Platform } from 'react-native';
import { makeMutable } from 'react-native-reanimated';

import { looseMatch } from '@/lib/loose-match';
import { isFinTalking, onFinTalkingChange } from '@/lib/mic-activity';
import { getIdentityValue, setIdentityValue } from '@/lib/session-sync/database';
import StutterDetector from '@/modules/stutter-detector/src/StutterDetectorModule';

/* ------------------------------------------------------------------ */
/* Tuning (shipped values — see the debug overlay to tune live)          */
/* ------------------------------------------------------------------ */

export const MIC_TUNING = {
  /** Ambient calibration window when listening starts… */
  calibrationMs: 1000,
  /** …after ignoring the input's first frames while it settles. */
  settleMs: 300,
  /** Floor = this percentile of the calibration frames (robust if the kid talks right away). */
  floorPercentile: 0.2,
  /** Voice = loudness above floor + margin. Small margin = generous for quiet, high kid voices. */
  voiceMarginDb: 7,
  /** Once inside a burst, stay "voiced" down to this much below the voice threshold. */
  releaseHysteresisDb: 3,
  /** Floor is clamped to this range (dBFS). */
  floorMinDb: -85,
  floorMaxDb: -32,
  /** Sustained voice needed before it counts as speech. */
  onsetMs: 150,
  /** Below-threshold frames tolerated while confirming an onset. */
  onsetMissFrames: 1,
  /** Silence that separates two words. */
  wordGapMs: 250,
  /** A burst counts as a word once it has lasted this long… */
  wordMinMs: 200,
  /** …and a continuous burst ticks another word every this-many ms. */
  longTickMs: 1200,
  /** Internal dip (unsure one-or-two-words) → counts as a second word. */
  dipDb: 4,
  dipMinMs: 20,
  minWordSpacingMs: 250,
  /** Silence that ends an utterance (a target-word attempt). */
  utteranceEndMs: 700,
  /** Wait for the recognizer's final words after an utterance ends. */
  recognizerGraceMs: 400,
  /** Steady-noise guard: a "voice" burst this flat (dB std-dev) for this long is room noise. */
  noiseStdDb: 2.5,
  noiseWindowMs: 1500,
  /** Volume: dB above the floor that maps to 1.0, and smoothing time constant. */
  volumeRangeDb: 35,
  volumeTauMs: 50,
} as const;

const T = MIC_TUNING;
const DEFAULT_FLOOR_DB = -60;

/* ------------------------------------------------------------------ */
/* Types                                                                 */
/* ------------------------------------------------------------------ */

export type BraveMicMode = 'ambient' | 'targetWord';
export type FluencyHint = 'repetition' | 'prolongation' | 'block' | 'smoothStart';
export type TargetAttempt = {
  matched: boolean;
  heardSomething: boolean;
  /** The recognizer produced some transcript this attempt. false = it heard nothing usable (common
   *  for quiet/atypical voices) — so a non-match means "recognizer failed", not "wrong word". */
  transcribed: boolean;
  target: string;
  voicedMs: number;
};

export type BraveMicHandlers = {
  onWord?: (count: number) => void;
  onTargetAttempt?: (attempt: TargetAttempt) => void;
  onFluencyHint?: (hint: FluencyHint) => void;
  /** Whole seconds of continuous silence (1, 2, 3…). Games use 5 for Fin's encouragement. */
  onSilence?: (seconds: number) => void;
  onVoiceStart?: () => void;
  onVoiceEnd?: (voicedMs: number) => void;
  /** Total detected-voice time this session, updated live while voicing. */
  onVoicedMs?: (totalMs: number) => void;
  /** Raw loudness frames (dBFS) for analysers built on top (e.g. strategy scoring). */
  onFrame?: (db: number, tMs: number) => void;
  onListeningChange?: (listening: boolean) => void;
};

export type MicSession = {
  id: number;
  mode: BraveMicMode;
  targetWord?: string;
  ageYears?: number;
  /** Listen only while the button is held; the attempt ends on release (finishHeldAttempt). */
  holdToTalk?: boolean;
  handlers: { current: BraveMicHandlers };
};

export type MicDebugState = {
  available: boolean;
  listening: boolean;
  heldForFin: boolean;
  calibrating: boolean;
  mode: BraveMicMode | null;
  target: string;
  db: number;
  floorDb: number;
  thresholdDb: number;
  volume: number;
  voicing: boolean;
  wordCount: number;
  lastWordAt: number;
  voicedMs: number;
  silenceSec: number;
  hypothesis: string;
  lastAttempt: string;
  lastHint: string;
  onDeviceRecognition: boolean;
  speechAllowed: boolean;
  micAllowed: boolean;
  lastStopReason: string;
  lastError: string;
};

/* ------------------------------------------------------------------ */
/* Shared live values                                                    */
/* ------------------------------------------------------------------ */

/** Smoothed live loudness 0–1 (for ripples, meters, Fin). */
export const micVolume = makeMutable(0);

const native = Platform.OS === 'ios' ? StutterDetector : null;

let owner: MicSession | null = null;
let nativeListening = false;
let heldForFin = isFinTalking();
let micAllowed: boolean | null = null;
let speechAllowed: boolean | null = null;

// Analysis state (reset per session start).
let clockMs = 0;
let calibrating = false;
let calibrationFrames: number[] = [];
let floorDb = DEFAULT_FLOOR_DB;
let haveFloor = false;
let smoothedVolume = 0;
let lastDb = -100;

let candidateStart: number | null = null;
let candidateMisses = 0;
let inBurst = false;
let burstStart = 0;
let burstCounted = 0;
let lastCountAt = -1e9;
let burstPeak = -100;
let dipMs = 0;
let lastVoicedAt: number | null = null;
let utterance = false;
let utteranceHints: FluencyHint[] = [];
let utteranceEndedAt = -1e9;
let attemptReported = false;
let pendingBlock = false;
let burstWindow: number[] = [];
let wordCount = 0;
let voicedMs = 0;
let silenceSecEmitted = 0;
// Quietest/loudest input while a hold-to-talk button is down (judges "heard something" even
// before the first calibration has finished).
let holdMinDb = 0;
let holdMaxDb = -100;
let hypothesis = '';
let graceTimer: ReturnType<typeof setTimeout> | null = null;

const listeners = new Set<() => void>();
const debugState: MicDebugState = {
  available: !!native,
  listening: false,
  heldForFin: false,
  calibrating: false,
  mode: null,
  target: '',
  db: -100,
  floorDb: DEFAULT_FLOOR_DB,
  thresholdDb: DEFAULT_FLOOR_DB + T.voiceMarginDb,
  volume: 0,
  voicing: false,
  wordCount: 0,
  lastWordAt: 0,
  voicedMs: 0,
  silenceSec: 0,
  hypothesis: '',
  lastAttempt: '',
  lastHint: '',
  onDeviceRecognition: false,
  speechAllowed: false,
  micAllowed: false,
  lastStopReason: '',
  lastError: '',
};
let debugTimer: ReturnType<typeof setTimeout> | null = null;

function notify() {
  if (debugTimer) return;
  debugTimer = setTimeout(() => {
    debugTimer = null;
    Object.assign(debugState, {
      listening: nativeListening,
      heldForFin,
      calibrating,
      mode: owner?.mode ?? null,
      target: owner?.targetWord ?? '',
      db: lastDb,
      floorDb,
      thresholdDb: threshold(),
      volume: smoothedVolume,
      voicing: inBurst,
      wordCount,
      voicedMs,
      silenceSec: silenceSecEmitted,
      hypothesis,
      onDeviceRecognition: safe(() => native?.isOnDeviceRecognitionAvailable() ?? false, false),
      speechAllowed: !!speechAllowed,
      micAllowed: !!micAllowed,
    });
    listeners.forEach((l) => l());
  }, 80);
}

export function subscribeMic(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export const getMicDebugState = () => debugState;

const safe = <V>(fn: () => V, fallback: V): V => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

/** While (re)calibrating with a floor already known this session, judge voice against the known
 *  floor or the quietest frames so far (whichever is higher) plus headroom, so a child who starts
 *  talking at once still counts but the input waking up doesn't. */
const threshold = () => {
  if (calibrating) {
    // Cold start (no floor yet): nothing counts until the ~1s calibration is done.
    if (!haveFloor || calibrationFrames.length < 5) return 0;
    const sorted = [...calibrationFrames].sort((a, b) => a - b);
    const quiet = sorted[Math.floor(sorted.length * T.floorPercentile)];
    return Math.max(floorDb, quiet) + T.voiceMarginDb + 4;
  }
  return floorDb + T.voiceMarginDb;
};
const emit = <K extends keyof BraveMicHandlers>(key: K, ...args: Parameters<NonNullable<BraveMicHandlers[K]>>) => {
  const fn = owner?.handlers.current[key] as ((...a: unknown[]) => void) | undefined;
  try {
    fn?.(...args);
  } catch (e) {
    console.warn('[BraveMic] handler error', e);
  }
};

/* ------------------------------------------------------------------ */
/* Native wiring                                                         */
/* ------------------------------------------------------------------ */

if (native) {
  native.addListener('onLevels', ({ frames, frameMs }) => {
    for (const db of frames) handleFrame(db, frameMs);
    notify();
  });
  native.addListener('onSpeechResult', ({ transcript }) => {
    hypothesis = transcript;
    if (owner?.mode === 'targetWord' && !owner.holdToTalk && owner.targetWord && utterance && !attemptReported) {
      if (looseMatch(transcript, owner.targetWord)) reportAttempt(true);
    }
    notify();
  });
  native.addListener('onStutterDetected', ({ type }) => {
    if (type === 'none') return;
    // Hints only ever matter while the child is speaking; silence before speech is not a "block".
    // The engine flags any stretch of silence as a "block"; only a pause INSIDE an utterance that
    // the child then speaks through counts (held until they resume, dropped otherwise).
    if (type === 'block') {
      if (utterance) pendingBlock = true;
      return;
    }
    const relevant = utterance || clockMs - utteranceEndedAt < 800;
    if (!relevant) return;
    const hint = type as FluencyHint;
    utteranceHints.push(hint);
    debugState.lastHint = `${hint} @${(clockMs / 1000).toFixed(1)}s`;
    emit('onFluencyHint', hint);
  });
  native.addListener('onError', ({ message }) => {
    debugState.lastError = message;
    // Couldn't start (no input device, session refused…): tell the owner the mic is off so
    // nothing waits forever — games end the attempt neutrally.
    if (owner && !nativeListening) emit('onListeningChange', false);
    notify();
  });
  native.addListener('onListeningChange', ({ listening, reason }) => {
    const was = nativeListening;
    nativeListening = listening;
    if (!listening) {
      debugState.lastStopReason = reason;
      micVolume.value = 0;
      smoothedVolume = 0;
    }
    if (was !== listening && !heldForFin) emit('onListeningChange', listening);
    notify();
  });
}

// Belt and braces: the native engine already stops on resign-active; mirror it here, and resume
// for the same owner when the app comes back.
AppState.addEventListener('change', (state) => {
  if (state !== 'active') {
    if (nativeListening) safe(() => native?.stopListening(), undefined);
    // A held button can't still be held when the child comes back: end that session for good.
    if (owner?.holdToTalk) {
      const held = owner;
      owner = null;
      try {
        held.handlers.current.onListeningChange?.(false);
      } catch {}
    }
    return;
  }
  if (owner && !nativeListening && !heldForFin) startNative(true);
});

onFinTalkingChange((talking) => {
  heldForFin = talking;
  if (talking) {
    // The mic never listens while Fin's voice plays.
    if (nativeListening) safe(() => native?.stopListening(), undefined);
  } else if (owner && !nativeListening && AppState.currentState === 'active') {
    startNative(false);
  }
  notify();
});

function resetAnalysis(recalibrate: boolean) {
  candidateStart = null;
  candidateMisses = 0;
  inBurst = false;
  burstCounted = 0;
  lastVoicedAt = null;
  utterance = false;
  utteranceHints = [];
  attemptReported = false;
  silenceSecEmitted = 0;
  hypothesis = '';
  holdMinDb = 0;
  holdMaxDb = -100;
  if (graceTimer) clearTimeout(graceTimer);
  graceTimer = null;
  if (recalibrate || !haveFloor) {
    calibrating = true;
    calibrationFrames = [];
  }
}

function startNative(recalibrate: boolean) {
  if (!native || !owner) return;
  if (heldForFin || AppState.currentState !== 'active') return;
  resetAnalysis(recalibrate);
  safe(() => native.setTargetWord(owner!.targetWord ?? '', owner!.ageYears ?? 8), undefined);
  safe(() => native.startListening({ recognize: owner!.mode === 'targetWord' && !!speechAllowed }), undefined);
  notify();
}

/* ------------------------------------------------------------------ */
/* Frame analysis                                                        */
/* ------------------------------------------------------------------ */

function handleFrame(db: number, frameMs: number) {
  clockMs += frameMs;
  const t = clockMs;
  lastDb = db;
  emit('onFrame', db, t);
  if (t > T.settleMs && db > -80) {
    holdMinDb = Math.min(holdMinDb, db);
    holdMaxDb = Math.max(holdMaxDb, db);
  }

  // 1. Calibration — the floor is a low percentile of the first second, so a child who starts
  //    talking straight away doesn't push it up. Voice detection runs meanwhile on the previous
  //    (or default) floor, so nothing they say is lost.
  if (calibrating) {
    // Skip the engine's start-up frames (digital near-silence before the input settles).
    if (t > T.settleMs && db > -80) calibrationFrames.push(db);
    const timedOut = t >= T.calibrationMs + T.settleMs + 1000;
    if (t >= T.calibrationMs + T.settleMs && (calibrationFrames.length > 0 || timedOut)) {
      // (A dead-silent input never produces usable frames — fall back rather than wait forever.)
      const sorted = [...calibrationFrames].sort((a, b) => a - b);
      const p = sorted[Math.floor(sorted.length * T.floorPercentile)] ?? DEFAULT_FLOOR_DB;
      floorDb = Math.max(T.floorMinDb, Math.min(T.floorMaxDb, p));
      haveFloor = true;
      calibrating = false;
    }
  }

  // Volume: dB above the floor, smoothed (~50ms).
  const raw = Math.max(0, Math.min(1, (db - floorDb - 2) / T.volumeRangeDb));
  const a = 1 - Math.exp(-frameMs / T.volumeTauMs);
  smoothedVolume += (raw - smoothedVolume) * a;
  micVolume.value = smoothedVolume;

  const thr = threshold();

  if (inBurst) {
    const voicedNow = db > thr - T.releaseHysteresisDb;
    // Speech rises and falls with every syllable; a hum, fan or TV-drone doesn't. A flat
    // "voice" means the floor was set too low (e.g. the input was still warming up) — re-base.
    burstWindow.push(db);
    const windowFrames = Math.round(T.noiseWindowMs / frameMs);
    if (burstWindow.length > windowFrames) burstWindow.shift();
    if (burstWindow.length === windowFrames) {
      const mean = burstWindow.reduce((x, y) => x + y, 0) / windowFrames;
      const sd = Math.sqrt(burstWindow.reduce((x, y) => x + (y - mean) ** 2, 0) / windowFrames);
      if (sd < T.noiseStdDb) {
        floorDb = Math.max(T.floorMinDb, Math.min(T.floorMaxDb, mean + 1));
        endBurst();
        lastVoicedAt = t - T.utteranceEndMs; // let the (noise) utterance close right away
        return;
      }
    }
    if (voicedNow) {
      lastVoicedAt = t;
      voicedMs += frameMs;
      emit('onVoicedMs', voicedMs);
      // Unsure if it was one word or two? A clear dip then rise inside a burst counts two.
      if (db < burstPeak - T.dipDb) {
        dipMs += frameMs;
      } else {
        if (dipMs >= T.dipMinMs && burstCounted > 0 && t - lastCountAt >= T.minWordSpacingMs) countWord(t);
        dipMs = 0;
        burstPeak = Math.max(db, burstPeak - 0.25);
      }
      if (burstCounted === 0 && t - burstStart >= T.wordMinMs) countWord(t);
      else if (burstCounted > 0 && t - lastCountAt >= T.longTickMs) countWord(t);
    } else if (lastVoicedAt !== null && t - lastVoicedAt >= T.wordGapMs) {
      endBurst();
    }
  } else {
    if (db > thr) {
      if (candidateStart === null) {
        candidateStart = t - frameMs;
        candidateMisses = 0;
      }
      if (t - candidateStart >= T.onsetMs) startBurst(candidateStart, t, db);
    } else if (candidateStart !== null) {
      candidateMisses += 1;
      if (candidateMisses > T.onsetMissFrames) candidateStart = null;
    }

    // Slowly follow the room while nobody is talking (fast down, slow up).
    if (candidateStart === null && haveFloor && !calibrating) {
      if (db < floorDb) floorDb += (db - floorDb) * 0.08;
      else if (db < thr) floorDb += (db - floorDb) * 0.004;
      floorDb = Math.max(T.floorMinDb, Math.min(T.floorMaxDb, floorDb));
    }

    if (utterance && lastVoicedAt !== null && t - lastVoicedAt >= T.utteranceEndMs) endUtterance();

    const silentFrom = lastVoicedAt ?? 0;
    const silentSec = Math.floor((t - silentFrom) / 1000);
    if (silentSec > silenceSecEmitted) {
      silenceSecEmitted = silentSec;
      emit('onSilence', silentSec);
    }
  }
}

function startBurst(start: number, t: number, db: number) {
  inBurst = true;
  burstWindow = [];
  burstStart = start;
  burstCounted = 0;
  burstPeak = db;
  dipMs = 0;
  lastVoicedAt = t;
  voicedMs += t - start;
  emit('onVoicedMs', voicedMs);
  candidateStart = null;
  silenceSecEmitted = 0;
  if (utterance && pendingBlock) {
    pendingBlock = false;
    utteranceHints.push('block');
    debugState.lastHint = `block @${(clockMs / 1000).toFixed(1)}s`;
    emit('onFluencyHint', 'block');
  }
  if (!utterance) {
    utterance = true;
    pendingBlock = false;
    utteranceHints = [];
    attemptReported = false;
    // New utterance: clear the stutter engine's once-per-attempt latch (keep its audio window and
    // the recognizer, so the start of the word isn't lost).
    safe(() => native?.resetAttempt({ clearBuffers: false, recognition: false }), undefined);
    emit('onVoiceStart');
  }
}

function endBurst() {
  inBurst = false;
  dipMs = 0;
}

function countWord(t: number) {
  burstCounted += 1;
  lastCountAt = t;
  wordCount += 1;
  debugState.lastWordAt = Date.now();
  emit('onWord', wordCount);
}

function endUtterance() {
  utterance = false;
  pendingBlock = false;
  utteranceEndedAt = clockMs;
  const hints = utteranceHints;
  emit('onVoiceEnd', voicedMs);
  // Bonus-only: a start with no disfluency signal earns a little extra. Nothing else changes.
  if (!hints.includes('repetition') && !hints.includes('block') && !hints.includes('prolongation')) {
    debugState.lastHint = `smoothStart @${(clockMs / 1000).toFixed(1)}s`;
    emit('onFluencyHint', 'smoothStart');
  }
  // Hold-to-talk: a pause isn't the end — the attempt (and its transcript) runs until release.
  if (owner?.holdToTalk) return;
  if (owner?.mode === 'targetWord' && !attemptReported) {
    const session = owner;
    graceTimer = setTimeout(() => {
      graceTimer = null;
      if (owner !== session) return;
      reportAttempt(looseMatch(hypothesis, session.targetWord ?? ''));
      freshAttempt();
    }, T.recognizerGraceMs);
  } else {
    freshAttempt();
  }
}

function freshAttempt() {
  hypothesis = '';
  safe(() => native?.resetAttempt({ clearBuffers: true, recognition: true }), undefined);
}

function reportAttempt(matched: boolean, heardSomething = true) {
  if (!owner || attemptReported) return;
  attemptReported = true;
  const target = owner.targetWord ?? '';
  debugState.lastAttempt = `${matched ? 'MATCH' : heardSomething ? 'attempt' : 'nothing heard'} "${target}" ← "${hypothesis}"`;
  // voicedMs = how long the child actually VOICED speech this attempt (the engine rejects steady
  // noise). Consumers gate "did they really speak" on this, not on loudness alone.
  const transcribed = hypothesis.trim() !== '';
  emit('onTargetAttempt', { matched, heardSomething, transcribed, target, voicedMs });
  notify();
}

/* ------------------------------------------------------------------ */
/* Loose target matching                                                 */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Ownership API                                                         */
/* ------------------------------------------------------------------ */

let nextId = 1;
export const newSessionId = () => nextId++;

export async function ensureMicPermission(mode: BraveMicMode): Promise<boolean> {
  if (!native) return false;
  if (micAllowed !== true) {
    micAllowed = (await safe(() => native.requestMicPermissionAsync(), Promise.resolve({ granted: false }))).granted;
  }
  if (mode === 'targetWord' && speechAllowed === null) {
    speechAllowed = (await safe(() => native.requestSpeechPermissionAsync(), Promise.resolve({ granted: false })))
      .granted;
  }
  notify();
  return !!micAllowed;
}

/** Take over the mic for `session` (replacing any previous owner). */
export function acquireMic(session: MicSession) {
  if (owner && owner.id !== session.id) {
    const prev = owner;
    owner = null;
    if (nativeListening) safe(() => native?.stopListening(), undefined);
    try {
      prev.handlers.current.onListeningChange?.(false);
    } catch {}
  }
  owner = session;
  wordCount = 0;
  voicedMs = 0;
  if (session.holdToTalk && !nativeListening) {
    // Every press starts listening right away: reuse the room's known floor instead of a fresh
    // 1s calibration (which would swallow the start of the word).
    startNative(!haveFloor);
  } else if (nativeListening) {
    // Same owner re-acquiring (e.g. a new target word): keep the tap, start a fresh attempt.
    safe(() => native?.setTargetWord(session.targetWord ?? '', session.ageYears ?? 8), undefined);
    resetAnalysis(false);
    freshAttempt();
  } else {
    startNative(true);
  }
  notify();
}

export function releaseMic(sessionId: number) {
  if (!owner || owner.id !== sessionId) return;
  owner = null;
  if (graceTimer) clearTimeout(graceTimer);
  graceTimer = null;
  if (nativeListening) safe(() => native?.stopListening(), undefined);
  notify();
}

/**
 * Hold-to-talk release: the mic turns off now and the attempt is judged on what was heard while
 * the button was down — any voice counts (never graded); the transcript match is a bonus.
 */
export function finishHeldAttempt(sessionId: number) {
  if (!owner || owner.id !== sessionId) return;
  const session = owner;
  if (nativeListening) safe(() => native?.stopListening(), undefined);
  const heard = voicedMs > 0 || inBurst || hypothesis.trim() !== '' || (holdMaxDb > -80 && holdMaxDb - holdMinDb >= 12);
  if (heard && utterance && !utteranceHints.some((h) => h !== 'smoothStart')) {
    debugState.lastHint = `smoothStart @${(clockMs / 1000).toFixed(1)}s`;
    emit('onFluencyHint', 'smoothStart');
  }
  if (session.mode === 'targetWord') {
    reportAttempt(heard && looseMatch(hypothesis, session.targetWord ?? ''), heard);
  } else if (heard) {
    emit('onVoiceEnd', voicedMs);
  }
  owner = null;
  if (graceTimer) clearTimeout(graceTimer);
  graceTimer = null;
  notify();
}

export function updateMicTarget(sessionId: number, targetWord: string | undefined) {
  if (!owner || owner.id !== sessionId) return;
  owner.targetWord = targetWord;
  safe(() => native?.setTargetWord(targetWord ?? '', owner!.ageYears ?? 8), undefined);
  if (nativeListening) {
    resetAnalysis(false);
    freshAttempt();
  }
}

export const isMicOwner = (sessionId: number) => owner?.id === sessionId;
export const isMicListening = () => nativeListening;
export const getFloorDb = () => floorDb;
/** Whether target-word matching can actually run: speech recognition permitted AND on-device
 *  recognition available. When false, callers should skip the word gate (we can't check the word)
 *  and judge on the strategy alone. */
export const isWordMatchAvailable = () =>
  !!speechAllowed && safe(() => native?.isOnDeviceRecognitionAvailable() ?? false, false);

/* ------------------------------------------------------------------ */
/* Dev debug overlay toggle                                              */
/* ------------------------------------------------------------------ */

const DEBUG_KEY = 'devMicDebugOverlay';
let debugEnabled = (() => {
  try {
    return __DEV__ && getIdentityValue(DEBUG_KEY) === '1';
  } catch {
    return false;
  }
})();
const debugToggleListeners = new Set<(on: boolean) => void>();
export const isMicDebugEnabled = () => debugEnabled;
export function setMicDebugEnabled(on: boolean) {
  debugEnabled = __DEV__ && on;
  try {
    setIdentityValue(DEBUG_KEY, debugEnabled ? '1' : '0');
  } catch {}
  debugToggleListeners.forEach((l) => l(debugEnabled));
}
export function onMicDebugToggle(l: (on: boolean) => void) {
  debugToggleListeners.add(l);
  return () => {
    debugToggleListeners.delete(l);
  };
}
