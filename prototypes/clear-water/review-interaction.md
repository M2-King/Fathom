# Clear Water: interaction and playability review

Reviewer: Interaction Designer. Scope: whether the prototype can be found, understood, committed, resolved and navigated, and whether it can carry 30+ hours. I judged from pixels and from live play, not from the README. My own renders are in `review-shots/` with the prefix `ix-`.

## Verdict

**Keep, but only if** the must-fix list below is done. The bones are good for a game. Hover shows a future, click holds it, a press-and-hold commits it, Z takes it back through the sim's `undo`, and a held lighthouse lets the month run as a time-lapse. The ebb then writes the sim's own sentences where they happened. All of this works live with no console errors.

Four things break the loop the direction promises:
- **Committing erases the future you just chose.**
- **Holding Space can skip the turn's only decision without warning,** after which the question never comes back.
- **The consequences that decide the choice live only in the sky sentence,** not where they land.
- **One promised route (click a rival to see their sea) does not work.**

## Checks run

| Check | Result |
|---|---|
| `sha256sum sim/fathom-sim.js` | `9283b19c…9125`: matches, unmodified |
| Hard-coded outcomes | Mostly clean: captions, staffs, runway and events read `game.preview` / `endTurn` / sim helpers. Exceptions, all in `js/view.js`: contract bars `bar: 0.8` (vesper-wind, halde-shipping) and `bar: 0.5` (corran-cable) duplicate `c.needs[].min` instead of reading it; `ab.projected?.['vesper-wind'] ?? 0.82` is an invented fallback; rival activity words (`'surveying the Banks'`, `'probing Halde Strait'`, `'offering a trade'`) are hand-written per hull id; the Abyssal Halde hull's knowledge is fixed at `0.25`. In `js/main.js`: the tier-3 requirement text is hard-coded and omits the sim's real gate (rep ≥ 70 and Vesper won, sim line 496). |
| Every PNG in `shots/` | All 20 opened and judged (notes below) |
| Live play from plain `index.html` | 6 Playwright sessions: hover A/B/C, click-hold, fly while held, Esc, Tab cycle, hold Enter (cluster), Z, press-hold commit, drag-off during hold, lighthouse flood, ebb, flood with no decision, rival click, L lens |
| No-text | `ix-notext-4up-A-B-C-committedA.jpg` (A, B, C, committed A) |
| Capsule 461×259 | `ix-capsule-overview.jpg`, `ix-capsule-overview-notext.jpg` |
| 1366×768 | `ix-1366-states.jpg`, `ix-1366-resolved.jpg`, `ix-1366-system-compute.jpg`, `ix-1366-preview-B.jpg` |
| Console errors | None in any run |

The environment renders about 1 frame per 1.1–1.5 s (SwiftShader). Because `dt` is clamped to 0.1 s, the 4.2 s flood takes about 45 s and a station flight about 18 s here. I waited for both. Fast clicks were sent as same-task pointer events, because at 1 fps a real down/up pair straddles a frame and falls into the dead zone described in finding 6.

## Findings, by question

### 1. Can you find what needs you this turn?
Mostly yes. The sky question is clear and names the three objects: "Touch Petrel, the compute hall or Tidewright's boat". But:
- **Tidewright's boat, option C, is unlabelled at the home view.** De-overlap drops its label, leaving an unmarked boat about 25 px long beside the Tidewatch staff (`shots/overview.png`, `ix-s1-01-load.jpg`). It is labelled only at station 5.
- **No lever is marked in the world before you hover it.** With the A/B/C column banned, nothing in the world says "these three can act". The no-text overview does not show that a decision exists.
- **Month 15+ never returns to slack.** `app.phase` goes slack → flood → ebb → flood… The ebb is the resting state, so the sky never asks a question again. See finding 2 for the consequence.
- **Late game (`shots/late.png`) has no agenda.** "Three open matters" are only words in the sky, and the camera leaves eye level for a bird's-eye view. Greedy de-overlap decides which deadlines you get to see.

### 2. Can you understand each option's consequences before committing?
Partly. The strongest no-text read is the **turbine colour**: yellow for A (we win), aubergine for B (Abyssal wins), split coral and yellow for C. Next is the **fairway**: ghost buoys for A and sunk buoys for B. Both are excellent and come from sim frames.

The rest does not land where it happens:
- **The staffs keep reading "Bedrock 74%" and "Tidewatch 80%" in every preview** (`ix-crop-vesper-staff-4up.jpg`). The decisive numbers (84 vs 82; a range of 79–84 vs 81–84; 83) exist only in the sky sentence. At home distance the ghost floats are about 10 px.
- **A's real cost (Halde lost to Abyssal in month 18) is not drawn at Halde in any readable way.** The purple ghost Abyssal hull sits directly under the "Tidewatch 80%" label (`ix-crop-hover-A-halde-staff.jpg`).
- **C's "our Halde knowledge given away" is not visible.** The hover label covers the Tidewatch label (`ix-crop-hover-C-halde.jpg`).
- **B's runway shows two numbers for the same option.** The sky says "Runway falls to 6.5 months now" while the water says "8.0 → 6.1" with no month (`shots/preview-B.png`).
- **B's "vivid but not truer" trap is invisible at play distance** (`ix-notext-preview-B.jpg`: the Banks look like the overview). The builder admits this.
- **The cluster preview gives a 2.7-month runway with no danger state.** The label stays "ours" yellow.

### 3. Is committing clear, safe and reversible until release?
Reversible: yes. Z or Backspace calls `game.undo()` and says "Taken back." (`ix-s2-10-undo.jpg`, `ix-s3-02-undo.jpg`). Clear and safe: no.
- **Commit erases the preview** (`ix-s1-10-committed.jpg`, `ix-s6-committed-B.jpg`, `ix-s6-committed-C.jpg`).
  - After `choose()`, `refresh()` clears the pencil.
  - A keeps only a thin course line. B shows containers on the quay. C shows almost nothing.
  - The turbines go back to white, the staffs show nothing, and the runway reads "8.0" again for A and C.
  - The player cannot see what they committed to. This is "pencil before ink" run backwards.
- **The flood is not gated on the open decision.** Holding Space with nothing chosen runs the month. Month 15 then says "1 thing landed… Hold Space to let the next month run" and never asks the Vesper question again, although `decided` is still null (`ix-s3-03-flood-without-deciding.jpg`). The "hold Space · let the month run" hint is permanently on screen, which invites exactly this.
- **Drag-off does not cancel.** I pressed Petrel, moved the cursor about 600 px away into open water, held for 3.5 s and released: `decided: "A"` (`ix-s3-01-drag-off-hold.jpg`).
- **Commit progress is shown on the wrong control.** `setHoldRing()` fills the "hold Space · let the month run" ring while you commit an option (`ix-crop-commit-ring-hud.jpg`). The in-world white arc at hull scale is effectively invisible (`ix-crop-commit-ring-petrel.jpg`).
- **A press of 0.25–1.0 s does nothing, with no feedback.** It is neither a click nor a commit (`main.js` pointerup).
- **The commit confirmation repeats the title.** The flash makes the sky read "Divert R/V Petrel to Vesper Banks / Divert R/V Petrel to Vesper Banks" for 3.5 s and pushes out the instruction (`ix-s1-09-commit-ring.jpg`).
- **The masthead still says "slack water · your move" after committing.**

### 4. Is the payoff satisfying?
The flood is good. Clouds race, hulls travel, the glider swarm drifts and the camera stays still (`ix-s1-12-flood.jpg`). The ebb, "written where it happened", is the right idea (`ix-s1-13-ebb.jpg`). But the payoff is a few sentences:
- **Month 17's win is a small label and a pennant** (`shots/resolved-17.png`). The turbines go from ghost to solid white, which is barely noticeable. Tier 3 is a sentence clamped next to the masthead.
- **The month-15 ebb drops "Bedrock xx%".** Petrel's label (priority 9.5) beats the staff label (priority 9), so you cannot see the number you just paid for (`shots/resolved.png`, `ix-1366-resolved.jpg`).
- **The flood cannot be skipped.** That is fine at month 14. At about 5 s per month over 36 months of a 30-hour game, a skip is needed.

### 5. Can you reach every major system and get back?
Yes, by the station strip or keys 1–8, and key 1 or the strip returns you home. Fleet, models, compute, contracts, rivals, progression and money each have a station (`shots/system-*.png`). Flights tested live: the fairway via the strip and the harbour via key 1. Gaps:
- **Clicking a rival hull does nothing.** `pointerdown` never starts `app.hold` for `kind: 'rival'`, so `pointerup` returns before `click()`. The lens stays 0 (`ix-s4-02-click-abyssal-lens.jpg`, STATE log). The hover text promises "click to see the sea as they do". Tidewright's and Meridian's lenses are unreachable. Double-clicking any rival flies to the *Abyssal* lens.
- **Models: Shoal (v1, 64%) appears nowhere at month 14.** Tidewatch appears only as a staff. One of three products has no home.
- **Data: L's domain lenses are effectively invisible at home.** The seabed lens differs from the all-knowledge view in 0.71% of pixels, which includes the wave animation.
- **The rival lens draws pale blue parallelograms** with a faint purple edge, not water "tinted in their colour" (`shots/system-rivals.png`). It reads as debug geometry. Share and GPUs appear only on hover.
- **Progression says "tier 3" but not how to get there.**

### 6. Do hover, selected, locked, unaffordable and committed states read?
- **Hover:** reads on large objects. The hall's ring is huge and runs under the station strip. On hulls the ring is a few pixels; the label does the work.
- **Held:** reads ("Holding: …" in pale gold, `shots/states.png`, `ix-s2-03-held-A-at-fairway.jpg`). Holding survives flying to another station, and Esc puts it down.
- **Locked and unavailable:** read well (the Ember boom; Kittiwake "Unavailable: in dry dock for 1 more month").
- **Unaffordable:** the code path exists (`Unaffordable: … against … in hand`) but no shot and no month-14 live route shows it.
- **Committed:** see finding 3. It barely reads for A and does not read for B or C.

### 7. Are keyboard paths, hit targets, feedback timing and reading load comfortable for long sessions?
- **Keyboard:** Tab → A → B → C → cluster, hold Enter commits, Z undoes, hold Space floods, 1–8 fly, L lenses, Esc clears. All confirmed live (`ix-s2-05…10`). But keyboard users cannot inspect anything that is not a lever, such as Kittiwake, Skua's 22% loss risk, contracts, the fairway breakdown or the Ember gate, and cannot open Tidewright's or Meridian's lens. "Everything with the keyboard alone" is not true for reading.
- **Hit targets:** the minimum radius is 24 px. That is acceptable now but will crowd with ten hulls.
- **Timing:** commit about 1.0 s, flood hold about 1.1 s, camera flights 1.6 s, flood 4.2 s. These are good defaults; add a flood skip.
- **Reading load:** comfortable. White humanist type with a halo, no panels, 15 px minimum at 1920.
- **Layout collisions:** the station strip sits on top of the quay and on the cluster lot. "Cluster on its way" lands on "1 Harbour" (`ix-s2-09-enter-cluster.jpg`).
- **Naming:** "the lantern" (in the world and the sky) vs "lighthouse" (README).

### 8. Does it scale?
Visually better than I expected (`shots/late.png`). Eight waters and their names read. But:
- **Hulls are specks** and haze washes the far sea.
- **De-overlap drops words instead of re-flowing them,** so a deadline can vanish.
- **Nothing ranks the three open matters.** The decision design does not yet scale past one question a month.
- **1366×768 holds** (`shots/overview-1366.png`, `ix-1366-*`).
- **The capsule** reads as a sunny harbour game, pleasant but not unmistakably FATHOM. The clarity idea does not survive at 461 px.

## Must-fix, ranked (at most 10, each checkable)

1. **Ink on commit (pencil → ink).**
   - Change: after `choose(X)`, keep X's projected state drawn until the flood: hatching and ghosts turn solid, the turbines keep the projected winner's colour, staffs keep their ghost floats and the runway label keeps "8.0 → 10.9".
   - Check: live commit A, B and C. Each must differ visibly from `overview` at the Banks, both staffs, the turbines and the fairway; today B and C are nearly identical to it.
2. **Gate the flood while the question is open, and bring the question back.**
   - Change: with `decided == null`, the first hold of Space or the lantern must not run the month. It says, in the sky, that the Banks question is open and that holding again lets it ride. After any ebb, return to a slack state that re-poses open questions.
   - Check: load and hold Space for 2 s: the turn is still 14. Let it ride: month 15's sky still asks the Vesper question.
3. **Pin each option's consequences where they land, and give one runway figure.**
   - Change:
     - Staff labels carry the projection, as the fairway does: "Bedrock 74% → 84% · Abyssal 82% · month 17"; for A, "Tidewatch 80% → 78% · lost month 18".
     - Move the Abyssal ghost hull at Halde out from under the label.
     - Show C's data handover at Halde.
     - Give B's runway one number with its month, in the sky and on the water.
   - Check: `?shot=preview-A|B|C` at harbour shows the projected numbers next to both staffs.
4. **Mark the open levers in the world.**
   - Change: Petrel, the hall door and Tidewright's boat each carry a persistent yellow "open order" grip during slack. Tidewright's boat is labelled at home and never de-overlapped away.
   - Check: `overview` and `overview&notext=1` show three distinct grips; `overview` names Tidewright.
5. **Fix rival clicks.**
   - Change: rival hulls, and Tidewright after the decision, must handle a click. Today `pointerdown` starts no hold, so `click()` is never reached. Double-click must go to that rival's own lens.
   - Check: from harbour, click the Abyssal hull at the Banks → `__app.app.lens === 7`; click Tidewright after committing → 8; click Meridian → 9.
6. **Commit feedback and safety.**
   - Change:
     - Show commit progress at the object and its label, not in the Space ring. `setHoldRing` only for Space and the lantern.
     - Moving off the target cancels the hold.
     - Remove the 0.25–1.0 s dead zone: release before commit = hold (pick up).
     - The flash says what changed ("Committed · Z takes it back until the month runs"), not the title twice.
   - Check:
     - At a half-way commit, the HUD ring is empty and an arc is visible at Petrel.
     - Pressing Petrel, dragging 200 px away and holding 2 s leaves `decided` null.
7. **Never drop a tracked number.**
   - Change: open contracts' staff labels and the runway label are `always` and re-flow instead of hiding. The hover label for a lever anchors away from the staffs it affects.
   - Check: `?shot=resolved` and the live month-15 ebb show "Bedrock 76%" (or the current value) at the Banks; `preview-C` still shows Tidewatch.
8. **Stage the payoff.**
   - Change:
     - On a win or loss, the turbines ink yellow or aubergine.
     - The client hull docks at the staff.
     - New fairway buoys rise one by one.
     - The Ember boom visibly lifts at tier 3.
     - The ebb orders events by consequence.
     - Any key or click fast-forwards the flood.
   - Check: `resolved-17&notext=1` reads "we won the Banks and the ridge opened".
9. **Keyboard parity for reading.**
   - Change: a key cycles every inspectable thing at the current station (hulls, staffs, rivals, fairway, gate, cluster) and shows the same hover words. A key cycles the three rival lenses.
   - Check: keyboard only, read Kittiwake's "Unavailable" line and Skua's loss risk, and open Tidewright's lens.
10. **Read everything from the sim, and render the missing state.**
    - Change:
      - Replace `bar: 0.8/0.8/0.5` and `?? 0.82` in `js/view.js` with `c.needs[i].min` and sim values.
      - Show the sim's tier-3 gate (rep ≥ 70 and Vesper won) at the Ember boom.
      - Add an unaffordable-cluster frame to `states`.
      - Give the cluster's 2.7-month runway a danger tone.
    - Check: grep `js/view.js` for literal bars returns nothing; `?shot=states` shows "Unaffordable".

## Must keep

- **The tide as the turn.** Slack to decide, a held release, a still-camera time-lapse flood, then an ebb that writes the sim's own sentences at the hull, staff or water concerned.
- **The verbs.** Hover = see a future, click = hold it while you fly elsewhere, press-and-hold = commit, Z = sim `undo`, Esc = put down. The keyboard mirror (Tab, hold Enter, hold Space, 1–8, L) is already the right shape.
- **Turbines coloured by the projected winner.** Yellow, aubergine, or split coral and yellow: the best no-text read of the whole decision.
- **The runway fairway.** One buoy per month, with "8.0 → 10.9", ghost buoys and sinking buoys.
- **Tide staffs.** Bar, our float and the rival's float: the race to the same bar, drawn as objects. Keep them and make them readable from home.
- **Every system is a place, reached by a station strip.** No tabs, panels, cards or bars; words set on the world with a halo.
- **Previews are the sim run forward.** `game.preview` at n = 0, 1, 3, 4, with captions built from sim events ("Month 18: Halde Strait Shipping Advisory went to Abyssal Analytics…").
- **Locked and unavailable states that say why.** The Ember boom; Kittiwake in drydock.
- **The base clarity read.** Glass shelf, opaque unknown; the contrast between turn 1 and month 14.
- **Deterministic `?shot=`, `&notext=1` and `&cam=` switches.**

## Harvested Dead Reckoning rules: where they serve this thesis

These serve Clear Water directly and should not dilute it:
- **Pencil before ink** (must-fix 1). The prototype already pencils in yellow; it must ink on commit instead of erasing.
- **A consequence is pinned where and when it lands** (must-fixes 3 and 7). Clear Water's own rule, "results are written where they happened", already says this for the ebb; previews need the same.
- **Rival lines race to the same bar.** Already present as floats on the staffs; enlarge them.
- **An order is a line with a grip** (must-fix 4). Only as a visible grip on each lever object, and on Petrel's course, which is already a line.

I would **not** push "A, B and C as presets on one continuous order" here. It needs the drag-a-course mechanic in `design.md` §8.3, which is the direction's own proposal and a separate decision.

## Scores (1–5)

| # | Question | Score | Why |
|---|---|---|---|
| 1 | Want to play after one Steam screenshot | 3 | An inviting sunlit vista, but box buildings and blob trees near the camera, and a capsule that reads as a generic harbour game |
| 2 | A real game rather than software | 4 | A world, objects, holds and a time-lapse turn; no panels |
| 3 | Company ownership and strategic decision-making | 3 | Yellow ownership reads; the decision reads in the sky, but the levers are unmarked and commit erases the plan |
| 4 | Fresh, light, mature, inviting | 4 | Daylight, saturated water, humane type; haze washes the far sea |
| 5 | Recognisable identity without the logo | 3 | Water-clarity knowledge is distinctive up close but not at capsule size |
| 6 | Deep gameplay without overwhelming | 2 | One decision and one purchase are playable; no agenda for several matters; Shoal missing; lenses invisible; rival lens broken |
| 7 | Attractive and comfortable over long sessions | 3 | Comfortable reading and timings; no flood skip; heavy shader with unknown real-GPU cost |
| 8 | Creativity structural rather than decorative | 3 | Clarity, the tide, the fairway and the turbines are structural; in play the decision is read through overlays and the sky sentence, and the B trap is invisible |

## Claims I could not see in the pixels or in play

- **"Click a rival hull to see the sea as that rival does."** Broken in code and live.
- **"Everything works … with the keyboard alone."** True for acting, not for reading: inspection and the Tidewright and Meridian lenses are mouse-only.
- **"Option B turns the guess vivid and confident, and the notext shot still separates the two."** The supplied no-text shot is A only. B without text separates only by purple turbines and the hall ring; the Banks look unchanged.
- **"Halde's staff sinking under 80%" (preview-A).** The label stays "Tidewatch 80%"; the float change is not visible at home.
- **"Our Halde knowledge given away" (preview-C).** Not visible at Halde.
- **"Commit: … the ghost becomes solid."** Only Petrel's course becomes solid; everything else is erased.
- **"Their lens … tinted in their colour."** Rendered pale blue.
- **"The flood … slides the floats."** Not legible at the home view.
- **Unaffordable state.** Coded, never rendered.

## My renders (`review-shots/`)

- **Live play:**
  - Mouse path: `ix-s1-01…13`.
  - Hold, fly, Tab, Enter, Z: `ix-s2-01…10`.
  - Drag-off and flood without a decision: `ix-s3-01…05`.
  - Rival click and L lens: `ix-s4-01…04`.
  - Half-way commit: `ix-s5-commit-hold-halfway.jpg`.
  - Committed B and C: `ix-s6-committed-B.jpg`, `ix-s6-committed-C.jpg`.
- **Crops:** `ix-crop-*.png` (Vesper staff in four states, Halde staff under A and C, the commit ring on Petrel and in the HUD).
- **No-text:** `ix-notext-*.png`, `ix-notext-4up-A-B-C-committedA.jpg`.
- **Capsule:** `ix-capsule-overview*.png`.
- **1366×768:** `ix-1366-*.png`.
