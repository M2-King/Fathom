# Critique: Interaction Designer

My lens is where the hand goes, how a consequence is read, compared and committed, and whether the loop holds up at hour 20 as well as at turn 14. I judged every direction from its PNGs at 1920×1080 and 1366×768. I used the prose only for behaviour a still frame cannot show.

---

## What all four frames share (so it counts for none of us)

- **Every frame stages the decision as a typeset A/B/C menu.** Soundings carves three paragraphs into the bedrock. Slack Water stacks them at the bottom right, Resolve puts them in a 420 px sidebar and Dead Reckoning puts them in a left clearing. Every proposal says orders are given in the world (drag a bow, paint bays, drag a thread, drag a line), but no frame shows an order given that way. Until a prototype does, all four are menus with beautiful previews.
- **Three of the four commit with a dark pill button:** "Sign A" (Slack Water), "Resolve turn 14 →" (Resolve) and "Hold to send Petrel" (mine). In each frame it is the most web-app object on the screen. Only Soundings made the commit an object in the world (the moon), and it lost discoverability doing so (see below).
- **We all reached the same answers on our own, so treat them as settled.** Time is a horizontal band read left to right. A contract is a mark standing at its deadline with a bar at the requirement: my posts, Slack Water's gauge staffs, Soundings' pennants hanging from moons, Resolve's ticks on the spine. Commitment is one deliberate held gesture. These are the starting point of the next phase. They make no direction distinctive.
- **Consequence text is 11 to 13 px grey on pale ground in every frame.** All four will tire players over a 30-hour game and fail on a Steam Deck in the same way. The whole team has to fix this, whichever direction is chosen.

---

## Soundings (art-director)

**Strongest idea.** Doubt is drawn as geometry. Unsurveyed seabed is a shimmer of candidate profiles that pinches tight at every plumb line and swells between them, and it works in the pixels. Halde's floor is one crisp line under a comb of white soundings, while the trench walls fray into a dozen candidate lines. The player sees *where* ignorance is expensive, which is the real exploration decision, and it takes no UI. A close second: the whole frame is one picture. It is the only one of the four that a stranger would read as a game before reading it as a chart.

**Weakest point (interaction).**
- **The race the scene is about is never drawn.** The brief's framing is "win Vesper Banks before Abyssal does". In keyframe-2 (option A), Bedrock appears as two orange pins ("Bedrock 84%" on moon 16, and "Bedrock 84% by moon 16" under the Banks), and Abyssal's accuracy appears nowhere. In B, the rival's whole reaction is one sentence on the far-shore tower: "Abyssal can outspend you here". The moon arc holds points, not trajectories. So the slope, the order of crossing and the gap to the 80% bar, which together are the decision, are all carried by prose.
- **There is no side-by-side comparison.** Preview labels scatter over roughly 1000 × 450 px (arc, turbines, Hall, Banks, Halde, ledger), and A and B never appear together. Comparing them means hovering and remembering.
- **The commit is the hardest control to find in any of the four frames.** It is a moon about 45 px across at the top centre, 600 to 800 px from the options, explained by "hold to let it pass" in 13 px grey. Making it an object in the world is the right instinct.
- **The Lantern Hall weighs too much.** Its four black bays are the heaviest mass on screen, and rebalancing compute means dragging 64 lamps that are each about 7 px.

**Assumption I challenge hardest.** That one transect can be the board for 30 hours.
- A section makes a ship order one-dimensional: slide left or slide right.
- Adjacency is frozen: Vesper always sits between Shelf North and Halde.
- It has no room for two regions at the same depth, for routes that cross, or for a rival working round your flank.

It is beautiful with five regions, and its own proposal admits that at fifteen it becomes a long scroll. The section is right for the season view and for the identity. Nobody has shown it can be a board for strategy.

**Verdict: keep only with these changes.** It should be the lead visual world.
1. The sky arc carries trajectories, not pins: our model's line, the rival's estimated line and the client's bar at moon 17, so the race is drawn as geometry.
2. The A/B/C paragraphs shrink to a short consequence ledger. The options become drags on their source objects (Petrel's bow, a Hall bay, Tidewright's hull), which the proposal already promises.
3. The commit for an order sits on the order, where the hand already is. The moon can stay as the control that advances time.
4. A second geography for sideways play is proven (branching sections or a plan inset) before 30 hours are bet on one line.
5. The Hall gets lighter.

---

## Slack Water (experience-designer)

**Strongest idea.** The turn is a three-beat tide:
- **Ebb:** last month's results land in the world.
- **Slack:** an untimed decision.
- **Flood:** you watch the month play out.

On top of that, attention has a real cost: three signatures a month, with everything else on standing orders. It is the only direction that designs the *rhythm* of hour 20 as well as the look of turn 14. The Flood is the payoff moment my own direction lacks. A close second is the certainty grammar: roman type for fact, italic for forecast, and an italic that straightens to roman when it comes true. It is cheap, works everywhere and teaches itself.

**Weakest point (interaction).**
- **The screen is a chart stapled to a map.** The top 330 px is a line chart with a baseline and numbered ticks from 11 to 24. The proposal says "no axes", but the pixels have one, and nothing ties the turn-17 staff to the Banks 400 px below it.
- **One preview lands in four places with nothing joining them.** Hovering option A changes the gauge (top centre), Petrel's route (centre left), the Banks label (centre right) and the cash tide (top), with no leader line.
- **One order takes four steps.** Hover draws it in pencil, a click inks it, "Sign A" spends a pennant, and holding Space releases the tide. Two of those steps express the same intent, and "Sign A" is a black web button.
- **The oblique view shrinks the future.** Corran Trench, the most valuable water in the game, is a small patch near the horizon at the top right. The place the game is about becomes its smallest click target.
- **Credit where it is due:** the gauge staff at turn 17 (our ▲84 beside a band for Abyssal at about 82, on the 80 bar) is the most legible single read of the race in any of the four frames. It is clearer than my own lines, and the decision text sits right beside the Banks it concerns.

**Assumption I challenge hardest.** "Attention is the scarce resource, so give the player three signatures."
- It adds a second economy on top of cash, hulls and GPUs, and players will optimise the cap instead of the company. On this frame, answering "Kittiwake leaves dock" costs the same pennant as a 2.6M bid.
- Everything unsigned runs on standing orders, so the real 30-hour interface is the standing-order editor. It is not drawn and gets one sentence of description, yet that is exactly where "complexity without clutter" will be won or lost.

Scarcity should come from the simulation (a ship can be in one place, a GPU can do one job), not from a token budget.

**Verdict: keep only with these changes.** Keep the Ebb/Slack/Flood rhythm, the certainty grammar and the gauge staff, and change the rest:
1. Drop the oblique map and move the rhythm into the strongest world, which is Soundings' section.
2. Merge the click and "Sign" into one commit, and keep the hold only for releasing the month.
3. Stand each staff in the water it concerns.
4. Design standing orders before promising a signature cap. Replace the cap with the simulation's own limits if those can carry the pressure.

---

## Resolve (creative-engineer)

**Strongest idea.** "Compute adds dots, data corrects them." The model is drawn as its own random-sample output. That turns the brief's dilemma between B and A/C into something you can see: more GPUs make the stipple denser but leave the blind spots wrong, while more data fixes them. Its three states of knowledge (assumed as pencil contours, measured as celadon glaze in survey strips, modelled as stipple) are the cleanest knowledge grammar any of us produced. At close range (the loupe showing the deliverable at turn 17) it is lovely.

**Weakest point (interaction).**
- **The world is a monitor, not an instrument.** Every number that matters for the decision lives in the right sidebar ("Bedrock 84% · bid +2.60M · shipping lost T18").
- **The layout is the classic strategy skeleton:**
  - lens tabs and a legend along the top;
  - the map on the left and a 420 px sidebar on the right;
  - a timeline along the bottom;
  - a row of three model swatches, each an icon, a title and a stat;
  - a compute meter that is a segmented progress bar labelled "Compute", so brief §4.7 stays unbroken.
- **The commit is End Turn with an arrow:** "Resolve turn 14 →".
- **The preview barely shows where it matters.** Between keyframe and keyframe-2, the change at the Banks (38% to 69% glazed strips) is hard to see at full size. Hulls jumping position are the only obvious change in the world.
- **"Each turn is one staged decision" leaves the rest of the turn homeless.** Kittiwake, the spot price and AUV-3 have nowhere to go.

**Assumption I challenge hardest.** That the render can *be* the business state for the player. It is the state inside the shader (`uSamp`, `uAcc`), but an eye cannot judge 74% against 84% from how well the dots agree, and the proposal admits this. So the stipple becomes evidence you look at after reading the number in the sidebar. Turn its own rule around: if you can switch the effect off and lose nothing the decision needs, because the sidebar repeats all of it, then at the moment of play it is decoration.

**Verdict: kill it as a screen and harvest the technique.** Its layout is the most conventional of the four, and up close its identity is a GIS viewer. Its material grammar (assumed / measured / modelled, compute as density, data as agreement) should become how the ocean is rendered in whichever direction leads: in the region dive, in the deliverable loupe, and through an uncertainty lens that maps disagreement to a single hue so it can be read.

---

## Dead Reckoning (my own)

**What the others revealed.**
- **It is the frame nobody would stop scrolling for.** Its top half is a line chart. Its bottom half is horizontal teal bands with hatching, and Petrel's route is an orange square wave. It looks like an oscilloscope, not an ocean. My proposal named this risk; seeing the other three frames makes it fatal for the home screen.
- **Strata ordered by depth are a table, not a sea.** Petrel's line from Halde up to Vesper passes through the Shelf North row, and on a train graph that means "passes through Shelf North". My layout gets the geography wrong, and the exploration fantasy lives in a stratum "dive" I never drew.
- **My lines tangle exactly where the decision is read.** At the turn-17 bar, Bedrock (orange, dashed), Tidewatch (orange, dashed), Abyssal (violet, dashed) and the faint ghosts of B and C all sit within about 30 px. Two of them share a colour, and the "Abyssal, est." label is 600 px to the right of where Abyssal's line matters. The ghosts of unchosen options are part of the knot. Slack Water's single staff with ▲84 and a band for Abyssal says the same thing at a glance.
- **My exploration is a progress bar in disguise.** It is a known-line descending from 38% to 72% inside a stratum. Soundings' shimmer and Resolve's glaze make knowledge a *place*; mine makes it a level.
- **My left clearing is an app sidebar.** It has a headline, body copy, a bulleted option list, a dark pill button, a keycap hint and a status list reading "open / open / open".
- **"Run to the next fix" has no payoff.** Advancing time is a scrub, whereas Slack Water's Flood and Soundings' month time-lapse are events.

**What I concede.** Dead Reckoning should not be the home screen. On its own, it should not go to prototype. Making the sheet the world loses both the ocean and the Steam screenshot, and no amount of painting the strata fixes a frame whose first read is "chart". Hold-to-commit and posts at deadlines are no longer mine: everyone got there.

**What I still defend, and why.**
1. **Lines against bars on a shared time axis, as the place where consequences are read.** The scene's decision is which future crosses 80% before Abyssal's does, and what it breaks on turn 18. Only a time axis with lines makes the order of crossing, the slope and the gap visible. Soundings has pins, Resolve hides a four-line race chart in its sidebar, and Slack Water shows values at its gates but no model lines. Whichever direction leads needs this layer: in Soundings, the sky arc becomes a forecast; in Slack Water, it is the Tideline.
2. **Focus is thickness.** It is the only navigation model on the table that handles scale without tabs, modals or "label level of detail, to be designed". The lanes the open matter touches swell, the rest thin to hairlines, and nothing leaves the screen. The other three all list scale as an unsolved failure.
3. **Consequences are written where they land, and the comparison is on screen at once.** You should not have to rebuild A against B from three separate hovers. The rule needs a cap, though: show one ghost (the runner-up), not all of them.
4. **Lines are the controls.** The grip on Petrel's return ("drag to stay longer") is the only order in the four frames shown as direct manipulation instead of a menu item. It is small, but it is the right answer to the team-wide A/B/C problem.
5. **Run to the next fix.** A quiet turn should cost the player neither a 15-second Flood nor a click; time runs until reality disagrees with the plan. This should merge with the Flood: play the month only when something happens in it.

---

## Strongest overall: Soundings

Soundings is the strongest direction overall. Its interaction is the weakest drawn of the four, but interaction can be grafted onto it: the time layer from Dead Reckoning, the turn rhythm from Slack Water and the knowledge material from Resolve. An identity this strong cannot be grafted onto any of the others.

1. **Steam screenshot:** yes. It is the only frame that reads as a place before a chart (pale sky, orange hulls, ghost turbines, a lilac trench you want to sound), though at capsule size it risks looking like a textbook poster.
2. **Game or software:** mostly a game (drawn hulls, a lighthouse, a whale, a moon you hold). The A/B/C paragraphs and the 4.82M ledger block are its two islands of software.
3. **Company ownership and strategy:** ownership yes (orange hardware, the Hall under your shore, rival towers on the far shore). Strategy only half, because the race to the bar and the rival's response are told in sentences, not drawn.
4. **Fresh, light, mature, inviting:** yes, the lightest and calmest of the four ("depth is distance, not darkness"). The black Hall bays are the one heavy note.
5. **Identity without the logo:** yes. A crop of plumb-line harps over a shimmering seabed under a moon arc is unmistakable.
6. **Deep gameplay without overwhelm:** not yet. One transect, pins on an arc and a typeset decision column will not carry 12 ships, 8 models and 15 contracts without a layer of lines over time, focus-as-thickness and a real agenda.
7. **Comfortable in long sessions:** the palette yes, the type no. Labels of 11 to 13 px in grey on mid-light water, with previews scattered over 1000 px, will tire the eye by hour three.
8. **Structural or decorative:** structural where it matters (the plumb lines and shimmer are the data and exploration state, and the sediment cap is Bedrock's output). The moon-as-month, the Hall's heat plume and the whale lean decorative.

---

## One idea better than anything in mine

Soundings' **shimmer of possible seabeds**: the unknown drawn as a bundle of candidate profiles that pinches tight at every sounding and swells between them.
- My exploration and data lanes reduce knowledge to the height of a known-line in a stratum, which is a coverage bar turned on its side. The shimmer gives knowledge a shape, a location and a gradient. It shows where uncertainty is most expensive, and it makes a survey's payoff the envelope collapsing onto something unexpected.
- It fixes my two worst failures at once: the ocean has no place, and exploration has no fantasy.
- It fits my own rule, "uncertainty frays", better than my frayed lines do.

Runner-up: Resolve's "compute adds dots, data corrects them", which explains option B better than my compute strings.
