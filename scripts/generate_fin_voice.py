# /// script
# requires-python = ">=3.11,<3.13"
# dependencies = ["kokoro>=0.9.4", "transformers>=4.40", "soundfile", "numpy", "pip"]
# ///
"""Generate Fin's voice lines with Kokoro TTS on this Mac (never on the iPad).

Run:   uv run scripts/generate_fin_voice.py
Needs: brew install espeak-ng ffmpeg

For each voice in VOICES it writes assets/audio/fin/<voice>/<key>.wav and .m4a (AAC 96k), plus a
pitched-up af_heart variant ("af_heart_up", +2 semitones) — Fin's "cute" candidate. It also writes
lib/fin-voice-clips.ts: the bundled clip map (static requires, one per voice/line) and each line's
lip-sync track (mouth openness 0..1 per 30ms, from the clip's loudness), so the app never computes
anything about the audio at runtime.
"""

import json
import shutil
import subprocess
import wave
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro import KPipeline

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "audio" / "fin"
CLIPS_TS = ROOT / "lib" / "fin-voice-clips.ts"

SAMPLE_RATE = 24000
SPEED = 0.88
VOICES = ["am_puck", "af_heart", "af_bella"]
PITCHED = {"af_heart_up": ("af_heart", "asetrate=24000*1.12,aresample=24000,atempo=0.893")}

FIN_LINES = {
    "welcome": "Hi, I'm Fin! Welcome to BraveVoice!",
    "lets_go": "Let's go on an adventure!",
    "pick_practice": "What should we practice together?",
    "class_code": "Do you have a class code? Type it in!",
    "code_success": "Woohoo! You're in!",
    "hero_name": "Pick a super hero name!",
    "mic_check": "Say hi so I can hear your brave voice!",
    "mic_success": "Wow! I heard you! Your voice is awesome!",
    "all_set": "You're all set! Every word you say makes you stronger!",
    "encourage_1": "You've got this!",
    "encourage_2": "That was amazing!",
    "celebrate": "Hooray! You did it!",
    # The remaining onboarding screens, so Fin talks (with lip-sync) on every screen.
    "auth": "Grown-ups start here. Kids, jump in with a code!",
    "login": "Welcome back!",
    "signup": "Let's make your account!",
    "who": "Who's using BraveVoice today?",
    "mode": "Which mode fits you best?",
    "connected": "You're connected! Yay!",
    # Practice mode: Fin reads each sample item for student code YG011 when the kid taps the
    # speaker (src/data/practiceAssignments.ts — keep the keys and texts in sync).
    "practice_01": "apple",
    "practice_02": "sun",
    "practice_03": "butterfly",
    "practice_04": "big blue ball",
    "practice_05": "my turn to play",
    "practice_06": "slow and steady",
    "practice_07": "moon",
    "practice_08": "I like to swim in the pool.",
    "practice_09": "The penguin slides on the ice.",
    "practice_10": "Can we go to the park today?",
}

FRAME_S = 0.03


def to_m4a(wav: Path) -> Path:
    m4a = wav.with_suffix(".m4a")
    subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-ac", "1", "-c:a", "aac", "-b:a", "96k", str(m4a)],
        check=True,
    )
    return m4a


def mouth_track(wav: Path) -> list[float]:
    """Loudness envelope → mouth openness per 30ms frame (normalized, ^0.7, lightly smoothed)."""
    with wave.open(str(wav)) as w:
        sr = w.getframerate()
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768
    step = int(sr * FRAME_S)
    env = np.array([np.sqrt(np.mean(a[i : i + step] ** 2)) for i in range(0, len(a), step)])
    env = (env / max(env.max(), 1e-9)) ** 0.7
    env = np.convolve(env, [0.25, 0.5, 0.25], mode="same")
    while len(env) and env[-1] < 0.03:
        env = env[:-1]
    return [round(float(min(1.0, e)), 2) if e > 0.005 else 0 for e in env]


def main() -> None:
    if not shutil.which("ffmpeg"):
        raise SystemExit("ffmpeg not found — brew install ffmpeg")
    pipeline = KPipeline(lang_code="a")
    tracks: dict[str, dict[str, list[float]]] = {}

    for voice in VOICES:
        folder = OUT / voice
        folder.mkdir(parents=True, exist_ok=True)
        tracks[voice] = {}
        for key, text in FIN_LINES.items():
            audio = np.concatenate([chunk for _, _, chunk in pipeline(text, voice=voice, speed=SPEED)])
            wav = folder / f"{key}.wav"
            sf.write(wav, audio, SAMPLE_RATE, subtype="PCM_16")
            to_m4a(wav)
            tracks[voice][key] = mouth_track(wav)
            print(f"{voice}/{key}")

    for name, (base, filt) in PITCHED.items():
        folder = OUT / name
        folder.mkdir(parents=True, exist_ok=True)
        tracks[name] = {}
        for key in FIN_LINES:
            wav = folder / f"{key}.wav"
            subprocess.run(
                ["ffmpeg", "-loglevel", "error", "-y", "-i", str(OUT / base / f"{key}.wav"), "-af", filt, "-c:a", "pcm_s16le", str(wav)],
                check=True,
            )
            to_m4a(wav)
            tracks[name][key] = mouth_track(wav)
            print(f"{name}/{key}")

    write_clips_ts(tracks)


def write_clips_ts(tracks: dict[str, dict[str, list[float]]]) -> None:
    voices = list(tracks)
    lines = [
        "// GENERATED by scripts/generate_fin_voice.py — do not edit by hand.",
        "// Every bundled Fin voice clip (one folder per voice, for A/B) and its lip-sync track",
        "// (mouth openness 0..1 per 30ms).",
        "",
        f"export const FIN_VOICES = {json.dumps(voices)} as const;",
        "export type FinVoice = (typeof FIN_VOICES)[number];",
        f"export const FIN_LINE_KEYS = {json.dumps(list(FIN_LINES))} as const;",
        "export type FinLineKey = (typeof FIN_LINE_KEYS)[number];",
        "",
        f"export const FIN_LINE_TEXT: Record<FinLineKey, string> = {json.dumps(FIN_LINES, indent=2)};",
        "",
        "export const FIN_CLIPS: Record<FinVoice, Record<FinLineKey, { audio: number; mouth: number[] }>> = {",
    ]
    for voice in voices:
        lines.append(f"  {voice}: {{")
        for key in FIN_LINES:
            mouth = ", ".join(str(v) for v in tracks[voice][key])
            lines.append(
                f"    {key}: {{ audio: require('@/assets/audio/fin/{voice}/{key}.m4a'), mouth: [{mouth}] }},"
            )
        lines.append("  },")
    lines.append("};")
    CLIPS_TS.write_text("\n".join(lines) + "\n")
    print(f"wrote {CLIPS_TS.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
