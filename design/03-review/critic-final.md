# FATHOM: comparative review for the decision gate

Independent Design Critic. Directions reviewed: `soundings`, `model-room`, `clear-water`.

I opened every shipped shot of all three directions and judged them from the pixels, measured against the mandate in `design/00-brief.md` §1. I also rendered extra frames where the shipped set could not answer a question. My renders are in `design/03-review/renders/panel/critic-*.png`:

- `critic-mr-notext-overview.jpg` and `critic-cw-notext-overview.jpg`: true do-nothing overviews with no text. In Model Room and Clear Water the shipped `notext.png` is preview A, as their READMEs say, so it cannot serve as a baseline.
- `critic-cw-camtest-previewA-notext.jpg` and `critic-cw-camtest-resolved17.jpg`: Clear Water with its home camera pushed forward (`&cam=-120,330,900,-80,0,-2600`) so the quay and hall leave the frame.
- `critic-capsule-sheet.jpg`: four frames from each direction cropped and scaled to the 460×215 Steam main capsule.

**How I measured legibility.** I counted the share of pixels whose largest channel changes by more than 48/255 between a no-text decision frame and the no-text do-nothing frame. The bar I used for "readable from the world at a glance" is 4% or more.

| Direction | Option A | Option B | Option C | resolved-17 vs month 14 |
|---|---|---|---|---|
| soundings | 0.60% | 0.44% | 0.47% | 12.49% (mostly the veil lifting) |
| model-room | 1.11% | 1.22% | 0.97% | 7.82% |
| clear-water | 0.73% | 1.92% | 0.46% | 13.36% |

No direction makes a strategic choice readable from the world before it is taken. The payoff is visible in all three; the choice itself is not visible in any of them. This is the main shared weakness and it matters for the ranking below.

The simulation is identical in all three (`fathom-sim.js` hash `9283b19c…9125`), so every difference below comes from presentation and interaction.

## 1. The eight questions

Scores run from 1 to 5. Each cell gives the score and the pixel evidence.

| # | Question | soundings | model-room | clear-water |
|---|---|---|---|---|
| 1 | Would a player want to play after one Steam screenshot? | **2**. At capsule size every frame reads as a data-journalism cross-section: off-white sky, sea-glass water, vermilion, italic hairline callouts. That is an infographic or poster, which the brief excludes. `swung.png` is the best frame and it still reads as an illustration. | **2**. The overview reads as an ocean model in a tank on a bench in a white showroom, i.e. a museum exhibit. Only `system-data.png` (carved relief through resin) is a desirable image, and it shows no play. | **3**. This is the only direction whose capsule reads as a world you would want to sail in: sunlit turquoise shelf, islands, volcanic stacks. It is held back from 4 because every shipped home frame opens on a grey slab quay, a hall that looks like bleachers and a white toy Kittiwake. My forward camera crops them out and reaches 4. |
| 2 | Does it read as a real game rather than software? | **3**. The order grammar (drag a hull's bow, drag the stay grip along the moon arc) is the best interaction in the project. But the frame is an annotated diagram with about 25 labels. | **3**. The pieces are tactile (glass means "if", enamel means committed). The rail of 20–40 px consequence objects and the cabinets look like a product configurator, and Mona Sans adds a software tone. | **4**. The turn is played by moving hulls through a place, and the interaction layer is the most complete: hold-to-commit gate, ink on commit, month-15 verbs, rival lenses. The centred headline paragraph in the sky is the remaining software tell. |
| 3 | Does it communicate company ownership and strategic decision-making? | **3**. Our hulls, the bays and the veil lifting carry ownership. The no-text options differ by about 0.5%, and the plan view of rivals is a GIS basemap. | **3**. The Banks show the clearest per-option signal (cobalt stripes and turbines for A, cobalt plus Abyssal hulls for B, green for C). But B reads as "more knowledge" rather than a bet, and the room never grows as the company grows. | **4**. `late.png` shows knowledge as territory: our clear water next to everyone else's pewter. It is the only frame in the project that meets the Director's yardstick of reading the competitive position from the world. Decisions still sit at 0.46–1.92%. |
| 4 | Is it fresh, light, mature and inviting? | **3**. Fresh, light and mature. It invites reading rather than play, and the right fifth is a flat Ember veil hatched like a CAD drawing. | **2**. Light and mature but sterile: white glare walls, kitchen-like cabinets, a bench of blank primitive bricks. The register is a corporate showroom. | **4**. The freshest and most inviting palette here. The calm pewter of the unknown water keeps it mature rather than resort-brochure. |
| 5 | Is the identity recognisable without the logo? | **4**. The sea-glass cross-section with vermilion hulls and the breathing posterior shimmer is unmistakable, though it is recognisable as a genre (explainer graphics). | **3**. The carved resin relief is distinctive. The showroom around it is generic. | **3**. The clarity front (measured water clear, the rest pewter) is a distinctive idea, but at a glance the cream stair-stepped edge reads as surf foam and the patches read as shoals. Until that is fixed it looks like any sunlit archipelago game. |
| 6 | Can it carry deep gameplay (10 systems, 30+ hours) without overwhelming? | **3**. The section encodes depth and knowledge well. Nearly every frame is the same composition with small deltas, the plan view is a hillshade GIS map, and the system zooms are rounded "add slot" panels. | **2**. It has a scale ceiling. `late.png` piles everything at the right end of the rail, the table never grows, and the compute, models and rivals views are glare walls and primitives. | **3**. It has eight stations, rival lenses and regions that open (Ember, Corran), so the world can grow. But `late.png` carries about 25 labels and a ruled Corran rectangle, and the contracts, rivals and fleet stations are mostly flat lavender-grey. |
| 7 | Is it attractive and comfortable over long sessions? | **3**. The palette is calm. The same composition every month makes it monotonous over 30 hours, and the type is small italic. | **2**. White glare, tiny objects on the rail, and a room that never changes. | **3**. The turquoise is comfortable. The large saturated cyan fields, haze, label load and flat station frames have not been tested over a long session. |
| 8 | Is the creativity structural rather than decorative? | **4**. Depth stands for knowledge, the shimmer is a real posterior, and the stay grip and runway rope are game mechanics. | **4**. Glass versus enamel, carving as data and the mill as the model are all mechanics. | **4**. Clarity is knowledge, commits are inked onto the water, and the fog of war is the company's product. |
| | **Total (of 40)** | **25** | **21** | **28** |

## 2. Ranking and ways each direction could fail

**Ranking: clear-water, then soundings, then model-room.**

Clear Water ranks first for two reasons. It is the only direction with real Steam pull, and it is the only one whose central image (`late.png`) shows the company's competitive position as part of the world. Its failures are art-pipeline and material problems that sit on top of a correct thesis.

Soundings ranks second. It has a stronger identity and the best interaction grammar, but its genre is a diagram, and the brief excludes that category outright.

Model Room ranks third. Its idea is the most elegant, but it has the weakest surroundings and a hard ceiling on scale.

### clear-water: failure risks, strongest first

1. **Craft of the near field.** In every home frame the near field is a grey slab quay, a solar-rack hall and a white toy Kittiwake with a stick gantry. `system-compute.png` and `unaffordable.png` read as a low-poly student project at close range, which the brief names as a failure. A 3D world with ten systems at shippable quality is the largest production cost of any of the three directions.
2. **The thesis is invisible at a glance.** The cream stair-stepped front reads as surf and the clear patches read as shoals or lagoons (see `critic-cw-camtest-previewA-notext.jpg`). If players do not read clarity as knowledge, what remains is a generic tropical archipelago with a fog-of-war reveal.
3. **Decisions are not in the water.** The no-text A/B/C frames change 0.73%, 1.92% and 0.46% of pixels. The strategy is carried by labels such as "74% → 84%", not by the world.
4. **Text load and web tells.** `late.png` has about 25 labels. The centred headline paragraph in the sky reads like a web hero section.
5. **Off-home views fall back to infographic.** The station frames are flat lavender-grey. The rival lens is flat aubergine patches that read as a choropleth. Ember is a magenta-hatched closed area with dark low-poly stacks. Our own survey still fills in ruled lawnmower swaths. The fleet station shows the edge of the terrain plate.
6. **Long-session comfort is unproven.** Saturated cyan over large areas, plus haze, for 30 hours.

### soundings: failure risks, strongest first

1. **Genre.** It is an elegant explainer graphic, and at capsule size it reads as an infographic or poster. The brief excludes both, and they will not sell on Steam.
2. **Monotony.** Overview, previews A/B/C, committed, resolved, states, withdraw, money and progression are the same section with small deltas. Thirty hours in one composition is hard to sustain.
3. **The second view is a map tool.** The plan view (`late`, `swing`, `system-fleet`, contracts, rivals) is a GIS hillshade basemap.
4. **Clutter and dead space.** About 25 labels, italic hairline callouts, and a flat CAD-hatched Ember veil that takes up the right fifth of the frame.
5. **Choices are invisible** (0.44–0.60% of pixels).
6. **Consequences are weighted the wrong way.** The won farm is faint white while the lost farm in `unaffordable.png` is bold graphite. The system-compute zoom uses rounded "add slot" panels in a vault cutaway, which is UI rather than world.

### model-room: failure risks, strongest first

1. **The surroundings.** A white showroom, kitchen-like cabinets with soft bars, a bench of blank primitive bricks and cylinders, and glare walls. This reads as a museum exhibit or a corporate showroom, and both fail the "inviting" and "not corporate" parts of the mandate.
2. **Scale ceiling.** The room never grows. `late.png` piles everything at the right end of the rail. Ten systems over 36 months do not fit on one table and one rail.
3. **Consequences are too small to read.** The consequence objects are 20–40 px. The compute, models and rivals views are glare walls, cabinets and primitives.
4. **The payoff does not land.** In `resolving` the mill is a grey beam with a big shadow and no fresh cut. Option B reads as "more knowledge" rather than as a strategy.
5. **Software tells.** Mona Sans is GitHub's typeface. There are about 15 labels plus large etched names.

## 3. Direction to take into production

**None of the three clears the bar today.** Each would have to be kept only on conditions.

**Take `clear-water` into production on the conditions below.** It is the only direction whose thesis (knowledge is clear water; the fog is the company's product) is also a world a Steam buyer wants to enter. What fails today is craft and drawing, not the idea.

The two runners-up fail on genre (Soundings is a diagram) and on scale (Model Room is a room that cannot grow). More art would not fix either of those.

**What clearing the bar looks like.** A vertical slice in which:

- every no-text decision preview changes at least 4% of the frame;
- the home view shows no primitive props;
- a stranger reads the front as knowledge, not as surf.

**Conditions for success:**

1. **Replace the near-field kit before building more systems.** The quay, compute hall, Kittiwake and all hulls must reach one authored standard: silhouette first, then materials and wear. Until then, ship the forward home camera (`critic-cw-camtest-*`), which removes the quay and hall from the first frame at no cost.
2. **Redraw the clarity front so it reads as knowledge, not surf.** No cream stair-stepping, and no shoal reading of the clear patches. A stranger must be able to say "that's what they've measured" in a 10-second test without the lens.
3. **Make decisions legible in the water.** Each no-text preview must change at least 4% of the frame (today it is 0.46–1.92%), with a distinct object or water change per option, so that A, B and C can be told apart with the text off.
4. **Set a text budget.** At most 8 persistent labels in the home and late views. Everything else goes behind hover or the existing `I` inspect key. Remove the centred headline from the sky. Remove the ruled Corran rectangle and the lawnmower swath edges.
5. **Make every station a place.** Contracts, rivals and fleet must stop being flat lavender-grey. The rival lens must read as their water, not aubergine choropleth patches. Ember's magenta hatch must go. Close-ups (compute, unaffordable) must hold up at full screen.
6. **Prove long-session comfort.** A two-hour play test with the saturation and haze tuned, and a calm daylight or weather variation so 36 months do not look identical.
7. **Keep the world-as-position image the hero.** `late.png` is the identity. Key art, capsule and trailer should be built around our clarity against the rivals' pewter, not around a generic island view.
8. **Hold the frame rate.** I did not measure performance. Production must hold the target frame rate on mid-range hardware with the full 36-month world and every lens.

**Grafts.** These two strengthen Clear Water's thesis without diluting it. I recommend no others.

- **Soundings' posterior shimmer** for Clear Water's modelled water. In Soundings the candidate seabed is two independent Gaussian-process posterior draws mixed on a slow cycle of about 9 seconds, with the band width equal to the posterior spread. Clear Water already draws modelled water as "a soft, wavering, doubled guess", but its own C1 metric is only partly met: 13.0/255 against a target of 15. Driving that wavering from the sim's actual uncertainty would make "modelled" visibly a guess and keep it from reading as sand or shoal, which is the exact point of the thesis. It adds no section view and no chart.
- **Soundings' stay grip** for Clear Water's course drag. In Soundings, a round grip on the course is pulled out to set a stay of 1–4 months, and the caption reads the accuracy that stay buys. In Clear Water the grip would sit on the end of the drawn course, and the projected clear water would grow in pencil on the sea as the player drags. This turns a numeric choice into clarity on the water, which is the thesis, and helps condition 3 without adding a panel.

## 4. First Steam screenshot for each direction

- **soundings: `swung.png`.** The Hook rises mid-frame over a deep trench, and the posterior shimmer is visible. It is the only frame where the section has a shape and an event rather than a layout. It still reads as a superb explainer graphic, which is why this direction ranks second.
- **model-room: `system-data.png`.** The carved relief through the resin, close on the Banks, is the most beautiful single image in the project. It hides the showroom completely. It sells a material, not a game, so it cannot carry the page alone.
- **clear-water: `late.png`**, re-rendered with at most six labels and without the ruled Corran rectangle. It shows knowledge as territory: our clear lagoons against the pewter sea. At capsule size it reads as an inviting archipelago and still states the whole game. It also hides the toy near field. The second screenshot should be the forward-camera home view (`critic-cw-camtest-resolved17.jpg`), the best "you are here, sailing" frame.

## 5. Compromise warnings

Each of these merges would destroy what makes Clear Water work.

1. **No cross-section or plan "data view" from Soundings.** Adding the section or the GIS plan as an "analysis mode" moves knowledge from the water into a chart. It brings back the infographic register the brief excludes and splits the thesis into two places.
2. **No model table or diorama room from Model Room.** A planning table, a showroom compute hall or resin pieces inside the world create a second world nested in the first, which is the screen-in-a-world problem. Treat the sea as the table.
3. **No second commit grammar.** Model Room's glass for "if" and enamel for committed must not be layered over Clear Water's pencil-to-ink. Two grammars for "committed" will contradict each other.
4. **No palette swap toward Soundings.** The off-white sky, sea-glass water, vermilion and Newsreader italic callouts would turn the sunlit sea back into an explainer.
5. **No rail or timeline strip.** Model Room's labels-on-rail, or any horizontal strip of consequence objects along the bottom, would bring back the dashboard reading. Consequences stay where they happened on the water.
6. **Do not make the front a fog-of-war mask.** Do not darken the unknown water, desaturate the whole sea, or hatch it. Unknown water must stay calm pewter sea. It is the company's product, not a black-out.
7. **No dashboards or charts in the sky.** Remove the existing headline paragraph instead of turning it into a HUD.
