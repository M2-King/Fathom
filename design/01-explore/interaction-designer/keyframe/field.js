// The forecast sheet: every system on one shared time axis.
import { D, STRATA, series } from './data.js';
import { f1, mono, lin, rng, interp, esc, thread, hull, rivalHull, auv, glider, trackPath } from './util.js';

export const C = {
  LAMP: '#e2902a', LAMPD: '#b4650f', INK: '#1c2a2c', RISK: '#cc4429', ABY: '#4b3f96', TDW: '#1f7699', MER: '#767d6c', PALE: '#e6f2ee',
};

const fsz = L => n => f1(n * Math.max(L.u, 0.8));

export function buildField(L, st) {
  const { sx, sy } = L;
  const X = L.x, opt = st.opt, fs = fsz(L);
  const { LAMP, LAMPD, INK, RISK, ABY } = C;
  const inkX = X(14 + st.hold * (L.horizonT - 14));
  const out = [];
  const W = L.W;
  out.push(`<defs>
    <clipPath id="inked"><rect x="${f1(L.nowX)}" y="0" width="${f1(Math.max(0, inkX - L.nowX))}" height="${L.H}"/></clipPath>
    <linearGradient id="fadeX" gradientUnits="userSpaceOnUse" x1="0" x2="${W}" y1="0" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset="${(L.clear0 / W).toFixed(4)}" stop-color="#fff" stop-opacity="0"/>
      <stop offset="${(L.clear1 / W).toFixed(4)}" stop-color="#fff" stop-opacity="1"/>
      <stop offset="${(X(L.horizonT - 0.4) / W).toFixed(4)}" stop-color="#fff" stop-opacity="1"/>
      <stop offset="${(X(L.horizonT + 1.5) / W).toFixed(4)}" stop-color="#fff" stop-opacity="0.16"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0.12"/>
    </linearGradient>
    <mask id="time" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${L.H}"><rect x="0" y="0" width="${W}" height="${L.H}" fill="url(#fadeX)"/></mask>
  </defs>`);

  // turn grid, air only
  const grid = [];
  for (let t = 13; t <= 23; t++) {
    if (t === 14) continue;
    const x = X(t);
    grid.push(`<line x1="${f1(x)}" y1="${f1(L.ruler + 14 * sy)}" x2="${f1(x)}" y2="${f1(L.water)}" stroke="${INK}" stroke-opacity="${t < 14 ? 0.035 : 0.06}"/>`);
  }
  out.push(`<g mask="url(#time)">${grid.join('')}`);
  // the bar every model is judged against
  const y80 = L.yAcc(80);
  out.push(`<line x1="${f1(L.clear1)}" x2="${W}" y1="${f1(y80)}" y2="${f1(y80)}" stroke="${INK}" stroke-opacity="0.18" stroke-dasharray="2 4"/>`);
  out.push(`</g>`);
  out.push(`<text x="${f1(W - 26 * sx)}" y="${f1(y80 - 6 * sy)}" text-anchor="end" font-size="${fs(12)}" fill="${INK}" fill-opacity="0.5">80%</text>`);

  // ---------------- CASH: the tideline
  {
    const yc = L.yCash;
    const g = [`<g mask="url(#time)">`];
    for (const o of ['A', 'B', 'C'].filter(o => o !== opt)) {
      for (const d of thread(L, D.cash[o], yc, { smooth: false, fibres: 2, seed: 3 })) g.push(`<path d="${d}" fill="none" stroke="${INK}" stroke-opacity="0.11" stroke-width="1" stroke-dasharray="1.5 3.5"/>`);
    }
    const pp = D.cash.past.map(p => ({ x: X(p.t), y: yc(p.lo) }));
    g.push(`<path d="${lin(pp)}L${f1(pp.at(-1).x)},${f1(L.cash.bot)}L${f1(pp[0].x)},${f1(L.cash.bot)}Z" fill="${INK}" fill-opacity="0.05"/>`);
    g.push(`<path d="${lin(pp)}" fill="none" stroke="${INK}" stroke-width="1.7"/>`);
    const fut = D.cash[opt];
    const th = thread(L, fut, yc, { smooth: false, fibres: 4, seed: 9 });
    const mid = fut.map(p => ({ x: X(p.t), y: yc((p.lo + p.hi) / 2) }));
    g.push(`<path d="${lin(mid)}L${f1(mid.at(-1).x)},${f1(L.cash.bot)}L${f1(mid[0].x)},${f1(L.cash.bot)}Z" fill="${LAMP}" fill-opacity="0.045"/>`);
    pencilInk(g, th, LAMP, LAMPD, { w: 1.8, iw: 2.6 });
    g.push(`</g>`);
    out.push(g.join(''));
    const rw = D.cash.runway[opt];
    const by = L.cash.bot + 7 * sy, rx1 = X(14 + rw), bad = opt === 'B';
    out.push(`<path d="M${f1(L.nowX)},${f1(by)} L${f1(rx1)},${f1(by)} L${f1(rx1)},${f1(by - 5 * sy)}" fill="none" stroke="${bad ? RISK : INK}" stroke-opacity="${bad ? 0.9 : 0.32}"/>`);
    out.push(`<text x="${f1(rx1 + 7 * sx)}" y="${f1(by + 1 * sy)}" font-size="${fs(12)}" fill="${bad ? RISK : INK}" fill-opacity="${bad ? 1 : 0.55}">runway ${rw} turns${bad ? ', was 7' : ''}</text>`);
  }

  // ---------------- MODELS
  {
    const ya = L.yAcc;
    const g = [`<g mask="url(#time)">`];
    // Abyssal, estimated from the outside: always in their colour, always dashed
    for (const d of thread(L, series('abyssal', opt), ya, { fibres: 3, seed: 4 })) g.push(`<path d="${d}" fill="none" stroke="${ABY}" stroke-opacity="0.7" stroke-width="1.3" stroke-dasharray="6 3"/>`);
    // Shoal: untouched by this matter, kept quiet
    g.push(`<path d="${mono(D.shoal.past.concat(D.shoal.A.slice(1)).map(p => ({ x: X(p.t), y: ya(p.lo) })))}" fill="none" stroke="${INK}" stroke-opacity="0.28" stroke-width="1.2"/>`);
    // Tidewatch
    g.push(`<path d="${mono(D.tidewatch.past.map(p => ({ x: X(p.t), y: ya(p.lo) })))}" fill="none" stroke="${INK}" stroke-width="1.8"/>`);
    if (opt !== 'A') {
      g.push(`<path d="${mono(series('tidewatch', opt).map(p => ({ x: X(p.t), y: ya(p.lo) })))}" fill="none" stroke="${INK}" stroke-width="1.5" stroke-opacity="0.7"/>`);
    } else {
      g.push(`<path d="${mono(D.tidewatch.B.map(p => ({ x: X(p.t), y: ya(p.lo) })))}" fill="none" stroke="${INK}" stroke-width="1" stroke-opacity="0.2" stroke-dasharray="1.5 3.5"/>`);
      pencilInk(g, [mono(D.tidewatch.A.map(p => ({ x: X(p.t), y: ya(p.lo) })))], LAMP, LAMPD, { w: 1.7, iw: 2.3 });
    }
    // Bedrock
    g.push(`<path d="${mono(D.bedrock.past.map(p => ({ x: X(p.t), y: ya(p.lo) })))}" fill="none" stroke="${INK}" stroke-width="2"/>`);
    for (const o of ['A', 'B', 'C'].filter(o => o !== opt)) {
      for (const d of thread(L, D.bedrock[o], ya, { fibres: 3, seed: 2 })) g.push(`<path d="${d}" fill="none" stroke="${INK}" stroke-opacity="0.2" stroke-width="1" stroke-dasharray="1.5 3.5"/>`);
    }
    pencilInk(g, thread(L, D.bedrock[opt], ya, { fibres: 7, seed: 12 }), LAMP, LAMPD, { w: 1.8, iw: 2.8 });
    g.push(`</g>`);
    out.push(g.join(''));
  }

  out.push(buildCompute(L, st));
  out.push(buildOcean(L, st));
  return out.join('');
}

// provisional (pencil) under, committed-so-far (ink) over, clipped at the ink front
function pencilInk(g, paths, pc, ic, { w = 2, iw = 2.8 } = {}) {
  const fr = paths.length > 1;
  for (const d of paths) g.push(fr
    ? `<path d="${d}" fill="none" stroke="${pc}" stroke-opacity="0.75" stroke-width="1"/>`
    : `<path d="${d}" fill="none" stroke="${pc}" stroke-width="${w}" stroke-dasharray="5 3.5" stroke-linecap="round"/>`);
  g.push(`<g clip-path="url(#inked)">`);
  if (!fr) for (const d of paths) g.push(`<path d="${d}" fill="none" stroke="#e2902a" stroke-opacity="0.16" stroke-width="${iw + 6}" stroke-linejoin="round" stroke-linecap="round"/>`);
  for (const d of paths) g.push(`<path d="${d}" fill="none" stroke="${ic}" stroke-width="${fr ? 1.2 : iw}" stroke-linejoin="round" stroke-linecap="round" data-bead="1"/>`);
  g.push(`</g>`);
}

function buildCompute(L, st) {
  const { sx, sy, u } = L;
  const X = L.x, fs = fsz(L);
  const { LAMP, LAMPD, INK, RISK } = C;
  const c = L.compute, ex = L.expand;
  const g = [];
  if (ex) {
    // compute as strings: one string per 8 units, coloured by what it is doing
    const n0 = 8, nLease = 4;
    const gap = (c.bot - c.top - 26 * sy) / 15;
    const yl = i => c.bot - 8 * sy - i * gap;
    const xEnd = X(L.horizonT + 1.3);
    g.push(`<g mask="url(#time)">`);
    for (let i = 0; i < n0; i++) {
      const col = i < 2 ? INK : i < 7 ? LAMPD : INK;
      const op = i === 7 ? 0.25 : i < 2 ? 0.7 : 0.75;
      g.push(`<line x1="${f1(L.nowX)}" x2="${f1(xEnd)}" y1="${f1(yl(i))}" y2="${f1(yl(i))}" stroke="${col}" stroke-opacity="${op}" stroke-width="${i === 7 ? 1 : 1.6}"/>`);
    }
    // the 32 leased at spot: four new strings, from now to their release on 17
    for (let k = 0; k < nLease; k++) {
      const y = yl(n0 + k), x0 = X(14.15), x1 = X(17);
      g.push(`<path d="M${f1(L.nowX)},${f1(yl(6))} C${f1(L.nowX + 20 * sx)},${f1(yl(6))} ${f1(x0 - 10 * sx)},${f1(y)} ${f1(x0)},${f1(y)} L${f1(x1)},${f1(y)} C${f1(x1 + 16 * sx)},${f1(y)} ${f1(x1 + 20 * sx)},${f1(yl(6))} ${f1(X(17.35))},${f1(yl(6))}" fill="none" stroke="${LAMP}" stroke-width="1.6" stroke-dasharray="5 3.5" stroke-linecap="round"/>`);
    }
    g.push(`</g>`);
    g.push(`<text x="${f1(X(14.3))}" y="${f1(yl(n0 + nLease - 1) - 10 * sy)}" font-size="${fs(13.5)}" fill="${INK}"><tspan font-weight="600">+32 leased at spot</tspan><tspan fill-opacity="0.66"> · 0.42M · until 17</tspan></text>`);
    // spot price, still climbing
    const sp = [[0, 0.0], [1, 0.42], [2, 0.7], [3, 0.88], [4, 1.0]];
    const yS = v => yl(n0 + 2.6) - v * 22 * sy;
    g.push(`<path d="${mono(sp.map(([t, v]) => ({ x: X(18.6 + t * 0.62), y: yS(v) })))}" fill="none" stroke="${RISK}" stroke-width="1.4"/>`);
    g.push(`<text x="${f1(X(18.6 + 4 * 0.62) + 8 * sx)}" y="${f1(yS(1.0) + 4 * sy)}" font-size="${fs(12.5)}" fill="${RISK}">spot price +18%, rising</text>`);
  } else {
    g.push(`<line x1="${f1(L.clear1)}" x2="${f1(X(L.horizonT + 1))}" y1="${f1((c.top + c.bot) / 2)}" y2="${f1((c.top + c.bot) / 2)}" stroke="${INK}" stroke-opacity="0.1" mask="url(#time)"/>`);
  }
  // the rack at the present: each unit is a thing you can pick up and move.
  // collapsed, it sits left of the present as a reading; opened, it steps into the future lane
  const n = ex ? 96 : 64, rows = ex ? 3 : 3, cols = Math.ceil(n / rows);
  const pw = (ex ? 3.6 : 3.3) * u, ph = (ex ? 9 : 4.6) * u, gx = 2.0 * u, gy = (ex ? 2.6 : 1.9) * u;
  const rackW = cols * (pw + gx) - gx, rackH = rows * ph + (rows - 1) * gy;
  const rx = L.nowX - 14 * sx - rackW;
  const ry = ex ? c.top + 50 * sy : (c.top + c.bot) / 2 - rackH / 2;
  for (let i = 0; i < n; i++) {
    const col = Math.floor(i / rows), row = i % rows;
    const x = rx + col * (pw + gx), y = ry + row * (ph + gy);
    const kind = i < 20 ? 'serve' : i < 60 ? 'train' : i < 64 ? 'idle' : 'new';
    const leased = i >= 48;
    const colr = kind === 'serve' ? INK : LAMPD;
    if (kind === 'idle') g.push(`<rect x="${f1(x + 0.5)}" y="${f1(y + 0.5)}" width="${f1(pw - 1)}" height="${f1(ph - 1)}" rx="0.8" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="0.9"/>`);
    else if (leased) g.push(`<rect x="${f1(x + 0.5)}" y="${f1(y + 0.5)}" width="${f1(pw - 1)}" height="${f1(ph - 1)}" rx="0.8" fill="${colr}" fill-opacity="${kind === 'new' ? 0.12 : 0.3}" stroke="${colr}" stroke-width="1"/>`);
    else g.push(`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(pw)}" height="${f1(ph)}" rx="0.8" fill="${colr}"/>`);
  }
  if (ex) {
    const ty = c.top + 16 * sy;
    g.push(`<text x="${f1(L.nowX - 14 * sx)}" y="${f1(ty)}" text-anchor="end" font-size="${fs(14.5)}" fill="${INK}"><tspan font-weight="600">Compute</tspan><tspan fill-opacity="0.66"> 96 units if leased</tspan></text>`);
    g.push(`<text x="${f1(L.nowX - 14 * sx)}" y="${f1(c.top - 1 * sy)}" text-anchor="end" font-size="${fs(12)}" fill="${LAMPD}">opened: this option spends it</text>`);
    g.push(`<text x="${f1(L.nowX - 14 * sx)}" y="${f1(ty + 17 * sy)}" text-anchor="end" font-size="${fs(12.5)}" fill="${INK}" fill-opacity="0.56">72 training · 20 serving · 48 leased</text>`);
  } else {
    g.push(`<text x="${f1(rx - 10 * sx)}" y="${f1((c.top + c.bot) / 2 + 4.5 * sy)}" text-anchor="end" font-size="${fs(14)}" fill="${INK}"><tspan font-weight="600">Compute</tspan><tspan fill-opacity="0.66"> 64</tspan></text>`);
  }
  return g.join('');
}

function buildOcean(L, st) {
  const { u, sx, sy } = L;
  const X = L.x, opt = st.opt, fs = fsz(L);
  const { LAMP, LAMPD, INK, RISK, ABY, TDW, MER, PALE } = C;
  const g = [];
  const yT = (k, f) => L.yTrack(k, f);
  const tp = pts => trackPath(pts.map(([t, k, f]) => ({ x: X(t), y: yT(k, f) })));
  const PF = L.PF;

  g.push(`<g mask="url(#time)">`);
  // ---- Petrel (Marey line)
  const hy = yT('halde', PF.halde), vy = yT('vesper', PF.vesper);
  g.push(`<path d="${tp([[11.6, 'halde', PF.halde], [14, 'halde', PF.halde]])}" fill="none" stroke="${INK}" stroke-width="2.1"/>`);
  for (let t = 12.5; t < 14; t += 1) g.push(`<line x1="${f1(X(t))}" x2="${f1(X(t))}" y1="${f1(hy - 3.5)}" y2="${f1(hy + 3.5)}" stroke="${INK}" stroke-width="1.3"/>`);
  const planA = [[14, 'halde', PF.halde], [14.42, 'halde', PF.halde], [15.02, 'vesper', PF.vesper], [16.4, 'vesper', PF.vesper], [17.02, 'halde', PF.halde], [20, 'halde', PF.halde]];
  if (opt === 'A') {
    g.push(`<path d="M${f1(X(14))},${f1(hy)}L${f1(X(18))},${f1(hy)}" fill="none" stroke="${INK}" stroke-opacity="0.18" stroke-width="1" stroke-dasharray="1.5 3.5"/>`);
    pencilInk(g, [tp(planA)], LAMP, LAMPD, { w: 1.9, iw: 2.9 });
    for (const t of [15.5, 16.1]) g.push(`<line x1="${f1(X(t))}" x2="${f1(X(t))}" y1="${f1(vy - 4)}" y2="${f1(vy + 4)}" stroke="${LAMPD}" stroke-width="1.4"/>`);
    for (let t = 17.5; t < 20; t += 1) g.push(`<line x1="${f1(X(t))}" x2="${f1(X(t))}" y1="${f1(hy - 3.5)}" y2="${f1(hy + 3.5)}" stroke="${LAMPD}" stroke-opacity="0.8" stroke-width="1.2"/>`);
    g.push(`<path d="M${f1(X(20))},${f1(hy)}L${f1(X(21.6))},${f1(hy)}" stroke="${INK}" stroke-opacity="0.35" stroke-dasharray="1 4" fill="none"/>`);
    const gx = X(16.4), gr = 7.5 * u;
    g.push(`<g><circle cx="${f1(gx)}" cy="${f1(vy)}" r="${f1(gr + 5 * u)}" fill="${LAMP}" fill-opacity="0.16"/><circle cx="${f1(gx)}" cy="${f1(vy)}" r="${f1(gr)}" fill="#fbf6ec" stroke="${LAMPD}" stroke-width="1.6"/>`);
    g.push(`<path d="M${f1(gx - 2.4 * u)},${f1(vy - 3.2 * u)}v${f1(6.4 * u)}M${f1(gx + 2.4 * u)},${f1(vy - 3.2 * u)}v${f1(6.4 * u)}" stroke="${LAMPD}" stroke-width="1.4" stroke-linecap="round"/></g>`);
    g.push(`<text x="${f1(gx + 15 * sx)}" y="${f1(vy - 10 * sy)}" font-size="${fs(12.5)}" fill="${LAMPD}">drag to stay longer</text>`);
  } else {
    g.push(`<path d="${tp(planA)}" fill="none" stroke="${INK}" stroke-opacity="0.16" stroke-width="1" stroke-dasharray="1.5 3.5"/>`);
    g.push(`<path d="M${f1(X(14))},${f1(hy)}L${f1(X(18))},${f1(hy)}" fill="none" stroke="${INK}" stroke-width="1.7" stroke-opacity="0.75"/>`);
    for (let t = 14.5; t < 18; t += 1) g.push(`<line x1="${f1(X(t))}" x2="${f1(X(t))}" y1="${f1(hy - 3.5)}" y2="${f1(hy + 3.5)}" stroke="${INK}" stroke-opacity="0.6" stroke-width="1.2"/>`);
    g.push(`<path d="M${f1(X(18))},${f1(hy)}L${f1(X(19.6))},${f1(hy)}" stroke="${INK}" stroke-opacity="0.35" stroke-dasharray="1 4" fill="none"/>`);
  }
  // ---- Kittiwake: in the yard at Shelf North, out next turn
  const kwY = yT('shelf', PF.kitti);
  g.push(`<path d="M${f1(X(12.3))},${f1(kwY)}L${f1(X(15))},${f1(kwY)}" stroke="${INK}" stroke-width="1.7" stroke-dasharray="1 2.6" fill="none"/>`);
  g.push(`<path d="M${f1(X(15))},${f1(kwY)}L${f1(X(16.8))},${f1(kwY)}" stroke="${INK}" stroke-opacity="0.3" stroke-dasharray="1 4" fill="none"/>`);
  // ---- Meridian: the slow state surveyor that owns Shelf North's charts
  const meY = yT('shelf', PF.meridian);
  g.push(`<path d="M${f1(X(11))},${f1(meY)}L${f1(X(23))},${f1(meY)}" stroke="${MER}" stroke-opacity="0.55" stroke-width="1.2" fill="none"/>`);
  // ---- glider swarm, drifting
  {
    const r = rng(77);
    for (let i = 0; i < 12; i++) g.push(glider(X(15.3 + r() * 2.6), yT('shelf', 0.28 + r() * 0.26), 1.1 * u, INK, -8 + r() * 16));
  }
  // ---- Abyssal on the banks
  const abY = yT('vesper', PF.abyssal);
  g.push(`<path d="M${f1(X(11.8))},${f1(abY)}L${f1(X(14))},${f1(abY)}" stroke="${ABY}" stroke-width="1.6" stroke-opacity="0.85" fill="none"/>`);
  if (opt === 'A') {
    g.push(`<path d="${trackPath([{ x: X(14), y: abY }, { x: X(17.3), y: abY }, { x: X(18.7), y: yT('corran', PF.abyCorran) }, { x: X(22.6), y: yT('corran', PF.abyCorran) }])}" stroke="${ABY}" stroke-width="1.4" stroke-opacity="0.85" stroke-dasharray="6 3" fill="none"/>`);
  } else {
    g.push(`<path d="M${f1(X(14))},${f1(abY)}L${f1(X(18.4))},${f1(abY)}" stroke="${ABY}" stroke-width="1.4" stroke-opacity="0.8" stroke-dasharray="6 3" fill="none"/>`);
  }
  // ---- Tidewright in the strait
  const twY = yT('halde', PF.tidewright);
  g.push(`<path d="M${f1(X(11.4))},${f1(twY)}L${f1(X(14))},${f1(twY)}" stroke="${TDW}" stroke-width="1.5" stroke-opacity="0.85" fill="none"/>`);
  if (opt === 'C') {
    // a data trade moves no ship: two threads cross at turn 14.5
    g.push(`<path d="M${f1(X(14))},${f1(twY)}L${f1(X(22.5))},${f1(twY)}" stroke="${TDW}" stroke-width="1.6" stroke-dasharray="6 3" fill="none"/>`);
    const tx = X(14.55);
    g.push(`<path d="M${f1(tx - 5 * sx)},${f1(hy + 6 * sy)} L${f1(tx - 5 * sx)},${f1(twY - 6 * sy)}" stroke="${LAMPD}" stroke-width="1.4" stroke-dasharray="1.5 3" fill="none"/>`);
    g.push(`<path d="M${f1(tx - 9 * sx)},${f1(twY - 12 * sy)} L${f1(tx - 5 * sx)},${f1(twY - 5 * sy)} L${f1(tx - 1 * sx)},${f1(twY - 12 * sy)}" stroke="${LAMPD}" stroke-width="1.4" fill="none" stroke-linejoin="round"/>`);
    g.push(`<path d="M${f1(tx + 5 * sx)},${f1(twY - 6 * sy)} L${f1(tx + 5 * sx)},${f1(L.yKnow('vesper', 60))}" stroke="${TDW}" stroke-width="1.4" stroke-dasharray="1.5 3" fill="none"/>`);
    g.push(`<path d="M${f1(tx + 1 * sx)},${f1(L.yKnow('vesper', 60) + 7 * sy)} L${f1(tx + 5 * sx)},${f1(L.yKnow('vesper', 60))} L${f1(tx + 9 * sx)},${f1(L.yKnow('vesper', 60) + 7 * sy)}" stroke="${TDW}" stroke-width="1.4" fill="none" stroke-linejoin="round"/>`);
  } else {
    g.push(`<path d="M${f1(X(14))},${f1(twY)}L${f1(X(17.6))},${f1(twY)}" stroke="${TDW}" stroke-width="1.3" stroke-opacity="0.7" stroke-dasharray="6 3" fill="none"/>`);
  }
  // ---- AUV-3, deep in Corran
  const a3Y = yT('corran', PF.auv3);
  g.push(`<path d="M${f1(X(12.2))},${f1(a3Y)}L${f1(X(14))},${f1(a3Y)}" stroke="${PALE}" stroke-opacity="0.8" stroke-width="1.4" fill="none"/>`);
  g.push(`<path d="M${f1(X(14))},${f1(a3Y)}L${f1(X(15.3))},${f1(a3Y)}" stroke="${PALE}" stroke-opacity="0.45" stroke-width="1.2" stroke-dasharray="1 3" fill="none"/>`);
  g.push(`</g>`);

  // ---- data rising through the surface into the model it feeds
  const lift = (t0, t1, n, fromY, ser, key = 'lo') => {
    for (let i = 0; i <= n; i++) {
      const t = t0 + (t1 - t0) * i / n;
      g.push(`<line x1="${f1(X(t))}" x2="${f1(X(t))}" y1="${f1(fromY)}" y2="${f1(L.yAcc(interp(ser, t, key)) + 6 * sy)}" stroke="${LAMPD}" stroke-opacity="0.34" stroke-width="1" stroke-dasharray="1 3.2"/>`);
    }
  };
  if (opt === 'A') lift(15.15, 16.3, 4, vy - 20 * sy, D.bedrock.A);
  if (opt === 'C') lift(14.6, 15.3, 3, yT('vesper', 0.8), D.bedrock.C);
  if (opt === 'B') lift(14.5, 16.6, 5, L.compute.top + 2 * sy, D.bedrock.B, 'hi');

  // ---- contracts: posts planted at their deadline, rooted in their water,
  //      the crossbar at the height the client requires
  const post = (t, key, rootF, title, sub) => {
    const x = X(t), ry = yT(key, rootF), barY = L.yAcc(80);
    g.push(`<line x1="${f1(x)}" x2="${f1(x)}" y1="${f1(ry)}" y2="${f1(barY)}" stroke="${INK}" stroke-width="1.4" stroke-opacity="0.8"/>`);
    g.push(`<path d="M${f1(x - 4.5 * u)},${f1(ry + 7 * u)} L${f1(x + 4.5 * u)},${f1(ry + 7 * u)} L${f1(x + 1.6 * u)},${f1(ry)} L${f1(x - 1.6 * u)},${f1(ry)} Z" fill="${INK}" fill-opacity="0.85"/>`);
    g.push(`<line x1="${f1(x - 12 * u)}" x2="${f1(x + 12 * u)}" y1="${f1(barY)}" y2="${f1(barY)}" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`);
  };
  post(17, 'vesper', PF.postV, 'Wind siting bid', '2.6M and upkeep · closes 17');
  post(18, 'halde', PF.postH, 'Shipping renewal', '0.31M a turn · needs Tidewatch');
  {
    const x = X(22), barY = L.yKnow('corran', 50), ry = yT('corran', 0.96);
    g.push(`<g opacity="0.85"><line x1="${f1(x)}" x2="${f1(x)}" y1="${f1(ry)}" y2="${f1(barY)}" stroke="${PALE}" stroke-width="1.4"/>`);
    g.push(`<line x1="${f1(x - 12 * u)}" x2="${f1(x + 12 * u)}" y1="${f1(barY)}" y2="${f1(barY)}" stroke="${PALE}" stroke-width="3.2" stroke-linecap="round"/></g>`);
    g.push(`<text x="${f1(x - 16 * sx)}" y="${f1(barY - 6 * sy)}" text-anchor="end" font-size="${fs(13.5)}" font-weight="600" fill="${PALE}">Cable route 1.4M</text>`);
    g.push(`<text x="${f1(x - 16 * sx)}" y="${f1(barY + 10 * sy)}" text-anchor="end" font-size="${fs(12.5)}" fill="${PALE}" fill-opacity="0.72">bathymetry 50% by 22</text>`);
  }

  // ---- vessels at the present
  const s = 1.42 * u;
  g.push(hull(L.nowX + 34 * sx, hy - 1, s, INK, LAMP, { auv: 2 }));
  if (opt === 'A') g.push(hull(X(15.78), vy - 1, s, LAMPD, LAMP, { ghost: true }));
  g.push(hull(X(15.08), kwY - 1, s * 0.86, INK, LAMP, { wake: false }));
  g.push(rivalHull(L.nowX + 28 * sx, abY - 1, s * 0.95, ABY));
  g.push(rivalHull(L.nowX + 28 * sx, twY - 1, s * 0.9, TDW));
  g.push(rivalHull(X(15.9), meY - 1, s * 0.85, MER));
  g.push(auv(L.nowX + 22 * sx, a3Y, u * 1.15, '#eef6f3'));
  const tag = (x, y, t, col) => g.push(`<text x="${f1(x)}" y="${f1(y)}" font-size="${fs(12.5)}" font-weight="600" fill="${col}">${t}</text>`);
  tag(X(15.2), abY + 17 * sy, 'Abyssal survey', ABY);
  tag(L.nowX + 60 * sx, twY - 9 * sy, 'Tidewright', TDW);
  tag(X(15.9) + 30 * sx, meY - 7 * sy, 'Meridian', MER);
  tag(L.nowX + 8 * sx, hy - 34 * sy, 'Petrel', INK);
  return g.join('');
}

// ---------------------------------------------------------------- front: the present, readings, consequences
export function buildFront(L, st) {
  const { u, sx, sy } = L;
  const X = L.x, opt = st.opt, fs = fsz(L);
  const { LAMP, LAMPD, INK, RISK, ABY, TDW, PALE } = C;
  const g = [];
  const nx = L.nowX;

  // ruler
  for (let t = 12; t <= 23; t++) {
    if (t === 14) continue;
    const op = t < 14 ? 0.32 : t > L.horizonT + 0.4 ? 0.28 : 0.62;
    g.push(`<text x="${f1(X(t))}" y="${f1(L.ruler)}" text-anchor="middle" font-size="${fs(13)}" fill="${INK}" fill-opacity="${op}">${t}</text>`);
  }
  const dl = (t, [a, b], col = INK, op = 1) => {
    g.push(`<circle cx="${f1(X(t))}" cy="${f1(L.ruler + 11 * sy)}" r="${f1(2.4 * u)}" fill="${col}"/>`);
    g.push(`<text x="${f1(X(t))}" y="${f1(L.ruler - 38 * sy)}" text-anchor="middle" font-size="${fs(13)}" font-weight="600" fill="${col}" fill-opacity="${op}">${a}</text>`);
    g.push(`<text x="${f1(X(t))}" y="${f1(L.ruler - 21 * sy)}" text-anchor="middle" font-size="${fs(12)}" fill="${col}" fill-opacity="${op * 0.68}">${b}</text>`);
  };
  const narrow = L.tw < 110;
  dl(17, [narrow ? 'Wind bid' : 'Wind siting bid', narrow ? '2.6M' : '2.6M and upkeep']);
  dl(18, [narrow ? 'Renewal' : 'Shipping renewal', narrow ? '0.31M/turn' : '0.31M a turn'], opt === 'A' ? RISK : INK);
  dl(22, ['Cable route', '1.4M'], INK, 0.55);
  g.push(`<text x="${f1(X(L.horizonT + 0.05))}" y="${f1(L.ruler - 19 * sy)}" text-anchor="middle" font-size="${fs(12)}" fill="${INK}" fill-opacity="0.36">horizon</text>`);

  // the present: a sounding line dropped through every layer
  g.push(`<line x1="${nx}" x2="${nx}" y1="${f1(L.ruler + 16 * sy)}" y2="${L.H}" stroke="${INK}" stroke-width="1.6"/>`);
  for (const sd of STRATA) {
    const s = L.strata[sd.key];
    const dark = sd.key === 'corran' || sd.key === 'ember';
    g.push(`<line x1="${nx - 5}" x2="${nx + 5}" y1="${f1(s.top)}" y2="${f1(s.top)}" stroke="${dark ? PALE : INK}" stroke-width="1.4"/>`);
  }
  const hw = 64 * u, hh = 30 * u;
  g.push(`<rect x="${f1(nx - hw / 2)}" y="${f1(L.ruler - hh / 2 - 5 * sy)}" width="${f1(hw)}" height="${f1(hh)}" rx="${f1(hh / 2)}" fill="${INK}"/>`);
  g.push(`<text x="${nx}" y="${f1(L.ruler)}" text-anchor="middle" font-size="${fs(15)}" font-weight="650" fill="#f6f3ea">14</text>`);

  // readings hang off the present line, right-aligned to it
  const R = nx - 14 * sx;
  const read = (y, name, val, sub, col = INK) => {
    g.push(`<text x="${f1(R)}" y="${f1(y - 7 * sy)}" text-anchor="end" font-size="${fs(14.5)}" fill="${col}"><tspan font-weight="600">${name}</tspan><tspan fill-opacity="0.7"> ${val}</tspan></text>`);
    if (sub) g.push(`<text x="${f1(R)}" y="${f1(y + 15 * sy)}" text-anchor="end" font-size="${fs(12.5)}" fill="${col}" fill-opacity="0.55">${sub}</text>`);
  };
  const dot = (y, col = INK, r = 3.4) => g.push(`<circle cx="${nx}" cy="${f1(y)}" r="${f1(r * u)}" fill="#f6f5f0" stroke="${col}" stroke-width="1.6"/>`);
  const above = (y, name, val, sub) => {
    if (sub) g.push(`<text x="${f1(R)}" y="${f1(y - 25 * sy)}" text-anchor="end" font-size="${fs(12.5)}" fill="${INK}" fill-opacity="0.55">${sub}</text>`);
    g.push(`<text x="${f1(R)}" y="${f1(y - 8 * sy)}" text-anchor="end" font-size="${fs(14.5)}" fill="${INK}"><tspan font-weight="600">${name}</tspan><tspan fill-opacity="0.7"> ${val}</tspan></text>`);
  };
  const below = (y, name, val, sub) => {
    g.push(`<text x="${f1(R)}" y="${f1(y + 19 * sy)}" text-anchor="end" font-size="${fs(14.5)}" fill="${INK}"><tspan font-weight="600">${name}</tspan><tspan fill-opacity="0.7"> ${val}</tspan></text>`);
    if (sub) g.push(`<text x="${f1(R)}" y="${f1(y + 35 * sy)}" text-anchor="end" font-size="${fs(12.5)}" fill="${INK}" fill-opacity="0.55">${sub}</text>`);
  };
  below(L.yCash(4.82), 'Cash', '4.82M', '+0.48 in, −0.61 out last turn');
  dot(L.yCash(4.82));
  above(L.yAcc(81), 'Tidewatch', '81%', 'currents · serving 2 clients');
  dot(L.yAcc(81));
  above(L.yAcc(71), 'Bedrock', '71%', 'seabed · training 6 of 10');
  dot(L.yAcc(71), LAMPD, 4.2);
  g.push(`<text x="${f1(R)}" y="${f1(L.yAcc(64) - 7 * sy)}" text-anchor="end" font-size="${fs(13)}" fill="${INK}" fill-opacity="0.55"><tspan font-weight="600">Shoal</tspan> 64%</text>`);
  dot(L.yAcc(64), INK, 2.6);
  dot(L.yAcc(74), ABY, 2.8);

  // strata readings
  const sr = (key, name, lines, dark) => {
    const s = L.strata[key], col = dark ? PALE : INK;
    const y = s.top + 25 * sy;
    g.push(`<text x="${f1(R)}" y="${f1(y)}" text-anchor="end" class="disp" font-size="${fs(19)}" font-weight="560" fill="${col}" style="font-stretch:92%">${name}</text>`);
    lines.forEach((ln, i) => g.push(`<text x="${f1(R)}" y="${f1(y + (18 + i * 16) * sy)}" text-anchor="end" font-size="${fs(12.5)}" fill="${col}" fill-opacity="0.66">${ln}</text>`));
  };
  sr('vesper', 'Vesper Banks', ['seabed 38% charted · 20 to 60 m', 'contested · Abyssal on site']);
  sr('shelf', 'Shelf North', []);
  sr('halde', 'Halde Strait', ['currents 54% · survey 4 of 8 · 240 to 900 m']);
  sr('corran', 'Corran Trench', ['bathymetry 9% · to 3,800 m'], true);
  {
    const s = L.strata.ember;
    g.push(`<text x="${f1(R)}" y="${f1(s.top + Math.min(30, s.h * 0.6) * sy)}" text-anchor="end" font-size="${fs(13)}" fill="#e9dccb" fill-opacity="0.7"><tspan class="disp" font-weight="600">Ember Ridge</tspan> · opens at tier 3</text>`);
  }
  // the turn's other matters, pinned where they live
  const pin = (y, a, b, dark) => {
    const col = dark ? PALE : INK;
    g.push(`<circle cx="${nx}" cy="${f1(y)}" r="${f1(5.2 * u)}" fill="${dark ? '#2f5459' : '#f6f5f0'}" stroke="${col}" stroke-width="1.5"/><circle cx="${nx}" cy="${f1(y)}" r="${f1(1.9 * u)}" fill="${col}"/>`);
    g.push(`<text x="${f1(R)}" y="${f1(y - 8 * sy)}" text-anchor="end" font-size="${fs(13)}" fill="${col}"><tspan font-weight="600">${a}</tspan><tspan fill-opacity="0.7"> ${b}</tspan></text>`);
  };
  pin(L.yTrack('shelf', L.PF.kitti), 'Kittiwake', 'out of the yard next turn', false);
  pin(L.yTrack('corran', L.PF.auv3), 'AUV-3', 'at its depth limit', true);

  // ---- consequences, written where they land
  const call = (x, y, lines, { anchor = 'start', col = INK, op2 = 0.72 } = {}) => {
    lines.forEach((ln, i) => g.push(`<text x="${f1(x)}" y="${f1(y + i * 16 * sy)}" text-anchor="${anchor}" font-size="${fs(i ? 12.5 : 13.5)}" font-weight="${i ? 400 : 600}" fill="${col}" fill-opacity="${i ? op2 : 1}">${ln}</text>`));
  };
  const tick = (x, y, col) => g.push(`<path d="M${f1(x - 4.5 * u)},${f1(y)} l${f1(3.2 * u)},${f1(3.4 * u)} l${f1(6.6 * u)},${f1(-7.6 * u)}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`);
  const cross = (x, y, col) => g.push(`<path d="M${f1(x - 4 * u)},${f1(y - 4 * u)} l${f1(8 * u)},${f1(8 * u)} M${f1(x + 4 * u)},${f1(y - 4 * u)} l${f1(-8 * u)},${f1(8 * u)}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round"/>`);
  const lead = (x, y0, y1, col) => g.push(`<line x1="${f1(x)}" x2="${f1(x)}" y1="${f1(y0)}" y2="${f1(y1)}" stroke="${col}" stroke-opacity="0.45"/>`);
  const mark = (x, y, col) => g.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(3.4 * u)}" fill="${col}" stroke="#f6f5f0" stroke-width="1.2"/>`);
  const gy = L.gutter;
  const y80 = L.yAcc(80);

  if (opt === 'A') {
    mark(X(16.12), y80, LAMPD);
    mark(X(17.28), y80, ABY);
    tick(X(17) + 1, L.yAcc(84) - 9 * sy, LAMPD);
    lead(X(17), gy.bot - 2 * sy, L.yAcc(84) - 16 * sy, INK);
    call(X(17) - 8 * sx, gy.top + 13 * sy, ['Bedrock 84% at close', 'past 80% on 16, a turn before Abyssal'], { anchor: 'end' });
    cross(X(18), L.yAcc(79) + 1, RISK);
    call(X(18) + 14 * sx, L.yAcc(79) + 24 * sy, ['Tidewatch 79% at renewal', 'shipping contract at risk'], { col: RISK, op2: 0.85 });
    call(X(17.12), L.yCash(2.6), ['+2.6M on delivery, turn 17'], { col: LAMPD });
    call(X(16.25), L.yKnow('vesper', 72) + 20 * sy, ['charted 38 to 72%'], { col: '#2b5a53' });
    call(X(15.3), L.yTrack('halde', L.PF.halde) - 26 * sy, ['strait survey waits two turns', 'done on 20, not 18'], { col: '#123a39' });
    call(X(18.95), L.yTrack('corran', L.PF.abyCorran) - 10 * sy, ['Abyssal turns to the cable route'], { col: '#ddd8f6' });
    call(X(21.4), L.yAcc(83.5) - 8 * sy, ['Abyssal, est.'], { col: ABY });
  } else if (opt === 'B') {
    mark(X(16.25), y80, ABY);
    lead(X(17), gy.bot - 2 * sy, L.yAcc(82.4) - 6 * sy, INK);
    call(X(17) - 8 * sx, gy.top + 13 * sy, ['Bedrock 79 to 82% at close', 'Abyssal reaches the bar first, on 16'], { anchor: 'end' });
    call(X(18.3), y80 + 26 * sy, ['Abyssal answers with its 128 GPUs', 'they can outspend us here'], { col: ABY });
    call(X(19.1), L.yCash(1.0), ['2.6M by 20 if the bid is lost'], { col: RISK });
    call(X(16.6), L.yKnow('vesper', 39) + 22 * sy, ['no new seabed data', 'banks stay 38% charted'], { col: '#2b5a53' });
    call(X(21.4), L.yAcc(84.6) - 8 * sy, ['Abyssal, est.'], { col: ABY });
  } else {
    mark(X(15.92), y80, LAMPD);
    mark(X(17.28), y80, ABY);
    tick(X(17) + 1, L.yAcc(83) - 9 * sy, LAMPD);
    lead(X(17), gy.bot - 2 * sy, L.yAcc(83) - 16 * sy, INK);
    call(X(17) - 8 * sx, gy.top + 13 * sy, ['Bedrock 83% at close', 'wins, but the fee is shared'], { anchor: 'end' });
    call(X(17.12), L.yCash(2.6), ['+1.95M after a 25% share'], { col: LAMPD });
    call(X(14.75), L.yKnow('vesper', 50), ['their samples arrive: charted 38 to 66%'], { col: '#0d4a62' });
    call(X(14.75), L.yTrack('halde', L.PF.tidewright) - 40 * sy, ['our strait currents go to Tidewright', 'expect them at the next renewal'], { col: '#0d4a62' });
    call(X(21.4), L.yAcc(83.5) - 8 * sy, ['Abyssal, est.'], { col: ABY });
  }
  return g.join('');
}
