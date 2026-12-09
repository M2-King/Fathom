# Independent Design Critic: the four explorations

Scope: Soundings (art-director), Slack Water (experience-designer), Dead Reckoning (interaction-designer), Resolve (creative-engineer). The visual-designer folder is ignored because that run produced no direction.

Method. I read each proposal and its notes, then opened every PNG in every folder: AD 5, ED 3, ID 5, CE 3. I cropped details at 1:1 and judged the pixels against the prose. I also made extra renders, all under `design/02-critique/renders/`:

- `ce-hover-B.png`, `ce-hover-C.png`: Resolve's options B and C. The folder only shipped A.
- `ed-hover-C.png`: Slack Water's option C. The folder only shipped A and B.
- `notext-*-A.png` and `notext-contact-sheet.png`: the **no-text test**. Each frame is rendered in its option-A state with all type made transparent, which shows what the picture says without its captions. Slack Water's sky-band labels and one Resolve label survived the CSS override; everything else is gone.

Coordinates below are in 1920×1080 frame pixels, written as (x, y) or as x-range and y-range.

---

## Headline

None of the four is ready to be the game. All four come from the same moment of taste: a pale editorial explainer, with hairline leaders, sea-glass water, one vermilion accent, a column of A/B/C options and a black pill button. They differ in where the camera points, not in what the game looks or feels like. Two of them carry an idea worth protecting:

- **Resolve's epistemic rendering**: the world is drawn in the company's own confidence.
- **Soundings' world-embodied consequences**: the turbines go solid, the compute hall grows a leased gallery.

One of them (Slack Water) is the generic compromise, already built. The Director said "Lightness is not 'apply a white theme'". All four applied a pale theme.

---

## 1. Soundings (art-director)

Frames: `keyframe.png` (neutral), `keyframe-2.png` (A), `keyframe-2-b.png` (B), `keyframe-2-c.png` (C), `keyframe-small.png` (1366×768). Extra: `renders/notext-art-director-A.png`.

### Scores

| # | Question | Score | Evidence on screen |
|---|---|---|---|
| 1 | Want to play from one Steam screenshot? | **3** | The only frame in the set that works as an *image*: the moon arc across the sky, a high waterline at y≈280, the plumb-line comb over the Banks, the V of Corran Trench and the dark lamp hall at (140–440, 450–510). At capsule size, though, it reads as "ocean cross-section explainer". The lower-left 45% is a pale strata field carrying a 60 px "4.82M" and a typeset article. |
| 2 | A real game rather than software? | **3** | It is not software: no chrome, no buttons. It is not visibly *playable* either. The only affordance is the ring on the moon at (778, 65). The decision is a typeset A/B/C list at (490–850, 640–880). It reads as an illustration with captions. |
| 3 | Company ownership and strategic decision-making? | **4** | Orange means "ours" throughout: Kittiwake, Petrel, AUV-3, the gliders, the training lamps. The previews change the *world*. B grows a 32-lamp leased gallery under the Hall and turns 4.40M red. A makes the four turbines solid and slides a ghost Tidewright hull into Halde. C arcs exchange lines across the sky and grows Tidewright's far-shore block from 9% to 13%. This is the best world-level consequence staging in the set. |
| 4 | Fresh, light, mature, inviting? | **4** | Aerial-perspective water (sea-glass → grey-blue → lilac) under a warm horizon haze is genuinely calm and grown-up. Almost every value sits in the top third of the lightness range, though; only the Hall and Abyssal's hull are dark, so the frame floats. |
| 5 | Recognisable identity without the logo? | **5** | Identifiable from silhouette alone, even in the no-text render. No other direction manages that. |
| 6 | Deep gameplay (10 systems, 30+ h) without overload? | **2** | One transect is a one-dimensional map. Five regions already fill 1920 px. The surface strip (y≈180–290) already carries 6 hulls, 4 turbines, a cargo ghost, 3 far-shore towers and about 10 labels. Per-domain coverage is absent at season view: only "38%", "54%" and "9%" appear. Acoustics has no visual at all ("it is sound"). The bedrock column fits exactly one decision. |
| 7 | Comfortable over long sessions? | **3** | 11–12.5 px grey labels sit on sea-glass, e.g. "Halde currents 54% charted" at (900, 412). They drop to about 9 px in `keyframe-small.png`. The depth-axis labels on the right are near-invisible. |
| 8 | Structural or decorative creativity? | **4** | Structural: the shimmer is uncertainty (the candidate profiles at Corran, 1200–1300 × 600–1000), plumb lines are soundings, the sediment hatch is classification, the Hall plume is load, and section depth is both progression and AUV risk (the rated-depth line at y≈975). Decorative: the whale at (1508, 640), the lighthouse, the fish school, and moon-as-month naming. |

### Generic-AI tells and "must not resemble" failures

- **Infographic / textbook cross-section.** The depth axis on the right edge has tick labels from "200 fm" to "1200 fm" (x≈1840–1900). A sperm whale silhouette sits mid-trench, and a fish school floats over the shelf. That is the "ocean zones" poster grammar, close to *children's educational* territory. The proposal calls the whale "for scale". On screen it is wallpaper.
- **Editorial web page / corporate site.** The ledger at (40–300, 600–815) is a hero-stat block: "Lantern Deep", a subtitle, a 60 px "4.82M", then small print. The decision at (490–850, 485–940) is a kicker ("Wind consortium bid · rival bidder…"), an italic headline, a standfirst and a list. That is a newspaper article set into rock.
- **Close to §6 "cream paper + serif + rust".** The ground is a cool grey-green rather than cream, but a pale ground with Newsreader italic headlines and orange-red figures and letters (A/B/C, "−0.61 out", "7 moons") reads as an editorial paper page in the lower-left quadrant.
- **KPI tile.** "4.82M" is a hero KPI with its border removed.
- **Legibility bug.** The client's ghost cable route starts at x=1270, exactly under Tidewright's green hull (`main.js`, `pts = [[1270, WL + 2]]`). It reads as *Tidewright's* line descending into the trench toward AUV-3.
- **A claim you cannot see.** "Abyssal's graphite harp of soundings" over the east Banks cannot be told apart from Lantern Deep's white plumb lines at full frame.
- **Sonar ring.** There is a breathing ring around AUV-3 at (1440, 1008). It is minor, and the proposal admits it.

### Strongest reasons it could fail on Steam (ranked)

1. **It reads as data journalism, not a game.** At thumbnail size, a pale labelled cross-section with a whale and a depth axis is an explainer graphic. Nobody wishlists an explainer.
2. **A single transect cannot carry 30 hours of spatial strategy.** There is no lateral geography, no crossing routes, no adjacency, no flanking. The game risks shrinking to "scroll right to go deeper". The proposal admits that 15 regions become a long scroll.
3. **The management layer is a page.** The bedrock holds a hero numeral, a headline, body copy and a list. Add a second simultaneous decision, or a tier-4 economy, and it turns into a web article under a hero banner.
4. **The business world is squeezed into a strip about 120 px tall.** Ships, clients, rivals and pennants all compete above the waterline. Label collisions are guaranteed by the composition, not just by this execution.

### Idea versus execution

The execution is the strongest of the four: hull silhouettes, turbines and aerial perspective are close to shippable illustration. **Fixable:** the text column, the ledger block, label density and type size, the poster tells (whale, fm axis), the empty ground, and the cable/Tidewright collision. **Baked into the idea:** the world is one-dimensional; the section is the native language of textbooks (light and life can fight it but never fully escape it); and the business world is confined to the surface strip. The no-text render shows a further problem: with captions removed, the world still carries some consequences (solid turbines, a ghost Petrel), but the decision itself vanishes. All that survives is a single orange dot at (240, 320).

### Contract check

All 10 systems are present, and nothing unrelated is invented (moons are a relabel of turns). Gaps:

- Acoustics has no visual encoding.
- Per-domain coverage by region is missing at season view.
- Market share is reduced to three tiny labels on far-shore towers.
- The 64-unit cluster purchase is not on screen.
- **Talent** (rivals race for "contracts, regions and talent") is absent.

The Vesper Banks decision honours all six consequence types in all three states:

- **Cash**: B shows 4.40M in red; C shows a 1.95M payout in red.
- **Timeline**: "18 shipping renewal at risk" turns red on the arc.
- **Accuracy**: pinned to moon 16 or 17 on the arc.
- **Knowledge**: sediment gaps fill (38→66% under A, 63% under C) or go hatched (B).
- **Rival reaction**: a Tidewright ghost moves in (A), Tidewright grows 9→13% (C). B is weak: only the sentence "Abyssal can outspend you here".
- **Future**: turbines solid or ghosted.

### Verdict: KEEP ONLY IF

1. **The decision leaves the bedrock page.** You choose by acting on the three source objects (Petrel's bow, the Hall, Tidewright's hull), and each option's text collapses to a caption of two lines at most. Done means the no-text render still shows a decision.
2. **Prove the map before any polish.** Deliver a tier-4 frame (at least 8 regions, 8 hulls, 2 open matters) and a real answer for lateral geography, such as a camera that swings from section to oblique plan, or branching sections.
3. **Strip the explainer tells.** No fm axis, no whale, no fish school as ornament. Give the frame a value anchor: a darker, richer ground or foreground band so it is not entirely high-key.
4. **Fix legibility.** Add a label level-of-detail system and a 14 px floor for anything that must be read. Separate the client's cable from Tidewright's hull. Make Abyssal's soundings differ by shape, not tint.
5. **Render the payoff.** Show the moon release (the month time-lapse) as a key frame, not as prose.

---

## 2. Slack Water (experience-designer)

Frames: `keyframe.png` (A), `keyframe-2.png` (B), `keyframe-small.png`. Extras: `renders/ed-hover-C.png`, `renders/notext-experience-designer-A.png`.

### Scores

| # | Question | Score | Evidence on screen |
|---|---|---|---|
| 1 | Steam screenshot | **2** | The top 30% (y 0–330) is a cash area chart with a labelled x-axis "11 … 24" and flagged staffs. The rest is a pale, near-uniform cyan wash in which the hero object, the Vesper Voronoi mosaic, is about 420×110 px. At thumbnail size it is an annotated coastal map. |
| 2 | Real game, not software | **2** | A three-zone dashboard with its borders erased: a header chart; a left agenda with hollow-circle bullets at (55–360, 640–860); a right detail column with A/B/C, a near-black "Sign A" button at (1388–1490, 922–970) and a "Space" keycap. |
| 3 | Ownership and strategy | **3** | The home harbour, the compute hall, the order pennants and the "This month" agenda read as a CEO's month. The previews are complete. But the hall is a waffle chart printed on a box at (25–415, 925–1010). |
| 4 | Fresh, light, mature, inviting | **3** | Light and calm, but drained: no light direction, blank land, a flat sea. It reads as unfinished rather than airy. |
| 5 | Identity without logo | **2** | Same palette and line language as the other three. The only ownable moment is the extra-condensed "Turn 14". Without type it is any pale map. |
| 6 | Depth without overload | **3** | Standing orders and delegation are a real scaling answer *in prose*. The frame is already at label capacity at tier 2, and Corran (1435, 390) and Ember (1010, 380) are tiny type in the far haze, exactly where exploration should live. |
| 7 | Long-session comfort | **3** | Calm, but 13 px grey italics on a pale ground, and the sky chart has to be *read* every turn. |
| 8 | Structural vs decorative | **2** | The turn rhythm (Ebb / Slack / Flood) is structural but invisible in a still. The picture is a chart over a backdrop. The proposal says "There are no axes, legends or gridlines"; the frame has a baseline with tick labels 11–24. |

### Tells and failures

- **Admin dashboard.** Header chart plus left list plus right detail around a map: the layout is the dashboard, even without boxes.
- **SaaS.** The black "Sign A" button with a flag icon, the "Space" keycap, a to-do list of hollow circles, and "2 of 3 orders left" (a usage meter).
- **Infographic.** The compute hall is a waffle chart (40 vermilion + 20 blue + 4 hollow squares) on an isometric box. The market-share stacked bar with a legend sits under the company name at (55–360, 100–125).
- **Mixed projection that reads as a board or children's map.** Profile-view boats sit on a near-plan sea, with a lighthouse halo at the end of the mole (885, 885) and glider dashes scattered like confetti. The "oblique vista from your harbour toward the horizon" is not visible: there is no horizon, because it is hidden under the chart band.

### Failure reasons (ranked)

1. **It is the generic compromise, already built.** World below, forecast chart above, agenda on the left, decision on the right, a black pill to commit. A Steam viewer sees a management dashboard over a pale map.
2. **The "sky" is a financial chart.** The proposal's own top risk is fully realised. Players will skim it, and the game becomes a spreadsheet with a nice background.
3. **No visual identity.** With text removed (`notext-experience-designer-A.png`), what remains is a chart strip, a waffle box and a pale coast.
4. **It bolts on a mechanic.** A quota of three signed orders per month at tier 2, standing orders, progression-as-delegation, Flood interrupts, forward bases and a rival-intel system together redesign the game's economy *through the UI*. If pressures are weak, the quota is a nag; either way it is the Director's call, not an art direction's.

### Idea versus execution

The idea is a pacing model, not an art direction: it could sit under any of the other three. The execution is the weakest in the set. **Fixable:** the drained sea, the unresolved perspective, the size of the hero. **Baked:** "forecast in the sky" can only ever be a chart strip above a map, and the composition is a dashboard by construction.

### Contract check

All 10 systems are named, but several are only words:

- Shoal's fish stipple and Tidewatch's streamlines are barely visible.
- Weather and acoustics are absent.
- Only three coverage figures appear.
- Talent is absent.
- The Tideline shows turns 11–24 of a 36-turn season.

Invented mechanics are listed above. The Vesper Banks staging is complete (route and ghost Petrel; gauge 84 against Abyssal ≈82; renewal gauge at 79; cash, runway and a dashed "only if" flood for B; green samples, a payout −25% and "Tidewright bids with our own currents" for C). It is delivered mostly in 13 px italic captions.

### Verdict: KILL

Salvage into the shared spec, not the look:

- The three-beat turn: plan, then a held release, then the month watched in the world.
- Forecast type that straightens from italic to roman when a forecast resolves.
- The Vesper Voronoi seabed mosaic (solid, held back, hatched), the best single world object for this decision in the set.
- The order quota only if the Director sanctions it as a mechanic.

---

## 3. Dead Reckoning (interaction-designer)

Frames: `keyframe.png` (A, mid-hold), `keyframe-2.png` (B), `keyframe-3-optionC.png`, `keyframe-4-committed.png`, `keyframe-small.png`. Extra: `renders/notext-interaction-designer-A.png`.

### Scores

| # | Question | Score | Evidence on screen |
|---|---|---|---|
| 1 | Steam screenshot | **2** | Orange S-curves through teal bands, under a line chart. It is graphic and memorable, as a forecasting app. The proposer's own words: "a stranger may file it under spreadsheet game". |
| 2 | Real game, not software | **1** | It is software through and through: an app header with a logo mark and status line at (55–600, 30–50); a date pill "14" on a ruler; an H1 headline "Win Vesper Banks before Abyssal does" at (56–430, 130–205); bullets with coloured dashes; a near-black pill CTA with an infinity icon, "Hold to send Petrel"; a "This turn" task list with right-aligned "open" statuses; an "Esc · Menu" keycap. Remove the teal and it is a project tool with a forecast chart. |
| 3 | Ownership and strategy | **4** | The clearest strategic decision in the set. Bedrock's thread clears the 80% post at 17 with a tick; Tidewatch's thread is crossed at 18; Abyssal's estimated thread races to the same bar; Petrel's line lifts from Halde to Vesper and back ("done on 20, not 18"). Ownership is weaker: the company has no *place*, it is a chart. |
| 4 | Fresh, light, mature, inviting | **3** | Luminous air and mature restraint, but not inviting. The strata are flat teal bands overlaid with horizontal scanline hairlines and diagonal hatching across about 60% of the screen. |
| 5 | Identity without logo | **3** | Recognisable (orange Marey curves on teal strata), but as a chart style. |
| 6 | Depth without overload | **4** | Focus-as-thickness is a genuine scaling model (keyframe-2 shows the compute lane swelling), and the time axis absorbs any number of deadlines. But at tier 2 the model band already tangles 7–9 dashed threads around the 80% line (`keyframe-3-optionC.png`, 740–1880 × 235–275). |
| 7 | Long-session comfort | **3** | The highest reading load in the set: 12.5 px callouts, scanline texture and tangled dashes. Calm colour cannot offset that over 30 hours. |
| 8 | Structural vs decorative | **5** | Every element is load-bearing: x is time, lane height is attention, a line is an order, a hold is commitment, fraying is uncertainty. |

### Tells and failures

- **SaaS / project-management software.** Everything in the left column listed above, plus the app header bar and the ruler pill.
- **Scientific monitoring terminal.** Scanline hairlines across every water stratum (470–1920, 430–1030), hatched "uncharted" water, the dot-matrix compute glyph at (610–725, 395–410), and an "80%" reference line labelled at the right edge (1873, 262).
- **Chart and infographic.** A turn axis (12–23) with tick labels, line threads, a Marey train graph.
- **Claims you cannot see.** "Painted strata with depth, sand on the banks": the strata are flat bands with one faint beige stripe. "Ember Ridge: basalt columns and a single ember seam": the code draws them, but on screen it is a dark 25 px band with an orange squiggle (y≈1055). Region order is chart order, not geography: Shelf North sits *between* Vesper and Halde, so Petrel's transit line crosses Shelf North on its way.

### Failure reasons (ranked)

1. **"Spreadsheet game."** A time-by-lane sheet is a chart, and it is the home screen. Steam audiences will bounce before they discover that the lines are controls.
2. **The ocean stops being a place.** Exploration, the frontier and "the unknown" are reduced to a known-line inside a band, and the "dive" view that would restore place is prose only.
3. **Marey literacy and reading load.** Time on x, region on y and S-curve transits, with 12.5 px callouts on top, put this beyond most strategy players in hour one, and tire everyone by hour twenty.
4. **A forecast-first game can feel solved.** If the projections are accurate, running time is a formality; if they are wrong, trust breaks. The proposer names this risk and the frame cannot answer it.

### Idea versus execution

The execution is precise and well iterated; its decision legibility is the best in the set, and `keyframe-4-committed.png` cleanly drops the unchosen futures. **Fixable:** the left column, the scanlines, the thread tangle, the volume of text. **Baked:** time on x with stacked lanes *is* a chart; Marey literacy is a cost the game must pay; the ocean is demoted to rows. Those baked weaknesses are the ones that decide a Steam page.

### Contract check

All 10 systems are present. Gaps:

- Data is reduced to one known-line per stratum (the lead domain).
- Weather and acoustics are absent; biology appears only as a Shoal thread.
- Market share is hidden in a dossier.
- Talent is absent; the cluster purchase is not drawn.

**Invented mechanics:**

- "Run to the next fix": time auto-advances through quiet turns, which changes the "each turn is a set of decisions" contract.
- Forecast-horizon length as a tier unlock.
- "Reckoning": forecasting accuracy as a rewarded skill.

All three need the Director's sign-off. The Vesper Banks staging is the most complete in the set: every consequence type is placed where it lands, and each option carries a rival reaction ("Abyssal turns to the cable route"; "Abyssal answers with its 128 GPUs, reaches the bar first, on 16"; "expect Tidewright at the next renewal").

### Verdict: KEEP ONLY IF (as a test, not a favourite)

1. **Delete the left column.** The decision is made *on the sheet*: grab Petrel's line, drag compute strings, pull the Tidewright thread. If the decision cannot be made without the column, the idea has failed.
2. **The strata become places.** Each band shows its real seabed profile, hulls and life at legible scale; no scanline texture; geography readable.
3. **One bold thread per open matter.** Everything else ghosts to hairlines, with no tangle at the bar.
4. **Render the run.** Show time advancing, ink settling and ships sailing their lines. It is this direction's only possible spectacle.
5. **Gate.** Shown without context, five people out of five must say "game", not "app". If it fails, kill it and transplant its *rules* into the winner's timeline: consequences pinned to the turn they land, fraying for uncertainty, rival threads racing to the same bar, pencil then ink. Transplant the rules only, not the sheet.

---

## 4. Resolve (creative-engineer)

Frames: `keyframe.png` (neutral), `keyframe-2.png` (A), `keyframe-small.png`. Extras: `renders/ce-hover-B.png`, `renders/ce-hover-C.png`, `renders/notext-creative-engineer-A.png`.

### Scores

| # | Question | Score | Evidence on screen |
|---|---|---|---|
| 1 | Steam screenshot | **2** | The only 3D world in the set, but the frame reads as a GIS application: a legend row at (560–1420, 45–60), a "Lens" row of six percentages at (560–1255, 80–95), and an inspector column (1448–1868) with a thumbnail, a line chart and a CTA. Measured areas render as terraced teal slabs with striated walls (Shelf North, 390–1370 × 200–370), which reads as a heightmap tech demo. A white void wedge left of centre (440–640, 560–760) looks like a render bug. |
| 2 | Real game, not software | **2** | Same evidence as Q1, plus the hulls: they are 20 px pill icons (Petrel at (230, 440), Kittiwake at (690, 268)), not the "crafted hulls at true heading" the proposal claims. |
| 3 | Ownership and strategy | **3** | The commission frame draped on Vesper, together with the "Deliverable today" loupe, makes *the product* concrete better than any other direction. The company itself is a header block and some vermilion pills, with no home. |
| 4 | Fresh, light, mature, inviting | **3** | Celadon glaze on paper is fresh and calm, but pencil isolines on warm paper with Newsreader italic names and vermilion accents is a modernised Admiralty chart (the proposal cites "19th-century Admiralty fair sheets"). The stipple reads as noise. |
| 5 | Identity without logo | **3** | Glaze plus stipple is ownable in a 400 px crop (the loupe at 1448–1868, 240–390). At screen scale it is a GIS scene. |
| 6 | Depth without overload | **4** | A plan view supports lateral geography and any number of regions. It is the **only** frame that shows all six data domains' coverage on screen (the lens row), and epistemic states scale cleanly. But the single-decision column and the three-up Lab row will not hold 3 open matters or 8 models. |
| 7 | Long-session comfort | **3** | The ground is quiet, but large stipple fields, 11.5–12.5 px type (about 8.5 px at 1366, by the proposal's own 0.71 scale) and a dense right column are fatiguing. |
| 8 | Structural vs decorative | **5** | The rendering technique is the game state. The rule "if you could turn the effect off and lose only mood, the effect is not allowed" is the best stated principle in the set. |

### Tells and failures

- **GIS / scientific monitoring terminal.** Legend swatches with definitions ("Modelled · a dot per model sample"); a "Lens" filter row (a tab bar, despite "no panels"); a race chart with a 70/90 y-axis and a legend at (1448–1860, 440–560).
- **SaaS.** The inspector is a product-detail panel: italic H1, bold subhead, paragraph, thumbnail, chart, radio-lettered options, and a pill CTA "Resolve turn 14 →" with an arrow.
- **§6 "grid of identical cards with an icon, a title and a stat".** The Lab is three circle swatches, each with an italic name, a one-line description and a big percentage, at (55–850, 800–870): the card triad with the containers removed. The proposal's own words, the Lab "floating over the unknown south", describe a floating panel.
- **Progress bar.** Compute is a segmented bar at (130–520, 890–905). That is exactly the "GPU is a number or a progress bar" reflex the proposal claims to break.
- **KPI.** A 46 px "14 / 36" at bottom left, and a market-share stacked bar with legend dots (the same device as Slack Water).
- **Vintage nautical chart / cream paper with serif and rust.** Pencil isolines on warm paper, italic serif place names, vermilion accents.
- **Close to the low-poly student project.** The terraced extrusion walls on every measured slab.

### Failure reasons (ranked)

1. **It reads as bathymetry software.** A 3D scene with a legend, a lens bar and an inspector panel will be filed as a sim tool, not a game.
2. **The core encoding is invisible at glance scale.** Sample agreement and dot density are subtle. In `ce-hover-B.png` the world barely changes: the compute bar turns red and the loupe gets a little denser. Option B's whole lesson, "more confident, still wrong", cannot be seen at full frame.
3. **The first hour is the emptiest image.** The proposal says "a new game is almost white". The screenshots that sell the game come from the opening hours, when there is least to draw.
4. **The simulator breaks the decision.** Its numbers drift from the shared baseline: runway 8 turns instead of about 7; under B, runway 6.5 instead of about 5, and Bedrock 79–84% instead of 79–82%; "shipping lost T18" instead of "at risk". It also invents a Pilotage contract (0.17M per turn) and an automatic "tier 3: Ember Ridge opens" outcome. Worst, option C dominates: cash at turn 22 is 5.86M under C, against 5.47M under A and 3.02M under B. A dominated dilemma is no dilemma.
5. **Performance is unproven.** Main-thread bakes take 1.0–1.4 s per option and 3.2 s for the world, and the render runs at 396 ms per frame on SwiftShader. The GPU frame cost is an estimate, not a measurement.

### Idea versus execution

The idea is the best in the set; this frame is the furthest from its own idea. **Fixable:** nearly all of the visual layer: the dashboard frame, the icon hulls, the terracing, the void wedge, the sim drift and the bake times. **Baked:** an "estimate of the ocean" leans toward scientific visualisation; the early game starts near-empty; and the main signal, sample agreement, is inherently quiet and needs a second, louder channel (motion, shimmer or hue).

### Contract check

All 10 systems are present, with the best data-domain coverage of the four. Talent is absent. The invented contract, the invented auto-tier-up and the baseline drift are listed above.

The Vesper Banks staging:

- **A** is visible in the world: Petrel moves to the Banks, an Abyssal hull appears in Halde, and spine events appear.
- **C** is visible: cobalt survey stripes cross the commission frame, and the Halde transects tint blue.
- **B** is visible only in the compute bar and the loupe. Its rival reaction is an outcome label ("wind siting lost to Abyssal"), not a move.

### Verdict: KEEP ONLY IF (the idea, not this frame)

1. **Throw out the dashboard.** No legend row, no lens text-tab row, no Lab triad, no segmented compute bar, no inspector with a chart and a CTA. Stage the decision on the commission frame in the world, and put time in the world too.
2. **Make the epistemic encoding read at 480 px wide and in motion.** Measured, modelled and assumed must be distinguishable at that size, and B's "more dots, same blind spots" must be visible at full frame without the loupe.
3. **Crafted vessels with real silhouettes.** The relief must look sculpted, not extruded: remove the terraced walls and the white wedge.
4. **Re-sync to the baseline.** Make sure no option dominates; remove the invented contract and the auto-tier-up unless the Director sanctions them.
5. **Replace the pencil-on-warm-paper, italic serif and vermilion stack.** The "assumed" state needs an identity that is not a vintage chart.
6. **Answer the near-white opening hours** with a frame from turn 1.

---

## 5. Convergence check

These are four directions with one look and one interaction pattern.

| Shared trait | Soundings | Slack Water | Dead Reckoning | Resolve |
|---|---|---|---|---|
| **Palette.** Pale off-white or grey-green ground, sea-glass→teal water, one vermilion/orange "us", indigo/plum/violet Abyssal, green or blue Tidewright, slate ink | yes | yes | yes | yes |
| **Register.** Data-journalism explainer: hairline leaders, labels set on the world, no containers | yes | yes | yes | yes |
| **Type.** Sentence-case grotesk with tabular figures | Schibsted + **Newsreader italic** names | Sofia Sans | Bricolage + **Instrument Sans** | **Instrument Sans** + **Newsreader italic** names |
| **Decision.** A/B/C list in a column: letter, bold title, grey consequence line, hairline rules | (490–850) | (1388–1865) | (56–448) | (1448–1868) |
| **Near-black rounded CTA** at the foot of that column | – | "Sign A" | "Hold to send Petrel" | "Resolve turn 14 →" |
| **Identity block.** "Lantern Deep / Regional operator · tier 2 of 5 · reputation 62" | in the ground | top-left + share bar | top-left | top-left + share bar |
| **Season line** with deadlines at 17/18/22 and cash-as-runway | moon arc | "Tideline" | ruler + "tideline" | season spine |
| **Commit gesture** | hold the moon | hold Space | hold button | button |
| **"Uncertainty, not fog"** | shimmer | dashed old guesses | hatching / fraying | isolines + stipple |
| **Option B = "guessing harder"** | hatched guesses | "inferred, not measured" hatching | "no new seabed data" | "more dots, same blind spots" |
| **Contract = the client's ghost infrastructure** | ghost turbines | ghost turbines | posts | commission frame |
| **Compute = a grid of lit units** | 64 lamps | 48-square waffle | dot matrix | barcode bar |
| **Vermilion survey hull in profile with an A-frame** | yes | yes | yes | (pill icon) |

**Secretly the same idea.** Soundings and Resolve are one idea, "the world drawn in the company's confidence", in two projections: section versus oblique plan. Slack Water is Soundings' world-forward stance plus Dead Reckoning's time band, which makes it the merge. Dead Reckoning is the only structural outlier, and it still shares the decision column and the CTA.

**The shared weaknesses** (see `renders/notext-contact-sheet.png`):

- **Every consequence is ultimately a caption.** With text removed, only Soundings is still a picture, and in all four the *decision itself* disappears.
- **All four stage only the planning state.** None renders the payoff: the month time-lapse, the Flood, the ink run or the re-bake. A turn-based game sells on its resolution moment.
- **There is not one human being in four frames.** No crew, no rival principal, no client face. "Rivals race for … talent" has nowhere to live in any direction.
- **All four are pale themes.** The Director wrote "Lightness is not 'apply a white theme'".

**Why they converged.** §6 banned dark navy, glass, cards, tiles, cream-and-serif and tracked mono. What is left over is pale grey-green, sea-glass, one warm accent, hairlines and sentence-case grotesk. That leftover is now the generic. Four specialists did not *choose* this look; they arrived at it by elimination.

## 6. Are there three substantially different directions?

**No.** By philosophy there are two:

- **The world as knowledge**: Soundings and Resolve.
- **Time as the board**: Dead Reckoning.

Slack Water is their compromise. By identity and interaction there is one: the same palette, type register, decision column, preview-on-hover and hold to commit. Different camera angles on the same tasteful explainer are not three directions.

**What is missing** is a direction whose identity does not come from pale editorial annotation. It should be:

- **object-led and tactile**: you handle things rather than read them;
- **full value range**: light, but with real darks and real material;
- **spectacle where it counts**: the resolution of a turn is the hero image;
- **inhabited**: people (crew, a rival's principal, a client across a table) give the company and the rivals faces, which also gives "talent" a home.

The strongest unexplored candidate was proposed twice and rejected twice for production cost, not for being wrong. It is Soundings' H1 "Model Room" and Dead Reckoning's wild alternate "The Plaster Basin":

- the basin is a white plaster relief under a sun that moves one hour per turn;
- the player sets ships and compute down as tokens by hand;
- consequences are projected onto the plaster as coloured light;
- rivals' tokens are moved by an unseen hand between turns.

It is light without being a white theme, tactile, unmistakably a game, and its turn resolution is a cinematic moment. Resolve's WebGL relief shows the technology is in reach.

Commission it with a **counter-brief**:

- Banned for this direction: off-white plus sea-glass plus vermilion, hairline annotation, the A/B/C column and the black pill button.
- It must pass the no-text test.
- It must deliver a resolution frame.
- It must avoid the cosy diorama and low-poly looks.

A second, smaller gap: people. Slack Water's rejected "Watch Meeting" (department heads arguing the three options) is the only idea in the set that gives the decision voices.

## 7. Ranking

1. **Soundings (art-director)**: the best identity and the best world-embodied consequences. Its risks are baked (a 1-D map, the explainer register) but it is the only frame that is already an image.
2. **Resolve (creative-engineer)**: the best idea in the weakest-looking frame. Everything wrong with it is visual and fixable except subtlety, which needs a second channel.
3. **Dead Reckoning (interaction-designer)**: the best decision legibility and the most structural design, but it is software by construction. Prototype it only as a pass/fail test.
4. **Slack Water (experience-designer)**: the generic compromise, already built. Kill it; salvage the pacing.

**The single most promising core idea is epistemic rendering.** The world is drawn in the company's own confidence:

- **measured** is crisp;
- **modelled** is a visible guess, whose *density compute buys* and whose *correctness only data buys*;
- **assumed** is a prior, never fog.

It sits most completely inside Resolve (the weakest-looking frame) and most beautifully inside Soundings (the shimmer of candidate seabeds, and B's "guessed harder" hatching). It unifies six of the ten systems in one visual rule:

- exploration;
- data;
- models;
- GPU;
- contracts (a region that must be resolved to a confidence by a date);
- rivals (their tracks resolve your water too).

It makes option B's trap visible without a sentence, and it is the literal meaning of *fathom*: to measure and to understand. Whatever goes forward should carry this rule. The rule is the asset, not either frame.

## 8. Warning to the Creative Director: the generic compromise

These merges will be tempting. Each one dilutes everything:

1. **"Soundings' section + Dead Reckoning's threads in the sky + Resolve's stipple in the seabed."** This is the everything-merge: a cross-section poster with a Gantt chart above it and noise below. Three ideas at half strength, all delivered by captions.
2. **"Slack Water as the reconciler."** It already *is* the merge (world below, forecast chart above, agenda left, decision right, black pill to commit), and it is the weakest frame. If a merged prototype starts to look like Slack Water, stop.
3. **"Resolve's 3D relief as the map, with Soundings' styling."** That gives a pretty GIS: a map with panels around it, which brings §4.1 and §4.2 back in the door.
4. **"Dead Reckoning's sheet as a planning tab or overlay."** That reintroduces a tab (§4.2) and two home screens. Take its *rules*, not its sheet.
5. **"Keep the shared palette and type, since everyone agrees."** The agreement is the negative space of §6, not validation. It is the new generic.
6. **"Keep the A/B/C decision column, it's proven."** It is the one element every direction failed to break. Merging will entrench it as a modal sidebar with a black pill button.
7. **"Keep the order quota and the auto-advance."** These are mechanics changes smuggled in through UI proposals. They are the Director's call.
8. **"Hold to commit everywhere, so it's our identity."** It is a gesture, not an identity. Shared mechanics must not stand in for a direction.

What should carry forward instead:

- **one world rule**: epistemic rendering;
- **one turn rhythm**: plan, then a held release, then the month watched in the world;
- **one projection**, chosen by prototype rather than blended;
- **one genuinely new direction**: the tactile relief, commissioned against the counter-brief above, so the shortlist contains real alternatives rather than four camera angles on one explainer.

None of the four did what the Director asked for in "you have permission to surprise me". They are four careful answers to §6.
