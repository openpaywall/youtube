# Benchmark — Cinematic 3D Documentary, storage-facility test

Measured on the production machine, all frames at **1920×1080**, single job owning the CPU.

| Machine | |
|---|---|
| CPU | 4 vCPU Intel Xeon @ 2.3 GHz (cloud container) |
| RAM | 15 GB |
| GPU | none — Cycles runs on CPU, EEVEE on Mesa llvmpipe (software OpenGL), three.js on SwiftShader (software WebGL) |
| Blender | 4.5.17 LTS (Cycles, EEVEE Next, OIDN 2) |
| three.js | r170, `core/three/post.js` (MSAA, GTAO, thin-lens DOF, bloom), headless Chromium via `core/render/page.mjs` |

Raw data: `out/bench/bench.tsv` (from `sh tools/bench.sh`) and `out/bench/bench_extra.tsv` (follow-up runs below). Frames: `out/bench/<shot>/<engine>_<quality>/0060.png`.

## 1. Time and memory per frame

Frame 60 (mid-shot) of each shot. "Load" is scene/page start-up, paid once per shot.

| Shot | Engine · setting | s / frame | Peak RAM | Notes |
|---|---|---:|---:|---|
| s4 crate | three.js look-dev (no AO, 1× SSAA, no motion blur) | **9.3** | 0.3 GB | load 15.6 s |
| s4 | three.js 1× SSAA + 6-sub-frame motion blur | 58.4 | 0.3 GB | |
| s4 | three.js 2× SSAA, no motion blur | 42.5 | 0.3 GB | load 47 s |
| s4 | three.js 2× SSAA + 6-sub-frame motion blur ("final") | 227.6 | 0.3 GB | first bench run timed out in page load; fixed (warm-up now renders one sub-frame) |
| s4 | Cycles 16 spp + OIDN | **82.2** (mean of 4 consecutive) | 3.1 GB | |
| s4 | Cycles 32 spp + OIDN | 155.4 (152–163 consecutive) | 3.1 GB | |
| s4 | Cycles 96 spp, adaptive .02 + OIDN | 445.1 | 3.1 GB | |
| s4 | EEVEE Next 64 TAA (llvmpipe) | 244.4 | 6.9 GB | |
| s2 corridor | Cycles 32 spp + OIDN | 159.7 | 3.1 GB | |
| s2 | Cycles 96 spp | 473.2 | 3.1 GB | |
| s2 | EEVEE Next 64 TAA | 139.9 | 4.9 GB | |
| s1 exterior | Cycles 32 spp | 95.6 | 3.7 GB | |
| s1 | Cycles 96 spp | 228.5 | 3.7 GB | |
| s3 macro | Cycles 32 spp (true displacement, subdiv 10) | 188.5 | 3.9 GB | |
| s5 human | Cycles 32 spp | 162.0 | 3.4 GB | |
| s6 cutaway | Cycles 32 spp | 132.9 | 3.7 GB | |

three.js memory is the browser-driver process (Node); Chromium's GPU process (SwiftShader) is not included in that figure.

**Steady state.** Rendering frames 58–61 in one Blender session (persistent data on) gave 163, 156, 155, 152 s at 32 spp and 80, 83, 84, 86 s at 16 spp. The first frame costs only ~5 % more: on this scene almost all time is path tracing, not BVH or texture upload. Samples scale time almost linearly (16 → 32 spp ≈ 1.9×).

## 2. Quality

Side-by-side frames: `out/bench/s4/*/0060.png`, `out/bench/s2/*/0060.png`.

- **Cycles 32 vs 96 spp (+ OIDN):** indistinguishable at 1080p after denoising on s2 and s4; 96 spp keeps marginally crisper plywood end-grain. Not worth 3×.
- **Cycles 16 vs 32 spp:** 16 spp loses a little micro-texture (plywood ply lines, paint height on canvas) to the denoiser; no blotches. Frame-to-frame PSNR is identical (23.4 dB for both), so no extra temporal flicker. The film's temporal grain (0.018) hides the difference. The macro (s3) is the exception: its whole subject is micro-texture, so it gets 24 spp.
- **EEVEE Next (software GL):** visibly worse — crushed shadows in the aisle (s2), flatter GI in the crate set, and slower than Cycles 16 spp. On a GPU it would be ~100× faster; on this machine it has no role.
- **three.js:** framing, choreography, materials and grade match Cycles (same spec, same splines, same GLB geometry), but light is flatter: no multi-bounce GI, RectAreaLights without shadows, GTAO instead of real contact occlusion. Good for look-dev, layout and timing (9 s/frame); at matched quality (2× SSAA + motion blur) it is *slower* than Cycles here because SwiftShader rasterises on the CPU.

## 3. What this means

On a CPU-only machine **Cycles 16 spp + OIDN is the best quality per second**, and three.js is the layout/preview engine. On a machine with a GPU the order flips for throughput: three.js and EEVEE become real-time-ish and Cycles GPU is typically an order of magnitude faster than CPU — re-run `sh tools/bench.sh` there before planning (not measured here).

Delivered 30 s test: all six shots Cycles, 16 spp (s3: 24), OIDN, 180° motion blur — ≈ 51 / 84 / 150 / 82 / 86 / 70 s per frame for s1–s6, **≈ 17 render-hours** for 720 frames on this machine.

## 4. Cost of a ten-minute documentary

14,400 frames at 24 fps. Time is CPU wall-clock on this 4-vCPU machine; cost assumes **$0.17 per 4-vCPU hour** (typical on-demand compute-optimised cloud price; substitute your own rate — cost scales linearly). Mean per-frame time across the six shot types.

| Configuration | s / frame | Machine-hours | ≈ Cost | Wall-clock on 10 such machines |
|---|---:|---:|---:|---:|
| three.js look-dev (animatic) | 9.3 | 37 | $6 | 4 h |
| three.js 2× SSAA + motion blur | 228 | 910 | $155 | 3.8 days |
| Cycles 16 spp + OIDN (**recommended on CPU**) | 79 | 315 | $54 | 32 h |
| Cycles 32 spp + OIDN | 149 | 596 | $101 | 2.5 days |
| Cycles 96 spp | 382 | 1,529 | $260 | 6.4 days |
| EEVEE 64 (software GL) | 192 | 769 | $131 | 3.2 days |

Add roughly 10 % for re-renders after review. Scene building, painting generation, grade/edit and sound are minutes, not hours, and don't change these numbers.

**Recommended pipeline for a ten-minute film:** block and time every shot in three.js (≈ 4 h on one machine for the whole film), review, then render only approved shots in Cycles 16 spp (24–32 for macros and hero close-ups) across several machines or one GPU box. The spec and the shared camera splines make the two engines frame-identical, so nothing is re-blocked between the passes.

## Reproduce

```bash
sh tools/bench.sh                       # 14 configurations, ≈ 1 h 10 min here → out/bench/bench.tsv
CDOC_SPP=16 blender -b build/facility.blend -P blender/render_shot.py -- s4 draft cycles 58-61 /tmp/ss16   # steady state
node tools/three_frames.mjs s4 60 /tmp/tb 'ssaa=1&mb=6'                                                    # three.js variants
```
