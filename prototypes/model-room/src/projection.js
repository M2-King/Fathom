// FATHOM · The Model Room — what the projectors throw onto the relief.
// R: cobalt lines (new survey lines, routes)   G: green (Tidewright's cores and data)
// B: the finer tool path over roughed ground   A: the client's footprint (white)
import { GW, GH, TABLE_W, TABLE_D, currentAt, sampleField, GEO, vesperWorld, REGION_IDS, clamp } from './terrain.js';
import { TURBINE_SITES } from './pieces.js';

const N = GW * GH;
const mapToPx = (x, y) => [x / 1.6 * GW, y * GH];

function layerCanvas() { const c = document.createElement('canvas'); c.width = GW; c.height = GH; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, GW, GH); return { c, g }; }
function readR(L) { return L.g.getImageData(0, 0, GW, GH).data; }

export function routePath(from, to, bend = 0.06) {
  const [x0, y0] = from, [x1, y1] = to; const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
  const cx = mx - dy / l * bend, cy = my + dx / l * bend;
  const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push([(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1]); }
  return pts;
}

// layers: { newSeabed: Float32Array|null (0..1 mask), cores: Float32Array|null, hatch: Float32Array|null, footprint: bool, routes: [[pts, dashed]] }
export function buildProjection(T, layers) {
  const out = new Uint8Array(N * 4);
  const R = layerCanvas();
  if (layers.routes) {
    for (const [pts, dashed, width] of layers.routes) {
      R.g.strokeStyle = '#fff'; R.g.lineWidth = width || 3.2; R.g.lineCap = 'round'; R.g.setLineDash(dashed ? [9, 7] : []);
      R.g.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = mapToPx(x, y); i ? R.g.lineTo(px, py) : R.g.moveTo(px, py); }); R.g.stroke();
      // arrowhead
      const [ax, ay] = mapToPx(...pts[pts.length - 1]), [bx, by] = mapToPx(...pts[pts.length - 4]);
      const a = Math.atan2(ay - by, ax - bx); R.g.setLineDash([]); R.g.fillStyle = '#fff';
      R.g.beginPath(); R.g.moveTo(ax + Math.cos(a) * 6, ay + Math.sin(a) * 6); R.g.lineTo(ax + Math.cos(a + 2.5) * 12, ay + Math.sin(a + 2.5) * 12); R.g.lineTo(ax + Math.cos(a - 2.5) * 12, ay + Math.sin(a - 2.5) * 12); R.g.fill();
    }
  }
  const A = layerCanvas();
  if (layers.footprint) {
    // the client's site: a rounded outline round the turbine positions, and a mark at each one
    const c = GEO.vesper.c, ang = GEO.vesper.ang;
    A.g.save(); const [cx, cy] = mapToPx(c[0], c[1]); A.g.translate(cx, cy); A.g.rotate(ang);
    const sx = GW / 1.6, sy = GH;
    A.g.strokeStyle = '#fff'; A.g.lineWidth = 2.2; A.g.setLineDash([14, 6]);
    const w = 0.29 * sx * 0.92, h = 0.11 * sy * 0.9;
    A.g.beginPath(); A.g.roundRect(-w / 2, -h / 2, w, h, 10); A.g.stroke();
    A.g.restore();
    A.g.fillStyle = '#fff';
    for (const [u, v] of TURBINE_SITES) { const [x, y] = vesperWorld(u, v); const [px, py] = mapToPx(x, y); A.g.beginPath(); A.g.arc(px, py, 3.6, 0, Math.PI * 2); A.g.fill(); }
  }
  const rd = readR(R), ad = readR(A);
  for (let k = 0; k < N; k++) {
    let r = rd[k * 4] / 255;
    if (layers.newSeabed) r = Math.max(r, layers.newSeabed[k]);
    out[k * 4] = Math.round(clamp(r) * 255);
    out[k * 4 + 1] = layers.cores ? Math.round(clamp(layers.cores[k]) * 255) : 0;
    out[k * 4 + 2] = layers.hatch ? Math.round(clamp(layers.hatch[k]) * 255) : 0;
    out[k * 4 + 3] = ad[k * 4];
  }
  return out;
}

// Tidewatch's currents, traced as streamlines: R intensity, G phase along the line, B Halde mask
export function buildFlow(T, s) {
  const out = new Uint8Array(N * 4);
  const cur = {}; for (const r of s.regions) cur[REGION_IDS[r.id]] = r.coverage.currents;
  const inten = new Float32Array(N), phase = new Float32Array(N);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lines = 420;
  for (let l = 0; l < lines; l++) {
    let x = 0.02 + rnd() * 1.56, y = 0.35 + rnd() * 0.5;
    const i0 = Math.floor(x / 1.6 * GW), j0 = Math.floor(y * GH);
    const reg = T.REG[j0 * GW + i0];
    if (!reg || reg === 6 || reg === 5) continue;
    if (rnd() > (cur[reg] || 0) * 1.1) continue;
    let ph = rnd() * 10;
    for (let step = 0; step < 90; step++) {
      const [u, v] = currentAt(x, y); const sp = Math.hypot(u, v); if (sp < 0.15) break;
      const dx = u / sp * 0.0035, dy = v / sp * 0.0035;
      x += dx; y += dy; ph += 0.0035 * 14;
      if (x < 0 || x > 1.6 || y < 0 || y > 1) break;
      const i = Math.floor(x / 1.6 * GW), j = Math.floor(y * GH); const k = j * GW + i;
      if (T.Lf[k] > -0.002) break;
      const rr = T.REG[k]; if (!rr || rr === 6) break;
      const w = Math.min(1, sp / 1.2) * Math.min(1, step / 6) * Math.min(1, (90 - step) / 10);
      for (const [oi, oj, f] of [[0, 0, 1], [1, 0, 0.75], [0, 1, 0.75], [-1, 0, 0.75], [0, -1, 0.75], [1, 1, 0.35], [-1, -1, 0.35], [1, -1, 0.35], [-1, 1, 0.35]]) {
        const kk = (j + oj) * GW + (i + oi); if (kk < 0 || kk >= N) continue;
        if (w * f > inten[kk]) { inten[kk] = w * f; phase[kk] = ph; }
      }
    }
  }
  for (let k = 0; k < N; k++) {
    out[k * 4] = Math.round(clamp(inten[k]) * 255);
    out[k * 4 + 1] = Math.round(((phase[k] % 1) + 1) % 1 * 255);
    out[k * 4 + 2] = T.REG[k] === 1 ? 255 : 0;
    out[k * 4 + 3] = 255;
  }
  return out;
}

// engraved region names on the relief (a mask; the shader cuts them into the plaster)
export function drawNames(canvas, names) {
  const g = canvas.getContext('2d'); const W = canvas.width, H = canvas.height;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff'; g.textBaseline = 'middle';
  for (const n of names) {
    const px = n.x / 1.6 * W, py = (1 - n.y) * H;
    g.save(); g.translate(px, py); g.rotate(n.rot || 0);
    g.font = `${n.weight || 600} ${n.size}px 'Mona Sans'`; g.textAlign = n.align || 'center';
    if ('letterSpacing' in g) g.letterSpacing = `${n.track || 0}px`;
    g.fillText(n.text, 0, 0);
    g.restore();
  }
}
