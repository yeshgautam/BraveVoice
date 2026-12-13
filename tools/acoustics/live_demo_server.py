"""
BraveVoice live coach: hold-to-talk strategy practice, judged by real acoustic measures.

Two things in one tiny stdlib server (no extra deps):
  GET  /            -> the Strategy Coach page (5 strategies, pass / try-again)
  GET  /detector    -> the raw disfluency-type detector page
  POST /classify     -> disfluency type (block/fluent/interjection/prolongation/repetition)
  POST /judge?s=<id> -> did they DO the strategy right? (easy_onset / stretchy / smooth / pause / gentle)

The browser records the mic (works with AirPods, dodges the Mac Studio Python-mic issue);
ffmpeg decodes to 16 kHz WAV. Disfluency type comes from the fine-tuned wav2vec2 model;
strategy judging comes from features.py (attack time, breathiness, rate, voicing).

    python live_demo_server.py --model-dir /path/brave_w2v2_ft --port 8000
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

import numpy as np

os.environ.setdefault("PYTORCH_ENABLE_MPS_FALLBACK", "1")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

ap = argparse.ArgumentParser()
ap.add_argument("--model-dir", required=True)
ap.add_argument("--port", type=int, default=8000)
ap.add_argument("--max-sec", type=float, default=4.0)
ARGS = ap.parse_args()

import soundfile as sf
import torch
import torch.nn.functional as F
from transformers import AutoFeatureExtractor, Wav2Vec2ForSequenceClassification

import features  # local: attack_ms, h1_h2_db, mod_rate_hz, amplitude_envelope, analyze

CLASSES = json.load(open(os.path.join(ARGS.model_dir, "classes.json")))["classes"]
PRETTY = {
    "block": "Block (silent tension)", "fluent": "Fluent (smooth)",
    "interjection": "Interjection (um/uh)", "prolongation": "Prolongation (ssss)",
    "repetition": "Repetition (b-b-ball)",
}
FE = AutoFeatureExtractor.from_pretrained(ARGS.model_dir)
MODEL = Wav2Vec2ForSequenceClassification.from_pretrained(ARGS.model_dir).cpu().eval()
MAX_LEN = int(ARGS.max_sec * 16000)
print("disfluency model loaded; loading word-verifier (Whisper base.en)…", flush=True)

# Word verification by CLOSED-VOCABULARY recognition. We know the target can only be one of a
# small known set, so rather than transcribe freely, we score the audio against each candidate
# word (Whisper decoder log-prob) and pick the single best. The engine can only ever output one
# of the known words — robust to mishears and dropped consonants, since it just picks the closest.
import re
from transformers import WhisperForConditionalGeneration, WhisperProcessor

ASR_NAME = "openai/whisper-base.en"
WPROC = WhisperProcessor.from_pretrained(ASR_NAME)
WASR = WhisperForConditionalGeneration.from_pretrained(ASR_NAME).cpu().eval()

# One target word per strategy.
WORDS = {"easy_onset": "apple", "stretchy": "sun", "smooth": "yellow",
         "pause": "balloon", "gentle": "puppy"}
# Distractors so a clearly-wrong word maps to one of THESE (not forced onto the target).
DISTRACTORS = ["blueberry", "banana", "orange", "water", "cookie", "hello", "doggy",
               "elephant", "pizza", "purple", "table", "grape", "happy", "yes", "no"]
VOCAB = sorted(set(list(WORDS.values()) + DISTRACTORS))

_SOT = WASR.generation_config.decoder_start_token_id
_NOTS = WPROC.tokenizer.convert_tokens_to_ids("<|notimestamps|>")
_PREFIX = [_SOT, _NOTS]
_CAND = {w: WPROC.tokenizer(" " + w, add_special_tokens=False).input_ids for w in VOCAB}


def recognize_word(x, sr):
    """Pick the single best-matching word from the known vocab given the audio."""
    feat = WPROC(x, sampling_rate=16000, return_tensors="pt").input_features
    with torch.no_grad():
        enc = WASR.get_encoder()(input_features=feat)
        scores = {}
        for w, wt in _CAND.items():
            dec = torch.tensor([_PREFIX + wt])
            logits = WASR(encoder_outputs=enc, decoder_input_ids=dec).logits
            logp = torch.log_softmax(logits, dim=-1)
            s = sum(logp[0, len(_PREFIX) + i - 1, tok].item() for i, tok in enumerate(wt))
            scores[w] = s / len(wt)      # average per-token log-prob (length-normalized)
    best = max(scores, key=scores.get)
    return best, scores


FILLERS = {"a", "an", "the", "uh", "um", "er", "hmm"}


def _skel(s):
    """Consonant skeleton: collapse repeated letters, drop vowels. 'apple'->'pl', 'soon'->'sn'."""
    s = re.sub(r"[^a-z]", "", s.lower())
    s = re.sub(r"(.)\1+", r"\1", s)
    return re.sub(r"[aeiou]", "", s)


def _fuzzy(h, e):
    """One token vs the expected word — lenient (accept plausible mishears) but still reject a
    clearly different word. Favor false-accepts over false-rejects: a wrong word slipping through
    is less harmful than rejecting a child who said it right."""
    if not h:
        return False
    if h == e:
        return True
    if len(h) > len(e) + 3:        # much longer -> a different/extra word
        return False
    if (e in h or h in e) and abs(len(h) - len(e)) <= 2:
        return True
    r = difflib.SequenceMatcher(None, h, e).ratio()
    if h[0] == e[0] and r >= 0.5:  # same first sound + loosely similar
        return True
    if r >= 0.62:                  # or strongly similar even if first sound differs (hello~yellow)
        return True
    hs, es = _skel(h), _skel(e)
    return len(es) >= 2 and hs == es


def word_matches(heard, expected):
    """Accept if the utterance is essentially the ONE target word. Very forgiving of mishears,
    dropped end-consonants ('apple'->'appo'/'a po'), over-segmentation ('s u n'), and a leading
    article — but still rejects an extra real word ('apple pie', 'basket ball')."""
    e = expected.lower()
    toks = re.findall(r"[a-z]+", heard.lower())
    joined = "".join(toks)
    content = [t for t in toks if t not in FILLERS]
    if len(content) <= 1:                                # one word (+ maybe article/fragment)
        cand = content[0] if content else joined
        return _fuzzy(cand, e) or _fuzzy(joined, e)
    if all(len(t) <= 2 for t in content):                # over-segmented single word: "s u n"
        if _fuzzy("".join(content), e):
            return True
    return all(_fuzzy(t, e) for t in content)            # many words -> each must be the target


print(f"ready — word gate on. open http://localhost:{ARGS.port}", flush=True)


# --------------------------------------------------------------------------- audio helpers
def decode_to_16k(raw_bytes):
    with tempfile.TemporaryDirectory() as d:
        src, wav = os.path.join(d, "in.webm"), os.path.join(d, "out.wav")
        with open(src, "wb") as f:
            f.write(raw_bytes)
        r = subprocess.run(["ffmpeg", "-y", "-i", src, "-ar", "16000", "-ac", "1", wav],
                           capture_output=True)
        if r.returncode != 0 or not os.path.exists(wav):
            return None, None
        x, sr = sf.read(wav, dtype="float32")
        if x.ndim > 1:
            x = x.mean(axis=1)
        return x, sr


def envelope_stats(x, sr):
    """Leading pause, voiced span, longest internal gap, peak — from the RMS envelope."""
    env, esr = features.amplitude_envelope(x, sr)
    if len(env) < 3 or env.max() <= 0:
        return None
    peak = float(env.max())
    active = env >= 0.15 * peak
    idx = np.where(active)[0]
    if len(idx) == 0:
        return None
    first, last = int(idx[0]), int(idx[-1])
    gap = cur = 0
    for v in active[first:last + 1]:
        cur = cur + 1 if not v else 0
        gap = max(gap, cur)
    return {
        "lead_ms": first / esr * 1000.0,
        "span_ms": (last - first) / esr * 1000.0,
        "gap_ms": gap / esr * 1000.0,
        "peak": peak,
        "voiced_frac": float(np.mean(active[first:last + 1])) if last > first else 1.0,
    }


# --------------------------------------------------------------------------- disfluency type
def speech_span_ms(x, sr):
    """Total speech duration using a LOW, noise-relative threshold so quiet fricatives (the
    'ssss' in sun) count — the loud-vowel-only 0.15*peak gate missed them entirely."""
    env, esr = features.amplitude_envelope(x, sr)
    if len(env) < 3 or env.max() <= 0:
        return 0.0
    thr = max(0.06 * float(env.max()), float(np.percentile(env, 10)) * 2.5)
    idx = np.where(env >= thr)[0]
    if len(idx) == 0:
        return 0.0
    return (int(idx[-1]) - int(idx[0])) / esr * 1000.0


def classify(x, sr):
    xin = x[:MAX_LEN]
    if len(xin) < 1600:
        return {"error": "too short / silent"}
    inp = FE([xin], sampling_rate=16000, return_tensors="pt", padding=True)
    with torch.no_grad():
        logits = MODEL(inp.input_values, attention_mask=inp.get("attention_mask")).logits
    probs = F.softmax(logits, dim=-1).numpy()[0]
    top = int(probs.argmax())
    return {"pred": CLASSES[top], "pred_pretty": PRETTY[CLASSES[top]],
            "disfluent": CLASSES[top] != "fluent",
            "probs": {c: float(probs[i]) for i, c in enumerate(CLASSES)},
            "pretty": PRETTY, "order": CLASSES,
            "rms": float(np.sqrt(np.mean(xin ** 2)))}


# --------------------------------------------------------------------------- strategy judging
def judge(strategy, x, sr):
    e = envelope_stats(x, sr)
    if e is None:
        return {"ok": False, "retry": True, "verdict": "Too quiet — I didn't hear a word.",
                "coach": "Hold the button and say the word a bit louder.", "metric": ""}

    # WORD GATE: closed-vocab recognition — the engine picks the ONE best-matching known word.
    expected = WORDS.get(strategy)
    if expected:
        best, _ = recognize_word(x, sr)
        if best != expected:
            return {"ok": False, "retry": True, "word_ok": False,
                    "verdict": f"That sounded like “{best}”",
                    "coach": f"I need the word “{expected}.” Say “{expected}” and try the technique again.",
                    "metric": f'heard: "{best}"'}

    a = features.analyze(x, sr)
    attack = a.get("attack_ms")
    h12 = a.get("h1_h2_db")
    heard_tag = f'  ·  heard “{expected}” ✓'

    def result(ok, verdict, coach, metric):
        return {"ok": ok, "retry": not ok, "word_ok": True, "verdict": verdict,
                "coach": coach, "metric": metric + heard_tag}

    if strategy == "easy_onset":
        # Gentle voicing onset: slow amplitude ramp (and/or breathy start).
        m = f"attack {attack:.0f} ms" + (f" · breath {h12:+.1f} dB" if h12 is not None else "")
        if attack is None:
            return result(False, "Couldn't read the onset", "Say a word that starts with a vowel, like “apple.”", m)
        if attack >= 45 or (h12 is not None and h12 >= 4):
            return result(True, "Easy onset! ✓", "Gentle, breathy start on “apple” — exactly it.", m)
        if attack < 28:
            return result(False, "Hard start", "That “A” was a punch. Ease in like a soft sigh — “haaa-pple.” Try again.", m)
        return result(False, "Almost", "Getting softer — ease into the “A” even more gently. Try again.", m)

    if strategy == "stretchy":
        # Held / slow: total speech (incl. the quiet 'ssss') sustained ~a second.
        span = speech_span_ms(x, sr)
        m = f"held {span:.0f} ms"
        if span >= 600:
            return result(True, "Nice and stretchy! ✓", "You held the “ssss” — that's the control.", m)
        if span < 400:
            return result(False, "Too quick", "Streeetch the S — “ssssssun,” hold it longer. Try again.", m)
        return result(False, "Almost", "So close — draw the “ssss” out just a touch more. Try again.", m)

    if strategy == "smooth":
        # Continuous phonation: no silent break in the middle.
        m = f"gap {e['gap_ms']:.0f} ms · voiced {e['voiced_frac']*100:.0f}%"
        if e["gap_ms"] <= 160 and e["voiced_frac"] >= 0.55 and e["span_ms"] >= 350:
            return result(True, "Smooth & connected! ✓", "“Yellow” flowed right through — no stops.", m)
        if e["gap_ms"] > 160:
            return result(False, "There was a break", "Glide “yellow” in one flow — keep your voice going, no stops. Try again.", m)
        return result(False, "Almost", "Keep it flowing — a little longer and connected. Try again.", m)

    if strategy == "pause":
        # Phrasing: a deliberate pause BEFORE the word.
        m = f"pause {e['lead_ms']:.0f} ms"
        if e["lead_ms"] >= 400 and e["span_ms"] >= 200:
            return result(True, "Great pause! ✓", "You waited, planned, then said “balloon.” That's phrasing.", m)
        return result(False, "No pause yet", "Wait a calm beat first — one… two… then say “balloon.” Try again.", m)

    if strategy == "gentle":
        # Light contact / soft voice: breathy and not punchy.
        m = (f"breath {h12:+.1f} dB · " if h12 is not None else "") + f"attack {attack:.0f} ms" if attack is not None else "soft"
        soft_attack = attack is not None and attack >= 30
        breathy = h12 is not None and h12 >= 2
        if breathy or soft_attack:
            return result(True, "Light & gentle! ✓", "Soft P’s, airy voice — lovely and relaxed.", m)
        return result(False, "A bit pressed", "Lighten the P’s in “puppy” — barely touch, let air through. Try again.", m)

    return {"ok": False, "retry": True, "verdict": "unknown strategy", "coach": "", "metric": ""}


# --------------------------------------------------------------------------- HTTP
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

HERE = os.path.dirname(os.path.abspath(__file__))
PAGES = {"/": "strategy_coach.html", "/detector": "live_demo.html"}


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, code, body, ctype):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urlparse(self.path).path
        if path in PAGES:
            self._send(200, open(os.path.join(HERE, PAGES[path]), "rb").read(),
                       "text/html; charset=utf-8")
        else:
            self.send_error(404)

    def do_POST(self):
        u = urlparse(self.path)
        n = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(n)
        x, sr = decode_to_16k(raw)
        if x is None:
            self._send(200, json.dumps({"error": "could not decode audio"}).encode(),
                       "application/json")
            return
        try:
            if u.path == "/classify":
                out = classify(x, sr)
            elif u.path == "/judge":
                s = parse_qs(u.query).get("s", ["easy_onset"])[0]
                out = judge(s, x, sr)
            else:
                return self.send_error(404)
        except Exception as ex:  # noqa
            out = {"error": str(ex)}
        self._send(200, json.dumps(out).encode(), "application/json")


ThreadingHTTPServer(("127.0.0.1", ARGS.port), H).serve_forever()
