// A section is cut from the basin along a beam and conditioned on what the company has
// measured. The seabed you see is the company's posterior: a mean line plus a set of
// candidate profiles (posterior draws), pinched at every sounding and swelling between,
// with spread from the regional uncertainty. Nothing here is typed by hand.
import { WORLD, HOME, beamPoint, elevAt, priorAt, regionAt, sedimentAt, project, spans, SITES, GRABS, ABYSSAL_SWATHS, MERIDIAN_GRID, REGION } from './world.js';
import { coverage, regionKnowledge, bathySigma } from './adapter.js';
import { clamp, lerp, mulberry } from './util.js';

// Depth is drawn on a log scale (shallow water opened up, the deep compressed): the
// shelf, the Banks and the strait get room; the proof pass flattens the curve so the
// trench floor and Ember's ridge stay inside the world (the camera moves to them).
export const SEC = { W: 1920, H: 1080, WL: 262, x0: 110, A: 138, D0: 20, landK: 0.85 };
export const Yd = (D) => SEC.WL + SEC.A * Math.log(1 + Math.max(0, D) / SEC.D0);
export const Dy = (y) => SEC.D0 * (Math.exp(Math.max(0, y - SEC.WL) / SEC.A) - 1);

const N = 400, NDRAW = 16, NF = 40, ELL = 8.5; // samples, draws, Fourier features, length-scale (km)
const BAND = 3.2; // km either side of the beam that a sounding pins

// fixed random features so every section, state and frame share the same draws (smooth morphs)
const FEAT = (() => {
  const r = mulberry(4242); const g = () => { let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const sets = [];
  for (let k = 0; k < NDRAW * 2; k++) { const w = [], b = [], a = []; for (let m = 0; m < NF; m++) { w.push(g() / ELL); b.push(r() * Math.PI * 2); a.push(g()); } sets.push({ w, b, a }); }
  return sets;
})();
const rff = (set, s) => { let v = 0; for (let m = 0; m < NF; m++) v += set.a[m] * Math.cos(set.w[m] * s + set.b[m]); return v * Math.sqrt(2 / NF); };

function cholesky(K, n) {
  const L = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let sum = K[i * n + j]; for (let k = 0; k < j; k++) sum -= L[i * n + k] * L[j * n + k];
    if (i === j) L[i * n + i] = Math.sqrt(Math.max(sum, 1e-9)); else L[i * n + j] = sum / L[j * n + j];
  }
  return L;
}
function cholSolve(L, n, b) {
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i * n + k] * y[k]; y[i] = s / L[i * n + i]; }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k * n + i] * x[k]; x[i] = s / L[i * n + i]; }
  return x;
}

// which of a region's sites are measured, given coverage (the first c*N)
export function measuredCount(s, regionId, dom = 'bathymetry') { const n = SITES[regionId].length; return Math.round(coverage(s, regionId, dom) * n); }

const COLS = new Map(), POST = new Map();
export function buildSection(state, b, opts = {}) {
  const sA = Math.max(b.s0, -26), sB = b.s1;
  const kx = (SEC.W - SEC.x0 + 40) / (sB - 0); // px per km (home at x0, the end just past the right edge)
  const X = (s) => SEC.x0 + s * kx;
  // the columns of a cut depend only on its angle: computed once per cut and reused
  const ck = `${b.angle.toFixed(6)}|${sB}`;
  let C = COLS.get(ck);
  if (!C) {
    C = { ss: new Float64Array(N), xs: new Float64Array(N), truth: new Float64Array(N), prior: new Float64Array(N), land: new Float64Array(N), reg: new Array(N), sedTrue: [] };
    for (let j = 0; j < N; j++) {
      const s = lerp(sA, sB, j / (N - 1)); C.ss[j] = s; C.xs[j] = X(s);
      const p = beamPoint(b, s); const e = elevAt(p.x, p.y);
      C.land[j] = e > 0 ? e : 0; C.truth[j] = Math.max(0, -e); C.prior[j] = Math.max(0, -priorAt(p.x, p.y));
      const r = e > 0 ? null : regionAt(p.x, p.y); C.reg[j] = r ? r.id : null;
      C.sedTrue.push(C.reg[j] ? sedimentAt(p.x, p.y) : null);
    }
    COLS.set(ck, C); if (COLS.size > 8) COLS.delete(COLS.keys().next().value);
  }
  const { ss, xs, truth, prior, land, reg } = C;
  const know = {}; for (const r of state.regions) know[r.id] = regionKnowledge(state, r.id);
  const sd = new Float64Array(N);
  for (let j = 0; j < N; j++) sd[j] = land[j] > 0 ? 0 : bathySigma(prior[j], reg[j] && know[reg[j]] !== undefined ? know[reg[j]] : 0);
  const sdAt = (s) => { const f = clamp((s - sA) / (sB - sA)) * (N - 1); const i = Math.floor(f); return lerp(sd[i], sd[Math.min(N - 1, i + 1)], f - i); };
  const truthAt = (s) => { const p = beamPoint(b, s); return Math.max(0, -elevAt(p.x, p.y)); };
  const priorAtS = (s) => { const p = beamPoint(b, s); return Math.max(0, -priorAt(p.x, p.y)); };

  // ---- soundings near the beam ----
  const plumbs = []; // ours
  for (const r of state.regions) {
    const sites = SITES[r.id]; if (!sites) continue;
    const n = Math.round(r.coverage.bathymetry * sites.length);
    const nGhost = opts.pencilCov ? Math.round((opts.pencilCov[r.id]?.bathymetry ?? r.coverage.bathymetry) * sites.length) : n;
    const nFrom = opts.fromCov ? Math.round((opts.fromCov[r.id]?.bathymetry ?? r.coverage.bathymetry) * sites.length) : n;
    for (let i = 0; i < Math.max(n, nGhost); i++) {
      const p = sites[i]; const pr = project(b, p.x, p.y);
      if (Math.abs(pr.d) > BAND || pr.s < 0 || pr.s > sB) continue;
      plumbs.push({ s: pr.s, x: X(pr.s), d: pr.d, D: truthAt(pr.s), region: r.id, idx: i, pencil: i >= n, fresh: i >= nFrom && i < n });
    }
  }
  // Abyssal's multibeam fans (their data, not ours): shape is a fan, not a line
  const fans = [];
  const ab = state.rivals.find(r => r.id === 'abyssal');
  if (ab && ab.readiness && ab.readiness['vesper-wind'] !== undefined) {
    const nA = Math.round(ab.readiness['vesper-wind'] * ABYSSAL_SWATHS.length);
    for (let i = 0; i < nA; i++) { const p = ABYSSAL_SWATHS[i]; const pr = project(b, p.x, p.y); if (Math.abs(pr.d) > BAND * 2.2 || pr.s < 0 || pr.s > sB) continue; fans.push({ s: pr.s, x: X(pr.s), D: truthAt(pr.s) }); }
  }
  // Meridian's old lead-line charts on the shelf (theirs; small crosses)
  const leads = [];
  for (const p of MERIDIAN_GRID) { const pr = project(b, p.x, p.y); if (Math.abs(pr.d) > 3.6 || pr.s < 0) continue; leads.push({ s: pr.s, x: X(pr.s), D: truthAt(pr.s) }); }

  // ---- GP posterior along the section ----
  const obs = plumbs.filter(p => !p.pencil || opts.includePencil).map(p => p.s);
  // the posterior depends on the cut, what we know and where we sounded, never on the pencil
  const pk = ck + '|' + JSON.stringify(know) + '|' + obs.map(v => v.toFixed(5)).join(',');
  let posterior = POST.get(pk);
  if (!posterior) { posterior = gpPosterior(ss, prior, sdAt, obs, truthAt, priorAtS, land); POST.set(pk, posterior); if (POST.size > 12) POST.delete(POST.keys().next().value); }

  // ---- seabed composition along the section ----
  const grabs = []; // classified segments
  for (const r of state.regions) {
    const g = GRABS[r.id]; if (!g) continue;
    const nc = Math.round(r.coverage.seabed * g.length);
    const nGhost = opts.pencilCov ? Math.round((opts.pencilCov[r.id]?.seabed ?? r.coverage.seabed) * g.length) : nc;
    const nFrom = opts.fromCov ? Math.round((opts.fromCov[r.id]?.seabed ?? r.coverage.seabed) * g.length) : nc;
    const tideShare = (state.partnerships || []).filter(p => p.get && p.get.region === r.id && p.get.domain === 'seabed').reduce((a, p) => a + p.get.amount, 0);
    const nOwn = Math.round(Math.max(0, r.coverage.seabed - tideShare) * g.length);
    for (let i = 0; i < Math.max(nc, nGhost); i++) {
      const p = g[i]; const pr = project(b, p.x, p.y);
      if (Math.abs(pr.d) > BAND * 1.6 || pr.s < 0 || pr.s > sB) continue;
      grabs.push({ s: pr.s, x: X(pr.s), sed: sedimentAt(beamPoint(b, pr.s).x, beamPoint(b, pr.s).y), region: r.id, pencil: i >= nc, fresh: i >= nFrom && i < nc, from: i >= nOwn && i < nc ? 'tidewright' : 'ours' });
    }
  }
  const sedTrue = C.sedTrue;

  return { b, sA, sB, kx, X, ss, xs, truth, prior, land, reg, sd, plumbs, fans, leads, grabs, sedTrue, spans: spans(b), ...posterior };
}

export function gpPosterior(ss, prior, sdAt, obs, truthAt, priorAtS, land) {
  const n = ss.length; const M = obs.length;
  const k = (a, b) => sdAt(a) * sdAt(b) * Math.exp(-((a - b) ** 2) / (2 * ELL * ELL));
  const mean = new Float64Array(n), post = new Float64Array(n);
  let L = null, alpha = null;
  if (M) {
    const K = new Float64Array(M * M);
    for (let i = 0; i < M; i++) for (let j = 0; j <= i; j++) { const v = k(obs[i], obs[j]) + (i === j ? (2 + 0.004 * priorAtS(obs[i])) ** 2 : 0); K[i * M + j] = v; K[j * M + i] = v; }
    L = cholesky(K, M);
    const y = new Float64Array(M); for (let i = 0; i < M; i++) y[i] = truthAt(obs[i]) - priorAtS(obs[i]);
    alpha = cholSolve(L, M, y);
  }
  const sdObs = new Float64Array(M); for (let i = 0; i < M; i++) sdObs[i] = sdAt(obs[i]); const inv2l2 = 1 / (2 * ELL * ELL);
  const Ks = (s) => { const v = new Float64Array(M); const a = sdAt(s); for (let i = 0; i < M; i++) { const d = s - obs[i]; v[i] = a * sdObs[i] * Math.exp(-d * d * inv2l2); } return v; };
  // posterior variance needs only the forward half of the solve: k** - |L^-1 k*|^2
  const fwd = new Float64Array(M);
  const quad = (b) => { let q = 0; for (let i = 0; i < M; i++) { let s2 = b[i]; const row = i * M; for (let k2 = 0; k2 < i; k2++) s2 -= L[row + k2] * fwd[k2]; const yi = s2 / L[row + i]; fwd[i] = yi; q += yi * yi; } return q; };
  const KsCache = [];
  for (let j = 0; j < n; j++) {
    const ksj = Ks(ss[j]); KsCache.push(ksj);
    let m = prior[j]; if (M) for (let i = 0; i < M; i++) m += ksj[i] * alpha[i];
    mean[j] = land[j] > 0 ? 0 : Math.max(2, m);
    // posterior sd
    let v = sdAt(ss[j]) ** 2; if (M) v -= quad(ksj);
    post[j] = Math.sqrt(Math.max(0, v));
  }
  // posterior deviation draws (Matheron's rule): f_post - mean = f - K*S K^-1 f(S)
  const draws = [];
  for (let d = 0; d < NDRAW * 2; d++) {
    const set = FEAT[d]; const f = new Float64Array(n);
    let corr = null;
    if (M) { const fs = new Float64Array(M); for (let i = 0; i < M; i++) fs[i] = sdAt(obs[i]) * rff(set, obs[i]); corr = cholSolve(L, M, fs); }
    for (let j = 0; j < n; j++) {
      let v = sdAt(ss[j]) * rff(set, ss[j]);
      if (M) { const ksj = KsCache[j]; for (let i = 0; i < M; i++) v -= ksj[i] * corr[i]; }
      f[j] = land[j] > 0 ? 0 : v;
    }
    draws.push(f);
  }
  return { mean, post, draws };
}
