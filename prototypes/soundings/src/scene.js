// A scene = one sim state seen along one beam, plus the player's pencil and ink.
// buildScene() derives everything; drawLive() draws what moves; labelSpecs() says what
// may be written, and how important it is.
import { P } from './palette.js';
import { rgba, clamp, lerp, smooth, hash2, mulberry, fmtM, pct, easeOut } from './util.js';
import { SEC, Yd, buildSection } from './section.js';
import { HOME, REGION, beam, beamPoint, project, elevAt } from './world.js';
import { drawStatic, drawShimmer, drawCurrents, drawBiology, drawAcoustics, drawSoundings, makeCanvas } from './render.js';
import { drawVessel, drawAUV, drawGlider, drawTurbine, drawLantern, drawBay } from './art.js';
import { drawMoonArc, drawMoon, moonPos, drawPlumb, drawThread, drawBand, drawBob, drawRunway, drawDatum, barY, threadY, RIBBON, ARC } from './sky.js';
import * as A from './adapter.js';

export const RATED_DEPTH = 3000; // m. PRESENTATION-ONLY: the AUVs' rated depth line (the sim models "depth stress" as a risk only)

const covMap = (s) => Object.fromEntries(s.regions.map(r => [r.id, r.coverage]));

export function buildScene(app, opts = {}) {
  const state = opts.state || app.game.state;
  const start = opts.start || app.start;
  if (!opts.tlBuild) ARC.now = state.turn; // the arc's lens centres on the present
  const b = beam(app.angle);
  const pencil = opts.noPencil ? null : app.pencil;
  const pPB = pencil ? pencil.pb : null;
  const horizonK = pPB ? Math.max(1, pPB.at(17) > 0 ? pPB.at(17) : 2) : 0;
  const pencilFinal = pPB ? pPB.finals[horizonK] : null;
  const sec = buildSection(state, b, { pencilCov: pencilFinal ? covMap(pencilFinal) : null, fromCov: opts.fromCov || null });
  const sc = { app, state, start, b, sec, pencil, pencilFinal, lens: app.lens, hover: app.hover, notext: app.notext, tl: null, dusk: 0, opts };
  sc.ink = opts.inkPB || app.cache.ink;
  sc.options = app.cache.options;
  // layers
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
  // coast and lantern
  let jc = 0; for (let j = 0; j < N; j++) { if (sec.ss[j] > 6) break; if (sec.land[j] > 0) jc = j; }
  objs.lantern = { x: sec.xs[jc] - 10, y: WL - sec.land[jc] * SEC.landK - 2 };
  objs.coastX = sec.xs[jc];
  // the Hall under home
  const H = A.hallLayout(state); const bays = [];
  const bayW = 58, bayH = 74, gap = 12; let x = 118;
  const lamps = []; for (let i = 0; i < H.training; i++) lamps.push('train'); for (let i = 0; i < H.inference; i++) lamps.push('serve'); while (lamps.length < H.total) lamps.push('idle');
  let li = 0; const take = (n) => { const out = lamps.slice(li, li + n); li += n; return out; };
  for (let i = 0; i < Math.ceil(H.owned / 16); i++) { bays.push({ x, kind: 'owned', lamps: take(16) }); x += bayW + gap; }
  for (let i = 0; i < Math.ceil(H.leased / 16); i++) { bays.push({ x, kind: 'leased', lamps: take(16) }); x += bayW + gap; }
  for (const bl of state.gpu.blocks) for (let i = 0; i < Math.ceil(bl.units / 16); i++) { bays.push({ x, kind: 'block', lamps: take(16) }); x += bayW + gap; }
  const offerX = x; const hasBlock = state.gpu.blocks.length > 0;
  let hallTop = 0; for (let xx = 100; xx < x + 160; xx += 8) hallTop = Math.max(hallTop, sc.seabedAt(xx));
  hallTop += 64;
  objs.hall = { bays, bayW, bayH, top: hallTop, offerX, H, x0: 104, x1: x + (hasBlock ? 0 : 2 * (bayW + gap)) };
  if (!hasBlock && !state.gpu.cluster) { objs.offer = { x: offerX, y: hallTop, w: bayW * 2 + gap, h: bayH }; hits.push({ id: 'offer', x: offerX - 6, y: hallTop - 6, w: bayW * 2 + gap + 12, h: bayH + 12 }); }
  const clusterX = offerX + (hasBlock ? 0 : 2 * (bayW + gap)) + 14;
  objs.cluster = { x: clusterX, y: hallTop + 8, w: bayW * 1.6, h: bayH - 8, onOrder: state.gpu.cluster };
  hits.push({ id: 'cluster', x: clusterX - 4, y: hallTop, w: bayW * 1.6 + 8, h: bayH + 4 });
  hits.push({ id: 'hall', x: 104, y: hallTop - 8, w: offerX - 104, h: bayH + 16 });
  // fleet (positions at the start of the turn; orders are drawn as routes)
  objs.fleet = [];
  for (const v of state.fleet) {
    const v0 = start.fleet.find(x => x.id === v.id) || v;
    if (v.kind === 'auv' && v.status === 'aboard') continue;
    if (v.kind === 'swarm') { const sp = sec.spans.find(s => s.id === v.region); if (sp) objs.fleet.push({ v, kind: 'swarm', x0: sec.X(sp.s0) + 30, x1: Math.min(sec.X(sp.s1), objs.hall.x1 + 200) }); continue; }
    const p = A.vesselPos(start, v0); if (!p) continue;
    const q = at(p.x, p.y); if (!q.vis) continue;
    let x = q.x; if (p.docked) x = objs.coastX + (v.id === 'kittiwake' ? 74 : 214);
    const pNow = A.vesselPos(state, v); const qn = pNow ? at(pNow.x, pNow.y) : q;
    let xTo = pNow && pNow.docked ? objs.coastX + 74 : qn.x;
    const o = { v, v0, x, xTo, d: q.d, kind: v.kind };
    if (v.kind === 'auv') { // the AUV works the trench floor: find the deepest water in its region on this cut
      const sp = sec.spans.find(s => s.id === v.region); if (sp) { let bx = x, by = -1; for (let xx = sec.X(sp.s0); xx <= sec.X(sp.s1); xx += 3) { const yy = sc.seabedAt(xx); if (yy > by) { by = yy; bx = xx; } } x = bx + 14; o.x = x; o.xTo = x; }
      o.y = Math.max(Math.min(sc.seabedAt(x) - 34, Yd(RATED_DEPTH + 500)), Math.min(sc.seabedAt(x) - 34, Yd(RATED_DEPTH) + 26)); }
    objs.fleet.push(o);
    if (v.kind === 'vessel') hits.push({ id: v.id, x: x - 66, y: WL - 58, w: 132, h: 70 });
    if (v.id === 'petrel') hits.push({ id: 'petrel-bow', x: x + 40, y: WL - 30, w: 34, h: 40 });
    if (v.kind === 'auv') hits.push({ id: v.id, x: x - 20, y: o.y - 14, w: 40, h: 28 });
  }
  // rivals
  objs.rivals = [];
  const ab = A.rival(state, 'abyssal'); const vw = A.contract(state, 'vesper-wind');
  if (vw.status === 'bidding' || vw.status === 'lost') { const p = A.stationFor('abyssal', 'vesper'); const q = at(p.x, p.y); if (q.vis) objs.rivals.push({ id: 'abyssal', x: q.x, kind: 'abyssal', face: -1 }); }
  if (ab.movedOnHalde) { const p = A.stationFor('abyssal', 'halde'); const q = at(p.x, p.y); if (q.vis) objs.rivals.push({ id: 'abyssal-halde', x: q.x, kind: 'abyssal', face: -1, scale: 0.86 }); }
  { const p = A.stationFor('tidewright', 'halde'); const q = at(p.x, p.y); if (q.vis) { objs.rivals.push({ id: 'tidewright', x: q.x, kind: 'workboat', face: -1 }); hits.push({ id: 'tidewright', x: q.x - 44, y: WL - 40, w: 88, h: 50 }); } }
  { const sp = sec.spans.find(s => s.id === 'corran'); if (sp) objs.rivals.push({ id: 'meridian', x: sec.X(lerp(sp.s0, sp.s1, 0.82)), kind: 'meridian', face: -1, scale: 0.7, far: true }); }
  for (const r of objs.rivals) if (r.id.startsWith('abyssal')) hits.push({ id: r.id, x: r.x - 80, y: WL - 66, w: 160, h: 76 });
  // contracts as the client's infrastructure
  objs.turbines = [];
  { const sp = sec.spans.find(s => s.id === 'vesper');
    if (sp) for (let i = 0; i < 4; i++) { const xx = sec.X(lerp(sp.s0, sp.s1, 0.18 + i * 0.2)); objs.turbines.push({ x: xx, h: 132 - i * 4 }); }
    if (objs.turbines.length) hits.push({ id: 'turbines', x: objs.turbines[0].x - 40, y: WL - 175, w: objs.turbines[3].x - objs.turbines[0].x + 80, h: 175 }); }
  { const sp = sec.spans.find(s => s.id === 'halde'); if (sp) objs.cargo = { x: sec.X(lerp(sp.s0, sp.s1, 0.68)) }; }
  { const sp = sec.spans.find(s => s.id === 'corran'); if (sp) { objs.cable = { x0: sec.X(sp.s0) - 30, x1: sec.X(sp.s1) + 10 }; hits.push({ id: 'cable', x: objs.cable.x0, y: sc.seabedAt((objs.cable.x0 + objs.cable.x1) / 2) - 260, w: objs.cable.x1 - objs.cable.x0, h: 280 }); } }
  objs.pilot = { x: objs.coastX + 226 };
  // the moon
  const mp = moonPos(state.turn); objs.moon = { x: mp.x, y: mp.y };
  hits.push({ id: 'moon', x: mp.x - 32, y: mp.y - 32, w: 64, h: 64 });
  // region name anchors
  objs.regions = sec.spans.map(sp => ({ id: sp.id, x: sec.X((sp.s0 + sp.s1) / 2), x0: sec.X(sp.s0), x1: sec.X(sp.s1) }));
}

// ---------- live drawing ----------
export function drawLive(g, sc, t) {
  const { sec, state, objs } = sc; const WL = SEC.WL; const tl = sc.tl;
  // static backdrop (cross-faded during the month)
  if (tl && tl.fromBg) { g.globalAlpha = 1; g.drawImage(tl.fromBg, 0, 0); g.globalAlpha = smooth(0.55, 0.95, tl.p); g.drawImage(sc.bg, 0, 0); g.globalAlpha = 1; }
  else g.drawImage(sc.bg, 0, 0);
  drawShimmer(g, sc, t, tl ? { from: tl.fromSec, k: smooth(0.18, 0.92, tl.p) } : null);
  drawAcoustics(g, sc, t); drawBiology(g, sc, t); drawCurrents(g, sc, t);
  drawSoundings(g, sc, null, true, tl);
  drawGrabDrops(g, sc, tl);
  drawRatedDepth(g, sc);
  drawHall(g, sc, t);
  drawContracts(g, sc, t);
  drawRivals(g, sc, t);
  drawFleet(g, sc, t);
  drawPencil(g, sc, t);
  drawLantern(g, objs.lantern.x, objs.lantern.y, 1 + 0.08 * Math.sin(t * 1.4), t);
  drawSurface(g, sc, t);
  drawTime(g, sc, t);
  if (sc.app && sc.app.lens === 'money' && !sc.tl) drawMoney(g, sc, t);
  drawHover(g, sc, t);
}

function drawSurface(g, sc, t) {
  const WL = SEC.WL; g.save();
  const gr = g.createLinearGradient(0, WL - 3, 0, WL + 10); gr.addColorStop(0, rgba('#ffffff', 0)); gr.addColorStop(0.35, rgba('#ffffff', 0.7)); gr.addColorStop(1, rgba('#ffffff', 0));
  g.fillStyle = gr; g.fillRect(sc.objs.coastX, WL - 3, SEC.W, 13);
  g.strokeStyle = rgba('#ffffff', 0.55); g.lineWidth = 1;
  g.beginPath(); for (let x = sc.objs.coastX; x < SEC.W; x += 3) { const y = WL + 1.2 * Math.sin(x * 0.045 + t * 1.6) + 0.8 * Math.sin(x * 0.11 - t * 2.1); x === sc.objs.coastX ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
  g.restore();
}

function drawGrabDrops(g, sc, tl) {
  if (!tl) return; const { sec } = sc;
  g.save(); g.lineCap = 'round';
  for (const gr of sec.grabs) {
    if (!gr.fresh) continue; const k = clamp((tl.p - gr.delay) / 0.1); if (k <= 0) continue;
    const sy = sc.seabedAt(gr.x); const y = lerp(SEC.WL, sy, k);
    if (k < 1) { g.strokeStyle = rgba(P.ours, 0.75); g.lineWidth = 1.3; g.beginPath(); g.moveTo(gr.x, SEC.WL); g.lineTo(gr.x, y); g.stroke();
      g.fillStyle = P.ours; g.beginPath(); g.moveTo(gr.x - 4, y - 5); g.lineTo(gr.x + 4, y - 5); g.lineTo(gr.x + 3, y + 2); g.quadraticCurveTo(gr.x, y + 5, gr.x - 3, y + 2); g.closePath(); g.fill(); }
    const fl = clamp(1 - (tl.p - gr.delay - 0.1) / 0.22); if (k >= 1 && fl > 0) { g.fillStyle = rgba('#fff4dc', 0.9 * fl); g.beginPath(); g.ellipse(gr.x, sy + 6, 6 + 18 * (1 - fl), 4 + 7 * (1 - fl), 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = rgba(P.ours, 0.8 * fl); g.lineWidth = 1.2; g.beginPath(); g.moveTo(gr.x, sy - 2); g.lineTo(gr.x, SEC.WL + (sy - SEC.WL) * (1 - fl)); g.stroke(); }
  }
  g.restore();
}

function drawRatedDepth(g, sc) {
  const sp = sc.sec.spans.find(s => s.id === 'corran'); if (!sp) return;
  const y = Yd(RATED_DEPTH); const x0 = sc.sec.X(sp.s0) + 20, x1 = sc.sec.X(sp.s1) + 60;
  g.save(); g.setLineDash([7, 5]); g.strokeStyle = rgba(P.ours, 0.6); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.restore();
  sc.objs.rated = { x0, x1, y };
}

function hallBays(sc, opts = {}) {
  const h = sc.objs.hall; const out = h.bays.map(b => ({ ...b })); return out;
}
function drawHall(g, sc, t) {
  const { objs, state } = sc; const h = objs.hall; const WL = SEC.WL;
  const load = (h.H.training + h.H.inference) / Math.max(1, h.H.total);
  const pencilB = sc.pencil && sc.pencil.kind === 'lease'; const inkB = state.gpu.blocks.length > 0;
  // heat plumes rising from the bays through the shelf water
  const plumes = h.bays.length + (pencilB ? 2 : 0);
  g.save();
  for (let i = 0; i < plumes; i++) {
    const bx = (i < h.bays.length ? h.bays[i].x : h.offerX + (i - h.bays.length) * (h.bayW + 12)) + h.bayW / 2;
    const sb = sc.seabedAt(bx); const strength = (i < h.bays.length ? 0.55 + 0.45 * load : 0.5) * (i >= h.bays.length ? 0.8 : 1);
    // shaft through stone
    g.strokeStyle = rgba('#efc895', 0.42); g.lineWidth = 2; g.setLineDash(i >= h.bays.length ? [4, 4] : []);
    g.beginPath(); g.moveTo(bx, h.top); g.lineTo(bx, sb + 2); g.stroke(); g.setLineDash([]);
    // plume in water
    for (let k = 0; k < 3; k++) {
      g.beginPath(); const ph = t * 0.9 + i * 1.3 + k;
      for (let y = sb; y > WL + 4; y -= 4) { const f = (sb - y) / Math.max(1, sb - WL); const x = bx + Math.sin(y * 0.05 + ph) * (2 + f * 9) + f * 10 * Math.sin(ph * 0.3 + k); y === sb ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.strokeStyle = rgba(i >= h.bays.length ? P.oursLight : '#f6d2a2', (0.32 - k * 0.08) * strength); g.lineWidth = 2.2 - k * 0.5; g.stroke();
    }
  }
  g.restore();
  // access shaft from the port down to the hall
  for (const b of h.bays) drawBay(g, b.x, h.top, h.bayW, h.bayH, b.lamps, b.kind, { t, hover: sc.hover === 'hall' });
  // the lease offer (two closed bays, a door ajar), or the pencilled gallery
  if (objs.offer) {
    if (pencilB) { const lamps = Array(16).fill('train'); drawBay(g, objs.offer.x, h.top, h.bayW, h.bayH, lamps, 'block', { t, pencil: true }); drawBay(g, objs.offer.x + h.bayW + 12, h.top, h.bayW, h.bayH, lamps, 'block', { t, pencil: true }); }
    else { drawBay(g, objs.offer.x, h.top, h.bayW, h.bayH, [], 'offer', { hover: sc.hover === 'offer' }); drawBay(g, objs.offer.x + h.bayW + 12, h.top, h.bayW, h.bayH, [], 'offer', { hover: sc.hover === 'offer' }); }
  }
  // the cluster site: a dig, or scaffolding while it is installed
  const c = objs.cluster; g.save();
  if (c.onOrder || (sc.pencil && sc.pencil.kind === 'cluster')) { drawBay(g, c.x, h.top, h.bayW * 1.6, h.bayH, [], 'cluster', { hover: true }); }
  else { // unexcavated rock, pegged out: a ragged chalk outline and a surveyor's stake
    const hv = sc.hover === 'cluster'; g.strokeStyle = rgba(hv ? P.ours : '#f4efe4', hv ? 0.95 : 0.75); g.lineWidth = hv ? 1.6 : 1.2; g.setLineDash([3, 3]);
    g.beginPath(); const n = 22; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); const rx = c.w / 2, ry = c.h * 0.86; const w = 1 + 0.07 * Math.sin(i * 2.7) + 0.05 * Math.sin(i * 5.3); const px = c.x + c.w / 2 + Math.cos(a) * rx * w, py = c.y + c.h - Math.sin(a) * ry * w; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.stroke(); g.setLineDash([]);
    g.strokeStyle = rgba(P.ink2, 0.7); g.lineWidth = 1.2; g.beginPath(); g.moveTo(c.x + c.w * 0.78, c.y + c.h); g.lineTo(c.x + c.w * 0.78, c.y + c.h * 0.42); g.stroke();
    g.fillStyle = P.ours; g.beginPath(); g.moveTo(c.x + c.w * 0.78, c.y + c.h * 0.42); g.lineTo(c.x + c.w * 0.78 + 9, c.y + c.h * 0.47); g.lineTo(c.x + c.w * 0.78, c.y + c.h * 0.52); g.fill(); }
  g.restore();
}

function drawContracts(g, sc, t) {
  const { objs, state, sec } = sc; const WL = SEC.WL;
  // Vesper wind siting: four turbines; ghosts until won
  const vw = A.contract(state, 'vesper-wind');
  let tstate = vw.status === 'won' ? 'ours' : vw.status === 'lost' ? 'theirs' : 'ghost';
  const prev = sc.pencil ? sc.pencil.race : sc.inkRace;
  if (vw.status === 'bidding' && prev && prev.vesper && prev.vesper.outcome === 'good' && (sc.pencil || (sc.inkRace && state.decided))) tstate = 'likely';
  const share = (state.partnerships || []).some(p => p.rival === 'tidewright') || (sc.pencil && sc.pencil.kind === 'trade');
  objs.turbines.forEach((tb, i) => {
    let st = tstate;
    if (share && i === 3 && (st === 'ours' || st === 'likely')) st = st === 'ours' ? 'tidewright' : 'likely';
    const sb = sc.seabedAt(tb.x);
    const spin = st === 'ghost' ? 0 : t * (st === 'likely' ? 0.5 : 0.9);
    g.save(); if (st === 'likely') { g.globalAlpha = 0.95; } drawTurbine(g, tb.x, WL, sb, tb.h, spin + i, st, t); g.restore();
    if (st === 'likely') { g.save(); g.strokeStyle = rgba(share && i === 3 ? P.tidewright : P.ours, 0.85); g.lineWidth = 2; g.setLineDash([3, 2]); g.strokeRect(tb.x - 3.4, WL - 9, 6.8, 7); g.restore(); }
  });
  // Halde shipping: the client's ship on the lane (solid while the contract is ours)
  const hs = A.contract(state, 'halde-shipping');
  if (objs.cargo) { g.save(); const active = hs.status === 'active'; const cx = objs.cargo.x + Math.sin(t * 0.05) * 6; drawVessel(g, cx, WL - 3, 'cargo', { ghost: !active, alpha: active ? 0.62 : 0.3, scale: 0.46, face: 1 }); if (active) { g.globalAlpha = 0.8; g.strokeStyle = P.ours; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx + 30, WL - 20); g.lineTo(cx + 30, WL - 30); g.lineTo(cx + 37, WL - 27); g.lineTo(cx + 30, WL - 24); g.stroke(); } g.restore(); }
  // Port pilotage: a pilot boat at home
  const pp = A.contract(state, 'tidewatch-port');
  if (pp) { g.save(); drawVessel(g, objs.pilot.x, WL - 1, 'pilot', { ghost: true, alpha: 0.95, scale: 1 }); g.strokeStyle = P.ours; g.lineWidth = 1.2; g.beginPath(); g.moveTo(objs.pilot.x + 2, WL - 15); g.lineTo(objs.pilot.x + 2, WL - 25); g.lineTo(objs.pilot.x + 9, WL - 22); g.lineTo(objs.pilot.x + 2, WL - 19); g.stroke(); g.restore(); }
  // Corran cable: a ghost cable laid along the best estimate of a seabed nobody has charted
  const cc = A.contract(state, 'corran-cable');
  if (objs.cable) {
    const won = cc.status === 'won', bidding = cc.bidders.includes('player');
    g.save(); g.lineWidth = won ? 2.2 : 1.4; g.strokeStyle = won ? '#ffffff' : rgba('#ffffff', bidding ? 0.95 : 0.75); if (!won) g.setLineDash([6, 5]);
    g.beginPath(); for (let x = objs.cable.x0; x <= objs.cable.x1; x += 4) { const y = sc.seabedAt(x) - 3; x === objs.cable.x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
    g.setLineDash([]); g.restore();
  }
}

function drawRivals(g, sc, t) {
  const WL = SEC.WL;
  for (const r of sc.objs.rivals) {
    const bob = Math.sin(t * 1.1 + r.x) * 0.8;
    if (r.far) { drawVessel(g, r.x, WL - 1 + bob, r.kind, { face: r.face, scale: r.scale || 1, alpha: 0.6 }); continue; }
    drawVessel(g, r.x, WL + bob, r.kind, { face: r.face, scale: r.scale || 1, roll: Math.sin(t * 0.8 + r.x) * 0.012 });
  }
}

function drawFleet(g, sc, t) {
  const { objs, state } = sc; const WL = SEC.WL; const tl = sc.tl;
  for (const o of objs.fleet) {
    const v = o.v;
    if (o.kind === 'swarm') { // twelve gliders porpoising over the shelf: biology and weather
      g.save();
      for (let i = 0; i < 12; i++) {
        const span = o.x1 - o.x0; const px = o.x0 + ((i / 12) * span + t * 4) % span;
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
      drawAUV(g, o.x + Math.sin(t * 0.7) * 3, o.y + Math.sin(t * 1.3) * 2, 1, { tilt: 0.05 });
      if (!lost && v.status === 'at-risk') { // acoustic link breaking up toward the surface
        g.setLineDash([2, 7]); g.strokeStyle = rgba(P.ours, 0.45); g.lineWidth = 1; g.beginPath(); g.moveTo(o.x, o.y - 8); g.lineTo(o.x + 40, WL + 6); g.stroke(); g.setLineDash([]);
      }
      g.restore(); continue;
    }
    // vessels: sail along inked orders during the month
    let x = o.x; let face = 1;
    if (tl && o.xTo !== o.x) { const k = easeOut(clamp(tl.p / 0.42)); x = lerp(o.x, o.xTo, k); face = o.xTo < o.x ? -1 : 1; if (k > 0.02 && k < 1) drawWake(g, x, face, WL); }
    else if (o.xTo !== o.x && state.decided) face = o.xTo < o.x ? -1 : 1;
    const bob = Math.sin(t * 1.3 + o.x * 0.1) * 0.9;
    const isPetrel = v.id === 'petrel';
    const auvs = isPetrel ? state.fleet.filter(f => f.carrier === 'petrel' && f.status === 'aboard').length : 0;
    const surveying = v.status === 'surveying' && (!tl || tl.p > 0.4);
    const cast = isPetrel && surveying && v.task && v.task.domain === 'currents' && !(sc.pencil && sc.pencil.kind === 'route') ? sc.seabedAt(x - 56) - 6 : null;
    const kind = 'survey';
    drawVessel(g, x, WL + bob, kind, { face, roll: Math.sin(t * 0.9 + o.x) * 0.015, auvs, cast });
    if (v.status === 'maintenance') drawGantry(g, x, WL);
    if (cast) drawProfileTicks(g, x - 56 * face, WL + 6, cast);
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

// ---------- the player's pencil (preview) and ink (orders given) ----------
function drawPencil(g, sc, t) {
  const { objs, state } = sc; const WL = SEC.WL; const pen = sc.pencil;
  const petrel = objs.fleet.find(o => o.v.id === 'petrel');
  // inked route (committed) or pencilled route
  const routeTo = pen && pen.kind === 'route' ? pen.toX : (petrel && petrel.xTo !== petrel.x && !sc.tl ? petrel.xTo : null);
  if (petrel && routeTo != null) {
    const inked = !pen || pen.kind !== 'route';
    g.save(); g.strokeStyle = rgba(P.ours, inked ? 0.95 : 0.85); g.lineWidth = inked ? 2.2 : 1.8; g.setLineDash(inked ? [10, 5] : [5, 5]);
    const y = WL - 6; g.beginPath(); g.moveTo(petrel.x - 50 * Math.sign(petrel.x - routeTo), y); g.lineTo(routeTo + 70 * Math.sign(petrel.x - routeTo), y); g.stroke(); g.setLineDash([]);
    const dir = Math.sign(routeTo - petrel.x); const ax = routeTo + 70 * -dir; g.beginPath(); g.moveTo(ax, y); g.lineTo(ax - dir * 9, y - 5); g.moveTo(ax, y); g.lineTo(ax - dir * 9, y + 5); g.stroke();
    drawVessel(g, routeTo, WL, 'survey', { pencil: true, face: dir, alpha: inked ? 0.95 : 0.85 });
    // the Halde survey waits: Petrel's comb greys out
    g.fillStyle = rgba('#ffffff', 0.35); g.fillRect(petrel.x - 70, WL + 4, 70, Math.min(200, sc.seabedAt(petrel.x - 50) - WL - 10));
    g.restore();
  }
  // rival reaction drawn as a ghost move (from the preview's own events)
  const pb = pen ? pen.pb : (state.decided ? sc.ink : null);
  if (pb && !sc.tl) {
    const probe = pb.events.some(e => e.kind === 'rival' && /Halde/.test(e.text) && /Abyssal/.test(e.text));
    if (probe && !A.rival(state, 'abyssal').movedOnHalde) { const p = A.stationFor('abyssal', 'halde'); const q = project(sc.b, p.x, p.y); const x = sc.sec.X(q.s); drawVessel(g, x, WL, 'abyssal', { ghost: P.abyssalLight, face: -1, scale: 0.86 }); objs.abyssalGhost = { x }; }
    const tide = pb.events.some(e => e.kind === 'rival' && /Tidewright/.test(e.text));
    if (tide) { const p = A.stationFor('tidewright', 'halde'); const q = project(sc.b, p.x, p.y); const x = sc.sec.X(q.s) - 150; drawVessel(g, x, WL, 'workboat', { ghost: P.tidewrightLight, face: 1, scale: 1 }); objs.tideGhost = { x }; }
  }
  // B: compute guesses harder: a fan of inference lines from the Hall to the Banks
  const leaseOn = (pen && pen.kind === 'lease') || state.gpu.blocks.length > 0;
  if (leaseOn && !sc.tl) {
    const sp = sc.sec.spans.find(s => s.id === 'vesper'); const h = objs.hall;
    if (sp) { g.save(); g.setLineDash([2, 4]); g.strokeStyle = rgba(P.ours, pen ? 0.7 : 0.55); g.lineWidth = 1;
      const fx = (h.offerX || h.x0) + h.bayW; for (let i = 0; i < 9; i++) { const tx = sc.sec.X(lerp(sp.s0, sp.s1, 0.1 + i * 0.1)); const ty = sc.seabedAt(tx) + 6; g.beginPath(); g.moveTo(fx, h.top + 4); g.quadraticCurveTo((fx + tx) / 2, ty + 70, tx, ty + 4); g.stroke(); }
      g.restore(); }
  }
  // C: the trade: their Banks samples come to us, our Halde currents go to them
  const tradeOn = (pen && pen.kind === 'trade') || (state.partnerships || []).some(p => p.rival === 'tidewright' && p.since === state.turn);
  if (tradeOn && !sc.tl) {
    const tw = objs.rivals.find(r => r.id === 'tidewright'); const sp = sc.sec.spans.find(s => s.id === 'vesper');
    if (tw && sp) { g.save(); g.lineWidth = 1.6;
      const vx = sc.sec.X(lerp(sp.s0, sp.s1, 0.55)); g.setLineDash([5, 4]); g.strokeStyle = rgba(P.tidewright, 0.9);
      g.beginPath(); g.moveTo(tw.x - 20, WL - 30); g.quadraticCurveTo((tw.x + vx) / 2, WL - 170, vx, WL - 18); g.stroke();
      g.fillStyle = P.tidewright; g.beginPath(); g.arc(vx, WL - 18, 3.5, 0, Math.PI * 2); g.fill();
      const hx = petrel ? petrel.x - 40 : tw.x - 200; g.strokeStyle = rgba(P.ours, 0.85);
      g.beginPath(); g.moveTo(hx, WL + 40); g.quadraticCurveTo((hx + tw.x) / 2, WL - 90, tw.x + 10, WL - 26); g.stroke();
      g.setLineDash([]); g.restore(); objs.trade = { vx, hx, tx: tw.x }; }
  }
}

// ---------- time: the moon arc, the race, the runway ----------
function drawTime(g, sc, t) {
  const { state } = sc; const tl = sc.tl; const turn = state.turn;
  const moonAt = tl ? lerp(tl.fromTurn, turn, easeOut(tl.p)) : turn;
  ARC.now = moonAt;
  drawMoonArc(g, turn, { moonAt, t });
  if (!tl) drawRace(g, sc, t);
  else { if (tl.fromScene && tl.p < 0.3) drawRace(g, tl.fromScene, t, 1 - smooth(0.0, 0.3, tl.p)); drawRace(g, sc, t, smooth(0.2, 0.5, tl.p)); }
  const ready = !!(state.actionsThisTurn && state.actionsThisTurn.length) || !!state.decided;
  const m = drawMoon(g, moonAt, { hold: sc.app.hold || 0, ready: ready && !tl, t, phase: tl ? tl.p : 0 });
  sc.objs.moonDisc = m;
}

export function drawRace(g, sc, t, alpha = 1) {
  const { state } = sc; const turn = state.turn; const races = sc.races; if (!races) return;
  g.save(); g.globalAlpha = alpha;
  const ink = races.ink, pen = races.pencil;
  const vr = (pen || ink).vesper, hr = (pen || ink).halde, cr = (pen || ink).corran;
  const vClosed = A.contract(state, 'vesper-wind').status !== 'bidding';
  // runway rope along the arc
  const rw = (pen || ink).runway;
  if (rw && rw.length) {
    const now = rw[0]; const dry = now.dry;
    drawRunway(g, turn, dry, { off: -10 });
    if (pen) { const base = ink.runway[0]; if (Math.abs(base.dry - dry) > 0.05) drawRunway(g, Math.min(base.dry, dry), Math.max(base.dry, dry), { off: -10, alpha: 0.5, dash: [3, 4], noCap: base.dry < dry, col: base.dry > dry ? P.warn : P.ours }); }
    // after a payout, the rope lengthens from the deadline
    const k17 = rw.findIndex(f => f.t === 17); if (!vClosed && k17 > 0 && (pen || ink).vesper.outcome === 'good') { const f = rw[k17]; drawRunway(g, Math.max(dry, 17), f.dry, { off: -10, alpha: 0.6, dash: [6, 5] }); }
  }
  // the datum: one level for every deadline, from now to the last open one
  { const ds = []; if (!vClosed) ds.push(vr.deadline); if (hr && A.contract(state, 'halde-shipping').status === 'active' && hr.renews >= turn) ds.push(hr.renews);
    if (cr && ['open', 'bidding'].includes(A.contract(state, 'corran-cable').status)) ds.push(cr.deadline);
    for (const gr of ((pen || ink).generic || [])) ds.push(gr.date);
    if (ds.length) drawDatum(g, moonPos(turn).x + 26, moonPos(Math.max(...ds)).x + 22); }
  // 17: the Vesper bid
  if (!vClosed) {
    drawPlumb(g, vr.deadline);
    drawBand(g, vr.lowOurs, vr.highOurs, vr.bar, RIBBON.gAcc, P.ours, 0.22);
    if (vr.theirsLow != null) { const x = moonPos(vr.deadline).x + 9; const y0 = threadY(vr.deadline, vr.theirsHigh, vr.bar, RIBBON.gAcc), y1 = threadY(vr.deadline, vr.theirsLow, vr.bar, RIBBON.gAcc); g.save(); g.strokeStyle = rgba(P.abyssal, 0.5); g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); g.restore(); }
    const ae = drawThread(g, vr.abyssal, vr.bar, RIBBON.gAcc, 'abyssal');
    if (vr.tide.length) drawThread(g, vr.tide, vr.bar, RIBBON.gAcc, 'oursThin', { alpha: 0.8 });
    if (pen) drawThread(g, ink.vesper.ours, vr.bar, RIBBON.gAcc, 'ghost');
    const oe = drawThread(g, vr.ours, vr.bar, RIBBON.gAcc, pen ? 'pencil' : 'ours');
    // where each preset would land, as faint ticks on the plumb (comparison at a glance)
    if (!pen && !state.decided && sc.options) for (const id of ['A', 'B', 'C']) { const o = sc.options[id]; if (!o) continue; const y = threadY(vr.deadline, o.vesper.oursAtDeadline ? o.vesper.oursAtDeadline[0] : o.vesper.ours[o.vesper.ours.length - 1].v, vr.bar, RIBBON.gAcc); drawBob(g, moonPos(vr.deadline).x - 15, y, 'tick', { alpha: 0.55 }); }
    if (ae) drawBob(g, ae.x + 9, threadY(vr.deadline, vr.theirsMid ?? 0.82, vr.bar, RIBBON.gAcc), 'abyssal');
    if (oe) drawBob(g, oe.x, oe.y, 'ours', { won: vr.outcome === 'good' });
    const tw = vr.tide[vr.tide.length - 1]; if (tw) drawBob(g, moonPos(tw.t).x, threadY(tw.t, tw.v, vr.bar, RIBBON.gAcc), 'oursHollow');
  }
  // 18: the Halde renewal
  if (hr && A.contract(state, 'halde-shipping').status === 'active' && hr.renews >= turn) {
    drawPlumb(g, hr.renews);
    const e = drawThread(g, hr.ours, hr.bar, RIBBON.gAcc, 'oursThin');
    if (e) drawBob(g, e.x, e.y, 'oursHollow', { lost: hr.outcome === 'bad' });
    if (hr.abyssalThere) { const m = hr.text && hr.text.match(/their (\d+)% offer/); const v = m ? +m[1] / 100 : hr.bar + 0.01; drawBob(g, moonPos(hr.renews).x + 10, threadY(hr.renews, v, hr.bar, RIBBON.gAcc), 'abyssal'); }
  }
  // 22: the Corran cable
  if (cr && A.contract(state, 'corran-cable').deadline >= turn && ['open', 'bidding'].includes(A.contract(state, 'corran-cable').status)) {
    drawPlumb(g, cr.deadline, { closed: !cr.bidding });
    const last = cr.ours[cr.ours.length - 1];
    if (cr.bidding) { const e = drawThread(g, cr.ours, cr.bar, RIBBON.gCov, 'cover'); if (e) drawBob(g, e.x, e.y, 'oursHollow'); }
    else if (last) drawBob(g, moonPos(cr.deadline).x - 9, threadY(cr.deadline, last.v, cr.bar, RIBBON.gCov), 'oursHollow');
    drawBob(g, moonPos(cr.deadline).x + 10, barY(cr.deadline) + 8, 'meridian');
  }
  // every other open matter inside the window
  for (const gr of ((pen || ink).generic || [])) {
    drawPlumb(g, gr.date, { closed: gr.kind === 'bid' && !gr.bidding });
    const e = drawThread(g, gr.ours, 0, RIBBON.gAcc, 'oursThin', { alpha: 0.9 });
    if (e) drawBob(g, e.x, e.y, 'oursHollow');
  }
  // the stay grip of a pencilled route
  if (pen && pen.kind === 'route') {
    const a = moonPos(turn), b = moonPos(turn + pen.stay);
    g.strokeStyle = P.ours; g.lineWidth = 5; g.lineCap = 'round'; g.globalAlpha = alpha * 0.35;
    g.beginPath(); for (let m = turn; m <= turn + pen.stay + 1e-6; m += 0.1) { const p = moonPos(m); m === turn ? g.moveTo(p.x, p.y + 12) : g.lineTo(p.x, p.y + 12); } g.stroke(); g.globalAlpha = alpha;
    g.beginPath(); g.arc(b.x, b.y + 12, 6.5, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = P.ours; g.stroke();
    sc.objs.stayGrip = { x: b.x, y: b.y + 12 };
  }
  g.restore();
}

// money, drawn where it flows: revenue arrives from the clients' hulls, costs leave for the hall and the fleet
function drawMoney(g, sc, t) {
  const { objs, state } = sc; const WL = SEC.WL; const home = { x: objs.lantern.x + 4, y: objs.lantern.y - 30 };
  const arc = (x0, y0, x1, y1, col, w, lift, dash) => { g.save(); g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); g.lineDashOffset = -t * 18; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - lift, x1, y1); g.stroke(); g.restore(); };
  const hs = A.contract(state, 'halde-shipping'), pp = A.contract(state, 'tidewatch-port');
  if (objs.cargo && hs.status === 'active') arc(objs.cargo.x, WL - 22, home.x, home.y, rgba(P.ours, 0.85), 1.2 + hs.perTurn * 8, 120, [8, 6]);
  if (pp && pp.status === 'active') arc(objs.pilot.x, WL - 18, home.x, home.y, rgba(P.ours, 0.85), 1.2 + pp.perTurn * 8, 50, [8, 6]);
  const c = A.costsPerTurn(state); const h = objs.hall;
  arc(home.x, home.y + 40, h.x0 + 140, h.top - 4, rgba(P.ink2, 0.6), 1 + c.gpu * 8, -60, [3, 5]);
  const kw = objs.fleet.find(f => f.v.id === 'kittiwake'), pe = objs.fleet.find(f => f.v.id === 'petrel');
  for (const f of [kw, pe]) if (f) arc(home.x, home.y, f.x, WL - 40, rgba(P.ink2, 0.55), 1 + c.fleet * 4, 60, [3, 5]);
}
function drawHover(g, sc, t) {
  const h = sc.hover; if (!h) return; const WL = SEC.WL;
  const o = sc.objs;
  g.save();
  if (h === 'petrel' || h === 'petrel-bow') {
    const p = o.fleet.find(f => f.v.id === 'petrel'); if (p) { // a grip at the bow: drag me
      const bx = p.x + 64; g.fillStyle = '#fff'; g.strokeStyle = P.ours; g.lineWidth = 2;
      g.beginPath(); g.arc(bx, WL - 12, 7, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(bx + 12, WL - 12); g.lineTo(bx + 22, WL - 12); g.moveTo(bx + 18, WL - 16); g.lineTo(bx + 22, WL - 12); g.lineTo(bx + 18, WL - 8); g.stroke();
      g.beginPath(); g.moveTo(bx - 12, WL - 12); g.lineTo(bx - 22 - 200, WL - 12); g.setLineDash([2, 5]); g.globalAlpha = 0.5; g.stroke(); }
  }
  if (h === 'tidewright') { const r = o.rivals.find(x => x.id === 'tidewright'); if (r) { g.strokeStyle = P.tidewright; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.beginPath(); g.ellipse(r.x, WL - 14, 50, 30, 0, 0, Math.PI * 2); g.stroke(); } }
  if (h === 'kittiwake') { const k = o.fleet.find(f => f.v.id === 'kittiwake'); if (k) { g.strokeStyle = P.warn; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.beginPath(); g.ellipse(k.x, WL - 20, 72, 44, 0, 0, Math.PI * 2); g.stroke(); } }
  if (h === 'cable' && o.cable) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.globalAlpha = 0.5; g.beginPath(); for (let x = o.cable.x0; x <= o.cable.x1; x += 4) { const y = sc.seabedAt(x) - 3; x === o.cable.x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  if (h === 'turbines') { g.strokeStyle = '#fff'; g.globalAlpha = 0.4; g.lineWidth = 1; for (const tb of o.turbines) { g.beginPath(); g.arc(tb.x - 4, WL - tb.h, 46, 0, Math.PI * 2); g.stroke(); } }
  g.restore();
}

// ---------- labels ----------
export function labelSpecs(sc) {
  const { state, objs, sec } = sc; const WL = SEC.WL; const out = []; const L = (o) => out.push(o);
  const co = A.companyLine(state); const turn = state.turn; const tl = sc.tl;
  if (tl) { L({ id: 'moon', html: `<span class="nm">Moon ${Math.min(turn, tl.fromTurn + 1)}</span>`, x: objs.moon.x, y: objs.moon.y - 34, anchor: 'b', pri: 100 }); return out; }
  // time
  const ready = !!state.decided || (state.actionsThisTurn || []).length > 0;
  L({ id: 'moon', html: `<span class="nm">Moon ${turn}</span> <span class="sub">of ${state.seasonLength}</span>`, x: objs.moon.x - 32, y: objs.moon.y + 2, anchor: 'r', pri: 100 });
  if (ready) L({ id: 'hint', html: `<span class="hint">hold the moon to let the month pass</span>`, x: objs.moon.x + 6, y: objs.moon.y + 28, anchor: 'tr', pri: 95, alts: [[0, 22, 'tr']] });
  const ink = sc.races && sc.races.ink; const pen = sc.races && sc.races.pencil; const R = pen || ink;
  if (R) {
    const rw = R.runway[0];
    L({ id: 'cash', html: `<b>${fmtM(co.cash)}</b> <span class="sub">${rw.dry <= 36 ? `lasts to moon ${Math.floor(rw.dry)}` : 'beyond the season'}</span>`, x: objs.moon.x + 30, y: objs.moon.y - 26, anchor: 'bl', pri: 92, cls: 'cash' });
    const vw = A.contract(state, 'vesper-wind');
    if (vw.status === 'bidding') {
      const v = R.vesper; const mp = moonPos(v.deadline); const end = v.ours[v.ours.length - 1];
      const ourAt = v.oursAtDeadline ? v.oursAtDeadline[0] : end.v;
      const band = v.lowOurs.length && Math.abs(v.lowOurs[v.lowOurs.length - 1].v - v.highOurs[v.highOurs.length - 1].v) > 0.004 ? `${pct(v.lowOurs[v.lowOurs.length - 1].v)}–${pct(v.highOurs[v.highOurs.length - 1].v)}` : pct(ourAt);
      L({ id: 'p17', html: `<b>${v.deadline}</b> Vesper bid <span class="sub">· client needs 80%</span><br><span class="sub">Bedrock</span> <b class="o">${band}</b> <span class="sub">· Abyssal ~${pct(v.theirsMid ?? 0.82)}</span>`, x: mp.x - 10, y: mp.y + 16, anchor: 'tr', pri: 90, alts: [[0, 10, 'tr'], [20, 0, 'tl'], [-60, -6, 'tr']] });
    }
    const h = R.halde; if (h && A.contract(state, 'halde-shipping').status === 'active' && h.renews >= turn) { const mp = moonPos(h.renews); L({ id: 'p18', html: `<b>${h.renews}</b> Halde renewal<br><span class="sub">${h.outcome === 'bad' ? (h.abyssalThere ? 'Abyssal outbids Tidewatch' : 'Tidewatch below the mark') : 'Tidewatch holds the client'}</span>`, x: mp.x + 10, y: mp.y + 16, anchor: 'tl', pri: 84, cls: h.outcome === 'bad' ? 'risk' : '', alts: [[0, 44, 'tl'], [0, 150, 'tl']] }); }
    const c = R.corran; if (c && ['open', 'bidding'].includes(A.contract(state, 'corran-cable').status)) { const mp = moonPos(c.deadline); L({ id: 'p22', html: `<b>${c.deadline}</b> Corran cable<br><span class="sub">${c.bidding ? 'our bid' : 'not bidding'} · ${pct(c.ours[c.ours.length - 1].v)} of 50% charted</span>`, x: mp.x + 10, y: mp.y + 16, anchor: 'tl', pri: 70, alts: [[-20, 0, 'tr']] }); }
    for (const gr of (R.generic || [])) { const mp = moonPos(gr.date); const last = gr.ours[gr.ours.length - 1]; const ok = last && last.v >= 0;
      L({ id: 'pg-' + gr.id, html: `<b>${gr.date}</b> ${gr.name}<br><span class="sub">${gr.kind === 'renewal' ? 'renewal' : gr.bidding ? 'our bid' : 'open'} · ${ok ? 'we meet the mark' : 'short of the mark'}</span>`, x: mp.x + 10, y: mp.y + 16, anchor: 'tl', pri: 69, alts: [[-20, 0, 'tr'], [0, 44, 'tl']], cls: ok ? '' : 'risk' }); }
    L({ id: 'datum', html: `<span class="sub">the client's mark</span>`, x: moonPos(turn).x + 16, y: barY(), anchor: 'r', pri: 64, cls: 'small' });
  }
  if (sc.app && sc.app.lens === 'money') {
    const c = A.costsPerTurn(state), rev = A.revenuePerTurn(state), net = A.netFlow(state); const hs = A.contract(state, 'halde-shipping'), pp = A.contract(state, 'tidewatch-port');
    if (objs.cargo && hs.status === 'active') L({ id: 'mn-hs', html: `<b class="o">+${hs.perTurn.toFixed(2)}M</b> <span class="sub">a moon from Halde shipping</span>`, x: objs.cargo.x, y: WL - 78, anchor: 'b', pri: 97 });
    if (pp && pp.status === 'active') L({ id: 'mn-pp', html: `<b class="o">+${pp.perTurn.toFixed(2)}M</b> <span class="sub">port pilotage</span>`, x: objs.pilot.x + 10, y: WL - 30, anchor: 'bl', pri: 96 });
    L({ id: 'mn-gpu', html: `<b>−${c.gpu.toFixed(2)}M</b> <span class="sub">the hall: owned and leased units</span>`, x: objs.hall.x0 + 150, y: objs.hall.top - 30, anchor: 'b', pri: 96, cls: 'on-stone' });
    L({ id: 'mn-fl', html: `<b>−${c.fleet.toFixed(2)}M</b> <span class="sub">hulls and crews at sea</span>`, x: objs.lantern.x + 120, y: WL - 120, anchor: 'b', pri: 95 });
    L({ id: 'mn-st', html: `<b>−${c.staff.toFixed(2)}M</b> <span class="sub">people in the hall</span>`, x: objs.lantern.x + 26, y: objs.lantern.y - 60, anchor: 'bl', pri: 94 });
    L({ id: 'mn-net', html: `<b>${net >= 0 ? '+' : '−'}${Math.abs(net).toFixed(2)}M</b> <span class="sub">a moon, net: ${rev.toFixed(2)} in, ${c.total.toFixed(2)} out</span>`, x: objs.moon.x + 30, y: objs.moon.y + 30, anchor: 'tl', pri: 93 });
  }
  const lens = sc.app && sc.app.lens;
  if (lens === 'data') { // every domain named at its own mark
    for (const id of ['vesper', 'halde']) { const sp = objs.regions.find(r => r.id === id); if (!sp) continue; const w = sp.x1 - sp.x0; const cov = (d) => pct(A.coverage(state, id, d)); const P0 = id === 'vesper' ? 96 : 90;
      const sb = (x) => sc.seabedAt(x);
      L({ id: 'dd-b' + id, html: `<b>soundings</b> <span class="sub">${cov('bathymetry')} of the water column</span>`, x: sp.x0 + w * 0.2, y: WL + 16, anchor: 'tl', pri: P0, cls: 'small' });
      L({ id: 'dd-s' + id, html: `<b>seabed grabs</b> <span class="sub">${cov('seabed')} classified</span>`, x: sp.x0 + w * 0.62, y: sb(sp.x0 + w * 0.62) + 20, anchor: 'tl', pri: P0, cls: 'on-stone small' });
      L({ id: 'dd-c' + id, html: `<b>currents</b> <span class="sub">${cov('currents')}</span>`, x: sp.x0 + w * 0.55, y: (WL + sb(sp.x0 + w * 0.55)) / 2 + 10, anchor: 'l', pri: P0 - 1, cls: 'small' });
      L({ id: 'dd-f' + id, html: `<b>fish stocks</b> <span class="sub">${cov('biology')}</span>`, x: sp.x0 + w * 0.3, y: WL + 70, anchor: 'tl', pri: P0 - 1, cls: 'small' });
      L({ id: 'dd-a' + id, html: `<b>sound speed</b> <span class="sub">${cov('acoustics')}</span>`, x: sp.x0 + w * 0.8, y: WL + 48, anchor: 'tl', pri: P0 - 2, cls: 'small' });
      L({ id: 'dd-w' + id, html: `<b>weather</b> <span class="sub">${cov('weather')}</span>`, x: sp.x0 + w * 0.5, y: WL - 96, anchor: 'b', pri: P0 - 2, cls: 'small' }); }
  }
  if (lens === 'compute') { const h = objs.hall; const g = state.gpu; const bw = h.bayW;
    const find = (k) => h.bays.find(b => b.lamps.includes(k));
    const bt = find('train'), bs = find('serve'), bi = find('idle');
    if (bt) L({ id: 'cp-t', html: `<b>${g.training} training</b> <span class="sub">Bedrock v${A.model(state, 'bedrock').version}</span>`, x: bt.x + bw / 2, y: h.top - 14, anchor: 'b', pri: 97 });
    if (bs) L({ id: 'cp-s', html: `<b>${g.inference} serving</b> <span class="sub">Tidewatch, Shoal</span>`, x: bs.x + bw / 2, y: h.top - 50, anchor: 'b', pri: 96 });
    if (bi) L({ id: 'cp-i', html: `<b>${A.hallLayout(state).idle} idle</b>`, x: bi.x + bw / 2, y: h.top + h.bayH + 8, anchor: 't', pri: 95 });
    if (objs.offer) L({ id: 'cp-o', html: `<b>spot ${(g.spot * 1000).toFixed(1)}k</b> <span class="sub">a unit a moon, up ${pct(A.spotRise3(state))} in three moons</span>`, x: objs.offer.x, y: h.top - 14, anchor: 'bl', pri: 94 });
    L({ id: 'cp-c', html: `<b>room for ${g.clusterUnits}</b> <span class="sub">${fmtM(g.clusterPrice)}, two moons to install</span>`, x: objs.cluster.x + objs.cluster.w / 2, y: h.top + h.bayH + 8, anchor: 't', pri: 93 });
  }
  // regions: proper names on water, italic
  for (const r of objs.regions) {
    const reg = REGION[r.id]; const st = state.regions.find(x => x.id === r.id);
    const locked = st && !st.unlocked;
    const y = WL + 36;
    L({ id: 'r-' + r.id, html: `<span class="wn">${reg.name}</span>${locked ? `<br><span class="sub">opens at tier 3</span>` : ''}`, x: r.x, y, anchor: 't', pri: 88, cls: 'region', alts: [[0, 40, 't'], [0, 90, 't']] });
  }
  // the company at home, in the stone under its lantern
  const h = objs.hall;
  L({ id: 'co', html: `<span class="co">${co.name}</span><br><span class="sub">tier ${co.tier} ${co.tierName.toLowerCase()} · standing ${co.rep}</span>`, x: h.x0, y: h.top + h.bayH + 18, anchor: 'tl', pri: 87, cls: 'on-stone' });
  L({ id: 'hall', html: `<b>Lantern Hall</b> ${h.H.total} units<br><span class="sub">${h.H.training} training · ${h.H.inference} serving · ${h.H.idle} idle</span>`, x: h.x0, y: h.top + h.bayH + 70, anchor: 'tl', pri: 72, cls: 'on-stone' });
  // fleet
  for (const o of objs.fleet) {
    const v = o.v; let txt = null, pri = 60;
    if (v.id === 'petrel') { const t = v.task; txt = `<span class="wn">Petrel</span><br><span class="sub">${v.status === 'surveying' ? `${A.DOMAINS && t ? t.domain : ''} survey ${t ? `${Math.round(t.progress)} of ${t.length}` : ''}` : v.status}</span>`; pri = 82; }
    else if (v.id === 'kittiwake') { txt = `<span class="wn">Kittiwake</span><br><span class="sub">${v.status === 'maintenance' ? `refit, ${v.maintenanceLeft} moon` : v.status === 'in-port' ? 'ready in port' : v.status}</span>`; pri = 62; }
    else if (v.kind === 'auv') { txt = `<span class="wn">${v.name}</span><br><span class="sub">${v.status === 'lost' ? 'contact lost' : 'below rated depth, contact uncertain'}</span>`; pri = 58; }
    else if (v.kind === 'swarm') { txt = `<span class="wn">12 gliders</span> <span class="sub">biology, weather</span>`; pri = 40; }
    if (!txt) continue;
    const yOff = v.status === 'maintenance' ? -40 : 0;
    const x = o.kind === 'swarm' ? (o.x0 + o.x1) / 2 : o.x; const y = (o.kind === 'auv' ? o.y : o.kind === 'swarm' ? WL + 80 : WL - 70) + yOff;
    L({ id: 'v-' + v.id, html: txt, x, y, anchor: o.kind === 'auv' ? 'l' : 'b', dx: o.kind === 'auv' ? 26 : 0, pri, alts: [[0, -14, 'b'], [70, 0, 'l']] });
  }
  // rivals
  for (const r of objs.rivals) {
    if (r.id === 'abyssal') L({ id: 'rv-ab', html: `<span class="wn">Abyssal Analytics</span><br><span class="sub">${pct(A.rival(state, 'abyssal').share)} of the market · bidding</span>`, x: r.x, y: WL - 74, anchor: 'b', pri: 80, alts: [[0, -20, 'b']] });
    if (r.id === 'abyssal-halde') L({ id: 'rv-ab2', html: `<span class="wn">Abyssal</span> <span class="sub">probing Halde</span>`, x: r.x, y: WL - 66, anchor: 'b', pri: 76 });
    if (r.id === 'tidewright') L({ id: 'rv-tw', html: `<span class="wn">Tidewright</span><br><span class="sub">${pct(A.rival(state, 'tidewright').share)} · ${A.rival(state, 'tidewright').openToPartner && !(state.partnerships || []).length ? 'open to a trade' : 'partner'}</span>`, x: r.x, y: WL - 48, anchor: 'b', pri: 78, alts: [[30, -10, 'bl']] });
    if (r.id === 'meridian') L({ id: 'rv-me', html: `<span class="wn">Meridian</span> <span class="sub">${pct(A.rival(state, 'meridian').share)}</span>`, x: r.x, y: WL - 50, anchor: 'b', pri: 46 });
  }
  // contracts
  if (objs.turbines.length) { const vw = A.contract(state, 'vesper-wind'); const tb = objs.turbines[1]; L({ id: 'ct-vw', html: `<span class="sub">wind consortium ·</span> <b>${vw.payout.toFixed(1)}M</b> <span class="sub">${vw.status === 'won' ? 'ours' : vw.status === 'lost' ? 'went to Abyssal' : `if both models hit 80% by ${vw.deadline}`}</span>`, x: (objs.turbines[0].x + objs.turbines[3].x) / 2, y: WL - 186, anchor: 'b', pri: 74, maxW: 280 }); }
  if (objs.cable) { const cc = A.contract(state, 'corran-cable'); L({ id: 'ct-cc', html: `<span class="sub">cable route ·</span> <b>${cc.payout.toFixed(1)}M</b> <span class="sub">needs half the trench charted</span>`, x: objs.cable.x0 + 60, y: sc.seabedAt(objs.cable.x0 + 60) + 4, anchor: 'tl', pri: 50, maxW: 220, cls: 'on-stone' }); }
  if (objs.rated) L({ id: 'rated', html: `<span class="sub">rated depth</span>`, x: objs.rated.x1 - 6, y: objs.rated.y - 4, anchor: 'br', pri: 36 });
  // models where they act
  const bed = A.model(state, 'bedrock'), tw = A.model(state, 'tidewatch'), sh = A.model(state, 'shoal');
  const vsp = objs.regions.find(r => r.id === 'vesper'); if (vsp) L({ id: 'm-bed', html: `<span class="wn">Bedrock</span> v${bed.version} <b>${pct(bed.accuracy)}</b><br><span class="sub">${bed.status === 'training' ? `training ${Math.round(bed.training.progress)} of ${bed.training.length} · ` : ''}seabed ${pct(A.coverage(state, 'vesper', 'seabed'))} classified</span>`, x: vsp.x, y: sc.seabedAt(vsp.x) + 22, anchor: 't', pri: lens === 'models' ? 97 : 68, cls: 'on-stone' });
  const hsp = objs.regions.find(r => r.id === 'halde'); if (hsp) L({ id: 'm-tw', html: `<span class="wn">Tidewatch</span> v${tw.version} <b>${pct(A.modelAccuracy(state, 'tidewatch', 'halde'))}</b> <span class="sub">here</span><br><span class="sub">currents ${pct(A.coverage(state, 'halde', 'currents'))} measured · ${tw.clients} clients</span>`, x: hsp.x + 40, y: WL + 150, anchor: 't', pri: lens === 'models' ? 97 : 66, alts: [[0, 50, 't'], [0, 96, 't']] });
  const ssp = objs.regions.find(r => r.id === 'shelf'); if (ssp) L({ id: 'm-sh', html: `<span class="wn">Shoal</span> v${sh.version} <b>${pct(sh.accuracy)}</b> <span class="sub">fish stocks</span>`, x: ssp.x + 40, y: WL + 132, anchor: 't', pri: lens === 'models' ? 96 : 44 });
  return out;
}

export function keepouts(sc) {
  const o = sc.objs; const WL = SEC.WL; const k = [];
  k.push({ x: o.moon.x - 26, y: o.moon.y - 26, w: 52, h: 52 });
  for (const f of o.fleet) if (f.kind === 'vessel') k.push({ x: f.x - 60, y: WL - 54, w: 120, h: 56 });
  for (const r of o.rivals) if (!r.far) k.push({ x: r.x - 70, y: WL - 60, w: 140, h: 62 });
  // the race's threads stay legible: no label over them
  if (sc.races && A.contract(sc.state, 'vesper-wind').status === 'bidding') { const x0 = moonPos(sc.state.turn).x + 24, x1 = moonPos(A.contract(sc.state, 'vesper-wind').deadline).x - 20; if (x1 > x0) k.push({ x: x0, y: RIBBON.barY - 62, w: x1 - x0, h: 112 }); }
  const h = o.hall; k.push({ x: h.x0, y: h.top - 6, w: (h.offerX + 2 * (h.bayW + 12)) - h.x0, h: h.bayH + 10 });
  return k;
}
