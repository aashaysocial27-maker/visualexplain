#!/usr/bin/env bash
# One-time setup. Needs Node 20.11+, Python 3.10-3.13 and ffmpeg.
set -euo pipefail; cd "$(dirname "$0")"
for c in node python3 ffmpeg ffprobe curl; do command -v $c >/dev/null || { echo "Please install $c first"; exit 1; }; done
[ -d node_modules/playwright ] || npm install; npx playwright install chromium
[ -x .venv/bin/python ] || python3 -m venv .venv; .venv/bin/pip install -q kokoro-onnx soundfile numpy
mkdir -p voice/models; B=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in kokoro-v1.0.int8.onnx voices-v1.0.bin; do [ -s voice/models/$f ] || { curl -fL -o voice/models/$f.part $B/$f && mv voice/models/$f.part voice/models/$f; }; done
echo "Ready. Run: npm start"
