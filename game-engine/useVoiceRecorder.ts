// Shared attempt recorder for older mic screens (useSpeechMetric strategy scoring,
// useDiagnosticRecording, the check-in voice note). Built on BraveMic (lib/brave-mic): it reads the
// LIVE loudness stream from the native engine — nothing is ever recorded to a file, stored or sent.
// Callers only supply scoring logic on top of the calibrated loudness samples it hands back.
//
// Attempt lifecycle: idle -> prepping (brief "get ready" beat) -> recording -> processing -> idle.
// Manual stop is always available once recording has started, regardless of `endMode`.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import {
  MIC_POLL_INTERVAL_MS,
  PREP_BEAT_MS,
  SILENCE_TOLERANCE_MS,
  WAVEFORM_BAR_COUNT,
} from '@/game-engine/audioRecordingConfig';
import {
  AMBIENT_SAMPLE_WINDOW_MS,
  LOUD_DB,
  RawSample,
  Sample,
  SILENCE_DB,
  VOICE_THRESHOLD,
  calibrateSamples,
  normalizeDb,
} from '@/game-engine/speechScoring';
import { useBraveMic } from '@/hooks/use-brave-mic';

export type VoiceRecorderPhase = 'idle' | 'prepping' | 'recording' | 'processing';

/**
 * How an attempt ends:
 * - 'auto': ends after `silenceToleranceMs` of trailing silence, or `maxDurationMs` as a safety net.
 * - 'manual': only ends on `stop()` or the `maxDurationMs` safety net (for techniques like
 *   Cancellation where mid-attempt silence is deliberate, correct technique).
 * - 'fixedDuration': records for exactly `maxDurationMs`.
 */
export type VoiceRecorderEndMode = 'auto' | 'manual' | 'fixedDuration';

export type VoiceRecorderOptions = {
  endMode?: VoiceRecorderEndMode;
  /** Only used when endMode is 'auto'. Defaults to the shared long tolerance. */
  silenceToleranceMs?: number;
  /** Absolute safety-net ceiling regardless of endMode. */
  maxDurationMs?: number;
  prepBeatMs?: number;
  /** Ambient dB floor from the onboarding mic-check baseline, if calibrated for this device. */
  calibratedFloorDb?: number;
};

export type VoiceRecorderResult = {
  samples: Sample[];
  durationMs: number;
  /** True if the whole attempt never crossed the voice threshold — nothing to score. */
  noSpeechDetected: boolean;
  /** True if the attempt was cut short by backgrounding or an audio interruption. */
  interrupted: boolean;
  /** This attempt's own ambient-floor dB reading (averaged from its first ~200ms). */
  ambientFloorDb: number;
};

const DEFAULT_MAX_DURATION_MS = 6000;
const EMPTY = (interrupted: boolean): VoiceRecorderResult => ({
  samples: [],
  durationMs: 0,
  ambientFloorDb: SILENCE_DB,
  noSpeechDetected: true,
  interrupted,
});

export function useVoiceRecorder(options: VoiceRecorderOptions = {}) {
  const endMode = options.endMode ?? 'auto';
  const silenceToleranceMs = options.silenceToleranceMs ?? SILENCE_TOLERANCE_MS;
  const maxDurationMs = options.maxDurationMs ?? DEFAULT_MAX_DURATION_MS;
  const prepBeatMs = options.prepBeatMs ?? PREP_BEAT_MS;
  const calibratedFloorDb = options.calibratedFloorDb;

  const [phase, setPhase] = useState<VoiceRecorderPhase>('idle');
  const [permissionDenied, setPermissionDenied] = useState(false);

  const liveLevel = useSharedValue(0);
  const liveWaveform = useSharedValue<number[]>(Array(WAVEFORM_BAR_COUNT).fill(0));
  // 1 = perfectly smooth control so far this attempt, 0 = a sharp jerk just happened.
  const liveSmoothness = useSharedValue(1);
  const recentLevelsRef = useRef<number[]>([]);

  const samplesRef = useRef<RawSample[]>([]);
  const startedAtRef = useRef(0);
  const hasVoicedRef = useRef(false);
  const resolveRef = useRef<((result: VoiceRecorderResult) => void) | null>(null);
  const maxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endpointTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordingActiveRef = useRef(false);
  const preppingRef = useRef(false);
  const silenceFloorRef = useRef(SILENCE_DB);
  const loudCeilingRef = useRef(LOUD_DB);
  // The stream delivers 20ms frames; scoring was tuned on ~60ms samples, so frames are averaged.
  const bucketRef = useRef<{ start: number; sum: number; n: number }>({ start: 0, sum: 0, n: 0 });
  const finishRef = useRef<(interrupted?: boolean) => void>(() => {});

  const clearTimers = useCallback(() => {
    for (const ref of [maxTimerRef, endpointTimerRef, prepTimerRef]) {
      if (ref.current) {
        clearTimeout(ref.current);
        ref.current = null;
      }
    }
  }, []);

  const pushSample = useCallback(
    (db: number, t: number) => {
      if (db > loudCeilingRef.current) loudCeilingRef.current = Math.min(LOUD_DB + 12, db);
      const level = normalizeDb(db, silenceFloorRef.current, loudCeilingRef.current);
      samplesRef.current.push({ t, db });

      liveLevel.value = withTiming(level, { duration: MIC_POLL_INTERVAL_MS * 1.4 });
      const gatedLevel = level < 0.05 ? 0 : level;
      liveWaveform.value = [...liveWaveform.value.slice(1), gatedLevel];

      const recent = recentLevelsRef.current;
      recent.push(level);
      if (recent.length > 5) recent.shift();
      let maxDelta = 0;
      for (let i = 1; i < recent.length; i++) maxDelta = Math.max(maxDelta, Math.abs(recent[i] - recent[i - 1]));
      liveSmoothness.value = withTiming(Math.max(0, Math.min(1, 1 - maxDelta * 3)), {
        duration: MIC_POLL_INTERVAL_MS * 1.4,
      });

      if (level > VOICE_THRESHOLD) {
        hasVoicedRef.current = true;
        if (endpointTimerRef.current) {
          clearTimeout(endpointTimerRef.current);
          endpointTimerRef.current = null;
        }
      } else if (endMode === 'auto' && hasVoicedRef.current && !endpointTimerRef.current) {
        endpointTimerRef.current = setTimeout(() => finishRef.current(false), silenceToleranceMs);
      }
    },
    [endMode, silenceToleranceMs, liveLevel, liveSmoothness, liveWaveform]
  );

  const mic = useBraveMic({
    mode: 'ambient',
    onFrame: (db) => {
      if (!recordingActiveRef.current) return;
      const t = Date.now() - startedAtRef.current;
      const b = bucketRef.current;
      b.sum += db;
      b.n += 1;
      if (t - b.start >= MIC_POLL_INTERVAL_MS) {
        pushSample(b.sum / b.n, t);
        bucketRef.current = { start: t, sum: 0, n: 0 };
      }
    },
    onListeningChange: (on) => {
      // Backgrounding / an audio interruption mid-attempt: end cleanly as "interrupted" so the
      // caller offers a neutral retry instead of a low score.
      if (!on && recordingActiveRef.current) finishRef.current(true);
    },
  });

  const finish = useCallback(
    (interrupted = false) => {
      if (!recordingActiveRef.current) {
        if (preppingRef.current) {
          preppingRef.current = false;
          clearTimers();
          mic.stop();
          setPhase('idle');
          resolveRef.current?.(EMPTY(interrupted));
          resolveRef.current = null;
        }
        return;
      }
      recordingActiveRef.current = false;
      clearTimers();
      setPhase('processing');
      mic.stop();

      const durationMs = Date.now() - startedAtRef.current;
      const samples = calibrateSamples(samplesRef.current, calibratedFloorDb);
      const ambientRaw = samplesRef.current.filter((s) => s.t <= AMBIENT_SAMPLE_WINDOW_MS);
      const ambientFloorDb =
        ambientRaw.length > 0 ? ambientRaw.reduce((sum, s) => sum + s.db, 0) / ambientRaw.length : SILENCE_DB;

      liveLevel.value = withTiming(0, { duration: 150 });
      liveSmoothness.value = withTiming(1, { duration: 150 });
      liveWaveform.value = Array(WAVEFORM_BAR_COUNT).fill(0);
      setPhase('idle');
      resolveRef.current?.({
        samples,
        durationMs,
        ambientFloorDb,
        noSpeechDetected: !hasVoicedRef.current,
        interrupted,
      });
      resolveRef.current = null;
    },
    [calibratedFloorDb, clearTimers, liveLevel, liveSmoothness, liveWaveform, mic]
  );
  finishRef.current = finish;

  const start = useCallback((): Promise<VoiceRecorderResult> => {
    return new Promise((resolve) => {
      if (recordingActiveRef.current || preppingRef.current) return;
      (async () => {
        samplesRef.current = [];
        recentLevelsRef.current = [];
        hasVoicedRef.current = false;
        silenceFloorRef.current =
          calibratedFloorDb !== undefined ? Math.max(SILENCE_DB, calibratedFloorDb) + 8 : SILENCE_DB;
        loudCeilingRef.current = LOUD_DB;
        resolveRef.current = resolve;
        preppingRef.current = true;
        setPhase('prepping');

        const granted = await mic.start();
        setPermissionDenied(!granted);
        if (!granted) {
          preppingRef.current = false;
          setPhase('idle');
          resolve(EMPTY(false));
          resolveRef.current = null;
          return;
        }

        prepTimerRef.current = setTimeout(() => {
          prepTimerRef.current = null;
          if (!preppingRef.current) return;
          preppingRef.current = false;
          startedAtRef.current = Date.now();
          bucketRef.current = { start: 0, sum: 0, n: 0 };
          recordingActiveRef.current = true;
          setPhase('recording');
          maxTimerRef.current = setTimeout(() => finishRef.current(false), maxDurationMs);
        }, prepBeatMs);
      })();
    });
  }, [mic, maxDurationMs, prepBeatMs, calibratedFloorDb]);

  /** Manually ends the current attempt early. Always available once recording has started. */
  const stop = useCallback(() => finishRef.current(false), []);

  useEffect(
    () => () => {
      clearTimers();
      preppingRef.current = false;
      recordingActiveRef.current = false;
    },
    [clearTimers]
  );

  return {
    phase,
    permissionDenied,
    liveLevel: liveLevel as SharedValue<number>,
    liveWaveform: liveWaveform as SharedValue<number[]>,
    liveSmoothness: liveSmoothness as SharedValue<number>,
    isRecording: phase === 'recording',
    isPrepping: phase === 'prepping',
    isProcessing: phase === 'processing',
    start,
    stop,
  };
}
