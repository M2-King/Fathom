// FATHOM — shared prototype simulation core.
//
// PROTOTYPE · SIMULATED DATA. This is a reconstruction written for the
// creative-direction prototypes. The real game's source code was not available;
// systems follow the gameplay contract in design/00-brief.md §2, and every
// number, name and formula here is a placeholder to be reconciled with the real
// game before production. Presentation layers must treat this module as the
// single source of game truth and never fake outcomes.
//
// API (all pure data; no DOM):
//   const game = createGame(seed?)            -> live game object
//   game.state                                -> current state (read-only by convention)
//   game.do(action)                           -> apply a player action this turn; returns {ok, msg}
//   game.endTurn()                            -> resolve the turn; returns array of events
//   game.preview(actions, turns = 4)          -> projected futures without touching the live game
//   game.decision                             -> the Vesper Banks decision {id, title, options:[...]}
//   game.choose(optionId)                     -> apply decision option 'A' | 'B' | 'C'
//   game.undo()                               -> revert the last action of this turn
//   derived helpers: runway(state), netFlow(state), modelAccuracy(state, id, regionId),
//                    regionKnowledge(state, regionId), contractReadiness(state, contractId)
//
// Action shapes:
//   {type:'assign', vessel, region, domain}      send a vessel / swarm to survey
//   {type:'recall', vessel}                      bring an asset home (AUV out of danger, etc.)
//   {type:'allocate', training, inference}       split GPU units
//   {type:'lease', units}                        lease more GPU units at spot (negative = release)
//   {type:'buyCluster'}                          buy the 64-unit cluster (2 turns to install)
//   {type:'bid', contract} / {type:'withdraw', contract}
//   {type:'partner', rival, give, get}           data-sharing deal (domains + regions)
//   {type:'focus', model}                        prioritise one model's training

export const DOMAINS = ['bathymetry', 'currents', 'seabed', 'biology', 'acoustics', 'weather'];
export const DOMAIN_LABEL = {
  bathymetry: 'Bathymetry', currents: 'Currents', seabed: 'Seabed', biology: 'Biology',
  acoustics: 'Acoustics', weather: 'Surface weather',
};

// ---------- deterministic RNG ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;
const clone = (o) => JSON.parse(JSON.stringify(o));

// ---------- the Turn 14 scenario ----------
function scenario() {
  const cov = (b, c, s, bi, a, w) => ({ bathymetry: b, currents: c, seabed: s, biology: bi, acoustics: a, weather: w });
  return {
    turn: 14,
    seasonLength: 36,
    rngState: 0,
    company: {
      name: 'Lantern Deep',
      cash: 4.82,            // millions of credits
      reputation: 62,        // 0..100
      tier: 2,
      tierName: 'Regional operator',
      lastRevenue: 0.48,
      lastCosts: 0.61,
      lastCostBreakdown: { fleet: 0.27, gpu: 0.22, staff: 0.12 },
      staffCost: 0.12,
    },
    history: [
      // turns 9..14 (for sparklines)
      { turn: 9, cash: 5.31, revenue: 0.44, costs: 0.55, reputation: 57 },
      { turn: 10, cash: 5.2, revenue: 0.44, costs: 0.56, reputation: 58 },
      { turn: 11, cash: 5.08, revenue: 0.46, costs: 0.58, reputation: 60 },
      { turn: 12, cash: 4.99, revenue: 0.47, costs: 0.59, reputation: 61 },
      { turn: 13, cash: 4.95, revenue: 0.48, costs: 0.6, reputation: 61 },
      { turn: 14, cash: 4.82, revenue: 0.48, costs: 0.61, reputation: 62 },
    ],
    regions: [
      { id: 'shelf', name: 'Shelf North', depth: [40, 220], character: 'Broad continental shelf, home port, well charted.',
        unlocked: true, coverage: cov(0.86, 0.74, 0.69, 0.58, 0.41, 0.83), port: true },
      { id: 'halde', name: 'Halde Strait', depth: [60, 480], character: 'Narrow strait, fierce tidal currents, busy shipping lane.',
        unlocked: true, coverage: cov(0.62, 0.54, 0.31, 0.22, 0.35, 0.64) },
      { id: 'vesper', name: 'Vesper Banks', depth: [12, 90], character: 'Shallow sandbanks; offshore-wind consortium interest; contested.',
        unlocked: true, coverage: cov(0.57, 0.71, 0.38, 0.29, 0.12, 0.55) },
      { id: 'corran', name: 'Corran Trench', depth: [900, 6200], character: 'Deep trench, barely known, cable routes and high value.',
        unlocked: true, coverage: cov(0.09, 0.14, 0.04, 0.02, 0.06, 0.31) },
      { id: 'ember', name: 'Ember Ridge', depth: [1400, 3900], character: 'Volcanic ridge with hydrothermal vents. Locked until tier 3.',
        unlocked: false, coverage: cov(0, 0.03, 0, 0, 0, 0.12) },
    ],
    fleet: [
      { id: 'petrel', name: 'Petrel', kind: 'vessel', klass: 'Survey vessel', status: 'surveying', region: 'halde',
        task: { domain: 'currents', progress: 4, length: 8 }, condition: 0.82, upkeep: 0.11, rate: 0.06, transit: 0 },
      { id: 'kittiwake', name: 'Kittiwake', kind: 'vessel', klass: 'Survey vessel', status: 'maintenance', region: 'shelf',
        task: null, maintenanceLeft: 1, condition: 0.64, upkeep: 0.07, rate: 0.06, transit: 0 },
      { id: 'auv-1', name: 'AUV Wren', kind: 'auv', klass: 'Autonomous sub', status: 'aboard', carrier: 'petrel', region: 'halde',
        task: null, condition: 0.9, upkeep: 0.015, rate: 0.03, transit: 0 },
      { id: 'auv-2', name: 'AUV Tern', kind: 'auv', klass: 'Autonomous sub', status: 'aboard', carrier: 'petrel', region: 'halde',
        task: null, condition: 0.88, upkeep: 0.015, rate: 0.03, transit: 0 },
      { id: 'auv-3', name: 'AUV Skua', kind: 'auv', klass: 'Autonomous sub', status: 'at-risk', region: 'corran',
        task: { domain: 'bathymetry', progress: 2, length: 6 }, condition: 0.41, upkeep: 0.02, rate: 0.025, transit: 0,
        risk: 0.22 },
      { id: 'gliders', name: 'Glider swarm', kind: 'swarm', klass: '12 gliders', status: 'surveying', region: 'shelf',
        task: { domain: 'biology', progress: 3, length: 12, secondary: 'weather' }, condition: 0.95, upkeep: 0.04, rate: 0.02, transit: 0 },
    ],
    models: [
      { id: 'tidewatch', name: 'Tidewatch', kind: 'Current forecaster', version: 3, domain: 'currents', status: 'serving',
        accuracy: 0.81, clients: 2, inferenceNeed: 12, freshness: 1.0 },
      { id: 'shoal', name: 'Shoal', kind: 'Fish-stock estimator', version: 1, domain: 'biology', status: 'serving',
        accuracy: 0.64, clients: 0, inferenceNeed: 4, freshness: 1.0 },
      { id: 'bedrock', name: 'Bedrock', kind: 'Seabed classifier', version: 2, domain: 'seabed', status: 'training',
        accuracy: 0.74, clients: 0, inferenceNeed: 4, training: { progress: 6, length: 10 }, focusRegion: 'vesper' },
    ],
    gpu: {
      owned: 48, leased: 16, training: 40, inference: 20,
      spot: 0.0074,            // M credits per unit per turn (lease price)
      spotHistory: [0.0061, 0.0063, 0.0066, 0.0071, 0.0074],
      ownedCost: 0.0025,       // power + maintenance per owned unit per turn
      cluster: null,           // {units, installLeft}
      clusterPrice: 1.9, clusterUnits: 64,
      blocks: [],              // short-term block leases [{units, turnsLeft, costPerTurn}]
    },
    contracts: [
      { id: 'halde-shipping', name: 'Halde Strait Shipping Advisory', client: 'Strait Shipping Alliance', status: 'active',
        region: 'halde', needs: [{ model: 'tidewatch', min: 0.8 }], perTurn: 0.31, renewsAt: 18,
        note: 'Renews at turn 18 if Tidewatch stays at 80% or better.' },
      { id: 'tidewatch-port', name: 'Port Pilotage Forecasts', client: 'Shelf North Port Authority', status: 'active',
        region: 'shelf', needs: [{ model: 'tidewatch', min: 0.7 }], perTurn: 0.17, renewsAt: 26 },
      { id: 'vesper-wind', name: 'Vesper Banks Offshore Wind Siting', client: 'Vesper Wind Consortium', status: 'bidding',
        region: 'vesper', needs: [{ model: 'bedrock', min: 0.8 }, { model: 'tidewatch', min: 0.8 }], payout: 2.6,
        followOn: 'Maintenance forecasts, 0.12M per turn', deadline: 17, bidders: ['player', 'abyssal'] },
      { id: 'corran-cable', name: 'Corran Cable Route Survey', client: 'Telecom cable consortium', status: 'open',
        region: 'corran', needs: [{ data: 'bathymetry', min: 0.5 }], payout: 1.4, deadline: 22, bidders: ['meridian'] },
    ],
    rivals: [
      { id: 'abyssal', name: 'Abyssal Analytics', archetype: 'Incumbent giant', share: 0.41, gpu: 512 + 128, cash: 61,
        temperament: 'aggressive', strengths: ['GPU scale', 'Deep-water fleet'],
        readiness: { 'vesper-wind': 0.62 }, projected: { 'vesper-wind': 0.82 },
        moves: [{ turn: 13, text: 'Bought 128 GPUs.' }, { turn: 14, text: 'Filed a bid for Vesper Banks wind siting.' }] },
      { id: 'tidewright', name: 'Tidewright', archetype: 'Scrappy startup', share: 0.09, gpu: 40, cash: 2.1,
        temperament: 'opportunistic', strengths: ['Halde Strait currents', 'Fast small boats'],
        openToPartner: true, holds: { vesper: { seabed: 0.2 } },
        moves: [{ turn: 12, text: 'Raised a seed round.' }, { turn: 14, text: 'Offered a data-sharing deal.' }] },
      { id: 'meridian', name: 'Meridian Hydrographic', archetype: 'State-backed surveyor', share: 0.22, gpu: 96, cash: 18,
        temperament: 'slow', strengths: ['Shelf North charts', 'Government trust'],
        readiness: { 'corran-cable': 0.18 },
        moves: [{ turn: 11, text: 'Won the Shelf North harbour survey.' }] },
    ],
    partnerships: [],
    playerShare: 0.11,
    actionsThisTurn: [],
    decided: null,
    log: [{ turn: 14, kind: 'turn', text: 'Turn 14 begins. Abyssal Analytics has bid on Vesper Banks.' }],
  };
}

// ---------- derived values ----------
export function costsPerTurn(s) {
  const fleet = s.fleet.reduce((a, v) => a + (v.status === 'lost' ? 0 : v.upkeep * (v.status === 'maintenance' ? 0.6 : 1)), 0);
  const gpu = s.gpu.owned * s.gpu.ownedCost + s.gpu.leased * s.gpu.spot + s.gpu.blocks.reduce((a, b) => a + b.costPerTurn, 0);
  return { fleet: round(fleet), gpu: round(gpu), staff: s.company.staffCost, total: round(fleet + gpu + s.company.staffCost) };
}
export function revenuePerTurn(s) {
  return round(s.contracts.filter(c => c.status === 'active').reduce((a, c) => a + (c.perTurn || 0), 0));
}
export function netFlow(s) { return round(revenuePerTurn(s) - costsPerTurn(s).total); }
// runway = how many turns of costs current cash covers if revenue stopped
export function runway(s) { return round(s.company.cash / Math.max(0.01, costsPerTurn(s).total), 1); }
export function gpuUnits(s) { return s.gpu.owned + s.gpu.leased + s.gpu.blocks.reduce((a, b) => a + b.units, 0); }
export function inferenceNeed(s) { return s.models.filter(m => m.status === 'serving').reduce((a, m) => a + m.inferenceNeed, 0); }
export function regionKnowledge(s, regionId) {
  const r = s.regions.find(r => r.id === regionId);
  return round(DOMAINS.reduce((a, d) => a + r.coverage[d], 0) / DOMAINS.length);
}

// potential accuracy a model can reach given data (data-limited ceiling)
function modelCeiling(s, m, regionId) {
  const r = s.regions.find(x => x.id === (regionId || m.focusRegion || 'halde'));
  const c = r ? r.coverage[m.domain] : 0.5;
  const cc = clamp(c);
  switch (m.id) {
    case 'bedrock': {
      // more training compute squeezes a little more out of the same data; how much is uncertain
      const extra = clamp((s.gpu.training - 40) / 32);
      const luck = s.gpu.bruteLuck ?? 0.5;
      return 0.685 + 0.25 * cc + extra * (0.01 + 0.05 * luck);
    }
    case 'tidewatch': return 0.70 + 0.2 * cc;
    case 'shoal': return 0.5 + 0.3 * cc;
    default: return 0.6 + 0.3 * cc;
  }
}
export function modelAccuracy(s, id, regionId) {
  const m = s.models.find(x => x.id === id);
  if (!m) return 0;
  if (id === 'tidewatch' && regionId) {
    // regional skill: global accuracy shifted by local data quality
    const r = s.regions.find(x => x.id === regionId);
    return round(clamp(m.accuracy + (r.coverage.currents - 0.6) * 0.12, 0, 0.99));
  }
  return round(m.accuracy);
}
export function contractReadiness(s, contractId) {
  const c = s.contracts.find(x => x.id === contractId);
  if (!c) return 0;
  const parts = c.needs.map(n => {
    if (n.model) return clamp(modelAccuracy(s, n.model, c.region) / n.min);
    const r = s.regions.find(x => x.id === c.region);
    return clamp(r.coverage[n.data] / n.min);
  });
  return round(Math.min(...parts));
}

// ---------- the Vesper Banks decision ----------
const DECISION = {
  id: 'vesper',
  title: 'Win Vesper Banks before Abyssal does',
  question: 'Bedrock needs better Vesper Banks seabed data to clear 80% by turn 17. How do you get it?',
  options: [
    { id: 'A', short: 'Divert Petrel', title: 'Divert R/V Petrel to Vesper Banks',
      body: 'Two turns of seabed survey on the Banks. Bedrock should clear 84%. The Halde Strait current survey stalls and Tidewatch drifts toward 79% before the shipping renewal.',
      actions: [{ type: 'assign', vessel: 'petrel', region: 'vesper', domain: 'seabed', turns: 2, thenReturn: { region: 'halde', domain: 'currents' } }] },
    { id: 'B', short: 'Buy compute', title: 'Lease 32 GPUs and brute-force Bedrock',
      body: 'Retrain on the data you have with far more compute. Costs 0.42M at the inflated spot price over three turns. Accuracy lands between 79% and 82%: a gamble.',
      actions: [{ type: 'lease', units: 32, turns: 3, costPerTurn: 0.14 }, { type: 'allocate', training: 72, inference: 20 }, { type: 'focus', model: 'bedrock' }] },
    { id: 'C', short: 'Partner with Tidewright', title: 'Trade data with Tidewright',
      body: 'Give Tidewright your Halde Strait current data; get their Vesper Banks seabed samples. Bedrock reaches about 83% cheaply, but Tidewright grows in your best market and takes 25% of the payout.',
      actions: [{ type: 'partner', rival: 'tidewright', give: { domain: 'currents', region: 'halde' }, get: { domain: 'seabed', region: 'vesper', amount: 0.24 }, payoutShare: 0.25 }] },
  ],
};

// ---------- core rules ----------
function applyAction(s, a) {
  const say = (t) => ({ ok: true, msg: t });
  switch (a.type) {
    case 'assign': {
      const v = s.fleet.find(x => x.id === a.vessel);
      if (!v || v.status === 'lost') return { ok: false, msg: 'That asset is not available.' };
      if (v.status === 'maintenance') return { ok: false, msg: `${v.name} is in maintenance for ${v.maintenanceLeft} more turn(s).` };
      const r = s.regions.find(x => x.id === a.region);
      if (!r || !r.unlocked) return { ok: false, msg: 'That region is not open to you yet.' };
      const moving = v.region !== a.region;
      v.transit = moving ? (a.region === 'corran' || v.region === 'corran' ? 1 : 0) : 0;
      v.region = a.region;
      v.status = v.transit ? 'transit' : 'surveying';
      v.task = { domain: a.domain, progress: 0, length: a.turns || 6, thenReturn: a.thenReturn || null, paused: null };
      if (a.vessel === 'petrel' && a.region !== 'halde') {
        // the Halde current survey is paused, not lost
        v.pausedTask = { region: 'halde', domain: 'currents', progress: 4, length: 8 };
      }
      return say(`${v.name} ordered to survey ${DOMAIN_LABEL[a.domain].toLowerCase()} in ${r.name}.`);
    }
    case 'recall': {
      const v = s.fleet.find(x => x.id === a.vessel);
      if (!v) return { ok: false, msg: 'Unknown asset.' };
      v.status = 'returning'; v.task = null; v.risk = 0; v.transit = 1; v.region = 'shelf';
      return say(`${v.name} recalled to Shelf North.`);
    }
    case 'allocate': {
      const total = gpuUnits(s);
      const t = Math.max(0, Math.min(a.training, total));
      const i = Math.max(0, Math.min(a.inference, total - t));
      s.gpu.training = t; s.gpu.inference = i;
      return say(`Compute split: ${t} training, ${i} inference, ${total - t - i} idle.`);
    }
    case 'lease': {
      if (a.turns) {
        // short-term block lease: fixed price per turn for a fixed number of turns
        const costPerTurn = a.costPerTurn ?? round(a.units * s.gpu.spot * 1.1);
        s.gpu.blocks.push({ units: a.units, turnsLeft: a.turns, costPerTurn });
        s.gpu.spot = round(s.gpu.spot * 1.06, 4); // your demand pushes the spot price up
        return say(`Leased a block of ${a.units} GPU units for ${a.turns} turns at ${costPerTurn.toFixed(2)}M per turn.`);
      }
      s.gpu.leased = Math.max(0, s.gpu.leased + a.units);
      if (a.units > 0) s.gpu.spot = round(s.gpu.spot * 1.03, 4);
      s.gpu.training = Math.min(s.gpu.training, gpuUnits(s) - s.gpu.inference);
      return say(a.units > 0 ? `Leased ${a.units} GPU units at ${(s.gpu.spot * 1000).toFixed(1)}k per unit per turn.` : `Released ${-a.units} leased units.`);
    }
    case 'buyCluster': {
      if (s.gpu.cluster) return { ok: false, msg: 'A cluster is already on order.' };
      if (s.company.cash < s.gpu.clusterPrice) return { ok: false, msg: 'Not enough cash.' };
      s.company.cash = round(s.company.cash - s.gpu.clusterPrice);
      s.gpu.cluster = { units: s.gpu.clusterUnits, installLeft: 2 };
      return say('Ordered a 64-unit cluster. Installed in 2 turns.');
    }
    case 'focus': {
      s.models.forEach(m => { m.focused = m.id === a.model; });
      return say('Training focus set.');
    }
    case 'bid': {
      const c = s.contracts.find(x => x.id === a.contract);
      if (!c) return { ok: false, msg: 'Unknown contract.' };
      if (!c.bidders.includes('player')) c.bidders.push('player');
      c.status = 'bidding';
      return say(`Bid placed on ${c.name}.`);
    }
    case 'withdraw': {
      const c = s.contracts.find(x => x.id === a.contract);
      if (!c) return { ok: false, msg: 'Unknown contract.' };
      c.bidders = c.bidders.filter(b => b !== 'player');
      c.status = 'open';
      return say(`Withdrew from ${c.name}.`);
    }
    case 'partner': {
      s.partnerships.push({ rival: a.rival, give: a.give, get: a.get, payoutShare: a.payoutShare || 0, since: s.turn });
      if (a.get) {
        const gr = s.regions.find(x => x.id === a.get.region);
        gr.coverage[a.get.domain] = round(clamp(gr.coverage[a.get.domain] + a.get.amount));
      }
      const rv = s.rivals.find(r => r.id === a.rival);
      rv.share = round(rv.share + 0.02);
      rv.moves.push({ turn: s.turn, text: `Signed a data-sharing deal with ${s.company.name}.` });
      const c = s.contracts.find(x => x.id === 'vesper-wind');
      if (c && a.rival === 'tidewright') c.partner = 'tidewright';
      return say(`Partnership with ${rv.name} signed.`);
    }
    default: return { ok: false, msg: 'Unknown action.' };
  }
}

// mode: 'live' (random), 'expected', 'low' (pessimistic), 'high' (optimistic)
function resolveTurn(s, rng, mode = 'live') {
  const expected = mode !== 'live';
  const ev = [];
  if (s.gpu.training > 40 && s.gpu.bruteLuck === undefined) {
    s.gpu.bruteLuck = mode === 'live' ? rng() : mode === 'low' ? 0 : mode === 'high' ? 1 : 0.5;
  }
  const push = (kind, text, extra = {}) => ev.push({ turn: s.turn, kind, text, ...extra });
  const roll = () => (expected ? 0.5 : rng());

  // 1. fleet operations and data acquisition
  for (const v of s.fleet) {
    if (v.status === 'lost') continue;
    if (v.status === 'maintenance') {
      v.maintenanceLeft -= 1;
      if (v.maintenanceLeft <= 0) { v.status = 'in-port'; v.condition = 0.92; push('fleet', `${v.name} is out of maintenance and ready in Shelf North.`, { asset: v.id }); }
      continue;
    }
    if (v.transit > 0) { v.transit -= 1; if (v.transit === 0) v.status = v.task ? 'surveying' : 'in-port'; continue; }
    if (v.status === 'at-risk') {
      const lostChance = mode === 'live' ? v.risk : mode === 'low' ? 1 : 0;
      if (roll() < lostChance) { v.status = 'lost'; v.task = null; push('fleet', `Contact lost with ${v.name} in Corran Trench.`, { asset: v.id, severity: 'bad' }); continue; }
    }
    if (v.task && (v.status === 'surveying' || v.status === 'at-risk')) {
      const r = s.regions.find(x => x.id === v.region);
      let rate = v.rate * (0.85 + 0.3 * v.condition);
      if (v.task.domain === 'seabed' && r.id === 'vesper') rate *= 2; // shallow banks survey fast
      if (v.id === 'petrel') rate += 0.012 * s.fleet.filter(x => x.carrier === 'petrel' && x.status === 'aboard').length; // AUVs aboard help
      r.coverage[v.task.domain] = round(clamp(r.coverage[v.task.domain] + rate));
      if (v.task.secondary) r.coverage[v.task.secondary] = round(clamp(r.coverage[v.task.secondary] + rate * 0.5));
      v.task.progress += 1;
      v.condition = round(clamp(v.condition - 0.015));
      if (v.task.progress >= v.task.length) {
        push('data', `${v.name} finished its ${DOMAIN_LABEL[v.task.domain].toLowerCase()} survey of ${r.name}.`, { asset: v.id, region: r.id });
        if (v.task.thenReturn || v.pausedTask) {
          const back = v.pausedTask || { region: v.task.thenReturn.region, domain: v.task.thenReturn.domain, progress: 0, length: 6 };
          v.region = back.region; v.status = 'transit'; v.transit = 1;
          v.task = { domain: back.domain, progress: back.progress, length: back.length };
          v.pausedTask = null;
          push('fleet', `${v.name} returns to ${s.regions.find(x => x.id === back.region).name} to resume ${DOMAIN_LABEL[back.domain].toLowerCase()}.`, { asset: v.id });
        } else { v.task = null; v.status = 'idle'; }
      }
    }
  }

  // 2. data freshness: current data ages if nobody is surveying Halde currents
  const haldeCurrentsActive = s.fleet.some(v => v.region === 'halde' && v.task && v.task.domain === 'currents' && v.status === 'surveying');
  const tw = s.models.find(m => m.id === 'tidewatch');
  if (!haldeCurrentsActive) { tw.freshness = round(clamp(tw.freshness - 0.25)); }
  else { tw.freshness = round(clamp(tw.freshness + 0.3)); }

  // 3. model development (GPU powered)
  const focused = s.models.find(m => m.focused);
  const trainingModels = s.models.filter(m => m.status === 'training');
  for (const m of s.models) {
    const ceiling = modelCeiling(s, m);
    if (m.status === 'training') {
      const share = focused ? (m === focused ? 0.85 : 0.15 / Math.max(1, trainingModels.length - 1)) : 1 / trainingModels.length;
      const units = s.gpu.training * share;
      const speed = units / 40; // 40 units = one step per turn
      m.training.progress = round(Math.min(m.training.length, m.training.progress + speed), 2);
      const k = clamp(0.5 * Math.sqrt(speed), 0, 0.85);
      m.accuracy = round(m.accuracy + (ceiling - m.accuracy) * k);
      if (m.training.progress >= m.training.length) {
        m.status = 'serving'; m.version += 1; m.training = null;
        push('model', `${m.name} v${m.version} finished training at ${(m.accuracy * 100).toFixed(0)}%.`, { model: m.id, severity: 'good' });
      }
    } else if (m.id === 'tidewatch') {
      // serving model: tracks the ceiling, decays when data goes stale
      const target = ceiling - (1 - m.freshness) * 0.05;
      m.accuracy = round(m.accuracy + (target - m.accuracy) * 0.5 - (m.freshness < 0.8 ? 0.004 : 0));
    }
  }

  // 4. inference capacity: under-serving hurts reputation
  const need = inferenceNeed(s);
  if (s.gpu.inference < need) {
    s.company.reputation = Math.max(0, s.company.reputation - 2);
    push('gpu', `Inference is short by ${need - s.gpu.inference} units. Clients notice slow forecasts.`, { severity: 'bad' });
  }

  // 5. GPU market
  if (s.gpu.cluster && s.gpu.cluster.installLeft > 0) {
    s.gpu.cluster.installLeft -= 1;
    if (s.gpu.cluster.installLeft === 0) { s.gpu.owned += s.gpu.cluster.units; s.gpu.cluster = null; push('gpu', 'The new 64-unit cluster is online.', { severity: 'good' }); }
  }
  // (block leases are charged in the economy step, then expire)
  const drift = expected ? 0.03 : 0.01 + rng() * 0.05;
  s.gpu.spot = round(s.gpu.spot * (1 + drift), 4);
  s.gpu.spotHistory.push(s.gpu.spot);

  // 6. rivals act
  const ab = s.rivals.find(r => r.id === 'abyssal');
  if (ab.readiness && ab.readiness['vesper-wind'] !== undefined) {
    ab.readiness['vesper-wind'] = round(clamp(ab.readiness['vesper-wind'] + 0.13));
  }
  const petrelAway = s.fleet.find(v => v.id === 'petrel').region !== 'halde';
  if (petrelAway && !ab.movedOnHalde) {
    ab.movedOnHalde = true;
    ab.moves.push({ turn: s.turn, text: 'Sent a survey ship into Halde Strait while Petrel is away.' });
    push('rival', 'Abyssal Analytics is probing Halde Strait while Petrel is away. The shipping alliance is listening.', { rival: 'abyssal', severity: 'warn' });
  }
  const tide = s.rivals.find(r => r.id === 'tidewright');
  if (s.partnerships.some(p => p.rival === 'tidewright')) {
    tide.share = round(tide.share + 0.006);
    if (s.turn === 15) push('rival', 'Tidewright is pitching Halde Strait forecasts built partly on your data.', { rival: 'tidewright', severity: 'warn' });
  }
  const mer = s.rivals.find(r => r.id === 'meridian');
  if (mer.readiness['corran-cable'] !== undefined) mer.readiness['corran-cable'] = round(clamp(mer.readiness['corran-cable'] + 0.07));

  // 7. economy
  const cost = costsPerTurn(s);
  const revenue = revenuePerTurn(s);
  s.company.cash = round(s.company.cash + revenue - cost.total);
  s.company.lastRevenue = revenue;
  s.company.lastCosts = cost.total;
  s.company.lastCostBreakdown = { fleet: cost.fleet, gpu: cost.gpu, staff: cost.staff };
  for (const b of s.gpu.blocks) b.turnsLeft -= 1;
  if (s.gpu.blocks.some(b => b.turnsLeft <= 0)) {
    s.gpu.blocks = s.gpu.blocks.filter(b => b.turnsLeft > 0);
    s.gpu.training = Math.max(0, Math.min(s.gpu.training, gpuUnits(s) - s.gpu.inference));
    push('gpu', 'The short-term GPU block lease has ended.');
  }

  // advance the clock
  s.turn += 1;

  // 8. contracts resolve on their deadlines / renewals
  for (const c of s.contracts) {
    if (c.status === 'bidding' && c.deadline === s.turn) {
      const ours = c.needs.map(n => n.model ? modelAccuracy(s, n.model, c.region) : 0);
      const qualifies = c.needs.every(n => n.model ? modelAccuracy(s, n.model, c.region) >= n.min : true);
      const bedrock = modelAccuracy(s, 'bedrock');
      const abyssalAcc = mode === 'live' ? 0.805 + rng() * 0.03 : mode === 'low' ? 0.835 : mode === 'high' ? 0.805 : 0.82;
      if (qualifies && bedrock > abyssalAcc) {
        const share = s.partnerships.find(p => p.rival === 'tidewright')?.payoutShare || 0;
        const pay = round(c.payout * (1 - share));
        c.status = 'won'; s.company.cash = round(s.company.cash + pay); s.company.reputation = Math.min(100, s.company.reputation + 8);
        s.contracts.push({ id: 'vesper-maint', name: 'Vesper Banks Maintenance Forecasts', client: c.client, status: 'active', region: 'vesper',
          needs: [{ model: 'bedrock', min: 0.75 }], perTurn: 0.12, renewsAt: s.turn + 12 });
        s.playerShare = round(s.playerShare + 0.04); ab.share = round(ab.share - 0.02);
        push('contract', `Won ${c.name}: ${(bedrock * 100).toFixed(0)}% against Abyssal's ${(abyssalAcc * 100).toFixed(0)}%. +${pay.toFixed(2)}M${share ? ' after Tidewright\'s share' : ''}.`, { contract: c.id, severity: 'good', ours, theirs: abyssalAcc });
      } else {
        c.status = 'lost'; s.company.reputation = Math.max(0, s.company.reputation - 3); ab.share = round(ab.share + 0.02);
        push('contract', `Lost ${c.name} to Abyssal Analytics (${(bedrock * 100).toFixed(0)}% against ${(abyssalAcc * 100).toFixed(0)}%).`, { contract: c.id, severity: 'bad', ours, theirs: abyssalAcc });
      }
    }
    if (c.status === 'active' && c.renewsAt === s.turn) {
      const abyssalPoaching = c.id === 'halde-shipping' && ab.movedOnHalde;
      // if Abyssal has been courting the client, they table a rival offer you must beat
      const rivalOffer = !abyssalPoaching ? 0 : mode === 'live' ? 0.8 + rng() * 0.03 : mode === 'low' ? 0.83 : mode === 'high' ? 0.8 : 0.815;
      const ok = c.needs.every(n => modelAccuracy(s, n.model, c.region) >= Math.max(n.min, rivalOffer));
      if (ok) {
        c.renewsAt = s.turn + 12;
        if (c.id === 'halde-shipping' && s.partnerships.some(p => p.rival === 'tidewright')) {
          c.perTurn = round(c.perTurn * 0.84);
          push('contract', `${c.name} renewed, but Tidewright undercut you: ${c.perTurn.toFixed(2)}M per turn now.`, { contract: c.id, severity: 'warn' });
        } else push('contract', `${c.name} renewed for another 12 turns.`, { contract: c.id, severity: 'good' });
      } else {
        c.status = abyssalPoaching ? 'lost' : 'lapsed';
        s.company.reputation = Math.max(0, s.company.reputation - 6);
        push('contract', abyssalPoaching
          ? `${c.name} went to Abyssal Analytics: their ${(rivalOffer * 100).toFixed(0)}% offer beat Tidewatch.`
          : `${c.name} was not renewed: Tidewatch fell below ${(c.needs[0].min * 100).toFixed(0)}%.`, { contract: c.id, severity: 'bad' });
      }
    }
    if ((c.status === 'open' || c.status === 'bidding') && c.deadline && c.deadline === s.turn && c.id === 'corran-cable') {
      const r = s.regions.find(x => x.id === 'corran');
      if (c.bidders.includes('player') && r.coverage.bathymetry >= 0.5) {
        c.status = 'won'; s.company.cash = round(s.company.cash + c.payout); s.company.reputation += 5;
        push('contract', `Won ${c.name}. +${c.payout.toFixed(2)}M.`, { contract: c.id, severity: 'good' });
      } else { c.status = 'lost'; push('contract', `${c.name} went to Meridian Hydrographic.`, { contract: c.id }); }
    }
  }

  // 9. progression
  if (s.company.tier === 2 && s.company.reputation >= 70 && s.contracts.some(c => c.id === 'vesper-wind' && c.status === 'won')) {
    s.company.tier = 3; s.company.tierName = 'Basin authority';
    const ember = s.regions.find(r => r.id === 'ember'); ember.unlocked = true;
    push('progress', 'Lantern Deep is now a tier 3 Basin authority. Ember Ridge is open to survey.', { severity: 'good' });
  }

  s.history.push({ turn: s.turn, cash: s.company.cash, revenue, costs: s.company.lastCosts, reputation: s.company.reputation });
  s.actionsThisTurn = [];
  return ev;
}

// ---------- public game object ----------
export function createGame(seed = 1402) {
  let s = scenario();
  const rng = mulberry32(seed);
  const undoStack = [];
  const game = {
    get state() { return s; },
    decision: DECISION,
    do(action) {
      undoStack.push(clone(s));
      const res = applyAction(s, action);
      if (!res.ok) undoStack.pop(); else s.actionsThisTurn.push(action);
      return res;
    },
    choose(optionId) {
      if (s.decided) return { ok: false, msg: `Already decided this turn: option ${s.decided}.` };
      const opt = DECISION.options.find(o => o.id === optionId);
      if (!opt) return { ok: false, msg: 'Unknown option.' };
      undoStack.push(clone(s));
      for (const a of opt.actions) applyAction(s, a);
      s.decided = optionId;
      s.log.push({ turn: s.turn, kind: 'decision', text: `Decision: ${opt.title}.` });
      return { ok: true, msg: opt.title };
    },
    undo() {
      if (!undoStack.length) return false;
      s = undoStack.pop();
      return true;
    },
    endTurn() {
      undoStack.length = 0;
      const ev = resolveTurn(s, rng, 'live');
      s.log.push(...ev);
      s.log.push({ turn: s.turn, kind: 'turn', text: `Turn ${s.turn} begins.` });
      return ev;
    },
    // Project futures without touching the live game. `actions` may be an option id
    // ('A' | 'B' | 'C'), an array of actions, or null (do nothing). Returns per-turn
    // series and the events that would happen, using expected values (no luck).
    // Returns {frames, low, high, events, final}: frames are the expected path,
    // low/high the pessimistic/optimistic paths (use them to draw uncertainty).
    preview(actions = null, turns = 4) {
      const run = (mode) => {
        const p = clone(s);
        if (typeof actions === 'string') {
          const opt = DECISION.options.find(o => o.id === actions);
          if (opt) opt.actions.forEach(a => applyAction(p, a));
        } else if (Array.isArray(actions)) actions.forEach(a => applyAction(p, a));
        const frames = [snapshot(p)];
        const events = [];
        const prng = mulberry32(7);
        for (let i = 0; i < turns; i++) { events.push(...resolveTurn(p, prng, mode)); frames.push(snapshot(p)); }
        return { frames, events, final: p };
      };
      const mid = run('expected'), low = run('low'), high = run('high');
      return { frames: mid.frames, events: mid.events, final: mid.final, low: low.frames, high: high.frames, lowEvents: low.events, highEvents: high.events };
    },
  };
  return game;
}

function snapshot(s) {
  return {
    turn: s.turn,
    cash: s.company.cash,
    runway: runway(s),
    net: netFlow(s),
    reputation: s.company.reputation,
    bedrock: modelAccuracy(s, 'bedrock'),
    tidewatch: modelAccuracy(s, 'tidewatch'),
    tidewatchHalde: modelAccuracy(s, 'tidewatch', 'halde'),
    vesperSeabed: s.regions.find(r => r.id === 'vesper').coverage.seabed,
    haldeCurrents: s.regions.find(r => r.id === 'halde').coverage.currents,
    corranBathy: s.regions.find(r => r.id === 'corran').coverage.bathymetry,
    abyssalVesper: s.rivals.find(r => r.id === 'abyssal').readiness['vesper-wind'],
    tidewrightShare: s.rivals.find(r => r.id === 'tidewright').share,
    gpuUnits: gpuUnits(s),
    spot: s.gpu.spot,
    vesperStatus: s.contracts.find(c => c.id === 'vesper-wind').status,
    haldeStatus: s.contracts.find(c => c.id === 'halde-shipping').status,
  };
}

export default createGame;
