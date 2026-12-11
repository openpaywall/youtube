# Vault — Cinematic 3D Documentary style test (30 s, 1920×1080, 24 fps)

A private fine-art storage facility in six continuous 5-second shots: exterior approach, crate aisle, 100 mm macro of a painting, exploded transport crate, a handler walking through the racks, architectural cutaway. No narration.

| Folder | What |
|---|---|
| `Vault_Test_1080p24.mp4` | the film (Git LFS) — added when the 1080p render finishes |
| `blend/facility.blend` | the whole facility, every shot's world (compressed .blend, Blender 4.5 LTS). Textures are linked from the asset library: run `assets-library/fetch.py`, then *File → External Data → Find Missing Files* if your library path differs from `/home/user/lemo-assets` |
| `blend/human.blend` | the MPFB 2 handler with rig and IK walk |
| `source/` | everything that builds the film: `spec.json`, Blender Python (`blender/`), three.js (`three/`), tools, `build.sh` (repeatable build), `TECHNICAL.md` (technical documentation), `BENCHMARK.md` (benchmark report), `TREATMENT.md`, `CREDITS` |
| `style/` | the reusable style: `STYLE.md`, `CHANGES.md`, `DEMO.md`, `style.json`, `styleframe.jpg` (also saved as *Cinematic 3D Documentary* / `cinematic-3d-doc` in `~/lemo-my-styles`) |
| `assets-library/` | licensing manifest of the local asset library (`LICENSES.md`, `manifest.json` with source URLs, `lock.json`) and `fetch.py`, which re-downloads all of it (all CC0: Poly Haven, ambientCG, MakeHuman) |
| `previews/` | graded six-shot sheet and the engine/sample comparisons from the benchmark |

Rebuild: `sh source/build.sh still` (one half-res frame per shot), then `sh source/build.sh draft` (≈ 17–20 h of Cycles on 4 CPU cores; resumable).
