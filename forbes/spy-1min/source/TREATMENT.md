# ENSH*TTIFICATION: The Enshittification of Forbes · first minute in 60s Spy Title Sequence

Cold open + lines a01–a09, 0:57, 1920×1080, 24 fps. Lemo-Opuscar style **60s Spy Title Sequence** (cut paper, four inks, credits as the sets, brass stabs as the cuts). The narration is the approved Kokoro bf_emma track, unchanged (same file as the stick-figure restyle, `forbes/stick-1min/stems/narration.wav`); every cut is timed to it (`source/cues.json`).

## Structure (chosen) and alternatives

1. **The chase for four million customers (chosen).** The object everyone pursues is the claimed customer base. It is shown as teal-scarfed paper customers from the first frame to the last, and the minute ends when it is cut away along the film's one 30° diagonal. Each line of narration is one location, built from one credit line.
2. A single long lateral track along one giant credit page (the 2021 deal as a street): elegant, but cuts every 6–8 s, too slow for the retention brief.
3. A countdown from 4,250,000 to 300,000, a number per location: strong, but it gives away the reveal in the first ten seconds and leaves a01–a07 without a picture.

## Inks and cast

- Ink `#17181c`, cream `#ede4cf`, hot red `#cf3a26` (misstated figures, danger, the founder's scarf), teal `#1f8a8a` (customers: the object of the chase). One dominant ground per shot; darker paper only for depth.
- The bank: a fedora silhouette with a briefcase. Students: mortarboards, teal scarves, a form in hand. The founder: a stylised bob silhouette with one red scarf, labelled by name; no likeness.
- Brands in the film's own type (League Gothic, League Spartan), no logos.

## Shot list

| # | Time | Picture | Move / cut |
|---|---|---|---|
| 1 | 0–3.8 | one student in a spotlight → 4,250,000 slaps down in cream; claimed customers march beneath it | locked, then hard cut on the first stab |
| 2 | 3.8–7.2 | in reality: 14 slots, 13 customers lifted out; 4,250,000 struck through, about 300,000 in teal; "1 in 14" | shatter along the diagonal |
| 3–4 | 7.2–10.6 | 4,250,000+ rows (illustrative ledger); the customer icons drop out of every row; stop-time freeze in silence | vertical pan down the list |
| 5 | 10.6–12.5 | SEPTEMBER 2021 is the street; the bank walks it | wide on the full line |
| 6 | 12.5–16.7 | AMERICA'S LARGEST BANK as the colonnade under a JPMORGAN CHASE pediment; $175,000,000 slides in as the steps | wide, then truck in |
| 7 | 16.7–20.6 | students walk under the credit A COMPANY FOR COLLEGE STUDENTS · FINANCIAL AID | lateral track |
| 8 | 20.6–22.0 | FRANK lands letter by letter | hard cut |
| 9 | 22.0–26.5 | push into the A; the founder in front of a giant circle, at a podium for "a compelling personal story" | push into a letter |
| 10 | 26.5–30.2 | diagonal grid of MILLIONS OF PURPORTED CUSTOMERS; blinds flip to ink; the credential appears as a rosette | shatter, grid growth |
| 11 | 30.2–32.3 | FORBES 30 UNDER 30: the founder inside the giant 0 | hard cut (hero moment) |
| 12 | 32.3–35.3 | JPMORGAN CHASE + FRANK slide together; the bank and the founder shake hands | slides stop dead |
| 13 | 35.3–38.1 | a student walks behind the I of PROFESSIONALS and comes out a professional | lateral track |
| 14 | 38.1–42.6 | MORTGAGES / CREDIT CARDS / INVESTMENTS / RETIREMENT, one cut each, intervals shrinking | hard cuts on stabs |
| 15 | 42.6–50.8 | handshake close-up (EARLY); a timeline 2021 → 2061, the customer's coin grows to a sun; "40 years"; tagged LIFETIME VALUE · ILLUSTRATIVE | lateral track |
| 16–17 | 50.8–56.9 | 4,250,000 CUSTOMERS over a crowd; a red cut line; on "about four million of them" every strip but a small cluster slides off; ABOUT 4,000,000 MISSING / ABOUT 300,000 REAL; final freeze, silence, one bongo | shatter, stop-time |

New picture at least every 3–4 s; the longest single set (the timeline) changes inside every 2 s.

## Accuracy

- Every figure is from `forbes/source/FACTS.md` (SDNY, the bank's lawsuit). Claimed figures are labelled CLAIMED and set in red; real ones teal and labelled ABOUT. The ledger and the lifetime-value chart are tagged ILLUSTRATIVE.
- This minute shows no conviction or allegation beyond the narration; the conviction comes later in Act I.
- Forbes 30 Under 30 appears only as the credential she held: no money, price or transaction near it. No other honoree appears (no Elizabeth Holmes).

## Sound

Original 1960s spy big band in D minor at 132 BPM. Each section restarts on its cut, so every stab lands on a downbeat. Staccato trumpets and trombones in octaves, with crash and concert bass drum (triggered 8 ms early), walking jazz bass, brushes and shaker, a surf-guitar twang through a home-made spring reverb, bongos and maracas for the crowd, vibraphone alone for the founder. Original motif D–F–E–C#–D (dotted). Stop-time at 9.75–10.56 and after 55.42 is true silence. Paper foley: card slaps for every letter, slides, tears for the shatters, blinds. Music ducks about 7 dB under the voice. Mixed to −14 LUFS. CC0 samples only (VSCO 2 CE, VCSL, FreePats, Karoryfer).

No burned-in subtitles (YouTube); captions in `Forbes_Spy_1min.srt`.

## Rebuild

In a Lemo-Opuscar clone: copy `source/` to `films/forbes-spy/` and copy `../stick-1min/stems/narration.wav` to `films/forbes-spy/narration_src.wav`. Run `sh styles/spy-titles/demo/tools/fonts.sh`, copy the fonts into `films/forbes-spy/fonts/`, and add `vendor/opentype.min.js` from the demo. Then:

```
.venv/bin/python films/forbes-spy/mix.py
node core/render/video.mjs films/forbes-spy --fps 24 --workers 6 --out films/forbes-spy/out/video24.mp4
CRF=24 sh styles/spy-titles/demo/tools/mux.sh films/forbes-spy/out/video24.mp4 films/forbes-spy/out/mix.wav Forbes_Spy_1min_1080p.mp4 24 6
```
