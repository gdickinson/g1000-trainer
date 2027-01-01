#!/usr/bin/env python3
"""Render the voice-alert clips shipped in app/voice-clips.js.

The real G1000 plays recordings of a human voice. Ours are pre-rendered
with Kokoro-82M v1.0 (hexgrad), an Apache-2.0 text-to-speech model
trained on permissive/non-copyrighted audio, so the generated clips can
ship in this MIT repo with attribution (see NOTICE). No Garmin audio
is used or imitated beyond the guide's own alert wording.

This is a maintainer tool, not part of the build or CI: the rendered
clips are committed, and nothing at runtime downloads a model.

Setup (once):
  python3 -m venv /tmp/kokoro-venv
  /tmp/kokoro-venv/bin/pip install kokoro-onnx soundfile numpy
  # model + voices (~200 MB fp16) from the kokoro-onnx release:
  #   https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.fp16.onnx
  #   https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
  # ffmpeg with libmp3lame on PATH for MP3 encoding.

Usage:
  /tmp/kokoro-venv/bin/python tools/render-voice-clips.py MODEL VOICES [OUT_JS] [SAMPLE_DIR]

Voices: af_heart (female, Kokoro's best-graded English voice) and
am_michael (male), matching the guide's MALE/FEMALE setup choice.
Phrases are the guide's wording (app/audio-synth.js catalogue); the
render text respells TAWS/TAS/OK so they are spoken as words.
"""
import base64
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

# id -> text as spoken. Keep in step with AUDIO_CATALOGUE in
# app/audio-synth.js (the harness asserts every voice id has a clip).
PHRASES = [
    ("minimums", "Minimums, minimums"),
    ("vertical-track", "Vertical track"),
    ("traffic", "Traffic"),
    ("traffic-na", "Traffic not available"),
    ("terrain-warning", "Warning. Terrain, terrain."),
    ("obstacle-warning", "Warning. Obstacle, obstacle."),
    ("terrain-caution", "Caution. Terrain, terrain."),
    ("obstacle-caution", "Caution. Obstacle, obstacle."),
    ("pull-up", "Pull up"),
    ("terrain-ahead-pull-up", "Terrain ahead, pull up. Terrain ahead, pull up."),
    ("obstacle-ahead-pull-up", "Obstacle ahead, pull up. Obstacle ahead, pull up."),
    ("terrain-ahead", "Terrain ahead. Terrain ahead."),
    ("obstacle-ahead", "Obstacle ahead. Obstacle ahead."),
    ("too-low-terrain", "Too low, terrain"),
    ("five-hundred", "Five hundred"),
    ("sink-rate", "Sink rate"),
    ("dont-sink", "Don't sink"),
    ("terrain-test-ok", "Terrain system test okay"),
    ("terrain-failure", "Terrain system failure"),
    ("terrain-na", "Terrain system not available"),
    ("terrain-available", "Terrain system available"),
    ("taws-test-ok", "Taws system test okay"),
    ("taws-failure", "Taws system failure"),
    ("taws-na", "Taws not available"),
    ("taws-available", "Taws available"),
    ("tas-test-passed", "Tass system test passed"),
    ("tas-test-failed", "Tass system test failed"),
]
VOICES = {"female": "af_heart", "male": "am_michael"}


def render(kokoro, text, voice):
    samples, sr = kokoro.create(text, voice=voice, speed=1.0, lang="en-us")
    # Trim near-silence, keep a little air, peak-normalize to -1 dBFS.
    idx = np.where(np.abs(samples) > 0.003)[0]
    if len(idx):
        samples = samples[max(0, idx[0] - int(0.03 * sr)):idx[-1] + int(0.05 * sr)]
    peak = np.max(np.abs(samples))
    if peak:
        samples = samples * (0.89 / peak)
    return samples, sr


def mp3_bytes(samples, sr):
    with tempfile.TemporaryDirectory() as d:
        wav, mp3 = os.path.join(d, "clip.wav"), os.path.join(d, "clip.mp3")
        sf.write(wav, samples, sr, subtype="PCM_16")
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", wav, "-codec:a",
             "libmp3lame", "-b:a", "48k", "-ac", "1", mp3],
            check=True)
        with open(mp3, "rb") as f:
            return f.read()


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    model, voices = sys.argv[1], sys.argv[2]
    root = os.path.join(os.path.dirname(__file__), "..")
    out_js = sys.argv[3] if len(sys.argv) > 3 else os.path.join(root, "app/voice-clips.js")
    sample_dir = sys.argv[4] if len(sys.argv) > 4 else None
    kokoro = Kokoro(model, voices)
    clips, total = {}, 0
    for gender, voice in VOICES.items():
        clips[gender] = {}
        reel = []
        for clip_id, text in PHRASES:
            samples, sr = render(kokoro, text, voice)
            data = mp3_bytes(samples, sr)
            clips[gender][clip_id] = base64.b64encode(data).decode()
            total += len(data)
            print(f"{gender} {clip_id}: {len(samples)/sr:.2f}s, {len(data)} B mp3")
            if sample_dir:
                os.makedirs(sample_dir, exist_ok=True)
                sf.write(os.path.join(sample_dir, f"{clip_id}-{gender}.wav"),
                         samples, sr, subtype="PCM_16")
                reel += [samples, np.zeros(int(0.45 * sr), dtype=samples.dtype)]
        if sample_dir:
            sf.write(os.path.join(sample_dir, f"all-annunciations-{gender}-kokoro.wav"),
                     np.concatenate(reel), 24000, subtype="PCM_16")
    header = (
        '"use strict";\n'
        "// Voice-alert clips, pre-rendered with Kokoro-82M v1.0 (hexgrad,\n"
        "// Apache-2.0; voices af_heart female / am_michael male) from the\n"
        "// Pilot's Guide alert wording -- no Garmin audio. Generated by\n"
        "// tools/render-voice-clips.py; do not hand-edit. MP3 (48 kbps mono\n"
        "// 24 kHz), base64. See NOTICE for attribution.\n"
    )
    with open(out_js, "w") as f:
        f.write(header)
        f.write("const VOICE_CLIPS=" + json.dumps(clips) + ";\n")
        f.write('if(typeof globalThis!=="undefined")globalThis.VOICE_CLIPS=VOICE_CLIPS;\n')
    print(f"wrote {out_js}: {os.path.getsize(out_js)} B JS, {total} B mp3 total")


if __name__ == "__main__":
    main()
