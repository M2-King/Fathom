# FATHOM phase 3: Visual Designer's final read

Reviewer: Visual Designer (author of none of the three). I opened every shot in `prototypes/{soundings,model-room,clear-water}/shots/` with the Read tool and judged from pixels. I also built storefront sheets, a greyscale value study and 1:1 craft crops, and measured luminance and saturation with PIL. I read the brief (§1, §5, §6), the Critic's three verifications, `critic-final.md` and the Director's notes. I agree with all three of them in places and disagree in places, as stated below.

## Ranking

1. **soundings**: 27 / 40
2. **clear-water**: 23 / 40
3. **model-room**: 21 / 40

This order disagrees with the Director's pre-panel read (Model Room first) and with the Critic (Clear Water first). The reason fits in one sentence. Soundings is the only direction with a finished, coherent visual language that code-authored art (§5) can carry all the way to ship. Its biggest problem, that it reads as an explainer, comes from a layer that can be removed. The other two have their biggest problems in the asset craft itself: primitive props in Model Room, and low-poly islands, box ships and fog-of-war water in Clear Water. Under §5 those problems are structural. Clear Water wins the thumbnail. Soundings wins the full-size screenshot and the hundredth look.

## Scores (1-5)

Questions:
1. Steam-screenshot appeal
2. A real game, not software
3. Company ownership and strategic decisions
4. Fresh, light, mature and inviting
5. Identity without the logo
6. Depth (10 systems, 30+ h) without overwhelm
7. Attractive and comfortable over long sessions
8. Structural, not decorative, creativity

| Direction | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Total |
|---|---|---|---|---|---|---|---|---|---|
| soundings | 3 | 3 | 4 | 3 | 4 | 3 | 3 | 4 | 27 |
| clear-water | 3 | 4 | 3 | 3 | 2 | 3 | 2 | 3 | 23 |
| model-room | 2 | 3 | 3 | 2 | 3 | 2 | 2 | 4 | 21 |

No direction scores 5 anywhere, and none passes §1 today. Each one currently hits a hard exclusion:
- **Soundings** reads as an infographic or explainer.
- **Model Room** reads as a corporate showroom, and its props read as a low-poly student project.
- **Clear Water** reads as a low-poly student project, and its unknown water is fog of war (the reflex §4.10 asks us to break).

The question is which exclusion production can remove without killing the thesis. Only Soundings' can.

### Why each score (the main evidence)

**Soundings**
- **Q1 = 3.** Its close frames (`system-data`, `system-models`, `resolving`) are the most beautiful single images on the panel. They have crafted vector ships, consistent line weight, the lamp cone of the Petrel on the Banks and the moon arc. The overview frames are pale and busy. At thumbnail size the overview is too pale to catch the eye.
- **Q2 = 3.** With text hidden (`visual-soundings-keyart-test-*.png`), the base illustration reads as a living, illustrated world. With text on, the I-beam error-bar devices, about 25 labels, dashed slot outlines and the CAD-hatched Ember veil push it towards an "edu explainer" read.
- **Q3 = 4.** Ownership is drawn as places. The company has halls cut into its own cliff (arched vaults with orange glow in `resolving`), its own hulls on its own water, and its own lighthouse. The decision being made is visible as pencil against ink.
- **Q4 = 3.** It is fresh, light and mature. It is less inviting than it should be because it is overexposed: 60% of the pixels in `notext.png` have L above 0.8, mean saturation is 0.13, and almost nothing is dark (0% of pixels below L 0.3).
- **Q5 = 4.** The cross-section with moons above and pendant bobs below is unlike anything else on Steam. The silhouette survives the greyscale study.
- **Q6 = 3.** The layered section scales to many systems: the moons are the calendar, the cliff holds compute, the floor holds markets, and the swing cut gives a second view. The current label load is overwhelming.
- **Q7 = 3.** The line work is calm and the palette doesn't fatigue. The high key is a glare risk, and the uniform white vertical shimmer stripes become wallpaper by the hundredth look.
- **Q8 = 4.** Depth is progress, and measurement is drawn in the water. The composition is the mechanic.

**Clear Water**
- **Q1 = 3.** It has the best first read at 460 px: a sunny turquoise lagoon, islands and volcanic stacks. It also has the best screenshot variety, with three distinct cameras. At full size it falls apart:
  - the Kittiwake is a box hull with a stick gantry;
  - the compute hall reads as bleachers or solar racks;
  - the island textures are smeared;
  - the stacks in `system-progression` are low-poly cones.
- **Q2 = 4.** It reads unmistakably as a game.
- **Q3 = 3.** The company is a quay and some boxes. Ownership is legible, but the owned things are not worth owning visually.
- **Q4 = 3.** It is inviting but not mature, and the default look is a stylised mobile archipelago.
- **Q5 = 2.** Without the logo it is any island tycoon or harbour builder. The clarity front, which carries the thesis, reads as cream surf foam. The unknown water is flat lavender-pewter, which is the fog-of-war reflex.
- **Q6 = 3.** It has room for systems. The labels are already heavy.
- **Q7 = 2.**
  - Its value range is the narrowest on the panel: p2–p98 is 0.39–0.85 in `notext`, 0.46–0.85 in `late`, with no whites and no darks. In greyscale it dissolves into mid-grey, and the lagoon and clarity front disappear.
  - Heavy white drop-shadow labels plus tracked-out uppercase region names (a §6 tell) strain the eye over a long session.
- **Q8 = 3.** The idea is structural (clarity as knowledge). The pixels make it look like a decorative fog mask.

**Model Room**
- **Q1 = 2.** A white showroom with a resin tank reads as archviz, a museum exhibit or an AR sandbox. At 460 px the room dominates and the sea doesn't read.
- **Q2 = 3.** The diorama has a toy appeal. The room, the cabinets and the projector wall in `system-models` read as software or an exhibition.
- **Q3 = 3.** The rival bench is coloured bricks and cylinders on a counter. Cash is a cobalt cylinder.
- **Q4 = 2.** It is sterile, and the white walls glare.
- **Q5 = 3.** The relief in resin is distinctive. The room is not.
- **Q6 = 2.**
  - The label load is high.
  - Labels overprint each other ("Abyssal ≈82%" over "80% to qualify").
  - The late game piles everything at the right end of the rail.
- **Q7 = 2.** Mona Sans with slashed zeros ("8.θ") gives a terminal or code tone, and the room glares.
- **Q8 = 4.**
  - Pencilled options materialise as physical consequences on the Banks.
  - The no-text A/B/C patterns are the clearest per-option signal on the panel: no-text option deltas against do-nothing are 0.97–1.22%, against Soundings' 0.44–0.60%.
  - Option B reads only as "more cobalt".

## Storefront test

I built one sheet per direction with `tools/contact-sheet.mjs`, each with a 460×215 capsule and the five screenshots that sell it best. Two of the shipped capsules (`soundings/shots/capsule.png` and `model-room/shots/capsule.png`) are 461×259, which is 16:9 and not a real Steam capsule. I cropped real 2.14:1 capsules from the shots instead. Only Clear Water shipped a true 460×215.

### `renders/panel/visual-storefront-soundings.jpg`
- **Picks:** the capsule is a crop of `system-data` (the bow, the lamp and the floor rising). The five shots are `system-models`, `resolving`, `swung`, `resolved-17` and `late`.
- **Stop scrolling?** Yes for an illustration lover, maybe for a strategy player. It is the only sheet that looks art-directed rather than rendered.
- **Genre guess from the page:** "ocean education sim" or "explorable explainer". That is the problem.
- **Looks like anything else on the store?** Not like any game. It looks like explainer illustration (Kurzgesagt-adjacent editorial vector), which is worse in one way, because it signals "not a game".
- **Identity without logo:** strong. The cross-section silhouette, moons and bobs are ownable.
- **Finished or prototype:** the most finished per asset. Ships, cranes, the lighthouse, compute vaults and turbines are all crafted at one line weight.
- **Colour:** pale sky, sea-glass water, warm sand strata, vermilion and graphite. It is coherent and quiet. Vermilion on warm sand plus the italic serif is close to the §6 tell "cream paper with a serif and rust accents" and must be transformed deliberately.
- **Value range:** high key, with p2–p98 of 0.31–0.93. The greyscale silhouette holds, but there are no deep values, so nothing feels deep. That is ironic for a game about depth.
- **Typography:** the italic serif is elegant. The full-width spaced decimal in "4 . 82M" is a typesetting bug.
- **Asset craft:** the best on the panel at 1:1 (`visual-asset-craft-1to1.jpg`). The geology is flat, banded strata with little material, and it takes up a lot of the frame. My heuristic estimate is that stone plus veil fills 29–44% of the frame across the overview and close shots, above the Director's ≤25% target.
- **Hundredth look:** the shimmer stripes, I-beams, dashed slots and CAD hatch will get tiring. The ships, the moon arc and the lamp cone will not.
- **Weakness of the page:** four of five shots share one composition (the section overview). Only `swung` and the plan view (`late`) break it. The plan view is an attractive hillshade relief, but reads as GIS.

### `renders/panel/visual-storefront-clear-water.jpg`
- **Picks:** the capsule is a crop of `notext-resolved-17`. The five shots are `overview`, `system-money`, `system-contracts`, `resolved-17` and `late`.
- **Stop scrolling?** Yes. The turquoise-and-sun read is the strongest thumbnail on the panel.
- **Genre guess:** island tycoon, harbour builder or mobile-port builder. That is the right shelf, and also a crowded one.
- **Looks like anything else on the store?** Yes, many stylised archipelago builders. Nothing in the capsule says "only this game".
- **Identity without logo:** weak.
- **Finished or prototype:** it looks finished at thumbnail size and like a prototype at full size. The box ships, bleacher-like hall, smeared islands and cone stacks show plainly once a player clicks a screenshot.
- **Colour:** it carries all its appeal in hue. Its mean saturation is the highest (0.25, rising to 0.31 in `resolved-17`), and the turquoise is pleasant. The lavender-pewter unknown water is dull and reads as a mask.
- **Value range:** the narrowest on the panel, and the greyscale study turns to mush.
- **Typography:** white halo labels and tracked-out uppercase names (§6 tells).
- **Asset craft:** the weakest at 1:1.
- **Hundredth look:** the turquoise will hold. The props and textures will not.

### `renders/panel/visual-storefront-model-room.jpg`
- **Picks:** the capsule is a crop of `system-fleet`. The five shots are `system-data`, `preview-C`, `resolving-17`, `resolved-17` and `late`.
- **Stop scrolling?** Rarely. It reads as an architectural render.
- **Genre guess:** tabletop sim, museum app or data-visualisation software.
- **Looks like anything else on the store?** It looks like archviz and AR-sandbox demos.
- **Identity without logo:** medium. The resin relief is distinctive, but the room swallows it at 460 px.
- **Finished or prototype:** the resin and relief are crafted. The props are primitive: cobalt cylinders, coil, the brick rival bench, the cabinets and a projector wall in front of a blank, glaring surface.
- **Colour and value:** the widest value range (0.18–0.92 in `late`) and the only real darks, which are the resin edge and the tank. Those darks are spent on furniture rather than sea.
- **Typography:** Mona Sans with slashed zeros reads as terminal or code.
- **Hundredth look:** the room will feel like a waiting room.
- **Variety:** four of five shots use the same overview camera.

Value study: `renders/panel/visual-value-study.jpg`, greyscale at 480 px of `notext` and `notext-resolved-17` for each direction. Craft at 1:1: `renders/panel/visual-asset-craft-1to1.jpg`. Soundings with all text hidden: `renders/panel/visual-soundings-keyart-test-data.jpg` and `renders/panel/visual-soundings-keyart-test-resolving.jpg`. These two renders are the evidence that the explainer register lives in the overlay layer and not in the illustration.

### Measured value and colour (1920×1080 frames)

| Frame | L mean | L p2–p98 | Mean sat | L > 0.8 | L < 0.3 |
|---|---|---|---|---|---|
| soundings notext | 0.77 | 0.31–0.93 | 0.13 | 60% | 0% |
| model-room notext | 0.62 | 0.23–0.92 | 0.20 | 22% | 6% |
| clear-water notext | 0.69 | 0.39–0.85 | 0.25 | 16% | 1% |

## Failure reasons as a product on a store page (ranked, strongest first)

### soundings
1. **The page sells an explainer, not a game.** I-beam error bars, about 25 labels, dashed slots and a CAD hatch tell a browsing player "educational ocean infographic". That breaks a §1 exclusion before anyone reads a line of copy.
2. **The capsule and overview are too pale to stop a scroll.** About 60% of pixels are above L 0.8, and nothing is dark. The image is quiet, high key and low saturation next to saturated store neighbours.
3. **The screenshot set has one composition.** Four of five shots are the same side section, so the page looks like one screen repeated.
4. **Stone dominates and is dead.** Flat banded strata and a grey hatched veil fill roughly 30-45% of the frame with the least interesting material.
5. **The payoff is drawn weaker than the loss.** In `resolved-17` the won farm is faint white line art, while the lost Abyssal farm is bold graphite. Screenshots of success look like screenshots of absence.
6. **Close to the cream-serif-rust tell.** The italic serif and vermilion on warm sand read as "tasteful AI default" unless pushed further.
7. **The plan view reads as GIS hillshade.** The second view, which should give variety, reads as a map tool.

### clear-water
1. **The screenshots betray the capsule.** It is attractive at 460 px and a low-poly student project at 1920 px. Box ships, a bleacher hall, smeared islands and cone stacks are a §1 and §5 failure, and in code-authored 3D this cost is structural, not a polish item.
2. **Generic identity.** Without the logo it is any island or harbour tycoon. It looks like many products on the store.
3. **The thesis reads as fog of war.** Lavender-pewter unknown water plus a cream-foam clarity front read as the reveal-the-map reflex that §4.10 asks us to break.
4. **Flat values.** With p2–p98 of 0.39–0.85, there are no whites and no darks. It has hue but no light, and it turns to mush in greyscale and on low-quality monitors.
5. **§6 typography tells.** Heavy white-halo labels and tracked-out uppercase region names.
6. **Casual, mobile signals.** The sunny archipelago reads younger and more casual than "mature company strategy".

### model-room
1. **It reads as software or a showroom.** A white room with a resin tank, cabinets and a projector wall looks like archviz, a museum or AR-sandbox demo software: the "corporate" and "software" exclusions of §1.
2. **Primitive props.** Cobalt cylinders for cash, a coil, and a rival bench made of coloured bricks on a counter are low-poly-student failures at 1:1.
3. **The sea doesn't read at capsule size.** The room dominates the 460 px crop. The thesis object (the relief) is small.
4. **Terminal typography and label collisions.** Slashed zeros ("8.θ") and overprinted labels read as a debug build.
5. **Sterile and glaring over long sessions.** White walls and a blank projection wall.
6. **The late game crowds one end of the rail.** No screenshot variety: four of five shots use the same camera.

## Recommendation

Take **Soundings** to production, treating it as an illustrated living world drawn in section rather than as an infographic. Keep every structural thing:
- the cut along the lantern's beam;
- moons as the calendar;
- pencil and ink as the decision grammar;
- depth as progress;
- compute in the cliff.

Replace the explainer layer with physical, drawn objects. Then grade the light so the deep water is actually deep.

Caveat: if production gains a real 3D art pipeline, with modelled and textured assets rather than primitives authored in code, Clear Water's ceiling rises sharply and this ranking should be revisited. Under §5 as written, vector illustration is the medium that reaches "finished".

### Named grafts (each strengthens Soundings' thesis and adds no new grammar)

1. **From Clear Water: clarity as a material, rendered as light penetration.**
   - In Clear Water, measured water is optically clear.
   - In Soundings, a sounded water column lets sunlight reach the floor: caustics on the seabed, saturated sea-glass. An unsounded or modelled column is lit only down to its uncertainty band, then falls into the deep blue.
   - The seabed line is still drawn everywhere, so nothing is hidden. This is a confidence gradient, not a fog mask.
   - Why it strengthens the thesis: it makes "knowledge is measurement drawn in the water" literal.
   - Why it doesn't dilute: it replaces the decorative, uniform white shimmer stripes with structural light. It also fixes the value problem, because the game gains real darks in the deep, unknown water.
2. **From Model Room: the per-option consequence object, drawn in Soundings' pencil line.**
   - In Model Room, each pencilled option materialises its physical consequence as a glass ghost on the Banks.
   - In Soundings, a pencilled option should draw its consequence in pencil line: the hull at its destination, the hall outline in the cliff, the claimed site on the floor. Today it only re-hangs the bobs.
   - Why it strengthens the thesis: it makes the existing pencil/ink grammar legible without text. Soundings' no-text option deltas (0.44–0.60%) are the panel's weakest; Model Room's are the strongest.
   - Why it doesn't dilute: it is a rendering of the pencil state that already exists, not a second commit grammar, and it uses Soundings' own line language, not glass or resin.

The Critic proposed grafting Soundings' posterior shimmer and stay grip into Clear Water. I take that as evidence that the strongest mechanisms on the panel already live in Soundings.

## Visual conditions Soundings must meet in production

1. **No chart marks in the world.**
   - The I-beam error bars, X marks and diamond-in-ring devices become physical instruments: sounding lines, weighted bobs, buoys, lamp beams and survey floats.
   - The race between rivals reads as hulls and lines, not as plotted intervals.
   - Test: with text hidden, a stranger names it "a game about ships and the sea", not "a diagram".
2. **A label budget of 8 or fewer in the default view.** Numbers move to hover and focus. No two labels may overprint.
3. **Stone and veil no more than 25% of the default frame** (the Director's figure). Measure with a pixel-class count on the shipped default camera.
4. **Unknown geology is drawn, not hatched.**
   - The CAD hatch over the Ember veil is replaced with drawn, low-confidence rock: soft edges, sparse strokes, a light that fades.
   - Rock gets material (fracture lines, sediment, vents, fauna on ledges) instead of flat bands.
5. **A real value range.**
   - L p2–p98 of at least 0.12–0.92 in the default frame, with no more than 40% of pixels above L 0.8 (today 60%).
   - The deep must be dark. Delivered through graft 1, light penetration as confidence.
6. **Success drawn stronger than loss.** A won farm, hall or claim must be the boldest object in its region in `resolved-17`. Today the lost farm wins visually.
7. **The default camera is closer.** Use the `system-data` framing, not the full overview, with atmospheric perspective in the water column. The overview becomes the earned pull-back.
8. **A living world on the hundredth look.**
   - Fauna, weather, moving light and ship wakes, varied by moon and season.
   - Replace the uniform white shimmer stripes.
   - Dusk and night grades from the moon cycle, so long sessions don't stay at noon glare.
9. **Screenshot variety by design.**
   - The swing cut, a dusk grade, a deep-trench descent and a halls-in-the-cliff interior give at least four distinct compositions for the store page.
   - The plan view is redrawn as an illustrated sea chart in the same line language, not a GIS hillshade, and must not become the §6 vintage parchment chart either.
10. **Transform the cream-serif-rust tell on purpose.**
    - The vermilion stays as the company's ink, and is used only for owned and pencilled objects.
    - The sand strata cool towards grey-green stone.
    - The serif is kept for names only. Numerals are set in a tabular face with correct decimals (fix "4 . 82M").
    - No tracked-out uppercase eyebrow labels.
11. **Options legible without text.** No-text option frames must differ from the do-nothing frame by at least 4% of pixels. Today they differ by 0.44–0.60%. Delivered through graft 2.
12. **A real capsule and key art.** A true 460×215 capsule (the shipped one is 461×259), built round one living moment: the Petrel's lamp cone on the Banks with the moon arc above. It must read at 230 px wide.
13. **Asset parity.** Every new system's objects (rivals, markets, compute, fleet) are drawn at the line weight and craft level of the current ships. Nothing primitive, and no placeholder geometry in any store frame.
14. **Robustness.** Check at 1366×768 that the section, moons and owned objects stay readable at the label budget.

## Compromise warnings

- Do not average the three. In particular:
  - Do not add a 3D diorama room or table around the section.
  - Do not add a sky HUD paragraph or a rail strip.
  - Do not tint the water in Clear Water's tropical turquoise globally. Saturation must mean "measured".
- Graft 1 must never hide geometry. The moment unknown water becomes an opaque mask, it is Clear Water's fog of war again, and §4.10 fails.
- Graft 2 must stay in pencil line. Glass ghosts or resin objects would bring in Model Room's material language and a second visual grammar.
- Do not fix the explainer read with game chrome: no framed panels, MMO bars, drop-shadowed floating panels or corner brackets. The fix is objects, light and life.
- Do not keep the infographic layer and call it identity. The silhouette is the identity, and the error bars are not.
- Do not choose Clear Water for its thumbnail. Its store page fails on the first click into a screenshot. If production gains a real 3D asset pipeline, revisit; do not half-fund it.
- Do not flatten the section into a generic side-scroller ocean. The cut, the moons and depth-as-progress must stay legible in every store frame.

## Renders (all in `design/03-review/renders/panel/`)

- `visual-storefront-soundings.jpg`
- `visual-storefront-clear-water.jpg`
- `visual-storefront-model-room.jpg`
- `visual-value-study.jpg`
- `visual-asset-craft-1to1.jpg`
- `visual-soundings-keyart-test-data.jpg`
- `visual-soundings-keyart-test-resolving.jpg`
