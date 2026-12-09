// Option previews drawn into the vista: each Vesper Banks option draws a different future.
import { proj, pxPerUnit, landField, VESPER, rng, unproj } from './world.js';
import { vessel, C, HALL, drawCurrents } from './scene.js';

const L = 'rgba(226,85,47,';

function path(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, z], i) => { const [px, py] = proj(x, z); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
}
function smoothWorld(pts, n = 12) {
  // Catmull-Rom through world points
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export const PETREL_ROUTE = smoothWorld([[-1.56, 2.0], [-1.38, 1.6], [-0.95, 1.42], [-0.45, 1.62], [0.05, 1.98], [0.36, 2.2]]);

function bankLines(ctx, style) {
  // survey lines across the Banks (planned)
  for (let i = 0; i < 7; i++) {
    const x = VESPER.x - 0.42 + i * 0.13;
    path(ctx, [[x, VESPER.z - 0.42], [x + 0.02, VESPER.z + 0.42]]);
    ctx.setLineDash(style.dash); ctx.strokeStyle = style.col; ctx.lineWidth = style.w; ctx.stroke();
  }
  ctx.setLineDash([]);
}

function hatchBank(ctx, col, spacing = 7) {
  ctx.save();
  ctx.beginPath();
  for (let a = 0; a <= 64; a++) {
    const t = a / 64 * Math.PI * 2;
    const [px, py] = proj(VESPER.x + Math.cos(t) * 0.6, VESPER.z + Math.sin(t) * 0.55);
    a ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.clip();
  ctx.strokeStyle = col; ctx.lineWidth = 1;
  for (let x = 900; x < 1600; x += spacing) { ctx.beginPath(); ctx.moveTo(x, 640); ctx.lineTo(x + 140, 470); ctx.stroke(); }
  ctx.restore();
}

export function renderGhost(ctx, opt) {
  ctx.clearRect(0, 0, 1920, 1080);
  if (!opt || opt === 'none') return;
  if (opt === 'A') {
    // Petrel's course from Halde round the isle onto the Banks, with turn ticks
    path(ctx, PETREL_ROUTE);
    ctx.strokeStyle = L + '0.9)'; ctx.lineWidth = 2; ctx.setLineDash([]); ctx.stroke();
    const tick = (idx) => {
      const [x, z] = PETREL_ROUTE[idx];
      const [px, py] = proj(x, z);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = L + '1)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      return [px, py];
    };
    tick(Math.floor(PETREL_ROUTE.length * 0.42));
    tick(PETREL_ROUTE.length - 1);
    // arrival: ghost Petrel and the planned lines across the Banks
    bankLines(ctx, { dash: [3, 4], col: L + '0.75)', w: 1.3 });
    vessel(ctx, 0.42, 2.22, { len: 0.21, band: C.lantern, dir: 1, alpha: 0.5 });
    // rival reaction: Abyssal sends a third vessel from the east
    vessel(ctx, 2.6, 4.95, { len: 0.24, hull: C.abyssal, dir: -1, house: '#e9e8f1', alpha: 0.45 });
    ctx.strokeStyle = 'rgba(46,44,99,0.45)'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 5]);
    path(ctx, [[2.42, 4.85], [2.0, 4.2], [1.55, 3.4]]); ctx.stroke(); ctx.setLineDash([]);
    // Halde: the unfinished half of the survey greys out (paused)
    ctx.fillStyle = 'rgba(245,246,243,0.55)';
    const [a1, a2] = proj(-1.6, 1.72), [b1, b2] = proj(-1.3, 3.1);
    // soft veil over the paused lines
    ctx.save();
    ctx.beginPath(); ctx.moveTo(a1, a2); ctx.lineTo(proj(-1.31, 1.72)[0], a2); ctx.lineTo(b1, b2); ctx.lineTo(proj(-1.6, 3.1)[0], b2); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  if (opt === 'B') {
    // compute: 32 more leased racks appear beside the yard (rented, hatched)
    const x0 = -0.64, x1 = -0.52, z0 = 0.355, h = 0.034;
    const p = (x, z, y) => proj(x, z, y);
    const f = [p(x0, z0, 0), p(x1, z0, 0), p(x1, z0, h), p(x0, z0, h)];
    ctx.beginPath(); f.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
    ctx.setLineDash([3, 2.5]); ctx.strokeStyle = L + '0.95)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.setLineDash([]);
    const [ax, ay] = f[0], [bx] = f[1], [, ty] = f[3];
    const cols = 8, rows = 4, cw = (bx - ax - 8) / cols, ch = (ay - ty - 8) / rows;
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const x = ax + 4 + c * cw + 0.5, y = ty + 4 + r * ch + 0.5;
      ctx.strokeStyle = L + '0.8)'; ctx.lineWidth = 0.9;
      ctx.strokeRect(x + 0.5, y + 0.5, cw - 2, ch - 2);
    }
    // the Banks are inferred, not measured: a smooth guessed surface with no samples under it
    hatchBank(ctx, L + '0.34)', 6);
  }
  if (opt === 'C') {
    // Tidewright's samples land on the Banks (their ink, their method)
    const r = rng(9);
    ctx.fillStyle = 'rgba(42,138,108,0.95)';
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.55;
      const x = VESPER.x + Math.cos(a) * d, z = VESPER.z + Math.sin(a) * d * 0.95;
      const [px, py] = proj(x, z);
      ctx.beginPath(); ctx.arc(px, py, 2.1, 0, Math.PI * 2); ctx.fill();
    }
    // the trade: our Halde current field copied into their hands
    drawCurrents(ctx, '42,138,108', (x, z) => x < -0.95 && z > 1.4 && z < 3.6);
    // exchange line between the two places
    const pts = smoothWorld([[-1.3, 2.7], [-0.7, 3.55], [0.2, 3.3], [0.55, 2.85]]);
    path(ctx, pts);
    ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(42,138,108,0.85)'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.setLineDash([]);
  }
}
