# Soundings — playable prototype

Progress is descent; knowledge is measurement drawn in the water. One continuous place:
a cross-section of the basin cut along the lantern's beam, with the season's moons in the
sky above it. Orders are given on the objects that carry them; the month passes when you
hold the moon.

## Run

    python3 -m http.server -d prototypes/soundings 8000
    # open http://localhost:8000/

Static files only: `index.html`, ES modules in `src/`, the sim in `sim/`, fonts in `fonts/`.
No build step, no network at runtime, no external images. Everything on screen is drawn
in code (Canvas 2D) or set as text in the label layer.

## Controls

Section (the default view)

| Do this | It does |
| --- | --- |
| Drag Petrel's bow onto Vesper Banks, release | pencils the survey order, then inks it on release (preset A) |
| Drag the round grip that appears on the moon arc | changes how many moons Petrel stays (custom stay, 1 to 4) |
| Click the two closed bays beside Lantern Hall | pencils the lease; click again to ink (preset B) |
| Click Tidewright's green workboat | pencils the trade; click again to ink (preset C) |
| Hover a preset caption | pencils that preset; click it to ink; click an inked caption to withdraw |
| Click the pegged-out rock beside the Hall | pencils digging a new 64-unit bay (buyCluster); click again to ink |
| Click the dashed cable over Corran Trench | pencils a bid for the cable route; click again to ink |
| Hover anything | a caption says what acting on it would do, read from the sim |
| Press and hold the moon (or hold Space) about one second | the month passes as a time-lapse |
| Wheel up / down | zoom in / out; wheel out at full view pulls back to the plan |
| 1, 2, 3 | pencil preset A, B, C |
| Enter | ink the pencilled order |
| Backspace or z | withdraw this month's order (sim undo) |
| [ and ] | shorten / lengthen Petrel's stay |
| q and e | swing the cut a little either way |
| Tab or p | pull back to the plan / push back in |
| h, g, m, d, w | home view, compute (the Hall), models, data (cut through the Banks), money |
| f, c, r | plan with the fleet, contracts or rivals lens |
| Esc | clear pencil, zoom out, leave a lens |

Plan (pulled back)

| Do this | It does |
| --- | --- |
| Drag anywhere on the water | swings the cut (the lantern's beam) toward the pointer |
| Click a region | swings the cut through that region |
| Wheel up, double-click, Enter or Esc | the plan turns until the beam lies level and you descend into the new section |

## Shots

Every shot is a URL on the real app: `index.html?shot=<name>`. The setups in `src/shots.js`
call the same functions the pointer and keys call (`setPencil`, `ink`, `passMonth`,
`focusSystem`, `pullBack`); they do not draw anything themselves.

| File | State |
| --- | --- |
| `overview.png` | moon 14, the question open, nothing pencilled |
| `preview-A.png`, `preview-B.png`, `preview-C.png` | each preset pencilled on its object |
| `committed-A.png` | A inked; the moon shows the ready ring |
| `resolving.png` | the month 14→15 frozen at 64%: hulls under way, grab samplers falling, race re-forming |
| `resolved.png` | moon 15 after A, events pinned to the objects they happened to |
| `resolved-17.png` | A, then three months held: the bid won 84% to 83%, turbines solid, tier 3, Ember open |
| `system-fleet.png` | plan, fleet lens, A inked (Petrel's route drawn) |
| `system-contracts.png` | plan, contracts lens |
| `system-rivals.png` | plan, rivals lens (Abyssal's multibeam fans, Meridian's lead-line crosses) |
| `system-models.png` | section zoomed on the models' waters |
| `system-compute.png` | section zoomed on Lantern Hall with the lease pencilled |
| `system-data.png` | cut swung through Vesper Banks, every data domain named at its mark |
| `system-money.png` | money lens: revenue and costs drawn from their sources to the lantern |
| `states.png` | selected (C pencilled), hover + unavailable (Kittiwake in refit), locked (Ember) |
| `swing.png` | plan with the cut swung to 0.42 rad, across the Hook |
| `swung.png` | the section along that cut: the Hook rises out of the water, Orme Deep beyond |
| `late.png` | plan of a late-season state (9 regions, 10 hulls, 3 open matters) — fabricated, marked |
| `late-section.png` | the same late state in section, with four dated matters in the sky |
| `notext.png` | `?shot=preview-A&notext=1`: all text hidden |
| `overview-1366.png` | overview at 1366×768 |
| `turn1.png` | an opening month, thinned by hand — fabricated, marked |

## Where the numbers come from

`sim/fathom-sim.js` is a byte-for-byte copy of `prototypes/shared/fathom-sim.js`
(sha256 `9283b19c26c73c4aca3410d24736bf143e4fa506b7300b09b3f0f4084e6c9125`). Every number
on screen is read from it: `game.state`, `game.preview(actions, turns)` (expected, low and
high runs), and the helpers `runway`, `netFlow`, `modelAccuracy`, `regionKnowledge`,
`costsPerTurn`, `revenuePerTurn`, `gpuUnits`. Outcomes (win/lose, the Abyssal bid-day
figure, the Halde renewal) are read from the preview's events, never typed.

### Presentation-only quantities (not in the sim)

These live in `src/adapter.js` and `src/world.js` and only shape the picture:

- **Geography**: the basin heightfield, coastlines, region shapes, the four regions the sim
  does not contain (Gannet Rise, Skerry Flats, Orme Deep, Sable Reach), sounding sites and
  grab sites. Coverage c means the first c×N sites of a region are drawn as measured.
- **Stations**: where a hull sits inside its region (`STATIONS`, `stationFor`, `planPos`).
- **bathySigma**: the depth uncertainty (metres, 1 sd) used for the doubt band and the
  candidate seabeds: `(8 + 0.052·depth)·(1.25 − 0.85·regionKnowledge)`.
- **abyssalLine**: Abyssal's thread between now and the bid: their readiness mapped
  linearly from 0.70 to the sim's own bid-day figure (`theirs` from the preview event).
- **needMargin**: for open matters other than the three scripted ones, the thread is the
  worst margin between what the client needs and what the sim says we have; data-coverage
  margins are scaled by 0.27 so they share the ribbon with accuracy margins.
- **RATED_DEPTH** 3000 m for the AUV's dashed limit line.
- The candidate seabeds in section are exact draws from a Gaussian-process posterior
  conditioned on the drawn soundings (Matheron's rule, random Fourier features, length
  scale 8.5 km); in plan they are an approximation: the shared prior perturbed by smooth
  noise scaled by bathySigma and by one minus our sounding density.

The late and turn-1 shots extend or thin the sim's state in `src/shots.js` and say so in
the corner mark.

## Fonts

Schibsted Grotesk (400, 500, 600, latin) and Newsreader italic (400, latin), from
`@fontsource/schibsted-grotesk@5.3.1` and `@fontsource/newsreader@5.3.1` via `npm pack`;
only the used `.woff2` files and their licences are in `fonts/`, with our own `@font-face`.
No other libraries.

## Frame time (measured)

Headless Chromium (Playwright), SwiftShader (`--use-angle=swiftshader --disable-gpu-rasterization`),
1920×1080, rAF intervals over 4 s after a 2.5 s settle:

| View | median | p95 | max |
| --- | --- | --- | --- |
| overview (section) | 16.7 ms | 16.8 | 16.8 |
| preview-A (pencil + live race) | 16.7 | 16.8 | 16.8 |
| month time-lapse (held from committed-A) | 16.7 | 16.8 | 33.4 |
| plan with the swung cut | 16.7 | 16.7 | 33.4 |
| compute zoom (2.3×) | 33.3 | 33.4 | 50 |

The zoomed Hall view drops to about 30 fps under software rendering. Rebuilding the static
layer (a new pencil, a swung cut, a new month) costs a single long frame; the plan's base
map is rebuilt only when coverage changes.

## Known gaps

- The plan's candidate isobaths are an approximation (see above); the section's are exact.
- Hulls that work regions the current cut does not cross are not drawn in the section;
  pull back to the plan to see them. On a swung cut, the presets whose objects leave the
  cut leave with them (use the home cut, `h`).
- The ribbon draws the three scripted matters with their own rules and any other dated
  matter as a generic worst-margin thread; generic matters do not show rivals' lines.
- At 1366×768 the label layer drops more labels (14 px floor); the race stays readable.
- No sound. The intent is written in `design.md`.
- Touch input is not tuned.
