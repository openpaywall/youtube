#!/bin/sh
# Assemble the reusable style folder: style/ docs + demo/ source (no renders, frames, builds or caches).
# sh tools/package_style.sh [dest]   (default ~/lemo-my-styles/cinematic-3d-doc)
set -e
cd "$(dirname "$0")/.."
D=${1:-$HOME/lemo-my-styles/cinematic-3d-doc}
mkdir -p "$D"; rm -rf "$D/demo"; mkdir -p "$D/demo"
cp style/STYLE.md style/CHANGES.md style/DEMO.md style/style.json style/styleframe.jpg "$D/"
[ -f out/test.mp4 ] && cp out/test.mp4 out/test.jpg "$D/"
cp -r spec.json blender three tools TREATMENT.md TECHNICAL.md BENCHMARK.md CREDITS "$D/demo/"
cp build.sh "$D/demo/pipeline.sh"
mkdir -p "$D/demo/bench"; cp out/bench/bench.tsv out/bench/bench_extra.tsv "$D/demo/bench/"
find "$D/demo" -name __pycache__ -prune -exec rm -rf {} +
cat > "$D/demo/build.sh" <<'B'
#!/bin/sh
# Rebuild the Cinematic 3D Documentary demo film ("Vault", 30 s).  sh build.sh [still|preview|draft|final]
LIB=/home/user/lemo-opuscar                                # Lemo-Opuscar library (core/three/post.js, core/render, .venv)
export CDOC_ASSETS=${CDOC_ASSETS:-/home/user/lemo-assets}  # CC0 asset library (fetch.py restores it from manifest.json)
WORK=${OUT:-$HOME/cinematic-3d-doc-build}                  # everything is written here, never inside demo/
set -e
mkdir -p "$WORK"; cp -r "$(dirname "$0")"/. "$WORK/"
cd "$WORK"; LIB="$LIB" PY="${PY:-$LIB/.venv/bin/python}" OUT=out sh pipeline.sh "$@"
B
chmod +x "$D/demo/build.sh" "$D/demo/pipeline.sh"
du -sh "$D"; echo "packaged → $D"
