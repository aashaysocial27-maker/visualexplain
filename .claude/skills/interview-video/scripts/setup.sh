#!/usr/bin/env bash
# Install what the video engine needs, if it is missing. Uses the browser that is already on a cloud machine.
set -euo pipefail; cd "$(dirname "$0")/../../../.."
for c in node npm python3 ffmpeg ffprobe curl; do command -v $c >/dev/null || { echo "Missing: $c"; exit 1; }; done
command -v pdftoppm >/dev/null || echo "Note: pdftoppm is missing (package poppler-utils); it is needed for PDF sheets"
G="$(npm root -g)/playwright/package.json"
if [ ! -d node_modules/playwright ]; then
  if [ -f "$G" ]; then PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install --no-save --no-package-lock --silent "playwright@$(node -p "require('$G').version")"
  else npm install --no-package-lock --silent; npx playwright install chromium; fi
fi
[ -x .venv/bin/python ] || python3 -m venv .venv
.venv/bin/python -c "import kokoro_onnx, soundfile, numpy" 2>/dev/null || .venv/bin/pip install -q kokoro-onnx soundfile numpy
mkdir -p voice/models; B=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in kokoro-v1.0.int8.onnx voices-v1.0.bin; do [ -s voice/models/$f ] || { curl -fsSL -o voice/models/$f.part $B/$f && mv voice/models/$f.part voice/models/$f; }; done
echo "Ready"
