# Critique: Art Director

Author of "Soundings". I read every proposal, opened every keyframe PNG at 1920×1080 and 1366×768, cropped the key areas at full resolution, and put the four main frames side by side at 460 px wide (roughly a Steam capsule) to see what survives at a glance. Everything below is about pixels unless I say otherwise.

| Direction | Call | In one line |
|---|---|---|
| Slack Water (experience-designer) | **Keep, only with changes** | The right game, painted as a chart. Its top third has to become a sky. |
| Dead Reckoning (interaction-designer) | **Kill as a direction, harvest three parts** | The best order gesture in the room, on a screen that is a forecasting app. |
| Resolve (creative-engineer) | **Keep, only as the world's material system** | The best answer to "what does knowledge look like", wrapped in GIS-viewer chrome. |
| Soundings (mine) | **Demote: art direction and depth view, not the home screen** | The best atmosphere and depth, with a page of text set under the picture. |

---

## Slack Water (Experience Designer)

**Strongest idea.** The gauge staff. At turn 17 a single vertical staff carries the client's bar, our vermilion marker ("84") and Abyssal's estimated band ("≈ 82, up 6 since their 128 GPUs") on the same staff. Under B it turns into a span, "79–82, a coin toss", straddling the bar. The requirement, the deadline, our projection and the rival race all fit in one glyph that reads in a second. No other frame shows the race this clearly, mine included. A close second is the foreground: the compute hall, the pier, *Kittiwake* under its gantry and the harbour light put you on ground you own. That is what makes this the only frame of the four that feels like *your company* and not like a view of the ocean.

**Weakest point (art direction).** The "sky" is a chart. The top ~330 px has a baseline rule, tick labels 11 to 24, a translucent area fill for cash, a dotted dry line, and annotations hung off the series. Where that band meets the sea there is a hard horizontal seam, and the "horizon mountains" are 20 px bumps under the axis. The proposal says the forecast *is* the sky; the pixels show an editorial chart strip stapled above a map. Below the seam, most of the sea is a flat pale wash with a single coastline hairline. The only rich piece of art in the frame is the Vesper Banks mosaic, about 450×150 px. Two objects drag it further toward infographic:
- The compute hall is an isometric white box with a 4×16 waffle chart of red and blue squares on its face.
- The black "Sign A" slab is the heaviest and most app-like element on screen, and it pulls the eye harder than the decision does.

**Assumption I would challenge hardest.** That a time axis becomes a sky by sitting above the horizon. A sky is light, weather and distance; an axis is ticks and a baseline. If the forecast is going to live in the sky, it has to be drawn in the sky's materials. The staffs should stand on the far sea as physical tide boards. Cash should be a real body of water against the harbour wall. Turns should read as light and weather moving overhead, not as numbered ticks. As drawn, players will do exactly what the author fears: parse it as "a graph" and skim it.

**Call: keep, only with these changes.**
1. Repaint the Tideline as a sky: no axis rule or tick row. Staffs are objects standing on the horizon. The cash tide is water, and "now" is a quality of light rather than a red rule.
2. Give the whole sea a knowledge material (borrow Resolve's assumed, measured and modelled states) so knowledge is visible everywhere, not only on the Banks.
3. Replace the waffle box with a built hall whose load you can read architecturally (bays, lamps, heat).
4. Kill the black Sign slab. Sign with the pennant itself.
5. Add a push-in section view. Corran, the game's deep frontier, is currently a 60 px smudge on the horizon, so the perspective starves depth.

---

## Dead Reckoning (Interaction Designer)

**Strongest idea.** *Petrel*'s route as a Marey line you can bend. An orange S-curve lifts out of the Halde stratum into Vesper for two turns and drops back, with a "drag to stay longer" handle on the return. A few things ride on that same line:
- the knock-on: "strait survey waits two turns, done on 20, not 18";
- Abyssal's dashed line peeling off to the Corran cable route.

The order, its duration, its cost to another contract and the rival's response are one object you grab. On top of that, hold-to-ink sends a warm front across the sheet ("inking to turn 15.4"), and the hold's length scales with the stakes. Together that is the best commit gesture any of us designed.

**Weakest point (art direction).** The author's own fear is true. Remove the strata and this is a multi-series line chart:
- a turn ruler with a dark pill marker on "14";
- vertical gridlines;
- right-aligned series labels ("Tidewatch 81%", "Bedrock 71%", "Shoal 64%", "Compute 64").

The left quarter is a product sidebar: a 40 px bold headline, bullet lists with coloured dashes, a black pill CTA ("Hold to send Petrel"), and a "This turn" list with grey "open" status text. That is the layout of a project-management app. The ocean is five horizontal colour bands with ruled hatching and no coast, no seabed shape and no place you could grow attached to. On the 460 px comparison sheet it is the only frame that reads as software before it reads as a game. It fails the brief's "not a SaaS app, not an infographic" test on sight.

**Assumption I would challenge hardest.** That the home screen should be the future. The decision lands three turns away, yes. But the player spends 30 hours on this screen, and half the game's fantasy, exploring unknown water, exists here only as a stack of labelled bands. Players get attached to the place and the fleet, not to a plot. The forecast should be a lens you pull over the world, not the world.

**Call: kill as a direction.** Harvest three parts for whichever direction goes forward:
- the draggable Marey fleet line, used inside previews as the order gesture;
- the contract post with a crossbar at the requirement, with our thread and the rival's racing to it;
- hold-to-ink scaled by stakes, plus "run to the next fix".

---

## Resolve (Creative Engineer)

**Strongest idea.** Three epistemic materials, each with its own rendering:
- *Assumed*: pencil isolines on paper.
- *Measured*: a celadon glaze laid in multibeam survey stripes.
- *Modelled*: a stochastic stipple. Dot density is compute and dot agreement is data.

Under this grammar, option B is "more dots, same blind spots". That is the only honest, visible answer in the room to "GPU is not a number, a model is not a progress bar", and it explains the game's central trade-off (compute against data) without a sentence. The deliverable loupe, "what the client would receive today", is the second-best idea: the product shown as a product.

**Weakest point (art direction).** Everything around the world is software chrome:
- a legend strip (Assumed · Measured · Modelled);
- a row of lens tabs with percentages;
- a 420 px right sidebar with a headline, paragraph, thumbnail, line chart, three option rows with circled letters and a black "Resolve turn 14 →" pill;
- a "Lab" row of three circular swatches with stats;
- a segmented compute bar (a progress bar, the thing §4.7 asks us to break);
- a season spine that is a line chart on a 1–36 axis.

That is a GIS application with a details panel. The world render also has a reading bug. The measured glaze is drawn as raised turquoise slabs with hard vertical walls: Shelf North reads as a table-top plateau, and Halde's stripes read as extruded bars. So "measured" looks like "higher ground". The hulls are top-down lozenges with a white square, which read as map pins rather than vessels. Hovering A barely changes the world at 1920: two pins move and a label changes from 38% to 69%, while the new lines in the commission frame are hard to tell from the old ones. The consequence is actually read in the sidebar chart. About 40% of the frame is grey hairline isolines. In hour one, when almost nothing is measured, the Steam screenshot would be a grey contour drawing. Finally, a warm paper ground with Newsreader italic names and vermilion accents sits a hair from §6 "cream paper with a serif and rust accents". I share half of that charge: Soundings uses the same italic.

**Assumption I would challenge hardest.** That "the rendering technique is the state of the business" means the player reads the business off the render. Stipple agreement cannot carry 74% against 81%, and the author concedes it needs a hue lens and a per-pixel readout. The materials should *mark* the epistemic state everywhere. The stakes (the bar, the rival, the deadline) still need explicit, physical glyphs in the world.

**Call: keep, only as the world's material system, not as a screen.**
- Drop the legend, lens tabs, sidebar, Lab row and segmented bar.
- Sink the glaze *into* the seabed as a tint and a contour change, never an extrusion.
- Redraw the hulls as crafted silhouettes.
- Add an uncertainty hue lens.
- Require every preview to visibly change the world: new stripes painting in, stipple thinning, a rival hull arriving.

---

## Soundings (mine)

**What the others revealed.**
- The Interaction Designer's rejected hypothesis "The Diorama" and the Creative Engineer's rejected "Transect" are independent critiques of exactly my direction:
  - a section shows the present, the worst place to preview a consequence three turns away;
  - numbers end up floating over art;
  - one transect cannot hold regions that sit side by side in plan.

  The pixels bear out the last one. Vesper Banks and Halde Strait are neighbours on my line only because I put them there. The shipping lane, the cable route and Abyssal's position have no lateral meaning.
- Slack Water's gauge staff exposes my biggest content gap: **my frame never shows the race.** The decision is "before Abyssal does". I draw Abyssal's hull over the Banks, but nowhere do I show Abyssal's projected accuracy against the bar.
- Dead Reckoning shows how thin my time instrument is. The moon arc is a beautiful object, but "Bedrock 84%" is an 11 px label pinned to a dot. The knock-on to the turn-18 renewal is a word turning red, not geometry.
- Resolve's three materials beat my shimmer. At full resolution my "possible seabeds" are a tangle of grey hairlines on the trench walls, and they read as a pencil sketch, not as doubt. My option B ("same 38%, guessed harder", hatched gaps) is a weaker version of their stipple.

**What I concede.**
- The bottom-left ~45% of the frame is a dead pale-grey field. The "bedrock" is not stone; it is a contour-tinted background. The ledger (the largest numeral in the game, "4.82M") and the decision column are typographic blocks set on it. That is a page under a picture, the failure I predicted in my own §9.3, and it is already true at *one* decision.
- The Lantern Hall's four dark vaults with orange dots are the heaviest object on screen. In miniature they are the dark-navy-with-amber tell.
- The whale and the lilac "far wall" blob in the trench are decorative. They would not survive my own "remove it and lose only mood" test.
- At 460 px the frame reads as an "ocean zones" textbook plate with text beside it.
- Newsreader italic for water names now appears in two directions. It is the obvious cartographic move, not identity.
- It should not be the home screen.

**What I still defend, and why.**
- **Depth as a direction.** In my frame the trench falls out of the bottom of the image, AUV-3 hangs below an orange "fleet rated depth" line, and progression literally descends. None of the others makes depth felt: Slack Water's Corran is a smudge on the horizon, Dead Reckoning's depth is band order, and Resolve's exaggerated relief comes closest but sits at a distance. *Fathom* is a unit of depth and depth is the progression axis. The section should be the push-in view of any region in whichever direction goes forward, which also answers Slack Water's own "perspective starves exploration" risk.
- **Plumb lines as knowledge.** The white comb over Shelf North against three lonely lines over Corran is the most immediately legible coverage reading in any frame. It is also the only strong vertical system against a world of horizontals, which gives the composition its rhythm.
- **Contracts as the client's ghost infrastructure, solidifying.** Under A and C the four turbines go from dashed to solid, standing tall in the sky over the Banks. Slack Water converged on the same idea independently, but its turbines are 30 px pins in a mosaic. Scale is what turns a requirement into a promise.
- **The value structure and palette.** Lightest sky, light ground, mid-tone water, with one enamel orange for owned hardware under 5% of the pixels. It is the only frame of the four with air, light and distance, and that is what sells a Steam screenshot. This is art direction, and it transfers to any layout.

---

## The eight questions, for the strongest direction overall: Slack Water

It is not the best image (mine and Resolve's are stronger pictures). It is the best *game*, and its faults are art faults that can be painted out, while the others' faults are structural.

1. **Would someone want to play this from one Steam screenshot?** Partly: harbour, hulls and turbines say "strategy game", but the top third is a line chart and the sea is an empty wash, so it reads tidy, not irresistible, until the sky is painted.
2. **Does it feel like a real game rather than software?** Yes, the most of the four: a home yard, drawn units, an agenda, three order pennants and a held release are game verbs (the black Sign slab is the exception).
3. **Does it communicate company ownership and strategic decision-making?** Yes, best of the four: you stand on your own yard, and the turn-17 staff shows our 84 against Abyssal's ≈ 82 at the client's bar.
4. **Is it fresh, light, mature and visually inviting?** Light and mature, yes. Fresh and inviting only half: pale wash plus hairline chart sits close to an editorial explainer.
5. **Does it have a recognisable identity without the logo?** Not yet: the vermilion now-line and staffs are distinctive in function, not in silhouette; a painted tide-sky and the harbour light could become it.
6. **Can it support all 10 systems over 30+ hours without overwhelming?** Best answer of the four: scarce signatures plus standing orders scale by delegation rather than by more panels, though label level-of-detail is still undesigned.
7. **Does it stay attractive and comfortable over long sessions?** Yes in palette and stillness (about 90% neutrals, 2% signal, a near-still Slack), but 13 px grey labels on pale water fail contrast and must grow.
8. **Is the creativity structural or decorative?** Structural: the tide is the turn structure, the sky is the forecast, and the roman/italic and solid/held/hatched certainty grammar is used everywhere.

---

## One idea from another direction that is better than anything in mine

**Resolve's three epistemic materials, with stipple density as compute and stipple agreement as data.** My "shimmer of possible seabeds" tried to say the same thing and draws as a scribble. Resolve's grammar distinguishes *assumed*, *measured* and *modelled* as three different materials. It makes the compute-against-data trade-off visible, so B is literally more dots with the same blind spots. It turns the company's product into something you can see in the world. I would replace my shimmer and my hatched guesses with it outright.

## What I would carry forward

Slack Water's structure:
- the vista from your own harbour;
- the Ebb, Slack and Flood tide;
- scarce signatures over standing orders;
- gauge staffs that carry the rival race.

It should be painted with Soundings' air, light, value structure and enamel hardware, and the sea should carry Resolve's three materials. Pushing into any region drops into a Soundings section where depth, plumb lines and the rated-depth frontier live. Inside a preview, Dead Reckoning's draggable Marey line is how an order is bent and inked.
