// The basin. An invented 2D world (520 x 300 km) from which every section is cut.
// Presentation-only geography: the sim knows regions by id and coverage; this module
// gives them a place, a seabed and a set of potential sounding sites.
import { clamp, lerp, smooth, fbm, halton, mulberry } from './util.js';

export const WORLD = { W: 520, H: 300 };
export const HOME = { x: 33, y: 112, name: 'Lantern' };
// The lantern's beam: the default section runs from home, east-south-east, through
// Shelf North, Vesper Banks, Halde Strait, Corran Trench and Ember Ridge.
export const DEFAULT_ANGLE = Math.atan2(0.205, 1);

// Region shapes. Sim ids first; the rest exist in the basin for later tiers / late game.
export const REGIONS = [
  { id: 'shelf', name: 'Shelf North', cx: 66, cy: 78, rx: 80, ry: 66, rot: 0.2, sed: 'sand' },
  { id: 'vesper', name: 'Vesper Banks', cx: 132, cy: 136, rx: 46, ry: 27, rot: -0.33, sed: 'sand' },
  { id: 'halde', name: 'Halde Strait', cx: 230, cy: 152, rx: 58, ry: 20, rot: 0.04, sed: 'gravel' },
  { id: 'corran', name: 'Corran Trench', cx: 318, cy: 160, rx: 36, ry: 150, rot: -0.12, sed: 'mud' },
  { id: 'ember', name: 'Ember Ridge', cx: 436, cy: 150, rx: 30, ry: 150, rot: -0.04, sed: 'basalt' },
  { id: 'gannet', name: 'Gannet Rise', cx: 288, cy: 58, rx: 26, ry: 24, rot: 0, sed: 'rock' },
  { id: 'skerry', name: 'Skerry Flats', cx: 86, cy: 234, rx: 56, ry: 40, rot: 0.1, sed: 'sand' },
  { id: 'orme', name: 'Orme Deep', cx: 372, cy: 262, rx: 62, ry: 30, rot: 0.1, sed: 'mud' },
  { id: 'sable', name: 'Sable Reach', cx: 214, cy: 34, rx: 64, ry: 22, rot: 0.05, sed: 'gravel' },
];
export const REGION = Object.fromEntries(REGIONS.map(r => [r.id, r]));

// ---- coastlines ----
const coastW = (y) => 19 + 6 * Math.sin(y / 21 + 0.5) + 4 * Math.sin(y / 7.3) + 15 * Math.exp(-(((y - 112) / 7.5) ** 2));
const coastN = (x) => (x < 360 ? 9 + 6 * Math.sin(x / 27) + 3.5 * Math.sin(x / 11 + 2) : 9 - (x - 360) * 0.25);
const coastS = (x) => 287 - 6 * Math.sin(x / 30) - 4 * Math.sin(x / 9 + 1);
function peninsula(x, y) { // the Hook: the southern shore of Halde Strait
  const a = 1 - Math.hypot((x - 226) / 64, (y - 236) / 61);
  const b = 1 - Math.hypot((x - 176) / 40, (y - 262) / 40);
  return Math.max(a, b) * 40;
}
const coastE = (y) => 507 + 5 * Math.sin(y / 17) + 3 * Math.sin(y / 5);
function isle(x, y) { // Halde Isle
  const wx = x + 6 * fbm(x / 14, y / 14, 2, 19), wy = y + 5 * fbm(x / 12, y / 12, 2, 23);
  const r1 = Math.hypot((wx - 236) / 30, (wy - 116) / 13.5), r2 = Math.hypot((wx - 210) / 15, (wy - 124) / 9);
  return (1 - Math.min(r1, r2)) * 15 + 2.5 * fbm(x / 6, y / 6, 2, 9);
}
function skerries(x, y) {
  let m = -99;
  for (const [sx, sy, sr] of [[70, 228, 3.2], [92, 244, 2.4], [104, 226, 1.8], [62, 250, 2.2]]) m = Math.max(m, sr - Math.hypot(x - sx, y - sy));
  return m;
}
export function landness(x, y) {
  const wob = 2.6 * fbm(x / 9, y / 9, 3, 5) + 1.1 * fbm(x / 3, y / 3, 2, 6);
  return Math.max(coastW(y) - x, coastN(x) - y, y - coastS(x), x - coastE(y), isle(x, y), skerries(x, y), peninsula(x, y)) + wob;
}

// ---- true elevation (m): positive land, negative water depth ----
function trueElev(x, y) {
  const L = landness(x, y);
  if (L > 0) return 4 + 34 * Math.pow(L, 0.75) * (0.75 + 0.5 * fbm(x / 14, y / 14, 3, 4));
  const c = -L; // km offshore (approx.)
  let D = 14 + 206 * smooth(0, 96, c);
  const wx = x + 26 * fbm(y / 60, 0.7, 2, 91) + 10 * Math.sin(y / 31);
  const deep = smooth(250, 318, wx) * smooth(4, 52, c);
  D += 2050 * deep + 500 * deep * fbm(x / 30, y / 30, 2, 8) + 420 * deep * fbm(x / 48 + 3, y / 48, 3, 97);
  // the home trough between the headland and the Banks
  D = Math.max(D, 205 * Math.exp(-(((x - 72) / 20) ** 2 + ((y - 120) / 34) ** 2)) * smooth(2, 14, c));
  // Halde Strait channel
  const yc = 151 + 4 * Math.sin(x / 9);
  const chan = 430 * Math.exp(-(((y - yc) / 8.5) ** 2)) * smooth(172, 196, x) * (1 - smooth(272, 292, x));
  const sill = 1 - 0.55 * Math.exp(-(((x - 206) / 7) ** 2));
  D = Math.max(D, (60 + chan) * sill);
  // Vesper Banks: tidal sand ridges
  { const r = REGION.vesper; const ca = Math.cos(r.rot), sa = Math.sin(r.rot);
    const u = ((x - r.cx) * ca + (y - r.cy) * sa), v = (-(x - r.cx) * sa + (y - r.cy) * ca);
    const rr = Math.hypot(u / 48, v / 29);
    const ridges = 0.5 + 0.5 * Math.cos((v + 0.18 * u) * 2 * Math.PI / 7.5);
    const bankD = 11 + 55 * rr * rr + 30 * (1 - ridges) * (0.6 + 0.4 * rr);
    D = lerp(D, Math.min(D, bankD), smooth(1.18, 0.82, rr)); }
  // Skerry Flats
  { const rr = Math.hypot((x - 86) / 58, (y - 234) / 42); D = lerp(D, Math.min(D, 9 + 26 * rr + 8 * fbm(x / 4, y / 4, 2, 7)), smooth(1.15, 0.7, rr)); }
  // Corran Trench (axis tilted N-S)
  { const ax = 337 - (y / 300) * 38 + 9 * Math.sin(y / 37) + 6 * fbm(y / 25, 2.1, 2, 93); const dA = x - ax;
    const tw = smooth(-10, 40, y) * (1 - smooth(272, 312, y));
    D += (3350 * Math.exp(-((dA / 10) ** 2)) + 700 * Math.exp(-((dA / 26) ** 2))) * tw; }
  // Ember Ridge (volcanic crest with cones)
  { const axAt = (yy) => 441 - (yy / 300) * 12 + 13 * Math.sin(yy / 53 + 1) + 6 * fbm(yy / 30, 3.3, 2, 95); const ax = axAt(y); const dB = x - ax;
    const crest = 0.82 + 0.18 * Math.sin(y / 11) + 0.12 * fbm(y / 8, 3, 2, 12);
    const cw = smooth(14, 44, c);
    D += 1250 * Math.exp(-((dB / 26) ** 2)) * (1 - Math.exp(-((dB / 9) ** 2))) * cw; // moat
    D -= 1250 * crest * Math.exp(-((dB / 9.5) ** 2)) * cw;
    for (const [px0, py] of [[440, 128], [438, 168], [442, 90]]) { const px = axAt(py) + (px0 - 441 + (py / 300) * 12); D -= 180 * Math.exp(-((Math.hypot(x - px, y - py) / 4) ** 2)); } }
  // Gannet Rise seamount
  { const r = Math.hypot(x - 288, y - 58); D = lerp(D, Math.min(D, 260 + r * r * 3.2), Math.exp(-((r / 22) ** 2))); }
  // Orme Deep
  D += 1700 * Math.exp(-(((x - 372) / 52) ** 2 + ((y - 262) / 26) ** 2)) * smooth(4, 30, c);
  // texture
  D *= 1 + 0.05 * fbm(x / 9, y / 9, 3, 21);
  D += (2 + 0.012 * D) * fbm(x / 2.2, y / 2.2, 2, 33) * 4;
  return -Math.max(4, D);
}

// ---- gridded fields ----
const RES = 1; // km per cell
export const GW = Math.ceil(WORLD.W / RES) + 1, GH = Math.ceil(WORLD.H / RES) + 1;
export const ELEV = new Float32Array(GW * GH);   // truth (hidden from the player where unmeasured)
export const PRIOR = new Float32Array(GW * GH);  // what anyone "knows" before soundings: a heavily smoothed basin
export const REGION_AT = new Int8Array(GW * GH);  // region index or -1
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) ELEV[j * GW + i] = trueElev(i * RES, j * RES);
blurInto(ELEV, PRIOR, 11);
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
  const k = j * GW + i; if (ELEV[k] > 0) PRIOR[k] = ELEV[k]; // the coast is known
  REGION_AT[k] = ELEV[k] > 0 ? -1 : regionIndexAt(i * RES, j * RES);
}
function blurInto(src, dst, r) {
  const tmp = new Float32Array(src.length);
  const w = []; let ws = 0; for (let k = -r * 2; k <= r * 2; k++) { const v = Math.exp(-(k * k) / (2 * r * r)); w.push(v); ws += v; }
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    let a = 0; for (let k = -r * 2; k <= r * 2; k++) { const ii = clamp(i + k, 0, GW - 1); a += w[k + r * 2] * Math.min(src[j * GW + ii], 0); } tmp[j * GW + i] = a / ws;
  }
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    let a = 0; for (let k = -r * 2; k <= r * 2; k++) { const jj = clamp(j + k, 0, GH - 1); a += w[k + r * 2] * tmp[jj * GW + i]; } dst[j * GW + i] = a / ws;
  }
}
function regionIndexAt(x, y) {
  let best = -1, bd = 1.28;
  REGIONS.forEach((r, idx) => {
    const ca = Math.cos(r.rot), sa = Math.sin(r.rot);
    const u = ((x - r.cx) * ca + (y - r.cy) * sa) / r.rx, v = (-(x - r.cx) * sa + (y - r.cy) * ca) / r.ry;
    const d = Math.hypot(u, v) * (r.id === 'shelf' ? 1.05 : 1);
    if (d < bd) { bd = d; best = idx; }
  });
  return best;
}
export function sample(field, x, y) {
  const fx = clamp(x / RES, 0, GW - 1.001), fy = clamp(y / RES, 0, GH - 1.001);
  const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, k = j * GW + i;
  return lerp(lerp(field[k], field[k + 1], u), lerp(field[k + GW], field[k + GW + 1], u), v);
}
export const elevAt = (x, y) => sample(ELEV, x, y);
export const priorAt = (x, y) => sample(PRIOR, x, y);
export function regionAt(x, y) { const i = REGION_AT[clamp(Math.round(y / RES), 0, GH - 1) * GW + clamp(Math.round(x / RES), 0, GW - 1)]; return i >= 0 ? REGIONS[i] : null; }

// sediment class at a point (truth)
export function sedimentAt(x, y) {
  const r = regionAt(x, y); const d = -elevAt(x, y);
  if (!r) return d > 1500 ? 'mud' : 'sand';
  if (r.id === 'vesper') { const n = fbm(x / 5, y / 5, 3, 41); return n > 0.22 ? 'gravel' : n < -0.3 ? 'mud' : 'sand'; }
  if (r.id === 'halde') return fbm(x / 6, y / 6, 2, 43) > 0.1 ? 'rock' : 'gravel';
  if (r.id === 'corran') return d > 2500 ? 'mud' : 'rock';
  if (r.id === 'ember') return 'basalt';
  if (r.id === 'shelf') return fbm(x / 7, y / 7, 2, 45) > 0.25 ? 'gravel' : 'sand';
  return r.sed;
}

// where survey work starts in each region (on or near the home beam)
const homeDir = { x: Math.cos(DEFAULT_ANGLE), y: Math.sin(DEFAULT_ANGLE) };
const onHome = (s) => ({ x: HOME.x + homeDir.x * s, y: HOME.y + homeDir.y * s });
const SURVEY_ORIGIN = { shelf: onHome(20), vesper: onHome(100), halde: onHome(205), corran: onHome(296), ember: onHome(410) };
// ---- potential sounding sites, per region (deterministic). Coverage c means the first c*N are measured.
const SITE_DENSITY = 0.115; // sites per km^2 at full coverage
export const SITES = {};
for (const r of REGIONS) {
  const pts = []; const n = Math.round(Math.PI * r.rx * r.ry * SITE_DENSITY * 1.35);
  const ca = Math.cos(r.rot), sa = Math.sin(r.rot);
  for (let i = 1; pts.length < n && i < n * 4; i++) {
    const u = (halton(i, 2) * 2 - 1) * r.rx * 1.25, v = (halton(i, 3) * 2 - 1) * r.ry * 1.25;
    const x = r.cx + u * ca - v * sa, y = r.cy + u * sa + v * ca;
    if (x < 0 || y < 0 || x > WORLD.W || y > WORLD.H) continue;
    if (elevAt(x, y) > 0) continue;
    const rr = regionAt(x, y); if (!rr || rr.id !== r.id) continue;
    pts.push({ x, y });
  }
  // survey order: work spreads out from where the company's hulls have worked (dense near, sparse far)
  const o = SURVEY_ORIGIN[r.id] || { x: r.cx, y: r.cy }; const rnd = mulberry(r.cx * 7 + r.cy);
  for (const p of pts) p.key = (0.35 + Math.hypot(p.x - o.x, p.y - o.y) / Math.max(r.rx, r.ry)) * (0.2 + rnd() * 1.6);
  pts.sort((a, b) => a.key - b.key); pts.forEach((p, i) => { p.i = i; });
  SITES[r.id] = pts;
}
// seabed grab sites (sediment classification), sparser
export const GRABS = {};
for (const r of REGIONS) {
  const rnd = mulberry(r.id.length * 97 + r.cx);
  GRABS[r.id] = SITES[r.id].filter(() => rnd() < 0.5).map((p, i) => ({ ...p, i }));
}
// Abyssal's multibeam swath lines over the east Banks (shape: fan); Meridian's old lead-line grid on the shelf
export const ABYSSAL_SWATHS = (() => {
  const out = []; const r = REGION.vesper;
  for (let k = 0; k < 40; k++) { const t = halton(k + 1, 2), u = halton(k + 1, 3); out.push({ x: r.cx + 4 + t * 40, y: r.cy - 22 + u * 44, i: k }); }
  return out.filter(p => elevAt(p.x, p.y) < 0 && regionAt(p.x, p.y)?.id === 'vesper');
})();
export const MERIDIAN_GRID = (() => {
  const out = []; for (let x = 30; x < 150; x += 7) for (let y = 20; y < 100; y += 7) if (elevAt(x, y) < 0 && regionAt(x, y)?.id === 'shelf') out.push({ x, y }); return out;
})();

// ---- beams ----
export function beam(angle, length = 470, start = -26) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  // clip to the world box
  let end = length;
  for (let s = 0; s <= length; s += 2) { const x = HOME.x + dx * s, y = HOME.y + dy * s; if (x < 1 || y < 1 || x > WORLD.W - 1 || y > WORLD.H - 1) { end = s - 2; break; } }
  return { angle, dx, dy, s0: start, s1: end, ox: HOME.x, oy: HOME.y };
}
export const beamPoint = (b, s) => ({ x: b.ox + b.dx * s, y: b.oy + b.dy * s });
// signed lateral distance of a point to the beam, and its along-beam position
export function project(b, x, y) { const px = x - b.ox, py = y - b.oy; return { s: px * b.dx + py * b.dy, d: -px * b.dy + py * b.dx }; }
export function angleThrough(regionId) { const r = REGION[regionId]; return Math.atan2(r.cy - HOME.y, r.cx - HOME.x); }

// Region spans along a beam
export function spans(b, step = 1) {
  const out = []; let cur = null;
  for (let s = Math.max(0, b.s0); s <= b.s1; s += step) {
    const p = beamPoint(b, s); const r = elevAt(p.x, p.y) > 0 ? null : regionAt(p.x, p.y);
    const id = r ? r.id : null;
    if (!cur || cur.id !== id) { if (cur) out.push(cur); cur = { id, s0: s, s1: s }; } else cur.s1 = s;
  }
  if (cur) out.push(cur);
  return out.filter(x => x.id && x.s1 - x.s0 > 6);
}
