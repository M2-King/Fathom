# Director's notes after the phase 3 builds

I wrote these after opening every shot of all three prototypes at 1920×1080, before the polish pass. They do not replace the reviewers' ranked must-fix lists in `prototypes/<slug>/review-*.md`. They decide what a list leaves open and say which fix matters most.

## What the pixels say

| | First read at 1920 | Strongest image | What breaks it |
|---|---|---|---|
| Soundings | An elegant cross-section explainer. It is the most recognisable silhouette in the project. | `overview.png`: the shimmer over Ember and the plumb lines at Corran | It still reads as a poster. About half the frame is inert rock, the race is a chart in the sky, and nothing grows. |
| The Model Room | An architectural model in a server room | `turn1.png` and `preview-B.png`: the finer cut over the same guess | Black racks with LED bars, a beige dune slab with no sea, and primitive props. The idea is the best in the project and the pixels are the weakest. |
| Clear Water | A sunlit sea I want to sail on | `late.png`: islands of clear water in an opaque sea, which is the company's knowledge seen as territory | The quay is a student project, the thesis is too subtle (unknown reads as deep), every consequence is a caption, and the payoff is text. |

My yardstick is a single question: **can you read the company's competitive position from the world itself?** Only Clear Water's late frame comes close. There, our knowledge is a set of clear patches in an opaque sea, and the rivals' knowledge could be patches of their own. The idea is structural: the fog of war *is* the company's product. It is also the frame a Steam visitor would click.

That is a leaning, not a decision. The final review and the decision gate decide. Each direction gets one polish pass aimed at its single biggest failure, so the gate compares each direction at its best and not at its first draft.

## Soundings: stop being a poster

1. **The sea is the subject. Rock is a frame.** Inert stone should be no more than 25% of the overview. Spend the space on water, on hulls and on the company. Lift the horizon, or crop the deep strata, until the section reads as a place you're in and not a diagram you study.
2. **Take the race out of the sky.** The sky stays sky. Put the race where its outcome happens: each contender's plumb line descends toward the client's mark *in the water column at the Banks*, or a comparable physical device. The no-text preview-A must show who clears the mark at 17. Higher, or deeper, must read as better without a legend.
3. **The company must grow.** The moon-26 Hall cannot look identical to moon 14. A won contract must change the world at scale: turbines rise, a bay lights up, a new hull appears. Locked Ember needs its own drawn material, and that material must open on screen.
4. Do every bug on both lists: the stay grip, pencil survival, LIFO withdraw, labels dropped at 1366, toast contrast and spaced punctuation.

## The Model Room: kill the server room

1. **No black cabinets and no LED bars.** Compute is part of the hall, built from the same materials as everything else: enamel, plaster, brass and aluminium. The training load shows as light or as the tool-path density on the relief, not as blue bars. It should take no more than about 10% of the frame.
2. **The relief must read as sea at 460 px.** Keep the plaster thesis, and lay sea over it: a tinted cast-resin or glass sheet at sea level, with depth showing as colour through it. Land should be a different material. The capsule test must say "ocean model", not "sand slab".
3. **Make consequences physical.** Give each option a ghost carriage and runway rod of a different length. Show the lost Halde client model leaving the table, Tidewright's green share cut from the payout, and Abyssal's token taking the Banks under B. Measured ground is finished inlay flush with the surface, never a recessed trench.
4. **Replace every primitive.** That covers the rival slabs, the box gantry and the floating cylinder hand. If a prop can't match the vessels' fidelity, remove it.
5. Do every bug on both lists: Esc undoing a commit, the vanishing Petrel, drag-to-commit, Space committing instantly, the label culling and the off-by-one tier.

## Clear Water: make the thesis unmistakable

1. **Unknown must not read as deep. It reads as unknown.** Give three distinct water materials, distinguishable in a no-text frame:
   - **measured**: glass to the seabed, with caustics, seabed texture and light shafts, even in deep water (known deep water shows its floor far below, faded but present);
   - **modelled**: a soft, wavering, slightly doubled seabed, like a guess seen through moving water, more or less vivid with the model's confidence;
   - **unknown**: opaque, matte and flat-specular, with no seabed, no caustics and no depth cue.

   Where known meets unknown, draw a crisp, beautiful **clarity front**. It is the signature image of the game, and it should be recognisable without the logo. When soundings land during the flood, the front advances from the hull outward. Rival knowledge appears in a rival lens as their own clarity, in their tint.
2. **The near field must be crafted, or out of frame.** That means no box hall, blob trees, pyramid house, grid quay or box barge. The harbour is the one place the player calls "mine". Either craft it with a distinctive hall silhouette (for example a sawtooth-roofed hall whose clerestory glows with training load, a crafted quay edge, and coastal rock and grass instead of trees), or move camHome so it is a thin crafted sliver at the bottom edge.
3. **Consequences go on the water, not in a caption.** Each no-text preview A/B/C must show at least four of the six: cash (fairway buoys added or sunk), timeline (client hull and deadline buoys), accuracy (staff floats you can read), knowledge (the clarity front's projected advance), rival reaction (their hull or lens), and future turns. Commit inks the projected state; it does not erase it.
4. **The payoff is a picture.** The month-17 win inks the turbines in our yellow and sets them spinning, the client hull docks, the fairway lengthens, the Ember boom is hauled aside, and Ember's water begins to clear. A lost renewal sails its client away. resolved-17 with no text must say "we won the Banks and the ridge opened".
5. **Calm the world.** No more than 10 labels at the home view, with numbers only on hover or at their station. Remove the world edge, the fish-scale artefact and the haze that washes out the late frame.
6. Do every interaction fix on both lists: gate the flood while a decision is open, rival clicks, commit safety, keyboard parity, labels never dropped, and the sim reads (no 0.8 or 0.82 literals).

## Rules for everyone in this pass

- The sim stays byte-identical. Every number comes from it, or from a listed presentation-only adapter.
- Every shot is a real code path. A shot-only label is a defect.
- Add these to `shots/`: `notext-preview-A.png`, `notext-preview-B.png`, `notext-preview-C.png`, `notext-resolved-17.png`, `capsule.png` (overview at 460×215) and `unaffordable.png`.
- Update the README with a *Polish pass* table: every must-fix item from both reviews and from these notes, with its status (done, partial or not done) and one line of evidence or reason.
