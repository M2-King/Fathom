// Knowledge adapter: turns sim coverage percentages into water-clarity maps.
//
// Every percentage comes from the sim (region.coverage[domain], partnerships, rival
// readiness / holds). PRESENTATION-ONLY (listed in the README):
//  - where inside a region the covered area lies (survey swaths filled in order,
//    lawnmower style, outward from where surveying started),
//  - the "model reach" halo around measured water,
//  - rival knowledge maps (the sim models only a few rival numbers; the rest is an
//    estimate derived from market share, see rivalCoverage()).

import { WORLD, REGIONS, REGION_ORDER, REGION_ALL, regionWeightsAll } from './basin.js';
import { DOMAINS, regionKnowledge, modelAccuracy } from '../sim/fathom-sim.js';
import { mulberry, clamp, fbm } from './noise.js';

export const N = 384; // knowledge texture resolution

const STRIP_ANGLE = { shelf: 1.48, halde: 1.88, vesper: 1.60, corran: 1.50, ember: 1.57, gannet: 1.62, skerry: 1.45, morrow: 1.55 };
const STRIP_N = { shelf: 14, halde: 8, vesper: 12, corran: 22, ember: 12, gannet: 8, skerry: 10, morrow: 9 };
const START = { shelf: [-80, 400], halde: [-1300, -1900], vesper: [380, -1850], corran: [760, -4380], ember: [-1700, -6400], gannet: [-3300, -2000], skerry: [2200, -3000], morrow: [2300, -500] };
const DOM_ROT = { bathymetry: 0, seabed: 0, currents: Math.PI / 2, biology: Math.PI / 4, acoustics: -Math.PI / 4, weather: Math.PI / 2 };
const RIVAL_ROT = { abyssal: 0.7, tidewright: -0.5, meridian: 1.1 };
// Halde's current survey runs along the strait (Petrel's eight lines)
const OVERRIDE = { 'halde|currents': 0 };

const texX = (i) => WORLD.x0 + (i + 0.5) / N * WORLD.w;
const texZ = (j) => WORLD.z0 + (j + 0.5) / N * WORLD.d;

export class Knowledge {
  constructor(hAt = null) {
    const n = N * N;
    this.region = new Int8Array(n).fill(-1);
    this.weight = new Float32Array(n);
    const lists = REGION_ALL.map(() => []);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const w = regionWeightsAll(texX(i), texZ(j));
      let best = -1, bw = 0;
      REGION_ALL.forEach((id, k) => { if (w[id] > bw) { bw = w[id]; best = k; } });
      if (bw > 0.45) { const q = j * N + i; this.region[q] = best; this.weight[q] = bw; lists[best].push(q); }
    }
    this.idx = {};
    REGION_ALL.forEach((id, k) => { this.idx[id] = Int32Array.from(lists[k]); });
    this.frames = {};
    for (const r of REGION_ALL) {
      for (const d of DOMAINS) {
        const key = r + '|' + d;
        const rot = key in OVERRIDE ? OVERRIDE[key] : DOM_ROT[d];
        this.frames[key] = this._frame(r, STRIP_ANGLE[r] + rot, d === 'weather' ? Math.ceil(STRIP_N[r] / 3) : STRIP_N[r]);
      }
      for (const rv of Object.keys(RIVAL_ROT)) {
        // a rival's hull still runs lines (its frontier), but what it knows is drawn as patches that follow the
        // seabed: shallows first, in soft-edged islands, never a ruled block
        const F = this._frame(r, STRIP_ANGLE[r] + RIVAL_ROT[rv], Math.ceil(STRIP_N[r] * 0.8));
        F.fill = this._patchFill(r, rv, hAt);
        this.frames[r + '|rival-' + rv] = F;
      }
    }
    this.spots = {};
    for (const r of REGION_ALL) {
      const R = REGIONS[r], rng = mulberry(r.length * 977 + 13), list = [];
      for (let i = 0; i < 400 && list.length < 90; i++) {
        const a = rng() * Math.PI * 2, rr = Math.sqrt(rng()) * 0.8;
        const lx = Math.cos(a) * rr * R.r[0], lz = Math.sin(a) * rr * R.r[1];
        const c = Math.cos(R.rot), s = Math.sin(R.rot);
        list.push([R.c[0] + lx * c - lz * s, R.c[1] + lx * s + lz * c, 44 + rng() * 30]);
      }
      this.spots[r] = list;
    }
  }

  _patchFill(r, rv, hAt) {
    const idx = this.idx[r], seed = { abyssal: 3.1, tidewright: 7.7, meridian: 12.4 }[rv] || 1;
    const score = new Float32Array(idx.length);
    for (let k = 0; k < idx.length; k++) {
      const q = idx[k], x = texX(q % N), z = texZ((q / N) | 0);
      const depth = hAt ? Math.max(0, -hAt(x, z)) : 60;
      score[k] = 0.62 * fbm(x * 0.0016 + seed * 31, z * 0.0016 - seed * 17, 3) + 0.38 * clamp(depth / 140);
    }
    const order = Array.from(idx.keys()).sort((a, b) => score[a] - score[b]);
    const fill = new Float32Array(idx.length);
    order.forEach((k, m) => { fill[k] = (m + 0.5) / idx.length; });
    return fill;
  }

  _frame(r, ang, ns) {
    const idx = this.idx[r], R = REGIONS[r];
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const U = new Float32Array(idx.length), Vv = new Float32Array(idx.length);
    let umin = 1e9, umax = -1e9, vmin = 1e9, vmax = -1e9;
    for (let k = 0; k < idx.length; k++) {
      const q = idx[k], x = texX(q % N) - R.c[0], z = texZ((q / N) | 0) - R.c[1];
      const u = x * ca + z * sa, v = -x * sa + z * ca;
      U[k] = u; Vv[k] = v;
      if (u < umin) umin = u; if (u > umax) umax = u; if (v < vmin) vmin = v; if (v > vmax) vmax = v;
    }
    const hx = START[r][0] - R.c[0], hz = START[r][1] - R.c[1];
    const homeV = -hx * sa + hz * ca;
    const sw = (vmax - vmin) / ns;
    const rank = [...Array(ns).keys()].map(g => [Math.abs(vmin + (g + 0.5) * sw - homeV), g]).sort((a, b) => a[0] - b[0]);
    const order = new Int16Array(ns), geoOf = new Int16Array(ns);
    rank.forEach(([, g], k) => { order[g] = k; geoOf[k] = g; });
    const strip = new Int16Array(idx.length), t = new Float32Array(idx.length), areas = new Float64Array(ns);
    for (let k = 0; k < idx.length; k++) {
      const g = Math.min(ns - 1, Math.floor((Vv[k] - vmin) / (vmax - vmin + 1e-6) * ns));
      const s = order[g];
      let tt = (U[k] - umin) / (umax - umin + 1e-6);
      if (s % 2 === 1) tt = 1 - tt; // lawnmower
      strip[k] = s; t[k] = tt; areas[s]++;
    }
    const cum = new Float64Array(ns + 1);
    for (let s = 0; s < ns; s++) cum[s + 1] = cum[s] + areas[s];
    const total = cum[ns];
    const fill = new Float32Array(idx.length);
    const byStrip = [...Array(ns)].map(() => []);
    for (let k = 0; k < idx.length; k++) byStrip[strip[k]].push(k);
    for (let s = 0; s < ns; s++) {
      const list = byStrip[s].sort((a, b) => t[a] - t[b]);
      list.forEach((k, m) => { fill[k] = (cum[s] + m + 0.5) / total; });
    }
    return { fill, strip, t, areas, cum, total, ns, ang, umin, umax, vmin, vmax, geoOf, byStrip, c: R.c };
  }

  _fill(out, ch, r, key, c) {
    const F = this.frames[r + '|' + key], idx = this.idx[r];
    for (let k = 0; k < idx.length; k++) if (F.fill[k] < c) out[idx[k] * 4 + ch] = 255;
  }

  // where the survey front is at coverage c (vessel position)
  frontier(r, key, c) {
    const F = this.frames[r + '|' + key];
    const a = clamp(c) * F.total;
    let s = 0; while (s < F.ns - 1 && F.cum[s + 1] <= a) s++;
    const pf = F.areas[s] ? clamp((a - F.cum[s]) / F.areas[s]) : 1;
    const list = F.byStrip[s];
    let tt = pf;
    if (list.length) { const k = list[Math.min(list.length - 1, Math.floor(pf * list.length))]; tt = F.t[k]; }
    const sw = (F.vmax - F.vmin) / F.ns;
    const v = F.vmin + (F.geoOf[s] + 0.5) * sw;
    const tr = (s % 2 === 1) ? 1 - tt : tt;
    const u = F.umin + tr * (F.umax - F.umin);
    const ca = Math.cos(F.ang), sa = Math.sin(F.ang);
    const dir = (s % 2 === 1) ? -1 : 1;
    return { x: F.c[0] + u * ca - v * sa, z: F.c[1] + u * sa + v * ca, heading: Math.atan2(sa * dir, ca * dir), strip: s, of: F.ns, swath: sw, pf };
  }

  // the survey line(s) behind the front, for wakes
  swathPath(r, key, c, back = 1) {
    const out = [];
    const f = this.frontier(r, key, c);
    const F = this.frames[r + '|' + key];
    const ca = Math.cos(F.ang), sa = Math.sin(F.ang);
    const sw = (F.vmax - F.vmin) / F.ns;
    for (let s = Math.max(0, f.strip - back); s <= f.strip; s++) {
      const v = F.vmin + (F.geoOf[s] + 0.5) * sw;
      const list = F.byStrip[s];
      const pf = s === f.strip ? f.pf : 1;
      const steps = 24;
      for (let i = 0; i <= steps; i++) {
        let tt = (i / steps) * pf;
        if (list.length) { const k = list[Math.min(list.length - 1, Math.floor(tt * list.length))]; tt = F.t[k]; }
        const tr = (s % 2 === 1) ? 1 - tt : tt;
        const u = F.umin + tr * (F.umax - F.umin);
        out.push([F.c[0] + u * ca - v * sa, F.c[1] + u * sa + v * ca]);
      }
    }
    return out;
  }

  _spots(out, ch, r, amount, prov) {
    const list = this.spots[r];
    const texA = (WORLD.w / N) * (WORLD.d / N);
    let need = amount * this.idx[r].length;
    const used = [];
    for (const sp of list) { if (need <= 0) break; used.push(sp); need -= Math.PI * sp[2] * sp[2] / texA * 0.9; }
    for (const [sx, sz, sr] of used) {
      const i0 = Math.floor((sx - sr - WORLD.x0) / WORLD.w * N), i1 = Math.ceil((sx + sr - WORLD.x0) / WORLD.w * N);
      const j0 = Math.floor((sz - sr - WORLD.z0) / WORLD.d * N), j1 = Math.ceil((sz + sr - WORLD.z0) / WORLD.d * N);
      for (let j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) {
        if (Math.hypot(texX(i) - sx, texZ(j) - sz) < sr) { const q = j * N + i; out[q * 4 + ch] = 255; if (prov) prov[q * 4 + 2] = 255; }
      }
    }
    return used;
  }

  // PRESENTATION-ONLY estimate of what each rival knows
  rivalCoverage(state) {
    const R = Object.fromEntries(state.rivals.map(r => [r.id, r]));
    const ab = R.abyssal, tw = R.tidewright, me = R.meridian;
    const est = { abyssal: {}, tidewright: {}, meridian: {} };
    for (const r of REGION_ORDER) {
      est.abyssal[r] = r === 'vesper' ? (ab.readiness?.['vesper-wind'] ?? ab.share) : (r === 'ember' ? 0.05 : ab.share);
      est.tidewright[r] = r === 'vesper' ? (tw.holds?.vesper?.seabed ?? 0) : r === 'halde' ? 0.4 + tw.share : tw.share * 0.5;
      est.meridian[r] = r === 'shelf' ? 0.9 : r === 'corran' ? (me.readiness?.['corran-cable'] ?? 0.1) : me.share;
    }
    for (const p of state.partnerships || []) {
      if (p.rival === 'tidewright' && p.give?.region) {
        const reg = state.regions.find(x => x.id === p.give.region);
        est.tidewright[p.give.region] = Math.max(est.tidewright[p.give.region], reg.coverage[p.give.domain]);
      }
    }
    return est;
  }

  // A: bathymetry, seabed, currents, biology  B: acoustics, weather, partner provenance, Abyssal's view
  // C: model reach, clearing time (set by diff), Tidewright's view, Meridian's view
  compute(state) {
    const n = N * N;
    const A = new Uint8Array(n * 4), B = new Uint8Array(n * 4), C = new Uint8Array(n * 4);
    const reg = Object.fromEntries(state.regions.map(r => [r.id, r]));
    const partner = {};
    for (const p of state.partnerships || []) if (p.get) partner[p.get.region + '|' + p.get.domain] = (partner[p.get.region + '|' + p.get.domain] || 0) + p.get.amount;
    const chanA = { bathymetry: 0, seabed: 1, currents: 2, biology: 3 }, chanB = { acoustics: 0, weather: 1 };
    const own = {};
    let spots = [];
    for (const r of REGION_ALL) {
      const R = reg[r]; if (!R) continue;
      for (const d of DOMAINS) {
        const pk = partner[r + '|' + d] || 0;
        const c = clamp(R.coverage[d] - pk);
        own[r + '|' + d] = c;
        const [arr, ch] = d in chanA ? [A, chanA[d]] : [B, chanB[d]];
        this._fill(arr, ch, r, d, c);
        if (pk > 0) spots = spots.concat(this._spots(arr, ch, r, pk, B).map(s => [...s, r]));
      }
    }
    const est = this.rivalCoverage(state);
    for (const r of REGION_ORDER) {
      this._fill(B, 3, r, 'rival-abyssal', est.abyssal[r]);
      this._fill(C, 2, r, 'rival-tidewright', est.tidewright[r]);
      this._fill(C, 3, r, 'rival-meridian', est.meridian[r]);
    }
    const m = new Float32Array(n);
    for (let q = 0; q < n; q++) m[q] = Math.max(A[q * 4], A[q * 4 + 1]) / 255;
    const b = blur(blur(m, 6), 6);
    for (const r of REGION_ALL) {
      const R = reg[r]; if (!R || !R.unlocked) continue;
      const kn = regionKnowledge(state, r);
      for (const q of this.idx[r]) {
        const reach = clamp(b[q] * (1.4 + 8 * kn) + kn * 0.55 * this.weight[q] - 0.06);
        C[q * 4] = Math.round(255 * Math.max(reach, m[q]));
      }
    }
    // the model's reach dissolves softly: no texel steps at region rims
    { const rc = new Float32Array(n); for (let q = 0; q < n; q++) rc[q] = C[q * 4] / 255;
      const rb = blur(rc, 2); for (let q = 0; q < n; q++) C[q * 4] = Math.round(255 * Math.max(rb[q], m[q])); }
    return { A, B, C, own, spots, est, regionParams: regionParams(state) };
  }

  // mark water that clears between two states, with the relative time it clears (for the
  // time-lapse front and for preview pencil). Writes into k1.C green channel.
  diff(k0, k1) {
    const C = k1.C;
    for (let q = 0; q < N * N; q++) C[q * 4 + 1] = 0;
    for (const r of REGION_ALL) {
      for (const d of ['bathymetry', 'seabed']) {
        const c0 = k0.own[r + '|' + d] ?? 0, c1 = k1.own[r + '|' + d] ?? 0;
        if (c1 <= c0 + 1e-4) continue;
        const F = this.frames[r + '|' + d], idx = this.idx[r];
        for (let k = 0; k < idx.length; k++) {
          const f = F.fill[k];
          if (f >= c0 && f < c1) {
            const q = idx[k];
            const v = 1 + Math.round((f - c0) / (c1 - c0) * 254);
            C[q * 4 + 1] = C[q * 4 + 1] ? Math.min(C[q * 4 + 1], v) : v;
          }
        }
      }
    }
    const had = new Set((k0.spots || []).map(s => s.join(',')));
    for (const s of k1.spots || []) {
      if (had.has(s.join(','))) continue;
      const [sx, sz, sr] = s;
      const i0 = Math.floor((sx - sr - WORLD.x0) / WORLD.w * N), i1 = Math.ceil((sx + sr - WORLD.x0) / WORLD.w * N);
      const j0 = Math.floor((sz - sr - WORLD.z0) / WORLD.d * N), j1 = Math.ceil((sz + sr - WORLD.z0) / WORLD.d * N);
      for (let j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++)
        if (Math.hypot(texX(i) - sx, texZ(j) - sz) < sr) C[(j * N + i) * 4 + 1] = 1;
    }
  }
}

function blur(src, r) {
  const n = N, tmp = new Float32Array(n * n), out = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    let acc = 0; const row = j * n;
    for (let i = -r; i <= r; i++) acc += src[row + Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < n; i++) {
      tmp[row + i] = acc / (2 * r + 1);
      acc += src[row + Math.min(n - 1, i + r + 1)] - src[row + Math.max(0, i - r)];
    }
  }
  for (let i = 0; i < n; i++) {
    let acc = 0;
    for (let j = -r; j <= r; j++) acc += tmp[Math.max(0, Math.min(n - 1, j)) * n + i];
    for (let j = 0; j < n; j++) {
      out[j * n + i] = acc / (2 * r + 1);
      acc += tmp[Math.min(n - 1, j + r + 1) * n + i] - tmp[Math.max(0, j - r) * n + i];
    }
  }
  return out;
}

// Per-region shader parameters. Accuracy and coverage are sim numbers; how they map
// to blur, waver and vividness is presentation.
export function regionParams(state) {
  const bed = modelAccuracy(state, 'bedrock');
  const train = state.gpu.training;
  const vivid = clamp((train - 40) / 32); // compute pushed into training beyond the base 40 units: the sim's own brute-force term (modelCeiling)
  const out = {};
  for (const id of REGION_ORDER) {
    const R = state.regions.find(r => r.id === id);
    out[id] = {
      unlocked: R.unlocked ? 1 : 0,
      seabedAcc: bed,
      grounded: R.coverage.seabed,
      currentsAcc: modelAccuracy(state, 'tidewatch', id),
      knowledge: regionKnowledge(state, id),
      vivid,
    };
  }
  out.fresh = state.models.find(m => m.id === 'tidewatch').freshness;
  return out;
}
