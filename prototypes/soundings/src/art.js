// Crafted assets, all drawn in code: vessels in profile, AUVs, gliders, turbines,
// the lantern, the Lantern Hall. Canvas 2D paths only.
import { P } from './palette.js';
import { rgba, clamp, lerp } from './util.js';

const WHITE = '#fbfaf6', SHADE = '#dfe3e5', GLASS = '#2a3644';

// ---------- vessels (origin: waterline amidships; facing +1 right / -1 left) ----------
export const VESSEL_KINDS = {
  survey: { L: 118, free: 11, draft: 9, hull: P.ours, deck: WHITE, accent: P.oursDeep },
  surveyBig: { L: 150, free: 13, draft: 11, hull: P.ours, deck: WHITE, accent: P.oursDeep },
  abyssal: { L: 168, free: 15, draft: 12, hull: P.abyssal, deck: '#ecebf0', accent: '#2a2438' },
  workboat: { L: 72, free: 8, draft: 6, hull: P.tidewright, deck: '#f1f3ee', accent: '#1f5a40' },
  meridian: { L: 128, free: 12, draft: 9, hull: P.meridian, deck: '#eef0f2', accent: '#33425a' },
  cargo: { L: 230, free: 16, draft: 12, hull: '#ffffff', deck: '#ffffff', accent: '#ffffff' },
  pilot: { L: 54, free: 7, draft: 5, hull: '#ffffff', deck: '#ffffff', accent: '#ffffff' },
  ctv: { L: 50, free: 8, draft: 5, hull: P.ours, deck: WHITE, accent: P.oursDeep },
};

function hullPath(g, L, free, draft, bowRise = 1.0) {
  const h = L / 2;
  g.beginPath();
  g.moveTo(-h, -free * 0.9);                   // transom top
  g.lineTo(-h * 0.2, -free * 0.82);            // sheer
  g.quadraticCurveTo(h * 0.6, -free * 0.9, h * 1.02, -free * (1.25 * bowRise)); // bow flare
  g.quadraticCurveTo(h * 0.96, draft * 0.2, h * 0.78, draft);  // stem down to forefoot
  g.lineTo(-h * 0.78, draft * 0.92);           // keel
  g.quadraticCurveTo(-h * 0.98, draft * 0.6, -h * 0.97, draft * 0.05);
  g.closePath();
}

export function drawVessel(g, x, y, kindName, opts = {}) {
  const k = VESSEL_KINDS[kindName]; const s = opts.scale || 1; const face = opts.face || 1;
  const ghost = opts.ghost, alpha = opts.alpha ?? 1, pencil = opts.pencil || opts.inked; const inked = opts.inked;
  const L = k.L, free = k.free, draft = k.draft;
  g.save(); g.translate(x, y); g.scale(s * face, s); g.rotate((opts.roll || 0) * face);
  g.globalAlpha *= alpha;
  const strokeOnly = ghost || pencil;
  const stroke = pencil ? (opts.pencilColor || P.ours) : ghost ? rgba(ghost === true ? '#ffffff' : ghost, 0.95) : null;
  g.lineJoin = 'round';
  // submerged hull, seen through the cut water
  if (!strokeOnly) {
    g.save(); g.beginPath(); g.rect(-L, 0.5, L * 2, draft + 4); g.clip();
    hullPath(g, L, free, draft); g.fillStyle = rgba(k.hull, 0.42); g.fill(); g.restore();
  }
  // hull above water
  g.save(); g.beginPath(); g.rect(-L, -60, L * 2, 60.5); g.clip();
  hullPath(g, L, free, draft);
  if (strokeOnly) { if (inked) { g.fillStyle = rgba(opts.pencilColor || P.ours, 0.18); g.fill(); } else if (pencil) { g.fillStyle = rgba('#ffffff', 0.4); g.fill(); } g.setLineDash(inked ? [] : pencil ? [5, 4] : [4, 3]); g.lineWidth = (inked ? 1.8 : 1.4) / s; g.strokeStyle = stroke; g.stroke(); g.setLineDash([]); }
  else {
    g.fillStyle = k.hull; g.fill();
    // light from upper left: a lit sheer strake and a darker lower hull
    const gr = g.createLinearGradient(0, -free, 0, 0); gr.addColorStop(0, rgba('#ffffff', 0.16)); gr.addColorStop(0.5, rgba('#ffffff', 0)); gr.addColorStop(1, rgba('#000000', 0.12));
    g.fillStyle = gr; g.fill();
    g.fillStyle = rgba(k.accent, 0.9); g.fillRect(-L / 2, -1.6, L, 1.6); // boot-top
  }
  g.restore();
  if (kindName === 'cargo') drawCargoTop(g, L, free, stroke || WHITE, strokeOnly, s);
  else if (kindName === 'pilot') drawPilotTop(g, L, free, stroke || WHITE, strokeOnly, s);
  else if (kindName === 'ctv') drawCtvTop(g, L, free, strokeOnly, stroke, s);
  else drawSuperstructure(g, kindName, k, strokeOnly, stroke, s, opts);
  g.restore();
}

function box(g, x, y, w, h, fill, strokeOnly, stroke, s, r = 1.5) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (strokeOnly) { g.lineWidth = 1.2 / s; g.strokeStyle = stroke; g.setLineDash([4, 3]); g.stroke(); g.setLineDash([]); }
  else { g.fillStyle = fill; g.fill(); }
}
function line(g, pts, w, col) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.lineWidth = w; g.strokeStyle = col; g.stroke(); }
function windows(g, x, y, n, w, gap) { g.fillStyle = GLASS; for (let i = 0; i < n; i++) g.fillRect(x + i * (w + gap), y, w, 2.6); }

function drawSuperstructure(g, kind, k, strokeOnly, stroke, s, opts) {
  const L = k.L, f = k.free; const ink = strokeOnly ? stroke : '#3a4654';
  const deck = -f * 0.86;
  if (kind === 'survey' || kind === 'surveyBig') {
    const q = L / 118;
    // forward deckhouse and bridge
    box(g, 6 * q, deck - 15 * q, 40 * q, 15 * q, k.deck, strokeOnly, stroke, s, 2);
    box(g, 12 * q, deck - 25 * q, 28 * q, 10.5 * q, k.deck, strokeOnly, stroke, s, 2);
    if (!strokeOnly) {
      g.fillStyle = SHADE; g.fillRect(6 * q, deck - 3 * q, 40 * q, 3 * q);
      windows(g, 15 * q, deck - 22 * q, 5, 3.4 * q, 1.6 * q); windows(g, 10 * q, deck - 11 * q, 6, 3.6 * q, 2.2 * q);
    }
    // mast and radar
    line(g, [27 * q, deck - 25 * q, 27 * q, deck - 46 * q], 1.6 / s, ink);
    line(g, [21 * q, deck - 40 * q, 33 * q, deck - 40 * q], 1.6 / s, ink);
    line(g, [27 * q, deck - 46 * q, 27 * q, deck - 52 * q], 1 / s, ink);
    // stern A-frame (the survey gantry) and a winch
    const ac = strokeOnly ? stroke : P.oursDeep;
    line(g, [-50 * q, deck, -42 * q, deck - 24 * q, -34 * q, deck], 2.2 / s, ac);
    line(g, [-42 * q, deck - 24 * q, -54 * q, deck - 21 * q], 1.6 / s, ac);
    box(g, -28 * q, deck - 6 * q, 9 * q, 6 * q, strokeOnly ? null : '#c8ced3', strokeOnly, stroke, s, 1);
    if (opts.cast) { // cast line from the A-frame (current profiling / CTD)
      g.save(); g.setLineDash([2, 3]); line(g, [-54 * q, deck - 21 * q, -56 * q, opts.cast], 1 / s, rgba(P.ink, 0.55)); g.restore();
    }
    if (opts.auvs) for (let i = 0; i < opts.auvs; i++) { // AUVs on deck
      g.save(); g.translate((-18 + i * 12) * q, deck - 3.2 * q); drawAUVShape(g, 0.55 * q, strokeOnly, stroke); g.restore();
    }
  } else if (kind === 'abyssal') {
    const q = L / 168;
    box(g, 22 * q, deck - 18 * q, 56 * q, 18 * q, k.deck, strokeOnly, stroke, s, 2);
    box(g, 30 * q, deck - 32 * q, 40 * q, 14 * q, k.deck, strokeOnly, stroke, s, 2);
    box(g, 38 * q, deck - 42 * q, 22 * q, 10 * q, k.deck, strokeOnly, stroke, s, 2);
    if (!strokeOnly) { windows(g, 33 * q, deck - 28 * q, 7, 3.6 * q, 1.6 * q); windows(g, 41 * q, deck - 39 * q, 4, 3.2 * q, 1.6 * q); g.fillStyle = '#d4d2dc'; g.fillRect(22 * q, deck - 3 * q, 56 * q, 3 * q); }
    box(g, -6 * q, deck - 24 * q, 12 * q, 24 * q, strokeOnly ? null : '#cfccd8', strokeOnly, stroke, s, 2); // stack
    line(g, [49 * q, deck - 42 * q, 49 * q, deck - 66 * q], 1.8 / s, ink); line(g, [41 * q, deck - 58 * q, 57 * q, deck - 58 * q], 1.6 / s, ink);
    line(g, [-60 * q, deck, -60 * q, deck - 30 * q, -40 * q, deck - 30 * q], 2 / s, ink);
    // multibeam gondola under the hull
    if (!strokeOnly) { g.fillStyle = k.hull; g.beginPath(); g.ellipse(10 * q, k.draft + 3 * q, 16 * q, 4 * q, 0, 0, Math.PI * 2); g.globalAlpha *= 0.5; g.fill(); g.globalAlpha /= 0.5; }
  } else if (kind === 'workboat') {
    const q = L / 72;
    box(g, -16 * q, deck - 15 * q, 22 * q, 15 * q, k.deck, strokeOnly, stroke, s, 2);
    if (!strokeOnly) windows(g, -13 * q, deck - 11 * q, 4, 3 * q, 1.8 * q);
    line(g, [-5 * q, deck - 15 * q, -5 * q, deck - 30 * q], 1.4 / s, ink);
    line(g, [18 * q, deck, 30 * q, deck - 14 * q], 1.6 / s, strokeOnly ? stroke : '#1f5a40');
  } else if (kind === 'meridian') {
    const q = L / 128;
    box(g, -4 * q, deck - 16 * q, 46 * q, 16 * q, k.deck, strokeOnly, stroke, s, 2);
    box(g, 6 * q, deck - 27 * q, 26 * q, 11 * q, k.deck, strokeOnly, stroke, s, 2);
    if (!strokeOnly) windows(g, 9 * q, deck - 24 * q, 5, 3.2 * q, 1.6 * q);
    box(g, -22 * q, deck - 26 * q, 10 * q, 26 * q, strokeOnly ? null : '#c0c7d1', strokeOnly, stroke, s, 1);
    line(g, [20 * q, deck - 27 * q, 20 * q, deck - 52 * q], 1.5 / s, ink); line(g, [-46 * q, deck, -46 * q, deck - 34 * q], 1.4 / s, ink);
  }
}
function drawCargoTop(g, L, f, col, strokeOnly, s) {
  const deck = -f * 0.86;
  g.save(); g.setLineDash([4, 3]); g.lineWidth = 1.2 / s; g.strokeStyle = col;
  for (let i = 0; i < 9; i++) { g.strokeRect(-L / 2 + 22 + i * 17, deck - 12 - (i % 3 === 1 ? 6 : 0), 15, 12 + (i % 3 === 1 ? 6 : 0)); }
  g.strokeRect(-L / 2 + 4, deck - 26, 16, 26);
  g.restore();
}
function drawPilotTop(g, L, f, col, strokeOnly, s) {
  const deck = -f * 0.86; g.save();
  if (strokeOnly) { g.setLineDash([4, 3]); g.lineWidth = 1.2 / s; g.strokeStyle = col; g.strokeRect(-8, deck - 10, 18, 10); }
  else { g.fillStyle = WHITE; g.fillRect(-8, deck - 10, 18, 10); g.fillStyle = GLASS; g.fillRect(-5, deck - 8, 12, 2.4); }
  g.restore();
}
// crew transfer vessel: the follow-on maintenance contract's boat at the turbines
function drawCtvTop(g, L, f, strokeOnly, stroke, s) {
  const deck = -f * 0.86;
  box(g, -6, deck - 11, 20, 11, WHITE, strokeOnly, stroke, s, 2);
  if (!strokeOnly) { g.fillStyle = GLASS; g.fillRect(-3, deck - 8, 14, 2.6); }
  line(g, [4, deck - 11, 4, deck - 22], 1.2 / s, strokeOnly ? stroke : '#3a4654');
  line(g, [16, deck, 24, deck - 4], 2 / s, strokeOnly ? stroke : P.oursDeep); // the bow fender that pushes on the tower
}
function drawAUVShape(g, s, strokeOnly, stroke) {
  g.save(); g.scale(s, s);
  g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(-14, -4, -8, -4); g.lineTo(9, -4); g.quadraticCurveTo(15, -3.6, 16, 0); g.quadraticCurveTo(15, 3.6, 9, 4); g.lineTo(-8, 4); g.quadraticCurveTo(-14, 4, -14, 0); g.closePath();
  if (strokeOnly) { g.strokeStyle = stroke; g.lineWidth = 1.2; g.stroke(); }
  else { g.fillStyle = P.ours; g.fill(); g.fillStyle = WHITE; g.fillRect(-4, -4, 3, 8); g.fillStyle = '#3a4654'; g.fillRect(-16, -1.2, 3, 2.4); }
  g.beginPath(); g.moveTo(-12, -4); g.lineTo(-15, -8); g.lineTo(-11, -4); g.fillStyle = strokeOnly ? 'transparent' : P.oursDeep; g.fill();
  g.restore();
}
export function drawAUV(g, x, y, s = 1, opts = {}) { g.save(); g.translate(x, y); g.rotate(opts.tilt || 0); if (opts.alpha != null) g.globalAlpha *= opts.alpha; drawAUVShape(g, s, opts.ghost, opts.ghost ? rgba('#ffffff', 0.9) : null); g.restore(); }
export function drawGlider(g, x, y, ang, s = 1) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  g.fillStyle = P.ours; g.beginPath(); g.ellipse(0, 0, 6, 1.6, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = P.oursDeep; g.lineWidth = 1; g.beginPath(); g.moveTo(-1, 0); g.lineTo(-3, -4); g.stroke();
  g.restore();
}

// ---------- turbines (client infrastructure) ----------
// state: 'ghost' | 'likely' | 'solid' | 'ours' | 'theirs' | 'tidewright'
export function drawTurbine(g, x, wl, seabedY, height, rot, state, t = 0) {
  const top = wl - height; const R = height * 0.3;
  const ghost = state === 'ghost' || state === 'likely';
  const col = state === 'theirs' ? '#5a5566' : state === 'tidewright' ? P.tidewright : '#ffffff';
  if (state === 'ghost' || state === 'likely') {
    // planned: a yellow special-mark buoy on each site, and the turbine as a faint shape in the haze
    g.save(); g.globalAlpha *= state === 'likely' ? 0.38 : 0.22; g.fillStyle = '#f4f6f4';
    g.beginPath(); g.moveTo(x - 2.4, wl - 2); g.lineTo(x - 1.3, top + 4); g.lineTo(x + 1.3, top + 4); g.lineTo(x + 2.4, wl - 2); g.closePath(); g.fill();
    g.beginPath(); g.roundRect(x - 5, top - 3.5, 12, 7, 2.5); g.fill();
    for (let i = 0; i < 3; i++) { const a = rot + i * Math.PI * 2 / 3; g.beginPath(); g.moveTo(x - 4, top); g.lineTo(x - 4 + Math.cos(a) * R, top + Math.sin(a) * R); g.lineWidth = 2.4; g.strokeStyle = '#f4f6f4'; g.stroke(); }
    g.restore();
    const b = Math.sin(t * 1.3 + x) * 1; g.save(); g.translate(x, wl + b);
    g.fillStyle = '#e6b625'; g.beginPath(); g.moveTo(-4, 0); g.lineTo(-2.5, -10); g.lineTo(2.5, -10); g.lineTo(4, 0); g.closePath(); g.fill(); g.strokeStyle = rgba('#3a3320', 0.7); g.lineWidth = 0.8; g.stroke();
    g.strokeStyle = rgba('#3a3320', 0.8); g.lineWidth = 1; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, -14); g.stroke(); g.beginPath(); g.arc(0, -16, 2.4, 0, Math.PI * 2); g.fillStyle = '#e6b625'; g.fill();
    g.restore(); return;
  }
  g.save();
  // monopile into the seabed
  g.lineWidth = ghost ? 1.2 : 2.4; g.strokeStyle = ghost ? rgba('#ffffff', 0.85) : rgba(col === '#ffffff' ? '#f4f2ec' : col, 0.95);
  if (ghost) g.setLineDash([4, 4]);
  // a planned turbine marks only its pile head; a built one is driven into the seabed
  if (ghost) { g.beginPath(); g.moveTo(x, wl); g.lineTo(x, wl + 16); g.stroke(); } else { g.strokeStyle = rgba(state === 'theirs' ? '#4b4558' : '#c4cfd2', 0.75); g.lineWidth = 2; g.beginPath(); g.moveTo(x, wl); g.lineTo(x, seabedY + 8); g.stroke(); g.fillStyle = rgba('#6d7571', 0.9); g.beginPath(); g.ellipse(x, seabedY + 1, 9, 3, 0, Math.PI, 0); g.fill(); }
  // tower
  g.beginPath(); g.moveTo(x - 2.6, wl - 2); g.lineTo(x - 1.4, top + 4); g.lineTo(x + 1.4, top + 4); g.lineTo(x + 2.6, wl - 2); g.closePath();
  if (ghost) { g.lineWidth = 1.1; g.strokeStyle = rgba('#ffffff', state === 'likely' ? 1 : 0.9); g.stroke(); }
  else { g.fillStyle = col === '#ffffff' ? '#f6f4ef' : col; g.fill(); g.fillStyle = rgba('#8b95a3', 0.35); g.fillRect(x, top + 4, 1.8, wl - top - 6); }
  g.setLineDash([]);
  // transition piece: ours is marked in signal orange
  if (state === 'ours') { g.fillStyle = P.ours; g.fillRect(x - 3.6, wl - 12, 7.2, 10); g.fillRect(x - 1.9, top + (wl - top) * 0.3, 3.8, (wl - top) * 0.08); }
  if (state === 'tidewright') { g.fillStyle = P.tidewright; g.fillRect(x - 3.4, wl - 9, 6.8, 7); }
  // nacelle
  g.beginPath(); g.roundRect(x - 5, top - 3.5, 12, 7, 2.5);
  if (ghost) { g.strokeStyle = rgba('#ffffff', 0.95); g.lineWidth = 1.1; g.setLineDash([3, 2]); g.stroke(); g.setLineDash([]); }
  else { g.fillStyle = state === 'ours' ? P.ours : col === '#ffffff' ? '#f6f4ef' : col; g.fill(); }
  // blades
  for (let i = 0; i < 3; i++) {
    const a = rot + i * Math.PI * 2 / 3; const ca = Math.cos(a), sa = Math.sin(a);
    g.beginPath(); g.moveTo(x - 4, top);
    g.quadraticCurveTo(x - 4 + ca * R * 0.5 - sa * 2.6, top + sa * R * 0.5 + ca * 2.6, x - 4 + ca * R, top + sa * R);
    g.quadraticCurveTo(x - 4 + ca * R * 0.4 + sa * 1.2, top + sa * R * 0.4 - ca * 1.2, x - 4, top);
    if (ghost) { g.strokeStyle = rgba('#ffffff', 0.95); g.lineWidth = 1; g.stroke(); }
    else { g.fillStyle = col === '#ffffff' ? '#fbfaf7' : col; g.fill(); g.strokeStyle = rgba('#7d8794', 0.5); g.lineWidth = 0.6; g.stroke(); }
  }
  g.beginPath(); g.arc(x - 4, top, 2.2, 0, Math.PI * 2); g.fillStyle = ghost ? rgba('#ffffff', 0.9) : '#e9e6df'; g.fill();
  g.restore();
}

// ---------- the lantern on the headland ----------
export function drawLantern(g, x, y, glow = 1, t = 0) {
  g.save(); g.translate(x, y);
  // tower
  g.beginPath(); g.moveTo(-7, 0); g.lineTo(-4.5, -44); g.lineTo(4.5, -44); g.lineTo(7, 0); g.closePath(); g.fillStyle = WHITE; g.fill();
  g.fillStyle = rgba('#9aa3ad', 0.35); g.beginPath(); g.moveTo(1, 0); g.lineTo(1, -44); g.lineTo(4.5, -44); g.lineTo(7, 0); g.closePath(); g.fill();
  g.fillStyle = P.ours; g.fillRect(-6, -24, 12, 6);
  // gallery and lantern room
  g.fillStyle = '#3a4654'; g.fillRect(-7.5, -46, 15, 2);
  const lg = g.createRadialGradient(0, -51, 0, 0, -51, 26 * glow + 6); lg.addColorStop(0, rgba('#fff1cf', 0.95)); lg.addColorStop(0.3, rgba('#ffd48a', 0.4)); lg.addColorStop(1, rgba('#ffd48a', 0));
  g.fillStyle = lg; g.beginPath(); g.arc(0, -51, 26 * glow + 6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffe7b3'; g.fillRect(-4, -55, 8, 9); g.strokeStyle = '#3a4654'; g.lineWidth = 1; g.strokeRect(-4, -55, 8, 9);
  g.beginPath(); g.moveTo(-5.5, -55); g.lineTo(0, -61); g.lineTo(5.5, -55); g.closePath(); g.fillStyle = '#3a4654'; g.fill();
  g.restore();
}

// ---------- the Lantern Hall: vaulted bays carved into pale stone ----------
// Compute is lanterns: each bay holds sixteen hung lamps (one per unit). Training lamps
// burn orange, serving lamps warm white, idle lamps hang dark. Never a grid of dots.
// lamps: array of 'train' | 'serve' | 'idle' ; bayKind: 'owned' | 'leased' | 'block' | 'offer' | 'cluster' | 'future'
export function drawBay(g, x, y, w, h, lamps, bayKind, opts = {}) {
  const t = opts.t || 0; const pencil = opts.pencil; const hover = opts.hover;
  g.save();
  const r = w / 2;
  const vault = () => { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + r); g.arc(x + r, y + r, r, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); };
  if (bayKind === 'offer' || bayKind === 'cluster' || bayKind === 'future') {
    vault();
    g.fillStyle = rgba('#20242a', hover ? 0.75 : bayKind === 'future' ? 0.35 : 0.55); g.fill();
    g.setLineDash(bayKind === 'offer' ? [5, 4] : [2, 3]); g.lineWidth = hover ? 1.8 : 1.2; g.strokeStyle = hover ? P.ours : rgba('#d8dccf', bayKind === 'future' ? 0.35 : 0.6); g.stroke(); g.setLineDash([]);
    if (bayKind === 'offer') { // a door, ajar
      g.strokeStyle = hover ? P.ours : rgba('#d8dccf', 0.65); g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x + w * 0.5, y + h); g.lineTo(x + w * 0.5, y + r * 0.9); g.stroke();
      g.beginPath(); g.arc(x + w * 0.5 - 4, y + h * 0.66, 1.6, 0, Math.PI * 2); g.fillStyle = g.strokeStyle; g.fill();
    } else if (bayKind === 'cluster') { // scaffold
      g.strokeStyle = rgba(P.ink2, 0.5); g.lineWidth = 1;
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x + 3, y + h - i * h / 4); g.lineTo(x + w - 3, y + h - i * h / 4); g.stroke(); }
      g.beginPath(); g.moveTo(x + 4, y + h); g.lineTo(x + w - 4, y + r); g.moveTo(x + w - 4, y + h); g.lineTo(x + 4, y + r); g.stroke();
    }
    g.restore(); return;
  }
  // interior: warm-lit stone, not a dark box
  const load = lamps.filter(l => l !== 'idle').length / Math.max(1, lamps.length);
  const ig = g.createRadialGradient(x + r, y + h * 0.55, 2, x + r, y + h * 0.6, h * 0.95);
  ig.addColorStop(0, pencil ? rgba('#ffd9a8', 0.55) : mixWarm(load)); ig.addColorStop(1, pencil ? rgba('#4a3c31', 0.7) : '#3e332b');
  vault(); g.fillStyle = ig; g.fill();
  // hung lamps: two staggered rows of eight, on cords of different lengths
  const n = lamps.length; const top = y + r * 0.35;
  lamps.forEach((l, i) => {
    const row = i % 2, col = Math.floor(i / 2); const cols = Math.ceil(n / 2);
    const cx = x + 6 + (w - 12) * ((col + (row ? 0.75 : 0.25)) / cols);
    const archTop = y + r - Math.sqrt(Math.max(0, r * r - (cx - x - r) ** 2)) + 2;
    const len = 12 + 26 * frac(Math.sin(i * 12.9898 + x * 0.17) * 43758.5) + row * 14;
    const cy = Math.max(top, archTop) + len;
    g.strokeStyle = rgba(P.stone3, 0.55); g.lineWidth = 0.7; g.beginPath(); g.moveTo(cx, archTop); g.lineTo(cx, cy - 3); g.stroke();
    const flick = 0.86 + 0.14 * Math.sin(t * 2.4 + i * 1.7);
    if (l === 'idle') { g.strokeStyle = rgba(P.stone3, 0.8); g.lineWidth = 1; g.beginPath(); g.roundRect(cx - 1.8, cy - 3, 3.6, 5.4, 1.4); g.stroke(); return; }
    const c = l === 'train' ? P.lampTrain : P.lampWarm;
    const hg = g.createRadialGradient(cx, cy, 0, cx, cy, 9);
    hg.addColorStop(0, rgba(c, (pencil ? 0.45 : 0.8) * flick)); hg.addColorStop(1, rgba(c, 0));
    g.fillStyle = hg; g.beginPath(); g.arc(cx, cy, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = l === 'train' ? (pencil ? rgba(P.ours, 0.7) : P.ours) : (pencil ? rgba('#fff3dc', 0.7) : '#fff7e8');
    g.beginPath(); g.roundRect(cx - 1.9, cy - 3, 3.8, 5.6, 1.5); g.fill();
  });
  // vault edge
  vault(); g.lineWidth = hover ? 2 : 1.4; g.strokeStyle = hover ? P.ours : (bayKind === 'owned' ? rgba('#16191a', 0.9) : rgba(P.oursDeep, 0.9));
  if (bayKind !== 'owned') g.setLineDash(bayKind === 'block' ? [3, 3] : [6, 3]);
  if (pencil) { g.setLineDash([4, 4]); g.strokeStyle = '#e3d6c4'; }
  g.stroke(); g.setLineDash([]);
  g.fillStyle = rgba(P.stone3, 0.8); g.fillRect(x - 2, y + h, w + 4, 2);
  g.restore();
}
const frac = (v) => v - Math.floor(v);
function mixWarm(load) { const a = 0.35 + 0.6 * load; return rgba('#ffcf8f', a); }

// a person, 7 px tall: the company is people as well as lamps
export function drawFigure(g, x, y, step = 0, col = '#3a4654') {
  g.save(); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 1.3; g.lineCap = 'round';
  g.beginPath(); g.arc(x, y - 7.2, 1.5, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(x, y - 5.6); g.lineTo(x, y - 2.4); g.stroke();
  const s = Math.sin(step) * 1.6; g.beginPath(); g.moveTo(x, y - 2.4); g.lineTo(x - s, y); g.moveTo(x, y - 2.4); g.lineTo(x + s, y); g.stroke();
  g.restore();
}

// the wind consortium's met mast: the client's own instrument, from whose arms the
// bidders' lines hang; the client's mark is a white bar on its jacket
export function drawMast(g, x, wl, seabedY, opts = {}) {
  g.save(); g.lineJoin = 'round';
  const top = wl - 78, deck = wl - 12;
  // jacket below water
  g.strokeStyle = rgba('#ffffff', 0.7); g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(x - 7, wl); g.lineTo(x - 10, seabedY + 4); g.moveTo(x + 7, wl); g.lineTo(x + 10, seabedY + 4); g.stroke();
  g.lineWidth = 0.8; for (let y = wl + 14; y < seabedY - 8; y += 26) { g.beginPath(); g.moveTo(x - 7 - (y - wl) * 0.01, y); g.lineTo(x + 7 + (y - wl + 26) * 0.01, y + 26); g.stroke(); }
  // lattice tower above water
  g.strokeStyle = '#f6f4ef'; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(x - 6, deck); g.lineTo(x - 2, top); g.moveTo(x + 6, deck); g.lineTo(x + 2, top); g.stroke();
  g.strokeStyle = rgba(P.ink2, 0.55); g.lineWidth = 0.7;
  for (let y = deck - 2; y > top + 6; y -= 10) { const w0 = 6 - (deck - y) / (deck - top) * 4; g.beginPath(); g.moveTo(x - w0, y); g.lineTo(x + w0 - 0.6, y - 10); g.stroke(); }
  g.strokeStyle = rgba(P.ink2, 0.7); g.lineWidth = 1; g.beginPath(); g.moveTo(x - 6, deck); g.lineTo(x - 2, top); g.moveTo(x + 6, deck); g.lineTo(x + 2, top); g.stroke();
  // platform and the two arms
  g.fillStyle = '#f6f4ef'; g.fillRect(x - 14, deck, 28, 4); g.strokeStyle = rgba(P.ink2, 0.6); g.strokeRect(x - 14, deck, 28, 4);
  const arm = opts.arm || 22;
  g.strokeStyle = '#f6f4ef'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - arm - 4, top + 14); g.lineTo(x + arm + 4, top + 14); g.stroke();
  g.strokeStyle = rgba(P.ink2, 0.6); g.lineWidth = 0.8; g.beginPath(); g.moveTo(x - arm - 4, top + 15.5); g.lineTo(x + arm + 4, top + 15.5); g.stroke();
  // anemometer and vane at the top
  g.strokeStyle = rgba(P.ink2, 0.8); g.lineWidth = 1; g.beginPath(); g.moveTo(x, top); g.lineTo(x, top - 10); g.stroke();
  const sp = (opts.t || 0) * 6; for (let i = 0; i < 3; i++) { const a = sp + i * 2.09; g.beginPath(); g.arc(x + Math.cos(a) * 4, top - 10 + Math.sin(a) * 1.2, 1.3, 0, Math.PI * 2); g.fillStyle = rgba(P.ink2, 0.8); g.fill(); }
  g.restore();
  return { armY: top + 14 };
}
// a spar buoy: the float a bid line hangs from where there is no mast
export function drawBuoy(g, x, wl, col, t = 0) {
  g.save(); const b = Math.sin(t * 1.3 + x) * 1.2;
  g.translate(x, wl + b);
  g.fillStyle = rgba(col, 0.35); g.fillRect(-2.5, 0, 5, 10);
  g.beginPath(); g.moveTo(-5, 0); g.lineTo(-3, -18); g.lineTo(3, -18); g.lineTo(5, 0); g.closePath(); g.fillStyle = col; g.fill();
  g.fillStyle = '#fbfaf6'; g.fillRect(-4, -10, 8, 3.2);
  g.strokeStyle = rgba(P.ink, 0.7); g.lineWidth = 1; g.beginPath(); g.moveTo(0, -18); g.lineTo(0, -27); g.stroke();
  g.beginPath(); g.moveTo(-4, -24); g.lineTo(4, -24); g.stroke();
  g.restore();
  return { topY: wl - 24 };
}
// a hydrothermal vent on the ridge: shimmering warm water rising from a chimney
export function drawVent(g, x, y, t, alpha = 1, h = 150) {
  g.save(); g.globalAlpha *= alpha;
  g.fillStyle = rgba('#6b5b5e', 0.9); g.beginPath(); g.moveTo(x - 5, y + 2); g.lineTo(x - 2, y - 14); g.lineTo(x + 2, y - 14); g.lineTo(x + 5, y + 2); g.closePath(); g.fill();
  const gl = g.createRadialGradient(x, y - 14, 0, x, y - 14, 14); gl.addColorStop(0, rgba('#ffb27a', 0.9)); gl.addColorStop(1, rgba('#ffb27a', 0)); g.fillStyle = gl; g.beginPath(); g.arc(x, y - 14, 14, 0, Math.PI * 2); g.fill();
  for (let k = 0; k < 4; k++) {
    g.beginPath(); const ph = t * 1.1 + k * 1.7 + x;
    for (let yy = y - 14; yy > y - 14 - h; yy -= 4) { const f = (y - 14 - yy) / h; const xx = x + Math.sin(yy * 0.06 + ph) * (2 + f * 14) + f * 10 * Math.sin(ph * 0.4); yy === y - 14 ? g.moveTo(xx, yy) : g.lineTo(xx, yy); }
    g.strokeStyle = rgba(k % 2 ? '#ffd0a6' : P.ember, (0.5 - k * 0.09)); g.lineWidth = 2.4 - k * 0.4; g.stroke();
  }
  g.restore();
}
