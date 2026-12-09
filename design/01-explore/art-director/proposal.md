# Soundings

**Thesis.** FATHOM's world is a living cross-section of one ocean basin, in which knowledge is literally drawn: every measurement hangs as a plumb line pinning the seabed, the unknown is a visible shimmer of *possible* seabeds rather than fog, and the whole company (its ledger, its compute, its decisions) is inscribed in the bedrock beneath the water it is trying to understand.

Key frame: `keyframe/index.html` (`keyframe.png` neutral, `keyframe-2.png` option A chosen, `keyframe-2-b.png` and `keyframe-2-c.png` options B and C, `keyframe-small.png` at 1366×768). Click A, B or C in the frame; click again to clear. Working notes and the rejected hypotheses: `notes.md`.

---

## 1. Assumptions challenged

| Brief §4 | What Soundings does instead | Why the game gets better |
|---|---|---|
| 5. The ocean is seen top-down | The basin is a **side section**: sky, waterline high in the frame, water column, cut seabed. | *Fathom* is a unit of depth. Depth is the progression axis ("regions and depth unlock"), the risk axis (AUV depth stress) and the value axis (the deep trench is the prize). Top-down flattens all of that into a colour ramp; a section makes "deeper" a direction the company physically moves in. Left is home, shallow and known; right is deep, valuable and unknown. Progress literally descends. |
| 10. Exploration is clearing fog | **The unknown is uncertain, not hidden.** Unsurveyed seabed is drawn as a shimmer of candidate profiles that pinches tight at every sounding and swells between them, more so with depth. | An intelligence company sells *reduced uncertainty*. Fog says "you can't see"; the shimmer says "you can see it, but you can't trust it", which is a richer strategic signal: you can see *where* doubt is worst and spend there. Knowledge gets gradations, not a binary. |
| 6. Ocean = dark blue; tech = dark UI with cyan | **Depth is distance, not darkness.** Water runs from sea-glass to grey-blue to lilac, painted with the aerial perspective a landscape painter uses for far mountains. The deepest trench is the palest violet, never black. The company's colour is the international orange of real buoys, CTD frames and AUVs. | The game stays light and calm for long sessions without lying about depth. Orange on pale water is how real ocean hardware looks, not a sci-fi glow. |
| 7. A model is a progress bar; GPU is a number | **A model is the fidelity of a layer of the world** (Tidewatch is the currents, Bedrock is the sediment band, Shoal is the school), summarised by a *fit glyph*: the model's line laid over the world's line, where the gap is the error. **Compute is the Lantern Hall**: 64 lamps in vaulted bays under the home shelf, whose heat rises through the water as a visible plume. | Players learn what accuracy *means* (how well you see) instead of watching a number climb. Compute has place, cost, heat and an owner/leased boundary you can see. |
| 3. Resources in a top bar | The **ledger is set in the bedrock under the home shore**. Cash runway is a *length along the sky* (the moon arc), ending where the cash runs dry. | Money is grounded where the company lives; runway sits on the same timeline as deadlines, so "can I survive until the payout?" is answered by looking. |
| 4. Fiddle, then End Turn | **One turn is one month is one moon.** Orders are drawn into the world and immediately project their futures; the month passes when you hold the moon and let it go. | No screens to fiddle across. Committing is a single, deliberate, physical gesture, followed by the payoff: a time-lapse in which plumb lines drop and the shimmer collapses. |
| 8. Rivals are notifications and a leaderboard | Rivals are **ships in the same water** (Abyssal's graphite harp of soundings is already over the Banks), **towers on the far shore** (height and heat show share and compute), and **ghost moves** in every projection. | Competition is spatial and legible: you see whose lines are in your water. |
| 9. Contracts are a list | Contracts are **ghosts of what the client wants to build**: turbines over Vesper Banks, a cable draped into Corran Trench, a shipping lane across Halde Strait. Your intelligence makes the ghost solid. | A contract's requirement becomes visible as a physical need (a monopile must reach a classified seabed; a cable must follow a charted floor). |
| 2. Each system gets a tab | **No tabs.** Every system lives where it physically is in one continuous place. | One screen to read, one place to remember. |

Kept on purpose: §4.1 (the world is home). My lens is world-forward, but the home is a *place*, not a map.

Assumptions I add and break: *"depth must be dark"* and *"the management layer floats above the world in panels"*. Here it lives below the seabed.

## 2. Design philosophy

1. **Knowledge has a material.** Everything the company knows changes the world's material state: lines appear, shimmer collapses, sediment gets classified, ghosts solidify. Whatever the player owns can be seen.
2. **Honesty about uncertainty.** Every important quantity has visible confidence: a crisp line or a shimmer, a solid streak or a dotted one, a model line that hugs the world or wanders.
3. **One place, one accent.** One continuous panorama; one signal colour for the company; rival colours appear only where rivals act; clients are white ghosts.
4. **Light because the game is about seeing.** Brightness is thematic, not a theme setting.
5. **Restraint as quality.** Hairlines, few fills, no containers. Detail is earned by focus, not shown all at once.

## 3. Spatial organisation

- **One panorama, three bands.** *Sky* (top ~26%): time (the moon arc), the business world above water (your ships, clients' ghosts, rival ships, the rivals' far shore). *Water*: the ocean and what the company knows of it. *Ground*: the company itself: the ledger under the home headland, the Lantern Hall under the shelf, and each decision inscribed under the region it concerns.
- **Direction means something.** Left is the home shore, shallow and charted. Right is deep, uncharted, valuable, and beyond the fleet's rated depth or tier. The seabed profile is a descending diagonal across the frame, and it is the game's arc.
- **Camera.** Pan along the transect; zoom into a region (its six data layers fan apart slightly, so each can be read); zoom out to the season view shown in the key frame. The world runs past the frame: the trench floor is below the bottom edge, which is part of the point. The only other screen is a pause menu (the plumb-line mark, top right).
- **Progression extends the world**: new bays in the Hall, a lower depth frontier, the panorama growing right and down as Ember Ridge opens at tier 3.
- **The basin is modelled as a transect**: regions sit in sequence along one surveyed route. This is a deliberate abstraction (see §9).

## 4. Player interaction (how a moon flows)

1. **The moon opens.** The world shows what changed since last month as change, not as a log: new plumb lines, a narrowed shimmer, a rival hull that wasn't there.
2. **Decisions surface in the bedrock** under the region they concern. There are few per moon (one to three); minor items live on hover.
3. **Orders are given in the world.** Drag a ship's bow to a region to draw its route. Click the Lantern Hall to move lamps between training and serving or to lease a bay. Click a rival's hull or tower to open terms. Click a ghost to bid.
4. **Every order projects its future at once, in the same world**: dashed routes, ghost hulls, filled or hatched sediment, model projections pinned to future moons, a longer or shorter runway, rival ghost moves. Hover peeks; click chooses; click again clears.
5. **Commit by holding the moon.** A ring fills (the key frame shows it a third full once a choice is made); release and the month passes as a ~6-second time-lapse: the arc advances one moon, ships sail, the survey harp plays, uncertainty collapses, and numbers resettle in the bedrock. Until release, everything is reversible.
6. Keyboard: 1/2/3 to choose options, Esc to clear, space held to commit, arrows to pan.

## 5. Artistic identity

- **Materials (three, plus two kinds of line).** *Air*: pale morning sky, cool overhead, warm haze at the horizon, long low stratus. *Water*: luminous sea-glass deepening to lilac, with a hazed far wall of the basin behind the cut, slanted daylight, sparse marine snow, and one whale far off for scale. *Stone*: a pale, cool mineral laid down in strata that echo the seabed's shape and flatten with depth; the sediment cap is patterned by what the seabed is made of (sand stipple, gravel rings, rock hatch, mud lines). *Plumb lines* (white, vertical) are knowledge. *Candidate lines* (fine ink, horizontal) are doubt.
- **Hardware in enamel.** Lantern Deep's hulls, lamps, AUVs and gliders are signal orange with white superstructures. Abyssal's hull is ink-violet graphite (the heaviest value on screen: the incumbent); Tidewright's is green; Meridian is navy-slate and appears only on the far shore. Ember's locked heat is a thin vermilion.
- **Shapes.** A long horizontal panorama crossed by verticals (soundings, turbine towers, cast lines), one descending diagonal (the profile), vaulted bays, tapered current streaks, and one great arc (the season).
- **Colour relationships.** Values run from lightest sky, through light ground, to mid-tone water. The only darks are ink, the Hall's interior and Abyssal's hull. Warm horizon against cool water. Signal orange stays below ~5% of pixels and always means *ours*.
- **Type.** Schibsted Grotesk for all data and the ledger: a sturdy newspaper grotesk, neither Inter nor Space Grotesk. Newsreader italic for proper names in water (regions, vessels, models), following the cartographic convention that water features are italic. No uppercase tracking, no monospace, no numbering. Labels are cartographic: beside the thing, a hairline leader, never boxed.
- **Iconography.** Almost none: objects are drawn, not iconised. The only glyphs are the moon (turn), the fit glyph (model quality), lamps (compute units) and the plumb-line mark (menu).
- **Motion.** Everything moves at the speed of water. Currents streak slowly, the shimmer breathes, plume threads waver, the lantern on the headland breathes, gliders porpoise. Projections crossfade in 450 ms. The month's time-lapse is the one big motion moment of each turn.
- **Sound is part of the identity.** A sounding is a soft depth-sounder tick pitched by depth, so a survey *plays its harp*: shallow is high, the trench is a low single note. The month resolves as a chord when the shimmer collapses. The Hall hums with load; Abyssal's soundings have a darker timbre. Acoustics is one of the six data domains, so the game's sound is literally its data.

## 6. The ten systems

1. **Economic simulation.** The ledger is set into the bedrock under the home headland: cash as the largest numeral in the game, last moon's in and out, the cost breakdown (fleet, compute, crew and ops), standing and tier. Runway is an orange length along the moon arc ending at "cash runs dry", so solvency and deadlines share one timeline. Costs are attached to the objects that cause them (a hull, a bay) on hover, and income arrives as world change: a ghost turning solid adds a recurring line. Previews rewrite both: option B turns cash red at 4.40M and pulls the runway back to moon 19.
2. **Progression.** Two axes, both physical. *Depth*: the fleet's rated depth is a dashed line across the water (AUV-3 hangs below it, contact uncertain); upgrades lower it and the panorama reveals more. *Reach*: Ember Ridge is visible but locked at tier 3, known only through Meridian's old charts (a warm shimmer with no plumb lines). Tier-ups extend the world: new bays in the Hall, a lower frontier, new regions to the right.
3. **Exploration.** Exploring is dropping plumb lines into the shimmer. A region's state is legible at a glance: a dense comb with a crisp seabed (Shelf North), sparse lines with a swollen envelope (Corran Trench). Because the unknown is drawn as possibilities rather than hidden, the player chooses where uncertainty is most expensive. The payoff is an envelope collapsing onto something unexpected.
4. **Data acquisition.** Each of the six domains has its own layer. Bathymetry: plumb lines and the bright fringe they leave at the seabed. Currents: tapered streaks. Seabed composition: the patterned sediment band. Biology: schools. Weather: the sky above each region, measured by the glider swarm. Acoustics: sound (and a sound-speed line when zoomed in). Coverage figures appear on region focus. Data accumulates as sediment: each moon lays a thin stratum under the region where it was gathered, so the ground is the company's archive.
5. **AI model development.** A model is a lens on a layer. Its quality shows twice: in the layer itself (Tidewatch's streaks are crisp where it is trained and measured, dotted where it guesses; Bedrock fills unsampled sediment with faint guessed patterns) and in the fit glyph (the model's orange line over the world's ink line). A model still training draws only part of its line (Bedrock: 6 of 10, a dot where the line stops). Projections show the line that the choice would produce.
6. **GPU resources.** The Lantern Hall sits under the home shelf: four vaulted bays of sixteen lamps. Signal lamps are training, pale lamps serving, dark sockets idle. The fourth bay has a dashed wall because it is leased. Heat leaves through shafts and rises as a plume through the shelf water; more load means more plume. Leasing adds a dashed gallery; buying the 64-unit cluster means digging a new bay over two moons of scaffolding. Rebalancing means dragging lamps between bays. Spot price sits in the Hall's caption and in every option that touches it.
7. **Commercial contracts.** Every contract is a ghost of the client's intention, standing in the world where it would be built: four dashed turbines over Vesper Banks with monopiles reaching down to an unclassified seabed; a cable draped into Corran Trench along a seabed no one has charted; a cargo ghost on Halde's shipping lane. Deadlines and renewals hang as pennants from future moons. Winning solidifies the ghost; losing repaints it in the rival's colour.
8. **Rival companies.** They share your water. Abyssal's ink-violet harp is already sounding the east Banks; its tower on the far shore smokes with 128 new units; Tidewright's green workboat waits at the Halde sill; Meridian's dome holds the old charts. Market share is the far shore's skyline (small figures on focus). Every projection includes the rival's likely answer as a ghost move.
9. **Fleet operations.** Ships in profile on the surface, AUVs and gliders in the water. Each shows its job by its line: Petrel's cast line to the bottom and its survey track (solid for done, dotted for to-do, 4 of 8); Kittiwake under a refit gantry at the quay; AUV-3 below the rated-depth line with its acoustic link breaking up; twelve gliders drifting over the shelf. Orders are given by dragging a bow; maintenance and risk are visible states, not alerts.
10. **Turn-based decision-making.** The moon arc spans the sky: 36 moons, past ones as dots, future ones as open rings, the current moon a pale day-moon that is also the commit control. Deadlines hang from it, projections pin to it ("Bedrock 84%" on moon 16), and runway runs along it. A turn is a set of orders whose futures are visible before you let the moon go.

## 7. Staging the Vesper Banks decision

**Where it lives.** Directly beneath the Banks, inscribed in the bedrock, so the decision sits under the water it is about. Around it the world already sets the stakes: the consortium's four ghost turbines stand over the Banks; an orange *bid area* line hugs the Banks' seabed; the sediment band is classified in only three patches (38%), with Bedrock's faint guesses filling the dotted gaps; "Bedrock v2, training 6 of 10, heading for 74%" sits on the seabed with its half-drawn fit glyph; Abyssal's dark harp is already sounding the east of the Banks; and moon 17 carries the pennant "Vesper bid closes".

**The three options are three ways of seeing the Banks**: by ship (A), by compute (B), by trade (C). Each has a source object in the world (Petrel, the Lantern Hall, Tidewright's boat). Hover peeks at the future and click commits to it; the moon's ring starts to fill.

| | A · Send Petrel | B · Lease 32 units | C · Trade with Tidewright |
|---|---|---|---|
| **Ocean knowledge** | A dashed route from Halde to the Banks and a ghost Petrel there; a new white harp across the whole Banks; sediment gaps fill solid (seabed 38% → 66%) | Nothing new is seen: a fan of inference lines runs from the Hall to the Banks and fills the gaps with *hatched* guesses ("same 38% of seabed, guessed harder") | Green sample pins land in the gaps (38% → 63%, via Tidewright) |
| **Model accuracy** | Bedrock 84%, pinned to moon 16 on the arc | Bedrock 79–82%, pinned to moon 17, bid day (a coin flip) | Bedrock 83%, pinned to moon 16 |
| **Cash** | Unchanged | 4.82 → 4.40M in red; Hall grows a leased gallery of 32 lamps and a doubled plume | Payout 2.6M → 1.95M in red |
| **Timeline** | Halde survey track greys out ("paused two moons"); "18 shipping renewal" turns red, "at risk"; Tidewatch 81% → 79% by moon 17 | Runway arc shortens: cash runs dry at moon 19 instead of 21 | Unchanged |
| **Rival reaction** | Tidewright's ghost hull slides into the Halde gap ("Tidewright moves into Halde") | Abyssal's far tower: "Abyssal can outspend you here" | Exchange strands arc between Tidewright and the Banks; Halde's currents gain green streaks (now shared); Tidewright's tower grows, 9% → 13% |
| **Future turns** | Turbines turn solid: "likely yours, bid strong at moon 17" | Turbines stay ghosts | Turbines turn solid: "Tidewright takes 25% of the payout" |

After commit, the month plays: the arc advances, the chosen lines actually drop, the shimmer collapses as projected (or does not, if B's gamble fails), and the turbines on moon 17 either become Lantern Deep's or take on Abyssal's ink-violet.

## 8. Why it is not generic

- **Closest risk: the educational "ocean zones" poster.** Cross-sections are the native language of textbooks. Avoided by having no labelled light-zone bands, no cartoon fauna and no callout boxes, and by treating it as a landscape: atmosphere, a hazed far wall, aerial perspective with depth, slanted daylight, a world that runs past the frame, objects that move and respond to the player's choices.
- **Mini Metro / Mini Motorways** share the vector restraint. But Soundings is not a network diagram: it is a landscape with material, light, depth and drawn vessels.
- **Geological and architectural sections** lend a technique (the cut, the poché, strata), not an identity. No section drawing has plumb-line harps, uncertainty envelopes, ghost contracts or a moon arc.
- **Layered-silhouette atmosphere games (Alto's Odyssey)**: avoided by keeping precision hairlines that carry data instead of stacked painterly silhouettes.
- **Kingdom** (side-on strategy with a waterline): not pixel art, not a lane of units; here the water is the board and depth is the content.
- **§6 check.** No dark navy or cyan; no glass; the lilac is a depth tone in the water, not a UI gradient; the ground is cool mineral, not cream paper, and the serif appears only as italic names; no tracked uppercase, numbering, cards, KPI tiles, accent bars, floating shadowed panels or corner brackets; no grain (marine snow is about 150 sparse particles in the deep, kept as a judgement call); asymmetric composition. The breathing ring around AUV-3 is the one element a critic could call sonar-adjacent; it is a single status pulse, not a HUD motif.

## 9. How it could fail

1. **It may read as an illustration, not a game.** In a Steam capsule at thumbnail size a pale cross-section can be mistaken for a scientific infographic. The static frame depends on its vessels and projections to feel playable; motion (the month time-lapse, the harp's sound) would have to carry the trailer.
2. **A single transect is a thin map.** Lateral geography (coastlines, routes that cross, adjacency between regions that are not neighbours on the line) is lost. With 5 regions this is elegant; with 15 it becomes a long scroll, or needs branching side sections, which would dilute the clarity. The systems designer may find spatial strategy too linear.
3. **The bedrock can turn into a page.** The inscribed decision is a typographic column. If the design needs many simultaneous decisions, the ground becomes a document under a hero banner. The direction only works if decisions per moon stay few.
4. **Low contrast and small type.** Mid-light water under 11–12.5px labels is borderline for long sessions and poor monitors; at 1366×768 the effective size drops near 10px. Orange versus Tidewright's green needs shape coding for colour-blind players.
5. **Metaphor fatigue.** Moons for months, lamps for GPUs and ghosts for contracts can feel twee if overextended or if the vocabulary is not taught in the first minutes.
6. **Scale of the economy.** 64 lamps is legible; 640 needs aggregation (bays into halls into a warm district under the shore), which is designed here but not tested.
7. **Label density at the surface band.** Ships, rival labels, ghosts and pennants all compete in about 120 px of sky; production needs a label level-of-detail system.
8. **Technology.** Thousands of SVG hairlines are fine for a frame; the game would need Canvas or WebGL rendering.

## 10. Wild alternate: Marine Snow

The company lives *on the seabed* and the player looks up. The surface is a bright ceiling of moving light; ships, rivals and clients are silhouettes crossing it; everything the company learns drifts down as marine snow and settles into banks around its seabed station. Data stock is the depth of the drifts, models are the shapes the drifts are sculpted into, and compute is the warmth of a vent the company has tapped. It is luminous and genuinely unfamiliar, and it inverts who is watching whom. I rejected it as the main direction because the business world (clients, rivals, deadlines) would become backlit shapes at the top edge, and long sessions spent reading silhouettes upward are tiring. It is the strongest *title screen* idea I had, not the strongest board.
