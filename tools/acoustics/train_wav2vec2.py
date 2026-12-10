"""
Tier-2 disfluency detector: frozen wav2vec2 embeddings + gradient-boosted classifier.

Much higher ceiling than the eGeMAPS Tier-1 baseline (train_baseline.py). Runs unattended
on the Mac Studio (Apple Silicon / MPS). We do NOT backprop through wav2vec2 here — we use it
as a frozen feature extractor and train an XGBoost head on the pooled hidden states.

IMPORTANT: PyTorch and XGBoost each bundle their own OpenMP runtime; importing both in one
process segfaults on macOS. So this runs in TWO phases / processes:

    python train_wav2vec2.py embed --manifest manifest.csv --cache emb.npz   # torch only
    python train_wav2vec2.py train --cache emb.npz --out brave_w2v2          # xgboost only

Phase 'embed' pools wav2vec2 hidden states (mean over time) into one vector per clip and
caches them. Phase 'train' fits XGBoost on those vectors and prints per-type precision/recall.
--layer selects a hidden layer (middle layers often best for paralinguistics; default = last).
"""
import argparse
import csv
import os
import time

import numpy as np


def load_manifest(path):
    rows = []
    with open(path, newline="") as f:
        for r in csv.DictReader(f):
            if r.get("path") and r.get("label") and os.path.exists(r["path"]):
                rows.append((r["path"], r["label"]))
    return rows


def phase_embed(args):
    """Torch-only process: wav2vec2 -> pooled embedding per clip -> .npz cache."""
    import soundfile as sf
    import torch
    from transformers import AutoFeatureExtractor, Wav2Vec2Model

    device = "mps" if torch.backends.mps.is_available() else ("cuda" if torch.cuda.is_available() else "cpu")
    print("device:", device, "| model:", args.model, "| layer:", args.layer if args.layer is not None else "last", flush=True)

    rows = load_manifest(args.manifest)
    if len(rows) < 20:
        raise SystemExit(f"Only {len(rows)} clips found — need a real dataset.")
    paths = [p for p, _ in rows]
    labels = np.array([l for _, l in rows])
    print(f"{len(rows)} clips. classes: {sorted(set(labels.tolist()))}", flush=True)

    fe = AutoFeatureExtractor.from_pretrained(args.model)
    model = Wav2Vec2Model.from_pretrained(args.model).to(device).eval()
    want_hidden = args.layer is not None

    embs = []
    t0 = time.time()
    with torch.no_grad():
        for start in range(0, len(paths), args.batch):
            chunk = paths[start:start + args.batch]
            wavs = []
            for p in chunk:
                x, sr = sf.read(p, dtype="float32")
                if x.ndim > 1:
                    x = x.mean(axis=1)
                if sr != 16000:
                    import librosa
                    x = librosa.resample(x, orig_sr=sr, target_sr=16000)
                wavs.append(x)
            inp = fe(wavs, sampling_rate=16000, return_tensors="pt", padding=True)
            iv = inp.input_values.to(device)
            am = inp.get("attention_mask")
            am = am.to(device) if am is not None else None
            out = model(iv, attention_mask=am, output_hidden_states=want_hidden)
            hs = out.hidden_states[args.layer] if want_hidden else out.last_hidden_state
            pooled = hs.mean(dim=1)
            embs.append(pooled.float().cpu().numpy())
            done = start + len(chunk)
            if start % (args.batch * 10) == 0 or done == len(paths):
                rate = done / max(time.time() - t0, 1e-6)
                eta = (len(paths) - done) / max(rate, 1e-6)
                print(f"  embedded {done}/{len(paths)}  ({rate:.1f}/s, eta {eta/60:.1f} min)", flush=True)

    X = np.concatenate(embs, axis=0)
    np.savez_compressed(args.cache, X=X, y=labels)
    print(f"cached embeddings -> {args.cache}  shape {X.shape}", flush=True)


def phase_train(args):
    """XGBoost-only process (no torch import): .npz -> classifier + report."""
    from sklearn.metrics import (classification_report, confusion_matrix,
                                  precision_recall_fscore_support)
    from sklearn.model_selection import train_test_split
    from sklearn.preprocessing import LabelEncoder
    import xgboost as xgb

    d = np.load(args.cache, allow_pickle=True)
    X, labels = d["X"], d["y"]
    print(f"loaded {X.shape[0]} embeddings, {X.shape[1]} dims. classes: {sorted(set(labels.tolist()))}", flush=True)

    le = LabelEncoder().fit(labels)
    y = le.transform(labels)
    Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=args.test_size, random_state=0, stratify=y)
    print(f"train {len(Xtr)}  test {len(Xte)}", flush=True)

    clf = xgb.XGBClassifier(
        n_estimators=600, max_depth=5, learning_rate=0.05, subsample=0.8,
        colsample_bytree=0.8, eval_metric="mlogloss", n_jobs=-1,
    )
    clf.fit(Xtr, ytr)
    pred = clf.predict(Xte)

    print("\n=== Tier-2 (wav2vec2) — how good it is (held-out test set) ===")
    print(classification_report(yte, pred, target_names=le.classes_, digits=3))
    print("confusion matrix (rows=true):\n", confusion_matrix(yte, pred))

    classes = list(le.classes_)
    if "fluent" in classes:
        fl = classes.index("fluent")
        yb, pb = (yte != fl).astype(int), (pred != fl).astype(int)
        p, r, f, _ = precision_recall_fscore_support(yb, pb, average="binary", zero_division=0)
        print(f"\nBINARY fluent-vs-disfluent:  precision {p:.3f}  recall {r:.3f}  f1 {f:.3f}")

    import joblib
    joblib.dump({"clf": clf, "classes": classes}, f"{args.out}.joblib")
    print(f"\nsaved {args.out}.joblib", flush=True)


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="phase", required=True)

    pe = sub.add_parser("embed", help="extract wav2vec2 embeddings (torch)")
    pe.add_argument("--manifest", required=True)
    pe.add_argument("--cache", required=True)
    pe.add_argument("--model", default="facebook/wav2vec2-base")
    pe.add_argument("--batch", type=int, default=32)
    pe.add_argument("--layer", type=int, default=None)
    pe.set_defaults(func=phase_embed)

    pt = sub.add_parser("train", help="train classifier from cache (xgboost)")
    pt.add_argument("--cache", required=True)
    pt.add_argument("--out", default="brave_w2v2")
    pt.add_argument("--test-size", type=float, default=0.2)
    pt.set_defaults(func=phase_train)

    args = ap.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
