# The Model Room · design

## Thesis

Lantern Deep sells a model of the ocean. So the board is the model: a large relief of the basin in the
company's model hall, the sea cast in tinted resin over a plaster sea floor, and every survey re-carves it. The player does not read about what the
company knows; they look at how finished the stone is.

- **Measured** ground is cut crisp and finished, and inlaid with the stone of its seabed class (sand,
  gravel, rock, mud). Data shared by Tidewright is inlaid with a green cast: you can see whose it is.
- **Modelled** ground is roughed out by the mill: tool-path ridges over the model's guess. The spacing of
  the ridges is the compute behind the model; the shape is the data. A finer cut over a wrong shape is
  still wrong, and option B looks exactly like that without a sentence: a fine cobalt hatch laid over
  the same coarse ridges.
- **Unknown** ground is raw cast stock, warm and matte, with the old chart's contours scribed faintly.

The hall around the table is the company. Light is time. Every consequence of a choice is an object
set where it would happen: a glass carriage on the rail, a client's model walking off the table, a
seal on the Banks, green discs lifted off a payout.

## Spatial model

One room, about 12 × 13 m, seen from where a person would stand.

- **The table** in the middle: a pale stone table carrying the relief block (3.6 × 2.25 m, north is
  the far side). Land is honed limestone, lighter and warmer than the water (not our product). The sea
  is a sheet of cast resin poured to sea level over the plaster sea floor: depth reads as colour
  (Beer-Lambert absorption, pale over the shelves, deep teal over the trench), the top surface is
  glossy with a sky reflection and a sun glint, and the block's cut faces show the resin in section
  with a pour line every 500 m of depth. At capsule size the block reads as "ocean model" first.
- **The near margin** (between you and the relief): the season rail (36 month ticks, a cobalt carriage
  carrying our cash as a stack of enamel discs, a quarter of a million each, and a cobalt rod ahead of it
  that is runway), the company nameplate (an enamel wedge with tier pins) and our share stack, the
  clients' commissioned scale models standing at the months their contracts are judged or renew with
  their fee stacked in front of them, and a gauge staff for each open matter (model accuracy staffs on a
  70-90% scale; data-need staffs on 0-100% with a rust shortfall segment).
- **Proposals** are laid where they act: a glass Petrel already sitting on Vesper Banks (A), glass racks
  standing in the empty bays (B), Tidewright's tray of sample cores at the rail by its month (C).
- **The rivals' bench** across the far side of the table: a long honed-stone bench; for each rival an
  enamel name wedge, their flagship as a scale model on clear stands, and a stack of discs for market
  share. Their pieces on the relief rise out of the resin where the sim puts them during the month.
- **The compute wall** behind: twelve low cabinets in pale enamel with aluminium pulls, nothing black
  and no LED bars. Load is light: each cabinet's frosted top glows from inside (cool for training, warm
  for serving, unlit when idle) and washes the plaster wall above it. Leased cabinets carry a band and
  a tag. Empty bays are outlines on the floor; option B stands four frosted-glass cabinets in them.
- **The projector bar** overhead: one projector per model, cobalt-ringed; it throws its light on the
  water the model is about (seen when you look up).
- **The gantry mill** parked at the east end of the table on its rails: a bridge mill with tapered
  aluminium side frames, a cable chain and a white enamel spindle with a cobalt band. It runs west to
  east when the month passes, drops its spindle where data landed, raises dust, and leaves freshly cut
  white only on ground measured this month.
- **The west windows** with the sea outside; the sun crosses the hall over the season.

Navigation is moving through that room: stand back, lean over, walk to the racks, turn to the bench,
crouch at the near edge, look up. Each view is a place a person would stand, reached by a key or by
clicking the thing you want to look at.

## Interaction model

- **What needs you** is said in place: the sim's `decision.title` stands over the Banks, the three
  proposals are named where they lie, and a one-line hint sits at the rail.
- **Hover** a proposal (or the Petrel), or Tab through them: its consequence is projected onto the relief
  as light and laid out as glass objects (below). Nothing is committed.
- **Pick up** (click or Enter): the piece lifts well clear (7.5 cm, against 2 cm for hover) and the other
  proposals step back. The Petrel rides her route line under the cursor; over the Banks the glass Petrel
  brightens as the drop zone. **Set down** on the Banks (let go of a drag, or click), click the held piece
  again, or press Enter: committed. Esc puts the piece back. Space never commits.
- **Committed** looks like ink: the glass pins in the rail and the seal on the Banks turn to enamel,
  the Petrel slides and settles onto the Banks, and a line at the carriage says "Committed · Backspace
  takes it back". Only Backspace takes it back, with a visible note. Esc never does.
- **Let the month pass**: hold Space, or press and hold the carriage, for 800 ms by the clock; a white
  sleeve fills round the carriage as you hold. Trying it before deciding pushes the carriage back, stirs
  the proposals and says "choose for Vesper first". The sun sweeps, the mill re-cuts, our tokens sail,
  rivals' new pieces rise from the resin, the carriage slides and its disc stack changes, and the sim's
  event text is laid where it happened. Space or a click during the month speeds it up six-fold; a second
  press ends it.

### Consequences as objects

Each look-ahead (`game.preview`, expected / low / high) is laid out in glass where it would happen, so
the three options differ with all text hidden:

| Where | What | A · Divert Petrel | B · Lease compute | C · Tidewright |
| --- | --- | --- | --- | --- |
| Rail | Glass carriage at the end month with the cash it would carry (discs), and a glass rod for the lowest runway in the look-ahead | 6.91M, rod 7.1 | 3.75M, rod 5.4 | 6.26M, rod 7.1 |
| Rail | Pins at the months consequences land: cobalt good, amber undercut, rust lost | 17 cobalt, 18 rust | 17 rust | 17 cobalt, 18 amber |
| Client margin | The Vesper fee (2.6M as discs) | glass cobalt | glass black (Abyssal's) | glass cobalt with Tidewright's 25% lifted off as green discs |
| Client margin | The Halde shipping model | walks off to the front edge, greyed, its ship gone from Halde | stays | stays (undercut) |
| Banks | Who sites the farm | glass turbines and a cobalt seal | Abyssal's hull and a black seal | glass turbines, a cobalt seal, Tidewright's green cores |
| Relief | Projected light | new survey lines, solid cobalt | fine hatch over the same coarse ridges, Banks only | cores and shared Halde currents in green |
| Halde | Rivals | Abyssal's ghost hull moves in | - | Tidewright's ghost boat |
| Bench | Share stacks | glass discs for gains, faded discs for losses (from `preview.final`) | | |

Committing keeps the layout and inks it (pins and seal to enamel). It stays until the siting is judged.
At month 17 the payoff is staged late in the month: the wind client's six turbines walk off its model
onto their sites on the Banks with cobalt transition pieces, a cobalt enamel seal is set down, the lid
lifts off Ember Ridge, then the nameplate gains its tier pin.

### The ten systems and where each lives

| System | Representation | Reached by |
| --- | --- | --- |
| 1. Fleet (vessels, AUVs, gliders, maintenance, loss risk) | Miniatures on the relief: Petrel and Kittiwake with A-frames, AUVs as capsules (aboard their carrier when not deployed), the glider swarm as a scatter; maintenance = hauled out of the water onto a cradle on the slipway by the port, labelled; lost = gone | F, or click a vessel |
| 2. Survey data (coverage by region and domain) | The carving itself: measured / modelled / raw, line density per region; Tidewright's data inlaid green | Overview; D or click a region for the per-domain coverage |
| 3. Models (accuracy, training, serving) | Projectors overhead; Tidewatch shows as moving current lines on the water, brighter with accuracy; Bedrock's tool-path spacing on modelled seabed | M, or click the projectors |
| 4. Compute (owned, leased, spot price, allocation) | Low enamel cabinets: frosted tops glow by role (cool training, warm serving, unlit idle) and wash the wall; leased cabinets banded; empty bays outlined | G, or click a cabinet |
| 5. Contracts and clients | Clients' scale models along the near edge at their month with their fee as discs; a gauge staff per open matter (our model's accuracy vs the bar vs a rival's mark, or a data need on 0-100% with the shortfall in rust and a rust collar when we cannot bid yet); won contracts set onto the relief (turbines on the Banks, the cable laid along Corran Trench) | C, or click a client's model or gauge |
| 6. Rivals | The bench: enamel plates, share stacks, last move; their tokens on the relief in daylight-legible colours (Abyssal near-black, Meridian ochre, Tidewright green) | R, or click a rival piece |
| 7. Money (cash, runway, costs, revenue) | The rail: carriage = month, its disc stack = cash (0.25M a disc), cobalt rod = runway; a glass carriage and rod where the look-ahead ends | K, or click the rail |
| 8. Progression (tiers, locked regions) | Nameplate with tier pins; frosted acrylic lid screwed down over locked ground (Ember Ridge), lifted when the tier is reached | P, or click the lid or nameplate |
| 9. Partnerships | Tidewright's core tray; cores laid on the Banks in their green; shared Halde currents lit green; their inlay stays green | Proposal C; visible on the relief afterwards |
| 10. Time and the decision at hand | The sun (season as a day), the carriage, the proposals laid on the table, the projected look-ahead | Overview; Space to pass a month |

## Identity

No logo. The identity is plaster, enamel and cobalt light in a bright, real room.

### Palette tokens

| Token | Hex | Meaning |
| --- | --- | --- |
| raw | `#d2ccc0` | Raw cast stock: unknown ground |
| rough | `#e9e5dc` | Roughed-out: modelled ground |
| finish | `#f3f2ee` | Finished, measured ground |
| sand / gravel / rock / mud | `#e2d6bd` / `#b4b2ab` / `#91949a` / `#b3a797` | Seabed class inlay on measured ground |
| land | `#a69d8e` | Honed limestone: land, not our product |
| resin | `#e4f1f0` tint, scatter `#285868`, absorption (16, 9.2, 7.2) per table metre | The sea: depth as colour |
| graphite | `#55575c` | Scribed prior contours, engraved names |
| cobalt (enamel) | `#1d45c4` | Ours: our tokens and pieces |
| cobalt (light) | `#2a55e8`, ink `#1d3fb4` | Ours, projected: look-ahead light and its text |
| abyssal | `#141518` | Abyssal Analytics |
| tide | `#0e7f52` | Tidewright (and data that came from them) |
| meridian | `#c08a16` | Meridian Hydrographic |
| warn | `#b4441c` | A loss in the look-ahead |
| plaster / floor | `#cfc9be` / `#958f86` | The hall |
| table / mat | `#4b4946` / `#d3cfc6` | The table and the near-margin mat |
| cabinet | pale enamel `#ebe8e2`, aluminium pulls | Compute, owned and leased (band and tag) |
| training / serving | `rgb(150,175,255)` / `rgb(255,222,176)` | Compute load, as light in the frosted tops and on the wall |
| amber / rust | `#c98a1c` / `#b4441c` | Undercut / lost or short, on pins, collars, shortfall segments |

### Type

One family: **Mona Sans** (variable width and weight, SIL OFL), latin woff2 only, own @font-face.
Set as labels on the room with a soft halo of the room's own light, no boxes and no leaders. Scale at
1920×1080: cash 30 px weight 620 width 86%; company name 18 px weight 700 width 112%; labels 16 px
weight 520 with titles at 640; sublines and rows 14 px weight 480. Engraved region names are cut into the
plaster by the relief shader (uppercase, tracked, weight 640) and vanish with the rest of the text in
`notext`.

### Materials

Plaster (matte, warm) for the sea floor, finished plaster (satin), honed limestone for land, cast resin
for the sea (glossy top, tinted section), vitreous enamel with clearcoat for tokens, cabinets and
discs, anodised aluminium for the mill, rail and lid frame, frosted acrylic for the lid and the
proposals, glass for every "if" object, pale stone for the table and the bench.

### Light

A single sun through the west windows, its elevation and colour per month (cool morning at month 1,
neutral noon, warm late afternoon at month 36); soft PCF shadows with long shadows early and late; a
dim sky fill; a room environment map at low intensity; neutral tone mapping. Projected light is the
only coloured light and always means "if": cobalt for ours, green for Tidewright's.

### Iconography and assets (all modelled in code)

Vessels with hull, deckhouse, bridge, funnel, A-frame; AUVs; glider swarm; rivals' vessels in their
enamel; clients' models (turbine cluster, cable drum, container ship, pilot boat, turbine, lander,
trawler); gauge staffs with markers; season rail, carriage with disc stack, runway rod, rail pins,
seals; nameplate wedge with tier pins; rival name wedges and flagship models on stands; core tray and
cores; lid in an aluminium frame with posts and bolts; projectors; enamel cabinets; a bridge mill with
cable chain and spindle. The moving hand is gone. No images, no icon fonts, no emoji.

### Motion and sound intent

- Hover: a piece lifts 2 cm in 110 ms; the projection fades in. Pick up: 7 cm, cursor becomes a hand.
- Commit: the Petrel slides 650 ms to the Banks and settles; pins pop up out of the rail (320 ms).
- Passing a month (7 s; Space or click: six times faster; again: done): sun slides; the gantry runs west
  to east, its spindle drops where a column changed and dust rises; behind it the newly measured ground
  flashes white and settles to the new cut; tokens sail; rivals' new pieces rise out of the resin; the
  carriage slides and its discs change. A won siting is staged in the last third: turbines walk from the
  client's model to the Banks one after another, the seal lands, the lid lifts away, the tier pin goes in.
- Sound (not built): the room tone of a quiet hall; a soft ceramic click when a token is set down; the
  mill's spindle whine rising and falling as it crosses changed ground; a rack fan rise when you lease;
  the turn of a page of paper never.

## Refusals

- No paper, parchment, wood, brass or vintage instruments; no cosy diorama props.
- No dark room lit by screens and no holograms: the room is daylit, and projected light is only ever
  shown on plaster.
- No off-white-paper + sea-glass + vermilion phase-1 look; hairline annotation is not the main text device.
- No KPI tiles, card grids, progress bars for models or compute, floating panels over a map, chart
  strip as sky, lettered A/B/C option column, near-black pill button.
- No low-poly faceting: the relief is a 512×320 mesh with per-pixel normals from a 1024×640 field.
- None of the banned fonts.

## Mechanics proposals for the Director (not built)

0. **Proposals that cannot be afforded.** The insufficient state is built for the Corran cable bid
   (data short of the need). An unaffordable proposal needs the sim to offer one: for example the 64-unit
   cluster as a laid-out proposal in the empty bays, refused with the carriage's disc stack shown short
   of its price when cash is below it.

1. **Survey orders on a region.** Clicking a region already frames it; let the player lay a survey
   line (a string between two pins) for a vessel to run, costing vessel-months. Needs an `assign` action
   with a chosen domain the sim already has; only the UI is missing.
2. **Training focus as a physical dial on the projector.** The sim has `focus`; exposing it outside the
   Vesper decision would make Bedrock's tool-path spacing a thing the player tunes every month.
3. **Contract offers as clients' models arriving at the margin.** New opportunities would be set down at
   the table edge by a colleague; bidding = placing our token beside the model.
4. **Rival intelligence as partial visibility.** Rival pieces could be shown only where we have recent
   data (they appear in measured water, are ghosted in modelled water), rewarding coverage.
5. **Physical consequence of loss.** A lost AUV leaves an empty cradle on its carrier for the rest of
   the season, which costs nothing mechanically but keeps the memory on the table.
