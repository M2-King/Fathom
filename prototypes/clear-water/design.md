# Clear Water: design

*Prototype · simulated data. Every number comes from the shared sim; this document
describes how it is shown.*

## 1. Thesis

The sea is real, lit by full daylight, and what the company knows is **how clear the
water is**.

- **Surveyed water** is glass. You see the actual seabed through it, with caustics
  moving on the sand: the company has been there and measured it.
- **Modelled water** is a guess drawn on the seabed: soft, slightly milky, shimmering in
  bands, and wavering in place. It is also slightly *wrong*: the guessed sand bars sit a
  little to one side of where the true ones are. As a model's accuracy rises, the veil
  thins, the waver stops and the guess slides into register with the truth.
- **Unknown water** is opaque, matte **pewter**: no hue of its own, no seabed, no caustics,
  no depth cue, only a flat broad sheen of the sky. Nothing is hidden on the surface (the
  islands, the hulls and the rivals are all there), but you cannot see down. Colour
  (turquoise to ultramarine) belongs only to water we have seen into, so unknown can never
  be read as "deep". (The first build made unknown water deep blue; the reviews showed
  that players read it as depth, not ignorance.)
- **Closed water** (Ember Ridge, until tier 3) is darker slate, hatched in chart magenta
  every 80 m with a magenta limit line, the way a chart marks a restricted area. Hatch and
  line lift when the ridge opens.
- **Known deep water** stays clear: dark, saturated blue with its floor faint far below.
- Where measured water meets the rest, a crisp **pale-gold clarity front** is drawn, with
  a darker lip on the unknown side, so the clear water reads as cut into the opaque sea.

Lantern Deep's business is turning blue water clear. Everything else (ships, GPUs,
contracts, rivals, money) is shown by what it does to the water or where it sits on it.

**The Option B trap, without text.** Renting GPUs to brute-force Bedrock makes the guess
on Vesper Banks *more vivid and more confident*: the veil lifts, the waver stops, and the
half of the Banks with no seabed samples turns **amber**, saturated and drawn with crisp
isobaths every 4 m, as a model trained hard draws its picture. But it is not truer: the
floor it draws sits 170 m off the real one, because no new survey data went in. Option A, by contrast, draws the Banks in
yellow survey pencil: the future water shown actually clear, in its real place. Seen side
by side, B looks like a crisper picture and A looks like the actual seabed. That is the
whole argument of the decision, made of water.

**Rivals see the sea differently.** Each rival hull leaves its own survey trail, and
clicking one shows the sea *as they know it*: their clear water, our blind spots, tinted
in their colour.

## 2. Inherited assumptions this breaks

From the brief's list (§4):

- **5. Top-down ocean.** Replaced by a vista from above the harbour to the horizon
  (home camera about 380 m up, looking out, not down). The Fleet, Clients and Abyssal
  stations are higher and steeper; it is a vista, not eye level.
- **6. Dark blue with cyan glow.** Replaced by luminous daylight: turquoise shallows,
  ultramarine depth, white hulls, yellow for us.
- **7. Model = progress bar.** A model is the clarity and correctness of a guessed
  seabed, and a float on a tide staff.
- **9. Contracts are a list.** A contract is a client's hull approaching across the water
  and a tide staff standing in the water it concerns.
- **8. Rivals are notifications.** Rivals are hulls working the same waters, trails you
  can follow, and a lens that shows their knowledge.
- **10. Exploration is fog of war.** There is no fog. The world is fully visible; what
  is missing is *depth of sight*. Unknown water is beautiful, not hidden.
- **4. End Turn button.** Replaced by the tide (section 5).
- **2. A tab per system.** No tabs or panels. Each system is a place or a thing in the
  basin; stations are camera positions, not screens.
- **3. A top bar of numbers.** Partially broken: there is a masthead of words in the sky
  (company, month, cash, standing), set like a ship's name on a stern, not a resource
  bar. Runway is the fairway of buoys, not a number up there.

## 3. Spatial model

One invented basin, about 9.6 × 11 km, seen from Lantern Deep's harbour at the south end
looking north. Distance from the harbour roughly follows the order in which the sim's
regions open up.

| Place | Sim region | Where | What it looks like |
|---|---|---|---|
| Harbour, quay, compute hall, mole and the lantern | (company) | a band at the bottom of the home view | concrete apron; the compute hall as stepped sawtooth sheds whose glazed clerestories are the GPUs (yellow training, pale blue serving, dark idle); one or two cluster lots beside it; the drydock gantry; rented-GPU containers |
| Shelf North | `shelf` | the harbour's doorstep | wide turquoise shallows, mostly surveyed: glass |
| Halde Strait | `halde` | left, between two long islands | channel with currents; Tidewatch's staff; the shipping alliance's hull |
| Vesper Banks | `vesper` | right of centre | sand banks under turbines; the decision's water; Bedrock's guess lives here |
| Corran Trench | `corran` | far centre | deep, barely known; the telecom cable consortium |
| Ember Ridge | `ember` | the horizon | volcanic stacks behind a boom of red floats: closed to us until tier 3 |
| Gannet Deep, Skerry Sound, Morrow Sill | none in the live sim | flanks | only used by the `late` demonstration state |

The world is continuous. The camera flies between eight **stations** (keys 1–8 or the
names at bottom left): Harbour (home), Compute hall, Fleet, Vesper Banks, Clients,
Abyssal's sea (opens their lens), Ember Ridge, Fairway. A station is a viewpoint, never a
screen: the same objects, labels and water are visible from all of them, with labels
thinned by distance.

## 4. Time without a chart

Nothing in Clear Water is a timeline, bar or graph. Time is read off things on the water:

- **Tide staffs (deadlines and bars).** Each contract has a striped staff standing in its
  water, ticked every 5%. A black-and-white chequered bar marks the accuracy it needs; a yellow float is our model's current
  accuracy there; an aubergine (or slate) float is the rival's. "Above the band" means
  ready. During a preview, ghost floats and a translucent sleeve show where the floats will
  be at the deadline (the sim's expected value, with low and high as the sleeve).
- **Deadline buoys and the client's approach.** Each open contract's client is a hull
  coming in toward its staff. Between hull and staff lies one white buoy per month left;
  each month a buoy is passed. When the hull reaches the staff, the client decides.
- **Runway fairway.** From the harbour mouth, a line of yellow channel buoys: one per
  month of runway (`runway(state)`), with a part buoy for a fraction. Spending shortens the
  fairway; income lengthens it. Previews show ghost buoys or sink the ones that would go.
- **Training as a voyage.** A survey task is a hull on station in its water with its
  wake; its progress in months ("currents · Halde Strait · 3 of 8") is on its label.
- **Month and season** are words in the masthead: "Month 14 of 36 · slack water".

## 5. Interaction model

### The turn is a tide

| Phase | What happens | The player |
|---|---|---|
| **Ebb** | The month's results land *in the world*: each sim event is written where it happened, at the hull, staff, hall or water concerned, using the sim's own sentence. The line in the sky counts them ("Month 15: 2 things landed", then "1 against us"). | Reads. Nothing moves the camera; you look around. |
| **Slack** | Still water. The decision is posed as a question in the sky ("Abyssal has bid for the Vesper Banks wind siting"). | Hovers things to see futures, picks one up, commits. |
| **Flood** | Hold to release (the lantern, or Space). While the Banks question is open, the first hold only says so in the sky ("holding again lets it ride"); the second runs the month. The month is a 4-second time-lapse (any key or click hurries it): clouds race, hulls travel, the clearing front sweeps across newly surveyed water with a bright seam, floats rise or fall, new fairway buoys rise one by one, and at tier 3 the Ember boom is hauled aside. | Watches. |

### Verbs

- **Hover = see a future.** Hovering the thing that would act shows what it would do,
  drawn on the world: the sim's `preview` for that option, in pencil and ghosts. There is
  no A/B/C column; the three options are three objects in different places (Petrel at
  sea, the hall on the quay, Tidewright's boat in the strait).
- **Click = hold.** Picks the future up so it stays drawn while you fly elsewhere to look
  at its consequences (for example, hold B and fly to the fairway).
- **Press and hold = commit.** A yellow arc fills round the object itself in about a
  second (the Space ring is only for the month). Sliding off the object cancels; a quick
  release is a pick-up. Holding instead of clicking makes commitment deliberate and
  physical, and avoids a "Confirm" button.
- **Commit inks.** The committed future stays drawn until the flood, now solid: the
  course, the ghost hulls (in their owner's colour), the staff floats, the turbines' colour,
  B's amber guess, A's opening ridge and the runway "8.0 → 10.9".
- **Drag a course = send a hull** (sim `assign`): from a hull that can sail onto a water;
  the course and its destination are drawn as you drag; letting go orders it.
- **Hold the containers = rent 8 GPUs** (`lease`); **hold Skua = recall it** (`recall`).
- **Z / Backspace = take back** (sim `undo`), until the flood.
- **Hold the lantern / Space = let the month run.**
- **Keyboard:** Tab and hold Enter for the levers; **I** / Shift+I steps through
  everything at the station with the same words as hover; **C** cycles a course for the
  inspected hull; **R** cycles the rival lenses; **L** our knowledge by domain.

### States, all on the object

- **Open order:** while the question is open, each lever carries a small yellow flag
  (Petrel, the hall's east end, Tidewright's boat); after a commit only the chosen one
  keeps it.
- **Hover:** a thin yellow ring on the water with a slow ripple, and its words, which
  replace the thing's own name. The hall answers by brightening its clerestory instead
  of a ring; the gate and the cluster lot have no ring.
- **Held:** a heavier ring, the label turns pale gold and reads "Holding: …". While
  pressing, a yellow arc fills round the object: the commit.
- **Committed:** "Chosen this month · Z takes it back until the month runs" on the lever,
  ink on the water, and the masthead reads "order given · hold Space to run the month".
- **Locked:** Ember Ridge is behind a boom of red and white floats; hovering it says why
  ("opens to a tier 3 Basin authority · we are tier 2").
- **Unavailable:** Kittiwake sits in the drydock out of the water; hovering it says
  "Unavailable: in dry dock for 1 more month".
- **Unaffordable:** when cash is below a cluster's price, the next lot is staked in red
  with a closed boom, and hovering it says "Unaffordable: 1.90M against 1.73M in hand".
  A runway under four months is always said in a danger tone.

### The ten systems

| # | System (brief §2) | Represented as | Reached by | Interactive now |
|---|---|---|---|---|
| 1 | Economic simulation | **Runway fairway** (buoys = months of runway); cash and standing in the masthead; spending shown as fairway buoys sinking in previews; rented GPUs as containers on the quay (a visible cost) | Key 8 Fairway; hover the last buoy for cash, net per month | Read; every commit changes it |
| 2 | Progression | Tier and reputation in the masthead; **Ember Ridge's boom** and magenta-hatched closed water while locked; hovering gives the sim's rule; a preview that reaches tier 3 turns the boom to a dashed yellow line; in the flood that opens it, the boom is hauled aside and the hatch lifts; the ebb writes "Lantern Deep is now a tier 3 Basin authority" at the ridge | Key 7 Ember Ridge; hover the boom | Read; follows from contracts won |
| 3 | Exploration | **Clarity of the water** per region; unknown = opaque pewter; place labels (away from home) say "we know 45% of it"; closed water is hatched | Anywhere; L cycles domain lenses | Drag a course from a hull to a water (`assign`) |
| 4 | Data acquisition | **Survey swaths** turning clear behind hulls; partner data drawn in coral (Tidewright's) instead of yellow; the flood's clearing front | Key 3 Fleet / 4 Banks; L lens per domain | Via the decision (A surveys, C trades) |
| 5 | AI model development | The **guessed seabed**: veil, waver and offset shrink with `modelAccuracy`; training models make it vivid (Option B's trap); yellow floats on the tide staffs | Key 4 Vesper Banks; hover the staff | Via the decision (B trains) |
| 6 | GPU resources | The **compute hall**: one lit clerestory pane per owned GPU (yellow = training, blue = serving, dark = idle); **containers** on the quay for leased units; **cluster lots** (staked yellow when affordable, red and roped when not); an ordered cluster rises as a wing on its lot | Key 2 Compute hall | Hover B; hover, click, hold the lot to order the cluster; hold the containers to rent 8 GPUs |
| 7 | Commercial contracts | **Client hulls** approaching over **deadline buoys** toward **tide staffs** (staff labels carry the projection during a preview: "74% → 84%, wins in month 17 against Abyssal's 82%"); turbines on the Banks inked in the winner's colour and turning when won; a won client docks at its staff, a lost one sails for the rival's port | Key 5 Clients; hover a staff or client hull | Read; won or lost by the sim |
| 8 | Rival companies | **Rival hulls** (Abyssal aubergine, Tidewright coral, Meridian slate) working waters, each with a short wake; their floats on the staffs; **their lens** shows the sea as they know it, as patches of clear water stained in their colour that follow the seabed, with their own front | Key 6 Abyssal's sea; click or double-click a rival hull; R | Lens; C is a deal with Tidewright's boat |
| 9 | Fleet operations | **White hulls with yellow stripes**: R/V Petrel, Kittiwake (drydock), AUV Skua, glider swarm; AUVs aboard shown on the label; task, condition and loss risk on hover; wakes | Key 3 Fleet; hover a hull; I | Petrel is option A; drag a course to send a hull; hold Skua to recall it |
| 10 | Turn-based decisions | **The tide** (ebb, slack, flood); the question in the sky, asked again each slack while open; options as objects with flags | Always; hold Space or the lantern | Hover, hold, commit (ink), undo, flood (gated while the question is open) |

## 6. Identity

### Palette

Interface tokens (exact; `css/style.css` and `js/world.js`):

| Token | Hex | Meaning |
|---|---|---|
| `ours` | `#f6c21c` | AUV yellow: everything that is Lantern Deep's (hull stripes, floats, survey pencil, held state, fairway buoys) |
| `oursDeep` | `#d99a00` | our yellow in shade (cranes, hull stripe undersides) |
| `held` | `#ffe58a` | the label of something picked up |
| `abyssal` | `#5b2a6e` | aubergine: Abyssal Analytics (dots lighten to `#8a4aa6` on text) |
| `tidewright` | `#f0634a` | coral: Tidewright, and partner data drawn in coral |
| `meridian` | `#6f7f8e` | state slate: Meridian, the state survey |
| `client` | `#f4f6f8` | client white: client hulls' rings and dots |
| `hull` | `#f7f7f4` | white hulls in sun |
| halo | `rgba(8,28,58,.85)` | the text halo that lets white words sit on sky or water without a panel |

Water and world (shader constants in linear light, with the rendered result in daylight;
rendered tones vary with depth, sun and haze):

| Role | Shader constant (linear) | Rendered, approx. |
|---|---|---|
| Unknown water: pewter, no hue | `unk (0.112, 0.138, 0.192)` ± 6% mottle, sky sheen | `#73a5bb` near, `#809ab8` far |
| Closed water: dark slate, magenta hatch and limit | `(0.052, 0.040, 0.078)`, hatch `(0.62, 0.12, 0.30)`, line `(0.85, 0.20, 0.45)` | `#667994` under the hatch |
| Clear water scatter, shallow to deep | `clearScatter (0.02, 0.20, 0.33)` to `(0.004, 0.085, 0.20)` | turquoise shallows `#7fc1c7` over sand; dark clear blue in depth |
| Clarity front | `(1.0, 0.86, 0.50)` | pale gold line |
| B's confident guess | surface glaze `× (1.34, 0.95, 0.40)`, isobaths `(1.35, 0.95, 0.40)` | amber `#dbd2a0` on the Banks |
| Model veil: the milky guess | `veil (0.10, 0.40, 0.52)` | pale teal haze |
| Absorption, clear | `(0.150, 0.034, 0.021)`: red goes first, turquoise to blue | |
| Flood clearing seam | `(1.0, 0.95, 0.70)` | warm white seam |
| Sand / pale sand | `(0.70, 0.62, 0.45)` / `(0.84, 0.78, 0.60)` | |
| Basalt (Ember) | `(0.12, 0.11, 0.115)` | |
| Grass, dry to lush | `(0.10, 0.21, 0.045)` to `(0.30, 0.33, 0.11)` | |
| Sky zenith / horizon | sky shader | `#9ab8d9` / `#cad5df` |

### Type

One family: **Alegreya Sans** (SIL OFL; humanist, slightly calligraphic, readable on a
moving image), weights 300, 400, 400 italic, 500, 700, 800. White on the world with a
navy halo; no panels behind words.

| Use | Size at 1920×1080 | Weight |
|---|---|---|
| Company name (masthead) | 34 px | 800 |
| The question in the sky | 27 px | 800 |
| Tide staff number | 22 px | 800 |
| Hover title | 21 px | 700 |
| Month line | 20 px | 700 |
| Place names on the water | 19 px, letter-spaced 0.16em, capitals | 500 |
| Labels, question subtitle | 18 px | 700 / 500 |
| Station names, hint, money line | 17 px | 700 / 500 |
| Label second lines, event text | 15–16 px | 500 |
| "prototype · simulated data" | 15 px italic (16 px dark on a light halo when words are off) | 400 / 600 |

At 1366×768 the scale steps down one notch; nothing goes below 14 px. Place names are the
only capitals: they are set the way a chart letters water, spread across it, in a
humanist sans (not a monospace eyebrow).

### Materials and light

- One sun, high and warm, ahead and to the right of the harbour view (east-north-east),
  so the sea carries glitter and hulls are side-lit, with soft shadows; a sky-dome environment map for reflections; ACES tone mapping.
- **Water** is a custom shader: 11 directional waves, Fresnel reflection of the sky,
  refraction marched into a height field of the procedural seabed, Beer–Lambert
  absorption (red goes first, so shallows are turquoise and depth turns blue), caustics on
  the seabed, foam on shores. The knowledge textures decide, per pixel, whether you see
  the true seabed, a guessed one or nothing.
- **Hulls** are procedural, smooth, white with coloured boot-tops and stripes: ours
  yellow, Abyssal aubergine, Tidewright coral, Meridian slate, clients dark container
  ships.
- **Land** is a height field with grass, scrub, rock and sand by slope and height; the
  village is plaster walls and terracotta or slate roofs.
- **Ghosts** (previews) are translucent white with a faint glow; rival ghosts use their
  colour at half opacity.

### Iconography and asset list

No icon set. The only marks are drawn: a coloured dot before a name (whose it is), a
small diamond before an event (yellow in our favour, aubergine against us, coral a warning, white neutral), the hover and held rings on the water, the commit arc round the held object, and the small yellow flags on open levers.

All assets are authored in code (`js/props.js`, `js/stage.js`): R/V Petrel, Kittiwake,
AUVs, glider swarm, Abyssal, Tidewright and Meridian hulls, container ships, the pilot
boat, a shipping-lane freighter, tide staff with band, floats and sleeves, client buoys,
fairway buoys, the Ember boom of floats, wind turbines, the compute hall (stepped
sawtooth sheds with glazed clerestories), leased-GPU containers, cluster lots and wings,
the drydock, cranes, the mole and the lantern, the quay apron, houses, Ember's volcanic
stacks with steam, clouds, the wind consortium's jack-up.

### Motion

- Waves and caustics always move; the harbour is never still.
- Preview: ghosts fade in; pencil hatching draws the future clear water.
- Commit: the arc closes round the object, the ghosts become solid ink in their owner's
  colour, and the course line becomes a solid yellow ribbon.
- Flood: 4.2 s per month. Clouds race overhead (the day turns over), hulls sail their
  courses (bending around islands for long passages), the clearing front sweeps across
  newly surveyed water, floats slide on the staffs, buoys are passed.
- Ebb: events appear in place, ordered by consequence (contracts first); nothing flies
  the camera. Won turbines turn.

### Sound (intent; not implemented)

Harbour ambience as the bed: water on the mole, halyards, gulls far off, a crane. Hover:
a soft pencil scratch for a survey future, a low hum from the hall for compute. Commit: a
ship's bell, once. Flood: the ambience time-lapses (wind rises and falls, the bell buoy
rings past). Ebb: one short motif per event, major for ours, minor for against us. No
UI clicks.

## 7. What it refuses

- Panels, cards, tiles, tabs, drawers, modals, floating panels over the map.
- KPI tiles, progress bars, percentage bars, sparklines, any chart, and a chart strip
  in the sky.
- An A/B/C column of options, a near-black pill "End Turn" button, a Confirm button.
- Dark navy UI, neon cyan or amber, glassmorphism, sonar rings, parchment charts,
  monospace labels, Inter or Space Grotesk.
- Fog of war. Unknown water is visible, just not see-through.
- Notifications. Events are written where they happened.
- Inventing outcomes: no number is made up. When the sim gives no number (where in a
  region the known part lies, what a rival knows) the shape is presentation and the
  README says so.

## 8. Mechanics proposals (not built; for discussion)

These are not in the sim and are not implemented. They are what the world would ask for.

1. **Standing orders.** Most months the right move is "keep surveying". A standing order
   (drawn as a hull's course with a small yellow flag on the lantern) would let the
   flood run without a decision, and the slack phase would only pause when something
   needs the player. This also answers fiddly per-asset turns.
2. **Order quota per month.** Instead of unlimited actions, each month allows a number of
   orders equal to the crews available (shown as people on the quay). This makes Petrel
   vs. hall vs. a deal a real trade-off beyond cash, and fits the one-question-per-month
   rhythm.
3. **Assign by dragging a course** (*now built*, with the sim's existing `assign`; the
   domain is chosen by a presentation rule, see README). Still a proposal: a pencil
   preview of the survey's future clear water while dragging, and `recall` by dragging
   a hull home (today: hold the hull).
4. **Allocate by sliding the hall's lights.** `allocate` would be a single gesture on the
   hall's façade: drag the boundary between yellow (training) and blue (serving) panes.
   (`lease` is now built: hold the containers to rent 8 GPUs.)
5. **Bid by taking a buoy.** `bid` would be steering toward a client's deadline buoys;
   `withdraw` turning away.
6. **Partner deals as shared water.** `partner` would be drawn as two colours of clear
   water touching, with the water we give tinted in their colour before commit (already
   what option C previews).
7. **Model confidence as a stated number.** The sim knows accuracy; a model's *claimed*
   confidence could be separate, so the Option B trap (looks surer, is not truer) becomes
   a mechanic and not only a picture.
