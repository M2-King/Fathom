// Demonstration states that the turn-14 scenario does not reach on its own.
// SIMULATED: both are modified clones of real sim state, edited here in our own code
// (not by the sim). Every screen that shows them says so. They exist to test whether the
// world still reads with more waters, more hulls and more open matters (late), and with
// almost nothing known (turn 1).

const clone = (o) => JSON.parse(JSON.stringify(o));
const cov = (b, c, s, bi, a, w) => ({ bathymetry: b, currents: c, seabed: s, biology: bi, acoustics: a, weather: w });

// a late season: start from the live state after option A and three months, then edit
export function lateState(base) {
  const s = clone(base);
  s.turn = 27;
  s.simulated = true;
  s.company.cash = 7.85; s.company.reputation = 78; s.company.tier = 3; s.company.tierName = 'Basin authority';
  const R = (id) => s.regions.find(r => r.id === id);
  Object.assign(R('shelf').coverage, cov(0.94, 0.86, 0.82, 0.71, 0.55, 0.9));
  Object.assign(R('halde').coverage, cov(0.78, 0.83, 0.52, 0.35, 0.48, 0.7));
  Object.assign(R('vesper').coverage, cov(0.86, 0.8, 0.88, 0.45, 0.3, 0.66));
  Object.assign(R('corran').coverage, cov(0.47, 0.3, 0.18, 0.06, 0.2, 0.42));
  R('ember').unlocked = true; Object.assign(R('ember').coverage, cov(0.36, 0.12, 0.22, 0.08, 0.05, 0.2));
  s.regions.push(
    { id: 'gannet', name: 'Gannet Deep', depth: [200, 900], unlocked: true, coverage: cov(0.32, 0.2, 0.18, 0.41, 0.1, 0.3) },
    { id: 'skerry', name: 'Skerry Sound', depth: [30, 160], unlocked: true, coverage: cov(0.58, 0.34, 0.44, 0.2, 0.15, 0.5) },
    { id: 'morrow', name: 'Morrow Sill', depth: [20, 120], unlocked: true, coverage: cov(0.22, 0.12, 0.1, 0.05, 0.02, 0.25) },
  );
  const F = (id) => s.fleet.find(f => f.id === id);
  Object.assign(F('petrel'), { status: 'surveying', region: 'halde', task: { domain: 'currents', progress: 3, length: 8 }, transit: 0 });
  Object.assign(F('kittiwake'), { status: 'surveying', region: 'corran', task: { domain: 'bathymetry', progress: 2, length: 8 }, maintenanceLeft: 0, transit: 0 });
  Object.assign(F('auv-1'), { status: 'surveying', carrier: null, region: 'ember', task: { domain: 'bathymetry', progress: 1, length: 6 } });
  Object.assign(F('auv-2'), { status: 'surveying', carrier: null, region: 'gannet', task: { domain: 'bathymetry', progress: 2, length: 6 } });
  Object.assign(F('auv-3'), { status: 'surveying', region: 'corran', task: { domain: 'seabed', progress: 1, length: 6 }, risk: 0.1 });
  s.fleet.push(
    { id: 'fulmar', name: 'Fulmar', kind: 'vessel', klass: 'Survey vessel', status: 'surveying', region: 'skerry', task: { domain: 'bathymetry', progress: 4, length: 8 }, condition: 0.95, upkeep: 0.1, rate: 0.06, transit: 0 },
    { id: 'shearwater', name: 'Shearwater', kind: 'vessel', klass: 'Survey vessel', status: 'surveying', region: 'ember', task: { domain: 'seabed', progress: 2, length: 8 }, condition: 0.9, upkeep: 0.1, rate: 0.06, transit: 0 },
    { id: 'guillemot', name: 'Guillemot', kind: 'vessel', klass: 'Survey vessel', status: 'surveying', region: 'morrow', task: { domain: 'bathymetry', progress: 1, length: 6 }, condition: 0.97, upkeep: 0.08, rate: 0.05, transit: 0 },
    { id: 'auv-4', name: 'AUV Puffin', kind: 'auv', klass: 'Autonomous sub', status: 'surveying', region: 'skerry', task: { domain: 'seabed', progress: 2, length: 6 }, condition: 0.9, upkeep: 0.015, rate: 0.03, transit: 0 },
  );
  s.gpu.owned = 112; s.gpu.leased = 0; s.gpu.blocks = []; s.gpu.training = 64; s.gpu.inference = 36; s.gpu.cluster = null;
  const shoal = s.models.find(m => m.id === 'shoal');
  Object.assign(shoal, { status: 'training', accuracy: 0.71, training: { progress: 3, length: 8 } });
  const bed = s.models.find(m => m.id === 'bedrock');
  Object.assign(bed, { status: 'serving', accuracy: 0.87, training: null, version: 3 });
  s.contracts = s.contracts.filter(c => c.id !== 'vesper-wind' && c.id !== 'halde-shipping');
  const cc = s.contracts.find(c => c.id === 'corran-cable');
  if (cc) { cc.bidders = ['meridian', 'player']; cc.status = 'bidding'; cc.deadline = 29; }
  s.contracts.push(
    { id: 'skerry-pipeline', name: 'Skerry Sound Pipeline Route', client: 'Northgas', status: 'bidding', region: 'skerry',
      needs: [{ data: 'bathymetry', min: 0.7 }], payout: 1.9, deadline: 30, bidders: ['player', 'abyssal'], staffAt: [2350, -2700] },
    { id: 'gannet-fisheries', name: 'Gannet Deep Fisheries Advice', client: 'Fisheries board', status: 'open', region: 'gannet',
      needs: [{ model: 'shoal', min: 0.75 }], payout: 1.1, deadline: 31, bidders: ['tidewright'], staffAt: [-3300, -2300] },
  );
  const ab = s.rivals.find(r => r.id === 'abyssal');
  ab.readiness = { 'skerry-pipeline': 0.52 }; ab.share = 0.36;
  const me = s.rivals.find(r => r.id === 'meridian');
  me.readiness = { 'corran-cable': 0.41 };
  const tw = s.rivals.find(r => r.id === 'tidewright');
  tw.readiness = { 'gannet-fisheries': 0.62 };
  s.playerShare = 0.21;
  s.decided = null;
  return s;
}

// the first month: almost nothing known, one ship, a rented rack
export function earlyState(base) {
  const s = clone(base);
  s.turn = 1; s.simulated = true;
  s.company.cash = 3.2; s.company.reputation = 40; s.company.tier = 1; s.company.tierName = 'Local outfit';
  for (const r of s.regions) {
    for (const d of Object.keys(r.coverage)) r.coverage[d] = 0;
    if (r.id !== 'shelf') r.unlocked = r.id !== 'ember';
  }
  Object.assign(s.regions.find(r => r.id === 'shelf').coverage, cov(0.18, 0.1, 0.08, 0.04, 0.02, 0.3));
  s.fleet = s.fleet.filter(f => f.id === 'petrel' || f.id === 'auv-1');
  Object.assign(s.fleet[0], { status: 'surveying', region: 'shelf', task: { domain: 'bathymetry', progress: 1, length: 6 } });
  s.gpu.owned = 8; s.gpu.leased = 0; s.gpu.training = 6; s.gpu.inference = 2; s.gpu.blocks = [];
  s.models = s.models.filter(m => m.id === 'tidewatch');
  Object.assign(s.models[0], { version: 1, accuracy: 0.52, status: 'training', training: { progress: 1, length: 8 }, clients: 0 });
  s.contracts = s.contracts.filter(c => c.id === 'tidewatch-port');
  s.playerShare = 0.02;
  s.decided = null;
  return s;
}
