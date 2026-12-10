# The Model Room after the polish pass: Independent Critic review

Lead: Creative Engineer. Reviewer: Independent Design Critic.
I opened all 29 PNGs in `prototypes/model-room/shots/` and compared each one that existed before with its version at `8ef0a03`. I played the prototype from plain `index.html` in seven separate `tools/shot.mjs` sessions with no `?shot=`. I re-ran the no-text, capsule and 1366×768 tests myself. My renders and crops are in `design/03-review/renders/model-room/` (22 files). I treated every claim in the README and in the builder's summary as unverified until I saw it on screen or in live state.

**Verdict: KEEP ONLY IF.** The server room has gone, and the board now reads as sea, even at capsule size. This is a real change, and the biggest one of the pass. The consequences of each option are now objects on the rail, the client margin and the Banks, and the interaction bugs are fixed in live play. But what replaced the server room is a white kitchen-and-office fit-out. The table is still an archviz model carrying about 15 floating labels and 4 large etched names. B's thesis still reads backwards at play distance. The props on the bench and the mill are still primitives, and the labels now pile onto each other instead of disappearing. The conditions are in the last section.

---

## 0. Checks I ran

| Check | Result |
| --- | --- |
| `sha256sum sim/fathom-sim.js` | `9283b19c26c73c4aca3410d24736bf143e4fa506b7300b09b3f0f4084e6c9125`. It matches, and `cmp` with `prototypes/shared/fathom-sim.js` is identical. |
| Typed-in thresholds and outcomes (grep of `src/`) | The old literals are gone. `80% to qualify` and `bar 80%` come from `needs[].min`. Deadline and renewal come from the contract records. Tidewright's share comes from `payoutShare`. The decision month is `game.state.turn`. Reputation 70 and the 2-month install time are probed from scratch `createGame()` copies (`main.js:48-54`). The adapter fallbacks are `?? null`. One rule is still transcribed: the lid label's "tier 3 … **and the Vesper siting won**" (`main.js:684, 839`). The probe marks the siting won before it searches, so it never tests that this condition is needed. The rival sentences are now the sim's own event text. |
| Console errors | **None** in any run: 7 live sessions, capsule, capsule no-text, 1366 ×3, no-text ×2, resolving t=0.45. The only console lines were my own `STATE`/`LABELS` diagnostics. |
| Live play, plain `index.html` | Hovered A, B and C (preview = A/B/C). Slow drag of the real Petrel: `held=A`, `carry=0.525` mid-drag with the hull off Halde on her route (`live-03-middrag.jpg`), then `overBanks=true`, release → `decided=A` (`live-04`). A fast `drag` step also commits. Esc → still A. G, Esc, Esc → still A. Backspace → `decided=null` with the "Taken back" note (`live-05`). Space when undecided → "Choose for Vesper first" (`live-06`). Tab, Enter → held. Space → hint, not committed (`live-07`). Enter → committed. Hold Space → month 15 (`live-08`). Played on to the month-17 win live (`live-09`) and month 19 (`live-10`). A cancelled pick-up leaves the Petrel visible at y = 0. After a wheel lean the proposal labels persist. After Tab ×3, Enter, Enter, the Banks reads "measured 38% → 62% · their cores" (the C fix holds). After a resolve, 15 s idle does not advance the month. Keys F G C R M K P E reach all 8 views and Esc returns each time. Clicks on a cabinet, the bench, the cable client, the mill, the rail, the nameplate, the lid and Kittiwake walk to the right view and back. |
| Fast-forward | The code is correct (`speed 1 → 6 → t = 1`). Under SwiftShader a 1.7 s frame at 6× finishes the month in one frame, so the two stages can't be told apart live. Also under SwiftShader, Playwright's Space *tap* arrives more than 800 ms after keydown, so a tap passes a month. That is a harness artefact at under 1 fps, not something a player at 60 fps would hit. |
| No-text | `notext-sheet.jpg`: overview, A, B, C, committed and resolved-17 at half scale. |
| Capsule 461×259 | `capsule-overview.jpg` and `capsule-overview-notext.jpg` |
| 1366×768 | `w1366-preview-B.jpg`, `w1366-system-contracts.jpg`, `w1366-late.jpg` |

---

## 1. Scores

| # | Question | Before | Now | Evidence |
| --- | --- | --- | --- | --- |
| 1 | Want to play it after one Steam screenshot? | 2 | **3** | The teal resin block now carries the frame (`capsule-overview-notext.jpg`). But the image is still a calm archviz of a model in a white showroom, with no focal moment, and about 15 captions plus 4 etched names in `overview.png`. |
| 2 | A real game rather than software? | 3 | **3** | Physical look-ahead objects and the drag-the-Petrel gesture are game-like (`live-03`). But the decision is still read from text clustered round the gauge staffs, and the compute and models views are captions on a blank, glaring wall (`system-compute.png`, `system-models.png`). |
| 3 | Company ownership and strategic decision-making? | 3 | **4** | The stake is stated over the Banks. Each option changes the rail (rod 7.1 / 5.4 / 7.1), the fee discs and who holds the Banks (`crop-rail-ABC.jpg`). The Halde advisory is now labelled in the contracts view (`w1366-system-contracts.jpg`). |
| 4 | Fresh, light, mature, inviting? | 2 | **3** | It is light and mature, and the sea brings colour. But the room is white kitchen base units on grey tile (`crop-cabinets-bench.jpg`), the land is a noisy fingerprint texture, and nothing moves or lives in the main view. |
| 5 | Recognisable identity without the logo? | 3 | **3** | A resin block with a cut-face section is a distinct silhouette. At thumbnail it reads as "a terrain model in a glass tank in a museum", the white cabinets are generic, and the type is still Mona Sans, GitHub's face. |
| 6 | Deep gameplay (10 systems, 30+ h) without overwhelming? | 3 | **3** | All 8 views are reachable by key and click, and back. But month 14 already carries ~15 labels. In the late state the clients and three open matters pile up at the right end of a fixed 36-month rail, with labels over the client models and the etched names (`w1366-late.jpg`). The table never grows. |
| 7 | Attractive and comfortable over long sessions? | 2 | **3** | The speckle and the neon have gone, and the palette is restful. But pinned labels collide with each other and are crossed by staffs and rails (`crop-label-collisions.jpg`). Grey sub-lines sit on pale grounds, walls glare in three system views, and frame time on a GPU is still unmeasured. |
| 8 | Creativity structural rather than decorative? | 4 | **4** | Consequences as objects (glass carriage and rod, fee split, seal or hull on the Banks), glass that turns to enamel on commit, and carving as knowledge. B's "same guess, finer" still reads as *more* cobalt on the Banks (`crop-banks-ABC-overview-scale.jpg`). |

The builder's self-scores were 3, 4, 4, 4, 3, 3, **5**, 3. A 5 for long-session comfort is not supported. Q2 and Q4 are a point high.

---

## 2. The Director's biggest failure: "kill the server room"

**Mostly fixed. The sea is fixed. The cabinets are not clean.**

- **Sea (D2): fixed.** `capsule-overview-notext.jpg` and `capsule.png` read "ocean model in a tank" at once: teal resin to sea level, pale shelves, deep trench, limestone land and a cut-face section. `turn1.png` is now the best frame in the set.
- **Server room (D1): the black and the neon are gone, but the fix is understated and leaves a residue.**
  - Nothing is black, and there are no saturated bars. But each frosted top still shows **two soft horizontal strips of blue (training) or warm (serving) light**: LED bars seen through frosting (`crop-cabinets-bench.jpg`, rows 1 and 2).
  - The band is not "~13% of the height". In `overview.png` the cabinets run from y≈20 to y≈240 at x=150, which is **about 20% of the frame height**. Across the whole width (cabinets plus glass bays, minus the bench in front) I estimate **about 14% of the area**. Both are over the Director's ~10%.
  - What replaced the racks reads as **white kitchen base units or office pedestals with bar pulls**. That is a new generic (an interior fit-out), not "the hall's own material".
- **Primitives (D4): partly fixed.** The floating hand is gone. The rival bench is still **blank coloured trapezoid bricks plus plain cylinders**; the new flagship boats are the only real gain (`crop-cabinets-bench.jpg`, row 3). The mill is an extruded grey beam with a white pill-shaped spindle, and its shadow is now the dark band across the board (`resolving-t045-no-fresh-cut.jpg`).

---

## 3. Polish pass rows that are false or partial

Rows the builder marked *partial* that I agree with: Critic 4, Critic 7, Interaction 6 and Interaction 9. I list them only where the evidence is worse than the README says.

| Row | README says | Finding |
| --- | --- | --- |
| D1 / Critic 1 | partial: ~13% of height, ~10% of area | **Partial, and understated.** The band is ~20% of height at the sides and ~14% of area by my measurement. Soft blue and warm bars remain in every frosted top (`crop-cabinets-bench.jpg`). |
| D3 / Critic 3 | done | **Partial.** The rail, fee and Banks objects are real and differ per option (`crop-rail-ABC.jpg`). But A's Halde client "walking off" is a tilted grey token below the rail, and the README itself lists that under Known gaps. The rail differences are 20–40 px inside a cluster of staffs and models. At half scale (`notext-sheet.jpg`) only the Banks visibly differs. |
| D4 / Critic 9 | done | **Partial.** The hand is gone and the Tidewatch lines are calm (true). But the "name wedges" are blank coloured prisms, the "share stacks" are single cylinders and the mill is a plain beam: none of them at vessel fidelity (`system-rivals.png`, `resolving.png`). |
| D5 | done | **Mostly true, verified live.** Esc, Backspace, drag (slow and fast), Space while held, the cancelled pick-up and the tier at month 17 all work. The "label culling" fix trades culling for **overlap**: pinned labels are placed even when they collide (`labels.js`: `if (!got && it.pin) got = clampR(x, y)`). In `unaffordable.png` "80% to qualify" is buried under the Corran hover label. In `system-fleet.png` "Abyssal ≈82" and "80% to qualify" overprint each other. |
| Critic 5 | done | **Partial.** The turbines walk and the seal lands (`notext-resolved-17.png`), and the month is skippable. But "fresh-cut white and dust" is not visible at overview in `resolving.png` or in my t=0.45 render. The win is still announced by a 16 px sentence that the gauge staff crosses (`resolved-17.png`). The tier reveal is spoiled (next row). |
| Interaction 8 | done: "the tier pin goes in after it (`resolving-17.png` still shows the lid and tier 2)" | **False for the text.** In `resolving-17.png` the nameplate reads "**Basin authority, tier 3 of 5 · reputation 70**" next to "Ember Ridge · locked · opens at tier 3" (`crop-resolving17-tier-vs-lid.jpg`). Live, at `t = 0` of the 16→17 month, the DOM label already reads tier 3 while the lid label reads locked (logged). The cause is that `beginResolve()` calls `updateLabels()` while `app.resolveT` still holds 1 from the previous month (`main.js:651, 1103`), and the label is not refreshed until t > 0.93. Only the physical pins wait. |
| Critic 8 | done | **Partial.** Nothing clips at the viewport edge, and VESPER BANKS is legible (true). But labels are drawn over geometry and over the etched names. In `preview-B.png` "Corran Cable Route Survey" lies across "Corran Trench". In `w1366-preview-B.jpg` "Shipping renewal holds" sits on the rail, and "4.82M" sits on the glass carriage. In `w1366-late.jpg` the runway label lies over the client models. In `system-money.png` the hint line runs through the cable drum. "Halde Strait" loses its first letters to the shoreline. |
| Critic 10 / Interaction 10 | done | **True with one nit.** "and the Vesper siting won" and "tier 3" in the lid label are transcribed rules. |
| `states.png` (Critic 7) | "locked (Ember lid, labelled)" | **Partial.** In that frame the lid label is the preview's "Tier 3 at month 17 · Ember Ridge opens", not a locked label. |
| Builder summary, D1 | "top ~13% of the frame height across ~75% of its width" | **Inaccurate.** See D1 above. |

---

## 4. Generic-AI tells and must-not-resemble failures still visible

1. **Interior-fit-out archviz.** White base units with bar pulls, grey tile, blank pale walls and glass (`overview.png` top band, `system-compute.png`). The server room became a showroom kitchen or office, which is the "corporate website render" look.
2. **Softened LED bars.** Blue and amber strips glow inside every cabinet top. This is the §6 cyan/amber tell, frosted rather than removed (`crop-cabinets-bench.jpg`).
3. **Dramatic light that carries nothing.** Volumetric cones on a blank wall and blown-out glare patches cover 60% of `system-models.png`. A glare blob fills the wall in `system-compute.png`, and the top quarter of `system-rivals.png` is overexposed.
4. **Infographic annotation.** The Vesper gauge cluster carries 4–5 halo captions round three staffs (`preview-A.png`, x 700–1010, y 700–820). The region readout in `system-data.png` is still a six-row table floating over the board.
5. **Low-poly student props.** Blank coloured bricks and cylinders on the bench, the nameplate as a blue prism, the carriage as a blue cylinder, and the mill as an extruded beam with a white pill (`system-rivals.png`, `system-money.png`, `resolving.png`).
6. **Text decals posing as engraving.** "Vesper Banks" and "Corran Trench" are large white sans letters laid at an angle on the resin. They read as UI overlay and collide with the labels (`preview-B.png`, `system-data.png`).
7. **Decorative noise.** The land's contour-ridge "fingerprint" texture (`system-rivals.png`, foreground). Shelf North stacks camo blotches, diagonal stripes, white streamlines and gliders (`system-data.png`).
8. **Science-museum exhibit.** A model sea in a glass tank with toy boats on a white table in a white room reads as an educational exhibit. That is close to "children's educational game" when it should read as a game (`capsule-overview-notext.jpg`).
9. **Brand association.** Mona Sans, GitHub's corporate face, is still the only typeface.
10. **3D glass "if" objects.** These are mostly transformed with intent (glass means "if", enamel means committed). But the B ghost cabinets in the top right read as glassmorphism panels.

---

## 5. Strongest reasons it could still fail as a Steam game (ranked)

1. **The hero frame is a quiet archviz with captions.** A stranger sees "coastal model in a museum or showroom": no atmosphere, no focal event, a beige near margin of small toy pieces filling about a fifth of the frame, and about 20 text items. The sea fixed the thumbnail's first read, not its appeal.
2. **The decision still lives in text, and the clever encoding still misleads.** The consequence objects are 20–40 px and clustered in one strip of the margin. B's "finer cut, same guess" shows as *more* cobalt on the Banks, which tells the player the opposite of the thesis.
3. **A scale ceiling is built in.** The table is fixed and the 36-month rail is linear. Late game piles clients and open matters at the right end with overlapping labels. The room never grows, so a 30-hour arc looks like the same frame with more stripes.
4. **Generic surroundings.** The identity stops at the table edge. Cabinets, bench, mill, nameplate and walls are generic or primitive, and those are where the eye goes in four of the eight system views.
5. **The payoff is still mostly a sentence.** The turbines walk, but the tier is announced before the lid lifts, the re-cut leaves no visible fresh cut at overview, and the win text sits under a staff.
6. **Technical risk.** A 512×320 relief, 4096² shadows, a transparent resin pass and a long fragment shader run at about 1.7 s a frame in software, with no GPU number. The DOM label layer has no occlusion and no budget.
7. **One authored decision.** Every other month is "hold Space". The physical-proposal grammar has not been shown for any other system.

---

## 6. What is excellent and must survive into production

- **The sea cast in resin over carved plaster.** Depth as colour, land in another material, and a cut face showing the section. `turn1.png` is the best image in the set, and the board reads at 460 px.
- **Epistemic carving.** Measured, modelled and raw are three finishes of one material, and compute is the spacing of the tool paths. The idea is unique to this direction.
- **Consequences as objects, with glass for "if" and enamel for committed.** The glass carriage and the runway rod per option (A 7.1, B 5.4, C 7.1), Tidewright's green discs lifted off the fee, the hull and black seal on the Banks under B, and the turbines walking off the client's model at the win (`crop-rail-ABC.jpg`, `notext-resolved-17.png`).
- **Carrying the Petrel along her route and setting her down on the Banks.** It is the best commit gesture in the project. It now has safe undo (Backspace only), Esc that never takes back a commitment, hold-to-pass with a visible sleeve, and feedback before deciding. All of it is verified live.
- **The hall as the company, with click-to-walk navigation.** 8 of 8 views by key, 8 of 8 click targets, Esc back every time.
- **Engineering integrity.** The sim is unmodified, its rules are probed from scratch games rather than typed, and there are zero console errors.

---

## 7. What production must solve that this prototype cannot prove

- **Art pipeline.** Every prop is modelled in code. Production needs a modelled set at the vessels' fidelity (rival flagships, client models, mill, cabinets, nameplate) and a material library (plaster, resin, enamel, honed stone). Above all it needs an **art direction for the hall** that is neither a server room nor a kitchen.
- **Performance.** A GPU budget for the relief mesh, soft shadows, the transparent resin and refraction-like absorption, the DOM labels and the live drag. It must hold 60 fps on a mid laptop. The README's levers (2048² shadows, `dpr=1`, half-resolution normals) are untested.
- **A label system.** Occlusion-aware placement that avoids geometry and the etched names, level of detail by distance, and a hard budget (no more than ~10 at overview). Labels may not overprint when pinned.
- **Scale.** A rail beyond 36 linear months, a client margin that stacks, 8+ regions and 20+ vessels on one fixed table, and a room or table that visibly grows with the company.
- **Readability at hour 30.** The cobalt-as-"if" versus cobalt-as-ours grammar, glass versus enamel at 1366, colour-blind safety of rust, amber and green, hit targets (the glass Petrel is about 45×15 px), and the 7 s month repeated 36+ times a season.
- **Decision authoring.** A physical proposal grammar for every system: survey orders, training focus, contract offers and cluster purchases. The current sim offers one decision and nothing can be priced out (no unaffordable proposal exists).

---

## 8. Verdict and conditions

**KEEP ONLY IF** the next stage delivers all of the following. If it does not, harvest the resin-and-carving board, consequences-as-objects and the set-it-down gesture into the chosen direction, and retire this room.

1. **Art-direct the hall.** No kitchen or office units, no bars of light in any form, and no blank walls with glare. Cabinets, bench, mill and nameplate at vessel fidelity, or out of frame.
2. **Halve the text at overview.** No more than ~10 labels, with occlusion-aware placement and no overprinting, checked at 1920 and 1366 and in `late`.
3. **Make B legible as "same guess, finer" at play distance.** For example, fine hatch only, no cobalt fill, or a neutral colour for compute-only change. *Check:* in an overview-scale crop of the Banks, a stranger can tell which option adds knowledge.
4. **Fix the tier spoiler** (reset `app.resolveT` in `beginResolve`) and show a visible fresh cut at overview during the month.
5. **Measure frame time on a real GPU.**
