#!/usr/bin/env bash
# Usage: npm run frames -- path/to/video.mp4
# Extracts the opening film to scroll frames (12 fps) for desktop and mobile, then prints the frame count
# to put in src/config/assets.ts → sequence.frames.
set -euo pipefail
IN="$1"; OUT=public/assets/sequence
rm -rf "$OUT"; mkdir -p "$OUT/desktop" "$OUT/mobile"
ffmpeg -v error -i "$IN" -an -vf "fps=10,scale='min(1280,iw)':-2:flags=lanczos" -c:v libwebp -quality 72 -compression_level 6 "$OUT/desktop/f%03d.webp"
ffmpeg -v error -i "$IN" -an -vf "fps=10,scale=854:-2:flags=lanczos" -c:v libwebp -quality 64 -compression_level 6 "$OUT/mobile/f%03d.webp"
ffmpeg -v error -i "$IN" -frames:v 1 -c:v libwebp -quality 80 "$OUT/poster.webp" -y
echo "frames: $(ls "$OUT/desktop" | wc -l)  → set sequence.frames in src/config/assets.ts"
