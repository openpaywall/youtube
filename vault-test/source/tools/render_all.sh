#!/bin/sh
# Render every shot of the edit at one quality, resumably (existing frames are skipped). Log: out/render_<q>.log
cd "$(dirname "$0")/.."
Q=${1:-draft}; B=${BLENDER:-/home/user/tools/blender/blender-4.5.17-linux-x64/blender}
for s in $(python3 -c "import json;print(' '.join(json.load(open('spec.json'))['edit']))"); do
  n=$(python3 -c "import json;d=json.load(open('spec.json'));print(round(d['shots']['$s']['dur']*d['render']['fps']))")
  "$B" -b build/facility.blend -P blender/render_shot.py -- $s $Q cycles 1-$n out/frames 2>&1 | grep --line-buffered -E '^(FRAME|SKIP)|Error|Traceback'
done
echo RENDER DONE
