// FATHOM · Slack Water — base vista renderer (Canvas 2D, all art authored in code).
import {
  P, proj, unproj, pxPerUnit, sc, fbm, rng, landField, depth, knowledge, current, tidewatchCover,
  nearestSeed, vesperMask, SEABED_COLORS, seabedSeeds, VESPER, CORRAN, coastX,
} from './world.js';

export const INK = '#1c2a30';
export const C = {
  ink: [28, 42, 48],
  skyTop: [233, 238, 238], skyHor: [246, 247, 243],
  unknown: [239, 242, 238], shallow: [206, 230, 224], deep: [170, 204, 208], abyss: [146, 184, 197],
  land: [233, 235, 228], landHi: [247, 247, 242],
  haze: [242, 244, 240],
  lantern: '#e2552f', abyssal: '#2e2c63', tidewright: '#2a8a6c', meridian: '#7f8a92', sea: '#3d7f98',
};
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

// ---------------------------------------------------------------- sampling grid
const STEP = 3;
let GRID = null;
function sampleGrid() {
  if (GRID) return GRID;
  const y0 = P.H + 1;
  const nx = Math.ceil(P.W / STEP) + 1, ny = Math.ceil((P.HGT - y0) / STEP) + 1;
  const D = new Float32Array(nx * ny), L = new Float32Array(nx * ny), K = new Float32Array(nx * ny);
  const X = new Float32Array(nx * ny), Z = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    const sy = y0 + j * STEP;
    for (let i = 0; i < nx; i++) {
      const sx = i * STEP;
      const [x, z] = unproj(sx, sy);
      const idx = j * nx + i;
      X[idx] = x; Z[idx] = z;
      L[idx] = landField(x, z);
      D[idx] = depth(x, z);
      K[idx] = knowledge(x, z);
    }
  }
  GRID = { nx, ny, y0, D, L, K, X, Z };
  return GRID;
}

// ---------------------------------------------------------------- marching squares with chain linking
function contourChains(field, nx, ny, level, y0) {
  const segs = [];
  const eid = (i, j, dir) => (dir ? 1 : 0) + 2 * (j * nx + i); // dir 0 = horizontal edge from (i,j) to (i+1,j); 1 = vertical to (i,j+1)
  const pt = (i, j, dir) => {
    const a = field[j * nx + i];
    const b = dir ? field[(j + 1) * nx + i] : field[j * nx + i + 1];
    const t = (level - a) / (b - a);
    return dir ? [i * STEP, y0 + (j + t) * STEP] : [(i + t) * STEP, y0 + j * STEP];
  };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = field[j * nx + i] > level, b = field[j * nx + i + 1] > level;
    const c = field[(j + 1) * nx + i + 1] > level, d = field[(j + 1) * nx + i] > level;
    const code = (a ? 8 : 0) | (b ? 4 : 0) | (c ? 2 : 0) | (d ? 1 : 0);
    if (code === 0 || code === 15) continue;
    const top = eid(i, j, 0), right = eid(i + 1, j, 1), bottom = eid(i, j + 1, 0), left = eid(i, j, 1);
    const E = { [top]: [i, j, 0], [right]: [i + 1, j, 1], [bottom]: [i, j + 1, 0], [left]: [i, j, 1] };
    const add = (e1, e2) => segs.push([e1, e2, E[e1], E[e2]]);
    switch (code) {
      case 1: case 14: add(left, bottom); break;
      case 2: case 13: add(bottom, right); break;
      case 3: case 12: add(left, right); break;
      case 4: case 11: add(top, right); break;
      case 6: case 9: add(top, bottom); break;
      case 7: case 8: add(left, top); break;
      case 5: add(left, top); add(bottom, right); break;
      case 10: add(top, right); add(left, bottom); break;
    }
  }
  const adj = new Map();
  segs.forEach((s, k) => {
    for (const e of [s[0], s[1]]) { if (!adj.has(e)) adj.set(e, []); adj.get(e).push(k); }
  });
  const used = new Uint8Array(segs.length);
  const chains = [];
  for (let k = 0; k < segs.length; k++) {
    if (used[k]) continue;
    used[k] = 1;
    const s = segs[k];
    const fwd = [s[1]], bwd = [s[0]];
    const ptsOf = { [s[0]]: s[2], [s[1]]: s[3] };
    for (const [list, start] of [[fwd, s[1]], [bwd, s[0]]]) {
      let cur = start;
      for (;;) {
        const nb = (adj.get(cur) || []).find(q => !used[q]);
        if (nb === undefined) break;
        used[nb] = 1;
        const t = segs[nb];
        const next = t[0] === cur ? t[1] : t[0];
        ptsOf[t[0]] = t[2]; ptsOf[t[1]] = t[3];
        list.push(next);
        cur = next;
      }
    }
    const ids = bwd.reverse().concat(fwd);
    chains.push(ids.map(e => { const [i, j, dir] = ptsOf[e]; return pt(i, j, dir); }));
  }
  return chains;
}

function smoothPath(ctx, pts) {
  if (pts.length < 2) return;
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  const l = pts[pts.length - 1];
  ctx.lineTo(l[0], l[1]);
}

// ---------------------------------------------------------------- sky
function drawSky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, P.H + 2);
  g.addColorStop(0, rgba(C.skyTop, 1));
  g.addColorStop(0.75, rgba(mix3(C.skyTop, C.skyHor, 0.7), 1));
  g.addColorStop(1, rgba(C.skyHor, 1));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, P.W, P.H + 2);
  // the bright quarter of the sky (low sun, off-frame right)
  const sg = ctx.createRadialGradient(1320, P.H, 0, 1320, P.H, 700);
  sg.addColorStop(0, 'rgba(255,255,252,0.85)'); sg.addColorStop(1, 'rgba(255,255,252,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, P.W, P.H + 1);
  // very soft high cloud strata: long thin bands, not puffs
  const r = rng(5);
  for (let i = 0; i < 9; i++) {
    const y = 40 + r() * 230, x = r() * P.W, w = 300 + r() * 700, h = 1 + r() * 2.2;
    const gg = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(0.5, `rgba(255,255,255,${0.35 + r() * 0.3})`); gg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gg;
    ctx.fillRect(x - w / 2, y, w, h);
  }
}

// distant mainland hills behind the west coast, and Ember Ridge peaks
function drawHorizonForms(ctx) {
  const ridge = (x0, x1, base, amp, seed, col, a) => {
    ctx.beginPath();
    ctx.moveTo(x0, base);
    for (let x = x0; x <= x1; x += 4) {
      const t = (x - x0) / (x1 - x0);
      const env = Math.pow(Math.sin(Math.PI * clamp(t)), 0.6);
      const y = base - amp * env * (0.55 + 0.75 * fbm(x * 0.006 + seed, seed, 4));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(x1, base); ctx.closePath();
    ctx.fillStyle = rgba(col, a); ctx.fill();
  };
  // west mainland, layered (aerial perspective)
  ridge(-40, 720, P.H + 1, 34, 2.1, [205, 214, 214], 0.55);
  ridge(-40, 520, P.H + 1, 22, 7.3, [188, 200, 201], 0.55);
  // Ember Ridge: a volcanic chain (locked, tier 3)
  const peak = (cx, h, w, a) => {
    ctx.beginPath();
    ctx.moveTo(cx - w, P.H + 1);
    ctx.bezierCurveTo(cx - w * 0.45, P.H - h * 0.25, cx - w * 0.16, P.H - h * 0.98, cx - w * 0.05, P.H - h);
    ctx.lineTo(cx + w * 0.06, P.H - h * 0.97);
    ctx.bezierCurveTo(cx + w * 0.2, P.H - h * 0.92, cx + w * 0.5, P.H - h * 0.2, cx + w, P.H + 1);
    ctx.closePath();
    ctx.fillStyle = `rgba(186,196,198,${a})`; ctx.fill();
  };
  peak(1050, 19, 46, 0.75);
  peak(1112, 11, 30, 0.6);
  peak(1176, 14, 34, 0.55);
  // a thin plume from the ridge: the only "volcanic" hint
  ctx.strokeStyle = 'rgba(170,182,186,0.35)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(1049, P.H - 19);
  ctx.bezierCurveTo(1046, P.H - 32, 1062, P.H - 40, 1090, P.H - 47); ctx.stroke();
}

// ---------------------------------------------------------------- water + land colour pass
function drawWater(ctx) {
  const G = sampleGrid();
  const { nx, ny, y0, D, L, K, Z } = G;
  const img = new ImageData(nx, ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const idx = j * nx + i;
    let col;
    const z = Z[idx];
    if (L[idx] > 0) {
      const hs = fbm(G.X[idx] * 3, z * 3, 3);
      col = mix3(C.land, C.landHi, hs);
    } else {
      const d = D[idx];
      const t = clamp(Math.log(d / 8) / Math.log(4000 / 8));
      const known = t < 0.55 ? mix3(C.shallow, C.deep, t / 0.55) : mix3(C.deep, C.abyss, (t - 0.55) / 0.45);
      // the unknown is pale, not dark: you cannot see what you have not measured
      const k = clamp(K[idx] * 1.15);
      col = mix3(C.unknown, known, Math.pow(k, 0.9));
      // shore glow
      const near = clamp(1 - (-L[idx]) * 1.6);
      col = mix3(col, [229, 239, 235], near * 0.45);
    }
    const hz = 1 - Math.exp(-z / 13);
    col = mix3(col, C.haze, clamp(hz * 1.05));
    img.data[idx * 4] = col[0]; img.data[idx * 4 + 1] = col[1]; img.data[idx * 4 + 2] = col[2]; img.data[idx * 4 + 3] = 255;
  }
  const off = new OffscreenCanvas(nx, ny);
  off.getContext('2d').putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(off, 0, 0, nx, ny, 0, y0, nx * STEP, ny * STEP);
}

// Bedrock's picture of the Vesper seabed: measured cells solid, modelled cells soft, unknown blank.
function drawSeabed(ctx) {
  const [bx0] = proj(VESPER.x - 0.85, VESPER.z - 0.8), [bx1] = proj(VESPER.x + 0.85, VESPER.z - 0.8);
  const [, by1] = proj(0, VESPER.z - 0.85), [, by0] = proj(0, VESPER.z + 0.85);
  const s = 1;
  const w = Math.ceil((bx1 - bx0) / s), h = Math.ceil((by1 - by0) / s);
  const img = new ImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const sx = bx0 + i * s, sy = by0 + j * s;
    const [x, z] = unproj(sx, sy);
    const m = vesperMask(x, z);
    if (m <= 0 || landField(x, z) > 0) continue;
    const [seed, edge] = nearestSeed(x, z);
    if (seed.state === 'unknown') continue;
    const c = SEABED_COLORS[seed.cls];
    const o = (j * w + i) * 4;
    const [, zz] = unproj(sx, sy);
    const seamW = 0.006 * (1 + zz) * 0.55;
    const seam = edge < seamW;
    if (seed.state === 'measured') {
      if (seam) { img.data[o] = 255; img.data[o + 1] = 255; img.data[o + 2] = 252; img.data[o + 3] = 230 * m; continue; }
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 240 * m;
    } else {
      // modelled by Bedrock, not measured: the same colours, held back — a guess, not a fact
      if (seam) continue;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 95 * m;
    }
  }
  const off = new OffscreenCanvas(w, h);
  off.getContext('2d').putImageData(img, 0, 0);
  ctx.save(); ctx.globalAlpha = 0.95; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, 0, 0, w, h, bx0, by0, w * s, h * s);
  ctx.restore();
  // sample points where seabed was actually measured
  for (const sd of seabedSeeds) {
    if (sd.state !== 'measured' || vesperMask(sd.x, sd.z) < 0.5 || landField(sd.x, sd.z) > 0) continue;
    const [px, py] = proj(sd.x, sd.z);
    ctx.fillStyle = 'rgba(28,42,48,0.7)'; ctx.beginPath(); ctx.arc(px, py, 1.3, 0, Math.PI * 2); ctx.fill();
  }
}

// ---------------------------------------------------------------- contours
function drawContours(ctx) {
  const G = sampleGrid();
  const levels = [10, 20, 35, 50, 75, 100, 150, 250, 400, 700, 1200, 2000, 3000, 4000];
  for (const lv of levels) {
    const chains = contourChains(G.D, G.nx, G.ny, lv, G.y0);
    const major = [50, 250, 1200, 3000].includes(lv);
    for (const ch of chains) {
      if (ch.length < 4) continue;
      // split into runs so opacity follows knowledge and distance
      const RUN = 6;
      for (let s = 0; s < ch.length - 1; s += RUN) {
        const seg = ch.slice(s, Math.min(ch.length, s + RUN + 1));
        const [mx, my] = seg[Math.floor(seg.length / 2)];
        const [x, z] = unproj(mx, my);
        if (landField(x, z) > -0.02) continue;
        const k = knowledge(x, z);
        const fadeFar = Math.exp(-z / 9);
        let a, dash = null;
        if (k > 0.3) { a = (major ? 0.34 : 0.2) * (0.5 + 0.6 * k) * fadeFar; }
        else { a = (major ? 0.3 : 0.17) * Math.exp(-z / 26); dash = [2, 4]; } // old charts: guesses, possibly wrong
        if (a < 0.015) continue;
        ctx.beginPath();
        smoothPath(ctx, seg);
        ctx.setLineDash(dash || []);
        ctx.strokeStyle = `rgba(40,78,92,${a})`;
        ctx.lineWidth = (major ? 1.0 : 0.75) * clamp(sc(z) * 2.2, 0.5, 1.15);
        ctx.stroke();
      }
    }
  }
  ctx.setLineDash([]);
}

function drawCoast(ctx) {
  const G = sampleGrid();
  const chains = contourChains(G.L, G.nx, G.ny, 0, G.y0);
  for (const ch of chains) {
    if (ch.length < 3) continue;
    const [mx, my] = ch[Math.floor(ch.length / 2)];
    const [, z] = unproj(mx, my);
    const a = 0.75 * Math.exp(-z / 22) + 0.12;
    // waterline (a second, softer line offshore)
    ctx.beginPath(); smoothPath(ctx, ch.map(([x, y]) => [x + 0, y + 3 * sc(z) * 2]));
    ctx.strokeStyle = `rgba(61,127,152,${a * 0.22})`; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); smoothPath(ctx, ch);
    ctx.strokeStyle = `rgba(28,42,48,${a})`; ctx.lineWidth = clamp(sc(z) * 3, 0.6, 1.5); ctx.stroke();
  }
  // gentle land relief: two or three faint height lines on the mainland
  for (const lv of [0.6, 1.4, 2.4, 3.8]) {
    const ch2 = contourChains(G.L, G.nx, G.ny, lv, G.y0);
    for (const ch of ch2) {
      if (ch.length < 8) continue;
      ctx.beginPath(); smoothPath(ctx, ch);
      ctx.strokeStyle = 'rgba(140,142,128,0.22)'; ctx.lineWidth = 0.8; ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------- Tidewatch current field
function drawCurrents(ctx, tint = null, region = null) {
  const CELL = 13;
  const occ = new Uint8Array(Math.ceil(P.W / CELL) * Math.ceil(P.HGT / CELL));
  const occW = Math.ceil(P.W / CELL);
  const mark = (x, y) => { const i = (x / CELL) | 0, j = (y / CELL) | 0; if (i < 0 || j < 0 || i >= occW) return true; const o = j * occW + i; if (occ[o]) return true; return false; };
  const set = (x, y) => { const i = (x / CELL) | 0, j = (y / CELL) | 0; if (i >= 0 && j >= 0 && i < occW) occ[j * occW + i] = 1; };
  const r = rng(31);
  const seeds = [];
  for (let sy = P.H + 30; sy < P.HGT; sy += 30) for (let sx = 0; sx < P.W; sx += 30) seeds.push([sx + r() * 26, sy + r() * 26]);
  seeds.sort(() => r() - 0.5);
  for (const [sx, sy] of seeds) {
    const [x0, z0] = unproj(sx, sy);
    if (region && !region(x0, z0)) continue;
    const cov = tidewatchCover(x0, z0);
    if (cov < 0.3 || landField(x0, z0) > -0.05 || mark(sx, sy)) continue;
    const line = [];
    for (const dir of [1, -1]) {
      let x = x0, z = z0;
      const pts = [];
      for (let n = 0; n < 60; n++) {
        const [u, w] = current(x, z);
        const m = Math.hypot(u, w) || 1;
        const st = 5.5 / pxPerUnit(z);
        x += dir * (u / m) * st; z += dir * (w / m) * st;
        if (z < 0.05) break;
        const [px, py] = proj(x, z);
        if (landField(x, z) > -0.04 || tidewatchCover(x, z) < 0.22 || mark(px, py)) break;
        pts.push([px, py, Math.hypot(u, w)]);
      }
      if (dir === 1) line.push(...pts); else line.unshift(...pts.reverse());
    }
    if (line.length < 12) continue;
    for (const [px, py] of line) set(px, py);
    const [, zm] = unproj(line[line.length >> 1][0], line[line.length >> 1][1]);
    const strength = clamp(line[line.length >> 1][2] / 1.1, 0.35, 1);
    const nearFade = clamp((zm - 0.4) / 0.9, 0.12, 1);
    const base = (tint ? 0.85 : 0.66) * strength * Math.exp(-zm / 12) * nearFade;
    // tapered: draw in short pieces with alpha rising toward the head
    for (let i = 1; i < line.length; i++) {
      const t = i / line.length;
      ctx.beginPath();
      ctx.moveTo(line[i - 1][0], line[i - 1][1]); ctx.lineTo(line[i][0], line[i][1]);
      ctx.strokeStyle = tint ? `rgba(${tint},${base * t})` : `rgba(48,118,146,${base * t})`;
      ctx.lineWidth = clamp(sc(zm) * 3.2, 0.6, 1.4) * (0.55 + 0.7 * t);
      ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------- drawn objects
export function vessel(ctx, x, z, o = {}) {
  const [sx, sy] = proj(x, z);
  const L = (o.len || 0.16) * pxPerUnit(z);
  const dir = o.dir || 1; // 1 faces right
  ctx.save();
  ctx.translate(sx, sy); ctx.scale(dir, 1);
  ctx.translate(-L / 2, 0);
  const hull = o.hull || INK, band = o.band || null, alpha = o.alpha ?? 1;
  ctx.globalAlpha = alpha;
  // wake
  if (o.wake !== false) {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(0.8, L * 0.025);
    ctx.beginPath(); ctx.moveTo(0, -L * 0.005); ctx.quadraticCurveTo(-L * 0.6, L * 0.02, -L * 1.3, L * 0.07); ctx.stroke();
    ctx.strokeStyle = 'rgba(61,127,152,0.25)'; ctx.lineWidth = Math.max(0.6, L * 0.012);
    ctx.beginPath(); ctx.moveTo(L * 0.05, L * 0.012); ctx.quadraticCurveTo(-L * 0.5, L * 0.06, -L * 1.1, L * 0.12); ctx.stroke();
  }
  // reflection
  ctx.fillStyle = 'rgba(40,78,92,0.10)';
  ctx.beginPath(); ctx.ellipse(L * 0.5, L * 0.03, L * 0.55, L * 0.035, 0, 0, Math.PI * 2); ctx.fill();
  // hull
  ctx.beginPath();
  ctx.moveTo(L * 0.02, 0);
  ctx.lineTo(0, -L * 0.095);
  ctx.lineTo(L * 0.78, -L * 0.105);
  ctx.quadraticCurveTo(L * 0.93, -L * 0.115, L * 1.0, -L * 0.165);
  ctx.quadraticCurveTo(L * 0.97, -L * 0.06, L * 0.9, 0);
  ctx.closePath();
  ctx.fillStyle = hull; ctx.fill();
  if (band) {
    ctx.beginPath();
    ctx.moveTo(L * 0.01, -L * 0.04); ctx.lineTo(L * 0.93, -L * 0.04);
    ctx.lineTo(L * 0.955, -L * 0.065); ctx.lineTo(L * 0.005, -L * 0.065); ctx.closePath();
    ctx.fillStyle = band; ctx.fill();
  }
  // superstructure
  const deck = -L * 0.1;
  ctx.fillStyle = o.house || '#fbfbf8';
  ctx.strokeStyle = hull; ctx.lineWidth = Math.max(0.7, L * 0.012);
  ctx.beginPath(); ctx.rect(L * 0.44, deck - L * 0.11, L * 0.3, L * 0.11); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.rect(L * 0.56, deck - L * 0.18, L * 0.17, L * 0.07); ctx.fill(); ctx.stroke();
  ctx.fillStyle = hull;
  ctx.fillRect(L * 0.58, deck - L * 0.162, L * 0.13, L * 0.018);
  // mast
  ctx.beginPath(); ctx.moveTo(L * 0.64, deck - L * 0.18); ctx.lineTo(L * 0.64, deck - L * 0.31);
  ctx.moveTo(L * 0.6, deck - L * 0.27); ctx.lineTo(L * 0.68, deck - L * 0.27); ctx.stroke();
  // A-frame at stern (survey vessels)
  if (o.aframe !== false) {
    ctx.lineWidth = Math.max(0.8, L * 0.016);
    ctx.beginPath(); ctx.moveTo(L * 0.05, deck); ctx.lineTo(L * 0.12, deck - L * 0.17); ctx.lineTo(L * 0.2, deck); ctx.stroke();
  }
  if (o.boxes) {
    ctx.fillStyle = o.boxes;
    for (let i = 0; i < 5; i++) ctx.fillRect(L * (0.06 + i * 0.07), deck - L * 0.06, L * 0.06, L * 0.06);
  }
  ctx.restore();
}

export function cargo(ctx, x, z, dir = 1, a = 0.6) {
  vessel(ctx, x, z, { len: 0.13, hull: `rgba(110,124,130,${a})`, house: `rgba(250,250,246,${a})`, aframe: false, dir, boxes: `rgba(150,160,164,${a})`, wake: true });
}

export function turbine(ctx, x, z, a = 0.42, ang = 0.4, col = '28,42,48') {
  const [sx, sy] = proj(x, z);
  const k = pxPerUnit(z);
  const h = 0.11 * k, r = 0.045 * k;
  ctx.strokeStyle = `rgba(${col},${a})`; ctx.lineWidth = Math.max(0.6, k * 0.0028);
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - h); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const t = ang + i * Math.PI * 2 / 3;
    ctx.beginPath(); ctx.moveTo(sx, sy - h); ctx.lineTo(sx + Math.cos(t) * r, sy - h + Math.sin(t) * r); ctx.stroke();
  }
  ctx.fillStyle = `rgba(${col},${a})`;
  ctx.beginPath(); ctx.arc(sx, sy - h, Math.max(0.8, k * 0.004), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(${col},${a * 0.5})`;
  ctx.fillRect(sx - k * 0.006, sy - 0.5, k * 0.012, 1);
}

function glider(ctx, x, z, t) {
  const [sx, sy] = proj(x, z);
  const k = pxPerUnit(z);
  // trail
  ctx.strokeStyle = 'rgba(28,42,48,0.22)'; ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let i = 0; i <= 14; i++) {
    const zz = z - i * 0.018, xx = x - i * 0.02 + Math.sin(i * 0.8 + t) * 0.008;
    const [px, py] = proj(xx, zz);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.ellipse(sx, sy, Math.max(1.6, k * 0.006), Math.max(1.1, k * 0.0035), 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.lantern; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(sx - k * 0.008, sy); ctx.lineTo(sx + k * 0.008, sy); ctx.stroke();
}

function box(ctx, x0, x1, z0, z1, h) {
  const p = (x, z, y) => proj(x, z, y);
  return {
    front: [p(x0, z0, 0), p(x1, z0, 0), p(x1, z0, h), p(x0, z0, h)],
    top: [p(x0, z0, h), p(x1, z0, h), p(x1, z1, h), p(x0, z1, h)],
    right: [p(x1, z0, 0), p(x1, z1, 0), p(x1, z1, h), p(x1, z0, h)],
  };
}
function poly(ctx, pts) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); }

// Lantern Deep's compute hall: 48 owned bays, drawn on the façade.
// allocation of the 64 units: 40 training · 20 serving · 4 idle (16 of them leased, elsewhere)
export const HALL = { x0: -1.06, x1: -0.66, z0: 0.25, z1: 0.33, h: 0.056 };
export function hallBays() {
  const { x0, x1, z0, h } = HALL;
  const [ax, ay] = proj(x0, z0, 0), [bx] = proj(x1, z0, 0), [, ty] = proj(x0, z0, h);
  return { ax, ay, bx, ty };
}
function drawHarbour(ctx) {
  // a curved rubble mole sheltering the yard, with the harbour light at its head (the company's emblem)
  const mole = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const z = 0.56 + 0.05 * Math.sin(t * Math.PI * 0.9) - 0.1 * t;
    const x = (coastX(0.56) - 0.02) * (1 - t) + (-0.1) * t;
    mole.push([x, z]);
  }
  const W = 0.011;
  const top = mole.map(([x, z]) => proj(x, z + W, 0.006)), bot = mole.map(([x, z]) => proj(x, z - W, 0));
  ctx.beginPath(); top.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); bot.slice().reverse().forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath();
  ctx.fillStyle = '#f2f2ed'; ctx.fill();
  ctx.strokeStyle = 'rgba(28,42,48,0.8)'; ctx.lineWidth = 0.9; ctx.stroke();
  // armour stones along the seaward face
  const rr = rng(4);
  for (let i = 1; i < mole.length; i++) {
    const [x, z] = mole[i];
    for (let k = 0; k < 2; k++) {
      const [px, py] = proj(x + (rr() - 0.5) * 0.02, z + W + 0.004 + rr() * 0.006);
      ctx.fillStyle = `rgba(28,42,48,${0.25 + rr() * 0.3})`;
      ctx.beginPath(); ctx.ellipse(px, py, 1.6 + rr() * 1.6, 1 + rr(), 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // harbour light
  const [lx, ly] = proj(mole[mole.length - 1][0], mole[mole.length - 1][1], 0.006);
  const lg = ctx.createRadialGradient(lx, ly - 27, 0, lx, ly - 27, 46);
  lg.addColorStop(0, 'rgba(226,85,47,0.2)'); lg.addColorStop(1, 'rgba(226,85,47,0)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, ly - 27, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fbfbf8'; ctx.strokeStyle = INK; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(lx - 3.4, ly); ctx.lineTo(lx - 2.1, ly - 24); ctx.lineTo(lx + 2.1, ly - 24); ctx.lineTo(lx + 3.4, ly); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; ctx.fillRect(lx - 2.6, ly - 15, 5.2, 3);
  ctx.fillStyle = C.lantern; ctx.fillRect(lx - 2.6, ly - 30.5, 5.2, 6.5);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(lx - 3.8, ly - 30.5); ctx.lineTo(lx, ly - 35); ctx.lineTo(lx + 3.8, ly - 30.5); ctx.fill();

  // timber pier on piles, where Kittiwake lies
  const pz = 0.29;
  const px0 = coastX(pz) - 0.01, px1 = -0.36;
  const [q0x, q0y] = proj(px0, pz, 0.012), [q1x, q1y] = proj(px1, pz, 0.012);
  ctx.strokeStyle = 'rgba(28,42,48,0.75)'; ctx.lineWidth = 1;
  for (let i = 0; i <= 6; i++) {
    const x = px0 + (px1 - px0) * i / 6;
    const [ax_, ay_] = proj(x, pz, 0.012), [bx_, by_] = proj(x, pz, -0.004);
    ctx.beginPath(); ctx.moveTo(ax_, ay_); ctx.lineTo(bx_, by_); ctx.stroke();
  }
  ctx.fillStyle = '#f5f4ef';
  ctx.beginPath(); ctx.moveTo(q0x, q0y - 2); ctx.lineTo(q1x, q1y - 2); ctx.lineTo(q1x, q1y + 1.5); ctx.lineTo(q0x, q0y + 1.5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke();

  // the coast road, so home is a place
  ctx.strokeStyle = 'rgba(28,42,48,0.22)'; ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let z = 0.14; z < 3.2; z += 0.02) { const [x, y] = proj(coastX(z) - 0.16 - 0.05 * z, z); z === 0.14 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke();

  // compute hall
  const { x0, x1, z0, z1, h } = HALL;
  const b = box(ctx, x0, x1, z0, z1, h);
  const sh = [proj(x0, z0 - 0.012), proj(x1 + 0.03, z0 - 0.012), proj(x1 + 0.03, z1), proj(x0, z1)];
  poly(ctx, sh); ctx.fillStyle = 'rgba(28,42,48,0.05)'; ctx.fill();
  poly(ctx, b.top); ctx.fillStyle = '#eef0ec'; ctx.fill();
  poly(ctx, b.right); ctx.fillStyle = '#e3e6e2'; ctx.fill();
  poly(ctx, b.front); ctx.fillStyle = '#fbfbf8'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
  poly(ctx, b.top); ctx.stroke(); poly(ctx, b.right); ctx.stroke(); poly(ctx, b.front); ctx.stroke();
  // roof: three long skylights
  for (let i = 0; i < 3; i++) {
    const zz = z0 + (z1 - z0) * (0.25 + i * 0.25);
    const [ax_, ay_] = proj(x0 + 0.02, zz, h), [bx_, by_] = proj(x1 - 0.02, zz, h);
    ctx.strokeStyle = 'rgba(28,42,48,0.35)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(ax_, ay_); ctx.lineTo(bx_, by_); ctx.stroke();
  }
  // bays on the façade: 8 x 6 = 48 owned units
  const [fax, fay] = b.front[0], [fbx] = b.front[1], [, fty] = b.front[3];
  const cols = 24, rows = 2;
  const padX = 10, padY = 8;
  const cw = (fbx - fax - padX * 2) / cols, ch = (fay - fty - padY * 2) / rows;
  // ownership: 48 bays; states fill order: training warm, serving sea, idle blank
  const states = [];
  for (let i = 0; i < 30; i++) states.push('t');
  for (let i = 0; i < 14; i++) states.push('s');
  for (let i = 0; i < 4; i++) states.push('i');
  let k = 0;
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const st = states[c * rows + r];
    const x = fax + padX + c * cw + 1.6, y = fty + padY + r * ch + 1.6;
    const w = cw - 3.2, hh = ch - 3.2;
    if (st === 't') { ctx.fillStyle = 'rgba(226,85,47,0.86)'; ctx.fillRect(x, y, w, hh); }
    else if (st === 's') { ctx.fillStyle = 'rgba(48,118,146,0.8)'; ctx.fillRect(x, y, w, hh); }
    else { ctx.strokeStyle = 'rgba(28,42,48,0.55)'; ctx.lineWidth = 0.9; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, hh - 1); }
  }
  // heat from training: two faint lines rising off the roof
  ctx.strokeStyle = 'rgba(226,85,47,0.28)'; ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    const [rx, ry] = proj(x0 + 0.08 + i * 0.1, (z0 + z1) / 2, h + 0.02);
    ctx.beginPath(); ctx.moveTo(rx, ry);
    ctx.bezierCurveTo(rx - 4, ry - 14, rx + 6, ry - 24, rx + 2, ry - 40 - i * 6); ctx.stroke();
  }
  // leased racks: rented, not owned — dashed outline across the yard
  const lb = box(ctx, -0.6, -0.5, 0.2, 0.235, 0.034);
  ctx.setLineDash([3, 2.5]); ctx.strokeStyle = 'rgba(28,42,48,0.8)'; ctx.lineWidth = 1;
  poly(ctx, lb.front); ctx.fillStyle = 'rgba(251,251,248,0.92)'; ctx.fill(); ctx.stroke();
  poly(ctx, lb.top); ctx.stroke(); poly(ctx, lb.right); ctx.stroke();
  ctx.setLineDash([]);
  const [lax, lay] = lb.front[0], [lbx] = lb.front[1], [, lty] = lb.front[3];
  const lc = 4, lr = 4, lw = (lbx - lax - 10) / lc, lh = (lay - lty - 10) / lr;
  let q = 0;
  for (let c = 0; c < lc; c++) for (let r = 0; r < lr; r++) {
    const st = q++ < 10 ? 't' : 's';
    ctx.fillStyle = st === 't' ? 'rgba(226,85,47,0.55)' : 'rgba(48,118,146,0.5)';
    ctx.fillRect(lax + 5 + c * lw + 1, lty + 5 + r * lh + 1, lw - 2, lh - 2);
  }
}

// Kittiwake in dock under a maintenance gantry
function drawKittiwake(ctx) {
  vessel(ctx, -0.3, 0.335, { len: 0.16, band: C.lantern, dir: -1, wake: false });
  const [gx, gy] = proj(-0.37, 0.335), [gx2, gy2] = proj(-0.23, 0.335);
  const k = pxPerUnit(0.335);
  ctx.strokeStyle = 'rgba(28,42,48,0.75)'; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(gx, gy); ctx.lineTo(gx, gy - k * 0.06);
  ctx.lineTo(gx2, gy2 - k * 0.06); ctx.lineTo(gx2, gy2);
  ctx.moveTo(gx + (gx2 - gx) * 0.55, gy - k * 0.06); ctx.lineTo(gx + (gx2 - gx) * 0.55, gy - k * 0.035);
  ctx.stroke();
}

// Petrel's half-finished current-profiling survey of Halde Strait (4 of 8 lines)
export const SURVEY = { xs: [], z0: 1.75, z1: 3.05 };
for (let i = 0; i < 8; i++) SURVEY.xs.push(-1.86 + i * 0.075);
function drawSurvey(ctx) {
  SURVEY.xs.forEach((x, i) => {
    const done = i < 4;
    ctx.beginPath();
    for (let z = SURVEY.z0; z <= SURVEY.z1; z += 0.02) {
      const xx = x + Math.sin(z * 3 + i) * 0.006;
      if (landField(xx, z) > -0.03) continue;
      const [px, py] = proj(xx, z);
      if (z === SURVEY.z0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.setLineDash(done ? [] : [1.5, 4]);
    ctx.strokeStyle = done ? 'rgba(226,85,47,0.75)' : 'rgba(28,42,48,0.35)';
    ctx.lineWidth = done ? 1.25 : 1;
    ctx.stroke();
    // turn-around arcs between finished lines
    if (done && i < 3) {
      const zEnd = i % 2 === 0 ? SURVEY.z1 : SURVEY.z0;
      const [a1, a2] = proj(x, zEnd), [b1, b2] = proj(SURVEY.xs[i + 1], zEnd);
      ctx.beginPath(); ctx.moveTo(a1, a2);
      ctx.quadraticCurveTo((a1 + b1) / 2, a2 + (i % 2 === 0 ? -6 : 6), b1, b2); ctx.stroke();
    }
  });
  ctx.setLineDash([]);
}

function drawLane(ctx) {
  // the Halde shipping alliance's lane: what the Tidewatch contract protects
  for (const off of [-0.05, 0.05]) {
    ctx.beginPath();
    let first = true;
    for (let z = 1.5; z <= 5.2; z += 0.03) {
      const cx = coastX(z), isle = -1.02;
      const x = (z > 1.6 && z < 3.5 ? (cx + isle) / 2 + 0.02 : -1.05 - (1.6 - Math.min(1.6, z)) * 0.5 + (z >= 3.5 ? (z - 3.5) * 0.25 : 0)) + off;
      const [px, py] = proj(x, z);
      if (first) { ctx.moveTo(px, py); first = false; } else ctx.lineTo(px, py);
    }
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = 'rgba(95,110,118,0.38)'; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.setLineDash([]);
}

function drawCable(ctx) {
  ctx.beginPath();
  const pts = [[0.9, 3.6], [2.3, 5.0], [3.9, 6.8], [5.8, 8.6], [8.5, 10.5]];
  pts.forEach(([x, z], i) => { const [px, py] = proj(x, z); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
  ctx.setLineDash([2, 4]); ctx.strokeStyle = 'rgba(28,42,48,0.4)'; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
}

function drawAUV(ctx) {
  // AUV-3 working at the edge of its depth rating in Corran Trench
  const x = 4.1, z = 7.2;
  const [sx, sy] = proj(x, z);
  ctx.strokeStyle = 'rgba(28,42,48,0.6)'; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy + 34); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.ellipse(sx, sy + 38, 6, 2.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.lantern;
  ctx.beginPath(); ctx.moveTo(sx + 6, sy + 38); ctx.lineTo(sx + 9, sy + 35.5); ctx.lineTo(sx + 9, sy + 40.5); ctx.fill();
  // the transect it has run so far
  ctx.strokeStyle = 'rgba(226,85,47,0.55)'; ctx.lineWidth = 1;
  ctx.beginPath();
  [[3.2, 5.0], [3.6, 5.9], [4.1, 7.2]].forEach(([xx, zz], i) => { const [px, py] = proj(xx, zz); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
  ctx.stroke();
}

function drawRivals(ctx) {
  // Abyssal Analytics, two large vessels already working toward Vesper Banks
  vessel(ctx, 1.78, 3.05, { len: 0.24, hull: C.abyssal, dir: -1, house: '#e9e8f1' });
  vessel(ctx, 2.2, 3.7, { len: 0.24, hull: C.abyssal, dir: -1, house: '#e9e8f1' });
  // their intent: dashed course onto the Banks
  ctx.strokeStyle = 'rgba(46,44,99,0.55)'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 5]);
  ctx.beginPath();
  [[1.62, 3.02], [1.42, 2.85], [1.2, 2.62]].forEach(([x, z], i) => { const [px, py] = proj(x, z); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
  ctx.stroke();
  ctx.beginPath();
  [[2.02, 3.65], [1.7, 3.3], [1.4, 3.0]].forEach(([x, z], i) => { const [px, py] = proj(x, z); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
  ctx.stroke(); ctx.setLineDash([]);
  // arrowhead
  const [hx, hy] = proj(1.2, 2.62);
  ctx.fillStyle = C.abyssal; ctx.beginPath(); ctx.moveTo(hx - 7, hy + 2); ctx.lineTo(hx + 2, hy - 3); ctx.lineTo(hx + 1, hy + 5); ctx.fill();
  // Tidewright, small and quick, in Halde
  vessel(ctx, -0.98, 1.72, { len: 0.13, hull: C.tidewright, dir: 1, aframe: false });
  // Meridian Hydrographic, slow surveyor on Shelf North
  vessel(ctx, 0.3, 1.5, { len: 0.17, hull: C.meridian, dir: -1, wake: false });
}

function drawSheen(ctx) {
  // light: a soft sheen on the water under the brightest part of the sky
  const sh = ctx.createRadialGradient(1320, P.H + 10, 10, 1320, P.H + 10, 520);
  sh.addColorStop(0, 'rgba(255,255,255,0.55)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.18)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.save(); ctx.translate(1320, P.H); ctx.scale(1.6, 0.42); ctx.translate(-1320, -P.H);
  ctx.fillStyle = sh; ctx.fillRect(0, P.H, P.W, 700); ctx.restore();
  // sparse glints in that sheen
  const gr = rng(21);
  for (let i = 0; i < 160; i++) {
    const gx = 1320 + (gr() - 0.5) * 1100 * gr(), gy = P.H + 6 + Math.pow(gr(), 1.8) * 170;
    const [wx, wz] = unproj(gx, gy);
    if (landField(wx, wz) > -0.05) continue;
    const len = 3 + 9 * sc(wz) * 3;
    ctx.fillStyle = `rgba(255,255,255,${0.5 + gr() * 0.4})`;
    ctx.fillRect(gx, gy, len, 1);
  }
}

// ---------------------------------------------------------------- public
export function renderBase(ctx) {
  drawSky(ctx);
  drawWater(ctx);
  drawSheen(ctx);
  drawHorizonForms(ctx);
  drawSeabed(ctx);
  drawContours(ctx);
  drawCurrents(ctx);
  drawCoast(ctx);
  // horizon line
  ctx.fillStyle = 'rgba(28,42,48,0.16)'; ctx.fillRect(0, P.H, P.W, 1);
  drawLane(ctx);
  drawCable(ctx);
  // proposed wind farm on Vesper Banks (the client's future, drawn as ghosts)
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const x = VESPER.x - 0.36 + i * 0.18 + (j % 2) * 0.05, z = VESPER.z - 0.32 + j * 0.22;
    turbine(ctx, x, z, 0.34, 0.3 + i * 0.7 + j);
  }
  drawSurvey(ctx);
  // shipping on the lane
  cargo(ctx, -1.05, 4.3, 1, 0.5);
  cargo(ctx, -1.42, 1.62, -1, 0.55);
  // glider swarm on Shelf North (12)
  const r = rng(12);
  for (let i = 0; i < 12; i++) glider(ctx, -0.1 + r() * 0.9, 0.62 + r() * 0.55, r() * 6);
  drawAUV(ctx);
  drawRivals(ctx);
  // Petrel on line 5, two AUVs aboard
  vessel(ctx, SURVEY.xs[4], 2.0, { len: 0.21, band: C.lantern, dir: 1 });
  drawHarbour(ctx);
  drawKittiwake(ctx);
}

export { drawCurrents };
