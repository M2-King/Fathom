// The plan: pull back from the section and the basin lies below you. Every section is a
// cut along the lantern's beam; here you swing that beam, choose where to cut, and push
// back in. What the company has measured is crisp; what it has not is the smooth guess
// everyone shares, with candidate isobaths breathing over it.
import { P, SEDIMENT } from './palette.js';
import { rgba, clamp, lerp, smooth, ease, mix, ramp, fbm, pct, fmtM } from './util.js';
import { WORLD, HOME, REGIONS, REGION, ELEV, PRIOR, GW, GH, SITES, GRABS, ABYSSAL_SWATHS, MERIDIAN_GRID, DEFAULT_ANGLE, beam, beamPoint, spans, angleThrough, regionAt, elevAt } from './world.js';
import * as A from './adapter.js';
import { Labels } from './labels.js';

const MK = 3.5, MX = 50, MY = 15; // logical plan px per km, offsets
const LX = (x) => MX + x * MK, LY = (y) => MY + y * MK;
const WX = (lx) => (lx - MX) / MK, WY = (ly) => (ly - MY) / MK;
const DEPTH = [[0, '#cfeee6'], [25, P.shallow], [180, P.mid], [900, P.deep], [3000, P.abyss], [6000, P.haze]];
const LEVELS = [25, 50, 100, 200, 500, 1000, 1500, 2000, 2500, 3000];
const HOME_BEAM = beam(DEFAULT_ANGLE);
const HOME_SPANS = spans(HOME_BEAM);
const onHome = (id, f) => { const sp = HOME_SPANS.find(s => s.id === id); return sp ? beamPoint(HOME_BEAM, lerp(sp.s0, sp.s1, f)) : { x: REGION[id].cx, y: REGION[id].cy }; };
const ANG_MIN = -1.3, ANG_MAX = 1.3;

function bil(F, x, y) {
  const fx = clamp(x, 0, GW - 1.001), fy = clamp(y, 0, GH - 1.001); const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * GW + i;
  return (F[k] * (1 - u) + F[k + 1] * u) * (1 - v) + (F[k + GW] * (1 - u) + F[k + GW + 1] * u) * v;
}
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const DEPTH_RGB = DEPTH.map(([d, h]) => [d, hex(h)]);
function depthRGB(d) {
  for (let i = 1; i < DEPTH_RGB.length; i++) if (d <= DEPTH_RGB[i][0]) { const [d0, c0] = DEPTH_RGB[i - 1], [d1, c1] = DEPTH_RGB[i]; const t = (d - d0) / (d1 - d0); return [c0[0] + (c1[0] - c0[0]) * t, c0[1] + (c1[1] - c0[1]) * t, c0[2] + (c1[2] - c0[2]) * t]; }
  return DEPTH_RGB[DEPTH_RGB.length - 1][1];
}

// marching squares over a grid field; emits segments for one level into a path
function isoPath(g, F, level, keep) {
  for (let j = 0; j < GH - 1; j++) for (let i = 0; i < GW - 1; i++) {
    const k = j * GW + i; const a = F[k], b = F[k + 1], c = F[k + GW + 1], d = F[k + GW];
    const ca = a > level, cb = b > level, cc = c > level, cd = d > level;
    const idx = (ca ? 8 : 0) | (cb ? 4 : 0) | (cc ? 2 : 0) | (cd ? 1 : 0); if (idx === 0 || idx === 15) continue;
    if (keep && !keep(i, j)) continue;
    const e = [];
    const t = (p, q) => (level - p) / (q - p);
    if (ca !== cb) e.push([i + t(a, b), j]);
    if (cb !== cc) e.push([i + 1, j + t(b, c)]);
    if (cd !== cc) e.push([i + t(d, c), j + 1]);
    if (ca !== cd) e.push([i, j + t(a, d)]);
    for (let q = 0; q + 1 < e.length; q += 2) { g.moveTo(LX(e[q][0]), LY(e[q][1])); g.lineTo(LX(e[q + 1][0]), LY(e[q + 1][1])); }
  }
}

export class Plan {
  constructor(cv, labRoot, app, api) {
    this.cv = cv; this.g = cv.getContext('2d'); this.app = app; this.api = api; this.labels = new Labels(labRoot);
    this.view = { k: 1, ox: 0, oy: 0, W: 1920, H: 1080, dpr: 1 }; this.key = null; this.lens = null; this.fold = null; this.drag = null; this.hoverRegion = null;
    this.bindInput();
  }
  resize(view) {
    this.view = view; this.cv.width = Math.round(view.W * view.dpr); this.cv.height = Math.round(view.H * view.dpr);
    this.cv.style.width = view.W + 'px'; this.cv.style.height = view.H + 'px'; this.labelsDirty = true;
  }
  show(app) { this.app = app; this.fold = null; this.ensure(); this.labelsDirty = true; }
  hide() { this.labels.hideAll(); }
  setLens(l) { this.lens = l; this.labelsDirty = true; }

  // ---- static layers, rebuilt when the company's knowledge changes ----
  ensure() {
    const s = this.app.game.state;
    const key = s.turn + '|' + s.regions.map(r => Object.values(r.coverage).map(v => v.toFixed(3)).join(',')).join(';');
    if (key === this.key) return; this.key = key;
    // knowledge field K from our measured soundings (1 km grid)
    const K = new Float32Array(GW * GH); const R = 3.2, RR = 2 * R * R, rad = Math.ceil(R * 2.6);
    for (const r of s.regions) {
      const sites = SITES[r.id]; if (!sites) continue; const n = Math.round(r.coverage.bathymetry * sites.length);
      for (let q = 0; q < n; q++) { const p = sites[q]; const ci = Math.round(p.x), cj = Math.round(p.y);
        for (let j = Math.max(0, cj - rad); j <= Math.min(GH - 1, cj + rad); j++) for (let i = Math.max(0, ci - rad); i <= Math.min(GW - 1, ci + rad); i++) { const d2 = (i - p.x) ** 2 + (j - p.y) ** 2; K[j * GW + i] += Math.exp(-d2 / RR) * 0.9; } }
    }
    for (let k = 0; k < K.length; k++) K[k] = 1 - Math.exp(-K[k]);
    // the displayed seabed: truth where measured, the shared smooth guess where not
    const D = new Float32Array(GW * GH);
    for (let k = 0; k < D.length; k++) { const e = ELEV[k]; D[k] = e > 0 ? e : lerp(Math.min(0, PRIOR[k]), e, K[k]); }
    // candidate seabeds where we have not measured: the guess, perturbed within its doubt
    const know = {}; for (const r of s.regions) know[r.id] = A.regionKnowledge(s, r.id);
    const C = [0, 1, 2].map(m => { const F = new Float32Array(GW * GH);
      for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i; const e = ELEV[k]; if (e > 0) { F[k] = e; continue; }
        const pd = Math.max(0, -PRIOR[k]); const r = regionAt(i, j); const sd = A.bathySigma(pd, r && know[r.id] != null ? know[r.id] : 0);
        F[k] = D[k] - (1 - K[k]) * sd * 1.6 * fbm(i / 16, j / 16, 3, 71 + m * 13); }
      return F; });
    this.K = K; this.D = D; this.C = C;
    this.base = this.renderBase(); this.cands = C.map(F => this.renderIso(F, true));
    this.labelsDirty = true;
  }
  renderBase() {
    const W = 960, H = 540; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const img = g.createImageData(W, H); const px = img.data; const { D, K } = this;
    const land = hex(P.land), landS = hex(P.landShade), haze = hex('#e2e4ec'), paper = hex('#ece6da');
    const L = [-0.62, -0.62, 0.48];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const wx = WX(x * 2 + 1), wy = WY(y * 2 + 1); const o = (y * W + x) * 4; let col;
      if (wx < 0 || wy < 0 || wx > WORLD.W || wy > WORLD.H) { col = paper; }
      else {
        const e = bil(D, wx, wy);
        const gx = bil(D, wx + 0.6, wy) - bil(D, wx - 0.6, wy), gy = bil(D, wx, wy + 0.6) - bil(D, wx, wy - 0.6);
        if (e > 0) { const z = 0.02; const nx = -gx * z, ny = -gy * z; const nl = Math.hypot(nx, ny, 1); const sh = (nx * L[0] + ny * L[1] + L[2]) / nl - 0.48;
          col = [0, 1, 2].map(i => land[i] + (sh < 0 ? (landS[i] - land[i]) * Math.min(0.8, -sh * 1.4) : (255 - land[i]) * Math.min(0.5, sh * 0.9)));
        } else {
          const d = -e; const k = bil(K, wx, wy); const z = 0.016; const nx = gx * z, ny = gy * z; const nl = Math.hypot(nx, ny, 1); const sh = (nx * L[0] + ny * L[1] + L[2]) / nl - 0.48;
          let c0 = depthRGB(d); const amp = 0.22 + 0.78 * k;
          c0 = c0.map(v => sh > 0 ? v + (255 - v) * Math.min(0.6, sh * 1.3 * amp) : v * (1 + Math.max(-0.35, sh * 0.9 * amp)));
          const fog = (1 - k) * 0.28; col = c0.map((v, i) => v + (haze[i] - v) * fog);
        }
      }
      px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    // full-res base with vectors
    const B = document.createElement('canvas'); B.width = 1920; B.height = 1080; const b = B.getContext('2d');
    b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'high'; b.drawImage(c, 0, 0, 1920, 1080);
    // measured isobaths: crisp where we know
    b.save(); b.lineWidth = 0.8;
    for (const lv of LEVELS) { b.beginPath(); isoPath(b, D, -lv, (i, j) => K[j * GW + i] > 0.55); b.strokeStyle = rgba(P.ink2, lv % 500 === 0 ? 0.3 : 0.17); b.stroke(); }
    b.restore();
    // the chart's neat line
    b.save(); b.strokeStyle = rgba(P.ink, 0.45); b.lineWidth = 1; b.strokeRect(LX(0) + 0.5, LY(0) + 0.5, WORLD.W * MK - 1, WORLD.H * MK - 1); b.restore();
    // the coast
    b.save(); b.beginPath(); isoPath(b, ELEV, 0); b.strokeStyle = rgba(P.ink, 0.55); b.lineWidth = 1.1; b.stroke(); b.restore();
    return B;
  }
  renderIso(F, candidate) {
    const B = document.createElement('canvas'); B.width = 1920; B.height = 1080; const b = B.getContext('2d'); const K = this.K;
    b.lineWidth = 1.1; b.strokeStyle = rgba('#ffffff', 0.85);
    for (const lv of [100, 200, 500, 1000, 2000, 3000]) { b.beginPath(); isoPath(b, F, -lv, (i, j) => K[j * GW + i] < 0.5 && ELEV[j * GW + i] < 0); b.stroke(); }
    return B;
  }

  // ---- input: swing the beam, choose a section, push in ----
  toLogical(e) { const v = this.view; return { x: (e.clientX - v.ox) / v.k, y: (e.clientY - v.oy) / v.k }; }
  bindInput() {
    const cv = this.cv;
    cv.addEventListener('pointerdown', (e) => { if (this.fold) return; const p = this.toLogical(e); cv.setPointerCapture(e.pointerId);
      const hull = this.hullAt(p); if (hull) { this.drag = { x: p.x, y: p.y, moved: false, hull, at: p }; return; }
      this.drag = { x: p.x, y: p.y, moved: false }; });
    cv.addEventListener('pointermove', (e) => {
      const p = this.toLogical(e); const wx = WX(p.x), wy = WY(p.y);
      const r = elevAt(wx, wy) > 0 ? null : regionAt(wx, wy); const hr = r ? r.id : null; if (hr !== this.hoverRegion) { this.hoverRegion = hr; }
      const hov = !this.drag && this.hullAt(p); cv.style.cursor = this.drag ? 'grabbing' : hov ? (this.canSail(hov) ? 'grab' : 'not-allowed') : 'grab';
      if (!this.drag) return; if (Math.hypot(p.x - this.drag.x, p.y - this.drag.y) > 5) this.drag.moved = true;
      if (this.drag.hull) { this.drag.at = p; this.drag.region = hr; this.labelsDirty = true; return; }
      if (this.drag.moved) this.swing(Math.atan2(wy - HOME.y, wx - HOME.x));
    });
    cv.addEventListener('pointerup', (e) => {
      const d = this.drag; this.drag = null; if (!d) return;
      if (d.hull) { this.labelsDirty = true; if (d.moved && d.region) this.assign(d.hull, d.region); else if (!d.moved) this.api.toast(this.hullNote(d.hull)); return; }
      if (!d.moved) { const wx = WX(d.x), wy = WY(d.y); const r = elevAt(wx, wy) > 0 ? null : regionAt(wx, wy); if (r) this.swing(angleThrough(r.id)); }
      this.labelsDirty = true;
    });
    cv.addEventListener('dblclick', () => this.pushIn());
    cv.addEventListener('wheel', (e) => { e.preventDefault(); if (e.deltaY < 0) this.pushIn(); }, { passive: false });
  }
  swing(a) { a = clamp(a, ANG_MIN, ANG_MAX); this.api.setAngle(a); this.labelsDirty = true; }
  // ---- drag a hull to a region: the order the sim calls assign ----
  hullAt(p) { const s = this.app.game.state; for (const v of s.fleet) { if (v.kind !== 'vessel') continue; const q = A.planPos(this.app.start, this.app.start.fleet.find(x => x.id === v.id) || v) || A.planPos(s, v); if (q && Math.hypot(LX(q.x) - p.x, LY(q.y) - p.y) < 22) return v.id; } return null; }
  canSail(id) { const v = A.vessel(this.app.game.state, id); return v && ['in-port', 'idle', 'surveying'].includes(v.status) && !(this.app.orders || []).some(o => o.vessel === id); }
  hullNote(id) { const v = A.vessel(this.app.game.state, id); return v.status === 'maintenance' ? `${v.name} is in refit for ${v.maintenanceLeft} more ${v.maintenanceLeft === 1 ? 'moon' : 'moons'}.` : `Drag ${v.name} to a stretch of water to send her there.`; }
  assignOrder(id, region) { // Petrel to the Banks is the month's question, answered as the preset; any other water is a bathymetry survey
    const s = this.app.game.state; const opt = this.app.game.decision.options[0];
    if (id === 'petrel' && region === 'vesper' && !s.decided && !(this.app.orders || []).some(o => ['route', 'lease', 'trade'].includes(o.kind))) return { kind: 'route', preset: 'A', actions: opt.actions, stay: opt.actions[0].turns, vessel: id };
    return { kind: 'assign-' + id, vessel: id, actions: [{ type: 'assign', vessel: id, region, domain: 'bathymetry', turns: 3 }] };
  }
  assign(id, region) {
    const st = A.region(this.app.game.state, region); if (!st) { this.api.toast('That water is outside the survey.'); return; }
    if (!st.unlocked) { this.api.toast(`${REGION[region].name} is closed water${A.unlockTier(this.app.game.state, region) ? ` until tier ${A.unlockTier(this.app.game.state, region)}` : ''}.`); return; }
    if (!this.canSail(id)) { this.api.toast(this.hullNote(id)); return; }
    const res = this.api.order(this.assignOrder(id, region)); this.api.toast(res ? res.msg : ''); this.labelsDirty = true;
  }
  pushIn() { if (this.fold) return; this.fold = { t0: performance.now() }; this.labels.hideAll(); }

  // ---- per frame ----
  frame(t) {
    this.ensure();
    const v = this.view, g = this.g, app = this.app, s = app.game.state;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#ece6da'; g.fillRect(0, 0, this.cv.width, this.cv.height);
    const k = v.k * v.dpr; g.setTransform(k, 0, 0, k, v.ox * v.dpr, v.oy * v.dpr);
    let fp = 0;
    if (this.fold) { fp = clamp((performance.now() - this.fold.t0) / 700); if (fp >= 1) { this.fold = null; this.api.pushIn(); return; } }
    g.save();
    if (fp > 0) { // the plan turns until the beam lies level, then tips away into the section
      const hx = LX(HOME.x), hy = LY(HOME.y), e = ease(fp);
      g.translate(hx, hy); g.rotate(-app.angle * e); g.scale(1 + 0.5 * e, 1 - 0.7 * smooth(0.45, 1, fp)); g.translate(-hx, -hy); g.globalAlpha = 1 - smooth(0.55, 1, fp);
    }
    g.drawImage(this.base, 0, 0, 1920, 1080);
    // candidate isobaths breathing over what we have not measured
    for (let i = 0; i < 3; i++) { const a = Math.max(0, Math.sin(t * 0.7 + i * 2.094)); g.globalAlpha = (fp ? 1 - smooth(0.55, 1, fp) : 1) * a * 0.55; g.drawImage(this.cands[i], 0, 0, 1920, 1080); }
    g.globalAlpha = fp ? 1 - smooth(0.55, 1, fp) : 1;
    this.drawData(g, s, t);
    this.drawContracts(g, s, t);
    this.drawRivals(g, s, t);
    this.drawFleet(g, s, t);
    if (this.drag && this.drag.hull && this.drag.moved) { const v0 = A.vessel(s, this.drag.hull); const q = A.planPos(app.start, app.start.fleet.find(x => x.id === v0.id) || v0) || A.planPos(s, v0);
      const ok = this.drag.region && A.region(s, this.drag.region) && A.region(s, this.drag.region).unlocked && this.canSail(this.drag.hull);
      g.save(); g.strokeStyle = ok ? P.ink2 : P.warn; g.lineWidth = 2; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(LX(q.x), LY(q.y)); g.lineTo(this.drag.at.x, this.drag.at.y); g.stroke(); g.setLineDash([]);
      drawTopHull(g, this.drag.at.x, this.drag.at.y, Math.atan2(this.drag.at.y - LY(q.y), this.drag.at.x - LX(q.x)), 28, null, ok ? P.ink2 : P.warn, true); g.restore(); }
    g.save(); if (this.lens) g.globalAlpha *= 0.55; this.drawBeam(g, app.angle, t); g.restore();
    this.drawHome(g, t);
    g.restore();
    if (!this.fold && (this.labelsDirty || this.drag)) { this.layoutLabels(); this.labelsDirty = false; }
  }
  alphaFor(layer) { return !this.lens || this.lens === layer ? 1 : 0.32; }

  drawData(g, s, t) {
    g.save();
    // our soundings: a dot for every cast, a tile for every grab, a streak for every current meter
    const aD = this.lens && this.lens !== 'data' ? 0.55 : 1;
    g.fillStyle = rgba(P.ink, 0.42 * aD);
    for (const r of s.regions) { const sites = SITES[r.id]; if (!sites) continue; const n = Math.round(r.coverage.bathymetry * sites.length);
      for (let i = 0; i < n; i++) { const p = sites[i]; g.fillRect(LX(p.x) - 0.9, LY(p.y) - 0.9, 1.8, 1.8); } }
    for (const r of s.regions) { const gr = GRABS[r.id]; if (!gr) continue; const n = Math.round(r.coverage.seabed * gr.length);
      for (let i = 0; i < n; i += 2) { const p = gr[i]; const sed = SEDIMENT[A.region(s, r.id) ? (sedOf(p)) : 'sand']; g.fillStyle = rgba(sed.fill, 0.95 * aD); g.fillRect(LX(p.x) - 2.2, LY(p.y) - 2.2, 4.4, 4.4); g.strokeStyle = rgba(sed.mark, 0.8 * aD); g.lineWidth = 0.6; g.strokeRect(LX(p.x) - 2.2, LY(p.y) - 2.2, 4.4, 4.4); } }
    g.strokeStyle = rgba('#ffffff', 0.85 * aD); g.lineWidth = 1;
    for (const r of s.regions) { const sites = SITES[r.id]; if (!sites) continue; const n = Math.round(r.coverage.currents * sites.length);
      for (let i = 0; i < n; i += 5) { const p = sites[i]; const a = flowAngle(p.x, p.y) ; const L = 7 + 3 * Math.sin(t * 1.4 + i); const x = LX(p.x), y = LY(p.y); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); } }
    g.restore();
  }
  drawContracts(g, s, t) {
    const a = this.alphaFor('contracts'); g.save(); g.globalAlpha *= a;
    const vw = A.contract(s, 'vesper-wind'), hs = A.contract(s, 'halde-shipping'), cc = A.contract(s, 'corran-cable');
    // Vesper wind: four turbine sites on the bank crest
    const won = vw.status === 'won', lost = vw.status === 'lost';
    for (let i = 0; i < 4; i++) { const p = onHome('vesper', 0.18 + i * 0.2); const x = LX(p.x), y = LY(p.y) - 14 * (i % 2 ? 1 : -1);
      const col = won ? P.ours : lost ? P.abyssal : '#ffffff';
      g.fillStyle = rgba(P.ink, 0.25); g.beginPath(); g.arc(x + 1, y + 1, 4, 0, Math.PI * 2); g.fill();
      g.strokeStyle = col; g.lineWidth = 2.2; g.setLineDash(won || lost ? [] : [3, 2]);
      const rot = won ? t * 1.2 + i : i * 0.7; for (let b = 0; b < 3; b++) { const an = rot + b * 2.094; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * 13, y + Math.sin(an) * 13); g.stroke(); }
      g.setLineDash([]); g.fillStyle = col; g.beginPath(); g.arc(x, y, 3.4, 0, Math.PI * 2); g.fill(); g.strokeStyle = rgba(P.ink, 0.6); g.lineWidth = 1; g.stroke(); }
    // Halde shipping lane, white while the client is ours
    const lane = () => { g.beginPath(); g.moveTo(LX(168), LY(147)); g.bezierCurveTo(LX(205), LY(142), LX(255), LY(140), LX(300), LY(152)); };
    lane(); g.strokeStyle = rgba(P.ink, 0.25); g.lineWidth = 5; g.stroke();
    lane(); g.strokeStyle = rgba('#ffffff', hs.status === 'active' ? 0.95 : 0.4); g.lineWidth = 3; g.setLineDash([12, 7]); g.stroke(); g.setLineDash([]);
    { const p = onHome('halde', 0.68); drawTopHull(g, LX(p.x), LY(p.y) - 14, 0.05, 26, '#ffffff', P.ink2); }
    // Corran cable: a route nobody has charted
    const bidding = cc.bidders.includes('player');
    { const a0 = onHome('corran', 0.0), a1 = onHome('corran', 1.0); const cab = () => { g.beginPath(); g.moveTo(LX(a0.x) - 60, LY(a0.y) - 200); g.bezierCurveTo(LX(a0.x), LY(a0.y), LX(a1.x), LY(a1.y), LX(a1.x) + 70, LY(a1.y) + 220); };
      cab(); g.strokeStyle = rgba(P.ink, 0.3); g.lineWidth = 4.5; g.stroke();
      cab(); g.strokeStyle = cc.status === 'won' ? P.ours : rgba('#ffffff', bidding ? 0.95 : 0.85); g.lineWidth = 2.4; g.setLineDash(cc.status === 'won' ? [] : [7, 6]); g.stroke(); g.setLineDash([]); }
    // port pilotage
    { const p = A.PORT; drawTopHull(g, LX(p.x) + 22, LY(p.y) + 22, -0.4, 16, '#ffffff', P.ours); }
    g.restore();
  }
  drawRivals(g, s, t) {
    const a = this.alphaFor('rivals'); g.save(); g.globalAlpha *= a;
    const ab = A.rival(s, 'abyssal');
    // Abyssal's multibeam: fans
    g.fillStyle = rgba(P.abyssal, 0.16); g.strokeStyle = rgba(P.abyssal, 0.5); g.lineWidth = 0.7;
    const nSw = Math.round(clamp((ab.readiness && ab.readiness['vesper-wind']) ?? 0.6) * ABYSSAL_SWATHS.length);
    for (let i = 0; i < Math.max(8, nSw); i++) { const p = ABYSSAL_SWATHS[i % ABYSSAL_SWATHS.length]; const x = LX(p.x), y = LY(p.y); g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x - 6, y + 7); g.lineTo(x + 6, y + 7); g.closePath(); g.fill(); g.stroke(); }
    // Meridian's old lead-line grid: crosses
    g.strokeStyle = rgba(P.meridian, 0.55); g.lineWidth = 0.9;
    for (const p of MERIDIAN_GRID) { const x = LX(p.x), y = LY(p.y); g.beginPath(); g.moveTo(x - 2.5, y); g.lineTo(x + 2.5, y); g.moveTo(x, y - 2.5); g.lineTo(x, y + 2.5); g.stroke(); }
    // hulls
    const vw = A.contract(s, 'vesper-wind');
    if (vw.status === 'bidding' || vw.status === 'lost') { const p = A.stationFor('abyssal', 'vesper'); drawTopHull(g, LX(p.x), LY(p.y), Math.PI, 32, P.abyssal, '#ffffff'); }
    if (ab.movedOnHalde) { const p = A.stationFor('abyssal', 'halde'); drawTopHull(g, LX(p.x), LY(p.y), Math.PI, 28, P.abyssal, '#ffffff'); }
    { const p = A.stationFor('tidewright', 'halde'); drawTopHull(g, LX(p.x), LY(p.y) + 10, Math.PI, 20, P.tidewright, '#ffffff'); }
    { const p = onHome('corran', 0.82); drawTopHull(g, LX(p.x) + 20, LY(p.y) - 40, 1.4, 26, P.meridian, '#ffffff'); }
    g.restore();
  }
  drawFleet(g, s, t) {
    const a = this.alphaFor('fleet'); g.save(); g.globalAlpha *= a; const start = this.app.start;
    for (const v of s.fleet) {
      if (v.kind === 'swarm') { const r = REGION[v.region]; for (let i = 0; i < 12; i++) { const x = LX(r.cx - 30 + ((i * 37 + t * 3) % 60)), y = LY(r.cy - 20 + (i * 23 % 40)); g.fillStyle = rgba(P.ours, 0.8); g.beginPath(); g.arc(x, y, 1.6, 0, Math.PI * 2); g.fill(); } continue; }
      const v0 = start.fleet.find(x => x.id === v.id) || v;
      const p0 = A.planPos(start, v0); const p1 = A.planPos(s, v); if (!p0 && !p1) continue;
      const p = p0 || p1;
      if (v.kind === 'auv') { const x = LX(p.x) + 8, y = LY(p.y) + 12; g.fillStyle = v.status === 'lost' ? rgba(P.ours, 0.35) : P.ours; g.beginPath(); g.ellipse(x, y, 4.5, 2, 0.3, 0, Math.PI * 2); g.fill(); continue; }
      let dir = -0.2;
      if (p1 && (Math.abs(p1.x - p.x) > 1 || Math.abs(p1.y - p.y) > 1)) { // orders drawn as routes
        dir = Math.atan2(p1.y - p.y, p1.x - p.x);
        g.strokeStyle = rgba('#ffffff', 0.9); g.lineWidth = 5; g.beginPath(); g.moveTo(LX(p.x), LY(p.y) + 10); g.quadraticCurveTo((LX(p.x) + LX(p1.x)) / 2, (LY(p.y) + LY(p1.y)) / 2 + 40, LX(p1.x), LY(p1.y) + 10); g.stroke();
        g.strokeStyle = P.ours; g.lineWidth = 2.2; g.setLineDash([8, 5]); g.stroke(); g.setLineDash([]);
        drawTopHull(g, LX(p1.x), LY(p1.y) + 10, dir, 28, null, P.ours, true);
      }
      drawTopHull(g, LX(p.x), LY(p.y), dir, v.id === 'petrel' ? 28 : 24, P.ours, '#ffffff');
      if (v.status === 'surveying') { g.strokeStyle = rgba(P.ours, 0.5); g.lineWidth = 1; g.beginPath(); g.arc(LX(p.x), LY(p.y), 13 + 3 * Math.sin(t * 2), 0, Math.PI * 2); g.stroke(); }
    }
    g.restore();
  }
  drawBeam(g, angle, t) {
    const b = beam(angle); const p0 = beamPoint(b, Math.max(0, b.s0)), p1 = beamPoint(b, b.s1);
    const x0 = LX(p0.x), y0 = LY(p0.y), x1 = LX(p1.x), y1 = LY(p1.y); const nx = -(y1 - y0), ny = x1 - x0; const nl = Math.hypot(nx, ny);
    g.save();
    // the home section's line, when swung away from it
    if (Math.abs(angle - DEFAULT_ANGLE) > 0.01) { const h1 = beamPoint(HOME_BEAM, HOME_BEAM.s1); g.strokeStyle = rgba(P.ink2, 0.35); g.setLineDash([3, 6]); g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y0); g.lineTo(LX(h1.x), LY(h1.y)); g.stroke(); g.setLineDash([]); }
    // the lantern's light, widening with distance
    const w0 = 4, w1 = 26; const ux = nx / nl, uy = ny / nl;
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, rgba(P.lampWarm, 0.55)); gr.addColorStop(1, rgba(P.lampWarm, 0.12));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x0 + ux * w0, y0 + uy * w0); g.lineTo(x1 + ux * w1, y1 + uy * w1); g.lineTo(x1 - ux * w1, y1 - uy * w1); g.lineTo(x0 - ux * w0, y0 - uy * w0); g.closePath(); g.fill();
    g.strokeStyle = rgba('#ffffff', 0.95); g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = rgba(P.ours, 0.9); g.lineWidth = 1; g.setLineDash([2, 6]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]);
    // ticks where the cut crosses from one water to the next
    for (const sp of spans(b)) for (const sv of [sp.s0, sp.s1]) { const q = beamPoint(b, sv); const x = LX(q.x), y = LY(q.y); g.strokeStyle = rgba(P.ink, 0.6); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - ux * 7, y - uy * 7); g.lineTo(x + ux * 7, y + uy * 7); g.stroke(); }
    // the grip at the far end
    g.fillStyle = '#ffffff'; g.strokeStyle = P.ours; g.lineWidth = 2; g.beginPath(); g.arc(x1, y1, 8, 0, Math.PI * 2); g.fill(); g.stroke();
    g.restore();
    this.beamEnd = { x: x1, y: y1 };
  }
  drawHome(g, t) {
    const x = LX(HOME.x), y = LY(HOME.y);
    g.save(); const gl = g.createRadialGradient(x, y, 0, x, y, 40); gl.addColorStop(0, rgba(P.lampWarm, 0.9)); gl.addColorStop(1, rgba(P.lampWarm, 0)); g.fillStyle = gl; g.beginPath(); g.arc(x, y, 40, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.strokeStyle = P.ink; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = P.ours; g.beginPath(); g.arc(x, y, 2.2, 0, Math.PI * 2); g.fill(); g.restore();
  }

  layoutLabels() {
    const app = this.app, s = app.game.state, v = this.view; const out = []; const L = (o) => out.push(o);
    const co = A.companyLine(s); const lens = this.lens;
    const rw = app.cache.inkRace ? app.cache.inkRace.runway[0] : null;
    L({ id: 'pl-moon', html: `<span class="nm">Moon ${s.turn}</span> <span class="sub">of ${s.seasonLength}</span> · <b>${fmtM(co.cash)}</b> <span class="sub">${rw && rw.dry <= 36 ? `lasts to moon ${Math.floor(rw.dry)}` : ''}</span>`, x: 70, y: 40, anchor: 'tl', pri: 100 });
    L({ id: 'pl-home', html: `<span class="co">${co.name}</span><br><span class="sub">the lantern and its hall</span>`, x: LX(HOME.x) + 14, y: LY(HOME.y) - 30, anchor: 'bl', pri: 96 });
    for (const r of REGIONS) {
      const st = A.region(s, r.id); const inSim = !!st; const locked = st && !st.unlocked;
      const sub = inSim ? (locked ? (A.unlockTier(app.game.state, st.id) ? `opens at tier ${A.unlockTier(app.game.state, st.id)}` : 'closed') : `${pct(st.coverage.bathymetry)} sounded`) : 'unclaimed water';
      L({ id: 'pr-' + r.id, html: `<span class="wn">${r.name}</span><br><span class="sub">${sub}</span>`, x: LX(r.cx), y: LY(r.cy), anchor: 'c', pri: inSim ? 88 : 50, cls: 'region plan' + (inSim ? '' : ' faint') });
    }
    if (this.drag && this.drag.hull && this.drag.moved) { const v0 = A.vessel(s, this.drag.hull); const r = this.drag.region; const st = r && A.region(s, r);
      const o = r ? this.assignOrder(v0.id, r) : null; const t2 = !r ? 'over open water to send her' : !st ? 'outside the survey' : !st.unlocked ? `closed water${A.unlockTier(s, r) ? ` until tier ${A.unlockTier(s, r)}` : ''}` : !this.canSail(v0.id) ? (v0.status === 'maintenance' ? `in refit, ${v0.maintenanceLeft} more` : 'already ordered this month') : o.preset ? `${o.stay} moons on the seabed, the month's question answered` : `a bathymetry survey, ${o.actions[0].turns} moons`;
      L({ id: 'pl-drag', html: `<b>${v0.name} to ${r && REGION[r] ? REGION[r].name : '…'}</b><br><span class="sub">${t2}</span>`, x: this.drag.at.x + 22, y: this.drag.at.y + 10, anchor: 'tl', pri: 101, force: true }); }
    // the cut, and how to use it
    const b = beam(app.angle); const sp = spans(b).map(x => REGION[x.id].name);
    L({ id: 'pl-beam', html: `<span class="hint">drag to swing the cut · scroll in to descend</span><br><span class="sub">through ${sp.join(', ')}</span>`, x: this.beamEnd ? this.beamEnd.x - 14 : 1700, y: this.beamEnd ? this.beamEnd.y + 16 : 600, anchor: 'tr', pri: 94, maxW: 420, alts: [[0, -40, 'br']] });
    if (lens === 'fleet' || !lens) for (const vv of s.fleet) {
      const p = A.planPos(app.start, app.start.fleet.find(x => x.id === vv.id) || vv) || A.planPos(s, vv); if (!p || vv.kind === 'swarm') continue; if (lens !== 'fleet' && vv.kind !== 'vessel') continue;
      const st = vv.kind === 'auv' ? (vv.status === 'lost' ? 'contact lost' : 'below rated depth') : vv.status === 'surveying' && vv.task ? `${vv.task.domain} survey, ${Math.round(vv.task.progress)} of ${vv.task.length}` : vv.status === 'maintenance' ? `refit, ${vv.maintenanceLeft} moon` : vv.status;
      L({ id: 'pv-' + vv.id, html: `<span class="wn">${vv.name}</span><br><span class="sub">${st}</span>`, x: LX(p.x) + 18, y: LY(p.y) + 6, anchor: 'tl', pri: lens === 'fleet' ? 92 : 80, alts: [[0, -8, 'bl'], [-28, 0, 'tr']] });
    }
    if (!lens || lens === 'contracts') for (const c of s.contracts) { // open matters elsewhere in the basin
      if (['vesper-wind', 'halde-shipping', 'corran-cable', 'tidewatch-port'].includes(c.id) || !['open', 'bidding'].includes(c.status) || !REGION[c.region]) continue;
      const r = REGION[c.region]; const n = c.needs[0]; const now = n.model ? A.modelAccuracy(s, n.model, c.region) : A.coverage(s, c.region, n.data);
      L({ id: 'pm-' + c.id, html: `<b>${c.deadline}</b> ${c.short || c.name} <b>${c.payout.toFixed(1)}M</b><br><span class="sub">${(c.bidders || []).includes('player') ? 'our bid' : 'open'} · needs ${n.model ? n.model[0].toUpperCase() + n.model.slice(1) : n.data} at ${pct(n.min)}, ${pct(now)} now</span>`, x: LX(r.cx), y: LY(r.cy) + 40, anchor: 't', pri: 87, cls: now >= n.min ? '' : 'risk' });
    }
    if (lens === 'contracts') {
      const vw = A.contract(s, 'vesper-wind'), hs = A.contract(s, 'halde-shipping'), cc = A.contract(s, 'corran-cable'), pp = A.contract(s, 'tidewatch-port');
      const pv = onHome('vesper', 0.5); L({ id: 'pc-vw', html: `<b>Wind siting</b> ${vw.payout.toFixed(1)}M<br><span class="sub">${vw.status === 'bidding' ? `bid closes moon ${vw.deadline} · ${A.needsText(app.game.state, vw)}` : vw.status}</span>`, x: LX(pv.x), y: LY(pv.y) - 26, anchor: 'b', pri: 96 });
      const ph = onHome('halde', 0.6); L({ id: 'pc-hs', html: `<b>Halde shipping</b> ${hs.perTurn.toFixed(2)}M a moon<br><span class="sub">${hs.status === 'active' ? `renews moon ${hs.renewsAt}` : hs.status}</span>`, x: LX(ph.x), y: LY(ph.y) + 28, anchor: 't', pri: 95 });
      const pc = onHome('corran', 0.5); L({ id: 'pc-cc', html: `<b>Corran cable</b> ${cc.payout.toFixed(1)}M<br><span class="sub">${cc.bidders.includes('player') ? 'our bid' : 'not bidding'} · needs ${A.needsText(app.game.state, cc)}</span>`, x: LX(pc.x) + 70, y: LY(pc.y) + 200, anchor: 'tl', pri: 95 });
      if (pp) L({ id: 'pc-pp', html: `<b>Port pilotage</b> ${pp.perTurn.toFixed(2)}M a moon`, x: LX(A.PORT.x) + 34, y: LY(A.PORT.y) + 30, anchor: 'tl', pri: 95 });
    }
    if (lens === 'rivals') {
      const ab = A.rival(s, 'abyssal'), tw = A.rival(s, 'tidewright'), me = A.rival(s, 'meridian');
      const pa = A.stationFor('abyssal', 'vesper'); L({ id: 'pz-ab', html: `<span class="wn">Abyssal Analytics</span> <b>${pct(ab.share)}</b><br><span class="sub">multibeam fans over the Banks · bidding for the wind siting</span>`, x: LX(pa.x) + 20, y: LY(pa.y) - 20, anchor: 'bl', pri: 86 });
      const pt = A.stationFor('tidewright', 'halde'); L({ id: 'pz-tw', html: `<span class="wn">Tidewright</span> <b>${pct(tw.share)}</b><br><span class="sub">${tw.openToPartner && !(s.partnerships || []).length ? 'open to a trade' : 'partner'}</span>`, x: LX(pt.x) + 20, y: LY(pt.y) + 24, anchor: 'tl', pri: 93, alts: [[0, 30, 'tl'], [-40, 0, 'tr']] });
      L({ id: 'pz-me', html: `<span class="wn">Meridian</span> <b>${pct(me.share)}</b><br><span class="sub">old lead-line charts, crossing the trench</span>`, x: LX(onHome('corran', 0.82).x) + 40, y: LY(onHome('corran', 0.82).y) - 50, anchor: 'l', pri: 92, alts: [[0, -40, 'l']] });
      L({ id: 'pz-us', html: `<span class="co">${co.name}</span> <b>${pct(s.playerShare)}</b>`, x: LX(HOME.x) + 14, y: LY(HOME.y) + 22, anchor: 'tl', pri: 83 });
    }
    this.labels.layout(out, { k: v.k, ox: v.ox, oy: v.oy, W: v.W, H: v.H }, []);
  }
}

function sedOf(p) { const x = p.x, y = p.y; const r = regionAt(x, y); const n = fbm(x / 5, y / 5, 3, 41);
  if (!r) return 'sand'; if (r.id === 'vesper') return n > 0.22 ? 'gravel' : n < -0.3 ? 'mud' : 'sand'; if (r.id === 'halde') return fbm(x / 6, y / 6, 2, 43) > 0.1 ? 'rock' : 'gravel';
  if (r.id === 'corran') return -elevAt(x, y) > 2500 ? 'mud' : 'rock'; if (r.id === 'ember') return 'basalt'; return r.sed; }
function flowAngle(x, y) { return 0.05 + 0.5 * fbm(x / 30, y / 30, 2, 17) + (y > 150 ? 0.1 : -0.1); }
// a hull seen from above
function drawTopHull(g, x, y, ang, L, fill, stroke, ghost = false) {
  g.save(); g.translate(x, y); g.rotate(ang);
  g.beginPath(); g.moveTo(L * 0.55, 0); g.quadraticCurveTo(L * 0.3, -L * 0.2, -L * 0.45, -L * 0.17); g.lineTo(-L * 0.45, L * 0.17); g.quadraticCurveTo(L * 0.3, L * 0.2, L * 0.55, 0); g.closePath();
  if (ghost) { g.setLineDash([3, 2]); g.strokeStyle = stroke; g.lineWidth = 1.4; g.stroke(); g.setLineDash([]); }
  else { g.fillStyle = fill; g.fill(); g.strokeStyle = rgba('#ffffff', 0.9); g.lineWidth = 1; g.stroke(); g.fillStyle = stroke; g.fillRect(-L * 0.2, -L * 0.08, L * 0.3, L * 0.16); }
  g.restore();
}
