# Final review: interaction and long play

Reviewer: Interaction Designer (none of the three directions is mine; I judge as the player's advocate).
Read: `design/00-brief.md` §1 and §2, `design/03-review/director-notes.md`, the Critic's three verifications in `design/03-review/`, and each prototype's `README.md` and `design.md`.

What I did:
- **Shots.** I opened every PNG in `prototypes/*/shots/` (31 Soundings, 29 Model Room, 27 Clear Water): the hero frames at full size and the rest in 2×2 contact sheets.
- **Live play.** I played each build from plain `index.html` with `tools/shot.mjs --shots`, read live state through `console.error` probes of `window.__app`, and changed nothing in any build.
  - Soundings: 5 sessions.
  - The Model Room: 3 sessions, at about 1.7 s a frame under SwiftShader.
  - Clear Water: 2 sessions, at about 0.9 s a frame.
- **Each session:** I found the month's question, previewed A, B and C, committed, let two months resolve, visited the systems, then pushed the game on to month 25–32 to see what a long session leaves on screen.
- **Renders:** 12 files in `design/03-review/renders/panel/interaction-designer-*.jpg`, listed at the end.

**Ranking: 1 Soundings, 2 Clear Water, 3 The Model Room.** Soundings has the only interaction model that already carries most of the sim's verbs and has a time device that can hold dozens of dated matters. It is also the only one with a measured frame budget. It does not yet carry space: one cut through the basin cannot hold a 30-hour company. It also still sells as a diagram. Clear Water is the most inviting world at hour one and has the most complete commit and keyboard layer. But it refuses any view of time, so at hour 30 its deadlines are scattered across eight fixed stations. The Model Room has the best single act of deciding in the project, but it has no verbs beyond its one authored decision, and every live month after it was "hold Space".

---

## 1. Scores

These are my own scores. The Critic's are given for comparison; the one place I differ is The Model Room's Q6.

| # | Question | Soundings | Model Room | Clear Water |
|---|---|---|---|---|
| 1 | Want to play after one Steam screenshot? | **3** | **3** | **2** |
| 2 | A real game rather than software? | **3** | **3** | **3** |
| 3 | Company ownership and strategic decision-making? | **4** | **4** | **4** |
| 4 | Fresh, light, mature, inviting? | **3** | **3** | **3** |
| 5 | Recognisable identity without the logo? | **4** | **3** | **3** |
| 6 | Deep gameplay (10 systems, 30+ h) without overwhelming? | **3** | **2** | **3** |
| 7 | Attractive and comfortable over long sessions? | **3** | **3** | **3** |
| 8 | Creativity structural rather than decorative? | **4** | **4** | **4** |
| | Total | 27 | 25 | 25 |
| | Critic's scores | 3 3 4 3 4 3 3 4 | 3 3 4 3 3 3 3 4 | 2 3 4 3 3 3 3 4 |

The reasons are in the hour-one and hour-thirty sections below.
- **Model Room Q6 is 2 and not 3.** Every verb that is not one of the three proposals is missing: survey orders, allocate, lease beyond the preset, recall and bid. Twelve live months after the decision offered nothing to do but hold Space. So the room has not shown it can carry ten systems, however well it stages one.
- **Clear Water Q1 is 2.** The quay slab, the bleachers-like hall and the white block Kittiwake are the first thing in frame. The brief names the low-poly student project as a hard failure.

---

## 2. What happened when I played

### Soundings (`interaction-designer-01`, `-02`, `-03`)

1. **Finding the question.** The three orange captions sit at their objects. The stakes are a sky label ("17 Vesper bid · needs Bedrock and Tidewatch at 80%"), 750 px from its pendant. You find the levers, not the question.
2. **Preview, then commit.**
   - Dragging Petrel's bow from (905, 250) to the Banks pencilled `route`. The pencil survived a sweep across the frame.
   - Holding the moon for 1.6 s inked it and passed the month: turn 15, `decided: A`, 4.67M.
   - A Space hold gave moon 16, with "Petrel finished its seabed survey" pinned in the sky.
3. **Systems.** Keys g, m, d, w and t gave the compute, models, data, money and progression lenses, and f gave the plan. Esc came home each time. There are 18 labels at home at 1920.
4. **Two gaps the Critic did not list:**
   - **No gate.** Holding Space at moon 14 with nothing chosen passed the month (turn 15, `decided: null`). The only trace of the cost is a caption changing from "Bedrock 84% by 17" to "82%" (`-02`).
   - **Pendants are not doors.** Clicking the 17 and 18 pendants does nothing (`lens: null`, angle unchanged). The agenda can be read but not used to navigate.
5. **Push.** With A inked and six holds per shot: moon 20 is 6.18M and tier 3, moon 26 is 3.84M, moon 32 is 1.24M (`-03`).
   - From about moon 21, Petrel's only sign of trouble is a grey caption, "idle, awaiting orders", while the runway shrinks. Nothing else flags an idle survey ship for 11 months.
   - Ember opens with a vent plume, but the plan says "0% sounded" and nothing invites you there.

### The Model Room (`-04` to `-07`)

1. **Look, pick up, set down.** Tab ×3 lays out A, B and C as glass on the rail, the margin and the Banks (`-04`). Tab, Enter and Enter took me to `held: A`, then `decided: A, mode: committed`. The enamel pins and "Committed: Divert Petrel" read. There are 15 labels at home plus four etched names.
2. **Months.** Holding Space for 2.5 s each time gave month 15 (4.67M), month 16 (4.51M), and month 17 (6.95M: the win, the turbines and tier 3) (`-05`).
3. **New bug at month 16, on the A path.** The Banks reads "Vesper seabed stays 69% measured · a finer cut over the same guess". That is option B's thesis sentence attached to the survey you just paid for (`-06`).
4. **Push.** Twelve holds took me to month 26: 3.84M and a 5.5-month runway (`-07`).
   - The table carries no open matter and no prompt, only the "hold Space, or the carriage" hint and one renewal note.
   - Petrel sits on the shelf with no label.
   - Ember is open with nothing on it.
   - The room looked the same at month 17 and month 26 apart from the carriage's position.

### Clear Water (`-08` to `-10`)

1. **Preview.** Hovering Petrel, the hall and Tidewright's boat each draws a future on the water, with the option's headline in the sky (`-08`). There are 10 labels at home.
2. **Gate.** Holding Space for 3.5 s while undecided left turn 14, and the sky said "The Banks question is still open · Hold again to let it ride". This is the best gate in the project.
3. **Commit.** Tab plus a held Enter gave `decided: A`. Two floods, each hurried by a key, gave months 15 and 16.
4. **Push.** Nine more floods gave month 25 (`-09`).
   - The sky says "Month 25: a quiet month" and lists the verbs, and Petrel's label says "drag a course to send it". It is the only direction that tells you, on the asset, that an asset is free.
   - **But the Halde staff has read "Tidewatch 86% · lost in month undefined" since month 18,** seven months on screen (`-10`). Petrel's label sits on Tidewright's.
   - The Fleet station at month 25 is a basin map with speck hulls.

---

## 3. Hour one and hour thirty

| | Hour one: finding, reading, deciding | Hour thirty: dozens of matters, hundreds of months |
|---|---|---|
| **Soundings** | You act on the thing that carries the order, and the moon is time. Dragging the bow, dragging the stay grip and holding the moon are fluent and fast: 0.9 s to ink and pass, with the lapse skippable by a click. The stay grip is the most intellectually engaging control in the project. Three moons gives Bedrock 86% but Tidewatch 79%, so you lose both bids: a real trade made with one drag. Against it: the race device needs a tutorial (deeper is better, ringed means leader, the teardrop changes meaning between devices), and choosing A, B or C changes about 1% of the pixels. | **Time scales.** Dated matters become pendants on a compressed arc, and the rope is the runway. **The verbs scale too**: route, stay, lease, trade, dig, bid, allocate, focus, assign from the plan, and withdraw by replay (recall is blocked by the cable's hit box). Growth is excavated and visible. Canvas 2D measures 11 ms of work. **Space does not scale.** One cut shows four or five regions; off-cut hulls vanish; every open matter adds a device to the same water column; deep floors fall off 16:9; pendants are not doors; the month is never gated; idle assets are captions. |
| **The Model Room** | The best single act of deciding. You lift a proposal, carry Petrel along her route and set her down, and the glass turns to enamel. Backspace is the only undo, Esc never takes a commitment back, and Space never commits. The consequences are objects (carriage, rod, fee discs, seal), but they are 20–40 px objects in one strip of the margin, and the decisive figures are labels. | **Nothing to do but wait.** The proposal grammar needs an authored set of glass proposals per decision. The sim has one, and the room built no routine verbs. The rail is linear over 36 months and the table is fixed, so late matters pile at the right end (`late.png`). Labels now overprint instead of culling, and copy leaks between options (month 16). Every inspection means walking the camera at 1.7 s a frame in software, with no GPU figure. The room does not grow. |
| **Clear Water** | The most inviting world, and the most complete commit layer: hover shows a future, a click holds it, press-and-hold commits it with an arc on the object, and the ink stays until the flood. The gate asks once and lets you ride on the second hold. Z undoes, any key hurries the flood, and there is full keyboard parity (Tab, held Enter, I and Shift+I, R, L, 1–8). The B trap (an amber, confident guess against aubergine turbines) is the best "read the world" moment in the project. The near field is primitive, and the decisive numbers are staff text. | **No view of time, by design** ("Nothing in Clear Water is a timeline"). Dozens of deadlines become buoys and staffs scattered over eight fixed stations, with one question in the sky and no ranking. The late view is a hazy map with about 25 labels and speck hulls, and the harbour (the company) is out of frame. The clarity contrast fades as the basin fills, and what remains reads as a fog-of-war mask. "undefined" persists for months. 850 ms a frame in software, with no GPU figure. |

**Which model can carry ten systems, dozens of open matters and hundreds of turns without fatigue?**
- **Soundings**, provided its agenda becomes navigable and its space problem is solved inside its own grammar (§6).
- **Clear Water** carries the systems and the turns but not the dozens of matters: it has nowhere to see "what is due when".
- **The Model Room** carries one matter.

**Which makes deciding satisfying?**
- **For one decision, The Model Room.** The set-down and glass-to-enamel is the best ceremony.
- **For the hundredth decision, Soundings.** Pencil on the object, ink by holding the moon, and withdraw by replay stay fast and stay meaningful under repetition, and the stay grip turns a choice into a judgement rather than a menu pick.
- **Clear Water's** hold-to-ink is deliberate and safe, and second.

---

## 4. Where each breaks at scale

All three late frames are hand-built (`interaction-designer-11`). The shared sim has one authored decision, so my live pushes to month 25–32 were sparse in all three. I judge scale from what the structure does with more content, not from how full these frames look.

- **Soundings, late section.** Eight bays and four identical "bathymetry survey" hulls stamped at even spacing on one line. Only the regions on the cut exist, and the plan is a GIS hillshade with labels.
- **The Model Room, `late.png`.** Eight regions on the same table. Clients, three open matters and their labels pile against the right end of the rail and overprint the client models and etched names.
- **Clear Water, `late.png`.** The best picture of territory in the project, but the camera has left eye level for a bird's-eye map. Hulls are specks, about 25 labels are placed by de-overlap, and the harbour is gone.

---

## 5. Ranked failure reasons for long play

### Soundings
1. One cut cannot hold a 30-hour company. Off-cut hulls and matters vanish, every open matter stacks a device in the same water column, and deep floors fall off a 16:9 frame. The pendants on the moon arc, the natural agenda, are not doors: clicking them does nothing.
2. The month is never gated and idle assets are only captions. Holding Space with the question open passes the month (turn 14→15, `decided: null`). Petrel sat "idle, awaiting orders" from about moon 21 to moon 32 while cash fell from 6.18M to 1.24M, with nothing but a grey caption.
3. Strategy is not visible in the world. The no-text A, B and C differ from doing nothing by about 1% of the pixels, and the race device is a chart glyph that needs a tutorial (deeper is better, a ringed leader, a teardrop that changes meaning).
4. The label and state layer breaks as content grows:
   - 18 labels at home;
   - event notes dropped and toasts overprinting forced labels;
   - Skua swallowed by the cable's hit box;
   - a custom stay that reopens the month's question;
   - a full-width decimal in the cash figure.
5. Hour-one appeal. It sells as an annotated diagram: stone plus veil is about 37% of the overview, the shimmer is cropped, and the won farm is drawn fainter than the lost one.

### Clear Water
1. There is no agenda in time, by design. Dozens of deadlines live as buoys and staffs spread over eight fixed stations. Only one question is asked in the sky, and nothing ranks the open matters (`late.png`: three matters, about 25 labels).
2. Fixed vistas do not grow with the company. Late, the camera leaves eye level, hulls become specks and the harbour leaves the frame. There is no free camera.
3. The thesis thins as the game deepens. When most water is clear, the frontier is far off, and what remains reads as a fog-of-war mask: the genre reflex the brief (§4.10) asked us to break.
4. State and labels decay across months. "lost in month undefined" stayed on the Halde staff from month 18 to month 25 live, event labels follow hulls, and labels pile at Halde (Petrel over Tidewright).
5. Performance is unproven for a gesture-led model. The full-screen water costs 850 ms a frame in software, and drag-a-course and the commit hold depend on frame rate.
6. Hour-one craft. The slab quay, the bleachers hall and the block Kittiwake fill the foreground of every home frame.
7. Comprehension runs on staff text. The no-text options change 0.7–2.1% of the frame.

### The Model Room
1. It has no routine verbs. Only the authored decision is playable. Region focus issues no survey orders, and compute, fleet and contracts take no actions. Live months 15–26 were "hold Space", with an unlabelled idle Petrel and an open Ember carrying nothing.
2. The proposal grammar does not scale. Each decision needs authored glass objects on a fixed table, and the 36-month rail is linear, so late matters pile at its right end with overprinting labels.
3. Performance. It runs at 1.7 s a frame in software with no GPU figure, and both the carry gesture and walking between eight views every month depend on it.
4. The label and state layer is unsafe:
   - pinned labels overprint;
   - month 16 on the A path shows B's sentence, "a finer cut over the same guess";
   - the tier is spoiled before the lid lifts.
5. The decision is read from 20–40 px objects and text in one strip of the margin, and B still reads as *more* cobalt, the opposite of its thesis.
6. Hour-one. It is a quiet archviz showroom, with generic white units, glare walls in three system views, and Mona Sans.

---

## 6. Recommendation

**Take Soundings forward as the interaction model and the direction**, and graft exactly one mechanism into it: **Clear Water's gated tide, expressed as the moon's refusal.**
- **What it does.** The first hold of the moon, while a must-answer matter is unanswered, does not turn it. Instead the pendant of that matter swings on the arc and the moon says what is open. A second hold lets it ride.
- **Why it strengthens Soundings.** In Soundings, time is the moon and every dated matter already hangs from it. The gate makes the agenda physical on the object that passes time, adds no panel, and keeps "let it ride" as a legitimate choice. The Model Room's hard gate, which never lets the month pass undecided, does not keep that choice.
- **The failure it fixes.** I let the decision ride without noticing at moon 14 (`interaction-designer-02`).

**Do not graft anything else:**
- **Clear Water's pewter clarity water** would be a second encoding of "unknown" fighting the posterior shimmer.
- **The Model Room's glass consequence objects** would be a third grammar for "if", on top of graphite pencil and orange ink.

**The fallback.** If Soundings misses conditions 4–6 below at the gate, do not polish the poster further. Fall back to Clear Water, and harvest Soundings' order grammar into it: pencil and ink on objects, withdraw by replay, and the stay grip. Clear Water must then solve its agenda in its own idiom, with clients' hulls approaching over buoys and the nearest arrival in the home frame, not with a chart.

### Conditions the recommended direction must meet in production

1. **The arc is a navigable agenda.**
   - Every dated matter hangs a pendant. Pendants never drop: colliding pendants cluster with a count.
   - Clicking a pendant, or its key, swings the cut to that matter's place with its device in frame in no more than 1.5 s.
   - *Test:* a state with 30 open matters in 12 regions, where every matter is reachable from home in one click.
2. **Nothing the company owns vanishes.**
   - Off-cut hulls and matters appear at the section's ends or on the horizon, on their bearing.
   - An idle hull reads as idle without text.
   - The moon's first hold names idle assets.
   - *Test:* a live push to moon 26 shows idle Petrel with captions off.
3. **The gated moon (the graft).**
   - *Test:* from a cold load, holding Space for 1.5 s leaves turn 14 with the pendant swinging. Holding again gives turn 15, `decided: null`, with the question still posed.
4. **The decision changes the world.**
   - Each no-text preview differs from the no-text overview by at least 4% of pixels, on the water and seabed.
   - Ink is solid: no dashed inked hull.
5. **One physical race instrument with one encoding.**
   - One mark for "ours" and one per rival. No I-beams and no scatter markers.
   - A visible tie from each device to its moon.
   - *Test:* 4 of 5 first-time players name the Banks leader with text off.
6. **The win outshines the loss.**
   - Our farm is drawn in our colour, lit and turning.
   - No-text `resolved-17` differs from no-text `resolved` by at least 5% outside the Ember strip.
7. **A label layer with a budget and no overprint.**
   - No more than 12 labels at home, at both 1920 and 1366.
   - Toasts and this month's event notes are placed inside the collision layer. No decision-critical item is dropped.
   - Hit-testing prefers the smaller target, so Skua can be clicked through the cable.
   - A custom stay answers the month's question.
   - The cash figure has no full-width decimal.
8. **The frame holds the deep game.**
   - Inert stone plus the closed-water treatment is no more than 25% of the overview.
   - The shimmer is back in the home frame.
   - Deep floors fit 16:9 by moving the camera, not by cropping.
9. **Throughput for hundreds of months.**
   - A month with nothing to decide costs one hold and no more than 2 s.
   - Repeating a hull's last order is one gesture on the hull.
   - The lapse stays skippable with one input.
10. **Performance at late scale.**
    - 60 fps at 2560×1440, DPR 2, on a mid-range laptop GPU, in a state with 12 regions, 12 hulls and 20 pendants.
    - A section rebuild hitches for no more than 50 ms (383 ms today).
11. **The plan is a game view, not a GIS basemap.** It uses Soundings' own materials and takes every order the section takes.

---

## 7. Renders (`design/03-review/renders/panel/`)

| File | What it shows |
|---|---|
| `interaction-designer-01-soundings-live-A-to-moon15.jpg` | Hover Petrel, drag the bow (pencil), the lapse, moon 15 |
| `interaction-designer-02-soundings-ungated-moon15.jpg` | Space held while undecided: moon 15, question reopened at 82% |
| `interaction-designer-03-soundings-live-push-moon20-32.jpg` | Moons 20, 26 (section and plan) and 32: Petrel idle, cash falling |
| `interaction-designer-04-modelroom-live-ABC-commit.jpg` | Tab through A, B, C; committed A |
| `interaction-designer-05-modelroom-live-months15-17.jpg` | Months 15, 15, 16 and 17 live |
| `interaction-designer-06-modelroom-m16-B-sentence-on-A.jpg` | B's thesis sentence on the A path at month 16 |
| `interaction-designer-07-modelroom-live-month26.jpg` | Month 26 live: no matter, no prompt |
| `interaction-designer-08-clearwater-live-ABC-gate.jpg` | Hover A, B, C; the gate's sky line |
| `interaction-designer-09-clearwater-live-months15-25.jpg` | Months 15, 16 and 25, and the Fleet station at 25 |
| `interaction-designer-10-clearwater-m25-undefined.jpg` | "lost in month undefined" at month 25; Petrel over Tidewright |
| `interaction-designer-11-late-shipped-compared.jpg` | The shipped late frames side by side |
| `interaction-designer-12-hour1-to-hour30-strips.jpg` | Turn 1, month 14 and late for each direction |

No console errors appeared in any of my sessions; the only console lines were my own `PROBE` reads.
