# Soundings: Independent Critic's review

Prototype: `prototypes/soundings/` (lead: Art Director). Reviewed against `design/00-brief.md` §1 and §6, and `design/02-critique/selection.md` §2 and §4.

Method:
- I opened all 23 PNGs in `shots/` and judged the pixels.
- I played the build from plain `index.html` with `tools/shot.mjs --steps`: drag, click, hover, hold the moon, Space, keys, wheel, and clicking on the plan. My renders are in `review-shots/`. Files `p01`–`p29` come from play, and `t01`–`t08` are the capsule, no-text and 1366×768 tests.
- I grepped the source for numbers typed in by hand.
- There were **no console errors in any run.**
- `sha256sum sim/fathom-sim.js` = `9283b19c26c73c4aca3410d24736bf143e4fa506b7300b09b3f0f4084e6c9125`. It matches the shared sim. **The sim is unmodified.**

---

## 1. The eight questions

| # | Question | Score | Evidence on screen |
|---|---|---|---|
| 1 | Would someone want to play it from one Steam screenshot? | **3** | The image has a mood: a daylight sky, sea-glass water deepening to lavender, the V of Corran, and real hull illustration. But about **47% of the overview is inert stone strata** (y≈580–1080), a basalt wedge holds the lower-left, and "ours" orange is **0.2–0.4% of pixels**. At capsule size (`t01-capsule-overview.jpg`, 461 px) it reads as a beige ocean-geology cross-section with grey speckle for text. There is no focal point and no hero. |
| 2 | A real game rather than software? | **3** | There is no chrome, and orders are given on objects. Dragging Petrel's bow (`p02`, white grip and arrow at 920,310) and holding the moon (`p05`, orange progress ring) are game verbs. But the frame shows about 40 grey annotations at once. Feedback arrives as a toast in dark ink on basalt (`p03`, bottom-left, about 1.3:1). The main question is answered by a thin line chart in the sky. It reads as an annotated diagram you can poke. |
| 3 | Does it communicate company ownership and strategic decision-making? | **3** | The decision is on objects, and the sky reports 84% / 79–84% / 83% against Abyssal ~82%. The runway rope moves: in preview-B, "lasts to moon 20". But the *company* is six arched bays and two lines of grey text. At 1366×768 the cash line and the "Lantern Deep" line **disappear** (`overview-1366.png`, `t07`). Rival reaction and Tidewright's 25% share exist only as words. |
| 4 | Fresh, light, mature, inviting? | **3** | The water and sky are genuinely fresh and grown-up. But the lower half is a heavy brown-to-basalt mass carrying almost nothing, and the register is still the phase-1 "data-journalism explainer": off-white, sea-glass, vermilion, Newsreader italics and hairline captions. The Director has already called that look the new generic. Mature, yes. Inviting, only from the waterline up. |
| 5 | Recognisable identity without the logo? | **4** | The silhouette is unmistakable even with no text (`notext.png`, `t02`–`t05`): moon arc over a section, a cliff with a lighthouse, arched bays in rock, and a deep V. The risk is that the identity it owns is "textbook cross-section". |
| 6 | Supports deep gameplay (10 systems, 30+ hours) without overwhelming? | **2** | `late-section.png` at moon 26 shows the **same Hall** as moon 14: "64 units, 40 training · 20 serving · 4 idle", six bays and the same two survey hulls. `late.png` adds hulls as 15–25 px glyphs. At only 5 regions, labels already collide and drop. Presets vanish when the cut swings (`p19`). Acoustics drops out of the data view. Progression is text: "tier 3 basin authority". |
| 7 | Attractive and comfortable over long sessions? | **3** | The palette is easy on the eye. The text is not: `--ink3` sub-text on stone #cfc7b8 is **3.3:1**, and on #a89f91 it is **2.1:1**. Seabed lines and money arcs strike through labels ("2 moons on the seabed", "people in the hall", "Petrel ordered to the Banks" at Shelf North in `resolved.png`). There are stray spaces before every comma and period ("refit , 1 moon"). The race reads upside down: lower is better. |
| 8 | Is the creativity structural rather than decorative? | **4** | The shimmer is a real posterior conditioned on the soundings, and it pinches at each plumb (overview 1440–1900, 650–850). The cut is a real heightfield and swings: the Hook rises in `swung.png`. Runway as a rope on the moon arc, compute as lit bays, and turbines as ghosts that solidify are all structural. Decorative: the strata mass, the money view's flight-path arcs, and the plan's triangle scatter. |

The builder's self-scores were 4 3 4 4 4 3 3 4. Mine are **3 3 3 3 4 2 3 4**.

---

## 2. Generic-AI tells and must-not-resemble failures (where on screen)

- **Infographic or textbook cross-section.** The 12-band wavy strata with hairline contours fill the lower 45% of every section frame (overview y≈580–1080, x 0–1150). That is "layers of the earth" poster grammar. The whale and the fathom axis are gone, but this is the stronger signal of the genre.
- **A chart strip posing as a sky. The Director banned this explicitly.** The race at overview x 760–1200, y 130–230 is a line chart:
  - thin series lines;
  - a white horizontal reference labelled "the client's mark";
  - tick marks;
  - a marker legend: round, hollow, diamond and square bobs.

  On a swung cut the Hook rises **into** this chart, and the lines are drawn over rock (`swung.png`, `p19`, x 820–1230, y 90–230). Worse, its axis is inverted ("deeper is better"). A first-time reader sees our orange line drop below Abyssal's and reads it as losing.
- **Flow-diagram overlay.** The money view (`system-money.png`) draws dashed orange flight-path arcs with ±figures, which is a Sankey infographic laid over the world. The arcs cross "−0.12M people in the hall" and "Abyssal Analytics".
- **Unit chart as architecture.** The compute view (`system-compute.png`) is six arches, each holding a 4×4 grid of dots: a waffle chart in a doorway.
- **Annotated-diagram data view.** `system-data.png` is the world with callouts: "soundings 57% of the water column", "fish stocks 29%", "weather 55%". "Of the water column" is wrong for bathymetry.
- **GIS or scientific-terminal plan.** In `system-fleet`, `system-contracts` and `system-rivals`:
  - hillshaded beige land, isobaths, and a hairline frame;
  - map-symbol scatter: Abyssal's "multibeam fans" are grey triangles at 540–660 × 420–560, and the hulls are 20 px pills;
  - the eastern half is a smeared pastel slab of vertical lavender streaks (x 1300–1840).

  The plan reads as a GIS basemap, not a place.
- **Teacher's-pen state markers.** Unavailable and hover states are red or green dashed ellipses drawn around hulls: Kittiwake in `states.png` (110–250, 260–345) and Tidewright in `p12`.
- **The converged phase-1 look** (selection.md §1.1): off-white or sea-glass, one vermilion "us", Newsreader italic names, and hairline annotation as the main text device. Soundings was allowed to keep it. It is still the reason the frame reads as data journalism.
- **Typographic defects.** There is a visible space before every comma and full stop: "refit , 1 moon", "below rated depth , contact uncertain", "away ." (`p28`), "Shelf North , Vesper Banks ," (plan). This is probably `font-variant-numeric: tabular-nums` applied to body prose.
- **Not present (credit):** glassmorphism, neon on navy, KPI tiles, card grids, uppercase mono eyebrows, 01/02/03 numbering, black pill buttons, and floating panels over the map.

---

## 3. The Director's non-negotiables for this direction

| Requirement | Met? | Evidence |
|---|---|---|
| Unmodified shared sim | **Yes** | The hash matches `prototypes/shared/fathom-sim.js`. Win and lose come from preview events: `resolved-17` "84% against Abyssal's 83%" is read, not typed. |
| Every number from the sim | **Mostly** | Thresholds are typed into labels: "client needs 80%" (`scene.js:475`), "if both models hit 80%" (`scene.js:543`), "Bedrock and Tidewatch … 80%" (`main.js:168`, `plan.js:313`), "of 50% charted" / "needs half the trench charted" (`scene.js:478`, `544`; `plan.js:315`), "opens at tier 3" (`scene.js:517`, `plan.js:295`), "two moons to install" (`scene.js:510`), and an Abyssal fallback of 0.82 (`adapter.js:88`, `scene.js:475`). The A caption's "2 moons · Bedrock 84%" is the preset's stay, not the pencilled one. With a 3-moon stay pencilled, the sky says **86%** and the caption still says **84%** (`p21`). |
| Simulated data marked | **Partly** | The mark is visible on the home cut. On swung cuts it sits on basalt at about 1.3:1 and is effectively invisible (`swung.png`, `p19`, bottom-right). |
| Decision by acting in the world, no A/B/C column, no pill | **Yes** | Drag the bow (`p02` to `p03`), click the closed bays (`p10`, `p11`), click Tidewright (`p12`). Caveat: three orange-titled captions spread across the frame still behave as a distributed option list, and hovering one pencils it. |
| Each option changes cash, timeline, accuracy, knowledge, rival reaction and future, *in the world* | **Partly** | **Cash**: yes, the runway rope (preview-B "lasts to moon 20"; `p14` cluster "2.92M lasts to moon 18"). **Timeline and accuracy**: yes, as sky numbers and bobs. **Ocean knowledge**: **no** in preview. The Vesper seabed crop is identical in overview and preview-A apart from labels. **Rival reaction**: text only ("Abyssal outbids Tidewatch" in red at moon 18). C's 25% and "Tidewright gets stronger" never touch Tidewright's hull. C's green arc lands on **Abyssal's** bow (preview-C x≈548, y≈302), so it reads as a deal with Abyssal. **Future**: the rope gets a dashed extension past moon 22. |
| Commit, then `endTurn`, then a payoff key frame | **Mechanically yes; as a payoff, no** | Holding the moon works with a mouse (`p05`–`p09`) and with Space (`p26`–`p28`). `resolving.png` has no focal event. The only grab sampler is about 10 px, and it falls under **Abyssal's** hull, not Petrel's (`p28` crop). Petrel sails onto Abyssal's hull and overlaps it (`p06`, `p07`). The win in `resolved-17` is a two-line note on stone. The no-text `resolved-17` (`t05`) reads like any ordinary month. |
| Lateral geography (the "1-D map" fault) | **Yes** | The plan, the drag-swing, click-a-region and descend all work (`p17`–`p19`). `swung.png` really raises the Hook and reaches Orme Deep. |
| The race drawn | **Yes, badly** | It is drawn, but as an inverted line chart in a 440×90 px corner of sky (see §2). |
| Textbook props removed | **Partly** | The whale, the fathom axis and the ornamental fish are gone. The strata block is the remaining textbook signifier. |
| Every system reachable inside the spatial model | **Mostly** | `h g m d w f c r`, the wheel and Tab all work (`p22`–`p24`). But they are hidden letter keys, with no in-world way in except the wheel. The data view drops acoustics ("sound speed" is collided out in `system-data.png` and `p22`). Progression has no place of its own. |
| States: hover, selected, preview, committed, locked or unavailable, unaffordable | **Partly** | Hover (`p02`), preview (preview-A/B/C), committed (`committed-A` ring) and unavailable (`states.png`) are present. **Locked**: only the subtitle "opens at tier 3". Ember is drawn exactly like any other unknown water. **Unaffordable**: in no shipped shot. It exists only as hover text; I had to force cash to 1.2M with a page `eval` to see "we hold 1.20M" in red (`p29`). |
| Representative crafted assets | **Partly** | The hulls and turbines are good illustration. Compute is an icon grid. The cable is a dashed seabed line. Meridian is a grey speck. The locked frontier has no asset at all. |
| No-text test | **Partly** | `t02`: the ghost Petrel and the dashed arrow show *an order*. Who wins at 17 does not read. `t04` (C): two arcs, one apparently to Abyssal. `t05` (payoff): fails. |
| Capsule 460×215 | **Partly** | The silhouette is recognisable. It reads as an explainer graphic, and the orange "us" disappears (`t01`). |
| 1366×768 | **Fails a core item** | Cash and the company line drop. "Abyssal outbids Tidewatch" sits on the race lines (`t07`, x 835–1025, y 120). |
| Readable text ≥14 px | **Size yes, contrast no** | There is a 14 px floor. Sub-text is 2.1–3.5:1 on stone and sea-glass. |
| Late game: ≥8 regions, ≥8 vessels, 2 open matters, marked | **Numerically yes; scale no** | `late.png` has 9 regions and about 10 hulls, marked as fabricated. `late-section.png` shows the same Hall and two of our hulls, and the four matters collapse into look-alike dashed lines. Nothing says "this company got big". |
| No §6 tells, no column, no pill, no floating panels, no chart-strip sky | **Fails one** | The chart-strip sky (§2). |

---

## 4. Claims not visible on screen

1. **"A grip appears on the moon arc; drag it to set a custom stay."** It never appears. `drawRace` tests `pen.kind === 'route'`, but `pen` there is `races.pencil`, a race object with no `kind` (`scene.js:363`, `416–422`), so `stayGrip` is never set. I confirmed with an `eval` that `stayGrip` is undefined while a 3-moon route is pencilled. The drag also inks on release (`main.js` pointerup), so there is no pencilled moment to adjust anyway. Custom stays are reachable only with `[` `]` plus Enter.
2. **"Plumb lines and grab samplers drop" in the time-lapse.** There is one tiny grab, under the wrong hull (`p28`).
3. **The ocean-knowledge consequence of A or C in preview.** The Banks seabed is unchanged.
4. **"Tier 3, Ember open"** (`resolved-17`). The only visible change at Ember is that its subtitle vanishes.
5. **"Locked water drawn without survey."** It looks the same as any unsurveyed water.
6. **"Data view names every domain at its mark."** Five of the six are named; acoustics is missing.
7. **"Meridian's lead-line crosses" and "Abyssal's multibeam fans" in the plan.** Sub-5 px crosses and generic triangle scatter that cannot be read as rival survey grammar at full frame.
8. **"Heat plumes rise through the shelf water."** Faint tan verticals at x 140–360 that do not read as load.
9. **"Every number comes from the sim."** See the typed-in thresholds in §3 and the stale A caption.
10. **The unaffordable state.** Not in any shipped shot.

---

## 5. Strongest reasons it could still fail as a Steam game

1. **It is a beautiful diagram, not a world you are in.** Half the frame is inert rock. There is not one person on screen. The capsule reads as "ocean geology explainer". Nobody wishlists an explainer.
2. **The game's central question is answered by a chart.** A 440×90 px set of thin threads with an inverted axis decides whether you win the bid. Players will misread it, and the Director banned exactly this.
3. **The turn has no climax.** Holding the moon for a second buys six seconds of small motion and a caption. Winning 2.6M looks like a quiet Tuesday.
4. **No visible growth.** The Hall, the fleet in section and the company mark look the same in turn 1, moon 14 and moon 26. A 30-hour management game must *look* bigger as you win.
5. **The section does not scale.** Off-cut hulls disappear. Presets vanish on swung cuts. Labels collide at 5 regions. Cash drops at 1366. Adding the late game's 9 regions, 10 hulls and 4 matters makes it more crowded, not grander.

---

## 6. What is excellent and must not be lost

- **The section with aerial-perspective water.** Sea-glass to grey-blue to lavender, never black, under a warm horizon haze and a moon arc. This is the direction's identity.
- **The shimmer.** Exact posterior candidate seabeds that pinch at each sounding (Corran and Ember). It is the best epistemic image in the project.
- **Orders given on objects.** The bow grip (`p02`), the bays, Tidewright's hull, and holding the moon with a progress ring (`p05`).
- **The runway rope on the moon arc**, which shortens and lengthens with each pencilled order.
- **The real heightfield and the swing.** The Hook rising mid-frame in `swung.png`, and drag-to-aim on the plan.
- **Hull illustration quality.** Petrel's A-frame and davit boat, Abyssal's gondola ship, and turbines going from ghost to solid.
- **B's 79–84% uncertainty ribbon.** It is the right way to show "uncertain".
- **Sim integrity.** Preview-driven outcomes and an untouched sim.

---

## 7. Ranked must-fix list (highest leverage first)

1. **Halve the dead rock.** Reframe the section so that stone *below the deepest seabed* covers ≤25% of `overview.png`; today it is about 47%. Spend the reclaimed space on water, the fleet and the company. Then re-run the capsule test: our orange must be identifiable at 460 px.
2. **Make the race read without decoding, and take it off the "chart strip".** Higher must mean better. Each contender's mark must be ≥3 px and the winner's bob ≥12 px, and terrain must never render under the race (`swung.png`, `p19`). In no-text preview-A, a first-time viewer must be able to say whether we or Abyssal clear the mark at 17.
3. **Stage a payoff.** On a won contract the world must change at scale: the turbines rise on the Banks, the Hall gains a lit bay, light shifts on the scene. No-text `resolved-17` must differ from no-text `resolved` by ≥5% of pixels (both are now 2.4% from the overview). `resolving.png` must have one focal event at the Banks, such as soundings landing and the shimmer collapsing, readable at 460 px. Petrel must not overlap Abyssal's hull, and the grabs must fall from Petrel.
4. **Draw knowledge and rival consequences in preview.**
   - A and C must pencil soundings and grabs, and fill the sediment band on the Vesper seabed.
   - C must change Tidewright's presence on its own hull, so its gain and the 25% are drawn, not only written.
   - C's green arc must end at the Banks, not on Abyssal's bow (preview-C x≈548).
   - B must show Abyssal's reaction somewhere other than in text.
5. **Fix custom stays.** Make the stay grip render: test the pencil's kind, not the race object's. Have drag-release pencil, so the grip can be adjusted before inking. The A caption must read the pencilled stay and the pencilled accuracy (`p21`: sky 86%, caption 84%).
6. **Keep cash and company identity at 1366×768.** `overview-1366.png` and `t07` must show "4.82M lasts to moon 22" and "Lantern Deep · tier 2". Give them top label priority.
7. **Legibility pass.**
   - Sub-text must be ≥4.5:1 on whatever it sits on (now 2.1–3.5:1).
   - The toast must not sit on basalt (`p03`).
   - "prototype · simulated data" must be legible on every cut (`swung.png`).
   - Remove the space before punctuation by restricting tabular numerals to figures.
   - No label may be crossed by a seabed line or arc: overview "2 moons on the seabed", money "people in the hall", `resolved` "Petrel ordered to the Banks" stranded at Shelf North.
8. **Show growth and the frontier.**
   - `late-section.png` must differ from `overview.png` in the company's own objects: more bays, more of our hulls in section, deeper reach.
   - `turn1.png` must show a smaller company.
   - Locked Ember needs a drawn treatment distinct from unknown water, and opening it in `resolved-17` must change the picture.
9. **Fix state bugs and coverage.**
   - Buying the cluster removes the leased bays but leaves "Open the leased bays" floating (`p14`, `p16`).
   - A route pencilled on a swung cut draws a ghost Petrel on top of the Hook mountain (`p20`).
   - Add the unaffordable state to a shipped shot, drawn on the object, not only as hover text (`p29`).
   - The data view must name all six domains; acoustics is missing in `system-data.png`.
10. **Replace typed-in thresholds with sim reads.** Read 80%, 50%, half the trench, tier 3, two moons and the 0.82 fallback from `c.needs`, the region unlock tier, the cluster install time and the preview, at the lines listed in §3.

---

## 8. Verdict: **KEEP ONLY IF**

This is still the only direction that is already an image and owns a silhouette. The shimmer, the swing and orders-on-objects are real, structural ideas. The author fixed what was demanded: the decision is no longer a page, the map is no longer one-dimensional, the race is drawn, and the whale is gone.

But the prototype has not escaped the genre the critique warned about. It is a cross-section explainer with half its frame in inert rock, a line chart for a sky, a payoff that is a caption, and a company that never visibly grows. Keep it only if items **1–4** of §7 land in the next pass, as measured on re-rendered `overview`, `preview-A` (no-text), `resolving`, `resolved-17` (no-text) and the 460 px capsule.

If, after that pass, the no-text `resolved-17` still reads as an ordinary month and the capsule still reads as a geology diagram, kill the look and keep the shimmer and the hand.
