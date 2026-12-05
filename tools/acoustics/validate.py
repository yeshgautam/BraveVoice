"""
Run the feature extractor over ./recordings/{hard,easy}/*.wav, report how well each measure SEPARATES
the two classes (Cohen's d + ROC AUC), and — if praat-parselmouth / opensmile are installed — print
their numbers next to ours so we know our implementation is right before porting to Swift.

    python validate.py

Decision rule: a measure is worth porting if |d| >= 0.8 (large effect) and AUC >= 0.8. Anything less
stays bonus-only or gets dropped. (A false "yes" is cheap; a false "no" teaches a kid the app can't
hear them — so we keep generous thresholds even on the winners.)
"""
import glob
import os

import numpy as np
import soundfile as sf

import features as F

MEASURES = ["h1_h2_db", "attack_ms", "mod_rate_hz", "f0_mean", "f0_sd"]


def load(path):
    x, sr = sf.read(path)
    if x.ndim > 1:
        x = x.mean(axis=1)
    return x.astype(np.float64), sr


def cohens_d(a, b):
    a, b = np.asarray(a), np.asarray(b)
    na, nb = len(a), len(b)
    if na < 2 or nb < 2:
        return float("nan")
    sp = np.sqrt(((na - 1) * np.var(a, ddof=1) + (nb - 1) * np.var(b, ddof=1)) / (na + nb - 2))
    return float((np.mean(a) - np.mean(b)) / (sp + 1e-12))


def auc(pos, neg):
    """Probability a random pos ranks above a random neg (Mann-Whitney)."""
    pos, neg = np.asarray(pos), np.asarray(neg)
    if not len(pos) or not len(neg):
        return float("nan")
    wins = sum((p > n) + 0.5 * (p == n) for p in pos for n in neg)
    return float(wins / (len(pos) * len(neg)))


def collect(label):
    rows = []
    for p in sorted(glob.glob(os.path.join("recordings", label, "*.wav"))):
        x, sr = load(p)
        feats = F.analyze(x, sr)
        feats["_file"] = os.path.basename(p)
        rows.append(feats)
    return rows


def try_praat(path):
    try:
        import parselmouth
    except ImportError:
        return None
    snd = parselmouth.Sound(path)
    pitch = snd.to_pitch(pitch_floor=F.F0_MIN, pitch_ceiling=F.F0_MAX)
    vals = pitch.selected_array["frequency"]
    vals = vals[vals > 0]
    return {"praat_f0_mean": round(float(np.mean(vals)), 1) if len(vals) else None}


def main():
    hard, easy = collect("hard"), collect("easy")
    if not hard or not easy:
        print("No recordings yet. Run:  python record.py --label hard --n 20   (then --label easy)")
        return

    print(f"\nhard: {len(hard)} utts   easy: {len(easy)} utts\n")
    print(f"{'measure':<12} {'hard mean':>10} {'easy mean':>10} {'Cohen d':>9} {'AUC':>6}   verdict")
    print("-" * 64)
    for m in MEASURES:
        h = [r[m] for r in hard if r.get(m) is not None]
        e = [r[m] for r in easy if r.get(m) is not None]
        if len(h) < 2 or len(e) < 2:
            print(f"{m:<12} {'n/a':>10} {'n/a':>10}")
            continue
        d = cohens_d(h, e)
        a = max(auc(h, e), 1 - auc(h, e))  # direction-agnostic
        good = abs(d) >= 0.8 and a >= 0.8
        print(f"{m:<12} {np.mean(h):>10.2f} {np.mean(e):>10.2f} {d:>9.2f} {a:>6.2f}   "
              f"{'✅ PORT' if good else '— weak'}")

    # ground-truth cross-check on the first hard file, if Praat is available
    sample = sorted(glob.glob(os.path.join("recordings", "hard", "*.wav")))
    if sample:
        praat = try_praat(sample[0])
        if praat:
            ours = F.analyze(*load(sample[0]))
            print(f"\nPraat cross-check on {os.path.basename(sample[0])}:")
            print(f"  ours  f0_mean = {ours['f0_mean']} Hz")
            print(f"  praat f0_mean = {praat['praat_f0_mean']} Hz   "
                  f"(should match within a few Hz — if not, YIN is wrong)")
        else:
            print("\n(install praat-parselmouth to cross-check F0 against Praat)")


if __name__ == "__main__":
    main()
