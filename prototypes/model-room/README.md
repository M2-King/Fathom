# FATHOM · The Model Room

Lantern Deep's product is its model of the ocean, so the game is played on a large relief of the basin
standing in the company's model hall: a plaster sea floor under a sheet of tinted resin poured to sea
level, so depth reads as colour, with honed limestone land. Every survey re-carves the sea floor.
Measured ground is finished flush and inlaid with the stone of its seabed class; modelled ground is
roughed out with tool-path ridges whose spacing follows the compute behind the model; unknown ground is
raw cast stock with the old chart's contours scribed faintly into it. The hall around the table is the
company: low enamel compute cabinets whose frosted tops glow with their load, the rivals' bench with
their name wedges, flagship models and share stacks, the clients' commissioned scale models with their
fees stacked in front of them, the season rail with a carriage carrying our cash as discs, the model
projectors overhead, the bridge mill that re-cuts the relief when the month passes, and the sun through
the west windows that tells the time. What a choice would do is laid out in glass where it would happen.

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
| Hover a proposal (glass Petrel on the Banks, frosted cabinets in the empty bays, Tidewright's core tray) or the Petrel herself; or Tab | Look: the consequence is projected on the relief as light and laid out in glass on the rail, the client margin, the Banks and the bench (see design.md, "Consequences as objects") |
| Click a proposal, or Enter on the one you are looking at | Pick it up: it lifts clear, the other proposals step back. The Petrel then rides her route line under the cursor |
| Press on the Petrel (real or glass) and drag | Carry her along her route; over the Banks the glass Petrel brightens; let go there to commit A (`game.choose`) |
| Click the held piece again, set the Petrel down on the Banks, or Enter | Commit. Pins and the Banks seal turn to enamel; "Committed · Backspace takes it back" stays by the carriage |
| Esc | Put down what you hold; otherwise walk back to the overview. Never takes back a commitment |
| Backspace | Take a commitment back (`game.undo`), with a visible "Taken back" note |
| Hold Space, or press and hold the carriage, 800 ms | Let the month pass (`game.endTurn`). A white sleeve fills round the carriage while you hold. Before deciding, the carriage pushes back and the proposals stir with "choose for Vesper first". Space while holding a piece never commits it |
| Space or click while the month passes | Six times faster; again: finish now |
| H or 1 | Stand back at the table (overview) |
| F / G / C / R / M / K / P | Fleet / compute / clients' models and gauges / rivals' bench / model projectors / the rail (money) / progression (lid and nameplate) |
| E, or click a region | Bend over a region (Vesper Banks by default) |
| A / D, Left / Right, right-drag | Walk round the table |
| W / S, Up / Down, mouse wheel | Lean in / out |
| Click a cabinet, client's model or gauge, the bench, a vessel, the projectors, the rail, the nameplate or the lid | Walk to that system |

Debug query parameters (not needed to play): `cam=x,y,z&at=x,y,z&fov=n&cv=view` sets a camera;
`tm=agx` switches tone mapping; `dpr=n`; `perf=1` logs measured frame time; `notext=1` hides all text.

## Shots

Every shot is a real code path: `index.html?shot=<name>` boots the real sim and UI and drives the same
functions the mouse and keyboard call (`commit`, `beginResolve`, `passMonth`, `setView`; `states` and
`unaffordable` dispatch real keyboard and pointer events to the real handlers). Captured with
`tools/shot.mjs` at 1920×1080 (overview-1366 at 1366×768, capsule at `--scale 0.24`) under headless
Chromium with SwiftShader.

| File | URL | State |
| --- | --- | --- |
| `shots/overview.png` | `?shot=overview` | Month 14: the decision's title over the Banks, the three proposals named where they lie, hint at the rail |
| `shots/preview-A.png` | `?shot=preview-A` | Petrel in hand. Glass carriage at month 18 with 6.91M in discs and a 7.1-month rod; cobalt pin 17, rust pin 18; the Halde shipping model walking off the front edge; glass turbines and a cobalt seal on the Banks; Abyssal's ghost in Halde |
| `shots/preview-B.png` | `?shot=preview-B` | Cabinets lit; a fine hatch over the same coarse ridges on the Banks only; glass carriage 3.75M with a 5.4-month rod; the fee in black glass; Abyssal's hull and a black seal on the Banks |
| `shots/preview-C.png` | `?shot=preview-C` | Tidewright's cores in green on the Banks; the fee with 25% lifted off as green discs ("2.60M less 25% to Tidewright: 1.95M"); amber pin 18; Tidewright's ghost boat |
| `shots/committed-A.png` | `?shot=committed-A` | A committed: pins and Banks seal in enamel, Petrel set on the Banks, "Committed · Backspace takes it back" |
| `shots/resolving.png` | `?shot=resolving` (`&t=0..1`) | Mid-month 14→15: the mill re-cutting, fresh-cut white on newly measured ground, dust, notes where things happened |
| `shots/resolving-17.png` | `?shot=resolving-17` | Mid-month 16→17: the wind client's turbines walking onto the Banks |
| `shots/resolved.png` | `?shot=resolved` | Month 15 after A: the committed pins and glass carriage still on the rail |
| `shots/resolved-17.png` | `?shot=resolved-17` | Month 17: siting won, six turbines with cobalt transition pieces and a cobalt seal on the Banks, lid gone, tier 3 |
| `shots/system-fleet.png` | `?shot=system-fleet` | Fleet from above, every vessel's task |
| `shots/system-models.png` | `?shot=system-models` | The projectors: one per model |
| `shots/system-compute.png` | `?shot=system-compute` | The cabinets: owned, leased, empty bays; load as light |
| `shots/system-contracts.png` | `?shot=system-contracts` | Clients' models, fee stacks, gauges, active contracts |
| `shots/system-rivals.png` | `?shot=system-rivals` | The bench: name wedges, flagship models, share stacks, last move |
| `shots/system-money.png` | `?shot=system-money` | The rail: carriage and its discs, runway rod, costs per month |
| `shots/system-progression.png` | `?shot=system-progression` | The lid over Ember Ridge and what lifts it |
| `shots/system-data.png` | `?shot=system-data` | Bent over Vesper Banks: coverage by domain |
| `shots/states.png` | `?shot=states` | Held (Petrel lifted 7.5 cm, other proposals dimmed), hover (core tray lifted, named), locked (Ember lid, labelled), unavailable (Kittiwake hauled out on the slipway, labelled), insufficient (Corran cable: rust collar and shortfall). Committed is `committed-A.png` |
| `shots/unaffordable.png` | `?shot=unaffordable` | Pointer on the Corran cable client: rust collar, data staff short of its 50% bar, "can't bid yet: needs bathymetry 50% · you know 9% · 19% by month 18 on current plans" |
| `shots/late.png` | `?shot=late` | Month 28, eight regions, many vessels, open matters (fabricated, see below) |
| `shots/turn1.png` | `?shot=turn1` | Month 1, mostly raw stock (fabricated, see below) |
| `shots/overview-1366.png` | `?shot=overview` at 1366×768 | Same state on a small screen |
| `shots/capsule.png` | `?shot=overview`, `--scale 0.24` | The overview at store-capsule size (461×259) |
| `shots/notext.png` | `?shot=preview-A&notext=1` | Preview A with all text hidden |
| `shots/notext-preview-A.png`, `-B`, `-C` | `?shot=preview-X&notext=1` | The three options with no text: they differ on the rail, the client margin, the Banks and the bench |
| `shots/notext-committed-A.png` | `?shot=committed-A&notext=1` | Committed, no text: enamel pins and seal against the glass ones in `notext-preview-A` |
| `shots/notext-resolved-17.png` | `?shot=resolved-17&notext=1` | The win with no text |

## Polish pass

One pass, before the Director's gate. The Director's biggest failure for this room was "the server
room": black cabinets with LED bars, a relief that read as desert, and consequences told in captions.
That came first. Evidence names the shot and what to look for. "Partial" means I could not make it fully
true; the reason is given.

### Director's notes (The Model Room: kill the server room)

| # | Point | Status | Evidence or reason |
| --- | --- | --- | --- |
| D1 | No black cabinets or LED bars; compute in the hall's materials; load as light; about 10% of the frame | partial | `overview.png`: twelve low pale-enamel cabinets with aluminium pulls, load shown as light in frosted tops and a wash on the wall; nothing black, no bars. The cabinet band is the top ~13% of the overview's height across ~75% of its width (about 10% of the area), a little over the target |
| D2 | The relief reads as sea at 460 px: resin at sea level, depth as colour, land a different material | done | `capsule.png` (461×259): teal resin block, pale shelves to deep trench, limestone land; the cut faces show resin in section with pour lines |
| D3 | Consequences physical: ghost carriage and rod per option, Halde client leaving, Tidewright's green share cut, Abyssal taking the Banks, measured ground flush | done | `notext-preview-A/B/C.png`: glass carriage 6.91M / 3.75M / 6.26M in discs with rods 7.1 / 5.4 / 7.1; A's Halde shipping model walks off the front edge greyed; C lifts 3 green discs off the fee; B puts Abyssal's hull and a black seal on the Banks; measured strips are re-cut flush (`src/carving.js`, no trench) |
| D4 | Replace the primitives: rival slabs, box gantry, floating cylinder hand | done | `system-rivals.png`: name wedges, flagship scale models on clear stands, share stacks on a honed bench; `resolving.png`: a bridge mill with tapered frames, cable chain, enamel spindle; the hand is removed (rivals' new pieces rise out of the resin) |
| D5 | Bugs: Esc undo, vanishing Petrel, drag-to-commit, Space committing, label culling, off-by-one tier | done | Played live from plain `index.html` (steps below): drag from Petrel to the Banks commits with the hull riding the route mid-drag; Esc after commit leaves `decided = 'A'`; Backspace takes it back with a note; Space while holding shows a note and does not commit; decision-critical labels are pinned; "Tier 3 at month 17" (`preview-A.png`). The lift now keeps a base height, so a cancelled pick-up can no longer sink her |

### Critic's must-fix list

| # | Item | Status | Evidence or reason |
| --- | --- | --- | --- |
| 1 | Remove the server-room look; compute under about 10% | partial | As D1. No saturated blue or amber bar pattern in `overview.png` or `capsule.png`; the band is slightly over 10% of the frame height |
| 2 | Ocean reads as ocean at capsule size | done | `capsule.png` |
| 3 | Every consequence physical; notext A/B/C differ on rail, clients, bench | done | `notext-preview-A/B/C.png`: rail (carriage height and rod length; pins cobalt/rust/amber), clients (A's Halde model gone to the edge; B's fee in black; C's green discs), bench (glass or faded share discs), Banks (turbines and cobalt seal vs Abyssal and black seal) |
| 4 | B's thesis at play distance; measured strips flush | partial | `preview-B.png`: the fine hatch now covers only the Banks, over the same coarse ridges; `preview-A.png`: new survey lines in solid cobalt. Measured strips are re-cut flush. At overview the A/B difference on the Banks itself is still mostly carried by light, not by the carving |
| 5 | Real payoff: fresh-cut white and dust; cash change reads without text; month-17 turbines walk onto the Banks, 20 px+, contrasting; skip/speed | done | `resolving.png`: white only where this month measured, dust at the spindle; the carriage's disc stack grows and shrinks; `resolving-17.png`: turbines walking from the client's model; `notext-resolved-17.png`: six 12 cm turbines (about 45 px tall) with cobalt transition pieces and a cobalt seal on the Banks, lid gone. Space or click: six times faster, again: done (checked through the key handler: speed 1 → 6 → `t = 1`, month 15 next frame) |
| 6 | Interaction bugs: Petrel vanish, Esc undo, Space commit, D vs WASD, time-driven hold with fill | done | See D5. D is now orbit (region view moved to E). The hold runs on a timer and on event timestamps (a slow frame cannot swallow it) and fills a white sleeve round the carriage |
| 7 | Held distinct from hover; unaffordable or insufficient state; states.png shows all seven | partial | `states.png`: held Petrel 7.5 cm up while the glass cabinets step back, hovered tray lifted and named, locked lid, Kittiwake hauled out on the slipway, Corran insufficient (rust collar, short data staff); `unaffordable.png` hovers it. Committed is in `committed-A.png`, not in the same frame. There is no unaffordable proposal: the sim offers only the one decision, and the cluster is not a proposal (design.md, proposal 0) |
| 8 | Labels never lose decision-critical facts; inside the viewport at 1366; names legible; tier 17; C's 1.95M | done | Labels now nudge before they give way, are clamped inside the viewport, and the race, the look-ahead cash, every open matter and the at-risk renewal are pinned. `overview-1366.png`; `preview-C.png` shows "2.60M less 25% to Tidewright: 1.95M"; Vesper Banks, Halde Strait and Shelf North are etched in Title Case with ink chosen per water depth |
| 9 | Replace primitives; calm the Tidewatch speckle into clean lines | done | As D4. Tidewatch is now anti-aliased canvas streamlines drawn into the relief (`overview.png`, Halde and Shelf) |
| 10 | Remove the literals; fix the Ember lid's shadow smudges | done | No outcome or threshold literals in `src/` (bars, months, payout share, tier rule, install time, decision month are all read; see "Simulated data"). The lid's plate no longer takes the shadow map |

### Interaction review's must-fix list

| # | Item | Status | Evidence or reason |
| --- | --- | --- | --- |
| 1 | Race at the bar readable: staff 120 px+, markers 14 px+, labels never culled | done | `preview-A.png`: the Vesper staff is about 140 px tall, markers about 15 px; "Bedrock 84% at month 17", "Abyssal 81% to 84%" and "bar 80%" (from `needs.min`) are pinned; at 1366 in the B preview too |
| 2 | Commit looks like ink and is correct (C label) | done | `notext-committed-A.png` vs `notext-preview-A.png`: pins and seal turn from glass to enamel, the Petrel slides and settles on the Banks; "Committed: Divert Petrel · … Backspace takes it back" stays by the carriage; after committing C the Banks label reads "measured 38% → 62% · their cores" (coverage before the commit is kept) |
| 3 | Dragging the Petrel carries her; fast drag commits | done | Live: press on Petrel and move: mid-drag frame shows her off her Halde spot, on the route; release over the Banks: `decided = 'A'`. A fast drag commits from the relief under the pointer, not the object under it |
| 4 | Commitment safe: Esc never undoes; Backspace with a note; Space never commits; feedback before deciding | done | Live: Esc after commit leaves it; Backspace shows "Taken back · the three proposals are on the table again"; Space at month 14 undecided shows "Choose for Vesper first · pick up one of the three proposals", the carriage pushes back and the proposals stir; Space while holding shows how to commit |
| 5 | Time and money on the rail; keep the pins | done | Glass carriage at month 18 with discs and a rod for the lowest runway (B 5.4, shorter than today's 8.0); A's rust pin at 18 with "−0.31M a month from then"; `resolved.png` (month 15) still shows the committed pins and glass carriage |
| 6 | Decision-critical labels not culled; nothing clipped; late keeps every open matter | partial | Pinned and clamped (`preview-B` at 1366 shows "3.75M by month 18"). In `late.png` the open matters are pinned and nudged but crowd each other near the rail |
| 7 | Say what needs you in place; Vesper Banks legible; proposal labels persist when leaning; hint at the rail | done | `overview.png`: "Win Vesper Banks before Abyssal does" over the Banks, "Vesper Banks" etched; proposal labels persist in custom (orbited) views; hint at the rail |
| 8 | Payoff physical and skippable | done | As critic 5; the lid lifts late in the month and the tier pin goes in after it (`resolving-17.png` still shows the lid and tier 2) |
| 9 | Unaffordable or insufficient state with a physical cue; no shot-only label | partial | Insufficient is built (Corran); the shot-only "hover: lifted, not yet taken" label is gone and `states.png` is driven by real key and pointer events. No unaffordable proposal exists in the sim |
| 10 | Remove hand-typed rules | done | As critic 10 |

### Played live (plain `index.html`, `tools/shot.mjs --shots`)

1. Press on Petrel at Halde and move: she leaves her spot and rides the route; the A look-ahead stays.
2. Release over the Banks: committed (`decided = 'A'`), "Committed: Divert Petrel".
3. Esc: still committed. Backspace: plan again, decision title back, "Taken back" note.
4. Space, undecided: "Choose for Vesper first". Tab, Enter, Space: still holding, note on how to commit.
5. Enter commits; holding Space lets the month pass. Space during the month: speed 6, again: finished.
6. Under SwiftShader a frame takes about 1.7 s, so wall-clock timings (the 800 ms hold, the 7 s month,
   notes' lifetime) are stretched; holds are measured on event timestamps for that reason.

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
Deadlines, renewal months and bars (`deadline`, `renewsAt`, `needs[].min`) are read from the contract
records; Tidewright's cut of the fee from the option's `partner.payoutShare` (and from
`state.partnerships` once committed); the decision month from the sim's opening state; rival moves and
resolution notes are the sim's own event text. Abyssal's counter-offer for the Halde renewal is only
reported inside the sim's event text ("their 82% offer"), so `src/adapter.js` reads it from that text
for each case.

Two rules live only inside the sim's turn logic and are not exported, so they are read by asking
scratch copies of the sim at boot (`RULES` in `src/main.js`), never typed in: the reputation tier 3
needs (a binary search over `createGame()` copies with the siting marked won, watching `preview(null, 1)`
for the `progress` event; it finds 70) and a cluster's install time (`do({type:'buyCluster'})` on a
copy with cash, then `state.gpu.cluster.installLeft`; it finds 2). If either probe fails the label
drops the number rather than guess.

### Presentation-only quantities (derived in `src/adapter.js` / `src/main.js`, not game state)

- Tool-path spacing on modelled ground: `0.56 / units` metres of table (clamped 4–30 mm), where units is
  the compute training Bedrock this turn (focus share 0.85 if Bedrock is focused). Option B's finer hatch
  uses the same mapping on the sim's preview of B.
- The sun: elevation, azimuth and colour per month (the 36-month season drawn as one day, 06:30 to 18:30).
- Where survey lines are cut: each region's bathymetry/seabed coverage becomes a fraction of a fixed
  sequence of lines in that region; the order and positions of lines are presentation.
- Positions of tokens, rivals' pieces, clients' models on the margin, turbine sites, the cable route, the
  Petrel's route, region label anchors and the seamount survey patches in the late state.
- Projector beam targets per model; flow lines for Tidewatch drawn from an analytic current field,
  thinned by each region's currents coverage and brightened by Tidewatch accuracy.
- Gauge scale on the model staffs (70% to 90% of height); data-need staffs are 0-100%.
- Cash as discs: one enamel disc is 0.25M (`DISC_M` in `src/pieces.js`), rounded to the nearest disc.
  The fee stack beside a client is its `payout` in discs; Tidewright's lifted-off share is
  `round(payout × payoutShare / 0.25)` discs and the rest stay (so the discs round 1.95M to 1.75M; the
  label says 1.95M exactly).
- Market share as discs: 2 points of share a disc; glass discs for projected gains, faded discs for
  projected losses (from `preview.final`).
- The glass carriage stands at the look-ahead's last month with that month's cash; its rod is the
  lowest runway across the look-ahead (`min(frames.runway)`), the same number the label calls
  "runway down to".
- "−0.31M a month from then" under a lost or undercut renewal is the difference between the sim's
  `net` in the renewal month's frame and the month before.
- The resin's colour: Beer-Lambert absorption per metre of table depth (16, 9.2, 7.2) with a teal
  scatter; the pour lines on the cut faces every 500 m of depth.
- Cabinet light: each cabinet's frosted top shows its 8 units as training (cool) / serving (warm) /
  idle (unlit), filled in order from `gpu.training` / `gpu.inference`; the wall wash follows the busy share.
- Kittiwake's slipway: the first spot of low land near the port, found from the relief heights.
- Payoff staging: the order and timing of the turbines' walk, the seal and the lid lifting.
- Camera views and the order labels win space.

### Fabricated states (marked on screen)

`?shot=late` and `?shot=turn1` build a game with `createGame()` and then modify a copy of its state in
`src/scenarios.js` (month 28 / month 1). The mark at the bottom right says so on those screens:
"prototype · simulated data · month 28 state built from a modified copy of the sim state". Their numbers
are not the result of playing; they are there to show how the room carries a large company and an empty one.

## Frame time (measured, honest)

Measured with `?perf=1` (rAF-to-rAF time over 40 frames, forced continuous rendering) in headless
Chromium with SwiftShader (software GL on 4 CPU cores, no GPU) at 1920×1080, one view at a time:

| View | median | p90 |
| --- | --- | --- |
| overview | 1683 ms | 1767 ms |
| preview-A | 1683 ms | 1800 ms |
| system-fleet | 1667 ms | 1767 ms |

That is under 1 fps in software rendering: the relief is a 512×320-segment mesh with a long fragment
shader, the resin top adds a full-screen-ish transparent pass, the sun casts a 4096² soft shadow map,
and SwiftShader runs it all on the CPU. I could not measure on a GPU here. The app renders on demand
(only when the camera, a hover or an animation changes something), so an idle room costs nothing, but
carrying the Petrel and the month passing need a real GPU to be smooth. Levers if a laptop GPU is slow:
2048² shadow map, `dpr=1`, half-resolution relief normals.

## Known gaps

- Performance on real hardware is unmeasured (see above); under SwiftShader every interaction is slow.
- The compute band is a little over the Director's ~10% of the overview frame.
- At overview distance option A's "new truth" and B's "finer guess" differ on the Banks mostly by
  projected light; the carving difference reads when you lean in.
- No unaffordable proposal: the sim has one decision and nothing in it can be priced out. The
  insufficient state (Corran cable) is built; the committed state is not in `states.png` but in
  `committed-A.png`.
- The near margin is busy at month 14 (two gauges, the fee stacks, the glass carriage and pins sit within
  four months of each other), and labels that sit over the resin's cut face rely on their halo.
- In `late` the pinned open-matter labels crowd one another near the rail.
- The leaving Halde client is a small grey model at the front edge; it reads as "gone from its place"
  more than as walking away.
- No sound; motion and sound intent are in `design.md`.
- Only the Vesper decision has authored proposals (the sim has only that decision). Months without a
  decision are just "let the month pass".
- Region focus (E / click) frames a region but does not yet offer survey orders (no mechanic in the sim).
- The compute and rivals views look across the room toward the back wall, so a third of `system-compute.png`
  and a fifth of `system-rivals.png` is pale wall; the cabinets stand against it, so no camera shows all
  twelve bays without it.
- The fabricated late state places the two extra seamount regions inside the existing basin relief.

## Files

- `index.html`, `style.css` — page, import map, @font-face (Mona Sans, latin woff2 only), label styles
- `src/main.js` — the room, interaction, staging of preview and resolution, shot set-ups
- `src/adapter.js` — reads the sim, derives presentation-only quantities
- `src/terrain.js`, `src/carving.js` — basin heights, survey lines, the carved surface for each state
- `src/relief.js` — the relief material (inlay, tool paths, raw stock, scribed prior, projection, names)
- `src/projection.js` — projected light layers, Tidewatch flow, engraved names
- `src/hall.js` — the hall, enamel cabinets, bridge mill; `src/pieces.js` — vessels, AUVs, gliders, clients' models, lid, tray, gauges, carriage and disc stacks, rail pins, seals
- `src/water.js` — the resin's glossy top surface (reflection, glint, arris)
- `src/labels.js` — label placement: priority, nudging, pinning, viewport clamping; `src/scenarios.js` — fabricated late and month-1 states
- `vendor/three` — three.js r187 (MIT, `LICENSE`); `vendor/fonts` — Mona Sans (SIL OFL 1.1, `LICENSE-mona-sans.txt`), from `@fontsource-variable/mona-sans` 5.3.1
