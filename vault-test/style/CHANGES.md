# Cinematic 3D Documentary — decisions (from a blank page)

Technique base: Exploded Teardown (`teardown`). Techniques taken from Glass Product Render, Brick Toy, Tilt-Shift Miniature, Projection-Mapped Model and 3D Map Explainer, not their looks.

| Section | Technique base / borrowed from | Now | Why |
|---|---|---|---|
| Engine | three.js only (all six references) | hybrid: Blender 4.5 (Cycles/EEVEE) **or** three.js per shot, from one `spec.json`; Blender builds the world, exports GLB to three.js | path-traced GI, true displacement and a rigged human need Blender; three.js stays for fast layout and GPU machines |
| Geometry | flat-shaded parts with ID colours (teardown), studs and bevels (brick-toy) | real dimensions in metres, every edge bevelled, joinery modelled, swept profiles, CC0 scanned props (Poly Haven) | "no primitive-looking geometry" |
| Materials | MeshPhysical glass/plastic (glass-product), matte plastic (brick-toy) | PBR from CC0 scanned sets (ambientCG, Poly Haven), world-space texel density, roughness floor 0.2, multipliers carried to three.js as glTF extras | "PBR, not excessively glossy" |
| Light | HDRI + studio key/rim (glass-product), sun + soft shadows (tilt-shift) | HDRI for sky/reflections, motivated fixtures as the light, key/fill/rim at one Kelvin, white balance per set-up in the grade | "cinematic, not artificial lighting" |
| Lens | tilt-shift blur (tilt-shift), DOF from `post.js` | physical lens: focal length, f-stop and focus distance on a 36 mm sensor, identical thin-lens CoC in three.js; 180° motion blur in both engines | "realistic focal lengths, physical DOF, controlled motion blur" |
| Camera | orbit/ease (all) | Catmull-Rom splines for position, target and focus, smootherstep blended toward linear, 1–2 cm fluid-head drift | "continuous, plausible camera moves" |
| Native moves | explode along axes (teardown), section/projection on a white model (white-model), map fly-in (map-explainer) | physical explode in assembly order, shader section planes with poché through the real building, macro find, establishing approach, corridor track, person for scale | the six shot types of the brief |
| Atmosphere | — | mist pass outdoors only; no particles | "volumetrics only where justified" |
| Colour & grade | per-style palettes | neutral world + one functional accent; one ffmpeg grade for all engines (WB, split tone, soft contrast, sat 0.9, vignette, grain) | "restrained grading", engines must match |
| Type | labels and callouts in 3D (teardown, map-explainer) | none in the world; captions only as a 2D layer with narration | "no floating text" |
| Cast | minifigs (brick-toy), crowds (tilt-shift) | MPFB 2 (MakeHuman, CC0) human with IK walk: planted feet, pelvis bob, arm swing | "a human for scale and movement" |
| Sound | per-style | room tones per space, sync effects from the animation numbers, sparse drone | documentary bed under narration |
