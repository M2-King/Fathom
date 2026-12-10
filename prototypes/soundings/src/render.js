// The section renderer. A static layer (far shore, clouds, water light, far walls, stone,
// sediment) is cached per scene at RS pixels per logical pixel; a live layer (rays,
// caustics, the posterior shimmer, life, hulls, the moon) is drawn every frame.
//
// Proof pass: light is knowledge. Sunlight falls through the water and is used up with
// depth. Where we have sounded, light reaches the floor and the floor is crisp, with
// material and caustics. Where the seabed is only modelled, light dies inside the doubt
// band and the posterior shimmer is the guess, seen in blue dusk. Where we have never
// sounded the deep is dark, and the prior seabed is still drawn as a faint cool line.
import { P, WATER, SEDIMENT } from './palette.js';
import { rgba, clamp, lerp, mix, hash2, mulberry, smooth, hexToRgb } from './util.js';
import { SEC, Yd, Dy } from './section.js';
import { WORLD, beamPoint, elevAt, priorAt } from './world.js';
import { coverage, modelAccuracy } from './adapter.js';
import { drawCloud } from './sky.js';

export const RS = 1.5; // static layer pixels per logical pixel (the home camera is ~1.45x)

export function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// ---------------- shared lookups ----------------
const WATER_RGB = WATER.map(([d, h]) => [d, hexToRgb(h)]);
const LUTN = 1024, LMAX = Math.log(1 + 7000 / 20);
const WLUT = new Float32Array(LUTN * 3);
for (let i = 0; i < LUTN; i++) { const D = 20 * (Math.exp((i / (LUTN - 1)) * LMAX) - 1); let c = WATER_RGB[WATER_RGB.length - 1][1];
  for (let k = 1; k < WATER_RGB.length; k++) if (D <= WATER_RGB[k][0]) { const [d0, c0] = WATER_RGB[k - 1], [d1, c1] = WATER_RGB[k]; const t = (D - d0) / (d1 - d0); c = c0.map((v, q) => v + (c1[q] - v) * t); break; }
  WLUT[i * 3] = c[0]; WLUT[i * 3 + 1] = c[1]; WLUT[i * 3 + 2] = c[2]; }
function waterAt(D, out) { const i = Math.min(LUTN - 1, Math.max(0, Math.round(Math.log(1 + Math.max(0, D) / 20) / LMAX * (LUTN - 1)))) * 3; out[0] = WLUT[i]; out[1] = WLUT[i + 1]; out[2] = WLUT[i + 2]; return out; }
export function waterHex(D) { const c = waterAt(D, [0, 0, 0]); return '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); }

// periodic value noise texture (stone grain, fractures), made once
const NT = 256; const NOISE = new Float32Array(NT * NT);
{ const per = (x, y, p, s) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const h = (a, b) => hash2(((a % p) + p) % p, ((b % p) + p) % p, s); return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v) * 2 - 1; };
  for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) { let a = 0, amp = 0.5, f = 1; for (let o = 0; o < 5; o++) { const p = 8 * f; a += amp * per(i / NT * p, j / NT * p, p, 7 + o * 13); f *= 2; amp *= 0.5; } NOISE[j * NT + i] = a; } }
function nz(x, y) { x = ((x % NT) + NT) % NT; y = ((y % NT) + NT) % NT; const i = x | 0, j = y | 0, u = x - i, v = y - j; const i1 = (i + 1) % NT, j1 = (j + 1) % NT;
  return lerp(lerp(NOISE[j * NT + i], NOISE[j * NT + i1], u), lerp(NOISE[j1 * NT + i], NOISE[j1 * NT + i1], u), v); }

// caustic tiles: a bright network where two nearest cells meet (two seeds, crossfaded live)
function causticTile(seed) {
  const W = 192, H = 96; const c = makeCanvas(W, H); const g = c.getContext('2d'); const img = g.createImageData(W, H); const r = mulberry(seed);
  const pts = []; for (let i = 0; i < 11; i++) pts.push([r() * W, r() * H]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let d1 = 1e9, d2 = 1e9;
    for (const [px, py] of pts) for (let ox = -W; ox <= W; ox += W) for (let oy = -H; oy <= H; oy += H) { const d = Math.hypot(x - px - ox, (y - py - oy) * 1.6); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const e = clamp(1 - (d2 - d1) / 10); const a = Math.pow(e, 1.6) * 200; const o = (y * W + x) * 4; img.data[o] = 236; img.data[o + 1] = 255; img.data[o + 2] = 244; img.data[o + 3] = a; }
  g.putImageData(img, 0, 0);
  const soft = makeCanvas(W, H); const sg = soft.getContext('2d'); // wrap-aware soften: blur a 3x3 tiling, keep the middle
  const big = makeCanvas(W * 3, H * 3); const bg = big.getContext('2d'); for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) bg.drawImage(c, i * W, k * H);
  sg.filter = 'blur(1.5px)'; sg.drawImage(big, -W, -H); sg.filter = 'none'; return soft;
}
let CAUSTIC = null;

// ---------------- knowledge along the cut ----------------
// conf: 1 where the posterior is pinned by our own soundings, 0 where it is the prior.
function knowledge(sc) {
  const { sec } = sc; const N = sec.ss.length; const conf = new Float32Array(N);
  for (let j = 0; j < N; j++) { if (sec.land[j] > 0 || !sec.sd[j]) { conf[j] = 1; continue; } conf[j] = clamp(1 - sec.post[j] / Math.max(0.5, sec.sd[j]) * 1.15); }
  // light does not stop at a column edge: a little lateral spread
  const out = new Float32Array(N); for (let j = 0; j < N; j++) { let a = 0, n = 0; for (let k = -3; k <= 3; k++) { const i = clamp(j + k, 0, N - 1); a += conf[i]; n++; } out[j] = a / n; }
  sc.conf = out;
  const xs0 = sec.xs[0], xs1 = sec.xs[N - 1];
  sc.confAt = (x) => { const f = clamp((x - xs0) / (xs1 - xs0)) * (N - 1); const i = Math.floor(f); return lerp(out[i], out[Math.min(N - 1, i + 1)], f - i); };
  // effective depth: what the light sees. Knowledge lets it reach further down.
  sc.effDepth = (x, D) => D * (1 - 0.74 * Math.pow(sc.confAt(x), 1.25));
}

// ---------------- static layer ----------------
export function drawStatic(g, sc) {
  const { sec } = sc; const WL = SEC.WL; const N = sec.ss.length;
  const yMean = (j) => sec.land[j] > 0 ? WL - sec.land[j] * SEC.landK : Yd(sec.mean[j]);
  const ys = Array.from({ length: N }, (_, j) => yMean(j));
  sc.seabedY = ys; sc.seabedAt = (x) => { const f = clamp((x - sec.xs[0]) / (sec.xs[N - 1] - sec.xs[0])) * (N - 1); const i = Math.floor(f); return lerp(ys[i], ys[Math.min(N - 1, i + 1)], f - i); };
  sc.jAt = (x) => clamp(Math.round((x - sec.xs[0]) / (sec.xs[N - 1] - sec.xs[0]) * (N - 1)), 0, N - 1);
  const yb = ys.map((y, j) => sec.land[j] > 0 ? y : Yd(sec.mean[j] + 0.6 * sec.post[j]));
  sc.stoneY = yb; sc.stoneAt = (x) => { const f = clamp((x - sec.xs[0]) / (sec.xs[N - 1] - sec.xs[0])) * (N - 1); const i = Math.floor(f); return lerp(yb[i], yb[Math.min(N - 1, i + 1)], f - i); };
  knowledge(sc);
  g.save(); g.scale(RS, RS);
  drawFarShore(g, sc);
  for (const sp of sec.spans) { // weather as clouds over each region: crisp where measured, haze where not
    const wc = coverage(sc.state, sp.id, 'weather'); const x0 = sec.X(sp.s0), x1 = sec.X(sp.s1);
    const n = Math.max(1, Math.round((x1 - x0) / 380));
    for (let i = 0; i < n; i++) { const cx = lerp(x0, x1, (i + 0.5) / n) + (hash2(i, sp.s0 | 0) - 0.5) * 80; drawCloud(g, cx, SEC.WL - 120 + hash2(i, 3, sp.s0 | 0) * 50, 90 + hash2(i, 5) * 80, wc, i + (sp.s0 | 0)); }
  }
  g.restore();
  drawWaterField(g, sc, ys);
  g.save(); g.scale(RS, RS);
  drawFarWall(g, sc, 70, 0.5); drawFarWall(g, sc, 30, 0.75);
  g.restore();
  drawStoneField(g, sc, yb);
  g.save(); g.scale(RS, RS);
  drawLandAbove(g, sc);
  drawSediment(g, sc, ys);
  drawSeabedLine(g, sc, ys);
  drawFloorLife(g, sc, ys);
  drawSoundings(g, sc, ys, false);
  g.restore();
}

function drawFarShore(g, sc) {
  // land beyond the cut, low on the horizon: generated from the heightfield, hazed by distance
  const { sec } = sc; const WL = SEC.WL; const b = sec.b;
  for (const [near, far, col, al] of [[60, 140, '#9fb0bd', 0.75], [12, 60, '#8b9c99', 0.85]]) {
    const pts = [];
    for (let x = -260; x <= SEC.W + 260; x += 6) {
      const s = (x - SEC.x0) / sec.kx; let best = 0;
      for (let d = near; d < far; d += 4) { const px = b.ox + b.dx * s - b.dy * d, py = b.oy + b.dy * s + b.dx * d; if (px < 0 || py < 0 || px > WORLD.W || py > WORLD.H) break; const e = elevAt(px, py); if (e > 0) { const h = e * 0.32 * 70 / (70 + d); if (h > best) best = h; } }
      pts.push([x, WL - best]);
    }
    g.save(); g.beginPath(); g.moveTo(-260, WL); pts.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(SEC.W + 260, WL); g.closePath();
    g.fillStyle = rgba(col, al); g.fill(); g.restore();
  }
}

// the water: light used up with depth, carried further where we have sounded
function drawWaterField(g, sc, ys) {
  const { sec } = sc; const WL = SEC.WL; const F = 3; const W = Math.ceil(SEC.W / F) + 2, H = Math.ceil((SEC.H - WL) / F) + 2;
  const c = makeCanvas(W, H); const cg = c.getContext('2d'); const img = cg.createImageData(W, H); const d = img.data; const tmp = [0, 0, 0], tmp2 = [0, 0, 0];
  const N = sec.ss.length; const sm = (arr, r) => { const o = new Float32Array(N); for (let j = 0; j < N; j++) { let a = 0, n = 0; for (let k = -r; k <= r; k++) { const q = Math.min(N - 1, Math.max(0, j + k)); a += arr[q]; n++; } o[j] = a / n; } return o; };
  const meanS = sm(sec.mean, 6), postS = sm(sec.post, 10), confS = sm(sc.conf, 8);
  for (let i = 0; i < W; i++) {
    const x = i * F; const j = sc.jAt(x); const conf = confS[j]; const mean = meanS[j], post = postS[j];
    const yTop = Yd(Math.max(0, mean - 2 * post)), yFloor = Yd(mean);
    for (let q = 0; q < H; q++) {
      const y = WL + q * F; const D = Dy(y); const o = (q * W + i) * 4;
      let De = sc.effDepth(x, D);
      waterAt(De, tmp);
      // inside the doubt band the light dies: the floor of a modelled seabed is in blue dusk
      if (y > yTop && yFloor > yTop) { const t = clamp((y - yTop) / (yFloor - yTop + 1)); const k = (1 - conf) * t * 0.85; waterAt(D * 2.2 + 300, tmp2); for (let z = 0; z < 3; z++) tmp[z] = lerp(tmp[z], tmp2[z], k); }
      // the sun is over home: the near water is a touch brighter
      const sun = 1 + 0.07 * (1 - x / SEC.W) * Math.exp(-D / 60);
      d[o] = tmp[0] * sun; d[o + 1] = tmp[1] * sun; d[o + 2] = tmp[2] * sun; d[o + 3] = 255;
    }
  }
  cg.putImageData(img, 0, 0);
  g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(c, 0, 0, W, H, -F * RS * 0.5, WL * RS - F * RS * 0.5, W * F * RS, H * F * RS);
  // the land at the left edge continues out of frame: the water never shows a seam there
  g.restore();
}

function drawFarWall(g, sc, off, alpha) {
  // the far walls of the basin behind the cut: silhouettes that sit in the water's own colour
  const { sec } = sc; const b = sec.b; const WL = SEC.WL;
  const pts = [];
  for (let x = -20; x <= SEC.W + 20; x += 5) {
    const s = (x - SEC.x0) / sec.kx; const px = b.ox + b.dx * s - b.dy * off, py = b.oy + b.dy * s + b.dx * off;
    const e = (px < 0 || py < 0 || px > WORLD.W || py > WORLD.H) ? -60 : priorAt(clamp(px, 0, WORLD.W), clamp(py, 0, WORLD.H));
    pts.push([x, e > 0 ? WL + 6 : Yd(-e)]);
  }
  g.save(); g.beginPath(); g.moveTo(-20, SEC.H + 200); for (const p of pts) g.lineTo(p[0], p[1]); g.lineTo(SEC.W + 20, SEC.H + 200); g.closePath();
  const hg = g.createLinearGradient(0, WL, 0, SEC.H);
  for (const [D, a] of [[0, 0.0], [40, 0.25], [300, 0.45], [1500, 0.55], [6000, 0.6]]) hg.addColorStop(clamp((Yd(D) - WL) / (SEC.H - WL)), rgba(waterHex(D * 1.9 + 40), alpha * a + 0.1));
  g.fillStyle = hg; g.fill();
  // a faint lit rim, as if the sun caught the far slope
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = rgba('#cfeee6', 0.08 * alpha); g.lineWidth = 2; g.stroke();
  g.restore();
}

// stone: a material, not bands. Grey-green at the lit lip, slate in depth, with grain and fractures.
const STONE_LIT = hexToRgb('#a9b0a1'), STONE_DIM = hexToRgb('#4b5452'), STONE_MID = hexToRgb('#56605b'), STONE_DEEP = hexToRgb('#232a2c'), STONE_FLOOR = hexToRgb('#161b1d');
function drawStoneField(g, sc, yb) {
  const { sec } = sc; const WL = SEC.WL; const F = 2; const x0 = -40, W = Math.ceil((SEC.W + 80) / F), H = Math.ceil(SEC.H / F) + 2;
  const c = makeCanvas(W, H); const cg = c.getContext('2d'); const img = cg.createImageData(W, H); const d = img.data;
  for (let i = 0; i < W; i++) {
    const x = x0 + i * F; const j = sc.jAt(x); const top = sc.stoneAt(x); const land = sec.land[j] > 0;
    // how much light reaches this floor: lit rock at the lip where we know it and it is shallow
    const Dfl = land ? 0 : sec.mean[j]; const lit = land ? 0.85 : Math.exp(-sc.effDepth(x, Dfl) / 260) * (0.35 + 0.65 * sc.conf[j]);
    const lip = [0, 1, 2].map(k => lerp(STONE_DIM[k], STONE_LIT[k], lit));
    for (let q = Math.max(0, Math.floor(top / F)); q < H; q++) {
      const y = q * F; const dd = y - top; if (dd < 0) continue; const o = (q * W + i) * 4;
      // depth below the cut surface: the face darkens into the hill
      let col;
      const a = smooth(0, 70, dd), b = smooth(60, 260, dd), e = smooth(240, 520, dd);
      col = [0, 1, 2].map(k => { let v = lerp(lip[k], STONE_MID[k], a); v = lerp(v, STONE_DEEP[k], b); return lerp(v, STONE_FLOOR[k], e); });
      // grain, bedding that follows the surface, and fractures
      const n1 = nz(x * 0.55, y * 0.55), n2 = nz(x * 0.13 + 91, y * 0.13 + 37);
      const bed = Math.sin(dd * 0.075 + n2 * 4.5) * 0.06 + (Math.sin(y * 0.21 + n1 * 3) > 0.93 ? -0.07 : 0);
      const r1 = Math.abs(nz(x * 0.21 + 17, y * 0.21 + 140)), r2 = Math.abs(nz(x * 0.47 + 203, y * 0.47 + 9));
      const frag = smooth(0.05, 0.35, nz(x * 0.045 + 300, y * 0.045 + 77));
      const crack = Math.max(1 - smooth(0.0, 0.026, r1), 0.5 * (1 - smooth(0.0, 0.02, r2))) * (0.55 + 0.45 * smooth(6, 40, dd)) * frag;
      const hi = (1 - smooth(0.0, 0.03, Math.abs(nz(x * 0.21 + 17.6, y * 0.21 + 140.6)))) * 0.08 * (1 - b); // a lit edge on each fracture
      const m = (1 + 0.13 * n1 + 0.1 * n2 + bed + hi) * (1 - 0.32 * crack);
      d[o] = col[0] * m; d[o + 1] = col[1] * m; d[o + 2] = col[2] * m; d[o + 3] = 255;
    }
    // the land skin above the water: a little grass on the headland
  }
  cg.putImageData(img, 0, 0);
  g.save(); g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, W, H, x0 * RS, 0, W * F * RS, H * F * RS); g.restore();
}

function drawLandAbove(g, sc) {
  const { sec } = sc; const N = sec.ss.length; const WL = SEC.WL;
  g.save(); g.lineJoin = 'round';
  // grass along the headland's lit top, then a hairline edge
  g.beginPath(); let pen = false;
  for (let j = 0; j < N; j++) {
    if (sec.land[j] > 0) { const y = WL - sec.land[j] * SEC.landK; if (!pen) { g.moveTo(sec.xs[Math.max(0, j - 1)] - (j === 0 ? 60 : 0), WL); pen = true; } g.lineTo(sec.xs[j], y); }
    else if (pen) { g.lineTo(sec.xs[j], WL); pen = false; }
  }
  g.strokeStyle = rgba(P.grass, 0.95); g.lineWidth = 6; g.stroke();
  g.strokeStyle = rgba('#c9d6a6', 0.7); g.lineWidth = 1.6; g.stroke();
  // surf where the sea meets the cliff
  g.restore();
}

// seabed composition: measured = crisp material; Bedrock's guess = faint; unknown = nothing (dark floor)
function drawSediment(g, sc, ys) {
  const { sec, state } = sc; const N = sec.ss.length; const th = 9;
  const bedAcc = modelAccuracy(state, 'bedrock');
  const known = new Array(N).fill(null);
  for (const gr of sec.grabs) { const half = 1.9 * sec.kx; for (let j = 0; j < N; j++) if (Math.abs(sec.xs[j] - gr.x) <= half) { if (!known[j] || known[j].pencil) known[j] = gr; } }
  const segW = sec.xs[1] - sec.xs[0];
  for (let j = 0; j < N; j++) {
    if (sec.land[j] > 0 || !sec.reg[j]) continue;
    const conf = sc.conf[j]; const y = sc.stoneY[j] - 2; const x = sec.xs[j];
    const k = known[j]; let cls = sec.sedTrue[j], mode;
    if (k && !k.pencil) mode = k.from === 'tidewright' ? 'tide' : 'measured';
    else if (sec.reg[j] === 'vesper' || sc.lens === 'models') { mode = 'guess'; if (hash2(j, 7, sec.reg[j].length) > bedAcc) { const all = Object.keys(SEDIMENT); cls = all[(all.indexOf(cls) + 1 + (j % 2)) % all.length]; } }
    else mode = 'blank';
    const lit = Math.exp(-sc.effDepth(x, sec.mean[j]) / 300);
    const sed = SEDIMENT[cls] || SEDIMENT.sand;
    if (mode === 'blank') { if (conf > 0.4) { g.fillStyle = rgba(mix(sed.fill, '#2a3336', 1 - lit), 0.5 * conf); g.fillRect(x, y, segW + 0.6, th * 0.6); } continue; }
    const a = mode === 'measured' || mode === 'tide' ? 1 : 0.4;
    g.fillStyle = rgba(mix(sed.fill, '#26302f', (1 - lit) * 0.8), a * (0.4 + 0.6 * conf)); g.fillRect(x, y, segW + 0.6, th);
    patternCell(g, cls, x, y, segW + 0.6, th, rgba(mix(sed.mark, '#161c1d', (1 - lit) * 0.7), (mode === 'guess' ? 0.45 : 0.9)), j);
    if (mode === 'tide') { g.fillStyle = rgba(P.tidewright, 0.85); g.fillRect(x, y + th - 2, segW + 0.6, 2); }
  }
}
function patternCell(g, cls, x, y, w, h, col, j) {
  g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 0.8;
  if (cls === 'sand') { if (j % 3 === 0) { g.beginPath(); g.moveTo(x, y + 2.5); g.quadraticCurveTo(x + w * 1.5, y + 0.5, x + w * 3, y + 2.5); g.stroke(); } g.fillRect(x + hash2(j, 1) * w, y + 4 + hash2(1, j) * (h - 5), 1, 1); }
  else if (cls === 'gravel') { if (j % 2 === 0) { g.beginPath(); g.ellipse(x + w / 2, y + h / 2 + (j % 4 ? 1.5 : -1.5), 1.9, 1.3, 0, 0, Math.PI * 2); g.fill(); } }
  else if (cls === 'mud') { g.fillRect(x, y + 3 + (j % 3) * 2, w, 0.8); }
  else if (cls === 'rock') { if (j % 3 === 0) { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + w * 2, y + 1); g.stroke(); } }
  else if (cls === 'basalt') { if (j % 2 === 0) { g.fillRect(x + w / 2, y, 0.9, h); } }
}

function drawSeabedLine(g, sc, ys) {
  const { sec } = sc; const N = sec.ss.length;
  g.save(); g.lineCap = 'round';
  for (let j = 1; j < N; j++) {
    if (sec.land[j] > 0 && sec.land[j - 1] > 0) continue;
    const conf = sc.conf[j]; const lit = Math.exp(-sc.effDepth(sec.xs[j], sec.mean[j]) / 300);
    // known floor: a crisp lit lip. unknown: the prior's faint cool silhouette
    if (conf > 0.35) { g.strokeStyle = rgba(mix('#2a3436', '#f2f0df', lit), 0.25 + 0.6 * conf * conf); g.lineWidth = 1.4 + conf * 0.6; }
    else { g.strokeStyle = rgba(P.dusk, 0.16 + 0.2 * conf); g.lineWidth = 1.1; }
    g.beginPath(); g.moveTo(sec.xs[j - 1], ys[j - 1]); g.lineTo(sec.xs[j], ys[j]); g.stroke();
  }
  g.restore();
}

// life that belongs to the floor: kelp and weed on the lit shelf, boulders, anemones on
// rock, sea pens in the mud; nothing where it is too dark to see
function drawFloorLife(g, sc, ys) {
  const { sec } = sc; const N = sec.ss.length; const r = mulberry(77);
  g.save();
  for (let j = 2; j < N - 2; j += 1) {
    if (sec.land[j] > 0 || !sec.reg[j]) continue;
    const x = sec.xs[j], y = sc.stoneY[j] - 1; const D = sec.mean[j]; const conf = sc.conf[j];
    const lit = Math.exp(-sc.effDepth(x, D) / 260); const rr = r(); const sed = sec.sedTrue[j];
    if (lit < 0.08 || conf < 0.3) continue;
    // boulders on rock and gravel
    if ((sed === 'rock' || sed === 'gravel' || sed === 'basalt') && rr < 0.22) { const w = 3 + r() * 7; g.fillStyle = rgba(mix('#59615c', '#b7bcae', lit), 0.95); g.beginPath(); g.ellipse(x, y - w * 0.35, w, w * 0.6, 0, Math.PI, 0); g.fill(); g.fillStyle = rgba('#ffffff', 0.12 * lit); g.beginPath(); g.ellipse(x - w * 0.3, y - w * 0.55, w * 0.45, w * 0.18, 0, 0, Math.PI * 2); g.fill(); }
    // anemones on lit rock: small, soft, a few
    if ((sed === 'rock' || sed === 'gravel') && rr > 0.93 && lit > 0.3) { const col = r() < 0.5 ? '#e8a38c' : '#efe2c8'; g.strokeStyle = rgba(col, 0.85); g.lineWidth = 0.9; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(x, y - 2); g.quadraticCurveTo(x + k * 1.2, y - 6, x + k * 1.9, y - 7 - Math.abs(k) * -0.3); g.stroke(); } g.fillStyle = rgba(col, 0.9); g.fillRect(x - 1.5, y - 3, 3, 3); }
    // sea pens in deeper mud
    if (sed === 'mud' && rr > 0.9) { g.strokeStyle = rgba('#d9c9a8', 0.5 * lit + 0.15); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1, y - 9); g.stroke(); for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x + 0.6, y - 3 - k * 1.6); g.lineTo(x + 3, y - 4 - k * 1.6); g.stroke(); } }
  }
  g.restore();
}

// Soundings. Static: a small survey pin where each of ours touched the floor (the light
// does the rest). In the data view the plumb lines are shown in full.
export function drawSoundings(g, sc, ys, live, tl = null) {
  const { sec } = sc; const anim = !!(sc.opts && sc.opts.tlBuild); const dataLens = sc.lens === 'data';
  g.save(); g.lineCap = 'round';
  for (const p of sec.plumbs) {
    const dropping = anim && p.fresh;
    if (!live && (p.pencil || dropping)) continue;
    if (live && !(p.pencil || (dropping && tl))) continue;
    const sy = sc.seabedAt(p.x);
    if (p.pencil) { // what the pencil would sound: a graphite tick on the floor
      g.strokeStyle = rgba('#e9ecef', 0.75); g.lineWidth = 1.1; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(p.x, sy - 16); g.lineTo(p.x, sy - 2); g.stroke(); g.setLineDash([]); continue; }
    if (dropping) { // the lead line goes down from the hull and the lead strikes the floor
      const k = clamp((tl.p - p.delay) / 0.12); if (k <= 0) continue; const y1 = lerp(SEC.WL, sy, k);
      const fade = 1 - smooth(0.25, 0.4, tl.p - p.delay);
      if (fade > 0) { g.strokeStyle = rgba('#f4f1e6', 0.8 * fade); g.lineWidth = 1.2; g.beginPath(); g.moveTo(p.x, SEC.WL + 2); g.lineTo(p.x, y1); g.stroke(); g.fillStyle = rgba('#52585a', fade); g.beginPath(); g.arc(p.x, y1, 2.4, 0, Math.PI * 2); g.fill(); }
      if (k >= 1) { const flash = clamp(1 - (tl.p - p.delay - 0.12) / 0.16); if (flash > 0) { const r = 3 + 16 * (1 - flash); g.fillStyle = rgba('#fff7e6', 0.75 * flash); g.beginPath(); g.arc(p.x, sy, r, 0, Math.PI * 2); g.fill(); } }
      continue; }
    if (dataLens) { const gr = g.createLinearGradient(0, SEC.WL, 0, sy); gr.addColorStop(0, rgba('#ffffff', 0.5)); gr.addColorStop(1, rgba('#ffffff', 0.25)); g.strokeStyle = gr; g.lineWidth = 1; g.beginPath(); g.moveTo(p.x, SEC.WL + 2); g.lineTo(p.x, sy); g.stroke(); }
    const lit = Math.exp(-sc.effDepth(p.x, Dy(sy)) / 300);
    g.fillStyle = rgba(mix('#9fc4e6', '#fffbe9', lit), 0.65 * clamp(1 - Math.abs(p.d) / 3.4) + 0.2); g.beginPath(); g.arc(p.x, sy - 1, 1.25, 0, Math.PI * 2); g.fill();
  }
  if (!live) {
    for (const f of sec.fans) { // Abyssal's multibeam: where their sound met the seabed, a faint graphite swath
      const sy = sc.seabedAt(f.x); const w = (sy - SEC.WL) * 0.18;
      g.strokeStyle = rgba(P.abyssalLight, 0.5); g.lineWidth = 1.4; g.beginPath(); for (let x = f.x - w; x <= f.x + w; x += 3) { const y = sc.seabedAt(x) - 2.5; x === f.x - w ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
    }
  }
  g.restore();
}

// ---------------- live layer ----------------
let WATER_PATH = null, WATER_KEY = null;
export function waterClip(sc) { // the water between the surface and the floor, as a path
  if (WATER_KEY === sc && WATER_PATH) return WATER_PATH;
  const p = new Path2D(); const { sec } = sc; const N = sec.ss.length; p.moveTo(sec.xs[0], SEC.WL); for (let j = 0; j < N; j++) p.lineTo(sec.xs[j], Math.max(SEC.WL, sc.seabedY[j])); p.lineTo(SEC.W + 60, SEC.WL); p.closePath();
  WATER_PATH = p; WATER_KEY = sc; return p;
}
// sun shafts: slanted, slow, used up with depth; brighter over water we know
export function drawRays(g, sc, t, grade = 0, reach = 1e9) {
  const day = 1 - grade; if (day <= 0.05) return; const WL = SEC.WL;
  g.save(); g.clip(waterClip(sc)); g.globalCompositeOperation = 'screen';
  const r = mulberry(19);
  for (let i = 0; i < 11; i++) {
    const base = -80 + i * 190 + r() * 90; const drift = 26 * Math.sin(t * 0.07 + i * 1.9); const x = base + drift; const w = 26 + r() * 60; if (x > reach - 40) continue;
    const conf = sc.confAt(clamp(x + 140, 0, SEC.W)); const len = 260 + 420 * conf + r() * 120; const sl = 0.36;
    const a = (0.07 + 0.16 * conf) * day * (0.75 + 0.25 * Math.sin(t * 0.23 + i * 2.7));
    const gr = g.createLinearGradient(0, WL, 0, WL + len); gr.addColorStop(0, rgba('#e9fff4', a)); gr.addColorStop(0.55, rgba('#d8fff0', a * 0.45)); gr.addColorStop(1, rgba('#d8fff0', 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x, WL); g.lineTo(x + w, WL); g.lineTo(x + w + len * sl, WL + len); g.lineTo(x + len * sl - w * 0.2, WL + len); g.closePath(); g.fill();
  }
  g.restore();
}
// caustics: the light that reaches a known floor dances on it
export function drawCaustics(g, sc, t, grade = 0, reach = 1e9) {
  const day = 1 - grade * 0.9; if (day <= 0.05) return;
  if (!CAUSTIC) CAUSTIC = [causticTile(5), causticTile(23)];
  const { sec } = sc; const N = sec.ss.length; const step = 6;
  g.save(); g.clip(waterClip(sc)); g.globalCompositeOperation = 'screen';
  const ph = (t * 0.25) % 1; const pats = CAUSTIC.map((c, k) => { const p = g.createPattern(c, 'repeat'); const m = new DOMMatrix(); m.translateSelf(t * (k ? -7 : 9), t * (k ? 3 : -2)); m.scaleSelf(0.9, 0.9); p.setTransform(m); return p; });
  for (let j = 0; j < N - step; j += step) {
    if (sec.land[j] > 0 || !sec.reg[j]) continue;
    const x = sec.xs[j], x1 = sec.xs[j + step]; const D = sec.mean[j]; const conf = sc.conf[j]; if (x > reach) break;
    const I = conf * conf * Math.exp(-sc.effDepth(x, D) / 230) * day; if (I < 0.04) continue;
    const y0 = sc.seabedY[j], y1 = sc.seabedY[j + step];
    for (let k = 0; k < 2; k++) {
      g.globalAlpha = I * (k ? Math.sin(ph * Math.PI) : Math.cos(ph * Math.PI * 0.5)) * 0.7;
      g.fillStyle = pats[k]; g.beginPath(); g.moveTo(x, y0 - 14); g.lineTo(x1 + 0.5, y1 - 14); g.lineTo(x1 + 0.5, y1 + 2); g.lineTo(x, y0 + 2); g.closePath(); g.fill();
    }
    // and the floor itself is lit from above
    g.globalAlpha = I * 0.35; const lg = g.createLinearGradient(0, y0 - 60, 0, y0 + 4); lg.addColorStop(0, rgba('#e8fff2', 0)); lg.addColorStop(1, rgba('#e8fff2', 0.55)); g.fillStyle = lg; g.fillRect(x, Math.min(y0, y1) - 60, x1 - x + 0.5, 64);
  }
  g.filter = 'none'; g.restore();
}
// the posterior shimmer: candidate seabeds, two independent draws mixed on a slow cycle.
// Where we know the floor they coincide with it and vanish; where we do not, they are the
// guess, a faint blue light in the dark.
export function drawShimmer(g, sc, t, collapse = null) {
  const { sec } = sc; const N = sec.ss.length; const nd = sec.draws.length / 2;
  g.save(); g.lineJoin = 'round'; g.globalCompositeOperation = 'screen';
  for (let k = 0; k < nd; k += 1) {
    const ph = t * 0.22 + k * 0.7; const ca = Math.cos(ph), sa = Math.sin(ph);
    const A = sec.draws[k], B = sec.draws[k + nd];
    const A0 = collapse ? collapse.from.draws[k] : null, B0 = collapse ? collapse.from.draws[k + nd] : null;
    // draw in runs of similar confidence so the doubt glows and the known floor does not
    let run = []; let runA = 0;
    const flush = () => { if (run.length > 1) { g.beginPath(); run.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = rgba(P.dusk, runA); g.lineWidth = 1; g.stroke(); } run = []; };
    for (let j = 0; j < N; j++) {
      if (sec.land[j] > 0) { flush(); continue; }
      let m = sec.mean[j], dv = ca * A[j] + sa * B[j];
      if (collapse) { const c = collapse.k; const m0 = collapse.from.mean[j], d0 = ca * A0[j] + sa * B0[j]; m = lerp(m0, m, c); dv = lerp(d0, dv, c); }
      const a = Math.round((1 - sc.conf[j]) * 8) / 8 * 0.3; const y = Yd(m + dv);
      if (a !== runA && run.length) { const last = run[run.length - 1]; flush(); run.push(last); }
      runA = a; run.push([sec.xs[j], y]);
    }
    flush();
  }
  g.restore();
}

// currents: drifting motes carried by the flow (measured), dotted where only modelled
export function drawCurrents(g, sc, t) {
  const { sec, state } = sc; const WL = SEC.WL; const strong = sc.lens === 'data';
  g.save(); g.lineCap = 'round';
  for (const sp of sec.spans) {
    const strength = sp.id === 'halde' ? 1 : sp.id === 'vesper' ? 0.55 : sp.id === 'shelf' ? 0.35 : 0.2;
    const cm = coverage(state, sp.id, 'currents');
    const tw = sp.id === 'halde' || sp.id === 'vesper' || sp.id === 'shelf' ? modelAccuracy(state, 'tidewatch', sp.id === 'shelf' ? undefined : sp.id) : 0.6;
    const x0 = sec.X(sp.s0), x1 = sec.X(sp.s1); const n = Math.round((x1 - x0) / (strong ? 9 : 16) * strength);
    const r = mulberry(sp.s0 * 13 | 0);
    for (let i = 0; i < n; i++) {
      const u = r(), v = r(), w = r();
      const measured = u < cm; const modelled = !measured && w < tw;
      if (!measured && !modelled) continue;
      const xx = x0 + ((v * (x1 - x0) + t * (14 + 20 * strength) * (0.6 + w)) % (x1 - x0));
      const sb = sc.seabedAt(xx); const top = WL + 14, bot = Math.min(sb - 10, WL + 300);
      if (bot <= top) continue;
      const y = lerp(top, bot, r()); const len = (strong ? 16 + 30 * strength : 8 + 14 * strength) * (0.5 + r());
      const fade = Math.min(1, (xx - x0) / 40, (x1 - xx) / 40) * (strong ? 1 : 0.55);
      if (measured) { g.strokeStyle = rgba('#e6fff7', 0.55 * fade); g.lineWidth = 1.1; g.setLineDash([]); }
      else { g.strokeStyle = rgba('#e6fff7', 0.35 * fade); g.lineWidth = 0.9; g.setLineDash([2, 3]); }
      g.beginPath(); g.moveTo(xx - len, y + Math.sin(xx * 0.02 + t) * 2); g.quadraticCurveTo(xx - len / 2, y - 2, xx, y); g.stroke();
    }
  }
  g.setLineDash([]); g.restore();
}

// biology: fish. A measured school is crisp, silver and turning; Shoal's estimate where
// nobody has counted is a soft, blurred shoal you cannot quite make out.
export function drawBiology(g, sc, t) {
  const { sec, state } = sc; const WL = SEC.WL;
  g.save();
  for (const sp of sec.spans) {
    const cb = coverage(state, sp.id, 'biology'); const x0 = sec.X(sp.s0), x1 = sec.X(sp.s1);
    const n = Math.round((x1 - x0) / 330) + 1; const r = mulberry(sp.s0 * 31 | 0);
    for (let i = 0; i < n; i++) {
      const cx0 = lerp(x0 + 60, x1 - 60, (i + 0.5) / n); const cy0 = WL + 50 + r() * 90; const rx = 26 + r() * 26, ry = 9 + r() * 7; const seed = r(); const measured = r() < cb + 0.15;
      const cx = cx0 + Math.sin(t * 0.13 + i * 2) * 30, cy = cy0 + Math.sin(t * 0.21 + i) * 6;
      const sb = sc.seabedAt(cx); if (sb < cy + 24) continue;
      const D = Dy(cy); const lit = Math.exp(-sc.effDepth(cx, D) / 200);
      if (!(sp.id === 'shelf' || sp.id === 'vesper' || sp.id === 'halde')) continue;
      const nf = measured ? 34 : 22; const dir = Math.sin(t * 0.13 + i * 2 + Math.PI / 2) >= 0 ? 1 : -1;
      for (let k = 0; k < nf; k++) {
        const a = hash2(k, i, seed * 999 | 0) * Math.PI * 2, rr = Math.sqrt(hash2(i, k, 5)); const sw = t * (1.2 + hash2(k, 3)) + k;
        const px = cx + Math.cos(a + t * 0.25 * dir) * rx * rr + Math.sin(sw) * 1.4, py = cy + Math.sin(a + t * 0.25 * dir) * ry * rr;
        const flash = 0.5 + 0.5 * Math.sin(sw * 1.7 + k);
        const fc = mix('#43606a', '#eef6f4', lit * (0.5 + 0.5 * flash));
        if (!measured) { g.fillStyle = rgba(fc, 0.16); g.beginPath(); g.ellipse(px, py, 4.2, 2.2, 0, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = rgba(fc, measured ? 0.9 : 0.3);
        g.beginPath(); g.ellipse(px, py, 2.6, 0.9, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.moveTo(px - 2.4 * dir, py); g.lineTo(px - 4 * dir, py - 1.2); g.lineTo(px - 4 * dir, py + 1.2); g.closePath(); g.fill();
      }
      g.filter = 'none';
    }
  }
  g.restore();
}

// acoustics: refracted ray paths (shown in the data view only; elsewhere they are noise)
export function drawAcoustics(g, sc, t) {
  if (sc.lens !== 'data') return;
  const { sec, state } = sc; const WL = SEC.WL;
  g.save(); g.lineWidth = 0.9;
  for (const sp of sec.spans) {
    const ca = coverage(state, sp.id, 'acoustics'); const x0 = sec.X(sp.s0), x1 = sec.X(sp.s1);
    const rays = Math.round(ca * 7);
    for (let i = 0; i < rays; i++) {
      const sbMid = sc.seabedAt((x0 + x1) / 2); const axis = lerp(WL + 40, Math.max(WL + 60, sbMid - 30), 0.45 + 0.08 * i);
      const amp = Math.min(axis - WL - 12, 18 + i * 6); const k = (Math.PI * 2) / (150 + i * 40);
      g.beginPath(); let pen = false;
      for (let x = x0 + 8; x <= x1 - 8; x += 4) { const y = axis + amp * Math.sin(k * (x - x0) + i * 1.3); if (y > sc.seabedAt(x) - 4) { pen = false; continue; } pen ? g.lineTo(x, y) : g.moveTo(x, y); pen = true; }
      g.strokeStyle = rgba('#e9f4ff', 0.3 + 0.12 * Math.sin(t * 1.2 + i)); g.stroke();
    }
  }
  g.restore();
}

// marine snow and the odd deep light: life in the dark, sparse
export function drawDeepLife(g, sc, t) {
  const r = mulberry(5150); const WL = SEC.WL;
  g.save();
  for (let i = 0; i < 110; i++) {
    const x0 = r() * SEC.W, y0 = WL + 120 + r() * (SEC.H - WL - 120); const sp = 4 + r() * 8;
    const x = x0 + Math.sin(t * 0.1 + i) * 8, y = WL + 120 + ((y0 - WL - 120 + t * sp) % (SEC.H - WL - 120));
    if (y > sc.seabedAt(x) - 4) continue; const De = sc.effDepth(x, Dy(y)); if (De < 260) continue;
    g.fillStyle = rgba('#cfe6f2', 0.18 + 0.12 * Math.sin(t + i)); g.fillRect(x, y, 1.3, 1.3);
  }
  // a few comb jellies, lit from within, in the deep water
  for (let i = 0; i < 5; i++) {
    const bx = 1150 + r() * 700, by = WL + 380 + r() * 360; const x = bx + Math.sin(t * 0.09 + i * 3) * 30, y = by + Math.sin(t * 0.17 + i) * 18;
    if (y > sc.seabedAt(x) - 20 || sc.effDepth(x, Dy(y)) < 500) continue;
    const pulse = 0.6 + 0.4 * Math.sin(t * 1.3 + i * 2);
    const gl = g.createRadialGradient(x, y, 0, x, y, 16); gl.addColorStop(0, rgba('#bfe9ff', 0.35 * pulse)); gl.addColorStop(1, rgba('#bfe9ff', 0)); g.fillStyle = gl; g.beginPath(); g.arc(x, y, 16, 0, Math.PI * 2); g.fill();
    g.strokeStyle = rgba('#d8f4ff', 0.55 * pulse); g.lineWidth = 0.9; g.beginPath(); g.ellipse(x, y, 4, 6, 0, 0, Math.PI * 2); g.stroke();
    for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(x + k * 2, y + 5); g.quadraticCurveTo(x + k * 3 + Math.sin(t + k) * 2, y + 14, x + k * 2, y + 24); g.stroke(); }
  }
  g.restore();
}
