// The invented basin: geography, region shapes, survey patterns and anchor points.
// PRESENTATION-ONLY. Positions, depths and shapes are invented art direction; the sim
// only knows region ids and percentages. Visual depth is compressed (Corran is not
// drawn 6,200 m deep) so that the water shader can show it.

import { fbm, ridged, smooth, clamp } from './noise.js';

export const WORLD = { x0: -4800, x1: 4800, z0: -9600, z1: 1600 };
WORLD.w = WORLD.x1 - WORLD.x0; WORLD.d = WORLD.z1 - WORLD.z0;

// region shapes (rotated ellipses, soft edges). Order matters: shader channels.
export const REGIONS = {
  shelf:  { c: [-80, -260],   r: [1500, 880],  rot: 0,    label: [-260, -560] },
  halde:  { c: [-1620, -1900], r: [430, 1550], rot: 0.30, label: [-1640, -1500] },
  vesper: { c: [1250, -1850],  r: [1100, 760], rot: -0.10, label: [1150, -1900] },
  corran: { c: [300, -4250],   r: [3100, 1050], rot: 0.04, label: [600, -4300] },
  ember:  { c: [-1750, -6950], r: [1700, 900],  rot: 0,    label: [-1650, -6700] },
};
export const REGION_ORDER = ['shelf', 'halde', 'vesper', 'corran', 'ember'];
// Waters the sim does not know at turn 14. They exist in the world as open, unknown sea;
// only the "late" demonstration state (a modified clone, marked simulated) surveys them.
export const EXTRA_REGIONS = {
  gannet: { c: [-3800, -3000], r: [650, 1500], rot: 0.05, label: [-3800, -3000], name: 'Gannet Deep' },
  skerry: { c: [2900, -3300], r: [900, 800], rot: 0.2, label: [2900, -3300], name: 'Skerry Sound' },
  morrow: { c: [3000, -600], r: [900, 520], rot: -0.1, label: [3000, -600], name: 'Morrow Sill' },
};
Object.assign(REGIONS, EXTRA_REGIONS);
export const REGION_ALL = [...REGION_ORDER, ...Object.keys(EXTRA_REGIONS)];

function ell(x, z, R) {
  const dx = x - R.c[0], dz = z - R.c[1];
  const c = Math.cos(R.rot), s = Math.sin(R.rot);
  const u = (dx * c + dz * s) / R.r[0], v = (-dx * s + dz * c) / R.r[1];
  return Math.sqrt(u * u + v * v); // 1 at the rim
}
export function regionWeights(x, z) {
  const w = {};
  let sum = 0;
  for (const id of REGION_ORDER) {
    const n = 0.12 * fbm(x * 0.0021 + 3, z * 0.0021 - 7, 3);
    const e = ell(x, z, REGIONS[id]) + n;
    w[id] = 1 - smooth(0.82, 1.05, e);
    sum += w[id];
  }
  if (sum > 1) for (const id of REGION_ORDER) w[id] /= sum;
  return w;
}
// membership for knowledge maps, including the extra waters
export function regionWeightsAll(x, z) {
  const w = regionWeights(x, z);
  for (const id of Object.keys(EXTRA_REGIONS)) {
    const n = 0.12 * fbm(x * 0.0021 + 3, z * 0.0021 - 7, 3);
    w[id] = 1 - smooth(0.82, 1.05, ell(x, z, REGIONS[id]) + n);
  }
  return w;
}

// ---------- land ----------
const capsule = (x, z, ax, az, bx, bz, r) => {
  const px = x - ax, pz = z - az, vx = bx - ax, vz = bz - az;
  const t = clamp((px * vx + pz * vz) / (vx * vx + vz * vz));
  const dx = px - vx * t, dz = pz - vz * t;
  return r - Math.sqrt(dx * dx + dz * dz);
};
const ellSD = (x, z, cx, cz, rx, rz, rot) => {
  const dx = x - cx, dz = z - cz, c = Math.cos(rot), s = Math.sin(rot);
  const u = (dx * c + dz * s) / rx, v = (-dx * s + dz * c) / rz;
  return (1 - Math.sqrt(u * u + v * v)) * Math.min(rx, rz);
};
const box = (x, z, x0, z0, x1, z1) => Math.min(x - x0, x1 - x, z - z0, z1 - z); // >0 inside

export const HARBOUR = {
  quayZ: 540, apronY: 6,
  mole: [[-650, 548], [-610, 330], [-430, 232], [-130, 186], [170, 190]],
  light: [192, 192],
  hall: { x: -400, z: 640, w: 300, d: 86 },
  drydock: [-110, 640],
  office: [70, 660],
  containers: [-218, 612],
  clusterLot: [-650, 700],
  berth: [250, 520],
  kittiwakeBerth: [330, 522],
};

export const VOLCANOES = [
  [-2300, -6650, 430, 560], [-1500, -7020, 540, 680], [-760, -6620, 320, 380], [-2950, -7250, 380, 330], [-260, -7150, 260, 240],
];

function landSD(x, z) {
  // mainland, straight built quay in front of the harbour
  const nq = 70 * fbm(x * 0.0016, 11.2, 4);
  const quayBlend = smooth(560, 760, Math.abs(x + 120));
  const coastZ = HARBOUR.quayZ + quayBlend * (40 + nq);
  let f = z - coastZ;
  // headland to the west of Halde Strait
  const hn = 160 * fbm(z * 0.0019, x * 0.0004 + 4, 4);
  f = Math.max(f, capsule(x, z, -2700, 900, -2280, -3750, 420 + hn));
  // Halde Island
  const inz = 90 * fbm(x * 0.004 + 9, z * 0.004, 3);
  f = Math.max(f, ellSD(x, z, -880, -1980, 440, 800, 0.2) + inz);
  // islets
  f = Math.max(f, 46 - Math.hypot(x - 540, z + 110) + 14 * fbm(x * 0.03, z * 0.03, 2));
  f = Math.max(f, 58 - Math.hypot(x - 1880, z + 2180) + 18 * fbm(x * 0.02, z * 0.02, 2));
  f = Math.max(f, 72 - Math.hypot(x + 320, z + 2780) + 22 * fbm(x * 0.02, z * 0.02, 2));
  // far NE coast (Abyssal's shore)
  const fe = 320 * fbm(z * 0.0012, 2.5, 4);
  f = Math.max(f, Math.min(x - (2950 + fe), -(z + 5150) + 0.4 * (x - 2950) + 300 * fbm(x * 0.0013, 9.1, 4)));
  // far N coast behind Ember, low
  f = Math.max(f, -(z + 8600) + 260 * fbm(x * 0.001, 7, 3));
  // mole as land so the shader foams along it
  const M = HARBOUR.mole;
  for (let i = 0; i < M.length - 1; i++) f = Math.max(f, capsule(x, z, M[i][0], M[i][1], M[i + 1][0], M[i + 1][1], 12));
  // volcanoes
  for (const v of VOLCANOES) f = Math.max(f, v[2] * 0.55 - Math.hypot(x - v[0], z - v[1]) + 60 * fbm(x * 0.006, z * 0.006, 3));
  // no land touches the edge of the world: far coasts curl back into open sea
  const edge = Math.min(x - WORLD.x0, WORLD.x1 - x, z - WORLD.z0) - 650 + 220 * fbm(x * 0.0017 + 2, z * 0.0017, 3);
  f = Math.min(f, edge);
  return f;
}

function seabed(x, z, w) {
  const open = Math.max(0, 1 - (w.shelf + w.halde + w.vesper + w.corran + w.ember));
  let d = 0;
  d += w.shelf * (-15 + 9 * fbm(x * 0.0032, z * 0.0032, 4) - 10 * smooth(0, 1300, -z + 200));
  {
    const R = REGIONS.halde, c = Math.cos(R.rot), s = Math.sin(R.rot);
    const dx = x - R.c[0], dz = z - R.c[1];
    const u = (dx * c + dz * s) / R.r[0];
    d += w.halde * (-62 + 30 * u * u + 10 * fbm(x * 0.004, z * 0.004, 4));
  }
  {
    const a = 0.55, along = x * Math.cos(a) + z * Math.sin(a);
    const bank = Math.sin(along / 120 + 2.2 * fbm(x * 0.0016, z * 0.0016, 3));
    const crest = 0.5 + 0.5 * bank;
    d += w.vesper * (-11.5 + 10.4 * crest * crest + 1.5 * fbm(x * 0.01, z * 0.01, 3));
  }
  {
    const R = REGIONS.corran;
    const v = (z - R.c[1]) / R.r[1];
    const wall = 1 - smooth(0.15, 0.85, Math.abs(v + 0.12 * fbm(x * 0.001, 3, 3)));
    d += w.corran * (-110 - 300 * wall - 30 * ridged(x * 0.003, z * 0.003, 3));
  }
  d += w.ember * (-150 + 40 * fbm(x * 0.003, z * 0.003, 3));
  d += open * (-40 - 150 * smooth(-200, -3200, z) + 30 * fbm(x * 0.002, z * 0.002, 3));
  return d;
}

export function heightAt(x, z) {
  const f = landSD(x, z);
  if (f > 0) {
    // land
    let v = 0;
    for (const q of VOLCANOES) {
      const d = Math.hypot(x - q[0], z - q[1]) / (q[2] * 1.15);
      if (d >= 1) continue;
      const r = ridged(x * 0.0042 + q[0], z * 0.0042, 4);
      const cone = Math.pow(1 - d, 1.25) * (0.55 + 0.6 * r);
      const crater = 0.18 * Math.exp(-d * d * 60);
      v = Math.max(v, q[3] * (cone - crater));
    }
    if (v > 1) return Math.max(2, v + 14 * fbm(x * 0.012, z * 0.012, 3));
    const nearQuay = 1 - smooth(10, 220, z - HARBOUR.quayZ) * 1;
    const hills = (z > HARBOUR.quayZ && x > -1500 && x < 1200 ? 170 * smooth(200, 760, f) : 200 * smooth(60, 900, f)) * (0.62 + 0.38 * fbm(x * 0.0011 + 5, z * 0.0011, 5)) + 14 * fbm(x * 0.006, z * 0.006, 3) * smooth(100, 300, f);
    const ramp = Math.min(f * 0.5, 9) + hills;
    // the flat apron behind the quay
    if (z > HARBOUR.quayZ - 4 && z < 800 && x > -900 && x < 560) return HARBOUR.apronY + Math.max(0, (hills - 6) * smooth(712, 800, z));
    if (z < HARBOUR.quayZ - 4 && z > 150 && x > -700 && x < 260) return 2.2; // the mole crown
    if (x < -2000) return ramp * 0.8 + 30 * smooth(0, 200, f) + 20 * ridged(x * 0.004, z * 0.004, 3) * smooth(20, 200, f);
    // islands rise in cliffs
    const cliff = (x > -1400 && x < -300 && z < -1100 && z > -2900) ? 38 * smooth(0, 60, f) : 0;
    return Math.max(0.6, ramp * (0.9 + 0.1 * nearQuay) + cliff);
  }
  const w = regionWeights(x, z);
  const d = seabed(x, z, w);
  // harbour inside the mole: dredged flat
  const inHarb = smooth(-30, 30, box(x, z, -620, 200, 420, HARBOUR.quayZ + 20));
  const shore = Math.pow(smooth(0, 260, -f), 0.75);
  const dd = d * shore - 0.4;
  return inHarb > 0 ? dd * (1 - inHarb) + -11 * inHarb : dd;
}

export function landSDF(x, z) { return landSD(x, z); }

// ---------- survey patterns ----------
// Each region/domain fills parallel swaths in order; coverage % = fraction filled.
// Swath direction is chosen per domain so the strips read in perspective.
export const SURVEY = {
  shelf:  { c: [-60, -330],    len: 2600, wid: 1500, ang: 1.45, n: 14 },
  halde:  { c: [-1620, -1900], len: 3000, wid: 820,  ang: 1.27, n: 8 },
  vesper: { c: [1250, -1850],  len: 1500, wid: 2200, ang: 1.62, n: 13 },
  corran: { c: [300, -4250],   len: 2000, wid: 6000, ang: 1.55, n: 22 },
  ember:  { c: [-1750, -6950], len: 1800, wid: 3400, ang: 1.57, n: 12 },
};
// order the swaths fill (start side) per region: +1 or -1
export const SURVEY_FROM = { shelf: 1, halde: -1, vesper: -1, corran: -1, ember: 1 };

// anchor points (x, z) for things in the world
export const ANCHOR = {
  camHome: { pos: [-120, 380, 1600], look: [-80, 0, -1900] },
  kittiwake: [-110, 640],
  skua: [760, -4380],
  gliders: [380, -470],
  vesperStaff: [800, -1300],
  haldeStaff: [-1430, -1060],
  corranStaff: [-120, -3350],
  // client approach lines: direction and spacing per remaining turn
  approach: {
    'vesper-wind': { dir: [1, 0.03], step: 340 },
    'halde-shipping': { dir: [-0.16, -1], step: 300 },
    'corran-cable': { dir: [0.42, -0.9], step: 250 },
  },
  fairway0: [380, 150], fairwayStep: [64, -76],
  abyssalB: [1500, -4900], abyssalPort: [3420, -6300], abyssalHalde: [-1700, -2600],
  tidewrightSlip: [-860, -1220],
  meridianBase: [-2280, -2750],
  emberGate: [[-3300, -6000], [-200, -6050]],
  wreck: [380, -620],
  turbines: [[1150, -1650], [1450, -1620], [1750, -1600], [1180, -1950], [1480, -1930], [1780, -1910]],
  laneShips: [[-1650, -2250], [-1520, -1550]],
  pilot: [420, 330],
};
