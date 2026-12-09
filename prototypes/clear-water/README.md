# Clear Water

FATHOM prototype. The sea is real and lit by day; what Lantern Deep knows is how clear
the water is. Surveyed water is glass to the seabed. Water our models only guess at is a
soft, wavering picture that firms up as the model gets more accurate. Water nobody has
measured is a deep, opaque blue. Full thinking is in `design.md`.

*Prototype · simulated data.* Every number on screen comes from the shared sim
(`sim/fathom-sim.js`). This folder decides where things go and how they look.

## Run

From the repository root:

```
python3 -m http.server -d prototypes/clear-water
```

Then open <http://localhost:8000/>. No build step and no network: three.js and the font
are vendored. It needs WebGL2. It runs at any window size; 1920×1080 is the reference.

## Controls

Everything can be done with the mouse alone, and everything can be done with the
keyboard alone.

| Do | Mouse | Keyboard |
|---|---|---|
| See a future (preview) | Hover the thing that would act: **R/V Petrel** (option A), the **compute hall** (B), **Tidewright's boat** in Halde Strait (C), the **empty lot** next to the hall (buy the cluster) | **Tab** cycles A, B, C and the cluster (whatever is still open) |
| Pick a future up, so it stays while you look around | Click it (click again or click empty water to put it down) | Tab: the shown option is held |
| Commit | Press and hold the same thing until the ring closes (about 1 s) | Hold **Enter** while something is held |
| Take it back | | **Z** or **Backspace** (sim `undo`) |
| Let the month run (flood tide) | Press and hold the **lighthouse** at the end of the mole | Hold **Space** |
| Read the month that landed (ebb) | The results are written where they happened; the camera does not move | |
| Go to a place | Click a name in the line at bottom left, or double-click a thing | **1** Harbour, **2** Compute hall, **3** Fleet, **4** Vesper Banks, **5** Clients, **6** Abyssal's sea, **7** Ember Ridge, **8** Fairway |
| See the sea as a rival does | Click a rival hull (again to return) | |
| Read one kind of knowledge | | **L** cycles: all, bathymetry, currents, seabed, biology, acoustics, weather |
| Zoom | Wheel | |
| Put everything down | | **Esc** |

Hovering anything gives its words next to it: what it is, the sim numbers that matter,
and why it can or cannot be used (Kittiwake in drydock, Ember Ridge closed to our tier,
the cluster's price against cash in hand).

## Shots

All are deterministic: `index.html?shot=<name>` builds the state, sets the camera and
freezes the frame. Rendered with `node tools/shot.mjs --root prototypes/clear-water
--path "/index.html?shot=<name>" --w 1920 --h 1080 --wait 4000` into `shots/<name>.png`.
Each state is also reachable live with the controls above.

| Shot | What it shows | Live route |
|---|---|---|
| `overview` | Month 14, slack water, from the harbour to the horizon | open the page |
| `preview-A` | Hover Petrel: Vesper drawn clear in yellow pencil, her course out, Halde's staff sinking under 80%, the runway fairway lengthening | hover Petrel |
| `preview-B` | Hover the hall: the Banks guess goes vivid and confident, the containers of rented GPUs on the quay, the fairway shortens to 6.5 | hover the hall |
| `preview-C` | Hover Tidewright's boat: the Banks drawn clear in coral (their data), our Halde knowledge given away, their share | hover Tidewright |
| `committed-A` | A committed: Petrel waits on her solid course for the month to run | hold Petrel |
| `resolving` | Mid flood: the clearing front moves across Vesper, hulls under way | hold Space after committing |
| `resolved` | Month 15 ebb: Abyssal probing Halde, Kittiwake out of drydock, each written in place | let the flood finish |
| `resolved-17` | Month 17: Vesper won at 84% against Abyssal's 83%, tier 3, Ember Ridge opens | two more months, key 5 |
| `system-fleet` | Fleet station | key 3 |
| `system-models` | The Banks close up: model staff, Bedrock's guess in the water | key 4 |
| `system-compute` | The hall, rack lamps (training yellow, serving blue), the cluster lot hovered | key 2, hover the lot |
| `system-contracts` | Client hulls and tide staffs across the basin | key 5 |
| `system-rivals` | Seeing the sea as Abyssal does (their lens) | key 6 or click an Abyssal hull |
| `system-progression` | Ember Ridge: the boom of red floats, closed to a tier 2 company | key 7, hover the boom |
| `system-money` | The runway fairway: one buoy per month of runway | key 8, hover the last buoy |
| `states` | Hover (hall), held (Petrel), locked (Ember Ridge), unavailable (Kittiwake), in one frame | hover and click as listed |
| `late` | Month 27 demonstration: 8 waters, 10 hulls, 3 open matters (**simulated demonstration state**, see below) | shot only |
| `turn1` | Month 1 demonstration: almost nothing known (**simulated demonstration state**) | shot only |
| `notext` | `?shot=preview-A&notext=1`: the preview with every word removed | add `&notext=1` to any URL |
| `overview-1366` | The overview at 1366×768 | resize the window |

Other URL switches: `&notext=1` hides every word; `&cam=x,y,z,lx,ly,lz` sets the camera;
`?perf=1` records raw frame times into `window.__ft`.

## Where the numbers come from

`sim/fathom-sim.js` is a byte copy of `prototypes/shared/fathom-sim.js`
(sha256 `9283b19c26c73c4aca3410d24736bf143e4fa506b7300b09b3f0f4084e6c9125`, unmodified).

- **Live state.** `main.js` holds one `createGame()` (seed 1402). `view.js` reads
  `game.state` plus `runway`, `netFlow`, `costsPerTurn`, `revenuePerTurn`, `gpuUnits`,
  `inferenceNeed`, `modelAccuracy`, `regionKnowledge`, `contractReadiness` into a plain
  view object. Every number on a label, staff, buoy, hull or in the masthead is read from
  that object, formatted only (rounded to whole percent or 0.01M).
- **Previews.** Hovering an option calls `game.preview(actions, n)` for n = 0, 1, 3 and 4.
  Month 17's knowledge (`p3.final`) is what the pencil draws; the 4-month `frames`,
  `low` and `high` give the staff heights, runway and the words of the caption, and the
  sim's own contract events give sentences such as "Month 18: Halde Strait Shipping
  Advisory went to Abyssal Analytics". Nothing in a preview is computed outside the sim.
- **Commit, undo, month.** `game.choose('A'|'B'|'C')`, `game.do({type:'buyCluster'})`,
  `game.undo()`, `game.endTurn()`. The events `endTurn` returns are what the ebb writes on
  the world, using the sim's text.
- **Clarity.** `knowledge.js` turns each region's sim coverage per domain and each
  model's accuracy (`modelAccuracy`) into textures the water shader reads. The *amount* of
  clear water in a region is the sim's coverage; the *shape* is presentation (below).

### Presentation-only (invented here, not in the sim)

- The whole geography: coastline, islands, depths, region shapes and positions, the
  harbour, Ember Ridge's volcanoes (`basin.js`). Visual depth is compressed.
- Where inside a region the surveyed fraction lies: swaths filled lawnmower style,
  outward from a start point, at a per-region angle (`knowledge.js`).
- The "model reach" halo: how far a model's guess extends around measured water, and its
  sharpness, derived from `modelAccuracy` and the model's training state.
- The guessed seabed: wrong offset, waver and veil scale with `1 − accuracy`; "vivid"
  (option B's trap) is derived from training progress. The sim gives the numbers; the
  look of a wrong-but-confident guess is ours.
- Rival knowledge maps for the rival lens: the sim models a few rival facts (holds,
  readiness, accuracy, market share); the rest of their sea is an estimate from market
  share (`rivalCoverage()`). Abyssal's staff float is their readiness × projected accuracy.
- Positions and courses of every hull, wakes, containers, turbines, staffs, buoys; the
  fairway's one-buoy-per-month spacing; which world object an event is written at.
- Petrel's course line in preview A and the coral data lines in C.
- Flood timing (4.2 s per month), cloud race, the clearing front.
- `late` and `turn1`: **modified clones of real sim state, edited in `js/scenarios.js`**
  (extra regions Gannet Deep, Skerry Sound, Morrow Sill, extra hulls and matters). They
  exist only to test how the world reads with more and with less. They are marked
  "simulated demonstration state" on screen in addition to the usual note.

## Frame time (measured, honestly)

This environment has no GPU. Measured with Playwright + headless Chromium on SwiftShader
(software Vulkan, renderer string "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device
(Subzero)))"), raw `requestAnimationFrame` intervals, overview, idle camera, after warm-up:

| Size | Frames | Median | p90 | Mean |
|---|---|---|---|---|
| 1920×1080 | 19 | 1100 ms | 1217 ms | 1125 ms |
| 1366×768 | 28 | 667 ms | 717 ms | 670 ms |

That is about 1 frame per second on a CPU rasteriser, which tells you little about a real
GPU. I have not measured it on a GPU and do not claim a figure. The cost is dominated by
the water fragment shader (4-step refracted height march, procedural seabed, caustics,
three knowledge textures, 11 waves) over most of the screen, plus PCF soft shadows. If
it is slow on real hardware the first knobs are: march steps, caustic octaves, shadow map
size, and rendering the water at reduced resolution.

## Known gaps

- Only the scenario's decision (A, B, C) and the cluster purchase are playable as
  commitments. The sim's other actions (assign, recall, allocate, lease, bid, withdraw,
  partner, focus) are shown in the world but not yet reachable as gestures; how they would
  be is proposed in `design.md`.
- The guess-versus-truth difference on the Banks is real in the shader but subtle on
  bright sand from the harbour view; it reads best at station 4.
- Harbour buildings are simple boxes; trees are instanced blobs. Hulls are procedural
  and better, but small at the harbour distance.
- Sound is designed (`design.md`) but not implemented.
- The camera flies between fixed stations and can zoom, but cannot be dragged freely.
- Labels de-overlap greedily by priority; with many matters in one view (the `late` shot)
  lower-priority words drop out instead of re-flowing.
- On a cold load the page compiles its shaders before the first frame; under software
  rendering that takes several seconds.

## Files

- `index.html`, `css/style.css`, `js/*.js` (`main` controller, `world` renderer and sky,
  `shaders` water/land/seabed GLSL, `stage` world objects, `props` procedural models,
  `knowledge` clarity maps, `view` sim-to-view adapter, `labels` words on the world,
  `basin` geography, `scenarios` demonstration states, `noise`).
- `vendor/`: three.js r171 (`three.module.min.js`, `three.core.min.js`, MIT licence).
- `fonts/`: Alegreya Sans latin woff2 (300, 400, 400 italic, 500, 700, 800) from
  `@fontsource/alegreya-sans` 5.1.0, SIL Open Font License, own `@font-face`.
- `sim/fathom-sim.js`: unmodified copy of the shared sim.
- `shots/`: the rendered shots listed above.
