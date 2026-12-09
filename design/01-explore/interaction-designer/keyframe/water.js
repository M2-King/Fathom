// The basin, drawn as strata of water ordered by depth. Charted water is clear
// and contoured; uncharted water is hatched. The line between them moves with time.
import { STRATA, knowSeries } from './data.js';
import { rng, interp } from './util.js';

const AIR = [243, 244, 239];

export function drawWater(cv, L, st) {
  const dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(L.W * dpr); cv.height = Math.round(L.H * dpr);
  const c = cv.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const { W, H, u } = L;

  // air
  const ag = c.createLinearGradient(0, 0, 0, L.water);
  ag.addColorStop(0, '#f4f4ef');
  ag.addColorStop(0.75, '#f2f3ee');
  ag.addColorStop(1, '#e8f0ec');
  c.fillStyle = ag; c.fillRect(0, 0, W, L.water + 2);

  // stratum boundaries: organic, never far from the lane edge
  const R = rng(11);
  const keys = STRATA.map(s => s.key);
  const waves = keys.map(() => ({ a: (1.2 + R() * 1.8) * u, f: 0.004 + R() * 0.006, p: R() * 6, a2: (0.6 + R() * 1.0) * u, f2: 0.017 + R() * 0.01, p2: R() * 6 }));
  const edge = (i, x) => {
    if (i === 0) return L.water;
    const s = L.strata[keys[i]], w = waves[i];
    return s.top + Math.sin(x * w.f + w.p) * w.a + Math.sin(x * w.f2 + w.p2) * w.a2;
  };
  const bounds = {};
  const step = 6;
  keys.forEach((k, i) => {
    const s = L.strata[k];
    const top = x => edge(i, x);
    const bot = x => (i === keys.length - 1 ? H + 4 : edge(i + 1, x));
    const path = new Path2D();
    path.moveTo(-step, top(-step));
    for (let x = -step; x <= W + step; x += step) path.lineTo(x, top(x));
    for (let x = W + step; x >= -step; x -= step) path.lineTo(x, bot(x));
    path.closePath();
    bounds[k] = { path };
    const g = c.createLinearGradient(0, s.top, 0, s.bot);
    g.addColorStop(0, s.cTop); g.addColorStop(1, s.cBot);
    c.fillStyle = g; c.fill(path);
  });

  // refracted light just under the surface, very quiet
  {
    const s = L.strata.vesper;
    c.save(); c.clip(bounds.vesper.path);
    const r = rng(5);
    for (let i = 0; i < 40; i++) {
      const y0 = s.top + 4 + r() * s.h * 0.3;
      const x0 = r() * W, len = (40 + r() * 150) * u;
      c.strokeStyle = `rgba(255,255,255,${0.25 + r() * 0.3})`;
      c.lineWidth = 1;
      c.beginPath();
      for (let x = 0; x <= len; x += 4) {
        const yy = y0 + Math.sin((x0 + x) * 0.05) * 1.3;
        x ? c.lineTo(x0 + x, yy) : c.moveTo(x0 + x, yy);
      }
      c.stroke();
    }
    c.restore();
  }

  // knowledge
  const hatchCol = { vesper: 'rgba(40,86,80,0.15)', shelf: 'rgba(30,76,72,0.13)', halde: 'rgba(18,58,58,0.16)', corran: 'rgba(205,232,226,0.09)' };
  const contourCol = { vesper: 'rgba(46,90,85,0.15)', shelf: 'rgba(40,84,80,0.13)', halde: 'rgba(238,250,246,0.22)', corran: 'rgba(214,236,230,0.14)' };
  ['vesper', 'shelf', 'halde', 'corran'].forEach((k, idx) => {
    const s = L.strata[k];
    const { past, fut } = knowSeries(k, st.opt);
    const all = past.concat(fut.slice(1));
    const ky = x => {
      const t = x >= L.nowX ? 14 + (x - L.nowX) / L.tw : 14 - (L.nowX - x) / L.ptw;
      return L.yKnow(k, interp(all, Math.max(10, Math.min(23.2, t))));
    };
    const un = new Path2D();
    un.moveTo(-4, ky(-4));
    for (let x = -4; x <= W + 8; x += 4) un.lineTo(x, ky(x));
    un.lineTo(W + 8, s.bot + 8); un.lineTo(-4, s.bot + 8); un.closePath();
    c.save(); c.clip(bounds[k].path); c.clip(un);
    c.fillStyle = k === 'corran' ? 'rgba(10,26,30,0.22)' : 'rgba(255,255,255,0.12)';
    c.fillRect(0, s.top - 10, W, s.h + 20);
    c.strokeStyle = hatchCol[k]; c.lineWidth = 1;
    const sp = 5.5 * u;
    c.beginPath();
    for (let x = -s.h - 20; x < W + 20; x += sp) { c.moveTo(x, s.bot + 6); c.lineTo(x + s.h + 20, s.top - 14); }
    c.stroke();
    c.restore();
    const kn = new Path2D();
    kn.moveTo(-4, s.top - 10); kn.lineTo(W + 8, s.top - 10);
    for (let x = W + 8; x >= -4; x -= 4) kn.lineTo(x, ky(x));
    kn.closePath();
    c.save(); c.clip(bounds[k].path); c.clip(kn);
    c.strokeStyle = contourCol[k]; c.lineWidth = 1;
    const r = rng(20 + idx);
    const gap = 7.5 * u;
    for (let yy = s.top + gap * 0.7; yy < s.bot; yy += gap) {
      const ph = r() * 6, a = (0.8 + r() * 1.6) * u, fr = 0.006 + r() * 0.008;
      c.beginPath();
      for (let x = 0; x <= W; x += 6) { const v = yy + Math.sin(x * fr + ph) * a; x ? c.lineTo(x, v) : c.moveTo(x, v); }
      c.stroke();
    }
    c.restore();
    // the known-line itself: where charted water ends
    c.save(); c.clip(bounds[k].path);
    c.strokeStyle = k === 'corran' ? 'rgba(222,240,234,0.5)' : 'rgba(28,52,50,0.38)';
    c.lineWidth = 1.1;
    c.beginPath();
    for (let x = 0; x <= W; x += 3) { const v = ky(x); x ? c.lineTo(x, v) : c.moveTo(x, v); }
    c.stroke();
    // under the active plan, newly charted water is tinted with the company's lamp
    if (k === 'vesper' && st.opt !== 'B') {
      const base = L.yKnow(k, 38);
      const band = new Path2D();
      band.moveTo(L.nowX, base);
      for (let x = L.nowX; x <= W; x += 4) band.lineTo(x, ky(x));
      band.lineTo(W, base); band.closePath();
      const lg = c.createLinearGradient(L.nowX, 0, L.x(20), 0);
      lg.addColorStop(0, 'rgba(226,144,42,0.16)'); lg.addColorStop(1, 'rgba(226,144,42,0.02)');
      c.fillStyle = lg; c.fill(band);
    }
    c.restore();
  });

  // Halde: the strait's currents, long streaks running with time
  {
    const s = L.strata.halde; const r = rng(31);
    c.save(); c.clip(bounds.halde.path);
    for (let i = 0; i < 80; i++) {
      const y0 = s.top + 6 + r() * (s.h - 12), x0 = r() * W, len = (30 + r() * 160) * u;
      c.strokeStyle = `rgba(232,246,241,${0.14 + r() * 0.22})`; c.lineWidth = 1 + (r() < 0.2 ? 0.6 : 0);
      c.beginPath(); c.moveTo(x0, y0);
      c.bezierCurveTo(x0 + len * 0.33, y0 - 1.5, x0 + len * 0.66, y0 + 1.5, x0 + len, y0); c.stroke();
    }
    c.restore();
  }
  // Vesper: sand ripples along the floor of the banks
  {
    const s = L.strata.vesper;
    c.save(); c.clip(bounds.vesper.path);
    const sb = c.createLinearGradient(0, s.bot - 24 * u, 0, s.bot);
    sb.addColorStop(0, 'rgba(226,214,180,0)'); sb.addColorStop(1, 'rgba(222,208,170,0.6)');
    c.fillStyle = sb; c.fillRect(0, s.bot - 24 * u, W, 26 * u);
    c.strokeStyle = 'rgba(150,128,82,0.3)'; c.lineWidth = 1;
    const r = rng(41);
    for (let x = 0; x < W; x += 9 * u) {
      const yy = s.bot - 5 * u - r() * 7 * u;
      c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + 3.5 * u, yy - 2.6 * u, x + 7 * u, yy); c.stroke();
    }
    c.restore();
  }
  // Ember Ridge: locked. basalt columns and a single warm seam
  {
    const s = L.strata.ember;
    c.save(); c.clip(bounds.ember.path);
    const r = rng(51);
    c.strokeStyle = 'rgba(255,255,255,0.045)'; c.lineWidth = 1;
    let x = 0;
    while (x < W) {
      const w = (7 + r() * 9) * u;
      c.beginPath(); c.moveTo(x, s.top + 10 * u + r() * 8); c.lineTo(x + r() * 2 - 1, H); c.stroke();
      x += w;
    }
    c.shadowColor = 'rgba(232,110,58,0.8)'; c.shadowBlur = 9 * u;
    c.strokeStyle = 'rgba(236,124,70,0.6)'; c.lineWidth = 1.2;
    c.beginPath();
    for (let xx = 0; xx <= W; xx += 5) {
      const v = s.top + s.h * 0.62 + Math.sin(xx * 0.011) * 4 * u + Math.sin(xx * 0.037 + 1) * 1.6 * u;
      xx ? c.lineTo(xx, v) : c.moveTo(xx, v);
    }
    c.stroke();
    c.restore();
  }

  // waterline
  c.strokeStyle = 'rgba(40,80,78,0.34)'; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(0, L.water); c.lineTo(W, L.water); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(0, L.water + 2.2); c.lineTo(W, L.water + 2.2); c.stroke();

  // forecast horizon: beyond it the future is not yet legible
  STRATA.forEach(sd => {
    const s = L.strata[sd.key];
    const x0 = L.x(L.horizonT - 0.5), x1 = L.x(L.horizonT + 1.5);
    const hg = c.createLinearGradient(x0, 0, x1, 0);
    const mist = sd.key === 'ember' ? '44,50,53' : sd.key === 'corran' ? '104,138,140' : '238,243,239';
    hg.addColorStop(0, `rgba(${mist},0)`);
    hg.addColorStop(1, `rgba(${mist},${sd.key === 'ember' ? 0.45 : 0.6})`);
    c.save(); c.clip(bounds[sd.key].path);
    c.fillStyle = hg; c.fillRect(x0, s.top - 10, W - x0 + 10, s.h + 20);
    c.restore();
  });
  {
    const x0 = L.x(L.horizonT - 0.5), x1 = L.x(L.horizonT + 1.5);
    const hg = c.createLinearGradient(x0, 0, x1, 0);
    hg.addColorStop(0, 'rgba(243,244,239,0)'); hg.addColorStop(1, 'rgba(243,244,239,0.72)');
    c.fillStyle = hg; c.fillRect(x0, 0, W - x0, L.water);
  }

  // the clearing: left of the recent past the sea dissolves into air,
  // leaving the open matter on calm ground
  {
    const g = c.createLinearGradient(L.clear0, 0, L.clear1, 0);
    g.addColorStop(0, `rgba(${AIR},1)`);
    g.addColorStop(0.55, `rgba(${AIR},0.55)`);
    g.addColorStop(1, `rgba(${AIR},0)`);
    c.fillStyle = `rgb(${AIR})`; c.fillRect(0, 0, L.clear0, H);
    c.fillStyle = g; c.fillRect(L.clear0, 0, L.clear1 - L.clear0, H);
  }
}
