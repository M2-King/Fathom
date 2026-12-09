// Soundings: the app. One continuous place; orders are given on the objects that carry
// them; the month passes when you hold the moon.
import createGame from '../sim/fathom-sim.js';
import * as A from './adapter.js';
import { SEC } from './section.js';
import { DEFAULT_ANGLE, angleThrough, REGION, HOME } from './world.js';
import { buildScene, drawLive, labelSpecs, keepouts, drawRace } from './scene.js';
import { Labels } from './labels.js';
import { clamp, lerp, smooth, easeOut, fmtM, pct } from './util.js';
import { moonPos } from './sky.js';
import { Plan } from './plan.js';
import { setupShot } from './shots.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const clone = (o) => JSON.parse(JSON.stringify(o));

export const app = {
  game: createGame(), start: null, angle: DEFAULT_ANGLE, lens: null, pencil: null, hover: null, hold: 0,
  view: 'section', notext: params.get('notext') === '1', cache: {}, tl: null, notes: [], cam: { z: 1, x: 960, y: 540, tz: 1, tx: 960, ty: 540 },
  dirty: true, frameTimes: [], simulatedLabel: 'prototype · simulated data',
};
window.__app = app;
app.start = clone(app.game.state);
if (app.notext) document.body.classList.add('notext');

const stage = $('#stage'), cv = $('#world'), g = cv.getContext('2d');
const labels = new Labels($('#labels'));
let view = { k: 1, ox: 0, oy: 0, W: 1920, H: 1080, dpr: 1 };
function resize() {
  const W = innerWidth, H = innerHeight; const k = Math.min(W / SEC.W, H / SEC.H);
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
  app.cache.turn = s.turn;
  app.cache.inkRace = opt(null); app.cache.ink = app.cache.inkRace.pb;
  app.cache.options = {};
  if (!s.decided && s.contracts.find(c => c.id === 'vesper-wind').status === 'bidding') for (const id of ['A', 'B', 'C']) app.cache.options[id] = opt(id);
  app.cache.opt = opt;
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
// orders that answer the month's question (route, lease, trade); a bay dug or a bid filed sits beside them
const mainOrders = (s) => (s.actionsThisTurn || []).filter(a => { const t = a.type || (a.action && a.action.type); return t !== 'buyCluster' && t !== 'bid'; }).length;
export function setPencil(order) {
  if (!order) { app.pencil = null; app.dirty = true; return; }
  const sideOrder = order.kind === 'cluster' || order.kind === 'bid';
  if (!sideOrder && (app.game.state.decided || mainOrders(app.game.state))) { app.pencil = null; app.dirty = true; return; }
  const key = order.preset || JSON.stringify(order.actions);
  if (app.pencil && app.pencil.key === key) return;
  const r = app.cache.opt(order.preset ? order.preset : order.actions);
  app.pencil = { ...order, key, pb: r.pb, race: r };
  if (order.kind === 'route') app.pencil.toX = null; // resolved in scene against the Banks station
  app.dirty = true;
}
export function ink() {
  const p = app.pencil; if (!p) return false;
  let res;
  if (p.preset) res = app.game.choose(p.preset);
  else { for (const a of p.actions) res = app.game.do(a); }
  app.pencil = null; refreshCache(); app.dirty = true;
  toast(res && res.ok ? res.msg : (res ? res.msg : ''));
  return res && res.ok;
}
export function undo() { if (app.game.undo()) { refreshCache(); app.dirty = true; toast('Order withdrawn.'); } }

// ---------- the month: hold the moon ----------
export function passMonth(opts = {}) {
  if (app.tl) return;
  const gm = app.game; const s0 = clone(gm.state); const fromScene = app.scene;
  const events = gm.endTurn();
  const s1 = gm.state;
  refreshCache();
  const covFrom = Object.fromEntries(s0.regions.map(r => [r.id, r.coverage]));
  const sc1 = buildScene(app, { state: s1, start: app.start, fromCov: covFrom, tlBuild: true, noPencil: true });
  sc1.opts.tlBuild = true;
  // stagger the drops: new soundings fall in order along the cut, near the hulls that took them
  const fresh = sc1.sec.plumbs.filter(p => p.fresh); fresh.forEach((p, i) => { p.delay = 0.28 + 0.5 * (i / Math.max(1, fresh.length)) + 0.04 * Math.sin(i * 7); });
  const fg = sc1.sec.grabs.filter(p => p.fresh); fg.forEach((p, i) => { p.delay = 0.42 + 0.45 * (i / Math.max(1, fg.length)); });
  // redraw the S1 backdrop without the fresh soundings (they drop live)
  app.tl = { t0: performance.now(), dur: opts.dur || 6200, p: 0, fromBg: fromScene ? fromScene.bg : null, fromSec: fromScene ? fromScene.sec : sc1.sec, fromTurn: s0.turn, fromScene, events, scene: sc1, s0 };
  sc1.tl = app.tl; sc1.races = racesFor(sc1); sc1.inkRace = app.cache.inkRace;
  app.scene = sc1; labels.hideAll();
  if (opts.freezeAt != null) { app.tl.frozen = opts.freezeAt; }
}
function endMonth() {
  const tl = app.tl; app.tl = null; app.start = clone(app.game.state); app.notes = notesFrom(tl.events); app.dirty = true;
}
function notesFrom(events) { return events.filter(e => e.kind !== 'turn').slice(0, 6); }

// ---------- scene ----------
function racesFor(sc) {
  const out = { ink: app.cache.inkRace, pencil: app.pencil ? app.pencil.race : null };
  return out;
}
function rebuild() {
  const sc = buildScene(app, {});
  // resolve the pencilled route target against this section
  if (app.pencil && app.pencil.kind === 'route') { const p = A.stationFor('petrel', 'vesper'); const { x } = projX(sc, p); app.pencil.toX = x; }
  sc.races = racesFor(sc); sc.inkRace = app.cache.inkRace;
  app.scene = sc; app.dirty = false; app.labelsDirty = true;
}
function projX(sc, p) { const dx = p.x - sc.b.ox, dy = p.y - sc.b.oy; const s = dx * sc.b.dx + dy * sc.b.dy; return { x: sc.sec.X(s) }; }

function layoutLabels() {
  const sc = app.scene; if (!sc) return;
  const specs = app.view === 'section' ? labelSpecs(sc).concat(presetSpecs(sc), noteSpecs(sc), hoverSpecs(sc)) : [];
  labels.layout(specs, camView(), app.view === 'section' ? keepouts(sc) : []);
  app.labelsDirty = false;
}
function camView() { const c = app.cam; const k = view.k * c.z; return { k, ox: view.ox + (SEC.W / 2 - c.x * c.z) * view.k + (c.x - SEC.W / 2) * 0 , oy: view.oy + (SEC.H / 2 - c.y * c.z) * view.k, W: view.W, H: view.H, kz: c.z }; }

// preset captions: two lines at the source object, never a column
function presetSpecs(sc) {
  const s = app.game.state; const out = []; if (app.tl) return out;
  const vw = s.contracts.find(c => c.id === 'vesper-wind');
  if (!vw || vw.status !== 'bidding') return out;
  const o = sc.objs; const WL = SEC.WL; const opts = app.cache.options;
  const decided = s.decided || mainOrders(s);
  const mk = (id, x, y, anchor, title, line2, alts) => {
    const on = app.pencil && app.pencil.preset === id; const inked = s.decided === id;
    if (decided && !inked) return;
    out.push({ id: 'pre-' + id, html: `<span class="t">${title}</span><br><span class="l2">${line2}</span>`, x, y, anchor, pri: 94, cls: `preset${on ? ' on' : ''}${inked ? ' inked' : ''}`, alts, data: id });
  };
  const race = (id) => opts[id] ? opts[id].vesper : null;
  const end = (r) => r.oursAtDeadline ? r.oursAtDeadline[0] : r.ours[r.ours.length - 1].v;
  const petrel = o.fleet.find(f => f.v.id === 'petrel');
  if (petrel && (opts.A || s.decided === 'A')) { const r = race('A') || app.cache.inkRace.vesper; const stay = app.game.decision.options[0].actions[0].turns;
    mk('A', petrel.x + 50, WL + 26, 'tr', s.decided === 'A' ? 'Petrel ordered to the Banks' : 'Drag Petrel to the Banks', `${stay} moons on the seabed · Bedrock ${pct(end(r))} by ${r.deadline}`, [[-60, 40, 'tr']]); }
  const h = o.hall;
  if (opts.B || s.decided === 'B') { const r = race('B') || app.cache.inkRace.vesper; const lo = r.lowOurs[r.lowOurs.length - 1].v, hi = r.highOurs[r.highOurs.length - 1].v; const act = app.game.decision.options[1].actions[0];
    mk('B', h.offerX - 6, h.top + h.bayH + 18, 'tl', s.decided === 'B' ? 'Leased bays open' : 'Open the leased bays', `${act.units} units for ${(act.costPerTurn * act.turns).toFixed(2)}M · Bedrock ${pct(lo)}–${pct(hi)}`, [[0, -h.bayH - 40, 'bl']]); }
  const tw = o.rivals.find(r => r.id === 'tidewright');
  if (tw && (opts.C || s.decided === 'C')) { const r = race('C') || app.cache.inkRace.vesper; const share = app.game.decision.options[2].actions[0].payoutShare;
    mk('C', tw.x - 34, WL + 26, 'tl', s.decided === 'C' ? 'Trade signed with Tidewright' : 'Hail Tidewright to trade', `currents for samples · Bedrock ${pct(end(r))}, they take ${Math.round(share * 100)}%`, [[0, 40, 'tl']]); }
  return out;
}
// what an object will do if you act on it, read from the sim before you act
function hoverSpecs(sc) {
  const h = app.hover; if (!h || app.tl || app.notext) return [];
  const s = app.game.state; const o = sc.objs; const WL = SEC.WL; const out = [];
  const L = (x, y, an, t1, t2, cls = '') => out.push({ id: 'hov', html: `<span class="t">${t1}</span><br><span class="l2">${t2}</span>`, x, y, anchor: an, pri: 99, cls: 'hover ' + cls, alts: [[0, -60, an]] });
  const pv = (key, actions) => { app.cache.hov = app.cache.hov || {}; const k = s.turn + key + JSON.stringify(s.actionsThisTurn || []); if (!app.cache.hov[k]) app.cache.hov[k] = app.cache.opt(actions); return app.cache.hov[k]; };
  if (h === 'cluster') { const c = o.cluster; const price = s.gpu.clusterPrice; const short = s.company.cash < price;
    const t2 = s.gpu.cluster ? `on order, installed in ${s.gpu.cluster.installLeft} moons` : short ? `${s.gpu.clusterUnits} units for ${fmtM(price)} · <span class="warn">we hold ${fmtM(s.company.cash)}</span>` : `${s.gpu.clusterUnits} units for ${fmtM(price)} · cash then lasts to moon ${Math.floor(pv('cl', [{ type: 'buyCluster' }]).runway[0].dry)}`;
    L(c.x + c.w / 2, c.y + c.h + 14, 't', 'Dig a new bay', t2, short ? 'no' : ''); }
  if (h === 'kittiwake') { const k = A.vessel(s, 'kittiwake'); const f = o.fleet.find(x => x.v.id === 'kittiwake'); if (f && k.status === 'maintenance') L(f.x + 70, WL + 30, 'tl', 'Kittiwake is in refit', `back in ${k.maintenanceLeft} moon · cannot sail until then`, 'no'); }
  if (h === 'abyssal') { const r = A.rival(s, 'abyssal'); const f = o.rivals.find(x => x.id === 'abyssal'); if (f) L(f.x, WL + 40, 't', 'Abyssal Analytics', `${pct(r.share)} of the market · ${r.gpu} units · ${r.moves[r.moves.length - 1].text.toLowerCase().replace(/\.$/, '')}`); }
  if (h === 'turbines') { const c = A.contract(s, 'vesper-wind'); const tb = o.turbines[0]; L(tb.x - 30, WL + 40, 'tl', 'The wind consortium', `${fmtM(c.payout, 1)} · Bedrock and Tidewatch both at 80% by moon ${c.deadline}`); }
  if (h === 'cable') { const c = A.contract(s, 'corran-cable'); const x = (o.cable.x0 + o.cable.x1) / 2; L(x, 470, 't', c.bidders.includes('player') ? 'Our bid is in' : 'Bid for the cable route', `${fmtM(c.payout, 1)} · the trench half charted by moon ${c.deadline}, ${pct(A.coverage(s, 'corran', 'bathymetry'))} now`); }
  if (h === 'hall') { const g = s.gpu; L(o.hall.x0 + 10, o.hall.top - 16, 'bl', `Lantern Hall · ${g.owned + g.leased} units`, `${g.owned} owned, ${g.leased} leased · spot ${(g.spot * 1000).toFixed(1)}k a unit, up ${pct(A.spotRise3(s))} in three moons`); }
  if (h === 'moon') { const ready = !!s.decided || (s.actionsThisTurn || []).length; L(o.moon.x, o.moon.y + 40, 't', ready ? 'Hold to let the month pass' : 'Nothing ordered yet', ready ? 'the moon fills as you hold it' : 'you can still hold the moon: hulls keep their orders'); }
  if (h === 'petrel' || h === 'petrel-bow') { const f = o.fleet.find(x => x.v.id === 'petrel'); if (f && !s.decided) L(f.x - 70, WL + 90, 'tr', 'Drag the bow to the Banks', 'release over the Banks to give the order'); }
  return out;
}
function noteSpecs(sc) {
  const notes = app.tl ? notesFrom(app.tl.events) : app.notes;
  if (!notes.length) return [];
  const o = sc.objs; const WL = SEC.WL; const out = [];
  notes.forEach((e, i) => {
    let x = 960, y = 760, an = 'tl';
    if (e.asset) { const f = o.fleet.find(f => f.v.id === e.asset); if (f) { x = f.x; y = f.kind === 'auv' ? f.y + 30 : WL + 40; an = 't'; } }
    else if (e.kind === 'rival') { const r = o.rivals.find(r => r.id.startsWith(e.rival)) || o.rivals[0]; if (r) { x = r.x; y = WL + 52; an = 't'; } }
    else if (e.kind === 'contract') { if (e.contract === 'vesper-wind' && o.turbines.length) { x = o.turbines[2].x; y = WL + 96; an = 't'; } else if (e.contract === 'halde-shipping' && o.cargo) { x = o.cargo.x; y = WL + 96; an = 't'; } else if (o.cable) { x = (o.cable.x0 + o.cable.x1) / 2; y = 700; an = 't'; } }
    else if (e.kind === 'model') { x = 560; y = 560; }
    else if (e.kind === 'gpu') { x = o.hall.x0; y = o.hall.top - 40; an = 'bl'; }
    else if (e.kind === 'progress') { x = o.hall.x0; y = o.hall.top + o.hall.bayH + 120; }
    out.push({ id: 'note-' + i, html: e.text, x, y, anchor: an, pri: 79 - i, cls: `note ${e.severity || ''}`, maxW: 300, alts: [[0, 40, an], [0, 80, an]] });
  });
  return out;
}

// ---------- toast (one line, bottom-left, fades) ----------
let toastT = 0; function toast(msg) { if (!msg) return; const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); }

// ---------- input ----------
function toLogical(e) { const c = app.cam; const x = ((e.clientX - view.ox) / view.k - SEC.W / 2) / c.z + c.x; const y = ((e.clientY - view.oy) / view.k - SEC.H / 2) / c.z + c.y; return { x, y }; }
function hitTest(p) { const sc = app.scene; if (!sc) return null; for (let i = sc.hits.length - 1; i >= 0; i--) { const h = sc.hits[i]; if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) return h.id; } return null; }
let drag = null;
cv.addEventListener('pointermove', (e) => {
  if (app.view !== 'section' || app.tl) return;
  const p = toLogical(e);
  if (drag) return onDrag(p);
  const id = hitTest(p);
  if (id !== app.hover) { app.hover = id; app.labelsDirty = true; cv.style.cursor = cursorFor(id); }
});
cv.addEventListener('pointerleave', () => { if (!drag && app.hover) { app.hover = null; app.labelsDirty = true; } });
function cursorFor(id) { return { 'petrel': 'grab', 'petrel-bow': 'grab', offer: 'pointer', tidewright: 'pointer', moon: 'pointer', cluster: 'pointer', cable: 'pointer', kittiwake: 'not-allowed', turbines: 'help', hall: 'help', abyssal: 'help' }[id] || 'default'; }
cv.addEventListener('pointerdown', (e) => {
  if (app.view !== 'section' || app.tl) return;
  const p = toLogical(e); const id = hitTest(p); cv.setPointerCapture(e.pointerId);
  const s = app.game.state; const free = !s.decided && !mainOrders(s);
  if (id === 'moon') { drag = { kind: 'moon', t0: performance.now() }; return; }
  if (app.scene.objs.stayGrip && Math.hypot(p.x - app.scene.objs.stayGrip.x, p.y - app.scene.objs.stayGrip.y) < 16) { drag = { kind: 'stay' }; return; }
  if ((id === 'petrel' || id === 'petrel-bow') && free) { drag = { kind: 'route', x0: p.x }; cv.style.cursor = 'grabbing'; return; }
  if (id === 'offer' && free) { if (app.pencil && app.pencil.kind === 'lease') ink(); else setPencil(presetOrder('B')); return; }
  if (id === 'tidewright' && free) { if (app.pencil && app.pencil.kind === 'trade') ink(); else setPencil(presetOrder('C')); return; }
  if (id === 'kittiwake') { const k = s.fleet.find(v => v.id === 'kittiwake'); if (k.status === 'maintenance') toast(`Kittiwake is in refit for ${k.maintenanceLeft} more moon.`); return; }
  if (id === 'cluster') { if (s.gpu.cluster) toast('A cluster is already on order.'); else if (s.company.cash < s.gpu.clusterPrice) toast('Not enough cash for the cluster.'); else if (app.pencil && app.pencil.kind === 'cluster') ink(); else setPencil({ kind: 'cluster', actions: [{ type: 'buyCluster' }] }); return; }
  if (id === 'cable') { const c = s.contracts.find(c => c.id === 'corran-cable'); if (!c.bidders.includes('player')) { if (app.pencil && app.pencil.kind === 'bid') ink(); else setPencil({ kind: 'bid', actions: [{ type: 'bid', contract: 'corran-cable' }] }); } return; }
  if (!id && app.pencil) { setPencil(null); }
});
function onDrag(p) {
  if (drag.kind === 'route') {
    const sc = app.scene; const sp = sc.sec.spans.find(s => s.id === 'vesper');
    const overBanks = sp && p.x > sc.sec.X(sp.s0) - 40 && p.x < sc.sec.X(sp.s1) + 40;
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
  if (d.kind === 'route') { if (d.over) ink(); else setPencil(null); }
  if (d.kind === 'moon') { if (app.hold >= 1) passMonth(); app.hold = 0; }
  if (d.kind === 'stay') { /* stays pencilled until inked */ }
});
cv.addEventListener('wheel', (e) => { if (app.tl) return; e.preventDefault(); if (e.deltaY > 0 && app.cam.tz <= 1.01 && app.view === 'section') { pullBack(); return; } if (e.deltaY < 0 && app.view === 'plan') { pushIn(); return; } const p = toLogical(e); zoomTo(clamp(app.cam.tz * (e.deltaY < 0 ? 1.25 : 0.8), 1, 3), p.x, p.y); }, { passive: false });
$('#labels').addEventListener('pointerover', (e) => { const el = e.target.closest('.preset'); if (el && !app.tl) { const id = el.dataset.id; if (!app.game.state.decided) setPencil(presetOrder(id)); } });
$('#labels').addEventListener('click', (e) => { const el = e.target.closest('.preset'); if (el) { const id = el.dataset.id; if (app.game.state.decided === id) { undo(); return; } setPencil(presetOrder(id)); ink(); } });
$('#labels').addEventListener('pointerout', (e) => { const el = e.target.closest('.preset'); if (el && app.pencil && app.pencil.preset === el.dataset.id && !el.contains(e.relatedTarget)) setPencil(null); });

let spaceDown = 0;
addEventListener('keydown', (e) => {
  if (e.repeat) return; const k = e.key;
  if (k === ' ') { e.preventDefault(); spaceDown = performance.now(); }
  if (k === '1' || k === '2' || k === '3') setPencil(presetOrder('ABC'[+k - 1]));
  if (k === 'Enter') { if (app.view === 'plan') app.plan.pushIn(); else ink(); }
  if (k === 'Escape') { if (app.view === 'plan') app.plan.pushIn(); else if (app.cam.tz > 1) zoomTo(1, 960, 540); else setPencil(null); app.lens = null; app.dirty = true; }
  if (k === 'Backspace' || k === 'z') undo();
  if (k === '[' || k === ']') { const st = app.pencil && app.pencil.kind === 'route' ? app.pencil.stay : 2; setPencil(routeOrder(clamp(st + (k === ']' ? 1 : -1), 1, 4))); }
  if (k === 'q' || k === 'e') { app.angle += (k === 'e' ? 1 : -1) * 0.07; app.dirty = true; }
  if (k === 'Tab' || k === 'p') { e.preventDefault(); app.view === 'plan' ? app.plan.pushIn() : pullBack(); }
  if (k === 'w') focusSystem('money');
  if (k === 'g') { focusSystem('compute'); } if (k === 'm') focusSystem('models'); if (k === 'f') focusSystem('fleet'); if (k === 'c') focusSystem('contracts'); if (k === 'r') focusSystem('rivals'); if (k === 'd') focusSystem('data'); if (k === 'h') focusSystem('home');
});
addEventListener('keyup', (e) => { if (e.key === ' ') { if (app.hold >= 1) passMonth(); spaceDown = 0; app.hold = 0; } });

// ---------- camera & navigation ----------
export function zoomTo(z, x, y) { app.cam.tz = z; app.cam.tx = z === 1 ? 960 : clamp(x, 960 / z, SEC.W - 960 / z); app.cam.ty = z === 1 ? 540 : clamp(y, 540 / z, SEC.H - 540 / z); }
export function pullBack() { if (!app.plan) return; app.view = 'plan'; app.plan.show(app); labels.hideAll(); $('#stage').classList.add('plan'); }
export function pushIn() { if (!app.plan) return; app.view = 'section'; app.plan.hide(); $('#stage').classList.remove('plan'); app.dirty = true; }
export function focusSystem(sys, instant = false) {
  app.lens = null;
  if (sys === 'home') { pushIn(); app.angle = DEFAULT_ANGLE; zoomTo(1, 960, 540); }
  else if (sys === 'compute') { pushIn(); app.angle = DEFAULT_ANGLE; app.dirty = true; rebuild(); const h = app.scene.objs.hall; app.lens = 'compute'; zoomTo(2.3, (h.x0 + h.offerX + 200) / 2 + 40, h.top + 60); }
  else if (sys === 'models') { pushIn(); app.angle = DEFAULT_ANGLE; app.lens = 'models'; zoomTo(1.7, 760, 420); }
  else if (sys === 'data') { pushIn(); app.angle = angleThrough('vesper'); app.lens = 'data'; app.dirty = true; rebuild(); const r = app.scene.objs.regions.find(r => r.id === 'vesper'); zoomTo(2.2, r ? r.x : 500, 400); }
  else if (sys === 'money') { pushIn(); app.angle = DEFAULT_ANGLE; app.lens = 'money'; zoomTo(1, 960, 540); }
  else if (sys === 'fleet' || sys === 'contracts' || sys === 'rivals') { pullBack(); app.plan.setLens(sys); }
  if (instant) { app.cam.z = app.cam.tz; app.cam.x = app.cam.tx; app.cam.y = app.cam.ty; }
  app.dirty = true;
}

// ---------- the loop ----------
let last = performance.now(), t0 = performance.now();
function frame(now) {
  const dt = now - last; last = now; app.frameTimes.push(dt); if (app.frameTimes.length > 240) app.frameTimes.shift();
  const t = (now - t0) / 1000;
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
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#e9edf0'; g.fillRect(0, 0, cv.width, cv.height);
    const kk = view.k * view.dpr * c.z;
    g.setTransform(kk, 0, 0, kk, (view.ox + (SEC.W / 2 - c.x * c.z) * view.k) * view.dpr, (view.oy + (SEC.H / 2 - c.y * c.z) * view.k) * view.dpr);
    sc.hover = app.hover; sc.tl = app.tl;
    drawLive(g, sc, t);
  } else if (app.plan) app.plan.frame(t, dt);
  requestAnimationFrame(frame);
}

// ---------- boot ----------
async function boot() {
  await document.fonts.ready;
  refreshCache();
  app.plan = new Plan($('#plan'), $('#planLabels'), app, { pushIn, setAngle: (a) => { app.angle = a; app.dirty = true; } });
  app.plan.resize(view);
  rebuild();
  const shot = params.get('shot');
  if (shot) await setupShot(shot, { app, setPencil, presetOrder, routeOrder, ink, passMonth, focusSystem, zoomTo, pullBack, pushIn, refreshCache, rebuild: () => { app.dirty = true; }, rebuildNow: rebuild, finishMonth: () => { if (app.tl) endMonth(); } });
  requestAnimationFrame(frame);
  document.body.classList.add('ready');
}
boot();
