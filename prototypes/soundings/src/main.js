// Soundings: the app. One continuous place; orders are given on the objects that carry
// them; the month passes when you hold the moon.
import createGame from '../sim/fathom-sim.js';
import * as A from './adapter.js';
import { SEC } from './section.js';
import { DEFAULT_ANGLE, angleThrough, REGION, HOME } from './world.js';
import { buildScene, drawLive, drawSkyLayer, drawGrade, drawMask, labelSpecs, keepouts, skySpecs, skyKeepouts, pendantHit } from './scene.js';
import { Labels } from './labels.js';
import { clamp, lerp, smooth, easeOut, fmtM, pct } from './util.js';
import { moonPos, drawSkyScreen, seasonGrade, gradeTint } from './sky.js';
import { Plan } from './plan.js';
import { setupShot } from './shots.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const clone = (o) => JSON.parse(JSON.stringify(o));

export const app = {
  game: createGame(), start: null, angle: DEFAULT_ANGLE, lens: null, pencil: null, hover: null, hold: 0,
  view: 'section', notext: params.get('notext') === '1', cache: {}, tl: null, notes: [], cam: null, grade: 0,
  dirty: true, frameTimes: [], simulatedLabel: 'prototype · simulated data',
};
// the home camera: close on the Banks and the Strait; the whole basin is an earned pull-back
export const HOME_CAM = { z: 1.42, x: 700, y: 436 };
app.cam = { z: HOME_CAM.z, x: HOME_CAM.x, y: HOME_CAM.y, tz: HOME_CAM.z, tx: HOME_CAM.x, ty: HOME_CAM.y };
window.__app = app;
// test hook: what the pointer would hit at a client position (used by the scripted play-through)
window.__hitAt = (cx, cy) => hitTest(toLogical({ clientX: cx, clientY: cy }));
app.start = clone(app.game.state);
if (app.notext) document.body.classList.add('notext');

const stage = $('#stage'), cv = $('#world'), g = cv.getContext('2d');
const labels = new Labels($('#labels'));
let view = { k: 1, ox: 0, oy: 0, W: 1920, H: 1080, dpr: 1 };
function resize() {
  const W = innerWidth, H = innerHeight; const k = params.get('fit') === 'cover' ? Math.max(W / SEC.W, H / SEC.H) : Math.min(W / SEC.W, H / SEC.H);
  const dpr = Math.min(2, devicePixelRatio || 1);
  view = { k, ox: (W - SEC.W * k) / 2, oy: (H - SEC.H * k) / 2, W, H, dpr };
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
  app.dirty = true; if (app.plan) app.plan.resize(view);
}
addEventListener('resize', resize); resize();

// ---------- previews (the sim run forward) ----------
export function refreshCache() {
  const gm = app.game; const s = gm.state;
  const opt = (actions) => { const pb = A.previewBundle(gm, actions, 8); return { pb, vesper: A.vesperRace(gm, pb), halde: A.haldeRace(gm, pb), corran: A.corranRace(gm, pb), generic: A.genericRaces(gm, pb), runway: A.runwayPath(pb) }; };
  app.cache.turn = s.turn; app.cache.hov = {};
  app.cache.inkRace = opt(null); app.cache.ink = app.cache.inkRace.pb;
  app.cache.options = {};
  if (!questionAnswered(s) && s.contracts.find(c => c.id === 'vesper-wind').status === 'bidding') for (const id of ['A', 'B', 'C']) app.cache.options[id] = opt(id);
  app.cache.opt = opt;
  // read from the sim, never typed: how long a cluster takes to install, and what reaches the next tier
  const cl = gm.preview([{ type: 'buyCluster' }], 0).final.gpu.cluster; app.cache.clusterInstall = cl ? cl.installLeft : null;
  const prog = (pb) => pb.events.find(e => e.kind === 'progress');
  let pv = null; const pi = prog(app.cache.ink); if (pi) pv = `as ordered, moon ${pi.turn}: ${pi.text}`;
  else for (const id of ['A', 'B', 'C']) { const o = app.cache.options[id]; const e = o && prog(o.pb); if (e) { pv = `with ${{ A: 'Petrel sent to the Banks', B: 'the leased bays', C: 'the Tidewright trade' }[id]}, moon ${e.turn}: ${e.text}`; break; } }
  app.cache.progress = pv;
}

// ---------- orders: presets are orders on objects ----------
export function presetOrder(id) {
  const o = app.game.decision.options.find(x => x.id === id);
  if (id === 'A') return { kind: 'route', preset: 'A', actions: o.actions, stay: o.actions[0].turns };
  if (id === 'B') return { kind: 'lease', preset: 'B', actions: o.actions };
  if (id === 'C') return { kind: 'trade', preset: 'C', actions: o.actions };
}
export function routeOrder(stay) {
  const base = app.game.decision.options[0].actions[0];
  if (stay === base.turns) return presetOrder('A');
  return { kind: 'route', preset: null, actions: [{ ...base, turns: stay }], stay };
}
const MAIN = new Set(['route', 'lease', 'trade']);
// the month's question is answered once a route, lease or trade is inked
function questionAnswered(s) { return !!s.decided || !!app.questionClosed || (app.orders || []).some(o => MAIN.has(o.kind)); }
// a route, lease or trade signed in an earlier month keeps the question answered (a custom stay is a route too)
function closeQuestion() { if ((app.orders || []).some(o => MAIN.has(o.kind))) app.questionClosed = true; }
app.orders = [];
export function setPencil(order) {
  if (!order) { app.pencil = null; app.dirty = true; return; }
  if (MAIN.has(order.kind) && questionAnswered(app.game.state)) { app.pencil = null; app.dirty = true; return; }
  const key = order.preset || order.kind + JSON.stringify(order.actions);
  if (app.pencil && app.pencil.key === key) return;
  const r = app.cache.opt(order.preset ? order.preset : order.actions);
  app.pencil = { ...order, key, pb: r.pb, race: r };
  app.dirty = true;
}
function applyOrder(o) { let res = null, n = 0; if (o.preset) { res = app.game.choose(o.preset); if (res.ok) n = 1; } else for (const a of o.actions) { res = app.game.do(a); if (res.ok) n++; } o.n = n; return res; }
export function ink() {
  const p = app.pencil; if (!p) return false;
  const o = { kind: p.kind, preset: p.preset, actions: p.actions, stay: p.stay, vessel: p.vessel };
  const res = applyOrder(o); if (o.n) app.orders.push(o);
  app.pencil = null; app.preview = null; refreshCache(); app.dirty = true;
  toast(res ? res.msg : '');
  return res && res.ok;
}
// withdraw one object's order and keep the rest: unwind the month, then replay the others
export function withdraw(kind) {
  const idx = app.orders.map(o => o.kind).lastIndexOf(kind); if (idx < 0) return false;
  const total = app.orders.reduce((a, o) => a + o.n, 0); for (let i = 0; i < total; i++) app.game.undo();
  const keep = app.orders.filter((_, i) => i !== idx); app.orders = [];
  for (const o of keep) { applyOrder(o); if (o.n) app.orders.push(o); }
  refreshCache(); app.dirty = true; toast('Order withdrawn.'); return true;
}
export function undo() { if (app.orders.length) withdraw(app.orders[app.orders.length - 1].kind); }

// ---------- the month: hold the moon ----------
export function passMonth(opts = {}) {
  if (app.tl) return;
  if (app.pencil && !opts.keepPencil) { if (!ink()) return; } // holding the moon signs what is pencilled
  app.preview = null;
  const gm = app.game; const s0 = clone(gm.state); const fromScene = app.scene;
  if (fromScene) fromScene.state = s0; // the scene we leave keeps the month it showed (the sim advances its state in place)
  closeQuestion(); app.gate = null;
  const events = gm.endTurn(); app.orders = [];
  const s1 = gm.state;
  refreshCache();
  const covFrom = Object.fromEntries(s0.regions.map(r => [r.id, r.coverage]));
  const sc1 = buildScene(app, { state: s1, start: app.start, fromCov: covFrom, tlBuild: true, noPencil: true });
  sc1.opts.tlBuild = true;
  // soundings fall in order along the cut
  const fresh = sc1.sec.plumbs.filter(p => p.fresh); fresh.forEach((p, i) => { p.delay = 0.28 + 0.5 * (i / Math.max(1, fresh.length)) + 0.04 * Math.sin(i * 7); });
  // grabs fall from the hull that samples them: it runs a line over its sites, one grab as it passes each
  const runs = {};
  for (const o of sc1.objs.fleet) { if (o.kind !== 'vessel') continue; const fg = sc1.sec.grabs.filter(gr => gr.fresh && gr.region === o.v.region && gr.from === 'ours');
    if (!fg.length) continue; fg.sort((a, b) => Math.abs(a.x - o.xTo) - Math.abs(b.x - o.xTo)); const pick = fg.slice(0, 8).sort((a, b) => (a.x - b.x) * (o.xTo < o.x ? -1 : 1));
    // the hull runs its line only where no other hull lies: it never sails through a rival
    let lo = -1e9, hi = 1e9; for (const r of sc1.objs.rivals) { if (r.far || Math.abs(r.x - o.xTo) > 320) continue; const half = 84 * (r.scale || 1) + 64; if (r.x < o.xTo) lo = Math.max(lo, r.x + half); else hi = Math.min(hi, r.x - half); }
    lo = Math.min(lo, o.xTo); hi = Math.max(hi, o.xTo);
    runs[o.v.id] = pick.map((gr, i) => { gr.delay = 0.46 + 0.4 * (i / Math.max(1, pick.length)); return { p: gr.delay, x: clamp(gr.x, lo, hi) }; }); }
  for (const gr of sc1.sec.grabs) if (gr.fresh && gr.delay == null) gr.delay = 0.5 + 0.3 * hash01(gr.x);
  app.tl = { t0: performance.now(), dur: opts.dur || 6200, p: 0, fromBg: fromScene ? fromScene.bg : null, fromSec: fromScene ? fromScene.sec : sc1.sec, fromTurn: s0.turn, fromScene, events, scene: sc1, s0, runs };
  sc1.tl = app.tl; sc1.races = racesFor(sc1); sc1.inkRace = app.cache.inkRace;
  app.scene = sc1; labels.hideAll(); app.pencil = null; app.hover = null;
  if (opts.freezeAt != null) { app.tl.frozen = opts.freezeAt; }
}
const hash01 = (x) => { const v = Math.sin(x * 12.9898) * 43758.5453; return v - Math.floor(v); };
function endMonth() {
  const tl = app.tl; app.tl = null; app.start = clone(app.game.state); app.notes = notesFrom(tl.events); app.dirty = true;
}
function skipMonth() { if (app.tl && app.tl.frozen == null) app.tl.t0 = performance.now() - app.tl.dur; }
function notesFrom(events) { const ev = events.filter(e => e.kind !== 'turn'); const rank = (e) => (e.kind === 'contract' ? 0 : e.kind === 'progress' ? 1 : e.severity === 'bad' ? 2 : 3); return ev.slice().sort((a, b) => rank(a) - rank(b)).slice(0, 3); }

// ---------- scene ----------
function racesFor(sc) { return { ink: app.cache.inkRace, pencil: app.pencil ? app.pencil.race : null }; }
function rebuild() {
  const sc = buildScene(app, {});
  sc.races = racesFor(sc); sc.inkRace = app.cache.inkRace;
  app.scene = sc; app.dirty = false; app.labelsDirty = true;
}

function layoutLabels() {
  const sc = app.scene; if (!sc) return;
  const v = camView(); v.tone = (b) => bgTone(sc, v, b); sc.camZ = app.cam.tz;
  // the sky does not move with the camera: its labels and keep-outs are given in screen units
  const toWorld = (o) => ({ ...o, x: (o.x - SEC.W / 2) / v.kz + app.cam.x, y: (o.y - SEC.H / 2) / v.kz + app.cam.y, alts: o.alts });
  const sky = app.view === 'section' ? skySpecs(sc, app).concat(toastSpecs(sc)) : [];
  const specs = app.view === 'section' ? labelSpecs(sc).concat(presetSpecs(sc), noteSpecs(sc), hoverSpecs(sc), sky).map(o => o.sky ? toWorld(o) : o) : [];
  const kz = v.kz; const kos = app.view === 'section' ? keepouts(sc).concat(skyKeepouts(sc).map(b => ({ x: (b.x - SEC.W / 2) / kz + app.cam.x, y: (b.y - SEC.H / 2) / kz + app.cam.y, w: b.w / kz, h: b.h / kz }))) : [];
  labels.layout(specs, v, kos);
  app.labelCount = labels.visibleCount ? labels.visibleCount() : null;
  app.labelsDirty = false;
}
// mean luminance of the drawn section under a screen box (read once per scene from its static layer)
function bgTone(sc, v, b) {
  if (!sc.bg) return null;
  // a quarter-scale tone map, read once per static layer from a canvas meant for reading
  const TS = 0.25 / sc.rs;
  if (!sc.bgPx) { try { const H = Math.round(sc.bg.height * TS);
    const c = document.createElement('canvas'); c.width = Math.round(sc.bg.width * TS); c.height = H; const cg = c.getContext('2d', { willReadFrequently: true });
    cg.drawImage(sc.bg, 0, 0, c.width, c.height); sc.bgPx = cg.getImageData(0, 0, c.width, c.height).data; sc.bgPxW = c.width; sc.bgPxH = c.height; } catch (e) { return null; } }
  const W = sc.bgPxW, H = sc.bgPxH; let sum = 0, n = 0;
  for (let j = 1; j < 4; j++) for (let i = 1; i < 8; i++) {
    const x = Math.round(((b.x + b.w * i / 8) - v.ox) / v.k * sc.rs * TS), y = Math.round(((b.y + b.h * j / 4) - v.oy) / v.k * sc.rs * TS);
    if (x < 0 || y < 0 || x >= W || y >= H) continue; const o = (y * W + x) * 4;
    sum += (0.2126 * sc.bgPx[o] + 0.7152 * sc.bgPx[o + 1] + 0.0722 * sc.bgPx[o + 2]) / 255; n++; }
  return n ? sum / n : null;
}
function camView() { const c = app.cam; const k = view.k * c.z; return { k, ox: view.ox + (SEC.W / 2 - c.x * c.z) * view.k, oy: view.oy + (SEC.H / 2 - c.y * c.z) * view.k, W: view.W, H: view.H, kz: c.z }; }
const toScreen = (x, y) => { const v = camView(); return { x: x * v.k + v.ox, y: y * v.k + v.oy }; };

// preset captions: two lines at the source object, never a column
function presetSpecs(sc) {
  const s = app.game.state; const out = []; if (app.tl) return out;
  const vw = s.contracts.find(c => c.id === 'vesper-wind');
  if (!vw || vw.status !== 'bidding') return out;
  const o = sc.objs; const WL = SEC.WL; const opts = app.cache.options;
  const inkedKind = (app.orders.find(x => MAIN.has(x.kind)) || {}).kind || (A.decidedNow(s) ? { A: 'route', B: 'lease', C: 'trade' }[A.decidedNow(s)] : null);
  const mk = (id, kind, x, y, anchor, title, line2, alts, extra) => {
    const on = app.pencil && app.pencil.kind === kind; const inked = inkedKind === kind;
    if (inkedKind && !inked) return;
    out.push({ id: 'pre-' + id, force: true, html: `<span class="t">${title}</span>${on || inked ? `<br><span class="l2">${line2}</span>` : ''}`, x, y, anchor, pri: 94, cls: `preset${on ? ' on' : ''}${inked ? ' inked' : ''}${extra && extra.maxW ? ' wrap' : ''}`, alts, data: id, ...(extra || {}) });
  };
  const end = (r) => r.oursAtDeadline ? r.oursAtDeadline[0] : r.ours[r.ours.length - 1].v;
  const petrel = o.fleet.find(f => f.v.id === 'petrel');
  // A reads the route actually pencilled or inked: its stay and its accuracy
  const penRoute = app.pencil && app.pencil.kind === 'route' ? app.pencil : null;
  const inkRoute = app.orders.find(x => x.kind === 'route');
  if (petrel && o.petrelDest != null && (opts.A || inkRoute)) { const r = penRoute ? penRoute.race.vesper : inkRoute ? app.cache.inkRace.vesper : opts.A.vesper; const stay = penRoute ? penRoute.stay : inkRoute ? inkRoute.stay : app.game.decision.options[0].actions[0].turns;
    mk('A', 'route', petrel.x + 60, WL + 30, 'tl', inkRoute ? 'Petrel ordered to the Banks' : penRoute ? 'Petrel pencilled to the Banks' : 'Drag Petrel to the Banks', `${stay} ${stay === 1 ? 'moon' : 'moons'} on the seabed · Bedrock ${pct(end(r))} by ${r.deadline}`, [[0, 50, 'tl'], [-120, 30, 'tr']]); }
  const h = o.hall;
  if (o.offer || inkedKind === 'lease') { const r = (app.pencil && app.pencil.kind === 'lease' ? app.pencil.race : opts.B) || app.cache.inkRace; const v = r.vesper; const lo = v.lowOurs[v.lowOurs.length - 1].v, hi = v.highOurs[v.highOurs.length - 1].v; const act = app.game.decision.options[1].actions[0];
    mk('B', 'lease', (o.offer ? o.offer.x : h.offerX) + 30, h.top - 16, 'bl', inkedKind === 'lease' ? 'Leased bays open' : 'Open the leased bays', `${act.units} units for ${fmtM(act.costPerTurn * act.turns)} · Bedrock ${pct(lo)}–${pct(hi)}`, ...((app.pencil && app.pencil.kind === 'lease') || inkedKind === 'lease' || view.W < 1600
      // the lease's reach fans up to the Banks: the caption steps right of the fan, onto the rock of the near flank
      ? [[], { x: h.x1 + 12, y: h.top + h.bayH + 88, anchor: 'l', maxW: 178, alts: [[0, -30, 'l'], [0, 30, 'l'], [0, h.bayH + 24, 'tl']] }]
      : [[[120, 0, 'bl'], [0, h.bayH + 24, 'tl']]])); }
  const tw = o.rivals.find(r => r.id === 'tidewright');
  if (tw && (opts.C || inkedKind === 'trade')) { const r = (app.pencil && app.pencil.kind === 'trade' ? app.pencil.race : opts.C) || app.cache.inkRace; const share = app.game.decision.options[2].actions[0].payoutShare;
    const tradeArc = (app.pencil && app.pencil.kind === 'trade') || inkedKind === 'trade'; const vsp = sc.sec.spans.find(q => q.id === 'vesper'); const vx = vsp ? sc.sec.X(vsp.s0 + (vsp.s1 - vsp.s0) * 0.62) : tw.x - 400;
    const [cx, cy, can] = tradeArc ? [(vx + tw.x) / 2 - 10, WL - 132, 't'] : [tw.x + 10, WL - 58, 'b'];
    mk('C', 'trade', cx, cy, can, inkedKind === 'trade' ? 'Trade signed with Tidewright' : 'Hail Tidewright to trade', `currents for samples · Bedrock ${pct(end(r.vesper))}, they take ${Math.round(share * 100)}%`, [[0, -36, can], [-120, 0, can], [0, 300, 't']]); }
  return out;
}
// what an object will do if you act on it, read from the sim before you act
function hoverSpecs(sc) {
  const h = app.hover; if (!h || app.tl || app.notext) return [];
  const s = app.game.state; const o = sc.objs; const WL = SEC.WL; const out = [];
  const skyH = h === 'moon' || h === 'rope' || (h && h.startsWith('pendant-'));
  const L = (x, y, an, t1, t2, cls = '') => out.push({ id: 'hov', html: `<span class="t">${t1}</span><br><span class="l2">${t2}</span>`, x, y, anchor: an, pri: 101, force: true, sky: skyH, cls: 'hover ' + cls, alts: [[0, -70, an], [0, 60, an]] });
  const pv = (key, actions) => { const k = s.turn + key + JSON.stringify(s.actionsThisTurn || []); if (!app.cache.hov[k]) app.cache.hov[k] = app.cache.opt(actions); return app.cache.hov[k]; };
  const ord = (k) => app.orders.some(x => x.kind === k);
  if (h === 'cluster') { const c = o.cluster; const price = s.gpu.clusterPrice; const short = c.short;
    const t2 = s.gpu.cluster ? `on order, installed in ${s.gpu.cluster.installLeft} ${s.gpu.cluster.installLeft === 1 ? 'moon' : 'moons'}${ord('cluster') ? ' · click to withdraw' : ''}` : short ? `${s.gpu.clusterUnits} units for ${fmtM(price)} · <span class="warn">we hold ${fmtM(s.company.cash)}</span>` : `${s.gpu.clusterUnits} units for ${fmtM(price)} · cash then lasts to moon ${Math.floor(pv('cl', [{ type: 'buyCluster' }]).runway[0].dry)}`;
    L(o.hall.x1 + 12, o.hall.top + o.hall.bayH + 88, 'l', short ? 'We cannot pay for a new bay' : 'Dig a new bay', t2, short ? 'no' : ''); }
  if (h === 'kittiwake') { const k = A.vessel(s, 'kittiwake'); const f = o.fleet.find(x => x.v.id === 'kittiwake'); if (f && k.status === 'maintenance') L(f.x + 70, WL + 30, 'tl', 'Kittiwake is in refit', `back in ${k.maintenanceLeft} ${k.maintenanceLeft === 1 ? 'moon' : 'moons'} · cannot sail until then`, 'no'); }
  if (h === 'abyssal' || h === 'abyssal-halde') { const r = A.rival(s, 'abyssal'); const f = o.rivals.find(x => x.id === h); if (f) L(f.x, WL + 40, 't', 'Abyssal Analytics', `${pct(r.share)} of the market · ${r.gpu} units · click for the rivals`); }
  if (h === 'turbines') { const c = A.contract(s, 'vesper-wind'); const tb = o.turbines[0]; L(tb.x - 30, WL + 40, 'tl', 'The wind consortium', `${fmtM(c.payout, 1)} · ${A.needsText(s, c)} by moon ${c.deadline} · click for contracts`); }
  if (h === 'cable') { const c = A.contract(s, 'corran-cable'); const x = (o.cable.x0 + o.cable.x1) / 2; L(x, Math.min(SEC.H - 160, sc.seabedAt(x) - 200), 't', c.bidders.includes('player') ? (ord('bid') ? 'Our bid is filed · click to withdraw' : 'Our bid is in') : app.pencil && app.pencil.kind === 'bid' ? 'Click again to file the bid' : 'Bid for the cable route', `${fmtM(c.payout, 1)} · ${A.needsText(s, c)} by moon ${c.deadline}, ${pct(A.coverage(s, 'corran', 'bathymetry'))} now`); }
  if (h === 'hall') { const g = s.gpu; L(o.hall.x0 + 10, o.hall.top - 30, 'bl', `Lantern Hall · ${g.owned + g.leased + A.hallLayout(s).blocks} units`, `${g.training} training · ${g.inference} serving · ${A.hallLayout(s).idle} idle · ${app.lens === 'compute' ? (ord('allocate') ? 'click a bay to withdraw the new split' : 'click a training bay to serve, a serving or dark bay to train') : 'click to open the hall'}`); }
  const mp = moonPos(s.turn);
  if (h === 'moon') { const ready = questionAnswered(s) || app.orders.length; L(mp.x, mp.y + 44, 't', app.pencil ? 'Hold to ink the pencil and let the month pass' : ready ? 'Hold to let the month pass' : 'Nothing ordered yet', app.pencil || ready ? 'the moon fills as you hold it' : 'you can still hold the moon: hulls keep their orders'); }
  if (h === 'petrel' || h === 'petrel-bow') { const f = o.fleet.find(x => x.v.id === 'petrel'); if (f && !questionAnswered(s)) L(f.x - 70, WL + 96, 'tr', o.petrelDest != null ? 'Drag the bow to the Banks' : 'The Banks are off this cut', o.petrelDest != null ? 'release over the Banks to pencil it · click for the fleet' : 'press h to come home, or order her in the plan'); }
  if (h === 'petrel-ghost') L(o.petrelDest, WL + 40, 't', 'Click to ink the route', 'or drag the grip on the moon arc to change the stay');
  if (h === 'auv-3') { const f = o.fleet.find(x => x.v.id === 'auv-3'); const v = A.vessel(s, 'auv-3'); if (f && v.status !== 'lost') L(f.x - 30, f.y - 20, 'br', v.status === 'returning' ? 'Skua is coming home' : app.pencil && app.pencil.kind === 'recall' ? 'Click again to recall Skua' : 'Recall AUV Skua', v.status === 'returning' ? 'recalled' : `below rated depth: ${pct(v.risk || 0)} risk of losing contact each moon`); }
  if (h === 'dig' || h === 'ember') L(h === 'dig' ? o.levels.find(l => !l.open).x0 + 40 : o.ember.x0 + 40, h === 'dig' ? o.levels.find(l => !l.open).y0 - 10 : WL + 60, h === 'dig' ? 'bl' : 'tl', h === 'dig' ? 'The next gallery, pegged out' : 'Closed water', `${A.unlockTier(s, 'ember') ? `Ember Ridge opens at tier ${A.unlockTier(s, 'ember')} · ` : ''}click for progression`);
  if (h === 'lantern') L(o.lantern.x + 20, o.lantern.y - 40, 'bl', 'The lantern', 'click to pull back to the plan and swing the cut');
  if (h === 'rope') L(mp.x + 60, mp.y + 30, 'tl', 'The runway', 'click to see where money comes from and goes');
  if (h && h.startsWith('pendant-')) { const pd = (o.pendants || []).find(p => 'pendant-' + p.id === h); const d = (o.devices || []).find(x => 'pendant-' + x.id === h);
    if (pd && d) { const us = d.lines.find(l => l.who === 'ours'), them = d.lines.find(l => l.who !== 'ours'); const f = (v) => v == null ? '?' : pct(v);
      L(pd.x + 18, pd.y - 6, 'l', `${d.name}, moon ${d.date}`, `${us ? `${us.name} ${f(us.at)}` : 'we are not in it'}${them ? ` · ${them.name} ${f(them.at)}` : ''} · click to go there`); } }
  if (h && h.startsWith('water-')) { const id = h.slice(6); const m = { vesper: 'bedrock', halde: 'tidewatch', shelf: 'shoal' }[id]; const r = o.regions.find(x => x.id === id); if (r) L(r.x, WL + 130, 't', app.lens === 'models' && m ? `Focus training on ${A.modelName(m)}` : `${REGION_NAME(id)}`, app.lens === 'models' && m ? 'click to pencil the focus, again to ink it' : 'click to cut through it and see every kind of data'); }
  if (h && h.startsWith('bid-')) { const d = h.slice(4); L(o.mast && d === 'vesper' ? o.mast.x + 40 : (o.haldeBuoy && d === 'halde' ? o.haldeBuoy.x : o.corranBuoy ? o.corranBuoy.x : 900) + 30, WL + 150, 'tl', d === 'vesper' ? 'The bid lines' : 'A dated matter', d === 'vesper' ? 'deeper knows more: a lead below the white mark clears it · click for the models' : 'click for contracts'); }
  return out;
}
const REGION_NAME = (id) => ({ shelf: 'Shelf North', vesper: 'Vesper Banks', halde: 'Halde Strait', corran: 'Corran Trench', ember: 'Ember Ridge' }[id] || id);
function noteSpecs(sc) {
  const notes = app.tl ? notesFrom(app.tl.events) : app.notes;
  if (!notes.length) return [];
  const o = sc.objs; const WL = SEC.WL; const out = [];
  const regionX = (id) => { const r = o.regions.find(r => r.id === id); return r ? r.x : null; };
  notes.forEach((e, i) => {
    let x = 960, y = WL + 260, an = 't';
    if (e.asset) { const f = o.fleet.find(f => f.v.id === e.asset); if (f) { x = f.drawX || f.x; y = f.kind === 'auv' ? f.y - 80 : WL - 84; an = f.kind === 'auv' ? 't' : 'b'; } }
    else if (e.kind === 'rival') { const where = /Halde/.test(e.text) ? 'halde' : /Vesper/.test(e.text) ? 'vesper' : null; const r = where === 'halde' ? (o.rivals.find(r => r.id === 'abyssal-halde') || o.rivals.find(r => r.id === 'tidewright')) : o.rivals.find(r => r.id.startsWith(e.rival));
      x = r ? r.x - 20 : (where ? regionX(where) : 960) || 960; y = where === 'halde' ? WL + 200 : WL + 50; an = where === 'halde' ? 'tl' : 't'; }
    else if (e.kind === 'contract') { if (e.contract === 'vesper-wind' && o.turbines.length) { x = o.turbines[3].x + 150; y = WL - 132; an = 'tl'; } else if (e.contract === 'halde-shipping' && o.haldeBuoy) { x = o.haldeBuoy.x; y = WL + 180; } else if (o.cable) { x = (o.cable.x0 + o.cable.x1) / 2; y = WL + 300; } }
    else if (e.kind === 'model') { const reg = { bedrock: 'vesper', tidewatch: 'halde', shoal: 'shelf' }[e.model]; x = regionX(reg) || 560; y = WL + 200; }
    else if (e.kind === 'gpu') { x = o.hall.x0 + 200; y = o.hall.top - 60; an = 'bl'; }
    else if (e.kind === 'progress') { x = o.ember ? o.ember.x0 + 30 : o.hall.x0; y = WL + 150; an = 'tl'; }
    else if (e.kind === 'data') { x = regionX(e.region) || 960; y = WL + 230; }
    out.push({ id: 'note-' + i, html: e.text, x, y, anchor: an, pri: 91 - i, force: true, cls: `note ${e.severity || ''}`, maxW: 300, alts: [[0, 50, an], [0, 100, an], [0, -60, an], [-160, 40, an], [160, 40, an]] });
  });
  return out;
}

// ---------- toast: one line, on the sky under the moon, fades ----------
// the toast is a label like any other: placed in the collision layer, under the moon, never over another label
let toastT = 0; function toast(msg, ms = 3400) { if (!msg) return; app.toastMsg = msg; app.labelsDirty = true; clearTimeout(toastT); toastT = setTimeout(() => { app.toastMsg = null; app.labelsDirty = true; }, ms); }
function toastSpecs(sc) { if (!app.toastMsg || app.notext) return []; const m = moonPos(sc.state.turn); return [{ id: 'toast', html: app.toastMsg, x: m.x + 34, y: m.y + 40, anchor: 'tl', pri: 102, force: true, cls: 'toast', maxW: 420, alts: [[0, 30, 'tl'], [-60, 60, 'tl'], [200, 0, 'tl']] }]; }

// ---------- input ----------
function toLogical(e) { const c = app.cam; const x = ((e.clientX - view.ox) / view.k - SEC.W / 2) / c.z + c.x; const y = ((e.clientY - view.oy) / view.k - SEC.H / 2) / c.z + c.y; return { x, y, sx: (e.clientX - view.ox) / view.k, sy: (e.clientY - view.oy) / view.k }; }
function hitTest(p) {
  const sc = app.scene; if (!sc) return null;
  // the sky first: the moon, the stay grip, the deadline pendants and the rope (screen units, no parallax)
  const g = sc.objs.stayGrip; if (g && Math.hypot(p.sx - g.x, p.sy - g.y) < 16) return 'stay';
  const mp = moonPos(sc.state.turn); if (Math.hypot(p.sx - mp.x, p.sy - mp.y) < 34) return 'moon';
  const pd = pendantHit(sc, p.sx, p.sy); if (pd) return 'pendant-' + pd;
  if (app.pencil && app.pencil.kind === 'route' && sc.objs.petrelDest != null && Math.abs(p.x - sc.objs.petrelDest) < 64 && p.y > SEC.WL - 60 && p.y < SEC.WL + 14) return 'petrel-ghost';
  // the smallest object under the pointer wins: a hull in front of a cable route, a bay inside the hall
  let best = null, ba = 1e12; for (const h of sc.hits) { if (h.id === 'moon') continue; if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) { const a = h.w * h.h; if (a < ba) { ba = a; best = h.id; } } }
  if (best) return best;
  for (const d of (sc.objs.devices || [])) for (const l of d.lines) if (l.y != null && Math.abs(p.x - l.x) < 12 && p.y > SEC.WL - 80 && p.y < l.y + 14) return 'bid-' + d.id;
  // the rope on the arc, from now to the moon the cash runs dry
  const R = sc.races && (sc.races.pencil || sc.races.ink); if (R) { const dry = R.runway[0].dry; for (let m = sc.state.turn; m <= Math.min(36, dry); m += 0.25) { const q = moonPos(m); if (Math.hypot(p.sx - q.x, p.sy - (q.y - 11)) < 9) return 'rope'; } }
  // open water: a door to the data cut (and, in the models view, to a model's focus)
  if (p.y > SEC.WL + 8 && p.y < sc.seabedAt(p.x) - 6) { const r = sc.objs.regions.find(r => p.x >= r.x0 && p.x <= r.x1); if (r) return 'water-' + r.id; }
  return null;
}
let drag = null;
cv.addEventListener('pointermove', (e) => {
  if (app.view !== 'section' || app.tl) return;
  const p = toLogical(e);
  if (drag) return onDrag(p);
  const id = hitTest(p);
  if (id !== app.hover) { app.hover = id; app.labelsDirty = true; cv.style.cursor = cursorFor(id); }
});
cv.addEventListener('pointerleave', () => { if (!drag && app.hover) { app.hover = null; app.labelsDirty = true; } });
function cursorFor(id) { if (!id) return 'default'; if (id === 'cluster' && app.scene && app.scene.objs.cluster.short) return 'not-allowed'; if (id.startsWith('water-') || id.startsWith('bid-') || id.startsWith('pendant-')) return 'pointer'; return { 'petrel': 'grab', 'petrel-bow': 'grab', stay: 'ew-resize', offer: 'pointer', tidewright: 'pointer', moon: 'pointer', cluster: 'pointer', cable: 'pointer', kittiwake: 'not-allowed', turbines: 'pointer', hall: 'pointer', abyssal: 'pointer', 'abyssal-halde': 'pointer', lantern: 'pointer', dig: 'pointer', ember: 'pointer', rope: 'pointer', 'auv-3': 'pointer', 'petrel-ghost': 'pointer' }[id] || 'default'; }
cv.addEventListener('pointerdown', (e) => {
  if (app.view !== 'section') return;
  if (app.tl) { skipMonth(); return; }
  const p = toLogical(e); const id = hitTest(p); cv.setPointerCapture(e.pointerId);
  const s = app.game.state; const free = !questionAnswered(s); const o = app.scene.objs;
  if (id === 'moon') { drag = { kind: 'moon', t0: performance.now() }; return; }
  if (id && id.startsWith('pendant-')) { cutTo(id.slice(8)); return; }
  if (id === 'stay') { const wasInk = !(app.pencil && app.pencil.kind === 'route'); if (wasInk) { const st = (app.orders.find(x => x.kind === 'route') || {}).stay; withdraw('route'); setPencil(routeOrder(st || o.stayGrip.stay)); } drag = { kind: 'stay', wasInk }; return; }
  if (id === 'petrel-ghost') { ink(); return; }
  if ((id === 'petrel' || id === 'petrel-bow')) { drag = { kind: 'route', x0: p.x, y0: p.y, free }; cv.style.cursor = free ? 'grabbing' : 'pointer'; return; }
  if (id === 'offer' && free) { if (app.pencil && app.pencil.kind === 'lease') ink(); else setPencil(presetOrder('B')); return; }
  if (id === 'tidewright' && free) { if (app.pencil && app.pencil.kind === 'trade') ink(); else setPencil(presetOrder('C')); return; }
  if (id === 'kittiwake') { const k = s.fleet.find(v => v.id === 'kittiwake'); if (k.status === 'maintenance') toast(`Kittiwake is in refit for ${k.maintenanceLeft} more ${k.maintenanceLeft === 1 ? 'moon' : 'moons'}.`); else focusSystem('fleet'); return; }
  if (id === 'cluster') { if (app.orders.some(x => x.kind === 'cluster')) withdraw('cluster'); else if (s.gpu.cluster) toast('A cluster is already on order.'); else if (o.cluster.short) toast(`A new bay costs ${fmtM(s.gpu.clusterPrice)}; we hold ${fmtM(s.company.cash)}.`); else if (app.pencil && app.pencil.kind === 'cluster') ink(); else setPencil({ kind: 'cluster', actions: [{ type: 'buyCluster' }] }); return; }
  if (id === 'cable') { const c = s.contracts.find(c => c.id === 'corran-cable'); if (app.orders.some(x => x.kind === 'bid')) withdraw('bid'); else if (!c.bidders.includes('player')) { if (app.pencil && app.pencil.kind === 'bid') ink(); else setPencil({ kind: 'bid', actions: [{ type: 'bid', contract: 'corran-cable' }] }); } return; }
  if (id === 'auv-3') { const v = A.vessel(s, 'auv-3'); if (app.orders.some(x => x.kind === 'recall')) withdraw('recall'); else if (v.status === 'at-risk') { if (app.pencil && app.pencil.kind === 'recall') ink(); else setPencil({ kind: 'recall', vessel: 'auv-3', actions: [{ type: 'recall', vessel: 'auv-3' }] }); } return; }
  // objects are doors to their systems
  if (id === 'hall' && app.lens === 'compute') { allocateAt(p); return; }
  if (id === 'hall') { focusSystem('compute'); return; }
  if (id === 'lantern') { pullBack(); return; }
  if (id === 'abyssal' || id === 'abyssal-halde') { focusSystem('rivals'); return; }
  if (id === 'turbines' || id === 'bid-halde' || id === 'bid-corran') { focusSystem('contracts'); return; }
  if (id === 'bid-vesper') { focusSystem('models'); return; }
  if (id === 'dig' || id === 'ember') { focusSystem('progression'); return; }
  if (id === 'rope') { focusSystem('money'); return; }
  if (id && id.startsWith('water-')) { const r = id.slice(6); const m = { vesper: 'bedrock', halde: 'tidewatch', shelf: 'shoal' }[r];
    if (app.lens === 'models' && m) { if (app.orders.some(x => x.kind === 'focus')) withdraw('focus'); if (app.pencil && app.pencil.kind === 'focus' && app.pencil.actions[0].model === m) ink(); else setPencil({ kind: 'focus', actions: [{ type: 'focus', model: m }] }); return; }
    focusSystem('data', false, r); return; }
  if (!id && app.pencil) setPencil(null);
});
// allocate, on the bays: in the Hall's own view, a click on a lit training bay moves a bay's worth of
// lamps to serving; a click on a serving or dark bay brings them to training. Click again to ink.
function allocateAt(p) {
  const s = app.game.state, g = s.gpu, h = app.scene.objs.hall;
  if (app.orders.some(x => x.kind === 'allocate')) { withdraw('allocate'); return; }
  const bay = (h.bays || []).find(b => p.x >= b.x && p.x <= b.x + h.bayW); if (!bay) { focusSystem('compute'); return; }
  const step = 8, idle = A.hallLayout(s).idle, toServe = bay.lamps.includes('train');
  let tr, inf;
  if (toServe) { const m = Math.min(step, g.training); tr = g.training - m; inf = g.inference + m; }
  else { const fi = Math.min(step, idle), fs = Math.min(step - fi, g.inference); tr = g.training + fi + fs; inf = g.inference - fs; }
  if (tr === g.training && inf === g.inference) { toast('Nothing to move from this bay.'); return; }
  const order = { kind: 'allocate', actions: [{ type: 'allocate', training: tr, inference: inf }] };
  if (app.pencil && app.pencil.kind === 'allocate' && app.pencil.key === order.kind + JSON.stringify(order.actions)) { ink(); return; }
  setPencil(order);
  const r = app.pencil && app.pencil.race; const v = r && r.vesper; const acc = v ? (v.oursAtDeadline ? v.oursAtDeadline[0] : v.ours[v.ours.length - 1].v) : null;
  toast(`Pencilled: ${tr} training, ${inf} serving${acc != null ? ` · Bedrock ${Math.round(acc * 100)}% by ${v.deadline}` : ''}. Click the bay again to ink.`);
}
function onDrag(p) {
  if (drag.kind === 'route') {
    if (Math.hypot(p.x - drag.x0, p.y - drag.y0) > 8) drag.moved = true; if (!drag.free) return;
    const sc = app.scene; const b = sc.objs.banks;
    const overBanks = b && sc.objs.petrelDest != null && p.x > b.x0 - 40 && p.x < b.x1 + 40;
    if (overBanks) setPencil(routeOrder(app.pencil && app.pencil.kind === 'route' ? app.pencil.stay : app.game.decision.options[0].actions[0].turns));
    else if (app.pencil && app.pencil.kind === 'route') setPencil(null);
    drag.over = overBanks;
  } else if (drag.kind === 'stay') {
    const turn = app.game.state.turn; let best = 1, bd = 1e9; for (let m = 1; m <= 4; m++) { const q = moonPos(turn + m); const d = Math.abs(q.x - p.x); if (d < bd) { bd = d; best = m; } }
    if (!app.pencil || app.pencil.stay !== best) setPencil(routeOrder(best));
  }
}
cv.addEventListener('pointerup', (e) => {
  if (!drag) return; const d = drag; drag = null; cv.style.cursor = cursorFor(app.hover);
  if (d.kind === 'route') { if (!d.moved) { focusSystem('fleet'); return; } if (!d.over && app.pencil && app.pencil.kind === 'route') setPencil(null); /* a route released over the Banks stays pencilled: ink it on the ghost, with Enter, or by holding the moon */ }
  if (d.kind === 'moon') { if (app.hold >= 1) holdDone(); app.hold = 0; }
  if (d.kind === 'stay') { if (d.wasInk) ink(); }
});
let wheelAcc = 0, wheelT = 0;
cv.addEventListener('wheel', (e) => { if (app.tl) return; e.preventDefault();
  if (e.deltaY > 0 && app.cam.tz <= 1.01 && app.view === 'section') { const now = performance.now(); if (now - wheelT > 700) wheelAcc = 0; wheelT = now; wheelAcc += Math.min(150, e.deltaY); if (wheelAcc >= 300) { wheelAcc = 0; pullBack(); } else toast('keep scrolling out to pull back to the plan'); return; }
  const p = toLogical(e); zoomTo(clamp(app.cam.tz * (e.deltaY < 0 ? 1.25 : 0.8), 1, 3), p.x, p.y); }, { passive: false });
// captions: hovering one previews it for as long as the pointer stays; leaving restores what was pencilled
$('#labels').addEventListener('pointerover', (e) => { const el = e.target.closest('.preset'); if (!el || app.tl) return; const id = el.dataset.id; if (questionAnswered(app.game.state)) return; if (!app.preview) app.preview = { saved: app.pencil }; setPencil(presetOrder(id)); });
$('#labels').addEventListener('pointerout', (e) => { const el = e.target.closest('.preset'); if (!el || el.contains(e.relatedTarget) || !app.preview) return; app.pencil = app.preview.saved; app.preview = null; app.dirty = true; });
$('#labels').addEventListener('click', (e) => { const el = e.target.closest('.preset'); if (!el) return; const kind = { A: 'route', B: 'lease', C: 'trade' }[el.dataset.id];
  if (app.orders.some(x => x.kind === kind) || app.game.state.decided === el.dataset.id) { withdraw(kind); return; }
  app.preview = null; setPencil(presetOrder(el.dataset.id)); ink(); });

let spaceDown = 0;
addEventListener('keydown', (e) => {
  if (e.repeat) return; const k = e.key;
  if (k === ' ') { e.preventDefault(); if (app.tl) { skipMonth(); return; } spaceDown = performance.now(); }
  if (app.tl) return;
  if (k === '1' || k === '2' || k === '3') setPencil(presetOrder('ABC'[+k - 1]));
  if (k === 'Enter') { if (app.view === 'plan') app.plan.pushIn(); else ink(); }
  if (k === 'Escape') { if (app.pencil) setPencil(null); else focusSystem('home'); }
  if (k === 'Backspace' || k === 'z') undo();
  if (k === '[' || k === ']') { const st = app.pencil && app.pencil.kind === 'route' ? app.pencil.stay : app.game.decision.options[0].actions[0].turns; setPencil(routeOrder(clamp(st + (k === ']' ? 1 : -1), 1, 4))); }
  if (k === 'q' || k === 'e') { app.angle += (k === 'e' ? 1 : -1) * 0.07; app.dirty = true; }
  if (k === 'Tab' || k === 'p') { e.preventDefault(); app.view === 'plan' ? app.plan.pushIn() : pullBack(); }
  if (k === 'w') focusSystem('money'); if (k === 'o') focusSystem('overview');
  if (k === 'g') focusSystem('compute'); if (k === 'm') focusSystem('models'); if (k === 'f') focusSystem('fleet'); if (k === 'c') focusSystem('contracts'); if (k === 'r') focusSystem('rivals'); if (k === 'd') focusSystem('data'); if (k === 'h') focusSystem('home'); if (k === 't') focusSystem('progression');
});
addEventListener('keyup', (e) => { if (e.key === ' ') { const held = spaceDown && performance.now() - spaceDown >= 900; spaceDown = 0; app.hold = 0; if (held && !app.tl) holdDone(); } });

// ---------- the gated moon ----------
// A month cannot slip by with a dated matter unanswered and unseen. The first full hold while the
// Banks question is open and nothing is pencilled swings that matter's pendant and names it; a
// second hold lets the month ride, and the question rides with it.
function mustAnswer() { const s = app.game.state; const vw = s.contracts.find(c => c.id === 'vesper-wind'); return vw && vw.status === 'bidding' && !questionAnswered(s) && !app.pencil ? 'vesper' : null; }
function holdDone() {
  const m = mustAnswer();
  if (m && !(app.gate && app.gate.turn === app.game.state.turn)) {
    app.gate = { turn: app.game.state.turn, matter: m, t0: performance.now() };
    const vw = app.game.state.contracts.find(c => c.id === 'vesper-wind');
    toast(`The Vesper bid closes on moon ${vw.deadline} and is still unanswered. Pencil an order, or hold the moon again to let this month ride.`, 6000);
    return;
  }
  passMonth();
}
// a pendant is a door: the camera cuts to the matter it hangs for
function cutTo(id) {
  const sc = app.scene; if (!sc) return; const o = sc.objs;
  if (app.view !== 'section') pushIn();
  const at = id === 'vesper' && o.mast ? [o.mast.x + 60, SEC.WL + 60, 1.9] : id === 'halde' && o.haldeBuoy ? [o.haldeBuoy.x, SEC.WL + 120, 1.8] : id === 'corran' && o.corranBuoy ? [o.corranBuoy.x + 120, SEC.WL + 380, 1.5] : null;
  if (!at) return; app.lens = null; zoomTo(at[2], at[0], at[1]); app.focusMatter = { id, t0: performance.now() }; app.dirty = true;
}

// ---------- camera & navigation ----------
export function zoomTo(z, x, y) { app.cam.tz = z; app.cam.tx = z === 1 ? 960 : clamp(x, 960 / z, SEC.W - 960 / z); app.cam.ty = z === 1 ? 540 : clamp(y, 540 / z, SEC.H - 540 / z); }
export function pullBack() { if (!app.plan) return; app.view = 'plan'; app.plan.show(app); labels.hideAll(); $('#stage').classList.add('plan'); }
export function pushIn() { if (!app.plan) return; app.view = 'section'; app.plan.hide(); $('#stage').classList.remove('plan'); app.dirty = true; }
export function focusSystem(sys, instant = false, region = 'vesper') {
  app.lens = null; if (app.plan) app.plan.setLens(null);
  app.focusMatter = null;
  if (sys === 'home') { pushIn(); app.angle = DEFAULT_ANGLE; zoomTo(HOME_CAM.z, HOME_CAM.x, HOME_CAM.y); }
  else if (sys === 'overview') { pushIn(); app.angle = DEFAULT_ANGLE; zoomTo(1, 960, 540); }
  else if (sys === 'compute') { pushIn(); app.angle = DEFAULT_ANGLE; app.dirty = true; rebuild(); const h = app.scene.objs.hall; app.lens = 'compute'; zoomTo(1.9, (h.x0 + h.x1) / 2 + 60, h.top + 120); }
  else if (sys === 'models') { pushIn(); app.angle = DEFAULT_ANGLE; app.lens = 'models'; zoomTo(1.5, 760, 420); }
  else if (sys === 'data') { pushIn(); app.angle = angleThrough(region); app.lens = 'data'; app.dirty = true; rebuild(); const r = app.scene.objs.regions.find(r => r.id === region) || app.scene.objs.regions.find(r => r.id === 'vesper'); zoomTo(2.0, r ? r.x : 500, 420); }
  else if (sys === 'money') { pushIn(); app.angle = DEFAULT_ANGLE; app.lens = 'money'; zoomTo(1, 960, 540); }
  else if (sys === 'progression') { pushIn(); app.angle = DEFAULT_ANGLE; app.lens = 'progression'; zoomTo(1, 960, 540); }
  else if (sys === 'fleet' || sys === 'contracts' || sys === 'rivals') { pushIn(); app.angle = DEFAULT_ANGLE; pullBack(); app.plan.setLens(sys); }
  if (instant) { app.cam.z = app.cam.tz; app.cam.x = app.cam.tx; app.cam.y = app.cam.ty; }
  app.dirty = true;
}

// ---------- the loop ----------
let last = performance.now(), t0 = performance.now();
const MASK = params.get('mask') === '1';
const FIXED_T = params.get('shot') && params.get('live') !== '1' ? +(params.get('t') || 9.0) : null;
function frame(now) {
  const dt = now - last; last = now; app.frameTimes.push(dt); if (app.frameTimes.length > 240) app.frameTimes.shift();
  // shots are rendered at a fixed instant so that two renders of one state are the same pixels
  const t = FIXED_T != null ? FIXED_T : (now - t0) / 1000;
  // camera easing
  const c = app.cam; const k = 1 - Math.pow(0.001, dt / 1000 * 1.6);
  const moving = Math.abs(c.z - c.tz) > 0.002 || Math.abs(c.x - c.tx) > 0.3 || Math.abs(c.y - c.ty) > 0.3;
  c.z = lerp(c.z, c.tz, k); c.x = lerp(c.x, c.tx, k); c.y = lerp(c.y, c.ty, k);
  if (moving) app.labelsDirty = true;
  // holding the moon
  if ((drag && drag.kind === 'moon') || spaceDown) { app.hold = clamp((now - (drag ? drag.t0 : spaceDown)) / 900); }
  if (app.tl) { const tl = app.tl; tl.p = tl.frozen != null ? tl.frozen : clamp((now - tl.t0) / tl.dur); if (tl.p >= 1) endMonth(); }
  if (app.view === 'section') {
    if (app.dirty && !app.tl) rebuild();
    if (app.labelsDirty && !app.tl && !moving) layoutLabels();
    if (app.tl && app.tl.p > 0.5 && !app.tl.labelled && !app.notext) { app.tl.labelled = true; layoutLabels(); }
    if (moving) labels.hideAll();
    const sc = app.scene;
    // the light of the month: the season's grade, and a night in the middle of every month that passes
    const lapse = app.tl ? 0.9 * Math.pow(Math.sin(Math.PI * app.tl.p), 1.3) : 0;
    const grade = app.gradeOverride != null ? app.gradeOverride : Math.max(seasonGrade(sc.state.turn), lapse); app.grade = grade;
    sc.hover = app.hover; sc.tl = app.tl; sc.grade = grade; sc.camZ = c.z;
    // the sky, in screen space (it does not move with the camera)
    g.setTransform(1, 0, 0, 1, 0, 0);
    const wlDev = (view.oy + ((SEC.WL - c.y) * c.z + SEC.H / 2) * view.k) * view.dpr;
    drawSkyScreen(g, cv.width, cv.height, wlDev, grade);
    // the world, through the camera
    const kk = view.k * view.dpr * c.z;
    g.setTransform(kk, 0, 0, kk, (view.ox + (SEC.W / 2 - c.x * c.z) * view.k) * view.dpr, (view.oy + (SEC.H / 2 - c.y * c.z) * view.k) * view.dpr);
    drawLive(g, sc, t);
    if (grade > 0.005) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = gradeTint(grade); g.fillRect(0, 0, cv.width, cv.height); g.restore(); }
    drawGrade(g, sc, t, grade);
    // the season's arc, the moon and the dated pendants: screen units, over the world
    const ks = view.k * view.dpr; g.setTransform(ks, 0, 0, ks, view.ox * view.dpr, view.oy * view.dpr);
    drawSkyLayer(g, sc, t, (x, y) => ({ x: (x - c.x) * c.z + SEC.W / 2, y: (y - c.y) * c.z + SEC.H / 2 }), grade);
    if (MASK) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(kk, 0, 0, kk, (view.ox + (SEC.W / 2 - c.x * c.z) * view.k) * view.dpr, (view.oy + (SEC.H / 2 - c.y * c.z) * view.k) * view.dpr); drawMask(g, sc); }
    if (!sc.skyLaid) { sc.skyLaid = true; app.labelsDirty = true; } // pendants are placed by the first draw: lay their labels out after it
  } else if (app.plan) app.plan.frame(t, dt);
  // honest cost: script and canvas work inside this frame (frameTimes above are rAF intervals)
  (app.workTimes || (app.workTimes = [])).push(performance.now() - now); if (app.workTimes.length > 240) app.workTimes.shift();
  requestAnimationFrame(frame);
}

// ---------- boot ----------
async function boot() {
  await document.fonts.ready;
  refreshCache();
  app.plan = new Plan($('#plan'), $('#planLabels'), app, { pushIn, setAngle: (a) => { app.angle = a; app.dirty = true; }, order: (o) => { const res = applyOrder(o); if (o.n) app.orders.push(o); refreshCache(); app.dirty = true; return res; }, withdraw, toast });
  app.plan.resize(view);
  rebuild();
  const shot = params.get('shot');
  if (shot) await setupShot(shot, { app, setPencil, presetOrder, routeOrder, ink, withdraw, passMonth, focusSystem, zoomTo: (z, x, y, inst) => { zoomTo(z, x, y); if (inst) { app.cam.z = app.cam.tz; app.cam.x = app.cam.tx; app.cam.y = app.cam.ty; } }, cutTo: (id, inst) => { cutTo(id); if (inst) { app.cam.z = app.cam.tz; app.cam.x = app.cam.tx; app.cam.y = app.cam.ty; } }, holdDone, pullBack, pushIn, refreshCache, rebuild: () => { app.dirty = true; }, rebuildNow: rebuild, finishMonth: () => { if (app.tl) endMonth(); } });
  requestAnimationFrame(frame);
  document.body.classList.add('ready');
}
boot();
