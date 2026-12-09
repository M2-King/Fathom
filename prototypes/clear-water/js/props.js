// Crafted geometry: hulls, the harbour, the compute hall, turbines, staffs and buoys.
// Everything is built from code; no external models or textures.
import * as THREE from 'three';
import { PALETTE } from './world.js';

const C = (hex) => new THREE.Color(hex);
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const MAT = {};
export function initMaterials() {
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.0, ...o });
  MAT.white = std({ color: C('#f3f2ee'), roughness: 0.42 });
  MAT.offwhite = std({ color: C('#e4e2db'), roughness: 0.6 });
  MAT.ours = std({ color: PALETTE.ours, roughness: 0.38 });
  MAT.oursDark = std({ color: C('#c98f00'), roughness: 0.5 });
  MAT.glass = std({ color: C('#1d2a36'), roughness: 0.15, metalness: 0.3 });
  MAT.dark = std({ color: C('#2a2f35'), roughness: 0.7 });
  MAT.steel = std({ color: C('#8b9298'), roughness: 0.5, metalness: 0.4 });
  MAT.concrete = std({ color: C('#cfcac0'), roughness: 0.92 });
  MAT.quay = std({ color: C('#a9a196'), roughness: 0.95 });
  MAT.stone = std({ color: C('#9c958a'), roughness: 0.95, flatShading: true });
  MAT.abyssal = std({ color: PALETTE.abyssal, roughness: 0.45 });
  MAT.abyssalDark = std({ color: C('#2e1838'), roughness: 0.5 });
  MAT.tidewright = std({ color: PALETTE.tidewright, roughness: 0.4 });
  MAT.meridian = std({ color: PALETTE.meridian, roughness: 0.55 });
  MAT.buff = std({ color: C('#d8c7a0'), roughness: 0.6 });
  MAT.roofTerracotta = std({ color: C('#c0603e'), roughness: 0.8 });
  MAT.wallWarm = std({ color: C('#efe6d6'), roughness: 0.85 });
  MAT.red = std({ color: C('#c8372d'), roughness: 0.5 });
  MAT.black = std({ color: C('#1b1d20'), roughness: 0.6 });
  MAT.containerRed = std({ color: C('#a8452f'), roughness: 0.7 });
  MAT.containerBlue = std({ color: C('#2f5c86'), roughness: 0.7 });
  MAT.containerGrey = std({ color: C('#b9bdbf'), roughness: 0.7 });
  MAT.ghost = new THREE.MeshStandardMaterial({ color: C('#ffffff'), roughness: 0.3, transparent: true, opacity: 0.62, depthWrite: false, emissive: C('#dfeeff'), emissiveIntensity: 0.35 });
  MAT.ghostOurs = new THREE.MeshStandardMaterial({ color: PALETTE.ours, roughness: 0.4, transparent: true, opacity: 0.5, depthWrite: false, emissive: PALETTE.ours, emissiveIntensity: 0.25 });
  MAT.ghostAbyssal = new THREE.MeshStandardMaterial({ color: PALETTE.abyssal, roughness: 0.4, transparent: true, opacity: 0.55, depthWrite: false, emissive: PALETTE.abyssal, emissiveIntensity: 0.3 });
  MAT.ghostTidewright = new THREE.MeshStandardMaterial({ color: PALETTE.tidewright, roughness: 0.4, transparent: true, opacity: 0.6, depthWrite: false, emissive: PALETTE.tidewright, emissiveIntensity: 0.3 });
  MAT.lampTrain = new THREE.MeshBasicMaterial({ color: C('#ffd45a') });
  MAT.lampServe = new THREE.MeshBasicMaterial({ color: C('#bfe9ff') });
  MAT.lampIdle = std({ color: C('#39424a'), roughness: 0.4 });
  MAT.foam = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false });
}

// ---------------------------------------------------------------- hulls
// Lofted displacement hull. L along +x (bow at +x), beam B, freeboard F, draft D.
export function hullGeometry(L, B, F, D, { bowRise = 0.45, stripe = null, stripeCol = PALETTE.ours, topCol = '#f4f3ef', bootCol = '#24282c', transom = 0.82, sharp = 1.6 } = {}) {
  const nx = 30, nc = 16;
  const pos = [], col = [], idx = [];
  const cTop = C(topCol), cBoot = C(bootCol), cStripe = stripe ? C(stripe) : null;
  const sec = (u) => {
    const bow = ss(0.58, 1.0, u);
    const stern = ss(0.10, 0.0, u);
    const hb = (B / 2) * (1 - Math.pow(bow, sharp) * 0.985) * (1 - stern * (1 - transom));
    const sheer = F * (1 + Math.pow(bow, 2) * bowRise) + stern * F * 0.05;
    const keel = -D * (1 - Math.pow(bow, 2.4) * 0.35);
    return { hb, sheer, keel };
  };
  for (let i = 0; i <= nx; i++) {
    const u = i / nx, x = (u - 0.5) * L;
    const { hb, sheer, keel } = sec(u);
    for (let j = 0; j <= nc; j++) {
      // profile from port deck edge -> keel -> starboard deck edge
      const s = j / nc; const side = s < 0.5 ? -1 : 1; const a = s < 0.5 ? s * 2 : (1 - s) * 2; // 0 at deck edge, 1 at keel
      let y, z;
      if (a < 0.45) { const t = a / 0.45; y = sheer * (1 - t); z = hb * (1 - 0.04 * t); }
      else { const t = (a - 0.45) / 0.55; const th = t * Math.PI / 2; y = keel * Math.pow(Math.sin(th), 0.7); z = hb * 0.96 * Math.pow(Math.cos(th), 0.55); }
      pos.push(x, y, side * z);
      let c = cTop;
      if (y < 0.6) c = cBoot;
      if (cStripe && y > sheer * 0.62 && y < sheer * 0.86) c = cStripe;
      col.push(c.r, c.g, c.b);
    }
  }
  const row = nc + 1;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nc; j++) {
    const a = i * row + j, b = a + row;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  // deck (flat cap between deck edges) and transom
  const base = pos.length / 3;
  const deckC = C('#d9d6cd');
  for (let i = 0; i <= nx; i++) {
    const u = i / nx, x = (u - 0.5) * L; const { hb, sheer } = sec(u);
    pos.push(x, sheer * 0.985, -hb * 0.98, x, sheer * 0.985, hb * 0.98);
    col.push(deckC.r, deckC.g, deckC.b, deckC.r, deckC.g, deckC.b);
  }
  for (let i = 0; i < nx; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const tb = pos.length / 3;
  { const { hb, sheer, keel } = sec(0); const x = -L / 2;
    pos.push(x, sheer, -hb, x, sheer, hb, x, keel * 0.6, hb * 0.6, x, keel * 0.6, -hb * 0.6);
    for (let k = 0; k < 4; k++) col.push(cTop.r, cTop.g, cTop.b);
    idx.push(tb, tb + 2, tb + 1, tb, tb + 3, tb + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function roundedBox(w, h, d, r = 0.6, mat) {
  const shape = new THREE.Shape();
  const x = -w / 2, z = -d / 2;
  shape.moveTo(x + r, z); shape.lineTo(x + w - r, z); shape.quadraticCurveTo(x + w, z, x + w, z + r);
  shape.lineTo(x + w, z + d - r); shape.quadraticCurveTo(x + w, z + d, x + w - r, z + d);
  shape.lineTo(x + r, z + d); shape.quadraticCurveTo(x, z + d, x, z + d - r);
  shape.lineTo(x, z + r); shape.quadraticCurveTo(x, z, x + r, z);
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelSize: Math.min(0.25, r * 0.4), bevelThickness: Math.min(0.25, r * 0.4), bevelSegments: 2, curveSegments: 4 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, 0);
  return new THREE.Mesh(g, mat);
}
const box = (w, h, d, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); return m; };
const cyl = (r1, r2, h, mat, seg = 12) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat);

function shadowAll(g, cast = true) { g.traverse(o => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = true; } }); return g; }

// a deckhouse block with a band of windows
function deckhouse(w, h, d, mat, winMat = MAT.glass) {
  const g = new THREE.Group();
  const b = roundedBox(w, h, d, 0.8, mat); g.add(b);
  const win = box(w * 0.96, h * 0.26, d + 0.1, winMat); win.position.y = h * 0.62; g.add(win);
  const win2 = box(w + 0.1, h * 0.26, d * 0.86, winMat); win2.position.y = h * 0.62; g.add(win2);
  return g;
}

// Our survey vessel (Petrel / Kittiwake): white hull, yellow house, yellow A-frame, AUVs on deck
export function surveyVessel({ auvs = 2, name = '' } = {}) {
  const g = new THREE.Group();
  const L = 72, B = 15, F = 5.5, D = 4.5;
  const hull = new THREE.Mesh(hullGeometry(L, B, F, D, { stripe: '#f6c21c', topCol: '#f6f5f1' }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }));
  g.add(hull);
  const fore = deckhouse(20, 6.5, 12.5, MAT.white); fore.position.set(12, F, 0); g.add(fore);
  const bridge = deckhouse(13, 4.6, 13.8, MAT.white); bridge.position.set(15, F + 6.6, 0); g.add(bridge);
  const top = roundedBox(8, 2.2, 9, 0.8, MAT.ours); top.position.set(15, F + 11.3, 0); g.add(top);
  const mast = cyl(0.45, 0.6, 14, MAT.white); mast.position.set(14, F + 19, 0); g.add(mast);
  const yard = box(0.5, 0.5, 8, MAT.white); yard.position.set(14, F + 22, 0); g.add(yard);
  const radar = box(4.5, 0.4, 0.8, MAT.dark); radar.position.set(14, F + 25.5, 0); g.add(radar);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 8), MAT.white); dome.position.set(16, F + 13.8, 3); g.add(dome);
  const funnel = roundedBox(4.5, 7, 4, 1.2, MAT.ours); funnel.position.set(2, F, 0); g.add(funnel);
  const fcap = box(4.6, 0.8, 4.1, MAT.black); fcap.position.set(2, F + 7.4, 0); g.add(fcap);
  // A-frame at the stern
  const af = new THREE.Group();
  for (const s of [-1, 1]) { const leg = box(1.1, 13, 1.1, MAT.ours); leg.position.set(0, 6.5, s * 5.6); leg.rotation.z = -0.25; af.add(leg); }
  const bar = box(1.2, 1.2, 12.4, MAT.ours); bar.position.set(-1.6, 12.8, 0); af.add(bar);
  af.position.set(-33, F, 0); g.add(af);
  // crane
  const crane = new THREE.Group();
  const cb = cyl(0.9, 1.1, 3, MAT.ours); cb.position.y = 1.5; crane.add(cb);
  const jib = box(16, 0.9, 0.9, MAT.ours); jib.position.set(-6, 5.5, 0); jib.rotation.z = 0.42; crane.add(jib);
  crane.position.set(-12, F, -5); g.add(crane);
  // AUVs on deck
  for (let i = 0; i < auvs; i++) { const a = auv(); a.userData.isAuvSlot = true; a.scale.setScalar(1.1); a.position.set(-20 + i * 0.5, F + 0.9, i ? 3.6 : -3.6); g.add(a); }
  // lifeboats
  for (const s of [-1, 1]) { const lb = roundedBox(6, 1.6, 2.4, 0.9, MAT.ours); lb.position.set(4, F + 6.8, s * 7.4); g.add(lb); }
  shadowAll(g);
  g.userData.length = L;
  return g;
}

export function auv() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 4.6, 6, 12), MAT.ours);
  body.rotation.z = Math.PI / 2; g.add(body);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 8), MAT.dark); nose.position.x = 2.85; nose.scale.set(0.3, 1, 1); g.add(nose);
  for (const r of [0, Math.PI / 2]) { const fin = box(0.9, 1.9, 0.08, MAT.dark); fin.position.x = -2.5; fin.rotation.x = r; g.add(fin); }
  return g;
}

export function glider() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 2.6, 4, 8), MAT.ours); body.rotation.z = Math.PI / 2; g.add(body);
  const wing = box(0.7, 0.05, 3.2, MAT.ours); g.add(wing);
  const fin = box(0.8, 1.4, 0.06, MAT.dark); fin.position.set(-1.6, 0.5, 0); g.add(fin);
  return g;
}

// Abyssal Analytics: a large, dark, heavy offshore survey ship with a helideck
export function abyssalShip() {
  const g = new THREE.Group();
  const L = 104, B = 21, F = 7, D = 6;
  const hull = new THREE.Mesh(hullGeometry(L, B, F, D, { topCol: '#4b2559', bootCol: '#1a0f20', bowRise: 0.35 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }));
  g.add(hull);
  const h1 = deckhouse(30, 9, 18, MAT.white); h1.position.set(24, F, 0); g.add(h1);
  const h2 = deckhouse(18, 5, 17, MAT.white); h2.position.set(27, F + 9, 0); g.add(h2);
  const heli = cyl(9.5, 9.5, 0.8, MAT.abyssalDark, 20); heli.position.set(44, F + 15, 0); g.add(heli);
  const hs = box(10, 8, 1.2, MAT.steel); hs.position.set(40, F + 11, 0); g.add(hs);
  const mast = cyl(0.6, 0.8, 16, MAT.white); mast.position.set(22, F + 22, 0); g.add(mast);
  const crane = box(28, 1.6, 1.6, MAT.abyssal); crane.position.set(-20, F + 12, 6); crane.rotation.z = 0.5; g.add(crane);
  const cb = cyl(1.8, 2.2, 6, MAT.abyssal); cb.position.set(-10, F + 3, 6); g.add(cb);
  const af = box(1.6, 16, 18, MAT.abyssal); af.position.set(-50, F + 8, 0); g.add(af);
  shadowAll(g);
  g.userData.length = L;
  return g;
}

// Tidewright: a small coral catamaran
export function tidewrightBoat() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(hullGeometry(30, 3.6, 2.6, 1.6, { topCol: '#f0634a', bootCol: '#3a1a14', bowRise: 0.3, sharp: 1.2 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }));
    h.position.z = s * 4.2; g.add(h);
  }
  const deck = box(20, 1, 11, MAT.white); deck.position.set(-1, 3.2, 0); g.add(deck);
  const cab = deckhouse(10, 3.6, 8.5, MAT.white); cab.position.set(2, 3.7, 0); g.add(cab);
  const arch = box(1, 5, 9, MAT.tidewright); arch.position.set(-6, 6, 0); g.add(arch);
  shadowAll(g);
  g.userData.length = 30;
  return g;
}

// Meridian Hydrographic: a classic grey state survey ship with a buff funnel
export function meridianShip() {
  const g = new THREE.Group();
  const L = 84, B = 15, F = 6, D = 5;
  const hull = new THREE.Mesh(hullGeometry(L, B, F, D, { topCol: '#6f7f8e', bootCol: '#20262c', bowRise: 0.5 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
  g.add(hull);
  const h1 = deckhouse(28, 7, 12, MAT.white); h1.position.set(8, F, 0); g.add(h1);
  const h2 = deckhouse(12, 4, 12.5, MAT.white); h2.position.set(14, F + 7, 0); g.add(h2);
  const funnel = roundedBox(5, 8, 5, 1.6, MAT.buff); funnel.position.set(-6, F + 4, 0); g.add(funnel);
  const mast = cyl(0.5, 0.6, 15, MAT.white); mast.position.set(14, F + 18, 0); g.add(mast);
  shadowAll(g);
  g.userData.length = L;
  return g;
}

// client vessels
export function containerShip(seed = 1) {
  const g = new THREE.Group();
  const L = 190, B = 30, F = 9, D = 9;
  const hull = new THREE.Mesh(hullGeometry(L, B, F, D, { topCol: seed % 2 ? '#22364d' : '#6d2a22', bootCol: '#5a1d18', bowRise: 0.2, transom: 0.95, sharp: 2.2 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
  g.add(hull);
  const house = deckhouse(14, 22, 26, MAT.white); house.position.set(-72, F, 0); g.add(house);
  const mats = [MAT.containerRed, MAT.containerBlue, MAT.containerGrey, MAT.ours, MAT.white];
  let k = seed * 7;
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) {
    const hgt = 3 + ((k = (k * 1103515245 + 12345) >>> 0) % 4);
    const m = mats[(k >>> 4) % mats.length === 3 ? 2 : (k >>> 4) % mats.length];
    const b = box(13, hgt * 2.6, 8.6, m); b.position.set(-52 + i * 15.5, F + hgt * 1.3, (j - 1) * 9); g.add(b);
  }
  shadowAll(g);
  g.userData.length = L;
  return g;
}

export function jackUp() {
  const g = new THREE.Group();
  const hull = box(80, 7, 38, MAT.offwhite); hull.position.y = 2.5; g.add(hull);
  for (const [x, z] of [[-34, -16], [-34, 16], [34, -16], [34, 16]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 80, 6), MAT.steel); leg.position.set(x, 38, z); g.add(leg);
  }
  const h = deckhouse(18, 10, 30, MAT.white); h.position.set(28, 6, 0); g.add(h);
  const cr = box(60, 2, 2, MAT.white); cr.position.set(-6, 30, 0); cr.rotation.z = 0.55; g.add(cr);
  const crb = cyl(2.5, 3, 8, MAT.white); crb.position.set(-20, 10, 0); g.add(crb);
  shadowAll(g);
  g.userData.length = 80;
  return g;
}

export function cableShip() {
  const g = new THREE.Group();
  const L = 120, B = 20, F = 7, D = 6;
  const hull = new THREE.Mesh(hullGeometry(L, B, F, D, { topCol: '#f2f1ec', bootCol: '#2b4f6e', bowRise: 0.4 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }));
  g.add(hull);
  const h = deckhouse(26, 12, 18, MAT.white); h.position.set(30, F, 0); g.add(h);
  const sheave = new THREE.Mesh(new THREE.TorusGeometry(4, 0.9, 8, 18), MAT.steel); sheave.position.set(62, F + 6, 0); g.add(sheave);
  const drum = cyl(7, 7, 6, MAT.dark, 18); drum.rotation.x = Math.PI / 2; drum.position.set(-20, F + 6, 0); g.add(drum);
  shadowAll(g);
  g.userData.length = L;
  return g;
}

export function pilotBoat() {
  const g = new THREE.Group();
  const h = new THREE.Mesh(hullGeometry(18, 5, 2.2, 1.4, { topCol: '#1d2b3a', bootCol: '#111', stripe: '#f4f6f8' }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }));
  g.add(h);
  const c = deckhouse(7, 3, 4.4, MAT.white); c.position.set(1, 2.2, 0); g.add(c);
  shadowAll(g);
  return g;
}

// ---------------------------------------------------------------- structures
export function windTurbine(material) {
  const g = new THREE.Group();
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 4.0, 110, 14), material); tower.position.y = 55; g.add(tower);
  const tp = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 12, 14), material); tp.position.y = 4; g.add(tp);
  const nac = roundedBox(14, 5, 5.6, 2.2, material); nac.position.set(-3, 110, 0); g.add(nac);
  const rotor = new THREE.Group(); rotor.position.set(5.5, 112.5, 0);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(2.6, 12, 8), material); hub.scale.set(1.4, 1, 1); rotor.add(hub);
  for (let i = 0; i < 3; i++) {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.8, 72, 3.2), material);
    bl.geometry.translate(0, 38, 0);
    const holder = new THREE.Group(); holder.rotation.x = i * Math.PI * 2 / 3 + 0.3; holder.add(bl); rotor.add(holder);
  }
  g.add(rotor);
  g.userData.rotor = rotor;
  g.userData.mats = [material];
  return g;
}

// A tide staff: the client's bar painted on a pile; floats show model accuracy.
// Scale: y = (acc - lo) / (hi - lo) * H
export const STAFF = { lo: 0.55, hi: 0.95, H: 150 };
export function staff() {
  const g = new THREE.Group();
  const H = STAFF.H;
  const pole = cyl(1.5, 1.8, H + 26, MAT.white, 10); pole.position.y = (H + 26) / 2 - 8; g.add(pole);
  // tick bands every 5%
  for (let a = 0.6; a <= 0.951; a += 0.05) {
    const y = (a - STAFF.lo) / (STAFF.hi - STAFF.lo) * H;
    const t = cyl(1.95, 1.95, Math.abs(a - 0.8) < 0.01 ? 0.1 : 1.4, MAT.black, 10); t.position.y = y; g.add(t);
  }
  const base = cyl(5.5, 6.5, 8, MAT.quay, 12); base.position.y = 0; g.add(base);
  shadowAll(g);
  return g;
}
// the client's requirement: a chequered crossbar at the bar level
export function staffBar() {
  const g = new THREE.Group();
  const n = 8;
  for (let i = 0; i < n; i++) { const b = box(5, 4, 3.2, i % 2 ? MAT.black : MAT.white); b.position.set((i - n / 2 + 0.5) * 5, 0, 0); g.add(b); }
  return g;
}
export function staffFloat(mat, r = 7) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), mat);
  m.castShadow = true;
  return m;
}
export function staffSleeve(mat) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 1, 16, 1, true), mat);
  return m;
}

export function buoy(kind = 'client') {
  const g = new THREE.Group();
  if (kind === 'fairway') {
    const body = cyl(2.6, 3.2, 7, MAT.ours, 12); body.position.y = 2.5; g.add(body);
    const top = cyl(0.4, 0.4, 6, MAT.dark, 6); top.position.y = 9; g.add(top);
    const mark = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), MAT.ours); mark.position.y = 12.5; g.add(mark);
  } else if (kind === 'gate') {
    const body = cyl(2.2, 2.8, 6, MAT.red, 10); body.position.y = 2; g.add(body);
    const band = cyl(2.3, 2.5, 1.6, MAT.white, 10); band.position.y = 3; g.add(band);
  } else if (kind === 'ghost') {
    const body = cyl(2.6, 3.2, 7, MAT.ghostOurs, 12); body.position.y = 2.5; g.add(body);
    const mark = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), MAT.ghostOurs); mark.position.y = 9; g.add(mark);
  } else {
    const body = cyl(1.8, 2.6, 9, MAT.white, 10); body.position.y = 3.5; g.add(body);
    const band = cyl(1.9, 2.0, 2.2, MAT.black, 10); band.position.y = 6.5; g.add(band);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function lighthouse() {
  const g = new THREE.Group();
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 6.2, 34, 18), MAT.white); tower.position.y = 17; g.add(tower);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 5.3, 6, 18), MAT.ours); band.position.y = 20; g.add(band);
  const gal = cyl(6.2, 6.2, 1, MAT.dark, 18); gal.position.y = 34.5; g.add(gal);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 5, 12), new THREE.MeshStandardMaterial({ color: 0xfff4c8, emissive: 0xffd45a, emissiveIntensity: 0.6, roughness: 0.2 }));
  lamp.position.y = 37.5; g.add(lamp);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 4.5, 18), MAT.ours); roof.position.y = 42.2; g.add(roof);
  const base = cyl(9, 10, 5, MAT.quay, 18); base.position.y = 1.5; g.add(base);
  shadowAll(g);
  g.userData.lamp = lamp;
  return g;
}

// The compute hall: a long sawtooth-roofed shed. Each roof tooth's glazing is lit by
// what its racks are doing: training (warm), serving (cool) or idle (dark).
export function computeHall(nTeeth = 8, unitsPerTooth = 6) {
  const g = new THREE.Group();
  const W = 300, D = 86, Hh = 16;
  const clad = new THREE.MeshStandardMaterial({ color: C('#56626c'), roughness: 0.6, metalness: 0.2 });
  const roofM = new THREE.MeshStandardMaterial({ color: C('#3b4048'), roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide });
  const shell = box(W, Hh, D, clad); shell.position.y = Hh / 2; g.add(shell);
  for (let i = 0; i < 60; i++) { const rib = box(0.6, Hh - 1, 0.5, MAT.steel); rib.position.set(-W / 2 + 3 + i * (W - 6) / 59, Hh / 2, D / 2 + 0.3); g.add(rib); }
  const plinth = box(W + 4, 1.6, D + 4, MAT.quay); plinth.position.y = 0.8; g.add(plinth);
  const teeth = [];
  const tw = W / nTeeth;
  for (let i = 0; i < nTeeth; i++) {
    const t = new THREE.Group();
    // a sawtooth: sloped roof facing away, vertical glazing facing +z (toward the sea-side camera)
    const roofG = new THREE.BufferGeometry();
    const x0 = -W / 2 + i * tw, x1 = x0 + tw;
    const zF = D / 2, zB = -D / 2, h1 = Hh + 13;
    // shape in x: vertical glazing at x1 side? keep it simple: teeth run along x, glazing faces +z
    const pts = [
      [x0, Hh, zB], [x1, Hh, zB], [x1, h1, zF - 2], [x0, h1, zF - 2],
    ];
    roofG.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
    roofG.setIndex([0, 2, 1, 0, 3, 2]);
    roofG.computeVertexNormals();
    const roof = new THREE.Mesh(roofG, roofM); t.add(roof);
    // glazing: a row of lit panes, one per rack unit
    const panes = [];
    for (let k = 0; k < unitsPerTooth; k++) {
      const pw = (tw - 6) / unitsPerTooth;
      const p = box(pw - 0.9, 10.4, 0.6, MAT.lampIdle);
      p.position.set(x0 + 3 + pw * (k + 0.5), Hh + 6.2, zF - 1.7);
      t.add(p); panes.push(p);
    }
    const mull = box(tw - 2, 1.0, 1.2, MAT.dark); mull.position.set((x0 + x1) / 2, Hh + 12.4, zF - 1.6); t.add(mull);
    const sill = box(tw - 2, 1.0, 1.2, MAT.dark); sill.position.set((x0 + x1) / 2, Hh + 0.6, zF - 1.6); t.add(sill);
    const side = new THREE.BufferGeometry();
    side.setAttribute('position', new THREE.Float32BufferAttribute([x1, Hh, zB, x1, Hh, zF - 2, x1, h1, zF - 2], 3));
    side.computeVertexNormals();
    t.add(new THREE.Mesh(side, roofM));
    g.add(t);
    teeth.push(panes);
  }
  // yellow doors on the long side facing the quay
  for (let i = 0; i < 4; i++) { const d = box(18, 11, 0.8, MAT.ours); d.position.set(-110 + i * 72, 5.5, D / 2 + 0.4); g.add(d); }
  // cooling units on the end
  for (let i = 0; i < 3; i++) { const c = box(10, 6, 12, MAT.steel); c.position.set(W / 2 + 7, 3, -24 + i * 22); g.add(c); }
  shadowAll(g);
  g.userData.panes = teeth.flat();
  g.userData.size = [W, D];
  return g;
}

// rented capacity: a container rack with a light strip
export function gpuContainer(ghost = false) {
  const g = new THREE.Group();
  const b = box(24, 10, 9.5, ghost ? MAT.ghost : MAT.containerGrey); b.position.y = 5; g.add(b);
  const strip = box(22, 1.6, 0.4, ghost ? MAT.ghostOurs : MAT.lampTrain); strip.position.set(0, 7.5, 4.9); g.add(strip);
  for (let i = 0; i < 6; i++) { const r = box(0.5, 9, 0.4, ghost ? MAT.ghost : MAT.steel); r.position.set(-11 + i * 4.4, 5, 4.95); g.add(r); }
  if (!ghost) shadowAll(g);
  g.userData.strip = strip;
  return g;
}

export function gantryCrane() {
  const g = new THREE.Group();
  for (const x of [-36, 36]) for (const z of [-14, 14]) { const l = box(2.4, 44, 2.4, MAT.ours); l.position.set(x, 22, z); g.add(l); }
  for (const x of [-36, 36]) { const b = box(2.6, 3, 31, MAT.ours); b.position.set(x, 43, 0); g.add(b); }
  for (const z of [-14, 14]) { const b = box(76, 3.6, 2.6, MAT.ours); b.position.set(0, 45, z); g.add(b); }
  const trolley = box(8, 4, 30, MAT.dark); trolley.position.set(8, 46, 0); g.add(trolley);
  shadowAll(g);
  return g;
}

export function quayCrane(mat = MAT.ours) {
  const g = new THREE.Group();
  for (const x of [-10, 10]) for (const z of [-8, 8]) { const l = box(2, 40, 2, mat); l.position.set(x, 20, z); g.add(l); }
  const top = box(24, 6, 20, mat); top.position.set(0, 42, 0); g.add(top);
  const boom = box(90, 3, 3, mat); boom.position.set(20, 46, -2); g.add(boom);
  const cab = box(6, 5, 6, MAT.white); cab.position.set(10, 38, 0); g.add(cab);
  shadowAll(g);
  return g;
}

const HOUSE_WALLS = ['#f4efe4', '#f6f1e8', '#e9dcc6', '#f3e6cf', '#dfe6e8'];
const HOUSE_ROOFS = ['#b9533a', '#a6472f', '#4a4f57', '#c26a45', '#5a5f66'];
const _hm = {};
function hmat(hex, rough = 0.85) { return _hm[hex] || (_hm[hex] = new THREE.MeshStandardMaterial({ color: C(hex), roughness: rough })); }
export function house(seed = 0) {
  const g = new THREE.Group();
  const w = 12 + (seed % 3) * 4, d = 9 + (seed % 2) * 3, h = 7 + (seed % 4) * 1.5;
  const b = box(w, h, d, hmat(HOUSE_WALLS[seed % 5])); b.position.y = h / 2; g.add(b);
  const roofG = new THREE.CylinderGeometry(0.1, d * 0.72, w + 1, 4, 1);
  const r = new THREE.Mesh(new THREE.BufferGeometry(), hmat(HOUSE_ROOFS[(seed * 7) % 5], 0.7));
  const shape = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.6, 0), new THREE.Vector2(d / 2 + 0.6, 0), new THREE.Vector2(0, d * 0.45)]);
  r.geometry = new THREE.ExtrudeGeometry(shape, { depth: w + 1, bevelEnabled: false });
  r.geometry.translate(0, 0, -(w + 1) / 2);
  r.rotation.y = Math.PI / 2;
  r.position.y = h;
  g.add(r);
  roofG.dispose();
  shadowAll(g);
  return g;
}

// instanced trees: dark rounded crowns on short trunks
export function trees(spots, seed = 1) {
  const g = new THREE.Group();
  const crown = new THREE.IcosahedronGeometry(1, 1);
  const pos = crown.attributes.position;
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); pos.setY(i, y * 1.25); }
  crown.computeVertexNormals();
  const cm = new THREE.MeshStandardMaterial({ color: C('#2f5a24'), roughness: 0.95, flatShading: true });
  const im = new THREE.InstancedMesh(crown, cm, spots.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  const col = new THREE.Color();
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  spots.forEach(([x, z, h], i) => {
    const r = 5 + rnd() * 6;
    sc.set(r, r * (0.9 + rnd() * 0.5), r);
    p.set(x, h + r * 0.9, z);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28);
    m4.compose(p, q, sc); im.setMatrixAt(i, m4);
    col.setHSL(0.24 + rnd() * 0.07, 0.45 + rnd() * 0.2, 0.16 + rnd() * 0.10); im.setColorAt(i, col);
  });
  im.castShadow = true; im.receiveShadow = true;
  g.add(im);
  return g;
}

export function shed(w, h, d, wallMat, roofMat) {
  const g = new THREE.Group();
  const b = box(w, h, d, wallMat); b.position.y = h / 2; g.add(b);
  const shape = new THREE.Shape([new THREE.Vector2(-d / 2 - 1, 0), new THREE.Vector2(d / 2 + 1, 0), new THREE.Vector2(0, d * 0.22)]);
  const r = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: w + 2, bevelEnabled: false }), roofMat);
  r.geometry.translate(0, 0, -(w + 2) / 2); r.rotation.y = Math.PI / 2; r.position.y = h; g.add(r);
  shadowAll(g);
  return g;
}

// rock armour along a polyline (the mole)
export function rockArmour(points, width = 30, seed = 3) {
  const geo = new THREE.DodecahedronGeometry(1, 0);
  let n = 0; const segs = [];
  for (let i = 0; i < points.length - 1; i++) { const a = points[i], b = points[i + 1]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push([a, b, len]); n += Math.ceil(len / 3.4) * 4; }
  const inst = new THREE.InstancedMesh(geo, MAT.stone, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
  let k = 0, r = seed;
  const rnd = () => ((r = (r * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (const [a, b, len] of segs) {
    const steps = Math.ceil(len / 3.4);
    const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
    for (let i = 0; i < steps; i++) for (let j = 0; j < 4; j++) {
      const t = i / steps;
      const side = j < 2 ? -1 : 1; const off = (j % 2 ? 0.75 : 0.42) * width * 0.5 * side;
      p.set(a[0] + (b[0] - a[0]) * t - dz * off + (rnd() - 0.5) * 2, (j % 2 ? -0.5 : 1.6) + rnd() * 1.2, a[1] + (b[1] - a[1]) * t + dx * off + (rnd() - 0.5) * 2);
      e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e);
      const sc = 2.4 + rnd() * 2.2; s.set(sc * (0.8 + rnd() * 0.5), sc * 0.7, sc);
      m.compose(p, q, s); inst.setMatrixAt(k++, m);
    }
  }
  inst.count = k;
  inst.castShadow = true; inst.receiveShadow = true;
  return inst;
}

// a ribbon on the water along a polyline (wakes, swath trails); width in metres
export function ribbon(points, width, color, opacity = 0.8, { taper = true, y = 0.35 } = {}) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const t = i / (points.length - 1);
    const w = width * (taper ? (0.25 + 0.75 * t) : 1);
    pos.push(points[i][0] - dz * w, y, points[i][1] + dx * w, points[i][0] + dz * w, y, points[i][1] - dx * w);
    uv.push(t, 0, t, 1);
  }
  for (let i = 0; i < points.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uCol: { value: new THREE.Color(color) }, uOp: { value: opacity }, uTaper: { value: taper ? 1 : 0 }, uDash: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: `uniform vec3 uCol; uniform float uOp; uniform float uTaper; uniform float uDash; varying vec2 vUv;
      void main(){ float edge = 1.0 - pow(abs(vUv.y*2.0-1.0), 2.0);
        float a = uOp * edge * mix(1.0, smoothstep(0.0, 0.6, vUv.x), uTaper);
        if (uDash > 0.0) a *= step(0.5, fract(vUv.x*uDash));
        gl_FragColor = vec4(uCol, a);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 5;
  m.frustumCulled = false;
  return m;
}

// steam plume (soft billboards) for Ember Ridge vents
export function plume(height = 260) {
  const g = new THREE.Group();
  const tex = softDisc();
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xf4f2ee, transparent: true, opacity: 0.55 - i * 0.045, depthWrite: false, fog: true }));
    const t = i / 8;
    m.position.set(t * 90, 40 + t * height, t * 20);
    const s = 50 + t * 160; m.scale.set(s, s * 0.8, 1);
    g.add(m);
  }
  return g;
}
let _disc = null;
export function softDisc() {
  if (_disc) return _disc;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  _disc = new THREE.CanvasTexture(c); _disc.colorSpace = THREE.SRGBColorSpace;
  return _disc;
}
