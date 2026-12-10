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

Section (the default view). Every system has an object that is its door; the keys are shortcuts.

| Do this | It does |
| --- | --- |
| Drag Petrel's bow onto Vesper Banks, release | pencils the survey (preset A): graphite ghost hull, pencilled grabs and sediment on the Banks, the race at the Banks re-forms |
| Click the ghost hull, or hold the moon | inks the pencilled order (solid orange) |
| Drag the round grip on the moon arc | changes Petrel's stay, 1 to 4 moons, pencilled or inked; the caption reads the stay and the sim's accuracy for it |
| Click the two closed bays beside Lantern Hall | pencils the lease (preset B); click again to ink |
| Click Tidewright's green workboat | pencils the trade (preset C); click again to ink |
| Hover a preset caption | previews that preset while the pointer is on it, then restores your own pencil; click it to ink; click an inked caption to withdraw that order only |
| Click the pegged-out rock beside the Hall | pencils a new 64-unit bay (buyCluster); a site we cannot pay for is hatched red and refuses |
| Click the dashed cable over Corran Trench | pencils a bid for the cable route; click again to ink |
| Click AUV Skua (below rated depth) | pencils the recall; click again to ink |
| In the Hall's view, click a lit training bay, or a serving or dark bay | pencils moving eight lamps to serving, or to training (allocate); click again to ink, again to withdraw |
| In the models view, click a model's water | pencils focusing that model; click again to ink |
| Hover anything | a caption says what acting on it would do, read from the sim |
| Press and hold the moon (or hold Space) about one second | inks what is pencilled and passes the month as a time-lapse; a click or Space skips the lapse |
| Click the Hall, Abyssal's hull, a buoy or the turbines, the Banks mast, the rope, the water, the dig or Ember, the lantern | compute, rivals, contracts, models, money, data for that region, progression, the plan |
| Wheel up / down | zoom in / out; a deliberate wheel-out at full view pulls back to the plan |
| 1, 2, 3 | pencil preset A, B, C |
| Enter | ink the pencilled order |
| Backspace or z | withdraw the last order |
| [ and ] | shorten / lengthen Petrel's stay |
| q and e | swing the cut a little either way |
| Tab or p | pull back to the plan / push back in |
| h, g, m, d, w, t | home, compute, models, data, money, progression |
| f, c, r | plan with the fleet, contracts or rivals lens |
| Esc | clear the pencil; otherwise come home (home angle and zoom) |

Plan (pulled back)

| Do this | It does |
| --- | --- |
| Drag a hull glyph onto a region | orders that hull there (an `assign`; Petrel onto the Banks is preset A) |
| Drag anywhere on the water | swings the cut (the lantern's beam) toward the pointer |
| Click a region | swings the cut through that region |
| Wheel up, double-click, Enter or Esc | the plan turns until the beam lies level and you descend into the new section |

## Polish pass

This table covers what the Director's notes and both reviews asked for, and what this pass did. Evidence comes from two sources:
- `shots/`, rendered from the real app;
- a scripted live session on plain `index.html`, using Playwright with pointer and keys only.

### Director: stop being a poster

| Item | Status | Evidence |
| --- | --- | --- |
| Inert stone at most 25% of the overview | done | Measured from the scene as the stone below the seabed minus the Hall, galleries and shaft: overview 23.0%, late-section 21.6%, turn1 24.2%. It was about 47%. |
| The race leaves the sky; plumb lines descend toward the client's mark in the water at the Banks | done | `preview-A.png`: a mast at the Banks hangs Bedrock (orange teardrop), Tidewatch (hollow) and Abyssal (diamond) toward a white mark bar. Halde and Corran have buoys with their own marks. The sky keeps only the moon arc, the rope and the deadline pendants. |
| No-text preview-A shows who clears the mark at 17 | done | `notext-preview-A.png`: our teardrop hangs below the mark with the winner's ring. The X under the moon-18 pendant is Halde's cost. |
| Moon-26 Hall differs from moon 14 | done | `late-section.png`: eight bays packed into the gallery, a tier-3 gallery dug and lit, four of our hulls at sea. 13.9% of pixels differ from `overview.png`. |
| A won contract changes the world at scale | done | `resolved-17.png`: the farm rises on the Banks (four turbines plus two rows behind the cut), the maintenance crew boat works it, the tier-3 gallery opens and Ember's veil lifts. Live: the bid-day lapse runs the Banks race to the sim's figures and rings our bob, then fades the race as the turbines rise. |
| Locked Ember has its own material, and it opens | done | `overview.png`: a warm, matte, hatched veil over Ember's water, distinct from unknown water. `resolved-17.png`: the veil is gone and a vent plume stands on the ridge. |
| Every listed bug | done | See the two tables below. |

### Critic must-fix

| Item | Status | Evidence |
| --- | --- | --- |
| Rock at most 25%; our orange identifiable in the capsule | done | 23.0% inert. `capsule.png` (overview at 0.24 scale): the orange hulls, the lit bays and the rope read. |
| Race readable: marks at least 3 px, winner's bob at least 12 px, no terrain over the race | done | Mark bars are 4 px, the winner's ring 28 px, and the scale 8 px per accuracy point. The devices hang in the water column and clamp above the seabed (`swung.png`). |
| No-text preview-A shows the winner | done | `notext-preview-A.png` |
| No-text resolved-17 differs from no-text resolved by at least 5% of pixels | done | 11.6% (threshold: 24 of 255 per pixel) |
| resolving.png has one focal event at the Banks | done | `resolving.png`: Petrel's work light over the Banks, grabs falling on slanted wires, soundings landing |
| Petrel does not overlap Abyssal; grabs fall from Petrel | done | `resolving.png`: Petrel at x 590, Abyssal at 466. The grab wires leave Petrel's A-frame. |
| A and C pencil soundings, grabs and sediment | done | `preview-A.png`, `preview-C.png`: graphite dashed grab samplers over the Banks and graphite sediment cells on the seabed |
| C changes Tidewright's hull and shows the 25% share | done | `preview-C.png`: Tidewright's pencilled hull at Halde, with one of four turbines drawn as theirs in green. The caption reads the share from the sim. |
| C's green arc ends at the Banks | done | `preview-C.png`: the green arc lands on the Banks seabed. |
| B shows Abyssal's reaction somewhere other than text | partial | `preview-B.png`: Abyssal's diamond takes the winner's ring at the Banks and the turbines are pencilled in Abyssal's graphite. The sim models no other reaction to B. |
| Custom stays work; the caption reads the pencilled stay | done | Live: dragging the grip from moon 16 to 17 gives `route:3`, and the caption says 3 moons with the sim's accuracy. |
| Cash and company at 1366 | done | `overview-1366.png`: "4.82M lasts to moon 22" and "Lantern Deep, tier 2" |
| Sub-text at least 4.5:1 | done | Every label sits on a 1 to 2 px paper outline. On dark stone the outline is dark instead; the choice comes from sampling the stone drawn under the label. Against the outline: ink3 7.7:1, ink2 7.2:1, our deep orange 5.2:1, light-on-basalt 9.6:1. |
| Toast not on basalt | done | The toast sits under the moon, in the sky, clamped into the frame. |
| Sim mark legible | done | "prototype · simulated data" in #2f3a48 on a paper chip, 10.3:1, on every shot |
| No space before punctuation | done | Tabular numerals apply only to figures (`.fig`, cash, moon). |
| No label crossed by a line | partial | Keep-outs now cover the moon arc, the pendants, threads above and below water, the mark bars, Petrel's cast line, the trade arcs, the lease fan and built turbine piles. A forced caption can still fall back over a line when every slot is taken: in `preview-C.png` and `states.png` the C caption crosses Petrel's dotted cast line. |
| late-section differs from overview | done | 13.9% of pixels differ: more bays, a third gallery, four hulls. |
| turn1 is smaller | done | `turn1.png`: one bay, tier 1, no core store yet |
| Ember drawn and opens | done | See the Director table. |
| Cluster caption bug | done | The lease caption is drawn only while the bays are on offer or the lease is ours. `unaffordable.png`, taken after the cluster, has no stray caption. |
| Ghost Petrel on a swung cut | done | When the Banks are off the cut there is no destination, and hovering Petrel says so. |
| Unaffordable shot drawn on the object | done | `unaffordable.png`: the dig site is hatched red with a not-allowed cursor. The hover reads 1.90M against 1.73M held. |
| Data view names all six domains | done | `system-data.png`: soundings, sound speed, currents, fish stocks, seabed grabs, weather |
| Thresholds from sim reads | done | Each value now comes from the sim: requirements from `c.needs` (`needsText`), the unlock tier from the region record, the install time from `preview([buyCluster])`, tier progress from the preview's events, and deadlines and shares from the contract and option records. No typed 80%, 50%, tier 3, moon 17 or 0.82 remains in `src/`. |

### Interaction must-fix

| Item | Status | Evidence |
| --- | --- | --- |
| Pencils survive pointer travel; caption hover is transient | done | Live: the `route` pencil survives a sweep across the frame. Caption hover previews, then restores. |
| Holding the moon inks the pencil; pencils clear at month end; the moon caption always gets a slot | done | Live: drag to pencil, hold the moon, and the order is inked as turn 14 becomes 15. The moon caption is a forced label. |
| The stay grip is real and draggable | done | Live: the grip is found on the arc, dragged and released as `route:3`. It still moves after inking. |
| B's bay doors as a grip (1 to 3 bays) | not done | The lease stays the 32-unit preset. There is a proposal in `design.md`. |
| Withdraw by replay | done | `withdraw.png`: with the cable bid and A both inked, withdrawing the bid leaves A in place. Live: clicking the inked caption withdraws only that order. |
| Race at least 6 px per point, bobs at least 14 px, threads named | done | 8 px per point, 14 px bobs and a 28 px winner's ring. "Bedrock 84%", "Abyssal 81–84%", "Tidewatch 89%" and "Meridian 74%" sit at their bobs. |
| Critical labels never dropped at 1920 or 1366; rival notes pinned | done | Cash, company, moon, presets and dated matters are forced labels. Abyssal's Halde note pins at its hull at Halde (`resolved.png`). |
| Objects are doors, including a progression view; Esc goes home; wheel threshold | done | Live: the Hall opens compute, `t` opens progression and `p` the plan, and Esc comes home each time. Wheel-out needs an accumulated 300. |
| Bid day staged | done | Live, moon 16 to 17, frames at 1.5, 3.2, 4.8 and 7 s: the race device shows the bobs at the mark; our bob is ringed and the note is pinned; the device fades as the farm rises; the farm stands and the rope extends to moon 27. |
| Verbs operable: allocate, focus, recall, withdraw, plan drag-to-assign | done | Live: allocate on the Hall's bays (40/20 becomes 32/28, then inked and withdrawn), focus on a model's water, recall on Skua, withdraw on captions and objects, and drag a hull glyph onto a region in the plan. |
| Unaffordable and locked read without text | done | `unaffordable.png` (the red-hatched dig site), `overview.png` (Ember's veil) |
| Pencil graphite dashed; ink orange solid | done | Compare `preview-A.png` with `committed-A.png`. |
| Toast by its object or in the sky | done | In the sky, under the moon |
| Tabular numerals only on figures | done | See above. |
| Click or Space skips the lapse | done | Live: a click during the lapse ends it. |

### Kept

Everything on the must-keep lists survives this pass:
- the section with aerial-perspective water;
- the shimmer posterior;
- orders given on objects;
- the runway rope;
- the real heightfield and the swing;
- the hull illustrations;
- B's uncertainty ribbon, now a capsule on our Bedrock bob;
- sim integrity;
- hold-the-moon, with its fill ring;
- rival threads to one mark, with distinct bobs;
- the X at moon 18;
- hover captions computed from the sim;
- events pinned to objects;
- the daylight palette, the basalt anchor and the type pairing.

## Shots

Every shot is a URL on the real app: `index.html?shot=<name>`. The setups in `src/shots.js` call the same functions the pointer and keys call: `setPencil`, `ink`, `withdraw`, `passMonth`, `focusSystem` and `pullBack`. They draw nothing themselves. No-text shots add `&notext=1`.

| File | State |
| --- | --- |
| `overview.png` | Moon 14, the question open, nothing pencilled |
| `preview-A.png`, `preview-B.png`, `preview-C.png` | Each preset pencilled on its object |
| `notext.png`, `notext-preview-A.png`, `notext-preview-B.png`, `notext-preview-C.png` | The same, with all text hidden |
| `committed-A.png` | A inked: a solid orange route, the ghost hull inked, the moon's ready ring |
| `resolving.png` | The month from 14 to 15, frozen at 64%: Petrel's work light on the Banks, grabs falling |
| `resolved.png` | Moon 15 after A, with events pinned to the objects they happened to |
| `resolved-17.png`, `notext-resolved-17.png` | A, then three months held: the bid won 84% to 83%, the farm built, tier 3 reached, Ember open |
| `system-fleet.png`, `system-contracts.png`, `system-rivals.png` | The plan, with the fleet, contracts and rivals lenses |
| `system-models.png`, `system-compute.png`, `system-data.png`, `system-money.png`, `system-progression.png` | The section's models, compute (lease pencilled), data, money and progression views |
| `states.png` | Selected (C pencilled), hover and unavailable (Kittiwake in refit), locked (Ember) |
| `unaffordable.png` | Reached by play: lease, dig a bay, three months; the next bay cannot be paid for |
| `withdraw.png` | The cable bid and A inked, then the bid withdrawn: A survives |
| `swing.png`, `swung.png` | The cut swung to 0.42 rad, in the plan and in section (the Hook) |
| `late.png`, `late-section.png` | Moon 26, reached by play, then extended by hand (marked on screen) |
| `turn1.png` | An opening month, thinned by hand (marked on screen) |
| `overview-1366.png` | The overview at 1366 by 768 |
| `capsule.png` | The overview at 0.24 scale (461 by 259) |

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
- **abyssalLine**: where Abyssal's bob hangs on the Banks mast before bid day: their
  readiness mapped linearly from 0.70 to the sim's own bid-day figure (`theirs` from the
  preview event). On bid day the bob lands on that figure exactly.
- **KPT**: 8 px per accuracy point on a race device (`src/scene.js`). The client's mark,
  every bob and the winner's ring are placed from sim figures on this scale.
- **Hall geometry**: one bay per 16 units, packed tighter as the company grows; one level
  of the Hall per tier. Level 2 is the core store: one core per 30 grabs (`CORE_SCALE`),
  where the grab count is seabed coverage times each region's drawn grab sites. The units,
  the split and the tier are the sim's.
- **Allocate step**: one click on a bay moves 8 units (idle first, then serving) between
  training and serving. The resulting split is checked and costed by `game.preview`.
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

Conditions: headless Chromium (Playwright), software rendering, 1920 by 1080, device pixel ratio 1. Each view was measured for 4 s after a 2.5 s settle.

Two figures are reported:
- **Work**: the script and canvas time inside each frame (`app.workTimes`).
- **Interval**: the time between animation frames (`app.frameTimes`).

| View | Work median | Work p95 | Work max | Interval median | Interval p95 |
| --- | --- | --- | --- | --- | --- |
| Overview (shimmer, live race) | 11.2 ms | 18.8 ms | 23.0 ms | 16.7 ms | 33.4 ms |
| Preview-A (pencil) | 11.0 ms | 18.8 ms | 24.7 ms | 16.7 ms | 33.4 ms |
| Month time-lapse | 10.9 ms | 18.4 ms | 21.9 ms | 16.7 ms | 33.4 ms |
| Compute view (zoomed, lease pencilled) | 11.2 ms | 18.6 ms | 22.0 ms | 16.7 ms | 33.4 ms |
| Late-section | 2.4 ms | 5.1 ms | 17.8 ms | 16.7 ms | 16.7 ms |
| Plan (swung) | 2.2 ms | 3.3 ms | 10.3 ms | 16.7 ms | 16.8 ms |

Under software rendering the section holds 60 fps most of the time. It drops to 30 fps on frames where the work passes 16 ms. Rebuilding the static layer costs one long frame; that happens on a new pencil, a swung cut or a new month. In the scripted live session the frame median was 16.7 ms and p95 33.4 ms. The longest gap was 383 ms, on a section rebuild: a month landing or a return from the plan.

## Known gaps

- **B's reaction.** Abyssal's response to the lease is drawn as their win at the Banks and the farm in their colour. The sim has no other response to the lease.
- **No lease grip.** The lease is the 32-unit preset only.
- **Labels over lines.** A forced caption can still sit over a thin line when every slot is taken, for example the C caption over Petrel's cast line. A few ambient labels, such as a hull's status, are dropped rather than crossed by a line.
- **The race reads "deeper is better".** A contender's bob hangs lower as its accuracy rises, and it clears when it passes below the client's white mark. This follows the plumb-line device: a sounding is good when it reaches. The shapes carry this; there is no legend.
- **Hand-edited states.** `turn1` and the late shots use states edited by hand in `src/shots.js`, and both say so in the corner mark:
  - the late state is reached by play to moon 26, then given more hulls, regions and contracts;
  - turn 1 is thinned, with "Coastal outfit" as the tier-1 name.
- **Plan isobaths.** The plan's candidate isobaths are an approximation. The section's are exact posterior draws.
- **Off-cut hulls.** Hulls that work regions the current cut does not cross are not drawn in the section. Pull back to the plan to see and order them.
- **Allocate labels.** The allocate pencil relights the bays and the toast reports the sim's Bedrock figure. The Hall's own labels keep showing the current split until the new one is inked.
- **No sound.** The intent is in `design.md`. Touch input is not tuned.
