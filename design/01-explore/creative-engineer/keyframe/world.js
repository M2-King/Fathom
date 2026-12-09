// FATHOM · Resolve — procedural basin and the company's reconstruction of it.
// World coords: x east in [0, WX], y north in [0, 1], z up (exaggerated depth).
// Everything here is CPU-side preparation; the GPU shader only reads three RGBA8 textures.

export const WX = 1.6;
export const GW = 1024, GH = 640;           // texture / field resolution
const DX = WX / GW, DY = 1 / GH;

// ---------- seeded simplex noise ----------
function makeNoise(seed) {
  const p = new Uint8Array(512);
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const perm = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const G = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
  const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
  return function (xin, yin) {
    const sk = (xin + yin) * F2; const i = Math.floor(xin + sk), j = Math.floor(yin + sk);
    const t = (i + j) * G2; const x0 = xin - (i - t), y0 = yin - (j - t);
    const i1 = x0 > y0 ? 1 : 0, j1 = 1 - i1;
    const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
    const ii = i & 255, jj = j & 255;
    let n = 0, tt;
    tt = 0.5 - x0 * x0 - y0 * y0; if (tt > 0) { const g = G[p[ii + p[jj]] & 7]; tt *= tt; n += tt * tt * (g[0] * x0 + g[1] * y0); }
    tt = 0.5 - x1 * x1 - y1 * y1; if (tt > 0) { const g = G[p[ii + i1 + p[jj + j1]] & 7]; tt *= tt; n += tt * tt * (g[0] * x1 + g[1] * y1); }
    tt = 0.5 - x2 * x2 - y2 * y2; if (tt > 0) { const g = G[p[ii + 1 + p[jj + 1]] & 7]; tt *= tt; n += tt * tt * (g[0] * x2 + g[1] * y2); }
    return 70 * n;
  };
}
const N1 = makeNoise(1402), N2 = makeNoise(77), N3 = makeNoise(9001);
function fbm(n, x, y, oct = 4) { let a = 0, f = 1, amp = 0.5, norm = 0; for (let o = 0; o < oct; o++) { a += amp * n(x * f, y * f); norm += amp; f *= 2.03; amp *= 0.5; } return a / norm; }
function ridged(n, x, y, oct = 3) { let a = 0, f = 1, amp = 0.5, norm = 0; for (let o = 0; o < oct; o++) { a += amp * (1 - Math.abs(n(x * f, y * f))); norm += amp; f *= 2.1; amp *= 0.5; } return a / norm; }
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- designed geography ----------
export const GEO = {
  port: [0.80, 0.855],
  vesper: { c: [1.13, 0.5], ang: 35 * Math.PI / 180, a: 0.235, b: 0.088 },
  trenchY: (x) => 0.215 + 0.05 * Math.sin(x * 2.1 - 0.5) - 0.035 * x,
  straitY: (x) => 0.566 + 0.022 * Math.sin(x * 7.0 + 0.4),
  ember: [[0.02, 0.03], [0.47, 0.34]],
};
export const LIGHT = (() => { const l = [-0.56, 0.62, 0.5]; const n = Math.hypot(...l); return l.map(v => v / n); })();
export const ZK = 0.00062;                        // depth exaggeration: z = -ZK * depth^0.5
export const depthToZ = (d) => d > 0 ? -ZK * Math.pow(d, 0.62) : -d * 0.00004;

function vesperLocal(x, y) {
  const { c, ang } = GEO.vesper; const dx = x - c[0], dy = y - c[1];
  const ca = Math.cos(ang), sa = Math.sin(ang);
  return [dx * ca + dy * sa, -dx * sa + dy * ca];
}
function segDist(x, y, a, b) {
  const vx = b[0] - a[0], vy = b[1] - a[1]; const t = clamp(((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy));
  return [Math.hypot(x - a[0] - vx * t, y - a[1] - vy * t), t];
}

export const zToDepth = (z) => z < 0 ? Math.pow(-z / ZK, 1 / 0.62) : 0;
// returns [depth metres (+ down, negative = land height), land signed field, region, class, banks mask]
export const shelfBreak = (x) => 0.612 + 0.032 * Math.sin(x * 4.3 + 1.2) + 0.018 * Math.sin(x * 11.0 + 0.3);
function field(x, y) {
  // --- land: north coast with bays and a headland, a north-west mainland, Halde Isle, an islet ---
  const coastY = 0.872 + 0.028 * fbm(N1, x * 2.6 + 3, 1.7, 4) - 0.045 * Math.exp(-(((x - 0.80) / 0.06) ** 2))
    - 0.03 * Math.exp(-(((x - 1.24) / 0.08) ** 2)) + 0.03 * Math.exp(-(((x - 1.02) / 0.04) ** 2));
  let L = (y - coastY);
  const nwx = 0.355 + 0.045 * fbm(N2, y * 5 + 2, 4.1, 4) + 0.06 * smooth(0.66, 0.8, y);
  const nwy = 0.64 + 0.02 * fbm(N2, x * 6 + 9, 1.3, 4) + 0.025 * Math.sin(x * 14);
  L = Math.max(L, Math.min(nwx - x, y - nwy));
  let isle;
  {
    const cx = 0.17, cy = 0.452, a = -10 * Math.PI / 180; const dx = x - cx, dy = y - cy;
    const u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a);
    const e = 1 - ((u / 0.2) ** 2 + (v / (0.066 + 0.02 * Math.sin(u * 12))) ** 2) + 0.32 * fbm(N3, x * 7, y * 7, 4);
    isle = e * 0.05;
    L = Math.max(L, isle);
  }
  { const e = 1 - (((x - 1.47) / 0.028) ** 2 + ((y - 0.775) / 0.016) ** 2) + 0.4 * fbm(N1, x * 20, y * 20, 3); L = Math.max(L, e * 0.02); }

  // --- basin floor: abyssal hills (oriented), seamounts ---
  const rx = x * 0.8 + y * 0.6, ry = -x * 0.6 + y * 0.8;
  let D = 2350 + 300 * fbm(N1, x * 2.4 + 5, y * 2.4, 4);
  D -= 170 * (ridged(N3, rx * 26, ry * 8, 3) - 0.55);
  const smt = (cx, cy, r, h) => h * Math.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / (r * r)));
  D -= smt(0.62, 0.42, 0.035, 1500) + smt(1.42, 0.38, 0.028, 1250) + smt(0.9, 0.33, 0.02, 800);

  // --- shelf and slope with canyons ---
  const yb = shelfBreak(x);
  const sh = smooth(yb - 0.13, yb + 0.012, y + 0.012 * fbm(N2, x * 6, y * 6 + 5, 3));
  const shelfD = lerp(210, 34, clamp((y - yb) / (coastY - yb))) + 16 * fbm(N3, x * 5, y * 5, 3);
  D = lerp(D, shelfD, sh);
  const slope = sh * (1 - sh) * 4;
  const cany = Math.pow(1 - Math.abs(N2(x * 30 + 0.6 * Math.sin(y * 20), y * 4.0)), 7);
  D += 520 * cany * slope * smooth(0.25, 0.4, x);
  // relict river channels winding across the shelf
  const ch = Math.abs(y - (0.70 + 0.035 * Math.sin(x * 9 + 1) + 0.02 * Math.sin(x * 23)));
  D += 22 * Math.exp(-((ch / 0.006) ** 2)) * sh * smooth(0.4, 0.5, x);

  // --- Halde Strait: a curving channel between the mainland and Halde Isle ---
  const sy = GEO.straitY(x);
  const strM = smooth(0.5, 0.36, x) * smooth(0.13, 0.05, Math.abs(y - sy));
  const strD = 70 + 420 * Math.exp(-(((y - sy) / 0.032) ** 2)) * (0.8 + 0.2 * fbm(N1, x * 12, 3.3, 3)) + 180 * smooth(0.15, 0.0, x)
    + 60 * Math.pow(1 - Math.abs(N3(x * 40, y * 12)), 5);
  D = lerp(D, strD, strM);

  // --- Vesper Banks: a cluster of linear sand banks ---
  const [u, v] = vesperLocal(x, y);
  const rr = 1 + 0.28 * fbm(N1, x * 5 + 7, y * 5 - 3, 3);
  const r = ((u / GEO.vesper.a) ** 2 + (v / GEO.vesper.b) ** 2) / (rr * rr);
  const vm = Math.exp(-(r ** 1.8) * 1.3);
  const wob = 0.5 * Math.sin(u * 9 + 1) + 0.25 * fbm(N2, x * 6, y * 6, 3);
  const crest0 = 0.5 - 0.5 * Math.cos((v / 0.036) * Math.PI * 2 + wob * 2.4 + u * 3.0);
  const crest = Math.pow(crest0, 1.6) * (0.75 + 0.25 * Math.sin(u * 22 + v * 40));
  const bankD = 12 + 78 * (1 - crest) + 30 * smooth(0.35, 1.0, r);
  D = lerp(D, bankD, vm);

  // --- Corran Trench: asymmetric, terraced walls ---
  const ty = GEO.trenchY(x);
  const dty = y - ty;
  const tw = dty > 0 ? 0.062 : 0.036;
  const tm = smooth(0.3, 0.62, x) * (0.88 + 0.12 * fbm(N3, x * 5, 2.2, 3));
  let tr = Math.exp(-((dty / tw) ** 2));
  tr = tr + 0.06 * Math.sin(tr * 18.0) * tr * (1 - tr);
  D += 3950 * tr * tm;

  // --- Ember Ridge (south-west, locked): volcanic ridge with cones ---
  const [ds, st] = segDist(x, y, GEO.ember[0], GEO.ember[1]);
  const em = smooth(0.66, 0.44, x + 0.5 * (y - 0.12)) * smooth(0.5, 0.3, y);
  let ED = 3800 + 200 * fbm(N1, x * 4, y * 4, 3) - 2350 * Math.exp(-((ds / (0.035 + 0.015 * fbm(N2, st * 6, 1, 2))) ** 2));
  ED -= 900 * Math.exp(-(((x - 0.22) ** 2 + (y - 0.165) ** 2) / 0.0006));
  ED -= 700 * Math.exp(-(((x - 0.36) ** 2 + (y - 0.27) ** 2) / 0.0004));
  D = lerp(D, ED, em);

  // southern abyssal plain
  D = lerp(D, 4200 + 260 * fbm(N2, x * 3, y * 3, 3), smooth(0.13, 0.015, y) * smooth(0.25, 0.5, x));

  // --- fine detail (only ever visible where measured) ---
  const deep = smooth(600, 2000, D);
  D += 90 * (fbm(N1, x * 40, y * 40, 2)) * deep;
  D += 110 * (ridged(N2, x * 34, y * 9, 2) - 0.55) * slope;
  const sandW = Math.sin((u * 0.9 - v * 0.2) * 900 + 3 * fbm(N1, x * 30, y * 30, 2));
  D += (2.2 * sandW + 3 * fbm(N3, x * 50, y * 50, 2)) * vm;
  D += 6 * (ridged(N1, x * 70, y * 25, 2) - 0.6) * sh * (1 - vm);
  D += 190 * fbm(N2, x * 22, y * 22, 3) * tm * Math.exp(-((dty / 0.09) ** 2));

  // coast shelves and shoaling
  if (L < 0) {
    D = lerp(D, Math.min(D, 150 + 40 * fbm(N2, x * 8, y * 8, 2)), smooth(-0.26, -0.03, L));
    D = lerp(D, 4, smooth(-0.05, 0, L) ** 1.4);
  }

  // --- regions ---
  let reg = 6;
  if (L > 0) reg = 0;
  else if (strM > 0.3 || (x < 0.06 && y > 0.5 && y < 0.66)) reg = 1;
  else if (vm > 0.33) reg = 3;
  else if (y > yb - 0.02 && D < 330) reg = 2;
  else if (em > 0.5) reg = 5;
  else if (Math.abs(dty) < 0.11 && x > 0.4) reg = 4;

  // --- true seabed class: 0 sand, 1 gravel, 2 rock, 3 mud ---
  let cls = 3;
  if (D < 260) {
    const rk = fbm(N1, x * 18 + 40, y * 18, 3);
    cls = crest > 0.52 ? 0 : 1;
    if (rk > 0.42) cls = 2;
    if (vm < 0.4 && D > 120) cls = fbm(N2, x * 10, y * 10, 2) > 0 ? 3 : 1;
  }
  return [D, L, reg, cls, vm];
}

// ---------- blur helper (separable box, n passes) ----------
function blur(src, w, h, r, passes = 3) {
  let a = Float32Array.from(src), b = new Float32Array(src.length);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      let acc = 0; const row = y * w;
      for (let x = -r; x <= r; x++) acc += a[row + clamp(x, 0, w - 1)];
      for (let x = 0; x < w; x++) {
        b[row + x] = acc / (2 * r + 1);
        acc += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += b[clamp(y, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = acc / (2 * r + 1);
        acc += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
      }
    }
  }
  return a;
}

// ---------- survey swaths ----------
// Each region is surveyed in parallel lines. A texel belongs to stripe i of its region's
// pattern; the company has run some of those lines. Coverage % is measured back from the texels.
const REG_NAMES = ['land', 'halde', 'shelf', 'vesper', 'corran', 'ember', 'basin'];
export const REGION_IDS = { halde: 1, shelf: 2, vesper: 3, corran: 4, ember: 5, basin: 6 };
const PATTERNS = {
  1: { ang: 0.0, sp: 0.0165, w: 0.0158, order: 'centre' },
  2: { ang: 0.08, sp: 0.024, w: 0.0232, order: 'north' },
  3: { ang: 47 * Math.PI / 180, sp: 0.0175, w: 0.0168, order: 'north' },
  4: { ang: 0, sp: 0.0105, w: 0.0094, order: 'trench' },
  5: { ang: 0.6, sp: 0.02, w: 0.019, order: 'none' },
  6: { ang: 1.1, sp: 0.03, w: 0.0, order: 'random' },
};
// single-beam transit tracks: every voyage leaves a thin line of soundings
export const TRANSITS = [
  [[0.80, 0.84], [0.62, 0.70], [0.42, 0.585], [0.2, 0.575]],
  [[0.80, 0.84], [0.95, 0.66], [1.05, 0.56]],
  [[0.80, 0.84], [0.78, 0.55], [0.74, 0.36], [0.70, 0.215]],
  [[0.42, 0.585], [0.55, 0.42], [0.62, 0.26], [0.66, 0.22]],
  [[1.45, 0.78], [1.42, 0.5], [1.36, 0.28], [1.3, 0.12]],
  [[0.18, 0.575], [0.04, 0.6]],
];
function transitDist(x, y) {
  let best = 9;
  for (const t of TRANSITS) for (let q = 0; q < t.length - 1; q++) best = Math.min(best, segDist(x, y, t[q], t[q + 1])[0]);
  return best;
}
// Tidewright's Vesper samples (option C) cross the Banks on their own heading.
const TIDEWRIGHT_PAT = { ang: 47 * Math.PI / 180 + 1.25, sp: 0.022, w: 0.0135 };

function stripeIndex(reg, x, y, pat) {
  const P = pat || PATTERNS[reg];
  let t;
  if (reg === 4 && !pat) t = y - GEO.trenchY(x);
  else t = x * Math.sin(P.ang) - y * Math.cos(P.ang);
  // ships never steer perfectly straight
  t += 0.0016 * Math.sin((x * Math.cos(P.ang) + y * Math.sin(P.ang)) * 55 + reg) + 0.0009 * N1(x * 30, y * 30);
  const i = Math.floor(t / P.sp);
  const f = t / P.sp - i;
  const half = (P.w / P.sp) * 0.5;
  // soft edge across the stripe, in texels
  const edgeT = Math.min(f - (0.5 - half), (0.5 + half) - f) * P.sp / DY;
  return [i, edgeT];
}

// ---------- the world ----------
export function buildWorld() {
  const t0 = performance.now();
  const n = GW * GH;
  const D = new Float32Array(n), Lf = new Float32Array(n), REG = new Uint8Array(n), CLS = new Uint8Array(n), VM = new Float32Array(n);
  for (let j = 0; j < GH; j++) {
    const y = (j + 0.5) * DY;
    for (let i = 0; i < GW; i++) {
      const x = (i + 0.5) * DX;
      const k = j * GW + i;
      const f = field(x, y);
      D[k] = f[0]; Lf[k] = f[1]; REG[k] = f[2]; CLS[k] = f[3]; VM[k] = f[4];
    }
  }
  // true surface and prior (what altimetry and old charts suggest)
  const Z = new Float32Array(n);
  for (let k = 0; k < n; k++) Z[k] = Lf[k] > 0 ? 0.0012 + 0.005 * smooth(0, 0.06, Lf[k]) : depthToZ(D[k]);
  const Zp = blur(Z, GW, GH, 9, 3);
  const Dp = blur(D, GW, GH, 9, 3);
  // stripe index per texel (region pattern) and for Tidewright's pattern on the Banks
  const SI = new Int16Array(n), SE = new Float32Array(n), TI = new Int16Array(n), TE = new Float32Array(n);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const k = j * GW + i; const reg = REG[k]; if (!reg) continue;
    const x = (i + 0.5) * DX, y = (j + 0.5) * DY;
    const [si, se] = stripeIndex(reg, x, y); SI[k] = si; SE[k] = se;
    if (reg === 3) { const [ti, te] = stripeIndex(3, x, y, TIDEWRIGHT_PAT); TI[k] = ti; TE[k] = te; }
  }
  const TR = new Float32Array(n);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const k = j * GW + i; if (!REG[k]) continue;
    const d = transitDist((i + 0.5) * DX, (j + 0.5) * DY);
    TR[k] = clamp(1.6 - d / DY);   // ~3 texels wide
  }
  const W = { D, Dp, Lf, REG, CLS, VM, Z, Zp, SI, SE, TI, TE, TR, buildMs: 0 };
  W.buildMs = performance.now() - t0;
  return W;
}

// pick stripes per region until the measured fraction reaches the target
function pickStripes(W, reg, target, order, seed = 3) {
  const { REG, SI, SE } = W; const counts = new Map(); let total = 0;
  for (let k = 0; k < REG.length; k++) if (REG[k] === reg) {
    total++;
    if (reg === 4) { const x = ((k % GW) + 0.5) * DX; if (x < 0.74 || x > 1.32) continue; }   // Skua's working box
    if (SE[k] > -0.5) counts.set(SI[k], (counts.get(SI[k]) || 0) + 1);
  }
  let ids = [...counts.keys()];
  if (order === 'north') { ids.sort((a, b) => a - b); ids = [...ids.filter(i => (i & 1) === 0), ...ids.filter(i => (i & 1) !== 0)]; }
  else if (order === 'centre') { const m = ids.reduce((a, b) => a + b, 0) / ids.length; ids.sort((a, b) => Math.abs(a - m) - Math.abs(b - m)); ids = [...ids.filter(i => (i & 1) === 0), ...ids.filter(i => (i & 1) !== 0)]; }
  else if (order === 'trench') { ids.sort((a, b) => Math.abs(a + 0.5) - Math.abs(b + 0.5)); }
  else { let s = seed; ids.sort(() => ((s = (s * 9301 + 49297) % 233280) / 233280) - 0.5); }
  const done = new Set(); let cov = 0;
  for (const id of ids) { if (cov / total >= target) break; done.add(id); cov += counts.get(id); }
  return { done, ids, total, counts };
}

// Survey state: which lines are measured, per region and domain.
export function surveyState(W, opt = {}) {
  const targets = { 1: 0.62, 2: 0.85, 3: 0.57, 4: 0.09, 5: 0.0, 6: 0.08 };
  const seabedT = { 1: 0.31, 2: 0.67, 3: 0.34, 4: 0.04, 5: 0, 6: 0 };
  const orders = { 1: 'centre', 2: 'north', 3: 'north', 4: 'trench', 5: 'none', 6: 'random' };
  const st = {};
  for (const reg of [1, 2, 3, 4, 5]) {
    const p = pickStripes(W, reg, targets[reg], orders[reg]);
    const doneArr = p.ids.filter(id => p.done.has(id));
    // seabed was logged on a subset of those lines (older lines had no backscatter)
    const sb = new Set(); let c = 0;
    for (const id of doneArr) { if (c / p.total >= seabedT[reg]) break; if (reg === 3 && doneArr.indexOf(id) % 4 === 1) continue; sb.add(id); c += p.counts.get(id); }
    st[reg] = { bathy: p.done, seabed: sb, order: p.ids, counts: p.counts, total: p.total, extra: new Set() };
  }
  st[6] = { bathy: new Set(), seabed: new Set(), order: [], counts: new Map(), total: 1, extra: new Set() };
  // option A: Petrel runs new Banks lines (bathymetry + seabed) for two turns
  if (opt.vesperExtraSeabed) {
    const s = st[3]; let c = [...s.seabed].reduce((a, id) => a + s.counts.get(id), 0);
    for (const id of s.order) {
      if (c / s.total >= opt.vesperExtraSeabed) break;
      if (s.seabed.has(id)) continue;
      s.extra.add(id); s.bathy.add(id); s.seabed.add(id); c += s.counts.get(id);
    }
  }
  return st;
}

// ---------- bake textures ----------
// tex0: normal.xy, shadow, AO        tex1: bathy cov, seabed cov, region/provider, land
// tex2: depth hi, depth lo, class|bias, data-nearness
export function bake(W, st, opt = {}) {
  const t0 = performance.now();
  const n = GW * GH; const { D, Dp, Lf, REG, CLS, Z, Zp, SI, SE, TI, TE } = W;
  const covB = new Float32Array(n), covS = new Float32Array(n), prov = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    const reg = REG[k]; if (!reg) continue;
    const s = st[reg]; const e = clamp(SE[k] + 0.5);
    let e2 = e;
    if (reg === 1) { const x = ((k % GW) + 0.5) * DX; const xEnd = 0.37 + 0.09 * (((SI[k] * 7919) % 13 + 13) % 13) / 12; e2 = e * clamp((xEnd - x) / 0.006); }
    if (reg === 4) {
      const x = ((k % GW) + 0.5) * DX; const hsh = (((SI[k] * 7919) % 17) + 17) % 17 / 16, hs2 = (((SI[k] * 104729) % 13) + 13) % 13 / 12;
      e2 = e * clamp((x - 0.74 - 0.09 * hsh) / 0.006) * clamp((1.32 - 0.1 * hs2 - x) / 0.006);
    }
    if (reg !== 6 && s.bathy.has(SI[k])) covB[k] = e2;
    if (W.TR[k] > 0) covB[k] = Math.max(covB[k], W.TR[k]);
    if (s.seabed.has(SI[k])) covS[k] = e2;
    if (s.extra.has(SI[k]) && e > 0) prov[k] = 1;                  // new lines this decision
  }
  if (opt.tidewright) {
    // Tidewright's lines cross the Banks on their own heading; take them until the painted seabed reaches the target
    let tot = 0, have = 0; const gain = new Map();
    for (let k = 0; k < n; k++) if (REG[k] === 3) {
      tot++; if (covS[k] > 0.5) { have++; continue; }
      if (TE[k] > 0) gain.set(TI[k], (gain.get(TI[k]) || 0) + 1);
    }
    const srt = [...gain.keys()].sort((a, b) => a - b); const ids = [...srt.filter((_, i) => i % 2 === 0), ...srt.filter((_, i) => i % 2 === 1)];
    const take = new Set();
    for (const id of ids) { if (have / tot >= opt.tidewright) break; take.add(id); have += gain.get(id); }
    for (let k = 0; k < n; k++) if (REG[k] === 3 && take.has(TI[k])) {
      const te = clamp(TE[k] + 0.5);
      if (te > 0) { covB[k] = Math.max(covB[k], te); covS[k] = Math.max(covS[k], te); if (te > 0.5) prov[k] = 2; }
    }
  }
  // displayed surface = prior where unmeasured, truth where measured
  const Zd = new Float32Array(n), Dd = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    if (Lf[k] > 0) { Zd[k] = Z[k]; Dd[k] = D[k]; continue; }
    const c = covB[k];
    Zd[k] = Zp[k] + (Z[k] - Zp[k]) * c;
    Dd[k] = Dp[k] + (D[k] - Dp[k]) * c;
  }
  // normals, shadows, AO
  const tex0 = new Uint8Array(n * 4), tex1 = new Uint8Array(n * 4), tex2 = new Uint8Array(n * 4), tex3 = new Uint8Array(n * 4);
  // how close any measurement is: far from data the reconstruction pales toward the unknown
  const known = blur(covB, GW, GH, 26, 2);
  const wide = blur(covB, GW, GH, 40, 3);
  const Zb = blur(Zd, GW, GH, 6, 2);
  const L = LIGHT;
  const hor = Math.hypot(L[0], L[1]); const tanE = L[2] / hor;
  const stepX = L[0] / hor, stepY = L[1] / hor; // per texel (texel units)
  const near = blur(covS, GW, GH, 10, 2);
  const sky = skyVisibility(Zd);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const k = j * GW + i;
    const zl = Zd[j * GW + Math.max(0, i - 1)], zr = Zd[j * GW + Math.min(GW - 1, i + 1)];
    const zd = Zd[Math.max(0, j - 1) * GW + i], zu = Zd[Math.min(GH - 1, j + 1) * GW + i];
    let nx = -(zr - zl) / (2 * DX), ny = -(zu - zd) / (2 * DY), nz = 1;
    const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl;
    // soft shadow: march toward the sun
    let sh = 1; const z0 = Zd[k];
    for (let s = 2; s < 160; s += (s < 20 ? 1 : 3)) {
      const xi = Math.round(i + stepX * s), yj = Math.round(j + stepY * s);
      if (xi < 0 || yj < 0 || xi >= GW || yj >= GH) break;
      const rayZ = z0 + tanE * s * DY;
      const dz = Zd[yj * GW + xi] - rayZ;
      if (dz > 0) { sh = 0; break; }
      sh = Math.min(sh, -dz / (s * DY) * 9 + 0.0);
    }
    sh = clamp(sh);
    const ao = clamp(sky[k] + (Zd[k] - Zb[k]) * 25);
    tex0[k * 4] = Math.round((nx * 0.5 + 0.5) * 255); tex0[k * 4 + 1] = Math.round((ny * 0.5 + 0.5) * 255);
    tex0[k * 4 + 2] = Math.round(sh * 255); tex0[k * 4 + 3] = Math.round(ao * 255);
    tex1[k * 4] = Math.round(covB[k] * 255); tex1[k * 4 + 1] = Math.round(covS[k] * 255);
    tex1[k * 4 + 2] = REG[k] * 32 + prov[k] * 8 + (((SI[k] * 5) % 8) + 8) % 8; tex1[k * 4 + 3] = Math.round(smooth(-0.002, 0.002, Lf[k]) * 255);
    const dq = Math.round(clamp(Dd[k] / 7000) * 65535);
    tex2[k * 4] = dq >> 8; tex2[k * 4 + 1] = dq & 255;
    // Bedrock's low-frequency bias: blotches where data is far away. Compute cannot fix these.
    const x = (i + 0.5) * DX, y = (j + 0.5) * DY;
    const b = fbm(N3, x * 11 + 3, y * 11 - 2, 3);
    const bias = b > 0.2 + 0.75 * near[k] ? 1 : 0;
    tex2[k * 4 + 2] = CLS[k] * 64 + bias * 32;
    tex2[k * 4 + 3] = Math.round(clamp(near[k] * 1.6) * 255);
    tex3[k * 4] = Math.round(clamp(known[k] * 2.2) * 255); tex3[k * 4 + 1] = Math.round(W.VM[k] * 255);
    tex3[k * 4 + 2] = Math.round(clamp(wide[k] * 5.0) * 255); tex3[k * 4 + 3] = REG[k] === 5 ? 255 : 0;
  }
  // measured fractions, read back from what is painted
  const cov = {}; const cnt = {};
  for (let k = 0; k < n; k++) { const r = REG[k]; if (!r) continue; cnt[r] = (cnt[r] || 0) + 1; cov[r] = cov[r] || { b: 0, s: 0 }; cov[r].b += covB[k] > 0.5 ? 1 : 0; cov[r].s += covS[k] > 0.5 ? 1 : 0; }
  const measured = {}; for (const r in cnt) measured[REG_NAMES[r]] = { bathymetry: cov[r].b / cnt[r], seabed: cov[r].s / cnt[r] };
  return { tex0, tex1, tex2, tex3, Zd, Dd, covB, covS, measured, ms: performance.now() - t0 };
}

// fraction of open sky above each texel (8 horizon directions, half resolution, bilinear up)
function skyVisibility(Zd) {
  const hw = GW >> 1, hh = GH >> 1; const Zh = new Float32Array(hw * hh);
  for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) Zh[j * hw + i] = Zd[(j * 2) * GW + i * 2];
  const out = new Float32Array(hw * hh); const dirs = [];
  for (let a = 0; a < 8; a++) dirs.push([Math.cos(a * Math.PI / 4), Math.sin(a * Math.PI / 4)]);
  const texel = 2 * DY;
  for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) {
    const z0 = Zh[j * hw + i]; let occ = 0;
    for (const [dx, dy] of dirs) {
      let maxT = 0, s = 1;
      while (s < 22) {
        const xi = Math.round(i + dx * s), yj = Math.round(j + dy * s);
        if (xi < 0 || yj < 0 || xi >= hw || yj >= hh) break;
        const t = (Zh[yj * hw + xi] - z0) / (s * texel);
        if (t > maxT) maxT = t;
        s += s < 8 ? 1 : 2;
      }
      occ += maxT / Math.sqrt(1 + maxT * maxT);
    }
    out[j * hw + i] = 1 - occ / 8;
  }
  const full = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const fx = Math.min(hw - 1.001, i / 2), fy = Math.min(hh - 1.001, j / 2); const a = Math.floor(fx), b = Math.floor(fy), tx = fx - a, ty = fy - b;
    full[j * GW + i] = lerp(lerp(out[b * hw + a], out[b * hw + a + 1], tx), lerp(out[(b + 1) * hw + a], out[(b + 1) * hw + a + 1], tx), ty);
  }
  return full;
}

function pickTide(W, target) {
  // Tidewright's samples: their own lines across the Banks, enough to lift seabed coverage to `target`
  const { REG, TI, TE } = W; const counts = new Map(); let total = 0;
  for (let k = 0; k < REG.length; k++) if (REG[k] === 3) { total++; if (TE[k] > -0.5) counts.set(TI[k], (counts.get(TI[k]) || 0) + 1); }
  const ids = [...counts.keys()].sort((a, b) => a - b);
  const set = new Set(); let c = 0; const want = (target - 0.38) * total * 2.3;
  for (let q = 0; q < ids.length; q += (q % 4 === 0 ? 1 : 3)) { if (c >= want) break; set.add(ids[q]); c += counts.get(ids[q]); }
  return set;
}

// bilinear sample of a GW×GH field at world (x, y)
export function sampleField(F, x, y) {
  const fx = clamp(x / DX - 0.5, 0, GW - 1.001), fy = clamp(y / DY - 0.5, 0, GH - 1.001);
  const i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j;
  const a = F[j * GW + i], b = F[j * GW + i + 1], c = F[(j + 1) * GW + i], d = F[(j + 1) * GW + i + 1];
  return lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
}

// ---------- Tidewatch: surface current field (stream function → divergence-free flow) ----------
export function currentAt(x, y, Lf) {
  const e = 0.004;
  const psi = (px, py) => {
    // strait jet, spreading east along the shelf break, splitting round the Banks
    const sy = GEO.straitY(px);
    let p = 0.9 * Math.tanh((py - sy) / 0.035) * smooth(0.62, 0.3, px);
    const shelfBreak = 0.6 + 0.03 * Math.sin(px * 3);
    p += 0.75 * Math.tanh((py - shelfBreak) / 0.07) * smooth(0.25, 0.55, px);
    const [u, v] = vesperLocal(px, py);
    p += -0.35 * Math.exp(-((u / 0.3) ** 2 + (v / 0.12) ** 2)) * Math.sign(v) * (1 - Math.exp(-((v / 0.03) ** 2)));
    p += 0.25 * Math.exp(-(((px - 0.85) ** 2) / 0.06 + ((py - 0.38) ** 2) / 0.02));
    p += 0.06 * N2(px * 5, py * 5);
    return p;
  };
  let u = (psi(x, y + e) - psi(x, y - e)) / (2 * e);
  let v = -(psi(x + e, y) - psi(x - e, y)) / (2 * e);
  return [u, v];
}
