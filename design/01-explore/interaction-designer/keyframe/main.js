// FATHOM · "Dead Reckoning" key frame (interaction-designer exploration)
// The season's future is the play surface: x is turns, y is the value chain
// from the seabed (bottom) up to cash (top). The present is a line you own.
// Data is simulated placeholder data from the shared brief.
import { STRATA, WEIGHTS } from './data.js';
import { f1 } from './util.js';
import { drawWater } from './water.js';
import { buildField, buildFront } from './field.js';

const state = { opt: 'A', hold: 0.2, committed: false };
const q = new URLSearchParams(location.search);
if (q.get('opt')) state.opt = q.get('opt');
if (q.get('hold')) state.hold = +q.get('hold');

// ---------------------------------------------------------------- layout
function layout(W, H, st) {
  const sx = W / 1920, sy = H / 1080, u = Math.min(sx, sy);
  const L = { W, H, sx, sy, u };
  L.matter = { x: 56 * sx, y: 104 * sy, w: Math.max(330, 392 * sx) };
  L.clear0 = L.matter.x + L.matter.w + 18 * sx;
  L.clear1 = L.clear0 + 150 * sx;
  L.nowX = Math.round(Math.max(W * 0.385, L.clear1 + 120 * sx));
  L.endT = 23.15;
  L.tw = (W - 26 * sx - L.nowX) / (L.endT - 14);
  L.ptw = L.tw * 0.62;
  L.x = t => (t >= 14 ? L.nowX + (t - 14) * L.tw : L.nowX - (14 - t) * L.ptw);
  const ex = st.opt === 'B';
  L.expand = ex;
  L.ruler = 84 * sy;
  L.cash = { top: 110 * sy, bot: 166 * sy, max: 8 };
  L.gutter = { top: 178 * sy, bot: 216 * sy };
  L.models = { top: 224 * sy, bot: 382 * sy };
  L.compute = ex ? { top: 392 * sy, bot: 520 * sy } : { top: 392 * sy, bot: 414 * sy };
  L.water = (ex ? 532 : 428) * sy;
  const wt = WEIGHTS[st.opt];
  const rest = H - L.water, wsum = STRATA.reduce((a, s) => a + wt[s.key], 0);
  let y = L.water;
  L.strata = {};
  for (const s of STRATA) {
    const h = rest * wt[s.key] / wsum;
    L.strata[s.key] = { ...s, top: y, bot: y + h, h };
    y += h;
  }
  L.yCash = c => L.cash.bot - (c / L.cash.max) * (L.cash.bot - L.cash.top);
  L.yAcc = a => L.models.bot - ((a - 62) / 26) * (L.models.bot - L.models.top);
  L.yKnow = (k, pct) => { const s = L.strata[k]; const pad = s.h * 0.1; return s.top + pad + (pct / 100) * (s.h - 2 * pad); };
  L.yTrack = (k, f) => { const s = L.strata[k]; return s.top + s.h * f; };
  L.horizonT = 21.2; // tier 2 forecasts eight turns ahead; beyond that, haze
  // where things ride inside their stratum
  L.PF = { vesper: 0.27, halde: 0.47, abyssal: 0.64, postV: 0.1, postH: 0.08, kitti: 0.74, meridian: 0.92, tidewright: 0.86, auv3: 0.74, abyCorran: 0.3 };
  return L;
}

// ---------------------------------------------------------------- the open matter
const glyphA = `<svg viewBox="-16 -14 34 26"><path d="M-14,-2 L5,-2 Q8,-2.6 10,-6 L-13.4,-5 Q-15,-3.6 -14,-2Z" fill="currentColor"/><path d="M-2,-5.2 L4.6,-5.6 L4.8,-9.6 L-0.8,-9.6Z" fill="currentColor"/><path d="M-8,2 C-2,2 2,2 4,6 C6,10 8,10 12,10" fill="none" stroke="#b4650f" stroke-width="1.6" stroke-dasharray="2.4 2"/></svg>`;
const glyphB = (() => {
  let s = '<svg viewBox="-16 -12 34 24">';
  for (let c = 0; c < 8; c++) for (let r = 0; r < 3; r++) {
    const x = -14 + c * 3.6, y = -8 + r * 6.2;
    s += c < 4 ? `<rect x="${x}" y="${y}" width="2.2" height="5" rx="0.6" fill="currentColor"/>` : `<rect x="${x + 0.4}" y="${y + 0.4}" width="1.4" height="4.2" rx="0.5" fill="none" stroke="#b4650f" stroke-width="0.9"/>`;
  }
  return s + '</svg>';
})();
const glyphC = `<svg viewBox="-16 -12 34 24"><path d="M-12,-3 C-8,-10 2,-10 6,-4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.4,-6.4 L6.4,-3.6 L8.4,-7.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M12,3 C8,10 -2,10 -6,4" fill="none" stroke="#1f7699" stroke-width="1.6"/><path d="M-3.4,6.4 L-6.4,3.6 L-8.4,7.2" fill="none" stroke="#1f7699" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const knot = p => {
  const d = 'M0,0 C5,-9 15,-9 15,0 C15,9 5,9 0,0 C-5,-9 -15,-9 -15,0 C-15,9 -5,9 0,0';
  return `<svg viewBox="-18 -11 36 22"><path d="${d}" fill="none" stroke="rgba(246,243,234,0.26)" stroke-width="2.2"/><path d="${d}" fill="none" stroke="#f2b458" stroke-width="2.4" stroke-linecap="round" pathLength="100" stroke-dasharray="${f1(p * 100)} 100"/></svg>`;
};
const OPT_TEXT = {
  A: { t: 'Send Petrel to the banks', d: 'Two turns of seabed survey. The strait survey waits.',
       ledger: [['gain', 'Bedrock reaches <b>84%</b>, a turn before Abyssal'], ['gain', 'The banks charted <b>38 to 72%</b>'], ['cost', 'Tidewatch dips to <b>79%</b> at renewal'], ['cost', 'Strait survey ends on <b>20</b>, not 18']] },
  B: { t: 'Buy the accuracy', d: 'Lease 32 GPUs at spot and retrain on what we have.',
       ledger: [['cost', 'Bedrock lands <b>79 to 82%</b>, uncertain'], ['cost', 'Runway falls to <b>5 turns</b>'], ['cost', 'Abyssal can outspend us here'], ['gain', 'Petrel and the strait untouched']] },
  C: { t: 'Trade with Tidewright', d: 'Our strait currents for their Vesper samples.',
       ledger: [['gain', 'Bedrock reaches <b>83%</b>, cheaply'], ['gain', 'Renewal safe, Petrel stays'], ['cost', 'Fee <b>1.95M</b>, not 2.6M'], ['cost', 'Tidewright grows in <b>our best market</b>']] },
};
function buildMatter(st) {
  const mk = (o, g) => {
    const on = st.opt === o, T = OPT_TEXT[o];
    const led = on ? `<div class="ledger">${T.ledger.map(([k, s]) => `<svg class="m" viewBox="0 0 10 10">${k === 'gain' ? '<circle cx="5" cy="5" r="3.4" fill="#e2902a"/>' : '<path d="M1.8,5 L8.2,5" stroke="#cc4429" stroke-width="2" stroke-linecap="round"/>'}</svg><span class="${k}">${s}</span>`).join('')}</div>` : '';
    return `<li class="opt${on ? ' on' : ''}" data-opt="${o}"><div class="g" style="color:${on ? '#1c2a2c' : '#4c5c5c'}">${g}</div><div class="t">${T.t}</div><div class="d">${T.d}</div>${led}</li>`;
  };
  const verb = { A: 'Hold to send Petrel', B: 'Hold to lease', C: 'Hold to sign the trade' }[st.opt];
  return `
    <div class="kick"><span class="dot"></span>Open matter · 1 of 3 this turn</div>
    <h1>Win Vesper Banks before Abyssal does</h1>
    <p class="brief">The wind consortium picks its surveyor on <b>turn 17</b>. It wants Bedrock and Tidewatch both at <b>80%</b> over the banks, and pays <b>2.6M</b> plus upkeep.</p>
    <ul class="opts">${mk('A', glyphA)}${mk('B', glyphB)}${mk('C', glyphC)}</ul>
    <div class="commit"><button id="hold" type="button">${knot(st.committed ? 1 : st.hold)}<span>${st.committed ? 'Course set' : verb}</span></button>
    <div class="hint">${st.committed ? 'Inked into the plan.<br>Nothing runs until you say so.' : 'Ink runs into the future<br>while you hold. <kbd>Space</kbd>'}</div></div>`;
}
function buildAgenda(st) {
  return `<div class="ag-h">This turn</div>
    <ol>
      <li class="cur"><i></i><span>Vesper Banks bid</span><em>${st.committed ? 'set' : 'open'}</em></li>
      <li><i></i><span>Kittiwake out of the yard</span><em>open</em></li>
      <li><i></i><span>AUV-3 at its depth limit</span><em>open</em></li>
    </ol>
    <div class="run${st.committed ? ' ready' : ''}"><span>Run to the next fix</span><b>turn 15</b></div>`;
}

// ---------------------------------------------------------------- render
const $ = s => document.querySelector(s);
let L;
function render() {
  const W = innerWidth, H = innerHeight;
  L = layout(W, H, state);
  const uu = Math.max(Math.min(L.sx, L.sy), 0.74);
  document.documentElement.style.setProperty('--u', `${uu}px`);
  const m = $('#matter');
  Object.assign(m.style, { left: `${L.matter.x}px`, top: `${L.matter.y}px`, width: `${L.matter.w}px` });
  $('#ident').style.left = `${L.matter.x}px`;
  const ag = $('#agenda');
  Object.assign(ag.style, { left: `${L.matter.x}px`, width: `${L.matter.w}px` });
  drawWater($('#water'), L, state);
  const field = $('#field');
  field.setAttribute('viewBox', `0 0 ${W} ${H}`);
  field.innerHTML = buildField(L, state);
  const front = $('#front');
  front.setAttribute('viewBox', `0 0 ${W} ${H}`);
  front.innerHTML = buildFront(L, state);
  $('#ident').innerHTML = `<svg class="mark" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.4" fill="none" stroke="#1c2a2c" stroke-width="1.6"/><path d="M12,4.6 C15.6,9 16.4,11.6 16.4,13.6 C16.4,16.4 14.4,18.4 12,18.4 C9.6,18.4 7.6,16.4 7.6,13.6 C7.6,11.6 8.4,9 12,4.6Z" fill="#e2902a"/><path d="M12,11 C13.4,12.8 13.8,13.8 13.8,14.6 C13.8,15.8 13,16.6 12,16.6 C11,16.6 10.2,15.8 10.2,14.6 C10.2,13.8 10.6,12.8 12,11Z" fill="#fbf1dc"/></svg><span class="co">Lantern Deep</span><span class="meta"><b>Regional operator</b>, tier 2 of 5 · reputation <b>62</b> · turn <b>14</b> of 36</span>`;
  m.innerHTML = buildMatter(state);
  ag.innerHTML = buildAgenda(state);
  placeBeads();
  wire();
}

// beads mark the ink front on each thread being committed
function placeBeads() {
  if (state.hold <= 0 || state.committed) return;
  const inkT = 14 + state.hold * (L.horizonT - 14);
  const inkX = L.x(inkT);
  const field = $('#field');
  const NS = 'http://www.w3.org/2000/svg';
  // the front itself
  const fr = document.createElementNS(NS, 'g');
  const w = 70 * L.sx;
  fr.innerHTML = `<defs><linearGradient id="inkfront" x1="0" x2="1"><stop offset="0" stop-color="#e2902a" stop-opacity="0"/><stop offset="0.86" stop-color="#e2902a" stop-opacity="0.13"/><stop offset="1" stop-color="#e2902a" stop-opacity="0.0"/></linearGradient></defs>
    <rect x="${inkX - w}" y="${L.ruler + 16 * L.sy}" width="${w + 4}" height="${L.H}" fill="url(#inkfront)"/>
    <line x1="${inkX}" x2="${inkX}" y1="${L.ruler + 16 * L.sy}" y2="${L.H}" stroke="#b4650f" stroke-opacity="0.42" stroke-width="1" stroke-dasharray="2 3"/>
    <text x="${inkX + 7}" y="${L.ruler + 32 * L.sy}" font-size="${12.5 * Math.max(L.u, 0.8)}" fill="#b4650f">inking to turn ${inkT.toFixed(1)}</text>`;
  field.insertBefore(fr, field.firstChild.nextSibling);
  field.querySelectorAll('[data-bead]').forEach(p => {
    const len = p.getTotalLength();
    const a = p.getPointAtLength(0), b = p.getPointAtLength(len);
    if (inkX < a.x || inkX > b.x) return;
    let lo = 0, hi = len;
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (p.getPointAtLength(mid).x < inkX) lo = mid; else hi = mid; }
    const pt = p.getPointAtLength(lo);
    const ring = document.createElementNS(NS, 'circle');
    ring.setAttribute('cx', pt.x); ring.setAttribute('cy', pt.y); ring.setAttribute('r', 7 * Math.max(L.u, 0.8));
    ring.setAttribute('fill', '#e2902a'); ring.setAttribute('fill-opacity', '0.18');
    field.appendChild(ring);
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y); c.setAttribute('r', 3.4 * Math.max(L.u, 0.8));
    c.setAttribute('fill', '#b4650f'); c.setAttribute('stroke', '#fbf3e2'); c.setAttribute('stroke-width', '1.4');
    field.appendChild(c);
  });
}

let anim = 0;
function animateHold(dir) {
  cancelAnimationFrame(anim);
  const t0 = performance.now(), h0 = state.hold;
  const step = now => {
    state.hold = dir > 0 ? Math.min(1, h0 + (now - t0) / 1200) : Math.max(0, h0 - (now - t0) / 450);
    if (state.hold >= 1) { state.committed = true; document.body.classList.add('done'); render(); return; }
    render();
    if ((dir > 0 && state.hold < 1) || (dir < 0 && state.hold > 0)) anim = requestAnimationFrame(step);
  };
  anim = requestAnimationFrame(step);
}
function wire() {
  document.querySelectorAll('.opt').forEach(el => el.addEventListener('click', () => {
    if (state.committed) return;
    cancelAnimationFrame(anim);
    state.opt = el.dataset.opt; state.hold = 0; render();
  }));
  const b = $('#hold');
  b.onmousedown = () => { if (!state.committed) animateHold(1); };
  b.onmouseup = () => { if (!state.committed) animateHold(-1); };
}
addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && !state.committed) { e.preventDefault(); animateHold(1); } });
addEventListener('keyup', e => { if (e.code === 'Space' && !state.committed) animateHold(-1); });
addEventListener('keydown', e => { if (['KeyA', 'KeyB', 'KeyC'].includes(e.code) && !state.committed) { state.opt = e.code.slice(3); state.hold = 0; render(); } });
addEventListener('resize', render);
window.__fathom = { state, render };
render();
document.fonts.ready.then(render);
