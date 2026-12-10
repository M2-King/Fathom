// Adapter: reads sim state and derives what the world draws. Every game number comes
// from the sim (state, helpers, preview). Quantities the sim does not model are
// derived here and marked PRESENTATION-ONLY (also listed in README).
import { runway, netFlow, modelAccuracy, regionKnowledge, contractReadiness, costsPerTurn, revenuePerTurn, gpuUnits, inferenceNeed, DOMAINS } from '../sim/fathom-sim.js';
import { REGION, REGIONS, HOME, DEFAULT_ANGLE, beam, beamPoint, spans, SITES, GRABS, ABYSSAL_SWATHS } from './world.js';
import { clamp, lerp } from './util.js';
const pct = (v) => `${Math.round(v * 100)}%`;

export { runway, netFlow, modelAccuracy, regionKnowledge, contractReadiness, costsPerTurn, revenuePerTurn, gpuUnits, inferenceNeed, DOMAINS };

export const region = (s, id) => s.regions.find(r => r.id === id);
export const coverage = (s, id, dom) => { const r = region(s, id); return r ? r.coverage[dom] : 0; };
export const vessel = (s, id) => s.fleet.find(v => v.id === id);
export const contract = (s, id) => s.contracts.find(c => c.id === id);
export const rival = (s, id) => s.rivals.find(r => r.id === id);
export const model = (s, id) => s.models.find(m => m.id === id);

// Where things sit in the basin. The sim knows only region ids; the world gives each a
// station on the home beam so the season section can carry it. PRESENTATION-ONLY.
const HOME_BEAM = beam(DEFAULT_ANGLE);
const HOME_SPANS = spans(HOME_BEAM);
function stationOnHomeBeam(regionId, f = 0.5) {
  const sp = HOME_SPANS.find(x => x.id === regionId);
  if (!sp) { const r = REGION[regionId]; return { x: r.cx, y: r.cy }; }
  return beamPoint(HOME_BEAM, lerp(sp.s0, sp.s1, f));
}
export const PORT = beamPoint(HOME_BEAM, 2);
export const STATIONS = {
  petrel: { halde: 0.42, vesper: 0.71, shelf: 0.72, corran: 0.3, ember: 0.42 },
  kittiwake: { shelf: 0.0, vesper: 0.3, halde: 0.25, corran: 0.55, ember: 0.7 },
  fulmar: { vesper: 0.3, shelf: 0.6, halde: 0.25 },
  guillemot: { halde: 0.72, shelf: 0.62, vesper: 0.6 },
  abyssal: { vesper: 0.26, halde: 0.11 },
  tidewright: { halde: 0.93 },
};
export function stationFor(who, regionId) {
  if (regionId === 'port') return PORT;
  const f = (STATIONS[who] && STATIONS[who][regionId]) ?? 0.5;
  if (who === 'kittiwake' && regionId === 'shelf') return PORT;
  return stationOnHomeBeam(regionId, f);
}
// on the plan, hulls working water the home cut does not cross sit beside the region's name
export function planPos(s, v) { const p = vesselPos(s, v); if (!p || p.docked) return p; const onBeam = HOME_SPANS.some(x => x.id === v.region); return onBeam ? p : { x: p.x + 12, y: p.y + 10 }; }
export function vesselPos(s, v) {
  if (v.kind === 'auv' && v.status === 'aboard') return null;
  if (v.region === 'shelf' && (v.status === 'maintenance' || v.status === 'in-port' || v.status === 'idle' && v.kind === 'vessel')) return { ...PORT, docked: true };
  const p = stationFor(v.id, v.region);
  return p;
}

// Uncertainty prior for bathymetry (metres, 1 sd) at a depth, given what the company
// knows of that region overall. PRESENTATION-ONLY: the sim has coverage, not error bars.
export function bathySigma(depth, know) { return (8 + 0.052 * depth) * (1.25 - 0.85 * clamp(know)); }

// Abyssal's estimated accuracy on the Vesper bid, drawn on the same scale as ours.
// PRESENTATION-ONLY mapping from the sim's readiness (0..1) to an accuracy line that
// lands on the sim's own bid-day figure (read from preview events: `theirs`).
export function abyssalLine(readiness, bidDay) { return lerp(0.70, bidDay, clamp(readiness)); }

// ---- requirements, read from the sim's own records (never typed) ----
const MODEL_NAME = { bedrock: 'Bedrock', tidewatch: 'Tidewatch', shoal: 'Shoal' };
export const modelName = (id) => MODEL_NAME[id] || (id ? id[0].toUpperCase() + id.slice(1) : '');
// "Bedrock and Tidewatch at 80%", "50% of the trench sounded"
export function needsText(s, c) {
  const ms = (c.needs || []).filter(n => n.model), ds = (c.needs || []).filter(n => n.data);
  const parts = [];
  if (ms.length) { const same = ms.every(n => n.min === ms[0].min); parts.push(same ? `${ms.map(n => modelName(n.model)).join(' and ')} at ${pct0(ms[0].min)}` : ms.map(n => `${modelName(n.model)} ${pct0(n.min)}`).join(', ')); }
  for (const n of ds) parts.push(`${pct0(n.min)} of ${regionWord(s, c.region)} ${n.data === 'bathymetry' ? 'sounded' : n.data + ' measured'}`);
  return parts.join(', ');
}
const pct0 = (v) => `${Math.round(v * 100)}%`;
function regionWord(s, id) { const r = region(s, id); const n = r ? r.name : id; return /Trench/.test(n) ? 'the trench' : /Strait/.test(n) ? 'the strait' : /Banks/.test(n) ? 'the Banks' : n; }
// the tier a locked region opens at, read from the sim's region record ("Locked until tier 3.")
export function unlockTier(s, id) { const r = region(s, id); const m = r && /tier (\d+)/i.exec(r.character || ''); return m ? +m[1] : null; }
export function companyLine(s) {
  const c = costsPerTurn(s);
  return { cash: s.company.cash, rev: s.company.lastRevenue, cost: s.company.lastCosts, net: netFlow(s), runway: runway(s), costs: c,
    tier: s.company.tier, tierName: s.company.tierName, rep: s.company.reputation, name: s.company.name };
}
export function hallLayout(s) {
  const owned = s.gpu.owned, leased = s.gpu.leased, blocks = s.gpu.blocks.reduce((a, b) => a + b.units, 0);
  const total = gpuUnits(s);
  return { owned, leased, blocks, total, training: s.gpu.training, inference: s.gpu.inference, idle: total - s.gpu.training - s.gpu.inference,
    cluster: s.gpu.cluster, spot: s.gpu.spot, spotHist: s.gpu.spotHistory, need: inferenceNeed(s) };
}
export function spotRise3(s) { const h = s.gpu.spotHistory; const a = h[Math.max(0, h.length - 4)], b = h[h.length - 1]; return b / a - 1; }

// ---- previews: the sim run forward (expected, low, high) ----
export function previewBundle(game, actions, turns = 8) {
  const pv = game.preview(actions, turns);
  const finals = [game.state];
  for (let k = 1; k <= turns; k++) finals.push(game.preview(actions, k).final);
  const at = (t) => pv.frames.findIndex(f => f.turn === t);
  return { ...pv, finals, at };
}
// the race at a deadline, from a preview bundle
export function vesperRace(game, pb) {
  const s = game.state; const c = contract(s, 'vesper-wind');
  const dl = c.deadline;
  const out = { deadline: dl, status: c.status, bar: c.needs[0].min, ours: [], tide: [], abyssal: [], lowOurs: [], highOurs: [], theirsMid: null, theirsLow: null, theirsHigh: null, outcome: null, outcomeLow: null, outcomeHigh: null };
  const find = (evs) => evs.find(e => e.kind === 'contract' && e.contract === 'vesper-wind');
  const em = find(pb.events), el = find(pb.lowEvents), eh = find(pb.highEvents);
  out.theirsMid = em?.theirs ?? null; out.theirsLow = el?.theirs ?? null; out.theirsHigh = eh?.theirs ?? null;
  out.outcome = em ? em.severity : null; out.outcomeLow = el ? el.severity : null; out.outcomeHigh = eh ? eh.severity : null;
  out.oursAtDeadline = em?.ours || null;
  const bidDay = out.theirsMid;
  for (let k = 0; k < pb.frames.length; k++) {
    const f = pb.frames[k]; if (f.turn > dl) break;
    out.ours.push({ t: f.turn, v: f.bedrock });
    out.lowOurs.push({ t: f.turn, v: pb.low[k].bedrock }); out.highOurs.push({ t: f.turn, v: pb.high[k].bedrock });
    const fs = pb.finals[k]; out.tide.push({ t: f.turn, v: modelAccuracy(fs, 'tidewatch', 'vesper') });
    if (bidDay != null) out.abyssal.push({ t: f.turn, v: abyssalLine(f.abyssalVesper, bidDay) });
  }
  return out;
}
export function haldeRace(game, pb) {
  const s = game.state; const c = contract(s, 'halde-shipping');
  const out = { renews: c.renewsAt, bar: c.needs[0].min, status: c.status, ours: [], outcome: null, text: null, abyssalThere: false };
  for (let k = 0; k < pb.frames.length; k++) { const f = pb.frames[k]; if (f.turn > c.renewsAt) break; out.ours.push({ t: f.turn, v: f.tidewatchHalde }); }
  const ev = pb.events.find(e => e.kind === 'contract' && e.contract === 'halde-shipping');
  if (ev) { out.outcome = ev.severity; out.text = ev.text; const m = /their (\d+)% offer/.exec(ev.text); out.offer = m ? +m[1] / 100 : null; out.at = ev.turn + 1; }
  const k = pb.at(c.renewsAt); const fs = k >= 0 ? pb.finals[Math.max(0, k - 1)] : null;
  out.abyssalThere = !!(fs && rival(fs, 'abyssal').movedOnHalde);
  out.lowOutcome = pb.lowEvents.find(e => e.contract === 'halde-shipping')?.severity;
  out.highOutcome = pb.highEvents.find(e => e.contract === 'halde-shipping')?.severity;
  return out;
}
export function corranRace(game, pb) {
  const s = game.state; const c = contract(s, 'corran-cable');
  const out = { deadline: c.deadline, bar: c.needs[0].min, status: c.status, bidding: c.bidders.includes('player'), ours: [], meridian: [], outcome: null };
  for (let k = 0; k < pb.frames.length; k++) { const f = pb.frames[k]; if (f.turn > c.deadline) break; out.ours.push({ t: f.turn, v: f.corranBathy }); const m = rival(pb.finals[k], 'meridian'); out.meridian.push({ t: f.turn, v: m && m.readiness ? (m.readiness['corran-cable'] ?? 0) : 0 }); }
  const ev = pb.events.find(e => e.kind === 'contract' && e.contract === 'corran-cable');
  if (ev) out.outcome = ev.severity || (/went to/.test(ev.text) ? 'bad' : 'good');
  return out;
}
// any other open matter with a date inside the preview window: a thread of our worst margin
// against what the client needs (model accuracy, or data coverage scaled to the same ribbon)
const SPECIAL = new Set(['vesper-wind', 'halde-shipping', 'corran-cable']);
export function needMargin(st, c) {
  let m = Infinity;
  for (const n of c.needs || []) {
    if (n.model) m = Math.min(m, modelAccuracy(st, n.model, c.region) - n.min);
    else if (n.data) { const r = region(st, c.region); m = Math.min(m, ((r ? r.coverage[n.data] : 0) - n.min) * 0.27); }
  }
  return m === Infinity ? 0 : m;
}
const shortName = (n) => n.replace(/^Vesper Banks /, 'Vesper ').replace(/ (Forecasts|Survey|Advisory)$/, '').replace(/^Port Pilotage$/, 'Port pilotage');
export function genericRaces(game, pb) {
  const s = game.state; const out = [];
  for (const c of s.contracts) {
    if (SPECIAL.has(c.id)) continue;
    const date = (c.status === 'open' || c.status === 'bidding') ? c.deadline : c.status === 'active' ? c.renewsAt : null;
    if (!date || date <= s.turn || date > s.turn + 8) continue;
    const pts = [];
    for (let k = 0; k < pb.frames.length; k++) { const f = pb.frames[k]; if (f.turn > date) break; pts.push({ t: f.turn, v: needMargin(pb.finals[k + 1] || pb.finals[k], c) }); }
    out.push({ id: c.id, name: c.short || shortName(c.name), date, kind: c.status === 'active' ? 'renewal' : 'bid', bidding: (c.bidders || []).includes('player'), ours: pts, needs: c.needs, region: c.region, payout: c.payout, perTurn: c.perTurn });
  }
  return out;
}
export function runwayPath(pb) {
  // dry moon now (after orders) and at each future frame; the sim's runway = cash / cost
  return pb.frames.map(f => ({ t: f.turn, cash: f.cash, runway: f.runway, dry: f.turn + f.runway }));
}

// the sim keeps its one decision for the season; this month's orders are the ones signed this moon
export const decidedNow = (s) => (s.decided && (s.log || []).some(l => l.kind === 'decision' && l.turn === s.turn)) ? s.decided : null;
