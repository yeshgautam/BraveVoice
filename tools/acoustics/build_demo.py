"""
Build a watchable browser demo of the fine-tuned disfluency model.

Samples a balanced set of real SEP-28k clips, runs the model, copies the WAVs next to a
self-contained index.html with audio players and click-to-reveal probability bars.

    python build_demo.py --model-dir /path/brave_w2v2_ft --manifest manifest.csv \
        --out /path/demo --per-class 3

Torch-only (no xgboost -> no OpenMP segfault). Open the printed index.html in a browser.
"""
import argparse
import csv
import html
import json
import os
import random
import shutil

import numpy as np

os.environ.setdefault("PYTORCH_ENABLE_MPS_FALLBACK", "1")

PRETTY = {
    "block": "Block (silent tension)",
    "fluent": "Fluent (smooth)",
    "interjection": "Interjection (um / uh)",
    "prolongation": "Prolongation (ssssun)",
    "repetition": "Repetition (b-b-ball)",
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model-dir", required=True)
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--per-class", type=int, default=3)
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

    # Balanced sample: per-class clips.
    by_label = {c: [] for c in classes}
    with open(args.manifest, newline="") as f:
        for r in csv.DictReader(f):
            if r.get("path") and r.get("label") in by_label and os.path.exists(r["path"]):
                by_label[r["label"]].append(r["path"])
    random.seed(7)
    picks = []
    for c in classes:
        random.shuffle(by_label[c])
        picks += [(p, c) for p in by_label[c][:args.per_class]]
    random.shuffle(picks)

    os.makedirs(args.out, exist_ok=True)
    cards = []
    for i, (path, truth) in enumerate(picks):
        x, sr = sf.read(path, dtype="float32")
        if x.ndim > 1:
            x = x.mean(axis=1)
        xin = x[:max_len]
        inp = fe([xin], sampling_rate=16000, return_tensors="pt", padding=True)
        with torch.no_grad():
            logits = model(inp.input_values.to(device),
                           attention_mask=inp.get("attention_mask").to(device)
                           if inp.get("attention_mask") is not None else None).logits
        probs = F.softmax(logits, dim=-1).cpu().numpy()[0]
        fn = f"clip{i:02d}.wav"
        sf.write(os.path.join(args.out, fn), x, sr)
        cards.append({
            "file": fn,
            "truth": truth,
            "pred": classes[int(probs.argmax())],
            "probs": {c: float(probs[j]) for j, c in enumerate(classes)},
        })
        print(f"  {fn}: true={truth} pred={classes[int(probs.argmax())]}", flush=True)

    # Render page.
    bars_order = classes
    data_js = json.dumps(cards)
    pretty_js = json.dumps(PRETTY)
    page = f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>BraveVoice — watch the model classify speech</title>
<style>
  :root {{ color-scheme: dark; }}
  * {{ box-sizing: border-box; }}
  body {{ margin:0; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
         background:#0e1016; color:#e8eaf0; padding:28px 18px 80px; }}
  h1 {{ font-size:22px; margin:0 0 4px; }}
  .sub {{ color:#8b90a0; font-size:14px; margin:0 0 22px; max-width:720px; line-height:1.5; }}
  .grid {{ display:grid; gap:16px; grid-template-columns:repeat(auto-fill,minmax(300px,1fr));
           max-width:1100px; }}
  .card {{ background:#171a24; border:1px solid #242838; border-radius:14px; padding:16px; }}
  .num {{ font-size:12px; color:#6b7080; letter-spacing:.08em; }}
  audio {{ width:100%; margin:10px 0 4px; }}
  .btn {{ width:100%; border:0; border-radius:10px; padding:11px; font-size:15px; font-weight:600;
          background:#2f6df6; color:#fff; cursor:pointer; margin-top:8px; }}
  .btn:active {{ transform:translateY(1px); }}
  .result {{ margin-top:12px; display:none; }}
  .verdict {{ font-size:17px; font-weight:700; margin-bottom:10px; }}
  .ok {{ color:#39d98a; }} .bad {{ color:#ff8a8a; }}
  .row {{ display:flex; align-items:center; gap:8px; margin:5px 0; font-size:12px; }}
  .lab {{ width:132px; color:#aeb3c4; flex:none; }}
  .track {{ flex:1; background:#20242f; border-radius:6px; overflow:hidden; height:16px; }}
  .fill {{ height:100%; width:0; background:#2f6df6; transition:width .7s cubic-bezier(.2,.8,.2,1); }}
  .fill.top {{ background:#39d98a; }}
  .pct {{ width:44px; text-align:right; color:#cfd3e0; flex:none; }}
  .truth {{ margin-top:10px; font-size:12px; color:#8b90a0; }}
  .legend {{ margin-top:4px; font-size:13px; color:#8b90a0; }}
</style></head>
<body>
  <h1>🎧 Watch BraveVoice classify real speech</h1>
  <p class="sub">These are real clips of people who stutter (from the SEP-28k research set).
  Play one, guess what it is, then hit <b>Classify</b> to watch the fine-tuned model's verdict.
  Green bar = its top pick. The true label is revealed underneath so you can check it.</p>
  <div class="grid" id="grid"></div>
<script>
  const DATA = {data_js};
  const PRETTY = {pretty_js};
  const ORDER = {json.dumps(bars_order)};
  const grid = document.getElementById('grid');
  DATA.forEach((c, i) => {{
    const card = document.createElement('div'); card.className='card';
    const bars = ORDER.map(k => {{
      const top = (k === c.pred);
      return `<div class="row"><div class="lab">${{PRETTY[k]}}</div>
        <div class="track"><div class="fill ${{top?'top':''}}" data-w="${{(c.probs[k]*100).toFixed(0)}}"></div></div>
        <div class="pct">${{(c.probs[k]*100).toFixed(0)}}%</div></div>`;
    }}).join('');
    const okCls = (c.pred===c.truth)?'ok':'bad';
    const okTxt = (c.pred===c.truth)?'✓ matches true label':'✕ differs from true label';
    card.innerHTML = `
      <div class="num">CLIP ${{i+1}} / ${{DATA.length}}</div>
      <audio controls preload="none" src="${{c.file}}"></audio>
      <button class="btn">Classify ▶</button>
      <div class="result">
        <div class="verdict">Model hears: <span class="${{okCls}}">${{PRETTY[c.pred]}}</span></div>
        ${{bars}}
        <div class="truth">True label: <b>${{PRETTY[c.truth]}}</b> &nbsp;·&nbsp; <span class="${{okCls}}">${{okTxt}}</span></div>
      </div>`;
    const btn = card.querySelector('.btn');
    const res = card.querySelector('.result');
    btn.onclick = () => {{
      res.style.display='block'; btn.style.display='none';
      requestAnimationFrame(() => card.querySelectorAll('.fill').forEach(f => f.style.width=f.dataset.w+'%'));
    }};
    grid.appendChild(card);
  }});
</script>
</body></html>"""
    idx = os.path.join(args.out, "index.html")
    with open(idx, "w") as f:
        f.write(page)
    n_ok = sum(1 for c in cards if c["pred"] == c["truth"])
    print(f"\n{n_ok}/{len(cards)} correct. open: {idx}", flush=True)


if __name__ == "__main__":
    main()
