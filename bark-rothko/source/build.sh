#!/bin/sh
# Bark Rothko Reel: rebuild everything. Needs the Lemo-Opuscar library deps (setup.sh deps voice music) and ffmpeg 7+.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}; export LIB
cd "$LIB"
"$LIB/.venv/bin/python" core/tts/tts.py "$HERE/lines.json" "$HERE/voice"
LEMO_ANGLE=${LEMO_ANGLE:-default} node core/render/events.mjs "$HERE" --size 1080x1920
"$LIB/.venv/bin/python" core/audio/sampler.py --need "$HERE/mix.py"
"$LIB/.venv/bin/python" "$HERE/mix.py"                      # → stems/narration.wav, stems/music.wav, stems/sfx.wav, out/mix.wav
node core/render/video.mjs "$HERE" --size 1080x1920 --fps 24 --workers 3 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/BarkRothko_Reel.mp4" 24 1
