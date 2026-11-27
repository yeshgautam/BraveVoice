// Per-attempt acoustic features computed in JS from the native dB amplitude envelope
// (brave-mic's `onFrame` stream). This is what lets strategy detection tell "used the strategy"
// from "just made a sound" — e.g. a gentle Easy Onset RISES gradually, while a hard glottal attack
// spikes to peak almost instantly. Everything here is pure JS, so thresholds tune over-the-air.
//
// Reference (acoustic cues per strategy, starting thresholds — tune on device):
//   Easy onset     — attack slope: gradual rise ~80–200ms; hard glottal attack peaks in <~30ms.
//   Stretchy       — continuous voicing on the first syllable held ~300ms+ without a break.
// (Slow / Light Contact / Cancellation still use duration / coarse hints for now.)

export type EnvFrame = { t: number; db: number };

export type Acoustics = {
  /** ms from voicing onset to near-peak of the first voiced run. Small = hard/spiky attack. */
  attackMs: number | null;
  /** Continuous voiced duration of the first voiced run, ms. */
  firstVoicedMs: number;
  /** Total voiced time across the attempt, ms (envelope-derived). */
  voicedMs: number;
  /** Loudest frame, dBFS. */
  peakDb: number;
};

/** How far above the noise floor (dB) a frame must be to count as voiced. */
export const VOICE_MARGIN_DB = 8;
/** Frames of sub-threshold dip tolerated inside one continuous voiced run (×20ms ≈ 40ms). */
const RUN_MISS_FRAMES = 2;
/** dB below the run's peak that still counts as "reached peak" for attack timing. */
const NEAR_PEAK_DB = 3;

const EMPTY: Acoustics = { attackMs: null, firstVoicedMs: 0, voicedMs: 0, peakDb: -100 };

export function extractAcoustics(frames: EnvFrame[], floorDb: number): Acoustics {
  if (frames.length < 3) return EMPTY;
  const thr = floorDb + VOICE_MARGIN_DB;
  const n = frames.length;
  const dt = Math.max(1, (frames[n - 1].t - frames[0].t) / (n - 1));

  let peakDb = -100;
  let voicedMs = 0;
  for (const f of frames) {
    if (f.db > peakDb) peakDb = f.db;
    if (f.db > thr) voicedMs += dt;
  }

  const onset = frames.findIndex((f) => f.db > thr);
  if (onset < 0) return { ...EMPTY, voicedMs, peakDb };

  // End of the first continuous voiced run (tolerating short dips).
  let end = onset;
  let misses = 0;
  for (let i = onset; i < n; i++) {
    if (frames[i].db > thr) {
      end = i;
      misses = 0;
    } else if (++misses > RUN_MISS_FRAMES) {
      break;
    }
  }
  const firstVoicedMs = frames[end].t - frames[onset].t + dt;

  // Attack: time from onset to the first frame within NEAR_PEAK_DB of the run's peak.
  let runPeak = -100;
  let runPeakIdx = onset;
  for (let i = onset; i <= end; i++) {
    if (frames[i].db > runPeak) {
      runPeak = frames[i].db;
      runPeakIdx = i;
    }
  }
  let reachIdx = runPeakIdx;
  for (let i = onset; i <= runPeakIdx; i++) {
    if (frames[i].db >= runPeak - NEAR_PEAK_DB) {
      reachIdx = i;
      break;
    }
  }
  const attackMs = frames[reachIdx].t - frames[onset].t;

  return { attackMs, firstVoicedMs, voicedMs, peakDb };
}
