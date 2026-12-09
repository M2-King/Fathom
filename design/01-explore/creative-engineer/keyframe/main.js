// FATHOM · Resolve — key frame. Turn 14, the Vesper Banks decision.
import { createGame } from './fathom-sim.js';
import { buildWorld, surveyState, bake } from './world.js';
import { createRenderer } from './render.js';
import { sceneObjects, drawOverlay } from './overlay.js';
import { buildStatic, buildKey, buildLab, drawLoom, buildDecision, drawRace, drawSpine, placeLabels } from './ui.js';

const t0 = performance.now();
const game = createGame();
const P = { none: game.preview(null, 8), A: game.preview('A', 8), B: game.preview('B', 8), C: game.preview('C', 8) };

const W = buildWorld();
const bakes = {};
const bakeFor = (o) => bakes[o] || (bakes[o] = bake(W,
  surveyState(W, o === 'A' ? { vesperExtraSeabed: 0.69 } : {}),
  o === 'C' ? { tidewright: 0.62 } : {}));
const B0 = bakeFor('none');

const R = createRenderer(document.getElementById('gl'), W, B0);
const stage = document.getElementById('stage');
let R2 = null;   // the deliverable: a close render of the commission, in the decision column
let scale = 1, selected = null, shown = 'none';

function layout() {
  scale = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = `scale(${scale})`;
  R.setCamera({ target: [0.80, 0.47, -0.06], dist: 3.25, el: 55, az: -4, fov: 22, shiftX: -0.25, shiftY: 0.02, dpr: Math.min(2, devicePixelRatio || 1) });
}

const S = sceneObjects(W, B0);
function show(o) {
  o = o || 'none'; shown = o;
  const b = bakeFor(o); R.upload(b);
  const f = o === 'none' ? null : P[o].frames[3];
  R.params.acc = f ? f.bedrock : game.state.models.find(m => m.id === 'bedrock').accuracy;
  R.params.seed = o === 'none' ? 1 : 7;
  R.params.samp = (o === 'B' ? 72 : game.state.gpu.training) / 80;   // training units set the sample count
  R.draw();
  if (R2) {
    R2.upload(b); Object.assign(R2.params, R.params); R2.draw();
    document.getElementById('proof-t').innerHTML = o === 'none'
      ? `Deliverable today · Bedrock <span class="num">${Math.round(R.params.acc * 100)}%</span>`
      : `Deliverable at turn 17 with <b>${o}</b> · Bedrock <span class="num">${Math.round(P[o].frames[3].bedrock * 100)}%</span>`;
  }
  const A = drawOverlay(document.getElementById('ov'), R, W, b, S, {
    petrelAway: o === 'A', tidewatchStale: o === 'A', tidewright: o === 'C',
  });
  placeLabels(stage, A, R, scale, game, b.measured, o === 'none' ? null : o);
  drawRace(P, o === 'none' ? null : o);
  drawSpine(game, P, o === 'none' ? null : o);
  drawLoom(game.state, o === 'B' ? { units: 32, train: 32 } : null);
  document.body.dataset.preview = o;
}

layout();
buildStatic(stage, game);
buildKey(stage, B0.measured, game);
buildLab(stage, game);
buildDecision(stage, game, P, {
  preview: (o) => show(o),
  select: (o) => { selected = o; show(o); },
  selected: () => selected,
});
R2 = createRenderer(document.getElementById('loupe'), W, B0);
R2.setCamera({ target: [1.13, 0.5, -0.012], dist: 0.355, el: 66, az: 35, fov: 20, dpr: Math.min(2, devicePixelRatio || 1) * Math.max(1, scale) });
show(null);
addEventListener('resize', () => { layout(); show(shown); });

// frame timing for the proposal (SwiftShader in headless runs; real GPUs are far faster)
const timing = R.measure(3);
window.__perf = { setupMs: Math.round(performance.now() - t0), worldMs: Math.round(W.buildMs), bakeMs: Math.round(B0.ms), frame: timing };
console.log('perf', JSON.stringify(window.__perf));

// fuller benchmark, run on demand: GL frame, overlay redraw, and a first-time hover re-bake
window.__bench = () => {
  const gl = R.measure(30);
  const ov = []; for (let i = 0; i < 10; i++) { const t = performance.now(); show(shown); ov.push(performance.now() - t); }
  ov.sort((a, b) => a - b);
  const sizes = { w: R.gl.drawingBufferWidth, h: R.gl.drawingBufferHeight };
  delete bakes.A; const tb = performance.now(); bakeFor('A'); const rebakeMs = Math.round(performance.now() - tb);
  const tu = performance.now(); show('A'); const firstShowA = Math.round(performance.now() - tu); show('none');
  return { glFrame: gl, fullShowCached: { median: ov[5], min: ov[0] }, buffer: sizes, rebakeMs, showAfterBakeMs: firstShowA, ...window.__perf, renderer: R.gl.getParameter(R.gl.RENDERER) };
};
