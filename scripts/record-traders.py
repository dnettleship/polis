"""Optional offline synthesis for the foreign trader lines. See VOICES.md."""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort

root = Path(__file__).resolve().parents[1]
model = Path(sys.argv[1])
voices = {"Egyptian": "am_michael", "Etruscan": "bm_daniel", "Punic": "bm_george"}
vocab = json.loads((model / "tokenizer.json").read_text())["model"]["vocab"]
session = ort.InferenceSession(str(model / "model_quantized.onnx"), providers=["CPUExecutionProvider"])
lines = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", """
import {foreignLines,clipId} from './src/voice-lines.js'
console.log(JSON.stringify(Object.entries(foreignLines).flatMap(([lang,lines])=>
  lines.map(([text,phones])=>[lang,text,phones,clipId(text)]))))
"""], cwd=root))
for language, text, phones, key in lines:
    output = root / "assets" / "voices" / (key + "-trader.m4a")
    if output.exists() and "--all" not in sys.argv:
        continue  # Keep existing and human recordings.
    ids = np.array([[0, *(vocab[ch] for ch in phones), 0]], dtype=np.int64)
    styles = np.fromfile(model / (voices[language] + ".bin"), np.float32).reshape(-1, 256)
    waveform = session.run(None, {"input_ids": ids, "style": styles[[len(phones)]],
                                  "speed": np.array([0.87], np.float32)})[0].flatten()
    # Keep a short natural lead-in and breath at the end of the line.
    voiced = np.flatnonzero(np.abs(waveform) > 0.008)
    samples = waveform[max(0, voiced[0] - 960):voiced[-1] + 2400]
    samples *= 0.85 / np.max(np.abs(samples))
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", "24000",
                    "-ac", "1", "-i", "-", "-c:a", "aac", "-b:a", "64k", str(output)],
                   input=samples.tobytes(), check=True)
    print(text, output.name, round(len(samples) / 24000, 2), "s")
