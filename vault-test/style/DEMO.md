# Cinematic 3D Documentary — demo film: *Vault* (30 s)

One example among many. Don't reuse its story, arc, shots, props or timings.

- **Story**: a private fine-art storage facility, outside → in → closer → apart → human → whole. Six continuous 5-second shots, no narration: exterior approach, crate aisle track, 100 mm macro of an impasto painting and its gilt frame, exploded transport crate, a handler walking through the painting screens, and an architectural cutaway with the roof lifting. Shot table in `demo/TREATMENT.md`.
- **World**: one facility (36 × 22 × 9.4 m, two floors, loading bay, conservation studio, racking hall, painting screens, viewing room) built once by `demo/blender/build_assets.py` from `demo/spec.json`; ~1,950 objects, CC0 textures and props.
- **Engines**: every shot can render in Cycles, EEVEE or three.js from the same spec. On the 4-core CPU-only machine used, all six were delivered in Cycles at 16 spp + OIDN (24 on the macro), 180° motion blur; three.js was used for layout and the side-by-side check of the explode. Measurements in `demo/BENCHMARK.md`.
- **Grade**: `demo/tools/edit.py`, one chain for every shot: white balance per set-up (6500–7600 K), cool lift / warm gain, saturation 0.9, contrast +8 %, vignette, temporal grain.
- **Sound**: `demo/tools/sound.py`, numpy synthesis — exterior wind and rumble, HVAC air and mains hum, footsteps on the walk cycle's heel strikes, ratchet and panel whooshes on the explode timings, a section sweep, a low D-minor drone with one note per cut. Mastered to −16 LUFS.
- **Build**: `sh demo/build.sh draft` (LIB = the Lemo-Opuscar library, CDOC_ASSETS = the asset library). ≈ 17–20 h of Cycles on 4 CPU cores for 720 frames; `still` (≈ 6 min) first.
- **Which file draws what**: `cdoc.py` toolkit; `build_assets.py` the facility, racks, crates, paintings and props; `human.py` the handler and his walk; `cutaway.py` the section; `render_shot.py` each shot's light; `three/main.js` the three.js renderer; `paint.py` the paintings. Full reference: `demo/TECHNICAL.md`.
