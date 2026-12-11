#!/bin/sh
# Rebuild the Cinematic 3D Documentary demo film ("Vault", 30 s).  sh build.sh [still|preview|draft|final]
LIB=/home/user/lemo-opuscar                                # Lemo-Opuscar library (core/three/post.js, core/render, .venv)
export CDOC_ASSETS=${CDOC_ASSETS:-/home/user/lemo-assets}  # CC0 asset library (fetch.py restores it from manifest.json)
WORK=${OUT:-$HOME/cinematic-3d-doc-build}                  # everything is written here, never inside demo/
set -e
mkdir -p "$WORK"; cp -r "$(dirname "$0")"/. "$WORK/"
cd "$WORK"; LIB="$LIB" PY="${PY:-$LIB/.venv/bin/python}" OUT=out sh pipeline.sh "$@"
