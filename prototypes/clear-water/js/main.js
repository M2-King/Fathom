// Clear Water: the sea as company knowledge. App controller.
// Every number shown comes from the sim (state, derived helpers, game.preview). This file
// decides where things go and when; see README "presentation-only".
import * as THREE from 'three';
import { createGame, DOMAIN_LABEL, modelAccuracy } from '../sim/fathom-sim.js';
import { World, PALETTE } from './world.js';
import { Knowledge, regionParams } from './knowledge.js';
import { Stage } from './stage.js';
import { viewOf, fmtM, pct, months, SIM_RULES } from './view.js';
import { ANCHOR, HARBOUR, REGIONS, REGION_ORDER, regionWeights } from './basin.js';
import { Labels } from './labels.js';
import { lateState, earlyState } from './scenarios.js';

const q = new URLSearchParams(location.search);
const SHOT = q.get('shot');
const NOTEXT = q.get('notext') === '1';
const PERF = q.get('perf') === '1';
await Promise.all(['800 30px', '700 20px', '500 18px', '400 16px', 'italic 400 16px'].map(f => document.fonts.load(`${f} "Alegreya Sans"`)));

const W = innerWidth, H = innerHeight;
const world = new World(document.getElementById('gl'), { w: W, h: H });
world.setEnvironment();
let game = createGame();
const K = new Knowledge((x, z) => world.heightAt(x, z));
const stage = new Stage(world);
const labels = new Labels(document.getElementById('labels'), world.camera);
const hud = document.getElementById('hud');
if (NOTEXT) { document.body.classList.add('notext'); labels.hidden = true; stage.setNoText(true); }

// ------------------------------------------------------------------ state
const app = {
  override: null,          // a simulated demonstration state (late / turn 1)
  know: null, view: null,
  hover: null, held: null, preview: null, pvCache: {},
  phase: 'slack',          // slack | flood | ebb
  ebb: [],                 // events of the month that just ran, ordered by consequence
  station: 'harbour', lens: 0, clientIdx: 0,
  hold: null,              // { target, t0, dur, kind }  a press-and-hold in progress
  press: null,             // the pointer press that started it
  drag: null,              // a course being drawn from a hull
  course: null,            // a course chosen from the keyboard (C), waiting for a held Enter
  frozen: !!SHOT,          // shots render one deterministic frame
  time: 12, cloudBase: 0,
  decidedTurn: null,       // the month the Banks question was answered in; Z takes it back only then
  rideAsked: false,        // first hold with the question open asks; the second lets it ride
  inspectKey: null,
};
const S = () => app.override || game.state;
const vesper = () => S().contracts.find(c => c.id === 'vesper-wind');
// the Banks question is open while nothing is chosen and the bid is still running
const questionOpen = () => !app.override && !S().decided && vesper()?.status === 'bidding' && S().turn < vesper().deadline;
const inkOn = () => !app.override && app.phase !== 'flood' && !!S().decided && app.decidedTurn === S().turn;

function refresh() {
  const k = K.compute(S());
  app.know = k;
  world.uploadKnowledge(0, k); world.uploadKnowledge(1, k);
  world.wu.uKnowMix.value = 0; world.wu.uFlood.value = -1; world.wu.uPencil.value = 0; world.wu.uInk.value = 0;
  world.setRegionParams(k.regionParams);
  app.view = viewOf(S(), K, k);
  // committed but not yet sailed: Petrel waits at its old position; its course is inked on the water
  const st0 = S();
  if (inkOn() && st0.decided === 'A' && app.petrelBefore && app.petrelBefore.turn === st0.turn) {
    const f = app.view.fleet.find(x => x.id === 'petrel');
    f.pos = app.petrelBefore.pos; f.heading = app.petrelBefore.heading; f.wake = app.petrelBefore.wake; f.pending = true;
  }
  stage.setCourse([]);
  stage.apply(app.view);
  app.pvCache = {};
  app.preview = null; stage.clearPreview();
  if (inkOn()) showInk();
  buildTargets();
}

// ------------------------------------------------------------------ stations (where the camera goes)
const fleetObjs = () => {
  const out = [];
  for (const f of app.view.fleet) {
    if (f.place === 'aboard' || f.place === 'lost' || !f.pos) continue;
    out.push(f.pos);
  }
  return out;
};
function frame(points, { h = 0.55, side = 0.15 } = {}) {
  // a pose that holds every point: centred on them, set back far enough for the widest spread
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const [x, z] of points) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, E = Math.max(x1 - x0, (z1 - z0) * 1.5);
  const d = E * 1.05 + 420;
  return { pos: [cx + d * side, d * h, cz + d * 0.92], look: [cx, 0, cz - E * 0.05] };
}
const CLIENTS = ['vesper-wind', 'halde-shipping', 'corran-cable'];
const STATIONS = {
  harbour: { key: '1', name: 'Harbour', pos: ANCHOR.camHome.pos, look: ANCHOR.camHome.look },
  hall: { key: '2', name: 'Compute hall', dyn: () => { const n = stage.nextLot.position; return { pos: [-180, 82, 860], look: [(HARBOUR.hall.x + n.x) / 2 - 60, 0, 520] }; } },
  fleet: { key: '3', name: 'Fleet', dyn: () => frame(fleetObjs(), { h: 0.42, side: 0.25 }) },
  banks: { key: '4', name: 'Vesper Banks', pos: [350, 300, -520], look: [1250, 0, -1950] },
  clients: { key: '5', name: 'Clients', dyn: () => {
    const ids = CLIENTS.filter(id => app.view.staffs[id] && stage.clientShips[id]);
    const id = ids[app.clientIdx % ids.length];
    const st = app.view.staffs[id], sh = stage.clientShips[id].position;
    const bu = (stage.deadlineBuoys[id] || []).filter(b => b.visible).map(b => [b.position.x, b.position.z]);
    return frame([st.at, [sh.x, sh.z], ...bu], { h: 0.38, side: 0.2 });
  } },
  rivals: { key: '6', name: "Abyssal's sea", pos: [-300, 1200, 600], look: [900, 0, -3600], lens: 7 },
  horizon: { key: '7', name: 'Ember Ridge', pos: [-1250, 330, -4700], look: [-1800, 60, -6900] },
  fairway: { key: '8', name: 'Fairway', pos: [1250, 190, 760], look: [420, 0, -120] },
};
const cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), from: null, to: null, t: 1, fov: 34 };
function stationPose(id) { const st = STATIONS[id]; return st.dyn ? st.dyn() : st; }
function flyTo(id, instant = false) {
  if (id === 'clients' && app.station === 'clients') app.clientIdx++; // 5 again: the next client
  app.station = id;
  const p = stationPose(id);
  const to = { pos: new THREE.Vector3(...p.pos), look: new THREE.Vector3(...p.look) };
  if (instant) { cam.pos.copy(to.pos); cam.look.copy(to.look); cam.t = 1; }
  else { cam.from = { pos: cam.pos.clone(), look: cam.look.clone() }; cam.to = to; cam.t = 0; }
  setLens(STATIONS[id].lens || 0);
  hudStrip();
}
function camUpdate(dt) {
  if (cam.t < 1 && cam.to) {
    cam.t = Math.min(1, cam.t + dt / 1.6);
    const e = cam.t < 0.5 ? 4 * cam.t ** 3 : 1 - (-2 * cam.t + 2) ** 3 / 2;
    cam.pos.lerpVectors(cam.from.pos, cam.to.pos, e);
    cam.look.lerpVectors(cam.from.look, cam.to.look, e);
    cam.pos.y += Math.sin(e * Math.PI) * cam.from.pos.distanceTo(cam.to.pos) * 0.12;
  }
  world.camera.position.copy(cam.pos); world.camera.lookAt(cam.look);
  if (world.camera.fov !== cam.fov) { world.camera.fov = cam.fov; world.camera.updateProjectionMatrix(); }
}
const LENSES = [[0, 'All knowledge'], [1, 'Bathymetry'], [2, 'Currents'], [3, 'Seabed'], [4, 'Biology'], [5, 'Acoustics'], [6, 'Weather']];
const RIVAL_LENS = { 7: 'abyssal', 8: 'tidewright', 9: 'meridian' };
const LENS_OF = { abyssal: 7, tidewright: 8, meridian: 9 };
function setLens(l) {
  app.lens = l; world.wu.uLens.value = l;
  const tint = { 7: PALETTE.abyssal, 8: PALETTE.tidewright, 9: PALETTE.meridian }[l];
  world.wu.uRivalTint.value.copy(tint || new THREE.Color(1, 1, 1));
  hudStrip();
}

// ------------------------------------------------------------------ pick targets (screen-space)
let targets = [];
function buildTargets() {
  const T = [];
  const add = (o) => { if (o.obj && !o.obj.visible) return; T.push(o); };
  add({ key: 'petrel', obj: stage.vessels.petrel, r: 70, kind: 'lever', opt: 'A', asset: 'petrel' });
  add({ key: 'hall', obj: stage.hall, r: 170, y: 16, kind: 'lever', opt: 'B', ground: 6.5, center: [HARBOUR.hall.x, HARBOUR.hall.z] });
  add({ key: 'tidewright', obj: stage.rivalShips['tidewright-halde'], r: 60, kind: 'lever', opt: 'C', rival: 'tidewright' });
  add({ key: 'kittiwake', obj: stage.vessels.kittiwake, r: 70, kind: 'asset', asset: 'kittiwake' });
  for (const [id, m] of Object.entries(stage.extraVessels)) add({ key: id, obj: m, r: 70, kind: 'asset', asset: id });
  add({ key: 'skua', obj: stage.skuaFloat, r: 60, kind: 'asset', asset: 'auv-3' });
  add({ key: 'gliders', obj: stage.gliders.children[0], r: 120, kind: 'asset', asset: 'gliders' });
  for (const id of ['abyssal-vesper', 'abyssal-corran', 'abyssal-halde', 'meridian-corran']) add({ key: id, obj: stage.rivalShips[id], r: 70, kind: 'rival', rival: id.split('-')[0] });
  for (const [id, St] of Object.entries(stage.staffs)) add({ key: 'staff-' + id, obj: St.g, r: 50, y: 90, kind: 'contract', contract: id });
  for (const [id, sh] of Object.entries(stage.clientShips)) if (CLIENTS.includes(id)) add({ key: 'client-' + id, obj: sh, r: 80, kind: 'contract', contract: id });
  add({ key: 'turbines', obj: stage.turbines[1], r: 160, y: 60, kind: 'contract', contract: 'vesper-wind' });
  add({ key: 'lantern', obj: stage.lighthouse, r: 40, y: 20, kind: 'lantern' });
  const lot = stage.clusterLot;
  add({ key: 'cluster', pt: [lot.position.x, 15, lot.position.z], r: 90, kind: 'cluster', ground: 8.5 });
  const nC = stage.containers.filter(c => c.visible).length;
  add({ key: 'lease', pt: [HARBOUR.containers[0] + 14, 16, HARBOUR.containers[1] + 6], r: 40, kind: 'lease', ground: 6.5, n: nC });
  add({ key: 'gate', pt: [(ANCHOR.emberGate[0][0] + ANCHOR.emberGate[1][0]) / 2, 10, (ANCHOR.emberGate[0][1] + ANCHOR.emberGate[1][1]) / 2], r: 600, kind: 'locked' });
  const last = stage.fairway.filter(b => b.visible).pop();
  if (last) add({ key: 'fairway', obj: last, r: 60, y: 8, kind: 'money' });
  targets = T;
}
const tv = new THREE.Vector3();
function targetPoint(t) {
  if (t.pt) return tv.set(...t.pt);
  if (t.center) return tv.set(t.center[0], (t.ground || 0) + (t.y || 0), t.center[1]);
  t.obj.getWorldPosition(tv); tv.y += t.y || 0; return tv;
}
function screenOf(t) {
  const p = targetPoint(t).clone();
  const dist = p.distanceTo(world.camera.position);
  p.project(world.camera);
  return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H, z: p.z, dist };
}
function pickAt(mx, my, list = targets) {
  let best = null, bd = 1e9;
  const f = (H / 2) / Math.tan(THREE.MathUtils.degToRad(world.camera.fov / 2));
  for (const t of list) {
    const s = screenOf(t);
    if (s.z > 1) continue;
    const rad = Math.max(24, Math.min(200, t.r * f / s.dist));
    const d = Math.hypot(s.x - mx, s.y - my) / rad;
    if (d < 1 && d < bd) { bd = d; best = t; }
  }
  return best;
}
// where the pointer meets the sea
const ray = new THREE.Raycaster(), seaPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
function seaAt(mx, my) {
  ray.setFromCamera(new THREE.Vector2((mx / W) * 2 - 1, -(my / H) * 2 + 1), world.camera);
  return ray.ray.intersectPlane(seaPlane, hitP) ? [hitP.x, hitP.z] : null;
}
function regionAt(x, z) {
  const w = regionWeights(x, z);
  let best = null, bw = 0.35;
  for (const id of REGION_ORDER) if (w[id] > bw) { bw = w[id]; best = id; }
  return best;
}

// ------------------------------------------------------------------ previews (the future in pencil) and ink
function optionOf(id) { return game.decision.options.find(o => o.id === id); }
function theirsOf(evs) { const e = evs.find(x => x.contract === 'vesper-wind' && x.theirs != null); return e ? e.theirs : null; }
const clampI = (i) => Math.max(0, Math.min(4, i));

function computePreview(key) {
  if (app.pvCache[key]) return app.pvCache[key];
  const opt = key === 'ink' ? S().decided : key;
  const actions = key === 'cluster' ? [{ type: 'buyCluster' }] : key === 'ink' ? null : key;
  const p = game.preview(actions, 4);       // this month .. four months on (expected, low, high)
  const p3 = game.preview(actions, 3);      // what the sea will look like three months on
  const p1 = game.preview(actions, 1);      // where things stand next month
  const p0 = game.preview(actions, 0);      // the moment of the decision
  const kF = K.compute(p3.final); K.diff(app.know, kF);
  const v1 = viewOf(p1.final, K, K.compute(p1.final));
  const f = p.frames, lo = p.low, hi = p.high;
  const s = S();
  const vw = s.contracts.find(c => c.id === 'vesper-wind');
  const hs = s.contracts.find(c => c.id === 'halde-shipping');
  const dIdx = clampI(vw ? vw.deadline - s.turn : 3);
  const hIdx = clampI(hs ? hs.renewsAt - s.turn : 4);
  const ab = { mid: theirsOf(p.events), lo: theirsOf(p.lowEvents), hi: theirsOf(p.highEvents) };
  const share = (p3.final.partnerships || []).find(x => x.rival === 'tidewright')?.payoutShare || 0;
  const haldeEv = p.events.find(e => e.kind === 'contract' && e.contract === 'halde-shipping') || p.events.find(e => e.kind === 'contract' && /Halde/.test(e.text));
  const pv = {
    key, opt, p, kF, v1,
    staffs: {
      'vesper-wind': { ours: f[dIdx].bedrock, lo: Math.min(lo[dIdx].bedrock, hi[dIdx].bedrock), hi: Math.max(lo[dIdx].bedrock, hi[dIdx].bedrock) },
      'halde-shipping': { ours: f[hIdx].tidewatchHalde, lo: Math.min(lo[hIdx].tidewatchHalde, hi[hIdx].tidewatchHalde), hi: Math.max(lo[hIdx].tidewatchHalde, hi[hIdx].tidewatchHalde) },
    },
    fairway: f[dIdx].runway,
    turbines: { status: f[dIdx].vesperStatus, partner: Math.round(stage.turbines.length * share) },
    gateOpens: p.events.some(e => e.kind === 'progress'),
    lines: [],
    nums: { f, lo, hi, dIdx, hIdx, ab, share, p0, haldeEv, vLo: lo[dIdx].vesperStatus, vHi: hi[dIdx].vesperStatus },
  };
  if (ab.mid != null) Object.assign(pv.staffs['vesper-wind'], { rival: ab.mid, rlo: Math.min(ab.lo, ab.hi), rhi: Math.max(ab.lo, ab.hi) });
  const ink = key === 'ink';
  const petrel = app.view.fleet.find(x => x.id === 'petrel');
  // the client that leaves: the shipping alliance's hull, sailing for Abyssal's port
  if (f[hIdx].haldeStatus === 'lost') {
    const st = app.view.staffs['halde-shipping'], port = ANCHOR.abyssalPort;
    const a = [st.at[0] - 60, st.at[1] - 280], k = 0.34, b = [a[0] + (port[0] - a[0]) * k, a[1] + (port[1] - a[1]) * k];
    pv.ghostClient = { pos: b, rot: -Math.atan2(port[1] - a[1], port[0] - a[0]) };
    pv.lines.push({ pts: curve(a, [(a[0] + b[0]) / 2 - 200, (a[1] + b[1]) / 2 + 100], b), color: '#8a4aa6', w: 12, op: 1.0, dash: ink ? 0 : 30 });
  }
  if (opt === 'A') {
    const g = v1.fleet.find(x => x.id === 'petrel');
    pv.ghostPetrel = { pos: g.pos, heading: g.heading };
    pv.lines.push({ pts: curve(petrel.pos, [-760, -1250], g.pos), color: '#ffd23a', w: 18, op: 1.0, dash: ink ? 0 : 26 });
    const ah = v1.rivalShips.find(r => r.id === 'abyssal-halde');
    // Abyssal moves in on Halde while Petrel is away: their hull, set clear of the staff's words
    if (ah) pv.ghostAbyssal = { pos: [ah.pos[0] - 260, ah.pos[1] - 120], heading: ah.heading };
  } else if (opt === 'B') {
    const g0 = p0.final.gpu;
    const blockUnits = g0.blocks.reduce((a, b) => a + b.units, 0) - (ink ? 0 : app.view.gpu.blockUnits);
    if (!ink) pv.containers = Math.ceil(blockUnits / 8);
    pv.panes = { training: g0.training, inference: g0.inference };
  } else if (opt === 'C') {
    const tw = app.view.rivalShips.find(r => r.id === 'tidewright-halde');
    if (tw) {
      // our Halde currents go to Tidewright; their Banks seabed comes to us
      pv.lines.push({ pts: curve(ANCHOR.haldeStaff, [(ANCHOR.haldeStaff[0] + tw.pos[0]) / 2 + 120, (ANCHOR.haldeStaff[1] + tw.pos[1]) / 2], tw.pos), color: '#ffd23a', w: 14, op: 1.0, dash: ink ? 0 : 22 });
      pv.lines.push({ pts: curve(tw.pos, [-500, -1350], [880, -1750]), color: '#ff6a4d', w: 18, op: 1.0, dash: ink ? 0 : 26 });
    }
  } else if (key === 'cluster') {
    pv.cluster = true;
  }
  app.pvCache[key] = pv;
  return pv;
}
function curve(a, b, c, n = 40) {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]); }
  return out;
}
function showPreview(key) {
  if (app.preview === key) return;
  if (!key) { clearPreview(); return; }
  if (app.override || app.phase === 'flood') return;
  if (S().decided && key !== 'cluster') return;
  if (key === 'cluster' && !clusterOpen()) return;
  const pv = computePreview(key);
  app.preview = key;
  world.uploadKnowledge(1, pv.kF);
  world.wu.uPencil.value = 1; world.wu.uInk.value = 0; world.wu.uKnowMix.value = 0; world.wu.uFlood.value = -1;
  futureParams(pv);
  stage.setPreview(pv);
  hudAsk();
}
// the guess on the water takes the future model's confidence: vividness is how hard the hall trains
// right after the decision; accuracy (and which waters are open) is three months on
function futureParams(pv) {
  const rp = JSON.parse(JSON.stringify(pv.kF.regionParams));
  const v0 = regionParams(pv.nums.p0.final).shelf.vivid;
  for (const k of Object.keys(rp)) if (rp[k] && typeof rp[k] === 'object') rp[k].vivid = Math.max(rp[k].vivid, v0);
  world.setRegionParams(rp);
}
function showInk() {
  const pv = computePreview('ink');
  world.uploadKnowledge(1, pv.kF);
  world.wu.uPencil.value = 1; world.wu.uInk.value = 1;
  futureParams(pv);   // ink keeps the whole projected state: B's amber guess, A's opening ridge
  stage.setPreview({ ...pv, ink: true });
}
function clearPreview() {
  if (!app.preview) return;
  app.preview = null;
  world.uploadKnowledge(1, app.know);
  world.wu.uPencil.value = 0;
  world.setRegionParams(app.know.regionParams);
  stage.clearPreview();
  if (inkOn()) showInk();
  hudAsk();
}

// ------------------------------------------------------------------ commit, orders, undo, the month
function commit(key) {
  if (app.override || app.phase === 'flood') return;
  const pf = app.view.fleet.find(x => x.id === 'petrel');
  app.petrelBefore = pf ? { pos: [...pf.pos], heading: pf.heading, wake: pf.wake, turn: S().turn } : null;
  const r = key === 'cluster' ? game.do({ type: 'buyCluster' }) : game.choose(key);
  if (r.ok && key !== 'cluster') app.decidedTurn = S().turn;
  app.held = null; app.preview = null; app.rideAsked = false;
  refresh(); hudAll();
  flash(r.ok ? (key === 'cluster' ? `Committed · ${months(r.msg)} Z takes it back until the month runs.` : 'Committed and inked on the water · Z takes it back until the month runs') : months(r.msg));
}
function order(action, okText) {
  if (app.override || app.phase === 'flood') return;
  const r = game.do(action);
  refresh(); hudAll();
  flash(r.ok ? `${months(r.msg)}${okText ? ' ' + okText : ''} · Z takes it back until the month runs` : months(r.msg));
}
function undo() {
  if (app.phase === 'flood' || app.override) return;
  if (game.undo()) {
    if (!S().decided) app.decidedTurn = null;
    app.held = null; app.course = null; refresh(); hudAll(); flash('Taken back.');
  } else flash('Nothing to take back: the month has run.');
}
let flashT = 0;
function flash(msg) { if (app.frozen) return; app.flashMsg = msg; flashT = 4; hudAsk(); }

// a hull's survey order: where the course ends decides the water; the domain is the one that water's
// open contract asks for, else the least-known of the four a hull can survey (presentation rule, README)
function surveyFor(vesselId, region) {
  const s = S();
  const c = s.contracts.find(x => x.region === region && ['bidding', 'open', 'active'].includes(x.status) && x.needs.some(n => n.data));
  const R = s.regions.find(r => r.id === region);
  let domain = c ? c.needs.find(n => n.data).data : null;
  if (!domain || (R && R.coverage[domain] >= 0.98)) domain = ['bathymetry', 'seabed', 'currents', 'biology'].sort((a, b) => R.coverage[a] - R.coverage[b])[0];
  return { type: 'assign', vessel: vesselId, region, domain };
}
const canSail = (t) => {
  if (!t || app.override || app.phase === 'flood') return false;
  const f = t.asset && app.view.fleet.find(x => x.id === t.asset);
  if (!f || f.kind !== 'vessel' || f.status === 'maintenance') return false;
  return t.asset !== 'petrel' || !questionOpen(); // while the Banks question is open, Petrel is its lever
};

const flood = { t: 0, dur: 4.2, k0: null, k1: null, v0: null, v1: null, ev: null, fast: false };
function requestFlood() {
  if (app.override || app.phase === 'flood') return;
  if (questionOpen() && !app.rideAsked) { app.rideAsked = true; hudAll(); return; }
  startFlood();
}
const RANK = { contract: 0, progress: 1, rival: 2, fleet: 3, model: 4, data: 5, gpu: 6 };
function startFlood() {
  if (app.phase === 'flood' || app.override) return;
  app.preview = null; stage.clearPreview(); app.held = null; app.course = null; app.drag = null;
  flood.k0 = app.know; flood.v0 = app.view;
  flood.ev = game.endTurn();
  flood.k1 = K.compute(game.state); K.diff(flood.k0, flood.k1);
  flood.v1 = viewOf(game.state, K, flood.k1);
  world.uploadKnowledge(0, flood.k0); world.uploadKnowledge(1, flood.k1);
  world.wu.uFlood.value = 0; world.wu.uKnowMix.value = 0; world.wu.uPencil.value = 0; world.wu.uInk.value = 0;
  flood.t = 0; flood.fast = false; app.phase = 'flood';
  flood.opens = !flood.v0.regions.ember.unlocked && flood.v1.regions.ember.unlocked;
  stage.gateHold = flood.opens ? true : null;
  stage.setCourse([]);
  stage.apply(flood.v0);
  hudAll();
}
function floodStep(t) {
  flood.t = t;
  world.wu.uFlood.value = t;
  world.wu.uKnowMix.value = smooth01((t - 0.55) / 0.45);
  world.setRegionParams(lerpParams(flood.k0.regionParams, flood.k1.regionParams, smooth01(t)));
  stage.tweenView(flood.v0, flood.v1, smooth01(t));
  // the ridge opens: the boom is hauled aside against the western shore
  if (flood.opens) stage.setGate(smooth01((t - 0.5) / 0.45));
  world.common.uCloudT.value = app.cloudBase + t * 520;
  if (t >= 1) endFlood();
}
function endFlood() {
  app.phase = 'ebb';
  app.ebb = flood.ev.filter(e => e.kind !== 'turn').map((e, i) => ({ ...e, i })).sort((a, b) => ((RANK[a.kind] ?? 7) - (RANK[b.kind] ?? 7)) || (a.i - b.i));
  app.cloudBase += 520; world.common.uCloudT.value = app.cloudBase;
  stage.gateHold = null; app.rideAsked = false;
  refresh();
  hudAll();
}
const smooth01 = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
function lerpParams(a, b, t) {
  const o = {};
  for (const k of Object.keys(a)) {
    if (typeof a[k] === 'number') o[k] = a[k] + (b[k] - a[k]) * t;
    else { o[k] = {}; for (const kk of Object.keys(a[k])) o[k][kk] = a[k][kk] + (b[k][kk] - a[k][kk]) * t; }
  }
  return o;
}

// ------------------------------------------------------------------ words on the world
const M = (t) => `month ${t}`;
function regionLabelPos(id) { const R = REGIONS[id]; return [R.label[0], 30, R.label[1]]; }
const OURS_NAME = { bedrock: 'Bedrock', tidewatch: 'Tidewatch', shoal: 'Shoal' };
function staffWords(c, stf, v) {
  const ours = stf.ours[0];
  const nm = OURS_NAME[ours.id] || (c.id === 'corran-cable' ? 'Corran survey' : 'Our survey');
  let text = `${nm} ${pct(ours.v)}`;
  let sub = c.status === 'active' ? `needs ${pct(stf.bar)} to renew in ${M(c.when)}` : c.status === 'won' ? `won in ${M(c.deadline)}` : c.status === 'lost' ? `lost in ${M(c.deadline || c.when)}` : `needs ${pct(stf.bar)} by ${M(c.when)}`;
  if (stf.rival && c.status !== 'won' && c.status !== 'lost') {
    const rn = v.rivals[stf.rival.id].name.split(' ')[0];
    sub += ` · ${rn} ${stf.rival.readiness != null ? `${pct(stf.rival.readiness)} ready` : pct(stf.rival.v)}`;
  }
  // a future held or committed: the staff carries its projection, as the fairway does
  const key = app.preview && app.preview !== 'cluster' ? app.preview : inkOn() ? 'ink' : null;
  if (key && (c.id === 'vesper-wind' || c.id === 'halde-shipping')) {
    const pv = computePreview(key), n = pv.nums, s = S();
    if (c.id === 'vesper-wind') {
      const fD = n.f[n.dIdx], dl = s.turn + n.dIdx;
      text = `${nm} ${pct(ours.v)} → ${pct(fD.bedrock)}`;
      const odds = n.vLo !== n.vHi ? ' · could go either way' : '';
      sub = `${fD.vesperStatus === 'won' ? 'wins' : 'loses'} in ${M(dl)} against Abyssal's ${pct(n.ab.mid)}${odds}`;
    } else {
      const fH = n.f[n.hIdx], hl = s.turn + n.hIdx;
      text = `${nm} ${pct(ours.v)} → ${pct(fH.tidewatchHalde)}`;
      sub = fH.haldeStatus === 'lost' ? `lost to Abyssal in ${M(hl)}` : (n.haldeEv && /undercut/.test(n.haldeEv.text) ? `renews in ${M(hl)} at a lower price` : `renews in ${M(hl)}`);
    }
  }
  return { text, sub };
}
function worldLabels() {
  const v = app.view, s = S(), st = app.station;
  // the hover (or held) words replace the touched thing's own name
  const hks = new Set([app.hover && !app.drag ? app.hover.key : null, { A: 'petrel', B: 'hall', C: 'tidewright', cluster: 'cluster' }[app.held]]);
  const hk = (k) => hks.has(k);
  const home = st === 'harbour' && !app.override;
  labels.begin('w:');
  // place names: at home only the two waters the question is about
  const placeMax = { shelf: 5200, halde: 9000, vesper: 9000, corran: 14000, ember: 16000 };
  for (const [id, r] of Object.entries(v.regions)) {
    if (!REGIONS[id]) continue;
    if (home && id !== 'halde' && id !== 'vesper') continue;
    if (id === 'ember' && !r.unlocked) continue; // the boom carries Ember's words while it is closed
    const sub = r.unlocked ? `we know ${pct(r.knowledge)} of it` : 'closed to us';
    labels.set('w:place:' + id, { at: regionLabelPos(id), text: r.name, sub: home ? null : sub, cls: 'place', pri: app.override ? 9.6 : 3, max: placeMax[id] || 14000 });
  }
  // our hulls: Petrel always (it is a lever); the rest at the Fleet station, or on hover
  for (const f of v.fleet) {
    const obj = f.kind === 'vessel' ? (stage.vessels[f.id] || stage.extraVessels[f.id]) : f.id === 'auv-3' ? stage.skuaFloat : f.kind === 'swarm' ? stage.gliders.children[0] : stage.extraAuvs[f.id]?.fl;
    if (!obj || f.place === 'aboard' || f.place === 'lost') continue;
    const atFleet = st === 'fleet' || app.override;
    if ((f.id !== 'petrel' && !atFleet) || hk(f.id) || (hk('skua') && f.id === 'auv-3')) continue;
    let sub = '';
    if (f.status === 'maintenance') sub = `in dry dock · ready in ${f.maintenanceLeft} month${f.maintenanceLeft > 1 ? 's' : ''}`;
    else if (f.task) sub = `${DOMAIN_LABEL[f.task.domain].toLowerCase()} · ${v.regions[f.region]?.name || ''}`;
    else if (f.status === 'in-port') sub = 'in port, ready';
    if (f.status === 'at-risk') sub = `at risk in ${v.regions[f.region].name} · ${pct(f.risk)} chance of loss`;
    labels.set('w:hull:' + f.id, { at: obj, y: f.kind === 'vessel' ? (f.place === 'drydock' ? 34 : 48) : 30, text: f.name, sub: atFleet ? sub : null, cls: 'ours', pri: f.id === 'petrel' ? 9.5 : 5, max: f.id === 'petrel' ? 9000 : 7000, always: f.id === 'petrel' && home });
  }
  // rivals at sea: Tidewright always (a lever); the others at their station or on hover
  for (const rs of v.rivalShips) {
    const r = v.rivals[rs.rival];
    const tw = rs.rival === 'tidewright';
    if ((!tw && st !== 'rivals' && !app.override) || hk(tw ? 'tidewright' : rs.id)) continue;
    const what = rs.id === 'abyssal-vesper' ? 'surveying the Banks' : rs.id === 'abyssal-halde' ? 'probing Halde Strait' : tw ? (questionOpen() ? 'offering a trade' : 'surveying Halde Strait') : rs.id.endsWith('corran') ? 'surveying the trench' : '';
    labels.set('w:rival:' + rs.id, { at: stage.rivalShips[rs.id], y: 55, text: r.name.split(' ')[0], sub: what, cls: rs.rival, pri: tw ? 9.4 : 4, max: 9000, always: tw && home });
  }
  // contracts: the staffs carry the race; client hulls are named at the Clients station
  for (const c of v.contracts) {
    const S0 = stage.staffs[c.id], stf = v.staffs[c.id];
    if (!S0 || !stf) continue;
    const ship = stage.clientShips[c.id];
    const atClients = st === 'clients' || st === 'banks' || app.override;
    if (stf.hidden) { if (ship && atClients) labels.set('w:client:' + c.id, { at: ship, y: 26, text: c.client, sub: `pays ${fmtM(c.perTurn)} a month · renews ${M(c.when)}`, cls: 'client small', pri: 3, max: 3500 }); continue; }
    if (!S0.g.visible) continue;
    const w = staffWords(c, stf, v);
    labels.set('w:staff:' + c.id, { at: S0.fOurs, y: 6, text: w.text, sub: w.sub, cls: 'ours staffnum', pri: 9, anchor: 'left', max: 12000, keep: true });
    if (ship && ship.visible && atClients) {
      const sub = c.status === 'active' ? `pays ${fmtM(c.perTurn)} a month · renews ${M(c.when)}` : c.status === 'won' ? `docked · ours from ${M(c.deadline)}` : c.status === 'lost' ? `sailing for ${v.rivals.abyssal.name.split(' ')[0]}` : c.payout ? `${fmtM(c.payout)} · decides ${M(c.when)}` : '';
      labels.set('w:client:' + c.id, { at: ship, y: 70, text: c.client, sub, cls: 'client', pri: 5, max: 9000 });
    }
  }
  // the harbour
  const g = v.gpu;
  if (!hk('hall')) labels.set('w:hall', { at: [HARBOUR.hall.x, 30, HARBOUR.hall.z - 30], text: 'Compute hall', sub: st === 'hall' ? `${g.total} GPUs · ${g.training} training · ${g.inference} serving` : null, cls: 'ours', pri: 9.3, max: 6000, always: home });
  if (st === 'hall') {
    const lot = stage.clusterLot.position;
    const afford = v.company.cash >= g.clusterPrice;
    if (!hk('cluster')) labels.set('w:cluster', { at: [lot.x, 30, lot.z], text: g.cluster ? `Cluster arriving · ${g.cluster.installLeft} month${g.cluster.installLeft === 1 ? '' : 's'}` : afford ? 'Empty lot' : 'Lot roped off', sub: g.cluster ? `${g.cluster.units} GPUs` : afford ? `room for a ${g.clusterUnits}-GPU cluster · ${fmtM(g.clusterPrice)}` : `a cluster costs ${fmtM(g.clusterPrice)} · we hold ${fmtM(v.company.cash)}`, cls: 'small' + (afford || g.cluster ? '' : ' locked'), pri: 5, max: 3000 });
    labels.set('w:rented', { at: [HARBOUR.containers[0] + 14, 32, HARBOUR.containers[1]], text: `${g.leased + g.blockUnits} rented`, sub: `${(g.spot * 1000).toFixed(1)}k per GPU a month`, cls: 'small', pri: 5, max: 3000 });
  }
  // the fairway: months of runway (one figure; with a future held, the figure at that future's deadline)
  const lastB = stage.fairway.filter(b => b.visible).pop() || stage.fairway[0];
  const pvKey = app.preview || (inkOn() ? 'ink' : null);
  let rwText = `${v.company.runway.toFixed(1)} months of runway`, rwSub = null;
  if (pvKey) {
    const pv = computePreview(pvKey), n = pv.nums;
    rwText = `${v.company.runway.toFixed(1)} → ${pv.fairway.toFixed(1)} months of runway`;
    rwSub = `by ${M(S().turn + n.dIdx)}`;
  } else if (st === 'fairway') rwSub = `if revenue stopped: ${fmtM(v.company.cash)} in hand, costs ${fmtM(v.company.costs.total)} a month`;
  if (!(app.hover && app.hover.kind === 'money')) labels.set('w:fairway', { at: lastB, y: 22, text: rwText, sub: rwSub, cls: 'ours' + (pvKey && computePreview(pvKey).fairway < 4 ? ' danger' : ''), pri: 8, max: 9000, anchor: 'left', keep: true, force: true });
  // the closed ridge: its words stand on the boom
  if (!v.regions.ember.unlocked && (home || st === 'horizon' || st === 'rivals' || app.override) && !(app.hover && app.hover.kind === 'locked')) labels.set('w:gate', { at: [(ANCHOR.emberGate[0][0] + ANCHOR.emberGate[1][0]) / 2, 30, ANCHOR.emberGate[0][1]], text: 'Ember Ridge · closed', sub: home ? null : gateWhy(v), cls: 'locked small', pri: 4.5, max: 16000 });
  // model names where they live, at the models station
  if (st === 'banks') {
    const m = v.models;
    labels.set('w:m:bedrock', { at: [1500, 40, -2150], text: `Bedrock v${m.bedrock.version}`, sub: `${m.bedrock.status}${m.bedrock.training ? ` ${m.bedrock.training.progress} of ${m.bedrock.training.length}` : ''} · the guess you see on the Banks`, cls: 'ours', pri: 6, max: 6000 });
    if (m.tidewatch) labels.set('w:m:tidewatch', { at: [-1350, 40, -1900], text: `Tidewatch v${m.tidewatch.version}`, sub: `${pct(m.tidewatch.acc)} · ${m.tidewatch.clients} clients · the current streaks`, cls: 'ours', pri: 6, max: 9000 });
  }
  if (app.phase === 'ebb' || app.override) ebbLabels();
  labels.sweep('w:');
  // hover, held, drag
  labels.begin('h:');
  if (app.hover && !app.drag) hoverLabel(app.hover);
  const heldT = app.held && targets.find(t => t.opt === app.held || (app.held === 'cluster' && t.kind === 'cluster'));
  if (heldT && heldT !== app.hover && !S().decided) {
    const p = targetPoint(heldT);
    labels.set('h:held', { at: [p.x, p.y, p.z], dy: heldT.key === 'petrel' || heldT.key === 'tidewright' ? -26 : -40, text: `Holding: ${heldT.opt ? optionOf(heldT.opt).title : 'the cluster order'}`, sub: 'press and hold it, or hold Enter, to commit · Esc puts it down', cls: 'hover held', pri: 19, always: true });
  }
  const cr = app.drag || app.course;
  if (cr && cr.end) {
    const R = cr.region && S().regions.find(r => r.id === cr.region);
    const vname = app.view.fleet.find(f => f.id === cr.vessel).name;
    const a = cr.region ? surveyFor(cr.vessel, cr.region) : null;
    const text = !R ? `${vname}: draw the course into a water` : !R.unlocked ? `${R.name} is closed to us` : `${vname} → ${DOMAIN_LABEL[a.domain].toLowerCase()} in ${R.name}`;
    const sub = !R || !R.unlocked ? 'let go to cancel' : app.drag ? 'let go to order it · Esc cancels' : 'C for another water · hold Enter to order it · Esc cancels';
    labels.set('h:course', { at: [cr.end[0], 20, cr.end[1]], dy: -24, text, sub, cls: 'hover' + (R && !R.unlocked ? ' locked' : ''), pri: 21, always: true });
  }
  labels.sweep('h:');
}
function gateWhy(v) {
  const c = S().contracts.find(x => x.id === SIM_RULES.tier3Contract);
  return `opens at tier 3: reputation ${SIM_RULES.tier3Rep} and ${c ? c.name.replace(/ Offshore.*/, '') : 'the Banks'} won · we are tier ${v.company.tier}, reputation ${v.company.rep}`;
}
function hudReserve() {
  labels.reserved = [];
  for (const id of ['mast', 'ask', 'strip', 'hint']) {
    const el = document.getElementById(id);
    if (!el || !el.offsetParent) continue;
    const r = el.getBoundingClientRect();
    if (r.width && r.height) labels.reserved.push([r.left, r.top, r.right, r.bottom]);
  }
}
function ebbAnchor(e) {
  if (e.asset) { const o = stage.vessels[e.asset] || (e.asset === 'auv-3' ? stage.skuaFloat : null); if (o && o.visible) return { at: o, y: 120 }; }
  if (e.kind === 'progress') return { at: [(ANCHOR.emberGate[0][0] + ANCHOR.emberGate[1][0]) / 2, 260, ANCHOR.emberGate[0][1] + 400] };
  if (e.rival === 'abyssal') { const o = stage.rivalShips['abyssal-halde']; if (o.visible) return { at: o, y: 110 }; }
  if (e.rival === 'tidewright') return { at: stage.rivalShips['tidewright-halde'], y: 110 };
  if (e.contract) { const ship = stage.clientShips[e.contract]; if (ship && ship.visible) return { at: ship, y: 140 }; const S0 = stage.staffs[e.contract] || stage.staffs['vesper-wind']; return { at: S0.g, y: 230 }; }
  if (e.model) return { at: e.model === 'tidewatch' ? stage.staffs['halde-shipping'].g : stage.staffs['vesper-wind'].g, y: 260 };
  if (e.kind === 'gpu') return { at: [HARBOUR.hall.x, 90, HARBOUR.hall.z] };
  return { at: [0, 200, -1500] };
}
function ebbLabels() {
  app.ebb.forEach((e, i) => {
    labels.set('w:ebb:' + i, { ...ebbAnchor(e), text: months(e.text), cls: 'event ' + (e.severity || 'info'), pri: 10 - i * 0.1, max: 20000, push: true, keep: i < 4 });
  });
}
function hoverLabel(t) {
  const v = app.view, s = S();
  const at = targetPoint(t).clone();
  // levers on the far side of the boom keep their words below the floats, where their own name sat
  const lift = { at: [at.x, at.y, at.z], y: 0, dy: t.key === 'petrel' || t.key === 'tidewright' ? -26 : -60 };
  let text = '', sub = '', cls = '';
  if (t.kind === 'lever') {
    const o = optionOf(t.opt);
    if (s.decided) {
      if (app.decidedTurn === s.turn) { text = t.opt === s.decided ? 'Chosen this month' : `Not chosen: ${o.title}`; sub = 'Z takes it back until the month runs'; }
      else { text = t.opt === 'A' ? 'Petrel' : t.opt === 'B' ? 'Compute hall' : 'Tidewright'; sub = `the Banks question was answered in an earlier month: ${optionOf(s.decided).title}`; }
      if (app.decidedTurn !== s.turn && t.opt === 'A') { const f = v.fleet.find(x => x.id === 'petrel'); text = 'Petrel'; sub = `${f.task ? `${DOMAIN_LABEL[f.task.domain]} ${Math.round(f.task.progress)} of ${f.task.length} months · ` : ''}condition ${pct(f.condition)}${canSail(t) ? ' · drag a course to send it' : ''}`; }
      if (app.decidedTurn !== s.turn && t.opt === 'C') sub = 'click to see the sea as Tidewright does';
    } else if (!questionOpen()) { text = o.title; sub = 'the Banks question is closed'; }
    else { text = o.title; sub = app.held === t.opt ? 'Press and hold to commit' : 'Click to hold this future · press and hold to commit'; }
  } else if (t.kind === 'asset') {
    const f = v.fleet.find(x => x.id === t.asset);
    text = f.name;
    if (f.status === 'maintenance') { sub = `Unavailable: in dry dock for ${f.maintenanceLeft} more month${f.maintenanceLeft > 1 ? 's' : ''}`; cls = ' unavailable'; }
    else if (f.status === 'at-risk') sub = `${pct(f.risk)} chance of losing it this month · condition ${pct(f.condition)} · hold to recall it`;
    else sub = `${f.task ? `${DOMAIN_LABEL[f.task.domain]} ${Math.round(f.task.progress)} of ${f.task.length} months · ` : f.status === 'in-port' || f.status === 'idle' ? 'in port, ready · ' : ''}condition ${pct(f.condition)}${canSail(t) ? ' · drag a course to send it' : ''}`;
  } else if (t.kind === 'rival') {
    const r = v.rivals[t.rival];
    text = r.name; sub = `${pct(r.share)} of the market · ${r.gpu} GPUs · click to see the sea as they do`;
  } else if (t.kind === 'contract') {
    const c = v.contracts.find(x => x.id === t.contract);
    if (!c) return;
    text = c.name; sub = c.status === 'active' ? `${c.client} · ${fmtM(c.perTurn)} a month · renews ${M(c.when)}` : `${c.client}${c.payout ? ` · ${fmtM(c.payout)}` : ''} · ${c.status} · ${M(c.when)}`;
  } else if (t.kind === 'lantern') {
    text = 'The lantern'; sub = app.override ? 'A simulated state: the month cannot run' : questionOpen() && !app.rideAsked ? 'Hold to let the month run · the Banks question is still open' : 'Hold to let the month run';
  } else if (t.kind === 'cluster') {
    const g = v.gpu;
    text = g.cluster ? 'Cluster on its way' : `Order a ${g.clusterUnits}-GPU cluster`;
    if (g.cluster) sub = `online in ${g.cluster.installLeft} month${g.cluster.installLeft === 1 ? '' : 's'}`;
    else if (v.company.cash >= g.clusterPrice) sub = `${fmtM(g.clusterPrice)} now · click to see it, hold to order`;
    else { sub = `Unaffordable: ${fmtM(g.clusterPrice)} against ${fmtM(v.company.cash)} in hand`; cls = ' unavailable'; }
  } else if (t.kind === 'lease') {
    const g = v.gpu;
    text = `Rent 8 more GPUs`; sub = `${fmtM(8 * g.spot)} a month at today's spot price · hold to rent · ${g.leased + g.blockUnits} rented now`;
  } else if (t.kind === 'locked') {
    if (v.regions.ember.unlocked) { text = 'Ember Ridge is open'; sub = `we know ${pct(v.regions.ember.knowledge)} of it`; }
    else { text = 'Ember Ridge is closed to us'; sub = gateWhy(v); cls = ' locked'; }
  } else if (t.kind === 'money') {
    text = `${v.company.runway.toFixed(1)} months of runway`; sub = `if revenue stopped: ${fmtM(v.company.cash)} in hand, costs ${fmtM(v.company.costs.total)} a month · earning ${fmtM(v.company.revenue)} a month`;
  }
  labels.set('h:hover', { ...lift, text, sub, cls: 'hover' + cls, pri: 20, always: true, max: 1e9 });
}

// ------------------------------------------------------------------ the HUD (words in the sky and along the shore)
function hudAll() { hudMast(); hudAsk(); hudStrip(); }
function hudMast() {
  const s = S(), v = app.view;
  const phase = app.phase === 'flood' ? 'the month is running · any key hurries it'
    : app.override ? 'a simulated demonstration state'
    : inkOn() ? 'order given · hold Space to run the month'
    : app.phase === 'ebb' ? 'the month has landed · your move' : 'slack water · your move';
  let el = document.getElementById('mast');
  if (!el) { el = document.createElement('div'); el.id = 'mast'; hud.appendChild(el); }
  el.innerHTML = `<div class="name">${s.company.name}</div>
    <div class="when">Month ${app.phase === 'flood' ? `${s.turn - 1} → ${s.turn}` : s.turn} of ${s.seasonLength} · ${phase}</div>
    <div class="money">${fmtM(v.company.cash)} in hand · ${v.company.tierName} · reputation ${v.company.rep}</div>
    <div class="sim">prototype · simulated data${app.override ? ' · this state is a simulated demonstration' : ''}</div>`;
}
function questionWords() {
  const s = S(), vw = vesper();
  return {
    h: 'Abyssal has bid for the Vesper Banks wind siting',
    sub: `Bedrock must read the Banks at ${pct(vw.needs[0].min)} by month ${vw.deadline}. It reads ${pct(modelAccuracy(s, 'bedrock'))} today. Touch Petrel, the compute hall or Tidewright's boat to see each future on the water.`,
  };
}
// a runway under four months is said in the danger tone, wherever it is said
const rwWords = (r) => r < 4 ? `<b class="danger">${r.toFixed(1)} months</b>` : `${r.toFixed(1)} months`;
function hudAsk() {
  const s = S(), v = app.view;
  let el = document.getElementById('ask');
  if (!el) { el = document.createElement('div'); el.id = 'ask'; hud.appendChild(el); }
  let h = '', sub = '';
  if (app.preview && app.preview !== 'cluster') {
    const pv = computePreview(app.preview), o = optionOf(app.preview), n = pv.nums;
    const fD = n.f[n.dIdx], dl = s.turn + n.dIdx;
    h = o.title;
    const rw = `Runway ${rwWords(fD.runway)} by month ${dl}.`;
    if (app.preview === 'A') sub = `Bedrock ${pct(fD.bedrock)} by month ${dl} against Abyssal's ${pct(n.ab.mid)}. Halde forecasts dip to ${pct(Math.min(...n.f.map(x => x.tidewatchHalde)))} while Petrel is away. ${rw}`;
    if (app.preview === 'B') sub = `Bedrock lands between ${pct(pv.staffs['vesper-wind'].lo)} and ${pct(pv.staffs['vesper-wind'].hi)} by month ${dl}; Abyssal between ${pct(Math.min(n.ab.lo, n.ab.hi))} and ${pct(Math.max(n.ab.lo, n.ab.hi))}. ${rw}`;
    if (app.preview === 'C') sub = `Bedrock ${pct(fD.bedrock)} by month ${dl}. Tidewright takes ${pct(n.share)} of the payout and grows from ${pct(s.rivals.find(r => r.id === 'tidewright').share)} to ${pct(fD.tidewrightShare)} of the market. ${rw}`;
    const later = (pv.p.events || []).filter(e => e.kind === 'contract' && e.turn > dl - 1 && /Halde/.test(e.text)).map(e => `Month ${e.turn}: ${months(e.text)}`);
    if (later[0]) sub += `<br><em>${later[0]}</em>`;
  } else if (app.preview === 'cluster') {
    const pv = computePreview('cluster'), n = pv.nums;
    h = `Order the ${v.gpu.clusterUnits}-GPU cluster for ${fmtM(v.gpu.clusterPrice)}`;
    sub = `Runway ${rwWords(n.f[n.dIdx].runway)} by month ${s.turn + n.dIdx}, if revenue stopped.`;
  } else if (app.override) {
    h = s.turn === 1 ? 'The first month: the sea is almost all unknown' : `Month ${s.turn}: eight waters, ten hulls, three open matters`;
    sub = 'A simulated demonstration state, edited from a real sim state in our own code.';
  } else if (app.phase === 'flood') {
    h = `Month ${s.turn - 1} becomes month ${s.turn}`;
    sub = 'Water clears where our ships pass. Rivals move. The clients come one buoy closer.';
  } else if (app.rideAsked && questionOpen()) {
    h = 'The Banks question is still open';
    sub = 'Hold again to let it ride: no choice this month, and Bedrock keeps its own pace. Or touch Petrel, the compute hall or Tidewright\'s boat.';
  } else if (inkOn()) {
    h = optionOf(s.decided).title;
    sub = 'Inked on the water. Hold Space, or hold the lantern, to let the month run. Z takes it back until then.';
  } else if (app.phase === 'ebb') {
    const good = app.ebb.filter(e => e.severity === 'good').length, bad = app.ebb.filter(e => e.severity === 'bad' || e.severity === 'warn').length;
    const tally = `Month ${s.turn}: ${app.ebb.length ? `${app.ebb.length} thing${app.ebb.length > 1 ? 's' : ''} landed` : 'a quiet month'}${good || bad ? ` (${[good ? `${good} in our favour` : '', bad ? `${bad} against us` : ''].filter(Boolean).join(', ')})` : ''}, each written where it happened.`;
    if (questionOpen()) { const qw = questionWords(); h = qw.h; sub = `${tally} ${qw.sub}`; }
    else { h = tally.replace(/, each.*/, ''); sub = 'Each one is written where it happened. Drag a course from a hull, hold the containers to rent, or hold Space to run the next month.'; }
  } else if (questionOpen()) {
    const qw = questionWords(); h = qw.h; sub = qw.sub;
  } else {
    h = `Month ${s.turn}`; sub = 'Drag a course from a hull, hold the containers to rent compute, or hold Space to run the month.';
  }
  if (flashT > 0 && app.flashMsg) sub = app.flashMsg;
  el.innerHTML = `<div class="h">${h}</div><div class="s">${sub}</div>`;
}
function hudStrip() {
  let el = document.getElementById('strip');
  if (!el) { el = document.createElement('div'); el.id = 'strip'; hud.appendChild(el); }
  el.innerHTML = Object.entries(STATIONS).map(([id, st]) => `<a data-st="${id}" class="${id === app.station ? 'on' : ''}"><i>${st.key}</i>${st.name}</a>`).join('');
  let h = document.getElementById('hint');
  if (!h) { h = document.createElement('div'); h.id = 'hint'; hud.appendChild(h); }
  const lensName = RIVAL_LENS[app.lens] ? `R · seeing as ${app.view?.rivals[RIVAL_LENS[app.lens]].name}` : `L · lens: ${LENSES.find(l => l[0] === app.lens)?.[1] || ''}`;
  h.innerHTML = `<span class="lens">${lensName}</span><span class="lens">I · inspect</span><span class="hold"><b class="ring"></b>hold Space · let the month run</span>`;
}
document.addEventListener('click', (e) => { const a = e.target.closest('#strip a'); if (a) flyTo(a.dataset.st); });

// ------------------------------------------------------------------ input
const mouse = { x: -1, y: -1 };
const canvas = world.renderer.domElement;
function setHover(t) {
  if (app.hover === t) return;
  app.hover = t;
  document.body.style.cursor = t ? 'pointer' : 'default';
  if (!app.held && app.phase !== 'flood') showPreview(t && t.kind === 'lever' && questionOpen() ? t.opt : (t && t.kind === 'cluster' && clusterOpen() ? 'cluster' : null));
}
// what a press-and-hold does to a thing
function holdKind(t) {
  if (!t || app.override) return null;
  if (t.kind === 'lever' && questionOpen()) return 'commit';
  if (t.kind === 'cluster' && clusterOpen()) return 'commit';
  if (t.kind === 'lantern') return 'flood';
  if (t.kind === 'lease') return 'lease';
  if (t.kind === 'asset' && t.asset === 'auv-3' && app.view.fleet.find(f => f.id === 'auv-3')?.status === 'at-risk') return 'recall';
  return null;
}
function hurry() { if (app.phase === 'flood') flood.fast = true; }
canvas.addEventListener('pointerdown', (e) => {
  if (app.phase === 'flood') { hurry(); return; }
  const t = pickAt(e.clientX, e.clientY);
  app.press = { t, x: e.clientX, y: e.clientY, done: false, cancelled: false };
  if (!t) { if (app.held) { app.held = null; showPreview(null); } return; }
  const k = holdKind(t);
  if (k) app.hold = { target: t, t0: performance.now(), dur: k === 'flood' ? 0.9 : 0.8, kind: k, pointer: true };
});
canvas.addEventListener('pointermove', (e) => {
  mouse.x = e.clientX; mouse.y = e.clientY;
  if (app.phase === 'flood') return;
  const pr = app.press;
  if (pr && e.buttons & 1 && pr.t) {
    const moved = Math.hypot(e.clientX - pr.x, e.clientY - pr.y);
    if (!app.drag && !pr.done && !pr.cancelled && moved > 14 && canSail(pr.t)) { app.hold = null; stage.setHold(0, 0, 0, 1, 0); app.drag = { vessel: pr.t.asset, region: null, end: null }; }
    else if (app.hold && app.hold.pointer && (moved > 12 || pickAt(e.clientX, e.clientY) !== app.hold.target)) {
      // a press-and-hold is a still press: moving away cancels it, so nothing is committed by a slip
      app.hold = null; pr.cancelled = true; stage.setHold(0, 0, 0, 1, 0);
    }
  }
  if (app.drag) { updateCourse(app.drag, seaAt(e.clientX, e.clientY)); return; }
  setHover(pickAt(mouse.x, mouse.y));
});
canvas.addEventListener('pointerup', () => {
  const pr = app.press; app.press = null;
  if (app.drag) {
    const d = app.drag; app.drag = null; drawCourses();
    const R = d.region && S().regions.find(r => r.id === d.region);
    if (R) order(surveyFor(d.vessel, d.region)); else flash('No water there: the course is dropped.');
    return;
  }
  const h = app.hold;
  if (h && h.pointer) { app.hold = null; stage.setHold(0, 0, 0, 1, 0); }
  if (!pr || pr.cancelled || pr.done || !pr.t) return;
  click(pr.t); // released before the hold completed: a click picks it up, it never commits
});
canvas.addEventListener('dblclick', (e) => {
  const t = pickAt(e.clientX, e.clientY); if (!t) return;
  if (t.kind === 'rival' || (t.kind === 'lever' && t.rival && !questionOpen())) { setLens(LENS_OF[t.rival]); return; }
  const st = { lever: t.opt === 'B' ? 'hall' : 'fleet', asset: 'fleet', contract: 'clients', cluster: 'hall', lease: 'hall', locked: 'horizon', money: 'fairway', lantern: 'harbour' }[t.kind];
  if (st) flyTo(st);
});
canvas.addEventListener('wheel', (e) => {
  const d = new THREE.Vector3().subVectors(cam.look, cam.pos);
  const len = d.length();
  const nl = Math.max(200, Math.min(9000, len * Math.exp(e.deltaY * 0.001)));
  cam.pos.copy(cam.look).addScaledVector(d.normalize(), -nl);
  cam.t = 1;
}, { passive: true });
function click(t) {
  if (t.kind === 'lever' && questionOpen()) { app.held = app.held === t.opt ? null : t.opt; app.preview = null; showPreview(app.held || t.opt); }
  else if (t.kind === 'cluster' && clusterOpen()) { app.held = app.held === 'cluster' ? null : 'cluster'; app.preview = null; showPreview(app.held || 'cluster'); }
  else if (t.kind === 'rival' || (t.kind === 'lever' && t.rival)) { const l = LENS_OF[t.rival]; setLens(app.lens === l ? 0 : l); }
  else if (t.kind === 'lantern') flash('Hold the lantern to let the month run.');
}
function updateCourse(c, end) {
  c.end = end; c.region = end ? regionAt(end[0], end[1]) : null;
  drawCourses();
}
function drawCourses() {
  const lines = [];
  const c = app.drag || app.course;
  if (c && c.end) {
    const f = app.view.fleet.find(x => x.id === c.vessel);
    const R = c.region && S().regions.find(r => r.id === c.region);
    const a = f.pos, b = c.end, mid = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.12, (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.12];
    lines.push({ pts: curve(a, mid, b), color: R && R.unlocked ? '#ffd23a' : '#ff9d8f', w: 14, op: 1 });
  }
  stage.setCourse(lines);
}
// keyboard course: C cycles the waters an inspected hull could sail to
function cycleCourse() {
  const t = app.hover;
  if (!canSail(t)) { flash('Inspect a hull that can sail first (I), then press C.'); return; }
  const f = app.view.fleet.find(x => x.id === t.asset);
  const open = REGION_ORDER.filter(id => S().regions.find(r => r.id === id)?.unlocked && id !== f.region);
  if (!app.course || app.course.vessel !== t.asset) app.course = { vessel: t.asset, i: -1 };
  app.course.i = (app.course.i + 1) % open.length;
  const id = open[app.course.i];
  updateCourse(app.course, [REGIONS[id].c[0], REGIONS[id].c[1]]);
}
function holdUpdate() {
  const h = app.hold; if (!h) { if (holdEl.style.display === "block") holdMark(null, 0); return; }
  const el = (performance.now() - h.t0) / 1000;
  const t = h.target;
  // a hold needs its time and at least three drawn frames, so one stalled frame can never commit on its own
  h.frames = (h.frames || 0) + 1;
  const prog = Math.min(h.frames >= 3 ? 1 : 0.97, Math.max(0, (el - 0.15) / h.dur));
  // progress is drawn at the thing being held; the Space ring fills only for the month itself
  const at = t.key === 'enter' ? (h.kind === 'commit' ? targets.find(x => (t.opt === 'cluster' ? x.kind === 'cluster' : x.opt === t.opt)) : (h.kind === 'course' ? null : app.hover)) : (t.key === 'space' ? null : t);
  if (at) { const p = targetPoint(at); stage.setHold(p.x, at.ground ?? 0, p.z, Math.max(at.r * 1.2, p.distanceTo(world.camera.position) * 0.026), prog); }
  holdMark(at, prog);
  setHoldRing(h.kind === 'flood' ? prog : 0);
  if (prog >= 1) {
    app.hold = null; stage.setHold(0, 0, 0, 1, 0); setHoldRing(0); holdMark(null, 0);
    if (app.press) app.press.done = true;
    if (h.kind === 'commit') commit(t.kind === 'cluster' || t.opt === 'cluster' ? 'cluster' : (t.opt || app.held));
    else if (h.kind === 'flood') requestFlood();
    else if (h.kind === 'lease') order({ type: 'lease', units: 8 });
    else if (h.kind === 'recall') order({ type: 'recall', vessel: 'auv-3' });
    else if (h.kind === 'course' && app.course) { const c = app.course; app.course = null; drawCourses(); order(surveyFor(c.vessel, c.region)); }
  }
}
// the press-and-hold arc, on the object itself (a yellow ring that fills round the hull, hall or boat)
const holdEl = document.createElement('div'); holdEl.id = 'holdmark'; (document.getElementById('labels') || document.body.lastChild).before(holdEl);
function holdMark(t, p) {
  if (!t || p <= 0) { holdEl.style.display = 'none'; return; }
  const s = screenOf(t);
  holdEl.style.display = 'block';
  holdEl.style.left = `${s.x}px`; holdEl.style.top = `${s.y}px`;
  holdEl.style.setProperty('--p', `${Math.round(Math.min(1, p) * 360)}deg`);
}
function setHoldRing(p) {
  const r = document.querySelector('#hint .ring');
  if (r) r.style.setProperty('--p', `${Math.round(Math.min(1, p) * 360)}deg`);
}
// I: every inspectable thing at this station, left to right
function inspectables() {
  return targets.filter(t => { const s = screenOf(t); return s.z < 1 && s.x > 40 && s.x < W - 40 && s.y > 60 && s.y < H - 60; }).sort((a, b) => screenOf(a).x - screenOf(b).x);
}
function inspectStep(dir) {
  const list = inspectables(); if (!list.length) return;
  const i = list.findIndex(t => t.key === app.inspectKey);
  const t = list[(i + dir + list.length) % list.length];
  app.inspectKey = t.key; app.hover = null; setHover(t);
}
const keys = new Set();
addEventListener('keydown', (e) => {
  if (app.phase === 'flood') { hurry(); if (e.code === 'Space') e.preventDefault(); return; }
  if (keys.has(e.code)) return; keys.add(e.code);
  const enterTarget = () => {
    if (app.held) return { key: 'enter', opt: app.held, kind: app.held === 'cluster' ? 'cluster' : 'lever', ok: app.held === 'cluster' ? clusterOpen() : questionOpen(), act: 'commit' };
    if (app.course && app.course.region) return { key: 'enter', ok: true, act: 'course' };
    const k = holdKind(app.hover);
    if (k && k !== 'commit') return { ...app.hover, key: 'enter', ok: true, act: k };
    if (k === 'commit') return { key: 'enter', opt: app.hover.opt || 'cluster', kind: app.hover.kind, ok: true, act: 'commit' };
    return null;
  };
  if (e.code === 'Space') { e.preventDefault(); if (!app.override) app.hold = { target: { key: 'space' }, t0: performance.now(), dur: 0.9, kind: 'flood' }; }
  else if (e.code === 'Enter') { const t = enterTarget(); if (t && t.ok) app.hold = { target: t, t0: performance.now(), dur: 0.8, kind: t.act }; }
  else if (e.code === 'KeyZ' || e.code === 'Backspace') undo();
  else if (e.code === 'Escape') { app.held = null; app.course = null; app.drag = null; drawCourses(); showPreview(null); setLens(0); app.inspectKey = null; setHover(null); }
  else if (e.code === 'KeyL') { const i = LENSES.findIndex(l => l[0] === app.lens); setLens(LENSES[(i + 1) % LENSES.length][0]); }
  else if (e.code === 'KeyR') { const order = [0, 7, 8, 9]; setLens(order[(order.indexOf(app.lens) + 1) % order.length]); }
  else if (e.code === 'KeyI') inspectStep(e.shiftKey ? -1 : 1);
  else if (e.code === 'KeyC') cycleCourse();
  else if (e.code === 'Tab') { e.preventDefault(); cycleLever(); }
  else { const st = Object.entries(STATIONS).find(([, s]) => 'Digit' + s.key === e.code); if (st) { flyTo(st[0]); app.inspectKey = null; } }
});
addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if ((e.code === 'Space' || e.code === 'Enter') && app.hold && (app.hold.target.key === 'space' || app.hold.target.key === 'enter')) { app.hold = null; setHoldRing(0); stage.setHold(0, 0, 0, 1, 0); }
});
function clusterOpen() { const g = app.view.gpu; return !app.override && !g.cluster && app.view.company.cash >= g.clusterPrice; }
function cycleLever() {
  if (app.phase === 'flood' || app.override) return;
  const order = [...(questionOpen() ? ['A', 'B', 'C'] : []), ...(clusterOpen() ? ['cluster'] : [])];
  if (!order.length) return;
  const i = order.indexOf(app.held);
  app.held = order[(i + 1) % order.length];
  app.preview = null; showPreview(app.held);
  const t = targets.find(x => (app.held === 'cluster' ? x.kind === 'cluster' : x.opt === app.held));
  if (t) app.hover = t;
}

// ------------------------------------------------------------------ the open-order grips
function gripsUpdate() {
  const open = questionOpen() && app.phase !== 'flood';
  const dec = inkOn() ? S().decided : null;
  const pet = stage.vessels.petrel.position, tw = stage.rivalShips['tidewright-halde'];
  stage.gripAt('A', pet.x - 10, 34, pet.z, (open || dec === 'A') && stage.vessels.petrel.visible, dec === 'A');
  stage.gripAt('B', HARBOUR.hall.x + 128, 34, HARBOUR.hall.z - 30, open || dec === 'B', dec === 'B');
  stage.gripAt('C', tw.position.x - 6, 30, tw.position.z, (open || dec === 'C') && tw.visible, dec === 'C');
}

// ------------------------------------------------------------------ frame
let last = performance.now();
const ftimes = [];
function frameStep(now) {
  const raw = now - last; const dt = Math.min(0.1, raw / 1000); last = now;
  if (!app.frozen) app.time += dt;
  world.clock = app.time;
  // the month runs on wall time (any key or click hurries it)
  if (app.phase === 'flood' && !app.frozen) floodStep(Math.min(1, flood.t + Math.min(0.25, raw / 1000) / (flood.fast ? 0.5 : flood.dur)));
  if (flashT > 0) { flashT -= dt; if (flashT <= 0) hudAsk(); }
  holdUpdate();
  camUpdate(dt);
  stage.tick(app.time);
  gripsUpdate();
  // rings on the water: hover and held
  const ht = app.hover; stage.hoverRing.visible = false; stage.selectRing.visible = false;
  if (ht && !app.drag && ht.kind !== 'locked' && ht.key !== 'hall' && ht.key !== 'cluster') { const p = targetPoint(ht); stage.ringAt(stage.hoverRing, p.x, ht.ground ?? 0, p.z, ht.r * 1.1); }
  const heldT = app.held && targets.find(t => (t.opt || (t.kind === 'cluster' ? 'cluster' : null)) === app.held);
  if (heldT && heldT.key !== 'hall') { const p = targetPoint(heldT); stage.ringAt(stage.selectRing, p.x, heldT.ground ?? 0, p.z, heldT.r * 1.35); }
  stage.hallGlow(!!((ht && ht.key === 'hall' && !app.drag) || (heldT && heldT.key === 'hall')));
  worldLabels();
  world.render();
  hudReserve();
  labels.update(W, H);
  if (PERF) { ftimes.push(raw); if (ftimes.length > 400) ftimes.shift(); window.__ft = ftimes.slice(); }
  if (!app.frozen) requestAnimationFrame(frameStep);
}

// ------------------------------------------------------------------ boot, and the deterministic shots
refresh();
flyTo('harbour', true);
hudAll();
{ const tag = document.createElement('div'); tag.id = 'simtag'; tag.textContent = 'prototype · simulated data'; document.body.appendChild(tag); } // shown only with the words off

// every shot is a sequence of the same calls the player's input makes
function setupShot(name) {
  const at = (id) => targets.find(x => x.key === id);
  const hoverOn = (id) => { app.hover = null; setHover(at(id)); };
  const pick = (id) => click(at(id));
  const hold = (id) => { const t = at(id); app.hold = { target: t, t0: -1e9, dur: 0.8, kind: holdKind(t), frames: 2 }; holdUpdate(); };
  const runMonth = () => { app.rideAsked = true; requestFlood(); };
  switch (name) {
    case 'overview': case 'overview-1366': case 'capsule': break;
    case 'preview-A': hoverOn('petrel'); break;
    case 'preview-B': hoverOn('hall'); break;
    case 'preview-C': hoverOn('tidewright'); break;
    case 'committed-A': hold('petrel'); break;
    case 'committed-B': hold('hall'); break;
    case 'committed-C': hold('tidewright'); break;
    case 'resolving': hold('petrel'); runMonth(); floodStep(0.5); break;
    case 'resolved': hold('petrel'); runMonth(); floodStep(1); break;
    case 'resolved-17': {
      hold('petrel'); runMonth(); floodStep(1);
      runMonth(); floodStep(1);
      runMonth(); floodStep(1);
      break;
    }
    case 'ride': runMonth(); floodStep(1); break;
    case 'system-fleet': flyTo('fleet', true); break;
    case 'system-data': setLens(3); break;
    case 'system-models': flyTo('banks', true); break;
    case 'system-compute': flyTo('hall', true); hoverOn('cluster'); break;
    case 'system-contracts': flyTo('clients', true); break;
    case 'system-rivals': flyTo('rivals', true); break;
    case 'system-progression': flyTo('horizon', true); hoverOn('gate'); break;
    case 'system-money': flyTo('fairway', true); hoverOn('fairway'); break;
    case 'states': {
      // held (Petrel picked up: its future stays pencilled), unavailable (Kittiwake in dry dock, hovered),
      // locked (Ember's boom and its words)
      pick('petrel'); hoverOn('kittiwake');
      break;
    }
    case 'unaffordable': {
      // a real path: order the cluster now, answer the Banks question with B, run three months
      hold('cluster'); hold('hall');
      runMonth(); floodStep(1); runMonth(); floodStep(1); runMonth(); floodStep(1);
      flyTo('hall', true); hoverOn('cluster');
      break;
    }
    case 'late': {
      const g2 = createGame(); g2.choose('A'); g2.endTurn(); g2.endTurn(); g2.endTurn();
      app.override = lateState(g2.state);
      refresh(); hudAll();
      cam.fov = 40;
      cam.pos.set(-200, 2300, 3300); cam.look.set(0, 0, -3300); app.station = 'harbour'; hudStrip();
      app.phase = 'slack';
      break;
    }
    case 'turn1': {
      app.override = earlyState(game.state);
      refresh(); hudAll();
      break;
    }
    default: break;
  }
  buildTargets();
  hudAll();
}

function camParam() { const c = q.get('cam'); if (c) { const a = c.split(',').map(Number); cam.pos.set(a[0], a[1], a[2]); cam.look.set(a[3], a[4], a[5]); cam.t = 1; } }
if (SHOT) {
  setupShot(SHOT.replace(/^notext-/, ''));
  camParam();
  frameStep(performance.now());
  window.__ready = true;
} else {
  camParam();
  requestAnimationFrame(frameStep);
  window.__ready = true;
}

// expose for tooling and the live checks
window.__app = { app, game: () => game, flyTo, showPreview, commit, startFlood, floodStep, setLens, targets: () => targets, screenOf, seaAt, regionAt };
