// FATHOM · The Model Room — adapter between the shared sim and the room.
// Everything here is PRESENTATION-ONLY: it reads sim state and derived helpers and decides how
// they look. It never invents an outcome. Quantities the sim does not model are listed in README.
import { runway, netFlow, costsPerTurn, revenuePerTurn, modelAccuracy, regionKnowledge, contractReadiness, gpuUnits, DOMAINS, DOMAIN_LABEL } from '../sim/fathom-sim.js';
import { REGION_IDS } from './terrain.js';

export { runway, netFlow, costsPerTurn, revenuePerTurn, modelAccuracy, regionKnowledge, contractReadiness, gpuUnits, DOMAINS, DOMAIN_LABEL };

// sim region coverage -> which lines and cores are cut into the relief
export function carveSpec(s) {
  const cov = {};
  const locked = new Set();
  let tideCores = 0;
  const tp = s.partnerships.find(p => p.rival === 'tidewright' && p.get && p.get.region === 'vesper');
  if (tp) tideCores = tp.get.amount;
  const patches = [];
  for (const r of s.regions) {
    if (PATCH_AT[r.id]) { const [x, y, rad] = PATCH_AT[r.id]; patches.push({ x, y, r: rad, b: r.coverage.bathymetry, s: r.coverage.seabed }); continue; }
    const id = REGION_IDS[r.id]; if (!id) continue;
    let sb = r.coverage.seabed;
    if (r.id === 'vesper') sb = Math.max(0, sb - tideCores);
    cov[id] = { b: r.coverage.bathymetry, s: sb };
    if (!r.unlocked) locked.add(id);
  }
  return { cov, tideCores, locked, patches };
}
// survey areas that sit inside the basin on the relief (only in the fabricated late state)
export const PATCH_AT = { ardent: [0.62, 0.42, 0.075], gannet: [1.42, 0.38, 0.065] };

// Bedrock's training compute -> tool-path spacing (metres on the table). Presentation-only mapping:
// spacing is inversely proportional to the units actually training Bedrock this turn.
export function bedrockUnits(s) {
  const training = s.models.filter(m => m.status === 'training');
  const bed = s.models.find(m => m.id === 'bedrock');
  if (!bed || bed.status !== 'training') return Math.max(8, s.gpu.training * 0.5);
  const focused = s.models.find(m => m.focused);
  const share = focused ? (bed === focused ? 0.85 : 0.15 / Math.max(1, training.length - 1)) : 1 / training.length;
  return s.gpu.training * share;
}
export const toolSpacing = (units) => Math.min(0.03, Math.max(0.004, 0.56 / Math.max(1, units)));

// sun per turn: the season is one day crossing the hall (presentation-only)
export function sunFor(turn, season = 36) {
  const t = Math.max(0, Math.min(1, (turn - 1) / (season - 1)));
  const el = (8 + 17 * Math.sin(Math.PI * (0.06 + 0.88 * t))) * Math.PI / 180;
  const phi = (52 - 104 * t) * Math.PI / 180;            // + = from the front-left, - = from the back-left
  const dir = [-Math.cos(el) * Math.cos(phi), Math.sin(el), Math.cos(el) * Math.sin(phi)];
  // colour: cool morning, neutral noon, warm late afternoon
  const warm = Math.max(0, (t - 0.55) / 0.45), cool = Math.max(0, (0.25 - t) / 0.25);
  const col = [1.0, 0.955 - 0.12 * warm + 0.0 * cool, 0.9 - 0.28 * warm + 0.07 * cool];
  const hour = 6.5 + 12 * t;
  return { dir, col, el, phi, hour, t };
}

export const fmtM = (v) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}M`;
export const pct = (v) => `${Math.round(v * 100)}%`;
export const pct1 = (v) => `${(v * 100).toFixed(1)}%`;

// a compact read of a preview for staging in the room
export function readPreview(game, opt, turns = 4) {
  const p = game.preview(opt, turns);
  const f = p.frames, lo = p.low, hi = p.high;
  const at = (arr, turn) => arr.find(x => x.turn === turn) || arr[arr.length - 1];
  const cs = game.state.contracts;
  const deadline = (cs.find(c => c.id === 'vesper-wind') || {}).deadline ?? null;
  const renewal = (cs.find(c => c.id === 'halde-shipping') || {}).renewsAt ?? null;
  const ev = p.events;
  const vesperEv = ev.find(e => e.contract === 'vesper-wind');
  const vesperLo = p.lowEvents.find(e => e.contract === 'vesper-wind');
  const vesperHi = p.highEvents.find(e => e.contract === 'vesper-wind');
  const haldeEv = ev.find(e => e.contract === 'halde-shipping');
  const rivalEv = ev.filter(e => e.kind === 'rival');
  const final = p.final;
  return {
    raw: p, frames: f, low: lo, high: hi, deadline, renewal,
    now: f[0],
    at17: at(f, deadline), lo17: at(lo, deadline), hi17: at(hi, deadline),
    // the accuracy that counts is the one at the moment the bid is judged (the frame entering turn 17)
    bedrock17: at(f, deadline).bedrock, bedrockLo: Math.min(at(lo, deadline).bedrock, at(hi, deadline).bedrock), bedrockHi: Math.max(at(lo, deadline).bedrock, at(hi, deadline).bedrock),
    theirs: vesperEv ? vesperEv.theirs : null,
    theirsLo: vesperHi ? vesperHi.theirs : null, theirsHi: vesperLo ? vesperLo.theirs : null,
    vesperEv, vesperLo, vesperHi, haldeEv, rivalEv, events: ev,
    end: f[f.length - 1],
    final,
    minRunway: Math.min(...f.map(x => x.runway)),
    tidewatchHalde18: at(f, renewal).tidewatchHalde,
    // Abyssal's counter-offer for the Halde renewal: the sim reports it only inside its event text
    // ("their 82% offer"), so it is read from there, per case, never typed in here.
    haldeOffers: [ev, p.lowEvents, p.highEvents].map(list => { const e = list.find(x => x.contract === 'halde-shipping'); const m = e && /their (\d+)% offer/.exec(e.text); return m ? +m[1] / 100 : null; }),
  };
}
