# Slack Water

*Experience Designer, divergent exploration. Key frame: `keyframe/` (renders: `keyframe.png` option A previewed, `keyframe-2.png` hovering option B, `keyframe-small.png` at 1366x768).*

## Thesis

**A turn of FATHOM is the still moment between two tides: the whole season ahead hangs in the sky above your sea, you sign a few orders that redraw that forecast, then you release the tide and watch the month prove you right or wrong.**

## Assumptions challenged

| Inherited assumption | What replaces it | Why the game gets better |
|---|---|---|
| **4. Turn-based means fiddling across screens, then End Turn** | A three-beat tide: **Ebb** (the month drains in), **Slack** (decide), **Flood** (hold Space; the month plays out in the world for about 15 s). Orders are scarce: three signatures a month at tier 2. Everything else runs on standing orders. | Tension comes from choosing what to neglect. Anticipation comes from a release you have to hold. The payoff is a Flood you watch, not a summary screen you dismiss. 30-hour depth comes from the policy layer, not from more clicking. |
| **3. Resources live in a top bar of numbers** | The **Tideline**: a sky band showing the season ahead. Cash is a tide level with a dry line (runway). Contracts are gauge staffs at their deadlines. Rivals' estimates sit on the same staffs. | A number bar shows the present state. The decision is always about consequence: *will it be ready in time, and before them?* The Tideline answers that at a glance. |
| **2. Each system gets its own tab** | One vista. Systems sit where they physically are: compute in the hall at the harbour, models as fields on the water, contracts as clients' future infrastructure. A decision pulls in only the systems it touches. | No hunting through tabs. The value chain (ocean → fleet → data → GPU → models → contracts → cash) can be read in a single image. |
| **5. The ocean is seen top-down** | An oblique vista from your own harbour toward the horizon. | Depth in the picture carries meaning: near is owned and certain, far is unknown, and the sky above is the future. |
| **7. Model = progress bar; GPU = number** | Models are fields you can see (Tidewatch as current lines, Bedrock as a seabed mosaic); accuracy is how true and how grounded the field is. GPUs are 48 lit bays in a hall you own, plus rented racks drawn in dashes. | You see why option B is risky: the seabed is hatched as *inferred, not measured*. |
| **9. Contracts are a table** | A contract is a promise about a place: ghost turbines on Vesper Banks, a shipping lane through Halde, a cable route over Corran, plus a staff in the sky at its deadline. | Contracts become stakes you can see in the world, not rows in a table. |
| **10. Exploration clears a fog of war** | Unknown water is pale, not black, and carries faint dashed old-chart guesses that may be wrong. Measuring replaces a guess with a fact. | It matches the name: to fathom is to correct what you thought you knew, not to lift a curtain. |
| **6. Ocean = dark blue; tech = dark UI with cyan** | Daylight. The world gets richer in tone as the company learns it. | Light becomes a reward instead of a theme setting. |

Assumption 1 (the map is home) is bent, not broken. The world is still the stage, but it is a scene whose depth encodes ownership and time, with no panels over it.

## Design philosophy

1. **Play in the conditional tense.** The company sells forecasts, so the player runs it by reading and editing a forecast of their own company. Every surface shows what *will be if*. Each Flood is reality grading that forecast.
2. **A grammar of certainty, used everywhere.** Fact is upright type and solid line. Forecast is italic type and soft line. Estimate (rivals, unknown water) is a band, a dashed line or a ghost. Measured is solid colour; modelled is the same colour held back; inferred is hatched. When a forecast comes true in the Flood, its italic straightens into roman.
3. **Attention is the scarce resource.** A real director cannot touch everything every month. Pressures compete for your signature; the rest runs on policy you set. Progression is the growth of delegation, not of panels.
4. **Decisions are drawn where they act.** A fork never opens a modal. It draws three possible futures into the sea and the sky.
5. **Rivals telegraph.** As enemy intents do in a tactics game, rivals' likely next moves and estimated capability are always drawn, along with how sure you are of them.

## Spatial organisation

One continuous scene with four planes of meaning, and no panels:

- **Sky: time.** The past fades at the far left ("last month, as the tide went out"). The vermilion *now* line stands at Turn 14. The season runs right to turn 24, then fades. Cash is a body of water whose surface is the forecast. Gates (contracts) are staffs at their turns. Small marks note events (Kittiwake at sea, Bedrock v2 trained). The Tideline sits on the horizon line, literally *on the horizon*.
- **Horizon: the unknown.** Corran Trench, with its faint dashed guess contours, and Ember Ridge, a locked volcanic chain marked "opens at tier 3".
- **Sea: operations.** Halde Strait with Petrel's survey, Vesper Banks with Bedrock's seabed mosaic and the proposed wind farm, Shelf North with the glider swarm. Rivals sail here in their own ink.
- **Foreground: home.** Your yard: the compute hall, rented racks, the pier with Kittiwake under a gantry, and the harbour light on the mole, which is the company's emblem. The month's agenda and your order pennants sit on your own land. The decision in focus sits over open water on the right, joined to its place by a single leader line.

The camera can turn to face other quadrants and push in toward a region, which brings it near while the sky stays put. Later, forward bases (an outpost on the Banks, a tender at Corran) can become the foreground: owning more of the sea literally moves home outward.

## Player interaction

**Ebb (about 5 s, automatic, skippable).** The sky slides one turn left. Results land where they happened: survey lines ink in, coverage figures tick, a rival's purchase appears in the past-sky note. Forecasts that resolved straighten from italic to roman, and the ones that missed show their miss.

**Slack (untimed).** The vista is nearly still: streamlines crawl and gliders drift. *This month* lists the pressures the simulation surfaced. In the scene, four: Vesper Banks, GPU spot price, Kittiwake leaving dock, and AUV-3 at its depth limit (already signed). Selecting a pressure opens its fork. **Hover pencils** an option: the sea and sky redraw. **Click inks** it. **Sign** spends a pennant. You can unsign freely until release. Assets keep their standing orders unless an order changes them; standing orders are written next to the asset when it is selected. Keyboard: Tab through pressures, A/B/C to pencil, Enter to sign.

**Flood (hold Space for about 1 s; the month plays in about 15 s at 1x, up to 4x, or skip).** Ships run their courses, survey lines draw themselves, fields develop, the compute hall's bays pulse, and rivals' hidden moves are revealed in their ink. Interrupts can stop the tide (for example, AUV-3 loses contact) and present a small decision. When the tide turns, the next Ebb begins.

## Artistic identity

- **Materials.** Ink line, water wash, neutral paper-white land with faint relief (not cream, not parchment). The only gradients are atmospheric haze and one low sun quarter. The only shadow is a whisper under the hall. No glass, no glow (except the harbour light's own small halo), no grain.
- **Shapes.** Ships drawn in profile as legible unit silhouettes (hull, house, mast, A-frame for survey vessels). Vertical staffs for promises. Pennants for orders. The lantern for identity. Voronoi seabed cells. Long tapered streamlines.
- **Colour relationships.** About 90% neutrals and pale sea-glass, 8% sea tones, 2% signal. The player owns **vermilion**, used for our ships, our forecasts and the now line. Each rival owns an ink: **Abyssal deep indigo**, **Tidewright green**, **Meridian slate**. **Sea blue** means money (the tide) and serving compute; vermilion bays mean training. Seabed classes use muted earth tones. Known water gains tone; unknown water stays pale.
- **Type.** The Sofia Sans superfamily, vendored. Roman for fact, italic for forecast. Extra-condensed numerals for turns and option letters; condensed for projections in the sky. Sentence case throughout, no tracked capitals. Text sits on the world with cartographic halos, not in boxes.
- **Iconography (drawn in SVG).** Pennant (order), course glyph (fleet option), bay grid (compute option), splice (partnership), staff and bar (gate).
- **Motion.** Slack is almost still. Previews draw along their paths in about 300 ms (ink flowing, not fading). Release slides the sky one turn and sets the sea moving. Forecasts straighten into fact.
- **Sound.** Slack is lapping water and a low pad. Hover shifts the pad's harmony. The compute hall's hum follows GPU load. A rival closing in is a slow two-note engine motif whose tempo tracks their estimated arrival. Release is a rising wash. Clearing a gate rings a harbour bell.

## The ten systems

1. **Economic simulation.** Cash is the tide in the sky. Its surface is the forecast, contract payments are floods (+2.6M at turn 17 if won), and recurring revenue appears as gentle slope. The dotted *dry line* shows cash if every client stopped paying; where it reaches the floor is the runway (7 turns, or 5 under option B). Last month's flows (+0.48 in, −0.61 out: fleet 0.27, GPU 0.22, staff 0.12) sit in the past-sky, where they belong.
2. **Progression.** The tier adds signatures per month (3 at tier 2) and new kinds of standing order, so progression is delegation. Locked regions sit visibly on the horizon (Ember Ridge, tier 3). Forward bases move the foreground outward. Reputation 62 and tier appear under the company name.
3. **Exploration.** The sea's tone is its knowledge. Unknown water is pale with faint dashed old-chart guesses; measured water carries contours and colour. Pushing deeper means sending hulls toward the horizon. Surprises (the guess said 2,000 m, the AUV found 3,800 m) show as a guess line being replaced.
4. **Data acquisition.** Data is the visible marks: Petrel's survey lines (4 of 8 inked, the rest dotted), seabed sample points, glider tracks, AUV-3's transect. Selecting a region shows its six domains as one typographic row (bathymetry, currents, seabed, biology, acoustics, weather); the frame shows the two that matter ("seabed 38 · currents 71").
5. **AI model development.** A model is a field on the sea. Tidewatch is the current streamlines. Bedrock is the seabed mosaic, solid where measured, held back where modelled, hatched where inferred from compute alone. Shoal is a fish stipple. Accuracy appears on the gauge staffs where it earns money. Training makes the field develop during the Flood. Keys 1–3 isolate one model's field.
6. **GPU resources.** The compute hall is 48 bays on the façade: vermilion for training, sea blue for serving, empty for idle. The 16 leased units sit in a dashed rented rack. You allocate by painting bays. The spot price lives in the past-sky and in the agenda. Leasing more (option B) raises a hatched annex. Buying the 64-unit cluster would add a scaffolded wing for two turns.
7. **Commercial contracts.** Each is a place plus a staff: the turbine grid on Vesper Banks plus the turn 17 gauge (≥ 80, 2.6M), the shipping lane plus the turn 18 renewal gauge (≥ 80, 0.31M a turn), the cable route plus the turn 22 gauge (bathymetry ≥ 50, 1.4M; "14, no ship is going"). New bids arrive as staffs from the right edge of the sky.
8. **Rival companies.** Rivals are present in the world in their own ink, with telegraphed courses ("Abyssal ×2, heading for the Banks"). Their estimated capability is a band on the same gauge as yours, with last turn's estimate as a dashed ghost and an arrow ("up 6 since their 128 GPUs"). Each option previews their reaction. Market share is a single thin ratio line under the company name, not a leaderboard.
9. **Fleet operations.** Ships, AUVs and the glider swarm are drawn units with standing orders, courses and states: Petrel surveying Halde, Kittiwake in dock under a gantry, AUV-3 at its depth limit (already answered: held at 3,800 m).
10. **Turn-based decision-making.** Ebb, Slack, Flood. Pressures compete for scarce signed orders, previews are free, commitment is a signature, and release is a held gesture. Turn 14 of 36 is set in extra-condensed numerals at the top of the now line.

## Staging the Vesper Banks decision

The pressure tops *This month*. Opening it raises the fork over the open water to the right ("Vesper Banks wind siting… Abyssal is bidding…"), with a leader line to the Banks. Each option redraws four things at once:

- **A, divert Petrel** (the key frame). A vermilion course leaves Halde with turn ticks ("turn 15", "turn 16, on the Banks"), and a ghost Petrel and a dashed survey grid land on the Banks. Petrel's label adds "then leaves"; the unfinished Halde lines stay dotted. The sky shows the T17 gauge at **84** above the bar, with Abyssal's band around 82 just behind. The T18 renewal gauge drops to an *open* triangle at **79, renewal at risk**. Marks read "Petrel returns" at 16 and "Halde survey ends, 2 late" at 20. Vesper's label reads "seabed 38 → 64". The rival reaction is a ghost third Abyssal vessel coming from the east.
- **B, lease 32 GPUs** (`keyframe-2.png`). A hatched annex of 32 rented racks rises in the yard ("+32 leased at spot"). The Banks are hatched in vermilion as *inferred, not measured*. The T17 gauge becomes a span, **79–82, a coin toss**, straddling the bar. The tide drops to 4.4M and slopes faster, the runway moves to **5 turns** (in vermilion), and the +2.6M flood forks into a dashed branch: *only if Bedrock clears 80*. The rival reaction is "spot price +9%" at turn 16.
- **C, partner with Tidewright.** Green sample dots land on the Banks ("Tidewright's samples"), a dashed green arc carries "our Halde currents for their samples", and green streamlines copy our current field over Halde. The T17 gauge reads **83**, the flood shrinks to 6.33M (−25%), and the T18 renewal gauge gains a green band: *Tidewright bids, with our own currents*.

After signing, the consequences play out over later turns in the same language. Turn 15's Ebb reveals whether Abyssal really sent a third vessel. Seabed cells fill in from held-back to solid as Petrel's lines ink. At turn 17 the gauge resolves: the first company above the bar rings the harbour bell, and the forecast turns from italic to roman. Under A, turn 18 then tests the renewal at 79.

## Why it is not generic

The closest risks are an **editorial explainer graphic** (pale, inky, annotated) and **Frostpunk's forecast strip** combined with **Into the Breach's telegraphed intents**. It avoids being an infographic because the world is a perspective scene with drawn units, a home you own, weather and light, and because every annotation belongs to a decision you can act on now. There are no axes, legends or gridlines; the only scale is the client's bar on each staff. The borrowed game ideas are structural (a forecast that creates dread, telegraphed intent), but here they are fused into one image: the forecast *is* the sky over the world, and intents share a grammar with your own projections. Visually it avoids every §6 tell: no dark UI, no glass, no cards or tiles, no panels over the map, no tracked capitals, no sonar rings, no cream and serif, no Inter. The palette's single hot colour belongs to the player and nobody else.

## How it could fail

- **The sky could read as a financial chart.** If players parse the Tideline as "a graph" they will skim it, and the game becomes a spreadsheet with a nice background. It has to be tested with people who were never told what it is.
- **Perspective starves exploration.** The far sea, where the game's future lies, is the smallest part of the picture (Corran is tiny in the frame). Camera turns, push-ins and forward bases are needed and are not yet proven.
- **Orders can feel like arbitrary action points.** If pressures are badly generated or trivial, three signatures will feel like a nag or a cage. Standing orders must be good enough that neglect is a choice, not a punishment.
- **Flood fatigue.** 36 turns of 15-second Floods is about 9 minutes per season of watching. Skippable, but if players skip it, the payoff disappears with it.
- **Label density will not scale as-is.** At tier 4, with 10 ships and 6 regions, the current density would drown the scene. Level-of-detail rules (labels only for things in the open pressure, plus hover) are needed and not yet designed.
- **The certainty grammar is subtle.** Italic vs roman and solid vs hatched may be missed by players with low vision or dyslexia. It needs redundant channels: shape, a tooltip vocabulary, and a high-contrast mode. Several 13 px grey-on-pale-water labels already fail a strict contrast check.
- **The key frame shows Slack only.** The Ebb and the Flood, where most of the *feel* lives, are described here but not built.
- **Rival uncertainty needs an intel system to be honest.** Without one, the estimate bands are decoration. The game needs a way to learn about rivals (port sightings, bid leaks, shared data) for "≈ 82" to mean something.

## Wild alternate: The Score

The season is written as a conductor's score. Each asset is a staff (Petrel, Kittiwake, the hall, Tidewatch, Bedrock, cash, each contract) and each turn is a bar. Deadlines are rehearsal marks; rivals are staves in another hand. You compose commitments into future bars, and resolving a turn *plays* the bar: a playhead crosses it and the company is literally sonified. A healthy company sounds consonant, GPU starvation is a thinning string section, and Abyssal closing in is a motif growing louder in the bass. It is the most radical break with panels and End Turn, and sound becomes a real information channel. I rejected it because the ocean disappears into a secondary view, it is a Gantt chart in costume, and it asks for musical literacy. Its central idea survives here in the sky: the season as one line you read left to right.
