// A scene = one sim state seen along one beam, plus the player's pencil and ink.
// buildScene() derives everything; drawLive() draws what moves; labelSpecs() says what
// may be written, and how important it is.
import { P } from './palette.js';
import { rgba, clamp, lerp, smooth, hash2, mulberry, fmtM, pct, easeOut } from './util.js';
import { SEC, Yd, buildSection } from './section.js';
import { HOME, REGION, GRABS, beam, beamPoint, project, elevAt } from './world.js';
import { drawStatic, drawShimmer, drawCurrents, drawBiology, drawAcoustics, drawSoundings, makeCanvas } from './render.js';
import { drawVessel, drawAUV, drawGlider, drawTurbine, drawLantern, drawBay, drawFigure, drawMast, drawBuoy, drawVent } from './art.js';
import { drawMoonArc, drawMoon, moonPos, drawRunway, ARC } from './sky.js';
import * as A from './adapter.js';

export const RATED_DEPTH = 1300; // m. PRESENTATION-ONLY: the AUVs' rated depth line (the sim models "depth stress" as a risk only)
export const KPT = 8;            // px per accuracy point on a bid line. PRESENTATION-ONLY
export const CORE_SCALE = 30;    // grab samples per core drawn in the store. PRESENTATION-ONLY

const covMap = (s) => Object.fromEntries(s.regions.map(r => [r.id, r.coverage]));

export function buildScene(app, opts = {}) {
  const state = opts.state || app.game.state;
  const start = opts.start || app.start;
  if (!opts.tlBuild) ARC.now = state.turn; // the arc's lens centres on the present
  const b = beam(app.angle);
  const pencil = opts.noPencil ? null : app.pencil;
  const pPB = pencil ? pencil.pb : null;
  // knowledge is pencilled as it would stand on the bid's own date (read from the sim, not typed)
  const vwc = A.contract(state, 'vesper-wind'); const dl = vwc && vwc.status === 'bidding' ? vwc.deadline : state.turn + 3;
  const horizonK = pPB ? Math.max(1, pPB.at(dl) > 0 ? pPB.at(dl) : 2) : 0;
  const pencilFinal = pPB ? pPB.finals[horizonK] : null;
  const sec = buildSection(state, b, { pencilCov: pencilFinal ? covMap(pencilFinal) : null, fromCov: opts.fromCov || null });
  const sc = { app, state, start, b, sec, pencil, pencilFinal, lens: app.lens, hover: app.hover, notext: app.notext, tl: null, dusk: 0, opts };
  sc.ink = opts.inkPB || app.cache.ink;
  sc.options = app.cache.options;
  sc.bg = makeCanvas(SEC.W, SEC.H); const g = sc.bg.getContext('2d');
  drawStatic(g, sc);
  layoutObjects(sc);
  return sc;
}

// ---------- where every object sits in this section ----------
function layoutObjects(sc) {
  const { sec, state, start } = sc; const WL = SEC.WL; const N = sec.ss.length;
  const objs = sc.objs = {}; const hits = sc.hits = [];
  const at = (wx, wy) => { const pr = project(sc.b, wx, wy); return { x: sec.X(pr.s), d: pr.d, s: pr.s, vis: Math.abs(pr.d) < 30 && pr.s > -10 && pr.s < sec.sB }; };
  const span = (id) => sec.spans.find(s => s.id === id);
  // coast and lantern
  let jc = 0; for (let j = 0; j < N; j++) { if (sec.ss[j] > 6) break; if (sec.land[j] > 0) jc = j; }
  objs.lantern = { x: sec.xs[jc] - 10, y: WL - sec.land[jc] * SEC.landK - 2 };
  objs.coastX = sec.xs[jc];
  hits.push({ id: 'lantern', x: objs.lantern.x - 16, y: objs.lantern.y - 66, w: 32, h: 70 });
  // ---- Lantern Hall: the company's own space, cut into the stone under home ----
  // level 1: the compute gallery (one bay per 16 units); level 2: the core store (every
  // seabed grab we have taken); one level per tier: the hall digs deeper as the company grows.
  // a pencilled split relights the lamps it would move (graphite-ringed in drawBay via objs.hall.pencilSplit)
  const pa = sc.pencil && sc.pencil.kind === 'allocate' ? sc.pencil.actions[0] : null;
  const H = A.hallLayout(pa ? { ...state, gpu: { ...state.gpu, training: pa.training, inference: pa.inference } } : state); const bays = []; const tier = state.company.tier;
  const X0 = 136; const leaseOpen = !state.gpu.blocks.length && !!A.contract(state, 'vesper-wind') && A.contract(state, 'vesper-wind').status === 'bidding' && !state.decided;
  // the gallery keeps to the stone under home: as the company grows its bays are packed tighter, never pushed under the Banks
  const nSlots = Math.ceil(H.owned / 16) + Math.ceil(H.leased / 16) + state.gpu.blocks.reduce((a, b) => a + Math.ceil(b.units / 16), 0) + (leaseOpen ? 2 : 0);
  let bayW = 58; while (bayW > 34 && X0 + nSlots * (bayW * 1.2) + 10 + bayW * 1.6 + 26 > 700) bayW -= 2;
  const bayH = 84, gap = Math.round(bayW * 0.2); let x = X0;
  const lamps = []; for (let i = 0; i < H.training; i++) lamps.push('train'); for (let i = 0; i < H.inference; i++) lamps.push('serve'); while (lamps.length < H.total) lamps.push('idle');
  let li = 0; const take = (n) => { const out = lamps.slice(li, li + n); li += n; return out; };
  for (let i = 0; i < Math.ceil(H.owned / 16); i++) { bays.push({ x, kind: 'owned', lamps: take(16) }); x += bayW + gap; }
  for (let i = 0; i < Math.ceil(H.leased / 16); i++) { bays.push({ x, kind: 'leased', lamps: take(16) }); x += bayW + gap; }
  for (const bl of state.gpu.blocks) for (let i = 0; i < Math.ceil(bl.units / 16); i++) { bays.push({ x, kind: 'block', lamps: take(16) }); x += bayW + gap; }
  const offerX = x;
  const galleryEnd = Math.max(offerX + (leaseOpen ? 2 * (bayW + gap) : 0) + 10 + bayW * 1.6 + 26, X0 + 480);
  let hallTop = 0; for (let xx = 96; xx < galleryEnd + 10; xx += 6) hallTop = Math.max(hallTop, sc.seabedAt(xx));
  hallTop = Math.min(hallTop + 38, SEC.H - 300);
  const clusterX = offerX + (leaseOpen ? 2 * (bayW + gap) : 0) + 10;
  const galleryX1 = Math.max(clusterX + bayW * 1.6 + 26, X0 + 480);
  objs.hall = { bays, bayW, bayH, gap, top: hallTop, offerX, H, x0: X0 - 14, x1: galleryX1, tier };
  if (leaseOpen) { objs.offer = { x: offerX, y: hallTop, w: bayW * 2 + gap, h: bayH }; hits.push({ id: 'offer', x: offerX - 6, y: hallTop - 6, w: bayW * 2 + gap + 12, h: bayH + 12 }); }
  const short = !state.gpu.cluster && state.company.cash < state.gpu.clusterPrice;
  objs.cluster = { x: clusterX, y: hallTop + 8, w: bayW * 1.6, h: bayH - 8, onOrder: state.gpu.cluster, short };
  hits.push({ id: 'cluster', x: clusterX - 4, y: hallTop, w: bayW * 1.6 + 8, h: bayH + 4 });
  hits.push({ id: 'hall', x: X0 - 14, y: hallTop - 8, w: offerX - X0 + 14, h: bayH + 16 });
  // the store: cores on shelves, one per CORE_SCALE grab samples the company holds
  const grabs = state.regions.reduce((a, r) => a + Math.round(r.coverage.seabed * (GRABS[r.id] ? GRABS[r.id].length : 0)), 0);
  const lvH = 66, lvGap = 22;
  objs.levels = [];
  for (let L = 2; L <= tier + 1; L++) {
    const y0 = hallTop + bayH + lvGap + (L - 2) * (lvH + lvGap); if (y0 + lvH > SEC.H - 16) break;
    const open = L <= tier;
    objs.levels.push({ L, y0, h: lvH, x0: X0 - 14, x1: L === 2 ? galleryX1 : X0 + 360 + (L - 3) * 40, open, kind: L === 2 ? 'store' : 'gallery' });
  }
  objs.store = { cores: Math.round(grabs / CORE_SCALE), grabs };
  const deepest = objs.levels.length ? objs.levels[objs.levels.length - 1] : null;
  objs.shaft = { x: objs.coastX - 22, y0: objs.lantern.y - 4, y1: (deepest ? deepest.y0 + deepest.h : hallTop + bayH) };
  const front = objs.levels.find(l => !l.open);
  if (front) hits.push({ id: 'dig', x: front.x0, y: front.y0, w: front.x1 - front.x0, h: front.h });
  // fleet (positions at the start of the turn; orders are drawn as routes)
  objs.fleet = [];
  for (const v of state.fleet) {
    const v0 = start.fleet.find(x => x.id === v.id) || v;
    if (v.kind === 'auv' && v.status === 'aboard') continue;
    if (v.kind === 'swarm') { const sp = span(v.region); if (sp) objs.fleet.push({ v, kind: 'swarm', x0: sec.X(sp.s0) + 30, x1: Math.min(sec.X(sp.s1) - 120, 380) }); continue; }
    const p = A.vesselPos(start, v0); if (!p) continue;
    const q = at(p.x, p.y); if (!q.vis) continue;
    let x = q.x; if (p.docked) x = objs.coastX + (v.id === 'kittiwake' ? 78 : 150);
    const pNow = A.vesselPos(state, v); const qn = pNow ? at(pNow.x, pNow.y) : q;
    let xTo = pNow && pNow.docked ? objs.coastX + 78 : qn.x;
    const o = { v, v0, x, xTo, d: q.d, kind: v.kind };
    if (v.kind === 'auv') { // the AUV works the trench wall below its rated depth
      const sp = span(v.region); if (sp) { let bx = x, bd = 1e9; const ry = Yd(RATED_DEPTH) + 34; for (let xx = sec.X(sp.s0); xx <= sec.X(sp.s1); xx += 3) { const yy = sc.seabedAt(xx); if (yy > ry && Math.abs(yy - ry) < bd && yy < SEC.H - 30) { bd = Math.abs(yy - ry); bx = xx; } } x = bx + 22; o.x = x; o.xTo = x; }
      o.y = Math.min(SEC.H - 40, Yd(RATED_DEPTH) + 28); }
    objs.fleet.push(o);
    if (v.kind === 'vessel') hits.push({ id: v.id, x: x - 66, y: WL - 58, w: 132, h: 70 });
    if (v.id === 'petrel') hits.push({ id: 'petrel-bow', x: x + 40, y: WL - 30, w: 34, h: 40 });
    if (v.kind === 'auv') hits.push({ id: v.id, x: x - 20, y: o.y - 14, w: 40, h: 28 });
  }
  // where a route to the Banks would put Petrel on this cut (null when the Banks are off the cut)
  { const st = A.stationFor('petrel', 'vesper'); const q = at(st.x, st.y); objs.petrelDest = q.vis && span('vesper') ? q.x : null; }
  // rivals
  objs.rivals = [];
  const ab = A.rival(state, 'abyssal'); const vw = A.contract(state, 'vesper-wind');
  if (vw.status === 'bidding' || vw.status === 'lost') { const p = A.stationFor('abyssal', 'vesper'); const q = at(p.x, p.y); if (q.vis) objs.rivals.push({ id: 'abyssal', x: q.x, kind: 'abyssal', face: -1, scale: 0.75 }); }
  if (ab.movedOnHalde) { const p = A.stationFor('abyssal', 'halde'); const q = at(p.x, p.y); if (q.vis) objs.rivals.push({ id: 'abyssal-halde', x: q.x, kind: 'abyssal', face: -1, scale: 0.62 }); }
  { const p = A.stationFor('tidewright', 'halde'); const q = at(p.x, p.y); if (q.vis) { objs.rivals.push({ id: 'tidewright', x: q.x, kind: 'workboat', face: -1 }); hits.push({ id: 'tidewright', x: q.x - 44, y: WL - 40, w: 88, h: 50 }); } }
  { const sp = span('corran'); if (sp) objs.rivals.push({ id: 'meridian', x: sec.X(lerp(sp.s0, sp.s1, 0.82)), kind: 'meridian', face: -1, scale: 0.7, far: true }); }
  for (const r of objs.rivals) if (r.id.startsWith('abyssal')) hits.push({ id: r.id, x: r.x - 72, y: WL - 62, w: 144, h: 72 });
  // contracts as the client's infrastructure
  objs.turbines = [];
  { const sp = span('vesper');
    if (sp) for (let i = 0; i < 4; i++) { const xx = sec.X(lerp(sp.s0, sp.s1, 0.08 + i * 0.2)); objs.turbines.push({ x: xx, h: 150 - i * 5 }); }
    if (objs.turbines.length) hits.push({ id: 'turbines', x: objs.turbines[0].x - 30, y: WL - 180, w: objs.turbines[3].x - objs.turbines[0].x + 60, h: 150 });
    if (sp) { objs.banks = { x0: sec.X(sp.s0), x1: sec.X(sp.s1) }; objs.mast = { x: sec.X(sp.s0) - 16 }; } }
  { const sp = span('halde'); if (sp) { objs.cargo = { x: sec.X(lerp(sp.s0, sp.s1, 0.8)) }; objs.haldeBuoy = { x: sec.X(lerp(sp.s0, sp.s1, 0.62)) }; } }
  { const sp = span('corran'); if (sp) { objs.cable = { x0: sec.X(sp.s0) - 30, x1: sec.X(sp.s1) + 10 }; objs.corranBuoy = { x: sec.X(sp.s0) + 62 }; hits.push({ id: 'cable', x: objs.cable.x0, y: sc.seabedAt((objs.cable.x0 + objs.cable.x1) / 2) - 200, w: objs.cable.x1 - objs.cable.x0, h: 220 }); } }
  objs.pilot = { x: objs.coastX + 268 };
  // the frontier: water the company may not yet work (from the sim's region record)
  { const sp = span('ember'); const em = A.region(state, 'ember');
    if (sp && em) { const x0 = sec.X(sp.s0) - 34; const vents = [];
      for (let xx = x0 + 60; xx < Math.min(SEC.W - 20, sec.X(sp.s1)); xx += 4) { const y = sc.seabedAt(xx); if (y < sc.seabedAt(xx - 14) && y < sc.seabedAt(xx + 14) && y < SEC.H - 20) vents.push({ x: xx, y }); }
      objs.ember = { x0, x1: SEC.W + 40, locked: !em.unlocked, vents: vents.slice(0, 3) };
      hits.push({ id: 'ember', x: x0, y: WL - 20, w: SEC.W - x0, h: 300 }); } }
  // the moon
  const mp = moonPos(state.turn); objs.moon = { x: mp.x, y: mp.y };
  hits.push({ id: 'moon', x: mp.x - 32, y: mp.y - 32, w: 64, h: 64 });
  // region name anchors
  objs.regions = sec.spans.map(sp => ({ id: sp.id, x: sec.X((sp.s0 + sp.s1) / 2), x0: sec.X(sp.s0), x1: sec.X(sp.s1) }));
}

// ---------- live drawing ----------
export function drawLive(g, sc, t) {
  const { objs } = sc; const tl = sc.tl;
  if (tl && tl.fromBg) { g.globalAlpha = 1; g.drawImage(tl.fromBg, 0, 0); g.globalAlpha = smooth(0.55, 0.95, tl.p); g.drawImage(sc.bg, 0, 0); g.globalAlpha = 1; }
  else g.drawImage(sc.bg, 0, 0);
  drawShimmer(g, sc, t, tl ? { from: tl.fromSec, k: smooth(0.18, 0.92, tl.p) } : null);
  drawAcoustics(g, sc, t); drawBiology(g, sc, t); drawCurrents(g, sc, t);
  drawWorkLight(g, sc);
  drawSoundings(g, sc, null, true, tl);
  drawGrabDrops(g, sc, tl);
  drawRatedDepth(g, sc);
  drawFrontier(g, sc, t);
  drawHall(g, sc, t);
  drawContracts(g, sc, t);
  drawBids(g, sc, t);
  drawRivals(g, sc, t);
  drawFleet(g, sc, t);
  drawPencil(g, sc, t);
  drawLantern(g, objs.lantern.x, objs.lantern.y, 1 + 0.08 * Math.sin(t * 1.4), t);
  drawSurface(g, sc, t);
  drawTime(g, sc, t);
  if (sc.app && sc.app.lens === 'money' && !sc.tl) drawMoney(g, sc, t);
  drawHover(g, sc, t);
}

// the month's one focal event: a pool of light in the water where our hull works, while the moon passes
function drawWorkLight(g, sc) {
  const tl = sc.tl; if (!tl || !tl.runs) return; const ids = Object.keys(tl.runs); if (!ids.length) return;
  const o = sc.objs.fleet.find(f => f.v.id === ids[0]); if (!o) return; const x = hullX(o, tl); const a = smooth(0.3, 0.5, tl.p) * (1 - smooth(0.88, 1, tl.p)); if (a <= 0) return;
  const WL = SEC.WL; const sy = sc.seabedAt(x); g.save(); g.globalAlpha = a;
  g.save(); g.beginPath(); g.moveTo(0, WL + 3); for (let xx = 0; xx <= SEC.W; xx += 6) g.lineTo(xx, Math.max(WL + 3, sc.seabedAt(xx))); g.lineTo(SEC.W, WL + 3); g.closePath(); g.fillStyle = rgba('#20304a', 0.12); g.fill(); g.restore();
  const gr = g.createRadialGradient(x, WL + 40, 10, x, (WL + sy) / 2, 240); gr.addColorStop(0, rgba('#fffbe9', 0.8)); gr.addColorStop(0.6, rgba('#fffbe9', 0.3)); gr.addColorStop(1, rgba('#fffbe9', 0));
  g.beginPath(); g.moveTo(x - 260, WL + 2); for (let xx = x - 260; xx <= x + 260; xx += 4) g.lineTo(xx, sc.seabedAt(xx) - 1); g.lineTo(x + 260, WL + 2); g.closePath(); g.clip();
  g.fillStyle = gr; g.beginPath(); g.moveTo(x - 30, WL + 2); g.lineTo(x + 30, WL + 2); g.lineTo(x + 200, sy + 60); g.lineTo(x - 200, sy + 60); g.closePath(); g.fill(); g.restore();
}
// how far the lantern's light reaches: to the frontier while it is locked, past it once open
function reachX(sc) { const e = sc.objs.ember; if (!e) return SEC.W; const k = openK(sc); return lerp(e.x0, SEC.W + 40, k); }
function openK(sc) { const e = sc.objs.ember; if (!e) return 1; if (e.locked) return 0; const tl = sc.tl; if (tl && tl.s0) { const was = A.region(tl.s0, 'ember'); if (was && !was.unlocked) return smooth(0.62, 0.95, tl.p); } return 1; }

function drawSurface(g, sc, t) {
  const WL = SEC.WL; const cx = sc.objs.coastX; g.save();
  const gr = g.createLinearGradient(0, WL - 3, 0, WL + 10); gr.addColorStop(0, rgba('#ffffff', 0)); gr.addColorStop(0.35, rgba('#ffffff', 0.7)); gr.addColorStop(1, rgba('#ffffff', 0));
  g.fillStyle = gr; g.fillRect(cx, WL - 3, SEC.W, 13);
  // the lantern's light on the water, as far as the company may work
  const rx = reachX(sc); const lg = g.createLinearGradient(cx, 0, rx, 0); lg.addColorStop(0, rgba(P.lampWarm, 0.55)); lg.addColorStop(0.5, rgba(P.lampWarm, 0.22)); lg.addColorStop(1, rgba(P.lampWarm, 0.0));
  g.fillStyle = lg; g.fillRect(cx, WL - 1.5, rx - cx, 4);
  g.strokeStyle = rgba('#ffffff', 0.55); g.lineWidth = 1;
  g.beginPath(); for (let x = cx; x < SEC.W; x += 3) { const y = WL + 1.2 * Math.sin(x * 0.045 + t * 1.6) + 0.8 * Math.sin(x * 0.11 - t * 2.1); x === cx ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
  g.restore();
}

// ---------- the frontier: locked water has its own material, and it opens on screen ----------
function drawFrontier(g, sc, t) {
  const e = sc.objs.ember; if (!e) return; const WL = SEC.WL; const k = openK(sc);
  // vents on the ridge: seen only once the water is open
  if (k > 0) for (const v of e.vents) drawVent(g, v.x, v.y, t, k, 150 + (v.x % 60));
  if (k >= 1) return;
  const a = 1 - k;
  g.save();
  // the veil: matte, warm, closed water. It hides the shimmer and the seabed's guess.
  g.beginPath(); g.moveTo(e.x0, WL + 2); for (let x = e.x0; x <= SEC.W + 20; x += 6) g.lineTo(x, WL + 2); for (let x = SEC.W + 20; x >= e.x0; x -= 6) g.lineTo(x, sc.seabedAt(Math.min(x, SEC.W - 1)) - 1); g.closePath();
  g.save(); g.clip();
  const vg = g.createLinearGradient(0, WL, 0, SEC.H); vg.addColorStop(0, rgba('#ece4d8', 0.9 * a)); vg.addColorStop(1, rgba('#d9cfc6', 0.9 * a));
  g.fillStyle = vg; g.fillRect(e.x0, WL, SEC.W - e.x0 + 40, SEC.H);
  g.strokeStyle = rgba('#b8a99a', 0.45 * a); g.lineWidth = 1;
  for (let x = e.x0 - 900; x < SEC.W + 40; x += 9) { g.beginPath(); g.moveTo(x, WL); g.lineTo(x + 820, SEC.H); g.stroke(); }
  g.restore();
  // the curtain net at the frontier and the boom of floats on the surface
  g.strokeStyle = rgba(P.ember, 0.75 * a); g.lineWidth = 1.2; g.setLineDash([3, 4]);
  g.beginPath(); g.moveTo(e.x0, WL + 4); g.lineTo(e.x0, sc.seabedAt(e.x0) - 2); g.stroke(); g.setLineDash([]);
  const open = k; // the boom is hauled aside as the water opens
  g.strokeStyle = rgba(P.ink2, 0.7 * a); g.lineWidth = 1; g.beginPath(); g.moveTo(e.x0 - 4, WL - 2); g.lineTo(e.x0 + 4 + 120 * (1 - open), WL - 2); g.stroke();
  for (let i = 0; i < 7; i++) { const x = e.x0 + i * 20 * (1 - open * 0.8); const b = Math.sin(t * 1.4 + i) * 1; g.fillStyle = rgba(i % 2 ? '#fbfaf6' : P.ember, a); g.beginPath(); g.ellipse(x, WL - 3 + b, 6, 3.6, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = rgba(P.ink2, 0.6 * a); g.stroke(); }
  g.restore();
}


// grab samplers fall from the hull that takes them, one by one as it runs its line
function drawGrabDrops(g, sc, tl) {
  if (!tl) return; const { sec } = sc; const WL = SEC.WL;
  g.save(); g.lineCap = 'round';
  const hullOf = (gr) => { const o = sc.objs.fleet.find(f => f.kind === 'vessel' && f.v.region === gr.region && f.v.status === 'surveying'); return o ? hullX(o, tl) + 20 * (o.xTo < o.x ? -1 : 1) : gr.x; };
  for (const gr of sec.grabs) {
    if (!gr.fresh || gr.delay == null) continue; const k = clamp((tl.p - gr.delay) / 0.09); if (k <= 0) continue;
    const hx = hullOf(gr); const sy = sc.seabedAt(gr.x); const y = lerp(WL + 4, sy - 4, easeOut(k)); const bx = lerp(hx, gr.x, smooth(0, 1, k));
    if (k < 1) { g.strokeStyle = rgba(P.ink, 0.8); g.lineWidth = 1.3; g.beginPath(); g.moveTo(hx, WL - 14); g.lineTo(bx, y - 6); g.stroke();
      g.fillStyle = P.oursDeep; g.beginPath(); g.moveTo(bx - 7, y - 8); g.lineTo(bx + 7, y - 8); g.lineTo(bx + 5, y + 2); g.quadraticCurveTo(bx, y + 8, bx - 5, y + 2); g.closePath(); g.fill(); }
    const fl = clamp(1 - (tl.p - gr.delay - 0.09) / 0.2); if (k >= 1 && fl > 0) { g.fillStyle = rgba('#fff4dc', 0.95 * fl); g.beginPath(); g.ellipse(gr.x, sy + 2, 10 + 30 * (1 - fl), 6 + 10 * (1 - fl), 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = rgba(P.ink, 0.7 * fl); g.lineWidth = 1.2; g.beginPath(); g.moveTo(hx, WL - 14); g.lineTo(gr.x, sy - 6); g.stroke(); }
  }
  g.restore();
}

function drawRatedDepth(g, sc) {
  const sp = sc.sec.spans.find(s => s.id === 'corran'); if (!sp) return;
  const y = Yd(RATED_DEPTH); const x0 = sc.sec.X(sp.s0) + 20, x1 = sc.sec.X(sp.s1) + 60;
  g.save(); g.setLineDash([7, 5]); g.strokeStyle = rgba(P.ours, 0.6); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.restore();
  sc.objs.rated = { x0, x1, y };
}

// ---------- Lantern Hall ----------
function gallery(g, x0, x1, y0, h, warm = 1, open = true) {
  const r = 18; g.save();
  g.beginPath(); g.moveTo(x0, y0 + h); g.lineTo(x0, y0 + r); g.quadraticCurveTo(x0, y0, x0 + r, y0); g.lineTo(x1 - r, y0); g.quadraticCurveTo(x1, y0, x1, y0 + r); g.lineTo(x1, y0 + h); g.closePath();
  if (open) { const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, rgba('#f3e2c4', 0.92 * warm)); gr.addColorStop(1, rgba('#dcc8a8', 0.95 * warm)); g.fillStyle = gr; g.fill(); g.strokeStyle = rgba(P.stone3, 0.8); g.lineWidth = 1.3; g.stroke(); }
  else { g.fillStyle = rgba(P.cap, 0.12); g.fill(); g.setLineDash([3, 4]); g.strokeStyle = rgba('#f4efe4', 0.8); g.lineWidth = 1.2; g.stroke(); g.setLineDash([]); }
  g.restore();
}
function drawHall(g, sc, t) {
  const { objs, state } = sc; const h = objs.hall; const WL = SEC.WL; const tl = sc.tl;
  const pencilB = sc.pencil && sc.pencil.kind === 'lease';
  const x0 = h.x0, x1 = h.x1, top = h.top - 10, H1 = h.bayH + 14;
  // the lift shaft from the lantern down through the headland to every level
  const sh = objs.shaft; g.save();
  g.fillStyle = rgba('#efdcbc', 0.9); g.fillRect(sh.x - 5, sh.y0 + 40, 10, sh.y1 - sh.y0 - 40);
  g.strokeStyle = rgba(P.stone3, 0.7); g.lineWidth = 1; g.strokeRect(sh.x - 5, sh.y0 + 40, 10, sh.y1 - sh.y0 - 40);
  const cage = sh.y0 + 50 + (sh.y1 - sh.y0 - 70) * (0.5 + 0.5 * Math.sin(t * 0.35)); g.fillStyle = P.oursDeep; g.fillRect(sh.x - 4, cage, 8, 10);
  g.restore();
  // level 1: the compute gallery
  gallery(g, sh.x - 5, x1, top, H1, 1);
  for (const b of h.bays) drawBay(g, b.x, h.top, h.bayW, h.bayH, b.lamps, b.kind, { t, hover: sc.hover === 'hall' });
  if (objs.offer) {
    if (pencilB) { const lamps = Array(16).fill('train'); drawBay(g, objs.offer.x, h.top, h.bayW, h.bayH, lamps, 'block', { t, pencil: true }); drawBay(g, objs.offer.x + h.bayW + h.gap, h.top, h.bayW, h.bayH, lamps, 'block', { t, pencil: true }); }
    else { drawBay(g, objs.offer.x, h.top, h.bayW, h.bayH, [], 'offer', { hover: sc.hover === 'offer' }); drawBay(g, objs.offer.x + h.bayW + h.gap, h.top, h.bayW, h.bayH, [], 'offer', { hover: sc.hover === 'offer' }); }
  }
  // the cluster site: a dig, scaffolding while it is installed, or refused when we cannot pay
  const c = objs.cluster; g.save();
  if (c.onOrder || (sc.pencil && sc.pencil.kind === 'cluster')) { drawBay(g, c.x, h.top, h.bayW * 1.6, h.bayH, [], 'cluster', { hover: true }); }
  else {
    const hv = sc.hover === 'cluster'; const no = c.short;
    const outline = () => { g.beginPath(); const n = 22; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); const rx = c.w / 2, ry = c.h * 0.86; const w = 1 + 0.07 * Math.sin(i * 2.7) + 0.05 * Math.sin(i * 5.3); const px = c.x + c.w / 2 + Math.cos(a) * rx * w, py = c.y + c.h - Math.sin(a) * ry * w; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); };
    if (no) { // refused: the dig is barred and the stake is down
      outline(); g.save(); g.clip(); g.strokeStyle = rgba(P.warn, 0.55); g.lineWidth = 1.4; for (let xx = c.x - c.h; xx < c.x + c.w; xx += 7) { g.beginPath(); g.moveTo(xx, c.y + c.h); g.lineTo(xx + c.h, c.y); g.stroke(); } g.restore();
      outline(); g.strokeStyle = rgba(P.warn, hv ? 1 : 0.85); g.lineWidth = hv ? 2.2 : 1.6; g.setLineDash([4, 3]); g.stroke(); g.setLineDash([]);
      g.strokeStyle = rgba(P.ink2, 0.8); g.lineWidth = 1.3; g.beginPath(); g.moveTo(c.x + c.w * 0.62, c.y + c.h - 1); g.lineTo(c.x + c.w * 0.98, c.y + c.h - 6); g.stroke();
      g.fillStyle = P.warn; g.beginPath(); g.moveTo(c.x + c.w * 0.98, c.y + c.h - 6); g.lineTo(c.x + c.w * 0.98 + 7, c.y + c.h - 1); g.lineTo(c.x + c.w * 0.98 + 1, c.y + c.h + 2); g.fill();
    } else {
      g.strokeStyle = rgba(hv ? P.ours : '#f4efe4', hv ? 0.95 : 0.8); g.lineWidth = hv ? 1.8 : 1.3; g.setLineDash([3, 3]); outline(); g.stroke(); g.setLineDash([]);
      g.strokeStyle = rgba(P.ink2, 0.7); g.lineWidth = 1.2; g.beginPath(); g.moveTo(c.x + c.w * 0.78, c.y + c.h); g.lineTo(c.x + c.w * 0.78, c.y + c.h * 0.42); g.stroke();
      g.fillStyle = P.ours; g.beginPath(); g.moveTo(c.x + c.w * 0.78, c.y + c.h * 0.42); g.lineTo(c.x + c.w * 0.78 + 9, c.y + c.h * 0.47); g.lineTo(c.x + c.w * 0.78, c.y + c.h * 0.52); g.fill();
    }
  }
  g.restore();
  // people in the gallery
  for (let i = 0; i < 3; i++) { const span = x1 - x0 - 60; const px = x0 + 30 + ((t * (7 + i * 3) + i * 170) % span); drawFigure(g, px, top + H1 - 1, t * 4 + i, '#4b4652'); }
  // lower levels: the core store, then one gallery per tier; the next one pegged out in chalk
  for (const L of objs.levels) {
    let open = L.open; let warm = 1;
    if (open && tl && tl.s0 && tl.s0.company.tier < L.L) { warm = smooth(0.7, 1, tl.p); if (warm <= 0.02) open = false; }
    gallery(g, L.x0, L.x1, L.y0, L.h, warm, open);
    g.fillStyle = rgba('#efdcbc', 0.9); g.fillRect(sh.x - 5, L.y0 + L.h - 26, L.x0 - sh.x + 6, 24);
    if (!open) { // survey stakes along the pegged face
      for (let k = 0; k < 3; k++) { const px = L.x0 + 40 + k * (L.x1 - L.x0 - 80) / 2; g.strokeStyle = rgba(P.ink2, 0.75); g.lineWidth = 1.2; g.beginPath(); g.moveTo(px, L.y0 + L.h - 2); g.lineTo(px, L.y0 + L.h * 0.45); g.stroke(); g.fillStyle = P.ours; g.beginPath(); g.moveTo(px, L.y0 + L.h * 0.45); g.lineTo(px + 8, L.y0 + L.h * 0.5); g.lineTo(px, L.y0 + L.h * 0.55); g.fill(); }
      continue;
    }
    g.save(); g.globalAlpha = warm;
    if (L.kind === 'store') drawStore(g, sc, L, t);
    else { // a new gallery: freshly cut alcoves with work lamps, ready for what comes next
      for (let k = 0; k < 4; k++) drawBay(g, L.x0 + 30 + k * 70, L.y0 + 8, 54, L.h - 10, [], 'future', {});
      for (let k = 0; k < 5; k++) { const px = L.x0 + 20 + k * 66; const gl = g.createRadialGradient(px, L.y0 + 16, 0, px, L.y0 + 16, 16); gl.addColorStop(0, rgba(P.lampWarm, 0.9)); gl.addColorStop(1, rgba(P.lampWarm, 0)); g.fillStyle = gl; g.beginPath(); g.arc(px, L.y0 + 16, 16, 0, Math.PI * 2); g.fill(); }
      drawFigure(g, L.x0 + 120 + 30 * Math.sin(t * 0.4), L.y0 + L.h - 1, t * 3, '#4b4652');
    }
    g.restore();
  }
  // heat from the bays rises through the shelf water as a faint warm shimmer
  const load = (h.H.training + h.H.inference) / Math.max(1, h.H.total);
  g.save();
  for (let i = 0; i < h.bays.length + (pencilB ? 2 : 0); i += 2) {
    const bx = (i < h.bays.length ? h.bays[i].x : h.offerX + (i - h.bays.length) * (h.bayW + h.gap)) + h.bayW / 2; const sb = sc.seabedAt(bx);
    for (let k = 0; k < 2; k++) { g.beginPath(); const ph = t * 0.8 + i * 1.3 + k; for (let y = sb - 2; y > WL + 30; y -= 5) { const f = (sb - y) / Math.max(1, sb - WL); const x = bx + Math.sin(y * 0.045 + ph) * (3 + f * 10); y === sb - 2 ? g.moveTo(x, y) : g.lineTo(x, y); } g.strokeStyle = rgba('#fff0d8', (0.26 - k * 0.08) * (0.5 + 0.5 * load)); g.lineWidth = 2 - k * 0.6; g.stroke(); }
  }
  g.restore();
}
const SED_COL = { sand: '#e8d9b2', gravel: '#d9d2c2', mud: '#c9c4bb', rock: '#bdb8b2', basalt: '#a9a1a3' };
function drawStore(g, sc, L, t) {
  const n = sc.objs.store.cores; const rowH = 22, cw = 5, gap = 3; const rows = 3;
  const x0 = L.x0 + 22, x1 = L.x1 - 16; const perRow = Math.floor((x1 - x0) / (cw + gap));
  const order = ['sand', 'gravel', 'mud', 'rock', 'basalt'];
  for (let r = 0; r < rows; r++) { const y = L.y0 + 16 + r * rowH; g.fillStyle = rgba(P.stone3, 0.75); g.fillRect(x0 - 4, y + 16, x1 - x0 + 8, 1.6); }
  for (let i = 0; i < Math.min(n, perRow * rows); i++) {
    const r = i % rows, c = Math.floor(i / rows); const x = x0 + c * (cw + gap), y = L.y0 + 16 + r * rowH;
    const sed = order[Math.floor(hash2(i, 3) * 5)];
    g.fillStyle = SED_COL[sed]; g.beginPath(); g.roundRect(x, y, cw, 15, 2); g.fill(); g.strokeStyle = rgba(P.stone3, 0.9); g.lineWidth = 0.7; g.stroke();
    g.fillStyle = rgba(P.stone3, 0.5); g.fillRect(x, y + 5 + (i % 3) * 2, cw, 1);
  }
  drawFigure(g, x0 + ((t * 5) % Math.max(40, x1 - x0)), L.y0 + L.h - 1, t * 4, '#4b4652');
}

// ---------- contracts as the client's infrastructure ----------
function vesperShare(sc) { // the share of the payout a partner takes, from the order or the signed deal
  const p = (sc.state.partnerships || []).find(x => x.rival === 'tidewright'); if (p) return p.payoutShare || 0;
  const pa = sc.pencil && sc.pencil.kind === 'trade' ? sc.pencil.actions.find(a => a.type === 'partner') : null; return pa ? pa.payoutShare || 0 : 0;
}
function drawContracts(g, sc, t) {
  const { objs, state } = sc; const WL = SEC.WL; const tl = sc.tl;
  const vw = A.contract(state, 'vesper-wind');
  let tstate = vw.status === 'won' ? 'ours' : vw.status === 'lost' ? 'theirs' : 'ghost';
  const prev = sc.pencil ? sc.pencil.race : sc.inkRace;
  if (vw.status === 'bidding' && prev && prev.vesper && prev.vesper.outcome === 'good') tstate = 'likely';
  // the pencil that loses the bid shows whose farm it becomes
  else if (vw.status === 'bidding' && sc.pencil && prev && prev.vesper && prev.vesper.outcome === 'bad') tstate = 'likelyTheirs';
  // rising: the month that decides the bid builds the farm
  let rise = 1; if (tl && tl.s0 && A.contract(tl.s0, 'vesper-wind').status === 'bidding' && vw.status !== 'bidding') rise = smooth(0.5, 0.86, tl.p);
  const nShare = Math.round(vesperShare(sc) * objs.turbines.length);
  const built = tstate === 'ours' || tstate === 'theirs';
  if (objs.turbines.length && built) { // the rest of the farm, rows behind the cut
    const x0 = objs.turbines[0].x - 70, x1 = objs.turbines[3].x + 150; const col = tstate === 'theirs' ? 'theirs' : 'ours';
    for (const [sc2, al, n, off] of [[0.42, 0.45, 9, 21], [0.62, 0.62, 7, 0]]) for (let i = 0; i < n; i++) { const xx = lerp(x0, x1, (i + 0.5) / n) + off; const k = clamp((rise - 0.1 - i * 0.03) / 0.6);
      if (k <= 0) continue; g.save(); g.globalAlpha = al; drawTurbine(g, xx, WL, WL + 6, 150 * sc2 * k, t * 0.9 + i * 1.3, col === 'ours' ? 'solid' : 'theirs', t); g.restore(); }
  }
  objs.turbines.forEach((tb, i) => {
    let st = tstate; const tw = i >= objs.turbines.length - nShare;
    if (tw && (st === 'ours' || st === 'likely')) st = st === 'ours' ? 'tidewright' : 'likelyTide';
    const sb = sc.seabedAt(tb.x);
    if (built && rise < 1) { const k = clamp((rise - i * 0.06) / 0.76); g.save(); g.globalAlpha = 1 - k; drawTurbine(g, tb.x, WL, sb, tb.h, i, 'ghost', t); g.restore(); if (k > 0) drawTurbine(g, tb.x, WL, sb, tb.h * (0.45 + 0.55 * k), t * 0.9 * k + i, st, t); return; }
    const spin = st === 'ghost' ? 0 : t * (st.startsWith('likely') ? 0.5 : 0.9);
    drawTurbine(g, tb.x, WL, sb, tb.h, spin + i, st === 'likelyTide' || st === 'likelyTheirs' ? 'likely' : st, t);
    if (st === 'likelyTheirs') { g.save(); g.strokeStyle = P.abyssal; g.lineWidth = 2.4; g.setLineDash([3, 2]); g.strokeRect(tb.x - 4, WL - 10, 8, 8); g.setLineDash([4, 3]); g.lineWidth = 1.4; g.beginPath(); g.moveTo(tb.x - 2.6, WL - 2); g.lineTo(tb.x - 1.4, WL - tb.h + 4); g.moveTo(tb.x + 2.6, WL - 2); g.lineTo(tb.x + 1.4, WL - tb.h + 4); g.stroke(); g.restore(); }
    if (st === 'likely' || st === 'likelyTide') { g.save(); g.strokeStyle = st === 'likelyTide' ? P.tidewright : P.ours; g.lineWidth = 2.4; g.setLineDash(sc.pencil ? [3, 2] : []); g.strokeRect(tb.x - 4, WL - 10, 8, 8); if (st === 'likelyTide') { g.setLineDash([4, 3]); g.lineWidth = 1.6; g.beginPath(); g.moveTo(tb.x - 2.6, WL - 2); g.lineTo(tb.x - 1.4, WL - tb.h + 4); g.moveTo(tb.x + 2.6, WL - 2); g.lineTo(tb.x + 1.4, WL - tb.h + 4); g.stroke(); } g.restore(); }
  });
  // the follow-on maintenance contract: our crew boat works the farm
  const mt = A.contract(state, 'vesper-maint');
  if (mt && mt.status === 'active' && objs.turbines.length) { const k = rise; if (k > 0.3) { g.save(); g.globalAlpha = smooth(0.3, 0.7, k); drawVessel(g, objs.turbines[1].x + 30, WL + Math.sin(t * 1.5) * 0.8, 'ctv', { face: -1, scale: 1.1 }); g.restore(); } }
  // Halde shipping: the client's ship on the lane, far out on the strait
  const hs = A.contract(state, 'halde-shipping');
  if (objs.cargo) { g.save(); const active = hs.status === 'active'; const cx = objs.cargo.x + Math.sin(t * 0.05) * 6; drawVessel(g, cx, WL - 4, 'cargo', { ghost: !active, alpha: active ? 0.55 : 0.28, scale: 0.42, face: 1 }); if (active) { g.globalAlpha = 0.8; g.strokeStyle = P.ours; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx + 28, WL - 18); g.lineTo(cx + 28, WL - 28); g.lineTo(cx + 35, WL - 25); g.lineTo(cx + 28, WL - 22); g.stroke(); } g.restore(); }
  const pp = A.contract(state, 'tidewatch-port');
  if (pp) { g.save(); drawVessel(g, objs.pilot.x, WL - 1, 'pilot', { ghost: true, alpha: 0.95, scale: 1 }); g.strokeStyle = P.ours; g.lineWidth = 1.2; g.beginPath(); g.moveTo(objs.pilot.x + 2, WL - 15); g.lineTo(objs.pilot.x + 2, WL - 25); g.lineTo(objs.pilot.x + 9, WL - 22); g.lineTo(objs.pilot.x + 2, WL - 19); g.stroke(); g.restore(); }
  // Corran cable: a ghost cable laid along the best estimate of a seabed nobody has charted
  const cc = A.contract(state, 'corran-cable');
  if (objs.cable) {
    const won = cc.status === 'won', bidding = cc.bidders.includes('player');
    g.save(); g.lineWidth = won ? 2.4 : 1.6; g.strokeStyle = won ? '#ffffff' : rgba('#ffffff', bidding ? 0.95 : 0.7); if (!won) g.setLineDash([6, 5]);
    g.beginPath(); for (let x = objs.cable.x0; x <= objs.cable.x1; x += 4) { const y = Math.min(SEC.H - 6, sc.seabedAt(x) - 3); x === objs.cable.x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
    g.setLineDash([]); g.restore();
  }
}

// ---------- the race: bid lines hung where each matter is decided ----------
// Each open matter is a float in its own water. Every contender lowers a line toward the
// client's mark (a white bar at what the client needs); the deeper line knows more.
// Progress is descent: the line that reaches below the mark clears it.
function markYOf(d) { return SEC.WL + (d.scale === 'cov' ? 130 : 96); }
function lineY(sc, d, v, dx) { if (v == null) return null; const my = d.markY; let y = d.scale === 'cov' ? SEC.WL + (my - SEC.WL) * v / d.need : my + (v - d.need) * 100 * KPT; return clamp(y, SEC.WL + 10, sc.seabedAt(d.x + dx) - 9); }
function deviceData(sc) {
  const { objs, state } = sc; const R = sc.races; if (!R || !R.ink) return [];
  const pen = R.pencil, ink = R.ink; const cur = pen || ink; const out = [];
  const last = (a) => a && a.length ? a[a.length - 1].v : null;
  const vw = A.contract(state, 'vesper-wind');
  if (vw.status === 'bidding' && objs.mast && cur.vesper) {
    const v = cur.vesper, vi = ink.vesper; const end = (r) => r.oursAtDeadline ? r.oursAtDeadline[0] : last(r.ours);
    const band = v.lowOurs.length && Math.abs(last(v.lowOurs) - last(v.highOurs)) > 0.004;
    const d = { id: 'vesper', x: objs.mast.x, kind: 'mast', need: v.bar, scale: 'acc', date: v.deadline, name: 'Vesper bid', winner: v.outcome === 'good' ? 'ours' : v.outcome === 'bad' && v.theirsMid != null && v.theirsMid >= v.bar ? 'abyssal' : null, pencil: !!pen,
      lines: [
        { who: 'ours', dx: -32, now: v.ours[0].v, at: end(v), lo: band ? last(v.lowOurs) : null, hi: band ? last(v.highOurs) : null, inkAt: pen ? end(vi) : null, name: 'Bedrock' },
        { who: 'tide', dx: -70, now: v.tide.length ? v.tide[0].v : null, at: v.oursAtDeadline ? v.oursAtDeadline[1] : last(v.tide), name: 'Tidewatch' },
        { who: 'abyssal', dx: 30, now: v.abyssal.length ? v.abyssal[0].v : null, at: v.theirsMid, lo: v.theirsLow, hi: v.theirsHigh, name: 'Abyssal' } ] };
    d.markY = markYOf(d); out.push(d);
  }
  const hs = A.contract(state, 'halde-shipping'); const h = cur.halde;
  if (h && hs.status === 'active' && h.renews >= state.turn && h.renews <= state.turn + 8 && objs.haldeBuoy) {
    const lines = [{ who: 'ours', dx: -22, now: h.ours[0].v, at: last(h.ours), name: 'Tidewatch', inkAt: pen && ink.halde ? last(ink.halde.ours) : null }];
    if (h.abyssalThere && h.offer != null) lines.push({ who: 'abyssal', dx: 22, now: null, at: h.offer, name: 'Abyssal' });
    const d = { id: 'halde', x: objs.haldeBuoy.x, kind: 'buoy', col: '#fbfaf6', need: h.bar, scale: 'acc', date: h.renews, name: 'Halde renewal', winner: h.outcome === 'good' ? 'ours' : h.outcome === 'bad' && h.offer != null ? 'abyssal' : null, lost: h.outcome === 'bad', pencil: !!pen, lines };
    d.markY = markYOf(d); out.push(d);
  }
  const cc = A.contract(state, 'corran-cable'); const c = cur.corran;
  if (c && ['open', 'bidding'].includes(cc.status) && objs.corranBuoy && c.deadline <= state.turn + 8) {
    const d = { id: 'corran', x: objs.corranBuoy.x, kind: 'buoy', col: '#fbfaf6', need: c.bar, scale: 'cov', date: c.deadline, name: 'Corran cable', bidding: c.bidding, winner: c.bidding && last(c.ours) >= c.bar ? 'ours' : null, pencil: !!pen,
      lines: [{ who: c.bidding ? 'ours' : 'idle', dx: -22, now: c.ours[0].v, at: last(c.ours), name: c.bidding ? 'our soundings' : 'not bidding' }, { who: 'meridian', dx: 22, now: c.meridian[0]?.v, at: last(c.meridian), name: 'Meridian' }] };
    d.markY = markYOf(d); out.push(d);
  }
  for (const gr of (cur.generic || [])) { const r = objs.regions.find(x => x.id === gr.region); if (!r) continue;
    const d = { id: 'g-' + gr.id, x: r.x + 40, kind: 'buoy', col: '#fbfaf6', need: 0, scale: 'acc', date: gr.date, name: gr.name, winner: last(gr.ours) >= 0 ? 'ours' : null, lines: [{ who: 'ours', dx: -12, now: gr.ours[0].v, at: last(gr.ours), name: 'margin' }] };
    d.markY = markYOf(d); out.push(d); }
  return out;
}
// the month that decides a matter runs its lines to the figures the sim reports, then the winner's flag
function resolvedDevice(f, tl, sc) {
  const e = (tl.events || []).find(ev => ev.kind === 'contract' && ((f.id === 'vesper' && ev.contract === 'vesper-wind') || (f.id === 'halde' && ev.contract === 'halde-shipping') || (f.id === 'corran' && ev.contract === 'corran-cable')));
  const d = { ...f, lines: f.lines.map(l => ({ ...l, lo: null, hi: null, inkAt: null })), resolving: true, pencil: false };
  if (e && f.id === 'vesper') { d.lines[0].at = e.ours ? e.ours[0] : d.lines[0].at; d.lines[1].at = e.ours ? e.ours[1] : d.lines[1].at; d.lines[2].at = e.theirs ?? d.lines[2].at; d.winner = e.severity === 'good' ? 'ours' : 'abyssal'; }
  if (e && f.id === 'halde') { d.lines[0].at = A.modelAccuracy(sc.state, 'tidewatch', 'halde'); const m = /their (\d+)% offer/.exec(e.text); if (m && d.lines[1]) d.lines[1].at = +m[1] / 100; d.winner = e.severity === 'good' ? 'ours' : 'abyssal'; }
  if (e && f.id === 'corran') { d.winner = e.severity === 'good' ? 'ours' : 'meridian'; }
  if (!e) d.winner = null;
  return d;
}
function drawBids(g, sc, t) {
  const tl = sc.tl; let devs = deviceData(sc);
  if (tl && tl.fromScene) {
    const from = deviceData(tl.fromScene); const k = smooth(0.12, 0.5, tl.p);
    devs = devs.map(d => { const f = from.find(x => x.id === d.id); if (!f) return d; return { ...d, lines: d.lines.map((l, i) => { const fl = f.lines[i] || l; const mix = (a, b) => a == null ? b : b == null ? a : lerp(a, b, k); return { ...l, at: mix(fl.at, l.at), now: mix(fl.now, l.now) }; }) }; });
    for (const f of from) if (!devs.find(d => d.id === f.id)) { const r = resolvedDevice(f, tl, sc); r.k = k; r.fade = 1 - smooth(0.66, 0.86, tl.p); r.flash = smooth(0.42, 0.52, tl.p) * (1 - smooth(0.6, 0.8, tl.p)); r.lines.forEach((l, i) => { const fl = f.lines[i]; if (fl && fl.at != null && l.at != null) l.at = lerp(fl.at, l.at, k); }); devs.push(r); }
  }
  for (const d of devs) drawDevice(g, sc, d, t);
  sc.objs.devices = devs;
}
function drawDevice(g, sc, d, t) {
  const WL = SEC.WL; const x = d.x; const alpha = d.fade ?? 1; if (alpha <= 0.01) return;
  g.save(); g.globalAlpha = alpha;
  let topY; if (d.kind === 'mast') topY = drawMast(g, x, WL, sc.seabedAt(x), { t, arm: 26 }).armY; else topY = drawBuoy(g, x, WL, d.col, t).topY;
  if (d.kind !== 'mast') { const arm = Math.max(...d.lines.map(l => Math.abs(l.dx))) + 2; g.strokeStyle = rgba(P.ink, 0.7); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - arm, topY + 2); g.lineTo(x + arm, topY + 2); g.stroke(); topY += 2; }
  // the client's mark
  const xs = d.lines.map(l => x + l.dx); const mx0 = Math.min(...xs) - 20, mx1 = Math.max(...xs) + 20; const my = d.markY;
  const mg = g.createLinearGradient(0, my - 10, 0, my + 10); mg.addColorStop(0, rgba('#ffffff', 0)); mg.addColorStop(0.5, rgba('#ffffff', 0.45)); mg.addColorStop(1, rgba('#ffffff', 0));
  g.fillStyle = mg; g.fillRect(mx0, my - 10, mx1 - mx0, 20);
  g.fillStyle = rgba(P.ink, 0.55); g.fillRect(mx0, my - 3.6, mx1 - mx0, 7.2);
  g.fillStyle = '#ffffff'; g.fillRect(mx0, my - 2.6, mx1 - mx0, 5.2);
  g.strokeStyle = rgba(P.ink, 0.85); g.lineWidth = 1.6; g.lineCap = 'butt'; g.beginPath(); g.moveTo(mx0, my - 8); g.lineTo(mx0, my + 8); g.moveTo(mx1, my - 8); g.lineTo(mx1, my + 8); g.stroke();
  d.mark = { x0: mx0, x1: mx1, y: my };
  const COL = { ours: P.ours, tide: P.oursDeep, abyssal: P.abyssal, meridian: P.meridian, idle: P.ink2 };
  for (const l of d.lines) {
    if (l.at == null) continue;
    const lx = x + l.dx; const col = COL[l.who]; const yAt = lineY(sc, d, l.at, l.dx); const yNow = l.now != null ? Math.min(yAt, lineY(sc, d, l.now, l.dx)) : WL;
    const thin = l.who === 'tide' || l.who === 'idle';
    g.lineCap = 'round';
    g.strokeStyle = rgba(P.ink, 0.6); g.lineWidth = 1; g.beginPath(); g.moveTo(lx, topY); g.lineTo(lx, WL); g.stroke();
    g.strokeStyle = col; g.lineWidth = thin ? 1.4 : 2.4; if (l.who === 'idle') g.setLineDash([3, 4]);
    g.beginPath(); g.moveTo(lx, WL); g.lineTo(lx, yNow); g.stroke(); g.setLineDash([]);
    // what the coming moons add (pencil: graphite dashes; ink: the line itself)
    if (yAt > yNow + 1) { g.strokeStyle = d.pencil && l.who === 'ours' ? P.ink2 : col; g.lineWidth = thin ? 1.2 : 1.8; g.setLineDash(d.pencil && l.who === 'ours' ? [4, 3] : thin ? [4, 3] : []); g.beginPath(); g.moveTo(lx, yNow); g.lineTo(lx, yAt); g.stroke(); g.setLineDash([]); }
    if (l.now != null && !thin) { g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(lx - 5, yNow); g.lineTo(lx + 5, yNow); g.stroke(); }
    // B: the uncertain reach as a sleeve on the line
    if (l.lo != null && l.hi != null) { const y0 = lineY(sc, d, l.lo, l.dx), y1 = lineY(sc, d, l.hi, l.dx); g.fillStyle = rgba(col, 0.28); g.beginPath(); g.roundRect(lx - 6, Math.min(y0, y1) - 2, 12, Math.abs(y1 - y0) + 4, 6); g.fill(); g.strokeStyle = rgba(col, 0.7); g.lineWidth = 1; g.stroke(); }
    if (l.inkAt != null && Math.abs(lineY(sc, d, l.inkAt, l.dx) - yAt) > 3) { const yi = lineY(sc, d, l.inkAt, l.dx); g.strokeStyle = rgba(P.ink2, 0.8); g.lineWidth = 1.4; g.beginPath(); g.arc(lx, yi, 5, 0, Math.PI * 2); g.stroke(); }
    const clears = d.scale === 'cov' ? l.at >= d.need : l.at >= d.need; const win = d.winner === l.who || (d.winner === 'ours' && l.who === 'tide' && clears);
    drawLead(g, lx, yAt, l.who, { clears, win, flash: d.flash || 0, pencil: d.pencil && l.who === 'ours' });
    l.y = yAt; l.x = lx;
  }
  g.restore();
}
// the leads: ours a teardrop, Abyssal a diamond, Meridian a square; the winner wears a ring
function drawLead(g, x, y, who, o) {
  g.save();
  if (o.win) { const r = 17 + 6 * (o.flash || 0); const gl = g.createRadialGradient(x, y, 4, x, y, r + 10); gl.addColorStop(0, rgba('#ffffff', 0.85)); gl.addColorStop(1, rgba('#ffffff', 0)); g.fillStyle = gl; g.beginPath(); g.arc(x, y, r + 10, 0, Math.PI * 2); g.fill();
    g.strokeStyle = who === 'abyssal' ? P.abyssal : who === 'meridian' ? P.meridian : P.ours; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); }
  const fill = { ours: P.ours, tide: '#ffffff', abyssal: P.abyssal, meridian: P.meridian, idle: '#ffffff' }[who];
  g.lineWidth = 1.6; g.strokeStyle = who === 'ours' || who === 'tide' ? P.oursDeep : '#ffffff';
  if (who === 'ours') { g.beginPath(); g.moveTo(x, y - 12); g.quadraticCurveTo(x + 10, y + 1, x, y + 10); g.quadraticCurveTo(x - 10, y + 1, x, y - 12); g.closePath(); g.fillStyle = o.pencil ? rgba(P.ours, 0.85) : fill; g.fill(); g.strokeStyle = '#ffffff'; g.stroke(); }
  else if (who === 'abyssal') { g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x + 9, y); g.lineTo(x, y + 11); g.lineTo(x - 9, y); g.closePath(); g.fillStyle = fill; g.fill(); g.stroke(); }
  else if (who === 'meridian') { g.beginPath(); g.rect(x - 7.5, y - 7.5, 15, 15); g.fillStyle = fill; g.fill(); g.stroke(); }
  else { g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); g.strokeStyle = P.oursDeep; g.lineWidth = 2; g.stroke(); }
  if (!o.clears && (who === 'ours' || who === 'tide')) { g.strokeStyle = P.warn; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - 6, y + 14); g.lineTo(x + 6, y + 26); g.moveTo(x + 6, y + 14); g.lineTo(x - 6, y + 26); g.stroke(); }
  g.restore();
}

function drawRivals(g, sc, t) {
  const WL = SEC.WL;
  for (const r of sc.objs.rivals) {
    const bob = Math.sin(t * 1.1 + r.x) * 0.8;
    if (r.far) { drawVessel(g, r.x, WL - 1 + bob, r.kind, { face: r.face, scale: r.scale || 1, alpha: 0.6 }); continue; }
    drawVessel(g, r.x, WL + bob, r.kind, { face: r.face, scale: r.scale || 1, roll: Math.sin(t * 0.8 + r.x) * 0.012 });
  }
}

// where a hull is during the month: sailing first, then running its survey line over the
// sites it samples (each grab falls when the hull passes it)
function hullX(o, tl) {
  if (!tl) return o.x;
  const run = tl.runs && tl.runs[o.v.id];
  const k = easeOut(clamp(tl.p / 0.42)); let x = lerp(o.x, o.xTo, k);
  if (run && run.length && tl.p > 0.42) { let px = 0.42, xx = o.xTo; for (const r of run) { if (tl.p <= r.p) return lerp(xx, r.x, smooth(px, r.p, tl.p)); px = r.p; xx = r.x; } return xx; }
  return x;
}
function drawFleet(g, sc, t) {
  const { objs, state } = sc; const WL = SEC.WL; const tl = sc.tl;
  for (const o of objs.fleet) {
    const v = o.v;
    if (o.kind === 'swarm') {
      g.save();
      for (let i = 0; i < 12; i++) {
        const span = o.x1 - o.x0; if (span < 40) break; const px = o.x0 + ((i / 12) * span + t * 4) % span;
        const saw = Math.abs(((px * 0.05 + i) % 2) - 1); const y = WL + 18 + saw * 42;
        g.strokeStyle = rgba(P.ours, 0.28); g.lineWidth = 0.8; g.setLineDash([1.5, 3]);
        g.beginPath(); for (let k = 0; k < 40; k++) { const xx = px - k * 2; const ss = Math.abs(((xx * 0.05 + i) % 2) - 1); const yy = WL + 18 + ss * 42; k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); g.setLineDash([]);
        drawGlider(g, px, y, (Math.abs(((px * 0.05 + 0.02 + i) % 2) - 1) > saw ? 0.5 : -0.5), 1);
      }
      g.restore(); continue;
    }
    if (o.kind === 'auv') {
      const lost = v.status === 'lost';
      g.save(); if (lost) g.globalAlpha = 0.35;
      drawAUV(g, o.x + Math.sin(t * 0.7) * 3, o.y + Math.sin(t * 1.3) * 2, 1.25, { tilt: 0.05 });
      if (!lost && v.status === 'at-risk') { g.setLineDash([2, 7]); g.strokeStyle = rgba(P.ours, 0.5); g.lineWidth = 1; g.beginPath(); g.moveTo(o.x, o.y - 8); g.lineTo(o.x + 60, WL + 6); g.stroke(); g.setLineDash([]); }
      if (sc.pencil && sc.pencil.kind === 'recall' && sc.pencil.vessel === v.id) { g.setLineDash([4, 4]); g.strokeStyle = P.ink2; g.lineWidth = 1.4; g.beginPath(); g.moveTo(o.x, o.y - 10); g.quadraticCurveTo(o.x - 60, (o.y + WL) / 2, o.x - 140, WL + 10); g.stroke(); g.setLineDash([]); }
      g.restore(); continue;
    }
    let x = hullX(o, tl); let face = 1;
    if (tl && Math.abs(x - o.x) > 1) { face = o.xTo < o.x ? -1 : 1; if (tl.p < 0.42) drawWake(g, x, face, WL); }
    else if (o.xTo !== o.x && (A.decidedNow(state) || (state.actionsThisTurn || []).length)) face = o.xTo < o.x ? -1 : 1;
    if (!tl && o.v.id === 'petrel' && A.decidedNow(state) !== 'A' && !(state.actionsThisTurn || []).some(a => a.vessel === 'petrel')) face = 1;
    const bob = Math.sin(t * 1.3 + o.x * 0.1) * 0.9;
    const isPetrel = v.id === 'petrel';
    const auvs = isPetrel ? state.fleet.filter(f => f.carrier === 'petrel' && f.status === 'aboard').length : 0;
    const surveying = v.status === 'surveying' && (!tl || tl.p > 0.4);
    // the current-profiling cast hangs from the A-frame to just above the seabed (vessel space is relative to the waterline)
    const castY = isPetrel && surveying && v.task && v.task.domain === 'currents' && !(sc.pencil && sc.pencil.kind === 'route') ? Math.min(sc.seabedAt(x - 56 * face) - 8, WL + 420) : null;
    drawVessel(g, x, WL + bob, 'survey', { face, roll: Math.sin(t * 0.9 + o.x) * 0.015, auvs, cast: castY != null ? castY - WL : null });
    if (v.status === 'maintenance') drawGantry(g, x, WL);
    if (castY != null) drawProfileTicks(g, x - 56 * face, WL + 6, castY);
    o.drawX = x;
  }
}
function drawWake(g, x, face, WL) { g.save(); g.strokeStyle = rgba('#ffffff', 0.8); g.lineWidth = 1.2; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x - face * 60, WL - 1 + k); g.lineTo(x - face * (120 + k * 40), WL + k * 1.5); g.stroke(); } g.restore(); }
function drawGantry(g, x, WL) { // a quay crane leaning over the hull: the ship is in refit
  g.save(); g.strokeStyle = rgba(P.ink2, 0.8); g.lineWidth = 1.3; g.lineJoin = 'round';
  const bx = x - 78, top = WL - 92;
  g.beginPath(); g.moveTo(bx - 7, WL); g.lineTo(bx - 3, top); g.lineTo(bx + 3, top); g.lineTo(bx + 7, WL); g.stroke();
  for (let y = WL - 10; y > top + 6; y -= 12) { g.beginPath(); g.moveTo(bx - 6 + (WL - y) * 0.04, y); g.lineTo(bx + 6 - (WL - y) * 0.04, y - 12); g.stroke(); }
  g.beginPath(); g.moveTo(bx - 16, top + 4); g.lineTo(x + 30, top - 6); g.stroke();
  g.beginPath(); g.moveTo(bx, top - 12); g.lineTo(x + 30, top - 6); g.moveTo(bx, top - 12); g.lineTo(bx - 16, top + 4); g.stroke();
  g.fillStyle = rgba(P.ink2, 0.8); g.fillRect(bx - 20, top + 2, 6, 6);
  g.setLineDash([2, 3]); g.beginPath(); g.moveTo(x + 14, top - 3); g.lineTo(x + 14, WL - 40); g.stroke(); g.setLineDash([]);
  g.beginPath(); g.moveTo(x + 10, WL - 40); g.lineTo(x + 18, WL - 40); g.lineTo(x + 14, WL - 34); g.closePath(); g.stroke();
  g.restore();
}
// current profiling: a cast line with ticks whose length is the measured current at depth
function drawProfileTicks(g, x, y0, y1) {
  g.save(); g.strokeStyle = rgba('#ffffff', 0.85); g.lineWidth = 1;
  for (let y = y0 + 8; y < y1 - 4; y += 9) { const f = (y - y0) / (y1 - y0); const len = 3 + 12 * Math.sin(f * Math.PI) * (1 - f * 0.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y); g.stroke(); }
  g.restore();
}


// ---------- the player's pencil (graphite) and ink (orange) ----------
function inkedRouteStay(state, app) {
  const o = app && (app.orders || []).find(o => o.kind === 'route'); if (o && o.stay) return o.stay;
  const a = (state.actionsThisTurn || []).find(a => a.type === 'assign' && a.vessel === 'petrel' && a.region === 'vesper'); if (a) return a.turns;
  if (A.decidedNow(state) === 'A' && app) return app.game.decision.options[0].actions[0].turns; return null;
}
export { inkedRouteStay };
function drawPencil(g, sc, t) {
  const { objs, state } = sc; const WL = SEC.WL; const pen = sc.pencil; const tl = sc.tl;
  const petrel = objs.fleet.find(o => o.v.id === 'petrel');
  // a pencilled route is graphite; an inked one is orange
  const penRoute = pen && pen.kind === 'route';
  const routeTo = penRoute ? objs.petrelDest : (petrel && petrel.xTo !== petrel.x && !tl ? petrel.xTo : null);
  if (petrel && routeTo != null) {
    const inked = !penRoute; const col = inked ? P.ours : P.ink2;
    g.save(); g.strokeStyle = col; g.lineWidth = inked ? 2.4 : 1.8; g.setLineDash(inked ? [] : [5, 5]);
    const y = WL - 6; const dir = Math.sign(routeTo - petrel.x);
    g.beginPath(); g.moveTo(petrel.x + 50 * dir, y); g.lineTo(routeTo - 70 * dir, y); g.stroke(); g.setLineDash([]);
    const ax = routeTo - 70 * dir; g.beginPath(); g.moveTo(ax, y); g.lineTo(ax - dir * 10, y - 6); g.moveTo(ax, y); g.lineTo(ax - dir * 10, y + 6); g.stroke();
    drawVessel(g, routeTo, WL, 'survey', { pencil: true, pencilColor: col, face: dir, alpha: 0.95 });
    g.restore();
  }
  // pencilled grabs: samplers hang over the sites the order would sample
  if (pen && !tl) { const pg = sc.sec.grabs.filter(gr => gr.pencil).slice(0, 7);
    g.save(); g.strokeStyle = rgba(P.ink2, 0.8); g.lineWidth = 1; g.setLineDash([3, 3]);
    for (const gr of pg) { const sy = sc.seabedAt(gr.x); g.beginPath(); g.moveTo(gr.x, WL + 2); g.lineTo(gr.x, sy - 10); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(gr.x - 5, sy - 12); g.lineTo(gr.x + 5, sy - 12); g.lineTo(gr.x + 3.6, sy - 5); g.quadraticCurveTo(gr.x, sy - 1, gr.x - 3.6, sy - 5); g.closePath(); g.stroke(); g.setLineDash([3, 3]); }
    g.restore(); }
  // rival reaction drawn as a ghost move (from the preview's own events)
  const pb = pen ? pen.pb : ((A.decidedNow(state) || (state.actionsThisTurn || []).length) ? sc.ink : null);
  if (pb && !tl) {
    const probe = pb.events.some(e => e.kind === 'rival' && /Halde/.test(e.text) && /Abyssal/.test(e.text));
    if (probe && !A.rival(state, 'abyssal').movedOnHalde) { const p = A.stationFor('abyssal', 'halde'); const q = project(sc.b, p.x, p.y); if (Math.abs(q.d) < 30) { const x = sc.sec.X(q.s); drawVessel(g, x, WL, 'abyssal', { pencil: true, pencilColor: P.abyssal, face: -1, scale: 0.62 }); objs.abyssalGhost = { x };
      const from = objs.rivals.find(r => r.id === 'abyssal'); if (from) { g.save(); g.strokeStyle = rgba(P.abyssal, 0.8); g.lineWidth = 1.6; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(from.x + 20, WL - 40); g.quadraticCurveTo((from.x + x) / 2, WL - 120, x - 10, WL - 34); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(x - 10, WL - 34); g.lineTo(x - 20, WL - 42); g.moveTo(x - 10, WL - 34); g.lineTo(x - 22, WL - 32); g.stroke(); g.restore(); } } }
    const tide = pb.events.some(e => e.kind === 'rival' && /Tidewright/.test(e.text));
    if (tide) { const tw = objs.rivals.find(r => r.id === 'tidewright'); if (tw) { drawVessel(g, tw.x - 120, WL, 'workboat', { pencil: true, pencilColor: P.tidewright, face: -1, scale: 1.15 }); objs.tideGhost = { x: tw.x - 120 }; } }
  }
  // B: more compute guesses harder: a fan of inference reaching from the new bays to the Banks seabed
  const lf = leaseFan(sc);
  if (lf && !tl) { g.save(); g.setLineDash([2, 4]); g.strokeStyle = pen ? rgba(P.ink2, 0.75) : rgba(P.ours, 0.6); g.lineWidth = 1.1;
    for (const c of lf) { g.beginPath(); g.moveTo(c[0][0], c[0][1]); g.quadraticCurveTo(c[1][0], c[1][1], c[2][0], c[2][1]); g.stroke(); }
    g.restore(); }
  // C: their Banks samples come to us (green, landing on the Banks seabed); our Halde currents go to them (orange)
  const tg = tradeArcs(sc);
  if (tg && !tl) { const { green: G, orange: O, vx, vy } = tg; g.save(); g.lineWidth = 2;
    g.setLineDash([6, 4]); g.strokeStyle = rgba(P.tidewright, 0.95);
    g.beginPath(); g.moveTo(G[0][0], G[0][1]); g.bezierCurveTo(G[1][0], G[1][1], G[2][0], G[2][1], G[3][0], G[3][1]); g.lineTo(vx, vy); g.stroke(); g.setLineDash([]);
    g.fillStyle = P.tidewright; g.beginPath(); g.moveTo(vx - 6, vy - 9); g.lineTo(vx + 6, vy - 9); g.lineTo(vx + 4.5, vy); g.quadraticCurveTo(vx, vy + 5, vx - 4.5, vy); g.closePath(); g.fill();
    g.strokeStyle = rgba(P.ours, 0.9); g.setLineDash([6, 4]);
    g.beginPath(); g.moveTo(O[0][0], O[0][1]); g.quadraticCurveTo(O[1][0], O[1][1], O[2][0], O[2][1]); g.stroke();
    g.setLineDash([]); g.restore(); objs.trade = tg; }
}
// B: the leased bays reach the Banks seabed with inference (quadratic curves from the new bays)
function leaseFan(sc) {
  const { objs, state } = sc; const pen = sc.pencil;
  if (!((pen && pen.kind === 'lease') || state.gpu.blocks.length > 0)) return null;
  const sp = sc.sec.spans.find(s => s.id === 'vesper'); const h = objs.hall; if (!sp) return null;
  const fx = (objs.offer ? objs.offer.x : h.offerX - h.bayW) + h.bayW; const out = [];
  for (let i = 0; i < 9; i++) { const tx = sc.sec.X(lerp(sp.s0, sp.s1, 0.66 + i * 0.032)); const ty = sc.seabedAt(tx) + 4; out.push([[fx, h.top + 4], [(fx + tx) / 2 + 60, ty + 70], [tx, ty]]); }
  return out;
}
// C: their Banks samples come to us (green, landing on the Banks seabed); our Halde currents go to them (orange)
function tradeArcs(sc) {
  const { objs, state } = sc; const pen = sc.pencil; const WL = SEC.WL;
  const on = (pen && pen.kind === 'trade') || (state.partnerships || []).some(p => p.rival === 'tidewright' && p.since === state.turn); if (!on) return null;
  const tw = objs.rivals.find(r => r.id === 'tidewright'); const sp = sc.sec.spans.find(s => s.id === 'vesper'); if (!tw || !sp) return null;
  const petrel = objs.fleet.find(o => o.v.id === 'petrel');
  const vx = sc.sec.X(lerp(sp.s0, sp.s1, 0.62)); const vy = sc.seabedAt(vx) - 4; const hx = petrel ? petrel.x - 40 : tw.x - 200;
  return { vx, vy, hx, tx: tw.x, green: [[tw.x - 20, WL - 26], [tw.x - 120, WL - 230], [vx + 120, WL - 200], [vx + 10, WL - 30]], orange: [[hx, WL + 60], [(hx + tw.x) / 2, WL - 120], [tw.x + 14, WL - 26]] };
}
function sampleCurve(c, n = 24) { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; if (c.length === 4) out.push([u * u * u * c[0][0] + 3 * u * u * t * c[1][0] + 3 * u * t * t * c[2][0] + t * t * t * c[3][0], u * u * u * c[0][1] + 3 * u * u * t * c[1][1] + 3 * u * t * t * c[2][1] + t * t * t * c[3][1]]);
  else out.push([u * u * c[0][0] + 2 * u * t * c[1][0] + t * t * c[2][0], u * u * c[0][1] + 2 * u * t * c[1][1] + t * t * c[2][1]]); } return out;
}

// ---------- time: the moon arc and the runway rope; deadlines hang from their moons ----------
function drawTime(g, sc, t) {
  const { state } = sc; const tl = sc.tl; const turn = state.turn;
  const moonAt = tl ? lerp(tl.fromTurn, turn, easeOut(tl.p)) : turn;
  ARC.now = moonAt;
  drawMoonArc(g, turn, { moonAt, t });
  const R = sc.races; const cur = R ? (R.pencil || R.ink) : null;
  if (cur && cur.runway && cur.runway.length) {
    const rw = cur.runway; let dry = rw[0].dry;
    if (tl && tl.fromScene && tl.fromScene.races) { const f = (tl.fromScene.races.pencil || tl.fromScene.races.ink).runway[0].dry; dry = lerp(f, dry, smooth(0.3, 0.8, tl.p)); }
    drawRunway(g, moonAt, dry, { off: -11, w: 4 });
    if (R.pencil && !tl) { const base = R.ink.runway[0]; if (Math.abs(base.dry - dry) > 0.05) drawRunway(g, Math.min(base.dry, dry), Math.max(base.dry, dry), { off: -11, alpha: 0.6, dash: [3, 4], noCap: base.dry < dry, col: base.dry > dry ? P.warn : P.ours, w: 4 }); }
    // a projected payout lengthens the rope from its own date
    const vw = A.contract(state, 'vesper-wind'); const v = cur.vesper;
    if (!tl && vw.status === 'bidding' && v && v.outcome === 'good') { const k = rw.findIndex(f => f.t === v.deadline); if (k > 0) drawRunway(g, Math.max(dry, v.deadline), rw[k].dry, { off: -11, alpha: 0.6, dash: [6, 5], w: 4 }); }
  }
  // deadline pendants: a short line and a lead under each dated moon, coloured by the projected result
  if (!tl) for (const d of (sc.objs.devices || [])) { const p = moonPos(d.date); const ours = d.lines.find(l => l.who === 'ours'); const good = d.winner === 'ours'; g.save();
    g.strokeStyle = rgba(P.ink, 0.6); g.lineWidth = 1; g.beginPath(); g.moveTo(p.x, p.y + 5); g.lineTo(p.x, p.y + 22); g.stroke();
    if (ours && !good) { g.strokeStyle = P.warn; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x - 6, p.y + 20); g.lineTo(p.x + 6, p.y + 32); g.moveTo(p.x + 6, p.y + 20); g.lineTo(p.x - 6, p.y + 32); g.stroke(); g.restore(); continue; }
    g.beginPath(); g.moveTo(p.x, p.y + 20); g.quadraticCurveTo(p.x + 5, p.y + 26, p.x, p.y + 31); g.quadraticCurveTo(p.x - 5, p.y + 26, p.x, p.y + 20); g.fillStyle = !ours ? rgba(P.ink2, 0.5) : P.ours; g.fill(); g.restore(); }
  const ready = !!(state.actionsThisTurn && state.actionsThisTurn.length) || !!A.decidedNow(state);
  const m = drawMoon(g, moonAt, { hold: sc.app.hold || 0, ready: (ready || !!sc.pencil) && !tl, t, phase: tl ? tl.p : 0 });
  sc.objs.moonDisc = m;
  // the stay grip: how many moons Petrel stays, on the arc; draggable while the route is pencilled or inked
  sc.objs.stayGrip = null;
  const stay = sc.pencil && sc.pencil.kind === 'route' ? sc.pencil.stay : inkedRouteStay(state, sc.app);
  if (stay && !tl) { const a = moonPos(turn), b = moonPos(turn + stay); const ink = !(sc.pencil && sc.pencil.kind === 'route');
    g.save(); g.strokeStyle = ink ? P.ours : P.ink2; g.lineWidth = 6; g.lineCap = 'round'; g.globalAlpha = 0.4;
    g.beginPath(); for (let m2 = turn; m2 <= turn + stay + 1e-6; m2 += 0.1) { const p = moonPos(m2); m2 === turn ? g.moveTo(p.x, p.y + 14) : g.lineTo(p.x, p.y + 14); } g.stroke(); g.globalAlpha = 1;
    for (let k = 1; k <= 4; k++) { const q = moonPos(turn + k); g.fillStyle = rgba(P.ink2, 0.5); g.beginPath(); g.arc(q.x, q.y + 14, 2, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.arc(b.x, b.y + 14, 8, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = ink ? P.ours : P.ink2; g.stroke();
    g.beginPath(); g.moveTo(b.x - 3, b.y + 11); g.lineTo(b.x - 3, b.y + 17); g.moveTo(b.x + 3, b.y + 11); g.lineTo(b.x + 3, b.y + 17); g.lineWidth = 1.2; g.stroke();
    g.restore(); sc.objs.stayGrip = { x: b.x, y: b.y + 14, stay, ink };
  }
}

// money, drawn where it flows: revenue arrives from the clients' hulls, costs leave for the hall and the fleet
function drawMoney(g, sc, t) {
  const { objs, state } = sc; const WL = SEC.WL; const home = { x: objs.lantern.x + 4, y: objs.lantern.y - 30 };
  const arc = (x0, y0, x1, y1, col, w, lift, dash) => { g.save(); g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); g.lineDashOffset = -t * 18; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - lift, x1, y1); g.stroke(); g.restore(); };
  const hs = A.contract(state, 'halde-shipping'), pp = A.contract(state, 'tidewatch-port');
  if (objs.cargo && hs.status === 'active') arc(objs.cargo.x, WL - 22, home.x, home.y, rgba(P.ours, 0.85), 1.2 + hs.perTurn * 8, 120, [8, 6]);
  if (pp && pp.status === 'active') arc(objs.pilot.x, WL - 18, home.x, home.y, rgba(P.ours, 0.85), 1.2 + pp.perTurn * 8, 50, [8, 6]);
  const c = A.costsPerTurn(state); const h = objs.hall;
  g.save(); g.strokeStyle = rgba(P.ink2, 0.6); g.lineWidth = 1 + c.gpu * 8; g.setLineDash([3, 5]); g.lineDashOffset = t * 18; g.beginPath(); g.moveTo(objs.shaft.x, objs.lantern.y + 10); g.lineTo(objs.shaft.x, h.top + 20); g.stroke(); g.restore();
  const kw = objs.fleet.find(f => f.v.id === 'kittiwake'), pe = objs.fleet.find(f => f.v.id === 'petrel');
  for (const f of [kw, pe]) if (f) arc(home.x, home.y, f.x, WL - 40, rgba(P.ink2, 0.55), 1 + c.fleet * 4, 60, [3, 5]);
}
function drawHover(g, sc, t) {
  const h = sc.hover; if (!h) return; const WL = SEC.WL;
  const o = sc.objs;
  g.save();
  if ((h === 'petrel' || h === 'petrel-bow') && !A.decidedNow(sc.state)) {
    const p = o.fleet.find(f => f.v.id === 'petrel'); if (p) { // a grip at the bow: drag me toward the Banks
      const bx = p.x + 64; g.fillStyle = '#fff'; g.strokeStyle = P.ours; g.lineWidth = 2;
      g.beginPath(); g.arc(bx, WL - 12, 7, 0, Math.PI * 2); g.fill(); g.stroke();
      const dest = o.petrelDest; if (dest != null) { const dir = Math.sign(dest - p.x); g.beginPath(); g.moveTo(p.x + dir * 70, WL - 12); g.lineTo(dest - dir * 70, WL - 12); g.setLineDash([2, 5]); g.globalAlpha = 0.6; g.stroke(); g.setLineDash([]); g.globalAlpha = 1; g.beginPath(); g.moveTo(dest - dir * 70, WL - 12); g.lineTo(dest - dir * 60, WL - 17); g.moveTo(dest - dir * 70, WL - 12); g.lineTo(dest - dir * 60, WL - 7); g.stroke(); } }
  }
  if (h === 'tidewright') { const r = o.rivals.find(x => x.id === 'tidewright'); if (r) { g.strokeStyle = P.tidewright; g.lineWidth = 2; g.beginPath(); g.moveTo(r.x - 40, WL + 8); g.lineTo(r.x + 40, WL + 8); g.stroke(); } }
  if (h === 'kittiwake') { const k = o.fleet.find(f => f.v.id === 'kittiwake'); if (k) { g.strokeStyle = P.warn; g.lineWidth = 2; g.beginPath(); g.moveTo(k.x - 60, WL + 8); g.lineTo(k.x + 60, WL + 8); g.stroke(); } }
  if (h === 'cable' && o.cable) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.globalAlpha = 0.5; g.beginPath(); for (let x = o.cable.x0; x <= o.cable.x1; x += 4) { const y = sc.seabedAt(x) - 3; x === o.cable.x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  g.restore();
}

// ---------- labels ----------
export function devicesForLabels(sc) { return deviceData(sc); }
export function labelSpecs(sc) {
  const { state, objs } = sc; const WL = SEC.WL; const out = []; const L = (o) => out.push(o);
  const co = A.companyLine(state); const turn = state.turn; const tl = sc.tl; const lens = sc.app && sc.app.lens;
  if (tl) { L({ id: 'moon', html: `<span class="nm">Moon ${Math.min(turn, tl.fromTurn + 1)}</span>`, x: objs.moon.x, y: objs.moon.y - 34, anchor: 'b', pri: 100 }); return out; }
  // time and money: always placed
  const ready = !!A.decidedNow(state) || (state.actionsThisTurn || []).length > 0;
  L({ id: 'moon', html: `<span class="nm">Moon ${turn}</span> <span class="sub">of ${state.seasonLength}</span>`, x: objs.moon.x - 32, y: objs.moon.y + 2, anchor: 'r', pri: 100, force: true, alts: [[0, -26, 'r'], [0, 24, 'r']] });
  if (ready || sc.pencil) L({ id: 'hint', html: `<span class="hint">${sc.pencil ? 'hold the moon to ink this and let the month pass' : 'hold the moon to let the month pass'}</span>`, x: objs.moon.x, y: objs.moon.y + 36, anchor: 't', pri: 95, force: true, alts: [[0, 24, 't'], [160, 0, 'tl']] });
  const ink = sc.races && sc.races.ink; const pen = sc.races && sc.races.pencil; const R = pen || ink;
  if (R) { const rw = R.runway[0];
    L({ id: 'cash', html: `<b>${fmtM(co.cash)}</b> <span class="sub">${rw.dry <= state.seasonLength ? `lasts to moon ${Math.floor(rw.dry)}` : 'beyond the season'}</span>`, x: objs.moon.x + 30, y: objs.moon.y - 27, anchor: 'bl', pri: 99, cls: 'cash', force: true, alts: [[4, 49, 'tl'], [0, 64, 'tl']] }); }
  // the bid lines: what each matter needs, and who reaches how deep
  for (const d of deviceData(sc)) {
    const c = d.id === 'vesper' ? A.contract(state, 'vesper-wind') : d.id === 'halde' ? A.contract(state, 'halde-shipping') : d.id === 'corran' ? A.contract(state, 'corran-cable') : A.contract(state, d.id.slice(2));
    const need = c ? A.needsText(state, c) : '';
    const top = d.kind === 'mast' ? WL - 96 : WL - 58;
    const verb = d.id === 'halde' ? 'renews if' : d.id === 'corran' && !d.bidding ? 'not bidding ·' : 'needs';
    const [tx, tan] = d.kind === 'mast' ? [d.x - 34, 'br'] : d.id === 'corran' ? [d.x + 60, 'bl'] : [d.x - 30, 'br'];
    L({ id: 'bd-' + d.id, html: `<b>${d.date}</b> ${d.name}<br><span class="sub">${verb} ${need}</span>`, x: tx, y: top, anchor: tan, pri: d.id === 'vesper' ? 93 : 84, force: true, alts: [[0, -30, tan], [0, -60, tan], [tan === 'br' ? 60 : -60, -30, tan === 'br' ? 'bl' : 'br'], [tan === 'br' ? 160 : -160, -60, tan === 'br' ? 'bl' : 'br']] });
    for (const l of d.lines) { if (l.at == null || l.who === 'tide' && l.at >= d.need) continue;
      const y = lineY(sc, d, l.at, l.dx); const left = l.dx < 0; const v = d.scale === 'cov' ? pct(l.at) : l.lo != null ? `${Math.round(Math.min(l.lo, l.hi) * 100)}–${pct(Math.max(l.lo, l.hi))}` : pct(l.at);
      const nm = l.who === 'ours' ? `<b class="o">${l.name} ${v}</b>` : l.who === 'tide' ? `<span class="warn">${l.name} ${v}</span>` : `<b>${l.name}</b> ${v}`;
      L({ id: `bl-${d.id}-${l.who}`, html: nm, x: d.x + l.dx + (left ? -20 : 20), y, anchor: left ? 'r' : 'l', pri: d.id === 'vesper' ? 92 : 83, alts: [[0, 18, left ? 'r' : 'l'], [0, -18, left ? 'r' : 'l']] }); }
  }
  // regions: proper names on water, italic
  for (const r of objs.regions) {
    const reg = REGION[r.id]; const st = state.regions.find(x => x.id === r.id);
    const locked = st && !st.unlocked; const tierN = A.unlockTier(state, r.id);
    const pos = { shelf: [r.x - 40, WL + 240], vesper: [r.x - 40, sc.seabedAt(r.x - 40) + 66], halde: [r.x - 20, WL + 250], corran: [r.x + 60, WL + 230], ember: [r.x, WL + 90] }[r.id] || [r.x, WL + 40];
    L({ id: 'r-' + r.id, html: `<span class="wn">${reg.name}</span>${locked && tierN ? `<br><span class="sub">opens at tier ${tierN}</span>` : ''}`, x: pos[0], y: pos[1], anchor: 't', pri: 90, force: true, cls: 'region' + (r.id === 'vesper' ? ' on-stone' : ''), alts: [[0, 40, 't'], [0, -40, 't'], [50, 0, 't'], [-50, 0, 't'], [0, 90, 't'], [0, 140, 't']] });
  }
  // the company, at its hall
  const h = objs.hall;
  if (lens !== 'progression' && lens !== 'compute') L({ id: 'co', html: `<span class="co">${co.name}</span><br><span class="sub">tier ${co.tier} ${co.tierName.toLowerCase()} · standing ${co.rep}</span>`, x: h.x0 + 4, y: h.top - 20, anchor: 'bl', pri: 98, cls: 'on-stone', force: true, alts: [[0, -20, 'bl']] });
  // fleet
  for (const o of objs.fleet) {
    const v = o.v; let txt = null, pri = 60;
    if (v.id === 'petrel') { const t = v.task; txt = `<span class="wn">Petrel</span><br><span class="sub">${v.status === 'surveying' && t ? `${t.domain} survey ${Math.round(t.progress)} of ${t.length}` : v.status === 'in-port' ? 'ready in port' : v.status === 'idle' ? 'idle, awaiting orders' : v.status}</span>`; pri = 82; }
    else if (v.kind === 'vessel') { txt = `<span class="wn">${v.name}</span><br><span class="sub">${v.status === 'maintenance' ? `refit, ${v.maintenanceLeft} moon` : v.status === 'in-port' ? 'ready in port' : v.status === 'surveying' && v.task ? `${v.task.domain} survey` : v.status}</span>`; pri = 62; }
    else if (v.kind === 'auv') { txt = `<span class="wn">${v.name}</span><br><span class="sub">${v.status === 'lost' ? 'contact lost' : v.status === 'returning' ? 'recalled' : 'below rated depth, contact uncertain'}</span>`; pri = 58; }
    if (!txt) continue;
    const yOff = v.status === 'maintenance' ? -44 : 0;
    const x = o.x; const y = (o.kind === 'auv' ? o.y : WL - 70) + yOff;
    L({ id: 'v-' + v.id, html: txt, x, y, anchor: o.kind === 'auv' ? 'l' : 'b', dx: o.kind === 'auv' ? 30 : 0, pri, alts: [[0, -14, 'b'], [70, 0, 'l']] });
  }
  // rivals
  for (const r of objs.rivals) {
    if (r.id === 'abyssal') L({ id: 'rv-ab', html: `<span class="wn">Abyssal Analytics</span><br><span class="sub">${pct(A.rival(state, 'abyssal').share)} of the market · ${A.contract(state, 'vesper-wind').status === 'bidding' ? 'bidding' : 'built the farm'}</span>`, x: r.x, y: WL - 70, anchor: 'b', pri: 80, alts: [[0, -20, 'b']] });
    if (r.id === 'abyssal-halde') L({ id: 'rv-ab2', html: `<span class="wn">Abyssal</span> <span class="sub">probing Halde</span>`, x: r.x, y: WL - 64, anchor: 'b', pri: 76 });
    if (r.id === 'tidewright') { const tw = A.rival(state, 'tidewright'); L({ id: 'rv-tw', html: `<span class="wn">Tidewright</span><br><span class="sub">${pct(tw.share)} · ${tw.openToPartner && !(state.partnerships || []).length ? 'open to a trade' : 'partner'}</span>`, x: r.x, y: WL - 46, anchor: 'b', pri: 78, alts: [[30, -10, 'bl']] }); }
    if (r.id === 'meridian') L({ id: 'rv-me', html: `<span class="wn">Meridian</span> <span class="sub">${pct(A.rival(state, 'meridian').share)}</span>`, x: r.x, y: WL - 50, anchor: 'b', pri: 46 });
  }
  // the client's farm
  if (objs.turbines.length) { const vw = A.contract(state, 'vesper-wind'); L({ id: 'ct-vw', html: `<span class="sub">wind consortium ·</span> <b>${vw.payout.toFixed(1)}M</b> <span class="sub">${vw.status === 'won' ? 'our farm' : vw.status === 'lost' ? 'went to Abyssal' : `bid on moon ${vw.deadline}`}</span>`, x: (objs.turbines[0].x + objs.turbines[3].x) / 2 + 20, y: WL - 168, anchor: 'b', pri: 74, maxW: 300 }); }
  if (objs.rated) L({ id: 'rated', html: `<span class="sub">rated depth</span>`, x: objs.rated.x1 - 6, y: objs.rated.y - 4, anchor: 'br', pri: 36 });
  // lenses
  if (lens === 'money') {
    const c = A.costsPerTurn(state), rev = A.revenuePerTurn(state), net = A.netFlow(state); const hs = A.contract(state, 'halde-shipping'), pp = A.contract(state, 'tidewatch-port');
    if (objs.cargo && hs.status === 'active') L({ id: 'mn-hs', html: `<b class="o">+${hs.perTurn.toFixed(2)}M</b> <span class="sub">a moon from Halde shipping</span>`, x: objs.cargo.x, y: WL - 78, anchor: 'b', pri: 97 });
    if (pp && pp.status === 'active') L({ id: 'mn-pp', html: `<b class="o">+${pp.perTurn.toFixed(2)}M</b> <span class="sub">port pilotage</span>`, x: objs.pilot.x + 10, y: WL - 40, anchor: 'bl', pri: 96 });
    L({ id: 'mn-gpu', html: `<b>−${c.gpu.toFixed(2)}M</b> <span class="sub">the hall: owned and leased units</span>`, x: h.x0 + 200, y: h.top - 50, anchor: 'bl', pri: 96, cls: 'on-stone' });
    L({ id: 'mn-fl', html: `<b>−${c.fleet.toFixed(2)}M</b> <span class="sub">hulls and crews at sea</span>`, x: objs.lantern.x + 140, y: WL - 120, anchor: 'b', pri: 95 });
    L({ id: 'mn-st', html: `<b>−${c.staff.toFixed(2)}M</b> <span class="sub">our people</span>`, x: h.x0 + 200, y: h.top + h.bayH + 4, anchor: 'tl', pri: 94, cls: 'on-stone' });
    L({ id: 'mn-net', html: `<b>${net >= 0 ? '+' : '−'}${Math.abs(net).toFixed(2)}M</b> <span class="sub">a moon, net: ${rev.toFixed(2)} in, ${c.total.toFixed(2)} out</span>`, x: objs.moon.x + 30, y: objs.moon.y + 34, anchor: 'tl', pri: 93 });
  }
  if (lens === 'data') { // every domain named at its own mark
    for (const id of ['vesper']) { const sp = objs.regions.find(r => r.id === id); if (!sp) continue; const w = sp.x1 - sp.x0; const cov = (d) => pct(A.coverage(state, id, d)); const P0 = 96;
      const sb = (x) => sc.seabedAt(x);
      L({ id: 'dd-b', html: `<b>soundings</b> <span class="sub">${cov('bathymetry')} of the Banks sounded</span>`, x: sp.x0 + w * 0.12, y: WL + 12, anchor: 'tl', pri: P0, cls: 'small' });
      L({ id: 'dd-s', html: `<b>seabed grabs</b> <span class="sub">${cov('seabed')} classified</span>`, x: sp.x0 + w * 0.55, y: sb(sp.x0 + w * 0.55) + 20, anchor: 'tl', pri: P0, cls: 'on-stone small' });
      L({ id: 'dd-c', html: `<b>currents</b> <span class="sub">${cov('currents')} measured</span>`, x: sp.x1 - 10, y: WL + 70, anchor: 'r', pri: P0 - 1, cls: 'small' });
      L({ id: 'dd-f', html: `<b>fish stocks</b> <span class="sub">${cov('biology')}</span>`, x: sp.x0 + w * 0.3, y: WL + 96, anchor: 'tl', pri: P0 - 1, cls: 'small' });
      L({ id: 'dd-a', html: `<b>sound speed</b> <span class="sub">${cov('acoustics')}</span>`, x: sp.x0 + w * 0.15, y: WL + 48, anchor: 'tl', pri: P0 - 1, cls: 'small', alts: [[0, 30, 'tl'], [-60, 70, 'tl']] });
      L({ id: 'dd-w', html: `<b>weather</b> <span class="sub">${cov('weather')}</span>`, x: sp.x0 + w * 0.5, y: WL - 96, anchor: 'b', pri: P0 - 1, cls: 'small' }); }
  }
  if (lens === 'compute') { const g = state.gpu; const bw = h.bayW;
    const find = (k) => h.bays.find(b => b.lamps.includes(k));
    const bt = find('train'), bs = find('serve'), bi = find('idle');
    L({ id: 'cp-h', html: `<b>Lantern Hall</b> ${h.H.total} units <span class="sub">· ${g.owned} owned, ${g.leased} leased${state.gpu.blocks.length ? `, ${A.hallLayout(state).blocks} on a block lease` : ''}</span>`, x: h.x0 + 4, y: h.top - 20, anchor: 'bl', pri: 99, cls: 'on-stone' });
    if (bt) L({ id: 'cp-t', html: `<b>${g.training} training</b> <span class="sub">${state.models.filter(m => m.status === 'training').map(m => `${m.name} v${m.version}`).join(', ')}</span>`, x: bt.x + bw / 2, y: h.top + h.bayH + 6, anchor: 't', pri: 97, cls: 'on-stone' });
    if (bs) L({ id: 'cp-s', html: `<b>${g.inference} serving</b> <span class="sub">${state.models.filter(m => m.status === 'serving').map(m => m.name).join(', ')}</span>`, x: bs.x + bw / 2, y: h.top + h.bayH + 30, anchor: 't', pri: 96, cls: 'on-stone' });
    if (bi) L({ id: 'cp-i', html: `<b>${A.hallLayout(state).idle} idle</b>`, x: bi.x + bw / 2, y: h.top + h.bayH + 6, anchor: 't', pri: 95, cls: 'on-stone' });
    if (objs.offer) L({ id: 'cp-o', html: `<b>spot ${(g.spot * 1000).toFixed(1)}k</b> <span class="sub">a unit a moon, up ${pct(A.spotRise3(state))} in three moons</span>`, x: objs.offer.x, y: h.top - 44, anchor: 'bl', pri: 94, cls: 'on-stone' });
    const inst = sc.app && sc.app.cache.clusterInstall; L({ id: 'cp-c', html: `<b>room for ${g.clusterUnits}</b> <span class="sub">${fmtM(g.clusterPrice)}${inst ? `, ${inst} moons to install` : ''}</span>`, x: objs.cluster.x + objs.cluster.w / 2, y: h.top + h.bayH + 6, anchor: 't', pri: 93, cls: 'on-stone' });
    const st = objs.levels.find(l => l.kind === 'store'); if (st && st.open) L({ id: 'cp-st', html: `<b>the core store</b> <span class="sub">${objs.store.grabs} seabed grabs held, a core for every ${CORE_SCALE}</span>`, x: st.x1 + 12, y: st.y0 + st.h / 2, anchor: 'l', pri: 90, cls: 'on-stone' });
  }
  if (lens === 'progression') { const nextT = co.tier + 1; const front = objs.levels.find(l => !l.open); const lv = objs.levels.filter(l => l.open);
    const pv = sc.app && sc.app.cache.progress;
    L({ id: 'pg-co', html: `<span class="co">${co.name}</span> <span class="sub">tier ${co.tier} · ${co.tierName.toLowerCase()} · standing ${co.rep}</span>`, x: h.x0 + 4, y: h.top - 20, anchor: 'bl', pri: 99, cls: 'on-stone' });
    if (front) L({ id: 'pg-next', html: `<b>tier ${nextT}</b> <span class="sub">the next gallery, pegged out</span><br><span class="sub">${pv ? pv : 'no order this month reaches it within eight moons'}</span>`, x: front.x1 + 14, y: front.y0 + front.h / 2, anchor: 'l', pri: 98, cls: 'on-stone', maxW: 340, alts: [[0, -50, 'l']] });
    for (const l of lv) if (l.L >= 3) L({ id: 'pg-l' + l.L, html: `<b>tier ${l.L}</b> <span class="sub">gallery open</span>`, x: l.x1 + 10, y: l.y0 + l.h / 2, anchor: 'l', pri: 96, cls: 'on-stone' });
    const st = objs.levels.find(l => l.kind === 'store'); if (st && st.open) L({ id: 'pg-st', html: `<b>tier 2</b> <span class="sub">the core store: ${objs.store.grabs} grabs</span>`, x: st.x1 + 10, y: st.y0 + st.h / 2, anchor: 'l', pri: 95, cls: 'on-stone' });
    if (objs.ember && !objs.ember.locked) { const tn = A.unlockTier(state, 'ember'); L({ id: 'pg-em', html: `<span class="wn">Ember Ridge</span><br><span class="sub">${objs.ember.locked && tn ? `closed water until tier ${tn}` : 'open to survey'}</span>`, x: objs.ember.x0 + 30, y: WL + 140, anchor: 'tl', pri: 97 }); }
  }
  // models where they act (named on the home view by the bid lines; here in full)
  if (lens === 'models') {
    const bed = A.model(state, 'bedrock'), tw = A.model(state, 'tidewatch'), sh = A.model(state, 'shoal');
    const foc = state.models.find(m => m.focused);
    const vsp = objs.regions.find(r => r.id === 'vesper'); if (vsp) L({ id: 'm-bed', html: `<span class="wn">Bedrock</span> v${bed.version} <b>${pct(bed.accuracy)}</b>${foc && foc.id === 'bedrock' ? ' <span class="hint">focus</span>' : ''}<br><span class="sub">${bed.status === 'training' ? `training ${Math.round(bed.training.progress)} of ${bed.training.length}<br>` : ''}seabed ${pct(A.coverage(state, 'vesper', 'seabed'))} classified</span>`, x: crestX(sc, vsp), y: sc.seabedAt(crestX(sc, vsp)) + 72, anchor: 't', pri: 97, cls: 'on-stone' });
    const hsp = objs.regions.find(r => r.id === 'halde'); if (hsp) L({ id: 'm-tw', html: `<span class="wn">Tidewatch</span> v${tw.version} <b>${pct(A.modelAccuracy(state, 'tidewatch', 'halde'))}</b> <span class="sub">here</span><br><span class="sub">currents ${pct(A.coverage(state, 'halde', 'currents'))} measured · ${tw.clients} clients</span>`, x: hsp.x - 80, y: WL + 180, anchor: 't', pri: 97, alts: [[0, 50, 't'], [0, 96, 't']] });
    const ssp = objs.regions.find(r => r.id === 'shelf'); if (ssp) L({ id: 'm-sh', html: `<span class="wn">Shoal</span> v${sh.version} <b>${pct(sh.accuracy)}</b> <span class="sub">fish stocks</span>`, x: ssp.x + 20, y: WL + 150, anchor: 't', pri: 96 });
  }
  // text over the deep anchor stone turns light
  return out;
}

// the shallowest point of a region in the cut: where a label inside its rock has the most room below
function crestX(sc, reg) { const sp = sc.sec.spans.find(q => q.id === reg.id); if (!sp) return reg.x; let bx = reg.x, by = 1e9;
  for (let i = 0; i <= 40; i++) { const x = sc.sec.X(sp.s0 + (sp.s1 - sp.s0) * i / 40); const y = sc.seabedAt(x); if (y < by) { by = y; bx = x; } } return bx; }
export function keepouts(sc) {
  const o = sc.objs; const WL = SEC.WL; const k = [];
  k.push({ x: o.moon.x - 26, y: o.moon.y - 26, w: 52, h: 52 });
  // the moon arc and the rope that rides it: no label sits across them
  for (let m = 1; m <= sc.state.seasonLength; m += 0.3) { const q = moonPos(m); k.push({ x: q.x - 6, y: q.y - 14, w: 12, h: 18 }); }
  for (const d of (o.devices || [])) { const q = moonPos(d.date); k.push({ x: q.x - 7, y: q.y, w: 14, h: 34 }); }
  if (o.stayGrip) k.push({ x: o.stayGrip.x - 12, y: o.stayGrip.y - 12, w: 24, h: 24 });
  // pencilled lines in the world: the trade's arcs, the lease's reach, Abyssal's move
  const curves = []; const tg = tradeArcs(sc); if (tg) curves.push(tg.green, tg.orange); const lf = leaseFan(sc); if (lf) curves.push(...lf);
  for (const c of curves) for (const [x, y] of sampleCurve(c, 30)) k.push({ x: x - 5, y: y - 5, w: 10, h: 10 });
  for (const f of o.fleet) if (f.kind === 'vessel') k.push({ x: f.x - 60, y: WL - 54, w: 120, h: 56 });
  // Petrel's current-profiling cast (the same condition drawLive uses, at rest: facing the shore side)
  { const p = o.fleet.find(f => f.kind === 'vessel' && f.v.id === 'petrel'); const v = p && p.v;
    if (v && v.status === 'surveying' && v.task && v.task.domain === 'currents') { const cx = p.x - 56; k.push({ x: cx - 10, y: WL, w: 26, h: Math.min(sc.seabedAt(cx) - 8, WL + 420) - WL }); } }
  for (const r of o.rivals) k.push(r.far ? { x: r.x - 50, y: WL - 34, w: 100, h: 36 } : { x: r.x - 64, y: WL - 56, w: 128, h: 58 });
  if (o.mast) k.push({ x: o.mast.x - 30, y: WL - 96, w: 60, h: 96 });
  for (const d of deviceData(sc)) { const xs = d.lines.map(l => d.x + l.dx); k.push({ x: Math.min(...xs) - 22, y: d.markY - 9, w: Math.max(...xs) - Math.min(...xs) + 44, h: 18 }); }
  for (const d of deviceData(sc)) for (const l of d.lines) { if (l.at == null) continue; const y = lineY(sc, d, l.at, l.dx); k.push({ x: d.x + l.dx - 9, y: WL - 66, w: 18, h: y + 12 - WL + 66 }); }
  const h = o.hall; k.push({ x: h.x0, y: h.top - 10, w: h.x1 - h.x0, h: h.bayH + 14 });
  // a built farm's piles run from the surface to the seabed
  { const vw = A.contract(sc.state, 'vesper-wind'); if (vw && (vw.status === 'won' || vw.status === 'lost')) for (const tb of o.turbines) k.push({ x: tb.x - 5, y: WL, w: 10, h: sc.seabedAt(tb.x) - WL }); }
  return k;
}
