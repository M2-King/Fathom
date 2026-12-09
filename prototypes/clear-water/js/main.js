// Clear Water: the sea as company knowledge. App controller.
// Every number shown comes from the sim (state, derived helpers, game.preview). This file
// decides where things go and when; see README "presentation-only".
import * as THREE from 'three';
import { createGame, DOMAIN_LABEL, modelAccuracy, regionKnowledge } from '../sim/fathom-sim.js';
import { World, PALETTE } from './world.js';
import { Knowledge, regionParams } from './knowledge.js';
import { Stage } from './stage.js';
import { viewOf, fmtM, pct } from './view.js';
import { ANCHOR, HARBOUR, REGIONS, EXTRA_REGIONS } from './basin.js';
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
const K = new Knowledge();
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
  ebb: [],                 // events of the month that just ran
  station: 'harbour', lens: 0,
  hold: null,              // { target, t0, dur, kind }
  frozen: !!SHOT,          // shots render one deterministic frame
  time: 12,
  cloudBase: 0,
};
const S = () => app.override || game.state;

function refresh({ keepPreview = false } = {}) {
  const k = K.compute(S());
  app.know = k;
  world.uploadKnowledge(0, k); world.uploadKnowledge(1, k);
  world.wu.uKnowMix.value = 0; world.wu.uFlood.value = -1; world.wu.uPencil.value = 0;
  world.setRegionParams(k.regionParams);
  app.view = viewOf(S(), K, k);
  // committed but not yet sailed: Petrel waits at its old position with its course laid on the water
  const st0 = S();
  const pend = !app.override && app.phase !== 'flood' && st0.decided === 'A' && app.petrelBefore && app.petrelBefore.turn === st0.turn;
  let course = [];
  if (pend && app.petrelBefore) {
    const f = app.view.fleet.find(x => x.id === 'petrel');
    const dest = f.pos;
    f.pos = app.petrelBefore.pos; f.heading = app.petrelBefore.heading; f.wake = app.petrelBefore.wake; f.pending = true;
    course.push({ pts: curve(f.pos, [-760, -1250], dest), color: '#f6c21c', w: 16, op: 1.0 });
  }
  stage.setCourse(course);
  stage.apply(app.view);
  app.pvCache = {};
  if (!keepPreview) { app.preview = null; stage.clearPreview(); }
  buildTargets();
}

// ------------------------------------------------------------------ stations (where the camera goes)
const STATIONS = {
  harbour: { key: '1', name: 'Harbour', pos: ANCHOR.camHome.pos, look: ANCHOR.camHome.look },
  hall: { key: '2', name: 'Compute hall', pos: [-60, 150, 1020], look: [-380, 10, 600] },
  fleet: { key: '3', name: 'Fleet', pos: [900, 900, 900], look: [-700, 0, -1500] },
  banks: { key: '4', name: 'Vesper Banks', pos: [350, 300, -520], look: [1250, 0, -1950] },
  clients: { key: '5', name: 'Clients', pos: [-250, 1500, 700], look: [-150, 0, -2500] },
  rivals: { key: '6', name: "Abyssal's sea", pos: [-300, 1200, 600], look: [900, 0, -3600], lens: 7 },
  horizon: { key: '7', name: 'Ember Ridge', pos: [-900, 420, -3300], look: [-1800, 120, -6800] },
  fairway: { key: '8', name: 'Fairway', pos: [1250, 190, 760], look: [420, 0, -120] },
};
const cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), from: null, to: null, t: 1, fov: 34 };
function stationPose(id) { const st = STATIONS[id]; return st.dyn ? st.dyn() : st; }
function flyTo(id, instant = false) {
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
    // a little lift mid-flight so long moves arc over the water
    cam.pos.y += Math.sin(e * Math.PI) * cam.from.pos.distanceTo(cam.to.pos) * 0.12;
  }
  world.camera.position.copy(cam.pos); world.camera.lookAt(cam.look);
  if (world.camera.fov !== cam.fov) { world.camera.fov = cam.fov; world.camera.updateProjectionMatrix(); }
}
const LENSES = [
  [0, 'All knowledge'], [1, 'Bathymetry'], [2, 'Currents'], [3, 'Seabed'], [4, 'Biology'], [5, 'Acoustics'], [6, 'Weather'],
];
const RIVAL_LENS = { 7: 'abyssal', 8: 'tidewright', 9: 'meridian' };
function setLens(l) {
  app.lens = l; world.wu.uLens.value = l;
  const tint = { 7: PALETTE.abyssal, 8: PALETTE.tidewright, 9: PALETTE.meridian }[l];
  world.wu.uRivalTint.value.copy(tint || new THREE.Color(1, 1, 1));
  hudStrip();
}

// ------------------------------------------------------------------ pick targets (screen-space)
let targets = [];
function buildTargets() {
  const v = app.view, dec = S().decided;
  const T = [];
  const add = (o) => { if (o.obj && !o.obj.visible) return; T.push(o); };
  add({ key: 'petrel', obj: stage.vessels.petrel, r: 70, kind: 'lever', opt: 'A', asset: 'petrel' });
  add({ key: 'hall', obj: stage.hall, r: 170, y: 16, kind: 'lever', opt: 'B', ground: 6.5, center: [HARBOUR.hall.x, HARBOUR.hall.z] });
  add({ key: 'tidewright', obj: stage.rivalShips['tidewright-halde'], r: 60, kind: 'lever', opt: 'C', rival: 'tidewright' });
  add({ key: 'kittiwake', obj: stage.vessels.kittiwake, r: 70, kind: 'asset', asset: 'kittiwake' });
  for (const [id, m] of Object.entries(stage.extraVessels)) add({ key: id, obj: m, r: 70, kind: 'asset', asset: id });
  add({ key: 'skua', obj: stage.skuaFloat, r: 50, kind: 'asset', asset: 'auv-3' });
  add({ key: 'gliders', obj: stage.gliders.children[0], r: 120, kind: 'asset', asset: 'gliders' });
  for (const id of ['abyssal-vesper', 'abyssal-corran', 'abyssal-halde', 'meridian-corran']) add({ key: id, obj: stage.rivalShips[id], r: 70, kind: 'rival', rival: id.split('-')[0] });
  for (const [id, St] of Object.entries(stage.staffs)) add({ key: 'staff-' + id, obj: St.g, r: 50, y: 90, kind: 'contract', contract: id });
  add({ key: 'turbines', obj: stage.turbines[1], r: 160, y: 60, kind: 'contract', contract: 'vesper-wind' });
  add({ key: 'lantern', obj: stage.lighthouse, r: 40, y: 20, kind: 'lantern' });
  add({ key: 'cluster', obj: stage.clusterLot, r: 90, y: 9, kind: 'cluster', ground: 6.5 });
  if (stage.gate.visible) add({ key: 'gate', pt: [(ANCHOR.emberGate[0][0] + ANCHOR.emberGate[1][0]) / 2, 10, (ANCHOR.emberGate[0][1] + ANCHOR.emberGate[1][1]) / 2], r: 600, kind: 'locked' });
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
function pickAt(mx, my) {
  let best = null, bd = 1e9;
  const f = (H / 2) / Math.tan(THREE.MathUtils.degToRad(world.camera.fov / 2));
  for (const t of targets) {
    const p = targetPoint(t).clone();
    const dist = p.distanceTo(world.camera.position);
    p.project(world.camera);
    if (p.z > 1) continue;
    const sx = (p.x * 0.5 + 0.5) * W, sy = (-p.y * 0.5 + 0.5) * H;
    const rad = Math.max(24, Math.min(200, t.r * f / dist));
    const d = Math.hypot(sx - mx, sy - my) / rad;
    if (d < 1 && d < bd) { bd = d; best = t; }
  }
  return best;
}

// ------------------------------------------------------------------ previews
function optionOf(id) { return game.decision.options.find(o => o.id === id); }
function theirsOf(evs) { const e = evs.find(x => x.contract === 'vesper-wind' && x.theirs != null); return e ? e.theirs : null; }

function computePreview(key) {
  if (app.pvCache[key]) return app.pvCache[key];
  const actions = key === 'cluster' ? [{ type: 'buyCluster' }] : key;
  const p = game.preview(actions, 4);       // T14 .. T18 (expected, low, high)
  const p3 = game.preview(actions, 3);      // what the sea will look like at month 17
  const p1 = game.preview(actions, 1);      // where things stand next month
  const p0 = game.preview(actions, 0);      // the moment of the decision
  const kF = K.compute(p3.final); K.diff(app.know, kF);
  const k1 = K.compute(p1.final);
  const v1 = viewOf(p1.final, K, k1);
  const f = p.frames, lo = p.low, hi = p.high;
  const vw = S().contracts.find(c => c.id === 'vesper-wind');
  const hs = S().contracts.find(c => c.id === 'halde-shipping');
  const dIdx = vw ? Math.min(4, vw.deadline - S().turn) : 3;
  const hIdx = hs ? Math.min(4, hs.renewsAt - S().turn) : 4;
  const ab = { mid: theirsOf(p.events), lo: theirsOf(p.lowEvents), hi: theirsOf(p.highEvents) };
  const share = (p3.final.partnerships || []).find(x => x.rival === 'tidewright')?.payoutShare || 0;
  const pv = {
    key, p, kF, v1,
    staffs: {
      'vesper-wind': { ours: f[dIdx].bedrock, lo: Math.min(lo[dIdx].bedrock, hi[dIdx].bedrock), hi: Math.max(lo[dIdx].bedrock, hi[dIdx].bedrock) },
      'halde-shipping': { ours: f[hIdx].tidewatchHalde, lo: Math.min(lo[hIdx].tidewatchHalde, hi[hIdx].tidewatchHalde), hi: Math.max(lo[hIdx].tidewatchHalde, hi[hIdx].tidewatchHalde) },
    },
    fairway: f[dIdx].runway,
    turbines: { status: f[dIdx].vesperStatus, partner: Math.round(stage.turbines.length * share) },
    lines: [],
    nums: { f, lo, hi, dIdx, hIdx, ab, share, p0 },
  };
  if (ab.mid != null) Object.assign(pv.staffs['vesper-wind'], { rival: ab.mid, rlo: Math.min(ab.lo, ab.hi), rhi: Math.max(ab.lo, ab.hi) });
  const petrel = app.view.fleet.find(x => x.id === 'petrel');
  if (key === 'A') {
    const g = v1.fleet.find(x => x.id === 'petrel');
    pv.ghostPetrel = { pos: g.pos, heading: g.heading };
    const via = [-760, -1250];
    pv.lines.push({ pts: curve(petrel.pos, via, g.pos), color: '#ffd23a', w: 18, op: 1.0, dash: 26 });
    pv.lines.push({ pts: curve([g.pos[0] - 120, g.pos[1] + 140], [-520, -1100], [ANCHOR.haldeStaff[0] + 80, ANCHOR.haldeStaff[1] - 160]), color: '#ffffff', w: 9, op: 0.85, dash: 34 });
    const ah = v1.rivalShips.find(r => r.id === 'abyssal-halde');
    if (ah) pv.ghostAbyssal = { pos: ah.pos, heading: ah.heading };
  } else if (key === 'B') {
    const g0 = p0.final.gpu;
    const blockUnits = g0.blocks.reduce((a, b) => a + b.units, 0) - app.view.gpu.blockUnits;
    pv.containers = Math.ceil(blockUnits / 8);
    pv.panes = { training: g0.training, inference: g0.inference };
  } else if (key === 'C') {
    const tw = app.view.rivalShips.find(r => r.id === 'tidewright-halde');
    if (tw) {
      pv.lines.push({ pts: curve(ANCHOR.haldeStaff, [(ANCHOR.haldeStaff[0] + tw.pos[0]) / 2 + 120, (ANCHOR.haldeStaff[1] + tw.pos[1]) / 2], tw.pos), color: '#ffd23a', w: 14, op: 1.0, dash: 22 });
      pv.lines.push({ pts: curve(tw.pos, [-500, -1350], [880, -1750]), color: '#ff6a4d', w: 18, op: 1.0, dash: 26 });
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
  if (S().decided && key !== 'cluster') return;
  const pv = computePreview(key);
  app.preview = key;
  world.uploadKnowledge(1, pv.kF);
  world.wu.uPencil.value = 1; world.wu.uKnowMix.value = 0; world.wu.uFlood.value = -1;
  // the guess on the water takes the future model's confidence (sharper for A and C, vivid for B)
  // vividness is how hard the hall trains right after the decision; accuracy is month 17's
  const rp = JSON.parse(JSON.stringify(pv.kF.regionParams));
  const v0 = regionParams(pv.nums.p0.final).shelf.vivid;
  for (const k of Object.keys(rp)) if (rp[k] && typeof rp[k] === 'object') rp[k].vivid = Math.max(rp[k].vivid, v0);
  world.setRegionParams(rp);
  stage.setPreview(pv);
  if (pv.cluster) stage.clusterLot.children[0].material.opacity = 0.5;
  hudAsk();
}
function clearPreview() {
  if (!app.preview) return;
  app.preview = null;
  world.uploadKnowledge(1, app.know);
  world.wu.uPencil.value = 0;
  world.setRegionParams(app.know.regionParams);
  stage.clearPreview();
  hudAsk();
}

// ------------------------------------------------------------------ commit, undo, the month
function commit(key) {
  const pf = app.view.fleet.find(x => x.id === 'petrel');
  app.petrelBefore = pf ? { pos: [...pf.pos], heading: pf.heading, wake: pf.wake, turn: S().turn } : null;
  if (key === 'cluster') {
    const r = game.do({ type: 'buyCluster' });
    flash(r.msg);
  } else {
    const r = game.choose(key);
    flash(r.msg);
  }
  app.held = null; app.preview = null;
  refresh();
  hudAll();
}
function undo() {
  if (app.phase === 'flood') return;
  if (game.undo()) { app.held = null; refresh(); hudAll(); flash('Taken back.'); }
}
let flashT = 0;
function flash(msg) { if (app.frozen) return; app.flashMsg = msg; flashT = 3.5; hudAsk(); }

const flood = { t: 0, dur: 4.2, k0: null, k1: null, v0: null, v1: null, ev: null };
function startFlood() {
  if (app.phase === 'flood' || app.override) return;
  clearPreview(); app.held = null;
  flood.k0 = app.know; flood.v0 = app.view;
  flood.ev = game.endTurn();
  flood.k1 = K.compute(game.state); K.diff(flood.k0, flood.k1);
  flood.v1 = viewOf(game.state, K, flood.k1);
  world.uploadKnowledge(0, flood.k0); world.uploadKnowledge(1, flood.k1);
  world.wu.uFlood.value = 0; world.wu.uKnowMix.value = 0;
  flood.t = 0; app.phase = 'flood';
  stage.apply(flood.v0);
  hudAll();
}
function floodStep(t) {
  // t: 0..1 through the month
  flood.t = t;
  world.wu.uFlood.value = t;
  world.wu.uKnowMix.value = smooth01((t - 0.55) / 0.45);
  const rp0 = flood.k0.regionParams, rp1 = flood.k1.regionParams;
  world.setRegionParams(lerpParams(rp0, rp1, smooth01(t)));
  stage.tweenView(flood.v0, flood.v1, smooth01(t));
  // clouds race; the day turns over
  world.common.uCloudT.value = app.cloudBase + t * 520;
  if (t >= 1) endFlood();
}
function endFlood() {
  app.phase = 'ebb';
  app.ebb = flood.ev.filter(e => e.kind !== 'turn');
  app.cloudBase += 520; world.common.uCloudT.value = app.cloudBase;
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
function worldLabels() {
  const v = app.view, s = S(), st = app.station;
  labels.begin('w:');
  const near = (id) => st === id;
  // place names
  const placeMax = { shelf: 5200, halde: 9000, vesper: 9000, corran: 14000, ember: 16000 };
  for (const [id, r] of Object.entries(v.regions)) {
    if (!REGIONS[id]) continue;
    if (id === 'shelf' && st === 'harbour') continue;
    const sub = r.unlocked ? `we know ${pct(r.knowledge)} of it` : 'closed to us';
    labels.set('w:place:' + id, { at: regionLabelPos(id), text: r.name, sub: (st !== 'harbour' || id === 'ember' || app.override) ? sub : null, cls: 'place', pri: app.override ? 9.6 : 3, max: placeMax[id] || 14000 });
  }
  // our hulls
  for (const f of v.fleet) {
    const obj = f.kind === 'vessel' ? (stage.vessels[f.id] || stage.extraVessels[f.id]) : f.id === 'auv-3' ? stage.skuaFloat : f.kind === 'swarm' ? stage.gliders.children[0] : stage.extraAuvs[f.id]?.fl;
    if (!obj || f.place === 'aboard' || f.place === 'lost') continue;
    let sub = '';
    if (f.status === 'maintenance') sub = `in dry dock · ready in ${f.maintenanceLeft} month${f.maintenanceLeft > 1 ? 's' : ''}`;
    else if (f.task) sub = `${DOMAIN_LABEL[f.task.domain].toLowerCase()} · ${v.regions[f.region]?.name || ''}`;
    else if (f.status === 'in-port') sub = 'in port, ready';
    if (f.status === 'at-risk') sub = `at risk in ${v.regions[f.region].name} · ${pct(f.risk)} chance of loss`;
    const aboard = app.view.auvsAboard[f.id];
    if (aboard && f.status !== 'maintenance') sub += ` · ${aboard} AUV${aboard > 1 ? 's' : ''} aboard`;
    const nm = f.kind === 'vessel' ? f.name : f.name;
    const big = f.id === 'petrel' || app.override;
    labels.set('w:hull:' + f.id, { at: obj, y: f.kind === 'vessel' ? (f.place === 'drydock' ? 34 : 48) : 30, text: nm, sub: (big || st === 'fleet') ? sub : null, cls: 'ours', pri: f.id === 'petrel' ? 9.5 : 5, max: f.id === 'petrel' ? 9000 : 6000 });
  }
  // rivals at sea
  for (const rs of v.rivalShips) {
    const r = v.rivals[rs.rival];
    const what = rs.id === 'abyssal-vesper' ? 'surveying the Banks' : rs.id === 'abyssal-halde' ? 'probing Halde Strait' : rs.id === 'tidewright-halde' ? (s.decided || app.override ? 'surveying Halde Strait' : 'offering a trade') : rs.id.endsWith('corran') ? 'surveying the trench' : '';
    labels.set('w:rival:' + rs.id, { at: stage.rivalShips[rs.id], y: 55, text: r.name.split(' ')[0], sub: what, cls: rs.rival, pri: rs.rival === 'tidewright' ? 7 : 4, max: 8000 });
  }
  // contracts: staffs and client ships
  for (const c of v.contracts) {
    const S0 = stage.staffs[c.id], stf = v.staffs[c.id];
    if (!S0 || !stf) continue;
    const ship0 = stage.clientShips[c.id];
    if (stf.hidden && ship0) { labels.set('w:client:' + c.id, { at: ship0, y: 26, text: c.client, sub: `pays ${fmtM(c.perTurn)} a month · renews ${M(c.when)}`, cls: 'client small', pri: 3, max: 3500 }); continue; }
    if (!S0.g.visible) continue;
    const ours = stf.ours[0];
    const nmOurs = ours.id === 'bedrock' ? 'Bedrock' : ours.id === 'tidewatch' ? 'Tidewatch' : ours.id === 'shoal' ? 'Shoal' : 'Our survey';
    const needTxt = c.status === 'active' ? `needs ${pct(stf.bar)} to renew in ${M(c.when)}` : c.status === 'won' ? `won in ${M(c.deadline)}` : c.status === 'lost' ? `lost in ${M(c.deadline || c.when)}` : `needs ${pct(stf.bar)} by ${M(c.when)}`;
    labels.set('w:staff:' + c.id, { at: S0.fOurs, y: 6, text: `${nmOurs} ${pct(ours.v)}`, sub: needTxt, cls: 'ours staffnum', pri: 9, anchor: 'left', max: 9000 });
    if (stf.rival && c.status !== 'won' && c.status !== 'lost') {
      const rname = v.rivals[stf.rival.id].name.split(' ')[0];
      const rtxt = stf.rival.readiness != null ? `${rname} ${pct(stf.rival.readiness)} ready` : `${rname} ${pct(stf.rival.v)}`;
      labels.set('w:staffR:' + c.id, { at: S0.fRival, y: 0, text: rtxt, cls: stf.rival.id + ' small', pri: 6, anchor: 'right', max: 7000 });
    }
    const ship = stage.clientShips[c.id];
    if (ship && ship.visible) {
      const sub = c.status === 'active' ? `pays ${fmtM(c.perTurn)} a month · renews ${M(c.when)}` : c.payout ? `${fmtM(c.payout)} · decides ${M(c.when)}` : '';
      labels.set('w:client:' + c.id, { at: ship, y: 70, text: c.client, sub: (st === 'clients' || st === 'banks' || app.override) ? sub : null, cls: 'client', pri: 5, max: 9000 });
    }
  }
  // harbour
  const g = v.gpu;
  labels.set('w:hall', { at: [HARBOUR.hall.x, 30, HARBOUR.hall.z - 30], text: 'Compute hall', sub: near('hall') || near('harbour') ? `${g.total} GPUs · ${g.training} training · ${g.inference} serving` : null, cls: 'ours', pri: 7, max: 4000 });
  if (near('hall')) {
    labels.set('w:cluster', { at: [HARBOUR.clusterLot[0], 30, HARBOUR.clusterLot[1]], text: g.cluster ? `Cluster arriving · ${g.cluster.installLeft} months` : 'Empty lot', sub: g.cluster ? `${g.cluster.units} GPUs` : `room for a ${g.clusterUnits}-GPU cluster · ${fmtM(g.clusterPrice)}`, cls: 'small', pri: 5, max: 3000 });
    labels.set('w:rented', { at: [HARBOUR.containers[0] + 14, 32, HARBOUR.containers[1]], text: `${g.leased + g.blockUnits} rented`, sub: `${(g.spot * 1000).toFixed(1)}k per GPU a month`, cls: 'small', pri: 5, max: 3000 });
  }
  // the fairway: months of runway
  const lastB = stage.fairway.filter(b => b.visible).pop();
  const pvF = app.preview ? computePreview(app.preview).fairway : null;
  if (lastB && !(app.hover && app.hover.kind === 'money')) labels.set('w:fairway', { at: lastB, y: 22, text: pvF != null ? `${v.company.runway.toFixed(1)} → ${pvF.toFixed(1)} months of runway` : `${v.company.runway.toFixed(1)} months of runway`, sub: (near('fairway') || near('harbour')) ? `${fmtM(v.company.cash)} in hand · ${v.company.net >= 0 ? '+' : '−'}${fmtM(Math.abs(v.company.net))} a month` : null, cls: 'ours', pri: 8, max: 6000, anchor: 'left' });
  // the closed ridge
  if (stage.gate.visible) labels.set('w:gate', { at: [(ANCHOR.emberGate[0][0] + ANCHOR.emberGate[1][0]) / 2, 30, ANCHOR.emberGate[0][1]], text: 'Closed water', sub: `opens to a tier 3 company · we are tier ${v.company.tier}`, cls: 'locked small', pri: 4, max: 16000, min: 0, off: st === 'harbour' });
  // model names where they live, at the models station
  if (near('banks')) {
    const m = v.models;
    labels.set('w:m:bedrock', { at: [1500, 40, -2150], text: `Bedrock v${m.bedrock.version}`, sub: `${m.bedrock.status}${m.bedrock.training ? ` ${m.bedrock.training.progress} of ${m.bedrock.training.length}` : ''} · the guess you see on the Banks`, cls: 'ours', pri: 6, max: 6000 });
    if (m.tidewatch) labels.set('w:m:tidewatch', { at: [-1350, 40, -1900], text: `Tidewatch v${m.tidewatch.version}`, sub: `${pct(m.tidewatch.acc)} · ${m.tidewatch.clients} clients · the current streaks`, cls: 'ours', pri: 6, max: 9000 });
  }
  // the month's news, placed where it happened (ebb)
  if (app.phase === 'ebb' || app.override) ebbLabels();
  labels.sweep('w:');
  // hover / hold labels
  labels.begin('h:');
  if (app.hover) hoverLabel(app.hover);
  const heldT = app.held && targets.find(t => t.opt === app.held || (app.held === 'cluster' && t.kind === 'cluster'));
  if (heldT && heldT !== app.hover && !S().decided) {
    const p = targetPoint(heldT);
    labels.set('h:held', { at: [p.x, p.y, p.z], dy: -40, text: `Holding: ${heldT.opt ? optionOf(heldT.opt).title : 'the cluster order'}`, sub: 'press and hold it, or hold Enter, to commit · Esc lets go', cls: 'hover held', pri: 19, always: true });
  }
  labels.sweep('h:');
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
  const v = app.view;
  if (e.asset) { const o = stage.vessels[e.asset] || (e.asset === 'auv-3' ? stage.skuaFloat : null); if (o && o.visible) return { at: o, y: 120 }; }
  if (e.rival === 'abyssal') { const o = stage.rivalShips['abyssal-halde']; if (o.visible) return { at: o, y: 110 }; }
  if (e.rival === 'tidewright') return { at: stage.rivalShips['tidewright-halde'], y: 110 };
  if (e.contract) { const S0 = stage.staffs[e.contract] || stage.staffs['vesper-wind']; return { at: S0.g, y: 230 }; }
  if (e.model) return { at: e.model === 'tidewatch' ? stage.staffs['halde-shipping'].g : stage.staffs['vesper-wind'].g, y: 260 };
  if (e.kind === 'gpu') return { at: [HARBOUR.hall.x, 90, HARBOUR.hall.z] };
  if (e.kind === 'progress') return { at: [-1600, 400, -6400] };
  return { at: [0, 200, -1500] };
}
function ebbLabels() {
  app.ebb.forEach((e, i) => {
    const a = ebbAnchor(e);
    labels.set('w:ebb:' + i, { ...a, text: e.text, cls: 'event ' + (e.severity || 'info'), pri: 10 - i * 0.1, max: 20000, push: true });
  });
}
function hoverLabel(t) {
  const v = app.view, s = S();
  const at = targetPoint(t).clone();
  const lift = { at: [at.x, at.y, at.z], y: 0, dy: -46 };
  let text = '', sub = '';
  const decided = s.decided;
  if (t.kind === 'lever') {
    const o = optionOf(t.opt);
    if (decided) { text = t.opt === decided ? 'Chosen this month' : 'Already decided this month'; sub = 'Z takes it back'; }
    else { text = o.title; sub = app.held === t.opt ? 'Press and hold to commit' : 'Click to hold this future · press and hold to commit'; }
  } else if (t.kind === 'asset') {
    const f = v.fleet.find(x => x.id === t.asset);
    text = f.name;
    if (f.status === 'maintenance') sub = `Unavailable: in dry dock for ${f.maintenanceLeft} more month${f.maintenanceLeft > 1 ? 's' : ''}`;
    else if (f.status === 'at-risk') sub = `${pct(f.risk)} chance of losing it this month · condition ${pct(f.condition)}`;
    else sub = `${f.task ? `${DOMAIN_LABEL[f.task.domain]} ${Math.round(f.task.progress)} of ${f.task.length} months · ` : ''}condition ${pct(f.condition)}`;
  } else if (t.kind === 'rival') {
    const r = v.rivals[t.rival];
    text = r.name; sub = `${pct(r.share)} of the market · ${r.gpu} GPUs · click to see the sea as they do`;
  } else if (t.kind === 'contract') {
    const c = v.contracts.find(x => x.id === t.contract);
    if (!c) return;
    text = c.name; sub = c.status === 'active' ? `${c.client} · ${fmtM(c.perTurn)} a month · renews ${M(c.when)}` : `${c.client} · ${c.payout ? fmtM(c.payout) : ''} · ${c.status} · ${M(c.when)}`;
  } else if (t.kind === 'lantern') {
    text = 'The lantern'; sub = app.override ? 'A simulated state: the month cannot run' : 'Press and hold to let the month run';
  } else if (t.kind === 'cluster') {
    const g = v.gpu;
    text = g.cluster ? 'Cluster on its way' : `Order a ${g.clusterUnits}-GPU cluster`;
    sub = g.cluster ? `online in ${g.cluster.installLeft} months` : (v.company.cash >= g.clusterPrice ? `${fmtM(g.clusterPrice)} now · click to see it, hold to order` : `Unaffordable: ${fmtM(g.clusterPrice)} against ${fmtM(v.company.cash)} in hand`);
  } else if (t.kind === 'locked') {
    text = 'Ember Ridge is closed to us'; sub = `It opens to a tier 3 Basin authority. We are tier ${v.company.tier}, reputation ${v.company.reputation ?? v.company.rep}.`;
  } else if (t.kind === 'money') {
    text = `${v.company.runway.toFixed(1)} months of runway`; sub = `${fmtM(v.company.cash)} in hand · costs ${fmtM(v.company.costs.total)} a month · earns ${fmtM(v.company.revenue)}`;
  }
  labels.set('h:hover', { ...lift, text, sub, cls: 'hover ' + (t.kind === 'locked' ? 'locked' : '') + (t.kind === 'asset' && /Unavailable/.test(sub) ? ' unavailable' : '') + (t.kind === 'cluster' && /Unaffordable/.test(sub) ? ' unavailable' : ''), pri: 20, always: true, max: 1e9 });
}

// ------------------------------------------------------------------ the HUD (words in the sky and along the shore)
function hudAll() { hudMast(); hudAsk(); hudStrip(); }
function hudMast() {
  const s = S(), v = app.view;
  const phase = app.phase === 'flood' ? 'the month is running' : app.phase === 'ebb' ? 'ebb · the month has landed' : 'slack water · your move';
  let el = document.getElementById('mast');
  if (!el) { el = document.createElement('div'); el.id = 'mast'; hud.appendChild(el); }
  el.innerHTML = `<div class="name">${s.company.name}</div>
    <div class="when">Month ${app.phase === 'flood' ? `${s.turn - 1} → ${s.turn}` : s.turn} of ${s.seasonLength} · ${phase}</div>
    <div class="money">${fmtM(v.company.cash)} in hand · ${v.company.tierName} · reputation ${v.company.rep}</div>
    <div class="sim">prototype · simulated data${app.override ? ' · this state is a simulated demonstration' : ''}</div>`;
}
function hudAsk() {
  const s = S(), v = app.view;
  let el = document.getElementById('ask');
  if (!el) { el = document.createElement('div'); el.id = 'ask'; hud.appendChild(el); }
  let h = '', sub = '';
  if (app.preview && app.preview !== 'cluster') {
    const pv = computePreview(app.preview), o = optionOf(app.preview), n = pv.nums;
    const fD = n.f[n.dIdx], fH = n.f[n.hIdx], dl = s.turn + n.dIdx, hl = s.turn + n.hIdx;
    const bar = s.contracts.find(c => c.id === 'vesper-wind').needs[0].min;
    h = o.title;
    const later = (pv.p.events || []).filter(e => e.kind === 'contract' && e.turn > dl - 1).map(e => `Month ${e.turn}: ${e.text}`);
    if (app.preview === 'A') sub = `Bedrock ${pct(fD.bedrock)} by month ${dl} against Abyssal's ${pct(n.ab.mid)}. Halde forecasts dip to ${pct(Math.min(...n.f.map(x => x.tidewatchHalde)))} while Petrel is away. Runway ${fD.runway.toFixed(1)} months.`;
    if (app.preview === 'B') sub = `Bedrock lands between ${pct(pv.staffs['vesper-wind'].lo)} and ${pct(pv.staffs['vesper-wind'].hi)} by month ${dl}; Abyssal between ${pct(Math.min(n.ab.lo, n.ab.hi))} and ${pct(Math.max(n.ab.lo, n.ab.hi))}. Runway falls to ${n.f[0].runway.toFixed(1)} months now.`;
    if (app.preview === 'C') sub = `Bedrock ${pct(fD.bedrock)} by month ${dl}. Tidewright takes ${pct(n.share)} of the payout and grows from ${pct(s.rivals.find(r => r.id === 'tidewright').share)} to ${pct(fD.tidewrightShare)} of the market. Runway ${fD.runway.toFixed(1)} months.`;
    const halde = later.find(t => /Halde/.test(t));
    if (halde) sub += `<br><em>${halde}</em>`;
  } else if (app.preview === 'cluster') {
    const pv = computePreview('cluster'), n = pv.nums;
    h = `Order the ${v.gpu.clusterUnits}-GPU cluster for ${fmtM(v.gpu.clusterPrice)}`;
    sub = `Runway ${n.f[0].runway.toFixed(1)} months right after the order, ${n.f[n.dIdx].runway.toFixed(1)} by month ${s.turn + n.dIdx}.`;
  } else if (app.override) {
    h = s.turn === 1 ? 'The first month: the sea is almost all unknown' : `Month ${s.turn}: eight waters, ten hulls, three open matters`;
    sub = 'A simulated demonstration state, edited from a real sim state in our own code.';
  } else if (app.phase === 'flood') {
    h = `Month ${s.turn - 1} becomes month ${s.turn}`;
    sub = 'Water clears where our ships pass. Rivals move. The clients come one buoy closer.';
  } else if (app.phase === 'ebb') {
    const good = app.ebb.filter(e => e.severity === 'good').length, bad = app.ebb.filter(e => e.severity === 'bad' || e.severity === 'warn').length;
    h = `Month ${s.turn}: ${app.ebb.length ? `${app.ebb.length} thing${app.ebb.length > 1 ? 's' : ''} landed` : 'a quiet month'}`;
    sub = `${good ? `${good} in our favour` : ''}${good && bad ? ', ' : ''}${bad ? `${bad} against us` : ''}${good || bad ? '. ' : ''}Each one is written where it happened. Hold Space to let the next month run.`;
  } else if (s.decided) {
    const o = optionOf(s.decided);
    h = o.title;
    sub = 'Chosen. Press and hold Space, or hold the lantern, to let the month run. Z takes it back.';
  } else {
    const vw = s.contracts.find(c => c.id === 'vesper-wind');
    h = `Abyssal has bid for the Vesper Banks wind siting`;
    sub = `Bedrock must read the Banks at ${pct(vw.needs[0].min)} by month ${vw.deadline}. It reads ${pct(modelAccuracy(s, 'bedrock'))} today. Touch Petrel, the compute hall or Tidewright's boat to see each future on the water.`;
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
  const lensName = RIVAL_LENS[app.lens] ? `seeing as ${app.view?.rivals[RIVAL_LENS[app.lens]].name}` : `lens: ${LENSES.find(l => l[0] === app.lens)?.[1] || ''}`;
  h.innerHTML = `<span class="lens">L · ${lensName}</span><span class="hold"><b class="ring"></b>hold Space · let the month run</span>`;
}
document.addEventListener('click', (e) => { const a = e.target.closest('#strip a'); if (a) flyTo(a.dataset.st); });

// ------------------------------------------------------------------ input
const mouse = { x: -1, y: -1, down: false };
const canvas = world.renderer.domElement;
function setHover(t) {
  if (app.hover === t) return;
  app.hover = t;
  document.body.style.cursor = t ? 'pointer' : 'default';
  if (!app.held && app.phase !== 'flood') showPreview(t && t.kind === 'lever' ? t.opt : (t && t.kind === 'cluster' && !app.view.gpu.cluster ? 'cluster' : null));
}
canvas.addEventListener('pointermove', (e) => {
  mouse.x = e.clientX; mouse.y = e.clientY;
  if (app.phase === 'flood') return;
  setHover(pickAt(mouse.x, mouse.y));
});
canvas.addEventListener('pointerdown', (e) => {
  if (app.phase === 'flood') return;
  const t = pickAt(e.clientX, e.clientY);
  mouse.down = true;
  if (!t) { if (app.held) { app.held = null; showPreview(null); } return; }
  if (t.kind === 'lever' && !S().decided) { holdStart(t, 'commit'); }
  else if (t.kind === 'cluster' && !app.view.gpu.cluster && app.view.company.cash >= app.view.gpu.clusterPrice) holdStart(t, 'commit');
  else if (t.kind === 'lantern') holdStart(t, 'flood');
});
canvas.addEventListener('pointerup', () => {
  mouse.down = false;
  const h = app.hold;
  if (!h) return;
  const el = (performance.now() - h.t0) / 1000;
  app.hold = null; stage.setHold(0, 0, 0, 1, 0);
  if (el < 0.25) click(h.target); // a click, not a hold
});
canvas.addEventListener('dblclick', (e) => {
  const t = pickAt(e.clientX, e.clientY); if (!t) return;
  const st = { lever: t.opt === 'B' ? 'hall' : t.opt === 'A' ? 'fleet' : 'fleet', asset: 'fleet', rival: 'rivals', contract: 'clients', cluster: 'hall', locked: 'horizon', money: 'fairway', lantern: 'harbour' }[t.kind];
  if (st) flyTo(st);
});
canvas.addEventListener('wheel', (e) => {
  const d = new THREE.Vector3().subVectors(cam.look, cam.pos);
  const len = d.length();
  const k = Math.exp(e.deltaY * 0.001);
  const nl = Math.max(200, Math.min(9000, len * k));
  cam.pos.copy(cam.look).addScaledVector(d.normalize(), -nl);
  cam.t = 1;
}, { passive: true });
function click(t) {
  if (t.kind === 'lever' && !S().decided) { app.held = app.held === t.opt ? null : t.opt; showPreview(app.held || t.opt); }
  else if (t.kind === 'cluster' && !app.view.gpu.cluster) { app.held = app.held === 'cluster' ? null : 'cluster'; showPreview(app.held || 'cluster'); }
  else if (t.kind === 'rival') { setLens(app.lens === { abyssal: 7, tidewright: 8, meridian: 9 }[t.rival] ? 0 : { abyssal: 7, tidewright: 8, meridian: 9 }[t.rival]); }
  else if (t.kind === 'lever' && t.rival === 'tidewright' && S().decided) setLens(app.lens === 8 ? 0 : 8);
}
function holdStart(t, kind) { app.hold = { target: t, t0: performance.now(), dur: kind === 'flood' ? 0.9 : 0.8, kind }; }
function holdUpdate() {
  const h = app.hold; if (!h) return;
  const el = (performance.now() - h.t0) / 1000;
  const t = h.target;
  const prog = Math.max(0, (el - 0.2) / h.dur);
  if (t.key !== 'space' && t.key !== 'enter') { const p = targetPoint(t); stage.setHold(p.x, t.ground ?? 0, p.z, t.r * 1.2, prog); }
  setHoldRing(prog);
  if (prog >= 1) {
    app.hold = null; stage.setHold(0, 0, 0, 1, 0); setHoldRing(0);
    if (h.kind === 'commit') commit(t.kind === 'cluster' ? 'cluster' : (t.opt || app.held));
    else startFlood();
  }
}
function setHoldRing(p) {
  const r = document.querySelector('#hint .ring');
  if (r) r.style.setProperty('--p', `${Math.round(Math.min(1, p) * 360)}deg`);
}
const keys = new Set();
addEventListener('keydown', (e) => {
  if (keys.has(e.code)) return; keys.add(e.code);
  if (e.code === 'Space') { e.preventDefault(); if (!app.override && app.phase !== 'flood') app.hold = { target: { key: 'space' }, t0: performance.now(), dur: 0.9, kind: 'flood' }; }
  else if (e.code === 'Enter' && app.held && (app.held === 'cluster' ? clusterOpen() : !S().decided)) app.hold = { target: { key: 'enter', opt: app.held, kind: app.held === 'cluster' ? 'cluster' : 'lever' }, t0: performance.now(), dur: 0.8, kind: 'commit' };
  else if (e.code === 'KeyZ' || e.code === 'Backspace') undo();
  else if (e.code === 'Escape') { app.held = null; showPreview(null); setLens(0); }
  else if (e.code === 'KeyL') { const i = LENSES.findIndex(l => l[0] === app.lens); setLens(LENSES[(i + 1) % LENSES.length][0]); }
  else if (e.code === 'Tab') { e.preventDefault(); cycleLever(); }
  else { const st = Object.entries(STATIONS).find(([, s]) => 'Digit' + s.key === e.code); if (st) flyTo(st[0]); }
});
addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if ((e.code === 'Space' || e.code === 'Enter') && app.hold && (app.hold.target.key === 'space' || app.hold.target.key === 'enter')) { app.hold = null; setHoldRing(0); }
});
function clusterOpen() { const g = app.view.gpu; return !g.cluster && app.view.company.cash >= g.clusterPrice; }
function cycleLever() {
  if (app.phase === 'flood' || app.override) return;
  const order = [...(S().decided ? [] : ['A', 'B', 'C']), ...(clusterOpen() ? ['cluster'] : [])];
  if (!order.length) return;
  const i = order.indexOf(app.held);
  app.held = order[(i + 1) % order.length];
  showPreview(app.held);
  const t = targets.find(x => (app.held === 'cluster' ? x.kind === 'cluster' : x.opt === app.held));
  if (t) app.hover = t;
}

// ------------------------------------------------------------------ frame
let last = performance.now();
const ftimes = [];
function frame(now) {
  const raw = now - last; const dt = Math.min(0.1, raw / 1000); last = now;
  if (!app.frozen) app.time += dt;
  world.clock = app.time;
  if (app.phase === 'flood' && !app.frozen) floodStep(Math.min(1, flood.t + dt / flood.dur));
  if (flashT > 0) { flashT -= dt; if (flashT <= 0) hudAsk(); }
  holdUpdate();
  camUpdate(dt);
  stage.tick(app.time);
  // rings: hover and held
  const ht = app.hover; stage.hoverRing.visible = false; stage.selectRing.visible = false;
  if (ht) { const p = targetPoint(ht); stage.ringAt(stage.hoverRing, p.x, ht.ground ?? 0, p.z, ht.r * 1.1); }
  const heldT = app.held && targets.find(t => (t.opt || (t.kind === 'cluster' ? 'cluster' : null)) === app.held);
  if (heldT) { const p = targetPoint(heldT); stage.ringAt(stage.selectRing, p.x, heldT.ground ?? 0, p.z, heldT.r * 1.35); }
  worldLabels();
  world.render();
  hudReserve();
  labels.update(W, H);
  if (PERF) { ftimes.push(raw); if (ftimes.length > 400) ftimes.shift(); window.__ft = ftimes.slice(); }
  if (!app.frozen) requestAnimationFrame(frame);
}

// ------------------------------------------------------------------ boot, and the deterministic shots
refresh();
flyTo('harbour', true);
hudAll();

async function setupShot(name) {
  const at = (id) => { const t = targets.find(x => x.key === id); return t; };
  const hoverOn = (id) => { const t = at(id); app.hover = t; };
  switch (name) {
    case 'overview': break;
    case 'preview-A': hoverOn('petrel'); showPreview('A'); break;
    case 'preview-B': hoverOn('hall'); showPreview('B'); break;
    case 'preview-C': hoverOn('tidewright'); showPreview('C'); break;
    case 'committed-A': commit('A'); break;
    case 'resolving': commit('A'); startFlood(); floodStep(0.5); break;
    case 'resolved': commit('A'); startFlood(); floodStep(1); break;
    case 'resolved-17': {
      commit('A'); game.endTurn(); game.endTurn();
      startFlood(); floodStep(1);
      flyTo('clients', true);
      break;
    }
    case 'system-fleet': flyTo('fleet', true); break;
    case 'system-models': flyTo('banks', true); break;
    case 'system-compute': flyTo('hall', true); app.hover = at('cluster'); showPreview('cluster'); break;
    case 'system-contracts': flyTo('clients', true); break;
    case 'system-rivals': flyTo('rivals', true); break;
    case 'system-progression': flyTo('horizon', true); app.hover = at('gate'); break;
    case 'system-money': flyTo('fairway', true); app.hover = at('fairway'); break;
    case 'states': {
      // hover (the compute hall), held (Petrel picked up), locked (Ember), unavailable (Kittiwake)
      app.held = 'A'; showPreview('A');
      app.hover = at('kittiwake');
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
    case 'overview-1366': break;
    default: break;
  }
  buildTargets();
  hudAll();
}

function camParam() { const c = q.get('cam'); if (c) { const a = c.split(',').map(Number); cam.pos.set(a[0], a[1], a[2]); cam.look.set(a[3], a[4], a[5]); cam.t = 1; } }
if (SHOT) {
  await setupShot(SHOT.replace(/-?notext$/, ''));
  camParam();
  if (SHOT === 'states') {
    // show the other two states in the same frame with their own words
    const tk = targets.find(x => x.key === 'kittiwake');
    app.hover = tk;
  }
  frame(performance.now());
  if (SHOT === 'states') {
    // extra state words: locked water and the held option
    stateExtras();
    hudReserve();
    labels.update(W, H);
  }
  window.__ready = true;
} else {
  camParam();
  requestAnimationFrame(frame);
  window.__ready = true;
}

function stateExtras() {
  const v = app.view;
  labels.set('h:locked', { at: [(ANCHOR.emberGate[0][0] + ANCHOR.emberGate[1][0]) / 2, 40, ANCHOR.emberGate[0][1]], text: 'Ember Ridge is closed to us', sub: `opens to a tier 3 Basin authority · we are tier ${v.company.tier}`, cls: 'hover locked', pri: 19, always: true, dy: -10 });
  const hallT = targets.find(x => x.key === 'hall');
  const p = targetPoint(hallT);
  stage.ringAt(stage.hoverRing, p.x, 6.5, p.z, hallT.r * 1.1);
  labels.set('h:hall', { at: [p.x, 40, p.z], text: optionOf('B').title, sub: 'Click to hold this future · press and hold to commit', cls: 'hover', pri: 18, always: true, dy: -20 });
  world.render();
}

// expose for tooling
window.__app = { app, game: () => game, flyTo, showPreview, commit, startFlood, floodStep, setLens };
