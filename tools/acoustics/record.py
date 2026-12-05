"""
Record the separation experiment: N utterances with a DELIBERATE hard glottal attack and N with a
DELIBERATE easy (breathy) onset. This is the dataset that proves whether H1-H2 / attack-time actually
separate the two — the afternoon experiment, not a shipping decision.

    python record.py --label hard --n 20
    python record.py --label easy --n 20

Saves wavs to ./recordings/<label>/<label>_NN.wav at 48 kHz mono. Then: python validate.py
"""
import argparse
import os
import time
import wave

import numpy as np
import sounddevice as sd

SR = 48000
SECONDS = 2.0

PROMPTS = {
    "hard": "HARD onset — punch the first sound. Say: 'apple' (hit the A hard).",
    "easy": "EASY onset — start gently, almost a sigh into the word. Say: 'apple' (ease in).",
}


def record_one(path: str, seconds=SECONDS):
    input("  press Enter, then speak…")
    audio = sd.rec(int(seconds * SR), samplerate=SR, channels=1, dtype="int16")
    sd.wait()
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(audio.tobytes())
    peak = np.max(np.abs(audio.astype(np.float32))) / 32768.0
    print(f"  saved {path}  (peak {peak:.2f}{'  ⚠ very quiet' if peak < 0.05 else ''})")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--label", required=True, choices=list(PROMPTS))
    ap.add_argument("--n", type=int, default=20)
    args = ap.parse_args()

    out = os.path.join("recordings", args.label)
    os.makedirs(out, exist_ok=True)
    print(f"\n{PROMPTS[args.label]}\n{args.n} takes.\n")
    for i in range(1, args.n + 1):
        print(f"[{i}/{args.n}] {args.label}")
        record_one(os.path.join(out, f"{args.label}_{i:02d}.wav"))
        time.sleep(0.2)
    print("\nDone. Now run: python validate.py")


if __name__ == "__main__":
    main()
