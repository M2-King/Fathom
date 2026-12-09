# The Model Room · design

## Thesis

Lantern Deep sells a model of the ocean. So the board is the model: a large plaster relief of the basin
in the company's model hall, and every survey re-carves it. The player does not read about what the
company knows; they look at how finished the stone is.

- **Measured** ground is cut crisp and finished, and inlaid with the stone of its seabed class (sand,
  gravel, rock, mud). Data shared by Tidewright is inlaid with a green cast: you can see whose it is.
- **Modelled** ground is roughed out by the mill: tool-path ridges over the model's guess. The spacing of
  the ridges is the compute behind the model; the shape is the data. A finer cut over a wrong shape is
  still wrong, and option B looks exactly like that without a sentence: a fine cobalt hatch laid over
  the same coarse ridges.
- **Unknown** ground is raw cast stock, warm and matte, with the old chart's contours scribed faintly.

The hall around the table is the company. Light is time. The hand on the table is the player's.

## Spatial model

One room, about 12 × 13 m, seen from where a person would stand.

- **The table** in the middle: a dark steel-grey table carrying the relief block (3.6 × 2.25 m, north
  is the far side). Land is honed dark stone (not our product); the sea floor is plaster.
- **The near margin** (between you and the relief), on a pale linoleum mat: the season rail (36 month
  ticks, a cobalt carriage that is cash, a cobalt rod ahead of it that is runway), the company nameplate
  with tier pins, our enamel token, the clients' commissioned scale models standing at the months their
  contracts are judged or renew, and a deadline gauge staff for each open matter.
- **Proposals** are laid where they act: a glass Petrel already sitting on Vesper Banks (A), glass racks
  standing in the empty bays (B), Tidewright's tray of sample cores at the rail by its month (C).
- **The rivals' bench** across the far side of the table: a pale stone bench with each rival's enamel
  plate and a stack of discs for market share. Their pieces on the relief are set from that bench by an
  unseen colleague's hand during the month.
- **The compute wall** behind: twelve bays of pale cabinets with smoked doors; each sled glows cobalt
  while training, warm white while serving, dark when idle. Leased racks are greyer with a band and a
  tag. Empty bays are outlines on the floor.
- **The projector bar** overhead: one projector per model, cobalt-ringed; it throws its light on the
  water the model is about (seen when you look up).
- **The gantry mill** parked at the east end of the table on its rails; it runs west to east when the
  month passes and re-cuts the relief where data landed.
- **The west windows** with the sea outside; the sun crosses the hall over the season.

Navigation is moving through that room: stand back, lean over, walk to the racks, turn to the bench,
crouch at the near edge, look up. Each view is a place a person would stand, reached by a key or by
clicking the thing you want to look at.

## Interaction model

- **Hover** a proposal (or the Petrel): its consequence is projected onto the relief as light, and the
  gauges, rail and rival tokens move to the sim's look-ahead. Nothing is committed.
- **Pick up** (click): the piece lifts, the cursor becomes a grabbing hand. **Set down** on the Banks or
  click it again: committed. Backspace takes it back.
- **Let the hour pass**: hold Space or press and hold the carriage. The sun sweeps, the gantry runs and
  re-cuts columns where measurements landed, our tokens sail, a hand's shadow crosses the table and moves
  rivals' pieces, the carriage slides to the next month and the cash counts. The sim's event text is laid
  on the relief where it happened.

### The ten systems and where each lives

| System | Representation | Reached by |
| --- | --- | --- |
| 1. Fleet (vessels, AUVs, gliders, maintenance, loss risk) | Miniatures on the relief: Petrel and Kittiwake with A-frames, AUVs as capsules (aboard their carrier when not deployed), the glider swarm as a scatter; maintenance = vessel in a cradle at the quay; lost = gone | F, or click a vessel |
| 2. Survey data (coverage by region and domain) | The carving itself: measured / modelled / raw, line density per region; Tidewright's data inlaid green | Overview; D or click a region for the per-domain coverage |
| 3. Models (accuracy, training, serving) | Projectors overhead; Tidewatch shows as moving current lines on the water, brighter with accuracy; Bedrock's tool-path spacing on modelled seabed | M, or click the projectors |
| 4. Compute (owned, leased, spot price, allocation) | The rack wall: sleds lit by role, leased racks banded, empty bays outlined, crown vents warm with load | G, or click a rack |
| 5. Contracts and clients | Clients' scale models along the near edge at their month; a gauge staff per bid (our model's accuracy vs the bar vs a rival's mark); won contracts set onto the relief (turbines on the Banks, the cable laid along Corran Trench) | C, or click a client's model or gauge |
| 6. Rivals | The bench: enamel plates, share stacks, last move; their tokens on the relief in daylight-legible colours (Abyssal near-black, Meridian ochre, Tidewright green) | R, or click a rival piece |
| 7. Money (cash, runway, costs, revenue) | The rail: carriage = cash and month, cobalt rod = runway, look-ahead cash where the preview ends | K, or click the rail |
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
| land | `#7a756d` | Honed basalt: land, not our product |
| graphite | `#55575c` | Scribed prior contours, engraved names |
| cobalt (enamel) | `#1d45c4` | Ours: our tokens and pieces |
| cobalt (light) | `#2a55e8`, ink `#1d3fb4` | Ours, projected: look-ahead light and its text |
| abyssal | `#141518` | Abyssal Analytics |
| tide | `#0e7f52` | Tidewright (and data that came from them) |
| meridian | `#c08a16` | Meridian Hydrographic |
| warn | `#b4441c` | A loss in the look-ahead |
| plaster / floor | `#cfc9be` / `#958f86` | The hall |
| table / mat | `#4b4946` / `#d3cfc6` | The table and the near-margin mat |
| rack / leased | `#e7e5e0` / `#c9c6bf` | Owned and leased cabinets |
| training / serving | `rgb(80,120,255)` / `rgb(255,228,186)` | Compute by role, behind smoked glass |

### Type

One family: **Mona Sans** (variable width and weight, SIL OFL), latin woff2 only, own @font-face.
Set as labels on the room with a soft halo of the room's own light, no boxes and no leaders. Scale at
1920×1080: cash 30 px weight 620 width 86%; company name 18 px weight 700 width 112%; labels 16 px
weight 520 with titles at 640; sublines and rows 14 px weight 480. Engraved region names are cut into the
plaster by the relief shader (uppercase, tracked, weight 640) and vanish with the rest of the text in
`notext`.

### Materials

Plaster (matte, warm), finished plaster (satin), honed basalt, vitreous enamel with clearcoat for
tokens, anodised aluminium for the gantry and lid posts, frosted acrylic for the lid and proposals,
smoked glass rack doors, painted steel table.

### Light

A single sun through the west windows, its elevation and colour per month (cool morning at month 1,
neutral noon, warm late afternoon at month 36); soft PCF shadows with long shadows early and late; a
dim sky fill; a room environment map at low intensity; neutral tone mapping. Projected light is the
only coloured light and always means "if": cobalt for ours, green for Tidewright's.

### Iconography and assets (all modelled in code)

Vessels with hull, deckhouse, bridge, funnel, A-frame; AUVs; glider swarm; rivals' vessels in their
enamel; clients' models (turbine cluster, cable drum, container ship, pilot boat, turbine, lander,
trawler); gauge staffs with markers; season rail, carriage, runway rod; nameplate with tier pins; core
tray and cores; lid with posts and bolts; projectors; racks; gantry with spindle; a hand-and-sleeve
shadow caster. No images, no icon fonts, no emoji.

### Motion and sound intent

- Hover: a piece lifts 2 cm in 110 ms; the projection fades in. Pick up: 7 cm, cursor becomes a hand.
- Passing a month (7 s): sun slides; the gantry runs west to east, its spindle drops where a
  column changed and the plaster dust rises; the surface behind it switches to the new cut; tokens sail
  with a slight lift; a hand's shadow crosses to move rivals' pieces; the carriage slides and the cash
  counts.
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
