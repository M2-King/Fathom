# Soundings after the polish pass: Independent Critic review

Lead: Art Director. Reviewer: Independent Design Critic.

I opened all 31 PNGs in `prototypes/soundings/shots/`. I compared each of the 24 that existed before with its version at `8ef0a03`. I played the build from plain `index.html` in eleven `tools/shot.mjs` sessions with no `?shot=`. In those sessions I read live state only through `console.error` probes of `window.__app`. I re-ran the no-text, capsule (`--scale 0.24`) and 1366×768 tests myself. I measured pixel areas and differences with a small script. My renders and crops are in `design/03-review/renders/soundings/` (24 files). I treated every row of the README's *Polish pass* table and every claim in the builder's summary as unverified until I saw it on screen or in live state.

**Verdict: KEEP ONLY IF.** The race has left the sky, the company now visibly grows, and the interaction layer is the most robust in the project. Pencils survive pointer travel, holding the moon inks the pencil, the stay grip is a real trade, withdrawing replays the other orders, and every object is a door. But the poster read the Director named has not gone. It has been redistributed:
- A new flat, hatched rectangle now covers 14% of the overview. It also hides the image the Director called the direction's strongest, the shimmer over Ember.
- The race devices are a dot plot moved into the water: I-beam error bars plus circle, diamond and square markers.
- The win is quieter than the loss.
- The three answers to the month's question differ from doing nothing by about 1% of the pixels.

The conditions are in §8.

---

## 0. Checks I ran

| Check | Result |
| --- | --- |
| `sha256sum sim/fathom-sim.js` | `9283b19c26c73c4aca3410d24736bf143e4fa506b7300b09b3f0f4084e6c9125`. It matches, so the sim is unmodified. |
| Typed-in thresholds and outcomes (grep of `src/`) | **Clean.** Requirements come from `c.needs` via `needsText`, and the unlock tier from the region record. The install time comes from `preview([buyCluster])` and tier progress from preview events. There is no typed 80%, 50%, tier 3, moon 17 or 0.82. Two things remain: `unlockTier` parses "tier N" out of the sim's prose with a regex, and the README lists the presentation constants `abyssalLine` (0.70) and `needMargin` (×0.27). |
| Console errors | **None** in any run: 11 live sessions, no-text, capsule, 1366 ×2, and no-text `resolved`. The only console lines were my own `PROBE` diagnostics. |
| Live play, plain `index.html` | See §3, rows marked "live", and §7. |
| No-text | `t01-notext-plain.jpg` and `23-notext-resolved-moon15.jpg`, plus the shipped `notext-*` set. |
| Capsule 461×259 | `t02-capsule-plain.jpg` |
| 1366×768 | `t03-1366-plain.jpg` and `t04-1366-after-month.jpg` |

Area of the overview, from my own pixel count:
- Sky: 24.6%.
- Water: **31.9%**, up from 22.2%.
- Stone: about 23%. This matches the builder's figure.
- The Hall: about 6%.
- **Ember's veil: 14.3%.**

So the inert surface is **about 37%**: stone and veil, both flat and both carrying nothing. The water, which the Director called the subject, is still less than a third of the frame.

---

## 1. Scores

| # | Question | Before | Now | Evidence |
| --- | --- | --- | --- | --- |
| 1 | Want to play it after one Steam screenshot? | 3 | **3** | The frame is more open: the Banks rise as a real mountain and the water deepens to lavender. But the right fifth is a blank hatched panel, and about 25 labels sit on the frame. At capsule size it still reads as a cross-section diagram with an empty sidebar (`t02-capsule-plain.jpg`). |
| 2 | A real game rather than software? | 3 | **3** | The loop now feels like a game: drag the bow, drag the stay grip, hold the moon, watch the lapse, skip it with a click (`07`, `09`). The picture still reads as an annotated explainer. The devices are chart glyphs (`18`), and every caption is a hairline callout with a coloured left rule. |
| 3 | Company ownership and strategic decision-making? | 3 | **4** | At the Banks, our ringed bobs against Abyssal's diamond show who leads (`22`). The Hall digs a gallery per tier and packs eight bays by moon 26 (`late-section.png`). The unaffordable dig is hatched red on the object (`unaffordable.png`). But no-text A, B and C differ from no-text overview by only 1.0%, 0.8% and 0.8% of pixels. |
| 4 | Fresh, light, mature, inviting? | 3 | **3** | It is lighter, with water up from 22% to 32%. But two new flat masses enter: the CAD-hatched veil (`20`) and the Hall as stacked cream rounded panels (`19`). Light shafts and plumb lines together make a barcode of vertical hairlines across the whole water column. |
| 5 | Recognisable identity without the logo? | 4 | **4** | The moon arc, the cliff lantern, the Banks and the galleries in rock are still unmistakable with no text. The shimmer has left the frame, though: Corran's floor and Ember's ridge now sit at or below the bottom edge, and the veil covers the rest (`20`). |
| 6 | Deep gameplay (10 systems, 30+ h) without overwhelming? | 2 | **3** | Every system has an object door, and Esc comes home each time (live). Allocate, focus, bid and drag-to-assign work in the plan. Growth is drawn. But the late section stamps four identical survey hulls at even spacing, and off-cut hulls are still invisible. A custom stay reopens the month's question (`08`), and Skua cannot be clicked (`15`). |
| 7 | Attractive and comfortable over long sessions? | 3 | **3** | The halo outline makes sub-text legible on stone and basalt. But toasts overprint forced labels (`12`), and the headline cash still sets as "6 . 95M" (`24`). Event notes are not forced, and the Kittiwake note is dropped at both 1920 and 1366 (live). There are about 25 labels at home. |
| 8 | Creativity structural rather than decorative? | 4 | **4** | Bobs placed from preview figures, galleries dug per tier, bid day staged from sim events, and the stay grip as a real accuracy trade (3 moons gives Bedrock 86% but Tidewatch 79%, so the bid is lost) are all structural. The veil is decorative: it is a flat overlay, absent from the plan. The I-beam mark bars are chart furniture. |

My previous scores: **3 3 3 3 4 2 3 4**. Now: **3 3 4 3 4 3 3 4**.

---

## 2. The Director's biggest failure: "stop being a poster"

**Partly fixed.** Of the three things the Director named (half the frame inert rock, the race a chart in the sky, nothing grows), two are fixed. The third, the poster read itself, survives.

- **"The race is a chart in the sky": fixed.** The sky holds only the arc, the rope and the pendants. Each matter has a device standing in the water at its place: a mast at the Banks, and buoys at Halde and Corran (`preview-A.png`).
  - **No-text preview-A** shows our two orange bobs ringed below the mark at the Banks device. At Halde, Abyssal's diamond is ringed (`22-crop-notext-previewA-devices.jpg`). "We lead at the Banks" reads.
  - Nothing in the no-text frame ties that device to moon 17. The "17 Vesper bid" label sits at the far top-left, about 750 px from its pendant.
  - The device is still chart grammar: a white I-beam with end caps, with circle, teardrop, diamond and square markers hung at 8 px a point (`18`).
- **"Nothing grows": fixed in letter, faint in pixels.**
  - Moon 26 has eight bays, a lit tier-3 gallery and four hulls (`late-section.png`). Moon 17 raises a farm and lights a gallery (`resolved-17.png`).
  - **Most of each measured difference is the veil lifting.**
    - Late-section against overview: 20.7% of pixels differ, of which 13.5 points are the Ember strip. The Hall box accounts for only 2.4%.
    - No-text resolved-17 against my no-text resolved (`23`): 16.5% differ, of which 13.7 points are Ember and **2.8% everything else**. The previous build's figure for this was 2.4%.
  - The farm is pale white line art against a pale sky (`21`). Ours shows only as small orange pile caps.
  - The *lost* farm in `unaffordable.png` is solid graphite and reads far more strongly than the won one.
- **"About half the frame is inert rock": met by the builder's measure, not in substance.** Stone is 23%, but the new veil adds 14.3% of flat hatch. Water is 31.9%. The overview's fix for rock was to swap a fifth of it for a different inert material.

**Proof shots:** `overview.png`, `capsule.png`, `t02-capsule-plain.jpg`, `20-crop-overview-ember-veil.jpg`, `21-crop-resolved17-farm.jpg`, and `unaffordable.png` against `resolved-17.png`.

---

## 3. Polish pass rows that are false or partial

Rows the builder marked *partial* or *not done* that I agree with, and do not repeat below: B shows Abyssal's reaction; no label crossed by a line; the lease grip.

| Row (README) | Status | Evidence |
| --- | --- | --- |
| Director: inert stone at most 25% | **Partial** | True as measured: 23%. But the veil adds 14.3% of flat hatched area, so the inert total is about 37% and water is 31.9%. |
| Director: no-text preview-A shows who clears the mark at 17 | **Partial** | It shows our ringed bobs below the bar at the Banks. Abyssal's diamond is also below the bar. Two of our bobs are ringed. Nothing links the device to moon 17 (`22`). |
| Director: moon-26 Hall differs from moon 14 (13.9%) | **Partial** | The Hall does differ. But about two thirds of the frame-wide change is Ember's veil lifting, and the Hall box changes 2.4% of the frame. Hulls are the same survey sprite stamped four times at even spacing, each captioned "bathymetry survey". |
| Director: a won contract changes the world at scale | **Partial** | Turbines rise, a gallery lights, a crew boat appears and the rope extends: all verified live (`09`). Outside the Ember strip only about 2.8% of pixels change. The won farm is faint white; the lost farm is bold graphite (`unaffordable.png`). |
| Director: locked Ember has its own material, and it opens | **Partial** | It opens (verified live). The "material" is a diagonal CAD hatch rectangle with a ruler-straight dotted edge, the grammar of a disabled UI region (`20`). It hides the shimmer. It does not exist in the plan, where Ember is ordinary water plus "opens at tier 3" (`system-fleet.png`). Clicking Ember's water below y≈540 opens the data view of a zoomed hatch, not progression (`16`). |
| Critic: no-text resolved-17 differs from no-text resolved by ≥5% | **Partial** | True: 12.5–16.5% depending on the metric. About 83% of it is the veil. |
| Critic: C changes Tidewright's hull and shows the 25% share | **Partial** | The green workboat is unchanged. A dashed graphite-green ghost hull sits by the Halde buoy, and the share is one green-dashed turbine *tower* among white ghosts. Neither reads at a glance (`preview-C.png`). The orange arc of C starts in mid-water at x≈815. |
| Critic: custom stays work | **Done, with a new bug (live)** | Dragging the grip gives `route:3`, and the caption reads "3 moons … Bedrock 86%" (`07`). **But a custom stay is not a preset, so `decided` stays `null`. At moon 15 all three preset captions return, including "Drag Petrel to the Banks" while Petrel is already surveying. Clicking Tidewright then inks C (`decided: C` at turn 15). A plus C is reachable by mouse (`08`).** |
| Critic/Interaction: toast not on basalt; in the sky under the moon | **Partial (live)** | It is in the sky, but outside the label collision system. "Bid placed on Corran Cable Route Survey." prints over the forced "18 Halde renewal" label (`11`, `12`). |
| Critic/Interaction: no space before punctuation; tabular numerals only on figures | **Partial** | Prose is fixed. The most important figure on screen, the cash, still sets with a full-width decimal: "4 . 82M", "6 . 95M", "4 . 51M" (`24`). |
| Interaction: critical labels never dropped at 1920 or 1366 | **Partial (live)** | Cash, company, moon, presets and dated matters hold. Event notes are not forced. After 14→15, "Kittiwake is out of maintenance and ready in Shelf North." is `display:none` at both 1920 and 1366. At 1366 the A caption sits over Corran, about 270 px from Petrel (`t03`). |
| Interaction: verbs operable (allocate, focus, recall, withdraw, plan drag-to-assign) | **Partial (live)** | Allocate (40/20 to 32/28), withdraw and plan drag-to-assign (Petrel to Corran, `assign:3`) all work (`14`, `17`). **Recall is unreachable.** The cable's hit box (x 1080–1459, y 851–1071) covers Skua, so every hover on Skua returns `cable` and shows "Bid for the cable route" (`15`). The cable itself is a faint dash on the bottom edge of the frame. |
| Interaction: pencil graphite dashed, ink orange solid | **Partial** | The inked ghost hull turns orange but stays a dashed outline (`committed-A.png`). |
| Interaction: objects are doors, including a progression view | **Partial** | Every door works and Esc returns home (live). The "progression view" is the overview with two extra labels (`system-progression.png`). It also says "with Petrel sent to the Banks" when nothing is pencilled. |
| Models view (part of "every system reachable") | **Partial** | Only Bedrock gets its model caption in `system-models.png`. The Tidewatch and Shoal captions exist in code (`scene.js:804–809`), but the label layer drops both: they are not forced. Shoal's 64% is nowhere on screen. |

**Verified true:**
- **From pixels:** the race device and mark sizes; resolving's single focal event, with Petrel at x 590 clear of Abyssal and the grabs on Petrel's wires; A and C graphite grabs and sediment; C's green arc ending at the Banks; cash and company at 1366; the sim mark; six data domains; `turn1` smaller; the unaffordable red hatch.
- **From live state:** all the threshold reads; pencils survive a sweep; caption hover is transient and restores the pencil; holding the moon (mouse or Space) inks the pencil; the moon caption is forced; withdrawing by the inked caption keeps the bid; a click skips the lapse; the wheel-out threshold; bid day staged at 1.5, 3.2, 4.8 and 7 s.

---

## 4. Generic-AI tells and must-not-resemble failures still visible

- **Infographic: a dot plot in the water.**
  - Each device is a white I-beam with end caps (an error bar) with scatter-plot markers: circle, teardrop, diamond and square.
  - There is no legend, and the encoding mixes meanings. At the Banks the teardrop is Bedrock and the hollow circle Tidewatch; at Halde the teardrop is Tidewatch. Two of our bobs can be ringed at once.
  - Seen in `overview.png` at x 285–430, y 340–410, and at Halde and Corran (`18`).
- **Disabled-region overlay.** Ember's veil is a diagonal hatch over a beige rectangle with a straight dotted left edge at x 1552, from the waterline to the frame bottom. It is UI grammar for "locked", not a material in a world (`20`, `16`).
- **Repetitive rounded containers.** The Hall is three cream rounded-rect panels stacked in the rock, and the next gallery is a dashed rounded rect: a UI "add slot" placeholder. Overview x 80–685, y 700–970 (`19`). The core store is rows of pill icons.
- **Accent bars on text.** Every preset caption and every event note has a 2 px coloured left rule ("| Drag Petrel to the Banks"). That is the §6 accent-bar tell moved from cards to callouts.
- **The converged phase-1 register is unchanged:** off-white sky, sea-glass water, one vermilion "us", Newsreader italic names and hairline callouts. It still reads as data journalism.
- **GIS basemap plan.** The plan is untouched: 1.7–2.1% of pixels changed in `system-fleet`, `system-contracts`, `system-rivals` and `swing`. It keeps hillshaded beige land, isobaths, a hairline frame and the grey-triangle scatter for Abyssal's "multibeam fans" (x 520–660, y 420–560). In the plan the trench reads as a raised purple ridge.
- **Annotated-diagram system views.**
  - `system-data.png` floats six callouts in the water column.
  - `system-money.png` is the overview plus two dashed arcs and two figures; costs by source are not drawn.
- **Vertical-hairline texture.** Light shafts and plumb lines together stripe the whole water column (x 100–1550). At 1920 it reads as rain or a barcode more than as soundings.
- **Base-cutaway genre risk.** Stacked rooms in rock, a lift shaft and digging the next level is the grammar of vault and colony cutaway games. It is not an imitation today, but it must not drift toward a recognisable vault identity.
- **Not present (credit):** glassmorphism, neon on navy, KPI tiles, card grids, uppercase mono eyebrows, 01/02/03 numbering, pill buttons, floating panels, and a chart strip in the sky.

---

## 5. Strongest reasons it could still fail as a Steam game (ranked)

1. **It still sells as a diagram.**
   - At 461 px it is a labelled cross-section with a blank sidebar (`t02`).
   - Water is under a third of the frame.
   - The best image the direction had, the posterior shimmer, has been cropped off the bottom or veiled.
2. **The decision barely changes the picture.** Choosing A, B or C moves 0.8–1.0% of pixels. Most of that is a ghost hull, re-hung bobs and a rope tick. Strategy you cannot see from the world is strategy that reads as a menu.
3. **The payoff is inverted.** Winning 2.6M raises white line turbines you can barely see; losing raises a bold graphite farm. The emotional peak of the scenario is drawn weaker than its failure.
4. **The section does not scale to 30 hours.**
   - It is one cut through a 520 km basin. Off-cut hulls vanish.
   - The late frame stamps four identical hulls in a row.
   - Each open matter adds a device and 2–4 bobs to the same water column.
   - The vertical scale now pushes Corran's floor and Ember's ridge off the frame.
   - A deeper game means a taller section in a 16:9 window.
5. **The state layer is still fragile.** New bugs arrived with new features:
   - the reopened question after a custom stay;
   - Skua swallowed by the cable's hit box;
   - toasts printing over forced labels;
   - event notes dropped.

   A priority-placed label layer will keep dropping information as content grows.
6. **The race encoding must be learned.** "Deeper clears the bar", ringed means leader, the teardrop means a different model at different devices, and two of our bobs share one device. A first-hour player will need a tutorial for the game's central instrument.

---

## 6. What is excellent and must survive into production

- **The order grammar.** It is the best in the project, and verified live:
  - pencil on the object;
  - transient caption previews that restore your pencil;
  - holding the moon inks what is pencilled and passes the month;
  - a click or Space skips the lapse;
  - withdrawing replays the remaining orders.
- **The stay grip on the moon arc.** It is a real, sim-backed trade. Drag Petrel's stay from 2 to 3 moons and Bedrock rises to 86%, but Tidewatch falls to 79%: the Banks bid and Halde are both lost (`07`). This is strategic depth expressed as one drag.
- **Bid day as a staged sequence.** The bobs land on the sim's figures, the winner is ringed, the note pins, the device fades as the farm rises, and the rope extends to moon 27 (`09`, `10`).
- **Growth as excavation.** Galleries dug per tier, the next one pegged out in chalk, bays packing tighter, and the unaffordable dig hatched red on the rock.
- **The runway rope on the moon arc.**
- **The posterior shimmer.** It still exists in code; it must be brought back into the home frame.
- **Resolving's work-light cone from Petrel** over the Banks, with grabs on its wires. It is a genuine focal moment.
- **The hull illustration.**
- **The graphite "lost" farm**, as a material language for rival-owned infrastructure.
- **Sim integrity.** Every threshold, deadline and share is read from the sim.

---

## 7. What production would have to solve that a prototype cannot prove

- **Art pipeline.** All of it is procedural Canvas 2D. Production needs authored hulls, turbines, galleries, rock and fauna that hold one line weight from zoom 1 to 3 and from 1366 to 4K at DPR 2. It needs animation sets: crew, cranes, turbine spin-up and grab winches. It also needs a locked-water treatment that is a material, not a hatch.
- **Performance.** The README measures, in software, a work p95 of 18.8 ms and a 383 ms hitch on each static-layer rebuild (new pencil, swing, new month). The GP posterior is redrawn per frame. Late-game content multiplies devices, hulls and labels, and DPR 2 quadruples fill. This needs a GPU path and incremental layer rebuilds.
- **Scale and the frame.** It must hold dozens of regions, 10+ vessels and 4+ open matters in one cut. Off-cut assets need representation in section. Deep regions need a vertical scale that fits 16:9 without losing the Banks.
- **Readability at hour 30.**
  - The label layer drops anything not forced, and toasts are outside it.
  - Hit boxes overlap: the cable sits over Skua.
  - The bob encoding has no legend.
  - Colour alone separates graphite Abyssal from slate Meridian, and the orange "ours" from the red "lost" X. That is a colour-blind risk.
  - Localised strings will collide more.
- **Input.** Touch is untuned, and there is no controller path. Hit-test priority needs a real design, not list order.

---

## 8. Conditions for KEEP

These are measured on re-rendered `overview`, `notext-preview-A/B/C`, `notext-resolved-17`, `capsule` and `late-section`.

1. **The inert surface includes the veil.**
   - Stone plus closed-water treatment must be ≤ 25% of `overview.png`.
   - Locked Ember is drawn as closed water in the world, the same in section and plan, and the shimmer stays visible through or beside it.
   - The posterior shimmer is back inside the home frame.
2. **The decision changes the world.** Each no-text preview differs from no-text overview by ≥ 4% of pixels, on the water and seabed, not in labels or the sky.
3. **The win outshines the loss.**
   - No-text `resolved-17` differs from no-text `resolved` by ≥ 5% *outside the Ember strip*.
   - Our farm is drawn in our colour, lit and turning, and reads stronger than the graphite loss.
4. **Physical devices, not chart glyphs.**
   - No end-capped I-beams and no scatter-marker set.
   - One drawn contender per rival, one consistent mark for "ours", and a visible tie from each device to its moon.
5. **The bugs found here are fixed:**
   - a custom stay answers the month's question;
   - Skua is clickable;
   - toasts join the collision layer;
   - event notes for this month are forced;
   - the cash figure has no full-width decimal.
6. **The capsule reads as a place, not a diagram.** At 461 px a stranger should say "a harbour company working the sea", not "an ocean cross-section".

If 1–3 do not land, keep the order grammar, the stay grip, the rope, the shimmer and growth-by-excavation as harvest for the chosen direction, and retire the cross-section look.
