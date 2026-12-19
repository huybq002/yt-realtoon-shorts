#!/bin/bash
# Cài đặt một lần cho photoreal-3d-shorts (chạy lại nhiều lần vẫn an toàn).
set -e
S="$(cd "$(dirname "$0")/.." && pwd)"
CACHE="$HOME/.cache/photoreal-3d-shorts"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
mkdir -p "$CACHE"

command -v node >/dev/null || { echo "ERROR: thiếu Node.js (https://nodejs.org)"; exit 1; }
command -v ffmpeg >/dev/null || { echo "ERROR: thiếu ffmpeg (brew install ffmpeg)"; exit 1; }
command -v python3 >/dev/null || { echo "ERROR: thiếu Python 3"; exit 1; }
[ -x "$CHROME" ] || { echo "ERROR: không thấy Google Chrome"; exit 1; }

# Thư viện JavaScript
cd "$S"
[ -f package.json ] || npm init -y >/dev/null
npm install --no-audit --no-fund three postprocessing troika-three-text puppeteer-core @gltf-transform/cli

# Whisper (mốc thời gian từng chữ): dùng lại venv mlx-whisper của skill khác nếu có
PY="$CACHE/venv/bin/python"
if ! "$PY" -c "import mlx_whisper" 2>/dev/null; then
  rm -rf "$CACHE/venv"
  for v in "$HOME"/.cache/*/venv; do
    [ -x "$v/bin/python" ] && "$v/bin/python" -c "import mlx_whisper" 2>/dev/null && ln -s "$v" "$CACHE/venv" && break
  done
  [ -x "$PY" ] || { python3 -m venv "$CACHE/venv"; "$CACHE/venv/bin/pip" -q install mlx-whisper; }
fi

# Edge TTS (giọng đọc)
python3 -m edge_tts --help >/dev/null 2>&1 || python3 -m pip install --user -q edge-tts

node -p "'three ' + JSON.parse(require('fs').readFileSync('$S/node_modules/three/package.json')).version"
echo "Cài đặt xong. python=$PY"
