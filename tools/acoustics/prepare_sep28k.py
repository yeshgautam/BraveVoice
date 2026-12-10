"""
Turn the SEP-28k release into a simple manifest.csv the trainer understands.

SEP-28k ships a labels CSV (SEP-28k_labels.csv) with one row per 3-second clip and annotator COUNTS
for each disfluency type. You download the audio clips separately via Apple's released scripts
(github.com/apple/ml-stuttering-events-dataset) — they extract one wav per row into a clips folder.

This script reads the labels CSV + the clips folder and writes:  manifest.csv  with columns  path,label
Label = the dominant disfluency for the clip, or 'fluent' when no disfluency was marked.

    python prepare_sep28k.py --labels SEP-28k_labels.csv --clips ./clips --out manifest.csv

Columns we read (SEP-28k schema): Show, EpId, ClipId, and the vote counts
Prolongation, Block, SoundRep, WordRep, Interjection, NoStutteredWords.
"""
import argparse
import csv
import os

# Map the SEP-28k count columns to our label names. Interjection is a disfluency but not a stutter we
# coach, so we keep it separate; NoStutteredWords -> fluent.
DISFLUENCY_COLS = ["Block", "Prolongation", "SoundRep", "WordRep", "Interjection"]
LABEL_RENAME = {
    "Block": "block",
    "Prolongation": "prolongation",
    "SoundRep": "repetition",   # sound repetition
    "WordRep": "repetition",    # word repetition -> same coaching family
    "Interjection": "interjection",
}
VOTE_MIN = 2  # need >=2 annotators to call it, to cut noise


def clip_filename(show, ep, clip):
    # Apple's extractor names clips <Show>_<EpId>_<ClipId>.wav
    return f"{show}_{ep}_{clip}.wav"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--labels", required=True)
    ap.add_argument("--clips", required=True, help="folder of extracted wav clips")
    ap.add_argument("--out", default="manifest.csv")
    args = ap.parse_args()

    # Apple's extract_clips.py nests clips under <clips>/<Show>/<EpId>/, so a flat
    # join won't find them. Index every extracted wav by basename once, then look up.
    index = {}
    for root, _dirs, files in os.walk(args.clips):
        for name in files:
            if name.endswith(".wav"):
                index.setdefault(name, os.path.join(root, name))

    rows_out = []
    missing = 0
    with open(args.labels, newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            # SEP-28k's CSV is comma-SPACE separated, so values carry leading spaces
            # (EpId=' 0'); strip them so the name matches extract_clips.py's output.
            fn = clip_filename(row.get("Show", "").strip(), row.get("EpId", "").strip(), row.get("ClipId", "").strip())
            path = index.get(fn)
            if not path:
                missing += 1
                continue

            def count(col):
                try:
                    return int(float(row.get(col, 0) or 0))
                except ValueError:
                    return 0

            disfl = {c: count(c) for c in DISFLUENCY_COLS}
            top_col = max(disfl, key=disfl.get)
            if disfl[top_col] >= VOTE_MIN:
                label = LABEL_RENAME[top_col]
            elif count("NoStutteredWords") >= VOTE_MIN:
                label = "fluent"
            else:
                continue  # ambiguous clip — skip
            rows_out.append((path, label))

    with open(args.out, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["path", "label"])
        w.writerows(rows_out)

    # quick class balance report
    from collections import Counter
    counts = Counter(l for _, l in rows_out)
    print(f"wrote {len(rows_out)} clips to {args.out}  ({missing} rows had no audio file)")
    for k, v in counts.most_common():
        print(f"  {k:<14} {v}")


if __name__ == "__main__":
    main()
