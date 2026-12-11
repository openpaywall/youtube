#!/bin/sh
# Rendering benchmark: representative frames, every engine configuration, full 1920x1080. Sequential (one job owns the CPU).
# sh tools/bench.sh  → out/bench/bench.tsv (shot engine quality seconds peakMB) + frames in out/bench/<shot>/...
cd "$(dirname "$0")/.."
B=${BLENDER:-/home/user/tools/blender/blender-4.5.17-linux-x64/blender}
O=out/bench; mkdir -p $O; : > $O/bench.tsv
run() {   # label, command...
  lab=$1; shift
  python3 tools/timeit.py $O/.t "$@" > $O/.log 2>&1
  fr=$(grep '^FRAME' $O/.log | tail -1 | awk '{print $6}'); ld=$(grep '^LOAD' $O/.log | awk '{print $2}')
  read wall rss < $O/.t
  printf "%s\t%s\t%s\t%s\t%s\n" "$lab" "${fr:-NA}" "$wall" "$((rss/1024))" "${ld:-}" >> $O/bench.tsv
  tail -1 $O/bench.tsv
}
run "s4 three fast"   node tools/three_frames.mjs s4 60 $O fast=1
run "s4 three final"  node tools/three_frames.mjs s4 60 $O ssaa=2\&mb=6
run "s4 cycles draft" $B -b build/facility.blend -P blender/render_shot.py -- s4 draft cycles 60 $O
run "s4 cycles final" $B -b build/facility.blend -P blender/render_shot.py -- s4 final cycles 60 $O
run "s4 eevee final"  $B -b build/facility.blend -P blender/render_shot.py -- s4 final eevee 60 $O
run "s2 three final"  node tools/three_frames.mjs s2 60 $O ssaa=2\&mb=6
run "s2 cycles draft" $B -b build/facility.blend -P blender/render_shot.py -- s2 draft cycles 60 $O
run "s2 cycles final" $B -b build/facility.blend -P blender/render_shot.py -- s2 final cycles 60 $O
run "s2 eevee final"  $B -b build/facility.blend -P blender/render_shot.py -- s2 final eevee 60 $O
run "s1 cycles draft" $B -b build/facility.blend -P blender/render_shot.py -- s1 draft cycles 60 $O
run "s1 cycles final" $B -b build/facility.blend -P blender/render_shot.py -- s1 final cycles 60 $O
run "s3 cycles draft" $B -b build/facility.blend -P blender/render_shot.py -- s3 draft cycles 60 $O
run "s5 cycles draft" $B -b build/facility.blend -P blender/render_shot.py -- s5 draft cycles 60 $O
run "s6 cycles draft" $B -b build/facility.blend -P blender/render_shot.py -- s6 draft cycles 60 $O
echo BENCH DONE
