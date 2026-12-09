# Creative Engineer: working notes

Lens: *what becomes possible when rendering itself is the art direction?*

The test I hold every hypothesis to: the technique has to **be** the game's information
(knowledge, risk, competition, compute, money), not decorate it. If you could turn the effect
off and lose nothing but mood, it fails.

---

## H0: "Lantern in the dark" (the first idea; rejected on sight)

The company is called Lantern Deep, so the ocean is dark and your knowledge is light: sonar
pings and survey beams illuminate the black water, unknown regions stay unlit.

Why it comes first: the name practically writes it. Why it is rejected: it is exactly the
"dark ocean with glowing particles" and "sonar-ring HUD" look from brief §6. It is oppressive
over a 36-turn session (§1 wants light, breathable, comfortable), and it treats the unknown as
a void. That is not true of the business. Lantern Deep is never blind; it always has a
coarse prior (satellite altimetry, old charts, rival rumours). The interesting part of the
business is the difference between a guess and a measurement, and darkness cannot show that.

## H1: Transect, the basin as one side-on water column

The whole game happens on a single vertical cross-section of the basin, from Shelf North
(shallow) to Corran Trench (deep). Light is simulated with real per-wavelength absorption
(Beer-Lambert): red dies first, then green. Knowledge = water clarity: turbid where unknown,
crystalline where surveyed. Ships ride the surface line, AUVs dive, gliders draw sawtooths.

- Breaks §4.5 (top-down) and §4.6 (the deep colour is physically derived, not a theme).
- Against the brief: the deep end of a physically lit transect *is* dark, which pushes it back
  toward the oppressive palette. Worse, one transect cannot hold five regions that sit side by
  side in plan. The Vesper Banks frame and the Halde Strait shipping lane are horizontal
  geographies. Contracts and rival territory become arbitrary. Beautiful screenshot, weak
  strategy game. Kept as the "wild alternate" in spirit; its best idea (ships at sea level
  floating over a visible depth) survives in H3.

## H2: Ink tank, the business as a fluid simulation

A real-time 2D stable-fluids solver fills the screen. Cash, data and compute are dyes in one
tank; the business chain ocean → fleet → data → GPU → models → contracts → cash is literally
a circulation. Ships stir, rivals are competing currents that push your dye out of a region,
and a contract is a basin your dye must fill to a level by a deadline.

- Breaks §4.1, §4.2, §4.3 and §4.9 at once, and it is unmistakably original.
- Against the brief: legibility. A strategy player needs to read "seabed 38% at Vesper
  Banks" or "runway about 7 turns" in under a second, and dye density cannot carry that.
  It slides toward a screensaver and a tech demo, which my lens is explicitly told to avoid.
  It also abandons the ocean as a place to explore, which is half the contract.
  Rejected as the main direction. Its idea that money is a flow, read as time, survives as
  the season spine.

## H3: Resolve, the world is the company's own reconstruction (chosen)

The screen never shows "the ocean". It shows **Lantern Deep's reconstruction of the
ocean**, rendered by its own models on its own GPUs. Every pixel of the world has one of three
epistemic states, and each has its own rendering treatment:

1. **Prior**: what the company merely assumes (satellite altimetry, old charts). Rendered as
   a smooth, low-frequency plaster relief with no colour and no contours. Correct in its big
   shapes, silent about detail.
2. **Measured**: where a hull has actually passed with a multibeam. Rendered as crisp,
   high-frequency, depth-tinted relief with hairline contours, in **swath stripes**, exactly
   the shape real multibeam surveys leave. Coverage % stops being a number and becomes how
   much of a region is painted.
3. **Predicted**: what a model infers where nobody measured. Rendered by **stochastic
   sampling**: each pixel shows one draw from the model's predicted class distribution.
   A confident model renders solid colour; an uncertain model renders a pointillist shimmer.
   Accuracy is how settled the picture looks.

Then the economic systems fall out of the rendering instead of being bolted on:

- **GPU = sample budget.** Compute is how fast a model's render converges (noise falls).
  **Data = what it converges to.** Without data the render converges to a smooth but wrong
  picture (bias stays). This is the actual variance/bias trade-off of machine learning,
  made visible. It is also the exact difference between option B (more compute, same data)
  and options A/C (more data).
- **Contracts = commissions**: a client frames part of the world and demands it rendered
  at a fidelity by a turn. The frame sits on the seabed, and you watch the inside converge.
- **Rivals**: their ships' public tracks cross your reconstruction in their colour; you
  watch Abyssal paint the Banks you need.
- **Money = time**: cash lives on a season spine as runway, the turn at which the money
  runs out, with every decision bending that line.

Judged against the brief:

- §1 light, breathable, mature: the unknown is pale plaster, not black. The game *begins*
  almost white and becomes richer as the company learns; the late-game screen is the
  company's accumulated work. Comfortable for long sessions because most of the screen is
  calm and only the measured and contested places carry colour.
- §1 not a SaaS or monitoring terminal: the risk is a GIS-viewer look. The mitigation is an
  art-directed sculptural relief (exaggerated, cast shadows, a camera with a point of view),
  crafted vessels, animated life, and decision staging that is a game moment, not a form.
- §4 breaks: **10** (no fog: you *resolve*), **7** (a model is a render that converges, GPU
  is sample budget), **9** (contracts are frames on the world), **3** (no resource bar:
  money is a runway on a time spine), **6** (pale daylight water; colour is earned
  knowledge). Also **5** in part: an oblique sculpture where ships at sea level float above
  a visible seabed, rather than a flat top-down chart.
- §6 tells: avoids the dark/neon palette, glass, cards and KPI tiles, sonar rings and corner
  brackets. The stipple is not decorative grain: every dot is a sample from a model, and it
  goes away when the model is right.
- Performance: one terrain mesh, three RGBA8 textures, one fragment shader, a 2D overlay
  for lines and hulls. Precomputed shadows and AO. That is cheap on any GPU from the last 8
  years; SwiftShader (CPU) measurement goes in the proposal.

## H4: Caustic table (considered, rejected)

UI objects lie on a sunlit shallow seabed, seen through a moving refracting water surface;
caustics animate everything. Pretty for ten seconds; refraction fights legibility of every
number, it only makes sense for shallow water (the trench is the high-value region), and it
is a tech demo by definition. The caustic idea survives as a tiny truthful detail in H3:
caustics appear only on measured seabed shallower than about 40 m, which is information
(shallow + known = where turbines can go).

---

## Decision

H3, named **Resolve**. To *resolve* is to decide (the turn), to bring into focus (the render)
and to settle uncertainty (the business). It is the same verb at three levels, and it gives
the end-of-turn action its name.

Primary assumptions broken: §4.10, §4.7, §4.9. Secondary: §4.3, §4.6, §4.5 (partly).
Kept deliberately: the world is still the centre of the screen (§4.1). I tried hard to
remove it, but in this direction the world is not a map you place units on. It is the
company's product inventory, so keeping it central is the point. I say so honestly in the
proposal rather than claim a break I did not make.

## Build plan (key frame)

- `world.js`: procedural basin (heightfield 1024×640): north shelf + port, Halde Strait
  between mainland and an island, Vesper Banks sand ridges, Corran Trench arc, Ember Ridge
  (locked). Swath coverage generated per region to the scene's coverage targets and
  **measured back** from the texture, so the % shown is the % painted. Prior = heavy blur of
  the true field. Shadows (ray-marched toward the sun) and cavity AO precomputed.
- `render.js`: raw WebGL2. One mesh, three RGBA8 textures, one shader with prior, measured
  and predicted states, contours via derivatives, dither dissolve at the edge of the known
  world, caustics on known shallows.
- `overlay.js`: Canvas2D at sea level: Tidewatch streamlines (integrated from a stream
  function), survey lines, hulls, plumb lines, commission frames draped on terrain.
- `ui.js`: DOM type for the company, models + compute loom, the decision, the season spine.
  All numbers come from the shared sim (`fathom-sim.js`, vendored copy): `game.preview('A')`
  etc. drive the projections, so the consequence preview is computed rather than written by hand.

## Things to watch in the render-look loop

- Does it read as a game or as a GIS viewer? (camera drama, hulls, life)
- Is the stipple fine enough to be beautiful and coarse enough to be read?
- Is the plaster prior distinguishable from land? (land: brighter, flat, crisp coastline)
- Does the right column read as a game moment or a form?
- Is there too much small text? Cut until it breathes.

---

## What changed during the build (render, look, improve)

- The prior started as smooth plaster relief with no lines. On pixels it read as a washed-out
  void, so it became an **isoline underdrawing** (pencil contours at 100/300/600 m with
  1,000 m majors, faded where they crowd). It still carries no detail and no colour.
- North-west light and `z ∝ depth^0.62` were needed before the Corran Trench read at all.
- Vesper Banks began as a blob; it is now linear sand banks with survey stripes along their axis.
- The modelled layer began as a blotchy "satellite photo"; it is now light sediment pigments,
  2 px sample cells, and sparse dots on unmeasured ground. Confidence follows *nearness to
  data*. Late in the build, dot **density** was tied to training compute (`uSamp`) so that
  option B, which adds compute but no data, has a visible effect: more dots, same blind spots.
- Added a live deliverable loupe (a second renderer on the commission frame) so the product
  the client receives is on screen at the moment of decision.
- Cash moved from a thin line to a water level on the season spine.
