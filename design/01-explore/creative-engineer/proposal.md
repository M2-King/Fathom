# Resolve

**Creative Engineer · direction proposal**

> **Thesis.** FATHOM never shows "the ocean". It shows Lantern Deep's *reconstruction* of the
> ocean, rendered live by the company's own models on its own GPUs. Every pixel is drawn as
> assumed, measured or modelled, so the rendering technique *is* the state of the business.

Key frames (rendered from `keyframe/` with `tools/shot.mjs`):

- `keyframe.png`: turn 14, the Vesper Banks decision, nothing chosen yet.
- `keyframe-2.png`: the player hovers option A. The world, the deliverable, the race and the
  season all re-render to show turn 17 under that choice.
- `keyframe-small.png`: the same frame at 1366×768.

---

## 1. Assumptions challenged

I took the brief's list of inherited assumptions (§4) as a starting point. The deeper
assumptions sit under that list, and some of them are the Director's own.

1. **"The ocean is the subject."** It is not. The subject is what the company *knows* about
   the ocean, and that is the product it sells. A beautiful ocean is mood. A beautiful
   *estimate* of the ocean is gameplay: you can see it improve, you can see it be wrong,
   and you can see a rival's estimate overtake yours. So the world render is the company's
   output, not a backdrop for it.
2. **"Exploration means clearing fog" (§4.10).** Fog is binary and dishonest: no survey
   company is ever blind. Lantern Deep always has a prior (altimetry, old charts, rumours).
   The world here never goes from black to revealed. It goes from **assumed to measured**,
   with a third state in between: **modelled**. The edge of the world is the edge of
   knowledge, where the drawing fades into the paper. It is not a map border.
3. **"An AI model is a progress bar; GPU is a number" (§4.7).** A model is rendered *as its
   own output*: a stochastic render, one dot per sample. Compute sets how many dots there
   are. Data sets how often they are right. This is the real bias-variance trade-off of
   machine learning made visible, and it is exactly the difference between option B (more
   compute, same data) and options A and C (more data).
4. **"The map is the home screen, with panels around it" (§4.1, §4.2).** There are no
   panels for Fleet, Data, Models or GPU. Ships are on the sea. Data is the painted swaths.
   Models are swatches of their own render, beside a loom of 64 compute threads. Contracts
   are frames draped on the seabed. Only one thing gets a column: *this month's decision*.
5. **"Resources live in a top bar" (§4.3).** Money is shown as **time**: a season spine
   along the bottom, with cash as a water level, projections, and a runway mark (the turn
   when the money runs out). Every choice bends that line before you commit.
6. **"Turn-based means fiddle across screens, then End Turn" (§4.4).** A turn is one staged
   decision. Hovering an option *re-renders the whole world at turn 17 under that option*.
   You are not reading a tooltip. You are looking at the future sea, and then you
   **Resolve** it.
7. **"Ocean means dark blue; tech means dark UI with cyan" (§4.6).** The ground is paper.
   Colour is *earned*: only measured seabed gets the celadon glaze, and only the model's
   samples get the sediment pigments. A new game is almost white. A late game is the
   company's accumulated work.
8. **The Director's own word "light".** I read "light" as *low cognitive weight*, not as a
   white theme. Most of the screen is calm pencil underdrawing; detail and colour sit only
   where the company has evidence or where money is at stake. The screen is light because
   most of it says nothing loud.
9. **My own first idea.** The company is called *Lantern Deep*, so the obvious render is a
   dark sea lit by your sonar. I rejected it on sight (`notes.md`, H0): it is the "dark ocean
   with glowing particles" cliché, it is oppressive over a 36-turn season, and it cannot tell
   a guess from a measurement, which is the whole business.

## 2. Design philosophy

**If you could turn the effect off and lose only mood, the effect is not allowed.** Every
rendering technique in the frame carries one game quantity:

| Technique | Carries |
|---|---|
| Isoline underdrawing on paper | the prior: what the company assumes, never verified |
| Celadon-glazed relief, hairline contours, in survey stripes | measured bathymetry: where a hull has passed, and how far it got |
| Sediment pigment, solid | measured seabed class (sand, gravel, rock, mud) |
| Stipple, one dot per model sample | modelled seabed: the dot count is compute, the agreement is data |
| Caustics, only on known seabed shallower than about 40 m | shallow and known: where turbines and pilotage can work |
| Soft visibility falling off from coverage | the edge of knowledge: the world ends where the company's evidence ends |
| Streamlines (a divergence-free stream function) | Tidewatch's current field; stale when its survey stops |
| Coloured hulls, plumb lines, tracks | fleet position, depth, and who is surveying what |
| A water level on a time axis | cash, runway and the money consequences of each option |

The second rule: **name things the way a hydrographer would**. Proper names (places, ships,
models) are set in Newsreader italic, as on an Admiralty chart. Everything else, including
every number, is set in Instrument Sans.

## 3. Spatial organisation

The screen is one composition, not a dashboard grid.

- **The basin (left ~70%)**: an oblique sculpture of the company's reconstruction, seen from
  the north-west at 55° of elevation, with a lens shift so the decision column never
  covers the world. The vertical scale is exaggerated with a power curve (`z ∝ depth^0.62`),
  so the 6,200 m trench and the 40 m banks both read. Ships ride at sea level over a visible
  seabed, connected to it by plumb lines. A top-down chart cannot show that, and it is the
  one idea I kept from the transect hypothesis (H1).
- **Edges**: the world has no frame. The relief dissolves into the paper wherever coverage
  thins, so the composition's silhouette is literally the shape of what Lantern Deep knows.
  *Ember Ridge*, not yet unlocked, appears only as a faint pencil rumour in the south-west.
- **Upper band**: company identity and market share (top left), then the reading key
  (Assumed, Measured, Modelled) and the six data lenses with coverage.
- **Lower left, floating over the unknown south**: the Lab. Three model swatches, each
  rendered in its own output style, plus the compute loom (64 threads: training, serving,
  idle, leased).
- **Right column (420 px)**: *the month's decision* and nothing else. It holds the brief,
  a live render of the deliverable, the race against Abyssal, the three options and Resolve.
- **Bottom**: the season spine, turns 1 to 36, with cash, projections, runway and events.

## 4. Player interaction

- **Hover an option** and the whole frame re-renders for turn 17 under that option: new
  survey stripes are baked into the seabed, ships move, rival hulls move, currents go stale
  or change colour, the deliverable loupe re-renders, the race and cash lines bend, and
  events appear on the spine. Leaving the option restores the present. Nothing is spent.
- **Click** selects an option (working in the key frame). **Resolve turn 14** commits
  (designed: the button is drawn but not yet wired). The turn advances by re-baking the
  world from the new survey state, so the render *is* the save game.
- **Lenses** switch the six data domains (designed; the key frame is locked to the Seabed
  lens, which is the one the Vesper decision is about). Each domain gets its own measured
  and modelled treatment: currents as streamlines, biology and acoustics as stipple fields
  of their own.
- **Direct manipulation (designed, not in the key frame)**: drag a ship's next transect onto
  the sea and the swath it would paint previews in ghost. Drag compute threads on the loom
  between models and watch the stipple density change live. This works because the shader's
  `uSamp` and `uAcc` uniforms *are* the game variables. Click any rival hull to see its public
  track and the estimate it implies.
- **Inspect** (designed): hover a region to get its coverage, the client who wants it, and
  the last-measured turn.

## 5. Artistic identity

A hydrographic survey sheet that came to life: an **engraver's underdrawing** (pencil
isolines on warm paper), overlaid with a **celadon glaze** where the sea has been measured.
The glaze is translucent, slightly specular, tinted by depth and banded by survey line. On
top sits a **pointillist pigment layer** where models guess. Accents are disciplined.
*Vermilion* `#e0472b` is Lantern Deep: its hulls, its projections, its lead-line mark. *Plum*
is Abyssal, *cobalt* is Tidewright, *slate* is Meridian. There are no glows, no glass, no
gradients for their own sake, and no dark mode. The closest references are 19th-century
Admiralty fair sheets, Japanese celadon ware and the stipple maps of Bertin's *Semiology of
Graphics*. None of them comes from games, and that is the point.

## 6. The ten systems

**1. Economic simulation.** Cash is a water level on the season spine: the filled column is
money in the bank, and it fades out before turn 9, where the records end. Revenue and costs
for the last turn sit at the "now" mark. A dashed line shows "if nothing changes" (3.51M at
turn 22). The runway bar along the axis gives the turn when the money would run out if
revenue stopped (8 turns). Hovering an option overlays that option's projection, with its
low-to-high band, in vermilion. Money is read as **time left**, the quantity a founder
actually feels. All figures come from the shared simulator, never hand-typed.

**2. Progression.** Tier 2 of 5 appears under the company name. What a tier *unlocks* is
drawn on the world as knowledge you are not yet allowed to have. Ember Ridge is a faint
pencil rumour ("rumoured vents · opens at tier 3"), and the Corran Trench is only a
working-box swath at 9%. Depth is progression made physical: Skua's tether shows
3,850 m against a 4,000 m rating, with a 22% loss risk. Option A's preview shows "tier 3:
Ember Ridge opens" on the spine. Progression means the drawing spreads.

**3. Exploration.** Not fog. The prior is always drawn, as contours in pencil. Exploring
*resolves* it into glazed, contoured relief, one swath at a time, exactly the shape a
multibeam leaves. The edges of the world are the edges of evidence, so pushing into a new
region literally widens the picture. Seeing a place and knowing it are different states,
and the player can see the difference.

**4. Data acquisition.** Data is painted, not counted. Each survey line is a stripe with its
own subtle tone, so you can see where coverage came from, where lines were skipped and
where a cruise ended (the ragged ends of the Halde and Corran swaths). Coverage percentages
in the labels are read back from the rendered bake and match the simulator within a few
points. The lens row shows six domains (bathymetry, currents, seabed, biology, acoustics,
surface weather); the glider swarm drifting over Shelf North is visibly gathering two of
them.

**5. AI model development.** A model is *its render*. Inside the commission frame, every
unmeasured pixel is one sample from Bedrock's predicted class distribution. Where data is
near, the samples agree. Far from any measurement they disagree, whatever compute you spend.
The Lab shows each model as a swatch of its own output (Bedrock's pigment stipple, Tidewatch's
streamlines, Shoal's scatter), with its version, its status and its accuracy. The deliverable
loupe in the decision column is the model's actual product, the thing the client would
receive today.

**6. GPU resources.** Compute is **sample budget**. The loom weaves 64 threads: 40 training,
20 serving, 4 idle, leased threads marked, and the spot price trend beside it. In the world,
the training units set how many stipple dots the model can afford (`uSamp`). Hovering B shows
32 leased threads lighting up in vermilion and the stipple in the frame and the loupe getting
denser. But the blind spots far from data stay just as wrong. GPU buys certainty about what
you have measured, not knowledge you lack.

**7. Commercial contracts.** A contract is a **commission frame** draped on the seabed: the
client's exact area, with its requirement inside. The wind-siting frame on Vesper Banks
needs a seabed map at 80% by turn 17, and you watch its interior converge. The shipping
advisory is the Halde lane, with a renewal date. The Corran cable bid is a dashed route
across the trench ("needs 50%"). Pilotage income is pinned to the harbour approach on the Shelf. Payment, deadline and
requirement sit on the world, at the place they refer to.

**8. Rival companies.** Rivals are physical and leave evidence. Abyssal's plum hull sits on
the Banks with a dotted AIS track across *your* commission frame. Tidewright's cobalt hulls
work Halde, and Meridian's slate hull heads for Corran. The race chart estimates Abyssal's
accuracy from what can be observed (+128 GPUs, track length) with an uncertainty band,
against your projection for each option. Market share is a thin four-colour rule under the
company name. Rival reactions appear in previews: under A, Abyssal moves into Halde the
moment Petrel leaves.

**9. Fleet operations.** Hulls are drawn at true heading with wakes, shallow-water shadows
on the seabed, and plumb lines to the bottom. Petrel's 8 transects across Halde Strait show
4 done and 4 dashed. Kittiwake is in dock until turn 15. The 12 gliders are small vermilion
darts. Skua's tether drops into the trench with a rated-depth tick. Fleet risk is
geometric: you see how close the AUV is to its limit, and how far a ship is from the next
job.

**10. Turn-based decision-making.** Each turn is one staged decision in a single column, not
a pile of chores. Every option is a full *preview of the world at the decision's horizon*
(turn 17), computed by the same simulator, baked into the same renderer, and cached. The
commit button reads "Resolve turn 14". The verb is the direction's name on purpose: to
resolve is to decide, to bring into focus and to settle uncertainty.

## 7. Vesper Banks staging: A, B, C

The decision column opens with *Vesper Banks* in italic, one line of stakes ("Resolve the
seabed before Abyssal does"), and the facts: 2.60M at 80%, Bedrock at 74%, 38% of the
seabed measured. Below it, the deliverable loupe shows the commission frame up close.

| | World at turn 17 | Deliverable | Race and money (from `fathom-sim.js`) |
|---|---|---|---|
| **A · Send Petrel** | Petrel's hull moves to the Banks, and new seabed lines are baked into the frame (seabed coverage about 69%). Halde transects go ghosted, Tidewatch's streamlines go stale, and an Abyssal hull appears in Halde ("probing Halde while Petrel is away"). | Large solid pigment areas; stipple remains only between lines. | Bedrock 84% at T17, over the line. Spine: "wind siting won +2.60M", "tier 3: Ember Ridge opens", "Abyssal enters Halde", "shipping advisory lost". Cash 5.47M at T22. |
| **B · Lease 32 GPUs** | No new lines. The loom shows 32 leased threads in vermilion. The frame's stipple gets denser, and it settles only near existing lines. | More dots, same blind spots. | Bedrock 79–84%, with a band across the client line: a coin flip. Cost −0.42M, runway 6.5 turns. Cash 3.02M at T22. |
| **C · Trade with Tidewright** | Tidewright's survey lines cross yours inside the frame, at a different angle and tinted cobalt: you can see whose data you are relying on. Halde streamlines turn cobalt; your best market now carries their colour. | Cross-hatched solid areas, two provenances. | Bedrock 83%. Bid +1.95M (25% to Tidewright). Shipping falls to 0.26M per turn. Cash 5.86M at T22. "Tidewright pitches Halde" lands on the spine. |

All six consequences the brief demands are visible without reading a sentence: **cash**
(spine), **timeline** (events), **model accuracy projection** (race chart, loupe),
**ocean knowledge** (painted stripes), **rival reaction** (hulls and tracks move), and
**future turns** (tier unlock, renewal lost or kept).

## 8. Why it is not generic

- The look is not a style choice that could be swapped: remove the stipple and you lose
  model accuracy and the compute/data trade-off; remove the glaze and you lose coverage.
- It avoids every §6 tell: no dark ocean, no glow particles, no sonar rings, no glass cards,
  no KPI tiles, no corner brackets, no cyan.
- The closest *existing* genre is a GIS or bathymetry viewer. The differences are a
  composed camera with a point of view, crafted hulls, a single staged decision, and the fact
  that the image is the company's fallible estimate, not ground truth. The closest *art*
  genre is an architectural relief model. The difference is that this one changes as your
  knowledge changes.
- Stochastic rendering as game state (noise you buy down with compute, bias you can only fix
  with data) is, as far as I know, unused in strategy games.

## 9. How it could fail

1. **The stipple is too subtle for the stakes.** 74% against 81% is a 7-point difference in
   agreement, and the eye reads density more easily than agreement. I mitigated this by
   tying density to compute, so B's change is visible. Production needs an "uncertainty
   lens" that maps disagreement to a single hue, and a hover readout per pixel.
2. **The decision column is dense.** It carries brief, loupe, race, three options and a
   button. At 1366×768 the stage scales to 0.71, so 12 px body text renders at about 8.5 px.
   That is legible in the PNG, but too small for a long session. It needs a real responsive
   layout, not a uniform scale.
3. **CPU bake times.** Building the world takes about 3.2 s and each first-time option bake
   about 1.0–1.4 s on the main thread. Fine for a key frame, not for a game: move them to a
   worker, precompute all options at turn start, and make bakes incremental (only the
   stripes that changed).
4. **It reads as "scientific software".** The paper ground and hairlines are close to a
   professional tool. The defence is the camera, the hulls, the vermilion company colour,
   the italic place names and (not in a still) motion: ships moving, streamlines flowing,
   stripes painting in as a turn resolves. If motion and sound are not invested in, the
   risk is real.
5. **Readability of 3D.** An oblique relief hides some seabed behind ridges. The camera is
   locked to a few authored angles per region, and labels never depend on occluded geometry.

## 10. Frame time

Measured in headless Chromium with **SwiftShader** (a CPU software rasterizer: no GPU at all),
1920×1080 drawing buffer, MSAA on, 512,000-triangle terrain mesh, four 1024×640 RGBA8 textures.
GPU-inclusive timing forces completion with a 1-pixel `readPixels` after each draw.

| What | SwiftShader, measured |
|---|---|
| Terrain frame (median of 30; min, max) | **396 ms** (375, 436) |
| Hover preview with a cached bake, CPU side (texture upload, overlay canvas, labels, SVG charts) | 39 ms median, 29 ms min |
| First-time bake of an option (CPU) | 1.0–1.4 s |
| World build at load (CPU) | 3.2–3.4 s |

**Real GPUs are far faster.** SwiftShader runs the whole pipeline on the CPU. The workload
is one draw call, four texture fetches per pixel and a short shader over about 2 Mpx. On any
discrete GPU from the last eight years, I expect this to cost low single-digit milliseconds,
comfortably inside the 16.7 ms budget for 60 fps. This is an estimate, not a measurement: no
hardware GPU was available. Shadows, ambient occlusion and sky visibility are precomputed on
the CPU. The world is also static between interactions, so it only needs redrawing on hover,
on turn resolution, or for optional animation. The budget to watch is the CPU bake (item 3
above), not the GPU frame.

## 11. Wild alternate: "Ink Tank"

The whole business as one real-time stable-fluids tank (`notes.md`, H2). Cash, data and
compute are dyes; the chain ocean → fleet → data → GPU → models → contracts → cash is a
literal circulation. Ships stir, rival currents push your dye out of a region, and a
contract is a basin your dye must fill to a mark by a deadline. It breaks every panel and
bar assumption at once, and nothing like it exists. I did not choose it because a strategy
player cannot read "seabed 38%" from dye density, and it abandons the ocean as a place to
explore. If the Director wants the boldest possible screen and accepts a much more abstract
game, this is it. Its best idea, money as a flow read as time, already lives in Resolve's
season spine.

---

`keyframe/` runs as static files: `index.html`, ES modules, raw WebGL2 and Canvas 2D, with
local fonts (Instrument Sans and Newsreader, latin `.woff2`). No libraries, no CDN, no
images. All art is authored in code, and all numbers come from the shared
`fathom-sim.js`. The frame carries one small "prototype · simulated data" note.
