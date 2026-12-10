// A scene = one sim state seen along one beam, plus the player's pencil and ink.
// buildScene() derives everything; drawLive() draws what moves; labelSpecs() says what
// may be written, and how important it is.
import { P } from './palette.js';
import { rgba, clamp, lerp, smooth, hash2, mulberry, fmtM, pct, easeOut, mix } from './util.js';
import { SEC, Yd, Dy, buildSection } from './section.js';
import { HOME, REGION, GRABS, beam, beamPoint, project, elevAt } from './world.js';
import { drawStatic, drawShimmer, drawCurrents, drawBiology, drawAcoustics, drawSoundings, drawRays, drawCaustics, drawDeepLife, waterClip, makeCanvas, RS } from './render.js';
import { drawVessel, drawAUV, drawGlider, drawTurbine, drawLantern, drawBay, drawFigure, drawMast, drawBuoy, drawVent } from './art.js';
import { drawMoonArc, drawMoon, moonPos, drawRunway, ARC } from './sky.js';
import * as A from './adapter.js';

export const RATED_DEPTH = 1300; // m. PRESENTATION-ONLY: the AUVs' rated depth line (the sim models "depth stress" as a risk only)
export const KPT = 8;            // px per accuracy point on a bid line. PRESENTATION-ONLY
export const CORE_SCALE = 30;    // grab samples per core drawn in the store. PRESENTATION-ONLY

const covMap = (s) => Object.fromEntries(s.regions.map(r => [r.id, r.coverage]));
const BG_CACHE = []; const BG_FIELDS = ['bg', 'seabedY', 'seabedAt', 'jAt', 'stoneY', 'stoneAt', 'conf', 'confAt', 'effDepth'];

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
  const sc = { app, state, start, b, sec, pencil, pencilFinal, lens: app.lens, hover: app.hover, notext: app.notext, tl: null, dusk: 0, opts, rs: RS };
  sc.ink = opts.inkPB || app.cache.ink;
  sc.options = app.cache.options;
  // the static layer depends on the cut and the facts, never on the pencil: a pencil change reuses it
  const key = [app.angle.toFixed(4), state.turn, JSON.stringify(state.regions.map(r => r.coverage)), JSON.stringify(state.partnerships || []), app.lens === 'models' ? 'm' : '', opts.tlBuild ? 'tl' : '', opts.fromCov ? JSON.stringify(opts.fromCov) : ''].join('|');
  const hit = BG_CACHE.find(c => c.key === key);
  if (hit) { for (const f of BG_FIELDS) sc[f] = hit[f]; sc.bgReused = true; }
  else {
    sc.bg = makeCanvas(Math.round(SEC.W * RS), Math.round(SEC.H * RS)); const g = sc.bg.getContext('2d');
    drawStatic(g, sc);
    const c = { key }; for (const f of BG_FIELDS) c[f] = sc[f]; BG_CACHE.unshift(c); if (BG_CACHE.length > 4) BG_CACHE.pop();
  }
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
    const q = at(p.x, p.y);
    if (!q.vis) { if (v.kind === 'vessel' && !p.docked) objs.fleet.push({ v, v0, offcut: true, x: clamp(q.x, 80, SEC.W - 80), xTo: clamp(q.x, 80, SEC.W - 80), kind: v.kind }); continue; }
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
    if (sp) for (let i = 0; i < 4; i++) { const xx = sec.X(lerp(sp.s0, sp.s1, 0.08 + i * 0.2)); objs.turbines.push({ x: xx, h: 124 - i * 5 }); }
    if (objs.turbines.length) hits.push({ id: 'turbines', x: objs.turbines[0].x - 30, y: WL - 130, w: objs.turbines[3].x - objs.turbines[0].x + 60, h: 120 });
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
  const { objs } = sc; const tl = sc.tl; const grade = sc.grade || 0;
  sc.lights = [];
  if (tl && tl.fromBg) { g.globalAlpha = 1; g.drawImage(tl.fromBg, 0, 0, SEC.W, SEC.H); g.globalAlpha = smooth(0.55, 0.95, tl.p); g.drawImage(sc.bg, 0, 0, SEC.W, SEC.H); g.globalAlpha = 1; }
  else g.drawImage(sc.bg, 0, 0, SEC.W, SEC.H);
  drawRays(g, sc, t, grade, reachX(sc));
  drawCaustics(g, sc, t, grade, reachX(sc));
  drawShimmer(g, sc, t, tl ? { from: tl.fromSec, k: smooth(0.18, 0.92, tl.p) } : null);
  drawDeepLife(g, sc, t);
  drawAcoustics(g, sc, t); drawBiology(g, sc, t); drawCurrents(g, sc, t);
  drawWorkLight(g, sc);
  drawSoundings(g, sc, null, true, tl);
  drawGrabDrops(g, sc, tl);
  drawRatedDepth(g, sc);
  drawFrontier(g, sc, t);
  drawHall(g, sc, t);
  drawContracts(g, sc, t);
  drawBids(g, sc, t);
  { const pen = sc.pencil; sc.objs.tideGhost = (pen && pen.kind === 'trade') || (sc.state.partnerships || []).some(p => p.rival === 'tidewright' && p.since === sc.state.turn) ? sc.objs.tideGhost || {} : null; }
  drawRivals(g, sc, t);
  drawFleet(g, sc, t);
  drawPencil(g, sc, t);
  drawLantern(g, objs.lantern.x, objs.lantern.y, 1 + 0.08 * Math.sin(t * 1.4), t);
  sc.lights.push({ x: objs.lantern.x, y: objs.lantern.y - 51, r: 70, col: '#ffd99a', a: 0.9, day: 0.15 });
  drawSurface(g, sc, t);
  drawBirds(g, sc, t);
  if (sc.app && sc.app.lens === 'money' && !sc.tl) drawMoney(g, sc, t);
  drawHover(g, sc, t);
}

// after the grade (a multiply over the whole frame), lamps are added back: they light the dusk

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
  const gr = g.createLinearGradient(0, WL - 3, 0, WL + 12); gr.addColorStop(0, rgba('#ffffff', 0)); gr.addColorStop(0.3, rgba('#f2fffb', 0.75)); gr.addColorStop(1, rgba('#dffaf3', 0));
  g.fillStyle = gr; g.fillRect(cx, WL - 3, SEC.W, 15);
  // the sea surface seen at a low angle: a thin band of sky-reflecting water on top of the cut
  const rg = g.createLinearGradient(0, WL - 9, 0, WL); rg.addColorStop(0, rgba('#cfe3ea', 0)); rg.addColorStop(1, rgba('#9fc7cf', 0.55)); g.fillStyle = rg; g.fillRect(cx, WL - 9, SEC.W, 9);
  const rx = reachX(sc); const lg = g.createLinearGradient(cx, 0, rx, 0); lg.addColorStop(0, rgba(P.lampWarm, 0.5)); lg.addColorStop(0.5, rgba(P.lampWarm, 0.2)); lg.addColorStop(1, rgba(P.lampWarm, 0.0));
  g.fillStyle = lg; g.fillRect(cx, WL - 1.5, rx - cx, 4);
  g.strokeStyle = rgba('#ffffff', 0.6); g.lineWidth = 1;
  g.beginPath(); for (let x = cx; x < SEC.W; x += 3) { const y = WL + 1.2 * Math.sin(x * 0.045 + t * 1.6) + 0.8 * Math.sin(x * 0.11 - t * 2.1); x === cx ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
  // glitter: small sparks where wave faces catch the sun
  const r = mulberry(91); g.fillStyle = '#ffffff';
  for (let i = 0; i < 140; i++) { const x = cx + r() * (SEC.W - cx); const ph = r() * 6.28; const s = Math.sin(t * 2.3 + ph + x * 0.01); if (s < 0.75) continue; g.globalAlpha = (s - 0.75) * 3.2 * (1 - (sc.grade || 0)); g.fillRect(x, WL - 1 - r() * 5, 2.2 + r() * 3, 1.1); }
  g.globalAlpha = 1;
  g.restore();
}

// a few seabirds work the water over the shelf and the hulls

// ---------- the frontier: locked water has its own material, and it opens on screen ----------
function drawFrontier(g, sc, t) {
  const e = sc.objs.ember; if (!e) return; const WL = SEC.WL; const k = openK(sc);
  // vents on the ridge: their glow is seen once the water is open
  if (k > 0) for (const v of e.vents) { drawVent(g, v.x, v.y, t, k, 150 + (v.x % 60)); sc.lights.push({ x: v.x, y: v.y - 14, r: 60, col: '#ff9a5c', a: 0.7 * k, day: 0.35 }); }
  if (k >= 1) return;
  const a = 1 - k;
  g.save();
  // the boom: a line of floats across the surface, hauled aside as the water opens
  const n = 9; const span = 150 * (1 - k * 0.85);
  g.strokeStyle = rgba('#26313a', 0.8 * a); g.lineWidth = 1.4; g.beginPath(); g.moveTo(e.x0 - 6, WL - 1); g.lineTo(e.x0 + span + 6, WL - 1); g.stroke();
  for (let i = 0; i < n; i++) { const x = e.x0 + i * span / (n - 1); const b = Math.sin(t * 1.4 + i) * 1.1;
    g.fillStyle = rgba(i % 2 ? '#f3f1ea' : P.ember, a); g.beginPath(); g.ellipse(x, WL - 2 + b, 6.5, 4, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = rgba('#26313a', 0.6 * a); g.lineWidth = 1; g.stroke(); }
  // the curtain net hangs from the boom: a fine mesh fading into the dark
  g.strokeStyle = rgba('#c9d7de', 0.22 * a); g.lineWidth = 0.8; const depth = Math.min(260, sc.seabedAt(e.x0 + 4) - WL - 8);
  for (let i = 0; i < n; i++) { const x = e.x0 + i * span / (n - 1); g.beginPath(); g.moveTo(x, WL + 2); g.lineTo(x + Math.sin(t * 0.3 + i) * 3, WL + depth * (0.6 + 0.4 * hash2(i, 5))); g.stroke(); }
  // a warning light on the boom's end float
  sc.lights.push({ x: e.x0 + span, y: WL - 8, r: 30, col: '#ffb07a', a: 0.9 * a, day: 0.4 });
  g.fillStyle = rgba('#ffcf9c', a * (0.6 + 0.4 * Math.sin(t * 2.2))); g.beginPath(); g.arc(e.x0 + span, WL - 9, 2.2, 0, Math.PI * 2); g.fill();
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
  const r = 14; g.save();
  const path = () => { g.beginPath(); g.moveTo(x0, y0 + h); g.lineTo(x0, y0 + r); g.quadraticCurveTo(x0, y0, x0 + r, y0); g.lineTo(x1 - r, y0); g.quadraticCurveTo(x1, y0, x1, y0 + r); g.lineTo(x1, y0 + h); g.closePath(); };
  path();
  if (open) { // a room cut in the rock: dark walls, warm light from its lamps pooling on the floor
    const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, rgba('#2c2a29', warm)); gr.addColorStop(0.6, rgba('#4a3e35', warm)); gr.addColorStop(1, rgba('#6e563f', warm));
    g.fillStyle = gr; g.fill();
    g.save(); g.clip(); g.globalAlpha = 0.5 * warm; g.strokeStyle = '#1d1f20'; g.lineWidth = 1; // tool marks on the cut walls
    for (let x = x0 + 9; x < x1; x += 23) { g.beginPath(); g.moveTo(x, y0 + 4); g.lineTo(x - 5, y0 + h * 0.5); g.stroke(); }
    g.restore();
    g.fillStyle = rgba('#d6a86c', 0.85 * warm); g.fillRect(x0 + 2, y0 + h - 3, x1 - x0 - 4, 3);
    g.strokeStyle = rgba('#111517', 0.85); g.lineWidth = 2.2; path(); g.stroke();
    g.strokeStyle = rgba('#b7b9a8', 0.35); g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + r, y0 - 1.5); g.lineTo(x1 - r, y0 - 1.5); g.stroke();
  } else { g.setLineDash([3, 5]); g.strokeStyle = rgba('#dfe3d8', 0.5); g.lineWidth = 1.1; g.stroke(); g.setLineDash([]); }
  g.restore();
}
function drawHall(g, sc, t) {
  const { objs, state } = sc; const h = objs.hall; const WL = SEC.WL; const tl = sc.tl;
  const pencilB = sc.pencil && sc.pencil.kind === 'lease';
  const x0 = h.x0, x1 = h.x1, top = h.top - 10, H1 = h.bayH + 14;
  // the lift shaft from the lantern down through the headland to every level
  const sh = objs.shaft; g.save();
  g.fillStyle = rgba('#2a2826', 0.95); g.fillRect(sh.x - 5, sh.y0 + 40, 10, sh.y1 - sh.y0 - 40);
  g.strokeStyle = rgba('#0f1314', 0.8); g.lineWidth = 1.2; g.strokeRect(sh.x - 5, sh.y0 + 40, 10, sh.y1 - sh.y0 - 40);
  const cage = sh.y0 + 50 + (sh.y1 - sh.y0 - 70) * (0.5 + 0.5 * Math.sin(t * 0.35)); g.fillStyle = P.ours; g.fillRect(sh.x - 4, cage, 8, 10); g.fillStyle = '#ffe9c4'; g.fillRect(sh.x - 2.5, cage + 2, 5, 3); sc.lights.push({ x: sh.x, y: cage + 5, r: 18, col: '#ffd9a0', a: 0.8, day: 0.4 });
  g.restore();
  // level 1: the compute gallery
  gallery(g, sh.x - 5, x1, top, H1, 1);
  for (const b of h.bays) { drawBay(g, b.x, h.top, h.bayW, h.bayH, b.lamps, b.kind, { t, hover: sc.hover === 'hall' }); const lit = b.lamps.filter(l => l !== 'idle').length / 16; if (lit > 0) sc.lights.push({ x: b.x + h.bayW / 2, y: h.top + h.bayH * 0.55, r: 70, col: '#ffc98a', a: 0.55 * lit, day: 0.35 }); }
  if (objs.offer) {
    if (pencilB) { const lamps = Array(16).fill('train'); for (const bx of [objs.offer.x, objs.offer.x + h.bayW + h.gap]) { drawBay(g, bx, h.top, h.bayW, h.bayH, lamps, 'block', { t, pencil: true }); sc.lights.push({ x: bx + h.bayW / 2, y: h.top + h.bayH * 0.5, r: 90, col: '#ffc98a', a: 0.6, day: 0.5 }); } }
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
    g.fillStyle = rgba('#2a2826', 0.95); g.fillRect(sh.x - 5, L.y0 + L.h - 26, L.x0 - sh.x + 6, 24);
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
  for (let r = 0; r < rows; r++) { const y = L.y0 + 16 + r * rowH; g.fillStyle = rgba('#1c1a18', 0.9); g.fillRect(x0 - 4, y + 16, x1 - x0 + 8, 2); }
  for (let k = 0; k < 3; k++) { const lx = x0 + 40 + k * (x1 - x0 - 80) / 2; const gl = g.createRadialGradient(lx, L.y0 + 10, 0, lx, L.y0 + 10, 70); gl.addColorStop(0, rgba('#ffcf8f', 0.55)); gl.addColorStop(1, rgba('#ffcf8f', 0)); g.fillStyle = gl; g.fillRect(lx - 70, L.y0, 140, L.h); g.fillStyle = '#fff1d6'; g.fillRect(lx - 2, L.y0 + 7, 4, 4); sc.lights.push({ x: lx, y: L.y0 + 9, r: 50, col: '#ffcf8f', a: 0.6, day: 0.3 }); }
  for (let i = 0; i < Math.min(n, perRow * rows); i++) {
    const r = i % rows, c = Math.floor(i / rows); const x = x0 + c * (cw + gap), y = L.y0 + 16 + r * rowH;
    const sed = order[Math.floor(hash2(i, 3) * 5)];
    g.fillStyle = mix(SED_COL[sed], '#3b2f25', 0.5 + 0.2 * hash2(i, 9)); g.beginPath(); g.roundRect(x, y + (hash2(i, 4) * 2), cw, 14, 2); g.fill(); g.strokeStyle = rgba('#15130f', 0.8); g.lineWidth = 0.7; g.stroke();
    g.fillStyle = rgba('#15130f', 0.35); g.fillRect(x, y + 5 + (i % 3) * 2, cw, 1);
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
  else if (vw.status === 'bidding' && sc.pencil && prev && prev.vesper && prev.vesper.outcome === 'bad') tstate = 'likelyTheirs';
  let rise = 1; if (tl && tl.s0 && A.contract(tl.s0, 'vesper-wind').status === 'bidding' && vw.status !== 'bidding') rise = smooth(0.5, 0.86, tl.p);
  const nShare = Math.round(vesperShare(sc) * objs.turbines.length);
  const built = tstate === 'ours' || tstate === 'theirs'; const ours = tstate === 'ours';
  // a won farm turns briskly and is lit; a lost one is graphite, slow and dark
  const spinK = ours ? 1.0 : 0.32;
  if (objs.turbines.length && built) { // the rest of the farm, rows behind the cut, out toward the horizon
    const x0 = objs.turbines[0].x - 150, x1 = objs.turbines[3].x + 280;
    for (const [sc2, al, n, off] of [[0.2, ours ? 0.42 : 0.24, 12, 9], [0.3, ours ? 0.58 : 0.32, 9, 23], [0.42, ours ? 0.78 : 0.45, 6, 0]]) for (let i = 0; i < n; i++) { const xx = lerp(x0, x1, (i + 0.5) / n) + off; const k = clamp((rise - 0.1 - i * 0.03) / 0.6);
      if (k <= 0) continue; g.save(); g.globalAlpha = al; const h = 104 * sc2 * k * 1.6; drawTurbine(g, xx, WL - 2, WL + 4, h, t * spinK * (0.8 + 0.4 * hash2(i, n)) + i * 1.3, ours ? (sc2 < 0.5 ? 'solid' : 'ours') : 'theirs', t); g.restore();
      if (ours) sc.lights.push({ x: xx - 4, y: WL - 2 - h, r: 14, col: '#ff5a3c', a: 0.6 * al * (0.5 + 0.5 * Math.sin(t * 2.2 + i)), day: 0.3 }); }
    // the farm's substation where the met mast stood: a lit platform on its jacket, the export cable on the floor
    if (objs.mast) { const sx = objs.mast.x + 6, sb = sc.seabedAt(sx); const k = clamp((rise - 0.3) / 0.5); if (k > 0) { g.save(); g.globalAlpha = k;
      g.strokeStyle = ours ? '#d9dcd6' : '#6a6577'; g.lineWidth = 2; g.beginPath(); for (const dx of [-14, 14]) { g.moveTo(sx + dx, WL - 22); g.lineTo(sx + dx * 1.4, sb + 4); } g.stroke();
      g.lineWidth = 0.9; for (let y = WL + 10; y < sb - 10; y += 30) { g.beginPath(); g.moveTo(sx - 14 - (y - WL) * 0.006, y); g.lineTo(sx + 14 + (y - WL + 30) * 0.006, y + 30); g.stroke(); }
      g.fillStyle = ours ? '#eef0ec' : '#5a5566'; g.fillRect(sx - 26, WL - 52, 52, 30); g.fillStyle = ours ? P.ours : '#3b3350'; g.fillRect(sx - 26, WL - 26, 52, 5);
      g.fillStyle = ours ? '#ffe1a6' : '#2b2733'; for (let i = 0; i < 5; i++) g.fillRect(sx - 21 + i * 9, WL - 45, 5, 4); for (let i = 0; i < 5; i++) g.fillRect(sx - 21 + i * 9, WL - 36, 5, 4);
      g.strokeStyle = ours ? '#26313a' : '#26313a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(sx + 18, WL - 52); g.lineTo(sx + 18, WL - 74); g.stroke();
      if (ours) { g.strokeStyle = rgba(P.ours, 0.85); g.lineWidth = 2.2; g.beginPath(); g.moveTo(sx, sb); const cx = sc.objs.coastX + 20; for (let x = sx; x >= cx; x -= 6) g.lineTo(x, sc.seabedAt(x) - 2); g.stroke();
        for (let i = 0; i < 10; i++) sc.lights.push({ x: sx - 21 + (i % 5) * 9 + 2, y: WL - 43 + Math.floor(i / 5) * 9, r: 12, col: '#ffe1a6', a: 0.8, day: 0.15 }); }
      g.restore(); } }
  }
  objs.turbines.forEach((tb, i) => {
    let st = tstate; const tw = i >= objs.turbines.length - nShare;
    if (tw && (st === 'ours' || st === 'likely')) st = st === 'ours' ? 'tidewright' : 'likelyTide';
    const sb = sc.seabedAt(tb.x);
    if (built && rise < 1) { const k = clamp((rise - i * 0.06) / 0.76); g.save(); g.globalAlpha = 1 - k; drawTurbine(g, tb.x, WL, sb, tb.h, i, 'ghost', t); g.restore(); if (k > 0) drawTurbine(g, tb.x, WL, sb, tb.h * (0.45 + 0.55 * k), t * spinK * k + i, st, t); return; }
    const spin = st === 'ghost' ? 0 : t * (st.startsWith('likely') ? 0.5 : spinK);
    drawTurbine(g, tb.x, WL, sb, tb.h, spin + i, st === 'likelyTide' || st === 'likelyTheirs' ? 'likely' : st, t);
    if (st === 'ours' || st === 'tidewright') { sc.lights.push({ x: tb.x - 4, y: WL - tb.h, r: 26, col: '#ff5a3c', a: 0.8 * (0.55 + 0.45 * Math.sin(t * 2.2 + i)), day: 0.3 }); sc.lights.push({ x: tb.x, y: WL - 8, r: 22, col: '#ffe2b0', a: 0.6, day: 0.2 }); }
    if (st === 'likelyTheirs') { g.save(); g.strokeStyle = rgba('#5b5568', 0.9); g.lineWidth = 1.4; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(tb.x - 2.6, WL - 2); g.lineTo(tb.x - 1.4, WL - tb.h + 4); g.moveTo(tb.x + 2.6, WL - 2); g.lineTo(tb.x + 1.4, WL - tb.h + 4); g.stroke(); g.restore(); }
    if (st === 'likely' || st === 'likelyTide') { g.save(); g.fillStyle = rgba(st === 'likelyTide' ? P.tidewright : P.ours, sc.pencil ? 0.6 : 0.85); g.fillRect(tb.x - 3.4, WL - 9, 6.8, 7); g.restore(); }
  });
  if (built && objs.turbines.length) drawFoundations(g, sc, t, ours, clamp((rise - 0.2) / 0.6));
  const mt = A.contract(state, 'vesper-maint');
  if (mt && mt.status === 'active' && objs.turbines.length) { const k = rise; if (k > 0.3) { g.save(); g.globalAlpha = smooth(0.3, 0.7, k); const cx = objs.turbines[1].x + 30; drawVessel(g, cx, WL + Math.sin(t * 1.5) * 0.8, 'ctv', { face: -1, scale: 1.1 }); g.restore(); drawWake(g, cx, -1, WL, 0.5); sc.lights.push({ x: cx, y: WL - 12, r: 20, col: '#fff2d0', a: 0.7, day: 0.1 }); } }
  const hs = A.contract(state, 'halde-shipping');
  if (objs.cargo) { g.save(); const active = hs.status === 'active'; const cx = objs.cargo.x + Math.sin(t * 0.05) * 6; drawVessel(g, cx, WL - 4, 'cargo', { ghost: !active, alpha: active ? 0.55 : 0.28, scale: 0.42, face: 1 }); g.restore(); if (active) sc.lights.push({ x: cx + 40, y: WL - 22, r: 14, col: '#fff4d6', a: 0.6, day: 0 }); }
  const pp = A.contract(state, 'tidewatch-port');
  if (pp) { g.save(); drawVessel(g, objs.pilot.x, WL - 1, 'pilot', { ghost: true, alpha: 0.95, scale: 1 }); g.restore(); }
  const cc = A.contract(state, 'corran-cable');
  if (objs.cable) {
    const won = cc.status === 'won', bidding = cc.bidders.includes('player');
    // the route: a cable laid on the floor where it is won, a faint survey line of marker floats where it is only bid
    g.save(); g.lineWidth = won ? 2.4 : 1.2; g.strokeStyle = won ? '#e9edf0' : rgba('#cfe0ea', bidding ? 0.5 : 0.3); if (!won) g.setLineDash([2, 7]);
    g.beginPath(); for (let x = objs.cable.x0; x <= objs.cable.x1; x += 4) { const y = Math.min(SEC.H - 6, sc.seabedAt(x) - 3); x === objs.cable.x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
    g.setLineDash([]); g.restore();
  }
}

// ---------- the race, as instruments in the water ----------
// Each open matter hangs from the client's own structure: the met mast on the Banks, a pillar
// buoy on the Strait and over the trench. The client's mark is a lit float moored at the depth
// that clears the matter. Every contender pays out one weighted line: the deeper lead knows
// more, and the lead in front is lit. One lead per contender, one encoding: depth.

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
    const v = cur.vesper, vi = ink.vesper; const end = (r) => r.oursAtDeadline ? r.oursAtDeadline[0] : last(r.ours); const tideEnd = (r) => r.oursAtDeadline ? r.oursAtDeadline[1] : last(r.tide);
    // PRESENTATION-ONLY: our one lead hangs at the figure that decides the bid. The sim qualifies the bid
    // on Bedrock and Tidewatch both reaching the bar, then compares Bedrock with Abyssal: so the lead
    // shows Tidewatch while Tidewatch falls short of the bar, and Bedrock otherwise.
    const tideFails = (r) => { const tv = tideEnd(r); return tv != null && tv < r.bar; };
    const dec = tideFails(v) ? 'tide' : 'bed'; const decOf = (r) => tideFails(r) ? tideEnd(r) : end(r);
    const band = dec === 'bed' && v.lowOurs.length && Math.abs(last(v.lowOurs) - last(v.highOurs)) > 0.004;
    const nowBed = v.ours[0].v, nowTide = v.tide.length ? v.tide[0].v : null;
    const d = { id: 'vesper', x: objs.mast.x, kind: 'mast', need: v.bar, scale: 'acc', date: v.deadline, name: 'Vesper bid', winner: v.outcome === 'good' ? 'ours' : v.outcome === 'bad' && v.theirsMid != null && v.theirsMid >= v.bar ? 'abyssal' : null, pencil: !!pen,
      bed: end(v), tide: tideEnd(v), dec,
      lines: [
        { who: 'ours', dx: -26, now: dec === 'tide' ? nowTide : nowBed, at: decOf(v), lo: band ? last(v.lowOurs) : null, hi: band ? last(v.highOurs) : null, inkAt: pen ? decOf(vi) : null, name: dec === 'tide' ? 'Tidewatch' : 'Bedrock' },
        { who: 'abyssal', dx: 26, now: v.abyssal.length ? v.abyssal[0].v : null, at: v.theirsMid, lo: v.theirsLow, hi: v.theirsHigh, name: 'Abyssal' } ] };
    d.markY = markYOf(d); out.push(d);
  }
  const hs = A.contract(state, 'halde-shipping'); const h = cur.halde;
  if (h && hs.status === 'active' && h.renews >= state.turn && h.renews <= state.turn + 8 && objs.haldeBuoy) {
    const lines = [{ who: 'ours', dx: -20, now: h.ours[0].v, at: last(h.ours), name: 'Tidewatch', inkAt: pen && ink.halde ? last(ink.halde.ours) : null }];
    if (h.abyssalThere && h.offer != null) lines.push({ who: 'abyssal', dx: 20, now: null, at: h.offer, name: 'Abyssal' });
    const d = { id: 'halde', x: objs.haldeBuoy.x, kind: 'buoy', col: '#1f6f5a', need: h.bar, scale: 'acc', date: h.renews, name: 'Halde renewal', winner: h.outcome === 'good' ? 'ours' : h.outcome === 'bad' && h.offer != null ? 'abyssal' : null, lost: h.outcome === 'bad', pencil: !!pen, lines };
    d.markY = markYOf(d); out.push(d);
  }
  const cc = A.contract(state, 'corran-cable'); const c = cur.corran;
  if (c && ['open', 'bidding'].includes(cc.status) && objs.corranBuoy && c.deadline <= state.turn + 8) {
    const d = { id: 'corran', x: objs.corranBuoy.x, kind: 'buoy', col: '#c9a227', need: c.bar, scale: 'cov', date: c.deadline, name: 'Corran cable', bidding: c.bidding, winner: c.bidding && last(c.ours) >= c.bar ? 'ours' : null, pencil: !!pen,
      lines: [{ who: c.bidding ? 'ours' : 'idle', dx: -20, now: c.ours[0].v, at: last(c.ours), name: c.bidding ? 'our soundings' : 'not bidding' }, { who: 'meridian', dx: 20, now: c.meridian[0]?.v, at: last(c.meridian), name: 'Meridian' }] };
    d.markY = markYOf(d); out.push(d);
  }
  for (const gr of (cur.generic || [])) { const r = objs.regions.find(x => x.id === gr.region); if (!r) continue;
    const d = { id: 'g-' + gr.id, x: r.x + 40, kind: 'buoy', col: '#c9a227', need: 0, scale: 'acc', date: gr.date, name: gr.name, winner: last(gr.ours) >= 0 ? 'ours' : null, lines: [{ who: 'ours', dx: -12, now: gr.ours[0].v, at: last(gr.ours), name: 'margin' }] };
    d.markY = markYOf(d); out.push(d); }
  return out;
}
// the month that decides a matter runs its lines to the figures the sim reports, then the winner's flag
function resolvedDevice(f, tl, sc) {
  const e = (tl.events || []).find(ev => ev.kind === 'contract' && ((f.id === 'vesper' && ev.contract === 'vesper-wind') || (f.id === 'halde' && ev.contract === 'halde-shipping') || (f.id === 'corran' && ev.contract === 'corran-cable')));
  const d = { ...f, lines: f.lines.map(l => ({ ...l, lo: null, hi: null, inkAt: null })), resolving: true, pencil: false };
  if (e && f.id === 'vesper') { if (e.ours) d.lines[0].at = f.dec === 'tide' ? e.ours[1] : e.ours[0]; d.lines[1].at = e.theirs ?? d.lines[1].at; d.winner = e.severity === 'good' ? 'ours' : 'abyssal'; }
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

// ---------- the sky layer: drawn in screen units, after the world (no parallax) ----------
function drawDevice(g, sc, d, t) {
  const WL = SEC.WL; const x = d.x; const alpha = d.fade ?? 1; if (alpha <= 0.01) return;
  g.save(); g.globalAlpha = alpha;
  let topY;
  if (d.kind === 'mast') { topY = drawMast(g, x, WL, sc.seabedAt(x), { t, arm: 30 }).armY; sc.lights.push({ x, y: WL - 90, r: 18, col: '#ff6a4a', a: 0.7 * (0.5 + 0.5 * Math.sin(t * 1.9)), day: 0.2 }); }
  else { topY = drawPillarBuoy(g, x, WL, d.col, t); sc.lights.push({ x, y: topY - 10, r: 34, col: d.col === '#1f6f5a' ? '#7dffb8' : '#ffe08a', a: 0.85 * (0.35 + 0.65 * Math.max(0, Math.sin(t * 2.4 + x))), day: 0.35 });
    const arm = Math.max(...d.lines.map(l => Math.abs(l.dx))) + 3; g.strokeStyle = rgba('#26313a', 0.85); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - arm, topY + 3); g.lineTo(x + arm, topY + 3); g.stroke(); topY += 3; }
  d.top = { x, y: topY - 8 };
  // the client's mark: a lit float moored at the depth that clears the matter
  const my = d.markY; drawMarkFloat(g, sc, x, my, t, d.resolving ? (d.flash || 0) : 0);
  d.mark = { x0: x - 10, x1: x + 10, y: my };
  for (const l of d.lines) {
    if (l.at == null) continue;
    const lx = x + l.dx; const yAt = lineY(sc, d, l.at, l.dx); const yNow = l.now != null ? Math.min(yAt, lineY(sc, d, l.now, l.dx)) : WL;
    const swing = Math.sin(t * 0.7 + l.dx) * 1.2; const lxa = lx + swing;
    g.lineCap = 'round';
    g.strokeStyle = rgba('#26313a', 0.8); g.lineWidth = 1; g.beginPath(); g.moveTo(lx, topY); g.lineTo(lx, WL); g.stroke();
    // the line in the water: paid out to today's depth, then what the coming moons add
    g.strokeStyle = rgba('#eef6f6', 0.85); g.lineWidth = 1.2; g.beginPath(); g.moveTo(lx, WL); g.lineTo(lerp(lx, lxa, 0.5), yNow); g.stroke();
    if (yAt > yNow + 1) { const pen = d.pencil && l.who === 'ours'; g.strokeStyle = pen ? rgba('#c6ccd3', 0.95) : rgba('#eef6f6', 0.6); g.lineWidth = 1.1; g.setLineDash(pen ? [4, 3] : [2, 2]); g.beginPath(); g.moveTo(lerp(lx, lxa, 0.5), yNow); g.lineTo(lxa, yAt - 16); g.stroke(); g.setLineDash([]); }
    // B: where the guess could land: the lead's two outer reaches, faint
    if (l.lo != null && l.hi != null) { for (const v of [l.lo, l.hi]) { const yy = lineY(sc, d, v, l.dx); if (Math.abs(yy - yAt) > 3) drawLeadShape(g, lxa, yy, l.who, { ghost: true }); } }
    if (l.inkAt != null && Math.abs(lineY(sc, d, l.inkAt, l.dx) - yAt) > 3) drawLeadShape(g, lxa, lineY(sc, d, l.inkAt, l.dx), l.who, { ghost: true, inkGhost: true });
    const win = d.winner === l.who;
    drawLeadShape(g, lxa, yAt, l.who, { lit: win, flash: d.flash || 0, pencil: d.pencil && l.who === 'ours' });
    if (win) sc.lights.push({ x: lxa, y: yAt - 6, r: 40, col: l.who === 'ours' ? '#ffb48a' : '#cfc6f0', a: 0.8, day: 0.4 });
    l.y = yAt; l.x = lx;
  }
  g.restore();
}
// a pillar buoy: the float a line hangs from where there is no mast; its light flashes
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
    const gone = r.id === 'tidewright' && sc.objs.tideGhost; // a pencilled trade sends her to the Banks: here she is only a memory
    drawVessel(g, r.x, WL + bob, r.kind, { face: r.face, scale: r.scale || 1, roll: Math.sin(t * 0.8 + r.x) * 0.012, alpha: gone ? 0.3 : 1 });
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
    if (o.offcut) { // a hull of ours off this cut: small on the horizon, on its bearing
      g.save(); g.globalAlpha = 0.55; drawVessel(g, o.x, WL - 6, 'survey', { face: o.x > 960 ? -1 : 1, scale: 0.36 }); g.restore();
      sc.lights.push({ x: o.x, y: WL - 14, r: 12, col: '#fff2d0', a: 0.6, day: 0 }); continue; }
    if (o.kind === 'swarm') {
      g.save();
      for (let i = 0; i < 5; i++) {
        const span = o.x1 - o.x0; if (span < 40) break; const px = o.x0 + ((i / 5) * span + t * 4) % span;
        const saw = Math.abs(((px * 0.05 + i) % 2) - 1); const y = WL + 18 + saw * 42;
        drawGlider(g, px, y, (Math.abs(((px * 0.05 + 0.02 + i) % 2) - 1) > saw ? 0.5 : -0.5), 1);
      }
      g.restore(); continue;
    }
    if (o.kind === 'auv') {
      const lost = v.status === 'lost';
      g.save(); if (lost) g.globalAlpha = 0.35;
      const ax = o.x + Math.sin(t * 0.7) * 3, ay = o.y + Math.sin(t * 1.3) * 2;
      if (!lost) { // its own lamp: the only light this deep
        const gl = g.createRadialGradient(ax - 14, ay + 4, 0, ax - 14, ay + 30, 90); gl.addColorStop(0, rgba('#e9fbff', 0.5)); gl.addColorStop(1, rgba('#e9fbff', 0));
        g.fillStyle = gl; g.beginPath(); g.moveTo(ax - 14, ay); g.lineTo(ax - 80, ay + 90); g.lineTo(ax + 40, ay + 90); g.closePath(); g.fill();
        sc.lights.push({ x: ax - 12, y: ay + 2, r: 30, col: '#dff6ff', a: 0.9, day: 0.6 }); }
      drawAUV(g, ax, ay, 1.25, { tilt: 0.05 });
      if (sc.pencil && sc.pencil.kind === 'recall' && sc.pencil.vessel === v.id) { g.setLineDash([4, 4]); g.strokeStyle = rgba('#d9dee3', 0.9); g.lineWidth = 1.4; g.beginPath(); g.moveTo(o.x, o.y - 10); g.quadraticCurveTo(o.x - 60, (o.y + WL) / 2, o.x - 140, WL + 10); g.stroke(); g.setLineDash([]); }
      g.restore(); continue;
    }
    let x = hullX(o, tl); let face = 1; let moving = false;
    if (tl && Math.abs(x - o.x) > 1) { face = o.xTo < o.x ? -1 : 1; if (tl.p < 0.42) { drawWake(g, x, face, WL); moving = true; } }
    else if (o.xTo !== o.x && (A.decidedNow(state) || (state.actionsThisTurn || []).length)) face = o.xTo < o.x ? -1 : 1;
    if (!tl && o.v.id === 'petrel' && A.decidedNow(state) !== 'A' && !(state.actionsThisTurn || []).some(a => a.vessel === 'petrel')) face = 1;
    const bob = Math.sin(t * 1.3 + o.x * 0.1) * 0.9;
    const isPetrel = v.id === 'petrel';
    const auvs = isPetrel ? state.fleet.filter(f => f.carrier === 'petrel' && f.status === 'aboard').length : 0;
    const surveying = v.status === 'surveying' && (!tl || tl.p > 0.4);
    const idle = !moving && (v.status === 'in-port' || v.status === 'idle');
    const castY = isPetrel && surveying && v.task && v.task.domain === 'currents' && !(sc.pencil && sc.pencil.kind === 'route') ? Math.min(sc.seabedAt(x - 56 * face) - 8, WL + 420) : null;
    if (idle) { if (o.v0 && A.vesselPos(sc.start, o.v0)?.docked) drawMoored(g, sc, x, WL); else drawAnchored(g, sc, x, face, WL, t); }
    if (surveying && !moving) drawWorkingWater(g, x, face, WL, t);
    drawVessel(g, x, WL + bob, 'survey', { face, roll: Math.sin(t * 0.9 + o.x) * 0.015, auvs, cast: castY != null ? castY - WL : null, idle });
    if (v.status === 'maintenance') drawGantry(g, x, WL);
    if (castY != null) drawProfileTicks(g, x - 56 * face, WL + 6, castY);
    // lights: a masthead light on every hull; work lamps where she is working
    sc.lights.push({ x: x + 6 * face, y: WL - 44, r: 16, col: '#fffbe8', a: 0.9, day: 0 });
    if (surveying) sc.lights.push({ x: x - 40 * face, y: WL - 18, r: 60, col: '#ffe7b8', a: 0.8, day: 0.15 });
    o.drawX = x;
  }
}
function drawMoored(g, sc, x, WL) { // alongside the quay under the headland: two lines ashore, nothing turning
  const qx = sc.objs.coastX + 8; g.save(); g.strokeStyle = rgba('#20282e', 0.8); g.lineWidth = 1.1;
  g.beginPath(); g.moveTo(x - 54, WL - 9); g.quadraticCurveTo((x - 54 + qx) / 2, WL - 2, qx, WL - 6); g.moveTo(x + 50, WL - 10); g.quadraticCurveTo((x + qx) / 2, WL + 2, qx, WL - 4); g.stroke();
  g.fillStyle = '#20282e'; g.beginPath(); g.arc(x + 20, WL - 40, 3.4, 0, Math.PI * 2); g.fill(); g.restore();
}
// an idle hull swings to its anchor: the chain runs down to the seabed, a black ball at the forestay
function drawWake(g, x, face, WL, a = 1) { g.save(); g.lineCap = 'round';
  for (let k = 0; k < 4; k++) { g.strokeStyle = rgba('#ffffff', (0.85 - k * 0.15) * a); g.lineWidth = 1.6 - k * 0.25; g.beginPath(); g.moveTo(x - face * 56, WL - 1 + k * 0.6); g.quadraticCurveTo(x - face * (100 + k * 40), WL + 1 + k * 1.6, x - face * (150 + k * 60), WL + k * 2.4); g.stroke(); }
  g.fillStyle = rgba('#ffffff', 0.7 * a); g.beginPath(); g.ellipse(x + face * 58, WL - 1, 7, 2.2, 0, 0, Math.PI * 2); g.fill(); g.restore(); }

// ---------- the player's pencil (graphite) and ink (vermilion): what an order would do, in the world ----------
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
  // the current profiler on its wire: a line down from the A-frame and the instrument cage near the floor
  g.save(); g.strokeStyle = rgba('#eef6f6', 0.7); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1 - 10); g.stroke();
  g.fillStyle = '#d9e0e3'; g.strokeStyle = '#2a333a'; g.lineWidth = 1; g.beginPath(); g.roundRect(x - 5, y1 - 12, 10, 12, 2); g.fill(); g.stroke();
  g.fillStyle = P.ours; g.fillRect(x - 5, y1 - 8, 10, 2.5);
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
  const petrel = objs.fleet.find(o => o.v.id === 'petrel' && !o.offcut);
  const penRoute = pen && pen.kind === 'route';
  const routeTo = penRoute ? objs.petrelDest : (petrel && petrel.xTo !== petrel.x && !tl ? petrel.xTo : null);
  if (petrel && routeTo != null) {
    const inked = !penRoute; const col = inked ? P.ours : '#d4d9de';
    g.save(); g.strokeStyle = col; g.lineWidth = inked ? 2.2 : 1.6; g.setLineDash(inked ? [] : [5, 5]);
    const y = WL - 6; const dir = Math.sign(routeTo - petrel.x);
    g.beginPath(); g.moveTo(petrel.x + 50 * dir, y); g.lineTo(routeTo - 70 * dir, y); g.stroke(); g.setLineDash([]);
    const ax = routeTo - 70 * dir; g.beginPath(); g.moveTo(ax, y); g.lineTo(ax - dir * 10, y - 6); g.moveTo(ax, y); g.lineTo(ax - dir * 10, y + 6); g.stroke(); g.restore();
    // Petrel where the order puts her, her work lamp lit, its light reaching the floor she would sound
    const reach = sc.sec.plumbs.filter(p => p.pencil || (inked && p.region === 'vesper' && p.fresh)).map(p => p.x);
    drawKnowledgeReach(g, sc, reach, inked ? '#ffeccc' : '#e3f3ff', inked ? 0.5 : 0.45);
    drawLampCone(g, sc, routeTo - 40 * dir, inked ? '#ffe3b4' : '#eef8ff', inked ? 0.9 : 0.8);
    drawFloorReach(g, sc, reach.map(x => ({ x })), inked ? '#fff0cf' : '#eef8ff', inked ? 0.6 : 0.55);
    drawVessel(g, routeTo, WL, 'survey', { pencil: !inked, inked, pencilColor: inked ? P.ours : '#34404c', face: dir, alpha: 0.95 });
    sc.lights.push({ x: routeTo - 40 * dir, y: WL - 18, r: 60, col: '#ffe7b8', a: 0.8, day: 0.2 });
  }
  if (pen && !tl) { const pg = sc.sec.grabs.filter(gr => gr.pencil).slice(0, 7);
    g.save(); g.strokeStyle = rgba('#d4d9de', 0.75); g.lineWidth = 1; g.setLineDash([3, 3]);
    for (const gr of pg) { const sy = sc.seabedAt(gr.x); g.beginPath(); g.moveTo(gr.x, WL + 2); g.lineTo(gr.x, sy - 10); g.stroke(); }
    g.setLineDash([]); g.restore(); }
  const pb = pen ? pen.pb : ((A.decidedNow(state) || (state.actionsThisTurn || []).length) ? sc.ink : null);
  if (pb && !tl) {
    const probe = pb.events.some(e => e.kind === 'rival' && /Halde/.test(e.text) && /Abyssal/.test(e.text));
    if (probe && !A.rival(state, 'abyssal').movedOnHalde) { const p = A.stationFor('abyssal', 'halde'); const q = project(sc.b, p.x, p.y); if (Math.abs(q.d) < 30) { const x = sc.sec.X(q.s); drawVessel(g, x, WL, 'abyssal', { pencil: true, pencilColor: '#9a92b4', face: -1, scale: 0.62 }); objs.abyssalGhost = { x }; } }
  }
  // B: the leased bays light, and the model's guess reaches the Banks floor as a cold light
  const lease = (pen && pen.kind === 'lease') || (state.gpu.blocks.length > 0 && A.contract(state, 'vesper-wind').status === 'bidding');
  if (lease && !tl) { const sp = sc.sec.spans.find(s => s.id === 'vesper'); if (sp) drawGuessLight(g, sc, sc.sec.X(sp.s0), sc.sec.X(sp.s1), pen ? 0.8 : 0.6); }
  // C: Tidewright's workboat at the Banks taking samples for us, its lamp on the floor
  const trade = (pen && pen.kind === 'trade') || (state.partnerships || []).some(p => p.rival === 'tidewright' && p.since === state.turn);
  if (trade && !tl) { const sp = sc.sec.spans.find(s => s.id === 'vesper'); if (sp) { const x = sc.sec.X(lerp(sp.s0, sp.s1, 0.62)); objs.tideGhost = { x };
    const reach = []; for (let xx = x - 150; xx <= x + 170; xx += 14) reach.push(xx);
    drawKnowledgeReach(g, sc, reach, '#d8ffe8', 0.62);
    drawLampCone(g, sc, x + 10, '#d2ffe4', 0.8); drawFloorReach(g, sc, reach.filter((_, i) => i % 2 === 0).map(x => ({ x })), '#dcffe9', 0.55);
    drawVessel(g, x, WL, 'workboat', { pencil: !!pen, inked: !pen, pencilColor: pen ? '#1f5a40' : P.tidewright, face: -1, scale: 1.15 });
    sc.lights.push({ x: x + 10, y: WL - 14, r: 50, col: '#d8ffe8', a: 0.7, day: 0.2 }); } }
}
// a work lamp's cone down through the water to the floor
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
function drawTime(g, sc, t, w2s, grade = 0) {
  const { state } = sc; const tl = sc.tl; const turn = state.turn; const app = sc.app;
  const moonAt = tl ? lerp(tl.fromTurn, turn, easeOut(tl.p)) : turn;
  ARC.now = moonAt; const night = smooth(0.25, 0.8, grade);
  drawMoonArc(g, turn, { moonAt, t, night });
  const R = sc.races; const cur = R ? (R.pencil || R.ink) : null;
  if (cur && cur.runway && cur.runway.length) {
    const rw = cur.runway; let dry = rw[0].dry;
    if (tl && tl.fromScene && tl.fromScene.races) { const f = (tl.fromScene.races.pencil || tl.fromScene.races.ink).runway[0].dry; dry = lerp(f, dry, smooth(0.3, 0.8, tl.p)); }
    drawRunway(g, moonAt, dry, { off: -11, w: 4 });
    if (R.pencil && !tl) { const base = R.ink.runway[0]; if (Math.abs(base.dry - dry) > 0.05) drawRunway(g, Math.min(base.dry, dry), Math.max(base.dry, dry), { off: -11, alpha: 0.6, dash: [3, 4], noCap: base.dry < dry, col: base.dry > dry ? P.warn : P.ours, w: 4 }); }
    const vw = A.contract(state, 'vesper-wind'); const v = cur.vesper;
    if (!tl && vw.status === 'bidding' && v && v.outcome === 'good') { const k = rw.findIndex(f => f.t === v.deadline); if (k > 0) drawRunway(g, Math.max(dry, v.deadline), rw[k].dry, { off: -11, alpha: 0.6, dash: [6, 5], w: 4 }); }
  }
  // deadline pendants: a small lead hung under each dated moon. Lit when we are projected to take the
  // matter, dark and hanging lower when we are not. A fine thread ties each pendant to its instrument.
  sc.objs.pendants = [];
  if (!tl) for (const d of (sc.objs.devices || [])) {
    const p = moonPos(d.date); const ours = d.lines.find(l => l.who === 'ours'); const good = d.winner === 'ours';
    const gate = app && app.gate && app.gate.matter === d.id && app.gate.turn === turn; const hov = app && (app.hover === 'pendant-' + d.id || app.hover === 'bid-' + d.id);
    const now = performance.now();
    const ang = gate ? 0.5 * Math.sin(t * 4.2) * Math.max(0.25, Math.exp(-(now - app.gate.t0) / 3000)) : 0.05 * Math.sin(t * 1.1 + d.date);
    const L = ours && !good ? 38 : 28; const bx = p.x + Math.sin(ang) * L, by = p.y + 6 + Math.cos(ang) * L;
    // the tie: a fine thread from the pendant down to the instrument it stands for
    if (w2s && d.top) { const q = w2s(d.top.x, d.top.y); const mx = (bx + q.x) / 2, my = Math.max(by, q.y) + 40;
      g.save(); g.strokeStyle = rgba(night > 0.5 ? '#e8eef5' : '#2b3946', gate || hov ? 0.6 : 0.2); g.lineWidth = gate || hov ? 1.3 : 1; g.beginPath(); g.moveTo(bx, by + 2); g.quadraticCurveTo(mx, my, q.x, q.y); g.stroke(); g.restore(); }
    g.save(); g.strokeStyle = rgba(night > 0.5 ? '#e8eef5' : '#26313a', 0.75); g.lineWidth = 1; g.beginPath(); g.moveTo(p.x, p.y + 5); g.lineTo(bx, by - 18); g.stroke(); g.restore();
    if (ours) drawLeadShape(g, bx, by, good ? 'ours' : 'abyssal', { lit: good || gate });
    else { g.save(); g.fillStyle = rgba('#5d6a79', 0.8); g.beginPath(); g.arc(bx, by - 8, 3.5, 0, Math.PI * 2); g.fill(); g.restore(); }
    if (gate) { g.save(); g.strokeStyle = rgba(P.ours, 0.55 + 0.35 * Math.sin(t * 5)); g.lineWidth = 2; g.beginPath(); g.arc(bx, by - 8, 16, 0, Math.PI * 2); g.stroke(); g.restore(); }
    sc.objs.pendants.push({ id: d.id, x: bx, y: by, top: p.y, date: d.date, good });
  }
  const ready = !!(state.actionsThisTurn && state.actionsThisTurn.length) || !!A.decidedNow(state);
  const m = drawMoon(g, moonAt, { hold: sc.app.hold || 0, ready: (ready || !!sc.pencil) && !tl, t, phase: tl ? tl.p : 0, night });
  sc.objs.moonDisc = m;
  sc.objs.stayGrip = null;
  const stay = sc.pencil && sc.pencil.kind === 'route' ? sc.pencil.stay : inkedRouteStay(state, sc.app);
  if (stay && !tl) { const a = moonPos(turn), b = moonPos(turn + stay); const ink = !(sc.pencil && sc.pencil.kind === 'route');
    g.save(); g.strokeStyle = ink ? P.ours : P.ink2; g.lineWidth = 6; g.lineCap = 'round'; g.globalAlpha = 0.4;
    g.beginPath(); for (let m2 = turn; m2 <= turn + stay + 1e-6; m2 += 0.1) { const p = moonPos(m2); m2 === turn ? g.moveTo(p.x, p.y + 14) : g.lineTo(p.x, p.y + 14); } g.stroke(); g.globalAlpha = 1;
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
  const co = A.companyLine(state); const tl = sc.tl; const lens = sc.app && sc.app.lens; const app = sc.app || {};
  if (tl) return out;
  const z = sc.camZ || 1; const focus = app.focusMatter ? app.focusMatter.id : null;
  // the dated matters: their figures are shown on the instrument that is held (hovered, or cut to from its pendant)
  for (const d of deviceData(sc)) {
    const held = app.hover === 'bid-' + d.id || app.hover === 'pendant-' + d.id || focus === d.id || lens === 'models' && d.id === 'vesper';
    if (!held) continue;
    const c = d.id === 'vesper' ? A.contract(state, 'vesper-wind') : d.id === 'halde' ? A.contract(state, 'halde-shipping') : d.id === 'corran' ? A.contract(state, 'corran-cable') : A.contract(state, d.id.slice(2));
    const need = c ? A.needsText(state, c) : '';
    const verb = d.id === 'halde' ? 'renews if' : d.id === 'corran' && !d.bidding ? 'not bidding ·' : 'needs';
    const top = d.kind === 'mast' ? WL - 96 : WL - 40;
    L({ id: 'bd-' + d.id, html: `<b>${d.name}</b> <span class="sub">moon ${d.date}</span><br><span class="sub">${verb} ${need}</span>`, x: d.x - 34, y: top, anchor: 'br', pri: 97, force: true, alts: [[0, -30, 'br'], [68, -30, 'bl']] });
    for (const l of d.lines) { if (l.at == null) continue;
      const y = lineY(sc, d, l.at, l.dx); const left = l.dx < 0; const v = d.scale === 'cov' ? pct(l.at) : l.lo != null ? `${Math.round(Math.min(l.lo, l.hi) * 100)}–${pct(Math.max(l.lo, l.hi))}` : pct(l.at);
      const extra = d.id === 'vesper' && l.who === 'ours' ? ` <span class="sub">${d.dec === 'tide' ? `Bedrock ${pct(d.bed)}` : `Tidewatch ${pct(d.tide)}`}</span>` : '';
      const nm = l.who === 'ours' ? `<b class="o">${l.name} ${v}</b>${extra}` : `<b>${l.name}</b> ${v}`;
      L({ id: `bl-${d.id}-${l.who}`, html: nm, x: d.x + l.dx + (left ? -16 : 16), y: y - 8, anchor: left ? 'r' : 'l', pri: 96, force: true, alts: [[0, 18, left ? 'r' : 'l'], [0, -18, left ? 'r' : 'l']] }); }
  }
  // regions: proper names on the water, italic. At home only the two the month turns on.
  const home = !lens && z > 1.2;
  for (const r of objs.regions) {
    if (home && !(r.id === 'vesper' || r.id === 'halde')) continue;
    const reg = REGION[r.id]; const st = state.regions.find(x => x.id === r.id);
    const locked = st && !st.unlocked; const tierN = A.unlockTier(state, r.id);
    const pos = { shelf: [r.x - 40, WL + 240], vesper: [r.x - 30, WL + 150], halde: [r.x - 20, WL + 236], corran: [r.x + 60, WL + 230], ember: [r.x, WL + 90] }[r.id] || [r.x, WL + 40];
    L({ id: 'r-' + r.id, html: `<span class="wn">${reg.name}</span>${locked && tierN && !home ? `<br><span class="sub">opens at tier ${tierN}</span>` : ''}`, x: pos[0], y: pos[1], anchor: 't', pri: 90, force: home, cls: 'region', alts: [[0, 40, 't'], [0, -40, 't'], [50, 0, 't'], [-50, 0, 't'], [0, 90, 't']] });
  }
  const h = objs.hall;
  if (lens !== 'progression' && lens !== 'compute') L({ id: 'co', html: `<span class="co">${co.name}</span>`, x: h.x0 + 4, y: h.top - 20, anchor: 'bl', pri: 98, cls: 'on-stone', force: true, alts: [[0, -20, 'bl']] });
  // hulls and rivals are named when the camera is close, or on hover
  if (z >= 1.75 || lens === 'fleet') {
    for (const o of objs.fleet) { if (o.offcut || o.kind === 'swarm') continue; const v = o.v;
      const sub = v.status === 'surveying' && v.task ? `${v.task.domain} survey` : v.status === 'in-port' ? 'in port' : v.status === 'idle' ? 'idle' : v.status === 'maintenance' ? 'in refit' : v.status;
      L({ id: 'v-' + v.id, html: `<span class="wn">${v.name}</span> <span class="sub">${sub}</span>`, x: o.x, y: (o.kind === 'auv' ? o.y - 16 : WL - 62), anchor: 'b', pri: 60 }); }
    for (const r of objs.rivals) { if (r.far) continue; const nm = r.id.startsWith('abyssal') ? 'Abyssal' : r.id === 'tidewright' ? 'Tidewright' : 'Meridian'; L({ id: 'rv-' + r.id, html: `<span class="wn">${nm}</span>`, x: r.x, y: WL - 60, anchor: 'b', pri: 58 }); }
  }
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
  for (const f of o.fleet) if (f.kind === 'vessel' && !f.offcut) k.push({ x: f.x - 60, y: WL - 54, w: 120, h: 56 });
  { const p = o.fleet.find(f => f.kind === 'vessel' && f.v.id === 'petrel' && !f.offcut); const v = p && p.v;
    if (v && v.status === 'surveying' && v.task && v.task.domain === 'currents') { const cx = p.x - 56; k.push({ x: cx - 10, y: WL, w: 26, h: Math.min(sc.seabedAt(cx) - 8, WL + 420) - WL }); } }
  for (const r of o.rivals) k.push(r.far ? { x: r.x - 50, y: WL - 34, w: 100, h: 36 } : { x: r.x - 64, y: WL - 56, w: 128, h: 58 });
  if (o.mast) k.push({ x: o.mast.x - 36, y: WL - 96, w: 72, h: 96 });
  for (const d of deviceData(sc)) { const xs = d.lines.map(l => d.x + l.dx); const ys = d.lines.map(l => lineY(sc, d, l.at, l.dx) || WL); k.push({ x: Math.min(...xs) - 12, y: WL - 40, w: Math.max(...xs) - Math.min(...xs) + 24, h: Math.max(d.markY + 10, ...ys) + 8 - WL + 40 }); }
  const h = o.hall; k.push({ x: h.x0, y: h.top - 10, w: h.x1 - h.x0, h: h.bayH + 14 });
  { const vw = A.contract(sc.state, 'vesper-wind'); if (vw && (vw.status === 'won' || vw.status === 'lost')) for (const tb of o.turbines) k.push({ x: tb.x - 5, y: WL - tb.h, w: 10, h: sc.seabedAt(tb.x) - WL + tb.h }); }
  return k;
}

export function drawGrade(g, sc, t, grade) {
  const L = sc.lights || []; if (!L.length) return;
  const night = smooth(0.12, 0.7, grade);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const l of L) {
    const a = l.a * (l.day != null ? lerp(l.day, 1, night) : night); if (a < 0.01) continue;
    const gl = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r); gl.addColorStop(0, rgba(l.col, a)); gl.addColorStop(0.25, rgba(l.col, a * 0.35)); gl.addColorStop(1, rgba(l.col, 0));
    g.fillStyle = gl; g.beginPath(); g.arc(l.x, l.y, l.r, 0, Math.PI * 2); g.fill();
  }
  // the lantern's beam sweeps the water at night
  if (night > 0.05) { const o = sc.objs.lantern; const a = Math.sin(t * 0.5); const len = 1500; const x0 = o.x, y0 = o.y - 51;
    const dx = Math.cos(0.035 * a) * len, dy = Math.sin(0.035 * a) * len + 40; const gr = g.createLinearGradient(x0, y0, x0 + dx, y0 + dy); gr.addColorStop(0, rgba('#fff0c8', 0.5 * night * (0.6 + 0.4 * Math.abs(a)))); gr.addColorStop(1, rgba('#fff0c8', 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + dx, y0 + dy - 26); g.lineTo(x0 + dx, y0 + dy + 18); g.closePath(); g.fill(); }
  g.restore();
}

// the surface: a bright meniscus, the lantern's light along it, small waves, and the sun's glitter

function drawBirds(g, sc, t) {
  if ((sc.grade || 0) > 0.6) return; const WL = SEC.WL; const r = mulberry(404);
  g.save(); g.strokeStyle = rgba('#2e3b47', 0.75); g.lineWidth = 1.3; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const cx = 280 + r() * 900, cy = WL - 70 - r() * 80, R = 50 + r() * 90, sp = 0.08 + r() * 0.08;
    const a = t * sp + i * 2; const x = cx + Math.cos(a) * R, y = cy + Math.sin(a * 1.3) * 14; const f = Math.sin(t * 7 + i * 3) * 3.2; const s = 5 + r() * 2;
    g.beginPath(); g.moveTo(x - s, y - f * 0.6); g.quadraticCurveTo(x - s * 0.4, y - 2 - f * 0.3, x, y); g.quadraticCurveTo(x + s * 0.4, y - 2 - f * 0.3, x + s, y - f * 0.6); g.stroke(); }
  g.restore();
}

// ---------- the frontier: closed water is unknown geology behind a boom; it opens on screen ----------

function drawPillarBuoy(g, x, wl, col, t) {
  g.save(); const b = Math.sin(t * 1.3 + x) * 1.2; g.translate(x, wl + b);
  g.fillStyle = rgba(col, 0.4); g.beginPath(); g.ellipse(0, 3, 9, 4, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(-9, 0); g.quadraticCurveTo(-9, -6, -4, -8); g.lineTo(4, -8); g.quadraticCurveTo(9, -6, 9, 0); g.closePath(); g.fillStyle = col; g.fill();
  g.fillStyle = rgba('#000000', 0.18); g.fillRect(0, -8, 9, 8);
  g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-4, -8); g.lineTo(-2, -26); g.moveTo(4, -8); g.lineTo(2, -26); g.moveTo(-3.4, -16); g.lineTo(3.4, -16); g.stroke();
  g.fillStyle = '#26313a'; g.fillRect(-3, -30, 6, 4); g.fillStyle = '#fff6da'; g.beginPath(); g.arc(0, -32, 2.2, 0, Math.PI * 2); g.fill();
  g.restore(); return wl - 26;
}
// the client's mark: a small float on a mooring, lit from within

function drawMarkFloat(g, sc, x, y, t, flash = 0) {
  const sb = sc.seabedAt(x); const bob = Math.sin(t * 0.9 + x) * 1.2; const yy = y + bob;
  g.save();
  g.strokeStyle = rgba('#d9e6ea', 0.45); g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, yy + 6); g.quadraticCurveTo(x + 4, (yy + sb) / 2, x, sb - 1); g.stroke();
  g.fillStyle = rgba('#3a4146', 0.9); g.fillRect(x - 3, sb - 4, 6, 4);
  const gl = g.createRadialGradient(x, yy, 0, x, yy, 26 + 20 * flash); gl.addColorStop(0, rgba('#fff3c4', 0.7)); gl.addColorStop(1, rgba('#fff3c4', 0)); g.fillStyle = gl; g.beginPath(); g.ellipse(x, yy, 44 + 20 * flash, 14 + 8 * flash, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x, yy, 6, 0, Math.PI * 2); g.fillStyle = '#f7efcf'; g.fill(); g.strokeStyle = rgba('#7d6a3a', 0.8); g.lineWidth = 1; g.stroke();
  g.fillStyle = rgba('#c9a227', 0.9); g.fillRect(x - 6, yy - 1.2, 12, 2.4);
  g.restore();
  sc.lights.push({ x, y: yy, r: 30, col: '#fff0b8', a: 0.6, day: 0.3 });
}
// a sounding lead: a tapered weight on its line, painted in its owner's colour; the lead in front is lit

function drawLeadShape(g, x, y, who, o = {}) {
  const col = who === 'ours' ? P.ours : who === 'abyssal' ? '#4b4558' : who === 'meridian' ? '#55657a' : '#9aa3ab';
  g.save();
  if (o.ghost) g.globalAlpha *= o.inkGhost ? 0.5 : 0.32;
  if (o.lit && !o.ghost) { const r = 26 + 10 * (o.flash || 0); const gl = g.createRadialGradient(x, y - 6, 2, x, y - 6, r); gl.addColorStop(0, rgba(who === 'ours' ? '#ffd2b0' : '#e2dcff', 0.95)); gl.addColorStop(1, rgba(who === 'ours' ? '#ffd2b0' : '#e2dcff', 0)); g.fillStyle = gl; g.beginPath(); g.arc(x, y - 6, r, 0, Math.PI * 2); g.fill(); }
  const body = () => { g.beginPath(); g.moveTo(x - 2.6, y - 17); g.lineTo(x + 2.6, y - 17); g.lineTo(x + 5, y - 1.5); g.quadraticCurveTo(x, y + 3, x - 5, y - 1.5); g.closePath(); };
  body();
  if (o.pencil) { g.fillStyle = rgba(col, 0.35); g.fill(); g.setLineDash([2.5, 2]); g.strokeStyle = rgba('#d9dee3', 0.95); g.lineWidth = 1.2; g.stroke(); g.setLineDash([]); }
  else { g.fillStyle = col; g.fill(); const sh = g.createLinearGradient(x - 5, 0, x + 5, 0); sh.addColorStop(0, rgba('#ffffff', 0.35)); sh.addColorStop(0.45, rgba('#ffffff', 0)); sh.addColorStop(1, rgba('#000000', 0.3)); g.fillStyle = sh; g.fill(); g.strokeStyle = rgba('#141a1f', 0.7); g.lineWidth = 0.8; g.stroke(); }
  g.strokeStyle = rgba('#e9eef0', 0.9); g.lineWidth = 1.1; g.beginPath(); g.arc(x, y - 19, 2, 0, Math.PI * 2); g.stroke();
  if (o.lit && !o.ghost) { g.fillStyle = rgba('#fff6e6', 0.95); g.beginPath(); g.ellipse(x, y - 1, 3.2, 1.4, 0, 0, Math.PI * 2); g.fill(); }
  g.restore();
}

export function drawSkyLayer(g, sc, t, w2s, grade = 0) { drawTime(g, sc, t, w2s, grade); }

export function pendantHit(sc, x, y) { for (const p of (sc.objs.pendants || [])) if (Math.abs(x - p.x) < 13 && y > p.top + 4 && y < p.y + 10) return p.id; return null; }

// labels that live in the sky (screen units): the moon, the cash, the dated matter

export function skySpecs(sc, app) {
  const { state } = sc; const out = []; const tl = sc.tl; const turn = state.turn; const co = A.companyLine(state);
  if (tl) { const mp = moonPos(lerp(tl.fromTurn, turn, easeOut(tl.p))); out.push({ id: 'moon', html: `<span class="nm">Moon ${Math.min(turn, tl.fromTurn + 1)}</span>`, x: mp.x, y: mp.y - 34, anchor: 'b', pri: 100, sky: true }); return out; }
  const mp = moonPos(turn);
  const ready = !!A.decidedNow(state) || (state.actionsThisTurn || []).length > 0;
  const hint = sc.pencil ? 'hold the moon to ink this and let the month pass' : ready ? 'hold the moon to let the month pass' : null;
  out.push({ id: 'moon', html: `<span class="nm">Moon ${turn}</span> <span class="sub">of ${state.seasonLength}</span>${hint ? `<br><span class="hint">${hint}</span>` : ''}`, x: mp.x - 34, y: mp.y + 4, anchor: 'r', pri: 100, force: true, sky: true, alts: [[0, -26, 'r'], [0, 26, 'r']] });
  const R = sc.races && (sc.races.pencil || sc.races.ink);
  if (R) { const rw = R.runway[0]; out.push({ id: 'cash', html: `<b class="fig">${money(co.cash)}</b> <span class="sub">${rw.dry <= state.seasonLength ? `lasts to moon ${Math.floor(rw.dry)}` : 'beyond the season'}</span>`, x: mp.x + 30, y: mp.y - 27, anchor: 'bl', pri: 99, cls: 'cash', force: true, sky: true, alts: [[4, 49, 'tl'], [0, 64, 'tl']] }); }
  for (const p of (sc.objs.pendants || [])) {
    const show = p.id === 'vesper' || (app && (app.hover === 'pendant-' + p.id || (app.gate && app.gate.matter === p.id)));
    if (!show) continue; const d = (sc.objs.devices || []).find(x => x.id === p.id);
    out.push({ id: 'pd-' + p.id, html: `<b>${d ? d.name : p.id}</b>`, x: p.x, y: p.y + 8, anchor: 't', pri: 93, force: true, sky: true, alts: [[14, -10, 'l'], [-14, -10, 'r']] });
  }
  return out;
}

export function skyKeepouts(sc) {
  const k = []; const mp = moonPos(sc.state.turn);
  k.push({ x: mp.x - 28, y: mp.y - 28, w: 56, h: 56 });
  for (let m = 1; m <= sc.state.seasonLength; m += 0.3) { const q = moonPos(m); k.push({ x: q.x - 6, y: q.y - 14, w: 12, h: 18 }); }
  for (const p of (sc.objs.pendants || [])) k.push({ x: p.x - 8, y: p.top, w: 16, h: p.y - p.top + 6 });
  if (sc.objs.stayGrip) k.push({ x: sc.objs.stayGrip.x - 12, y: sc.objs.stayGrip.y - 12, w: 24, h: 24 });
  return k;
}
// figures: tabular digits, a narrow decimal point

export function money(v, d = 2) { const s = v.toFixed(d); const [a, b] = s.split('.'); return b ? `${a}<span class="dp">.</span>${b}M` : `${a}M`; }

function drawAnchored(g, sc, x, face, WL, t) {
  const bx = x + 48 * face; const sb = Math.min(sc.seabedAt(bx + 30 * face), WL + 260);
  g.save(); g.strokeStyle = rgba('#20282e', 0.75); g.lineWidth = 1.3; g.beginPath(); g.moveTo(bx, WL - 4); g.quadraticCurveTo(bx + 6 * face, (WL + sb) / 2, bx + 30 * face, sb - 1); g.stroke();
  g.fillStyle = '#20282e'; g.beginPath(); g.arc(x + 20 * face, WL - 40, 3.4, 0, Math.PI * 2); g.fill();
  g.strokeStyle = rgba('#20282e', 0.8); g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + 20 * face, WL - 36.6); g.lineTo(x + 20 * face, WL - 30); g.stroke();
  g.restore();
}
// a working hull holds station: a little white water at the stern from the thrusters

function drawWorkingWater(g, x, face, WL, t) {
  g.save(); for (let k = 0; k < 5; k++) { const ph = t * 1.7 + k * 1.3; const xx = x - face * (58 + k * 7 + Math.sin(ph) * 2); g.fillStyle = rgba('#ffffff', 0.55 - k * 0.09); g.beginPath(); g.ellipse(xx, WL + 0.5, 4 + k * 1.5, 1.3, 0, 0, Math.PI * 2); g.fill(); } g.restore();
}

function drawLampCone(g, sc, x, col, a) {
  const WL = SEC.WL; const sb = sc.seabedAt(x); const depth = Math.max(40, sb - WL); const w = Math.min(220, 40 + depth * 0.55);
  g.save(); g.clip(waterClip(sc)); g.globalCompositeOperation = 'screen';
  const gr = g.createLinearGradient(0, WL, 0, sb + 10); gr.addColorStop(0, rgba(col, 0.55 * a)); gr.addColorStop(0.7, rgba(col, 0.28 * a)); gr.addColorStop(1, rgba(col, 0.12 * a));
  g.fillStyle = gr; g.beginPath(); g.moveTo(x - 6, WL + 2); g.lineTo(x + 6, WL + 2); g.lineTo(x + w, sb + 10); g.lineTo(x - w, sb + 10); g.closePath(); g.fill();
  const pool = g.createRadialGradient(x, sb, 0, x, sb, w * 0.9); pool.addColorStop(0, rgba(col, 0.6 * a)); pool.addColorStop(1, rgba(col, 0)); g.fillStyle = pool; g.beginPath(); g.ellipse(x, sb, w * 0.95, 40, 0, 0, Math.PI * 2); g.fill();
  g.restore();
}
// where an order would sound, the floor would be lit: soft pools of light on the seabed

function drawFloorReach(g, sc, pts, col, a) {
  if (!pts.length) return; g.save(); g.globalCompositeOperation = 'screen';
  for (const p of pts) { const sb = sc.seabedAt(p.x); const gl = g.createRadialGradient(p.x, sb - 4, 0, p.x, sb - 4, 34); gl.addColorStop(0, rgba(col, a)); gl.addColorStop(1, rgba(col, 0)); g.fillStyle = gl; g.beginPath(); g.ellipse(p.x, sb - 4, 34, 22, 0, 0, Math.PI * 2); g.fill(); }
  g.restore();
}
// a model's guess: a cold, even light laid along the floor it would classify

function drawGuessLight(g, sc, x0, x1, a) {
  g.save(); g.globalCompositeOperation = 'screen'; g.lineJoin = 'round'; g.lineCap = 'round';
  g.clip(waterClip(sc));
  // the model's guess as a cold light standing on the Banks floor: brightest on the floor, gone a
  // long way short of the surface, because a guess is not a sounding
  for (let x = x0; x < x1; x += 8) { const sb = sc.seabedAt(x + 4); const top = Math.max(SEC.WL, sb - 330);
    const gr = g.createLinearGradient(0, sb, 0, top); gr.addColorStop(0, rgba('#d2f0ff', 0.85 * a)); gr.addColorStop(0.35, rgba('#b4e2ff', 0.5 * a)); gr.addColorStop(0.7, rgba('#a9dcff', 0.18 * a)); gr.addColorStop(1, rgba('#a9dcff', 0));
    const e = Math.min(1, (x - x0) / 90, (x1 - x) / 90); g.globalAlpha = Math.max(0, e); g.fillStyle = gr; g.fillRect(x, top, 9, sb - top + 2); }
  g.globalAlpha = 1;
  for (const [w, al] of [[190, 0.07], [160, 0.07], [132, 0.08], [106, 0.08], [82, 0.09], [60, 0.1], [40, 0.12], [22, 0.16], [9, 0.3]]) { g.strokeStyle = rgba('#bfe4ff', al * a); g.lineWidth = w; g.beginPath(); for (let x = x0; x <= x1; x += 6) { const y = sc.seabedAt(x) - 3; x === x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  g.restore();
}

// what an order would come to know, seen as light: where it would sound, daylight would reach the floor.
// Drawn as soft columns from the surface to the floor over every site the order would sound.
function drawKnowledgeReach(g, sc, xs, col, a) {
  if (!xs.length) return; const WL = SEC.WL; xs = xs.slice().sort((p, q) => p - q);
  const bands = []; let b0 = xs[0], b1 = xs[0]; for (const x of xs.slice(1)) { if (x - b1 > 46) { bands.push([b0, b1]); b0 = x; } b1 = x; } bands.push([b0, b1]);
  g.save(); g.clip(waterClip(sc)); g.globalCompositeOperation = 'screen';
  for (const [x0, x1] of bands) for (const [pad, al] of [[34, 0.35], [18, 0.4], [6, 0.45]]) {
    const L = x0 - pad, R = x1 + pad; let deep = 0; for (let x = L; x <= R; x += 8) deep = Math.max(deep, sc.seabedAt(x));
    const gr = g.createLinearGradient(0, WL, 0, deep); gr.addColorStop(0, rgba(col, a * al * 0.6)); gr.addColorStop(0.6, rgba(col, a * al)); gr.addColorStop(1, rgba(col, a * al * 1.2));
    g.fillStyle = gr; g.fillRect(L, WL, R - L, deep - WL + 2);
  }
  g.restore();
}

// measurement only (?mask=1): stone red, closed water green, the hall's lit rooms cut out of the stone
export function drawMask(g, sc) {
  const { sec } = sc; const N = sec.ss.length; const WL = SEC.WL; const o = sc.objs;
  g.save(); g.fillStyle = '#ff0000'; g.beginPath(); g.moveTo(-400, SEC.H + 400);
  for (let j = 0; j < N; j++) g.lineTo(sec.xs[j], sc.stoneY[j]); g.lineTo(SEC.W + 400, sc.stoneY[N - 1]); g.lineTo(SEC.W + 400, SEC.H + 400); g.closePath(); g.fill();
  g.fillStyle = '#ff0000'; g.fillRect(-400, sc.stoneY[0], sec.xs[0] + 400, SEC.H + 400);
  g.fillStyle = '#000000'; const h = o.hall; g.fillRect(h.x0, h.top - 10, h.x1 - h.x0, h.bayH + 14); for (const L of o.levels) if (L.open) g.fillRect(L.x0, L.y0, L.x1 - L.x0, L.h);
  const e = o.ember; if (e && e.locked) { g.fillStyle = '#00ff00'; g.beginPath(); g.moveTo(e.x0, WL); for (let x = e.x0; x <= SEC.W + 20; x += 6) g.lineTo(x, Math.min(sc.seabedAt(Math.min(x, SEC.W - 1)), SEC.H + 400)); g.lineTo(SEC.W + 20, WL); g.closePath(); g.fill(); }
  g.restore();
}

// A built farm in section: each foundation a monopile driven into the floor, a rock apron against
// scour, the array cable laid between them. Ours grows a reef and its cable is lit; theirs is graphite.
function drawFoundations(g, sc, t, ours, k) {
  if (k <= 0) return; const WL = SEC.WL; const tb = sc.objs.turbines;
  g.save(); g.globalAlpha = k; g.clip(waterClip(sc));
  // the array cable on the floor, pile to pile and on to the substation
  const pts = tb.map(o => o.x); if (sc.objs.mast) pts.unshift(sc.objs.mast.x + 6);
  pts.sort((p, q) => p - q);
  for (const [w, col] of ours ? [[9, rgba(P.ours, 0.22)], [2.4, P.ours]] : [[2, '#4b4558']]) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
    for (let x = pts[0]; x <= pts[pts.length - 1]; x += 5) { const y = sc.seabedAt(x) - 2; x === pts[0] ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  tb.forEach((o, i) => { const x = o.x, sb = sc.seabedAt(x); const r = mulberry(31 + i * 7);
    // pile: steel above, grown over below
    const gr = g.createLinearGradient(0, WL, 0, sb); gr.addColorStop(0, ours ? '#e4e6e0' : '#6a6577'); gr.addColorStop(0.25, ours ? '#b9c2bd' : '#585364'); gr.addColorStop(1, ours ? '#5f6d63' : '#3d3946');
    g.fillStyle = gr; g.fillRect(x - 4, WL, 8, sb - WL + 6); g.fillStyle = rgba('#ffffff', ours ? 0.35 : 0.08); g.fillRect(x - 3.4, WL, 1.6, sb - WL);
    // marine growth: mussel bands and plumose anemones on the lower pile
    if (ours) { // a fur of mussels on the lower pile, plumose anemones standing off it, weed near the light
      const y0 = WL + (sb - WL) * 0.22; g.fillStyle = rgba('#34404a', 0.85); g.fillRect(x - 5, y0, 10, sb - y0);
      for (let y = y0; y < sb - 3; y += 3) { const w = 1.5 + r() * 1.5; g.fillStyle = r() < 0.5 ? '#2a333c' : '#46525a'; g.fillRect(x - 5 - w * 0.5, y, w, 2.4); g.fillRect(x + 5 - w * 0.5, y + 1.5, w, 2.4); }
      for (let q = 0; q < 7; q++) { const y = lerp(y0 + 8, sb - 10, r()); const side = r() < 0.5 ? -1 : 1; const sw = Math.sin(t * 1.1 + y * 0.05) * 1.2;
        g.strokeStyle = rgba('#efe9dc', 0.85); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + side * 5, y); g.lineTo(x + side * 9 + sw, y - 3); g.stroke();
        g.fillStyle = rgba('#fbf5e8', 0.95); g.beginPath(); g.ellipse(x + side * 10 + sw, y - 4.5, 2.4, 1.8, 0, 0, Math.PI * 2); g.fill(); }
      for (let q = 0; q < 4; q++) { const yy = WL + 16 + q * 13; const side = q % 2 ? -1 : 1; g.strokeStyle = rgba('#7c8a45', 0.75); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + side * 4, yy);
        for (let s2 = 1; s2 <= 5; s2++) g.lineTo(x + side * (4 + s2 * 1.6) + Math.sin(t * 0.9 + s2 + q) * 1.6, yy + s2 * 4); g.stroke(); } }
    // the rock apron
    g.fillStyle = ours ? '#7b776a' : '#4a4652'; g.beginPath(); g.ellipse(x, sb + 2, 30, 9, 0, Math.PI, 0); g.fill();
    for (let q = 0; q < 9; q++) { const rx = x - 26 + q * 6.5, ry = sb - 1 - Math.sin(q / 8 * Math.PI) * 6; g.fillStyle = q % 2 ? (ours ? '#8f8a7b' : '#55505e') : (ours ? '#6b675b' : '#403c48'); g.beginPath(); g.ellipse(rx, ry, 4, 3, 0.3, 0, Math.PI * 2); g.fill(); }
    // ours is a reef: shoals hold station around the pile
    if (ours) for (let sch = 0; sch < 2; sch++) { const cy = lerp(WL + 50, sb - 30, sch ? 0.7 : 0.25), rx = 24 + sch * 6, ry = 9; const dir = sch ? -1 : 1;
      if (cy > sb - 20) continue; const lit = Math.exp(-sc.effDepth(x, Dy(cy)) / 200);
      for (let f = 0; f < 26; f++) { const a = hash2(f, i, sch) * Math.PI * 2 + t * 0.35 * dir, rr = 0.35 + 0.65 * Math.sqrt(hash2(i, f, 7 + sch));
        const px = x + Math.cos(a) * rx * rr, py = cy + Math.sin(a) * ry * rr; const fl = 0.5 + 0.5 * Math.sin(t * 2 + f);
        g.fillStyle = rgba(mix(sch ? '#b89a4a' : '#8ea3ad', '#fffaf0', lit * fl * 0.8), 0.9); const d2 = Math.sin(a) > 0 ? -dir : dir;
        g.beginPath(); g.ellipse(px, py, 2.8, 1.05, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(px - 2.5 * d2, py); g.lineTo(px - 4.4 * d2, py - 1.4); g.lineTo(px - 4.4 * d2, py + 1.4); g.closePath(); g.fill(); } }
    if (ours) { sc.lights.push({ x, y: WL - 8, r: 18, col: '#ffd36b', a: 0.7 * (0.6 + 0.4 * Math.sin(t * 3 + i * 1.7)), day: 0.25 }); sc.lights.push({ x, y: sb - 4, r: 30, col: '#ff7a52', a: 0.45, day: 0.35 }); }
  });
  g.restore();
}
