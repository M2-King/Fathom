# Phase 1: divergent exploration

Each specialist worked alone from `design/00-brief.md`, without seeing the others' folders.
Every folder holds `notes.md` (hypotheses considered and rejected), `proposal.md`, a
runnable key frame in `keyframe/` and real renders at 1920×1080 (`keyframe*.png`) plus
1366×768 (`keyframe-small.png`). All numbers on screen are simulated (Turn 14 test scene).

| Specialist | Direction | One line |
|---|---|---|
| Art Director | **Soundings** | The basin as one living cross-section; knowledge hangs as plumb lines, doubt as a shimmer of possible seabeds; the company is set into the bedrock. |
| Game Experience Designer | **Slack Water** | A turn is the still moment between two tides: the season hangs in the sky, you sign three orders, then hold to release the month and watch it play out. |
| Interaction Designer | **Dead Reckoning** | The home screen is the company's forecast: every system a lane in time, every order a line you bend, commit by holding while ink runs into the future. |
| Creative Engineer | **Resolve** | The game never shows "the ocean", only the company's reconstruction of it: assumed, measured and modelled, so the rendering technique is the state of the business. |
| Visual Designer | none | This run was stopped by an API safeguard partway through. Only an unfinished `notes.md` exists, and it is not used in selection. |

Run a key frame: `python3 -m http.server -d design/01-explore/<slug>/keyframe 8000`
