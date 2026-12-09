# FATHOM — Creative Reimagination Brief

Shared brief for every agent on the creative team. Read it fully before doing anything.

## 0. Situation (read this first)

- The FATHOM repositories reachable from this session (`M2-King/Fathom-`, `M2-King/Fathom`) are **empty**. The existing game's source code is not available to us.
- The Director has defined the game's systems in writing (section 2). That list is our **gameplay contract**: every direction must represent all of it, must not silently drop any of it, and must not bolt on unrelated mechanics.
- Section 3 is a **reconstructed baseline**, written by the Creative Director to give every prototype the same mid-game state to stage. Its names, numbers and formulas are placeholders, not facts about the real game. They will be reconciled with the real code once it is available, before any production implementation.
- The existing implementation is, by the Director's own words, *not a visual reference*. Nobody should try to guess or imitate its look.

## 1. The Director's mandate (verbatim)

> I am not asking you to optimize the current UI. I am asking you to discover what FATHOM could become if its existing visual identity had never existed.

The game should feel: fresh and visually breathable · light and elegant · modern and sophisticated · alive and inviting · intellectually engaging · satisfying to interact with · artistically distinctive · mature without being oppressive · comfortable to play for extended sessions.

"Freshness without childishness, complexity without clutter, personality without gimmicks, and sophistication without visual heaviness."

- Lightness is **not** "apply a white theme".
- Originality is **not** "make controls unnecessarily strange".
- Premium quality is **not** metallic decorations, dramatic lighting, expensive-looking gradients or excessive effects.

It must look and feel like a **professionally art-directed PC video game** (Steam). It must NOT resemble: a SaaS app · an admin dashboard · a corporate website · a scientific monitoring terminal · an infographic or promotional poster · an outdated MMORPG · a children's educational game · a generic AI-generated interface · a primitive low-poly student project.

Avoid: excessive visual weight, oppressive palettes, bulky containers, decorative typography, repetitive cards, meaningless effects. Conventional patterns are allowed where they genuinely improve usability. Do not imitate the recognizable identity of any existing game.

Follow-up from the Director:

> Do not optimize for my immediate approval. Do not merely reproduce what you think I expect. I want you to demonstrate creative judgment that goes beyond my own instructions. If my existing design assumptions are limiting the game's potential, challenge them. If the obvious solution is mediocre, reject it. If the current visual identity is fundamentally flawed, abandon it. You have permission to surprise me. ... create a game whose visual quality and creative identity make the existing version feel obsolete.

"Do not mistake complexity for quality, novelty for creativity, or decoration for art direction."

## 2. Gameplay contract (from the Director)

FATHOM is an original PC **strategy + business management + ocean exploration** game. The player builds and operates a **competitive ocean intelligence company**. It is not merely navigating an ocean map. Systems:

1. **Economic simulation**: cash, revenue, costs, the company's financial health.
2. **Progression**: the company grows; capabilities, regions and depth unlock over time.
3. **Exploration**: the ocean is largely unknown; the company pushes into new regions and depths.
4. **Data acquisition**: the company collects ocean data (the raw material of the business).
5. **AI model development**: data is turned into trained models (the product).
6. **GPU resources**: compute is scarce and costly; it powers training and serving models.
7. **Commercial contracts**: clients pay for intelligence; deadlines, requirements, competition for bids.
8. **Rival companies**: competitors race for the same contracts, regions and talent.
9. **Fleet operations**: ships and autonomous vehicles that physically gather data.
10. **Turn-based decision-making**: the game advances in discrete turns; each turn is a set of decisions with consequences.

The heart of the business is a chain: **ocean → fleet → data → (GPU) → models → contracts → cash → bigger fleet / more GPU / deeper ocean**, under rival pressure.

A note on the name. To *fathom* is both to measure depth and to understand. The company's whole business is turning unknown water into understanding it can sell. Use this if it helps; ignore it if it leads to a cliché.

## 3. Reconstructed baseline: the shared test scene (placeholder data)

Every key frame and prototype stages **this same mid-game moment**, so directions can be compared like for like. You may reframe *how* it is presented, rename things to suit your direction's voice, or restructure what counts as a "turn", but keep the substance.

**Turn 14** (placeholder: one turn = one month; season of 36 turns). Fictional ocean basin (invent its geography; avoid real-world coastlines so the art direction owns the map).

**Company (the player)**: "Lantern Deep" (player-named; placeholder).
- Cash 4.82M · revenue last turn +0.48M · costs last turn −0.61M (fleet 0.27, GPU 0.22, staff and ops 0.12) · runway ≈ 7 turns at current burn.
- Reputation 62/100. Company tier 2 of 5 ("Regional operator").

**Regions** (invented names, use or rename): Shelf North (well charted) · Halde Strait (partly charted, strong currents) · Vesper Banks (shallow, contested, offshore-wind interest) · Corran Trench (deep, barely known, high value) · Ember Ridge (volcanic ridge, locked until tier 3).

**Data**: six domains: bathymetry, currents, seabed composition, biology (stocks and ecology), acoustics, surface weather. Each region has a coverage % and quality per domain. Example: Vesper Banks seabed 38%, currents 71%; Halde Strait currents 54% (a survey is half done); Corran Trench bathymetry 9%.

**Fleet**:
- R/V *Petrel*, survey vessel, at sea in Halde Strait, current-profiling survey 4 of 8 turns done.
- R/V *Kittiwake*, survey vessel, in port at Shelf North for maintenance, 1 turn left.
- 3 AUVs (autonomous underwater vehicles): two aboard *Petrel*, one lost-contact risk in Corran Trench (depth limit stress).
- 1 glider swarm (12 gliders) drifting across Shelf North collecting weather and biology.

**Models** (products):
- *Tidewatch* current forecaster v3: accuracy 81%, serving 2 clients.
- *Shoal* fish-stock estimator v1: accuracy 64%.
- *Bedrock* seabed classifier v2: training, 6 of 10 turns, needs Vesper Banks seabed data ≥ 60% to exceed 80% accuracy.

**GPU**: 48 owned + 16 leased units. Allocation: 40 training · 20 inference · 4 idle. Lease spot price rising (+18% over 3 turns). Option: buy a 64-unit cluster for 1.9M (2 turns to install).

**Contracts**:
- Active: *Halde Strait Shipping Advisory* (client: a shipping alliance), Tidewatch forecasts, 0.31M per turn, renews at turn 18 if accuracy ≥ 80%.
- Open bid: **Vesper Banks Offshore Wind Siting** (client: wind consortium). Needs a seabed classifier ≥ 80% plus current model ≥ 80% over Vesper Banks by **turn 17**. Pays 2.6M plus a follow-on maintenance contract. Bidders: Lantern Deep, Abyssal Analytics.
- Open bid: *Corran Cable Route Survey* (client: telecom). Bathymetry ≥ 50% of Corran Trench. Pays 1.4M. Deadline turn 22.

**Rivals**:
- **Abyssal Analytics**: the incumbent giant. 41% market share. Just bought 128 GPUs. Bidding on Vesper Banks.
- **Tidewright**: a scrappy startup. 9% share. Strong in Halde Strait currents data. Open to a data-sharing partnership.
- **Meridian Hydrographic**: an old-school state-backed surveyor. 22% share, slow, owns the best Shelf North charts.

**The strategic decision every key frame and prototype must stage (this turn):** win the Vesper Banks wind-siting contract before Abyssal does.
- **A. Divert *Petrel*** to Vesper Banks for 2 turns to collect seabed data. Bedrock reaches ~84% in time. But the Halde Strait survey stalls, Tidewatch accuracy decays toward 79%, and the shipping contract renewal (turn 18) is put at risk.
- **B. Brute-force with compute**: lease 32 more GPUs at the inflated spot price (−0.42M) and retrain Bedrock on existing data. Reaches ~79–82% (uncertain). Cash runway drops to ~5 turns.
- **C. Partner with Tidewright**: trade them Halde Strait current data for their Vesper Banks seabed samples. Bedrock reaches ~83%, cheap. But Tidewright gets stronger in your best market, and they get a share of the contract (−25% payout).
- The consequences must be **visible**: on cash, timeline, model accuracy projection, ocean knowledge, rival reaction, and future turns.

## 4. Inherited assumptions you are invited to break

These are the reflexes of the genre, and probably of the existing build. Every specialist must explicitly challenge **at least one**, and say why.

1. The ocean map is the home screen and the centre of the game.
2. Each system (fleet, data, models, GPU, contracts, rivals) gets its own tab or panel.
3. Resources live in a persistent top bar of numbers.
4. "Turn-based" means: fiddle across screens, then press End Turn.
5. The ocean is seen top-down.
6. Ocean means dark blue; a tech company means a dark UI with cyan glow.
7. An AI model is a progress bar with a percentage; GPU is a number.
8. Rivals are notifications and a leaderboard.
9. Contracts are a list or table.
10. Exploration means clearing a fog of war.

## 5. Production constraints for every visual deliverable

- **Static web tech, no build step.** Each deliverable is a folder with `index.html` plus its own JS, CSS and assets. It must run when served as static files (`node tools/shot.mjs` serves it; `python3 -m http.server` also works). ES modules are fine.
- **Vendor everything locally.** No CDN links. Libraries via `npm pack <pkg>@<exact-version>` in the scratchpad, then copy the built file into your folder. Fonts via `npm pack @fontsource/<family>` (open licences), copying only the `.woff2` files you use (latin subset) and writing your own `@font-face`.
- **All art is authored in code**: SVG, Canvas 2D, WebGL/GLSL, CSS. No stock photos, no AI images, no emoji, no off-the-shelf icon sets (draw your own icons). This favours graphic, vector, procedural and typographic art: play to that strength. A "primitive low-poly student project" look is a failure.
- **Simulated data** must be marked once, small and unobtrusively, in each deliverable (for example a corner note "prototype · simulated data").
- **Judge from pixels, never from source.** Render with:
  `node tools/shot.mjs --root <folder> --out <png> --w 1920 --h 1080`
  (also supports `--steps`/`--shots` to click, hover and press keys before capturing; see the header of `tools/shot.mjs`). Open the PNG with the Read tool and look at it critically. Iterate until it is genuinely good. 1920×1080 is the reference gameplay resolution. Also check 1366×768 for robustness.
- **Fix every console error** the tool reports.
- Do not run `git commit`, `git push` or change branches. The Creative Director commits.
- Do not read other specialists' folders unless your task tells you to.

## 6. Generic-AI aesthetic tells (instant rejection unless transformed with intent)

Dark navy or black with cyan or amber neon · glassmorphism panels · purple-blue gradients · cream paper with a serif and rust accents · vintage parchment nautical chart · sonar-ring HUD · tracked-out uppercase monospace eyebrow labels · "01 / 02 / 03" numbering · grids of identical rounded cards with an icon, a title and a stat · accent bars on cards · KPI tiles · drop-shadowed floating panels over a map · generic "sci-fi" corner brackets · Inter or Space Grotesk used by default · decorative noise and grain to fake richness · everything centred with even padding.

## 7. Repository layout

- `design/00-brief.md`: this file.
- `design/01-explore/<role>/`: each specialist's independent proposal and key frame.
- `design/02-critique/`: structured cross-criticism.
- `prototypes/<direction>/`: runnable prototypes of the shortlisted directions.
- `design/03-review/`: review of the prototypes.
- `tools/shot.mjs`: serve and screenshot helper.
