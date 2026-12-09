// ---------------------------------------------------------------- utils
export const f1 = n => n.toFixed(1);
export function mono(pts) {
  const n = pts.length;
  if (n < 2) return '';
  const dx = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1].x - pts[i].x || 1e-6; m[i] = (pts[i + 1].y - pts[i].y) / dx[i]; }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = `M${f1(pts[0].x)},${f1(pts[0].y)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i];
    d += `C${f1(pts[i].x + h / 3)},${f1(pts[i].y + t[i] * h / 3)} ${f1(pts[i + 1].x - h / 3)},${f1(pts[i + 1].y - t[i + 1] * h / 3)} ${f1(pts[i + 1].x)},${f1(pts[i + 1].y)}`;
  }
  return d;
}
export const lin = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p.x)},${f1(p.y)}`).join('');
export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function interp(ser, t, k = 'lo') {
  if (t <= ser[0].t) return ser[0][k];
  for (let i = 0; i < ser.length - 1; i++) {
    const a = ser[i], b = ser[i + 1];
    if (t <= b.t) return a[k] + (b[k] - a[k]) * (t - a.t) / (b.t - a.t);
  }
  return ser[ser.length - 1][k];
}
export const isFray = ser => ser.some(p => Math.abs(p.hi - p.lo) > 1e-6);
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// thread: single line, or frayed into fibres where lo != hi
export function thread(L, ser, yf, { smooth = true, fibres = 6, seed = 7 } = {}) {
  const mk = smooth ? mono : lin;
  if (!isFray(ser)) return [mk(ser.map(p => ({ x: L.x(p.t), y: yf(p.lo) })))];
  const r = rng(seed), out = [];
  for (let k = 0; k < fibres; k++) {
    const f = k / (fibres - 1);
    const ph = r() * 6.28;
    out.push(mk(ser.map((p, i) => {
      const spread = p.hi - p.lo;
      const v = p.lo + spread * f;
      const wob = spread ? Math.sin(i * 1.7 + ph) * 0.9 * L.u : 0;
      return { x: L.x(p.t), y: yf(v) + wob };
    })));
  }
  return out;
}

// ---------------------------------------------------------------- glyphs
export function hull(x, y, s, fill, band, { ghost = false, auv = 0, wake = true } = {}) {
  // research vessel, side profile, bow to the right, riding its own line
  const g = [];
  g.push(`<g transform="translate(${f1(x)},${f1(y)}) scale(${s})">`);
  if (wake && !ghost) g.push(`<path d="M-22,0.6 C-34,0.8 -46,2.2 -62,3.2 M-22,0.6 C-32,-0.4 -42,-1.4 -54,-1.8" fill="none" stroke="#ffffff" stroke-opacity="0.75" stroke-width="1.1"/>`);
  const st = ghost ? `fill="none" stroke="${fill}" stroke-width="1.1" stroke-dasharray="2 1.6"` : `fill="${fill}"`;
  g.push(`<path d="M-21,0 L15,0 Q20,-1 24,-8 L-20,-6.2 Q-22.2,-3 -21,0 Z" ${st}/>`);
  g.push(`<path d="M1,-6.6 L13,-7.4 L13.4,-13.2 L3.2,-13.2 Z" ${st}/>`);
  if (!ghost) g.push(`<rect x="3.6" y="-12" width="8.6" height="2.2" fill="${band}"/>`);
  g.push(`<path d="M7.6,-13.2 L7.6,-20.5 M5.2,-18 L10,-18" stroke="${fill}" stroke-width="1.15" fill="none"/>`);
  g.push(`<path d="M-19,-6.2 L-15.4,-14 L-11.8,-6.4" stroke="${fill}" stroke-width="1.3" fill="none" stroke-linejoin="round"/>`);
  if (!ghost) g.push(`<rect x="-7" y="-9.6" width="6" height="3.2" rx="0.6" fill="${fill}"/>`);
  for (let i = 0; i < auv; i++) g.push(`<rect x="${-8 + i * 7}" y="-12.6" width="5.6" height="2.4" rx="1.2" fill="${band}"/>`);
  g.push('</g>');
  return g.join('');
}
export function rivalHull(x, y, s, col, ghost = false) {
  return `<g transform="translate(${f1(x)},${f1(y)}) scale(${s})" opacity="${ghost ? 0.4 : 0.95}"><path d="M-19,0.6 C-30,0.8 -40,2 -52,2.8" fill="none" stroke="#fff" stroke-opacity="0.6" stroke-width="1"/><path d="M-17,0 L12,0 Q16,-1 19,-6.5 L-16,-5 Q-18,-2.4 -17,0 Z" fill="${col}"/><path d="M-2,-5.4 L9,-6 L9,-11 L0,-11 Z" fill="${col}"/><path d="M4,-11 L4,-16" stroke="${col}" stroke-width="1.1"/></g>`;
}
export function auv(x, y, s, col) {
  return `<g transform="translate(${f1(x)},${f1(y)}) scale(${s})"><rect x="-6" y="-1.8" width="12" height="3.6" rx="1.8" fill="${col}"/><path d="M-6,-1.6 L-8.4,-3.6 L-8.4,3.6 L-6,1.6Z" fill="${col}"/></g>`;
}
export function glider(x, y, s, col, a = 0) {
  return `<path transform="translate(${f1(x)},${f1(y)}) rotate(${a}) scale(${s})" d="M-3.4,-2.2 L3.6,0 L-3.4,2.2 L-2,0 Z" fill="${col}"/>`;
}
// a vessel's path through the strata: level runs, and smooth S-curves for transits
export function trackPath(pts) {
  let d = `M${f1(pts[0].x)},${f1(pts[0].y)}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (Math.abs(a.y - b.y) < 0.5) d += `L${f1(b.x)},${f1(b.y)}`;
    else { const mx = (a.x + b.x) / 2; d += `C${f1(mx)},${f1(a.y)} ${f1(mx)},${f1(b.y)} ${f1(b.x)},${f1(b.y)}`; }
  }
  return d;
}
