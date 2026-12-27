#!/usr/bin/env bash
# review.sh <project>: facts about the newest export, and a sheet of 20 frames from the whole video.
set -euo pipefail
D="$(cd "$(dirname "$0")/../../../.." && pwd)/projects/${1:?Usage: review.sh <project>}"
V=$(ls -t "$D"/out/*.mp4 2>/dev/null | head -1) || true; [ -n "$V" ] || { echo "No export yet. Run: node cli.mjs export $1"; exit 1; }
L=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V"); echo "$V"
echo "size $(ffprobe -v error -select_streams v -show_entries stream=width,height -of csv=p=0:s=x "$V"), $L seconds"
ffmpeg -hide_banner -nostats -i "$V" -vn -af ebur128=peak=true -f null - 2>&1 | grep -E '^ +(I|Peak):' &
mkdir -p "$D/stills"; ffmpeg -v error -y -i "$V" -vf "fps=20/$L,scale=384:-1,tile=5x4" -frames:v 1 "$D/stills/review-sheet.png" & wait
echo "Look at $D/stills/review-sheet.png"
