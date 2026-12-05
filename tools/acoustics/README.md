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
