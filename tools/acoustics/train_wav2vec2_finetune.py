"""
Tier-2b: FULL fine-tune of wav2vec2 for disfluency classification (the heavy job).

Backprops through the wav2vec2 transformer (CNN feature encoder frozen) on Apple Silicon / MPS.
Torch-only process (no xgboost -> no OpenMP segfault). Weighted cross-entropy for the class
imbalance. Saves the best-macro-F1 checkpoint after every epoch, so a crash never loses progress.

    python train_wav2vec2_finetune.py --manifest manifest.csv --out brave_w2v2_ft \
        --epochs 5 --batch 12 --lr 2e-5

Higher ceiling than the frozen-embedding Tier-2 (train_wav2vec2.py). Compare the per-class
F1 / binary recall it prints each epoch against the frozen result (layer 8: 61.5% / binary 0.60).
"""
import argparse
import csv
import json
import os
import random
import time

import numpy as np

# Let any op MPS doesn't implement fall back to CPU instead of crashing an overnight run.
os.environ.setdefault("PYTORCH_ENABLE_MPS_FALLBACK", "1")


def load_manifest(path):
    rows = []
    with open(path, newline="") as f:
        for r in csv.DictReader(f):
            if r.get("path") and r.get("label") and os.path.exists(r["path"]):
                rows.append((r["path"], r["label"]))
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--out", default="brave_w2v2_ft")
    ap.add_argument("--model", default="facebook/wav2vec2-base")
    ap.add_argument("--epochs", type=int, default=5)
    ap.add_argument("--batch", type=int, default=12)
    ap.add_argument("--lr", type=float, default=2e-5)
    ap.add_argument("--test-size", type=float, default=0.2)
    ap.add_argument("--max-sec", type=float, default=4.0)
    ap.add_argument("--limit", type=int, default=0, help="debug: cap number of clips")
    args = ap.parse_args()

    import soundfile as sf
    import torch
    import torch.nn as nn
    from torch.utils.data import DataLoader, Dataset
    from sklearn.metrics import (classification_report, confusion_matrix,
                                 precision_recall_fscore_support)
    from sklearn.model_selection import train_test_split
    from sklearn.preprocessing import LabelEncoder
    from transformers import AutoFeatureExtractor, Wav2Vec2ForSequenceClassification

    torch.manual_seed(0)
    np.random.seed(0)
    random.seed(0)
    device = "mps" if torch.backends.mps.is_available() else ("cuda" if torch.cuda.is_available() else "cpu")

    rows = load_manifest(args.manifest)
    if args.limit:
        rows = rows[:args.limit]
    paths = [p for p, _ in rows]
    labels = [l for _, l in rows]
    le = LabelEncoder().fit(labels)
    y = le.transform(labels)
    classes = list(le.classes_)
    n_cls = len(classes)
    print(f"device: {device} | clips: {len(rows)} | classes: {classes}", flush=True)

    tr_idx, te_idx = train_test_split(np.arange(len(rows)), test_size=args.test_size,
                                      random_state=0, stratify=y)

    fe = AutoFeatureExtractor.from_pretrained(args.model)
    max_len = int(args.max_sec * 16000)

    class DS(Dataset):
        def __init__(self, idx):
            self.idx = idx

        def __len__(self):
            return len(self.idx)

        def __getitem__(self, i):
            j = self.idx[i]
            x, sr = sf.read(paths[j], dtype="float32")
            if x.ndim > 1:
                x = x.mean(axis=1)
            if sr != 16000:
                import librosa
                x = librosa.resample(x, orig_sr=sr, target_sr=16000)
            return x[:max_len], int(y[j])

    def collate(batch):
        xs = [b[0] for b in batch]
        ys = [b[1] for b in batch]
        inp = fe(xs, sampling_rate=16000, return_tensors="pt", padding=True)
        return inp.input_values, inp.get("attention_mask"), torch.tensor(ys)

    tr_loader = DataLoader(DS(tr_idx), batch_size=args.batch, shuffle=True, collate_fn=collate)
    te_loader = DataLoader(DS(te_idx), batch_size=args.batch, shuffle=False, collate_fn=collate)

    model = Wav2Vec2ForSequenceClassification.from_pretrained(args.model, num_labels=n_cls).to(device)
    model.freeze_feature_encoder()  # keep the CNN frozen; fine-tune transformer + head

    counts = np.bincount(y[tr_idx], minlength=n_cls).astype(np.float32)
    class_w = torch.tensor(counts.sum() / (n_cls * np.maximum(counts, 1)), dtype=torch.float32).to(device)
    crit = nn.CrossEntropyLoss(weight=class_w)
    opt = torch.optim.AdamW(model.parameters(), lr=args.lr)
    print(f"train {len(tr_idx)}  test {len(te_idx)}  class weights {class_w.cpu().numpy().round(2)}", flush=True)

    best_f1 = -1.0
    for ep in range(1, args.epochs + 1):
        model.train()
        t0 = time.time()
        run, tot = 0.0, 0
        for step, (iv, am, yb) in enumerate(tr_loader):
            iv = iv.to(device)
            am = am.to(device) if am is not None else None
            yb = yb.to(device)
            logits = model(iv, attention_mask=am).logits
            loss = crit(logits, yb)
            opt.zero_grad()
            loss.backward()
            opt.step()
            run += loss.item()
            tot += 1
            if step % 50 == 0:
                cps = (step + 1) * args.batch / max(time.time() - t0, 1e-6)
                print(f"  ep{ep} step {step}/{len(tr_loader)}  loss {run/max(tot,1):.3f}  ({cps:.1f} clips/s)", flush=True)

        model.eval()
        preds, gts = [], []
        with torch.no_grad():
            for iv, am, yb in te_loader:
                iv = iv.to(device)
                am = am.to(device) if am is not None else None
                logits = model(iv, attention_mask=am).logits
                preds.append(logits.argmax(-1).cpu().numpy())
                gts.append(yb.numpy())
        preds = np.concatenate(preds)
        gts = np.concatenate(gts)
        _, _, f, _ = precision_recall_fscore_support(gts, preds, average="macro", zero_division=0)
        print(f"\n=== epoch {ep}  (macro-F1 {f:.3f}, {(time.time()-t0)/60:.1f} min) ===", flush=True)
        print(classification_report(gts, preds, target_names=classes, digits=3), flush=True)
        print("confusion (rows=true):\n", confusion_matrix(gts, preds), flush=True)
        if "fluent" in classes:
            fl = classes.index("fluent")
            yb_, pb_ = (gts != fl).astype(int), (preds != fl).astype(int)
            bp, br, bf, _ = precision_recall_fscore_support(yb_, pb_, average="binary", zero_division=0)
            print(f"BINARY fluent-vs-disfluent: precision {bp:.3f} recall {br:.3f} f1 {bf:.3f}", flush=True)
        if f > best_f1:
            best_f1 = f
            os.makedirs(args.out, exist_ok=True)
            model.save_pretrained(args.out)
            fe.save_pretrained(args.out)
            json.dump({"classes": classes, "macro_f1": float(f), "epoch": ep},
                      open(os.path.join(args.out, "classes.json"), "w"))
            print(f"  ** new best macro-F1 {f:.3f} — checkpoint saved to {args.out}/", flush=True)

    print(f"\nDONE. best macro-F1 {best_f1:.3f}. model dir: {args.out}", flush=True)


if __name__ == "__main__":
    main()
