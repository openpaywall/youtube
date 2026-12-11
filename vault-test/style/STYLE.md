# Cinematic 3D Documentary — Style Prompt

Made from a blank page; techniques from Exploded Teardown (teardown), Glass Product Render (glass-product), Brick Toy (brick-toy), Tilt-Shift Miniature (tilt-shift), Projection-Mapped Model (white-model) and 3D Map Explainer (map-explainer) in Lemo-Opuscar.

Investigative and educational documentary in real, physically lit 3D: places, objects and people at true scale, filmed by a believable camera crew that happens to be able to fly, cut walls open and take a crate apart in mid-air. Hybrid engine: every shot is rendered by Blender (Cycles / EEVEE) or by three.js from **one shared scene description**, and graded once.

## 1. Essence, and what it is not

- **It is** a world built like a set: architecture, objects and props at real dimensions, with physically based materials from scanned texture sets, lit the way a gaffer would light the real place, and shot with real lenses (24–100 mm on a 36 mm sensor), real apertures and continuous, weighted camera moves. The 3D is there to show what a camera can't reach: inside a sealed crate, through a wall, along a canvas at 100 mm.
- **The explanatory moves are physical too**: exploded views that move parts along their real assembly axes, cutaways that slice the actual building, a macro that finds the actual brush stroke. No floating labels, no diagrams pasted in front of the world.
- **It is not** low-poly, toy, isometric-infographic, glossy product-render or game-engine look. No primitive boxes without bevels, no plastic-shiny surfaces, no particles for decoration, no lens flares, no light that comes from nowhere, no text floating in 3D space.

## 2. Materials & rendering

- **Geometry**: real dimensions in metres (1 unit = 1 m). Every hard edge is bevelled (2–12 mm by object size, harden normals); architecture has reveals, copings, sills, recesses; objects have their joinery (battens, screws, skids, washers). Profiles that a real carpenter would run (frame mouldings, rails) are swept from a profile curve with mitred corners.
- **Materials**: physically based, from CC0 scanned sets (ambientCG, Poly Haven): colour, roughness, normal, AO, displacement. One texel density for the world: world-space planar UVs (`cdoc.world_uv`, metres / tile size) so every wall shares the same concrete scale and the UVs survive glTF export to three.js. Adjust materials only with value/saturation/tint/roughness multipliers (carried to three.js as glTF extras), never by repainting.
- **Roughness discipline**: nothing below 0.2 except glass and varnish; metals 0.28–0.45; powder coat 0.4; concrete, plywood and foam stay matte. Clearcoat only where the real object is varnished.
- **Light** (Blender and three.js alike):
  - *Exterior*: an overcast or soft-sun HDRI (Poly Haven) for sky light and reflections, one soft sun (angle 10–20°) for form, aerial perspective from the mist pass (sky-coloured, starting 25–40 m out).
  - *Interior*: the visible fixtures are the light (emissive LED bars at a stated colour temperature, area lights in three.js at the same positions); a low interior HDRI only for reflections; a motivated key/fill/rim for hero objects (a work light, the bounce off a wall, a ceiling strip behind), all at the same Kelvin.
  - Colour temperatures are stated in `spec.json` (interior 4000 K, daylight 6200 K) and neutralised in the grade, so the world is consistent and the film is not orange.
- **Shadows and occlusion**: path-traced contact shadows and AO in Cycles; shadow-mapped spots + GTAO (`core/three/post.js`) in three.js. Every object must sit on something.
- **Lens**: physical depth of field from focal length, f-stop and focus distance (Cycles camera; in three.js the same thin-lens CoC: `paths.js aperturePx`). Wide establishing f/8–11, interiors f/2.8–5.6, macro f/4 at 100 mm.
- **Motion blur**: 180° shutter (`shutter: 0.5`). Cycles native; three.js accumulates 6 sub-frames.
- **Atmosphere** only where the place has it: exterior air (mist pass), dust in a beam if the story is about a beam. Never haze to hide a weak set.
- **View transform**: AgX in both engines (Blender AgX; `THREE.AgXToneMapping`), no look; the creative grade is applied once to every shot in `tools/edit.py`.

## 3. Colour logic

- A restrained, mostly neutral world: warm grey concrete, natural timber and plywood, anthracite powder-coated steel (RAL 7016), galvanised metal, grey PE foam.
- **One functional accent** per space (here: safety yellow floor lines) and the subject's own colour (a painting, a gilt frame). Nothing else is saturated.
- Grade: white balance per lighting set-up, cool lift in the shadows, slightly warm highlights, saturation 0.9, soft contrast, light vignette, temporal grain (≈ ISO 800 film). Blacks never crushed: the darkest poché is RGB ≈ 9.

## 4. Type & subtitles

- None inside the 3D world. Titles, captions and subtitles live in a 2D layer over the picture (lower third, the library's subtitle rules), and only when the film has narration.
- Anything that must be read in the world (a crate label, a sign) is either illegible print texture or a real, sourced document.

## 5. Motion quality

- Everything that moves has mass: smootherstep (`ease 'inout'`) for objects that start and stop; camera moves blended toward linear (`linear: 0.4–0.85`) so a shot feels caught mid-move, not keyframed.
- People walk with planted feet (IK targets on the ground, heel strike → roll → toe-off, pelvis bob ≈ 2 cm, sway, counter-swinging arms). Never slide.
- Exploded views move parts along their assembly axes in assembly order (fasteners first, panels, liners, contents), groups ≈ 0.45 s apart, 1.3 s travel each, and hold the exploded state long enough to read.

## 6. Camera grammar

- Lenses: 24–35 mm for architecture and cutaways, 32–40 mm walking/tracking at eye height (1.45–1.6 m), 50 mm for objects, 85–100 mm macro. Sensor 36 mm.
- Moves: dolly/track, crane (rising while slowly pushing), slider, slow orbit. Paths are Catmull-Rom splines through 3+ control points in `spec.json`; position, target and focus are separate splines (focus pulls are physical).
- A 1–2 cm low-frequency drift (`drift`) on tracking shots, as on a fluid head. No shake, no whip pans, no roll unless motivated.
- Every shot is continuous; editorial rhythm comes from the cut (hard cuts, a fade at the ends only).

## 7. Sound palette

- Room tone for each space (exterior wind and distant traffic, HVAC air and mains hum inside, a quieter close air for macro).
- Sync effects from the same numbers that drive the animation: footsteps at the walk cycle's heel strikes, bolts and panels at the explode times, a long air move with the section sweep.
- Score: sparse and low (drone, single piano-like notes on cuts) under narration; nothing rhythmic that would fight the voice.

## 8. Native moves

1. **The establishing approach**: low, long, slightly rising push on the building, mist on the horizon.
2. **The corridor track**: eye-height steadicam-style move down an aisle, shallow focus pulling along the subject.
3. **The macro find**: 100 mm slide across a surface under raking light until the detail that matters (a stroke, a joint, a crack) arrives in the focal plane.
4. **The physical explode**: an object comes apart along its real axes, fasteners first, and holds.
5. **The section reveal**: an animated cutting plane opens the building (and lifts the roof) to show how the place is organised, cut faces in flat poché.
6. **The person for scale**: a human walking through the space, toward or across the lens, at true size.

## 9. Pitfalls of the medium

- **CPU budget**: without a GPU, Cycles at 1080p costs 50–150 s per frame at 16 spp + OIDN (see `BENCHMARK.md` in the demo). On a CPU, three.js is only faster at look-dev settings (≈ 9 s/frame); with 2× SSAA and motion blur it is slower than Cycles (software WebGL). Block and time every shot in three.js or at half-res Cycles stills, then render approved shots once. Use more samples only where micro-texture is the subject (macro: 24–32).
- Don't render whole shots before the stills are approved; long renders must be resumable (`render_shot.py` skips finished frames).
- glTF export cannot carry Blender node math: re-apply value/saturation/roughness from the `cdoc` extras in three.js; give three.js the texture directly when a material's graph is custom (the painted canvas).
- Imported glTF props are already Z-up in Blender: don't rotate them again.
- Shrubs and trees scaled up to fill a horizon look dead: use far buildings or terrain under the mist instead.
- Interior LED colour at 4000 K looks orange without the white-balance step; don't fix it by changing the light colour.
- Area lights in three.js are unshadowed: add a shadowed spot at the same position for the key, plus GTAO.
- MPFB arms: drop from the A-pose by ~40° around the rig's forward axis; the elbow bend is positive about the bone's lateral axis (≈ 10° + swing).
- Thin single-sided meshes show the poché colour from behind in a cutaway: give cut solids real thickness.

## 10. Engine

In `demo/` (copy into a film's project folder; it runs from there):

- `spec.json` — the single source of truth: units, layout, materials' colour temperatures, every shot's engine, lens, f-stop, path/target/focus splines, durations, grade.
- `blender/cdoc.py` — the toolkit: asset access, world UVs, PBR materials from texture sets (+ grime), bevelled boxes, profile extrusions, black-body lights, HDRI world (camera-ray override), volumes, Catmull-Rom camera from the spec, render presets (still / preview / draft / final for Cycles and EEVEE), glTF export.
- `blender/build_assets.py` — builds the world once (`build/facility.blend` + GLBs). `blender/human.py` — MPFB 2 human + IK walk. `blender/cutaway.py` — shader section planes with poché. `blender/render_shot.py` — per-shot lighting and rendering.
- `three/main.js`, `three/paths.js` — loads the GLBs, mirrors the camera maths, area lights from fixtures, shadowed key, explode choreography, accumulated motion blur; uses `$LIB/core/three/post.js`.
- `tools/paint.py` (procedural oil paintings with impasto height), `tools/three_frames.mjs` (PNG sequences from three.js), `tools/edit.py` (one grade for all engines + cut), `tools/sound.py` (room tones, sync effects, drone), `tools/bench.sh`.
- **Choosing the engine per shot** (`spec.json` → `engine`, `use`): on a CPU-only machine render every shot in Cycles (16 spp + OIDN, 180° motion blur) and use three.js for layout, timing and previews; on a GPU machine three.js or EEVEE can carry object and explode shots at near real time, and Cycles GPU takes architecture, people and macros. Re-run `tools/bench.sh` on any new machine before choosing.
- Commands: `sh build.sh still` (one half-res frame per shot) → inspect → `sh build.sh draft` (1080p24 delivery, resumable) → `out/<name>_draft_1080p24.mp4`.
- Asset library: `/home/user/lemo-assets` (`fetch.py`, `manifest.json`, `lock.json`, `LICENSES.md`). Blender 4.5 LTS + MPFB 2 extension.

## 11. Variation space

Free per film: subject, places, objects, people, time of day and weather, lenses within the grammar, the order and number of native moves, whether a shot is Blender or three.js, the accent colour, narration and score. Fixed: real scale, PBR materials, motivated light, physical lens and motion, one grade, no floating text.
