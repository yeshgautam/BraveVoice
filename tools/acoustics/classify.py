"""
Tier-2b inference: run the fine-tuned wav2vec2 disfluency model on WAV clip(s).

Loads the HuggingFace checkpoint (model + feature extractor + classes.json) saved by
train_wav2vec2_finetune.py and prints, per clip, the predicted class plus the full
softmax distribution and the binary fluent-vs-disfluent call.

    python classify.py --model-dir /path/to/brave_w2v2_ft clip1.wav clip2.wav
    python classify.py --model-dir /path/to/brave_w2v2_ft --manifest manifest.csv --sample 20

Torch-only process (no xgboost -> no OpenMP segfault).
"""
import argparse
import csv
import json
import os
import random

import numpy as np

os.environ.setdefault("PYTORCH_ENABLE_MPS_FALLBACK", "1")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("clips", nargs="*", help="WAV files to classify")
    ap.add_argument("--model-dir", required=True)
    ap.add_argument("--manifest", help="optional: pull clips (with true labels) from a manifest.csv")
    ap.add_argument("--sample", type=int, default=0, help="with --manifest: randomly sample N clips")
    ap.add_argument("--max-sec", type=float, default=4.0)
    args = ap.parse_args()

    import soundfile as sf
    import torch
    import torch.nn.functional as F
    from transformers import AutoFeatureExtractor, Wav2Vec2ForSequenceClassification

    classes = json.load(open(os.path.join(args.model_dir, "classes.json")))["classes"]
    device = "mps" if torch.backends.mps.is_available() else "cpu"
    fe = AutoFeatureExtractor.from_pretrained(args.model_dir)
    model = Wav2Vec2ForSequenceClassification.from_pretrained(args.model_dir).to(device).eval()
    max_len = int(args.max_sec * 16000)

    # Gather (path, true_label-or-None) pairs.
    items = [(p, None) for p in args.clips]
    if args.manifest:
        rows = []
        with open(args.manifest, newline="") as f:
            for r in csv.DictReader(f):
                if r.get("path") and os.path.exists(r["path"]):
                    rows.append((r["path"], r.get("label")))
        if args.sample:
            random.seed(0)
            rows = random.sample(rows, min(args.sample, len(rows)))
        items += rows

    if not items:
        ap.error("no clips given (pass WAV paths and/or --manifest)")

    correct = tot = 0
    for path, truth in items:
        x, sr = sf.read(path, dtype="float32")
        if x.ndim > 1:
            x = x.mean(axis=1)
        if sr != 16000:
            import librosa
            x = librosa.resample(x, orig_sr=sr, target_sr=16000)
        x = x[:max_len]
        inp = fe([x], sampling_rate=16000, return_tensors="pt", padding=True)
        with torch.no_grad():
            logits = model(inp.input_values.to(device),
                           attention_mask=inp.get("attention_mask").to(device)
                           if inp.get("attention_mask") is not None else None).logits
        probs = F.softmax(logits, dim=-1).cpu().numpy()[0]
        top = int(probs.argmax())
        dist = "  ".join(f"{c}:{probs[i]:.2f}" for i, c in enumerate(classes))
        mark = ""
        if truth is not None:
            tot += 1
            ok = classes[top] == truth
            correct += ok
            mark = f"   [true: {truth} {'OK' if ok else 'X'}]"
        disfluent = classes[top] != "fluent"
        print(f"{os.path.basename(path):40s} -> {classes[top]:13s} "
              f"({'DISFLUENT' if disfluent else 'fluent   '})  [{dist}]{mark}", flush=True)

    if tot:
        print(f"\naccuracy on {tot} labeled clips: {correct}/{tot} = {correct/tot:.1%}", flush=True)


if __name__ == "__main__":
    main()
