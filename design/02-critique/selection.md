# Creative Director's selection, after phase 2

Inputs:
- My own read of the four key frames, written before any critique (`director-first-read.md`).
- The Independent Critic's report (`critic.md`), including the no-text renders in `renders/`.
- Each author's cross-critique (`art-director.md`, `experience-designer.md`, `interaction-designer.md`, `creative-engineer.md`).
- The renders themselves, which I opened at 1920×1080 and 1366×768.

## 1. What the critique established

1. **The set does not contain three different directions.** The Critic answered `three_distinct_exist: false`, and I agree.
   - By philosophy there are two: *the world drawn in the company's confidence* (Soundings, Resolve) and *time as the board* (Dead Reckoning). Slack Water is already the merge of those two.
   - By identity there is one. All four use the same off-white ground, sea-glass water, a single vermilion or orange "us", the same italic serif for names, hairline annotation, an A/B/C column and a near-black pill button.
   - My brief caused part of this. §6 banned so much that the tasteful explainer look was the only safe space left. That look is now the generic one, and FATHOM must not use it by default.
2. **Every frame fails the no-text test** (`renders/notext-contact-sheet.png`). Remove the captions and the Vesper decision disappears from all four. Only Soundings is still a picture.
3. **No frame shows the payoff.** Nobody has drawn the moment a month resolves.
4. **The team agrees on the strongest material.**
   - Soundings is ranked first by the Critic and by every author except its own. Its own author picked Slack Water as the best game.
   - Epistemic rendering is the most promising core idea in the set. The world is drawn in the company's own confidence: measured is crisp, modelled is a visible guess, and assumed is a prior, never fog. Compute buys samples; data buys truth.
   - Two authors independently named Soundings' shimmer of candidate seabeds as better than their own encoding.
5. **The missing direction was proposed twice and rejected only for cost.** It is the tactile, object-led, physically lit one: Soundings' H1 "Model Room" and Dead Reckoning's "Plaster Basin".

## 2. The decision

I am not merging the four into one. I am also not prototyping four variations of one look.

The gameplay truth stays constant across all three directions: what the company has measured, what it has only modelled and what it merely assumes. Each direction expresses that truth in a **different material, a different space, a different hand and a different light**. The three prototypes then compete on the question that matters: which world makes the company's position readable, and makes you want to play?

| | I. Soundings | II. The Model Room | III. Clear Water |
|---|---|---|---|
| Philosophy | Progress is descent; knowledge is measurement drawn in the water | Lantern Deep's product is its model of the sea, so the game is played on that model, a physical object the company makes | The sea is real and luminous; to know it is to see through it |
| Space | A living cross-section, cut from a real 2D basin, with an answer for lateral geography | A large relief of the basin in the company's model hall, seen from a standing viewpoint | An eye-level vista from the home harbour to the horizon: near is owned and clear, far is unknown, the sky is the future |
| How knowledge looks | Plumb lines are soundings; the shimmer of candidate seabeds pinches at each one | Measured relief is cut and finished; modelled relief is roughed out at the resolution compute buys; assumed relief is raw stock | Surveyed water turns glass-clear to the seabed; modelled water shows a wavering, soft guess; unknown water is opaque, saturated blue |
| The hand | Act on objects in the section: drag Petrel's bow, open a Hall bay, hail Tidewright's hull | Pick up, place and turn tokens on the relief; proposals are laid on the table; consequences are projected as light | Draw courses on the water; the turn breathes as ebb, slack and a held flood |
| Light and time | Daylight aerial perspective; the moon arc | The sun crosses the hall through the season; light is time | Real sun, cloud shadows and tide; the month plays as a time-lapse at sea |
| "Ours" colour | Signal orange (kept) | Cobalt enamel and projected cobalt light | AUV yellow |
| Type territory | Schibsted Grotesk + Newsreader italic (kept) | A precise grotesque or technical sans, none of the families already used | A warm humanist sans, none of the families already used |
| Lead | Art Director | Creative Engineer | Game Experience Designer |

### Why these three
- **Soundings** is the strongest image and identity the team has made, and the team's own consensus. Its faults have been named precisely: a one-dimensional map, the decision as an editorial page, the race never drawn, and textbook props. Its author has to fix them.
- **The Model Room** fills the gap the Critic named: object-led, tactile, full value range, spectacle when a turn resolves, and room for people. It carries Resolve's best thought, that we only ever see our own estimate of the ocean, and makes it physical and lit instead of GIS. Resolve's engineer leads it, so the idea stays with the person who understands it best.
- **Clear Water** is my own addition. It answers the brief's words most literally: *fresh, breathable, light, alive, inviting*. It does so with saturated sunlit colour and a full value range instead of pale paper. It also expresses epistemic rendering through the most natural material there is: water clarity. It inherits Slack Water's two strongest ideas, the vista where distance means uncertainty and the tide rhythm of a turn. It drops what failed: the chart strip pretending to be a sky, and the columns.

Together they span three projections (section, object, vista), three values (airy illustration, sculpted light and shadow, saturated daylight) and three hands (act on objects, handle tokens, draw on water).

## 3. Killed, and what is harvested

- **Dead Reckoning: killed as a direction.** Three of the four authors and, conditionally, the Critic agree. A time-by-lane sheet is a chart, and its home screen reads as software. Harvested as *rules*, not as a sheet. Any direction may use these where they fit its own thesis:
  - an order is a line with a grip, and A, B and C are presets on that continuous order, not a menu;
  - a consequence is pinned where and when it lands;
  - rival lines race to the same bar;
  - pencil before ink.
- **Resolve, as a look: killed.** Its renderer and its thesis survive inside the Model Room. Its engineering position becomes a rule for all three: the image is generated from simulation state, and a preview is the simulation run forward and re-rendered.
- **Slack Water, as a frame: killed.** The vista and the tide rhythm live on in Clear Water. Its proposed mechanics are not adopted (see §5).

## 4. The bar every prototype must clear

Each is a runnable, self-contained prototype in `prototypes/<slug>/`, built on an **unmodified** copy of `prototypes/shared/fathom-sim.js`.
- **Company state.** Every number comes from the sim, and simulated data is marked on screen.
- **Strategic decision.** The Vesper decision is made by acting in the world, not with an A/B/C column or a pill button. Each option visibly changes, in the world: cash, the timeline, model accuracy, ocean knowledge, rival reaction and future turns.
- **Commitment and payoff.** The player commits, the month resolves through `endTurn`, and the resolution is shown as the payoff moment, with key frames of it rendered.
- **Navigation.** Every major system can be reached inside the direction's own spatial model: fleet, data, models, GPU, contracts, rivals, money and progression.
- **Interaction states.** Hover, selected, preview, committed, locked or unavailable, and unaffordable or insufficient.
- **Representative assets.** Vessels and AUVs, compute, client infrastructure, rival presence and the locked frontier, all crafted rather than placeholder pins.
- **Tests, rendered and inspected:**
  - **No-text test:** type hidden, the decision and its consequences still read.
  - **Capsule test:** the frame is recognisable at 460×215.
  - **1366×768:** the layout holds.
  - **Readable text** is at least 14 px at 1920.
  - **Late game:** a frame shows scale, with at least 8 regions, at least 8 vessels and 2 open matters. It is simulated and marked.
- **Banned in all three:** the §6 tells, the A/B/C column, the black pill button, floating panels over a map, and a chart strip posing as a sky. Directions II and III also may not use the converged look of phase 1: off-white with sea-glass and vermilion, the same serif italics, or hairline annotation as the main text device.

## 5. Decisions for the Director, not smuggled in through UI

These ideas came up and some are strong, but each changes the game's rules. The prototypes will not depend on them. I will put them to you separately.
- A scarce budget of signed orders per turn, with everything else on standing orders. Progression would become delegation. (Slack Water)
- "Run to the next fix": quiet turns resolve on their own. (Dead Reckoning)
- The forecast horizon as a tier unlock, and a reward for forecasting accurately. (Dead Reckoning)
- Talent: the contract says rivals compete for talent, but the test scene and the sim have no talent system, so no direction shows it yet.
