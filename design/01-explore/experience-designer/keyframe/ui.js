// FATHOM · Slack Water — overlays: the sky (Tideline), the vista labels, the month, the fork.
import { proj } from './world.js';
import { company, options, pressures, NOW } from './data.js';
import { renderGhost, PETREL_ROUTE } from './ghost.js';

const NS = 'http://www.w3.org/2000/svg';
const ui = document.getElementById('ui');
const el = (tag, cls, html, parent = ui) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; parent.appendChild(e); return e; };
const svg = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const pen = (on, light = false) => `<svg class="pen${on ? ' on' : ''}${light ? ' light' : ''}" viewBox="0 0 16 32" width="16" height="32"><line x1="1.5" y1="1" x2="1.5" y2="31" stroke-width="1.6"/><path d="M1.5 2 L14.5 8 L1.5 14 Z" stroke-width="1.4"/></svg>`;
const fmt = v => v.toFixed(2).replace(/0$/, '');

// ----------------------------------------------------------------- the sky: the season ahead
const T = t => 640 + (t - NOW) * 120;          // turn → x
const FLOOR = 292, KC = 8.5;                     // cash tide: floor y and px per 1M
const GAUGE = { top: 104, bottom: 226 };          // accuracy staffs
const sky = svg('svg', { class: 'sky', width: 1920, height: 330, viewBox: '0 0 1920 330' }, ui);

function gaugeY(v, lo, hi) { return GAUGE.bottom - (v - lo) / (hi - lo) * (GAUGE.bottom - GAUGE.top); }

function drawSky(optKey) {
  sky.innerHTML = '';
  const o = options[optKey] || options.none;
  const defs = svg('defs', {}, sky);
  const lg = svg('linearGradient', { id: 'tide', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  svg('stop', { offset: 0, 'stop-color': '#bcd6da', 'stop-opacity': 0.95 }, lg);
  svg('stop', { offset: 1, 'stop-color': '#dbe8e8', 'stop-opacity': 0.6 }, lg);
  const pg = svg('linearGradient', { id: 'past', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
  svg('stop', { offset: 0, 'stop-color': '#f3f5f3', 'stop-opacity': 1 }, pg);
  svg('stop', { offset: 1, 'stop-color': '#f3f5f3', 'stop-opacity': 0 }, pg);

  // turn numerals on the horizon
  for (let t = 11; t <= 24; t++) {
    const x = T(t);
    const now = t === NOW;
    svg('line', { x1: x, x2: x, y1: FLOOR + 2, y2: FLOOR + 7, stroke: '#1c2a30', 'stroke-opacity': t < NOW ? 0.18 : 0.35 }, sky);
    const tx = svg('text', { x, y: 318, class: 'tnum' + (now ? ' now' : '') + (t < NOW ? ' past' : ''), 'text-anchor': 'middle' }, sky);
    tx.textContent = t;
  }

  // the past tide (last turns), faded
  const past = [[11, 5.18], [12, 5.07], [13, 4.95], [14, 4.82]];
  const pastD = 'M' + past.map(([t, c]) => `${T(t)},${FLOOR - c * KC}`).join(' L') + ` L${T(14)},${FLOOR} L${T(11)},${FLOOR} Z`;
  svg('path', { d: pastD, fill: '#d6e3e3', opacity: 0.55 }, sky);
  svg('path', { d: 'M' + past.map(([t, c]) => `${T(t)},${FLOOR - c * KC}`).join(' L'), fill: 'none', stroke: '#1c2a30', 'stroke-opacity': 0.25, 'stroke-width': 1 }, sky);

  // the forecast tide: cash, as a body of water whose surface is the projection
  const pts = o.cash;
  let d = `M${T(14)},${FLOOR}`;
  pts.forEach(([t, c], i) => {
    const x = T(t), y = FLOOR - c * KC;
    if (i === 0) d += ` L${x},${y}`;
    else {
      const prev = pts[i - 1];
      const jump = c - prev[1] > 0.5;
      if (jump) { d += ` L${x - 10},${FLOOR - prev[1] * KC - 0.13 * KC * 0.9} C${x - 2},${FLOOR - prev[1] * KC} ${x - 2},${y} ${x + 8},${y}`; }
      else d += ` L${x},${y}`;
    }
  });
  d += ` L${T(24)},${FLOOR} Z`;
  svg('path', { d, fill: 'url(#tide)' }, sky);
  const clipId = 'tideclip' + optKey;
  const cp = svg('clipPath', { id: clipId }, defs); svg('path', { d }, cp);
  const wl = svg('g', { 'clip-path': `url(#${clipId})` }, sky);
  for (let i = 1; i <= 4; i++) {
    let dd = '';
    for (let x = T(14); x <= T(24); x += 6) dd += (x === T(14) ? 'M' : 'L') + x + ',' + (FLOOR - i * 9 + Math.sin(x * 0.045 + i * 1.7) * 1.2);
    svg('path', { d: dd, fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.55, 'stroke-width': 1 }, wl);
  }
  const surf = d.replace(/^M[^L]+L/, 'M').replace(/ L[^ ]+ Z$/, '');
  svg('path', { d: surf.replace(/ L1840,292$/, ''), fill: 'none', stroke: '#2e6f86', 'stroke-width': 1.6, 'stroke-opacity': 0.9 }, sky);
  // uncertainty widens with time: a softer second surface above and below after T15
  // (drawn as faint ticks rather than a band, to keep the sky light)
  // floor
  svg('line', { x1: T(11), x2: T(24) + 40, y1: FLOOR + 0.5, y2: FLOOR + 0.5, stroke: '#1c2a30', 'stroke-opacity': 0.55, 'stroke-width': 1 }, sky);

  // dry line: cash if every client stopped paying today (the runway)
  const dryEnd = NOW + o.dry.start / o.dry.burn;
  svg('line', { x1: T(14), y1: FLOOR - o.dry.start * KC, x2: T(dryEnd), y2: FLOOR, stroke: '#1c2a30', 'stroke-width': 1.1, 'stroke-dasharray': '2 4', 'stroke-opacity': 0.7 }, sky);
  svg('circle', { cx: T(dryEnd), cy: FLOOR, r: 3.2, fill: optKey === 'B' ? '#e2552f' : '#1c2a30' }, sky);
  const dl = svg('text', { x: T(dryEnd) - 10, y: FLOOR - 21, class: 'sk-note' + (optKey === 'B' ? ' warn' : ''), 'text-anchor': 'end' }, sky);
  dl.innerHTML = `runway ${Math.floor(dryEnd - NOW)} turns`;

  // cash labels
  if (o.winBranch) {
    const b = pts.filter(p => p[0] >= 16).map(([tt, c]) => [tt, c + (tt >= 17 ? o.winBranch : 0)]);
    let bd = '';
    b.forEach(([tt, c], i) => {
      const x = T(tt), y = FLOOR - c * KC;
      if (i === 0) bd += `M${x},${y}`;
      else if (tt === 17) bd += ` L${x - 10},${FLOOR - b[0][1] * KC - 0.38 * KC} C${x - 2},${FLOOR - b[0][1] * KC - 0.38 * KC} ${x - 2},${y} ${x + 8},${y}`;
      else bd += ` L${x},${y}`;
    });
    svg('path', { d: bd, fill: 'none', stroke: '#2e6f86', 'stroke-width': 1.4, 'stroke-dasharray': '4 4' }, sky);
    const bl = svg('text', { x: T(18) + 12, y: FLOOR - b[2][1] * KC - 8, class: 'sk-val it' }, sky);
    bl.textContent = 'only if Bedrock clears 80';
  }
  const c0 = pts[0][1];
  const l0 = svg('text', { x: T(14) + 8, y: FLOOR - c0 * KC - 8, class: 'sk-val' }, sky);
  l0.textContent = `cash ${fmt(c0)}M`;
  const p17 = pts.find(p => p[0] === 17), p16 = pts.find(p => p[0] === 16);
  if (p17[1] - p16[1] > 0.5) {
    const l = svg('text', { x: T(17) + 12, y: FLOOR - p17[1] * KC - 8, class: 'sk-val it' }, sky);
    l.textContent = `${fmt(p17[1])}M if we win`;
  }

  // the "now" line
  svg('line', { x1: T(NOW), x2: T(NOW), y1: 44, y2: FLOOR, stroke: '#e2552f', 'stroke-width': 1.4 }, sky);

  // gates: the promises of the season, each a staff standing at its turn
  // our projection sits right of the staff (vermilion, italic); the rival's estimate left (their ink)
  const gate = (t, lo, hi, need, title, sub, us, usLabel, rival, align, extra = {}) => {
    const x = T(t);
    const g = svg('g', { class: 'gate' }, sky);
    svg('line', { x1: x, x2: x, y1: GAUGE.top - 8, y2: FLOOR, stroke: '#1c2a30', 'stroke-width': 1.1 }, g);
    svg('line', { x1: x - 3.5, x2: x + 3.5, y1: GAUGE.top - 8, y2: GAUGE.top - 8, stroke: '#1c2a30', 'stroke-width': 1.1 }, g);
    // the bar the client sets
    const ny = gaugeY(need, lo, hi);
    svg('line', { x1: x - 12, x2: x + 12, y1: ny, y2: ny, stroke: '#1c2a30', 'stroke-width': 2.4 }, g);
    // us: projected, italic, vermilion; a span when uncertain
    const y0 = gaugeY(us[0], lo, hi), y1 = gaugeY(us[1], lo, hi);
    const ux = x + 7;
    if (Math.abs(y1 - y0) > 1) svg('rect', { x: ux - 2, y: Math.min(y0, y1), width: 4, height: Math.abs(y1 - y0), rx: 2, fill: '#e2552f' }, g);
    const yy = Math.abs(y1 - y0) > 1 ? (y0 + y1) / 2 : y1;
    svg('path', { d: `M${ux + 5},${yy} l10,-6 v12 z`, fill: extra.risk ? '#fff' : '#e2552f', stroke: '#e2552f', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, g);
    const ul = svg('text', { x: ux + 20, y: yy + 7, class: 'sk-us it' }, g);
    ul.textContent = usLabel;
    if (extra.usNote) { const un = svg('text', { x: ux + 20, y: yy + 24, class: 'sk-us-n it' }, g); un.textContent = extra.usNote; }
    // rival estimate: a band in their ink, with last turn's estimate as a ghost
    if (rival) {
      const ry0 = gaugeY(rival.v[0], lo, hi), ry1 = gaugeY(rival.v[1], lo, hi);
      if (rival.right) {
        const rx = x + 9;
        svg('rect', { x: rx - 3, y: ry1, width: 6, height: ry0 - ry1, rx: 3, fill: rival.col }, g);
        const rl = svg('text', { x: rx + 14, y: ry0 + 4, class: 'sk-rival it', fill: rival.col }, g);
        rl.textContent = rival.label;
        if (rival.sub) { const r2 = svg('text', { x: rx + 14, y: ry0 + 21, class: 'sk-rival-sub' }, g); r2.textContent = rival.sub; }
      } else {
      const rx = x - 7;
      if (rival.was) {
        const wy0 = gaugeY(rival.was[0], lo, hi), wy1 = gaugeY(rival.was[1], lo, hi);
        svg('rect', { x: rx - 3, y: wy1, width: 6, height: wy0 - wy1, rx: 3, fill: 'none', stroke: rival.col, 'stroke-opacity': 0.45, 'stroke-dasharray': '2 2' }, g);
        svg('path', { d: `M${rx - 10},${wy1 - 1} L${rx - 10},${ry1 + 3}`, stroke: rival.col, 'stroke-width': 1.2, 'stroke-opacity': 0.7 }, g);
        svg('path', { d: `M${rx - 13.5},${ry1 + 7} l3.5,-6 l3.5,6`, fill: 'none', stroke: rival.col, 'stroke-width': 1.2, 'stroke-opacity': 0.8 }, g);
      }
      svg('rect', { x: rx - 3, y: ry1, width: 6, height: ry0 - ry1, rx: 3, fill: rival.col }, g);
      const rl = svg('text', { x: rx - 20, y: ry1 + 5, class: 'sk-rival it', 'text-anchor': 'end', fill: rival.col }, g);
      rl.textContent = rival.label;
      if (rival.sub) { const r2 = svg('text', { x: rx - 20, y: ry1 + 22, class: 'sk-rival-sub', 'text-anchor': 'end' }, g); r2.textContent = rival.sub; }
      }
    }
    const anchor = align === 'end' ? 'end' : 'start';
    const tx = x + (align === 'end' ? 3.5 : -3.5);
    const tt = svg('text', { x: tx, y: GAUGE.top - 42, class: 'sk-gate', 'text-anchor': anchor }, g);
    tt.innerHTML = title;
    const st = svg('text', { x: tx, y: GAUGE.top - 21, class: 'sk-gate-sub', 'text-anchor': anchor }, g);
    st.innerHTML = sub;
    return g;
  };

  const v = o.vesper;
  gate(17, 66, 90, 80, 'Vesper Banks wind siting <tspan class="t">turn 17</tspan>', 'seabed and currents ≥ 80 · <tspan class="b">2.6M</tspan>', v.us, v.usLabel,
    { v: v.ab, was: [71, 76], col: '#2e2c63', label: 'Abyssal ≈ ' + Math.round((v.ab[0] + v.ab[1]) / 2), sub: 'up 6 since their 128 GPUs' }, 'end',
    { usNote: optKey === 'B' ? 'a coin toss' : '' });
  const h = o.halde;
  gate(18, 66, 90, 80, 'Halde shipping renewal <tspan class="t">turn 18</tspan>', 'Tidewatch ≥ 80 · <tspan class="b">0.31M a turn</tspan>', h.us, h.usLabel,
    h.rivalIn ? { v: [74, 78], col: '#2a8a6c', label: 'Tidewright bids', sub: 'with our own currents', right: true } : null, 'start',
    { risk: h.risk, usNote: h.risk ? 'renewal at risk' : '' });
  gate(22, 0, 60, 50, 'Corran cable route <tspan class="t">turn 22</tspan>', 'bathymetry ≥ 50 · <tspan class="b">1.4M</tspan>', [9, 14], '14',
    null, 'start', { usNote: 'no ship is going' });

  // small marks on the season
  const mark = (t, text, cls = '', lift = 0) => {
    const x = T(t);
    svg('circle', { cx: x, cy: FLOOR, r: 2.6, fill: cls.includes('opt') ? '#e2552f' : '#1c2a30' }, sky);
    svg('line', { x1: x, x2: x, y1: FLOOR, y2: FLOOR - 15 - lift, stroke: '#1c2a30', 'stroke-opacity': 0.35 }, sky);
    const m = svg('text', { x: x + 5, y: FLOOR - 7 - lift, class: 'sk-mark ' + cls }, sky);
    m.textContent = text;
  };
  mark(15, 'Kittiwake at sea');
  if (o.marks) for (const k in o.marks) { const [txt, lf] = o.marks[k].split('|'); mark(+k, txt, 'it opt', +(lf || 0)); }
  if (!o.marks || !o.marks[20]) mark(20, 'Bedrock v2 trained', '', 0);
}

// --- left of the sky: what just happened (the ebb)
const ident = el('div', 'ident');
ident.innerHTML = `
  <div class="co">${company.name}</div>
  <div class="co-s">${company.tierName} · tier ${company.tier} of 5 · reputation ${company.rep}</div>
  <div class="share">${company.share.map(s => `<i style="flex:${s.v};background:${s.col}"></i>`).join('')}</div>
  <div class="share-l"><span>Abyssal 41</span><span>Meridian 22</span><span class="us">us 15</span><span>Tidewright 9</span></div>`;
const ebb = el('div', 'ebb');
ebb.innerHTML = `
  <div class="ebb-h">Last month, as the tide went out</div>
  <div class="ebb-l"><b>+0.48M</b> in, <b>−0.61M</b> out <span>fleet 0.27 · GPU 0.22 · staff 0.12</span></div>
  <div class="ebb-l">Abyssal bought <b>128 GPUs</b>; spot price <b>+18%</b> in three turns</div>`;

// --- the turn marker at the top of the now-line
const turn = el('div', 'turn');
turn.innerHTML = `<div class="turn-n">Turn 14</div><div class="turn-s">of 36 · <i>slack water</i></div>`;

// ----------------------------------------------------------------- labels in the vista
const tags = [];
function tag(x, z, html, cls = '', dx = 0, dy = 0) {
  const [px, py] = proj(x, z);
  const t = el('div', 'tag ' + cls, html);
  t.style.left = (px + dx) + 'px'; t.style.top = (py + dy) + 'px';
  tags.push(t);
  return t;
}
tag(0.05, 1.02, 'Shelf North<span>well charted · 12 gliders</span>', 'region', -60, 40);
tag(-1.58, 3.35, 'Halde Strait<span>currents 54 · strong tides</span>', 'region', -40, -12);
const vTag = tag(0.78, 3.28, 'Vesper Banks<span class="kv">seabed 38 · currents 71</span><span>wind farm proposed</span>', 'region', -96, -62);
tag(4.9, 10.5, 'Corran Trench<span>bathymetry 9 · barely known</span>', 'region far', 6, -22);
tag(2.0, 26, 'Ember Ridge<span>opens at tier 3</span>', 'region far locked', -30, 14);
const pTag = tag(SURVEY_X(), 2.0, 'Petrel<span class="ps">4 of 8 lines</span>', 'ship', 40, -40);
tag(-0.3, 0.335, 'Kittiwake<span>in dock, 1 turn</span>', 'ship', 74, -40);
tag(4.1, 7.2, 'AUV-3<span>3,800 m, at its limit</span>', 'ship', 16, 26);
tag(2.2, 3.7, 'Abyssal ×2<span class="it">heading for the Banks</span>', 'ship rival', 40, -6);
tag(-0.98, 1.72, 'Tidewright', 'ship tw', 26, -24);
tag(0.3, 1.5, 'Meridian', 'ship mer', 34, -22);
tag(-1.12, 1.28, 'shipping lane · Halde alliance', 'client', 0, 4);
tag(6.6, 9.4, 'cable route', 'client', 4, -4);
function SURVEY_X() { return -1.86 + 4 * 0.075; }

// compute hall caption
const hall = el('div', 'hall');
hall.innerHTML = `<b>Compute hall</b> 48 owned · 16 leased<br><span class="sw t"></span>40 training <span class="sw s"></span>20 serving <span class="sw i"></span>4 idle`;

// ----------------------------------------------------------------- home: identity and the month
const home = el('div', 'home');
home.innerHTML = `
  <div class="month-h">This month<span>four things need you</span></div>
  <ul class="month">${pressures.map(p => `
    <li class="${p.state}${p.focus ? ' focus' : ''}"><em></em><b>${p.title}</b><span>${p.note}</span></li>`).join('')}
  </ul>
  <div class="orders">${pen(true)}${pen(false)}${pen(false)}
    <div><b>2 of 3 orders left</b><span>everything else runs on standing orders</span></div></div>`;

// ----------------------------------------------------------------- the fork
const fork = el('div', 'fork');
const glyph = {
  A: `<svg viewBox="0 0 40 40"><path d="M5 31 C 12 31, 14 14, 26 12" fill="none" stroke="currentColor" stroke-width="2"/><path d="M24 7 L33 11 L25 17 Z" fill="currentColor"/><circle cx="5" cy="31" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`,
  B: `<svg viewBox="0 0 40 40">${[0, 1, 2].map(r => [0, 1, 2].map(c => `<rect x="${6 + c * 10}" y="${6 + r * 10}" width="8" height="8" fill="${r * 3 + c < 5 ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.4" ${r * 3 + c >= 5 ? 'stroke-dasharray="2 1.5"' : ''}/>`).join('')).join('')}</svg>`,
  C: `<svg viewBox="0 0 40 40"><path d="M6 24 C 6 12, 20 12, 20 20 C 20 28, 34 28, 34 16" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6" cy="27" r="3" fill="currentColor"/><circle cx="34" cy="13" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`,
};
fork.innerHTML = `
  <div class="f-h">Vesper Banks wind siting</div>
  <div class="f-q">Abyssal is bidding. Our seabed and current models must both read 80 over the Banks by turn 17. Pays <b>2.6M</b>, then the maintenance.</div>
  <div class="f-ops">${['A', 'B', 'C'].map(k => {
    const o = options[k];
    return `<button class="op" data-k="${k}">
      <span class="op-k">${k}</span><span class="op-g">${glyph[k]}</span>
      <span class="op-t">${o.title}</span>
      <span class="op-l">${o.lines.map(([a, b, c]) => `<i class="${c}">${a} <em>${b}</em></i>`).join('')}</span>
      <span class="op-r"><em>${o.rival}</em></span>
    </button>`;
  }).join('')}</div>
  <div class="f-sign"><button class="sign">${pen(true, true)}<span class="sign-t">Sign A</span></button><span class="sign-n">uses one of your two orders · change it any time before the tide turns</span></div>`;

// leader from the fork to the Banks
const leader = svg('svg', { class: 'leader', width: 1920, height: 1080, viewBox: '0 0 1920 1080' }, ui);

// ----------------------------------------------------------------- release
const rel = el('div', 'release');
rel.innerHTML = `<div class="rel-line"><i></i></div><div class="rel-t"><span class="key">Space</span> hold to release the tide <b>→ turn 15</b></div>`;

el('div', 'sim', 'prototype · simulated data');

// ----------------------------------------------------------------- state
const glayer = el('div', 'glayer');
function ghostLabels(k) {
  glayer.innerHTML = '';
  const put = (x, z, html, cls, dx = 0, dy = 0) => {
    const [px, py] = proj(x, z);
    const e = el('div', 'gl ' + cls, html, glayer);
    e.style.left = (px + dx) + 'px'; e.style.top = (py + dy) + 'px';
  };
  if (k === 'A') {
    const a = PETREL_ROUTE[Math.floor(PETREL_ROUTE.length * 0.42)], b = PETREL_ROUTE[PETREL_ROUTE.length - 1];
    put(a[0], a[1], 'turn 15', 'lan', -24, 10);
    put(b[0], b[1], 'turn 16, on the Banks', 'lan', -64, 14);
    put(2.6, 4.95, '<span style="display:block;text-align:right;width:170px;margin-left:-190px">a third Abyssal vessel</span>', 'aby', 0, -12);
  } else if (k === 'B') {
    put(-0.52, 0.355, '+32 leased at spot', 'lan', 10, -40);
  } else if (k === 'C') {
    put(0.95, 2.95, 'Tidewright’s samples', 'tw', 0, -10);
    put(-0.25, 3.62, 'the trade: our Halde currents for their samples', 'tw', -120, -24);
  }
}
let current = 'A';
const ghost = document.getElementById('ghost').getContext('2d');
function setOption(k, pencil = false) {
  drawSky(k);
  renderGhost(ghost, k);
  ghostLabels(k);
  fork.querySelectorAll('.op').forEach(b => b.classList.toggle('on', b.dataset.k === k));
  const o = options[k];
  fork.querySelector('.sign-t').textContent = 'Sign ' + k;
  const kv = vTag.querySelector('.kv');
  kv.innerHTML = k === 'A' ? 'seabed 38 <i>→ 64</i> · currents 71' : k === 'C' ? 'seabed 38 <i>→ 61</i> · currents 71' : k === 'B' ? 'seabed 38 <i>· the rest inferred, not measured</i>' : 'seabed 38 · currents 71';
  pTag.querySelector('.ps').innerHTML = k === 'A' ? '4 of 8 lines <i class="lanc">· then leaves</i>' : '4 of 8 lines';
  // leader line from the fork heading to the Banks
  leader.innerHTML = '';
  const [bx, by] = proj(1.18, 2.42);
  svg('path', { d: `M1380,614 C 1330,608 ${bx + 70},${by + 20} ${bx},${by}`, fill: 'none', stroke: '#1c2a30', 'stroke-width': 1, 'stroke-opacity': 0.55 }, leader);
  svg('circle', { cx: bx, cy: by, r: 3, fill: '#1c2a30' }, leader);
}
fork.querySelectorAll('.op').forEach(b => {
  b.addEventListener('mouseenter', () => setOption(b.dataset.k));
  b.addEventListener('focus', () => setOption(b.dataset.k));
  b.addEventListener('click', () => { current = b.dataset.k; setOption(current); });
});
fork.querySelector('.f-ops').addEventListener('mouseleave', () => setOption(current));
setOption(current);

// ----------------------------------------------------------------- light interactivity
// signing spends an order; holding Space fills the release line (the Flood would follow)
let signed = false;
fork.querySelector('.sign').addEventListener('click', () => {
  signed = !signed;
  const pens = home.querySelectorAll('.orders .pen');
  pens[1].classList.toggle('on', signed);
  home.querySelector('.orders b').textContent = signed ? '1 of 3 orders left' : '2 of 3 orders left';
  const li = home.querySelector('.month li.focus');
  li.classList.toggle('signed', signed);
  li.querySelector('span').textContent = signed ? `signed: ${options[current].short.toLowerCase()}` : 'bid closes turn 17 · Abyssal is bidding';
  fork.querySelector('.sign-t').textContent = signed ? 'Signed ' + current : 'Sign ' + current;
});
let hold = null, fill = 0;
const bar = rel.querySelector('.rel-line i');
addEventListener('keydown', e => {
  if (e.code !== 'Space' || hold) return;
  e.preventDefault();
  hold = setInterval(() => { fill = Math.min(1, fill + 0.04); bar.style.width = (fill * 100) + '%'; if (fill >= 1) { clearInterval(hold); rel.classList.add('go'); } }, 30);
});
addEventListener('keyup', e => {
  if (e.code !== 'Space') return;
  clearInterval(hold); hold = null;
  if (fill < 1) { fill = 0; bar.style.width = '0%'; }
});
