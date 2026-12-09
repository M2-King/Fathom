# The Model Room: Independent Critic review

Lead: Creative Engineer. Reviewer: Independent Design Critic.
I judged this from pixels: all 21 builder shots, plus 48 of my own renders in `review-shots/`. I treated every claim in the README and in the builder's summary as unverified until I saw it on screen.

**Verdict: KEEP ONLY IF.** This direction has the strongest structural idea in the project. The board's finish *is* the company's knowledge, compute changes the cut and not the truth, and the hall *is* the company. But the image it produces is an architectural-visualisation render of a sand-coloured terrain model in a server room. The ocean is absent, the consequences of the decision live in captions, and the payoff is a sentence. Keep it only if the next pass changes the look and makes the consequences physical. Conditions are in §8.

---

## 0. Checks I ran

| Check | Result |
| --- | --- |
| `sha256sum sim/fathom-sim.js` | `9283b19c…6c9125`. It matches, and it is identical to `prototypes/shared/fathom-sim.js`. The sim is unmodified. |
| Hard-coded outcomes (grep of `src/`) | Cash, accuracy, coverage, the verdict, Abyssal's offer and lease size all come from the sim. Literals remain, even though the README says thresholds are read from records: `main.js:532` `"80% to qualify"` plus `gy(0.8)`; `main.js:477/505/509` `s.turn <= 17`; `main.js:540/674` `"reputation 70"`; `main.js:639` `"2 months to install"`; `adapter.js` fallbacks `|| 17` / `|| 18`. The rival-reaction and renewal sentences (`main.js:586, 593`) are hand-written paraphrases keyed on the rival id, not sim text. Two of these show wrong or missing information on screen: (1) the preview says **"Tier 3 at month 18"** (`main.js:599`, `prog.turn + 1`), but the sim promotes at month 17, and `resolved-17.png` shows tier 3 at month 17; (2) option C's −25% payout (the sim says "+1.95M after Tidewright's share") is never shown in preview C, where the Vesper label still reads 2.60M. |
| Console errors | None, across 12 separate runs of `shot.mjs` (play steps, shot URLs, 1366, scale 0.24). |
| Real play from plain `index.html` | Found the decision; hovered A, B and C (`p02`–`p04`); picked up and put back (`p06`, `p07`, `q1`); used the Tab/Enter keyboard flow and committed B (`q2`, `q3`); undid with Esc (`q4`); committed A by dragging the Petrel (`d1`) and by click-and-drop (`p08`); passed the month by holding Space (`p09`–`p11`) and by holding the carriage (`d2`); navigated by clicking a rack, the bench, a client model, the gantry, the rail and the nameplate (`n1`–`n6`, 6 of 6 correct); hovered Kittiwake (`n7`); pressed D for the region view (`q5`). |
| No-text | `shots/notext.png` plus my own `notext-overview.jpg`, `notext-preview-B.jpg`, `notext-preview-C.jpg`, and a Vesper crop comparison. |
| Capsule (scale 0.24, 461×259) | `review-shots/capsule-overview.jpg` |
| 1366×768 | `w1366-preview-A.jpg`, `w1366-system-contracts.jpg`, `w1366-resolved-17.jpg` |

---

## 1. The eight questions

| # | Question | Score | Evidence |
| --- | --- | --- | --- |
| 1 | Want to play it after one Steam screenshot? | **2** | `overview.png` reads as an Enscape or SketchUp render: a beige dune model on a dark steel table, with eight black server cabinets and their blue and amber LED bars across the top fifth. At capsule size the racks are the most legible thing in the frame. Nothing says "ocean". |
| 2 | A real game rather than software? | **3** | Real tokens, a physical rail, gestures (drag the Petrel to commit, hold the carriage) and walkable views make it feel like an object. But every number that matters is a floating 14–16 px caption, and system views such as `system-models.png` and `system-compute.png` are captions on blank walls. |
| 3 | Company ownership and strategic decision-making? | **3** | The hall-as-company mapping works, and clicking walked to every system. The three proposals sit in the world. But the contract at stake in option A (Halde Strait Shipping Advisory) has **no label in the contracts view** (`n3-click-client.jpg`), and B and C show no physical rival reaction. |
| 4 | Fresh, light, mature, inviting? | **2** | Light and mature, yes. Fresh and inviting, no: it is a monochrome beige-and-grey institutional room with no water, no people, no sky in the main view, and no colour except cobalt and the racks' LEDs. "Mature without being oppressive" tips into sterile. |
| 5 | Recognisable identity without the logo? | **3** | "Plaster sea relief in a model hall" is distinct from the phase-1 look. But the identifying elements read as generic data-centre archviz (racks, glass, concrete). The type is Mona Sans, GitHub's corporate face. |
| 6 | Deep gameplay (10 systems, 30+ h) without overwhelming? | **3** | Every system has a place, and the drill-down navigation works. But the late frame (`late.png`) shows scale only as more diagonal tool-path stripes and a crowded right end of the rail. The table and room never grow. Months without a decision offer nothing but "hold Space" (`d2`, mode=resolved, nothing to do). |
| 7 | Attractive and comfortable over long sessions? | **2** | The value range is calm, but there is lasting noise: blue dotted, aliased Tidewatch squiggles over Shelf North and Halde (`system-data.png`, `system-rivals.png`), zebra survey stripes, dark blotchy soft-shadow smudges on Ember Ridge (`overview.png`, bottom left), a heavy black table frame, and 14 px grey sub-lines over plaster. Frame time is 1.7 s per frame in software and unmeasured on a GPU. |
| 8 | Creativity structural rather than decorative? | **4** | Yes, and this is the reason to keep it. Measured, modelled and raw are three finishes of one material, spacing is compute, and B is a finer cut over the same guess. Proposals lie where they act, and the rail carries cash and runway. Light as time is real between `turn1.png` and `late.png`. |

---

## 2. Generic-AI tells and must-not-resemble failures, and where they are

1. **Server-room stock image.** Near-black cabinets with glowing blue (training) and amber (serving) LED bars fill the top 20% of `overview.png`, every preview, `resolved*.png` and `late.png`, and dominate `system-compute.png` and `system-models.png`. This is the §6 tell "black with cyan or amber neon", relocated onto literal racks. It is the most predictable picture of an AI company.
2. **Architectural visualisation / corporate website.** The flat concrete floor, beige walls, floor-to-ceiling glass and frosted-glass ghosts in `system-models.png` read as an office-fitout render. The builder's self-assessment says the same.
3. **3D glassmorphism.** The proposal racks for B are translucent blue glass boxes, with saturated blue slabs when hovered (`preview-B.png`, top right; `notext-preview-B.jpg`).
4. **Primitive, low-poly-student props.** The rivals' bench is three flat coloured rectangles with a cylinder each on a white plinth (`system-rivals.png`, `system-compute.png`, foreground). The gantry is a plain grey box beam with a white cube head (`resolving.png`). The "hand" that moves rivals' pieces is a **floating black cylinder** (`review-shots/s-resolving-t0.55.jpg`, centre), and its shadow is a giant arm-shaped smear across the board (`s-resolving-t0.35.jpg`).
5. **Decorative noise passing as data.** The Tidewatch flow is drawn as speckled blue dotted contours with visible aliasing. It looks like noise texture laid over the sea (`system-data.png`, `system-rivals.png`, bottom).
6. **Dramatic lighting that carries nothing.** In `system-models.png` the volumetric spotlight cones from the projectors carry no data (their brightness does not visibly encode accuracy), and labels float on a blank wall that fills 60% of the frame.
7. **Infographic callouts and a data table.** The halo labels float in the air (`system-models.png`), and the region readout in `system-data.png` is a six-row borderless DOM table laid over the Abyssal vessel. That is a panel in all but name.
8. **Brand association.** Mona Sans is GitHub's own corporate typeface, which ties the game's voice to a developer-SaaS brand.
9. **Rendering artefacts read as grime.** The row of dark soft-shadow blobs under the Ember lid (`overview.png`, x 230–500, y 680–770; `system-progression.png`) looks like dirt on the plaster.
10. **Minor: tracked uppercase engraved names.** These are defensible as engraving, but only CORRAN TRENCH and EMBER RIDGE are legible. VESPER BANKS, HALDE STRAIT and SHELF NORTH cannot be seen in the overview (crop of `overview.png`), so the decision's own regions have no names on the board.

---

## 3. The Director's non-negotiables (selection §4)

| Requirement | Met? | Evidence |
| --- | --- | --- |
| Every number from the unmodified sim; simulated data marked | **Mostly** | The hash matches. The literals listed in §0 remain, and there is one off-by-one (Tier 3 "month 18" against 17 in `resolved-17.png`). The mark is present on every shot, but at 1366 it is dark text on the dark table band (`overview-1366.png`, bottom right). |
| Decision made by acting in the world, no A/B/C column or pill | **Met** | Glass Petrel on Vesper, glass racks in the empty bays, Tidewright's core tray (`overview.png`). Drag-to-commit works (`d1-drag-commit.jpg`). |
| Each option visibly changes cash, timeline, accuracy, knowledge, rival reaction and future turns | **Partly** | Knowledge: yes, as projected cobalt or green on Vesper. Accuracy: the gauge marker moves a few pixels. **Cash and runway: text only.** The runway rod ends at the same pixel (x≈1130) in `overview`, `preview-A`, `preview-B` and `preview-C`, while the captions say 7.1 / 5.4 / 7.1. Rival reaction: A gets a ghost Abyssal hull; B gets nothing; C gets a sentence. Future turns: the caption "Tier 3 at month 18", which is also wrong. |
| Commit, `endTurn`, payoff rendered | **Partly** | The commit and the month both work (`p08`, `p11`, `d2`). As a payoff it is weak. The diff between month 14 and month 15 is mostly sun shadows plus a small re-cut patch on west Vesper. The month-17 win (`resolved-17.png`) is a 16 px sentence plus turbines that are white on white and invisible at overview. |
| Every system reachable in the spatial model | **Met** | Six of six click targets walked to the right view (`n1`–`n6`), and the keys work. Models are reached by clicking the *gantry*, which is not discoverable, because the projectors are off-screen in the overview. |
| States: hover, selected, preview, committed, locked, unavailable, unaffordable | **Partly** | Hover, preview, committed and locked: yes. **Selected looks identical to hover** at overview (`p06` against `p02`; the 7 cm lift cannot be seen). Unavailable (Kittiwake) is a hover caption only; the claimed "cradle at the quay" is not visible. **Unaffordable or insufficient: absent**, and `states.png` does not show it. |
| Representative assets crafted, not placeholder | **Partly** | The vessels with A-frames, the client scale models and the frosted lid are crafted. The rival bench, gantry and hand are primitives (§2.4). |
| No-text test | **Partly** | The *options* are distinguishable: A is solid cobalt bands plus a dashed route, B is glowing racks plus a fine hatch, C is green. The *consequences* vanish: cash, runway, the lost renewal, Tidewright's payout share and B's likely loss to Abyssal are all invisible. B's "finer cut over the same guess" only reads at 3–4× zoom. At overview, B looks like *more* blue on Vesper and across Halde, which tells the player the opposite of the thesis. |
| Capsule 460×215 | **Weak** | `capsule-overview.jpg`: a beige slab under a band of blue-lit racks. It is recognisable as "a model in a server room", but not as an ocean game and not as a game anyone would click. |
| 1366×768 | **Partly** | `w1366-preview-A.jpg`: **the cash look-ahead label (6.91M) is culled entirely.** `w1366-system-contracts.jpg`: "4.82M" is clipped at the left edge and "renews mont…" at the right. |
| Readable text ≥ 14 px | **Met nominally** | 14 px minimum, but low-contrast grey sub-lines. Several labels are overdrawn by geometry: "Bedrock 74% today" over the turbine model and "Corran Cable Route Survey" crossed by a staff (`n3`); "32 leased units…" over lit racks after committing B (`q3`); the Vesper table over the Abyssal hull (`system-data.png`). |
| Late game: ≥ 8 regions, ≥ 8 vessels, ≥ 2 open matters, marked | **Met, poorly shown** | `late.png` has 8 regions and enough hulls, and is marked. Of 3 open matters only 2 are labelled (Ardent is culled), and the client models pile up at the right end of the rail. Scale reads as noise, not growth. |
| Banned: §6 tells, A/B/C, pill, floating panels, chart sky, phase-1 look | **Partly** | No A/B/C, pill, chart sky or serif. The neon-on-black racks (§2.1), the glass ghosts (§2.3) and the DOM table over the board (§2.7) break the spirit. |

---

## 4. Claims not visible on screen

1. "The gauges, **rail** and rival tokens show the sim's look-ahead." The rail does not move in preview. The rod ends at x≈1130 in all of `overview`, `preview-A`, `preview-B` and `preview-C`; only a caption changes.
2. "The real Petrel lifted at Halde" while held. The lift is imperceptible (`p06` against `p02`).
3. "B shows as a fine cobalt hatch over the same coarse ridges." This is visible only in a 4× crop. At overview B looks like more coverage.
4. "Tokens sail" during the month. The Petrel is already drawn at Vesper from the moment of commit (`committed-A.png`, `p08`), so there is nothing to sail.
5. "A hand's shadow moves the rivals' pieces." What shows is a floating black cylinder and a smeared arm shadow (`s-resolving-t0.35/0.55.png`).
6. "Measured ground is cut crisp and finished." At overview and in `system-data.png`, measured strips read as recessed dark trenches with grey blotches. Vesper looks like a ribcage or a ploughed field, which reads as excavated, not finished.
7. "Engraved region names." VESPER BANKS, HALDE STRAIT, SHELF NORTH and LANTERN BASIN are not legible in the overview.
8. "Kittiwake in a cradle at the quay." It sits in open water at Shelf North in both `overview` and `system-fleet`.
9. "Deadlines and thresholds (month 17, month 18, 80%) are read from the contract records, not typed in." See the literals in §0.
10. "Turbines set on the Banks" after the win. They are not visible at overview (`resolved-17.png`, `w1366-resolved-17.jpg`); the README admits this.
11. "Every number comes from the unmodified sim." The numbers do, but "Tier 3 at month 18" misreports it (the sim promotes at 17), and C's 1.95M payout is omitted.
12. "Contracts are clients' scale models with deadline gauge staffs." The second staff (Tidewatch in Halde against the renewal) has no label in the contracts view, and the Halde Shipping Advisory label is culled there (`n3`, `system-contracts.png`). It appears only in the money view.

---

## 5. Bugs and confusions found in real play

- **The Petrel vanishes after a cancelled pick-up.** Click the glass Petrel, then click elsewhere. The real Petrel's hull disappears from Halde while the sim still has her there: the debug overlay in `q1-putback-wait.jpg` reads `petrel="halde"`, `mode=plan`. Only an AUV capsule is left, and the hull reappears only after another hover forces a re-sync (`q2`).
- **Esc at the overview silently undoes the month's decision.** `q3` shows `decided=B`. One Esc later, `q4` shows `decided=null`. Because Esc is also "leave this view", pressing Esc twice from any system view throws away a strategic commitment.
- **Space is overloaded.** With a piece held, Space commits it; pressed again, it passes the month. A double tap commits and resolves.
- **WASD is broken.** D is "bend over a region" (`q5`), not "walk right", although the README says "Arrows/WASD".
- **Hold-to-pass is gated by frame rate.** A 1.1 s Space hold did not trigger under slow frames (first `r*` run); a 2.4 s hold did. Beyond a 10 cm carriage nudge there is no visible hold progress.
- **The label culler drops decision-critical facts.** The cash look-ahead at 1366, the Ardent matter in `late`, and Halde Shipping in the contracts view.
- **There is no skip or speed control** for a 7 s resolution that will play 36 times a season (the README admits this).

---

## 6. The strongest reasons it could still fail as a Steam game

1. **The hero image does not sell an ocean.** The sea floor is beige plaster, there is no water, no sea colour, no people and no sky in the main view. At capsule size it is a sand-dune model in a data centre. A viewer would not guess "ocean exploration", and would not feel "alive" or "inviting".
2. **It is a diorama with captions.** Strip the text and the cash, the risk and the rival consequences disappear. The cleverest encoding (B's fine hatch) is invisible at play distance. The player still reads sentences to decide.
3. **The fantasy caps the scale.** The company grows but the table and room do not. Late game is the same frame with more stripes, which is a weak 30-hour arc.
4. **The payoff is too quiet to repeat 36 times.** A grey beam crosses, the shadows shift, and a sentence appears. The win at month 17 has no image.
5. **Generic surroundings swamp the original idea.** The racks, the glass and the concrete are what a stranger notices first; the plaster thesis comes second.
6. **Technical risk.** 1.7 s per frame in software, a 4096² shadow map, a 512×320 relief and a long fragment shader, with no GPU measurement at all.

---

## 7. What is excellent and must not be lost

- **Epistemic carving.** Raw cast stock with scribed prior contours, roughed-out tool-path ridges, and finished inlay: one material, three finishes, three states of knowledge. `turn1.png` is the calmest and best image in the set, because the board is mostly raw and you can see how little the company knows.
- **Compute buys samples, data buys truth, made physical.** Tool-path spacing follows the training units. B is "a finer cut over the same guess". That is a real game idea, not decoration.
- **The hall is the company, and you walk to every system.** Racks (as a concept), the rivals' bench, the rail with its carriage and runway rod, clients' models standing at their judgement month, gauge staffs racing our marker against Abyssal's against the bar, and a frosted lid screwed over locked ground. Six of six click-walks were correct.
- **Proposals lie where they act**, and committing by setting the Petrel down on the Banks is the best decision gesture any direction has shown.
- **Projected light always means "if"**: cobalt for ours, green for Tidewright's. It is a clean, learnable grammar.
- **Engineering integrity.** The sim is unmodified, the look-ahead is the sim run forward, there are no console errors, and the shots run real code paths.

---

## 8. Ranked must-fix list for the next polish pass (highest leverage first)

1. **Remove the server-room look.** No black cabinets with blue or amber LED bars. Draw compute in the hall's own materials (enamel, plaster, aluminium), with state shown as something physical, and keep it under about 10% of the overview frame. *Check:* `overview.png` and `capsule-overview.jpg` have no saturated blue or amber bar pattern, and the relief is the first read at 460 px.
2. **Make the ocean read as ocean at capsule size without dropping the plaster thesis.** For example, a clear glass or resin sheet at sea level over the relief, or depth-graded sea colour in the plaster, with land clearly different. *Check:* a stranger shown `capsule-overview.jpg` says "sea", not "desert".
3. **Make every consequence physical so the no-text test carries it.** (a) A ghost cobalt carriage and rod on the rail at the look-ahead, with rod length differing by option (7.1 / 5.4 / 7.1). (b) The Halde shipping client model visibly leaves, tips or greys in A. (c) In C, Tidewright's share as green taken out of the Vesper payout and their stack growing on the bench. (d) In B, the Abyssal piece visibly taking the Banks. *Check:* the `notext` renders for A, B and C differ on the rail, the client models and the bench, not only on Vesper.
4. **Make B's thesis legible at play distance.** At overview, A must look like *new truth* (crisp, flush, finished, inlaid) and B like *the same guess, finer* (a dense hatch on unchanged ridges). Re-carve measured strips flush and finished, not as recessed trenches. *Check:* in an overview-scale crop of Vesper, a viewer can tell which option adds knowledge.
5. **Make a real payoff.** The mill visibly re-cuts a band (fresh-cut white, dust); the carriage's cash change reads without text. At the month-17 win, the client's turbine model walks from the margin onto the Banks, visible at overview (each turbine at least 20 px tall and contrasting). Add skip or speed for routine months. *Check:* `resolved-17.png` shows the win with text hidden.
6. **Fix the interaction bugs:** the Petrel vanishing after a cancelled pick-up; Esc undoing a commitment (undo on Backspace only, or with a confirm); Space committing a held piece; D conflicting with WASD; hold-to-pass driven by time and not frames, with a visible progress fill on the carriage. *Check:* re-run my `q1`–`q5` and `r*` steps.
7. **Make "held" distinct from "hover", and add the missing unaffordable or insufficient state.** For example, the piece follows the cursor with a contact shadow and the other proposals dim. Show a proposal that cannot be lifted when cash or runway forbids it (the 64-unit cluster, or B below a runway floor). *Check:* `states.png` shows all seven states.
8. **Labels must never lose decision-critical facts.** Pin the cash look-ahead, the at-risk contract and every open matter; keep all labels inside the viewport at 1366; nothing overdrawn by geometry; engrave or label VESPER BANKS, HALDE STRAIT and SHELF NORTH legibly; fix "Tier 3 at month 18" to 17; show C's 1.95M. *Check:* `w1366-preview-A.jpg` shows 6.91M, and `n3` shows the Halde Shipping Advisory.
9. **Replace the primitives.** Bring the rival bench (slabs and cylinders), the box-beam gantry with its cube head, and the floating black-cylinder hand up to the fidelity of the vessels, or remove the hand and show rival moves another way. Calm the Tidewatch speckle into clean, anti-aliased lines. *Check:* `system-rivals.png` and `s-resolving-t0.55.jpg`.
10. **Remove the remaining literals.** `main.js:532` (80% and `gy(0.8)`), `:477/:505/:509` (`turn <= 17`), `:540/:674` (reputation 70), `:639` (2 months to install). Read them from contract records, decision actions or sim events. Fix the Ember lid's shadow smudges. *Check:* grep shows no outcome or threshold literals in `src/`.

---

## 9. Verdict

**KEEP ONLY IF** the next pass delivers must-fixes 1–5. That means killing the server-room aesthetic, making the board read as sea, putting the consequences on the rail, the clients and the bench rather than in captions, making B's "finer cut, same guess" readable at play distance, and giving the month and the win a real image.

The structural thinking here is the best in the project and should survive whatever happens to this look. If the next pass still produces an archviz terrain model under data-centre racks, harvest the epistemic carving, the hall-as-company map and the set-the-piece-down gesture into another direction, and kill this one.
