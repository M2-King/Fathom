// FATHOM · The Model Room — two fabricated states for showing the room at other scales.
// Both start from a fresh copy of the shared sim's state (createGame) and are then MODIFIED HERE,
// in our own code. Nothing in them comes from playing the sim forward. They are marked on screen
// as simulated. The sim's own functions (preview, endTurn, derived helpers) still run on them.
import { createGame } from '../sim/fathom-sim.js';

const cov = (b, c, s, bi, a, w) => ({ bathymetry: b, currents: c, seabed: s, biology: bi, acoustics: a, weather: w });

// Turn 28: a tier-3 company with eight survey areas, nine assets at sea and three open matters.
export function createLate() {
  const g = createGame(1402); const s = g.state;
  s.turn = 28;
  Object.assign(s.company, { cash: 7.94, reputation: 78, tier: 3, tierName: 'Basin authority', lastRevenue: 0.92, lastCosts: 0.81, staffCost: 0.19 });
  const R = (id) => s.regions.find(r => r.id === id);
  R('shelf').coverage = cov(0.95, 0.86, 0.84, 0.72, 0.58, 0.9);
  R('halde').coverage = cov(0.82, 0.78, 0.55, 0.34, 0.46, 0.76);
  R('vesper').coverage = cov(0.88, 0.8, 0.86, 0.44, 0.31, 0.7);
  R('corran').coverage = cov(0.52, 0.3, 0.12, 0.05, 0.14, 0.42);
  Object.assign(R('ember'), { unlocked: true, coverage: cov(0.22, 0.12, 0.08, 0.03, 0.18, 0.25), character: 'Volcanic ridge with hydrothermal vents. Opened at tier 3.' });
  s.regions.push(
    { id: 'basin', name: 'Lantern Basin', depth: [1800, 2900], character: 'The open basin floor.', unlocked: true, coverage: cov(0.24, 0.18, 0.06, 0.04, 0.1, 0.5) },
    { id: 'ardent', name: 'Ardent Seamount', depth: [640, 2400], character: 'Isolated seamount, fishing interest.', unlocked: true, coverage: cov(0.61, 0.33, 0.27, 0.41, 0.12, 0.48) },
    { id: 'gannet', name: 'Gannet Seamount', depth: [820, 2500], character: 'Seamount on the eastern cable approach.', unlocked: true, coverage: cov(0.38, 0.2, 0.15, 0.1, 0.08, 0.4) },
  );
  const V = (id) => s.fleet.find(v => v.id === id);
  Object.assign(V('petrel'), { status: 'surveying', region: 'ember', task: { domain: 'bathymetry', progress: 3, length: 8 }, condition: 0.7 });
  Object.assign(V('kittiwake'), { status: 'surveying', region: 'halde', task: { domain: 'currents', progress: 5, length: 8 }, maintenanceLeft: 0, condition: 0.85 });
  Object.assign(V('auv-1'), { status: 'aboard', carrier: 'petrel', region: 'ember' });
  Object.assign(V('auv-2'), { status: 'surveying', carrier: null, region: 'ember', task: { domain: 'acoustics', progress: 1, length: 4 } });
  Object.assign(V('auv-3'), { status: 'lost', task: null, risk: 0 });
  Object.assign(V('gliders'), { status: 'surveying', region: 'basin', task: { domain: 'weather', progress: 6, length: 12 } });
  s.fleet.push(
    { id: 'fulmar', name: 'Fulmar', kind: 'vessel', klass: 'Survey vessel', status: 'surveying', region: 'corran', task: { domain: 'bathymetry', progress: 2, length: 8 }, condition: 0.93, upkeep: 0.12, rate: 0.065, transit: 0 },
    { id: 'shearwater', name: 'Shearwater', kind: 'vessel', klass: 'Coastal launch', status: 'surveying', region: 'vesper', task: { domain: 'seabed', progress: 4, length: 6 }, condition: 0.88, upkeep: 0.05, rate: 0.04, transit: 0 },
    { id: 'auv-4', name: 'AUV Skua II', kind: 'auv', klass: 'Autonomous sub', status: 'surveying', region: 'corran', task: { domain: 'bathymetry', progress: 1, length: 6 }, condition: 0.97, upkeep: 0.02, rate: 0.025, transit: 0, risk: 0.08 },
    { id: 'auv-5', name: 'AUV Puffin', kind: 'auv', klass: 'Autonomous sub', status: 'aboard', carrier: 'fulmar', region: 'corran', task: null, condition: 0.95, upkeep: 0.015, rate: 0.03, transit: 0 },
    { id: 'asv-1', name: 'ASV Gull', kind: 'vessel', klass: 'Uncrewed surface vessel', status: 'surveying', region: 'ardent', task: { domain: 'biology', progress: 2, length: 6 }, condition: 0.9, upkeep: 0.03, rate: 0.03, transit: 0 },
  );
  const Mo = (id) => s.models.find(m => m.id === id);
  Object.assign(Mo('tidewatch'), { version: 5, accuracy: 0.87, clients: 4, status: 'serving' });
  Object.assign(Mo('shoal'), { version: 2, accuracy: 0.76, clients: 2, status: 'serving' });
  Object.assign(Mo('bedrock'), { version: 3, accuracy: 0.85, clients: 1, status: 'serving', training: null });
  s.models.push({ id: 'ventwatch', name: 'Ventwatch', kind: 'Vent activity model', version: 1, domain: 'acoustics', status: 'training', accuracy: 0.58, clients: 0, inferenceNeed: 6, training: { progress: 3, length: 10 }, focusRegion: 'ember' });
  Object.assign(s.gpu, { owned: 112, leased: 24, training: 64, inference: 48, spot: 0.0081, spotHistory: [0.0079, 0.0083, 0.0082, 0.0081], blocks: [] });
  const C = (id) => s.contracts.find(c => c.id === id);
  Object.assign(C('halde-shipping'), { renewsAt: 30 });
  Object.assign(C('tidewatch-port'), { renewsAt: 34, perTurn: 0.19 });
  Object.assign(C('vesper-wind'), { status: 'won' });
  Object.assign(C('corran-cable'), { status: 'won' });
  s.contracts.push(
    { id: 'vesper-maint', name: 'Vesper Banks Maintenance Forecasts', client: 'Vesper Wind Consortium', status: 'active', region: 'vesper', needs: [{ model: 'bedrock', min: 0.75 }], perTurn: 0.12, renewsAt: 29 },
    { id: 'ember-licence', name: 'Ember Ridge Vent Licensing Study', client: 'Basin Seabed Authority', status: 'bidding', region: 'ember', needs: [{ model: 'ventwatch', min: 0.75 }], payout: 3.1, deadline: 31, bidders: ['player', 'abyssal'] },
    { id: 'basin-repair', name: 'Basin Cable Repair Survey', client: 'Telecom cable consortium', status: 'open', region: 'basin', needs: [{ data: 'bathymetry', min: 0.4 }], payout: 0.9, deadline: 30, bidders: ['meridian'] },
    { id: 'ardent-stock', name: 'Ardent Fish-Stock Assessment', client: 'Northern Fisheries Board', status: 'bidding', region: 'ardent', needs: [{ model: 'shoal', min: 0.75 }], payout: 1.2, deadline: 33, bidders: ['player', 'tidewright'] },
  );
  const Rv = (id) => s.rivals.find(r => r.id === id);
  Object.assign(Rv('abyssal'), { share: 0.36, movedOnHalde: true });
  Rv('abyssal').moves.push({ turn: 27, text: 'Bid on the Ember Ridge licensing study.' });
  Object.assign(Rv('tidewright'), { share: 0.13 });
  Rv('tidewright').moves.push({ turn: 26, text: 'Bid on the Ardent fish-stock assessment.' });
  Object.assign(Rv('meridian'), { share: 0.2 });
  Rv('meridian').moves.push({ turn: 27, text: 'Tendered for the basin cable repair.' });
  s.playerShare = 0.19;
  s.decided = 'A';
  return g;
}

// Turn 1: the opening. Almost all raw stock: a little of Shelf North charted, one ship, the gliders.
export function createTurn1() {
  const g = createGame(1402); const s = g.state;
  s.turn = 1;
  Object.assign(s.company, { cash: 6.2, reputation: 40, tier: 1, tierName: 'Coastal start-up', lastRevenue: 0.17, lastCosts: 0.33, staffCost: 0.08 });
  const R = (id) => s.regions.find(r => r.id === id);
  R('shelf').coverage = cov(0.3, 0.2, 0.12, 0.08, 0.05, 0.4);
  R('halde').coverage = cov(0.06, 0.1, 0.0, 0.0, 0.0, 0.2);
  R('vesper').coverage = cov(0.0, 0.05, 0.0, 0.0, 0.0, 0.15);
  R('corran').coverage = cov(0, 0, 0, 0, 0, 0.1);
  R('ember').coverage = cov(0, 0, 0, 0, 0, 0);
  s.fleet = s.fleet.filter(v => v.id === 'petrel' || v.id === 'gliders');
  Object.assign(s.fleet.find(v => v.id === 'petrel'), { status: 'surveying', region: 'shelf', task: { domain: 'bathymetry', progress: 0, length: 6 } });
  Object.assign(s.fleet.find(v => v.id === 'gliders'), { task: { domain: 'weather', progress: 0, length: 12 } });
  s.models = s.models.filter(m => m.id === 'tidewatch');
  Object.assign(s.models[0], { version: 1, accuracy: 0.66, clients: 1 });
  Object.assign(s.gpu, { owned: 16, leased: 0, training: 8, inference: 8, blocks: [] });
  s.contracts = s.contracts.filter(c => c.id === 'tidewatch-port');
  Object.assign(s.contracts[0], { renewsAt: 13, perTurn: 0.17 });
  s.rivals.forEach(r => { r.movedOnHalde = false; });
  s.rivals.find(r => r.id === 'abyssal').share = 0.46;
  s.rivals.find(r => r.id === 'tidewright').share = 0.04;
  s.rivals.find(r => r.id === 'meridian').share = 0.26;
  s.playerShare = 0.02;
  s.decided = 'A';
  return g;
}
