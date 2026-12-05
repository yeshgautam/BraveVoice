# BraveVoice acoustics — validate before you port

The principle (from the plan): **what was said** is ASR — Apple does it, we don't rebuild it.
**How it was said** is acoustic phonetics — Apple gives us almost nothing, so we build it. This folder
is where we **prove our acoustic measures actually work on real audio** before a single line goes into
the Swift `FFTAnalyzer`. Measure two things well first — **easy onset** and **rate** — keep everything
bonus-only, stay generous. A false "yes" costs nothing; a false "no" teaches a kid the app can't hear
them trying.

Runs on your Mac Studio (Apple Silicon). This is pure tooling — it is NOT bundled into the app.

## Setup (once)

```bash
cd tools/acoustics
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
```

If `sounddevice` can't find a mic, grant Terminal microphone access in System Settings → Privacy.

## The experiment (an afternoon)

Record 20 deliberate **hard** onsets and 20 deliberate **easy** onsets of the same word:

```bash
python record.py --label hard --n 20
python record.py --label easy --n 20
```

Then score how well each measure separates the two:

```bash
python validate.py
```

You'll get, per measure, the hard vs easy means, **Cohen's d** (effect size) and **ROC AUC**:

```
measure       hard mean  easy mean   Cohen d    AUC   verdict
----------------------------------------------------------------
h1_h2_db          -1.80       6.40     -2.10   0.93   ✅ PORT
attack_ms          9.50      42.00     -1.60   0.88   ✅ PORT
...
```

**Decision rule:** port a measure only if `|d| >= 0.8` **and** `AUC >= 0.8`. If `h1_h2_db` and
`attack_ms` separate hard-vs-easy like above, easy-onset detection is real and I port exactly that math
to Swift. If they don't separate, the measure is broken — and you learned it in an afternoon instead of
after shipping.

## Ground truth (recommended)

With `praat-parselmouth` installed, `validate.py` cross-checks our YIN F0 against Praat's on a sample
file. They should agree within a few Hz; if not, the pitch tracker is wrong and every downstream
measure (H1–H2, F0 SD) is garbage. `opensmile` (eGeMAPS) is listed so you can extract the 88 validated
features and compare, rather than trusting only our implementation.

## What's set for CHILDREN (the likely whole bug on-device)

`features.py` uses child voice parameters, not adult defaults:

| parameter       | adult default | here (ages 4–12) |
|-----------------|---------------|------------------|
| F0 search range | 75–300 Hz     | **150–500 Hz**   |
| formant ceiling | 5000 Hz       | **8000 Hz**      |

A 7-year-old's F0 is ~250–350 Hz; searching 75–300 gives octave errors or nothing.

## Files

- `features.py` — the DSP: pre-emphasis → 25/10 ms Hamming frames → FFT; YIN F0 (child range),
  H1–H2, attack time, envelope modulation-rate, spectral-flatness VAD with a rolling-10th-percentile
  noise floor.
- `record.py` — capture the hard/easy dataset.
- `validate.py` — separation stats (Cohen's d, AUC) + Praat cross-check.

## After validation

Send me the `validate.py` table (and ideally the `recordings/` folder). I port only the measures that
pass the decision rule into `modules/stutter-detector/ios/FFTAnalyzer.swift` with your tuned thresholds,
keep them bonus-only, and wire per-child calibration (Fin asks for 3 warm-up words → each child's own
baseline, success = a shift relative to their numbers).

---

# Tier-1 model: train a real disfluency detector (no kids needed)

You don't record children. You train on public, expert-labeled clips, **altered to sit in a child's
acoustic range**, then validate against the labels. All free, all on the Mac Studio.

## 1. Get the data (free, academic)
- **SEP-28k** — 28k labeled stuttering clips. Get the labels CSV + the download/extract scripts from
  `github.com/apple/ml-stuttering-events-dataset`; run their extractor to get one wav per clip into a
  `clips/` folder.
- **FluencyBank** (optional, more + child data) — register at fluency.talkbank.org.

## 2. Build a manifest
```bash
python prepare_sep28k.py --labels SEP-28k_labels.csv --clips ./clips --out manifest.csv
```
Writes `path,label` per clip (block / prolongation / repetition / interjection / fluent).

## 3. (preview the child-ification on your own voice)
```bash
python childify.py --in recordings/hard --out childified --variants 2
```
Raises pitch + formants into the child range (Praat "Change gender"), keeps the stutter intact, and
verifies each output actually landed in 150–500 Hz. This same step runs automatically inside training.

## 4. Train + see how good it is
```bash
python train_baseline.py --manifest manifest.csv --childify --out brave_disfluency
```
Splits the data, child-ifies ONLY the training half (no leakage), extracts eGeMAPS, trains XGBoost, and
prints precision/recall **per disfluency type** on a held-out test set — the real accuracy number. If
`coremltools` is installed it also writes `brave_disfluency.mlmodel` ready to drop into the app.

**Send me that classification report.** That tells us the ceiling of the on-device detector and whether
to ship Tier 1 or invest in the Tier-2 wav2vec2/HuBERT fine-tune.

---

# Getting this onto the Mac Studio

Two ways:
- **Git (easiest):** `git clone https://github.com/yeshgautam/BraveVoice.git`, then `cd BraveVoice/tools/acoustics`. (Requires these files to be pushed — ask me.)
- **Copy just this folder:** AirDrop / USB the `tools/acoustics/` folder to the Studio. It's self-contained — only needs Python 3 + `pip install -r requirements.txt`.

Then follow "Setup" at the top, then Track 1 (validate measures) and the Tier-1 steps above.
