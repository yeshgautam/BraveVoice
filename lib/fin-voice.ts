// Fin's voice. Lines are pre-generated with Kokoro on a Mac (scripts/generate_fin_voice.py) and
// bundled — nothing is synthesized on the device and no voice service is called.
//
//   preloadFinVoice()  — create a player for every clip of FIN_VOICE (call once at app start)
//   finSpeak(key)      — say a line; a new line always stops the previous one (never overlap)
//   finStop()          — stop talking
//   setFinMuted(bool)  — global mute (owned by SettingsProvider)
//
// The microphone never listens while Fin talks: finSpeak marks Fin as talking (lib/mic-activity),
// which pauses BraveMic (lib/brave-mic); when the line ends, listening resumes.
//
// While a line plays, `finJaw` follows the clip's lip-sync track (read from the player's own
// playback position, so it can't drift) and `finBob` gives his body a gentle talking bob. Every
// <WavingFin> uses these by default.

import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { cancelAnimation, makeMutable, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { FIN_CLIPS, FinLineKey, FinVoice } from '@/lib/fin-voice-clips';
import { setFinTalking } from '@/lib/mic-activity';

export type { FinLineKey } from '@/lib/fin-voice-clips';

/** The voice the app speaks with — swap here after the A/B (am_puck, af_heart, af_bella, af_heart_up). */
export const FIN_VOICE: FinVoice = 'af_heart_up';

const FRAME_MS = 30;
const POLL_MS = 33;
/** Jaw scale at rest (his open smile) and fully closed. */
const JAW_REST = 1;
const JAW_CLOSED = 0.18;

/** Lower-jaw scale (1 = resting smile). */
export const finJaw = makeMutable(JAW_REST);
/** Talking body bob, in art units (0 when quiet). */
export const finBob = makeMutable(0);

const players = new Map<FinLineKey, AudioPlayer>();
let current: { key: FinLineKey; player: AudioPlayer; poll: ReturnType<typeof setInterval> } | null = null;
let muted = false;
let audioModeReady: Promise<void> | null = null;

function player(key: FinLineKey): AudioPlayer {
  let p = players.get(key);
  if (!p) {
    p = createAudioPlayer(FIN_CLIPS[FIN_VOICE][key].audio);
    players.set(key, p);
  }
  return p;
}

export function preloadFinVoice() {
  audioModeReady ??= setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  (Object.keys(FIN_CLIPS[FIN_VOICE]) as FinLineKey[]).forEach((key) => player(key));
}

function settle() {
  setFinTalking(false);
  cancelAnimation(finBob);
  finBob.value = withTiming(0, { duration: 160 });
  finJaw.value = withTiming(JAW_REST, { duration: 120 });
}

export function finStop() {
  if (!current) return;
  clearInterval(current.poll);
  try {
    current.player.pause();
  } catch {}
  current = null;
  settle();
}

export async function finSpeak(key: FinLineKey) {
  if (muted) return;
  finStop();
  // Pause the mic first — it must never listen while Fin's voice plays.
  setFinTalking(true);
  await (audioModeReady ??= setAudioModeAsync({ playsInSilentMode: true }).catch(() => {}));
  if (muted) {
    setFinTalking(false);
    return;
  }

  const p = player(key);
  const mouth = FIN_CLIPS[FIN_VOICE][key].mouth;
  try {
    p.seekTo(0);
    p.play();
  } catch {
    setFinTalking(false);
    return;
  }

  finBob.value = withRepeat(withSequence(withTiming(-5, { duration: 170 }), withTiming(0, { duration: 170 })), -1);
  const startedAt = Date.now();
  const poll = setInterval(() => {
    const i = Math.floor((p.currentTime * 1000) / FRAME_MS);
    const finished = i >= mouth.length || (!p.playing && Date.now() - startedAt > 600);
    if (finished) {
      if (current?.player === p) finStop();
      else clearInterval(poll);
      return;
    }
    // Closed on silence, open with loudness — between words he closes rather than smiles.
    finJaw.value = withTiming(JAW_CLOSED + (JAW_REST - JAW_CLOSED) * (mouth[i] ?? 0), { duration: POLL_MS });
  }, POLL_MS);
  current = { key, player: p, poll };
}

/** Stop only if `key` is the line currently playing (used when a screen loses focus). */
export function finStopIf(key: FinLineKey) {
  if (current?.key === key) finStop();
}

export function setFinMuted(next: boolean) {
  muted = next;
  if (next) finStop();
}
