// FATHOM · Resolve — the sea-level layer: currents, survey lines, hulls, plumb lines, commissions.
// Drawn in Canvas2D from 3D world positions projected through the same camera as the terrain.
import { GEO, WX, sampleField, currentAt, shelfBreak } from './world.js';

export const COL = {
  ink: '#22323c', ink2: '#5b6b73', lantern: '#e0472b', abyssal: '#6b2f63', tidewright: '#2f5bd3',
  meridian: '#5c6b78', current: 'rgba(28, 72, 88, 0.42)',
};

export function sceneObjects(W, B) {
  const seabed = (x, y) => sampleField(B.Zd, x, y);
  // coast y at a given x (first land texel going north)
  const coastAt = (x) => { for (let y = 0.7; y < 0.98; y += 0.002) if (sampleField(W.Lf, x, y) > 0) return y; return 0.9; };
  const portY = coastAt(0.80);
  const trenchWall = (x, depthWanted) => {
    // walk north from the trench axis until the floor is shallower than depthWanted
    const ty = GEO.trenchY(x);
    for (let y = ty; y < ty + 0.12; y += 0.001) { const d = depthAtZ(seabed(x, y)); if (d < depthWanted) return y; }
    return ty + 0.05;
  };
  const halde = { x0: 0.08, x1: 0.36 };
  return {
    seabed, portY,
    port: [0.80, portY - 0.004],
    petrel: { x: 0.235, y: GEO.straitY(0.235) + 0.005, heading: Math.PI / 2 + 0.05 },
    kittiwake: { x: 0.79, y: portY - 0.012, heading: -0.3 },
    skua: { x: 0.98, y: trenchWall(0.98, 3850), depth: 3850 },
    abyssal: { x: 1.215, y: 0.452, heading: 35 * Math.PI / 180 + Math.PI },
    tidewright: [{ x: 0.40, y: 0.585, heading: 0.25 }, { x: 0.43, y: 0.553, heading: 0.1 }],
    meridian: { x: 0.71, y: 0.33, heading: -1.5 },
    halde,
    transects: Array.from({ length: 8 }, (_, i) => {
      const x = halde.x0 + (halde.x1 - halde.x0) * (i / 7);
      const sy = GEO.straitY(x);
      return [[x, sy - 0.05], [x, sy + 0.055]];
    }),
    cable: [[0.69, shelfBreak(0.69) + 0.06], [0.7, 0.42], [0.72, 0.26], [0.735, 0.14], [0.75, 0.03]],
    gliders: Array.from({ length: 12 }, (_, i) => {
      const a = i * 2.399, r = 0.035 * Math.sqrt(i + 0.6);
      return { x: 1.12 + Math.cos(a) * r * 1.9, y: 0.745 + Math.sin(a) * r * 0.75, heading: 0.4 + 0.3 * Math.sin(i) };
    }),
  };
}
import { ZK } from './world.js';
function depthAtZ(z) { return z < 0 ? Math.pow(-z / ZK, 1 / 0.62) : 0; }
export { depthAtZ };

// ---------- streamlines (Tidewatch's forecast field) ----------
let STREAMS = null;
function buildStreams(W) {
  const seeds = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) seeds.push([0.02 + i * 0.09 + (j % 2) * 0.03, GEO.straitY(0.02 + i * 0.09) - 0.033 + j * 0.022]);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) seeds.push([0.5 + i * 0.11 + (j % 2) * 0.05, shelfBreak(0.5 + i * 0.11) - 0.03 + j * 0.05]);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) seeds.push([0.95 + i * 0.09, 0.42 + j * 0.06]);
  const lines = [];
  for (const s of seeds) {
    let [x, y] = s; const pts = [[x, y]]; const h = 0.0035;
    for (let k = 0; k < 46; k++) {
      const [u1, v1] = currentAt(x, y); const sp1 = Math.hypot(u1, v1); if (sp1 < 0.4) break;
      const mx = x + (u1 / sp1) * h * 0.5, my = y + (v1 / sp1) * h * 0.5;
      const [u2, v2] = currentAt(mx, my); const sp2 = Math.hypot(u2, v2);
      x += (u2 / sp2) * h; y += (v2 / sp2) * h;
      if (x < 0.005 || x > WX - 0.01 || y < 0.01 || y > 0.99 || sampleField(W.Lf, x, y) > -0.004) break;
      pts.push([x, y, sp2]);
    }
    if (pts.length > 12) lines.push(pts);
  }
  return lines;
}

// ---------- drawing ----------
export function drawOverlay(cv, R, W, B, S, opt = {}) {
  const dpr = R.cam.dpr || 1;
  cv.width = Math.round(R.W * dpr); cv.height = Math.round(R.H * dpr);
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, R.W, R.H);
  const P = (x, y, z = 0) => { const p = R.project(x, y, z); return [p[0], p[1]]; };
  const sb = (x, y) => S.seabed(x, y);
  const k = R.H / 1080;                  // line weights scale with the screen
  const anchors = {};

  // currents
  if (!STREAMS) STREAMS = buildStreams(W);
  const tw = opt.tidewatchStale ? 0.45 : 1;
  for (const ln of STREAMS) {
    const n = ln.length;
    for (let i = 1; i < n; i++) {
      const t = i / n; const w = Math.sin(Math.PI * t) ** 0.7;
      const [ax, ay] = P(ln[i - 1][0], ln[i - 1][1], 0), [bx, by] = P(ln[i][0], ln[i][1], 0);
      const shared = opt.tidewright && ln[0][0] < 0.5;     // option C: Halde current data now flows to Tidewright too
      g.strokeStyle = opt.tidewatchStale ? `rgba(20,64,80,${0.28 * w})` : shared ? `rgba(47,91,211,${0.6 * w})` : `rgba(40,104,118,${0.5 * w})`;
      g.lineWidth = (0.35 + 1.2 * w) * k * tw;
      if (opt.tidewatchStale && (i % 6) > 3) continue;
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
    }
    // a tiny head mark shows direction
    const a = ln[n - 3], b = ln[n - 1];
    const [hx, hy] = P(b[0], b[1]), [tx, ty] = P(a[0], a[1]);
    const ang = Math.atan2(hy - ty, hx - tx);
    g.fillStyle = 'rgba(40,104,118,0.45)';
    g.beginPath(); g.moveTo(hx + Math.cos(ang) * 3 * k, hy + Math.sin(ang) * 3 * k);
    g.lineTo(hx + Math.cos(ang + 2.6) * 2.6 * k, hy + Math.sin(ang + 2.6) * 2.6 * k);
    g.lineTo(hx + Math.cos(ang - 2.6) * 2.6 * k, hy + Math.sin(ang - 2.6) * 2.6 * k); g.fill();
  }

  // shipping lane (the Halde Strait advisory contract)
  {
    const lane = (off) => { const pts = []; for (let x = 0.03; x <= 0.5; x += 0.01) pts.push(P(x, GEO.straitY(x) + off, 0)); return pts; };
    g.setLineDash([2 * k, 5 * k]); g.lineWidth = 1 * k; g.strokeStyle = 'rgba(34,50,60,0.55)';
    for (const off of [-0.022, 0.022]) { const pts = lane(off); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); }
    g.setLineDash([]);
    anchors.lane = P(0.075, GEO.straitY(0.075) - 0.022, 0);
  }

  // Petrel's current-profiling transects: 4 run, 4 planned
  S.transects.forEach((t, i) => {
    const done = i < 4 && !opt.petrelAway;
    const paused = i < 4 && opt.petrelAway;
    const a = P(t[0][0], t[0][1], 0), b = P(t[1][0], t[1][1], 0);
    g.lineWidth = (done ? 1.6 : 1.1) * k;
    g.strokeStyle = done ? COL.lantern : paused ? 'rgba(224,71,43,0.45)' : 'rgba(224,71,43,0.6)';
    g.setLineDash(done ? [] : [3 * k, 4 * k]);
    g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke();
  });
  g.setLineDash([]);

  // Corran cable route (open bid): a dashed ink route across the trench
  {
    const pts = S.cable.map(p => P(p[0], p[1], 0));
    g.setLineDash([7 * k, 4 * k]); g.lineWidth = 1.1 * k; g.strokeStyle = 'rgba(34,50,60,0.5)';
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.setLineDash([]);
    anchors.cable = P(0.735, 0.14, 0);
  }

  // Abyssal's survey track over the Banks (public AIS): their lines, their colour
  {
    const ax = [Math.cos(GEO.vesper.ang), Math.sin(GEO.vesper.ang)], bx = [-ax[1], ax[0]];
    const c = [1.17, 0.47]; const lines = opt.abyssalLines || 5;
    g.strokeStyle = 'rgba(107,47,99,0.62)'; g.lineWidth = 1.1 * k; g.setLineDash([1.5 * k, 3.5 * k]);
    g.beginPath();
    for (let i = 0; i < lines; i++) {
      const off = -0.03 + i * 0.012; const dir = i % 2 ? 1 : -1;
      const p0 = [c[0] + bx[0] * off - ax[0] * 0.09 * dir, c[1] + bx[1] * off - ax[1] * 0.09 * dir];
      const p1 = [c[0] + bx[0] * off + ax[0] * 0.09 * dir, c[1] + bx[1] * off + ax[1] * 0.09 * dir];
      const a = P(p0[0], p0[1], 0), b = P(p1[0], p1[1], 0);
      if (i === 0) g.moveTo(...a); else g.lineTo(...a);
      g.lineTo(...b);
    }
    g.stroke(); g.setLineDash([]);
  }

  // commission frame (Vesper Banks wind siting): draped on the seabed
  {
    const f = R.frame; const ax = f.ax, bx = [-ax[1], ax[0]];
    const corner = (su, sv) => [f.c[0] + ax[0] * f.h[0] * su + bx[0] * f.h[1] * sv, f.c[1] + ax[1] * f.h[0] * su + bx[1] * f.h[1] * sv];
    const cs = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1), corner(-1, -1)];
    g.strokeStyle = COL.ink; g.lineWidth = 1.6 * k;
    g.beginPath();
    for (let q = 0; q < 4; q++) {
      for (let s = 0; s <= 24; s++) {
        const t = s / 24; const x = cs[q][0] + (cs[q + 1][0] - cs[q][0]) * t, y = cs[q][1] + (cs[q + 1][1] - cs[q][1]) * t;
        const p = P(x, y, sb(x, y) + 0.0004);
        if (q === 0 && s === 0) g.moveTo(...p); else g.lineTo(...p);
      }
    }
    g.stroke();
    // the frame's top-left corner carries the commission tag
    const tl = cs[3]; anchors.frame = P(tl[0], tl[1], sb(tl[0], tl[1]));
    const tr = cs[2]; anchors.frameR = P(tr[0], tr[1], sb(tr[0], tr[1]));
    const bl = cs[0]; anchors.frameBL = P(bl[0], bl[1], sb(bl[0], bl[1]));
    anchors.frameC = P(f.c[0], f.c[1], sb(f.c[0], f.c[1]));
    // leftmost corner on screen carries the commission tag
    const sc = cs.slice(0, 4).map(c => P(c[0], c[1], sb(c[0], c[1])));
    anchors.frameLeft = sc.reduce((a, b) => (b[0] < a[0] ? b : a));
    anchors.frameTop = sc.reduce((a, b) => (b[1] < a[1] ? b : a));
  }

  // port + pilotage frame
  {
    const [px, py] = S.port;
    const p = P(px, py, 0.0015);
    g.fillStyle = COL.ink; g.beginPath(); g.arc(p[0], p[1], 2.6 * k, 0, Math.PI * 2); g.fill();
    anchors.port = p;
  }

  // ---------- hulls ----------
  const hull = (o, len, beam, color, opts = {}) => {
    const { x, y, heading } = o; const z = opts.z ?? 0;
    const h = [Math.cos(heading), Math.sin(heading)], b = [-h[1], h[0]];
    const p0 = R.project(x, y, z), ph = R.project(x + h[0] * len, y + h[1] * len, z), pb = R.project(x + b[0] * beam, y + b[1] * beam, z);
    const hx = [ph[0] - p0[0], ph[1] - p0[1]], bxv = [pb[0] - p0[0], pb[1] - p0[1]];
    // plumb line to the seabed with a depth tick
    if (opts.plumb) {
      const zb = sb(x, y); const q = P(x, y, zb);
      g.strokeStyle = 'rgba(34,50,60,0.45)'; g.lineWidth = 0.9 * k; g.setLineDash([1.5 * k, 2.5 * k]);
      g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(...q); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.moveTo(q[0] - 3 * k, q[1]); g.lineTo(q[0] + 3 * k, q[1]); g.stroke();
    }
    // soft shadow on the seabed where the water is shallow and clear
    if (opts.shadow) {
      const zb = sb(x, y); const depth = depthAtZ(zb);
      if (depth < 120) {
        const q = R.project(x + 0.004, y - 0.006, zb);
        g.save(); g.setTransform(dpr * hx[0], dpr * hx[1], dpr * bxv[0], dpr * bxv[1], dpr * q[0], dpr * q[1]);
        g.fillStyle = `rgba(30,50,60,${0.16 * (1 - depth / 120)})`; g.beginPath(); g.ellipse(0, 0, 0.55, 0.32, 0, 0, Math.PI * 2); g.fill(); g.restore();
      }
    }
    g.save();
    g.setTransform(dpr * hx[0], dpr * hx[1], dpr * bxv[0], dpr * bxv[1], dpr * p0[0], dpr * p0[1]);
    const unit = 1 / Math.hypot(...hx);
    // wake: two diverging hairlines astern
    if (opts.wake) {
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.2 * k * unit;
      g.beginPath(); g.moveTo(-0.45, -0.25); g.quadraticCurveTo(-1.2, -0.55, -2.2, -1.2); g.moveTo(-0.45, 0.25); g.quadraticCurveTo(-1.2, 0.55, -2.2, 1.2); g.stroke();
    }
    g.fillStyle = color; g.strokeStyle = 'rgba(20,30,36,0.55)'; g.lineWidth = 0.8 * k * unit;
    g.beginPath();
    g.moveTo(-0.5, -0.5); g.lineTo(0.18, -0.5); g.quadraticCurveTo(0.42, -0.42, 0.56, 0); g.quadraticCurveTo(0.42, 0.42, 0.18, 0.5); g.lineTo(-0.5, 0.5); g.closePath();
    g.fill(); g.stroke();
    if (!opts.small) {
      g.fillStyle = '#f7f6f2'; g.beginPath(); g.rect(-0.12, -0.3, 0.32, 0.6); g.fill();
      g.strokeStyle = 'rgba(20,30,36,0.5)'; g.lineWidth = 0.7 * k * unit; g.stroke();
      // stern A-frame
      g.strokeStyle = '#f7f6f2'; g.lineWidth = 1.4 * k * unit;
      g.beginPath(); g.moveTo(-0.46, -0.36); g.lineTo(-0.3, 0); g.lineTo(-0.46, 0.36); g.stroke();
    }
    g.restore();
    return p0;
  };

  // gliders: a loose swarm drifting across Shelf North
  for (const gl of S.gliders) {
    const p = hull({ x: gl.x, y: gl.y, heading: gl.heading }, 0.014, 0.006, COL.lantern, { small: true });
  }
  anchors.gliders = P(1.12, 0.79, 0);

  // rivals
  anchors.meridian = hull(S.meridian, 0.05, 0.02, COL.meridian, { wake: true });
  S.tidewright.forEach((t, i) => { const p = hull(t, 0.03, 0.011, COL.tidewright, { wake: true, small: true, shadow: true }); if (i === 0) anchors.tidewright = p; });
  anchors.abyssal = hull(S.abyssal, 0.058, 0.022, COL.abyssal, { wake: true, shadow: true, plumb: true });

  // option A: Abyssal moves into Halde the moment Petrel leaves
  if (opt.petrelAway) anchors.abyssalHalde = hull({ x: 0.27, y: GEO.straitY(0.27) - 0.012, heading: Math.PI + 0.1 }, 0.058, 0.022, COL.abyssal, { wake: true });
  // the company's own vessels
  const petrelPos = opt.petrelAway ? { x: 1.06, y: 0.535, heading: 35 * Math.PI / 180 } : S.petrel;
  anchors.petrel = hull(petrelPos, 0.058, 0.022, COL.lantern, { wake: true, plumb: true, shadow: true });
  anchors.kittiwake = hull(S.kittiwake, 0.054, 0.021, COL.lantern, { shadow: true });

  // AUV Skua: deep on the trench wall, tethered by acoustics to the surface
  {
    const s = S.skua; const zb = sb(s.x, s.y);
    const top = P(s.x, s.y, 0), bot = P(s.x, s.y, zb + 0.002);
    g.strokeStyle = 'rgba(224,71,43,0.75)'; g.lineWidth = 1 * k; g.setLineDash([1 * k, 3 * k]);
    g.beginPath(); g.moveTo(...top); g.lineTo(...bot); g.stroke(); g.setLineDash([]);
    // rated depth tick (4,000 m) on the tether
    const zr = -ZK * Math.pow(4000, 0.62); const r = P(s.x, s.y, zr);
    g.strokeStyle = COL.lantern; g.lineWidth = 1.2 * k; g.beginPath(); g.moveTo(r[0] - 6 * k, r[1]); g.lineTo(r[0] + 6 * k, r[1]); g.stroke();
    hull({ x: s.x - 0.009, y: s.y, heading: 0 }, 0.018, 0.0045, COL.lantern, { z: zb + 0.002, small: true });
    g.fillStyle = COL.lantern; g.beginPath(); g.arc(top[0], top[1], 2 * k, 0, Math.PI * 2); g.fill();
    anchors.skua = bot; anchors.skuaTop = top;
  }
  anchors.petrelTransects = P(S.transects[7][1][0], S.transects[7][1][1], 0);
  return anchors;
}
