// View adapter: from a sim state to everything the stage draws.
// Numbers are read from the sim (state + derived helpers). Positions and the mapping of
// quantities to objects are presentation and are listed in the README.
import { runway, netFlow, modelAccuracy, contractReadiness, costsPerTurn, revenuePerTurn, gpuUnits, inferenceNeed, regionKnowledge } from '../sim/fathom-sim.js';
import { ANCHOR, HARBOUR, REGIONS } from './basin.js';

export function viewOf(state, K, know) {
  const s = state;
  const v = { turn: s.turn, season: s.seasonLength };
  v.company = {
    name: s.company.name, cash: s.company.cash, rep: s.company.reputation, tier: s.company.tier, tierName: s.company.tierName,
    lastRevenue: s.company.lastRevenue, lastCosts: s.company.lastCosts, breakdown: s.company.lastCostBreakdown,
    runway: runway(s), net: netFlow(s), costs: costsPerTurn(s), revenue: revenuePerTurn(s), share: s.playerShare,
  };
  // ---- fleet
  v.fleet = s.fleet.map(a => {
    const o = { id: a.id, name: a.name, kind: a.kind, status: a.status, region: a.region, task: a.task ? { ...a.task } : null, condition: a.condition, carrier: a.carrier, risk: a.risk || 0, maintenanceLeft: a.maintenanceLeft };
    if (a.kind === 'vessel') {
      if (a.status === 'maintenance') { o.pos = [...HARBOUR.drydock]; o.heading = 0; o.place = 'drydock'; }
      else if (a.status === 'in-port' || a.status === 'idle' && a.region === 'shelf') { const b = a.id === 'petrel' ? HARBOUR.berth : HARBOUR.kittiwakeBerth; o.pos = [...b]; o.heading = 0; o.place = 'berth'; }
      else if (a.task && (a.status === 'surveying' || a.status === 'at-risk')) {
        const f = K.frontier(a.region, a.task.domain, know.own[a.region + '|' + a.task.domain] ?? 0);
        o.pos = [f.x, f.z]; o.heading = f.heading; o.place = 'survey';
        o.wake = K.swathPath(a.region, a.task.domain, know.own[a.region + '|' + a.task.domain] ?? 0, 1);
      } else if (a.status === 'transit' || a.status === 'returning') {
        const R = REGIONS[a.region]; o.pos = [R.c[0] + 300, R.c[1] + 500]; o.heading = -1.2; o.place = 'transit';
      } else { const R = REGIONS[a.region]; o.pos = [R.c[0], R.c[1]]; o.heading = 0; o.place = 'idle'; }
    } else if (a.kind === 'auv') {
      if (a.status === 'aboard') { o.place = 'aboard'; }
      else if (a.status === 'lost') { o.place = 'lost'; const f = K.frontier(a.region, 'bathymetry', know.own[a.region + '|bathymetry'] ?? 0); o.pos = [f.x, f.z]; }
      else { const d = a.task?.domain || 'bathymetry'; const f = K.frontier(a.region, d, know.own[a.region + '|' + d] ?? 0); o.pos = [f.x, f.z]; o.heading = f.heading; o.place = 'dive'; }
    } else if (a.kind === 'swarm') {
      const d = a.task?.domain || 'biology';
      const f = K.frontier(a.region, d, know.own[a.region + '|' + d] ?? 0); o.pos = [f.x, f.z]; o.heading = f.heading; o.place = 'swarm';
    }
    return o;
  });
  v.auvsAboard = Object.fromEntries(s.fleet.filter(a => a.kind === 'vessel').map(ves => [ves.id, s.fleet.filter(a => a.carrier === ves.id && a.status === 'aboard').length]));

  // ---- models (sim numbers)
  v.models = Object.fromEntries(s.models.map(m => [m.id, { name: m.name, kind: m.kind, version: m.version, status: m.status, acc: modelAccuracy(s, m.id), clients: m.clients, training: m.training ? { ...m.training } : null, freshness: m.freshness, focused: !!m.focused }]));
  v.tidewatchAt = { vesper: modelAccuracy(s, 'tidewatch', 'vesper'), halde: modelAccuracy(s, 'tidewatch', 'halde'), shelf: modelAccuracy(s, 'tidewatch', 'shelf') };

  // ---- GPU
  const total = gpuUnits(s);
  v.gpu = { owned: s.gpu.owned, leased: s.gpu.leased, blocks: s.gpu.blocks.map(b => ({ ...b })), blockUnits: s.gpu.blocks.reduce((a, b) => a + b.units, 0), total, training: s.gpu.training, inference: s.gpu.inference, idle: Math.max(0, total - s.gpu.training - s.gpu.inference), spot: s.gpu.spot, cluster: s.gpu.cluster ? { ...s.gpu.cluster } : null, clusterPrice: s.gpu.clusterPrice, clusterUnits: s.gpu.clusterUnits, need: inferenceNeed(s) };

  // ---- regions
  v.regions = Object.fromEntries(s.regions.map(r => [r.id, { name: r.name, unlocked: r.unlocked, coverage: { ...r.coverage }, knowledge: regionKnowledge(s, r.id), depth: r.depth }]));

  // ---- contracts
  v.contracts = s.contracts.map(c => {
    const o = { id: c.id, name: c.name, client: c.client, status: c.status, region: c.region, needs: c.needs, payout: c.payout, perTurn: c.perTurn, deadline: c.deadline, renewsAt: c.renewsAt, bidders: c.bidders ? [...c.bidders] : [], partner: c.partner, followOn: c.followOn, readiness: contractReadiness(s, c.id) };
    const when = c.status === 'active' ? c.renewsAt : c.deadline;
    o.when = when; o.turnsLeft = when != null ? when - s.turn : null;
    return o;
  });
  // staffs: what each contract's bar is, and where our models and the rival stand
  const ab = s.rivals.find(r => r.id === 'abyssal');
  const me = s.rivals.find(r => r.id === 'meridian');
  const need = (id, i = 0) => s.contracts.find(c => c.id === id)?.needs[i]?.min;   // the client's bar, read from the sim
  const abR = ab.readiness?.['vesper-wind'], abP = ab.projected?.['vesper-wind'];
  v.staffs = {
    'vesper-wind': { at: ANCHOR.vesperStaff, lo: 0.55, hi: 0.95, bar: need('vesper-wind') ?? need('vesper-maint'),
      ours: [{ id: 'bedrock', v: modelAccuracy(s, 'bedrock'), big: true }, { id: 'tidewatch', v: modelAccuracy(s, 'tidewatch', 'vesper') }],
      // PRESENTATION-ONLY: Abyssal's float rides at readiness x their projected accuracy (both sim values)
      rival: abR != null && abP != null ? { id: 'abyssal', v: abR * abP, readiness: abR, projected: abP } : null },
    'halde-shipping': { at: ANCHOR.haldeStaff, lo: 0.55, hi: 0.95, bar: need('halde-shipping'),
      ours: [{ id: 'tidewatch', v: modelAccuracy(s, 'tidewatch', 'halde'), big: true }], rival: null, poached: !!ab.movedOnHalde },
    'corran-cable': { at: ANCHOR.corranStaff, lo: 0.0, hi: 0.6, bar: need('corran-cable'),
      ours: [{ id: 'corran-bathy', v: s.regions.find(r => r.id === 'corran').coverage.bathymetry, big: true }],
      rival: me.readiness?.['corran-cable'] != null ? { id: 'meridian', v: me.readiness['corran-cable'] } : null },
  };
  for (const k of Object.keys(v.staffs)) if (v.staffs[k].bar == null) delete v.staffs[k];

  // other matters (late state, new contracts): a staff in their water, bar from the sim's need
  for (const c of s.contracts) {
    if (v.staffs[c.id] || c.id === 'vesper-maint' || c.status === 'lost' || c.status === 'lapsed') continue;
    const R = REGIONS[c.region]; if (!R) continue;
    const n = c.needs[0];
    const at = c.staffAt || (c.id === 'tidewatch-port' ? [640, 90] : [R.label[0] + 240, R.label[1] + 320]);
    const rv = s.rivals.find(r => r.readiness && r.readiness[c.id] != null);
    const approach = c.id === 'tidewatch-port' ? { dir: [0.9, -0.35], step: 120 } : null;
    const hidden = c.id === 'tidewatch-port'; // the pilot boat carries this one
    v.staffs[c.id] = n.model
      ? { at, lo: 0.55, hi: 0.95, bar: n.min, ours: [{ id: n.model, v: modelAccuracy(s, n.model, c.region), big: true }], rival: rv ? { id: rv.id, v: rv.readiness[c.id] } : null, approach, hidden }
      : { at, lo: 0, hi: Math.min(1, n.min * 1.25), bar: n.min, ours: [{ id: c.region + '-' + n.data, v: s.regions.find(r => r.id === c.region).coverage[n.data], big: true }], rival: rv ? { id: rv.id, v: rv.readiness[c.id] } : null };
  }

  // ---- rivals
  v.rivals = Object.fromEntries(s.rivals.map(r => [r.id, { name: r.name, archetype: r.archetype, share: r.share, gpu: r.gpu, cash: r.cash, strengths: r.strengths, moves: r.moves.slice(-3), lastMove: r.moves[r.moves.length - 1]?.text || '', movedOnHalde: !!r.movedOnHalde, readiness: r.readiness ? { ...r.readiness } : null, openToPartner: r.openToPartner }]));
  v.playerShare = s.playerShare;
  // rival hulls at sea (positions are presentation; presence follows sim facts)
  v.rivalShips = [];
  const fr = (r, key, c) => { const f = K.frontier(r, key, c); return { pos: [f.x, f.z], heading: f.heading, wake: K.swathPath(r, key, c, 0).slice(-8) }; };
  v.rivalShips.push({ id: 'abyssal-vesper', rival: 'abyssal', ...fr('vesper', 'rival-abyssal', know.est.abyssal.vesper) });
  v.rivalShips.push({ id: 'abyssal-corran', rival: 'abyssal', ...fr('corran', 'rival-abyssal', know.est.abyssal.corran) });
  if (ab.movedOnHalde) v.rivalShips.push({ id: 'abyssal-halde', rival: 'abyssal', ...fr('halde', 'rival-abyssal', 0.25) });
  v.rivalShips.push({ id: 'tidewright-halde', rival: 'tidewright', ...fr('halde', 'rival-tidewright', know.est.tidewright.halde) });
  v.rivalShips.push({ id: 'meridian-corran', rival: 'meridian', ...fr('corran', 'rival-meridian', know.est.meridian.corran) });
  v.partnerships = (s.partnerships || []).map(p => ({ ...p }));
  v.decided = s.decided;
  return v;
}

export const fmtM = (x) => `${x.toFixed(2)}M`;
// The sim counts turns; one turn is one month here. Presentation-only rewording of sim sentences.
export const months = (t) => String(t).replace(/\b(\d+) turns\b/g, '$1 months').replace(/\b1 turn\b/g, '1 month').replace(/\bturn\(s\)/g, 'month(s)').replace(/\bper turn\b/g, 'a month').replace(/\bturns\b/g, 'months').replace(/\bturn\b/g, 'month');
// A rule the sim applies but does not expose as data (fathom-sim.js, resolveTurn step 9):
// tier 3 needs reputation 70 and the Vesper Banks siting won. Listed in the README as an adapter.
export const SIM_RULES = { tier3Rep: 70, tier3Contract: 'vesper-wind' };
export const pct = (x) => `${Math.round(x * 100)}%`;
