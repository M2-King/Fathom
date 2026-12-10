# Clear Water

FATHOM prototype. The sea is real and lit by day; what Lantern Deep knows is how clear
the water is.

- **Measured** water is glass to the seabed, even when deep.
- **Modelled** water is a soft, wavering, doubled guess at the floor. Compute makes it vivid
  and sure of itself without making it true.
- **Unknown** water is opaque, flat pewter with no colour, floor or depth cue. It is not
  "deep blue".

A crisp pale-gold **clarity front** separates what we have measured from everything else.
Full thinking is in `design.md`.

*Prototype · simulated data.* Every number on screen comes from the shared sim
(`sim/fathom-sim.js`) or from one of the presentation-only adapters listed below. This
note is on every screen: in the masthead, and bottom left when words are off.

## Run

From the repository root:

```
python3 -m http.server -d prototypes/clear-water
```

Then open <http://localhost:8000/>. There is no build step and no network access: three.js
and the font are vendored. It needs WebGL2 and runs at any window size; 1920×1080 is the
reference.

## Controls

Everything can be done with the mouse alone, and everything can be done with the
keyboard alone.

| Do | Mouse | Keyboard |
|---|---|---|
| See a future (preview) | Hover the thing that would act: **R/V Petrel** (A), the **compute hall** (B), **Tidewright's boat** in Halde Strait (C), or the **empty lot** beside the hall (buy the cluster). While the question is open, each lever carries a yellow flag. | **Tab** cycles A, B, C and the cluster (whatever is still open) |
| Pick a future up so it stays drawn while you look around | Click it. A quick press-and-release is always a pick-up. | Tab: the shown option is held |
| Commit | Press and hold the same thing. A yellow arc fills round it in about 1 s. Moving the pointer off it cancels. | Hold **Enter** |
| Take it back | | **Z** or **Backspace** (sim `undo`, until the month runs) |
| Send a hull to survey (`assign`) | Drag a course from a hull that can sail (Kittiwake once it leaves dry dock, Petrel after the question is answered) onto a water, then let go | **I** to inspect the hull, **C** to cycle its destination, hold **Enter** to order it |
| Rent compute (`lease`, 8 GPUs) | Press and hold the **containers** on the quay | **I** to the containers, hold **Enter** |
| Recall an AUV at risk (`recall`) | Press and hold **Skua** | **I** to Skua, hold **Enter** |
| Let the month run (flood tide) | Press and hold **the lantern** at the end of the mole | Hold **Space** |
| Hurry the flood | Any click | Any key |
| Read the month that landed (ebb) | Results are written where they happened, and the camera does not move | |
| Inspect anything at this station (the same words as hover) | Hover | **I** next / **Shift+I** previous, left to right |
| Go to a place | Click a name in the line at bottom left, or double-click a thing | **1** Harbour, **2** Compute hall, **3** Fleet, **4** Vesper Banks, **5** Clients, **6** Abyssal's sea, **7** Ember Ridge, **8** Fairway |
| See the sea as a rival does | Click a rival hull (click again to return); double-click opens that rival's lens | **R** cycles ours, Abyssal, Tidewright, Meridian |
| Read one kind of our knowledge | | **L** cycles all, bathymetry, currents, seabed, biology, acoustics, weather |
| Zoom | Wheel | |
| Put everything down | | **Esc** |

While the Banks question is open, the first hold of Space or the lantern does **not** run
the month. It says in the sky that the question is still open and that holding again lets
it ride. In every later slack, the sky asks the open question again.

## Shots

All shots are real code paths. `index.html?shot=<name>` reaches the state with the same
calls the controls make (`setHover`, `click`, a hold that runs `holdUpdate`, `requestFlood`
and `floodStep`), then freezes the frame. There are no shot-only labels.

They were rendered with `node tools/shot.mjs --root prototypes/clear-water --path
"/index.html?shot=<name>" --w 1920 --h 1080 --wait 2500` into `shots/<name>.png`. A
`notext-` file is the same name with `&notext=1`.

| Shot | What it shows | Live route |
|---|---|---|
| `overview` | Month 14, slack water, from the harbour to the horizon | open the page |
| `preview-A` | Hover Petrel. Yellow pencil on the Banks, her course out, the Banks staff at "74% → 84%, wins in month 17 against Abyssal's 82%". Tidewatch "→ 81%, lost to Abyssal in month 18", a ghost client sailing for Abyssal and a ghost Abyssal hull at Halde. Turbines go yellow, the Ember boom turns to a dashed yellow line (tier 3 at month 17), and the fairway reads "8.0 → 10.9" | hover Petrel |
| `preview-B` | Hover the hall. The Banks guess turns **amber, contoured and sure of itself** but sits 170 m off the truth. Turbines go aubergine (lost), the hall's clerestory brightens, more panes and containers appear, and the fairway sinks to "8.0 → 6.1" (the same 6.1 as in the sky) | hover the hall |
| `preview-C` | Hover Tidewright's boat. The Banks clear in coral (their data), coral lines from Halde, and the staffs "→ 83%" and "→ 89%, renews at a lower price". Turbines split coral and yellow; runway 9.9 | hover Tidewright |
| `committed-A` | Hold Petrel. The future is **inked**: a solid course, the Abyssal ghost and the client ghost turn solid aubergine, staff floats and turbines keep their colours, Ember's magenta limit stays lifted (tier 3 projected), and the masthead reads "order given · hold Space to run the month". Committing B (`?shot=committed-B`) keeps the amber guess and aubergine turbines. | press and hold Petrel |
| `resolving` | Mid flood. The clearing front sweeps the new water and hulls are under way | then hold Space |
| `resolved` | Month 15 ebb: events written in place, Bedrock 78% on its staff | let the flood finish |
| `resolved-17` | Month 17. Vesper won 84% to 83%: turbines inked yellow and turning, the jack-up docked at the Banks, the fairway longer, the boom gone, and tier 3 written at Ember | two more months |
| `system-fleet` | Fleet station, framed on our hulls | key 3 |
| `system-data` | The seabed lens (what we have sampled of the floor, not just its depth) | key L three times |
| `system-models` | Vesper Banks close up: model staff, the guess | key 4 |
| `system-compute` | The hall station, with the cluster lot hovered. The ghost wing is on the lot, and "Runway **2.7 months**" is shown in the danger tone | key 2, hover the lot |
| `system-contracts` | Clients station: the wind consortium's jack-up with its staff | key 5 |
| `system-rivals` | Abyssal's lens. Their knowledge is shown as aubergine patches that follow the seabed, with their front in their colour | key 6 |
| `system-progression` | Ember Ridge: magenta-hatched closed water, the boom, and the sim's rule ("opens at tier 3: reputation 70 and Vesper Banks won · we are tier 2, reputation 62") | key 7, hover the boom |
| `system-money` | The runway fairway; hovering the last buoy says "if revenue stopped" | key 8, hover the last buoy |
| `states` | Held (Petrel, "Holding: …", pale gold), unavailable (Kittiwake, "Unavailable: in dry dock for 1 more month"), locked (Ember), all in one frame | click Petrel, hover Kittiwake |
| `unaffordable` | Real path: order the cluster and commit B in month 14, then run three months. At month 17 cash is 1.73M, so the second lot is roped off in red and the hover says "Unaffordable: 1.90M against 1.73M in hand" | as described |
| `late` | Month 27 demonstration: clear patches in a pewter sea (a **simulated demonstration state**; see below) | shot only |
| `turn1` | Month 1 demonstration: almost nothing known (**simulated demonstration state**) | shot only |
| `overview-1366` | The overview at 1366×768 | resize the window |
| `notext`, `notext-preview-A` | preview-A with every word removed | add `&notext=1` |
| `notext-preview-B`, `notext-preview-C`, `notext-resolved-17` | the same, with no words | add `&notext=1` |
| `capsule` | The overview at 460×215 (`--w 1917 --h 896 --scale 0.24`) | |

Other URL switches: `&notext=1` hides every word except the simulated-data note;
`&cam=x,y,z,lx,ly,lz` sets the camera; `?perf=1` records raw frame times into
`window.__ft`.

## Polish pass

This pass aimed first at the Director's single biggest failure: **unknown water read as
deep**. Every must-fix item from `review-interaction.md` (I1–I10) and `review-critic.md`
(C1–C10), and every point in the Director's Clear Water notes (D1–D6), is listed below.

| # | Item | Status | Evidence, or the reason |
|---|---|---|---|
| D1 | Unknown must not read as deep: three materials | **done** | `late`, `overview`. Unknown water is flat pewter (rendered about `#809ab8` far off, no hue of its own, no floor, no caustics). Measured deep water at Corran is dark, clear blue with its floor faint below. Modelled water is a soft, wavering, doubled floor (the halo round the Banks in `notext-preview-B`). |
| D1 | Clarity front, crisp | **done** | `overview`: a pale-gold drawn line where measured water meets the rest, with a dark lip on the unknown side |
| D1 | Front advances from the hull during the flood | **partial** | `resolving`: the front sweeps new water in survey order (lawnmower from each region's start point), with a bright seam. It follows the survey lines, not a radius from the hull. |
| D1 | Rival knowledge as their own clarity, in their tint | **done** | `system-rivals`: soft aubergine patches that follow the seabed, with an aubergine front. Ruled blocks and long rival wakes are gone. |
| D2 | Near field crafted or out of frame | **partial** | `overview`: camHome shows the harbour as a band at the bottom, with a glazed sawtooth hall, the drydock gantry, and no houses or trees in frame. `system-compute` is closer: the hall reads as glazed sheds, but the quay is still a plain slab and the cluster lot is racks on a pad. |
| D3 | Consequences on the water, at least 4 of 6, in no-text previews | **done** | `notext-preview-A`: cash (ghost buoys), timeline (client hull sailing for Abyssal), accuracy (ghost floats), knowledge (pencil), rival (ghost Abyssal at Halde, yellow turbines). `notext-preview-B`: cash (buoys sink), knowledge (amber guess), rival (aubergine turbines), accuracy, compute (panes, containers). `notext-preview-C`: knowledge (coral), rival (split turbines), cash, accuracy, coral lines at Halde. Commit inks rather than erases (`committed-A`). |
| D4 | Payoff is a picture | **partial** | `notext-resolved-17`: yellow turning turbines, the jack-up docked at the Banks, a longer fairway, the boom gone and its floats hauled aside. **Ember's water does not clear**: the sim gives Ember 0% coverage at month 17, so it only changes from closed (magenta hatch) to open pewter. A lost renewal sails its client away (code path `shipPose`, seen as the ghost in `preview-A`), but no shot reaches month 18. |
| D5 | Calm the world | **partial** | `overview` has exactly 10 world labels, and place names at home are only Halde and Vesper. The fish-scale pattern is gone: unknown water is a smooth pewter mottle. **The haze still greys the top of `late`**, and the far shore is unchanged. The staffs keep their numbers at home, because I7 requires tracked numbers never to drop. |
| D6 | Every interaction fix on both lists | **done** except I8's ridge | see I1–I10 |
| I1 | Ink on commit (pencil → ink) | **done** | `committed-A`. Live: commit B by Tab plus a held Enter, and C by holding Tidewright, both leave the projected state drawn until the flood |
| I2 | Gate the flood while the question is open; ask again | **done** | Live from plain `index.html`. The first Space hold leaves month 14 with `rideAsked=true`, the second runs the month, and month 15's sky asks the Banks question again. Not in a shot: the gate is a transient sky line. |
| I3 | Projections at the staffs; one runway number | **done** | `preview-A` ("Bedrock 74% → 84%" / "Tidewatch 80% → 81% · lost to Abyssal in month 18"). The Abyssal ghost sits clear of the label. `preview-B` shows 6.1 in both the sky and on the water. `preview-C` shows coral lines at Halde. |
| I4 | Open levers marked in the world | **done** | `overview` and `notext-preview-A`: three yellow flags (Petrel, hall east end, Tidewright's boat), and Tidewright is named at home |
| I5 | Rival clicks | **done** | Live: Abyssal click → lens 7, Tidewright after commit → 8, Meridian → 9. Double-clicking Abyssal → 7. |
| I6 | Commit feedback and safety | **done** | Live (synthetic pointer events in one task, from plain `index.html`). Press Petrel and slide 200 px off → `decided` stays null. A quick release → held A. During a commit the Space ring stays at 0° while the on-object arc fills (101° logged). The flash reads "Committed and inked on the water · Z takes it back until the month runs". No half-way shot: see Known gaps. |
| I7 | Never drop a tracked number | **done** | Staff and runway labels are `keep` and re-flow (`preview-A` moves Tidewatch up rather than dropping it). `resolved` shows "Bedrock 78%", and `preview-C` still shows Tidewatch. |
| I8 | Stage the payoff | **partial** | Done: turbines ink, the client hull docks, buoys rise one by one, the boom is hauled aside during the flood, the ebb is ordered by consequence, and any key or click hurries the flood (live). Partial: `notext-resolved-17` reads "we won the Banks". "The ridge opened" reads only as an absence (no boom, no hatch). |
| I9 | Keyboard parity for reading | **done** | Live: I steps through 12 things at home, including Kittiwake ("Unavailable: in dry dock for 1 more month") and Skua ("22% chance of losing it this month"). R then gives lens 7, then 8 (Tidewright). |
| I10 | Read everything from the sim; tier-3 gate; unaffordable; danger tone | **done** | `js/view.js` has no literal bars. `system-progression` shows the sim rule. `unaffordable` is a real path (its own shot: month 14 cash, 4.82M, cannot be unaffordable). `system-compute` shows "2.7 months" in the danger tone. |
| C1 | Modelled visibly distinct from deep | **partial** | B against the overview over the Banks' known-water pixels: a mean difference of **13.0/255** (it was 3; the target is 15). The visual is nameable: an amber, contoured guess on the Banks' unsampled half. Known deep and unknown deep separate without the lens (`overview`, Corran). |
| C2 | Rebuild or reframe the near field | **partial** | See D2 |
| C3 | Every consequence on the water | **done** | See D3 |
| C4 | Payoff reads with no text | **partial** | See D4 and I8 |
| C5 | Contradictions and stale states | **done** | Runway "if revenue stopped" (`system-money`). One runway number (`preview-B`). `months()` is used everywhere. "Chosen this month" appears only in the decision month. The masthead reads "order given…" after a commit (`committed-A`). The won client reads "docked". The flash is not duplicated. One name: "the lantern". Bars are read from `contract.needs`. |
| C6 | Month 15 playable by gesture | **done** | Live month 15: drag a course from Kittiwake to Corran → `assign` (Kittiwake in transit to Corran on bathymetry). Hold the containers → `lease` (16 → 24). Hold Skua → `recall` (returning). Z undoes each. `allocate` on the façade is not built. |
| C7 | Clean the far field | **partial** | The fish-scale pattern is gone and unknown water is a smooth pewter. The haze is not reduced (`late` top third). The world edge was not reworked. |
| C8 | Replace the GIS shapes | **partial** | The rival lens uses patches that follow the seabed (`system-rivals`). Rings are thin, with a ripple; the hall glows instead of getting a ring, and the lot and the gate have none. Our own survey still fills in lawnmower swaths, so A's pencil and Corran's coverage have ruled edges (`late`). |
| C9 | 10 or fewer labels at home; no pile-ups | **partial** | `overview`: 10. Halde in `resolved-17` is still crowded: three labels and two hulls. |
| C10 | Stations and assets readable | **partial** | Fleet and Clients stations reframed (`system-fleet`, `system-contracts`); `unaffordable` added. Petrel is still about 30 px at home, and Abyssal's hull is still boxy (`resolved`). |

### What I measured

- **Banks difference** (notext overview vs notext preview-B, 1920×1080, box x 1090–1900,
  y 500–600): 13.3/255 over all pixels and 13.0/255 over known water.
- **Interaction**: tested live from plain `index.html`. Under SwiftShader a frame takes
  about 0.9 s, so Playwright's own pointer moves arrive seconds apart. A hold can finish
  before the first move is processed. The drag-off test therefore dispatches its events
  in one task.
- **Console**: no errors in any shot or live run.

## Where the numbers come from

`sim/fathom-sim.js` is a byte copy of `prototypes/shared/fathom-sim.js`
(sha256 `9283b19c26c73c4aca3410d24736bf143e4fa506b7300b09b3f0f4084e6c9125`, unmodified,
checked at the end of this pass).

- **Live state.** `main.js` holds one `createGame()` (seed 1402). `view.js` reads
  `game.state` plus `runway`, `netFlow`, `costsPerTurn`, `revenuePerTurn`, `gpuUnits`,
  `inferenceNeed`, `modelAccuracy`, `regionKnowledge` and `contractReadiness` into a plain
  view object. Staff bars are `contract.needs[i].min`.
- **Previews.** `game.preview(actions, n)`. Staff projections, runway, "wins in month 17
  against Abyssal's 82%", "lost to Abyssal in month 18", the gate opening and the ghost
  client are all read from its `frames`, `low`, `high` and `events`. The ink after commit
  is the same preview with `actions = null` on the chosen state.
- **Orders.** `choose`, `do({type:'buyCluster' | 'assign' | 'lease' | 'recall'})`, `undo`,
  `endTurn`. The words flashed after an order are the sim's own message.

### Presentation-only adapters (invented here, not in the sim)

- `SIM_RULES` (`view.js`): the tier-3 rule as words ("reputation 70 and Vesper Banks won"),
  restated from the sim's progression check.
- `months()` (`view.js`): rewrites the sim's "turn(s)" as "month(s)".
- `surveyFor()` (`main.js`): the domain a dragged course surveys. It is the domain the
  region's open contract needs, or else the least-covered of bathymetry, seabed, currents
  and biology.
- `shipPose()` (`stage.js`): a lost client sails 40% of the way toward Abyssal's port, and a
  won client docks at its staff.
- The cluster lots and wings (`stage.js`): each `clusterUnits` of owned GPUs above the
  hall's panes is a lit wing on a lot.
- Geography, depths and region shapes (`basin.js`). Where inside a region the surveyed
  fraction lies: lawnmower swaths for us, and patches that follow the seabed for rivals
  (`knowledge.js`).
- The model's reach halo, the guess's offset, waver and veil (scaled by `1 − accuracy`), and
  B's "vivid" amber (from training progress).
- Rival knowledge for the lens: an estimate from market share and the sim's rival
  readiness (`knowledge.js`).
- Positions of hulls, wakes, containers, turbines, staffs and buoys, and where an event is
  written; flood timing (4.2 s a month, 0.5 s when hurried).
- `late` and `turn1`: **modified clones of real sim state, edited in `js/scenarios.js`**
  (extra waters, hulls and matters), marked "simulated demonstration state" on screen.

## Frame time (measured, honestly)

This environment has no GPU. The numbers below come from Playwright and headless Chromium
on SwiftShader (software rendering), using raw `requestAnimationFrame` intervals with
`?perf=1`. The scene is the overview with the camera idle, after warm-up.

| Size | Frames | Median | p90 |
|---|---|---|---|
| 1920×1080 | 27 | 850 ms | 867 ms |
| 1366×768 | 44 | 517 ms | 533 ms |

That is about one frame a second on a CPU rasteriser, which says little about a real
GPU. I have not measured on a GPU and do not claim a figure. The cost is dominated by the
water fragment shader over most of the screen. Building the knowledge maps once at load
takes about 0.25–0.37 s.

## Known gaps

- **Banks difference 13/255, not 15.** B's guess is amber and contoured on the half of the
  Banks without seabed samples. The sampled half stays true, by design.
- **Ember after tier 3** turns from closed to open but stays unknown pewter. The sim has
  no Ember coverage at month 17, and I did not invent any.
- **Half-way commit shot**: there is none. Under SwiftShader a screenshot takes longer than
  the 1 s hold, so the capture always lands after the commit. I checked the arc on a
  scratch copy with a slowed hold (not shipped): a yellow arc round Petrel, under her
  label, with the Space ring empty.
- **Near field**: the quay is still a plain slab. The village house on the island is
  primitive (small at home). Petrel is about 30 px at home, and Abyssal's hull is boxy.
- **Haze** still greys the far field in `late`. Our own survey shows as ruled swaths.
- Not built: `allocate` on the hall's façade, bids, partner deals beyond option C, and
  sound.
- The camera flies between stations and zooms; it cannot be dragged freely.

## Files

- `index.html`, `css/style.css`, and `js/*.js`:
  - `main`: controller
  - `world`: renderer and sky
  - `shaders`: water, land and seabed GLSL
  - `stage`: world objects
  - `props`: procedural models
  - `knowledge`: clarity maps
  - `view`: sim-to-view adapter
  - `labels`: words on the world
  - `basin`: geography
  - `scenarios`: demonstration states
  - `noise`
- `vendor/`: three.js r171 (MIT).
- `fonts/`: Alegreya Sans (SIL OFL), own `@font-face`.
- `sim/fathom-sim.js`: unmodified copy of the shared sim.
- `shots/`: the shots listed above.
