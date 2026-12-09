# FATHOM · The Model Room

Lantern Deep's product is its model of the ocean, so the game is played on a large plaster relief of
the basin standing in the company's model hall. Every survey re-carves it. Measured ground is cut crisp
and inlaid with the stone of its seabed class; modelled ground is roughed out with tool-path ridges whose
spacing follows the compute behind the model; unknown ground is raw cast stock with the old chart's
contours scribed faintly into it. The hall around the table is the company: the compute racks on the back
wall, the rivals' enamel tokens on a bench, the clients' commissioned scale models and the season rail
along the near edge, the model projectors overhead, the gantry mill that re-cuts the relief when the
month passes, and the sun through the west windows that tells the time.

Prototype. All numbers are simulated. Marked "prototype · simulated data" on every screen.

## Run

From the repository root:

```
python3 -m http.server -d prototypes/model-room
```

then open `http://localhost:8000/`. No build step. Everything (three.js r187, the Mona Sans woff2) is
vendored under `vendor/`; nothing is fetched from the network.

## Controls

| Input | What it does |
| --- | --- |
| Hover a proposal (glass Petrel on the Banks, glass racks in the empty bays, the green core tray) or the Petrel herself | The consequence is projected onto the relief as light, and the gauges, rail and rival tokens show the sim's look-ahead |
| Click a proposal | Pick it up (hold it). Click it again, or set the Petrel down on Vesper Banks, to commit (`game.choose`) |
| Drag the Petrel (real or glass) onto Vesper Banks | Commit A in one gesture |
| Click elsewhere while holding | Put it back |
| Click a rack, a client's model or gauge, the rivals' bench or a rival token, a vessel, the projectors or gantry, the rail, the nameplate, the lid | Walk to that system's place in the hall (compute, contracts, rivals, fleet, models, money, progression) |
| Tab | Cycle the three proposals |
| Enter | Hold the previewed proposal; Enter again commits it |
| Backspace / Esc | Take a committed choice back (`game.undo`); Esc also puts down what you hold and returns to the overview |
| Space (hold), or press and hold the carriage on the rail | Let the month pass (`game.endTurn`): sun sweeps, gantry re-cuts where data landed, tokens move, rivals' pieces are moved by a hand whose shadow crosses the table |
| H or 1 | Stand back at the table (overview) |
| F | Lean over the fleet |
| G | Walk to the compute racks |
| C | Crouch at the clients' models and gauges along the near edge |
| R | Turn to the rivals' bench |
| M | Look up at the model projectors |
| K | Follow the season rail and the carriage (money, runway) |
| P | The progression: the frosted lid over locked ground and the company nameplate |
| D | Bend over a region (Vesper Banks by default); click any region on the relief to bend over it |
| Arrows / WASD, right-drag | Walk around the table (orbit), lean in and out |
| Mouse wheel | Lean in / out |

Debug query parameters (not needed to play): `cam=x,y,z&at=x,y,z&fov=n&cv=view` sets a camera;
`tm=agx` switches tone mapping; `dpr=n`; `perf=1` logs measured frame time.

## Shots

Every shot is a real code path: `index.html?shot=<name>` boots the real sim and UI and drives the same
functions the mouse and keyboard call (hover, hold, `commit`, `beginResolve`, `passMonth`, `setView`).
Captured with `tools/shot.mjs` at 1920×1080 (overview-1366 at 1366×768) under headless Chromium with
SwiftShader.

| File | URL | State |
| --- | --- | --- |
| `shots/overview.png` | `?shot=overview` | Turn 14, the Vesper decision on the table, three proposals laid out |
| `shots/preview-A.png` | `?shot=preview-A` | Petrel picked up; her new survey lines lit cobalt on the Banks, the route, Abyssal moving into Halde |
| `shots/preview-B.png` | `?shot=preview-B` | Leased racks lit; a finer tool path hatched over the same wrong shape |
| `shots/preview-C.png` | `?shot=preview-C` | Tidewright's cores laid on the Banks in their green; Halde currents shared, lit green |
| `shots/committed-A.png` | `?shot=committed-A` | A committed, the look-ahead stays projected, hint to let the month pass |
| `shots/resolving.png` | `?shot=resolving` (`&t=0..1`) | Mid-month: gantry re-cutting the Banks, Petrel in transit, sun moving, notes laid where things happened |
| `shots/resolved.png` | `?shot=resolved` | Month 15 after A |
| `shots/resolved-17.png` | `?shot=resolved-17` | Choose A, advance to month 17: siting won, turbines set on the Banks, tier 3, lid lifted off Ember Ridge |
| `shots/system-fleet.png` | `?shot=system-fleet` | Fleet from above, every vessel's task |
| `shots/system-models.png` | `?shot=system-models` | The projectors: one per model, throwing light on the water it is about |
| `shots/system-compute.png` | `?shot=system-compute` | The rack wall: owned, leased, empty bays; training cobalt, serving warm, idle dark |
| `shots/system-contracts.png` | `?shot=system-contracts` | Clients' models, deadline gauges, active contracts |
| `shots/system-rivals.png` | `?shot=system-rivals` | The rivals' bench: enamel plates and share stacks, last move |
| `shots/system-money.png` | `?shot=system-money` | The season rail: carriage = cash, rod = runway, costs per month |
| `shots/system-progression.png` | `?shot=system-progression` | The lid over Ember Ridge and what lifts it |
| `shots/system-data.png` | `?shot=system-data` | Bent over Vesper Banks: coverage by domain |
| `shots/states.png` | `?shot=states` | Hover (tray lifted), selected (Petrel held), locked (Ember lid), unavailable (Kittiwake in maintenance) |
| `shots/late.png` | `?shot=late` | Month 28, eight regions, more than eight vessels, three open matters (fabricated, see below) |
| `shots/notext.png` | `?shot=preview-A&notext=1` | Preview A with all text hidden, including the engraved region names in the relief shader |
| `shots/overview-1366.png` | `?shot=overview` at 1366×768 | Same state on a small screen |
| `shots/turn1.png` | `?shot=turn1` | Month 1, mostly raw stock (fabricated, see below) |

## Simulated data and where numbers come from

`sim/fathom-sim.js` is a byte-for-byte copy of `prototypes/shared/fathom-sim.js`
(sha256 `9283b19c26c73c4aca3410d24736bf143e4fa506b7300b09b3f0f4084e6c9125`, checked with `cmp` and
`sha256sum`). It is imported unmodified. Every game number on screen comes from it: `game.state`, the
helpers it exports (`runway`, `costsPerTurn`, `modelAccuracy`, `regionKnowledge`, `gpuUnits`, ...),
`game.decision` (option actions: e.g. the lease size and price shown on option B), and `game.preview`
(expected, low and high frames and events) for every look-ahead: Bedrock at the deadline with its band,
the verdict "wins in every case / wins if Abyssal stays low / wins only with luck" (from the three event
lists), cash and minimum runway at the end of the look-ahead, Vesper seabed coverage before and after,
Tidewatch in Halde at the renewal, rival moves, the tier promotion month. Commit, undo and the month
passing call `game.choose`, `game.undo`, `game.endTurn`; resolution notes are the sim's own event text.
Deadlines and thresholds (month 17, month 18, 80%) are read from the contract records, not typed in.
Abyssal's counter-offer for the Halde renewal is only reported inside the sim's event text
("their 82% offer"), so `src/adapter.js` reads it from that text for each case.

### Presentation-only quantities (derived in `src/adapter.js` / `src/main.js`, not game state)

- Tool-path spacing on modelled ground: `0.56 / units` metres of table (clamped 4–30 mm), where units is
  the compute training Bedrock this turn (focus share 0.85 if Bedrock is focused). Option B's finer hatch
  uses the same mapping on the sim's preview of B.
- The sun: elevation, azimuth and colour per month (the 36-month season drawn as one day, 06:30 to 18:30).
- Where survey lines are cut: each region's bathymetry/seabed coverage becomes a fraction of a fixed
  sequence of lines in that region; the order and positions of lines are presentation.
- Positions of tokens, rivals' pieces, clients' models on the margin, turbine sites, the cable route, the
  Petrel's route, region label anchors and the seamount survey patches in the late state.
- Rack glow: each 8-unit sled shows training/serving/idle from `gpu.training` / `gpu.inference` /
  remaining units, filled in order; crown vent warmth = share of busy units.
- Projector beam targets per model; flow lines for Tidewatch drawn from an analytic current field,
  thinned by each region's currents coverage and brightened by Tidewatch accuracy.
- Gauge scale on the deadline staffs (70% to 90% of height).
- Camera views and the order labels win space.

### Fabricated states (marked on screen)

`?shot=late` and `?shot=turn1` build a game with `createGame()` and then modify a copy of its state in
`src/scenarios.js` (month 28 / month 1). The mark at the bottom right says so on those screens:
"prototype · simulated data · month 28 state built from a modified copy of the sim state". Their numbers
are not the result of playing; they are there to show how the room carries a large company and an empty one.

## Frame time (measured, honest)

Measured with `?perf=1` (rAF-to-rAF time, 40 frames, forced continuous rendering) in headless Chromium
with SwiftShader (software GL, no GPU) at 1920×1080:

| View | median | p90 |
| --- | --- | --- |
| overview | 1683 ms | 1883 ms |
| preview-A | 1767 ms | 2033 ms |
| system-fleet | 2067 ms | 2400 ms |

That is under 1 fps in software rendering: the relief is a 512×320-segment mesh with a long fragment
shader, the sun casts a 4096² soft shadow map, and SwiftShader runs it all on the CPU. I could not
measure on a GPU here. The app renders on demand (only when the camera, a hover or an animation changes
something), so an idle room costs nothing, but the month-passing animation needs a real GPU to be smooth.
Obvious levers if it is slow on a laptop GPU: 2048² shadow map, `dpr=1`, half-resolution relief normals.

## Known gaps

- Performance on real hardware is unmeasured (see above).
- No sound; motion and sound intent are in `design.md`.
- Labels are DOM text over the canvas with a soft halo; over the darkest land they are less comfortable
  than over plaster. Notes during resolution are long sentences (the sim's event text) and can crowd.
- The gantry re-cut and token moves are staged on a fixed timeline; there is no skip or speed control.
- Turbines on the Banks after the siting is won are small and white on white; they read only up close.
- Only the Vesper decision has authored proposals (the sim has only that decision). Months without a
  decision are just "let the month pass".
- Region focus (D / click) frames a region but does not yet offer survey orders (no mechanic in the sim).
- The fabricated late state places the two extra seamount regions inside the existing basin relief.

## Files

- `index.html`, `style.css` — page, import map, @font-face (Mona Sans, latin woff2 only), label styles
- `src/main.js` — the room, interaction, staging of preview and resolution, shot set-ups
- `src/adapter.js` — reads the sim, derives presentation-only quantities
- `src/terrain.js`, `src/carving.js` — basin heights, survey lines, the carved surface for each state
- `src/relief.js` — the relief material (inlay, tool paths, raw stock, scribed prior, projection, names)
- `src/projection.js` — projected light layers, Tidewatch flow, engraved names
- `src/hall.js` — the hall, racks, gantry; `src/pieces.js` — vessels, AUVs, gliders, clients' models, lid, tray, gauges
- `src/labels.js` — label placement with priority and collision; `src/scenarios.js` — fabricated late and month-1 states
- `vendor/three` — three.js r187 (MIT, `LICENSE`); `vendor/fonts` — Mona Sans (SIL OFL 1.1, `LICENSE-mona-sans.txt`), from `@fontsource-variable/mona-sans` 5.3.1
