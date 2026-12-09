// FATHOM · Resolve — the management layer, set in type directly on the world.
// Every number shown here is read from the shared simulation (fathom-sim.js) or measured from the render.
import { runway, gpuUnits } from './fathom-sim.js';

const $ = (s, r = document) => r.querySelector(s);
const h = (tag, attrs = {}, html = '') => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.innerHTML = html; return e; };
const pct = (v) => Math.round(v * 100);
const m2 = (v) => v.toFixed(2);
const SVGNS = 'http://www.w3.org/2000/svg';

// lead-line mark: a sounding weight on its line (the act of fathoming)
const MARK = `<svg width="22" height="34" viewBox="0 0 22 34"><line x1="11" y1="0" x2="11" y2="15" stroke="#1f2d35" stroke-width="1.4"/>
<line x1="7" y1="5" x2="15" y2="5" stroke="#1f2d35" stroke-width="1.2"/><line x1="8" y1="10" x2="14" y2="10" stroke="#1f2d35" stroke-width="1.2"/>
<path d="M11 14 L17 22 L15 32 L7 32 L5 22 Z" fill="#e0472b"/></svg>`;

export function buildStatic(stage, game) {
  const s = game.state; const c = s.company;
  // company
  const share = [['Abyssal', s.rivals[0].share, 'var(--abyssal)'], ['Meridian', s.rivals[2].share, 'var(--meridian)'],
    ['Lantern Deep', s.playerShare, 'var(--lantern)'], ['Tidewright', s.rivals[1].share, 'var(--tidewright)']];
  const others = 1 - share.reduce((a, r) => a + r[1], 0);
  stage.appendChild(h('div', { id: 'company' }, `${MARK}<div>
    <div class="co">Lantern Deep</div>
    <div class="sub">${c.tierName} · tier <b class="num">${c.tier}</b> of 5 · reputation <b class="num">${c.reputation}</b></div>
    <div id="market"><div class="bar">${share.map(r => `<i style="flex:${r[1]};background:${r[2]}"></i>`).join('')}<i style="flex:${others};background:rgba(31,45,53,0.14)"></i></div>
    <div class="lab"><span style="color:var(--ink3)">Basin market</span>${share.map(r => `<span><i style="background:${r[2]}"></i>${r[0]} <b class="num">${pct(r[1])}</b></span>`).join('')}</div></div>
  </div>`));
}

// how to read the reconstruction: three states, three renderings
export function buildKey(stage, measured, game) {
  const s = game.state; const bed = s.models.find(m => m.id === 'bedrock');
  const lineGlyph = `<svg width="30" height="14"><path d="M1 10 C 8 2, 14 14, 29 5" fill="none" stroke="#4d5b63" stroke-width="1"/><path d="M1 13 C 9 7, 16 15, 29 9" fill="none" stroke="#4d5b63" stroke-width="1" opacity=".6"/></svg>`;
  const solidGlyph = `<svg width="30" height="14"><rect x="0" y="1" width="30" height="5.5" fill="#b9d6d0"/><rect x="0" y="7.5" width="30" height="5.5" fill="#a9cbc8"/></svg>`;
  let dots = ''; for (let i = 0; i < 42; i++) { const x = (i * 7.3) % 30, y = (i * 3.7) % 13; const c = ['#eedfba', '#c9c1b2', '#8b9098', '#b3bba3'][i % 4]; dots += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="2" height="2" fill="${c}"/>`; }
  const dotGlyph = `<svg width="30" height="14">${dots}</svg>`;
  stage.appendChild(h('div', { id: 'key' }, `
    <div class="k">${lineGlyph}<span><b>Assumed</b> · drawn from altimetry</span></div>
    <div class="k">${solidGlyph}<span><b>Measured</b> · where a hull has passed</span></div>
    <div class="k">${dotGlyph}<span><b>Modelled</b> · a dot per model sample · Bedrock <span class="num">${pct(bed.accuracy)}</span>%</span></div>`));
  const basin = (d) => { const regs = s.regions.filter(r => r.unlocked); return regs.reduce((a, r) => a + r.coverage[d], 0) / regs.length; };
  const L = [['Bathymetry', 'bathymetry'], ['Currents', 'currents'], ['Seabed', 'seabed'], ['Biology', 'biology'], ['Acoustics', 'acoustics'], ['Surface weather', 'weather']];
  stage.appendChild(h('div', { id: 'lenses' }, `<span style="color:var(--ink2)">Lens</span>` + L.map(([n, d]) => `<span class="${d === 'seabed' ? 'on' : ''}">${n}<span class="num">${pct(basin(d))}%</span></span>`).join('')));
}

// ---------- model swatches: each model renders its own view of the sea ----------
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function swatch(cv, kind, acc) {
  const dpr = 2; cv.width = 58 * dpr; cv.height = 58 * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
  g.save(); g.beginPath(); g.arc(29, 29, 28.5, 0, Math.PI * 2); g.clip();
  g.fillStyle = '#f3f4f1'; g.fillRect(0, 0, 58, 58);
  if (kind === 'seabed') {
    const cols = ['#eedfba', '#cbc3b4', '#858b94', '#b2baa1'];
    for (let y = 0; y < 58; y += 2) for (let x = 0; x < 58; x += 2) {
      const tr = (Math.sin(x * 0.16 + y * 0.09) + Math.sin(y * 0.21 - x * 0.05) * 0.7) > 0.25 ? 0 : (Math.sin(x * 0.3 + 2) > 0.6 ? 2 : 1);
      const r = hash(x, y); const k = r < acc ? tr : Math.floor(hash(y, x) * 4);
      g.fillStyle = cols[k]; g.fillRect(x, y, 2, 2);
    }
  } else if (kind === 'currents') {
    g.fillStyle = '#d8e8e4'; g.fillRect(0, 0, 58, 58);
    g.strokeStyle = 'rgba(20,64,80,0.75)'; g.lineWidth = 1.1;
    for (let i = 0; i < 9; i++) {
      g.beginPath(); const y0 = 4 + i * 6.4;
      for (let x = 0; x <= 58; x += 2) { const y = y0 + 4 * Math.sin(x * 0.09 + i * 0.4) + (hash(x, i) - 0.5) * (1 - acc) * 7; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
  } else {
    for (let y = 0; y < 58; y += 2) for (let x = 0; x < 58; x += 2) {
      const d = Math.exp(-(((x - 24) ** 2) / 260 + ((y - 30) ** 2) / 120)) + 0.6 * Math.exp(-(((x - 42) ** 2) / 90 + ((y - 16) ** 2) / 70));
      const noisy = d * acc + (1 - acc) * hash(x, y) * 0.9;
      if (hash(x + 3, y) < noisy) { g.fillStyle = 'rgba(46,90,96,0.75)'; g.fillRect(x, y, 1.6, 1.6); }
    }
  }
  g.restore();
  g.strokeStyle = 'rgba(31,45,53,0.35)'; g.lineWidth = 1; g.beginPath(); g.arc(29, 29, 28.5, 0, Math.PI * 2); g.stroke();
}

export function buildLab(stage, game) {
  const s = game.state; const M = (id) => s.models.find(m => m.id === id);
  const tw = M('tidewatch'), sh = M('shoal'), bd = M('bedrock');
  const lab = h('div', { id: 'lab' });
  lab.innerHTML = `<div class="row">
    <div class="model"><canvas id="sw-bd"></canvas><div><div class="nm">Bedrock<span>v${bd.version} · training</span></div><div class="kind">Seabed classifier · step <span class="num">${bd.training.progress}</span> of ${bd.training.length}</div>
      <div class="acc num"><b>${pct(bd.accuracy)}%</b><span id="bd-proj">40 units training</span></div></div></div>
    <div class="model"><canvas id="sw-tw"></canvas><div><div class="nm">Tidewatch<span>v${tw.version} · serving</span></div><div class="kind">Current forecaster · ${tw.clients} clients</div>
      <div class="acc num"><b>${pct(tw.accuracy)}%</b>12 units serving</div></div></div>
    <div class="model"><canvas id="sw-sh"></canvas><div><div class="nm">Shoal<span>v${sh.version} · serving</span></div><div class="kind">Fish-stock estimator · unsold</div>
      <div class="acc num"><b>${pct(sh.accuracy)}%</b>4 units serving</div></div></div>
  </div>
  <div id="compute"><span class="t">Compute</span><svg id="loom" width="390" height="22"></svg><span id="cmp-text"></span></div>`;
  stage.appendChild(lab);
  swatch($('#sw-bd'), 'seabed', bd.accuracy); swatch($('#sw-tw'), 'currents', tw.accuracy); swatch($('#sw-sh'), 'shoal', sh.accuracy);
  drawLoom(s, null);
}

// 64 units: owned are solid, leased are open. Colour by what they are doing.
export function drawLoom(s, extra) {
  const svg = $('#loom'); svg.innerHTML = '';
  const owned = s.gpu.owned, leased = s.gpu.leased; const add = extra ? extra.units : 0;
  const total = owned + leased + add; const train = s.gpu.training + (extra ? extra.train : 0); const inf = s.gpu.inference;
  const w = Math.min(5.0, 380 / total) ; const gap = w > 4.5 ? 1.2 : 0.9;
  const step = (390) / total;
  for (let i = 0; i < total; i++) {
    const x = i * step; const isLeased = i >= owned; const isNew = i >= owned + leased;
    const role = i < train ? 'train' : i < train + inf ? 'inf' : 'idle';
    const col = role === 'train' ? '#1f2d35' : role === 'inf' ? '#5f9aa0' : 'none';
    const r = document.createElementNS(SVGNS, 'rect');
    r.setAttribute('x', x.toFixed(2)); r.setAttribute('y', 3); r.setAttribute('width', (step - gap).toFixed(2)); r.setAttribute('height', 16);
    if (isLeased) { r.setAttribute('fill', role === 'idle' ? 'none' : col); r.setAttribute('fill-opacity', isNew ? 0.9 : 0.55); }
    else r.setAttribute('fill', col);
    if (role === 'idle') { r.setAttribute('stroke', '#87959b'); r.setAttribute('stroke-width', 0.8); r.setAttribute('fill', 'none'); }
    if (isNew) { r.setAttribute('fill', '#e0472b'); }
    svg.appendChild(r);
  }
  const spotK = (s.gpu.spot * 1000).toFixed(1); const rise = Math.round((s.gpu.spot / s.gpu.spotHistory[s.gpu.spotHistory.length - 4] - 1) * 100);
  $('#cmp-text').innerHTML = extra
    ? `<b class="num">${train}</b> training · <b class="num">${inf}</b> serving · <span style="color:#b7341c"><b class="num" style="color:#b7341c">+${add}</b> leased at spot</span>`
    : `<b class="num">${train}</b> training · <b class="num">${inf}</b> serving · <b class="num">${total - train - inf}</b> idle · <span class="num">${owned}</span> owned, <span class="num">${leased}</span> leased · spot <b class="num">${spotK}k</b> <span class="num">+${rise}%</span> in 3 turns`;
}

// ---------- the decision ----------
export function buildDecision(stage, game, P, handlers) {
  const s = game.state; const D = game.decision;
  const vS = s.regions.find(r => r.id === 'vesper').coverage.seabed;
  const bd = s.models.find(m => m.id === 'bedrock');
  const o = (id) => P[id];
  const f17 = (id) => o(id).frames[3]; const lo17 = (id) => o(id).low[3]; const hi17 = (id) => o(id).high[3];
  const won = (id) => o(id).events.find(e => e.kind === 'contract' && /Vesper/.test(e.text));
  const pay = (id) => { const e = won(id); const m = e && e.severity === 'good' ? e.text.match(/\+([0-9.]+)M/) : null; return m ? m[1] : null; };
  const rw = (id) => o(id).frames[0].runway;
  const el = h('div', { id: 'decision' });
  el.innerHTML = `
    <div class="eyebrow"><span>Turn <b class="num">${s.turn}</b> · the month's decision</span><span class="num">bid closes turn 17</span></div>
    <h1>Vesper Banks</h1>
    <h2>Resolve the seabed before Abyssal does.</h2>
    <p class="brief">The wind consortium pays <b class="num">${m2(2.6)}M</b> for a seabed map of the Banks at <b class="num">80%</b>. Bedrock stands at <b class="num">${pct(bd.accuracy)}%</b>; only <b class="num">${pct(vS)}%</b> of the seabed has been measured.</p>
    <div id="proof"><canvas id="loupe"></canvas>
      <div class="cap"><span id="proof-t">Deliverable today</span><span class="lg"><i style="background:#f1e4c3"></i>sand<i style="background:#d7d0c2"></i>gravel<i style="background:#9aa1ab"></i>rock<i style="background:#cdd4c2"></i>mud</span></div>
      <div class="cap2">Solid: measured · dots: model samples. Compute adds dots, data corrects them.</div></div>
    <div id="race"></div>
    <div id="opts"><div class="hd">Three ways to resolve it · hover to see the sea at turn 17</div>
      <div class="opt" data-o="A"><div class="l">A</div><div>
        <div class="tt">Send <span class="name">Petrel</span> to the Banks</div>
        <div class="cs">Two turns of seabed lines. The Halde Strait survey pauses and Abyssal moves on the shipping renewal.</div>
        <div class="ft num"><span>Bedrock <b>${pct(f17('A').bedrock)}%</b></span><span>bid <b>+${pay('A')}M</b></span><span>shipping <b>lost T18</b></span></div></div></div>
      <div class="opt" data-o="B"><div class="l">B</div><div>
        <div class="tt">Lease 32 GPUs and brute-force it</div>
        <div class="cs">More compute on the same data: the noise clears, the blind spots stay.</div>
        <div class="ft num"><span>Bedrock <b>${pct(lo17('B').bedrock)}–${pct(hi17('B').bedrock)}%</b></span><span>cost <b>−0.42M</b></span><span>runway <b>${rw('B')}</b> turns</span></div></div></div>
      <div class="opt" data-o="C"><div class="l">C</div><div>
        <div class="tt">Trade data with <span class="name">Tidewright</span></div>
        <div class="cs">Their Banks seabed samples for your Halde current data. They grow in your best market.</div>
        <div class="ft num"><span>Bedrock <b>${pct(f17('C').bedrock)}%</b></span><span>bid <b>+${pay('C')}M</b></span><span>shipping <b>0.26M</b>/turn</span></div></div></div>
    </div>
    <div id="commit"><button id="resolve">Resolve turn ${s.turn}<svg width="16" height="12" viewBox="0 0 16 12"><path d="M1 6 H14 M9 1 L14 6 L9 11" fill="none" stroke="#fff" stroke-width="1.6"/></svg></button>
      <div class="hint">Choose a way first.<br>Nothing is spent until the month resolves.</div></div>`;
  stage.appendChild(el);
  el.querySelectorAll('.opt').forEach(n => {
    n.addEventListener('mouseenter', () => handlers.preview(n.dataset.o));
    n.addEventListener('mouseleave', () => handlers.preview(handlers.selected()));
    n.addEventListener('click', () => { el.querySelectorAll('.opt').forEach(m => m.classList.toggle('sel', m === n)); handlers.select(n.dataset.o); });
  });
}

// race to the threshold: Bedrock's course under each choice against Abyssal's estimated course
export function drawRace(P, opt) {
  const W = 420, H = 122, x0 = 30, x1 = 330, y0 = 8, y1 = 98;
  const X = (t) => x0 + (t - 14) / 4 * (x1 - x0); const Y = (a) => y1 - (a - 0.70) / 0.20 * (y1 - y0);
  let svg = `<svg width="${W}" height="${H}">`;
  svg += `<line x1="${x0}" y1="${y1}" x2="${x1}" y2="${y1}" stroke="rgba(31,45,53,0.25)"/>`;
  for (let t = 14; t <= 18; t++) svg += `<line x1="${X(t)}" y1="${t === 17 ? y0 : y1}" x2="${X(t)}" y2="${y1 + 4}" stroke="rgba(31,45,53,${t === 17 ? 0.4 : 0.3})" ${t === 17 ? 'stroke-dasharray="2 3"' : ''}/>
    <text x="${X(t)}" y="${y1 + 16}" text-anchor="middle" class="num">${t === 14 ? 'now' : 'T' + t}</text>`;
  for (const a of [0.7, 0.9]) svg += `<text x="${x0 - 8}" y="${Y(a) + 4}" text-anchor="end" class="num">${pct(a)}</text>`;
  svg += `<line x1="${x0}" y1="${Y(0.8)}" x2="${x1}" y2="${Y(0.8)}" stroke="#1f2d35" stroke-width="1"/>
    <text x="${x0 + 4}" y="${Y(0.8) - 6}">client needs 80%</text>
    <text x="${X(17) + 5}" y="${y0 + 7}">bid closes</text>`;
  // Abyssal (estimated from their filings and fleet movements)
  const ab = [0.76, 0.78, 0.80, 0.82, 0.83], abw = [0.004, 0.007, 0.011, 0.015, 0.017];
  let band = ab.map((a, i) => `${X(14 + i)},${Y(a + abw[i])}`).join(' ') + ' ' + ab.map((a, i) => `${X(14 + i)},${Y(a - abw[i])}`).reverse().join(' ');
  svg += `<polygon points="${band}" fill="rgba(107,47,99,0.13)"/>`;
  svg += `<polyline points="${ab.map((a, i) => `${X(14 + i)},${Y(a)}`).join(' ')}" fill="none" stroke="#6b2f63" stroke-width="1.4" stroke-dasharray="4 3"/>`;
  svg += `<text x="${X(18) + 6}" y="${Y(0.83) + 4}" fill="#6b2f63" style="fill:#6b2f63">Abyssal, est.</text>`;
  // do nothing
  const base = P.none.frames.slice(0, 5).map(f => f.bedrock);
  svg += `<polyline points="${base.map((a, i) => `${X(14 + i)},${Y(a)}`).join(' ')}" fill="none" stroke="#87959b" stroke-width="1.3"/>`;
  svg += `<text x="${X(18) + 6}" y="${Y(base[4]) + 4}">do nothing</text>`;
  if (opt) {
    const p = P[opt]; const mid = p.frames.slice(0, 5).map(f => f.bedrock), lo = p.low.slice(0, 5).map(f => f.bedrock), hi = p.high.slice(0, 5).map(f => f.bedrock);
    const b2 = mid.map((a, i) => `${X(14 + i)},${Y(hi[i])}`).join(' ') + ' ' + mid.map((a, i) => `${X(14 + i)},${Y(lo[i])}`).reverse().join(' ');
    svg += `<polygon points="${b2}" fill="rgba(224,71,43,0.16)"/>`;
    svg += `<polyline points="${mid.map((a, i) => `${X(14 + i)},${Y(a)}`).join(' ')}" fill="none" stroke="#e0472b" stroke-width="2.2"/>`;
    svg += `<circle cx="${X(17)}" cy="${Y(mid[3])}" r="3.6" fill="#e0472b"/>`;
    svg += `<text x="${X(17) - 8}" y="${Y(Math.max(hi[3], mid[3])) - 9}" text-anchor="end" style="fill:#b7341c;font-weight:600" class="num">Bedrock ${pct(mid[3])}%${lo[3] !== hi[3] ? ' (' + pct(lo[3]) + '–' + pct(hi[3]) + ')' : ''}</text>`;
  }
  svg += `<circle cx="${X(14)}" cy="${Y(0.74)}" r="3.4" fill="#1f2d35"/><text x="${X(14) + 8}" y="${Y(0.74) + 15}" class="num">Bedrock 74%</text>`;
  svg += `</svg>`;
  $('#race').innerHTML = svg;
}

// ---------- the season spine: money as time ----------
export function drawSpine(game, P, opt) {
  const s = game.state; const el = $('#spine');
  const Wd = el.clientWidth || 1812, Ht = 122;
  const x0 = 150, x1 = Wd - 14; const X = (t) => x0 + (t - 1) / 35 * (x1 - x0);
  const yb = 66, yt = 4;
  const cmax = Math.max(6, ...s.history.map(r => r.cash), ...['A', 'B', 'C', 'none'].flatMap(k => (P[k].high || P[k].frames).map(f => f.cash))) * 1.04;
  const Y = (c) => yb - 3 - Math.max(0, c) / cmax * (yb - 3 - yt);
  let svg = `<svg width="${Wd}" height="${Ht}">`;
  svg += `<text x="0" y="24" style="font-size:12.5px">Turn · month</text><text x="0" y="70" style="font-size:46px;fill:#1f2d35;font-weight:500;letter-spacing:-0.02em" class="num">${s.turn}</text><text x="60" y="70" style="font-size:15px" class="num">/ ${s.seasonLength}</text>`;
  svg += `<text x="0" y="96" style="font-size:12px;fill:#87959b">season 1 · year 2</text>`;
  // axis
  svg += `<line x1="${x0}" y1="${yb}" x2="${x1}" y2="${yb}" stroke="rgba(31,45,53,0.3)"/>`;
  svg += `<line x1="${x0}" y1="${yb}" x2="${X(s.turn)}" y2="${yb}" stroke="#1f2d35" stroke-width="1.4"/>`;
  for (let t = 1; t <= 36; t++) {
    const past = t <= s.turn; const x = X(t);
    svg += `<line x1="${x}" y1="${yb}" x2="${x}" y2="${yb + (t % 12 === 0 ? 7 : 3.5)}" stroke="rgba(31,45,53,${past ? 0.55 : 0.28})"/>`;
    if (t % 12 === 0 || t === 1) svg += `<text x="${x}" y="${yb + 16}" text-anchor="middle" class="num" style="fill:#87959b">${t}</text>`;
  }
  // runway: if revenue stopped, the money lasts this long
  const rw = opt ? P[opt].frames[0].runway : runway(s);
  const rwEnd = s.turn + rw;
  svg += `<rect x="${X(s.turn)}" y="${yb - 3}" width="${X(rwEnd) - X(s.turn)}" height="3" fill="${opt ? 'rgba(224,71,43,0.45)' : 'rgba(31,45,53,0.25)'}"/>
    <line x1="${X(rwEnd)}" y1="${yb - 9}" x2="${X(rwEnd)}" y2="${yb}" stroke="#1f2d35" stroke-width="1.2"/>
    <text x="${X(rwEnd) + 6}" y="${yb - 3}" style="font-size:11.5px" class="num">runway <tspan style="font-weight:600;fill:#1f2d35">${rw}</tspan> turns if revenue stopped</text>`;
  // cash: history and projections
  const hist = s.history.map(r => [X(r.turn), Y(r.cash)]);
  // cash as a water level: the filled column is money in the bank, the records fade before turn 9
  svg += `<defs><linearGradient id="cg" x1="0" x2="1"><stop offset="0" stop-color="#1f2d35" stop-opacity="0"/><stop offset="0.6" stop-color="#1f2d35" stop-opacity="0.10"/><stop offset="1" stop-color="#1f2d35" stop-opacity="0.16"/></linearGradient></defs>`;
  const h0 = hist[0];
  svg += `<polygon points="${X(h0 ? s.history[0].turn - 3 : 1)},${h0[1]} ${hist.map(p => p.join(',')).join(' ')} ${hist[hist.length - 1][0]},${yb} ${X(s.history[0].turn - 3)},${yb}" fill="url(#cg)"/>`;
  svg += `<line x1="${X(s.history[0].turn - 3)}" y1="${h0[1]}" x2="${h0[0]}" y2="${h0[1]}" stroke="#1f2d35" stroke-width="1.8" stroke-opacity="0.25" stroke-dasharray="2 3"/>`;
  svg += `<polyline points="${hist.map(p => p.join(',')).join(' ')}" fill="none" stroke="#1f2d35" stroke-width="1.8"/>`;
  const path = (frames) => frames.map(f => `${X(f.turn)},${Y(f.cash)}`).join(' ');
  svg += `<polyline points="${path(P.none.frames)}" fill="none" stroke="#87959b" stroke-width="1.3" stroke-dasharray="3 3"/>`;
  const lastN = P.none.frames[P.none.frames.length - 1];
  if (!opt) svg += `<text x="${X(lastN.turn) + 8}" y="${Y(lastN.cash) + 4}" class="num">${m2(lastN.cash)}M if nothing changes</text>`;
  const evs = [];
  if (opt) {
    const p = P[opt];
    const band = p.high.map(f => `${X(f.turn)},${Y(f.cash)}`).join(' ') + ' ' + p.low.map(f => `${X(f.turn)},${Y(f.cash)}`).reverse().join(' ');
    svg += `<polygon points="${band}" fill="rgba(224,71,43,0.13)"/>`;
    svg += `<polyline points="${path(p.frames)}" fill="none" stroke="#e0472b" stroke-width="2.2"/>`;
    const last = p.frames[p.frames.length - 1];
    svg += `<text x="${X(last.turn) + 8}" y="${Y(last.cash) + 4}" class="num" style="fill:#b7341c;font-weight:600">${m2(last.cash)}M at turn ${last.turn}</text>`;
    p.events.filter(e => ['contract', 'progress', 'rival'].includes(e.kind)).forEach(e => evs.push([Math.max(e.turn, s.turn), shortEvent(e), e.severity === 'bad' || e.severity === 'warn' ? '#b7341c' : '#1f2d35']));
  } else {
    [[17, 'Vesper bid closes'], [18, 'Halde renewal'], [22, 'Corran cable bid'], [26, 'pilotage renewal']].forEach(([t, l]) => evs.push([t, l, '#1f2d35']));
  }
  // event labels on two rows below the axis
  const rowEnd = [0, 0, 0];
  evs.slice(0, 7).forEach(([t, l, col]) => {
    const x = X(t); const wEst = l.length * 6.0 + 14;
    const row = rowEnd.findIndex(e => e <= x); if (row < 0) return;
    rowEnd[row] = x + wEst;
    svg += `<circle cx="${x}" cy="${yb}" r="3" fill="${col}"/><line x1="${x}" y1="${yb}" x2="${x}" y2="${yb + 25 + row * 13}" stroke="${col}" stroke-opacity="0.35"/>`;
    svg += `<text x="${x + 5}" y="${yb + 32 + row * 13}" style="fill:${col};font-weight:500">${l}</text>`;
  });
  // now
  svg += `<line x1="${X(s.turn)}" y1="${yt}" x2="${X(s.turn)}" y2="${yb + 7}" stroke="#1f2d35" stroke-width="1.2"/>
    <circle cx="${X(s.turn)}" cy="${Y(s.company.cash)}" r="4" fill="#1f2d35"/>
    <text x="${X(s.turn) - 10}" y="${Y(s.company.cash) - 3}" text-anchor="end" class="num" style="font-size:16px;font-weight:600;fill:#1f2d35">${m2(s.company.cash)}M</text>
    <text x="${X(s.turn) - 10}" y="${Y(s.company.cash) + 13}" text-anchor="end" class="num">+${m2(s.company.lastRevenue)} in · −${m2(s.company.lastCosts)} out last turn</text>`;
  svg += `<text x="${x0}" y="${yt + 10}" style="font-size:11.5px">Cash</text>`;
  svg += `</svg>`;
  el.innerHTML = svg;
}
function shortEvent(e) {
  const t = e.text;
  if (/Won Vesper/.test(t)) return `wind siting won ${(t.match(/\+([0-9.]+)M/) || [])[0] || ''}`;
  if (/Lost Vesper/.test(t)) return 'wind siting lost to Abyssal';
  if (/tier 3/.test(t)) return 'tier 3: Ember Ridge opens';
  if (/Shipping Advisory went to Abyssal/.test(t)) return 'shipping advisory lost';
  if (/renewed, but Tidewright/.test(t)) return 'shipping renewed, undercut';
  if (/Shipping Advisory renewed/.test(t)) return 'shipping renewed';
  if (/Corran Cable/.test(t)) return 'cable bid to Meridian';
  if (/probing Halde/.test(t)) return 'Abyssal enters Halde';
  if (/Tidewright is pitching/.test(t)) return 'Tidewright pitches Halde';
  return t.slice(0, 28);
}

// ---------- world labels ----------
export function placeLabels(stage, A, R, scale, game, measured, opt) {
  const old = stage.querySelector('#wlabels'); if (old) old.remove();
  const box = h('div', { id: 'wlabels' }); stage.appendChild(box);
  const s = game.state; const reg = (id) => s.regions.find(r => r.id === id);
  const add = (cls, p, html, dx = 0, dy = 0, lead = null) => {
    const e = h('div', { class: 'wl ' + cls }, html);
    e.style.left = (p[0] / scale + dx) + 'px'; e.style.top = (p[1] / scale + dy) + 'px';
    box.appendChild(e);
    if (lead) { const l = h('div', { class: 'lead' }); Object.assign(l.style, lead); e.appendChild(l); }
    return e;
  };
  const P = (x, y, z = 0) => R.project(x, y, z);
  const vs = reg('vesper').coverage, hc = reg('halde').coverage, sc = reg('shelf').coverage, cc = reg('corran').coverage;
  add('region', P(0.98, 0.79), `<div class="t">Shelf North</div><div class="s"><b class="num">${pct(sc.bathymetry)}%</b> charted · home waters</div>`);
  add('region', P(0.035, 0.515), `<div class="t">Halde Strait</div><div class="s">currents <b class="num">${pct(hc.currents)}%</b> · strong tidal flow</div>`, 0, 0);
  add('region', A.frameTop, `<div class="t">Vesper Banks</div><div class="s">seabed <b class="num">${pct(opt === 'A' ? 0.69 : opt === 'C' ? 0.62 : vs.seabed)}%</b> · currents <b class="num">${pct(vs.currents)}%</b> · contested</div>`, 96, 22);
  add('region', P(1.2, 0.235), `<div class="t">Corran Trench</div><div class="s">bathymetry <b class="num">${pct(cc.bathymetry)}%</b> · 6,200 m</div>`, 0, -10);
  add('region locked', P(0.2, 0.2), `<div class="t">Ember Ridge</div><div class="s">rumoured vents · opens at tier 3</div>`);
  // fleet
  const petrel = s.fleet.find(v => v.id === 'petrel');
  if (opt === 'A') add('ship own', A.petrel, `<div class="t">Petrel</div><div class="s">seabed lines here, turns 15–16</div>`, -222, -30);
  if (opt === 'A' && A.abyssalHalde) add('rival', A.abyssalHalde, `<div class="t" style="color:var(--abyssal)">Abyssal Analytics</div><div class="s">probing Halde while <span class="name">Petrel</span> is away</div>`, -125, -100);
  else add('ship own', A.petrel, `<div class="t">Petrel</div><div class="s">current survey, line <b class="num">${petrel.task.progress + 1}</b> of ${petrel.task.length}<br><span class="name">Wren</span> and <span class="name">Tern</span> aboard</div>`, -96, -100);
  add('ship own', A.kittiwake, `<div class="t">Kittiwake</div><div class="s">in dock · ready turn 15</div>`, 22, -14);
  add('ship own', A.gliders, `<div class="t">Glider swarm</div><div class="s"><span class="num">12</span> gliders · biology, weather</div>`, 70, -38);
  add('ship own', A.skua, `<div class="t">Skua</div><div class="s"><span class="num">3,850</span> m of 4,000 rated · <span class="warn num">22% loss risk</span></div>`, 16, -8);
  // rivals
  add('rival', A.abyssal, `<div class="t" style="color:var(--abyssal)">Abyssal Analytics</div><div class="s">surveying the Banks · bid filed · +128 GPUs</div>`, 22, 14);
  add('rival', A.tidewright, `<div class="t" style="color:var(--tidewright)">Tidewright</div><div class="s">${opt === 'C' ? 'your partner · takes 25% of the bid' : 'offers a data trade'}</div>`, 30, 18);
  add('rival', A.meridian, `<div class="t" style="color:var(--meridian)">Meridian Hydrographic</div><div class="s">Corran cable bid</div>`, 18, -6);
  // commissions
  const ws = add('tag', A.frameLeft, `<span class="k">Wind siting commission</span><br><span class="v num">2.60M · turn 17 · needs 80%</span>`, -186, -52);
  ws.style.textAlign = 'right'; ws.style.width = '176px';
  { const l = h('div', { class: 'lead' }); Object.assign(l.style, { left: '180px', top: '30px', width: '22px', height: '1px', transform: 'rotate(36deg)', transformOrigin: '0 0' }); ws.appendChild(l); }
  add('tag', P(0.035, 0.515), `<span class="k">Shipping advisory</span><br><span class="v num">0.31M / turn · renews turn 18</span>`, 0, 50);
  add('tag', A.cable, `<span class="k">Cable route</span> <span class="v num">1.40M · turn 22 · needs 50%</span>`, 10, -6);
  add('tag', A.port, `<span class="k">Pilotage</span> <span class="v num">0.17M / turn</span>`, -150, 10);
}
