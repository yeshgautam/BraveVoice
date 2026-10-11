// Tiny shared signals between the mic and Fin's voice (kept dependency-free so neither imports the
// other):
//   - "is a legacy capture running?" (kept for older callers)
//   - "is Fin talking?" — lib/fin-voice sets it; lib/brave-mic holds the mic while it's true, so the
//     microphone never listens while Fin's voice plays.

type Listener = (on: boolean) => void;

let capturers = 0;
const captureListeners = new Set<Listener>();

export function isMicCapturing(): boolean {
  return capturers > 0;
}

/** Mark one capture as started; returns a function that marks it finished (safe to call twice). */
export function beginMicCapture(): () => void {
  capturers += 1;
  if (capturers === 1) captureListeners.forEach((l) => l(true));
  let ended = false;
  return () => {
    if (ended) return;
    ended = true;
    capturers = Math.max(0, capturers - 1);
    if (capturers === 0) captureListeners.forEach((l) => l(false));
  };
}

export function onMicCaptureChange(listener: Listener): () => void {
  captureListeners.add(listener);
  return () => captureListeners.delete(listener);
}

let finTalking = false;
const finListeners = new Set<Listener>();

export const isFinTalking = () => finTalking;

export function setFinTalking(on: boolean) {
  if (finTalking === on) return;
  finTalking = on;
  finListeners.forEach((l) => l(on));
}

export function onFinTalkingChange(listener: Listener): () => void {
  finListeners.add(listener);
  return () => finListeners.delete(listener);
}
