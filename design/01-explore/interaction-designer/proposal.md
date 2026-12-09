# Dead Reckoning

**Thesis.** FATHOM is played on its own forecast: the home screen is the company's future, one shared sheet where every system is a lane in time, every order is a line you bend, and a decision is committed by holding while ink runs into the future, not by pressing End Turn.

Key frames: `keyframe.png` (Vesper Banks, option A mid-commit), `keyframe-2.png` (option B previewed; the compute system swells into view), `keyframe-small.png` (1366x768), extras `keyframe-3-optionC.png` and `keyframe-4-committed.png`. Runnable: `keyframe/index.html` (click options or press A/B/C; hold the button or Space to ink; release early to retract).

---

## Assumptions challenged

The founding observation: almost every number in the test scene is a countdown (survey 4 of 8, training 6 of 10, bid closes 17, renewal 18, runway 7, install in 2, decays by 18). The game's truth is temporal; the genre's interface is spatial and split by department, so the player rebuilds the timeline in their head from six screens. That is the friction I am removing.

| Inherited assumption | What replaces it | Why the game is better for it |
|---|---|---|
| **#4 Turn-based means fiddle, then End Turn** | The player authors a plan into the future and lets time run until reality disagrees (a *fix*). Commitment is a hold that inks the plan. | Busywork turns disappear; each stop is a real decision. Long sessions get a calm rhythm: think, ink, run, reckon. |
| **#2 One tab or panel per system** | One sheet. Every system is a lane on a shared time axis; lanes swell when the open matter touches them and thin to a hairline when it does not. | The systems are a causal chain (fleet, data, compute, models, contracts, cash). Tabs cut the chain; lanes on one axis show it. |
| **#1 The ocean map is home** | Home is the season's forecast. The ocean is still half the screen, as depth strata the plan runs through. | Decisions here land in the future. A map shows the present, the worst place to preview a consequence three turns away. |
| **#3 Resources in a top bar** | Every value is read where the present line crosses its lane (cash, accuracy, compute, coverage). | A number shown beside its own trajectory carries its trend and its deadline with it. |
| **#5 Top-down ocean** | A section by depth, time running left to right. | It shows depth (the game's name, its progression) and lets ship movements read as lines through time. |
| **#7 Model is a progress bar, GPU a number** | A model is a thread that has to clear a contract's bar; GPU is a rack of discrete units, and strings of capacity through time. | Accuracy only matters relative to a deadline and a rival; the thread shows both. Units can be picked up and moved. |
| **#8 Rivals are notifications and a leaderboard** | Rivals are forecasts on the same sheet: their threads race to the same bars, their ships work the same water, and they react to your preview. | A rival becomes a force you plan against, not a message you dismiss. |
| **#9 Contracts are a list** | A contract is a post planted at its deadline, rooted in its water, its crossbar at the required height. | "Will we make it?" becomes a glance: does the thread clear the bar before the other thread does? |
| **#10 Exploration clears fog of war** | Each stratum has a *known-line*: charted water above, hatched uncharted water below. Exploring pushes the line deeper. The only fog left is the future past your forecast horizon. | Knowledge is a quantity that changes over time and feeds models, not a reveal on a map. |
| **#6 Ocean = dark blue, tech = dark UI** | Luminous air, sea-glass water deepening to slate at the frontier, one warm light (the company's lamp). | Light and breathable, mature without being dark. |
| *(my own)* A decision is a modal with numbers | The decision is previewed on the world itself; every consequence is written where it lands. | No separate report to reconcile with the world. |

---

## Design philosophy

1. **The hand lives on the present.** One vertical line is the player's instrument: matters are pinned on it, readings hang off it, decisions fork from it, commitment is tied at it, and time advances by pushing it.
2. **Cause on the left, effect on the right.** Left of the present: what you are deciding (and, faintly, the inked past). Right: what it does. Reading order is causality.
3. **Consequences are written where they land.** Tidewatch's failure is marked at the renewal bar on turn 18, not in a list. The list exists (a four-line ledger beside the option) only as a summary of marks already on the sheet.
4. **Focus is thickness.** Progressive disclosure is done with lane height. Nothing leaves the screen; irrelevant systems thin to a line, relevant ones swell. That is the navigation model.
5. **Pencil until ink.** Previews are dashed pencil. Holding runs ink along every affected lane. The hold's length scales with the stakes: a reversible tweak commits on release, a decision that moves runway or a contract asks for about a second.
6. **Uncertainty frays.** A confident projection is one crisp thread; an uncertain one splits into fibres. No false precision, no gradient cones.
7. **Time runs until reality disagrees.** The present advances on its own through quiet turns and stops at the next fix.
8. **Intuitive first.** Every novel gesture has a conventional twin: click an option to preview, Space or a held button to commit, A/B/C keys, Esc for the menu. Dragging a line is optional power, never required.

---

## Spatial organisation

The screen is one sheet. Nothing floats over it.

- **Left clearing (about a quarter of the width).** Calm air where the open matter sits: the question, the options, the commit control. Below it, the turn's agenda (three matters) and "Run to the next fix". The sea dissolves into this clearing from the right, so the decision sits on quiet ground, not over a map.
- **The present line** at about 38% of the width, with a handle carrying the turn number. Every lane's current value is written against it, right-aligned: a column of readings.
- **The future** runs right to the forecast horizon (eight turns at tier 2), then softens into haze. Contracts are announced on the ruler at their deadline (Wind siting bid on 17, Shipping renewal on 18, Cable route on 22), so the ruler doubles as the season's calendar.
- **Vertical order is the value chain, rising from seabed to market:**
  - *Air:* cash (the tideline), then models (threads on a 62 to 88% scale with the 80% bar), then compute (rack and strings).
  - *Waterline.*
  - *Strata, ordered by depth:* Vesper Banks (20 to 60 m), Shelf North, Halde Strait, Corran Trench, and Ember Ridge sealed at the bottom until tier 3. Each holds its vessels' lines, its known-line, its rivals and the roots of its contracts' posts.
- **Three depths of navigation, all in place:** *Season* (the sheet), *Lane* (one lane opened to full height, others hairlines; keyframe-2 shows compute opening because option B spends it), *Object* (a vessel's fit-out, a model's data recipe, a rival's dossier), which opens in the left clearing while the sheet stays visible. W/S moves focus up and down the chain; Q/E scrubs the inspection cursor through time; Tab steps through matters. No tab bar, no screen changes.

---

## Player interaction (how a turn flows)

1. **A fix arrives.** The present has run to a turn where something needs the player. Matters appear as pins on the present line, in the lane they belong to, and in the agenda.
2. **Open a matter.** It takes the left clearing; the sheet re-weights its lanes around it.
3. **Preview.** Selecting an option (or dragging a line directly: Petrel's route, a GPU unit, a ship's return date) re-forecasts every lane in pencil. Ghosts of the other options stay faint so the choice is a comparison, not a guess.
4. **Sound the future.** Hover any future turn and a ghost present line reads every lane at that turn.
5. **Commit.** Hold. Ink runs along every affected lane from the present into the future, a warm front sweeping the sheet ("inking to turn 15.4"), the knot on the button tying as it goes. Release early and the ink retracts. When the hold completes, the unchosen futures slacken and sink out of view.
6. **Run.** Push the present (button, or drag the handle). Turns play as the ink settles: ships move along their lines, threads harden. The present stops at the next fix, or after one turn if the player asks.
7. **Reckon.** At each fix the gap between the pencil you drew and the ink that happened is shown on the sheet. Forecasting well is a skill the game rewards, which is exactly the company's business.

**What committing feels like.** Physical and proportionate: a slight pull as the hold starts (a rope taking tension in the sound), the ink running at the speed of the hold, a dry wooden knock as the knot ties, the other futures dropping away. Small orders feel like a tap; a decision on 2.6M feels like signing.

---

## Artistic identity

- **Materials.** Air: luminous off-white with a green undertone (not white, not cream). Water: strata of sea-glass deepening to slate, organic edges against a precise turn grid. Charted water is clear and contoured; uncharted water is finely hatched, the way a section drawing marks what is not yet surveyed. Ember Ridge: basalt columns and a single ember seam.
- **Colour relationships.** One warm light on a cool world: *lamp* orange is the company and its plan (pencil light, ink deep). Ink green-black for settled fact. Rivals each own one colour and never share it: Abyssal indigo, Tidewright sea-blue, Meridian olive-grey. Vermilion is reserved for risk and always paired with a shape (a cross), never colour alone.
- **Shape.** Lines, threads, posts, side-profile hulls. Everything that can be ordered is a line, and a line can be grabbed.
- **Type.** Bricolage Grotesque, narrowed, for headlines and place names: a grotesk with a little ink-trap character. Instrument Sans for everything else, tabular figures throughout. Sentence case everywhere; no tracked capitals, no monospace labels.
- **Iconography (drawn in code).** Survey-vessel silhouettes with A-frame, bridge band and AUVs aboard; AUV capsules; glider chevrons; contract posts with foot and crossbar; the commit knot; the company's lantern mark.
- **Motion.** Lanes swell with a soft spring (about 300 ms). Ink runs at the speed of the hold. Strata drift slowly; currents in Halde Strait run with time. Frayed threads move very slightly; settled ink never moves.
- **Sound.** A water bed whose depth follows focus (brighter at Vesper, a low pressure hum in Corran); a pencil scratch on preview; rope creak during a hold; a wooden knock on commit; a tide swell while time runs.

---

## The ten systems

1. **Economic simulation.** Cash is the tideline at the top of the sheet: settled ink to the present, a plan in lamp light after it, fraying where income is uncertain (a renewal at risk, a bid that may be lost). A runway bracket under it counts turns of costs covered without new wins; it turns vermilion when a preview shortens it. Hovering the tideline opens the turn's ledger (revenue 0.48, fleet 0.27, GPU 0.22, staff and ops 0.12) in the left clearing.
2. **Progression.** Progression is drawn as depth and foresight. Locked water sits sealed at the bottom (Ember Ridge, tier 3), and each tier opens the next stratum. Better analytics extend the forecast horizon (eight turns at tier 2) and reduce fraying: the company literally sees further as it grows. Tier and reputation sit in the identity line.
3. **Exploration.** Each region is a stratum; its known-line marks how much is charted in the lead domain for the open matter (seabed at Vesper, currents in Halde, bathymetry in Corran). Exploring is pushing that line deeper; previews show it moving (38 to 72% under option A). Opening a stratum turns it into a long section of the region with survey tracks and per-domain coverage.
4. **Data acquisition.** Data is coverage times quality, per domain and region. Six domains are lenses on the strata; the lane shows the lens the open matter needs, and the others are one key away. Where data feeds a model, fine lift-lines rise from the survey through the waterline into the model's thread, so the causal chain is visible.
5. **AI model development.** A model is a thread; height is accuracy, slope is training. Versions are knots on the thread. A model only matters against a bar, so contract posts carry the requirement and rivals' estimated threads race toward the same bars. Training progress (6 of 10) is read at the present.
6. **GPU resources.** Compute is a rack of discrete units at the present: owned solid, leased hollow, coloured by job (training, serving, idle). Opened, the lane becomes strings of capacity through time (one per 8 units); leasing adds strings that end when the lease does, the spot price curve sits above them, and a cluster purchase would appear as new strings two turns out. Units can be dragged between models.
7. **Commercial contracts.** A contract is a post at its deadline, rooted in its water, its crossbar at the requirement (80% for Vesper and the renewal; 50% bathymetry for the Corran cable, so that bar stands inside the trench). The ruler names each contract and its value. A thread that clears the bar gets a tick; one that hits it gets a cross. Competing bidders are visible as rival threads at the same post.
8. **Rival companies.** Rivals are forecasts, not notifications: Abyssal's estimated model thread, their survey ship on the banks, Tidewright in the strait, Meridian's steady line on Shelf North. Previews include their projected reaction (under A, Abyssal turns to the Corran cable; under B, it answers with its 128 GPUs; under C, Tidewright gains your strait currents). Market share and reputation live in a rival's dossier, opened in place.
9. **Fleet operations.** Every vessel is a line through the strata over time (a Marey train-graph): level where it works, an S-curve where it transits, ticks for survey progress, AUVs carried as marks on the hull. Ordering a ship is dragging its line; the grip on Petrel's return ("drag to stay longer") shows the direct form of the same order the option made.
10. **Turn-based decision-making.** Discrete turns remain: the ruler, the present, the fixes. A turn is a set of matters, each previewed in pencil and inked by holding; then the player runs time to the next fix. The agenda shows what is left; "Run to the next fix" is enabled only when nothing open is blocking.

---

## Staging the Vesper Banks decision

The matter opens in the left clearing: *Win Vesper Banks before Abyssal does*, the requirement and the fee in one sentence, three options as lines of type with drawn glyphs, a four-line ledger under the selected one, and the hold control. Vesper Banks and Halde Strait swell; Shelf North and Ember Ridge thin.

- **A. Send Petrel to the banks** (the key frame, caught mid-hold with ink at turn 15.4). Petrel's line lifts out of Halde Strait into Vesper Banks for two turns and drops back; the strait survey's ticks resume two turns late ("done on 20, not 18"). Vesper's known-line descends from 38 to 72%, and lift-lines carry that data up into Bedrock, which clears 80% on turn 16 and the Wind siting bar at 84%. Abyssal's thread crosses 80% a turn later. Tidewatch sags under the renewal bar on turn 18 (cross, vermilion: "shipping contract at risk"). Cash jumps 2.6M on turn 17, then frays where the renewal may be lost. Abyssal's ship is projected to leave the banks for the Corran trench. The ruler marks the renewal in vermilion.
- **B. Buy the accuracy** (keyframe-2). The compute lane opens: 32 leased strings arrive now and end on 17, under a spot price still rising. Bedrock frays into a band 79 to 82% straddling the bar; Abyssal's thread answers and reaches the bar first, on turn 16. Cash drops 0.42M at once and forks on 17 (won or lost); the runway bracket shrinks to 5 turns in vermilion. Vesper's known-line does not move.
- **C. Trade with Tidewright** (keyframe-3). No ship moves: two data threads cross at turn 14.5, your strait currents down to Tidewright, their samples up into Vesper (38 to 66% charted). Bedrock clears at 83%; the fee becomes 1.95M; Tidewright's line in the strait strengthens with a note to expect them at the next renewal.

All six consequence types the brief asks for are on the sheet for every option: cash (tideline, runway), timeline (ship lines, deadlines), model accuracy (threads against bars), ocean knowledge (known-lines), rival reaction (rival lines and threads), future turns (the ruler, the haze, the fixes ahead).

---

## Why it is not generic

The closest things it risks resembling: a **project timeline / Gantt chart**, **data journalism** (Marey's 1885 Paris to Lyon train graph is a direct ancestor of the fleet lanes), a **DAW arrangement view** (tracks over time), and, for line aesthetics, **Mini Metro**.

How it avoids them:
- The lines are the controls. You grab Petrel's route, a GPU unit, a ship's return date. A Gantt chart reports on work; this is the work.
- The sheet is a place: painted strata with depth, sand on the banks, currents running through the strait, a sealed volcanic floor; vessels are drawn hulls riding their lines.
- Committing is a physical act with weight (pencil to ink, a front sweeping the future, futures dropping away), not a form submission.
- No cards, KPI tiles, panels over a map, glows, glass, neon, corner brackets, tracked capitals or numbered steps. The sheet is never fully lit; one matter's lanes are thick and the rest are quiet.
- Mini Metro is abstract geography in the present; this is time and depth, with numbers that matter.

---

## How it could fail

- **It can read as a chart.** A stranger scrolling Steam may see "spreadsheet game" before "ocean game". The key frame has no spectacle moment; its beauty is the beauty of a well-made diagram. This is the biggest risk and it is real.
- **Marey literacy.** Time on x, depth on y, travel as S-curves: experienced strategy players read it in minutes, many others will not. The first season has to teach one lane at a time, and the cost of that onboarding is unknown.
- **The ocean loses its sense of place.** The home screen has strata, not geography. The exploration fantasy (unknown water, a frontier) depends on the stratum "dive" view, which is designed in words here but not drawn.
- **A forecast-first game can feel solved.** If projections are accurate, the strategy is done on the sheet and running time is a formality; if they are wrong, trust breaks. Fraying, rival reactions and fixes have to be tuned so that the reckoning stays interesting.
- **Scale.** Five strata, three models and five vessels fit. Twelve vessels, eight models and fifteen contracts will overflow lanes even with focus-as-thickness.
- **Text density and size.** Callouts are 12.5 px at 1080p and smaller at 768p; this would fail on a Steam Deck and is tiring for long sessions without a larger-type setting.
- **Hold to commit annoys** if overused. It must scale with stakes and be switchable.
- **Colour.** Lamp orange and vermilion sit close for some colour-vision deficiencies. Shapes (tick, cross, bar) carry the meaning, but that rule has to hold everywhere.

---

## Wild alternate (considered, not chosen)

**The Plaster Basin.** The whole game is played on a white plaster relief model of the basin in a quiet room, lit by a sun that moves one hour per turn. Ships, compute and contracts are physical tokens the player sets on the relief by hand; consequences are projected onto the plaster as coloured light; rivals' tokens are moved by an unseen hand between turns. It would be the most tactile, most "game-looking" option, and its light-on-white palette is ravishing. I rejected it because it previews consequences in space rather than time (the decisions in this game land three turns away), it drifts back to "map is home" and diorama, and it needs 3D production this project does not have.
