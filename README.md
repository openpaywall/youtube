# openpaywall / youtube

Films made with Lemo-Opuscar, drawn entirely in code.

| Film | File | Notes |
|---|---|---|
| **Bark Rothko: Modern Art's Second Movement** (Instagram Reel, 1:17, 1080×1920, 24 fps) | [`bark-rothko/BarkRothko_Reel_1080x1920.mp4`](bark-rothko/BarkRothko_Reel_1080x1920.mp4) | captions `.srt`, separate narration / music / effects stems, full source |
| **ENSH\*TTIFICATION: The Enshittification of Forbes**, Act I of IX (3:46, 1920×1080, 24 fps) | [`forbes/act1/Forbes_Act1_1080p.mp4`](forbes/act1/Forbes_Act1_1080p.mp4) | for approval; stems; `forbes/source/FACTS.md` lists every source |
| **ENSH\*TTIFICATION: The Enshittification of Forbes**, first minute in Stick-figure Explainer (0:57, 1920×1080, 60 fps) | [`forbes/stick-1min/Forbes_Stick_1min_1080p60.mp4`](forbes/stick-1min/Forbes_Stick_1min_1080p60.mp4) | restyle test; stems and source |
| **ENSH\*TTIFICATION: Netflix Keeps Making the Same Show** (14:01, 1920×1080, 30 fps) | [`netflix-same-show/NetflixKeepsMakingTheSameShow_1080p30.mp4`](netflix-same-show/NetflixKeepsMakingTheSameShow_1080p30.mp4) (479 MB, Git LFS) | −14.6 LUFS, no burned subtitles; `.srt`, YouTube description with chapters, credits, treatment, poster in `netflix-same-show/` |
| **The Death of the Price Tag: How Stores Learned to Charge You More** — v2, recut for retention (10:03, 1920×1080, 30 fps) | [`price-tag/Price_Tag_v2_1080p30.mp4`](price-tag/Price_Tag_v2_1080p30.mp4) (205 MB, Git LFS) | −14 LUFS, no burned subtitles; new hook, story-driven aisle visuals; v2 stems in `price-tag/stems/v2`, source in `price-tag/source/v2` |
| **ENSH\*TTIFICATION: The Death of the Price Tag** — v1 (17:35, 1920×1080, 30 fps) | [`price-tag/Price_Tag_1080p30.mp4`](price-tag/Price_Tag_1080p30.mp4) (364 MB, Git LFS) | −14 LUFS, no burned subtitles; stems (FLAC), treatment, credits and full source in `price-tag/` |
| **Vault** — Cinematic 3D Documentary style test (0:30, 1920×1080, 24 fps) | [`vault-test/`](vault-test/) | Blender + three.js hybrid; editable `.blend`, source, style, asset licences, benchmark; film added when the 1080p render finishes |

To download a video: open its file on GitHub and press the download (⤓) button, or use **Code → Download ZIP** for everything.

## Rebuilding

Each `source/` folder rebuilds its film inside a [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) clone: copy it to `films/<name>/` there and run its `build.sh` (Bark Rothko) or the commands in its TREATMENT. Credits and licences are in each `CREDITS` file.

## Forbes · first minute, 60s spy-titles style

- `forbes/spy-1min/Forbes_Spy_1min_1080p24.mp4`: 0:57, 1920×1080, 24 fps, −14 LUFS, no burned subtitles
- `forbes/spy-1min/stems/`: narration, music, sfx (FLAC)
- `forbes/spy-1min/source/`: page code, mix script, treatment
