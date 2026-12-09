// FATHOM · The Model Room — the basin the relief is cut from.
// Presentation-only geography: the sim knows regions and coverage fractions, not shapes.
// Map coords: x east in [0, WX], y north in [0, 1]. Table coords (three.js): X right, Y up, Z toward the viewer.

export const WX = 1.6;
export const GW = 1024, GH = 640;
export const TABLE_S = 2.25;                    // metres of table per map unit
export const TABLE_W = WX * TABLE_S, TABLE_D = TABLE_S;  // 3.6 m × 2.25 m relief
const DX = WX / GW, DY = 1 / GH;

export const mapToTable = (x, y) => [(x - WX / 2) * TABLE_S, (0.5 - y) * TABLE_S];
export const tableToMap = (X, Z) => [X / TABLE_S + WX / 2, 0.5 - Z / TABLE_S];
export const texelToTable = (i, j) => mapToTable((i + 0.5) * DX, (j + 0.5) * DY);

// depth (m) -> relief height on the table (m). Strong exaggeration, compressed with depth.
const K = 0.00134;
export const depthToH = (d) => -K * Math.pow(Math.max(0, d), 0.62);
export const hToDepth = (h) => h < 0 ? Math.pow(-h / K, 1 / 0.62) : 0;

// ---------- seeded simplex noise ----------
export function makeNoise(seed) {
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
export function fbm(n, x, y, oct = 4) { let a = 0, f = 1, amp = 0.5, norm = 0; for (let o = 0; o < oct; o++) { a += amp * n(x * f, y * f); norm += amp; f *= 2.03; amp *= 0.5; } return a / norm; }
function ridged(n, x, y, oct = 3) { let a = 0, f = 1, amp = 0.5, norm = 0; for (let o = 0; o < oct; o++) { a += amp * (1 - Math.abs(n(x * f, y * f))); norm += amp; f *= 2.1; amp *= 0.5; } return a / norm; }
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

// ---------- designed geography ----------
export const GEO = {
  port: [0.80, 0.852],
  vesper: { c: [1.13, 0.5], ang: 35 * Math.PI / 180, a: 0.235, b: 0.088 },
  trenchY: (x) => 0.215 + 0.05 * Math.sin(x * 2.1 - 0.5) - 0.035 * x,
  straitY: (x) => 0.566 + 0.022 * Math.sin(x * 7.0 + 0.4),
  ember: [[0.02, 0.03], [0.47, 0.34]],
};
export function vesperLocal(x, y) {
  const { c, ang } = GEO.vesper; const dx = x - c[0], dy = y - c[1];
  const ca = Math.cos(ang), sa = Math.sin(ang);
  return [dx * ca + dy * sa, -dx * sa + dy * ca];
}
export function vesperWorld(u, v) {
  const { c, ang } = GEO.vesper; const ca = Math.cos(ang), sa = Math.sin(ang);
  return [c[0] + u * ca - v * sa, c[1] + u * sa + v * ca];
}
function segDist(x, y, a, b) {
  const vx = b[0] - a[0], vy = b[1] - a[1]; const t = clamp(((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy));
  return [Math.hypot(x - a[0] - vx * t, y - a[1] - vy * t), t];
}
export const shelfBreak = (x) => 0.612 + 0.032 * Math.sin(x * 4.3 + 1.2) + 0.018 * Math.sin(x * 11.0 + 0.3);

// returns [depth m (land: 0), land signed field, region, class, banks mask]
function field(x, y) {
  const coastY = 0.872 + 0.028 * fbm(N1, x * 2.6 + 3, 1.7, 4) - 0.045 * Math.exp(-(((x - 0.80) / 0.06) ** 2))
    - 0.03 * Math.exp(-(((x - 1.24) / 0.08) ** 2)) + 0.03 * Math.exp(-(((x - 1.02) / 0.04) ** 2));
  let L = (y - coastY);
  const nwx = 0.355 + 0.045 * fbm(N2, y * 5 + 2, 4.1, 4) + 0.06 * smooth(0.66, 0.8, y);
  const nwy = 0.64 + 0.02 * fbm(N2, x * 6 + 9, 1.3, 4) + 0.025 * Math.sin(x * 14);
  L = Math.max(L, Math.min(nwx - x, y - nwy));
  {
    const cx = 0.17, cy = 0.452, a = -10 * Math.PI / 180; const dx = x - cx, dy = y - cy;
    const u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a);
    const e = 1 - ((u / 0.2) ** 2 + (v / (0.066 + 0.02 * Math.sin(u * 12))) ** 2) + 0.32 * fbm(N3, x * 7, y * 7, 4);
    L = Math.max(L, e * 0.05);
  }
  { const e = 1 - (((x - 1.47) / 0.028) ** 2 + ((y - 0.775) / 0.016) ** 2) + 0.4 * fbm(N1, x * 20, y * 20, 3); L = Math.max(L, e * 0.02); }

  const rx = x * 0.8 + y * 0.6, ry = -x * 0.6 + y * 0.8;
  let D = 2350 + 300 * fbm(N1, x * 2.4 + 5, y * 2.4, 4);
  D -= 170 * (ridged(N3, rx * 26, ry * 8, 3) - 0.55);
  const smt = (cx, cy, r, h) => h * Math.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / (r * r)));
  D -= smt(0.62, 0.42, 0.035, 1500) + smt(1.42, 0.38, 0.028, 1250) + smt(0.9, 0.33, 0.02, 800);

  const yb = shelfBreak(x);
  const sh = smooth(yb - 0.13, yb + 0.012, y + 0.012 * fbm(N2, x * 6, y * 6 + 5, 3));
  const shelfD = lerp(210, 34, clamp((y - yb) / (coastY - yb))) + 16 * fbm(N3, x * 5, y * 5, 3);
  D = lerp(D, shelfD, sh);
  const slope = sh * (1 - sh) * 4;
  const cany = Math.pow(1 - Math.abs(N2(x * 30 + 0.6 * Math.sin(y * 20), y * 4.0)), 7);
  D += 520 * cany * slope * smooth(0.25, 0.4, x);
  const ch = Math.abs(y - (0.70 + 0.035 * Math.sin(x * 9 + 1) + 0.02 * Math.sin(x * 23)));
  D += 22 * Math.exp(-((ch / 0.006) ** 2)) * sh * smooth(0.4, 0.5, x);

  const sy = GEO.straitY(x);
  const strM = smooth(0.5, 0.36, x) * smooth(0.13, 0.05, Math.abs(y - sy));
  const strD = 70 + 420 * Math.exp(-(((y - sy) / 0.032) ** 2)) * (0.8 + 0.2 * fbm(N1, x * 12, 3.3, 3)) + 180 * smooth(0.15, 0.0, x)
    + 60 * Math.pow(1 - Math.abs(N3(x * 40, y * 12)), 5);
  D = lerp(D, strD, strM);

  const [u, v] = vesperLocal(x, y);
  const rr = 1 + 0.28 * fbm(N1, x * 5 + 7, y * 5 - 3, 3);
  const r = ((u / GEO.vesper.a) ** 2 + (v / GEO.vesper.b) ** 2) / (rr * rr);
  const vm = Math.exp(-(r ** 1.8) * 1.3);
  const wob = 0.5 * Math.sin(u * 9 + 1) + 0.25 * fbm(N2, x * 6, y * 6, 3);
  const crest0 = 0.5 - 0.5 * Math.cos((v / 0.036) * Math.PI * 2 + wob * 2.4 + u * 3.0);
  const crest = Math.pow(crest0, 1.6) * (0.75 + 0.25 * Math.sin(u * 22 + v * 40));
  const bankD = 13 + 20 * (1 - crest) + 55 * smooth(0.3, 1.0, r);
  D = lerp(D, bankD, vm);

  const ty = GEO.trenchY(x);
  const dty = y - ty;
  const tw = dty > 0 ? 0.062 : 0.036;
  const tm = smooth(0.3, 0.62, x) * (0.88 + 0.12 * fbm(N3, x * 5, 2.2, 3));
  let tr = Math.exp(-((dty / tw) ** 2));
  tr = tr + 0.06 * Math.sin(tr * 18.0) * tr * (1 - tr);
  D += 3950 * tr * tm;

  const [ds, st] = segDist(x, y, GEO.ember[0], GEO.ember[1]);
  const em = smooth(0.66, 0.44, x + 0.5 * (y - 0.12)) * smooth(0.5, 0.3, y);
  let ED = 3800 + 200 * fbm(N1, x * 4, y * 4, 3) - 2350 * Math.exp(-((ds / (0.035 + 0.015 * fbm(N2, st * 6, 1, 2))) ** 2));
  ED -= 900 * Math.exp(-(((x - 0.22) ** 2 + (y - 0.165) ** 2) / 0.0006));
  ED -= 700 * Math.exp(-(((x - 0.36) ** 2 + (y - 0.27) ** 2) / 0.0004));
  D = lerp(D, ED, em);

  D = lerp(D, 4200 + 260 * fbm(N2, x * 3, y * 3, 3), smooth(0.13, 0.015, y) * smooth(0.25, 0.5, x));

  const deep = smooth(600, 2000, D);
  D += 90 * (fbm(N1, x * 40, y * 40, 2)) * deep;
  D += 110 * (ridged(N2, x * 34, y * 9, 2) - 0.55) * slope;
  const sandW = Math.sin((u * 0.9 - v * 0.2) * 900 + 3 * fbm(N1, x * 30, y * 30, 2));
  D += (2.2 * sandW + 3 * fbm(N3, x * 50, y * 50, 2)) * vm;
  D += 6 * (ridged(N1, x * 70, y * 25, 2) - 0.6) * sh * (1 - vm);
  D += 190 * fbm(N2, x * 22, y * 22, 3) * tm * Math.exp(-((dty / 0.09) ** 2));

  if (L < 0) {
    D = lerp(D, Math.min(D, 150 + 40 * fbm(N2, x * 8, y * 8, 2)), smooth(-0.26, -0.03, L));
    D = lerp(D, 4, smooth(-0.05, 0, L) ** 1.4);
  }

  let reg = 6;
  if (L > 0) reg = 0;
  else if (strM > 0.3 || (x < 0.06 && y > 0.5 && y < 0.66)) reg = 1;
  else if (vm > 0.33) reg = 3;
  else if (y > yb - 0.02 && D < 330) reg = 2;
  else if (em > 0.5) reg = 5;
  else if (Math.abs(dty) < 0.11 && x > 0.4) reg = 4;

  let cls = 3;
  if (D < 260) {
    const rk = fbm(N1, x * 18 + 40, y * 18, 3);
    cls = crest > 0.52 ? 0 : 1;
    if (rk > 0.42) cls = 2;
    if (vm < 0.4 && D > 120) cls = fbm(N2, x * 10, y * 10, 2) > 0 ? 3 : 1;
  }
  return [D, L, reg, cls, vm];
}

export function blur(src, w, h, r, passes = 3) {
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

// ---------- survey line patterns ----------
export const REG_NAMES = ['land', 'halde', 'shelf', 'vesper', 'corran', 'ember', 'basin'];
export const REGION_IDS = { halde: 1, shelf: 2, vesper: 3, corran: 4, ember: 5, basin: 6 };
export const PATTERNS = {
  1: { ang: 0.0, sp: 0.0175, w: 0.0168 },
  2: { ang: 0.08, sp: 0.026, w: 0.025 },
  3: { ang: 35 * Math.PI / 180 + Math.PI / 2, sp: 0.0185, w: 0.0178 },
  4: { ang: 0, sp: 0.0105, w: 0.0098 },
  5: { ang: 0.6, sp: 0.02, w: 0.019 },
  6: { ang: 1.1, sp: 0.03, w: 0.029 },
};
export const TRANSITS = [
  [[0.80, 0.84], [0.62, 0.70], [0.42, 0.585], [0.2, 0.575]],
  [[0.80, 0.84], [0.95, 0.66], [1.05, 0.56]],
  [[0.80, 0.84], [0.78, 0.55], [0.74, 0.36], [0.70, 0.215]],
  [[0.42, 0.585], [0.55, 0.42], [0.62, 0.26], [0.66, 0.22]],
  [[1.45, 0.78], [1.42, 0.5], [1.36, 0.28], [1.3, 0.12]],
];
function transitDist(x, y) {
  let best = 9;
  for (const t of TRANSITS) for (let q = 0; q < t.length - 1; q++) best = Math.min(best, segDist(x, y, t[q], t[q + 1])[0]);
  return best;
}
function stripeIndex(reg, x, y) {
  const P = PATTERNS[reg];
  let t;
  if (reg === 4) t = y - GEO.trenchY(x);
  else t = x * Math.sin(P.ang) - y * Math.cos(P.ang);
  t += 0.0014 * Math.sin((x * Math.cos(P.ang) + y * Math.sin(P.ang)) * 55 + reg) + 0.0008 * N1(x * 30, y * 30);
  const i = Math.floor(t / P.sp);
  const f = t / P.sp - i;
  const half = (P.w / P.sp) * 0.5;
  const edgeT = Math.min(f - (0.5 - half), (0.5 + half) - f) * P.sp / DY;
  return [i, edgeT];
}

// ---------- build ----------
export function buildTerrain() {
  const t0 = performance.now();
  const n = GW * GH;
  const D = new Float32Array(n), Lf = new Float32Array(n), REG = new Uint8Array(n), CLS = new Uint8Array(n), VM = new Float32Array(n);
  for (let j = 0; j < GH; j++) {
    const y = (j + 0.5) * DY;
    for (let i = 0; i < GW; i++) {
      const x = (i + 0.5) * DX; const k = j * GW + i;
      const f = field(x, y);
      D[k] = f[0]; Lf[k] = f[1]; REG[k] = f[2]; CLS[k] = f[3]; VM[k] = f[4];
    }
  }
  // true relief height
  const Z = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    if (Lf[k] > 0) {
      const i = k % GW, j = (k / GW) | 0; const x = (i + 0.5) * DX, y = (j + 0.5) * DY;
      Z[k] = 0.004 + 0.045 * Math.pow(smooth(0, 0.09, Lf[k]), 0.8) * (0.55 + 0.45 * fbm(N2, x * 7, y * 7, 4)) + 0.008 * ridged(N1, x * 26, y * 26, 3) * smooth(0, 0.03, Lf[k]);
    } else Z[k] = depthToH(D[k]);
  }
  const Zp = blur(Z, GW, GH, 6, 2);      // the prior: altimetry and old charts know only the big shapes
  const Zs = blur(Z, GW, GH, 3, 2);       // what a model can infer where data is near
  // Bedrock's low-frequency bias (signed), the part compute cannot fix
  const BIAS = new Float32Array(n);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const x = (i + 0.5) * DX, y = (j + 0.5) * DY;
    BIAS[j * GW + i] = fbm(N3, x * 9 + 3, y * 9 - 2, 3);
  }
  const SI = new Int16Array(n), SE = new Float32Array(n);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const k = j * GW + i; const reg = REG[k]; if (!reg) continue;
    const [si, se] = stripeIndex(reg, (i + 0.5) * DX, (j + 0.5) * DY); SI[k] = si; SE[k] = se;
  }
  const TR = new Float32Array(n);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const k = j * GW + i; if (!REG[k]) continue;
    const d = transitDist((i + 0.5) * DX, (j + 0.5) * DY);
    TR[k] = clamp(1.4 - d / DY);
  }
  // region stats
  const stats = {};
  for (let k = 0; k < n; k++) { const r = REG[k]; const s = stats[r] || (stats[r] = { n: 0, sx: 0, sy: 0 }); s.n++; s.sx += (k % GW); s.sy += (k / GW) | 0; }
  for (const r in stats) { const s = stats[r]; s.cx = (s.sx / s.n + 0.5) * DX; s.cy = (s.sy / s.n + 0.5) * DY; }
  const T = { D, Lf, REG, CLS, VM, Z, Zp, Zs, BIAS, SI, SE, TR, stats, ms: 0 };
  T.ms = performance.now() - t0;
  return T;
}

export function sampleField(F, x, y) {
  const fx = clamp(x / DX - 0.5, 0, GW - 1.001), fy = clamp(y / DY - 0.5, 0, GH - 1.001);
  const i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j;
  const a = F[j * GW + i], b = F[j * GW + i + 1], c = F[(j + 1) * GW + i], d = F[(j + 1) * GW + i + 1];
  return lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
}
export const DXY = { DX, DY };

// surface current stream function (Tidewatch's product, projected as light)
export function currentAt(x, y) {
  const e = 0.004;
  const psi = (px, py) => {
    const sy = GEO.straitY(px);
    let p = 0.9 * Math.tanh((py - sy) / 0.035) * smooth(0.62, 0.3, px);
    const sbk = 0.6 + 0.03 * Math.sin(px * 3);
    p += 0.75 * Math.tanh((py - sbk) / 0.07) * smooth(0.25, 0.55, px);
    const [u, v] = vesperLocal(px, py);
    p += -0.35 * Math.exp(-((u / 0.3) ** 2 + (v / 0.12) ** 2)) * Math.sign(v) * (1 - Math.exp(-((v / 0.03) ** 2)));
    p += 0.25 * Math.exp(-(((px - 0.85) ** 2) / 0.06 + ((py - 0.38) ** 2) / 0.02));
    p += 0.06 * N2(px * 5, py * 5);
    return p;
  };
  return [(psi(x, y + e) - psi(x, y - e)) / (2 * e), -(psi(x + e, y) - psi(x - e, y)) / (2 * e)];
}
