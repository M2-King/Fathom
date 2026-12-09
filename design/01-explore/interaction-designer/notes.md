# Interaction Designer — working notes

Founding question: where does the player's hand go, and what does a decision feel like?

## What the test scene actually says (before any idea)

I read Turn 14 looking for the *shape* of the information, not the systems list. Almost every number in it is a countdown:

- survey 4 of 8 turns, maintenance 1 turn left, training 6 of 10 turns
- spot price +18% over 3 turns, cluster takes 2 turns to install
- bid closes turn 17, renewal at turn 18, cable deadline turn 22
- runway 7 turns, divert for 2 turns, decay toward 79% by turn 18

The Vesper Banks decision is not "which option has the best numbers". It is "which future arrives at turn 17 above the bar, and what does it break at turn 18". The genre answer (panels per system, then End Turn) forces the player to rebuild that timeline in their head from six screens. That is the real friction: the game's truth is temporal and the interface is spatial-by-department.

So the hand problem is a time problem.

## Hypothesis 1 — "The Agenda" (the turn as a meeting)

Systems bring their matters to the player. A turn is a short sequence of focused questions ("Bedrock needs seabed data", "Kittiwake is ready", "spot price is up"); each opens in place with only the slice of the company it touches. Everything else stays ambient.

- For: very calm, very intuitive, progressive disclosure for free, removes busywork.
- Against: it is an inbox. It drifts towards a SaaS notification centre or towards Reigns-style card swiping, and it hides the systems' depth instead of making it legible. Consequences are still described in text, not seen. The player reacts; they never author.
- Verdict: wrong as the architecture, right as a component. Keep "matters surface where they bite".

## Hypothesis 2 — "One Thread" (everything is a line you draw)

One universal verb: draw a thread from a source to a target. Petrel to Vesper Banks (move), cash to compute (lease), Halde data to Tidewright (trade). The company is a network of threads; tension in the network previews consequences.

- For: one gesture for every order, physical, learnable in a minute.
- Against: the screen becomes a node graph (infographic, Democracy-style policy web). Space and time both vanish; deadlines, which are the heart of the scene, have nowhere to live. Scales badly past twenty threads.
- Verdict: reject the graph, keep the gesture. Dragging a line is the right physical act for an order.

## Hypothesis 3 — "The Diorama" (focus-pull through one illustrated world)

A single continuous cross-section of the basin: harbour, compute hall on the shore, ships, water column, seabed. Navigation is a focus pull (depth of field). Selecting anything brings it sharp and blurs the rest.

- For: the most immediately "game-looking"; beautiful key frames; no tabs.
- Against: a diorama shows the *present*. It is the worst possible place to preview a consequence that lands three turns away. Numbers end up floating over art (drop-shadowed panels over a map, brief §6). It is also the obvious idea for an ocean game seen sideways.
- Verdict: reject. Good postcard, poor game for this contract.

## Hypothesis 4 — "Dead Reckoning" (play the forecast)  <- chosen

The home screen is not the ocean and not a dashboard: it is the season's *future*. Horizontal axis is time (turns), the present is a vertical line the player owns, the future recedes to the right into haze. The vertical axis is the value chain, from the seabed up to the market: ocean regions as strata ordered by depth at the bottom, the waterline, compute, the models, cash at the top. Every system lives in one sheet, sharing one time axis.

- A ship is a line through the strata (a Marey train-graph): ordering *Petrel* to Vesper Banks is dragging its line from one stratum to another.
- A contract is a post planted at its deadline, rooted in its region, rising to the height of its requirement. Your model's thread must clear the bar. Abyssal's thread races at the same post.
- Uncertainty is fraying: confident projections are a single crisp thread; uncertain ones split into fibres.
- A decision forks the future. Choosing previews every consequence *where it lands* on the sheet. Committing is holding: ink runs along the chosen future across all lanes; release early and it retracts. The unchosen futures go slack and sink.
- Advancing time is pushing the present line forward. It runs through quiet turns on its own and stops at the next "fix": the first turn where reality disagrees with the plan.

Judged against the brief:
- §1 light, breathable, intellectually engaging: the future is literally the bright, open part of the screen; the past is settled ink. The thing being sold in this game is forecasting, so the player playing on a forecast is the theme made mechanical, not a skin.
- §1 "not a scientific monitoring terminal, not an infographic": this is the main danger. A space-time sheet can read as a Gantt chart. Mitigations: the strata are painted water, not grey rows; vessels are drawn hulls riding their lines; the lines are the controls (you grab them, as in a game), not a report about the controls; the sheet is never fully lit, only what the current matter touches.
- §4 breaks: #1 (map is not home), #2 (no tabs: lanes swell and shrink on one sheet), #3 (no resource bar: cash is a line in time, read at the present), #4 (End Turn replaced by authored multi-turn plans and stop-at-fix), #5 (the ocean is seen as depth strata over time, never top-down), #7 (a model is a thread clearing bars; GPU is a rack of discrete units you move), #8 (rivals are forces in the forecast), #9 (contracts are posts in the water of the future), #10 (exploration is a known-line descending through a stratum, not fog clearing on a map).
- §6 tells: no panels over a map (there is no map on the home screen), no KPI tiles, no card grids, no cyan on navy. The palette runs from luminous air through sea-glass to deep slate; dark only at the very bottom where the frontier is.

Risks I accept and must design against: Marey-style diagrams are a learned literacy; a forecast-first game can feel deterministic; the ocean loses geographic place on the home screen. Answers: progressive disclosure (one lane thick at a time), fraying for real uncertainty, and a "dive" into any stratum that opens it as a real place.

## The hand, concretely

- The hand lives on the present line. Matters are pinned on it, decisions fork from it, commitment is tied at it, time is advanced by pushing it.
- Left of the present: what you are deciding (and, faintly, the inked past). Right of the present: what it does. Reading order is cause to effect.
- Hover anywhere in the future: a ghost sounding line reads the projected state at that turn.
- Grab any line (ship, model, compute unit) and drag: that is an order. While dragging, the whole sheet re-forecasts.
- Weight scales with stakes: a reversible tweak commits on release; a decision that moves more than a turn of runway asks for a hold. Toggle in settings for accessibility.

## Inherited assumptions broken (main ones)

#4 above all: "turn-based" should not mean fiddle across screens then press End Turn. A turn becomes a plan you author into the future and let run. #2 second: no system gets a tab; every system gets a lane on one shared time axis.

## Render, look, improve (log)

1. First render: concept legible but it read as a dense data chart. Labels collided everywhere, the compute lane was a meaningless orange stripe (a progress bar in disguise), the matter column sat over hatched water, and every lane had equal weight, contradicting my own "focus is thickness". 
2. Restructure: lanes weighted by relevance to the open matter; the sea dissolves into a left clearing so the decision sits on calm air; past lines fade in; smooth S-curve transits; contracts announced on the ruler instead of flags in the water; models rescaled to 62 to 88%.
3. Collision pass: readings placed on the side opposite the incoming past line; Petrel's track moved off the 38% known-line; pin labels lifted above their own vessel lines; "now" label dropped (the handle carries the turn).
4. Mid-interaction legibility: the ink beads were too small to read as a moment, so a warm ink front now sweeps every lane ("inking to turn 15.4"); a drag grip on Petrel's return shows that the line itself is a control.
5. State B: the expanded compute lane first rendered as a crude orange slab and squeezed the model threads into a tangle. Redrawn as strings (one per 8 units, leased strings ending on 17); the room comes from the ocean, not from the models.
6. State C: the trade was drawn as a nonsense voyage (a data trade moves no ship). Redrawn as two crossing data threads.
7. 1366x768: ruler contract labels collided; short forms at narrow turn widths. Identity touches: drawn lantern mark, Esc menu, lamplight under committed ink.

Honest verdict on the frame: refined, light, legible, and unlike other management games, but its beauty is that of a well-made diagram. It lacks a spectacle moment, and a stranger may file it under "spreadsheet game".
