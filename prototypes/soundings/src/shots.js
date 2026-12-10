// Shot setups. Each named state is reached through the same calls the pointer and keys
// make (setPencil, ink, passMonth, focusSystem, pullBack): nothing here draws on its own.
// Two shots use fabricated states and say so on screen: turn1 and late.
import { DEFAULT_ANGLE, angleThrough } from './world.js';

const clone = (o) => JSON.parse(JSON.stringify(o));

export async function setupShot(name, api) {
  const { app } = api;
  const A = () => api.setPencil(api.presetOrder('A'));
  switch (name) {
    case 'overview': break;
    case 'preview-A': A(); break;
    case 'preview-B': api.setPencil(api.presetOrder('B')); break;
    case 'preview-C': api.setPencil(api.presetOrder('C')); break;
    case 'committed-A': A(); api.ink(); break;
    case 'resolving': A(); api.ink(); api.rebuildNow(); api.passMonth({ freezeAt: 0.64 }); break;
    case 'resolved': A(); api.ink(); api.rebuildNow(); api.passMonth(); api.finishMonth(); break;
    case 'resolved-17': A(); api.ink(); for (let i = 0; i < 3; i++) { api.rebuildNow(); api.passMonth(); api.finishMonth(); } break;
    case 'system-fleet': A(); api.ink(); api.focusSystem('fleet', true); break;
    case 'system-contracts': api.focusSystem('contracts', true); break;
    case 'system-rivals': api.focusSystem('rivals', true); break;
    case 'system-models': api.focusSystem('models', true); break;
    case 'system-compute': api.setPencil(api.presetOrder('B')); api.focusSystem('compute', true); break;
    case 'system-data': api.focusSystem('data', true); break;
    case 'system-money': api.focusSystem('money', true); break;
    case 'system-progression': api.focusSystem('progression', true); break;
    // the hall cannot pay for a bay: reached by play (lease the bays, dig a bay, three moons pass)
    case 'unaffordable': {
      api.setPencil(api.presetOrder('B')); api.ink();
      api.setPencil({ kind: 'cluster', actions: [{ type: 'buyCluster' }] }); api.ink();
      for (let i = 0; i < 3; i++) { api.rebuildNow(); api.passMonth(); api.finishMonth(); }
      api.rebuildNow(); app.hover = 'cluster'; app.labelsDirty = true; break; }
    case 'withdraw': { // two orders inked, the first withdrawn: the second survives
      api.setPencil({ kind: 'bid', actions: [{ type: 'bid', contract: 'corran-cable' }] }); api.ink();
      A(); api.ink(); api.withdraw('bid'); break; }
    case 'swing': api.pullBack(); app.angle = 0.42; api.rebuild(); break; // the cut swung through Halde, in plan
    case 'swung': app.angle = 0.42; api.rebuild(); break; // and the section cut along it
    case 'states': api.setPencil(api.presetOrder('C')); app.hover = 'kittiwake'; app.labelsDirty = true; break;
    case 'late': lateState(api); api.pullBack(); break;
    case 'late-section': lateState(api); break;
    case 'turn1': turnOne(api); break;
    // the earned pull-back: the whole basin at once
    case 'overview-full': api.focusSystem('overview', true); break;
    // the gated moon: the first full hold with the Banks question open swings its pendant and names it
    case 'gate': api.holdDone(); break;
    // a pendant is a door: the cut to the Vesper bid's instrument, figures shown on the held matter
    case 'door': api.cutTo('vesper', true); break;
    // storefront compositions: each is a reachable state and camera
    case 'store-1': app.angle = 0.42; api.rebuild(); api.zoomTo(1.35, 820, 450, true); break; // the cut swung through the Strait
    case 'store-2': A(); api.ink(); api.rebuildNow(); api.passMonth({ freezeAt: 0.2 }); api.zoomTo(1.5, 640, 400, true); break; // dusk falls as the month passes
    case 'store-3': api.cutTo('corran', true); api.zoomTo(1.7, 1520, 830, true); break; // down the trench wall to Skua
    case 'store-4': api.focusSystem('compute', true); api.zoomTo(2.5, 420, 690, true); break; // inside the cliff hall
    case 'keyart': A(); api.ink(); api.rebuildNow(); api.passMonth({ freezeAt: 0.3 }); api.zoomTo(1.55, 640, 410, true); break;
    case 'capsule': A(); api.ink(); api.rebuildNow(); api.passMonth({ freezeAt: 0.27 }); api.zoomTo(1.6, 600, 400, true); capsuleMark(); break;
    default: break;
  }
}

// A late-season basin. The sim is played forward for real: Petrel to the Banks at moon 14,
// the bid won at 17, a bay dug that moon, Petrel sent into Ember Ridge and Kittiwake to the
// trench at 21, through to moon 26. Every figure in the hall, the farm and the frontier is
// the sim's. Then the state is cloned and extended in this function with regions, hulls and
// open matters the scenario does not contain. Marked on screen as extended by hand.
function lateState(api) {
  const { app } = api; const gm = app.game;
  gm.choose('A'); for (let i = 0; i < 3; i++) gm.endTurn();
  gm.do({ type: 'buyCluster' }); for (let i = 0; i < 4; i++) gm.endTurn();
  gm.do({ type: 'assign', vessel: 'petrel', region: 'ember', domain: 'bathymetry', turns: 6 });
  gm.do({ type: 'assign', vessel: 'kittiwake', region: 'corran', domain: 'bathymetry', turns: 6 });
  for (let i = 0; i < 5; i++) gm.endTurn();
  const s = clone(gm.state);
  const reg = (id, name, cov, unlocked = true) => ({ id, name, unlocked, coverage: { bathymetry: cov[0], currents: cov[1], seabed: cov[2], biology: cov[3], acoustics: cov[4], weather: cov[5] } });
  s.regions.push(reg('skerry', 'Skerry Flats', [0.58, 0.4, 0.46, 0.5, 0.2, 0.6]), reg('gannet', 'Gannet Rise', [0.34, 0.2, 0.18, 0.3, 0.1, 0.4]), reg('orme', 'Orme Deep', [0.12, 0.05, 0.02, 0.02, 0.04, 0.2]), reg('sable', 'Sable Reach', [0.22, 0.3, 0.1, 0.12, 0.05, 0.5]));
  const hull = (id, name, kind, region, status, extra = {}) => ({ id, name, kind, klass: kind === 'auv' ? 'Autonomous sub' : 'Survey vessel', status, region, task: status === 'surveying' ? { domain: 'bathymetry', progress: 2, length: 6, paused: null } : null, condition: 0.85, upkeep: 0.08, rate: 0.05, transit: 0, ...extra });
  s.fleet.push(hull('fulmar', 'Fulmar', 'vessel', 'vesper', 'surveying'), hull('shearwater', 'Shearwater', 'vessel', 'orme', 'surveying'), hull('guillemot', 'Guillemot', 'vessel', 'halde', 'surveying'), hull('auv-4', 'AUV Puffin', 'auv', 'corran', 'surveying', { risk: 0.1 }));
  s.contracts.push(
    { id: 'orme-cable', name: 'Orme Deep Cable Landing', short: 'Orme cable landing', client: 'Southern grid', status: 'open', region: 'orme', needs: [{ data: 'bathymetry', min: 0.4 }], payout: 2.2, deadline: s.turn + 5, bidders: ['player', 'meridian'] },
    { id: 'skerry-farms', name: 'Skerry Flats Aquaculture Siting', short: 'Skerry fish farms', client: 'Skerry cooperative', status: 'open', region: 'skerry', needs: [{ model: 'shoal', min: 0.72 }], payout: 1.1, deadline: s.turn + 3, bidders: ['player', 'tidewright'] },
    { id: 'ember-vents', name: 'Ember Ridge Vent Survey', short: 'Ember vent survey', client: 'Basin geological office', status: 'open', region: 'ember', needs: [{ data: 'bathymetry', min: 0.3 }], payout: 3.1, deadline: s.turn + 7, bidders: ['abyssal'] },
  );
  s.playerShare = Math.max(s.playerShare, 0.27);
  // install the extended clone as the live state, then let the app read it like any other turn
  Object.keys(gm.state).forEach(k => { delete gm.state[k]; }); Object.assign(gm.state, s);
  app.start = clone(gm.state);
  api.refreshCache(); app.simulatedLabel = 'prototype · simulated data · late-season state extended by hand for this view';
  document.querySelector('#sim').textContent = app.simulatedLabel; app.dirty = true;
}

// The first month of a season, before any survey: fabricated by thinning the opening state.
function turnOne(api) {
  const { app } = api; const gm = app.game; const s = clone(gm.state);
  s.turn = 1; s.decided = null; s.actionsThisTurn = [];
  // a smaller company: tier one, sixteen units of its own, no lease, nothing on order
  s.company.tier = 1; s.company.tierName = 'Coastal outfit'; s.company.reputation = 48; s.company.cash = 2.1;
  s.gpu.owned = 16; s.gpu.leased = 0; s.gpu.blocks = []; s.gpu.cluster = null; s.gpu.training = 8; s.gpu.inference = 8;
  s.history = [];
  for (const r of s.regions) for (const d of Object.keys(r.coverage)) r.coverage[d] = Math.round(r.coverage[d] * (r.id === 'shelf' ? 0.55 : 0.2) * 1000) / 1000;
  for (const c of s.contracts) if (c.id === 'vesper-wind') { c.status = 'open'; c.bidders = []; }
  s.fleet = s.fleet.filter(v => v.id === 'petrel' || v.id === 'kittiwake'); s.fleet.forEach(v => { v.status = 'in-port'; v.region = 'shelf'; v.task = null; v.maintenanceLeft = 0; });
  Object.keys(gm.state).forEach(k => { delete gm.state[k]; }); Object.assign(gm.state, s);
  app.start = clone(gm.state); api.refreshCache();
  app.simulatedLabel = 'prototype · simulated data · opening month thinned by hand for this view';
  document.querySelector('#sim').textContent = app.simulatedLabel; app.dirty = true;
}

// the capsule's wordmark: drawn by the page, over the scene, for the store capsule only
function capsuleMark() {
  const el = document.createElement('div'); el.id = 'capsule-mark'; el.innerHTML = '<span class="cm-name">Soundings</span>';
  document.querySelector('#stage').appendChild(el); document.body.classList.add('capsule');
}
