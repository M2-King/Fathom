# Clear Water after the polish pass: Independent Critic review

Lead: Game Experience Designer. Reviewer: Independent Design Critic.

I opened all 27 PNGs in `prototypes/clear-water/shots/`. I compared each of the 20 that existed before with its version at `8ef0a03`. I played the build from plain `index.html` in nine `tools/shot.mjs` sessions with no `?shot=`. In those sessions I read live state only through `console.error` probes of `window.__app`. I re-ran the no-text, capsule (`--scale 0.24`) and 1366×768 tests myself, and measured pixel differences and grey areas with a small script. My renders are in `design/03-review/renders/clear-water/` (24 files). I treated every row of the README's *Polish pass* table and every claim in the builder's summary as unverified until I saw it on screen or in live state.

**Verdict: KEEP ONLY IF.** The thesis now shows in the pixels. Unknown water is pewter, known deep water is blue, and `late.png` reads as the company's knowledge seen as territory. The interaction layer is now the most complete in the project: commit inks the future, the flood is gated, month 15 has three real verbs, and every rival lens and inspect works from the keyboard. But the fix has three costs:
- The sea now reads as a **fog-of-war reveal**: a dimmed unexplored area, coloured explored patches and a bright border. That is the genre reflex the brief asked us to break (§4, item 10).
- The station frames have gone **60–74% flat lavender-grey**.
- The "beautiful clarity front" is a **stair-stepped, cream, texel-edged line** that reads as surf foam.

The near field is still primitive, and a new world-edge regression appears at the Fleet station. The conditions are in §8.

---

## 0. Checks I ran

| Check | Result |
| --- | --- |
| `sha256sum sim/fathom-sim.js` | `9283b19c26c73c4aca3410d24736bf143e4fa506b7300b09b3f0f4084e6c9125`. It matches, so the sim is unmodified. |
| Typed-in thresholds and outcomes (grep of `js/`) | **No invented outcomes.** Staff bars come from `contract.needs[i].min` (`view.js` `need()`). The `0.8`, `0.5` and `?? 0.82` literals are gone. What remains: <br>• `SIM_RULES = { tier3Rep: 70, tier3Contract: 'vesper-wind' }` (`view.js:111`) restates the sim's gate (`fathom-sim.js:496`), and `main.js:549` types "opens at tier 3". Both are listed as an adapter. <br>• Rival knowledge for the lens is invented: `knowledge.js:190–192` sets Meridian's Shelf to 0.9, Abyssal's Ember to 0.05 and Tidewright's Halde to 0.4 + share. This is listed, but a whole system view is drawn from it. <br>• `main.js:442` reads the Halde outcome by matching `/undercut/` in the sim's prose. |
| Console errors | **None** in any run: 9 live sessions, the no-text hovers, capsule ×2, 1366 live, and 1366 `resolved-17` and `late`. The only console lines were my own `PROBE` diagnostics. |
| Live play from plain `index.html` | See §3. Every row marked "live" was checked by a probe of `window.__app` state, not only by a screenshot. |
| No-text | Live `?notext=1`: overview, then hovers A, B and C (`notext-banks-overview-A-B-C.jpg`, `notext-halde-overview-A-B-C.jpg`), plus month 17 and month 18 (`live-08`). |
| Capsule 460×215 | `capsule-460-plain-and-notext.jpg` |
| 1366×768 | `w1366-preview-A-live.jpg` and `w1366-resolved-17.jpg`, plus live B, C, hall and clients |

Pixel measurements (my script, 1920×1080):
- **No-text option frames against the no-text overview.** I counted the share of pixels whose largest channel changed by more than 48/255. Wave animation alone (overview against overview a few seconds later) gives 0.22%. A gives **0.84%**, B **2.12%** and C **0.70%**.
- **The Banks box** (x 1090–1900, y 500–600). Mean change: B **13.4/255** (the target was 15), A 5.4 and C 3.6. This confirms the builder's 13.0.
- **Low-saturation grey-blue area**, from y 380 to 1000, before → now. Measured with a crude mask, so read the trend rather than the exact figures:
  - `system-contracts`: 14% → **72%**
  - `system-fleet`: 6% → **60%**
  - `system-rivals`: 24% → **74%**
  - `late`: 41% → 55%
  - `overview`: 30% → 33%, almost unchanged
- **Mean saturation of `turn1`**: 87 → 71.

---

## 1. Scores

| # | Question | Before | Now | Evidence |
| --- | --- | --- | --- | --- |
| 1 | Want to play it after one Steam screenshot? | 2 | **2** | The overview is calmer: 10 labels, and no trees or box house in frame. But the bottom 12% is still a flat grey slab, with a hall that reads as stepped bleachers or solar racks and a white toy Kittiwake with a stick gantry (`crop-overview-near-field.jpg`). The band that was ultramarine is now pewter. The capsule still reads as a generic lagoon builder (`capsule-460-plain-and-notext.jpg`). |
| 2 | A real game rather than software? | 3 | **3** | The loop is now a game: gate, ink, three month-15 verbs, rival lenses and undo all work live (§3). But the station frames look like a 3D GIS map, with flat lavender fills, chart hatching, a ruled rectangle at Corran and a floating terrain plate (`live-09-all-stations-sheet.jpg`). |
| 3 | Company ownership and strategic decision-making? | 3 | **4** | Consequences are now drawn where they land and stay drawn on commit. Staffs carry the sim's projection ("Bedrock 74% → 84%, wins in month 17 against Abyssal's 82%"). A ghost client sails for Abyssal, turbines are coloured by the winner, and the fairway reads 8.0 → 10.9 (`committed-A.png`, `live-03-committed-B-inked.jpg`). `late.png` reads as territory. |
| 4 | Fresh, light, mature, inviting? | 3 | **3** | The shelf's turquoise is still the freshest image in the project. Against it: the pewter now covers 60–74% of the station frames (`cmp-system-contracts-before-after.jpg`), `turn1` lost its saturated sea (`cmp-turn1-before-after.jpg`), and haze still greys `late`. It is more mature and less inviting. |
| 5 | Recognisable identity without the logo? | 2 | **3** | Clear patches cut into a pewter sea are now an ownable picture in `late.png` and `system-fleet.png`. But it reads as a fog-of-war reveal, and at capsule size it is still a turquoise lagoon (`capsule-460-plain-and-notext.jpg`). |
| 6 | Deep gameplay (10 systems, 30+ h) without overwhelming? | 2 | **3** | Month 15 now has assign (drag a course), lease and recall, all undoable (live, §3). All three rival lenses and keyboard inspection work. Still missing: allocate and bids. The Fleet station is a basin map of specks. `late` carries about 25 labels and does not rank its three open matters. |
| 7 | Attractive and comfortable over long sessions? | 3 | **3** | Type and timing are comfortable, there are 10 labels at home, and any key hurries the flood. But the large flat grey planes, the aliased fronts, label pile-ups at Halde (`w1366-resolved-17.jpg`) and an unmeasured GPU cost (850 ms a frame on SwiftShader) are all risks for hour 30. |
| 8 | Creativity structural rather than decorative? | 3 | **4** | Clarity as knowledge, ink on commit, the B trap, and turbines and ghost client from `game.preview` are structural. In B the Banks turn amber ("ours-looking") while the turbines turn aubergine ("theirs"), in one frame. The rival lens is not structural: it draws invented estimates as flat paint. |

My previous scores: **2 3 3 3 2 2 3 3**. Now: **2 3 4 3 3 3 3 4**.

---

## 2. The Director's biggest failure: "unknown must not read as deep"

**Mostly fixed, at a price, and the fix has its own problem.**

What is fixed (pixels):
- **Unknown no longer carries a depth hue.** In `late.png` the clear patches (Halde, Gannet Deep, Corran, Skerry, Vesper, Shelf) sit in a matte lavender-grey sea. The known-deep ones (Corran, Gannet) are saturated blue and the unknown is grey. This is the frame that proves it.
- **Turn 1 against month 14.** `turn1.png` shows one clear swath in a pewter sea; `overview.png` shows the shelf and the Banks open.
- **Known deep water separates from unknown deep water without the lens.** At home, Corran's measured swath is a blue patch against pewter (`overview.png`, about x 1130–1370, y 455–490). It is about 240×35 px.

What is not fixed, or newly broken:
- **It reads as fog of war, not as an opaque sea.** A desaturated unexplored area, a coloured explored area and a bright edge is the standard reveal mask. design.md says "There is no fog"; the pixels say otherwise.
- **At home the pewter also reads as distance haze.** The overview's grey area barely changed (30% → 33%). The band between the shelf and the islands went from ultramarine to grey, which a viewer can read as atmosphere.
- **The front is not the "crisp, beautiful" signature image.** It is a texel staircase with dash gaps, in cream rather than legible gold, and the dark lip is invisible at home (`crop-clarity-front-staircase-x3.jpg`). With a beach-coloured rim, the Banks and Shelf patches read as sand shoals and atolls, so the shallow/deep confound survives at their edges.
- **Modelled water reads as milky sand, not as a doubled guess.** At the Banks station the modelled half is white haze (`system-models.png`). B's "halo" is a muddy dark rim (`notext-banks-overview-A-B-C.jpg`). The 170 m offset cannot be seen at any station I visited.
- **The front does not advance from the hull.** No seam is visible in `resolving.png` or in my live mid-flood frame.
- **It costs the direction its best asset.** The station frames are now mostly flat lavender: `system-contracts.png` has a dead plane over the lower half, `system-progression.png` has a dead foreground, and `system-fleet.png` and `system-rivals.png` are each 60–74% grey.

---

## 3. Polish pass rows that are false or partial

| Row | Builder | My finding | Evidence |
| --- | --- | --- | --- |
| D1 three materials | done | **Partial.** Unknown and measured separate. Modelled reads as milky-white sand; the "doubled floor" is not visible at home or at the Banks station. | `system-models.png`, `notext-banks-overview-A-B-C.jpg` |
| D1 clarity front | done | **Partial.** It is hard-edged but stair-stepped along texels, with gaps, and reads cream like surf foam. No dark lip is visible at home. | `crop-clarity-front-staircase-x3.jpg` |
| D1 front advances during the flood | partial | **Not visible.** No seam in `resolving.png` or in my live flood frame. | `resolving.png` |
| D1 rival lens as their own clarity | done | **Partial.** The patches follow the seabed and carry the right tint, but they are opaque, flat lavender fills with no seabed seen through them. That is a choropleth, not "clear water stained". The data is an estimate from market share. | `system-rivals.png` x 0–1000, y 420–630; `knowledge.js:188–200` |
| D2 / C2 near field | partial | **Partial, plus a regression.** The Fleet station now shows the terrain plate's straight edge and the void beneath it. | `crop-fleet-world-plate-edge.jpg`, `cmp-system-fleet-before-after.jpg` |
| D3 / C3 consequences on the water | done | **Done in letter, weak in read.** Each no-text option has at least 4 channels, but they change only 0.7–2.1% of the frame. Ghost buoys are about 10 px and ghost floats about 20 px. The ghost client is a flat purple slab. | `notext-halde-overview-A-B-C.jpg` |
| D4 / C4 / I8 payoff | partial | **Agree.** Also: the boom's floats reappear as a red stripe beside Halde rather than hauled aside at Ember. The lost renewal *does* sail away by month 18 (an aubergine pennant on the staff, the client hull leaving), which the builder undersold. | `crop-month17-boom-floats-left-near-halde.jpg`, `live-08-month18-notext-lost-renewal.jpg` |
| D5 / C7 calm the world | partial | **Agree.** Also: the station frames are now 60–74% flat pewter. | `cmp-system-contracts-before-after.jpg` |
| D6 every interaction fix | done | **Partial.** See I3, I4, I7 and C5. | |
| I3 projections, one number | done | **Partial.** The runway is fixed. But preview A's sky says "Halde forecasts dip to 78%" while its staff says "Tidewatch 80% → 81%", in the same frame, with no explanation. | `preview-A.png` |
| I4 open levers marked | done | **Partial.** After letting month 14 ride, the month-15 sky says "Touch Petrel…" but Petrel and her flag are off screen at home (live probe: screen x = −228). | `live-05-month15-ride-petrel-offscreen.jpg` |
| I7 never drop a tracked number | done | **Partial.** At month 18 on the A path, the Halde staff reads "**lost in month undefined**". | `crop-month18-lost-in-month-undefined.jpg` |
| C5 contradictions and stale states | done | **False.** Four problems: <br>• "lost in month undefined" (month 18). <br>• After the month-15 assign, the event "Kittiwake is out of maintenance and ready in Shelf North" travels with the hull to Corran. <br>• Kittiwake's hover still says "drag a course to send it" after she has been sent. <br>• 78% against 81% (see I3). | `live-06-month15-assign-stale-event-label.jpg`, `live-07` |
| C6 month 15 playable | done | **Done, with a gap.** The order is not inked: no course is drawn, and Kittiwake jumps straight to Corran during slack. | `live-06` |
| C10 stations readable | partial | **Agree, and "Fleet reframed" overstates it.** The Fleet station is a whole-basin map where hulls are specks. Clients frames one of three clients. Petrel is still about 30 px, and Abyssal and the ghost hulls are boxes. | `live-09-all-stations-sheet.jpg` |
| C1, C8, C9 | partial | **Agree.** I confirm 13.4/255 at the Banks, lawnmower swaths (Corran is a ruled rectangle in `late.png`), and the Halde pile-up. | |

**Verified as done, live:**

| Row | What I checked |
| --- | --- |
| I1 ink on commit | A by press-and-hold, B by Tab and a held Enter (`live-03`). |
| I2 flood gate | The first Space hold leaves month 14 with `rideAsked=true` and the sky line "The Banks question is still open" (`live-01`). The second runs the month, and month 15 re-asks. |
| I5 rival clicks | Abyssal → 7, a second click → 0, Meridian → 9, double-click on Abyssal → 7, Tidewright after commit → 8. |
| I6 commit safety | Press and slide 200 px off: `decided` stays null. A quick release gives `held: "A"`. For a half-way capture I set `app.hold.dur` to 40 s in-page, for the capture only. It showed the arc filling round Petrel with the HUD ring at 0° (`live-02`, `live-02b`). |
| I9 keyboard parity | I×9 reaches Kittiwake ("Unavailable: in dry dock for 1 more month") and I×3 more reaches Skua ("22% chance of losing it this month"). R cycles 7, 8, 9, 0. |
| I10 sim reads | No literal bars. The tier-3 rule is shown at the boom. Unaffordable is a real path. 2.7 is shown in the danger tone. |
| C6 month-15 verbs | Drag Kittiwake to Corran → transit, bathymetry. Hold the containers → leased 16 → 24. Hold Skua → returning. Z undoes each. |
| Stations | Keys 2–8 and the strip all reach their station and return home. "Chosen this month" no longer appears in month 15. |

---

## 4. Generic-AI tells and must-not-resemble failures still visible

1. **Primitive low-poly student project.** Still the brief's hardest line, and still failed near the camera:
   - Kittiwake out of dry dock is a white block with a stick gantry, parked at the quay's end (`resolved.png` x 1500–1800, y 830–950).
   - The dry-dock gantry is a yellow box portal (`resolved.png` x 880–1040).
   - The quay is a flat grey slab in every home frame.
   - The cluster wing is racks on stilts (`unaffordable.png` x 100–700, y 460–630).
   - The Ember stacks have vertical skirts (`system-progression.png`).
   - Abyssal hulls are boxes (`system-models.png` x 1120–1170).
   - The ghost hulls are flat purple slabs (`committed-A.png` at Halde, `notext-preview-A.png` x 980–1110).
   - The turbines are translucent sticks (`system-models.png`).
2. **A visible world edge (new).** At the Fleet station the basin is a terrain plate with a straight edge over a pale void (`crop-fleet-world-plate-edge.jpg`). In `late.png` the far shore still ends in straight cuts.
3. **GIS and infographic devices.**
   - The rival lens is flat categorical fills (`system-rivals.png`).
   - Ember uses a chart-magenta restricted-area hatch (`system-progression.png`).
   - Survey coverage is ruled rectangles and trapezoids (`late.png` Corran x 880–1340, y 430–545; `turn1.png` Shelf, with two white laser-like lines from Petrel).
   - The front is a texel staircase.
4. **Fog of war.** Grey unexplored, coloured explored and a bright border: the genre's most recognisable map device, now the core image (`late.png`, `system-fleet.png`).
5. **Tracked-out uppercase place names with italic grey glosses** ("HALDE STRAIT / we know 45% of it", `system-fleet.png`).
6. **A centred headline plus a centred sub-paragraph in the sky**, in every frame: the web-hero pattern.
7. **Annotated map at scale.** About 25 labels in `late.png`; three labels and two hulls pile up at Halde in `resolved-17.png` and `w1366-resolved-17.jpg`.
8. **Haze.** The top third of `late.png` is grey-lavender.
9. **The hall reads as stadium bleachers or solar racks** (`system-compute.png`, `crop-overview-near-field.jpg`). The clerestory-as-GPU idea is good, but the model is a stack of identical glazed rows.

Not present (credit): no dark navy and cyan, no glassmorphism, no cards or KPI tiles, no floating panels, no sonar rings, no parchment, no Inter or Space Grotesk, no A/B/C column, no pill buttons, no charts in the sky. The thick yellow selection ellipses are gone.

---

## 5. Strongest reasons this could still fail as a Steam game (ranked)

1. **The signature image is a fog-of-war mask.** The Director's own test ("read the company's position from the world") now passes in `late.png`. But it passes with the most familiar strategy-map device there is: a dimmed unexplored area, colour where you have been, a bright edge. A Steam visitor will see "explored territory", not "a company that sells knowledge of the sea". The same fix also drains the direction's one undisputed asset, the sunlit saturated sea, from most frames.
2. **It still looks like a three.js harbour demo up close.** Every home frame's bottom band, the hall station, the Clients jack-up and the Ember stacks are procedural boxes and extrusions. The Fleet station adds a floating terrain plate.
3. **The front, which should sell the game, is not beautiful.** It is a cream, stair-stepped texel edge that reads as surf foam, so the patches read as shoals. If the front is the identity, it needs to be the best-drawn line in the game, and right now it is an aliasing artefact.
4. **Comprehension still runs on words.** The no-text options differ from doing nothing by 0.7–2.1% of the pixels. The staffs' decisive information ("wins in month 17 against Abyssal's 82%") is text. Tier 3 opening is an absence. B's "confident but wrong" reads as "the Banks turn yellow".
5. **Scale.** `late.png` is a hazy map with about 25 labels and hulls as specks. The company's growth is not in frame: the harbour is cut out of the late view. Thirty hours from one fixed vista and eight fixed stations will feel thin.
6. **The label system is fragile across 36 months.** "lost in month undefined", stale event labels that follow hulls, and a sky that names a lever that is off screen all appeared within four months of play.
7. **Performance.** A full-screen refracted height-march water shader with caustics and three knowledge maps runs at 850 ms a frame on SwiftShader, and no GPU figure exists.

---

## 6. What is excellent and must survive into production

- **Knowledge as territory across time.** `turn1.png` → `overview.png` → `late.png` is the clearest picture of progression in the project, and the only frame set that answers the Director's yardstick.
- **Commit inks the future** (`committed-A.png`, `live-03`). The chosen projection stays drawn: course, ghost hulls in their owner's colour, turbine colour, B's amber, A's lifted Ember limit, and the runway "8.0 → 10.9". Pencil before ink, done right.
- **The gated tide.** The first hold asks and the second rides; the question returns each slack. Hold-to-commit shows an arc on the object. A drag-off cancels, a quick release picks up, and Z undoes. Any key hurries the flood. Everything has a keyboard path (Tab, held Enter, I/Shift+I, R, C, L, 1–8). This is the most complete interaction layer of the three directions.
- **Month-15 verbs as gestures**: drag a course from a hull to a water (assign), hold the containers (lease), hold the AUV (recall), each undoable through the sim.
- **Turbines coloured by the projected winner, and B's irony.** The Banks drawn amber and over-confident while the turbines go aubergine: "it looks like ours, and they win", in one frame.
- **Sim honesty.** The hash matches. Bars and projections come from `game.preview`, staffs say "wins in month 17 against Abyssal's 82%", and the lost client sails away by month 18.
- **The shelf.** Turquoise shallows with caustics over sand, still the freshest water in the project.
- **The hall's clerestory as GPU state** (yellow training, pale serving, dark idle). `turn1.png`'s dark hall against month 14's lit hall is a good structural device. Keep the idea and rebuild the model.

---

## 7. What production would have to solve that a prototype cannot prove

- **Art pipeline.**
  - Hand-modelled hero hulls, harbour architecture, jack-up, turbines and volcanic stacks, all at one standard.
  - A real horizon: terrain skirts, far LOD and sea to the sky, with no plate edges.
  - A front drawn as an anti-aliased vector or signed-distance contour, not a mask edge.
  - Knowledge maps at a resolution that never shows texels.
  - A modelled-water material that cannot be confused with sand or shallow water.
  - An unknown material with life (wind lanes, swell, glint, cloud shadow) so it reads as opaque sea rather than a dimming overlay.
- **Performance.** The full-screen water shader, caustics and knowledge textures need a GPU budget and a min-spec measurement. The current evidence is a CPU rasteriser at about 1 fps.
- **Scale.**
  - 8+ regions, 10+ hulls and several open matters at once.
  - A label system that re-flows without pile-ups and never prints `undefined`.
  - An agenda that ranks open matters.
  - Hull silhouettes or wakes that read at distance.
  - A free camera, not only fixed stations.
  - Visible company growth: new halls, quays and hulls.
- **Readability at hour 30.**
  - When most of the basin is known, what carries the frontier? The fog-of-war contrast weakens exactly as the game deepens.
  - The six data domains must read: the L lens barely changes the home view.
  - The palette must be colour-blind safe: yellow, aubergine, coral, magenta and slate share the water.
  - A flood skip or auto-run will be needed for 36 months.
  - Sound is not built.
- **Rival data.** The rival lens is drawn from estimates invented in `knowledge.js`. Production needs the sim to model rival coverage, or the lens is decorative.

---

## 8. Verdict

**KEEP ONLY IF.** The pass delivered what the Director asked for most: unknown water no longer reads as deep, B's guess can be told from A's truth without a caption (13.4/255, amber against yellow pencil), commit inks, and the interaction layer is now complete and robust. That clears my previous kill condition.

Keep it only if the next pass meets all of these:
1. **Make the unknown a sea, not a mask.**
   - Give pewter water life (wind, swell, glint, cloud shadow) while keeping it depthless.
   - Redraw the front as an anti-aliased contour in a colour that cannot be read as surf.
   - Check: a no-text crop of `late.png` that a stranger describes as "clear water and opaque water", not "explored and unexplored".
2. **Craft the near field and the edges, or remove them from frame.** That means Kittiwake and the dry dock, the quay, the cluster wing, the ghost hulls and the Ember skirts. There must be no world edge at any station.
3. **Make modelled water a visible guess.** The doubled, offset floor must read at the Banks station without text.
4. **Fix the state bugs**: "lost in month undefined", event labels that follow hulls, the off-screen lever named in the sky, and 78% against 81%.
5. **Show a visible beginning when Ember opens**: hatch lifting on screen, or the first survey line. Not only an absence.

If the next pass cannot make the clarity front a beautiful, ownable line rather than a fog-of-war edge, harvest these into the surviving direction: the gated tide, ink on commit, the fairway, the turbines-by-winner and the shelf water.
