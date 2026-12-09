# Experience Designer: working notes

Lens: what does it feel like to run this company, turn by turn?

## What the shared scene is really about

I read the Vesper Banks decision before thinking about screens. Every option is priced in *time*:
"reaches 84% in time", "decays toward 79% by the renewal", "runway drops to ~5 turns",
"before Abyssal does", "by turn 17". The other systems collapse into the same question:
**will it be ready in time, and before them?** Data coverage by turn X, accuracy by turn X,
GPUs installed by turn X, cash lasting to turn X, a rival reaching the bar before turn X.

The conventional management screen shows the *present*: a bar of current numbers, a map of
where things are now, tabs of current state. It then asks the player to work out the future
in their head and press End Turn. That is backwards for this game. The decision is about
the future, and the screen should be about the future.

A second observation: a real CEO's scarcest resource is not cash, it is attention. Most of a
company runs on policy. The month is a short list of things that need you.

Third: the company *sells forecasts*. Tidewatch is a forecaster. A player who reads a
forecast of their own company every turn is using the product they build. That resonance is
worth a lot; it makes the interface thematic instead of decorative.

## Hypotheses

### H1. "The Score" (time is the board)
The season is a conductor's score. Every asset is a staff (Petrel, Kittiwake, GPU hall,
Tidewatch, Bedrock, cash, each contract); turns are bars; deadlines are rehearsal marks;
rivals are staves in another ink. The player writes commitments into bars. Resolving a turn
*plays* the bar: a playhead crosses it and the company is literally sonified (healthy =
consonant, rival pressure = a rising motif).
- For: the most radical break with panels/top bar/End Turn; causality across time is
  perfectly legible; gorgeous typographic potential; sound as a real information channel.
- Against: the ocean disappears into a secondary view, which betrays "ocean exploration";
  at its core it is a Gantt chart in costume, and brief §1 forbids looking like software or
  an infographic. Musical literacy is a barrier. Rejected as the main direction; kept as the
  wild alternate.

### H2. "The Watch Meeting" (people are the interface)
Each turn opens on your department heads (fleet, compute, data, commercial) bringing
proposals. The three Vesper options are three people arguing: the fleet chief wants to divert
*Petrel*, the compute lead wants to lease GPUs, the commercial lead wants the Tidewright deal.
- For: no tabs, because systems speak; strong ownership (you lead people); great drama.
- Against: depends on character art authored in code, which at Steam quality is the hardest
  thing to do and easiest to get childish; drifts toward a visual novel; the simulation
  becomes hearsay. Rejected; one idea survives (options carry a voice, see "advocate"
  line in the proposal).

### H3. "Pieces" (worker placement)
Ships, GPU blocks, datasets and models are physical tokens; the ocean and the market are a
board with contested spaces; everyone places simultaneously, then reveal.
- For: scarcity is felt in the hand (you run out of pieces); simultaneous reveal is tense;
  the three Vesper options become three legal moves in one grammar.
- Against: continuous quantities (4.82M, 64 GPUs, 38% coverage) get chopped into tokens;
  the look slides toward "digital board-game adaptation". Partly absorbed: the idea of
  limited, signed *orders* per turn comes from here.

### H4. "The Lens" (you see only what your company understands)
The sea is drawn by your own models. Unknown water is blank; data are measured marks;
models are fields interpolated between marks; accuracy is how true the field is.
Compute-only training shows as a smooth field with no marks under it: confident, ungrounded.
- For: the most direct answer to "make an AI model not a progress bar"; it makes data vs.
  compute visible (option B is literally a guess without ground truth).
- Against: it is a representation idea, not a turn structure. Absorbed into the chosen
  direction as the world's drawing rule.

### H5 (chosen). "Slack Water"
The turn is a tide with three movements:
- **Ebb**: the month just played drains in. What changed, where.
- **Slack**: the still moment. The world is quiet, the season ahead is drawn in the sky,
  and you sign a small number of orders. Every hover redraws the forecast.
- **Flood**: you hold to release the tide. The month plays out in the world for ~15 s;
  rivals reveal; forecasts collapse into facts.

The screen is a single vista, not a map with panels. Each depth plane carries one layer of
meaning:
- **foreground: home** (the harbour you own: berths, the compute hall)
- **middle ground: the sea you work** (fleet, data, models drawn as fields, rivals, clients'
  future infrastructure)
- **horizon: the unknown** (Corran Trench, Ember Ridge, things not yet reached)
- **sky: the season ahead** (the Tideline: cash as a tide level, gates as gauge staffs,
  runway as a dry line, rival estimates)

Near = owned and certain, far = unknown, above = not yet happened. You literally look up and
out to see what is coming.

Rules that make it a game and not a dashboard:
1. **Orders are scarce.** Tier 2 gives three signed orders a month. Everything else runs on
   standing orders. Pressures compete for your signature. Tier growth adds orders and new
   kinds of standing order: progression is the growth of delegation, not of panels.
2. **The conditional tense is a visual grammar.** Fact is upright and solid; forecast is
   italic and soft; estimate (rivals, unknown water) is broken line or band. A forecast that
   comes true straightens from italic to roman during the Flood.
3. **Decisions are drawn where they act.** A fork does not open a modal; it draws three
   possible futures into the vista and the sky.
4. **Rivals telegraph.** Like enemy intents in a tactics game, rivals' estimated next moves
   and ETAs are always drawn, with how sure you are about them.

## Judgement against the brief

§1 (feel): the vista is light because unknown water is pale, not fogged black; maturity comes
from restraint and ink, not effects. Freshness comes from the composition (sky over sea is not
a screen layout any management game uses). Risk: "infographic" in the sky band. Mitigation:
one curve, a few staffs, real typography, no chart furniture (no axes, no gridlines, no
legend boxes).

§4 assumptions broken:
- 3 (top bar of numbers): replaced by the Tideline, which shows *consequence*, not state.
- 4 (fiddle then End Turn): Ebb/Slack/Flood with scarce orders and a release gesture.
- 2 (a tab per system): one vista; systems sit where they physically are.
- 5 (top-down): oblique vista from home toward the horizon.
- 7 (model = progress bar, GPU = number): models are fields with truthfulness; accuracy gates
  are gauge staffs; GPUs are bays in a hall you own.
- 9 (contracts are a table): a contract is a promise about a place, drawn as the client's
  future infrastructure (turbine grid, shipping lane, cable route) plus a gauge in the sky.
- 1 is bent rather than broken: the world is still central, but it is a vista whose
  depth means time and ownership, not a map with panels.
- 10 (fog of war): unknown water is blank and pale, with faint old guesses that can be wrong.

§6 tells to dodge: no dark UI, no glass, no cards, no KPI tiles, no top bar, no sonar rings,
no tracked mono eyebrows, no corner brackets, no centred symmetry, no panels with shadows over
the map (text sits on the water with no box). Font: Sofia Sans superfamily (extra-condensed for
numerals, regular for text, italics for the conditional tense), chosen because the italic has
a job.

## Honest worries before building
- Perspective compresses the far sea, where exploration happens. Needs camera turns.
- The sky band could read as a chart. I must draw it as water and staffs, sparingly.
- Order scarcity can feel arbitrary unless pressures are generated well.
- Too many overlays will kill "breathable". The Vesper fork must dominate; the rest whispers.
