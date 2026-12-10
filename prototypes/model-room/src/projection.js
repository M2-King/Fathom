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

// Tidewatch's currents, traced as fine streamlines on a canvas (anti-aliased): R intensity, G phase, B Halde
export const FLOW_W = 2048, FLOW_H = 1280;
export function buildFlowCanvas(T, s, canvas) {
  const g = canvas.getContext('2d'); const W = canvas.width, H = canvas.height;
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const cur = {}; for (const r of s.regions) cur[REGION_IDS[r.id]] = r.coverage.currents;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.lineCap = 'round'; g.lineWidth = 1.6;
  for (let l = 0; l < 300; l++) {
    let x = 0.02 + rnd() * 1.56, y = 0.35 + rnd() * 0.5;
    const i0 = Math.floor(x / 1.6 * GW), j0 = Math.floor(y * GH);
    const reg = T.REG[j0 * GW + i0];
    if (!reg || reg === 6 || reg === 5) continue;
    if (rnd() > (cur[reg] || 0) * 1.05) continue;
    let ph = rnd();
    const pts = [];
    for (let step = 0; step < 110; step++) {
      const [u, v] = currentAt(x, y); const sp = Math.hypot(u, v); if (sp < 0.15) break;
      x += u / sp * 0.0032; y += v / sp * 0.0032; ph += 0.045;
      if (x < 0 || x > 1.6 || y < 0 || y > 1) break;
      const k = Math.floor(y * GH) * GW + Math.floor(x / 1.6 * GW);
      if (T.Lf[k] > -0.002) break;
      const rr = T.REG[k]; if (!rr || rr === 6) break;
      pts.push([x, y, Math.min(1, sp / 1.2), ph, rr === 1 ? 1 : 0]);
    }
    if (pts.length < 12) continue;
    for (let q = 1; q < pts.length; q++) {
      const [x0, y0] = pts[q - 1], [x1, y1, w, p, hm] = pts[q];
      const taper = Math.min(1, q / 10) * Math.min(1, (pts.length - q) / 10);
      g.strokeStyle = `rgb(${Math.round(255 * w * taper)},${Math.round(((p % 1) + 1) % 1 * 255)},${hm * 255})`;
      g.beginPath(); g.moveTo(x0 / 1.6 * W, (1 - y0) * H); g.lineTo(x1 / 1.6 * W, (1 - y1) * H); g.stroke();
    }
  }
}

// region names etched into the resin (a mask; R = dark-filled letters, G = pale-filled letters)
export function drawNames(canvas, names) {
  const g = canvas.getContext('2d'); const W = canvas.width, H = canvas.height;
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighter'; g.textBaseline = 'middle';
  for (const n of names) {
    const px = n.x / 1.6 * W, py = (1 - n.y) * H;
    g.save(); g.translate(px, py); g.rotate(n.rot || 0);
    if ('fontStretch' in g) g.fontStretch = n.stretch || 'expanded';
    g.font = `${n.weight || 600} ${n.size}px 'Mona Sans'`; g.textAlign = n.align || 'center';
    if ('letterSpacing' in g) g.letterSpacing = `${n.track || 0}px`;
    if (n.ink !== 'light') { g.save(); g.shadowColor = '#0000ff'; g.shadowBlur = n.size * 0.35; g.fillStyle = '#0000ff'; g.fillText(n.text, 0, 0); g.fillText(n.text, 0, 0); g.restore(); }
    g.fillStyle = n.ink === 'light' ? '#00ff00' : '#ff0000';
    g.fillText(n.text, 0, 0);
    g.restore();
  }
  g.globalCompositeOperation = 'source-over';
}
