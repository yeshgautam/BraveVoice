"""
Export the fine-tuned wav2vec2 disfluency model to Core ML (.mlpackage) for on-device use.

Traces Wav2Vec2ForSequenceClassification (wrapped to return softmax probabilities) at a
fixed input length and converts with coremltools. The input is a normalized 16 kHz mono
waveform [1, N]; the output is a probability vector over the classes in classes.json.

    python export_coreml.py --model-dir /path/to/brave_w2v2_ft --out brave_disfluency.mlpackage

NOTE: this model is trained on SEP-28k (CC BY-NC) and is a PROOF of the on-device path,
not a shippable artifact. The shipping model must be retrained on owned data.
"""
import argparse
import json
import os

os.environ.setdefault("PYTORCH_ENABLE_MPS_FALLBACK", "1")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model-dir", required=True)
    ap.add_argument("--out", default="brave_disfluency.mlpackage")
    ap.add_argument("--max-sec", type=float, default=4.0)
    args = ap.parse_args()

    import numpy as np
    import torch
    import torch.nn as nn
    import torch.nn.functional as F
    import coremltools as ct
    from transformers import Wav2Vec2ForSequenceClassification

    classes = json.load(open(os.path.join(args.model_dir, "classes.json")))["classes"]
    n = int(args.max_sec * 16000)

    # Trace on CPU in eval mode (SpecAugment off). Wrap to return probabilities + drop the
    # HF output dataclass (jit.trace needs plain tensors).
    base = Wav2Vec2ForSequenceClassification.from_pretrained(args.model_dir).cpu().eval()

    class Wrap(nn.Module):
        def __init__(self, m):
            super().__init__()
            self.m = m

        def forward(self, input_values):
            return F.softmax(self.m(input_values).logits, dim=-1)

    wrap = Wrap(base).eval()
    example = torch.zeros(1, n, dtype=torch.float32)
    with torch.no_grad():
        traced = torch.jit.trace(wrap, example, strict=False)

    mlmodel = ct.convert(
        traced,
        inputs=[ct.TensorType(name="input_values", shape=(1, n), dtype=np.float32)],
        outputs=[ct.TensorType(name="probs", dtype=np.float32)],
        convert_to="mlprogram",
        compute_units=ct.ComputeUnit.ALL,
        minimum_deployment_target=ct.target.iOS16,
    )
    mlmodel.user_defined_metadata["classes"] = ",".join(classes)
    mlmodel.user_defined_metadata["input_sample_rate"] = "16000"
    mlmodel.user_defined_metadata["input_samples"] = str(n)
    mlmodel.user_defined_metadata["note"] = "SEP-28k CC BY-NC; proof only, not shippable"
    mlmodel.short_description = "BraveVoice disfluency detector (wav2vec2 fine-tune, proof)"
    mlmodel.save(args.out)
    print(f"saved Core ML model -> {args.out}  (classes: {classes}, input [1,{n}])", flush=True)

    # Sanity: run the Core ML model and the torch model on noise, compare.
    x = (np.random.randn(1, n).astype(np.float32)) * 0.05
    cm = mlmodel.predict({"input_values": x})
    key = "probs" if "probs" in cm else list(cm.keys())[0]
    cm_probs = np.array(cm[key]).ravel()
    with torch.no_grad():
        pt_probs = wrap(torch.from_numpy(x)).numpy().ravel()
    print("Core ML probs:", np.round(cm_probs, 4), flush=True)
    print("PyTorch probs:", np.round(pt_probs, 4), flush=True)
    print(f"max abs diff: {np.abs(cm_probs - pt_probs).max():.5f}", flush=True)


if __name__ == "__main__":
    main()
