"""
BraveVoice acoustic feature extraction — the ground-truth prototype.

This is where we PROVE the measures separate before porting any of it to Swift. The pipeline is the
standard one (pre-emphasis -> 25/10ms frames -> Hamming -> FFT), with the two parameters that matter
most for kids set for CHILD voices, not adults:

    F0 search range : 150-500 Hz   (a 7-year-old sits ~250-350 Hz)
    formant ceiling : 8000 Hz      (shorter vocal tract -> formants ~1.3-1.5x higher)

Measures implemented (the two we trust first + the front-end they need):
    - YIN F0            : real monophonic pitch, no octave errors like autocorrelation
    - H1-H2 (dB)        : phonation type — breathy (easy onset) > 5 dB, pressed <= 0 dB
    - attack time (ms)  : 10%->90% of the onset envelope — gentle onset rises slowly
    - modulation rate   : dominant 0.5-10 Hz envelope mod freq — syllable rate (~4-5 Hz convo, 2-3 slow)
    - spectral flatness : VAD that beats RMS — ~0 for voiced speech, ~1 for noise

Everything returns plain numbers so validate.py can compare them against Praat/openSMILE.
"""
from __future__ import annotations

import numpy as np

PREEMPH = 0.97
FRAME_MS = 25.0
HOP_MS = 10.0
F0_MIN = 150.0   # child range — DO NOT use the adult 75 Hz, it causes octave errors on kid voices
F0_MAX = 500.0
FORMANT_CEILING = 8000.0


# ----------------------------------------------------------------------------- front end
def pre_emphasis(x: np.ndarray, coeff: float = PREEMPH) -> np.ndarray:
    """Boost high frequencies where consonants live: y[n] = x[n] - 0.97*x[n-1]."""
    return np.append(x[0], x[1:] - coeff * x[:-1])


def frame_signal(x: np.ndarray, sr: int, frame_ms=FRAME_MS, hop_ms=HOP_MS):
    """Overlapping frames -> (n_frames, frame_len). ~100 frames/sec at the 10ms hop."""
    flen = int(round(sr * frame_ms / 1000.0))
    hop = int(round(sr * hop_ms / 1000.0))
    if len(x) < flen:
        x = np.pad(x, (0, flen - len(x)))
    n = 1 + (len(x) - flen) // hop
    idx = np.arange(flen)[None, :] + hop * np.arange(n)[:, None]
    return x[idx], hop, flen


def power_spectrum(frame: np.ndarray, sr: int, nfft: int = 4096):
    win = np.hamming(len(frame))
    spec = np.fft.rfft(frame * win, n=nfft)
    freqs = np.fft.rfftfreq(nfft, 1.0 / sr)
    return (np.abs(spec) ** 2), freqs


# ----------------------------------------------------------------------------- VAD
def spectral_flatness(frame: np.ndarray, sr: int) -> float:
    """Geometric mean / arithmetic mean of the power spectrum. ~0 voiced, ~1 noise."""
    psd, _ = power_spectrum(frame, sr)
    psd = psd + 1e-12
    gm = np.exp(np.mean(np.log(psd)))
    am = np.mean(psd)
    return float(gm / am)


def frame_energy_db(frame: np.ndarray) -> float:
    rms = np.sqrt(np.mean(frame ** 2) + 1e-12)
    return float(20.0 * np.log10(rms + 1e-12))


def voiced_mask(frames: np.ndarray, sr: int, flatness_max=0.45, floor_margin_db=8.0):
    """A frame is voiced if it's spectrally peaky (not flat) AND above a rolling noise floor
    (10th percentile of frame energy, as you specified — not a one-time calibration)."""
    energies = np.array([frame_energy_db(f) for f in frames])
    floor = np.percentile(energies, 10)
    flat = np.array([spectral_flatness(f, sr) for f in frames])
    return (flat < flatness_max) & (energies > floor + floor_margin_db), energies, flat


# ----------------------------------------------------------------------------- YIN pitch
def yin_f0(frame: np.ndarray, sr: int, fmin=F0_MIN, fmax=F0_MAX, threshold=0.1) -> float:
    """YIN (de Cheveigne & Kawahara 2002). Returns F0 in Hz, or 0 if unvoiced/out of range."""
    tau_min = max(1, int(sr / fmax))
    tau_max = min(len(frame) - 1, int(sr / fmin))
    if tau_max <= tau_min:
        return 0.0
    # difference function
    diff = np.zeros(tau_max + 1)
    for tau in range(tau_min, tau_max + 1):
        d = frame[: len(frame) - tau] - frame[tau:]
        diff[tau] = np.dot(d, d)
    # cumulative mean normalized difference
    cmnd = np.ones(tau_max + 1)
    running = 0.0
    for tau in range(1, tau_max + 1):
        running += diff[tau]
        cmnd[tau] = diff[tau] * tau / (running + 1e-12)
    # first tau below threshold (within range), else global min
    tau = tau_min
    while tau <= tau_max and cmnd[tau] >= threshold:
        tau += 1
    if tau > tau_max:
        tau = int(np.argmin(cmnd[tau_min : tau_max + 1])) + tau_min
    # parabolic interpolation for sub-sample accuracy
    if 1 < tau < tau_max:
        a, b, c = cmnd[tau - 1], cmnd[tau], cmnd[tau + 1]
        denom = a + c - 2 * b
        if abs(denom) > 1e-12:
            tau = tau + 0.5 * (a - c) / denom
    f0 = sr / tau
    return float(f0) if fmin <= f0 <= fmax else 0.0


def track_f0(x: np.ndarray, sr: int):
    """Per-frame F0 (Hz), 0 where unvoiced. Uses a longer YIN window so low F0 fits."""
    ywin = int(round(sr * 0.04))  # 40ms — >= 2 periods at 150 Hz
    hop = int(round(sr * HOP_MS / 1000.0))
    out = []
    for start in range(0, max(1, len(x) - ywin), hop):
        out.append(yin_f0(x[start : start + ywin], sr))
    return np.array(out)


# ----------------------------------------------------------------------------- H1-H2
def h1_h2_db(frame: np.ndarray, sr: int, f0: float) -> float | None:
    """dB difference between the 1st and 2nd harmonic amplitudes. The standard phonation-type
    measure: breathy (easy onset) is positive (>~5 dB), pressed/hard is <=0 dB."""
    if f0 <= 0:
        return None
    psd, freqs = power_spectrum(frame, sr, nfft=8192)
    mag = np.sqrt(psd)

    def harmonic_mag(h):
        target = f0 * h
        lo, hi = target * 0.85, target * 1.15
        band = (freqs >= lo) & (freqs <= hi)
        return float(np.max(mag[band])) if np.any(band) else None

    h1, h2 = harmonic_mag(1), harmonic_mag(2)
    if not h1 or not h2:
        return None
    return float(20.0 * np.log10((h1 + 1e-12) / (h2 + 1e-12)))


# ----------------------------------------------------------------------------- envelope / attack
def amplitude_envelope(x: np.ndarray, sr: int):
    """Per-frame RMS envelope sampled at the hop grid (~100 Hz)."""
    frames, hop, _ = frame_signal(x, sr)
    env = np.sqrt(np.mean(frames ** 2, axis=1) + 1e-12)
    env_sr = sr / hop
    return env, env_sr


def attack_time_ms(x: np.ndarray, sr: int) -> float | None:
    """Onset rise time: 10% -> 90% of the first peak of the envelope. Gentle (easy) onset rises
    slowly (tens of ms); a hard glottal attack spikes in well under ~15 ms."""
    env, env_sr = amplitude_envelope(x, sr)
    if len(env) < 3:
        return None
    peak_idx = int(np.argmax(env))
    peak = env[peak_idx]
    if peak <= 0:
        return None
    lo, hi = 0.1 * peak, 0.9 * peak
    i10 = next((i for i in range(peak_idx + 1) if env[i] >= lo), None)
    i90 = next((i for i in range(peak_idx + 1) if env[i] >= hi), None)
    if i10 is None or i90 is None or i90 < i10:
        return None
    return float((i90 - i10) / env_sr * 1000.0)


# ----------------------------------------------------------------------------- rate
def modulation_rate_hz(x: np.ndarray, sr: int) -> float | None:
    """Dominant amplitude-modulation frequency in 0.5-10 Hz — the syllable rate. Conversational
    speech peaks ~4-5 Hz; slow speech moves it to 2-3 Hz. Robust vs counting envelope peaks."""
    env, env_sr = amplitude_envelope(x, sr)
    if len(env) < 8:
        return None
    env = env - np.mean(env)
    spec = np.abs(np.fft.rfft(env * np.hamming(len(env))))
    freqs = np.fft.rfftfreq(len(env), 1.0 / env_sr)
    band = (freqs >= 0.5) & (freqs <= 10.0)
    if not np.any(band):
        return None
    return float(freqs[band][int(np.argmax(spec[band]))])


# ----------------------------------------------------------------------------- top-level
def analyze(x: np.ndarray, sr: int) -> dict:
    """Full per-utterance feature set, computed over the voiced region only."""
    x = x.astype(np.float64)
    if np.max(np.abs(x)) > 0:
        x = x / np.max(np.abs(x))
    xp = pre_emphasis(x)
    frames, _, _ = frame_signal(xp, sr)
    mask, energies, flat = voiced_mask(frames, sr)

    f0s = track_f0(xp, sr)
    voiced_f0 = f0s[f0s > 0]

    # H1-H2 over voiced frames (use NON-pre-emphasized frames for harmonic amplitudes)
    raw_frames, _, _ = frame_signal(x, sr)
    h = []
    for i, fr in enumerate(raw_frames):
        fi = min(i, len(f0s) - 1)
        val = h1_h2_db(fr, sr, f0s[fi] if fi < len(f0s) else 0)
        if val is not None:
            h.append(val)

    return {
        "duration_s": round(len(x) / sr, 3),
        "voiced_frac": round(float(np.mean(mask)), 3),
        "f0_mean": round(float(np.mean(voiced_f0)), 1) if len(voiced_f0) else None,
        "f0_sd": round(float(np.std(voiced_f0)), 1) if len(voiced_f0) else None,
        "h1_h2_db": round(float(np.median(h)), 2) if h else None,
        "attack_ms": round(attack_time_ms(x, sr), 1) if attack_time_ms(x, sr) is not None else None,
        "mod_rate_hz": round(modulation_rate_hz(x, sr), 2) if modulation_rate_hz(x, sr) is not None else None,
    }
