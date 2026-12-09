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
- **Time is the sky.** The moon arc is a lens: the present stands at a fixed point, the next
  eight moons are spread wide, past and far future compress. Deadlines hang from their moons
  as plumb lines. A white datum — the client's mark — runs from now to the last open date.
  Every projection is a thread that must reach below the mark by its moon: deeper is better,
  in the sky as in the sea.

## Interaction model

There is no panel. Orders are given on the object that will carry them; a pencilled order
draws its consequences into the world and the sky (from `game.preview`), and inking it
commits it. Holding the moon passes the month.

| System | Where it lives | How it is reached and acted on |
| --- | --- | --- |
| Fleet | hulls at the surface of the section; top-down hulls and routes in the plan | drag Petrel's bow to the Banks; hover a hull for state; Kittiwake in refit refuses; plan fleet lens (`f`) |
| Survey data (six domains) | bathymetry: plumb lines with dot feet; seabed: sediment band with crisp patterns where grabbed; currents: streaks (measured solid, Tidewatch's guesses dotted); biology: stipple clouds (Shoal's guesses as dashed ellipses); acoustics: refracted ray arcs, count by coverage; weather: cloud crispness | data view (`d`) names each domain at its own mark with its coverage |
| Models | where they act: Bedrock's guessed sediment bands (faint, sometimes wrong at 1 − accuracy), Tidewatch's dotted currents, Shoal's dashed fish ellipses; labels at the water they serve | models view (`m`); Bedrock's thread in the sky |
| Compute | Lantern Hall, bays cut into the stone under the home shelf; lamps per unit: orange training, white serving, grey idle; heat plumes rise through the shelf water | click the closed bays to lease (B); click the pegged-out rock to dig a bay (buyCluster); compute view (`g`) |
| Money | the runway: an orange rope laid along the moon arc to the moon the cash runs dry; a pencilled order lengthens or cuts it; a payout extends it from the deadline | money view (`w`) draws each revenue and cost from its source (client hulls, hall, fleet, people) to the lantern |
| Contracts | client infrastructure as ghosts that solidify when won: four turbines on the Banks, the cargo ship on the Halde lane, a dashed cable over Corran, a pilot boat at home; their dates hang in the sky | click the cable to bid; plan contracts lens (`c`) |
| Rivals | Abyssal's graphite survey ship with multibeam fans (their soundings are fans, ours are plumb lines; Meridian's are lead-line crosses); Tidewright's green workboat; Meridian far on the trench; Abyssal's barbed thread in the race | hail Tidewright (C); hover Abyssal; plan rivals lens (`r`) |
| Progression | tier and standing under the lantern; locked water labelled "opens at tier 3" and drawn without survey | reached by winning; Ember opens in place |
| Events | pinned to the object they happened to, after the time-lapse | appear as notes; no log panel |
| Time | the moon: hold it to let the month pass; the time-lapse sails hulls, drops plumbs and grab samplers, collapses the shimmer, and solidifies or fades the client's ghosts | press and hold the moon or Space |

The three answers to the month's question are presets of these acts, each with a
two-line caption at its object: drag Petrel to the Banks (A), open the leased bays (B),
hail Tidewright (C). Custom stays are made by dragging the stay grip on the moon arc.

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
hollow Tidewatch, diamond Abyssal, square Meridian). No icon set, no emoji, no images.

### Motion and sound intent

Motion: hulls bob and roll slightly; plumes rise from the hall; shimmer breathes slowly
(about a 9 s cycle); currents drift; the moon's ready ring pulses gently. The time-lapse is
about six seconds: hulls sail first, then soundings and grab samplers fall in order along
the cut, the shimmer settles, the race re-forms with the new month, then events pin to
their objects. Sound (not built): a low swell bed; a soft wooden tick for each sounding
landing; the moon hold as a rising tone that resolves on release; no alert sounds — risk is
told by the warn colour on the object.

## Refusals

No panel, card, tile, list of options, KPI, progress bar, kicker or headline. No dark
navy box with lights. No chart strip in the sky: the sky's lines are plumb lines and
threads hung from moons. No whale, no fathom ruler, no ornamental fauna. No floating
panels over the map; the plan carries cartographic labels only. No text on canvas: every
word is in the label layer, which places labels by priority and drops what collides.

## Mechanics proposals (not built)

- **Stay as a real choice.** The sim takes `turns` on `assign`; a stay of 3 or 4 moons is
  already playable through the grip. Proposal: let a longer stay at the Banks raise seabed
  coverage with diminishing returns, so the grip is a trade with Halde, not just time.
- **Sections as places.** Each named cut could hold a standing interest (a client's cable,
  a rival's survey) so swinging the beam is part of the plan, not only viewing.
- **Acoustics with a buyer.** Acoustic coverage is drawn but nothing needs it; a navy or
  cable client needing sound-speed profiles would give it a race of its own.
- **Abyssal's line from their own state.** The incumbent's thread is presentation-only
  between now and the bid; a sim field for their accuracy by month would remove that.
