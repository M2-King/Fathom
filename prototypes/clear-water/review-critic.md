# Clear Water: independent critic's review

Reviewer: Independent Design Critic. I judged the pixels, not the README. My own renders are in
`prototypes/clear-water/review-shots/`. All 20 builder shots were opened and read.

**Verdict: KEEP ONLY IF** (conditions are the must-fix list, items 1 to 4 in particular).

## 0. What I checked

- **Sim integrity.** `sim/fathom-sim.js` sha256 is `9283b19c…6c9125`, which matches `prototypes/shared/fathom-sim.js`. Previews, commits, undo and month resolution all go through `game.preview`, `choose`, `do`, `undo` and `endTurn`.
  - Hard-coded values found: in `js/view.js` the staff bars are literals, not read from `contract.needs`. They are `bar: 0.8` for vesper-wind and halde-shipping and `bar: 0.5` for corran-cable. These currently equal the sim's values, but the "needs 80% by month 17" labels come from the literal. There is also a presentation fallback, `ab.projected ?? 0.82`.
  - No invented outcomes in the captions.
- **Live play** from plain `index.html` (no `?shot=`), at 1920×1080 and 1366×768, with `tools/shot.mjs --shots`.
  - Mouse: hover Petrel, hall and Tidewright (A, B, C) → click to hold Petrel → fly to Fairway while still holding → press-and-hold Petrel to commit → hover the lighthouse → hold it to flood → wait for the ebb → Z in the ebb.
  - Keyboard: Tab×4 to the cluster → hold Enter to buy → key 2 → Z to undo → Tab to B → hold Enter to commit → L×3 → Esc → 6 → click the strip "Fleet" → hold Space → ebb.
  - Everything the README lists as playable worked.
  - **Console errors: none** in any session (`live-*`, `k-*`, `banks-*`, `notext-*`, `capsule-*`, `r1366-*`, `m17-*`).
- **Tests run.**
  - No-text: `notext-4up.jpg` (overview, A, B and C with every word removed) and `notext-resolved.jpg`.
  - Capsule: `capsule-overview.jpg` and `capsule-overview-notext.jpg`, both 461×215.
  - 1366×768: `r1366-preview-A.jpg`, `r1366-resolved-17.jpg`, `r1366-late.jpg`, plus all `k-*` shots.
  - B-trap measurement: `banks-compare-4up.jpg` and `diff-overview-vs-B-banks-x8.jpg`.

## 1. The eight questions

| # | Question | Score | Evidence |
|---|---|---|---|
| 1 | Want to play after one Steam screenshot? | **2** | The mid-distance water is lovely. But the bottom 15% of the home frame is a grey grid quay with box sheds (`overview.png`), and about 20 floating labels cover the sea. At capsule size it reads as a generic tropical island builder (`capsule-overview.jpg`). |
| 2 | A real game rather than software? | **3** | It is a lit 3D world with objects, a tide rhythm and no panels: a real step past dashboards. But the information is carried by labels, the image is an annotated map, and after the one scripted choice a month is just "hold Space" (`k-10-ebb-after-B.jpg`). |
| 3 | Company ownership and strategic decision? | **3** | Yellow = ours (hull stripes, fairway buoys, cranes) reads well. The A/B/C futures are real sim forecasts, e.g. "Month 18: Halde Strait Shipping Advisory went to Abyssal" (`preview-A.png`). But the costs of each option live in the caption, not on the water. |
| 4 | Fresh, light, mature, inviting? | **3** | Saturated daylight turquoise is genuinely fresh (`system-money.png`). Against that: far-field haze greys everything to periwinkle (`late.png`), and the near field's lollipop trees, pyramid-roof box house and yellow toy cranes pull it toward a children's game (`system-compute.png`). |
| 5 | Recognisable identity without the logo? | **2** | A turquoise lagoon with yellow accents is not ownable; any island tycoon has it. Remove the words and nothing tells you this is a company that sells knowledge of the sea (`capsule-overview-notext.jpg`). |
| 6 | Deep gameplay (10 systems, 30 h) without overwhelming? | **2** | All 10 systems have a place on paper, but only the scenario decision and the cluster purchase are reachable. Some stations don't show their system: Fleet shows no Kittiwake, gliders or AUVs (`system-fleet.png`, `k-09`), and Clients shows no client approach (`system-contracts.png`). Mid-game already needs about 20 labels; late-game drops labels instead of reading at scale (`late.png`). |
| 7 | Attractive and comfortable over long sessions? | **3** | Calm palette, no glare, type 15 px or larger with a soft halo, no panels. But the label density, the haze and the one fixed vista will tire. Performance on a real GPU is unknown: about 1 fps on SwiftShader, and the water shader is heavy. |
| 8 | Creativity structural rather than decorative? | **3** | Clarity-as-knowledge, tide-as-turn, runway-as-fairway and turbine-colour-as-winner are structural ideas. But the thesis-defining piece (option B's "vivid but not truer" guess) is not rendered at a visible level, and the domain lenses change nothing visible. Half the structure exists only in the shader source and the README. |

## 2. Generic-AI tells and must-not-resemble failures (where on screen)

1. **Primitive low-poly student project.** This is the worst failure, and the brief names it.
   - `system-compute.png`: the compute hall is a navy box with yellow window strips. Also a white box house with a grey pyramid roof, two faceted dark-green blob trees, a flat green plane, a flat grey quay with grid seams, and the cluster lot as a yellow wireframe box.
   - Every home frame (`overview.png`, y 940–1080): the "Lantern Deep" sign is a yellow box, there is an untextured grey shed, and the drydock gantry is made of yellow sticks.
   - `m17-banks.jpg`: the wind consortium's jack-up barge is a white slab with four dark poles; the turbines are white sticks with flat-box blades; the payoff pennant is a flat triangle.
   - `system-progression.png` and `m17-ember.jpg`: the Ember stacks are smooth grey extruded blobs with vertical walls, and the "volcanic" look is three faint white columns.
   - `system-models.png`: Abyssal's hull is essentially a purple box.
2. **Visible world edge.** In `late.png` / `r1366-late.jpg` the right-hand landmass ends in a straight cut diagonal at the horizon, and the far shore on the left ends in a cliff-edged plate (`review-shots/crop-late-world-edge-*.jpg`). It reads as a demo terrain tile.
3. **Shader artefact.** Unknown water near the harbour shows a repeating fish-scale/cellular pattern of blue blobs.
   - `resolved.png` and `live-15-ebb.jpg`, right edge, x 1700–1920, y 840–940.
   - `turn1.png`, right half (`crop-turn1-fishscale.jpg`, `crop-ebb-kittiwake-water.jpg`).
   - It reads as tiled noise, not as depth.
4. **Annotated map / infographic.**
   - `overview.png` carries about 20 world labels with numbers ("Our survey 9%", "Meridian 18%", "Abyssal 62% ready", "8.0 months of runway · −0.12M a month", etc.).
   - `resolved-17.png`, bottom left: five labels pile onto two hulls (Abyssal / Strait Shipping Alliance / HALDE STRAIT / Tidewright / Tidewatch 79%), with "pays 0.31M a month" printed over the container ship.
   - This is "complexity mistaken for quality" in typographic form.
5. **GIS polygons posing as survey pencil.**
   - The A preview's pencil is a hard-edged yellow parallelogram of hatching that runs off the bank into deep water and out of frame (`banks-preview-A.jpg`, `preview-A.png` right edge).
   - The rival lens shows hard-edged rectangles of lighter blue (`system-rivals.png`, `k-08`).
   - These read as selection boxes, not as a surveyor's hand.
6. **Tracked-out uppercase captions.** Place names ("EMBER RIDGE", "VESPER BANKS", 0.16em, capitals) with italic grey sub-lines ("we know 44% of it"). In a humanist sans it is defensible as chart lettering, but it is the same "label + italic gloss" cadence as the converged phase-1 explainer look.
7. **Cheap UI decals on the world.** The hover/held ring is a flat, thick yellow ellipse lying on the water.
   - It is huge at Ember (`system-progression.png`, about 830 px wide) and around the hall (`preview-B.png`).
   - It reads as a game-jam selection decal, not as an art-directed state.
8. **Haze.** The far field washes to grey-lavender (`late.png` top half, `overview.png` horizon band). The identity's ultramarine is lost exactly where "unknown" should be most saturated.
9. **Centred headline in the sky.** `#ask` is a centred bold headline plus a centred sub-paragraph. It is the one place the screen looks like a web page hero.

Not present (credit): no dark navy/cyan, no glassmorphism, no cards or KPI tiles, no floating panels, no sonar rings, no parchment, no Inter or Space Grotesk, no A/B/C column, no pill button, no chart strip in the sky.

## 3. The Director's non-negotiables for this direction

| Non-negotiable (selection.md) | Met? | Evidence |
|---|---|---|
| Eye-level vista harbour → horizon | **No (partly)** | It is a vista, but from a hilltop or drone: `camHome` is at y = 430 m, and Clients and Abyssal stations sit at 1,200–1,500 m and look nearly top-down (`system-contracts.png`, `resolved-17.png`). design.md claims "a person's height". It is not. |
| Near is owned and clear, far is unknown | **Partly** | Reads in the shallows (`turn1.png` vs `overview.png`). In deep water, "unknown" and "deep" are the same blue, so Halde and Corran read as deep, not as unknown. |
| The sky is the future | **No** | The sky holds the masthead and the question text. Nothing in the sky depicts the future (no weather front, no forecast cloud). |
| Surveyed water glass-clear to the seabed | **Yes** | The Shelf North shallows: caustics and visible sand (`system-money.png`, `system-fleet.png`). |
| Modelled water a wavering, soft guess (and B's trap) | **No** | At the Banks station, overview vs B differs by a mean of **3/255** per channel on the Banks pixels (`diff-overview-vs-B-banks-x8.jpg` needs ×8 amplification to show anything). The only visible B change is aubergine turbines. The guess cannot be told from truth by eye (`banks-compare-4up.jpg`). |
| Unknown water opaque saturated blue | **Partly** | Opaque, yes. Saturated, no in the far field (haze), and the fish-scale artefact near the harbour. |
| The hand: draw courses on the water | **No** | The player never draws anything. Courses are auto-drawn preview lines; "assign by dragging a course" is only a proposal (design.md §8.3). The hand is hover, click and press-and-hold on objects. |
| Turn as ebb / slack / held flood | **Yes** | Verified live: hold the lighthouse or Space → 4.2 s flood → ebb events written in place (`live-13` → `live-15`). |
| Real sun, cloud shadows and tide; month as a time-lapse at sea | **Partly** | Sun and glitter, yes. No visible cloud shadows. No tide (water level and staffs never move with a tide). The time-lapse moves hulls and clouds. The "clearing front" is not visible in `resolving.png` or `live-14-flood-mid.jpg`. |
| "Ours" = AUV yellow | **Yes** | Hull stripes, buoys, floats, cranes, held label. |
| Warm humanist sans, not used before | **Yes** | Alegreya Sans, own `@font-face`, 15 px minimum at 1920 and 14 px at 1366 (css checked). |
| Saturated sunlit colour, full value range | **Partly** | Saturated in the mid-field. The value range is compressed by haze, and there are no real darks except the hall roof. |
| No converged phase-1 look | **Yes, mostly** | No off-white or vermilion, no serif italics, no hairlines as the main device. The italic gloss lines are a faint echo. |
| §4: numbers from sim, sim data marked | **Yes** | "prototype · simulated data" in the masthead. `late` and `turn1` are additionally marked. Minor literals noted in §0. |
| §4: decision by acting in the world, options visibly change cash, timeline, accuracy, knowledge, rival reaction, future turns | **Partly** | Acting in the world, yes. What is visible without text (`notext-4up.jpg`): knowledge (A pencil, C coral), rival outcome (turbine colour), Abyssal ghost at Halde in A (tiny). Cash: fairway ghost buoys, barely. Timeline, accuracy and future turns: caption only. |
| §4: commitment and payoff | **Partly** | Commit and `endTurn` work. The payoff is text. `notext-resolved.jpg` shows no event at all. The win at month 17 is a small flag plus a box barge (`m17-banks.jpg`). Tier 3 just deletes the boom, with no lift (`m17-ember.jpg`). |
| §4: navigation to every system in the spatial model | **Partly** | 8 stations plus the strip, keys and double-click all work. Fleet doesn't frame the fleet. Clients doesn't frame client approaches. Models is a camera on sand. |
| §4: interaction states | **Partly** | Hover, held, preview, committed, locked and unavailable are shown (`states.png` is a staged composite). **Unaffordable/insufficient** is in code (`main.js` hoverLabel) but no shot shows it, and I could not reach it in normal play. |
| §4: crafted assets (vessels, AUVs, compute, client infra, rivals, frontier) | **Partly** | Hulls are procedural and decent but tiny (Petrel about 30 px at home). The AUV is a glow. Compute and client infra are primitive boxes. The frontier boom of red floats is good. |
| §4: no-text test | **Partly** | The A/B/C difference survives through turbine colour. The consequences and the payoff do not. |
| §4: capsule test | **Fail** | Recognisable as "a harbour on a turquoise lagoon", not as FATHOM. With text, the top band becomes noise. |
| §4: 1366×768 | **Pass** | Holds. Some overlap: "CORRAN TRENCH" over the telecom hull in `k-09`, and the Halde pile-up in `r1366-resolved-17.jpg`. |
| §4: late game (8+ regions, 8+ vessels, 2+ matters, marked) | **Partly** | 8 named waters and 3 matters, marked. The "ten hulls" are specks. The harbour is unchanged, so there is no visible company growth. World edge visible. |

## 4. Claims not visible on screen

1. Option B makes the Banks guess "vivid, confident, offset": 3/255 difference (§3).
2. Preview B shows "containers of rented GPUs on the quay": not distinguishable at the home view (`preview-B.png`). At the hall station after committing B, nothing new reads either.
3. Preview A shows "Halde's staff sinking under 80%": the floats are a few px at home. Only the caption says it.
4. "Client hulls approaching over deadline buoys": no shot shows a legible hull → buoys → staff line.
5. "Ember's boom lifts at tier 3": it vanishes between frames (`m17-ember.jpg`). No lift.
6. The flood's "warm white clearing front": not seen mid-flood (`resolving.png`, `live-14`).
7. "Rival lens tinted in their colour": the patches are turquoise and pale blue, not aubergine (`system-rivals.png`).
8. Knowledge lenses (L): All → Seabed changes the harbour frame by 1.6/255 (`k-06` vs `k-07`).
9. "Camera stays a person's height above the sea": 150–1,500 m.
10. Cloud shadows and tide.
11. The unaffordable state.
12. "Ten hulls" in `late`.
13. Sound (admitted as not built).
14. Real-GPU frame time (admitted as not measured).

## 5. Contradictions and state bugs found in play

- **Runway.**
  - The home label reads "8.0 months of runway · −0.12M a month". The sim's runway is cash ÷ gross costs (4.82 / 0.60), but the line shows net flow. Anyone who divides gets 40 months (`overview.png`).
  - Preview B shows **6.5** in the caption ("falls to 6.5 months now") and **6.1** on the fairway ("8.0 → 6.1") in the same frame (`preview-B.png`, `live-02`).
- **Months vs turns.** "renewed for another 12 turns", "0.26M per turn now" (`preview-B/C`) and "Installed in 2 turns" (`k-03`) all appear in a game that otherwise says months.
- **Stale state.**
  - After the decision resolves, the hall still says "**Chosen this month · Z takes it back**" in month 15, where Z does nothing (`k-10-ebb-after-B.jpg`). The sim's `decided` flag persists and the view treats it as this month's.
  - The masthead still says "slack water · your move" after committing (`committed-A.png`, `live-11`).
  - "Vesper Wind Consortium · 2.60M · decides month 17" is still shown after the contract is won (`m17-banks.jpg`).
- **Commit feedback.** The subtitle repeats the headline ("Divert R/V Petrel to Vesper Banks / Divert R/V Petrel to Vesper Banks", `live-11`). On commit, the yellow pencil and the yellow turbines vanish and leave a single hairline course (`committed-A.png`). Commitment looks like less, not more.
- **Naming.** "lighthouse" (README), "the lantern" (hover) and "hold Space" (hint) all name the same control.
- **Kittiwake.** In month 15 the hull is parked across the quay edge, with its gantry like sticks (`crop-ebb-kittiwake-water.jpg`). Its event label sits on top of a fairway buoy (`resolved.png`).
- **Overlap.** The "Divert R/V Petrel…" hover label is drawn through the red Ember floats (`live-01`).

## 6. Strongest reasons it could still fail as a Steam game

1. **It looks like a three.js island demo.** The near field is box-and-blob. The first screenshot sells "student project" before it sells "ocean intelligence company". That is an explicit must-not.
2. **The core metaphor is invisible where it counts, and confounded where it shows.** Clear vs opaque mostly reads as shallow vs deep, which players already know from every ocean game. Modelled vs measured (the business) cannot be seen. If the water can't show "we only *think* we know this", the direction has no reason to exist.
3. **The labels are the game.** Strip the words and the month's outcome disappears (`notext-resolved.jpg`). Sim strategy players will play it as a labelled map; the art becomes wallpaper.
4. **There is one decision.** Month 15 onward: nothing to choose, hold Space. Only 2 of the sim's 10 action types are reachable. There is no evidence of a 30-hour loop, and the "standing orders" and "order quota" proposals are rule changes the Director has not approved.
5. **Scale doesn't scale.** Month 27 looks like month 14 from higher up, hazier, with more words. The company never visibly grows: same quay, same hall, same five buildings.
6. **Performance risk.** A full-screen refracted height-march water shader, 11 waves, caustics, three knowledge textures and PCF shadows, never measured on a GPU.
7. **Not ownable.** Bright tropical turquoise plus yellow is the house style of a dozen cozy builders. Without the logo it is not FATHOM.

## 7. What is excellent and must not be lost

- **The water at mid-distance.** Turquoise shallows with caustics over sand fall off into ultramarine. It is the freshest, most inviting image any FATHOM direction has produced (`system-money.png`, `system-fleet.png` lower half). It answers "light without a white theme".
- **Turbine colour = who wins the wind siting.** A yellow, B aubergine, C half coral (`notext-4up.jpg`). It is the one consequence that survives the no-text test, and it is a model for every other consequence.
- **Runway as a fairway of buoys** (`system-money.png`). Money as a physical channel out of the harbour, shortened by spending: the best economic metaphor in the project.
- **Contracts as tide staffs with a chequered bar and our float vs the rival's float.** A race drawn as two floats against one bar; it just needs to be big enough to see.
- **The turn as a tide.** Slack / held flood / ebb, with hold-to-commit and hold-the-lighthouse; mouse-only and keyboard-only both work, undo works, zero console errors. The ebb writes the sim's own sentence where it happened ("Abyssal Analytics is probing Halde Strait while Petrel is away", `resolved.png`).
- **Sim fidelity of the futures.** Hovering A tells you, from `game.preview`, that you will lose the shipping contract in month 18. That is real strategic information delivered at the moment of choice.
- **Turn 1 vs turn 14.** The same harbour with the sea opaque vs clear (`turn1.png` vs `overview.png`) is the clearest picture of progression in the whole project.
- **Discipline.** No panels, cards, tiles, bars or charts; one humanist family; yellow as "ours"; aubergine, coral and slate for rivals.

## 8. Ranked must-fix list (highest leverage first)

1. **Make "modelled" visible and distinct from "deep".**
   - In a no-text home-view pair (overview vs preview-B), the Banks must change by an obvious, nameable visual, for example a saturated, sharp second seabed that visibly sits off A's pencil. Check: mean difference over Banks pixels ≥ 15/255, against today's 3.
   - Known deep water (the Corran swaths) and unknown deep water must be told apart without the lens.
2. **Rebuild or reframe the near field.**
   - No box hall, faceted blob trees, pyramid-roof box houses, flat grid quay, wireframe lot or box barge in any shot.
   - Either model them to at least the hulls' standard (roof forms, bevels, materials, contact shadows), or move `camHome` so the quay stops being the bottom 15% of the home frame.
   - Check: `system-compute.png` and the bottom band of `overview.png`.
3. **Draw every consequence on the water, not in the caption.**
   - Each of notext preview-A/B/C must show at least 4 of 6 channels: cash (fairway buoys added or sunk, legible at home), timeline (client hull and deadline buoys), accuracy (staff floats 12 px or larger at home, ghost-float delta visible), knowledge, rival reaction, future turn.
4. **Build a payoff that reads with no text.**
   - Won contract: the turbines become ours and turn, the client hull docks, the fairway visibly lengthens.
   - Tier 3: the boom is hauled aside on screen and the Ember water opens.
   - Lost renewal: the client hull sails away.
   - Check: `notext-resolved` and a notext `resolved-17` each show what happened.
5. **Fix every contradiction and stale state in §5.**
   - Runway basis: say "if revenue stopped", or show the cost not the net.
   - One runway number per frame in preview B.
   - "months" everywhere.
   - "Chosen this month / Z takes it back" only in the decision month.
   - Masthead not "your move" after commit.
   - No "decides month 17" after the win.
   - No duplicate commit subtitle.
   - One name for the lighthouse.
   - Read staff bars from `contract.needs`, not literals.
6. **Make month 15 playable.** From the month-15 ebb, at least two non-scenario sim actions must be reachable by gesture: `assign` by dragging a course (which is also the Director's "draw courses on the water"), `allocate` on the hall façade, `lease` by containers. Otherwise the turn is "hold Space".
7. **Clean the far field.**
   - Remove or limit the haze so the late shot keeps ultramarine.
   - Hide terrain plate edges (`late.png` top right).
   - Remove the fish-scale cellular artefact in unknown water (`resolved.png` right edge, `turn1.png`).
8. **Replace the GIS shapes.**
   - The pencil hatch must follow the bank contour, never a parallelogram over deep water (`banks-preview-A.jpg`).
   - The rival lens must use contour-following patches in the rival's tint, as claimed (`system-rivals.png`).
   - Replace the flat thick ellipse rings with an art-directed state, such as a ripple or wake on the water.
9. **Cut world labels at the home view to 10 or fewer.**
   - Numbers only on hover, while held, or at their station.
   - Fix the five-label pile-up at Halde (`resolved-17.png`) and event labels over buoys (`resolved.png`).
   - The masthead plus the staffs must carry the state.
10. **Make the stations and assets readable.**
    - Petrel and rival hulls at least 60 px at the home view, or carrying a wake or silhouette that reads.
    - The Fleet station must frame Petrel, Kittiwake, the gliders and the AUV.
    - The Clients station must frame each client hull with its buoys and staff.
    - Add a deterministic shot of the **unaffordable** cluster state.

## 9. Verdict

**KEEP ONLY IF.** The direction owns the best raw material in the project: light, water you want to look at, a tide that makes a turn feel like time, and a fairway that makes money physical. It also earned its place with working play and honest sim plumbing.

But as rendered today it fails its own thesis. The one thing the water must say, "this is a guess, not a measurement", is invisible. It also fails the brief's hardest line, "not a primitive low-poly student project", in every frame that shows the harbour.

Keep it only if the next pass delivers must-fix 1 to 4 and they are verified by no-text renders. If B's guess still can't be told from A's truth without a caption, kill it and harvest the water shader, the fairway and the turbine-colour consequence into whichever direction survives.
