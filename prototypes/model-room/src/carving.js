// FATHOM · The Model Room — how the company's knowledge is cut into the relief.
// Presentation-only: the sim gives coverage fractions per region and domain; this module decides
// WHERE those fractions sit (survey lines, sample cores) and turns them into a carved surface.
//
// Three epistemic states, three surfaces:
//   measured  (bathymetry or seabed data)  -> cut to the true shape, crisp and finished; seabed data adds stone inlay
//   modelled  (near data, inferred)        -> roughed out: the model's estimate, with tool-path ridges
//   assumed   (no data)                    -> raw stock: the prior shape, scribed with its contours
import { GW, GH, TABLE_W, TABLE_D, blur, clamp, smooth, REGION_IDS, vesperLocal, vesperWorld, DXY, GEO } from './terrain.js';

const N = GW * GH;

// ---- which survey lines are run, region by region ----
function lineOrder(T, reg) {
  const { REG, SI, SE } = T; const counts = new Map(); let total = 0;
  for (let k = 0; k < N; k++) if (REG[k] === reg) {
    total++;
    if (reg === 4) { const x = ((k % GW) + 0.5) * DXY.DX; if (x < 0.74 || x > 1.32) continue; }  // Skua's working box
    if (SE[k] > -0.5) counts.set(SI[k], (counts.get(SI[k]) || 0) + 1);
  }
  let ids = [...counts.keys()].sort((a, b) => a - b);
  if (reg === 4) ids.sort((a, b) => Math.abs(a + 0.5) - Math.abs(b + 0.5));
  else if (reg === 1) { const m = ids.reduce((a, b) => a + b, 0) / ids.length; ids.sort((a, b) => Math.abs(a - m) - Math.abs(b - m)); ids = [...ids.filter(i => (i & 1) === 0), ...ids.filter(i => (i & 1) !== 0)]; }
  else if (reg === 3) {
    // the Banks were surveyed from the inshore side first; every other line, then the gaps
    ids.sort((a, b) => b - a); ids = [...ids.filter(i => (i & 1) === 0), ...ids.filter(i => (i & 1) !== 0)];
  } else { ids = [...ids.filter(i => (i & 1) === 0), ...ids.filter(i => (i & 1) !== 0)]; }
  return { ids, counts, total };
}
const ORDER_CACHE = new Map();
function orderFor(T, reg) { if (!ORDER_CACHE.has(reg)) ORDER_CACHE.set(reg, lineOrder(T, reg)); return ORDER_CACHE.get(reg); }
function takeLines(T, reg, target) {
  const o = orderFor(T, reg); const set = new Set(); let c = 0;
  for (const id of o.ids) { if (c / o.total >= target - 0.004) break; set.add(id); c += o.counts.get(id); }
  return set;
}

// ---- Tidewright's sample cores on the Banks (option C): points, each classifying a disc ----
let CORE_CANDIDATES = null;
function coreCandidates() {
  if (CORE_CANDIDATES) return CORE_CANDIDATES;
  const out = []; let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let a = -0.21; a <= 0.21; a += 0.024) for (let b = -0.075; b <= 0.075; b += 0.021) {
    const u = a + (rnd() - 0.5) * 0.012, v = b + (rnd() - 0.5) * 0.01;
    if ((u / 0.23) ** 2 + (v / 0.085) ** 2 > 1) continue;
    out.push({ u, v, h: rnd() });
  }
  out.sort((p, q) => p.h - q.h);
  CORE_CANDIDATES = out.map(p => { const [x, y] = vesperWorld(p.u, p.v); return { x, y }; });
  return CORE_CANDIDATES;
}
export const CORE_R = 0.0105;   // map units (~2.4 cm on the table)

// spec: { cov: {reg: {b, s}}, tideCores: fraction (0 = none), locked: Set(regIds) }
export function carveMasks(T, spec) {
  const covB = new Float32Array(N), covS = new Float32Array(N), prov = new Uint8Array(N);
  const { REG, SI, SE, TR } = T;
  const lines = {};
  for (const reg of [1, 2, 3, 4, 5, 6]) {
    const c = spec.cov[reg] || { b: 0, s: 0 };
    lines[reg] = { b: takeLines(T, reg, c.b), s: takeLines(T, reg, c.s) };
  }
  const patches = spec.patches || [];
  for (let k = 0; k < N; k++) {
    const reg = REG[k]; if (!reg) continue;
    if ((reg !== 6 || spec.cov[6]) && !(spec.locked && spec.locked.has(reg))) {
      const L = lines[reg]; let e = clamp(SE[k] + 0.5);
      if (reg === 1) { const x = ((k % GW) + 0.5) * DXY.DX; const xEnd = 0.37 + 0.09 * (((SI[k] * 7919) % 13 + 13) % 13) / 12; e *= clamp((xEnd - x) / 0.006); }
      if (reg === 4) {
        const x = ((k % GW) + 0.5) * DXY.DX; const hsh = (((SI[k] * 7919) % 17) + 17) % 17 / 16, hs2 = (((SI[k] * 104729) % 13) + 13) % 13 / 12;
        e *= clamp((x - 0.74 - 0.09 * hsh) / 0.006) * clamp((1.32 - 0.1 * hs2 - x) / 0.006);
      }
      if (L.b.has(SI[k])) covB[k] = e;
      if (L.s.has(SI[k])) covS[k] = e;
    }
    // named survey areas inside the basin (seamounts): lines inside a disc, the inner part first
    if (reg === 6 && patches.length) {
      const x = ((k % GW) + 0.5) * DXY.DX, y = (((k / GW) | 0) + 0.5) * DXY.DY; const e = clamp(SE[k] + 0.5);
      for (const p of patches) {
        const d = Math.hypot(x - p.x, y - p.y) / p.r; if (d > 1) continue;
        const rim = clamp((1 - d) * 12);
        if (d < Math.sqrt(p.b)) covB[k] = Math.max(covB[k], e * rim);
        if (d < Math.sqrt(p.s) && (SI[k] & 1) === 0) covS[k] = Math.max(covS[k], e * rim);
      }
    }
  }
  // Tidewright's cores
  let cores = [];
  if (spec.tideCores > 0) {
    const cand = coreCandidates(); let total = 0, have = 0;
    for (let k = 0; k < N; k++) if (REG[k] === 3) { total++; }
    const want = spec.tideCores * total;
    const r = CORE_R; const rt = Math.ceil(r / DXY.DY) + 1;
    for (const p of cand) {
      if (have >= want) break;
      cores.push(p);
      const ci = Math.round(p.x / DXY.DX - 0.5), cj = Math.round(p.y / DXY.DY - 0.5);
      for (let j = cj - rt; j <= cj + rt; j++) for (let i = ci - rt; i <= ci + rt; i++) {
        if (i < 0 || j < 0 || i >= GW || j >= GH) continue;
        const k = j * GW + i; if (REG[k] !== 3) continue;
        const d = Math.hypot((i + 0.5) * DXY.DX - p.x, (j + 0.5) * DXY.DY - p.y);
        const e = clamp((r - d) / DXY.DY + 0.5);
        if (e <= 0) continue;
        if (covS[k] < 0.5 && e > 0.5) have++;
        if (e > covS[k]) { covS[k] = e; prov[k] = 1; }
      }
    }
  }
  const covM = new Float32Array(N);
  for (let k = 0; k < N; k++) covM[k] = Math.max(covB[k], covS[k]);
  // measured back from what is cut
  const cnt = {}, mb = {}, ms = {};
  for (let k = 0; k < N; k++) { const r = REG[k]; if (!r) continue; cnt[r] = (cnt[r] || 0) + 1; if (covB[k] > 0.5) mb[r] = (mb[r] || 0) + 1; if (covS[k] > 0.5) ms[r] = (ms[r] || 0) + 1; }
  const measured = {}; for (const r in cnt) measured[r] = { b: (mb[r] || 0) / cnt[r], s: (ms[r] || 0) / cnt[r] };
  return { covB, covS, covM, prov, cores, measured };
}

// sky visibility (8 directions, half resolution) for baked ambient occlusion
function skyVisibility(H) {
  const hw = GW >> 1, hh = GH >> 1; const Zh = new Float32Array(hw * hh);
  for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) Zh[j * hw + i] = H[(j * 2) * GW + i * 2];
  const out = new Float32Array(hw * hh); const dirs = [];
  for (let a = 0; a < 8; a++) dirs.push([Math.cos(a * Math.PI / 4 + 0.3), Math.sin(a * Math.PI / 4 + 0.3)]);
  const texel = 2 * TABLE_W / GW;
  for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) {
    const z0 = Zh[j * hw + i]; let occ = 0;
    for (const [dx, dy] of dirs) {
      let maxT = 0, s = 1;
      while (s < 26) {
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
  const full = new Float32Array(N);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const fx = Math.min(hw - 1.001, i / 2), fy = Math.min(hh - 1.001, j / 2); const a = Math.floor(fx), b = Math.floor(fy), tx = fx - a, ty = fy - b;
    const l = (p, q, t) => p + (q - p) * t;
    full[j * GW + i] = l(l(out[b * hw + a], out[b * hw + a + 1], tx), l(out[(b + 1) * hw + a], out[(b + 1) * hw + a + 1], tx), ty);
  }
  return full;
}

// land is built up in stacked layers, the model-maker's way of saying 'not ours to measure'
const TERR = 0.009;
function terrace(z) { const u = (z - 0.004) / TERR; const i = Math.floor(u), f = u - i; return 0.004 + (i + smooth(0.8, 1.0, f)) * TERR; }

// The carved surface. Returns the height field and the per-texel textures the relief shader reads.
export function carveSurface(T, M, spec) {
  const t0 = performance.now();
  const { Z, Zp, Zs, BIAS, REG, Lf } = T;
  const locked = spec.locked || new Set();
  // where a model can reach: near measured ground, never inside a locked region
  const reach = blur(M.covM, GW, GH, 16, 2);
  const near = blur(M.covS, GW, GH, 10, 2);
  const H = new Float32Array(N);
  const S1 = new Float32Array(N);
  // measured strips are finished flush with the stock around them (an inlay, not a trench): heights
  // follow a softened mask and keep the same lift as their neighbours; only the shape becomes true
  const mH = blur(M.covM, GW, GH, 2, 1);
  for (let k = 0; k < N; k++) {
    if (Lf[k] > 0) { H[k] = terrace(Zs[k]); continue; }
    const reg = REG[k];
    const m = M.covM[k];
    let s1 = locked.has(reg) ? 0 : smooth(0.075, 0.095, reach[k]);
    s1 = Math.max(s1, m);
    S1[k] = s1;
    const raw = Zp[k] + 0.0042;
    const amp = 0.0022 + 0.022 * Math.max(0, -Zs[k]);
    const est = Zs[k] + 0.0009 + amp * BIAS[k] * (1 - clamp(near[k] * 2.2));
    H[k] = raw + (est - raw) * s1;
    const lift = 0.0042 + (0.0009 - 0.0042) * s1;
    H[k] = H[k] + (Z[k] + lift - H[k]) * Math.max(m, mH[k]);
  }
  const AO = skyVisibility(H);
  const nrm = new Uint8Array(N * 4), st = new Uint8Array(N * 4);
  const dx = TABLE_W / GW, dz = TABLE_D / GH;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const k = j * GW + i;
    const hl = H[j * GW + Math.max(0, i - 1)], hr = H[j * GW + Math.min(GW - 1, i + 1)];
    const hs = H[Math.max(0, j - 1) * GW + i], hn = H[Math.min(GH - 1, j + 1) * GW + i];
    const dHdX = (hr - hl) / (2 * dx);
    const dHdZ = -(hn - hs) / (2 * dz);
    let nx = -dHdX, ny = 1, nz = -dHdZ; const l = Math.hypot(nx, ny, nz); nx /= l; nz /= l;
    nrm[k * 4] = Math.round((nx * 0.5 + 0.5) * 255);
    nrm[k * 4 + 1] = Math.round((nz * 0.5 + 0.5) * 255);
    nrm[k * 4 + 2] = Math.round(clamp(AO[k]) * 255);
    nrm[k * 4 + 3] = 255;
    st[k * 4] = Math.round(clamp(M.covM[k]) * 255);
    st[k * 4 + 1] = Math.round(clamp(M.covS[k]) * 255);
    st[k * 4 + 2] = Math.round(clamp(S1[k] - M.covM[k]) * 255);
    st[k * 4 + 3] = M.prov[k] ? 255 : 0;
  }
  return { H, nrm, st, ms: performance.now() - t0 };
}

// static per-texel info: seabed class one-hot (sand, gravel, rock, mud) and region/land
export function staticTextures(T) {
  const cls = new Uint8Array(N * 4), info = new Uint8Array(N * 4);
  // class edges are softened by one texel so bilinear filtering gives crisp but unaliased borders
  for (let k = 0; k < N; k++) { cls[k * 4 + T.CLS[k]] = 255; }
  for (let k = 0; k < N; k++) {
    info[k * 4] = T.REG[k] * 36;
    info[k * 4 + 1] = Math.round(smooth(-0.0015, 0.0015, T.Lf[k]) * 255);
    info[k * 4 + 2] = Math.round(clamp(T.VM[k]) * 255);
    info[k * 4 + 3] = 255;
  }
  // prior depth in km, for scribed contours on raw stock
  const prior = new Float32Array(N);
  for (let k = 0; k < N; k++) prior[k] = Math.max(0, -T.Zp[k]);
  return { cls, info, prior };
}

// heights on the vertex grid
export function sampleH(H, X, Z) {
  const u = X / TABLE_W + 0.5, v = 0.5 - Z / TABLE_D;
  const fx = clamp(u * GW - 0.5, 0, GW - 1.001), fy = clamp(v * GH - 0.5, 0, GH - 1.001);
  const i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j;
  const a = H[j * GW + i], b = H[j * GW + i + 1], c = H[(j + 1) * GW + i], d = H[(j + 1) * GW + i + 1];
  return (a + (b - a) * tx) + ((c + (d - c) * tx) - (a + (b - a) * tx)) * ty;
}

export { REGION_IDS, vesperLocal, GEO };
