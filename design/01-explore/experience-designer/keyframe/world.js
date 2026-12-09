// FATHOM · Slack Water — world model for the key frame.
// One oblique vista: home harbour in the foreground, the worked sea in the middle,
// the unknown at the horizon. Everything is authored here in code.

export const P = { H: 330, B: 1180, CX: 960, WN: 1100, W: 1920, HGT: 1080 };

export const sc = z => 1 / (1 + z);
export function proj(x, z, h = 0) {
  const k = sc(z);
  return [P.CX + x * P.WN * k, P.H + (P.B - P.H) * k - h * P.WN * k * 0.92];
}
export function unproj(sx, sy) {
  const k = (sy - P.H) / (P.B - P.H);
  const z = 1 / k - 1;
  return [(sx - P.CX) / (P.WN * k), z];
}
export const pxPerUnit = z => P.WN * sc(z);

// ---------- noise ----------
function hash(i, j) {
  let h = (i * 374761393 + j * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}
const fade = t => t * t * (3 - 2 * t);
export function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  const fx = fade(x - i), fy = fade(y - j);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
}
export function fbm(x, y, o = 4) {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); n += a; a *= 0.5; f *= 2.03; }
  return s / n;
}
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// ---------- geography ----------
// Mainland lies to the west (smaller x). coastX(z) is the shoreline.
export function coastX(z) {
  let c;
  if (z < 1) c = -0.2 - 0.8 * z;
  else if (z < 2) c = -1.0 - 0.9 * (z - 1);
  else if (z < 4) c = -1.9 - 0.35 * (z - 2);
  else c = -2.6 - 0.25 * (z - 4);
  // organic wobble, scaled with distance so far coast is not ruler-straight
  // wobble kept roughly constant in screen space: frequency in log-depth, amplitude grows with distance
  const lz = Math.log(1 + z) * 7.5;
  c += (fbm(lz + 3.1, 0.7, 4) - 0.5) * 0.05 * (1 + z) * 1.6;
  // harbour bay: the coast steps in around z 0.16..0.34
  c -= 0.11 * Math.exp(-Math.pow((z - 0.25) / 0.07, 2));
  // a headland north of Halde
  c += 0.32 * Math.exp(-Math.pow((z - 3.6) / 0.45, 2));
  return c;
}

const islands = [
  // Halde Isle: separates the strait (west) from Vesper Banks (east)
  { x: -0.74, z: 2.5, rx: 0.25, rz: 0.76, n: 2.4, amp: 0.36 },
  { x: -0.52, z: 3.45, rx: 0.08, rz: 0.16, n: 4, amp: 0.4 },
  { x: -0.9, z: 1.62, rx: 0.035, rz: 0.05, n: 6, amp: 0.3 },
  // Ember Ridge, a volcanic chain on the horizon (tier 3)
  { x: 1.4, z: 24, rx: 1.0, rz: 2.5, n: 0.7, amp: 0.5 },
  { x: 3.6, z: 27, rx: 0.8, rz: 2.0, n: 0.9, amp: 0.5 },
  { x: 5.4, z: 30, rx: 0.6, rz: 1.6, n: 1.1, amp: 0.5 },
];
export function islandField(x, z) {
  let best = -1e9;
  for (const I of islands) {
    const dx = (x - I.x) / I.rx, dz = (z - I.z) / I.rz;
    const r = Math.sqrt(dx * dx + dz * dz);
    const ang = Math.atan2(dz, dx);
    const wob = (fbm(Math.cos(ang) * I.n + I.x * 3, Math.sin(ang) * I.n + I.z, 3) - 0.5) * I.amp * 2;
    best = Math.max(best, 1 + wob - r);
  }
  return best;
}
// > 0 is land
export function landField(x, z) {
  const main = (coastX(z) - x) / (0.25 + 0.05 * z);
  return Math.max(main, islandField(x, z) * 2.2);
}

// ---------- depth (metres, positive down) ----------
function segDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz)));
  const dx = px - (ax + vx * t), dz = pz - (az + vz * t);
  return [Math.sqrt(dx * dx + dz * dz), t];
}
export const VESPER = { x: 0.78, z: 2.45, rx: 0.62, rz: 0.62 };
export const CORRAN = { ax: 3.3, az: 4.4, bx: 7.6, bz: 17 };
export function depth(x, z) {
  const d = Math.max(0, x - coastX(z));
  let D = 12 + 95 * Math.pow(d, 0.85) + 26 * z;
  // shoaling around Halde Isle
  const isl = islandField(x, z);
  if (isl > -1.2) D *= 0.55 + 0.45 * Math.min(1, -isl / 1.2 + 0.0001);
  // Vesper Banks: broad shallow banks
  const vx = (x - VESPER.x) / 0.7, vz = (z - VESPER.z) / 0.75;
  const vb = Math.exp(-(vx * vx + vz * vz) * 1.4);
  D = D * (1 - 0.82 * vb);
  // Corran Trench
  const [r, t] = segDist(x, z, CORRAN.ax, CORRAN.az, CORRAN.bx, CORRAN.bz);
  const w = 0.55 + 0.6 * t;
  D += (2400 + 2600 * t) * Math.exp(-Math.pow(r / w, 2)) * Math.min(1, t * 6 + 0.25);
  // general deepening to the east and far
  D += 60 * Math.max(0, x - 1.2) + 18 * Math.max(0, z - 3);
  D *= 0.86 + 0.28 * fbm(x * 1.6 + 11, z * 1.3 + 5, 4);
  return Math.max(4, D);
}

// ---------- what the company knows (0..1) ----------
function blob(x, z, cx, cz, rx, rz) {
  const dx = (x - cx) / rx, dz = (z - cz) / rz;
  return Math.exp(-(dx * dx + dz * dz));
}
export function knowledge(x, z) {
  let k = 0.07;
  k = Math.max(k, 0.95 * blob(x, z, -0.15, 0.55, 1.25, 0.75));      // home shelf
  k = Math.max(k, 0.82 * blob(x, z, 0.35, 1.15, 0.95, 0.5));        // Shelf North east
  k = Math.max(k, 0.62 * blob(x, z, -1.45, 2.35, 0.55, 0.85));      // Halde Strait (half surveyed)
  k = Math.max(k, 0.46 * blob(x, z, VESPER.x, VESPER.z, 0.62, 0.6)); // Vesper Banks
  k = Math.max(k, 0.32 * blob(x, z, coastX(z) + 0.4, z, 0.6, 3.2)); // old coastal charts
  // AUV transect into Corran
  const [r] = segDist(x, z, 3.2, 5.0, 4.4, 8.0);
  k = Math.max(k, 0.34 * Math.exp(-Math.pow(r / 0.12, 2)));
  k *= 0.9 + 0.2 * fbm(x * 3 + 7, z * 2.4 + 1, 3);
  return Math.min(1, k);
}

// ---------- Tidewatch current field (world units / unit time) ----------
export function current(x, z) {
  // gentle eastward shelf drift
  let u = 0.35, w = 0.12;
  // strait jet between mainland and Halde Isle, flowing north (+z)
  const cx = coastX(z);
  const isleW = -0.72 - 0.3;
  const inStrait = Math.exp(-Math.pow((z - 2.5) / 1.1, 2));
  const mid = (cx + isleW) / 2, half = Math.max(0.15, (isleW - cx) / 2);
  const across = (x - mid) / half;
  const jet = inStrait * Math.exp(-across * across * 1.2);
  u = u * (1 - jet) + 0.05 * jet;
  w = w * (1 - jet) + 1.25 * jet;
  // swirl over Vesper Banks
  const vx = x - VESPER.x, vz = z - VESPER.z;
  const g = Math.exp(-(vx * vx + vz * vz) / 0.35);
  u += -vz * 0.9 * g; w += vx * 0.9 * g;
  // curl-ish noise
  const e = 0.03, n0 = fbm(x * 1.3, z * 1.3, 3);
  const nx = (fbm(x * 1.3, (z + e) * 1.3, 3) - n0) / e;
  const nz = (fbm((x + e) * 1.3, z * 1.3, 3) - n0) / e;
  u += nx * 0.12; w -= nz * 0.12;
  return [u, w];
}
// how far Tidewatch reaches (0..1)
export function tidewatchCover(x, z) {
  let c = 0;
  c = Math.max(c, 0.62 * blob(x, z, -0.1, 0.95, 1.2, 0.6));
  c = Math.max(c, 0.95 * blob(x, z, -1.4, 2.4, 0.55, 1.0));
  c = Math.max(c, 0.7 * blob(x, z, VESPER.x, VESPER.z, 0.55, 0.55));
  return c;
}

// ---------- Bedrock seabed mosaic over Vesper Banks ----------
// classes: 0 sand, 1 gravel, 2 rock, 3 mud
export const SEABED_COLORS = [[232, 216, 170], [206, 184, 146], [160, 156, 158], [178, 192, 160]];
export const seabedSeeds = (() => {
  const r = rng(77);
  const out = [];
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    const x = VESPER.x + Math.cos(a) * d * 0.72, z = VESPER.z + Math.sin(a) * d * 0.7;
    const cls = Math.floor(fbm(x * 2.2 + 4, z * 2.2, 3) * 4.6) % 4;
    // measured (38%), modelled (Bedrock interpolates), or unknown
    const m = r();
    out.push({ x, z, cls, state: m < 0.38 ? 'measured' : m < 0.78 ? 'modelled' : 'unknown', id: i });
  }
  return out;
})();
export function nearestSeed(x, z) {
  let b = null, bd = 1e9, b2 = 1e9;
  for (const s of seabedSeeds) {
    const dx = x - s.x, dz = (z - s.z) * 0.95;
    const d = dx * dx + dz * dz;
    if (d < bd) { b2 = bd; bd = d; b = s; } else if (d < b2) b2 = d;
  }
  return [b, Math.sqrt(b2) - Math.sqrt(bd)];
}
export function vesperMask(x, z) {
  const dx = (x - VESPER.x) / 0.7, dz = (z - VESPER.z) / 0.68;
  const r = Math.sqrt(dx * dx + dz * dz);
  const rr = r + (fbm(x * 3.2 + 2, z * 3.2, 3) - 0.5) * 0.35;
  return Math.max(0, Math.min(1, (1.0 - rr) * 14));
}
