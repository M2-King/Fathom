// Time lives in the sky: the season's moon arc. Deadlines hang from their moons as
// plumb lines; every projection is a thread that must reach below the client's mark
// before its moon. Progress is descent here too: deeper is better.
import { P } from './palette.js';
import { rgba, clamp, lerp } from './util.js';
import { SEC } from './section.js';

// The arc is a lens on the season: the present stands high, the next eight moons are
// spread wide (that is where decisions land), the past and the far future are compressed.
export const ARC = { apexX: 960, apexY: 46, R: 2847, x0: 64, x1: 1858, xNow: 760, near: 8, nearSp: 106, n: 36, now: 14 };
function arcY(x) { return ARC.apexY + ARC.R - Math.sqrt(ARC.R * ARC.R - (x - ARC.apexX) ** 2); }
export function moonX(m, now = ARC.now) {
  const u = m - now; const nearN = Math.min(ARC.near, ARC.n - now);
  if (u <= 0) return now <= 1 ? ARC.xNow : ARC.xNow + u * (ARC.xNow - ARC.x0) / (now - 1);
  if (u <= nearN) return ARC.xNow + u * ARC.nearSp;
  const xe = ARC.xNow + nearN * ARC.nearSp; const rest = ARC.n - now - nearN;
  return xe + (u - nearN) * (rest > 0 ? (ARC.x1 - xe) / rest : 0);
}
export function moonPos(m, now) { const x = moonX(m, now); const y = arcY(x); const a = Math.atan2(x - ARC.apexX, ARC.R); return { x, y, a }; }
export const RIBBON = { barY: 172, gAcc: 560, gCov: 150, lo: -58, hi: 50 };
export const barY = () => RIBBON.barY;
export function threadY(m, v, bar, g) { return RIBBON.barY + clamp(g * (v - bar), RIBBON.lo, RIBBON.hi); }

export function drawSky(g, opts = {}) {
  const W = SEC.W, WL = SEC.WL; const dusk = opts.dusk || 0;
  const gr = g.createLinearGradient(0, 0, 0, WL);
  gr.addColorStop(0, lerpHex(P.skyZenith, '#a9bcd6', dusk)); gr.addColorStop(0.55, lerpHex(P.skyMid, '#d9d3e2', dusk));
  gr.addColorStop(0.9, lerpHex(P.skyHorizon, '#f3d9c4', dusk)); gr.addColorStop(1, '#f7efe2');
  g.fillStyle = gr; g.fillRect(-200, -200, W + 400, WL + 200);
  // sun haze, upper left (light comes from the home side)
  const sx = opts.sunX ?? 250, sy = opts.sunY ?? 40;
  const sg = g.createRadialGradient(sx, sy, 0, sx, sy, 520); sg.addColorStop(0, rgba(P.sunGlow, 0.85)); sg.addColorStop(0.35, rgba(P.sunGlow, 0.25)); sg.addColorStop(1, rgba(P.sunGlow, 0));
  g.fillStyle = sg; g.fillRect(-200, -200, W + 400, WL + 200);
  // a long low stratus streak near the horizon
  g.save(); g.globalAlpha = 0.5; g.fillStyle = '#fffaf2'; g.filter = 'blur(6px)';
  g.beginPath(); g.ellipse(1300, WL - 52, 520, 7, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(420, WL - 82, 300, 5, 0, 0, Math.PI * 2); g.fill();
  g.filter = 'none'; g.restore();
}
function lerpHex(a, b, t) { if (!t) return a; const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = [16, 8, 0].map(sh => Math.round(lerp((pa >> sh) & 255, (pb >> sh) & 255, t))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); }

// Weather as data: measured skies have crisp, flat-based clouds; unmeasured skies are haze.
export function drawCloud(g, x, y, w, crisp, seed = 0) {
  g.save();
  const puffs = 5 + (seed % 3);
  if (crisp < 0.35) g.filter = `blur(${Math.round(8 - crisp * 12)}px)`;
  g.globalAlpha = 0.55 + 0.4 * crisp;
  g.fillStyle = '#fbfaf7';
  g.beginPath();
  for (let i = 0; i < puffs; i++) { const f = i / (puffs - 1); const px = x - w / 2 + f * w; const r = w * (0.12 + 0.1 * Math.sin(f * Math.PI + seed)); g.moveTo(px + r, y); g.arc(px, y - r * 0.35, r, 0, Math.PI * 2); }
  g.fill();
  // flat base, slightly shaded: the measured look
  g.globalAlpha = 0.25 + 0.5 * crisp; g.fillStyle = P.cloudShade;
  g.beginPath(); g.ellipse(x, y + w * 0.05, w * 0.52, w * 0.045, 0, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 0.9; g.fillStyle = '#fbfaf7'; g.beginPath(); g.ellipse(x, y - w * 0.01, w * 0.5, w * 0.05, 0, Math.PI, 0); g.fill();
  g.filter = 'none'; g.restore();
}

export function drawMoonArc(g, turn, opts = {}) {
  const t = opts.t || 0; const prog = opts.moonAt ?? turn; // fractional during the time-lapse
  // the arc
  g.save();
  g.beginPath(); for (let x = ARC.x0; x <= ARC.x1; x += 8) { const y = arcY(x); x === ARC.x0 ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.strokeStyle = rgba(P.ink2, 0.28); g.lineWidth = 1; g.stroke();
  for (let m = 1; m <= 36; m++) {
    if (Math.abs(m - prog) < 0.5) continue;
    const p = moonPos(m);
    if (m < prog) { g.beginPath(); g.arc(p.x, p.y, 2.4, 0, Math.PI * 2); g.fillStyle = rgba(P.ink2, 0.55); g.fill(); }
    else { g.beginPath(); g.arc(p.x, p.y, 3.2, 0, Math.PI * 2); g.fillStyle = rgba('#ffffff', 0.8); g.fill(); g.strokeStyle = rgba(P.ink2, 0.5); g.lineWidth = 1; g.stroke(); }
  }
  g.restore();
}
// The current moon: a pale day-moon, which is also the control that lets the month pass.
export function drawMoon(g, m, opts = {}) {
  const p = moonPos(m); const R = 19; const hold = opts.hold || 0; const ready = opts.ready; const phase = opts.phase ?? 0.0;
  g.save();
  const gl = g.createRadialGradient(p.x, p.y, R * 0.6, p.x, p.y, R * 3.4); gl.addColorStop(0, rgba('#ffffff', ready ? 0.75 : 0.55)); gl.addColorStop(1, rgba('#ffffff', 0));
  g.fillStyle = gl; g.beginPath(); g.arc(p.x, p.y, R * 3.4, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(p.x, p.y, R, 0, Math.PI * 2); g.fillStyle = '#fbf9f3'; g.fill();
  // maria, very soft
  g.fillStyle = rgba('#c9cbd3', 0.45); for (const [dx, dy, r] of [[-5, -4, 5], [5, 3, 4], [-2, 7, 3.4], [7, -7, 2.4]]) { g.beginPath(); g.arc(p.x + dx, p.y + dy, r, 0, Math.PI * 2); g.fill(); }
  // phase shadow (during the month)
  if (phase > 0.01) {
    g.save(); g.beginPath(); g.arc(p.x, p.y, R, 0, Math.PI * 2); g.clip();
    const off = Math.cos(phase * Math.PI * 2) * R * 2;
    g.fillStyle = rgba('#b9c3d3', 0.55); g.beginPath(); g.arc(p.x + off, p.y, R * 1.02, 0, Math.PI * 2); g.fill(); g.restore();
  }
  g.strokeStyle = rgba(P.ink2, 0.35); g.lineWidth = 1; g.beginPath(); g.arc(p.x, p.y, R, 0, Math.PI * 2); g.stroke();
  // ready ring: orders are inked; hold to let the month pass
  if (ready || hold > 0) {
    g.strokeStyle = rgba(P.ours, ready && !hold ? 0.55 + 0.25 * Math.sin((opts.t || 0) * 3) : 0.35); g.lineWidth = 1.2;
    g.beginPath(); g.arc(p.x, p.y, R + 7, 0, Math.PI * 2); g.stroke();
  }
  if (hold > 0) { g.strokeStyle = P.ours; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(p.x, p.y, R + 7, -Math.PI / 2, -Math.PI / 2 + hold * Math.PI * 2); g.stroke(); }
  g.restore();
  return { x: p.x, y: p.y, r: R + 10 };
}

// ---- the race: plumb lines hang from deadline moons; threads must reach below the mark ----
export function drawPlumb(g, m, opts = {}) {
  const p = moonPos(m); const by = barY(m);
  g.save();
  g.strokeStyle = rgba(P.ink, opts.closed ? 0.25 : 0.5); g.lineWidth = 1; g.setLineDash(opts.closed ? [2, 3] : []);
  g.beginPath(); g.moveTo(p.x, p.y + 4); g.lineTo(p.x, by + 54); g.stroke(); g.setLineDash([]);
  // the bob
  g.beginPath(); g.moveTo(p.x, by + 54); g.quadraticCurveTo(p.x - 4, by + 60, p.x, by + 66); g.quadraticCurveTo(p.x + 4, by + 60, p.x, by + 54);
  g.fillStyle = rgba(P.ink, opts.closed ? 0.3 : 0.6); g.fill();
  // the client's mark: a white level with end ticks
  const w = 30; g.strokeStyle = '#ffffff'; g.lineWidth = 3.2; g.lineCap = 'round';
  g.beginPath(); g.moveTo(p.x - w / 2, by); g.lineTo(p.x + w / 2, by); g.stroke();
  g.strokeStyle = rgba(P.ink, 0.55); g.lineWidth = 1; g.beginPath(); g.moveTo(p.x - w / 2, by - 4); g.lineTo(p.x - w / 2, by + 4); g.moveTo(p.x + w / 2, by - 4); g.lineTo(p.x + w / 2, by + 4); g.stroke();
  g.restore();
}
// the client's mark, carried across the season: every deadline is read against one level
export function drawDatum(g, x0, x1, alpha = 1) {
  const y = RIBBON.barY;
  g.save();
  const gr = g.createLinearGradient(0, y, 0, y + RIBBON.hi + 6); gr.addColorStop(0, rgba('#ffffff', 0.34 * alpha)); gr.addColorStop(1, rgba('#ffffff', 0));
  g.fillStyle = gr; g.fillRect(x0, y, x1 - x0, RIBBON.hi + 6);
  g.strokeStyle = rgba('#ffffff', 0.95 * alpha); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
  g.restore();
}
// a thread through monthly points {t, v}; style: 'ours' | 'oursThin' | 'abyssal' | 'pencil' | 'ghost'
export function drawThread(g, pts, bar, gain, style, opts = {}) {
  if (!pts.length) return null;
  const P2 = pts.map(q => ({ x: moonPos(q.t).x, y: threadY(q.t, q.v, bar, gain) }));
  if (P2.length === 1) P2.unshift({ x: P2[0].x - 1, y: P2[0].y });
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  const path = () => { g.beginPath(); g.moveTo(P2[0].x, P2[0].y); for (let i = 1; i < P2.length; i++) { const a = P2[i - 1], b = P2[i]; const mx = (a.x + b.x) / 2; g.bezierCurveTo(mx, a.y, mx, b.y, b.x, b.y); } };
  const a = opts.alpha ?? 1;
  if (style === 'abyssal') {
    path(); g.strokeStyle = rgba(P.abyssal, 0.85 * a); g.lineWidth = 2; g.stroke();
    // barbs: the incumbent's line is fenced, not smooth
    for (let i = 1; i < P2.length; i++) { const A = P2[i - 1], B = P2[i]; for (let f = 0.25; f < 1; f += 0.5) { const x = lerp(A.x, B.x, f), y = lerp(A.y, B.y, f); g.beginPath(); g.moveTo(x - 3, y - 4); g.lineTo(x + 3, y + 4); g.strokeStyle = rgba(P.abyssal, 0.7 * a); g.lineWidth = 1.2; g.stroke(); } }
  } else if (style === 'ours') { path(); g.strokeStyle = rgba(P.ours, a); g.lineWidth = 2.6; g.stroke(); }
  else if (style === 'oursThin') { path(); g.strokeStyle = rgba(P.oursDeep, 0.85 * a); g.lineWidth = 1.4; g.setLineDash([6, 4]); g.stroke(); }
  else if (style === 'cover') { path(); g.strokeStyle = rgba(P.ours, 0.75 * a); g.lineWidth = 1.3; g.setLineDash([1.5, 4]); g.stroke(); }
  else if (style === 'pencil') { path(); g.strokeStyle = rgba(P.ours, 0.85 * a); g.lineWidth = 1.6; g.setLineDash([5, 4]); g.stroke(); }
  else if (style === 'ghost') { path(); g.strokeStyle = rgba(P.ink2, 0.35 * a); g.lineWidth = 1.2; g.setLineDash([2, 4]); g.stroke(); }
  g.restore();
  return P2[P2.length - 1];
}
// an uncertainty wedge between two threads (fraying)
export function drawBand(g, lo, hi, bar, gain, col, alpha = 0.18) {
  if (!lo.length) return;
  g.save(); g.beginPath();
  lo.forEach((q, i) => { const x = moonPos(q.t).x, y = threadY(q.t, q.v, bar, gain); i ? g.lineTo(x, y) : g.moveTo(x, y); });
  for (let i = hi.length - 1; i >= 0; i--) { const q = hi[i]; g.lineTo(moonPos(q.t).x, threadY(q.t, q.v, bar, gain)); }
  g.closePath(); g.fillStyle = rgba(col, alpha); g.fill(); g.restore();
}
export function drawBob(g, x, y, kind, opts = {}) {
  g.save();
  if (kind === 'ours') { g.beginPath(); g.arc(x, y, 5.2, 0, Math.PI * 2); g.fillStyle = P.ours; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); }
  else if (kind === 'oursHollow') { g.beginPath(); g.arc(x, y, 4.2, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = P.oursDeep; g.lineWidth = 1.8; g.stroke(); }
  else if (kind === 'abyssal') { g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 5.5, y); g.lineTo(x, y + 6); g.lineTo(x - 5.5, y); g.closePath(); g.fillStyle = P.abyssal; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke(); }
  else if (kind === 'meridian') { g.beginPath(); g.rect(x - 4, y - 4, 8, 8); g.fillStyle = P.meridian; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke(); }
  else if (kind === 'tick') { g.strokeStyle = rgba(opts.col || P.ours, opts.alpha ?? 0.7); g.lineWidth = 2; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + 7, y); g.stroke(); }
  if (opts.lost) { g.strokeStyle = P.warn; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 7, y - 7); g.lineTo(x + 7, y + 7); g.moveTo(x + 7, y - 7); g.lineTo(x - 7, y + 7); g.stroke(); }
  if (opts.won) { g.strokeStyle = P.ours; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.stroke(); }
  g.restore();
}
// runway: an orange rope laid along the arc from now to the moon the cash runs dry
export function drawRunway(g, from, to, opts = {}) {
  const a = opts.alpha ?? 1; const dash = opts.dash; const off = opts.off ?? -9;
  g.save(); g.lineCap = 'round';
  const pts = []; for (let m = from; m <= Math.min(36, to) + 1e-6; m += 0.1) { const p = moonPos(m); const nx = Math.sin(p.a), ny = -Math.cos(p.a); pts.push({ x: p.x + nx * off * 0, y: p.y + off }); }
  if (pts.length < 2) { g.restore(); return; }
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y));
  g.strokeStyle = rgba(opts.col || P.ours, 0.9 * a); g.lineWidth = opts.w || 3; if (dash) g.setLineDash(dash); g.stroke(); g.setLineDash([]);
  if (to <= 36 && !opts.noCap) { const e = pts[pts.length - 1]; g.beginPath(); g.moveTo(e.x, e.y - 6); g.lineTo(e.x, e.y + 6); g.lineWidth = 2; g.stroke(); }
  g.restore();
  return pts[pts.length - 1];
}
