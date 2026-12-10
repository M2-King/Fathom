// The section renderer. A static layer (sky, water, far walls, ground, sediment,
// soundings, hall) is cached per scene; a live layer (shimmer, currents, hulls,
// plumes, the moon) is drawn every frame.
import { P, SEDIMENT } from './palette.js';
import { rgba, clamp, lerp, mix, hash2, mulberry, smooth } from './util.js';
import { SEC, Yd } from './section.js';
import { HOME, WORLD, beamPoint, elevAt, priorAt, project, landness, REGION } from './world.js';
import { drawVessel, drawAUV, drawGlider, drawTurbine, drawLantern, drawBay } from './art.js';
import { drawSky, drawCloud, drawMoonArc, drawMoon, moonPos, drawPlumb, drawThread, drawBand, drawBob, drawRunway, barY, threadY, RIBBON } from './sky.js';
import { coverage, modelAccuracy } from './adapter.js';

const DEPTH_STOPS = [[0, P.surface], [25, P.shallow], [180, P.mid], [900, P.deep], [3200, P.abyss], [6500, P.haze]];
const STRATA = [[0, P.cap], [24, '#dfd8c9'], [70, P.stone1], [150, '#b9af9f'], [250, P.stone2], [360, P.stone3], [470, P.anchor], [600, P.anchorDeep]];

export function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// ---------------- static layer ----------------
export function drawStatic(g, sc) {
  const { sec } = sc; const WL = SEC.WL; const N = sec.ss.length;
  const yMean = (j) => sec.land[j] > 0 ? WL - sec.land[j] * SEC.landK : Yd(sec.mean[j]);
  const ys = Array.from({ length: N }, (_, j) => yMean(j));
  sc.seabedY = ys; sc.seabedAt = (x) => { const f = clamp((x - sec.xs[0]) / (sec.xs[N - 1] - sec.xs[0])) * (N - 1); const i = Math.floor(f); return lerp(ys[i], ys[Math.min(N - 1, i + 1)], f - i); };
  sc.jAt = (x) => clamp(Math.round((x - sec.xs[0]) / (sec.xs[N - 1] - sec.xs[0]) * (N - 1)), 0, N - 1);

  drawSky(g, { dusk: sc.dusk || 0 });
  drawFarShore(g, sc);
  // weather as clouds over each region
  for (const sp of sec.spans) {
    const wc = coverage(sc.state, sp.id, 'weather'); const x0 = sec.X(sp.s0), x1 = sec.X(sp.s1);
    const n = Math.max(1, Math.round((x1 - x0) / 340));
    for (let i = 0; i < n; i++) { const cx = lerp(x0, x1, (i + 0.5) / n) + (hash2(i, sp.s0 | 0) - 0.5) * 60; drawCloud(g, cx, SEC.WL - 92 + hash2(i, 3, sp.s0 | 0) * 26, 70 + hash2(i, 5) * 60, wc, i + (sp.s0 | 0)); }
  }
  // water column: depth is distance
  const wg = g.createLinearGradient(0, WL, 0, SEC.H + 160);
  for (const [d, c] of DEPTH_STOPS) wg.addColorStop(clamp((Yd(d) - WL) / (SEC.H + 160 - WL)), c);
  g.fillStyle = wg; g.fillRect(-200, WL, SEC.W + 400, SEC.H + 400);
  // light from above
  drawShafts(g, sc);
  // the far walls of the basin behind the cut, from the same heightfield
  drawFarWall(g, sc, 70, 0.55); drawFarWall(g, sc, 30, 0.7);
  // ground: doubt band, then solid stone, then strata to a rich anchor
  drawGround(g, sc, ys);
  drawLandAbove(g, sc);
  drawSediment(g, sc, ys);
  drawSeabedLine(g, sc, ys);
  drawSoundings(g, sc, ys, false);
}

function drawFarShore(g, sc) {
  // land beyond the cut (behind it, laterally), low on the horizon: generated, not drawn by hand
  const { sec } = sc; const WL = SEC.WL; const b = sec.b;
  const pts = [];
  for (let x = -20; x <= SEC.W + 20; x += 6) {
    const s = (x - SEC.x0) / sec.kx; let best = 0, dist = 0;
    for (let d = 12; d < 140; d += 6) { const px = b.ox + b.dx * s - b.dy * d, py = b.oy + b.dy * s + b.dx * d; if (px < 0 || py < 0 || px > WORLD.W || py > WORLD.H) break; const e = elevAt(px, py); if (e > 0) { const h = e * 0.25 * 60 / (60 + d); if (h > best) { best = h; dist = d; } } }
    pts.push([x, WL - best]);
  }
  g.save(); g.beginPath(); g.moveTo(-20, WL); pts.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(SEC.W + 20, WL); g.closePath();
  g.fillStyle = rgba('#b9c4cf', 0.55); g.fill(); g.restore();
}

function drawShafts(g, sc) {
  g.save(); g.globalCompositeOperation = 'screen';
  const r = mulberry(11);
  for (let i = 0; i < 9; i++) {
    const x = 80 + i * 215 + r() * 80, w = 40 + r() * 70, len = 360 + r() * 260, sl = 0.42;
    const gr = g.createLinearGradient(0, SEC.WL, 0, SEC.WL + len); gr.addColorStop(0, rgba('#ffffff', 0.22)); gr.addColorStop(1, rgba('#ffffff', 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x, SEC.WL); g.lineTo(x + w, SEC.WL); g.lineTo(x + w + len * sl, SEC.WL + len); g.lineTo(x + len * sl - w * 0.3, SEC.WL + len); g.closePath(); g.fill();
  }
  g.restore();
}

function drawFarWall(g, sc, off, alpha) {
  const { sec } = sc; const b = sec.b; const WL = SEC.WL;
  g.save(); g.beginPath(); g.moveTo(-20, SEC.H + 200);
  for (let x = -20; x <= SEC.W + 20; x += 5) {
    const s = (x - SEC.x0) / sec.kx; const px = b.ox + b.dx * s - b.dy * off, py = b.oy + b.dy * s + b.dx * off;
    const e = (px < 0 || py < 0 || px > WORLD.W || py > WORLD.H) ? -60 : priorAt(clamp(px, 0, WORLD.W), clamp(py, 0, WORLD.H));
    g.lineTo(x, e > 0 ? WL + 6 : Yd(-e));
  }
  g.lineTo(SEC.W + 20, SEC.H + 200); g.closePath();
  const hg = g.createLinearGradient(0, WL, 0, SEC.H);
  hg.addColorStop(0, rgba('#d9efe9', alpha * 0.55)); hg.addColorStop(0.45, rgba('#c3cfe6', alpha * 0.6)); hg.addColorStop(1, rgba('#d8d2ee', alpha * 0.75));
  g.fillStyle = hg; g.fill(); g.restore();
}

function groundPath(g, sc, ys, offset = 0, flatten = 0) {
  const { sec } = sc; const N = sec.ss.length;
  g.beginPath(); g.moveTo(sec.xs[0] - 40, SEC.H + 300);
  let avg = 0; if (flatten) { for (const y of ys) avg += y; avg /= N; }
  for (let j = 0; j < N; j++) g.lineTo(sec.xs[j], lerp(ys[j], smoothY(ys, j, 18 + flatten * 60), flatten) + offset);
  g.lineTo(sec.xs[N - 1] + 60, SEC.H + 300); g.closePath();
}
function smoothY(ys, j, r) { r = Math.round(r); let a = 0, n = 0; for (let k = -r; k <= r; k += 2) { const i = clamp(j + k, 0, ys.length - 1); a += ys[i]; n++; } return a / n; }

function drawGround(g, sc, ys) {
  const { sec } = sc; const N = sec.ss.length; const WL = SEC.WL;
  // doubt band: where the seabed could be (two envelopes around the posterior mean)
  const env = (k) => { g.beginPath(); for (let j = 0; j < N; j++) { const y = sec.land[j] > 0 ? ys[j] : Yd(sec.mean[j] - k * sec.post[j]); j ? g.lineTo(sec.xs[j], y) : g.moveTo(sec.xs[j], y); } for (let j = N - 1; j >= 0; j--) { const y = sec.land[j] > 0 ? ys[j] : Yd(sec.mean[j] + k * sec.post[j]); g.lineTo(sec.xs[j], y); } g.closePath(); };
  env(2.0); g.fillStyle = rgba(P.cap, 0.16); g.fill();
  env(1.0); g.fillStyle = rgba(P.cap, 0.30); g.fill();
  // solid stone from just below the best estimate: one cut face, pale at the rim and
  // deepening to the basalt anchor; broad tonal steps, no hairline strata
  const yb = ys.map((y, j) => sec.land[j] > 0 ? y : Yd(sec.mean[j] + 0.6 * sec.post[j]));
  sc.stoneY = yb;
  const bands = [0, 8, 22, 48, 90, 150, 230, 330, 450];
  for (let i = 0; i < bands.length; i++) {
    const off = bands[i]; const fl = clamp(off / 420);
    groundPath(g, sc, yb, off, fl * 0.9);
    g.fillStyle = rampHex(STRATA, off + 4); g.fill();
  }
  // the face's grain: a few long soft bedding planes, low contrast (geology, not a diagram)
  g.save(); g.lineWidth = 6; g.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const off = 60 + i * 70; const fl = clamp(off / 420);
    g.beginPath(); for (let j = 0; j < N; j += 3) { const y = lerp(yb[j], smoothY(yb, j, 18 + fl * 54), fl * 0.9) + off + 6 * Math.sin(j * 0.031 + i * 1.7); j ? g.lineTo(sec.xs[j], y) : g.moveTo(sec.xs[j], y); }
    g.strokeStyle = rgba('#ffffff', off > 300 ? 0.025 : 0.05); g.stroke();
  }
  g.restore();
}
function rampHex(stops, x) { if (x <= stops[0][0]) return stops[0][1]; for (let i = 1; i < stops.length; i++) if (x <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (x - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return stops[stops.length - 1][1]; }

function drawLandAbove(g, sc) {
  const { sec } = sc; const N = sec.ss.length; const WL = SEC.WL;
  // the land the cut passes through: strata continue under it; here only its lit skin
  g.save(); g.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    g.beginPath(); let pen = false;
    for (let j = 0; j < N; j++) {
      if (sec.land[j] > 0) { const y = WL - sec.land[j] * SEC.landK; if (!pen) { g.moveTo(sec.xs[Math.max(0, j - 1)], WL); pen = true; } g.lineTo(sec.xs[j], y); }
      else if (pen) { g.lineTo(sec.xs[j], WL); pen = false; }
    }
    if (pass === 0) { g.strokeStyle = rgba('#9fae84', 0.9); g.lineWidth = 5; g.stroke(); }
    else { g.strokeStyle = rgba(P.ink, 0.6); g.lineWidth = 1.2; g.stroke(); }
  }
  g.restore();
}

// seabed composition band: measured = crisp pattern; Bedrock's guess = faint (sometimes wrong); unknown = plain
function drawSediment(g, sc, ys) {
  const { sec, state } = sc; const N = sec.ss.length; const th = 12;
  const bedAcc = modelAccuracy(state, 'bedrock');
  const known = new Array(N).fill(null);
  for (const gr of sec.grabs) {
    const half = 1.9 * sec.kx;
    for (let j = 0; j < N; j++) if (Math.abs(sec.xs[j] - gr.x) <= half) { if (!known[j] || known[j].pencil) known[j] = gr; }
  }
  const segW = sec.xs[1] - sec.xs[0];
  for (let j = 0; j < N; j++) {
    if (sec.land[j] > 0 || !sec.reg[j]) continue;
    const conf = clamp(1 - sec.post[j] / 60);
    if (conf < 0.15) continue;
    const y = Yd(sec.mean[j] + 0.6 * sec.post[j]); const x = sec.xs[j];
    const k = known[j];
    let cls = sec.sedTrue[j], mode;
    if (k && !k.pencil) mode = k.from === 'tidewright' ? 'tide' : 'measured';
    else if (k && k.pencil) mode = 'pencil';
    else if (sec.reg[j] === 'vesper' || sc.lens === 'models') { // Bedrock guesses where it is trained
      mode = 'guess';
      if (hash2(j, 7, sec.reg[j].length) > bedAcc) { const all = Object.keys(SEDIMENT); cls = all[(all.indexOf(cls) + 1 + (j % 2)) % all.length]; }
    } else mode = 'blank';
    const sed = SEDIMENT[cls] || SEDIMENT.sand;
    if (mode === 'blank') { g.fillStyle = rgba('#efebe1', 0.5 * conf); g.fillRect(x, y, segW + 0.6, th); continue; }
    const a = mode === 'measured' || mode === 'tide' ? 1 : mode === 'guess' ? 0.38 : 0.78;
    g.fillStyle = rgba(sed.fill, a * conf); g.fillRect(x, y, segW + 0.6, th);
    patternCell(g, cls, x, y, segW + 0.6, th, rgba(sed.mark, (mode === 'guess' ? 0.45 : 0.95) * conf), j);
    if (mode === 'tide') { g.fillStyle = rgba(P.tidewright, 0.9); g.fillRect(x, y + th - 2, segW + 0.6, 2); }
    if (mode === 'pencil') { g.fillStyle = rgba(P.ink2, 0.9); if (j % 2 === 0) { g.fillRect(x, y - 2, segW + 0.6, 2); g.fillRect(x, y + th, segW + 0.6, 1.6); } if (k.from === 'tidewright' && j % 2) { g.fillStyle = rgba(P.tidewright, 0.9); g.fillRect(x, y + th - 2, segW + 0.6, 2); } }
  }
}
function patternCell(g, cls, x, y, w, h, col, j) {
  g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 0.8;
  if (cls === 'sand') { for (let i = 0; i < 3; i++) { const px = x + hash2(j, i) * w, py = y + 2 + hash2(i, j) * (h - 4); g.fillRect(px, py, 1.1, 1.1); } }
  else if (cls === 'gravel') { if (j % 2 === 0) { g.beginPath(); g.arc(x + w / 2, y + h / 2 + (j % 4 ? 2 : -2), 1.8, 0, Math.PI * 2); g.stroke(); } }
  else if (cls === 'mud') { g.beginPath(); g.moveTo(x, y + 4 + (j % 3) * 2.5); g.lineTo(x + w, y + 4 + (j % 3) * 2.5); g.stroke(); }
  else if (cls === 'rock') { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + w, y); g.stroke(); }
  else if (cls === 'basalt') { g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke(); }
}

function drawSeabedLine(g, sc, ys) {
  const { sec } = sc; const N = sec.ss.length;
  g.save(); g.lineWidth = 1.5; g.lineCap = 'round';
  for (let j = 1; j < N; j++) {
    if (sec.land[j] > 0 && sec.land[j - 1] > 0) continue;
    const conf = clamp(1 - sec.post[j] / 45);
    g.strokeStyle = rgba(P.ink, 0.12 + 0.78 * conf * conf);
    g.beginPath(); g.moveTo(sec.xs[j - 1], ys[j - 1]); g.lineTo(sec.xs[j], ys[j]); g.stroke();
  }
  g.restore();
}

// Soundings: ours are plumb lines with a bright foot; Abyssal's are multibeam fans; Meridian's are old lead-line crosses.
export function drawSoundings(g, sc, ys, live, tl = null) {
  const { sec } = sc; const anim = !!(sc.opts && sc.opts.tlBuild);
  g.save(); g.lineCap = 'round';
  for (const p of sec.plumbs) {
    const dropping = anim && p.fresh;
    if (!live && (p.pencil || dropping)) continue;
    if (live && !(p.pencil || (dropping && tl))) continue;
    const sy = sc.seabedAt(p.x);
    let y1 = sy, a = 0.8, k = 1;
    if (dropping) { k = clamp((tl.p - p.delay) / 0.12); if (k <= 0) continue; y1 = lerp(SEC.WL, sy, k); a = 0.95; }
    if (p.pencil) { g.setLineDash([3, 4]); g.strokeStyle = rgba(P.ours, 0.65); g.lineWidth = 1; }
    else { g.setLineDash([]); const gr = g.createLinearGradient(0, SEC.WL, 0, y1 + 1); const aa = a * (0.6 + 0.4 * clamp(1 - Math.abs(p.d) / 3.4)); gr.addColorStop(0, rgba('#ffffff', aa)); gr.addColorStop(1, rgba('#ffffff', aa * (y1 - SEC.WL > 300 ? 0.45 : 0.8))); g.strokeStyle = gr; g.lineWidth = dropping ? 1.4 : 1; }
    g.beginPath(); g.moveTo(p.x, SEC.WL + 2); g.lineTo(p.x, y1); g.stroke();
    if (!p.pencil && k >= 1) { g.fillStyle = rgba('#ffffff', 0.95); g.beginPath(); g.arc(p.x, sy, 1.7, 0, Math.PI * 2); g.fill(); }
    if (dropping && k >= 1) { const flash = clamp(1 - (tl.p - p.delay - 0.12) / 0.16); if (flash > 0) { const r = 3 + 12 * (1 - flash); g.fillStyle = rgba('#fff7e6', 0.85 * flash); g.beginPath(); g.arc(p.x, sy, r, 0, Math.PI * 2); g.fill(); } }
  }
  g.setLineDash([]);
  if (!live) {
    for (const f of sec.fans) { // Abyssal: multibeam fans
      const sy = sc.seabedAt(f.x); const w = (sy - SEC.WL) * 0.22;
      // a fan is a soft wedge of their sound and a hard swath where it met the seabed
      const fg = g.createLinearGradient(0, SEC.WL, 0, sy); fg.addColorStop(0, rgba(P.abyssal, 0)); fg.addColorStop(1, rgba(P.abyssal, 0.035));
      g.fillStyle = fg; g.beginPath(); g.moveTo(f.x, SEC.WL + 2); g.lineTo(f.x - w, sy); g.lineTo(f.x + w, sy); g.closePath(); g.fill();
      g.strokeStyle = rgba(P.abyssal, 0.55); g.lineWidth = 1.6; g.beginPath(); for (let x = f.x - w; x <= f.x + w; x += 3) { const y = sc.seabedAt(x) - 2; x === f.x - w ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
    }
    for (const l of sec.leads) { // Meridian: old lead-line crosses
      const sy = sc.seabedAt(l.x); g.strokeStyle = rgba(P.meridian, 0.7); g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(l.x - 3, sy - 6); g.lineTo(l.x + 3, sy - 6); g.moveTo(l.x, sy - 9); g.lineTo(l.x, sy - 3); g.stroke();
    }
  }
  g.restore();
}

// ---------------- live layer ----------------
export function drawShimmer(g, sc, t, collapse = null) {
  const { sec } = sc; const N = sec.ss.length; const nd = sec.draws.length / 2;
  g.save(); g.lineWidth = 0.9; g.lineJoin = 'round';
  for (let k = 0; k < nd; k++) {
    const ph = t * 0.22 + k * 0.7; const ca = Math.cos(ph), sa = Math.sin(ph);
    const A = sec.draws[k], B = sec.draws[k + nd];
    const A0 = collapse ? collapse.from.draws[k] : null, B0 = collapse ? collapse.from.draws[k + nd] : null;
    g.beginPath(); let pen = false;
    for (let j = 0; j < N; j += 1) {
      if (sec.land[j] > 0) { pen = false; continue; }
      let m = sec.mean[j], dv = ca * A[j] + sa * B[j];
      if (collapse) { const c = collapse.k; const m0 = collapse.from.mean[j], d0 = ca * A0[j] + sa * B0[j]; m = lerp(m0, m, c); dv = lerp(d0, dv, c); }
      const y = Yd(m + dv);
      if (!pen) { g.moveTo(sec.xs[j], y); pen = true; } else g.lineTo(sec.xs[j], y);
    }
    g.strokeStyle = rgba(P.ink2, 0.2); g.stroke();
  }
  g.restore();
}

export function drawCurrents(g, sc, t) {
  const { sec, state } = sc; const WL = SEC.WL;
  g.save(); g.lineCap = 'round';
  for (const sp of sec.spans) {
    const strength = sp.id === 'halde' ? 1 : sp.id === 'vesper' ? 0.55 : sp.id === 'shelf' ? 0.35 : 0.2;
    const cm = coverage(state, sp.id, 'currents');
    const tw = sp.id === 'halde' || sp.id === 'vesper' || sp.id === 'shelf' ? modelAccuracy(state, 'tidewatch', sp.id === 'shelf' ? undefined : sp.id) : 0.6;
    const x0 = sec.X(sp.s0), x1 = sec.X(sp.s1); const n = Math.round((x1 - x0) / 9 * strength);
    const r = mulberry(sp.s0 * 13 | 0);
    for (let i = 0; i < n; i++) {
      const u = r(), v = r(), w = r();
      const measured = u < cm; const modelled = !measured && w < tw;
      if (!measured && !modelled) continue;
      const xx = x0 + ((v * (x1 - x0) + t * (14 + 20 * strength) * (0.6 + w)) % (x1 - x0));
      const sb = sc.seabedAt(xx); const top = WL + 14, bot = Math.min(sb - 10, WL + 320);
      if (bot <= top) continue;
      const y = lerp(top, bot, r()); const len = 16 + 30 * strength * (0.5 + r());
      const fade = Math.min(1, (xx - x0) / 40, (x1 - xx) / 40);
      if (measured) { g.strokeStyle = rgba('#ffffff', 0.62 * fade); g.lineWidth = 1.3; g.setLineDash([]); }
      else { g.strokeStyle = rgba('#ffffff', 0.4 * fade); g.lineWidth = 1; g.setLineDash([2, 3]); }
      g.beginPath(); g.moveTo(xx - len, y + Math.sin(xx * 0.02 + t) * 2); g.quadraticCurveTo(xx - len / 2, y - 2, xx, y); g.stroke();
    }
  }
  g.setLineDash([]); g.restore();
}

// biology: measured biomass as fine stipple clouds; Shoal's estimate as a dotted envelope where unmeasured
export function drawBiology(g, sc, t) {
  const { sec, state } = sc; const WL = SEC.WL;
  g.save();
  for (const sp of sec.spans) {
    const cb = coverage(state, sp.id, 'biology'); const x0 = sec.X(sp.s0), x1 = sec.X(sp.s1);
    const n = Math.round((x1 - x0) / 210) + 1; const r = mulberry(sp.s0 * 31 | 0);
    for (let i = 0; i < n; i++) {
      const cx = lerp(x0 + 40, x1 - 40, (i + 0.5) / n) + Math.sin(t * 0.2 + i) * 6; const cy = WL + 56 + r() * 70;
      const sb = sc.seabedAt(cx); if (sb < cy + 20) continue;
      const rx = 30 + r() * 26, ry = 9 + r() * 6;
      if (r() < cb + 0.15) { // measured cluster
        g.fillStyle = rgba('#3d5a66', 0.42);
        for (let k = 0; k < 46; k++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); const px = cx + Math.cos(a) * rx * d + Math.sin(t * 0.6 + k) * 0.8, py = cy + Math.sin(a) * ry * d; g.fillRect(px, py, 1.4, 1.4); }
      } else if (sp.id === 'shelf' || sp.id === 'vesper' || sp.id === 'halde') { // Shoal guesses
        g.setLineDash([1.5, 3.5]); g.strokeStyle = rgba('#3d5a66', 0.35); g.lineWidth = 1; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      }
    }
  }
  g.restore();
}

// acoustics: refracted ray paths through the column, one family per measured patch
export function drawAcoustics(g, sc, t) {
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
      const fade = 0.32 + 0.12 * Math.sin(t * 1.2 + i);
      g.strokeStyle = rgba('#e9f4ff', fade); g.stroke();
    }
  }
  g.restore();
}
