// FATHOM · The Model Room — the game, played on the company's model of the sea.
// Every number shown comes from ../sim/fathom-sim.js: its state, its derived helpers, game.preview
// (expected / low / high), choose, endTurn and undo. The adapter only decides how numbers look.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createGame } from '../sim/fathom-sim.js';
import { buildTerrain, mapToTable, tableToMap, GEO, vesperWorld, TABLE_W, TABLE_D, REGION_IDS, GW, GH } from './terrain.js';
import { carveMasks, carveSurface, staticTextures } from './carving.js';
import { createRelief } from './relief.js';
import { createHall, setSun, makeRack, setRackLoad, rackX, RACK, makeGantry, FLOOR, BASE_Y, RAIL_Z, ROOM, std } from './hall.js';
import * as P from './pieces.js';
import { createLabels } from './labels.js';
import { buildProjection, buildFlow, drawNames, routePath } from './projection.js';
import { carveSpec, PATCH_AT, sunFor, bedrockUnits, toolSpacing, readPreview, runway, costsPerTurn, modelAccuracy, regionKnowledge, gpuUnits, DOMAINS, DOMAIN_LABEL, fmtM, pct } from './adapter.js';
import { createLate, createTurn1 } from './scenarios.js';

const q = new URLSearchParams(location.search);
const SHOT = q.get('shot') || '';
const NOTEXT = q.get('notext') === '1';
if (NOTEXT) document.body.classList.add('notext');

// ---------------- renderer ----------------
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, +(q.get('dpr') || 1)));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = q.get('tm') === 'agx' ? THREE.AgXToneMapping : THREE.NeutralToneMapping; renderer.toneMappingExposure = +(q.get('exp') || 1.0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc9c4bb);
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.22;
const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.03, 150);
const CAMQ = q.get('cam') ? { pos: q.get('cam').split(',').map(Number), at: (q.get('at') || '0,0,0').split(',').map(Number), fov: +(q.get('fov') || 30), view: q.get('cv') || undefined } : null;

// ---------------- game ----------------
let game = createGame();
let scenario = 'live';           // 'live' | 'late' | 'turn1' (fabricated, marked on screen)
const S = () => game.state;
const isDecisionTurn = () => scenario === 'live' && S().turn === 14;

// ---------------- world ----------------
const T = buildTerrain();
const statics = staticTextures(T);
const relief = createRelief(statics);
scene.add(relief.mesh, relief.skirt);
const H = createHall(scene);
const tp = (mx, my, y = 0) => { const [X, Z] = mapToTable(mx, my); return new THREE.Vector3(X, y, Z); };
const ground = (X, Z) => relief.heightAt(X, Z);
const SEA = 0.0;
const CLIENT_Z = TABLE_D / 2 + 0.115;
const REGION_C = { shelf: [0.97, 0.77], halde: [0.25, 0.57], vesper: [1.13, 0.5], corran: [1.0, 0.22], ember: [0.26, 0.17], basin: [0.8, 0.4], ardent: [0.62, 0.42], gannet: [1.42, 0.38] };

// engraved names, cut into the plaster
const NAMES = {
  shelf: { text: 'SHELF NORTH', x: 1.12, y: 0.705, size: 30, track: 6 },
  halde: { text: 'HALDE STRAIT', x: 0.2, y: 0.618, size: 26, track: 5 },
  vesper: { text: 'VESPER BANKS', x: 1.3, y: 0.612, size: 28, track: 6, rot: -0.61 },
  corran: { text: 'CORRAN TRENCH', x: 1.15, y: 0.12, size: 30, track: 7, rot: 0.08 },
  ember: { text: 'EMBER RIDGE', x: 0.2, y: 0.045, size: 26, track: 6, rot: -0.45 },
  basin: { text: 'LANTERN BASIN', x: 0.86, y: 0.47, size: 26, track: 7 },
  ardent: { text: 'ARDENT SEAMOUNT', x: 0.62, y: 0.335, size: 20, track: 4 },
  gannet: { text: 'GANNET SEAMOUNT', x: 1.42, y: 0.3, size: 20, track: 4 },
};
async function engrave() {
  await document.fonts.load("600 30px 'Mona Sans'");
  drawNames(relief.textCanvas, S().regions.map(r => NAMES[r.id]).filter(Boolean).map(n => ({ ...n, weight: 640 })));
  relief.tText.needsUpdate = true;
}
relief.U.uText.value = NOTEXT ? 0 : 1;

// ---------------- the compute wall: twelve bays ----------------
const bays = [];
for (let i = 0; i < 12; i++) bays.push({ x: rackX(i), rack: null });
function rackIn(i, leased) {
  const b = bays[i];
  if (b.rack && b.rack.userData.leased === leased) return b.rack;
  if (b.rack) scene.remove(b.rack);
  b.rack = makeRack(leased); b.rack.position.set(b.x, 0, RACK.z); b.rack.userData.bay = i; scene.add(b.rack); return b.rack;
}
const bayMarks = [];
for (let i = 0; i < 12; i++) {
  const fr = new THREE.Group(); const m = std(0xe4ded2, 0.8);
  for (const [w, d, x, z] of [[RACK.w, 0.02, 0, RACK.d / 2], [RACK.w, 0.02, 0, -RACK.d / 2], [0.02, RACK.d, RACK.w / 2, 0], [0.02, RACK.d, -RACK.w / 2, 0]]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, 0.002, d), m); s.position.set(x, FLOOR + 0.001, z); s.receiveShadow = true; fr.add(s);
  }
  fr.position.set(bays[i].x, 0, RACK.z); scene.add(fr); bayMarks.push(fr);
}
// proposal B: four frosted-glass racks stood in the empty bays
const glassRackMat = new THREE.MeshPhysicalMaterial({ color: 0xc9d5f2, roughness: 0.45, transparent: true, opacity: 0.4, depthWrite: false, clearcoat: 0.4 });
const glassRacks = [];
for (let i = 8; i < 12; i++) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(P.rb(RACK.w, RACK.h, RACK.d, 0.012), glassRackMat); body.position.y = FLOOR + RACK.h / 2 + 0.03; g.add(body);
  const units = [];
  for (let u = 0; u < 8; u++) {
    const sl = new THREE.Mesh(new THREE.PlaneGeometry(RACK.w - 0.12, 0.15), new THREE.MeshBasicMaterial({ color: 0x8ea2d8, toneMapped: false, transparent: true, opacity: 0.35 }));
    sl.position.set(0, FLOOR + 0.26 + u * 0.225, RACK.d / 2 + 0.02); g.add(sl); units.push(sl);
  }
  g.position.set(bays[i].x, 0, RACK.z); g.userData = { units, body, proposal: 'B' }; scene.add(g); glassRacks.push(g);
}

// ---------------- the models: one projector each, on a bar under the ceiling ----------------
const projBar = new THREE.Group(); scene.add(projBar);
const PROJ_Y = 2.3;
{
  const beam = new THREE.Mesh(P.rb(3.4, 0.05, 0.09, 0.01), std(0xe9e7e2, 0.5)); beam.position.set(0, PROJ_Y + 0.08, 0.1); projBar.add(beam);
  for (const x of [-1.5, 1.5]) { const len = FLOOR + ROOM.h - PROJ_Y - 0.08; const h = new THREE.Mesh(P.cyl(0.006, len, 0.006, 8), P.M.darkAlu); h.position.set(x, PROJ_Y + 0.08 + len / 2, 0.1); projBar.add(h); }
  projBar.userData.heads = {};
}
function projHead(id) {
  const heads = projBar.userData.heads;
  if (heads[id]) return heads[id];
  const g = new THREE.Group();
  const body = new THREE.Mesh(P.rb(0.3, 0.14, 0.24, 0.02), std(0xf1efea, 0.45)); g.add(body);
  const lens = new THREE.Mesh(P.cyl(0.05, 0.05, 0.05, 32), P.M.window); lens.position.set(0, -0.095, 0); g.add(lens);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.006, 8, 40), P.M.cobalt); ring.rotation.x = Math.PI / 2; ring.position.y = -0.12; g.add(ring);
  const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.046, 32), new THREE.MeshBasicMaterial({ color: 0x6f95ff, toneMapped: false, side: THREE.DoubleSide })); lamp.rotation.x = Math.PI / 2; lamp.position.y = -0.1205; g.add(lamp);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.3, 1, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x8fb0ff, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  beam.geometry.translate(0, -0.5, 0); scene.add(beam);
  g.userData = { lamp, ring, beam }; projBar.add(g); heads[id] = g;
  return g;
}
const MODEL_AIM = { tidewatch: [0.3, 0.6], shoal: [1.12, 0.76], bedrock: [1.13, 0.5], ventwatch: [0.26, 0.17] };
function aimBeam(h, id, on) {
  const b = h.userData.beam; b.visible = on && app.view === 'models' && !!MODEL_AIM[id]; if (!b.visible) return;
  const from = new THREE.Vector3(h.position.x, h.position.y - 0.12, h.position.z);
  const t = tp(...MODEL_AIM[id]); t.y = Math.max(ground(t.x, t.z), -0.05);
  const d = t.clone().sub(from); b.position.copy(from); b.scale.set(1, d.length(), 1);
  b.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize());
}

const gantry = makeGantry(); scene.add(gantry);
const GANTRY_PARK = TABLE_W / 2 + 0.12;
gantry.position.set(GANTRY_PARK, 0, 0);
const DUSTN = 160; const dustPos = new Float32Array(DUSTN * 3); const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xf6f3ec, size: 0.006, transparent: true, opacity: 0.85, depthWrite: false })); dust.visible = false; dust.frustumCulled = false; scene.add(dust);

// ---------------- the season rail along the near edge: time, cash and runway ----------------
const rail = P.makeRail(); scene.add(rail);
const carriage = P.makeCarriage(); scene.add(carriage);
const runwayRod = P.makeRunwayRod(); scene.add(runwayRod);
const nameplate = P.makeNameplate(); nameplate.position.set(-TABLE_W / 2 + 0.3, BASE_Y, TABLE_D / 2 + 0.38); scene.add(nameplate);
const ourStack = P.makeShareStack(P.M.cobalt); ourStack.position.set(-TABLE_W / 2 + 0.08, BASE_Y, TABLE_D / 2 + 0.38); scene.add(ourStack);

// gauges stand beside the clients whose deadlines they judge
const gauges = new Map();
function gaugeFor(id) { if (!gauges.has(id)) { const g = P.makeGauge(); scene.add(g); gauges.set(id, g); } return gauges.get(id); }

// ---------------- clients' models ----------------
function makeLander() {
  const g = new THREE.Group();
  const top = new THREE.Mesh(P.rb(0.05, 0.014, 0.05, 0.004), P.M.client); top.position.y = 0.075; top.castShadow = true; g.add(top);
  for (let a = 0; a < 3; a++) { const l = new THREE.Mesh(P.cyl(0.0025, 0.075, 0.0025, 8), P.M.client); const an = a * 2.094; l.position.set(Math.cos(an) * 0.025, 0.042, Math.sin(an) * 0.025); l.rotation.set(Math.sin(an) * 0.35, 0, -Math.cos(an) * 0.35); l.castShadow = true; g.add(l); }
  const bot = new THREE.Mesh(P.cyl(0.012, 0.03, 0.012, 20), P.M.client); bot.position.y = 0.05; g.add(bot);
  const base = new THREE.Mesh(P.rb(0.1, 0.01, 0.08, 0.003), P.M.client); base.position.y = 0.005; base.castShadow = true; g.add(base);
  return g;
}
function makeTrawler() { const b = new THREE.Group(); const g = P.makeVessel({ L: 0.09, hullMat: P.M.client, deckMat: P.M.client, aframe: true }); g.position.y = 0.02; b.add(g); const base = new THREE.Mesh(P.rb(0.12, 0.01, 0.06, 0.003), P.M.client); base.position.y = 0.005; b.add(base); return b; }
const CLIENT_KIND = { 'vesper-wind': 'wind', 'corran-cable': 'cable', 'halde-shipping': 'ship', 'tidewatch-port': 'pilot', 'vesper-maint': 'turbine', 'ember-licence': 'lander', 'basin-repair': 'cable', 'ardent-stock': 'trawler' };
const clientModels = new Map();
function clientModel(c) {
  if (clientModels.has(c.id)) return clientModels.get(c.id);
  const k = CLIENT_KIND[c.id] || 'lander'; let o;
  if (k === 'wind') { o = P.makeWindFarmModel(); o.scale.setScalar(0.62); }
  else if (k === 'cable') { o = P.makeCableModel(); o.scale.setScalar(0.75); }
  else if (k === 'ship' || k === 'pilot' || k === 'turbine') {
    o = new THREE.Group(); const post = new THREE.Mesh(P.rb(0.012, 0.06, 0.012, 0.002), P.M.client); post.position.y = 0.03; post.castShadow = true; o.add(post);
    const m = k === 'ship' ? P.makeShipModel() : k === 'pilot' ? P.makePilotBoat() : P.makeTurbine(0.06);
    m.scale.setScalar(k === 'ship' ? 0.42 : k === 'pilot' ? 0.75 : 1); m.position.y = k === 'turbine' ? 0.06 : 0.068; o.add(m);
    const base = new THREE.Mesh(P.cyl(0.02, 0.004, 0.02, 24), P.M.client); base.position.y = 0.002; o.add(base);
  }
  else if (k === 'trawler') o = makeTrawler();
  else o = makeLander();
  o.userData.kind = k; scene.add(o); clientModels.set(c.id, o); return o;
}
// what a client puts on the sea when the work is real
const shipModel = P.makeShipModel(); scene.add(shipModel);
const pilotBoat = P.makePilotBoat(); scene.add(pilotBoat);
const sitedTurbines = []; for (let i = 0; i < 6; i++) { const t = P.makeTurbine(0.075); t.visible = false; scene.add(t); sitedTurbines.push(t); }
const cableLaid = { mesh: null };
function layCable(on) {
  if (!on) { if (cableLaid.mesh) cableLaid.mesh.visible = false; return; }
  if (!cableLaid.mesh) {
    const pts = []; for (let i = 0; i <= 80; i++) { const x = 0.68 + i / 80 * 0.66; const p = tp(x, GEO.trenchY(x) + 0.05 * Math.sin(i / 80 * 3.1)); p.y = ground(p.x, p.z) + 0.003; pts.push(p); }
    cableLaid.mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.0022, 8), P.M.client); cableLaid.mesh.castShadow = true; scene.add(cableLaid.mesh);
  }
  cableLaid.mesh.visible = true;
}

// ---------------- our fleet ----------------
const tokens = new Map();
function fleetToken(v) {
  if (tokens.has(v.id)) return tokens.get(v.id);
  let o;
  if (v.kind === 'vessel') {
    const L = v.id === 'petrel' ? 0.135 : v.id === 'kittiwake' ? 0.125 : v.klass === 'Coastal launch' ? 0.085 : v.id.startsWith('asv') ? 0.055 : 0.13;
    o = P.makeVessel({ L, aframe: L > 0.1 });
  } else if (v.kind === 'auv') o = P.makeAUV(v.id === 'auv-3' || v.id === 'auv-4' ? 0.05 : 0.034);
  else { o = new THREE.Group(); o.userData.gliders = []; for (let i = 0; i < 12; i++) { const gl = P.makeGlider(0.032); scene.add(gl); o.userData.gliders.push(gl); } }
  o.userData.fleetId = v.id; scene.add(o); tokens.set(v.id, o); return o;
}
const cradle = new THREE.Group(); for (const dx of [-0.035, 0.035]) { const b = new THREE.Mesh(P.rb(0.012, 0.026, 0.05, 0.003), std(0xece9e2, 0.6)); b.position.set(dx, -0.01, 0); b.castShadow = true; cradle.add(b); } scene.add(cradle);
// rivals' pieces: pooled per rival, placed where the sim says they are present
const rivalMat = { abyssal: P.M.abyssal, tidewright: P.M.tide, meridian: P.M.meridian };
const rivalPool = { abyssal: [], tidewright: [], meridian: [] };
function rivalToken(id, i) {
  const pool = rivalPool[id];
  while (pool.length <= i) {
    const o = P.makeVessel({ L: id === 'tidewright' ? 0.085 : id === 'abyssal' ? 0.15 : 0.14, hullMat: rivalMat[id], deckMat: id === 'abyssal' ? std(0x3a3c41, 0.4) : P.M.deck, aframe: id !== 'tidewright' });
    o.userData.rival = id; scene.add(o); pool.push(o);
  }
  return pool[i];
}
// rivals sit across the table: a low bench along the far side, each with an enamel plate and their share in discs
const PED_Z = -TABLE_D / 2 - 0.62, PED_Y = 0.03;
const bench = new THREE.Mesh(P.rb(3.1, PED_Y - FLOOR, 0.36, 0.012), std(0xd6d2ca, 0.8, 0.0)); bench.position.set(0, (PED_Y + FLOOR) / 2, PED_Z); bench.castShadow = bench.receiveShadow = true; scene.add(bench);
const pedestals = {};
[['abyssal', 0.95], ['meridian', 0.0], ['tidewright', -0.95]].forEach(([id, x]) => {
  const g = new THREE.Group(); g.position.set(x, 0, PED_Z);
  const plate = new THREE.Mesh(P.rb(0.42, 0.012, 0.2, 0.004), rivalMat[id]); plate.position.set(0, PED_Y + 0.006, 0.02); plate.castShadow = true; plate.receiveShadow = true; g.add(plate);
  const stack = P.makeShareStack(rivalMat[id]); stack.position.set(0.12, PED_Y + 0.012, 0.02); g.add(stack);
  g.userData = { stack, id, plate }; scene.add(g); pedestals[id] = g;
});
// proposal A: a frosted-glass Petrel already set on the Banks by a colleague
const glassPetrel = P.makeVessel({ L: 0.135, hullMat: P.M.glassCobalt, deckMat: P.M.glassCobalt }); glassPetrel.userData.proposal = 'A'; scene.add(glassPetrel);
// proposal C: Tidewright's sample tray, and their cores stood on the Banks where they were taken
const coreTray = P.makeCoreTray(12); scene.add(coreTray);
const glassCoreMat = new THREE.MeshPhysicalMaterial({ color: 0x8fd6b6, roughness: 0.45, transparent: true, opacity: 0.6, clearcoat: 0.3 });
const solidCoreMat = std(0xbfb59f, 0.85);
// Ember Ridge: locked under a plate
const lid = P.makeLid(0.86, 0.5); scene.add(lid);
const hand = P.makeHandCaster(); scene.add(hand);
const ghostAbyssal = P.makeVessel({ L: 0.15, hullMat: P.M.ghostBlack, deckMat: P.M.ghostBlack, aframe: true }); ghostAbyssal.visible = false; scene.add(ghostAbyssal);
const labels = createLabels(document.getElementById('labels'));

// ---------------- positions ----------------
const SPOT = {
  petrel: { halde: [0.27, 0.566], vesper: [1.03, 0.53], shelf: [0.86, 0.8], ember: [0.31, 0.215] },
  kittiwake: { shelf: [0.765, 0.818], halde: [0.17, 0.574] },
  fulmar: { corran: [0.93, 0.245] }, shearwater: { vesper: [1.22, 0.48] }, 'asv-1': { ardent: [0.67, 0.45] },
  'auv-2': { ember: [0.21, 0.13] }, 'auv-3': { corran: [1.02, GEO.trenchY(1.02) + 0.012] }, 'auv-4': { corran: [1.12, GEO.trenchY(1.12) + 0.01] },
  gliders: { shelf: [1.14, 0.765], basin: [0.98, 0.44] },
  port: [0.8, 0.83],
};
const RIVAL_SPOT = {
  abyssal: { vesper: [1.29, 0.44], halde: [0.36, 0.553], ember: [0.4, 0.25], basin: [0.98, 0.37] },
  tidewright: { halde: [[0.13, 0.578], [0.2, 0.552]], ardent: [0.57, 0.445], extra: [0.42, 0.565] },
  meridian: { corran: [0.6, 0.245], basin: [0.74, 0.36], shelf: [1.3, 0.72] },
};
function placeVessel(o, mx, my, heading = 0, lift = 0) {
  const p = tp(mx, my, SEA + lift);
  o.position.copy(p); o.rotation.set(0, heading, 0);
  P.pinTo(o, p.y, ground(p.x, p.z));
  o.userData.rod.visible = true; o.userData.foot.visible = true;
}
function placeSub(o, mx, my, depthFrac = 0.6, heading = 0.4, roll = 0) {
  const p = tp(mx, my); const g = ground(p.x, p.z); const y = Math.min(-0.006, g * (1 - depthFrac) + 0.0);
  o.position.set(p.x, y, p.z); o.rotation.set(0, heading, roll); P.pinTo(o, y, g);
}
const hash = (s) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h / 9973; };

// ---------------- carving the current state ----------------
let carved = null;
function carve(state) {
  const spec = carveSpec(state); const Mk = carveMasks(T, spec); const surf = carveSurface(T, Mk, spec);
  return { spec, M: Mk, surf, toolSp: toolSpacing(bedrockUnits(state)) };
}
function applyCarve(c, immediate = true) { carved = c; relief.setSurface(c.surf, immediate); relief.U.uToolSp.value = c.toolSp; }

// ---------------- app state ----------------
const app = { mode: 'plan', hover: null, held: null, preview: null, notes: [], resolveT: 0, freezeT: null, view: 'overview', forceStates: null, hoverC: false };
const projCache = new Map();
function previewFor(opt) {
  const key = `${scenario}:${S().turn}:${opt}:${S().decided || ''}`;
  if (!projCache.has(key)) projCache.set(key, readPreview(game, opt, 4));
  return projCache.get(key);
}
const activeOpt = () => app.held || app.preview || null;

function syncWorld() {
  const s = S();
  setSun(H, sunFor(s.turn, s.seasonLength));
  // ---- fleet ----
  const seen = new Set();
  for (const v of s.fleet) {
    const o = fleetToken(v); seen.add(v.id);
    o.visible = v.status !== 'lost';
    if (o.userData.gliders) { o.userData.gliders.forEach(g => g.visible = o.visible); placeGliders(o, v); continue; }
    if (!o.visible || v.kind !== 'vessel') continue;
    o.userData.unavailable = v.status === 'maintenance';
    let at = (SPOT[v.id] || {})[v.region];
    const inPort = v.status === 'maintenance' || v.status === 'in-port' || v.status === 'idle';
    if (inPort) at = v.id === 'kittiwake' ? SPOT.kittiwake.shelf : [SPOT.port[0] - 0.05 + hash(v.id) * 0.1, SPOT.port[1] - 0.02];
    if (!at) { const c = REGION_C[v.region] || REGION_C.shelf; at = [c[0] + (hash(v.id) - 0.5) * 0.12, c[1] + (hash(v.id + 'y') - 0.5) * 0.06]; }
    if (v.status === 'transit') at = [(at[0] + SPOT.port[0]) / 2, (at[1] + SPOT.port[1]) / 2 - 0.05];
    const head = v.id === 'petrel' && v.region === 'vesper' ? -0.6 : v.id === 'kittiwake' ? 1.2 : v.id === 'petrel' ? 0.05 : hash(v.id) * 6.28;
    placeVessel(o, at[0], at[1], head, v.status === 'maintenance' ? 0.014 : 0);
    if (v.id === 'kittiwake') { cradle.visible = v.status === 'maintenance'; cradle.position.copy(o.position); cradle.rotation.copy(o.rotation); }
  }
  if (!s.fleet.some(v => v.id === 'kittiwake' && v.status === 'maintenance')) cradle.visible = false;
  // AUVs: aboard their carrier, or down in the water column
  const slot = {};
  for (const v of s.fleet) {
    if (v.kind !== 'auv' || v.status === 'lost') continue;
    const o = tokens.get(v.id);
    if (v.status === 'aboard' && v.carrier && tokens.get(v.carrier)) {
      const c = tokens.get(v.carrier); const k = slot[v.carrier] = (slot[v.carrier] || 0) + 1;
      const off = new THREE.Vector3(-0.032, c.userData.deckY + 0.004, k === 1 ? 0.008 : -0.008).applyEuler(c.rotation);
      o.position.copy(c.position).add(off); o.rotation.copy(c.rotation);
      if (o.userData.rod) { o.userData.rod.visible = false; o.userData.foot.visible = false; }
    } else {
      let at = (SPOT[v.id] || {})[v.region];
      if (v.status === 'returning') at = [SPOT.port[0] + 0.02, SPOT.port[1] - 0.04];
      if (!at) { const c = REGION_C[v.region] || REGION_C.shelf; at = [c[0] + (hash(v.id) - 0.5) * 0.1, c[1] + (hash(v.id + 'q') - 0.5) * 0.05]; }
      if (v.status === 'returning') placeVessel(o, at[0], at[1], 0.4);
      else placeSub(o, at[0], at[1], 0.6, 0.4, v.status === 'at-risk' ? -0.16 : 0);
      o.userData.rod.visible = true; o.userData.foot.visible = true;
    }
  }
  for (const [id, o] of tokens) if (!seen.has(id)) { o.visible = false; if (o.userData.gliders) o.userData.gliders.forEach(g => g.visible = false); }
  // ---- rivals: where the sim says they are present ----
  const present = { abyssal: [], tidewright: [], meridian: [] };
  for (const c of s.contracts) if ((c.status === 'bidding' || c.status === 'open') && c.bidders) for (const b of c.bidders) if (present[b] && RIVAL_SPOT[b][c.region]) present[b].push(RIVAL_SPOT[b][c.region]);
  const ab = s.rivals.find(r => r.id === 'abyssal');
  if (ab && ab.movedOnHalde) present.abyssal.push(RIVAL_SPOT.abyssal.halde);
  for (const p of RIVAL_SPOT.tidewright.halde) present.tidewright.push(p);
  if (s.partnerships.some(p => p.rival === 'tidewright')) present.tidewright.push(RIVAL_SPOT.tidewright.extra);
  if (!present.meridian.length) present.meridian.push(RIVAL_SPOT.meridian.shelf);
  for (const id in present) {
    rivalPool[id].forEach(o => { o.visible = false; });
    present[id].forEach((p, i) => { const o = rivalToken(id, i); o.visible = true; placeVessel(o, p[0], p[1], 0.3 + hash(id + i) * 5); });
  }
  for (const r of s.rivals) if (pedestals[r.id]) P.setShare(pedestals[r.id].userData.stack, r.share);
  P.setShare(ourStack, s.playerShare);
  // ---- clients: waiting at the edge, set onto the sea when the work is real ----
  for (const [, o] of clientModels) o.visible = false;
  for (const [, g] of gauges) g.visible = false;
  sitedTurbines.forEach(t => t.visible = false); shipModel.visible = false; pilotBoat.visible = false; layCable(false);
  for (const c of s.contracts) {
    const waiting = c.status === 'bidding' || c.status === 'open';
    if (waiting && c.deadline) {
      const o = clientModel(c); o.visible = true; o.position.set(P.railX(c.deadline) - 0.04, BASE_Y, CLIENT_Z); o.rotation.set(0, 0, 0);
      if (c.bidders && c.bidders.includes('player') && c.needs.some(n => n.model)) gaugeFor(c.id).visible = true;
    }
    if (c.status === 'active') {
      const o = clientModel(c); o.visible = true; o.position.set(P.railX(Math.min(36, c.renewsAt)), BASE_Y, CLIENT_Z + 0.02);
      if (c.id === 'halde-shipping') { shipModel.visible = true; placeVessel(shipModel, 0.31, 0.578, 0.06); }
      if (c.id === 'tidewatch-port') { pilotBoat.visible = true; placeVessel(pilotBoat, 0.85, 0.812, 2.0); }
      if (c.id === 'halde-shipping' && c.renewsAt - s.turn <= 6 && scenario === 'live') gaugeFor(c.id).visible = true;
    }
    if (c.id === 'vesper-wind' && c.status === 'won') sitedTurbines.forEach((t, i) => { const [u, v] = P.TURBINE_SITES[i]; const [mx, my] = vesperWorld(u, v); const p = tp(mx, my); t.position.set(p.x, SEA, p.z); t.rotation.y = -0.5; t.visible = true; });
    if (c.id === 'corran-cable' && c.status === 'won') layCable(true);
  }
  setGauges();
  // ---- compute wall ----
  const owned = s.gpu.owned, leased = s.gpu.leased, block = s.gpu.blocks.reduce((a, b) => a + b.units, 0);
  const total = owned + leased + block;
  const roles = []; for (let u = 0; u < total; u++) roles.push(u < s.gpu.training ? 'train' : u < s.gpu.training + s.gpu.inference ? 'serve' : 'idle');
  let bay = 0, unit = 0; const used = new Set();
  const fill = (n, lease) => { for (let r = 0; r < Math.ceil(n / 8) && bay < 12; r++, bay++) { const rk = rackIn(bay, lease); setRackLoad(rk, roles.slice(unit, unit + 8)); unit += 8; used.add(bay); } };
  fill(owned, false); fill(leased, true); fill(block, true);
  bays.forEach((b, i) => { if (!used.has(i) && b.rack) { scene.remove(b.rack); b.rack = null; } });
  bayMarks.forEach((m, k) => m.visible = !used.has(k));
  // ---- progression ----
  P.setTier(nameplate, s.company.tier);
  const ember = s.regions.find(r => r.id === 'ember');
  lid.visible = !!ember && !ember.unlocked;
  if (lid.visible) {
    const lp = tp(0.25, 0.185); lid.rotation.y = 0.6; lid.position.set(lp.x, 0, lp.z); lid.updateMatrixWorld();
    let top = -1; const v3 = new THREE.Vector3();
    for (let a = -0.43; a <= 0.43; a += 0.03) for (let b2 = -0.25; b2 <= 0.25; b2 += 0.03) { v3.set(a, 0, b2).applyMatrix4(lid.matrixWorld); top = Math.max(top, ground(v3.x, v3.z)); }
    lid.position.y = top + 0.018; lid.updateMatrixWorld();
    for (const post of lid.userData.posts) { post.getWorldPosition(v3); post.scale.y = Math.max(0.01, lid.position.y - ground(v3.x, v3.z)); }
  }
  // ---- the models' projectors ----
  s.models.forEach((m, i) => {
    const h = projHead(m.id); h.visible = true;
    h.position.set((i - (s.models.length - 1) / 2) * 0.78, PROJ_Y, 0.1);
    h.userData.lamp.material.color.set(m.status === 'training' ? 0x6f95ff : 0xfff1d6);
    h.userData.beam.material.color.set(m.status === 'training' ? 0x7f9fff : 0xfff0d8);
    aimBeam(h, m.id, true);
  });
  for (const id in projBar.userData.heads) if (!s.models.some(m => m.id === id)) { projBar.userData.heads[id].visible = false; projBar.userData.heads[id].userData.beam.visible = false; }
  // ---- proposals ----
  const open = isDecisionTurn() && !s.decided && app.mode === 'plan';
  glassPetrel.visible = open;
  placeVessel(glassPetrel, SPOT.petrel.vesper[0], SPOT.petrel.vesper[1], -0.6);
  glassRacks.forEach(g => g.visible = open);
  coreTray.visible = open;
  coreTray.position.set(P.railX(29.5), BASE_Y, CLIENT_Z + 0.01); coreTray.rotation.y = -0.12;
  layCores(s.partnerships.some(p => p.rival === 'tidewright') ? 'solid' : (open && activeOpt() === 'C') ? 'glass' : 'none');
  railSync();
  updateProjection();
  const tw = s.models.find(m => m.id === 'tidewatch');
  relief.U.uFlow.value.x = tw ? 0.3 + 0.9 * Math.max(0, (tw.accuracy - 0.6) / 0.3) : 0;
  updateLabels();
  dirty = true;
}

function placeGliders(o, v) {
  const c = (SPOT.gliders[v.region]) || REGION_C[v.region] || REGION_C.shelf;
  o.userData.gliders.forEach((gg, i) => {
    const a = i * 2.399, r = 0.012 + 0.07 * Math.sqrt((i + 0.5) / 12);
    const mx = c[0] + Math.cos(a) * r * 1.6, my = c[1] + Math.sin(a) * r * 0.55;
    const p = tp(mx, my); const g = ground(p.x, p.z); const y = Math.max(g + 0.012, -0.004 - (i % 4) * 0.004);
    gg.position.set(p.x, y, p.z); gg.rotation.set(0, 0.6 + i * 0.07, 0.12 * Math.sin(i)); P.pinTo(gg, y, g);
  });
  o.position.copy(tp(c[0], c[1], 0.0));
}

const coreObjs = [];
let coreMasks = null;
function layCores(mode) {
  if (mode === 'none') { coreObjs.forEach(o => o.visible = false); return; }
  if (!coreMasks) coreMasks = carveMasks(T, { cov: {}, tideCores: 0.24, locked: new Set() });
  while (coreObjs.length < coreMasks.cores.length) { const c = P.makeCore(); scene.add(c); coreObjs.push(c); }
  coreObjs.forEach((o, i) => {
    const pnt = coreMasks.cores[i]; o.visible = !!pnt; if (!pnt) return;
    const p = tp(pnt.x, pnt.y); const g = ground(p.x, p.z); o.position.set(p.x, g - 0.006, p.z);
    o.children[0].material = mode === 'glass' ? glassCoreMat : solidCoreMat;
    o.children[1].material = mode === 'glass' ? glassCoreMat : P.M.tide;
  });
}

function railSync(t = null) {
  const s = S();
  const turn = t ? t.turn : s.turn;
  const rw = t ? t.runway : runway(s);
  const x0 = P.railX(turn);
  carriage.position.set(x0, BASE_Y + 0.016, RAIL_Z);
  P.setRunway(runwayRod, x0 + 0.03, P.railX(Math.min(36.45, turn + rw)));
  runwayRod.position.set(0, BASE_Y + 0.022, RAIL_Z);
}

function setGauges() {
  const s = S();
  const opt = activeOpt();
  const committed = !!s.decided && scenario === 'live';
  for (const [id, g] of gauges) {
    if (!g.visible) continue;
    const c = s.contracts.find(x => x.id === id);
    if (id === 'vesper-wind') {
      const pv = scenario === 'live' ? previewFor(opt && !s.decided ? opt : null) : null;
      g.position.set(P.railX(c.deadline) + 0.075, BASE_Y, CLIENT_Z - 0.02);
      const show = pv && (opt || committed);
      P.setGauge(g, { bar: c.needs.find(n => n.model === 'bedrock').min, ours: show ? pv.bedrock17 : modelAccuracy(s, 'bedrock'), lo: show ? pv.bedrockLo : null, hi: show ? pv.bedrockHi : null,
        theirs: pv ? pv.theirs : null, tlo: pv && pv.theirsLo, thi: pv && pv.theirsHi });
    } else if (id === 'halde-shipping') {
      g.position.set(P.railX(c.renewsAt) + 0.07, BASE_Y, CLIENT_Z - 0.02);
      const p2 = scenario === 'live' && s.turn < c.renewsAt ? previewFor(opt && !s.decided ? opt : null) : null;
      const proj = p2 && (opt || committed);
      const offers = proj ? p2.haldeOffers.filter(v => v != null) : [];
      P.setGauge(g, { bar: c.needs[0].min, ours: proj ? p2.tidewatchHalde18 : modelAccuracy(s, 'tidewatch', 'halde'), theirs: offers.length ? (p2.haldeOffers[0] ?? offers[0]) : null, tlo: offers.length > 1 ? Math.min(...offers) : null, thi: offers.length > 1 ? Math.max(...offers) : null });
    } else {
      g.position.set(P.railX(c.deadline) + 0.07, BASE_Y, CLIENT_Z - 0.02);
      const n = c.needs.find(x => x.model);
      P.setGauge(g, { bar: n.min, ours: modelAccuracy(s, n.model) });
    }
  }
}

// ---------------- what the projectors throw on the relief ----------------
function updateProjection() {
  const s = S();
  const opt = activeOpt() || (s.decided && app.mode === 'committed' && scenario === 'live' ? s.decided : null);
  const key = `${scenario}:${s.turn}:${opt || '-'}:${s.decided || ''}:${app.mode}`;
  if (relief.projKey === key) return;
  relief.projKey = key;
  const layers = { footprint: false, routes: [] };
  const P4 = relief.U.uProj.value; P4.set(0, 0, 0, 0);
  relief.U.uFlow.value.y = 0; relief.U.uFlow.value.z = 0;
  const vw = s.contracts.find(c => c.id === 'vesper-wind');
  if (vw && vw.status === 'bidding') { layers.footprint = true; P4.w = opt ? 1.0 : 0.6; }
  if (opt && scenario === 'live' && s.turn <= 17) {
    const pv = previewFor(s.decided ? null : opt);
    if (opt === 'A' || opt === 'C') {
      const M2 = carveMasks(T, carveSpec(pv.final));
      const n = GW * GH; const diff = new Float32Array(n), cores = new Float32Array(n);
      for (let k = 0; k < n; k++) { const d = Math.max(0, M2.covS[k] - (carved.M.covS[k] || 0)); if (M2.prov[k]) cores[k] = d; else diff[k] = d; }
      layers.newSeabed = diff; layers.cores = cores;
      if (opt === 'A') { if (s.fleet.find(v => v.id === 'petrel').region !== 'vesper') layers.routes.push([routePath(SPOT.petrel.halde, SPOT.petrel.vesper, 0.05), true, 3]); P4.x = 1; relief.U.uFlow.value.y = 0.7; }
      if (opt === 'C') { P4.z = 1; relief.U.uFlow.value.z = 1; }
    }
    if (opt === 'B') {
      const n = GW * GH; const hatch = new Float32Array(n); const st = carved.surf.st;
      for (let k = 0; k < n; k++) { const r = T.REG[k]; if (r === 3 || r === 1 || r === 2) hatch[k] = (st[k * 4 + 2] / 255) * (r === 3 ? 1 : 0.4); }
      layers.hatch = hatch; P4.y = 1;
      relief.U.uHatchSp.value = toolSpacing(bedrockUnits(game.preview('B', 0).final));
    }
  }
  relief.tProj.image.data.set(buildProjection(T, layers)); relief.tProj.needsUpdate = true;
}

// ---------------- type, set against the room ----------------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function lab(id, pos, html, o = {}) { labels.set(id, { pos, html, ...o }); }
const objTop = (o, dy = 0.03) => V(o.position.x, o.position.y + dy, o.position.z);
const cap = (id) => id.charAt(0).toUpperCase() + id.slice(1);
function updateLabels() {
  labels.clear('');
  ghostAbyssal.visible = false;
  if (NOTEXT) { const s0 = S(); const o0 = activeOpt(); const p0 = o0 && scenario === 'live' && !s0.decided ? previewFor(o0) : (s0.decided && app.mode === 'committed' && scenario === 'live' && s0.turn <= 17 ? previewFor(null) : null); if (p0 && p0.rivalEv[0] && p0.rivalEv[0].rival === 'abyssal' && !s0.rivals.find(r => r.id === 'abyssal').movedOnHalde) { ghostAbyssal.visible = true; placeVessel(ghostAbyssal, RIVAL_SPOT.abyssal.halde[0], RIVAL_SPOT.abyssal.halde[1], 0.3 + hash('abyssal1') * 5); ghostAbyssal.userData.rod.visible = false; ghostAbyssal.userData.foot.visible = false; } return; }
  const s = S();
  const opt = activeOpt();
  const live = scenario === 'live';
  const pv = opt && live && !s.decided ? previewFor(opt) : (s.decided && app.mode === 'committed' && live && s.turn <= 17 ? previewFor(null) : null);
  const ov = app.view === 'overview';
  // the company
  lab('co', V(nameplate.position.x + 0.14, BASE_Y + 0.01, nameplate.position.z), `<b>${s.company.name}</b><span class="sub">${s.company.tierName}, tier ${s.company.tier} of 5 · reputation ${s.company.reputation}</span>`, { pri: 9, cls: 'co', valign: 'middle', dx: 4 });
  // money and time on the rail
  const rw = runway(s);
  if (app.mode !== 'resolving') lab('cash', V(carriage.position.x, BASE_Y + 0.02, RAIL_Z + 0.04), `<span class="num">${fmtM(s.company.cash)}</span><span class="sub">month ${s.turn} of ${s.seasonLength}</span>`, { pri: 10, cls: 'cash', align: s.turn <= 5 ? 'left' : 'center', dx: s.turn <= 5 ? -14 : 0, dy: s.turn <= 5 ? -26 : 8, valign: s.turn <= 5 ? 'bottom' : 'top' });
  if (!pv && app.mode !== 'resolving') lab('runway', V(P.railX(Math.min(36.45, s.turn + rw)) + 0.01, BASE_Y + 0.02, RAIL_Z + 0.03), `runway ${rw.toFixed(1)} months<span class="sub">+${s.company.lastRevenue.toFixed(2)}M in, −${s.company.lastCosts.toFixed(2)}M out last month</span>`, { pri: 8, cls: 'rw', dy: 8, dx: s.turn + rw > 30 ? 6 : -6, align: s.turn + rw > 30 ? 'right' : 'left' });
  // the open matters at the edge
  for (const c of s.contracts) {
    if (!(c.status === 'bidding' || c.status === 'open') || !c.deadline) continue;
    const o = clientModels.get(c.id); if (!o || !o.visible) continue;
    const ours = c.bidders.includes('player');
    const pay = c.payout * (c.partner ? 0.75 : 1);
    const gg = gauges.get(c.id); const top = gg && gg.visible ? V(gg.position.x, BASE_Y + 0.37, gg.position.z) : V(o.position.x - 0.02, BASE_Y + 0.09, o.position.z);
    lab(`ct-${c.id}`, top, `<b>${c.name.replace(' Offshore Wind Siting', ' wind siting')}</b><span class="sub">${fmtM(pay)} · judged month ${c.deadline}${c.needs.map(n => n.model ? ` · ${cap(n.model)} ${pct(n.min)}` : ` · ${DOMAIN_LABEL[n.data].toLowerCase()} ${pct(n.min)}`).join('')}${ours ? '' : ' · not bid'}</span>`, { pri: c.id === 'vesper-wind' ? 8.6 : 7, align: gg && gg.visible ? 'center' : 'right', valign: 'bottom', dy: -4, cls: ours ? '' : 'quiet' });
  }
  const gv = gauges.get('vesper-wind');
  if (gv && gv.visible && !pv) {
    const gy = (v) => V(gv.position.x - 0.014, BASE_Y + P.gaugeY(v), gv.position.z);
    const base = live ? previewFor(null) : null;
    lab('g-ours', gy(modelAccuracy(s, 'bedrock')), `<span class="cob">Bedrock ${pct(modelAccuracy(s, 'bedrock'))} today</span>`, { pri: 9, valign: 'middle', align: 'right', dx: -8 });
    if (base && base.theirs) lab('g-theirs', gy(base.theirs), `Abyssal ≈${pct(base.theirs)} by month ${base.deadline}`, { pri: 8.2, valign: 'middle', align: 'right', dx: -8 });
    lab('g-bar', gy(0.8), `80% to qualify`, { pri: 7.6, valign: 'middle', align: 'right', dx: -8, cls: 'quiet' });
  }
  if (pv) previewLabels(opt || s.decided, pv, s);
  // what happened last month, where it happened
  app.notes.forEach((n, i) => lab(`note${i}`, n.pos, n.html, { pri: 7.4 - i * 0.1, cls: `note ${n.cls || ''}`, valign: 'bottom', dy: -8, align: 'center' }));
  // states
  const kw = s.fleet.find(v => v.id === 'kittiwake');
  if (kw && kw.status === 'maintenance' && (app.hover === 'fleet:kittiwake' || (app.forceStates && app.forceStates.kittiwake))) lab('kw', objTop(tokens.get('kittiwake'), 0.02), `<b>Kittiwake</b> · in maintenance<span class="sub">cannot sail this month · ready month ${s.turn + (kw.maintenanceLeft || 0)}</span>`, { pri: 9.5, cls: 'state off', dx: 14, valign: 'middle' });
  if (lid.visible && (app.hover === 'lid' || (app.forceStates && app.forceStates.lid))) lab('lid', V(lid.position.x, 0.02, lid.position.z), `<b>Ember Ridge</b> · locked<span class="sub">opens at tier 3: reputation 70 and the Vesper siting won</span>`, { pri: 9.5, cls: 'state lock', align: 'center', valign: 'bottom' });
  if (app.hover && app.hover.startsWith('fleet:')) {
    const id = app.hover.slice(6); const o = tokens.get(id); const v = s.fleet.find(x => x.id === id);
    if (o && v && !(id === 'kittiwake' && v.status === 'maintenance')) lab('hov', objTop(o.userData.gliders ? o.userData.gliders[3] : o, 0.02), `<b>${v.name}</b><span class="sub">${fleetLine(s, id)}</span>`, { pri: 9.4, dx: 14, valign: 'middle' });
  }
  if (app.hover === 'rival' && app.hoverPoint) lab('hov', V(app.hoverPoint.x, app.hoverPoint.y + 0.03, app.hoverPoint.z), `<b>${app.hoverRival}</b>`, { pri: 9.4, dx: 12, valign: 'middle' });
  // the proposals, named where they lie
  if (isDecisionTurn() && !s.decided && app.mode === 'plan' && !opt && ov) {
    lab('hint-a', objTop(glassPetrel, 0.045), `<b>Divert Petrel</b><span class="sub">proposal · pick her up</span>`, { pri: 8.8, cls: 'prop', align: 'center', valign: 'bottom' });
    lab('hint-b', V(rackX(9.5), FLOOR + 0.85, RACK.z + 0.55), `<b>Lease ${game.decision.options.find(o => o.id === 'B').actions.find(a => a.type === 'lease').units} units</b><span class="sub">proposal</span>`, { pri: 8.1, cls: 'prop', align: 'center', valign: 'middle' });
    lab('hint-c', V(coreTray.position.x, BASE_Y + 0.05, coreTray.position.z), `<b>Trade with Tidewright</b><span class="sub">proposal</span>`, { pri: 8.3, cls: 'prop', align: 'center', valign: 'bottom', dy: -16 });
  }
  if (live && (app.mode === 'committed' || app.mode === 'resolved')) {
    lab('hold', V(P.railX(30), BASE_Y + 0.02, RAIL_Z + 0.05), app.mode === 'committed' ? `hold Space, or press and hold the carriage, to let the month pass · Backspace takes it back` : `hold Space to let the next month pass`, { pri: 7.4, cls: 'hint', align: 'center', dy: 6 });
  }
  viewLabels(s);
}
function fleetLine(s, id) {
  const v = s.fleet.find(x => x.id === id); const reg = s.regions.find(r => r.id === v.region);
  if (v.status === 'maintenance') return `in maintenance, ${v.maintenanceLeft} month left`;
  if (v.status === 'lost') return 'contact lost';
  if (v.status === 'aboard') return `aboard ${cap(v.carrier)}`;
  const t = v.task ? `${DOMAIN_LABEL[v.task.domain].toLowerCase()} survey ${Math.floor(v.task.progress)} of ${v.task.length}` : v.status;
  return `${t}${reg ? ` · ${reg.name}` : ''}${v.status === 'transit' ? ' · in transit' : ''}${v.risk ? ` · ${pct(v.risk)} risk of loss` : ''}`;
}
function previewLabels(opt, pv, s) {
  const gv = gauges.get('vesper-wind');
  if (gv && gv.visible) {
    const gy = (v) => V(gv.position.x - 0.014, BASE_Y + P.gaugeY(v), gv.position.z);
    const band = pv.bedrockHi - pv.bedrockLo > 0.004 ? `${pct(pv.bedrockLo)} to ${pct(pv.bedrockHi)}` : pct(pv.bedrock17);
    const w = (e) => e && e.severity === 'good';
    const verdict = w(pv.vesperEv) && w(pv.vesperLo) && w(pv.vesperHi) ? 'wins in every case' : (!w(pv.vesperEv) && !w(pv.vesperLo) && !w(pv.vesperHi) ? 'loses in every case' : (w(pv.vesperEv) ? 'wins if Abyssal stays low' : 'wins only with luck'));
    lab('g-ours', gy(pv.bedrock17), `<span class="cob"><b>Bedrock ${band}</b> at month ${pv.deadline}</span><span class="sub">${verdict}</span>`, { pri: 9.4, valign: 'middle', align: 'right', dx: -8 });
    if (pv.theirs) lab('g-theirs', gy(pv.theirs), `Abyssal ${pct(Math.min(pv.theirsLo || pv.theirs, pv.theirsHi || pv.theirs))} to ${pct(Math.max(pv.theirsLo || pv.theirs, pv.theirsHi || pv.theirs))}`, { pri: 9.2, valign: 'middle', align: 'right', dx: -8 });
  }
  // cash and runway where the look-ahead ends
  const end = pv.end;
  lab('pcash', V(P.railX(end.turn), BASE_Y + 0.02, RAIL_Z + 0.04), `<span class="num ${end.cash < s.company.cash ? 'down' : 'up'}">${fmtM(end.cash)}</span><span class="sub">by month ${end.turn}${pv.minRunway < runway(s) - 0.05 ? ` · runway down to ${pv.minRunway.toFixed(1)}` : ` · runway ${end.runway.toFixed(1)}`}</span>`, { pri: 9.3, align: 'center', dy: 8, cls: 'cash proj' });
  // knowledge on the Banks
  const vNow = s.regions.find(r => r.id === 'vesper').coverage.seabed, vEnd = pv.final.regions.find(r => r.id === 'vesper').coverage.seabed;
  const vc = tp(1.03, 0.42);
  lab('pknow', V(vc.x, 0.01, vc.z), vEnd > vNow + 0.005 ? `<b>Vesper seabed measured ${pct(vNow)} → ${pct(vEnd)}</b>${opt === 'C' ? '<span class="sub">their cores, lit green</span>' : '<span class="sub">new lines, lit blue</span>'}` : `<b>Vesper seabed stays ${pct(vNow)} measured</b><span class="sub">a finer cut over the same guess</span>`, { pri: 8.8, cls: 'proj', align: 'center' });
  // the shipping renewal at 18
  if (pv.haldeEv) {
    const g = gauges.get('halde-shipping'); const at = g && g.visible ? V(g.position.x + 0.014, BASE_Y + P.gaugeY(pv.tidewatchHalde18), g.position.z) : V(P.railX(18), BASE_Y + 0.12, CLIENT_Z);
    const sev = pv.haldeEv.severity;
    lab('phalde', at, `<b>${sev === 'good' ? 'Shipping renewal holds' : sev === 'warn' ? `Renewal at ${pv.renewal}, undercut` : 'Shipping renewal lost'}</b><span class="sub">Tidewatch in Halde ${pct(pv.tidewatchHalde18)} at month ${pv.renewal}${sev === 'bad' ? ' · Abyssal offers more' : ''}</span>`, { pri: 9.0, valign: 'middle', dx: 10, cls: sev === 'good' ? '' : 'warn' });
  }
  // what rivals do about it
  const rv = pv.rivalEv[0];
  if (rv && rv.rival === 'abyssal' && !S().rivals.find(r => r.id === 'abyssal').movedOnHalde) { ghostAbyssal.visible = true; placeVessel(ghostAbyssal, RIVAL_SPOT.abyssal.halde[0], RIVAL_SPOT.abyssal.halde[1], 0.3 + hash('abyssal1') * 5); ghostAbyssal.userData.rod.visible = false; ghostAbyssal.userData.foot.visible = false; }
  if (rv) {
    const at = rv.rival === 'abyssal' ? tp(...RIVAL_SPOT.abyssal.halde, 0.04) : tp(...RIVAL_SPOT.tidewright.extra, 0.04);
    lab('prival', at, rv.rival === 'abyssal' ? '<b>Abyssal moves into Halde Strait</b><span class="sub">while Petrel is away</span>' : '<b>Tidewright sells Halde forecasts</b><span class="sub">built partly on your data</span>', { pri: 8.7, cls: 'riv', align: 'center', valign: 'bottom', dy: rv.rival === 'abyssal' ? -50 : -16 });
  }
  if (opt === 'B') {
    const blk = game.decision.options.find(o => o.id === 'B').actions.find(a => a.type === 'lease');
    lab('pb', V(rackX(9.5), FLOOR + 0.85, RACK.z + 0.55), `<b>${blk.units} leased units for ${blk.turns} months</b><span class="sub">${(blk.costPerTurn * blk.turns).toFixed(2)}M · the spot price rises as you buy</span>`, { pri: 8.7, align: 'center', valign: 'middle', cls: 'proj' });
  }
  const prog = pv.events.find(e => e.kind === 'progress');
  if (prog && lid.visible) lab('pprog', V(lid.position.x, 0.03, lid.position.z), `<b>Tier 3 at month ${prog.turn + 1}</b><span class="sub">Ember Ridge opens</span>`, { pri: 8.4, cls: 'proj', align: 'center', valign: 'bottom' });
}

// ---------------- views: walking round the room ----------------
const VIEWS = {
  overview: { pos: [0.05, 2.15, 4.25], at: [0.0, -0.32, -0.2], fov: 32 },
  fleet: { pos: [0.0, 3.3, 2.1], at: [0.0, -0.22, -0.08], fov: 36 },
  compute: { pos: [0.0, 1.0, -0.2], at: [0.0, 0.02, RACK.z], fov: 56 },
  contracts: { pos: [0.55, 0.42, 2.25], at: [0.2, BASE_Y + 0.1, 1.1], fov: 36 },
  rivals: { pos: [0.05, 1.05, 0.55], at: [0.0, -0.1, PED_Z], fov: 40 },
  models: { pos: [1.15, 0.95, 2.7], at: [0.05, 1.05, -0.2], fov: 46 },
  money: { pos: [-1.0, 0.32, 2.55], at: [-0.2, BASE_Y - 0.02, 1.25], fov: 32 },
  progression: { pos: [-0.7, 0.8, 2.5], at: [-1.2, -0.12, 0.85], fov: 34 },
};
const cam = { pos: new THREE.Vector3(), at: new THREE.Vector3(), fov: 30, from: null, to: null, t: 1 };
function setView(name, instant = false) {
  const v = typeof name === 'string' ? VIEWS[name] : name; app.view = typeof name === 'string' ? name : (name.view || 'custom');
  const to = { pos: new THREE.Vector3(...v.pos), at: new THREE.Vector3(...v.at), fov: v.fov };
  if (instant) { cam.pos.copy(to.pos); cam.at.copy(to.at); cam.fov = to.fov; cam.t = 1; applyCam(); }
  else { cam.from = { pos: cam.pos.clone(), at: cam.at.clone(), fov: cam.fov }; cam.to = to; cam.t = 0; }
  S().models.forEach(m => { const h = projBar.userData.heads[m.id]; if (h) aimBeam(h, m.id, h.visible); });
  updateLabels(); dirty = true;
}
function applyCam() { camera.position.copy(cam.pos); camera.lookAt(cam.at); camera.fov = cam.fov; camera.updateProjectionMatrix(); }
let regionFocus = null;
function regionView(id) {
  const c = REGION_C[id] || REGION_C.vesper;
  const p = tp(c[0], c[1]); const h = Math.max(-0.08, ground(p.x, p.z));
  return { pos: [p.x + 0.3, h + 0.85, p.z + 1.15], at: [p.x, h, p.z], fov: 32, view: 'data' };
}
function viewLabels(s) {
  if (app.view === 'compute') {
    const units = gpuUnits(s); const c = costsPerTurn(s); const lease = s.gpu.leased + s.gpu.blocks.reduce((a, b) => a + b.units, 0);
    lab('cmp', V(rackX(3.5), FLOOR + RACK.h + 0.14, RACK.z + 0.5), `<b>Compute · ${units} units</b><span class="sub">${s.gpu.training} training · ${s.gpu.inference} serving · ${units - s.gpu.training - s.gpu.inference} idle</span>`, { pri: 9, align: 'center', valign: 'bottom' });
    lab('cmp1', V(rackX(2.5), FLOOR + 0.12, RACK.z + 0.55), `${s.gpu.owned} owned`, { pri: 8, align: 'center' });
    if (lease) lab('cmp1b', V(rackX(6.5), FLOOR + 0.12, RACK.z + 0.55), `${lease} leased`, { pri: 8, align: 'center' });
    const sh = s.gpu.spotHistory; const rise = sh[sh.length - 1] / sh[Math.max(0, sh.length - 4)] - 1;
    lab('cmp2', V(rackX(5.5), FLOOR + RACK.h + 0.14, RACK.z + 0.5), `<b>spot ${(s.gpu.spot * 1000).toFixed(1)}k a unit a month</b><span class="sub">${rise >= 0 ? 'up' : 'down'} ${pct(Math.abs(rise))} in three months · compute costs ${c.gpu.toFixed(2)}M a month</span>`, { pri: 8, align: 'center', valign: 'bottom' });
    const empty = bays.filter(b => !b.rack).length;
    if (empty) lab('cmp3', V(rackX(9.5), FLOOR + 0.12, RACK.z + 0.55), `${empty} empty bays<span class="sub">a ${s.gpu.clusterUnits}-unit cluster costs ${s.gpu.clusterPrice.toFixed(2)}M, 2 months to install</span>`, { pri: 7.5, align: 'center' });
  }
  if (app.view === 'contracts' || app.view === 'money') {
    for (const c of s.contracts) {
      if (c.status !== 'active') continue; const o = clientModels.get(c.id); if (!o || !o.visible) continue;
      lab(`ca-${c.id}`, V(o.position.x, BASE_Y + 0.12, o.position.z), `<b>${c.name}</b><span class="sub">${c.client} · ${c.perTurn.toFixed(2)}M a month · renews month ${c.renewsAt}</span>`, { pri: 7.2, align: 'center', valign: 'bottom' });
    }
  }
  if (app.view === 'money') {
    const c = costsPerTurn(s);
    lab('mn', V(P.railX(s.turn) + 0.32, BASE_Y + 0.01, RAIL_Z + 0.06), `<b>${c.total.toFixed(2)}M a month out</b><span class="sub">fleet ${c.fleet.toFixed(2)} · compute ${c.gpu.toFixed(2)} · staff ${c.staff.toFixed(2)}</span>`, { pri: 8.5, valign: 'top', dy: 8 });
  }
  if (app.view === 'rivals') {
    for (const r of s.rivals) {
      const p = pedestals[r.id]; if (!p) continue;
      const last = r.moves[r.moves.length - 1];
      lab(`rv-${r.id}`, V(p.position.x - 0.05, PED_Y + 0.02, p.position.z + 0.12), `<b>${r.name}</b><span class="sub">${r.archetype} · ${pct(r.share)} of the market · ${r.gpu} units</span><span class="sub">month ${last.turn}: ${last.text}</span>`, { pri: 8, align: 'center', valign: 'top', dy: 6 });
    }
    lab('rv-us', V(ourStack.position.x, BASE_Y + 0.05, ourStack.position.z), `Lantern Deep ${pct(s.playerShare)}`, { pri: 7, align: 'center', valign: 'bottom' });
  }
  if (app.view === 'models') {
    for (const m of s.models) {
      const h = projBar.userData.heads[m.id]; if (!h || !h.visible) continue;
      const tr = m.training ? `training, ${m.training.progress.toFixed(1)} of ${m.training.length} steps${m.focused ? ' · focus' : ''}` : `serving ${m.clients} client${m.clients === 1 ? '' : 's'}`;
      lab(`md-${m.id}`, V(h.position.x, h.position.y - 0.42, h.position.z), `<b>${m.name} v${m.version}</b> ${pct(modelAccuracy(s, m.id))}<span class="sub">${m.kind.toLowerCase()} · ${tr}</span>`, { pri: 8, align: 'center', valign: 'top', dy: 4 });
    }
  }
  if (app.view === 'fleet') {
    for (const v of s.fleet) {
      const o = tokens.get(v.id); if (!o || !o.visible || v.status === 'aboard') continue;
      const at = o.userData.gliders ? o.userData.gliders[3].position : o.position;
      lab(`fl-${v.id}`, V(at.x, at.y + 0.03, at.z), `<b>${v.name}</b><span class="sub">${fleetLine(s, v.id)}</span>`, { pri: v.kind === 'vessel' ? 8 : 7, dx: 12, valign: 'middle' });
    }
  }
  if (app.view === 'progression') {
    lab('pg', V(lid.position.x, 0.03, lid.position.z), lid.visible ? `<b>Ember Ridge</b> · locked<span class="sub">tier 3 needs reputation 70 (now ${s.company.reputation}) and the Vesper siting won</span>` : `<b>Ember Ridge</b> · open`, { pri: 8, align: 'center', valign: 'bottom' });
  }
  if (app.view === 'data' && regionFocus) {
    const r = s.regions.find(x => x.id === regionFocus); if (!r) return;
    const c = REGION_C[regionFocus]; const p = tp(c[0] + 0.16, c[1] - 0.05); const h = Math.max(0, ground(p.x, p.z));
    const rows = DOMAINS.map(d => `<span class="row"><span>${DOMAIN_LABEL[d]}</span><span class="v">${pct(r.coverage[d])}</span></span>`).join('');
    lab('rg', V(p.x, h + 0.03, p.z), `<b>${r.name}</b><span class="sub">${r.depth[0]} to ${r.depth[1]} m · ${r.unlocked ? `known ${pct(regionKnowledge(s, r.id))}` : 'locked'}</span>${rows}`, { pri: 9, cls: 'region', valign: 'bottom' });
  }
}

// ---------------- interaction ----------------
const ray = new THREE.Raycaster();
const mouse = new THREE.Vector2();
function pickables() {
  const list = [];
  const add = (obj, id) => { if (obj && obj.visible) list.push([obj, id]); };
  if (isDecisionTurn() && !S().decided && app.mode === 'plan') { add(glassPetrel, 'A'); glassRacks.forEach(g => add(g, 'B')); add(coreTray, 'C'); }
  for (const [id, o] of tokens) { if (o.userData.gliders) o.userData.gliders.forEach(g => add(g, `fleet:${id}`)); else add(o, `fleet:${id}`); }
  add(lid, 'lid'); add(carriage, 'carriage'); add(runwayRod, 'money'); add(rail, 'money');
  bays.forEach(b => b.rack && add(b.rack, 'compute')); for (const [, o] of clientModels) add(o, 'contracts'); for (const [, g] of gauges) add(g, 'contracts');
  Object.values(pedestals).forEach(p => add(p, 'rivals')); for (const id in rivalPool) rivalPool[id].forEach(o => add(o, `rival:${id}`));
  add(nameplate, 'progression'); add(ourStack, 'rivals'); add(projBar, 'models'); add(gantry, 'models');
  return list;
}
function hit(cx, cy) {
  mouse.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const list = pickables(); const objs = list.map(l => l[0]);
  const hits = ray.intersectObjects(objs, true);
  for (const h of hits) {
    const par = h.object.parent; if (par && (par.userData.rod === h.object || par.userData.foot === h.object)) continue;
    let o = h.object; while (o && !objs.includes(o)) o = o.parent;
    if (o) return { id: list.find(l => l[0] === o)[1], obj: o, point: h.point };
  }
  const rh = ray.intersectObject(relief.mesh, false)[0];
  if (rh) {
    const [mx, my] = tableToMap(rh.point.x, rh.point.z);
    const i = Math.max(0, Math.min(GW - 1, Math.floor(mx / 1.6 * GW))), j = Math.max(0, Math.min(GH - 1, Math.floor(my * GH))); const reg = T.REG[j * GW + i];
    let name = Object.keys(REGION_IDS).find(k => REGION_IDS[k] === reg);
    for (const id in PATCH_AT) { const [x, y, r] = PATCH_AT[id]; if (Math.hypot(mx - x, my - y) < r && S().regions.some(qq => qq.id === id)) name = id; }
    if (!S().regions.some(qq => qq.id === name)) name = null;
    return { id: 'region', region: name, point: rh.point };
  }
  return null;
}
let downAt = null, dragCam = null;
canvas.addEventListener('pointermove', (ev) => {
  if (dragCam) { orbit((ev.clientX - dragCam.x) * 0.004, (ev.clientY - dragCam.y) * 0.003); dragCam.x = ev.clientX; dragCam.y = ev.clientY; return; }
  if (app.mode === 'resolving') return;
  const h = hit(ev.clientX, ev.clientY);
  let id = h ? (h.id === 'region' ? null : h.id) : null;
  if (id && id.startsWith('rival:')) { app.hoverRival = S().rivals.find(r => r.id === id.slice(6)).name; app.hoverPoint = h.obj.position.clone(); id = 'rival'; }
  if (id !== app.hover) { app.hover = id; onHover(); }
  const blocked = id === 'lid' || (id === 'fleet:kittiwake' && h.obj.userData.unavailable);
  canvas.style.cursor = !h ? 'default' : blocked ? 'not-allowed' : (h.id === 'region' ? (h.region ? 'zoom-in' : 'default') : (app.held ? 'grabbing' : 'pointer'));
});
canvas.addEventListener('pointerdown', (ev) => {
  if (ev.button === 2 || ev.button === 1) { dragCam = { x: ev.clientX, y: ev.clientY }; return; }
  downAt = { x: ev.clientX, y: ev.clientY, h: hit(ev.clientX, ev.clientY) };
  if (downAt.h && downAt.h.id === 'carriage') startHold();
});
addEventListener('pointerup', (ev) => {
  if (dragCam) { dragCam = null; return; }
  if (holdStart) stopHold();
  if (!downAt) return; const d = downAt; downAt = null;
  const moved = Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > 6;
  onClick(d.h, hit(ev.clientX, ev.clientY), moved);
});
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', (ev) => { ev.preventDefault(); lean(ev.deltaY > 0 ? 1.1 : 0.9); }, { passive: false });

function onHover() {
  if (app.mode === 'plan' && !app.held && isDecisionTurn() && !S().decided) {
    const p = ['A', 'B', 'C'].includes(app.hover) ? app.hover : (app.hover === 'fleet:petrel' ? 'A' : null);
    if (p !== app.preview) { app.preview = p; syncWorld(); }
  }
  highlight(); updateLabels(); dirty = true;
}
function onClick(dh, h, moved) {
  if (app.mode === 'resolving') return;
  const id = dh && dh.id;
  if (app.held) {
    const dropOnBanks = app.held === 'A' && h && ((h.id === 'region' && h.region === 'vesper') || h.id === 'A' || h.id === 'fleet:petrel');
    if (dropOnBanks || (h && h.id === app.held)) commit(app.held);
    else { app.held = null; app.preview = null; syncWorld(); highlight(); }
    return;
  }
  if (!id) return;
  const canChoose = isDecisionTurn() && !S().decided && app.mode === 'plan';
  if (canChoose && (['A', 'B', 'C'].includes(id) || id === 'fleet:petrel')) {
    const opt = id === 'fleet:petrel' ? 'A' : id;
    if (moved && opt === 'A' && h && h.id === 'region' && h.region === 'vesper') { commit('A'); return; }
    app.held = opt; app.preview = opt; syncWorld(); highlight(); return;
  }
  if (id === 'carriage') return;
  if (id === 'region' && dh.region) { regionFocus = dh.region; setView(regionView(dh.region)); return; }
  if (id.startsWith('fleet:')) { setView('fleet'); return; }
  if (id.startsWith('rival')) { setView('rivals'); return; }
  if (id === 'lid') { setView('progression'); return; }
  if (VIEWS[id]) setView(id);
}
function commit(opt) {
  const r = game.choose(opt);
  app.held = null; app.preview = null;
  if (r.ok) { app.mode = 'committed'; projCache.clear(); }
  syncWorld(); highlight();
}
function undo() { if (app.mode === 'committed' && S().decided && isDecisionTurn()) { game.undo(); app.mode = 'plan'; projCache.clear(); syncWorld(); highlight(); } }

function highlight() {
  const held = app.held, hov = app.hover, opt = activeOpt();
  const pet = tokens.get('petrel');
  const choosing = app.mode === 'plan' && isDecisionTurn() && !S().decided;
  const setLift = (o, v) => { if (o) o.userData.lift = v; };
  setLift(pet, held === 'A' ? 0.07 : (hov === 'fleet:petrel' || hov === 'A') && choosing ? 0.02 : 0);
  setLift(glassPetrel, hov === 'A' && !held ? 0.02 : 0);
  setLift(coreTray, held === 'C' ? 0.06 : (hov === 'C' || app.hoverC) ? 0.025 : 0);
  glassRacks.forEach(g => { const on = opt === 'B'; g.userData.units.forEach(u => { u.material.color.set(on ? 0x5d86ff : 0x8ea2d8); u.material.opacity = on ? 0.95 : 0.35; }); g.userData.body.material.opacity = on ? 0.55 : 0.4; });
  const aOn = opt === 'A';
  P.M.glassCobalt.opacity = aOn ? 0.8 : 0.55;
  P.M.glassCobalt.emissive.set(aOn ? 0x1b3cc0 : 0x000000);
  dirty = true;
}

// ---------------- letting the month pass ----------------
let holdStart = null;
const HOLD_MS = 800;
const canPass = () => !R && (app.mode === 'committed' || app.mode === 'resolved' || (app.mode === 'plan' && !isDecisionTurn()));
function startHold() { if (!canPass() || holdStart) return; holdStart = performance.now(); }
function stopHold() { holdStart = null; if (!R) railSync(); dirty = true; }
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.code;
  if (k === 'Space') { e.preventDefault(); if (app.held) commit(app.held); else startHold(); }
  else if (k === 'Enter') { if (app.held) commit(app.held); else if (app.preview) { app.held = app.preview; syncWorld(); highlight(); } }
  else if (k === 'Escape') { if (app.held) { app.held = null; app.preview = null; syncWorld(); highlight(); } else if (app.view !== 'overview') { regionFocus = null; setView('overview'); } else undo(); }
  else if (k === 'Backspace') undo();
  else if (k === 'Tab') {
    e.preventDefault();
    if (isDecisionTurn() && !S().decided && app.mode === 'plan' && !app.held) { const order = ['A', 'B', 'C']; const i = order.indexOf(app.preview); app.preview = order[(i + 1) % 3]; app.hover = app.preview; syncWorld(); highlight(); }
  }
  else if (k === 'Digit1' || k === 'KeyH') { regionFocus = null; setView('overview'); }
  else if (k === 'KeyF') setView('fleet');
  else if (k === 'KeyG') setView('compute');
  else if (k === 'KeyC') setView('contracts');
  else if (k === 'KeyR') setView('rivals');
  else if (k === 'KeyM') setView('models');
  else if (k === 'KeyK') setView('money');
  else if (k === 'KeyP') setView('progression');
  else if (k === 'KeyD') { regionFocus = regionFocus || 'vesper'; setView(regionView(regionFocus)); }
  else if (k === 'ArrowLeft' || k === 'KeyA') orbit(-0.1, 0);
  else if (k === 'ArrowRight') orbit(0.1, 0);
  else if (k === 'ArrowUp' || k === 'KeyW') lean(0.86);
  else if (k === 'ArrowDown' || k === 'KeyS') lean(1.16);
});
addEventListener('keyup', (e) => { if (e.code === 'Space') stopHold(); });
function orbit(dYaw, dPitch) {
  const off = cam.pos.clone().sub(cam.at); const r = off.length();
  let yaw = Math.atan2(off.x, off.z), pitch = Math.asin(off.y / r);
  yaw += dYaw; pitch = Math.max(0.1, Math.min(1.3, pitch + dPitch));
  cam.pos.set(cam.at.x + r * Math.cos(pitch) * Math.sin(yaw), cam.at.y + r * Math.sin(pitch), cam.at.z + r * Math.cos(pitch) * Math.cos(yaw));
  cam.t = 1; if (app.view !== 'data') app.view = 'custom'; applyCam(); updateLabels(); dirty = true;
}
function lean(f) {
  const off = cam.pos.clone().sub(cam.at); const r = Math.max(0.3, Math.min(7, off.length() * f));
  cam.pos.copy(cam.at).add(off.setLength(r)); cam.t = 1; applyCam(); updateLabels(); dirty = true;
}

// ---------------- the month passes ----------------
let R = null;
function allMovers() {
  const list = [];
  for (const [id, o] of tokens) if (!o.userData.gliders) list.push(['f:' + id, o]);
  for (const id in rivalPool) rivalPool[id].forEach((o, i) => list.push([`r:${id}:${i}`, o]));
  list.push(['ship', shipModel]);
  return list;
}
const snap = () => { const out = {}; for (const [k, o] of allMovers()) out[k] = { o, p: o.position.clone(), r: o.rotation.y, v: o.visible }; return out; };
function beginResolve() {
  if (!canPass()) return;
  const s0 = S();
  const before = { turn: s0.turn, cash: s0.company.cash, runway: runway(s0), tokens: snap(), sun: sunFor(s0.turn, s0.seasonLength) };
  const events = game.endTurn();
  const s1 = S();
  const next = carve(s1);
  const colChange = new Float32Array(GW), colZ = new Float32Array(GW);
  for (let i = 0; i < GW; i++) { let best = 0, bj = 0; for (let j = 0; j < GH; j += 2) { const k = j * GW + i; const d = Math.abs(next.surf.H[k] - carved.surf.H[k]) + Math.abs(next.M.covS[k] - carved.M.covS[k]) * 0.004; if (d > best) { best = d; bj = j; } } colChange[i] = best; colZ[i] = (0.5 - (bj + 0.5) / GH) * TABLE_D; }
  applyCarve(next, false);
  app.mode = 'resolving'; app.notes = []; app.held = null; app.preview = null; app.hover = null;
  projCache.clear(); syncWorld();
  relief.setSweep(-99);
  const after = { turn: s1.turn, cash: s1.company.cash, runway: runway(s1), tokens: snap(), sun: sunFor(s1.turn, s1.seasonLength) };
  for (const k in before.tokens) { const b = before.tokens[k], a = after.tokens[k]; if (!a) continue; b.o.position.copy(b.p); b.o.rotation.y = b.r; b.o.visible = b.v || a.v; }
  R = { t0: performance.now(), dur: 7000, before, after, events, colChange, colZ };
  makeNotes(events);
}
function makeNotes(events) {
  const pos = (e) => {
    if (e.rival === 'abyssal') return tp(...RIVAL_SPOT.abyssal.halde, 0.06);
    if (e.rival === 'tidewright') return tp(...RIVAL_SPOT.tidewright.extra, 0.06);
    if (e.contract) { const o = clientModels.get(e.contract); if (o && o.visible) return V(o.position.x, BASE_Y + 0.16, o.position.z); if (e.contract === 'vesper-wind') { const p = tp(1.13, 0.5); return V(p.x, 0.1, p.z); } }
    if (e.asset && tokens.get(e.asset)) return objTop(tokens.get(e.asset), 0.06);
    if (e.kind === 'progress') return V(lid.position.x, 0.06, lid.position.z);
    if (e.kind === 'model') { const p = tp(1.13, 0.5); return V(p.x, 0.1, p.z); }
    if (e.kind === 'gpu') return V(rackX(5), FLOOR + RACK.h + 0.15, RACK.z);
    return V(carriage.position.x, BASE_Y + 0.2, RAIL_Z);
  };
  const seen = new Set();
  app.notes = events.filter(e => { const k = e.asset || e.rival || e.contract || e.kind; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 5).map(e => ({ pos: pos(e), html: e.text, cls: e.severity || '' }));
}
const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function stepResolve(now) {
  const t = app.freezeT != null ? app.freezeT : Math.min(1, (now - R.t0) / R.dur);
  app.resolveT = t;
  // the sun moves one step through the season
  const b = R.before.sun, a = R.after.sun; const k = ease(Math.min(1, t / 0.9));
  const L3 = (p, q2) => p.map((v, i) => v + (q2[i] - v) * k);
  setSun(H, { dir: L3(b.dir, a.dir), col: L3(b.col, a.col), el: b.el + (a.el - b.el) * k, t: b.t + (a.t - b.t) * k });
  // the gantry runs to the west end, then re-cuts eastward through the month
  const W2 = TABLE_W / 2 + 0.1;
  let gx, cutting = false;
  if (t < 0.1) gx = GANTRY_PARK + (-W2 - GANTRY_PARK) * ease(t / 0.1);
  else if (t < 0.88) { gx = -W2 + 2 * W2 * ((t - 0.1) / 0.78); cutting = true; }
  else gx = W2 + (GANTRY_PARK - W2) * ease((t - 0.88) / 0.12);
  gantry.position.x = gx;
  const cutX = gx - 0.07;
  relief.setSweep(cutting ? cutX : (t >= 0.88 ? 99 : -99));
  const i = Math.max(0, Math.min(GW - 1, Math.floor((cutX / TABLE_W + 0.5) * GW)));
  let ch = 0, cz = 0; for (let d = -8; d <= 8; d++) { const ii = Math.max(0, Math.min(GW - 1, i + d)); if (R.colChange[ii] > ch) { ch = R.colChange[ii]; cz = R.colZ[ii]; } }
  const active = cutting && ch > 0.0006;
  const u = gantry.userData;
  if (app.freezeT != null && active) u.carriage.position.z = cz; else u.carriage.position.z += ((active ? cz : u.carriage.position.z) - u.carriage.position.z) * 0.3;
  const gY = ground(cutX, u.carriage.position.z);
  const tipRest = u.spindleY - u.tipDrop;
  const drop = active ? Math.min(0, gY + 0.003 - tipRest) : 0;
  u.spindle.position.y = u.spindleY + drop;
  u.tip.visible = active; dust.visible = active;
  if (active) {
    const tw = new THREE.Vector3(); u.tip.getWorldPosition(tw);
    for (let n = 0; n < DUSTN; n++) { const ph = (n * 0.618 + t * 40) % 1; const an = n * 2.4; dustPos[n * 3] = tw.x + Math.cos(an) * 0.05 * ph + 0.02 * ph; dustPos[n * 3 + 1] = tw.y + 0.004 + 0.08 * ph * (1 - ph) * 2; dustPos[n * 3 + 2] = tw.z + Math.sin(an) * 0.05 * ph; }
    dustGeo.attributes.position.needsUpdate = true;
  }
  // pieces move through the month; rivals' are moved by an unseen hand
  let handAt = null;
  for (const key in R.before.tokens) {
    const bt = R.before.tokens[key], at = R.after.tokens[key]; if (!at) continue;
    const isRival = key.startsWith('r:');
    const [ta, tb] = isRival ? [0.3, 0.7] : [0.14, 0.8];
    const kk = ease(Math.max(0, Math.min(1, (t - ta) / (tb - ta))));
    let moving = false;
    if (!bt.v && at.v) {
      const ped = isRival ? pedestals[key.split(':')[1]] : null;
      const from = ped ? V(ped.position.x, PED_Y + 0.1, ped.position.z) : at.p.clone().add(V(0, 0.2, 0));
      bt.o.position.lerpVectors(from, at.p, kk).add(V(0, Math.sin(kk * Math.PI) * 0.22, 0));
      bt.o.visible = t > ta; moving = kk > 0 && kk < 1;
      if (moving && isRival) handAt = bt.o.position;
    } else if (bt.v && at.v && bt.p.distanceTo(at.p) > 0.002) {
      bt.o.position.lerpVectors(bt.p, at.p, kk).add(V(0, Math.sin(kk * Math.PI) * (isRival ? 0.2 : 0.06), 0));
      bt.o.rotation.y = bt.r + (at.r - bt.r) * kk; moving = kk > 0 && kk < 1;
      if (isRival && moving) handAt = bt.o.position;
    } else if (bt.v && !at.v) bt.o.visible = t < 0.5;
    if (bt.o.userData.rod) { bt.o.userData.rod.visible = !moving && bt.o.visible; bt.o.userData.foot.visible = !moving && bt.o.visible; }
  }
  hand.visible = !!handAt; if (handAt) { hand.position.copy(handAt).add(V(0.04, 0.13, -0.05)); hand.rotation.set(0, -0.7, -0.3); hand.scale.setScalar(1.35); }
  // the carriage walks one station; cash and runway follow
  const kc = ease(Math.max(0, Math.min(1, (t - 0.2) / 0.6)));
  railSync({ turn: R.before.turn + (R.after.turn - R.before.turn) * kc, runway: R.before.runway + (R.after.runway - R.before.runway) * kc });
  if (!NOTEXT) {
    const cashNow = R.before.cash + (R.after.cash - R.before.cash) * kc;
    lab('cash', V(carriage.position.x, BASE_Y + 0.02, RAIL_Z + 0.04), `<span class="num">${fmtM(cashNow)}</span><span class="sub">month ${R.before.turn} → ${R.after.turn}</span>`, { pri: 10, cls: 'cash', align: R.before.turn <= 5 ? 'left' : 'center', dx: R.before.turn <= 5 ? -14 : 0, dy: R.before.turn <= 5 ? -26 : 8, valign: R.before.turn <= 5 ? 'bottom' : 'top' });
    labels.clear('note'); app.notes.forEach((n, k2) => { if (t > 0.5 + k2 * 0.07) lab(`note${k2}`, n.pos, n.html, { pri: 7.4 - k2 * 0.1, cls: `note ${n.cls}`, valign: 'bottom', dy: -8, align: 'center' }); });
  }
  if (t >= 1 && app.freezeT == null) endResolve();
}
function endResolve() {
  relief.setSurface(relief.surfB, true);
  gantry.position.x = GANTRY_PARK; gantry.userData.tip.visible = false; gantry.userData.spindle.position.y = gantry.userData.spindleY; dust.visible = false; hand.visible = false;
  for (const key in R.after.tokens) { const at = R.after.tokens[key]; at.o.position.copy(at.p); at.o.rotation.y = at.r; at.o.visible = at.v; }
  R = null; app.mode = isDecisionTurn() && !S().decided ? 'plan' : 'resolved'; projCache.clear();
  relief.tFlow.image.data.set(buildFlow(T, S())); relief.tFlow.needsUpdate = true;
  syncWorld();
}

// ---------------- frame loop ----------------
let dirty = true;
const frameTimes = [];
let lastFrame = performance.now();
const PERF = q.get('perf') === '1';
function frame(now) {
  requestAnimationFrame(frame);
  const dt = now - lastFrame; lastFrame = now;
  let moving = PERF;
  if (cam.t < 1) { cam.t = Math.min(1, cam.t + dt / 900); const k = ease(cam.t); cam.pos.lerpVectors(cam.from.pos, cam.to.pos, k); cam.at.lerpVectors(cam.from.at, cam.to.at, k); cam.fov = cam.from.fov + (cam.to.fov - cam.from.fov) * k; applyCam(); moving = true; if (cam.t >= 1) updateLabels(); }
  for (const o of [tokens.get('petrel'), glassPetrel, coreTray]) {
    if (!o) continue;
    const target = o.userData.lift || 0, cur = o.userData.liftCur || 0; const nv = SHOT ? target : cur + (target - cur) * Math.min(1, dt / 110);
    if (Math.abs(nv - cur) > 1e-5) { o.position.y += nv - cur; o.userData.liftCur = nv; moving = true; }
  }
  if (holdStart) {
    const k = Math.min(1, (now - holdStart) / HOLD_MS); carriage.position.x = P.railX(S().turn) + 0.1 * k * k; moving = true;
    if (k >= 1) { holdStart = null; beginResolve(); }
  }
  if (R) { stepResolve(now); moving = true; }
  if (!SHOT && relief.U.uFlow.value.x > 0) { relief.U.uFlow.value.w = now / 1000; moving = true; }
  if (moving || dirty) {
    renderer.render(scene, camera);
    labels.update(camera, innerWidth, innerHeight);
    dirty = false;
    window.__frames = (window.__frames || 0) + 1;
    frameTimes.push(dt); if (frameTimes.length > 600) frameTimes.shift();
  }
}
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); dirty = true; });

// ---------------- boot and shots ----------------
camera.aspect = innerWidth / innerHeight;
applyCarve(carve(S()), true);
relief.tFlow.image.data.set(buildFlow(T, S())); relief.tFlow.needsUpdate = true;
relief.U.uFlow.value.w = 3.0;
setView('overview', true);
syncWorld(); highlight();
requestAnimationFrame(frame);

const waitFrames = (n) => new Promise(r => { const s0 = window.__frames || 0; const c = () => { if ((window.__frames || 0) >= s0 + n) r(); else { dirty = true; requestAnimationFrame(c); } }; c(); });
function passMonth() { beginResolve(); R.t0 = -1e9; stepResolve(performance.now()); }
function setScenario(name, g) {
  scenario = name; game = g; projCache.clear(); app.mode = 'resolved';
  applyCarve(carve(S()), true); relief.tFlow.image.data.set(buildFlow(T, S())); relief.tFlow.needsUpdate = true;
  document.getElementById('mark').textContent = `prototype · simulated data · ${name === 'late' ? 'month 28 state built from a modified copy of the sim state' : 'month 1 state built from a modified copy of the sim state'}`;
}
async function setupShot(name) {
  switch (name) {
    case '': case 'overview': case 'overview-1366': break;
    case 'preview-A': case 'preview-B': case 'preview-C': { const opt = name.slice(-1); app.hover = opt; app.preview = opt; app.held = opt; syncWorld(); highlight(); break; }
    case 'committed-A': commit('A'); break;
    case 'resolving': commit('A'); beginResolve(); app.freezeT = +(q.get('t') || 0.62); stepResolve(performance.now()); break;
    case 'resolved': commit('A'); passMonth(); break;
    case 'resolved-17': commit('A'); passMonth(); passMonth(); passMonth(); break;
    case 'system-fleet': setView('fleet', true); break;
    case 'system-models': setView('models', true); break;
    case 'system-compute': setView('compute', true); break;
    case 'system-contracts': setView('contracts', true); break;
    case 'system-rivals': setView('rivals', true); break;
    case 'system-money': setView('money', true); break;
    case 'system-progression': setView('progression', true); break;
    case 'system-data': regionFocus = 'vesper'; setView(regionView('vesper'), true); break;
    case 'states': {
      app.forceStates = { kittiwake: true, lid: true }; app.hoverC = true; app.held = 'A'; app.preview = 'A'; syncWorld(); highlight();
      lab('st-hover', V(coreTray.position.x, BASE_Y + 0.07, coreTray.position.z), `<b>Trade with Tidewright</b><span class="sub">hover: lifted, not yet taken</span>`, { pri: 9.8, cls: 'prop', align: 'center', valign: 'bottom' });
      break;
    }
    case 'late': setScenario('late', createLate()); await engrave(); syncWorld(); break;
    case 'turn1': setScenario('turn1', createTurn1()); await engrave(); syncWorld(); break;
  }
  if (q.get('view')) setView(q.get('view'), true);
  if (CAMQ) setView(CAMQ, true);
  dirty = true;
}
window.__shot = (async () => {
  await document.fonts.ready; await engrave();
  await setupShot(SHOT);
  await waitFrames(2);
  if (PERF) { frameTimes.length = 0; await waitFrames(40); const a = [...frameTimes].sort((x, y) => x - y); console.warn(`frame ms median ${a[a.length >> 1].toFixed(1)} p90 ${a[Math.floor(a.length * 0.9)].toFixed(1)} n ${a.length}`); }
  window.__ready = true; return true;
})();
window.__app = { app, game: () => game, S, setView, commit, beginResolve, frameTimes, camera, cam };
