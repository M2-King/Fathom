# Soundings: interaction and playability review

Reviewer: Interaction Designer. Lead: Art Director.
Method: I opened every PNG in `shots/`, played the build from plain `index.html` (pointer and keys through `tools/shot.mjs` and a small Playwright probe that only reads `window.__app`), ran the no-text, capsule, 1366×768 and late tests, and read the source where the pixels raised a question. My renders are in `review-shots/ixd-*.jpg`. The `p*`/`t*` files there are not mine.

**Verdict: KEEP, only if the must-fix list below is done.** This is the right direction, and its interaction thesis is sound: you act on the thing that carries the order, and the month passes when you hold the moon. The world-building is ahead of the interaction layer, though. Four confirmed bugs break "pencil before ink" and safe commitment. The decision's core instrument, the race, is drawn too small to play. And the eight systems sit behind keys nobody will find.

## Scores (the eight review questions)

| # | Question | Score | Why |
|---|---|---|---|
| 1 | Want to play after one Steam screenshot | 3 | A distinctive, daylit cut through a real basin. But about 55% of the frame is stone strata, the action lives in a thin waterline band plus a 450×90 px sky race, and the label density reads as an annotated explainer. |
| 2 | A real game rather than software | 3 | No panels. Hold-the-moon and drag-the-bow are game verbs. Fragile pencils, a missing grip, wrong-target withdraws and silent month passes make it feel like a prototype tool. |
| 3 | Company ownership and strategic decision | 3 | Ours is orange everywhere: hulls, hall lamps, rope. The question is never framed, Bedrock (the product at stake) is never labelled on the home view, and the win and lose geometry is a few pixels. |
| 4 | Fresh, light, mature, inviting | 4 | Aerial-perspective water, a warm horizon and a basalt anchor. Grey 14 px text over striped stone is the only drag on it. |
| 5 | Recognisable identity without the logo | 4 | The arc, the trench and the lit bays still read at 460 px wide (`ixd-34`). |
| 6 | Deep play (10 systems, 30+ h) without overwhelming | 2 | Systems are reached only by unlabelled keys. Progression has no view. Models, compute split and AUV risk can be seen but not acted on. Hulls off the cut cannot be ordered. The late section shows almost no growth. |
| 7 | Attractive and comfortable over long sessions | 3 | The palette is restful. But labels reflow on hover, the toast is unreadable, punctuation is spaced out ("0 . 42M"), and every month carries a 6.2 s time-lapse you cannot skip. |
| 8 | Creativity structural, not decorative | 4 | The section is the interface. The shimmer is a real posterior, the rope is the runway, and the moon arc is time. |

## Checks

- **Sim hash.** `sim/fathom-sim.js` is `9283b19c…6c9125`, identical to `prototypes/shared/fathom-sim.js`. Outcomes (win or lose, Abyssal's bid-day figure, the Halde result) are read from `game.preview` events. I found no typed outcome.
- **Hard-coded values that should come from the sim.** These are requirements and dates, not outcomes, but they will go stale:
  - "client needs 80%" (`scene.js:475`) and "if both models hit 80%" (`scene.js:543`): should be `vr.bar`.
  - "of 50% charted" (`scene.js:478`), "needs half the trench charted" (`scene.js:544`) and "the trench half charted" (`main.js:169`).
  - "opens at tier 3" (`scene.js:517`, `plan.js:295`).
  - Moon 17 is wired into the runway payout (`scene.js:24` `pPB.at(17)`, `scene.js:373` `f.t === 17`).
  - A typed Abyssal fallback, `theirsMid ?? 0.82` (`adapter.js:88`, `scene.js:391`, `scene.js:475`). It is shown as "Abyssal ~82%" if the event is missing.
  - The A caption's "2 moons" comes from the preset (`main.js:147`), not from the pencilled stay. It is wrong as soon as the stay changes.
- **Console.** No errors or warnings in any run (cold play, three months, plan, all keys, 1366, notext, capsule).

## What happened when I played it (cold, no `?shot=`)

1. **Finding the decision.** The three orange captions are the only orange text below the waterline, so the eye finds them (`ixd-01`). The stakes ("17 Vesper bid · Bedrock 78% · Abyssal ~82%") are a 14 px label in the sky. Nothing says *this month, win Vesper before Abyssal*. First-hour players will read the captions as three buttons; that is acceptable, because they sit at their objects.
2. **Preview A.** Hovering Petrel shows a bow grip and a hint 300 px away from the hull (`ixd-02`). The drag previews well: a ghost hull at the Banks, the race re-forms and the rope extends (`ixd-04`). Release **inks immediately**, so with the mouse the pencil exists only while the button is held.
3. **Custom stay.** The documented grip on the moon arc is **never drawn** (`ixd-04z`, `ixd-07`). `drawRace` tests `pen.kind === 'route'` (`scene.js:417`), but `pen` is the race bundle (`scene.js:363`), which has no `kind`. `]` changes the stay (the sky goes to 86%), but the caption still says "2 moons · Bedrock 84%" (`ixd-07`). There is no pointer path to a custom stay at all.
4. **Preview B and C.** Clicking the bays pencils B. The rope cuts back to moon 20 (dashed in warn colour) and the bays light up. This is the clearest consequence in the build (`ixd-13`). C draws green and orange arcs between the hulls; the 25% share shows as one tiny green turbine foot.
5. **Pencils are fragile.** With B pencilled, moving the pointer up to read the race crosses the "Drag Petrel…" caption. That replaces the pencil with A, and leaving the caption deletes it (`main.js:241–243`; repro in `ixd-08`, verified by state). You cannot hover a caption and then go and read the sky either: pointer-out clears the preview.
6. **Commit and withdraw.** Inked and pencilled look almost the same in the world (both dashed). The commitment is told by the caption title, a ring on the moon and the "hold the moon" hint. Clicking an inked caption calls the sim's last-in, first-out `undo()`. I inked A, then bid for the cable, then clicked "Petrel ordered to the Banks": **the cable bid was withdrawn and A stayed** (probe s13).
7. **Passing the month.**
   - Hold the moon or Space for 0.9 s. The fill ring is clear (`ixd-15`).
   - **With B pencilled but not inked, holding the moon passes the month with no order.** The stale moon-14 pencil is then still drawn at moon 15, lit bays and all (`ixd-17`).
   - The moon's own hover caption ("Nothing ordered yet…") is never shown: the label layer drops it every time (probe s5).
8. **The time-lapse.** It is quiet. Hulls slide, and thin plumbs and grabs fall (`ixd-20`–`ixd-23`). Events arrive after about 3.6 s as text. After 14→15 at 1920, **Abyssal's "probing Halde … the shipping alliance is listening" note is dropped**, which is the rival reaction the brief asks to see. At 1366 both notes are dropped (`ixd-38`).
9. **The payoff (16→17).** The Vesper thread simply vanishes, the turbines turn solid and a note appears (`ixd-40`–`42`). There is no moment where our bob reaches the mark ahead of Abyssal's. Ember's tier-3 opening only removes a sub-label; the water is drawn exactly as before (`ixd-39`).
10. **Navigation.**
    - One wheel tick at full view flips to the plan (`ixd-25`).
    - Clicking Orme and wheeling in descends into a real new cut, and the Hook rises (`ixd-27`). That is a highlight.
    - Objects are not doors. The Hall, the turbines and Abyssal only show a `help` cursor.
    - Every system view is key-only (g, m, d, w, f, c, r), and nothing on screen says so.
    - Esc from the data view leaves the cut swung to 0.238 instead of home (`ixd-29`).
    - The plan cannot take orders.
    - Progression has no view at all.
11. **States.**
    - Hover reads (outline and caption).
    - Unavailable reads well: Kittiwake's red dashed ring and a not-allowed cursor.
    - Unaffordable is text only. The dig site is drawn exactly like a hover (`ixd-43`).
    - Locked Ember is drawn like any unknown water.
    - Committed is weak in the world.
    - Every toast ("Divert R/V Petrel…", "Not enough cash…") is ink on basalt in the bottom left and **unreadable** (`ixd-05`, `ixd-44`).

## Tests

- **No-text** (`ixd-35`: overview, A, B, C). It is still a picture, and the four states differ: a ghost hull, lit bays, arcs. But the three options are never visible together, and the win or lose result is a 6–10 px bob offset. Bottom 60% of the frame is identical across options. Partial pass.
- **Capsule, 460 px** (`ixd-34`). The silhouette (arc, trench, lit bays) is recognisable. The text turns to grey noise. Pass on identity, not on the decision.
- **1366×768** (`ixd-36`–`38`).
  - The cash/runway label ("4.82M lasts to moon 22") **is hidden in every state**, and so are "Lantern Deep · tier 2" and Bedrock.
  - After a month, both event notes are hidden.
  - Race labels sit on the threads.
  - Fail on information, pass on layout.
- **Late** (`late.png`, `late-section.png`).
  - The plan holds 9 regions, but its hulls are 10–12 px glyphs.
  - The section at moon 26 looks like moon 14: the same 64-unit hall, Shoal still 64%, and a stale "cable route · needs half the trench" label after its moon-22 deadline (`scene.js:544` ignores status).
  - Only hulls on the cut are visible.
  - The sky copes with four dated matters.
  - Scale is not yet shown in the place where you play.

## Ranked must-fix (each checkable)

1. **Pencils survive pointer travel.**
   - Caption hover must be a transient preview that restores the previous pencil on pointer-out, or be removed.
   - Pencils must change only by an explicit act.
   - *Check:* click the bays (B), move the pointer across the "Drag Petrel" caption to the sky, and `app.pencil.kind` is still `lease`.
2. **Holding the moon never ignores a visible pencil.**
   - Either the hold inks the pencil (the moon hint says "hold to sign and let the month pass"), or the moon refuses with a shake. Pencils clear at month end.
   - The moon's hover caption is guaranteed a slot.
   - *Check:* pencil B, hold the moon, and either `gpu.blocks.length > 0` or the turn is still 14. At moon 15 no moon-14 pencil is drawn.
3. **Make the stay grip real.** This is the harvested "an order is a line with a grip; presets are detents on it".
   - Draw and hit-test the grip whenever a route is pencilled **or inked**, and keep it draggable until the moon is held. Fix `scene.js:417` to read the order, not the race bundle.
   - The caption reads the actual stay.
   - Give B the same grammar: drag the bay doors open, 1–3 bays, with 32 units as the preset detent.
   - *Check:* press `1` and the grip shows at moon 16. Drag it to 17: the caption says "3 moons" and the sky's Bedrock matches. After inking, the grip still moves.
4. **Withdraw removes that object's order, not the last one.** Replay `actionsThisTurn` without the withdrawn action.
   - *Check:* ink A, ink the cable bid, click the A caption. Then `decided` is null and the cable bid remains.
5. **Draw the race at the size of the decision.** This is the harvested "rival lines race to the same bar".
   - Vertical scale of at least 6 px per accuracy point and bobs of at least 14 px.
   - Name each thread at its end ("Bedrock 84", "Abyssal ~82").
   - Terrain never overdraws the ribbon: in `swung.png` the Hook currently covers it.
   - *Check:* in preview-A at 1920, our bob and Abyssal's are at least 12 px apart at moon 17, and nothing is drawn over the ribbon in the swung cut.
6. **Labels critical to the decision are never dropped.** That means cash/runway, company and tier, the model named in the open matter, and this month's event notes. They are placed before ambient labels and stay visible at 1366. Rival-reaction notes pin at the place they describe (Halde, not Vesper).
   - *Check:* at 1366, "lasts to moon" is visible. After 14→15, both notes are visible at 1920 and 1366. "Bedrock" is visible on the home view.
7. **Objects are the doors to every system, and Esc always comes home.**
   - Click the Hall for compute, a model's water for models, the rope for money, the lantern for the plan, Abyssal's hull for rivals, and the company mark for a **progression** view (tiers as depths the lantern can reach, and what tier 3 needs).
   - Esc restores the home angle and zoom.
   - Wheel-out needs a deliberate threshold, not one tick.
   - *Check:* with the mouse alone, reach all eight systems from a cold open and return home each time.
8. **Stage bid day as the payoff.**
   - In the lapse that crosses moon 17, both threads run to the 17 plumb, ours crosses the mark first, the plumb drops into the turbines as they rise, and the rope extends by the payout.
   - Ember's locked water visibly opens: its locked treatment dissolves and the lantern's beam reaches it.
   - *Check:* the 16→17 frames at 1.5, 3.2 and 4.8 s show the bobs arriving before the turbines solidify. Ember differs between moon 16 and 17 with text hidden.
9. **Systems are operable, not just visible.**
   - Expose the sim's verbs on their objects: `allocate` (drag lamps between training and serving bays), `focus` (click a model's water), `recall` (AUV Skua below rated depth), `withdraw`.
   - Hulls off the cut can be ordered in the plan by dragging a hull glyph onto a region.
   - *Check:* each verb produces a sim action by pointer, and dragging Kittiwake onto Corran in the plan adds an `assign`.
10. **States and legibility.**
    - Unaffordable and locked read on the object without text: a refused dig site, and Ember drawn differently from unknown water.
    - Pencil looks different from ink in the world: graphite dashed versus solid orange.
    - Move the toast beside its object, or onto the sky.
    - Apply tabular figures only to numerals, not prose, to remove the spaced punctuation ("0 . 42M", "refit , 1 moon", "Shelf North ."), which probably comes from `style.css:12`.
    - Click or Space skips the lapse.
    - *Check:* toast contrast is at least 4.5:1. No " ." or " ," sequences appear in label text. Unaffordable and locked are distinguishable in a no-text render.

The hard-coded requirement strings listed under Checks should also be read from the sim. They rank just below this list.

## Keep

- One place: the section cut along the lantern's beam, the moon arc above it, and no panels.
- Orders given on the carrying object: drag the bow, open the bays, hail the hull, dig the rock, bid the cable.
- Hold the moon, with its fill ring, to pass the month, and a time-lapse in which hulls sail and soundings fall.
- The runway rope on the arc that shortens or extends with each pencil. B's cut to moon 20 is the best consequence in the build.
- Rival threads to one datum, with distinct bobs (round, hollow, diamond, square), and the X at moon 18 for A's Halde cost.
- The posterior shimmer collapsing onto new soundings. Measured is crisp, unknown is a breathing guess.
- Swinging the cut through a real heightfield via the plan. The Hook rising mid-frame is a genuine discovery moment.
- Hover captions computed from the sim ("cash then lasts to moon 18"), and Kittiwake's refusal.
- Events pinned to objects, with no log.
- The daylight palette, aerial perspective, basalt anchor, and the type pairing.

## On the harvested Dead Reckoning rules

Use only these, because they strengthen this thesis without importing a sheet:
- **Grip and presets:** must-fix 3. The route and the bay doors are already lines and objects.
- **Rival lines race to one bar:** must-fix 5. It is already the sky's grammar and only needs scale.
- **Pencil before ink:** must-fixes 1, 2 and 10. The concept is in the code, but it is fragile and nearly invisible.
- **Consequence pinned where and when it lands:** must-fix 6. It is right in principle, but dropped notes and misplaced pins defeat it.

Do not add a time-by-lane band. The moon arc already does that job.
