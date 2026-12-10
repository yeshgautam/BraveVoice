"""
Train the Tier-1 disfluency detector and export it for the app.

Pipeline:  manifest.csv (path,label)
   -> optional child-ify augmentation (adult clips -> extra child-range copies, labels preserved)
   -> eGeMAPS features (openSMILE, 88 validated voice features per clip)
   -> gradient-boosted classifier (XGBoost)
   -> accuracy report per disfluency type
   -> Core ML export (runs on the iPad, offline)

    python train_baseline.py --manifest manifest.csv --childify --out brave_disfluency

This is the "see how good it actually is" step. Small, interpretable, CPU-only. Upgrade to a
wav2vec2/HuBERT fine-tune later for a higher ceiling.
"""
import argparse
import csv
import os
import tempfile

import numpy as np

import opensmile  # noqa: E402  (pip install opensmile)


def load_manifest(path):
    rows = []
    with open(path, newline="") as f:
        for r in csv.DictReader(f):
            if r.get("path") and r.get("label") and os.path.exists(r["path"]):
                rows.append((r["path"], r["label"]))
    return rows


def childify_rows(rows, workdir, variants=2, seed=0):
    """Make child-range copies of each training clip (labels preserved). Returns extra (path,label)."""
    import random

    import soundfile as sf
    import parselmouth
    from parselmouth.praat import call

    import features as F

    random.seed(seed)
    extra = []
    os.makedirs(workdir, exist_ok=True)
    for i, (p, label) in enumerate(rows):
        for v in range(variants):
            fr = random.uniform(1.25, 1.5)
            nm = random.uniform(260.0, 340.0)
            try:
                snd = parselmouth.Sound(p)
                child = call(snd, "Change gender", 75, 600, fr, nm, 1.0, 1.0)
            except Exception:  # noqa: BLE001
                continue
            out = os.path.join(workdir, f"aug_{i}_{v}.wav")
            child.save(out, "WAV")
            # sanity: only keep clips that actually landed in child range
            x, sr = sf.read(out)
            if x.ndim > 1:
                x = x.mean(axis=1)
            f0 = F.analyze(np.asarray(x, dtype=np.float64), sr).get("f0_mean")
            if f0 and F.F0_MIN <= f0 <= F.F0_MAX:
                extra.append((out, label))
    return extra


def extract(rows, smile):
    X, y = [], []
    for p, label in rows:
        try:
            feats = smile.process_file(p)
        except Exception:  # noqa: BLE001
            continue
        X.append(feats.to_numpy().ravel())
        y.append(label)
    return np.array(X), np.array(y)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--childify", action="store_true", help="augment training set with child-range copies")
    ap.add_argument("--variants", type=int, default=2)
    ap.add_argument("--out", default="brave_disfluency")
    ap.add_argument("--test-size", type=float, default=0.2)
    args = ap.parse_args()

    from sklearn.model_selection import train_test_split
    from sklearn.preprocessing import LabelEncoder
    from sklearn.metrics import classification_report, confusion_matrix
    import xgboost as xgb

    rows = load_manifest(args.manifest)
    if len(rows) < 20:
        raise SystemExit(f"Only {len(rows)} clips found — need a real dataset (see prepare_sep28k.py).")
    print(f"{len(rows)} clips. classes: {sorted(set(l for _, l in rows))}")

    # split FIRST, then augment ONLY the training split (never let an augmented copy of a test clip leak in)
    train_rows, test_rows = train_test_split(rows, test_size=args.test_size, random_state=0,
                                             stratify=[l for _, l in rows])

    tmp = tempfile.mkdtemp(prefix="childify_")
    if args.childify:
        extra = childify_rows(train_rows, tmp, variants=args.variants)
        print(f"+{len(extra)} child-range augmented training clips")
        train_rows = train_rows + extra

    smile = opensmile.Smile(
        feature_set=opensmile.FeatureSet.eGeMAPSv02,
        feature_level=opensmile.FeatureLevel.Functionals,
    )
    print("extracting eGeMAPS…")
    Xtr, ytr = extract(train_rows, smile)
    Xte, yte = extract(test_rows, smile)

    le = LabelEncoder().fit(np.concatenate([ytr, yte]))
    clf = xgb.XGBClassifier(
        n_estimators=400, max_depth=5, learning_rate=0.05, subsample=0.8,
        colsample_bytree=0.8, eval_metric="mlogloss", n_jobs=-1,
    )
    clf.fit(Xtr, le.transform(ytr))
    pred = clf.predict(Xte)

    print("\n=== how good it is (held-out test set) ===")
    print(classification_report(le.transform(yte), pred, target_names=le.classes_, digits=3))
    print("confusion matrix (rows=true):\n", confusion_matrix(le.transform(yte), pred))

    # export for the app. coremltools' xgboost converter needs explicit feature_names
    # and n_classes. We feed eGeMAPS in a fixed openSMILE order, so generic names are
    # fine as long as the Swift side provides the 88 features in that same order.
    try:
        import coremltools as ct
        feat_names = [f"egemaps_{i}" for i in range(Xtr.shape[1])]
        mlmodel = ct.converters.xgboost.convert(
            clf.get_booster(), feature_names=feat_names, mode="classifier",
            class_labels=list(le.classes_), n_classes=len(le.classes_),
        )
        mlmodel.save(f"{args.out}.mlmodel")
        print(f"\nexported {args.out}.mlmodel  ({Xtr.shape[1]} eGeMAPS features, "
              f"{len(le.classes_)} classes — drop into modules/stutter-detector)")
    except Exception as e:  # noqa: BLE001
        print(f"\n(Core ML export skipped: {e!r}. pip install coremltools to enable.)")


if __name__ == "__main__":
    main()
