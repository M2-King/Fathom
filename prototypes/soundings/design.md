# Soundings — design

## Thesis

Progress is descent. Knowledge is measurement drawn in the water. The company's work is to
replace a shared, smooth guess about the seabed with soundings, and every system in the
game shows up as something hanging, falling or resting in one cut through the basin.

## Spatial model

- **The section.** The main view is a cross-section of a real 2D heightfield (520 × 300 km),
  cut along a line from the lantern at home. Above the waterline: hulls, the client's
  infrastructure, clouds whose crispness is our weather coverage, and the sky with the
  season's moon arc. Below: the water (aerial perspective — depth reads as distance, not
  darkness: turquoise to lavender), the seabed, and the stone the hall is cut into, which
  darkens with depth to a basalt value anchor in the lower left.
- **The cut swings.** The section is the lantern's beam. Pull back (wheel out, Tab) and the
  basin lies below you as a plan. Drag on the water to swing the beam, click a region to aim
  it, wheel in: the plan turns until the beam lies level and tips away into the new section.
  Swinging to 0.42 rad crosses the Hook, which rises out of the water mid-frame, and reaches
  Orme Deep — the geography is real, not a backdrop.
- **Known and unknown.** Measured seabed is crisp; unmeasured seabed is a band of
  candidate profiles drawn from a posterior conditioned on the soundings (Gaussian
  process, Matheron's rule). The band breathes: two independent posterior draws are mixed
  by cos/sin over time, which keeps every frame a valid sample. When the month passes,
  new soundings fall and the band collapses onto them.
- **Time is the sky.** The moon arc is a lens. The present stands at a fixed point. The
  next eight moons are spread wide, and past and far future are compressed. The sky holds
  three things only:
  - the moon arc;
  - the runway rope, laid along the arc to the moon the cash runs dry;
  - a pendant hung from each dated moon: a small plumb for an open matter, an X for one we
    would lose.

  No chart lives in the sky.
- **The race is in the water.** Each open matter is a plumb device standing in the water
  over the place it is about:
  - a mast at Vesper Banks for the wind-farm bid;
  - a buoy at Halde Strait for the shipping renewal;
  - a buoy over Corran Trench for the cable.

  The client's mark is a white bar on the device. Each contender's bob hangs on its own
  line from the device, at 8 px per accuracy point: Bedrock is our orange teardrop, Tidewatch is
  hollow, Abyssal a graphite diamond, Meridian a slate square. A bob that passes below the
  mark clears it, so deeper is better, as with a sounding. A ring marks who leads on the
  day. The positions are the sim's figures at the deadline, read from `game.preview`. A
  pencilled order re-hangs the bobs at the figures its preview gives. The no-text frame
  therefore still shows who clears the mark at 17: the bob below the bar, with the ring. Devices clamp above the seabed, and no terrain crosses them.
- **The company is the Hall, and it grows.** Lantern Hall is cut into the stone under home.
  - Level 1 is the compute gallery, one bay per 16 units.
  - Level 2 is the core store, with shelves of cores from every grab we have taken.
  - Each further tier digs one more gallery, reached by a lift shaft from the lantern. The
    next gallery is pegged out in chalk; a tier reached opens it with work lamps.

  As the company grows the bays pack tighter rather than spreading under the Banks.
  - At moon 14 the Hall has its compute gallery and the core store, with the tier-3 gallery
    pegged out.
  - In the moon-26 state, eight bays fill the gallery, the tier-3 gallery is dug and lit,
    and four of our hulls are at sea.

  Inert stone stays under a quarter of the overview: about 23% at moon 14.
- **A won contract changes the world at scale.** Client infrastructure stands as ghosts
  until won. On bid day the time-lapse:
  1. lowers the bobs onto the sim's final figures;
  2. rings the winner and pins the note;
  3. fades the device;
  4. raises the farm: four turbines on the cut, two more rows behind it, and a crew boat
     working them;
  5. extends the rope by the payout.

  Losing leaves the farm graphite, in Abyssal's colour.
- **Locked water has its own material.** Ember Ridge, locked until a tier the sim names, is
  covered by a warm, matte, hatched veil. It is distinct from unknown water, which
  shimmers: the veil hides both the shimmer and the seabed's guess. When the tier is reached
  the veil lifts, and the ridge and its vent plume are surveyable like any other water.

## Interaction model

There is no panel. Every order is given on the object that will carry it.

- **Pencil.** A first act pencils the order. Its consequences are drawn into the world from
  `game.preview`, in graphite with dashed lines: a ghost hull, grabs and sediment, the
  devices re-hung, the rope re-laid.
- **Ink.** A second act on the same object inks it in solid orange. Ink stays until it is
  withdrawn; withdrawing replays the remaining orders, so the others survive.
- **Month end.** Holding the moon inks whatever is still pencilled, then passes the month
  as a time-lapse. A click or Space skips the lapse. Pencils clear at month end.
- **Hover.** Hover is transient: a preset caption previews while the pointer is on it, then
  restores your own pencil.
- **Captions.** Every hover caption is computed from the sim.

| System | Where it lives | Acts on it (its door) |
| --- | --- | --- |
| Fleet | hulls at the surface of the section; top-down hulls and routes in the plan | drag Petrel's bow to the Banks; drag the stay grip on the moon arc (1 to 4 moons); click Skua to recall it; in the plan, drag any hull glyph onto a region; Kittiwake in refit refuses |
| Survey data (six domains) | bathymetry: plumb lines with dot feet; seabed: sediment band, crisp where grabbed; currents: streaks (measured solid, Tidewatch's guesses dotted); biology: stipple clouds (Shoal's guesses dashed); acoustics: refracted ray arcs; weather: cloud crispness | click a region's water: the data view names each domain at its own mark with its coverage |
| Models | where they act: Bedrock's guessed sediment bands, Tidewatch's dotted currents, Shoal's dashed fish ellipses; Bedrock's bob on the Banks mast | click the Banks mast for the models view; there, click a model's water to pencil focusing training on it, and again to ink |
| Compute | Lantern Hall: lamps per unit, orange training, white serving, grey idle; heat plumes rise through the shelf water | click the Hall for its view. There, click a training bay to move eight lamps to serving, or a serving or dark bay to bring them to training (allocate); the pencil relights the bays. Click the closed bays to lease (B); click the pegged-out rock to dig a bay, hatched red when we cannot pay |
| Money | the runway rope on the moon arc; a payout extends it from its deadline | click the rope: the money view draws each flow from its source to the lantern |
| Contracts | client infrastructure as ghosts that solidify when won: turbines on the Banks, the cargo ship on the Halde lane, a dashed cable over Corran; the race devices in the water below them | click the turbines or the Halde and Corran buoys for the contracts view; click the cable to pencil a bid; plan contracts lens |
| Rivals | Abyssal's graphite survey ship with multibeam fans; Tidewright's green workboat; Meridian far on the trench; their bobs on the devices | click Abyssal's hull; hail Tidewright (C); plan rivals lens |
| Progression | the Hall's levels; Ember's veil | click the pegged-out gallery or Ember: the progression view names the tier, the open galleries and the next one, and what this month's order does toward it, read from the preview's events |
| Events | pinned to the object they happened to, after the time-lapse | notes; no log panel |
| Time | the moon | press and hold the moon or Space |

Esc clears the pencil, otherwise it comes home. A deliberate wheel-out at full view pulls
back to the plan. Every object view has a key (see the README).

The three answers to the month's question are presets of these acts, each with a
two-line caption at its object:
- drag Petrel to the Banks (A);
- open the leased bays (B);
- hail Tidewright (C).

Custom stays come from the stay grip. Other orders (allocate, focus, recall, bid, dig)
come from their objects.

## Identity

### Palette (tokens in `src/palette.js`)

| Token | Hex | Meaning |
| --- | --- | --- |
| skyZenith / skyMid / skyHorizon | #bfd5e4 / #d8e6ec / #f1e5d3 | daylight sky, warm at the horizon |
| sunGlow | #fff3dc | the light comes from home (upper left) |
| surface / shallow / mid | #c6ece2 / #a3d8cf / #8fbfca | water by depth: near |
| deep / abyss / haze | #93a9cc / #ada7d6 / #cdc7e6 | water by depth: far (lighter cool, never black) |
| cap / stone1 / stone2 / stone3 | #e6e1d4 / #cfc7b8 / #a89f91 / #7a7270 | the cut stone, darkening with depth |
| anchor / anchorDeep | #4a4552 / #36323f | basalt: the single dark value anchor |
| land / landShade | #ddd6c6 / #b9b09d | land in plan; headlands in section |
| ink / ink2 / ink3 | #22303f / #46546a / #6c7889 | text, plumb lines, arcs |
| paper | #fbfaf6 | label halos |
| ours / oursDeep / oursLight | #e4572e / #b8401f / #f2a07c | everything that is ours: hulls, threads, the rope, lamps (kept under ~5% of pixels) |
| lampWarm / lampTrain | #ffd59a / #ff9a4d | the lantern's light, training lamps |
| abyssal / abyssalLight | #3b3350 / #776d93 | Abyssal: graphite |
| tidewright / tidewrightLight | #2e7a58 / #7fb79a | Tidewright: sea green |
| meridian | #4a5d79 | Meridian: slate |
| warn | #a8322b | lost, at risk, refused |
| sediment fills | sand #e8d9b2, gravel #d9d2c2, mud #c9c4bb, rock #bdb8b2, basalt #a9a1a3 | seabed classes, each with its own mark pattern |

### Type

Schibsted Grotesk 400/500/600 for figures and plain labels (tabular numerals); Newsreader
italic 400 for proper names — regions, hulls, models, rivals, the moon. Scale: 14 px
floor (sub-lines, captions), 17 px names, 20 px the moon, 24 px region names in water,
17 px cash. No numeral larger than 17 px anywhere; no headline.

Tabular numerals apply only to figures. Every label sits on a crisp 1 to 2 px outline of
paper, a cartographic halo, so it reads across lines and water. The label layer samples
the stone drawn under each label. On dark stone the label turns light and its outline
dark, so contrast stays at least 4.5:1 wherever it lands. Critical labels are forced and
never dropped: cash, the company, the moon, the presets and dated matters. Rival notes pin
to the rival's hull. Toasts sit in the sky, under the moon.

### Materials and light

Matte enamel hulls with a submerged part seen through cut water; stone with soft strata
hairlines; water with light shafts from the upper left; clouds flat-based and crisp where
weather is measured, blurred haze where not. One light source, the sun over home; the
lantern adds a warm glow. The hall is lit from inside in the stone's own value range.

### Iconography and assets (all drawn in code)

Survey vessel (A-frame, crane), big survey ship, Abyssal's survey ship with multibeam
gondola, Tidewright's workboat, Meridian's ship, cargo ship, pilot boat, AUV, glider,
turbine (ghost / likely / ours / theirs), lighthouse, hall bay (owned / leased / offer /
cluster dig), quay crane for refit, plumb bob, grab sampler, multibeam fan, lead-line cross,
moon with phase, the rope, the datum, threads (solid, dashed, barbed), bobs (round ours,
hollow Tidewatch, diamond Abyssal, square Meridian), the race mast and buoys with their
mark bars and the winner's ring, the deadline pendants, Ember's veil, the Hall's galleries,
core store and lift shaft, the chalk-pegged dig, and the red hatch for a site we cannot pay
for. No icon set, no emoji, no images.

### Motion and sound intent

Motion:
- hulls bob and roll slightly;
- plumes rise from the Hall;
- the shimmer breathes slowly, on about a 9 s cycle;
- currents drift;
- the moon's fill ring grows while it is held.

The time-lapse is about six seconds. Hulls sail first, then soundings and grab samplers
fall in order along the cut, and the shimmer settles. Then the race devices take the new
month's figures.

On bid day the devices land on the sim's result and the winner is ringed. The device then
fades as the farm rises and the rope extends. Events pin to their objects at the end.

Sound (not built):
- a low swell bed;
- a soft wooden tick for each sounding landing;
- the moon hold as a rising tone that resolves on release;
- no alert sounds: risk is told by the warn colour on the object.

## Refusals

No panel, card, tile, list of options, KPI, progress bar, kicker or headline. No dark
navy box with lights. No chart strip in the sky: the sky holds the moon arc, the rope and
dated pendants; the race is a plumb device in the water. No whale, no fathom ruler, no
ornamental fauna. No floating panels over the map; the plan carries cartographic labels only. No text on canvas: every
word is in the label layer, which places labels by priority and drops what collides.

## Mechanics proposals (not built)

- **B as bay doors.** The lease is one 32-unit preset in the sim. Proposal: the offered
  block becomes one to three bays of 16 units at a per-bay price, so the bay doors become a
  grip. Drag the doors open over one, two or three bays, and the Banks device re-hangs
  Bedrock for each. This needs a `lease` action with a unit count.
- **Abyssal reacts to B.** In the sim, the lease changes only our own figures. Proposal: a
  rival response to our compute, such as Abyssal leasing from the same yard, so that B has
  a cost beyond money that can be drawn on Abyssal's hull.
- **Stay as a real choice.** The sim takes `turns` on `assign`, so a stay of 3 or 4 moons
  is playable through the grip. Proposal: a longer stay at the Banks raises seabed coverage
  with diminishing returns, so the grip is a trade with Halde and not only time.
- **Sections as places.** Each named cut could hold a standing interest, such as a client's
  cable or a rival's survey, so that swinging the beam is part of the plan and not only
  viewing.
- **Acoustics with a buyer.** Acoustic coverage is drawn but nothing needs it. A navy or
  cable client that needs sound-speed profiles would give it a race of its own.
- **Abyssal's line from their own state.** The incumbent's bob is placed by a
  presentation-only mapping between now and the bid. A sim field for their accuracy by
  month would remove it.
