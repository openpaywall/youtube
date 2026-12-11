#!/bin/sh
# Cinematic 3D Documentary — repeatable build of the 30 s storage-facility test.
#   sh build.sh [still|preview|draft|final]      (default: preview)
# still   : one half-res frame per shot (look-dev, ~6 min)
# preview : every frame at half res, 32 spp (≈ 1 h on 4 CPU cores)
# draft   : every frame at 1920x1080, 16 spp + OIDN (24 on the macro) — the delivered test, ≈ 16 h on 4 CPU cores
# final   : every frame at 1920x1080, 96 spp adaptive (see BENCHMARK.md before choosing this on a CPU)
# Needs: Blender 4.5 LTS with the MPFB 2 extension, Node + the Lemo-Opuscar library (three.js, playwright), ffmpeg, numpy + Pillow.
set -e
cd "$(dirname "$0")"
Q=${1:-preview}
LIB=${LIB:-$(cd ../.. && pwd)}                        # Lemo-Opuscar library root (core/three/post.js, core/render)
BLENDER=${BLENDER:-/home/user/tools/blender/blender-4.5.17-linux-x64/blender}
export CDOC_ASSETS=${CDOC_ASSETS:-/home/user/lemo-assets}
export FFMPEG=${FFMPEG:-$(command -v ffmpeg || echo /home/user/tools/ff/ffmpeg)}
PY=${PY:-$LIB/.venv/bin/python}
OUT=${OUT:-out}

echo "== 1. assets (CC0 library, cached)"
python3 "$CDOC_ASSETS/fetch.py" >/dev/null
[ -d "$HOME/.config/blender/4.5/extensions/user_default/mpfb" ] || \
  "$BLENDER" -b --factory-startup --command extension install-file -r user_default -e "$CDOC_ASSETS"/blender_ext/*mpfb*.zip

echo "== 2. paintings (procedural oils with impasto height)"
mkdir -p assets
[ -f assets/painting_coast_7_albedo.jpg ] || "$PY" tools/paint.py assets 7 coast
for i in 1 2 3; do [ -f assets/painting_coast_${i}_albedo.jpg ] || "$PY" tools/paint.py assets $i coast 2048 1536; done

echo "== 3. world + human (Blender)"
"$BLENDER" -b -P blender/human.py > "$OUT.human.log" 2>&1 || { tail "$OUT.human.log"; exit 1; }
"$BLENDER" -b -P blender/build_assets.py > "$OUT.build.log" 2>&1 || { tail "$OUT.build.log"; exit 1; }

echo "== 4. shots"
SHOTS=$(python3 -c "import json;d=json.load(open('spec.json'));print(' '.join(s+':'+d['shots'][s].get('use',d['shots'][s]['engine']) for s in d['edit']))")
for sv in $SHOTS; do
  s=${sv%%:*}; e=${sv#*:}
  if [ "$Q" = still ]; then FR=60; else FR=1-$(python3 -c "import json;d=json.load(open('spec.json'));print(round(d['shots']['$s']['dur']*d['render']['fps']))"); fi
  if [ "$e" = three ]; then
    if [ "$Q" = still ] || [ "$Q" = preview ]; then X="fast=1"; else X="ssaa=2&mb=6"; fi
    [ "$FR" = 60 ] || FR=all
    LIB="$LIB" node tools/three_frames.mjs $s $FR "$OUT/frames" "$X" | grep -c FRAME | sed "s/^/   $s three: frames /"
  else
    "$BLENDER" -b build/facility.blend -P blender/render_shot.py -- $s $Q $e $FR "$OUT/frames" | grep -c '^FRAME' | sed "s/^/   $s $e: frames /"
  fi
done
[ "$Q" = still ] && { echo "stills in $OUT/frames/*/*_still/"; exit 0; }

echo "== 5. grade, cut, sound, master"
python3 tools/edit.py $Q "$OUT/picture_$Q.mp4"
"$PY" tools/sound.py "$OUT/sound.wav"
"$FFMPEG" -y -loglevel error -i "$OUT/picture_$Q.mp4" -i "$OUT/sound.wav" \
  -af "loudnorm=I=-16:TP=-1.5:LRA=11" -c:v copy -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart "$OUT/Vault_Test_${Q}_1080p24.mp4"
echo "done: $OUT/Vault_Test_${Q}_1080p24.mp4"
