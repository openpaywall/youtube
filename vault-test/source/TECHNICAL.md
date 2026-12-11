# Cinematic 3D Documentary — technical documentation

How the hybrid Blender / three.js pipeline works, how to run it, and how to extend it for a new film.

## 1. Requirements

| Tool | Version used | Notes |
|---|---|---|
| Blender | 4.5.17 LTS (Linux x64 tarball from download.blender.org) | `BLENDER=` path in `build.sh`. EEVEE on a headless Linux box needs `libegl1 libegl-mesa0` |
| MPFB 2 extension | 2.0.18 | installed by `build.sh` from the asset library (`blender --command extension install-file -r user_default -e mpfb.zip`) |
| Node + Lemo-Opuscar library | three r170, Playwright Chromium | `LIB=` the library root; three.js shots use `$LIB/core/three/post.js` and `$LIB/core/render/page.mjs` |
| Python 3 | numpy, Pillow | painting generator and sound (`$LIB/.venv`) |
| ffmpeg | 6+ with `colortemperature`, `loudnorm` | grade, cut and mux |
| Asset library | `CDOC_ASSETS` (default `/home/user/lemo-assets`) | CC0 textures, HDRIs, models and MakeHuman packs; `python3 fetch.py` restores it from `manifest.json` |

## 2. Layout

```
spec.json              single source of truth (units: metres, Blender Z-up)
build.sh               one command: assets → paintings → world + human → shots → grade/cut → sound → master
blender/cdoc.py        toolkit (materials, geometry, lights, camera, render presets, export)
blender/build_assets.py  builds build/facility.blend + build/crate.glb + build/facility_interior.glb
blender/human.py       MPFB 2 human, rig, clothes, IK walk → build/human.blend
blender/cutaway.py     shader section planes (cut_y / cut_z) with poché back faces
blender/render_shot.py per-shot lighting set-up and rendering (resumable)
three/                 index.html, main.js (renderer, lights, explode, motion blur), paths.js (camera maths shared with cdoc.py)
tools/paint.py         procedural oil paintings: albedo + 16-bit impasto height
tools/three_frames.mjs PNG sequences from the three.js page
tools/edit.py          one grade for all engines + the cut
tools/sound.py         room tones, sync effects, drone (numpy, no samples)
tools/bench.sh, timeit.py, render_all.sh
BENCHMARK.md           measured times, memory, quality, cost of a 10-minute film
```

## 3. The shared scene description (`spec.json`)

- `render`: size, fps, `draft_spp` (delivery samples), `cycles_samples` (final), `shutter` (0.5 = 180°).
- `grade`: lift/gain split tone, saturation, contrast, vignette, grain — applied by `tools/edit.py` to every shot.
- `light`: colour temperatures (interior LED, practicals, daylight) and HDRI keys.
- `building`, `crate`: every dimension the builder uses. Change a number, rebuild, and both engines follow.
- `shots.<id>`: `engine` (default renderer), `alt_engine`, `use` (delivery override), `dur`, `wb` (white balance for the grade), `spp` (per-quality sample override), and `camera`:
  - `lens` (mm, 36 mm sensor), `fstop`, `near`
  - `path`, `target`, `focus`: lists of points (Catmull-Rom); `focus` may be one point
  - `ease` (`inout` = smootherstep), `linear` (0–1 blend toward constant speed), `drift` (metres of slow sine drift)
- Shot-specific blocks: `walker` (s5: from, to, z, speed), `cut` (s6: axis, from/to, time window, roof lift).
- `edit`: shot order.

Coordinates are Blender's (X right, Y forward, Z up). three.js converts with `toThree(x, y, z) = (x, z, −y)`.

## 4. How the two engines stay identical

| Concern | Blender | three.js |
|---|---|---|
| Geometry | built in `build_assets.py` | the same objects exported as GLB (`export_apply`, bevels applied) |
| UVs | `cdoc.world_uv`: planar by dominant normal, metres / tile size | carried in the GLB |
| Materials | `cdoc.pbr` node graphs; value/sat/tint/roughness multipliers stored in `material['cdoc']` | glTF extras `cdoc` re-applied in `adopt()` (shader patch for value/sat/tint) |
| Camera | `cdoc.shot_camera` keys every frame from `camera_at(t)` | `paths.js cameraAt(t)` — same splines, same easing |
| Depth of field | Cycles camera DOF (focus distance from the focus spline, f-stop) | `post.js` thin-lens: aperture px = ½·f²·s / (N·(s−f)) / sensor · W |
| Motion blur | Cycles, shutter 0.5 | `mb` sub-frames over the same shutter, averaged |
| Explode | keyframes from part tags (`explode` vector, `order`) | the same tags, the same timing formula |
| Tone mapping | AgX | `THREE.AgXToneMapping` |
| Grade | `tools/edit.py` | `tools/edit.py` |

Frame numbering: frame *n* (1-based) shows shot time (n−1)/fps in both.

## 5. Techniques worth reusing

- **Bevel everything**: `cdoc.box(..., bevel=)` adds a Bevel modifier (harden normals); `export_apply` bakes it for three.js.
- **Profiles**: `extrude_profile` + a mitred sweep (`framed()` in `build_assets.py`) for mouldings and rails.
- **Linked duplicates** for repeated content (racked crates): thousands of objects, one mesh each type.
- **Cutaway in the shader** (`cutaway.py`): every material gets `CUT_Y`/`CUT_Z` value nodes driven by scene properties; fragments beyond the plane go transparent; back faces render flat poché emission, so the cut reads as a solid section without boolean operations. Objects with `nocut=1` (site, ground) are exempt.
- **Walk cycle** (`human.py`): IK on the shin to world-space foot targets that plant, roll and lift on the gait clock (stride 0.74 m, cycle 2·stride/speed); pelvis bob/sway/yaw on the root; arms dropped 40° from the A-pose with counter-swing; spine/neck counter-rotation. The same gait numbers drive the footsteps in `sound.py`.
- **Paintings** (`paint.py`): curved superellipse strokes with bristle streaks; height accumulates per stroke and is heavier in light passages (impasto); Cycles uses it as true displacement on a subdivided canvas for the macro, roughness and bump elsewhere.
- **Mist** (`render_shot.py mist_comp`): Cycles mist pass mixed toward the sky colour in the compositor, for aerial perspective without volumes.
- **Resumable rendering**: `render_shot.py` writes each frame to a hidden temp file and renames it; with a frame range it skips finished frames (`CDOC_FORCE=1` re-renders).

## 6. Running

```bash
sh build.sh still      # one half-res frame per shot → out/frames/<shot>/cycles_still/0060.png (≈ 6 min)
sh build.sh preview    # every frame at half res, 32 spp
sh build.sh draft      # 1080p24 delivery, 16 spp + OIDN (24 on the macro) → out/Vault_Test_draft_1080p24.mp4
sh tools/render_all.sh draft   # just the frames, resumable, detached-friendly (nohup setsid ... &)
sh tools/bench.sh      # benchmark → out/bench/bench.tsv
```

Single shots: `blender -b build/facility.blend -P blender/render_shot.py -- s4 still cycles 60` and `node tools/three_frames.mjs s4 60 out/frames fast=1`. Open `three/index.html?shot=s4&fast=1` through the library's server to scrub interactively (`window.render(t)`).

Environment variables: `BLENDER`, `LIB`, `CDOC_ASSETS`, `FFMPEG`, `PY`, `OUT`, `CDOC_SPP` (sample override), `CDOC_FORCE`, `EDIT_FRAMES` (frames root for `edit.py`), `LOWER_SIGN` (human elbow sign test).

## 7. Making a new film in this style

1. Copy this folder to `films/<name>/`. Write the treatment first (AGENTS.md).
2. Replace `building`/`crate` in `spec.json` with your world's dimensions, and rewrite `build_assets.py` for your places and objects, using `cdoc` helpers and the asset library (add assets with `fetch.py`; every asset needs a licence row).
3. Write the shots in `spec.json` (lens, paths, focus), add per-shot lighting in `render_shot.py` (`interior()`, key/fill/rim, HDRI rotation, sun).
4. `sh build.sh still`, inspect, fix, repeat. Then `sh tools/bench.sh` on the machine you'll render on, choose `use` and `spp` per shot, and `sh build.sh draft`.
