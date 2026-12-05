"""
Turn adult speech into child-RANGE speech (for training only) — without changing the stutter.

A child's voice differs from an adult's two ways: higher pitch (F0 ~250-400 Hz) and higher formants
(shorter vocal tract -> resonances ~1.3-1.5x up). We raise BOTH and leave timing alone, so a block is
still a block and a repetition is still a repetition — the expert label stays valid. We randomize the
amount per clip (the "perturbation" in VTLP) so one adult clip becomes several different kid-like voices
and the model generalizes instead of memorizing one speaker.

Uses Praat's "Change gender" via parselmouth (does pitch + formant shift in one, duration preserved).

    python childify.py --in recordings/hard --out childified/hard --variants 2
    python childify.py --in some.wav --out out_dir --variants 3

Verifies each output lands in the child F0 range (via features.py) and reports anything that didn't.
"""
import argparse
import glob
import os
import random

import numpy as np
import soundfile as sf

import features as F

try:
    import parselmouth
    from parselmouth.praat import call
except ImportError:
    parselmouth = None

# Randomization ranges for adult -> child. Formant ratio > 1 shrinks the vocal tract; new median sets
# the child pitch center. Sampled per variant.
FORMANT_RATIO = (1.25, 1.5)
NEW_PITCH_MEDIAN = (260.0, 340.0)
PITCH_RANGE_FACTOR = (0.9, 1.2)


def childify_sound(path: str, formant_ratio: float, new_median: float, range_factor: float):
    """Return a child-range parselmouth Sound (pitch + formants up, duration unchanged)."""
    snd = parselmouth.Sound(path)
    # Change gender: (min pitch, max pitch, formant shift ratio, new pitch median, pitch range factor, duration factor)
    return call(snd, "Change gender", 75, 600, formant_ratio, new_median, range_factor, 1.0)


def main():
    if parselmouth is None:
        raise SystemExit("Install praat-parselmouth:  pip install praat-parselmouth")
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="inp", required=True, help="wav file or folder of wavs")
    ap.add_argument("--out", required=True, help="output folder")
    ap.add_argument("--variants", type=int, default=2, help="child variants per input clip")
    ap.add_argument("--seed", type=int, default=0)
    args = ap.parse_args()
    random.seed(args.seed)

    paths = [args.inp] if args.inp.lower().endswith(".wav") else sorted(glob.glob(os.path.join(args.inp, "*.wav")))
    if not paths:
        raise SystemExit(f"No wavs found at {args.inp}")
    os.makedirs(args.out, exist_ok=True)

    made = 0
    off_range = 0
    for p in paths:
        base = os.path.splitext(os.path.basename(p))[0]
        for v in range(args.variants):
            fr = random.uniform(*FORMANT_RATIO)
            nm = random.uniform(*NEW_PITCH_MEDIAN)
            rf = random.uniform(*PITCH_RANGE_FACTOR)
            try:
                child = childify_sound(p, fr, nm, rf)
            except Exception as e:  # noqa: BLE001
                print(f"  ! {base}: {e}")
                continue
            out_path = os.path.join(args.out, f"{base}_child{v}.wav")
            child.save(out_path, "WAV")
            # verify the result actually landed in the child range
            x, sr = sf.read(out_path)
            if x.ndim > 1:
                x = x.mean(axis=1)
            f0 = F.analyze(np.asarray(x, dtype=np.float64), sr).get("f0_mean")
            flag = ""
            if f0 is None or not (F.F0_MIN <= f0 <= F.F0_MAX):
                off_range += 1
                flag = "  ⚠ out of child range"
            made += 1
            print(f"  {os.path.basename(out_path)}  f0≈{f0} Hz  (formant×{fr:.2f}, median {nm:.0f}){flag}")

    print(f"\nmade {made} child-range clips in {args.out}  ({off_range} flagged out of range)")


if __name__ == "__main__":
    main()
