# openpaywall / youtube

Films made with Lemo-Opuscar, drawn entirely in code.

| Film | File | Notes |
|---|---|---|
| **Bark Rothko: Modern Art's Second Movement** (Instagram Reel, 1:17, 1080×1920, 24 fps) | [`bark-rothko/BarkRothko_Reel_1080x1920.mp4`](bark-rothko/BarkRothko_Reel_1080x1920.mp4) | captions `.srt`, separate narration / music / effects stems, full source |
| **ENSH\*TTIFICATION: The Enshittification of Forbes**, Act I of IX (3:46, 1920×1080, 24 fps) | [`forbes/act1/Forbes_Act1_1080p.mp4`](forbes/act1/Forbes_Act1_1080p.mp4) | for approval; stems; `forbes/source/FACTS.md` lists every source |
| **ENSH\*TTIFICATION: The Enshittification of Forbes**, first minute in Stick-figure Explainer (0:57, 1920×1080, 60 fps) | [`forbes/stick-1min/Forbes_Stick_1min_1080p60.mp4`](forbes/stick-1min/Forbes_Stick_1min_1080p60.mp4) | restyle test; stems and source |
| **ENSH\*TTIFICATION: The Enshittification of Forbes**, first minute in 60s Spy Title Sequence (0:57, 1920×1080, 24 fps) | [`forbes/spy-1min/Forbes_Spy_1min_1080p.mp4`](forbes/spy-1min/Forbes_Spy_1min_1080p.mp4) | for review; captions `.srt`, stems, source and treatment |

To download a video: open its file on GitHub and press the download (⤓) button, or use **Code → Download ZIP** for everything.

## Rebuilding

Each `source/` folder rebuilds its film inside a [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) clone: copy it to `films/<name>/` there and run its `build.sh` (Bark Rothko) or the commands in its TREATMENT. Credits and licences are in each `CREDITS` file.
