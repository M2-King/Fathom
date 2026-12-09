# Critique: Creative Engineer

**My lens.** I opened every key frame PNG and judged the pixels before reading source. I ask four questions of each direction:

1. Is the image a function of game state, so it can be generated again every turn for 30 hours? Or is it a composed poster that only works for turn 14?
2. Does each visual technique carry a game quantity, or only mood?
3. What does it cost to build and run with static web tech?
4. What moves? A Steam player first meets the game in a trailer, not a still.

One fact frames everything below. Three of the four key frames are composed by hand:

- *Soundings* is one 1920×1080 SVG. Its hills, shelf, sediment gaps, Hall bays, ships and labels sit at typed pixel coordinates.
- *Dead Reckoning* has a typed array for every projected curve of every option (`data.js`).
- *Slack Water* types its forecast series.

Only *Resolve* takes its numbers and its world from a simulator (`fathom-sim.js`) through a renderer. That is acceptable for exploration. It does mean none of the other three has yet shown that its picture survives a state nobody drew. I weigh that below, without pretending my own picture is good because of it.

---

## Soundings (Art Director)

**Strongest idea.** *The unknown is drawn as a shimmer of candidate seabeds.* Each unknown profile is a bundle of possible profiles. It pinches to one line at every plumb line and swells between them, wider with depth; both walls of Corran Trench show it in `keyframe.png`. This is the right encoding:

- It shows uncertainty as geometric spread, which the eye reads at once. Fog is binary, and my own stipple is a texture you have to study.
- It is technically honest: a set of posterior draws conditioned on the soundings, which is what a bathymetry model actually produces.
- It is cheap to generate.

Second, the frame passes the screenshot test. A sky with a moon arc, a high waterline, a descending seabed, a harp of plumb lines, a lilac trench, profile ships with A-frames and four ghost turbines make it read as a world before a word is read. The option frames also change the world *loudly*:

- Under A, the turbines turn solid and a ghost Petrel sits on the Banks.
- Under B, a fan of orange inference rays leaves the Hall and the cash numeral turns red.
- Under C, an exchange arc appears and green sample pins land in the sediment gaps.

Each option is a different picture. No other frame does that as well, mine included.

**Weakest point (my discipline).** It is an illustration with data in it, not a renderer of game state. The panorama is composed once for five regions, and turn 15 needs a new composition. Where state is dense, the cost is already visible in the pixels:

- **The sky band is full.** About 120 px of sky carries our ships, rival hulls, turbines, rival towers, the shipping lane, the moon arc and its pennants, and the share labels. In `keyframe-2-c.png` the exchange-arc caption runs into Petrel's label ("to them" touches "Petrel"), both exchange arcs cut through the fourth turbine, and "Tidewright 9% → 13%" sits on the arc's dots.
- **The data glyphs are too small to say what the proposal says they say.** The model *fit glyph* is an orange squiggle about 40 px wide next to a grey one. At 1080p I could not read "the gap is the error" from it.
- **The Lantern Hall is the wrong value.** Four near-black capsules with dots are the darkest mass on screen after the 4.82M numeral, and they read as fuel tanks. Under B the leased gallery adds a black slab beneath them.
- **The bedrock under the Banks is a page.** Ledger plus decision make roughly 25 lines of body text set into the ground.
- **The section can only show one component of a current.** Halde's tidal flow runs *across* the cut, so Tidewatch, the one model that serves paying clients, is reduced to decorative streaks.

**Assumption I would challenge hardest: that one transect can be the board.** It welds four axes into one: left to right is geography, depth, value *and* progression. Every deeper region must also be farther from home, worth more and unlock later. That:

- removes a whole class of spatial strategy: a rich shallow bank far from port, a deep canyon next to home, two regions equally one sail from Halde;
- forces the economic simulation to fit the drawing;
- turns fleet orders into a one-dimensional slider ("drag a bow to a region").

The fix is to *cut* the section, not draw it. Generate it from a 2D basin heightfield along whatever path is in focus: Petrel's route, the cable route, the transect of the open matter. The look survives, the world stops being a corridor, and 15 regions do not turn into a long scroll.

**Call: KEEP, only with these changes.**

1. The section is generated from a 2D world and the simulation along a focus path, not composed.
2. The shimmer is a real set of posterior draws from the simulation, its width the model's uncertainty, so that the collapse in the month's time-lapse is earned and not animated.
3. The Hall loses the black capsules and moves into the ground's value range: warm lamps in pale mineral.
4. The decision stops being body text in the bedrock. It becomes three lines plus marks in the world, and the ledger becomes the numeral plus the runway.
5. Labels get a level-of-detail system and a 13 px floor.
6. Currents get a second cut across the strait, or a plan inset, when Tidewatch is in focus.

---

## Slack Water (Experience Designer)

**Strongest idea.** *The turn as an economy of attention.* You get three signatures a month and everything else runs on standing orders, so progression becomes delegation (more signatures, new kinds of standing order). It is the only proposal that answers how ten systems stay playable for 30 hours: you do not touch them all, you choose what to neglect.

Close second: *a grammar of certainty set in type.* Forecasts are italic and facts are roman, and in the Ebb a forecast that came true straightens from italic to roman. It is cheap, it works for every number in the game, and it needs no new art.

**Weakest point (my discipline).** The picture is the thinnest render of the four.

- **The sea has no material.** It is a pale wash with sparse contour lines, and a large empty field of water lies between Halde and the Banks. Apart from Kittiwake in the foreground, ships are 50 to 75 px icons. The only texture that carries data is the Vesper Voronoi mosaic, roughly 450×120 px.
- **The top 330 px is a chart in every pixel sense.** It has an x-axis of turn numerals 11 to 24, an area series for cash and vertical gauge staffs with markers. It is the most "financial chart" element in any of the four frames, sitting on top of a scene.
- **Three projections share one frame for no reason.** The compute hall is an axonometric box, the sea is in perspective and the ships are in profile.
- **The furniture is app UI.** The compute hall is 48 coloured squares on a white box, which reads as a spreadsheet, not a building. "Sign A" is a black app button.
- **Perspective works against exploration.** The far sea, where exploration happens (Corran, Ember), is the smallest part of the picture. The proposal admits it.

**Assumption I would challenge hardest: that the Flood is the payoff.** A 15-second playback only rewards the player if the world has a material that changes as the company learns. In this vista only the one mosaic does: ships slide over a pale wash and staffs tick. Thirty-six of those a season is about nine minutes of watching icons move. A payoff needs world material: plumb lines dropping and a shimmer collapsing (Soundings), or swaths baking into glaze (Resolve). Without it players skip the Flood, and the direction loses its emotional peak.

**Call: KEEP, only as the turn structure on another world.** The winning world should take its three beats (Ebb, Slack, Flood), scarce signatures, standing orders and italic-to-roman grammar. Its vista and its chart-sky should not go forward.

---

## Dead Reckoning (Interaction Designer)

**Strongest idea.** *Every consequence is written where it lands on one time axis, and fleet orders are Marey lines.* Petrel's orange square pulse is the clearest depiction of option A in any frame, mine included. It lifts out of Halde Strait, spends two turns on the Banks and drops back, with "strait survey waits two turns, done on 20, not 18" beneath it.

Close seconds:

- **Run to the next fix.** Time runs on its own until the plan meets reality. That solves the pacing of a 36-turn season better than a mandatory End Turn or a watched Flood.
- **The hold scales with the stakes.**

**Weakest point (my discipline).** It is a chart, and the pixels confirm it:

- a numeric ruler, gridlines and line series;
- an "80%" y-label on the right edge;
- a black pill button with an infinity-like glyph;
- bulleted pros and cons in a 450 px left column.

By my rule, the painted strata are decoration. They are horizontal sea-glass bands with hatching that carry a region name and one known-line. The bottom ~180 px (Corran, Ember) turns to near-black slate, the largest dark area in any of the four frames.

Engineering is the bigger problem. The whole screen is forecasts, yet every curve in the key frame is a typed array. To ship it, you need a simulator that:

- returns a distribution for every lane under any plan;
- is fast enough to re-forecast on every pointer move while the player drags Petrel's return date.

That is the most expensive simulation requirement of the four, and it is the one thing not demonstrated. If the forecasts are accurate, the game is solved on the sheet; if they are not, the sheet lies. The proposal says this itself. It is structural, not something tuning will fix.

**Assumption I would challenge hardest: that knowledge can be a scalar.** Each region's knowledge is one known-line, a percentage over time. But coverage is spatial. Whether Vesper's 38% lies under the four turbine sites or off in a corner decides whether Bedrock clears 80% where the client needs it. A forecast-first home screen cannot show *where* the company knows, which is the asset it sells and the exploration pillar of the genre. The "dive" view that would carry it is described but not drawn.

**Call: KILL as a direction; harvest three parts.** The winning direction's time band should take:

- the Marey fleet line;
- the contract post with a bar that model threads must clear, with the rival's thread at the same post;
- run-to-the-next-fix.

A home screen that a stranger reads as a Gantt chart does not meet the Steam bar. The proposal names that as its biggest risk, and the frame shows the risk is real.

---

## Resolve (mine)

### What the others revealed

1. **Next to Soundings, my world is the least inviting picture on the table.**
   - The celadon swaths read as crumpled foil or ice.
   - The survey stripes running down the slopes read as cyan drips hanging under the shelf.
   - The Corran swath is a crinkled ribbon.
   - The grey paper with pencil isolines reads as unfinished, and the whole value range is dusty grey, not light.
   - My hulls are vermilion lozenges with a white square: map pins. Soundings and Slack Water draw actual ships with wheelhouses and A-frames, and the difference in "is this a game" is immediate.

   I named "reads as scientific software" as a risk. The frame did not beat it: of the four, it is the closest to a GIS viewer.
2. **My thesis fails its own test at the decision.** "The render is the state" should mean hovering an option visibly changes the world. Side by side, A changes the commission frame (more solid pigment, less stipple), moves Petrel and adds an Abyssal hull in Halde: a few hundred pixels out of two million, hard to see without a diff. The race chart and the cash spine carry the decision, which makes them two Dead Reckoning charts in my sidebar. Soundings makes each option a different picture; I made each option a different texture.
3. **The stipple is the wrong primary encoding.** How far the dots agree is a statistic, and the eye does not read statistics. Soundings' envelope width is a geometry the eye reads instantly. It is the same idea (posterior samples) drawn better.
4. **The furniture around my world is the most conventional on the table:**
   - a 420 px sidebar with a title, a picture, a line chart, three lettered options and a black pill button;
   - a legend toolbar, and lens "tabs" with percentages;
   - three model swatches that are icon, name and stat: a card grid without the boxes;
   - "Compute" as a segmented bar that, in pixels, is a progress bar.

   I claimed to break assumption 7, and the frame shows it intact.
5. **The oblique relief loses the dimension the game is named after.** The power-curve exaggeration flattens the 6,200 m trench into a trough. Soundings' section makes depth the hero. Its "depth is distance, not darkness" palette is light without being empty, which my paper ground is not.
6. **Generated is not the same as consistent.** My lens row says "Seabed 36%" and my decision copy says "38% of the seabed", because coverage is read back from the bake. Two numbers for one fact on one screen is a bug, not a texture.

### What I concede

Resolve should not go forward as the art direction. Of the three world directions its look is the weakest, and its decision UI is the most generic of the four.

### What I still defend, and why

1. **The image must be a function of the simulation.** In Resolve every survey stripe, contour, coverage figure and dot is generated from simulation state, and a preview is the simulation run forward and re-baked. A 30-hour game with tier unlocks, new regions and 36 states a season cannot be hand-composed. Whatever wins needs this pipeline underneath:
   - Soundings' section cut from a 2D heightfield;
   - its plumb lines placed from survey records;
   - its shimmer drawn from model variance.

   That is an engineering position, not a style, and it is the part of Resolve that should survive.
2. **Assumed, measured and modelled as three render states, one technique each across all six domains.** Slack Water (measured, modelled, inferred-hatched) and Soundings (crisp line, shimmer, hatched guesses) reached the same grammar independently. That is evidence it is right, not that it is mine. I defend making it a rule.
3. **Compute buys samples; data buys truth.** Option B is the cleverest trap in the brief. It becomes legible through one rule: more GPU tightens the estimate where data exists and changes nothing where it does not. Soundings draws this ("same 38% of seabed, guessed harder", with inference rays from the Hall). Keep that drawing and my rule behind it.
4. **Provenance colour.** Data carries its owner's colour: under C, Tidewright's cobalt lines sit inside your frame and Halde's currents turn their colour. Soundings does the same in green. Keep it.
5. **The contract as a footprint.** A commission frame draped on the seabed shows *where* the requirement has to be met, which a scalar cannot. Combine it with Soundings' ghosts: the ghost turbines' monopiles stand on the exact cells that must be classified, and the bundle under each one has to pinch.

---

## The eight review questions, for Soundings (strongest overall)

1. **Steam screenshot:** Yes. It is the only frame whose silhouette (high waterline, descending seabed, plumb-line harp, lilac trench, profile ships, ghost turbines) sells a world before any text is read, though at capsule size it can pass for an infographic poster.
2. **Game, not software:** Mostly. Ships, turbines, the moon and the hold-the-moon commit make it a place you act in; the ~25 lines of ledger and decision text in the bedrock still read as a web page.
3. **Ownership and strategy:** Yes. Orange only ever means ours, the Hall sits under our shore, rivals' towers stand on the far shore, and each option redraws the world differently, though the trade-offs are still read mainly in the text column.
4. **Fresh, light, mature, inviting:** Yes. Sea-glass to lilac under a warm horizon is the freshest palette on the table without being white; the black Hall capsules are the one heavy, off-key note.
5. **Identity without the logo:** Yes. A crop of plumb lines over a shimmering profile is identifiable on its own.
6. **Depth without overwhelm:** Unproven, and its weakest answer. One composed transect, five regions, a text column and 120 px of sky will not hold ten systems at tier 4 unless the section is generated, labels get level of detail and lateral geography gets a second cut.
7. **Long sessions:** Yes for the palette (mid-light values, no glare, no dark field); no for the type, where 11 to 12.5 px grey labels on mid-tone water fall near 10 px at 1366×768 and need a floor and a contrast pass.
8. **Structural or decorative:** Structural. Plumb lines are data, shimmer width is uncertainty, ghost-to-solid is contract state, plume is compute load and runway is a length on the moon arc; only the whale, the far-wall haze and the bedrock strata are mood, and they are cheap.

---

## One idea from another direction that is better than anything in mine

**The shimmer of candidate seabeds (Soundings).** It is what my stipple was trying to be. Both encode the company's uncertainty as possible worlds. The shimmer draws them as a bundle of lines whose width is the doubt, and the dots make you count. It also gives every system a single visible verb:

- a survey *pins* the bundle;
- compute *tightens* it only near pins (option B);
- a trade pins it in someone else's colour (option C);
- the month's time-lapse is the bundle *collapsing*.

That collapse is the payoff the Flood is missing in Slack Water.

It is cheap and fully state-driven:

- per region, 16 to 32 seabed draws conditioned on the soundings, drawn as hairlines;
- envelope width taken from the model's uncertainty;
- a new sounding re-conditions the draws and the bundle visibly pinches;
- "breathing" is just cycling through the draws.

It belongs in the winning world whatever the projection, and in my renderer it would replace the stipple.

**Shortlist recommendation.** Take Soundings as the world and the identity. Give it Slack Water's turn economy and Dead Reckoning's Marey lines, contract posts and run-to-the-next-fix in its moon-arc band. Put Resolve's state-driven renderer underneath, so the section is cut from a real basin and every line on screen comes from the simulation.
