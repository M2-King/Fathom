// Chart renderer: a light bathymetric chart drawn per pixel. Prototype art, authored in code.
// Coverage (how well Lantern Deep has surveyed the water) sharpens the contours; unknown water stays soft.

function hash(x, y) { let h = x * 374761393 + y * 668265263; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 5; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }
const g = (x, y, cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));

// depth in arbitrary units: < 0 is land
function depth(x, y) {
  const n = fbm(x / 260, y / 260) - 0.5, n2 = fbm(x / 90 + 7, y / 90 + 3) - 0.5;
  let d = 1.2 + x / 900 + y / 1100;                       // deepens to the south-east
  d -= 3.8 * g(x, y, -60, 560, 440, 1400);                // mainland (west)
  d -= 2.6 * g(x, y, 560, -40, 700, 300);                 // northern coast
  d -= 3.6 * g(x, y, 700, 610, 190, 130);                 // Halde island
  d -= 1.15 * g(x, y, 1130, 440, 210, 120);               // Vesper Banks shallows
  d += 2.2 * g(x, y, 1120, 860, 420, 70) * (0.7 + 0.6 * fbm(x / 120, 9)); // Corran Trench
  d += 0.8 * g(x, y, 1560, 300, 120, 400);                // Ember Ridge flank
  return d + n * 1.5 + n2 * 0.35;
}
const known = (x, y) => Math.min(1, 1.25 * Math.max(g(x, y, 330, 330, 420, 330), g(x, y, 520, 640, 260, 200), 0.85 * g(x, y, 1120, 440, 230, 150)));

const mix = (a, b, t) => a + (b - a) * t;
const WATER = [[232, 244, 241], [214, 235, 234], [190, 222, 226], [164, 205, 214], [141, 186, 201], [106, 152, 180]];
const LAND = [245, 236, 219];

export function drawChart(canvas) {
  const dpr = window.devicePixelRatio || 1, W = canvas.clientWidth, H = canvas.clientHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext('2d'), img = ctx.createImageData(canvas.width, canvas.height), px = img.data;
  const step = 1 / dpr, cw = canvas.width;
  let prevRow = new Float32Array(cw + 1), row = new Float32Array(cw + 1);
  for (let i = 0; i <= cw; i++) prevRow[i] = depth(i * step, -step);
  for (let j = 0; j < canvas.height; j++) {
    const y = j * step;
    for (let i = 0; i <= cw; i++) row[i] = depth(i * step, y);
    for (let i = 0; i < cw; i++) {
      const x = i * step, d = row[i], o = (j * cw + i) * 4;
      const gx = row[i + 1] - d, gy = d - prevRow[i], grad = Math.hypot(gx, gy) + 1e-6;
      let r, gg, b;
      if (d < 0) {
        const shade = Math.max(-1, Math.min(1, (gx - gy) / (grad * 3 + 0.004))) * 0.5;
        const t = Math.min(1, -d * 0.6);
        r = LAND[0] - 6 * t + shade * 6; gg = LAND[1] - 5 * t + shade * 6; b = LAND[2] - 10 * t + shade * 4;
        const shore = Math.max(0, 1 - Math.abs(d) / (grad * 1.4));   // fine coastline ink
        r = mix(r, 120, shore * 0.55); gg = mix(gg, 140, shore * 0.55); b = mix(b, 140, shore * 0.55);
      } else {
        const k = known(x, y), f = Math.min(WATER.length - 1.001, d * 1.15), lo = Math.floor(f), t = f - lo;
        const c0 = WATER[lo], c1 = WATER[lo + 1];
        r = mix(c0[0], c1[0], t); gg = mix(c0[1], c1[1], t); b = mix(c0[2], c1[2], t);
        // unknown water: slightly paler and warmer, never masked
        r = mix(r, 236, (1 - k) * 0.22); gg = mix(gg, 240, (1 - k) * 0.22); b = mix(b, 238, (1 - k) * 0.22);
        // contours every 0.25 units, anti-aliased by gradient; crisp where surveyed
        const cf = d / 0.25, dist = Math.abs(cf - Math.round(cf)) / (grad / 0.25);
        const major = Math.round(cf) % 4 === 0;
        const lw = (major ? 0.9 : 0.55) * (0.5 + 0.5 * k) / step;
        const a = Math.max(0, 1 - dist / lw) * (major ? 0.34 : 0.2) * (0.3 + 0.7 * k);
        r = mix(r, 60, a); gg = mix(gg, 110, a); b = mix(b, 125, a);
        const shore = Math.max(0, 1 - d / (grad * 2.2)) * 0.5;      // surf rim
        r = mix(r, 250, shore); gg = mix(gg, 252, shore); b = mix(b, 250, shore);
      }
      const grain = (hash(i, j) - 0.5) * 3;
      px[o] = r + grain; px[o + 1] = gg + grain; px[o + 2] = b + grain; px[o + 3] = 255;
    }
    [prevRow, row] = [row, prevRow];
  }
  ctx.putImageData(img, 0, 0);
}
