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
  // clerestory glazing: glazing bars, a transom and a warm falloff, drawn once and shared by every pane
  const gz = document.createElement('canvas'); gz.width = 128; gz.height = 64;
  const gx = gz.getContext('2d');
  const grd = gx.createLinearGradient(0, 0, 0, 64); grd.addColorStop(0, '#d9d9d9'); grd.addColorStop(1, '#ffffff');
  gx.fillStyle = grd; gx.fillRect(0, 0, 128, 64);
  gx.fillStyle = 'rgba(30,36,42,0.85)';
  for (let i = 0; i <= 128; i += 16) gx.fillRect(i - 1.5, 0, 3, 64);
  gx.fillRect(0, 26, 128, 3); gx.fillRect(0, 0, 128, 3); gx.fillRect(0, 61, 128, 3);
  const glazing = new THREE.CanvasTexture(gz); glazing.colorSpace = THREE.SRGBColorSpace; glazing.anisotropy = 8;
  MAT.lampTrain = new THREE.MeshBasicMaterial({ color: C('#ffcf62'), map: glazing });
  MAT.lampServe = new THREE.MeshBasicMaterial({ color: C('#c4ecff'), map: glazing });
  MAT.lampIdle = std({ color: C('#4a555e'), roughness: 0.25, metalness: 0.3, map: glazing });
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

// the wind consortium's installation vessel: a ship-shaped jack-up with lattice legs and a crane
function latticeLeg(h, w, mat) {
  const g = new THREE.Group();
  const r = w / 2;
  const corners = [0, 1, 2].map(k => [Math.cos(k * 2.094) * r, Math.sin(k * 2.094) * r]);
  for (const [x, z] of corners) { const c = cyl(0.55, 0.55, h, mat, 6); c.position.set(x, h / 2, z); g.add(c); }
  for (let y = 4; y < h; y += 6) for (let k = 0; k < 3; k++) {
    const [a, b] = [corners[k], corners[(k + 1) % 3]];
    const br = box(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.35, 0.35, mat);
    br.position.set((a[0] + b[0]) / 2, y + (k % 2) * 3, (a[1] + b[1]) / 2); br.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); g.add(br);
  }
  return g;
}
export function jackUp() {
  const g = new THREE.Group();
  const L = 110, B = 40, F = 7, D = 5;
  const hull = new THREE.Mesh(hullGeometry(L, B, F, D, { topCol: '#e9e7e0', bootCol: '#7a2f24', bowRise: 0.12, transom: 0.98, sharp: 3.2 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
  g.add(hull);
  const deck = box(78, 0.6, 34, MAT.concrete); deck.position.set(-12, F, 0); g.add(deck);
  const legM = MAT.oursDark.clone(); legM.color = C('#d7d2c4');
  for (const [x, z] of [[-42, -15], [-42, 15], [30, -15], [30, 15]]) { const l = latticeLeg(66, 6, legM); l.position.set(x, -4, z); g.add(l);
    const coll = box(9, 5, 9, MAT.white); coll.position.set(x, F + 2.5, z); g.add(coll); }
  const house = deckhouse(14, 13, 30, MAT.white); house.position.set(44, F, 0); g.add(house);
  const heli = cyl(9, 9, 0.7, MAT.dark, 20); heli.position.set(52, F + 14.2, 0); g.add(heli);
  // pedestal crane with a lattice boom
  const ped = cyl(3, 3.6, 10, MAT.white, 14); ped.position.set(-30, F + 5, 0); g.add(ped);
  const boomLen = 62, boom = new THREE.Group();
  for (const sz of [-1.6, 1.6]) for (const sy of [0, 2.6]) { const c = box(boomLen, 0.5, 0.5, MAT.white); c.position.set(boomLen / 2, sy, sz); boom.add(c); }
  for (let i = 0; i < 12; i++) { const d = box(0.3, 2.6, 3.2, MAT.white); d.position.set(3 + i * 5, 1.3, 0); d.rotation.z = (i % 2 ? 0.6 : -0.6); boom.add(d); }
  boom.position.set(-30, F + 10.5, 0); boom.rotation.z = 0.62; boom.rotation.y = 0.35; g.add(boom);
  // a turbine section and blades on deck: what it has come to install
  for (let i = 0; i < 3; i++) { const t = cyl(2.6, 2.6, 26, MAT.white, 12); t.rotation.z = Math.PI / 2; t.position.set(-12, F + 3, -10 + i * 7); g.add(t); }
  for (let i = 0; i < 2; i++) { const b = box(48, 0.6, 3, MAT.white); b.position.set(-6, F + 7 + i * 1.2, 11); g.add(b); }
  shadowAll(g);
  g.userData.length = L;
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

// ---------------------------------------------------------------- the open-order grip
// A survey flag planted on a lever: a white pole with a yellow swallowtail pennant. It marks
// the three things that can act on this month's question; scaled per frame to stay legible.
export function orderFlag() {
  const g = new THREE.Group();
  const pole = cyl(0.35, 0.45, 16, MAT.white, 6); pole.position.y = 8; g.add(pole);
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), MAT.ours); fin.position.y = 16.3; g.add(fin);
  const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(9, -0.6), new THREE.Vector2(6.4, -2.6), new THREE.Vector2(9, -4.6), new THREE.Vector2(0, -5.2)]);
  const pen = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: PALETTE.ours, side: THREE.DoubleSide, roughness: 0.5, emissive: PALETTE.ours, emissiveIntensity: 0.18 }));
  pen.position.set(0.3, 15.8, 0); g.add(pen);
  g.userData.pen = pen;
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}

// ---------------------------------------------------------------- structures
// a blade: tapered, cambered plank with a little twist (authored, not a box)
let _bladeGeo = null;
function bladeGeometry() {
  if (_bladeGeo) return _bladeGeo;
  const n = 12, len = 74, pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, y = 3 + t * len;
    const chord = (t < 0.18 ? 2.6 + t / 0.18 * 2.2 : 4.8 * (1 - (t - 0.18) / 0.82) + 0.7);
    const tw = 0.35 * (1 - t), th = 0.55 * (1 - t) + 0.12;
    const c = Math.cos(tw), s = Math.sin(tw);
    const pts = [[-chord * 0.35, 0], [0, th], [chord * 0.65, 0], [0, -th * 0.4]];
    for (const [a, b] of pts) pos.push(a * c - b * s, y, a * s + b * c);
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; idx.push(a, b, a + 4, b, b + 4, a + 4); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  _bladeGeo = g; return g;
}
export function windTurbine(material) {
  const g = new THREE.Group();
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 3.6, 108, 20), material); tower.position.y = 58; g.add(tower);
  const tp = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 10, 20), material); tp.position.y = 2; g.add(tp);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 3, 20), material); band.position.y = 8; g.add(band);
  const nac = roundedBox(15, 5.4, 5.8, 2.4, material); nac.position.set(-3.5, 110, 0); g.add(nac);
  const rotor = new THREE.Group(); rotor.position.set(5.5, 112.7, 0);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(2.8, 16, 10), material); hub.scale.set(1.6, 1, 1); rotor.add(hub);
  for (let i = 0; i < 3; i++) {
    const bl = new THREE.Mesh(bladeGeometry(), material);
    const holder = new THREE.Group(); holder.rotation.x = i * Math.PI * 2 / 3 + 0.3; holder.add(bl); rotor.add(holder);
  }
  g.add(rotor);
  g.userData.rotor = rotor; g.userData.band = band; g.userData.nac = nac; g.userData.tower = [tower, tp];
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

// The compute hall: a long hall under a true sawtooth roof. Each tooth's clerestory glazing
// faces the sea-side camera and is lit by what the racks under it are doing:
// training (warm), serving (cool) or idle (dark). One pane per owned GPU unit.
let _seamTex = null;
function seamTexture() {
  if (_seamTex) return _seamTex;
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#c9ccc9'; x.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 256; i += 8) { x.fillStyle = 'rgba(70,74,78,0.28)'; x.fillRect(i, 0, 1.4, 64); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(i + 1.4, 0, 1, 64); }
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(90,96,100,${0.03 + Math.random() * 0.05})`; x.fillRect(Math.random() * 256, Math.random() * 64, 8 + Math.random() * 40, 2 + Math.random() * 10); }
  _seamTex = new THREE.CanvasTexture(c); _seamTex.colorSpace = THREE.SRGBColorSpace; _seamTex.wrapS = _seamTex.wrapT = THREE.RepeatWrapping; _seamTex.anisotropy = 8;
  return _seamTex;
}
let _cladTex = null;
function cladTexture() {
  if (_cladTex) return _cladTex;
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#7d8a93'; x.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 256; i += 6) { x.fillStyle = 'rgba(40,48,56,0.35)'; x.fillRect(i, 0, 1.2, 64); x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(i + 2, 0, 1.4, 64); }
  _cladTex = new THREE.CanvasTexture(c); _cladTex.colorSpace = THREE.SRGBColorSpace; _cladTex.wrapS = _cladTex.wrapT = THREE.RepeatWrapping; _cladTex.anisotropy = 8;
  return _cladTex;
}
function quad(a, b, c, d, uvs) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...d], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs || [0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
  return g;
}
export function computeHall({ W = 300, D = 86, Hh = 13, rows = 4, bays = 12, rise = 6.5 } = {}) {
  const g = new THREE.Group();
  const roofTex = seamTexture().clone(); roofTex.needsUpdate = true; roofTex.repeat.set(W / 24, 1);
  const roofM = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.48, metalness: 0.35, side: THREE.DoubleSide });
  const cladTex = cladTexture().clone(); cladTex.needsUpdate = true; cladTex.repeat.set(W / 14, 1);
  const cladM = new THREE.MeshStandardMaterial({ map: cladTex, roughness: 0.62, metalness: 0.15 });
  const cladEnd = new THREE.MeshStandardMaterial({ map: cladTexture(), roughness: 0.62, metalness: 0.15, side: THREE.DoubleSide });
  const frameM = new THREE.MeshStandardMaterial({ color: C('#2b3238'), roughness: 0.5, metalness: 0.4 });
  // walls
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W, Hh), cladM); front.position.set(0, Hh / 2, D / 2); g.add(front);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, Hh), cladM); back.position.set(0, Hh / 2, -D / 2); back.rotation.y = Math.PI; g.add(back);
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(D, Hh), cladEnd); e.position.set(sx * W / 2, Hh / 2, 0); e.rotation.y = sx * Math.PI / 2; g.add(e); }
  const plinth = box(W + 3, 1.6, D + 3, MAT.concrete); plinth.position.y = 0.8; g.add(plinth);
  const capF = box(W + 1.4, 1.0, 1.4, frameM); capF.position.set(0, Hh + 0.2, D / 2); g.add(capF);
  // the sawtooth: rows across the depth, each a slope rising toward the sea with glazing on its face
  const dR = D / rows, panes = [];
  for (let r = 0; r < rows; r++) {
    const zN = -D / 2 + r * dR, zS = zN + dR;
    const slope = new THREE.Mesh(quad([-W / 2, Hh, zN], [W / 2, Hh, zN], [W / 2, Hh + rise, zS - 0.6], [-W / 2, Hh + rise, zS - 0.6]), roofM); g.add(slope);
    // gable ends of each tooth
    for (const sx of [-1, 1]) {
      const tg = new THREE.BufferGeometry();
      tg.setAttribute('position', new THREE.Float32BufferAttribute([sx * W / 2, Hh, zN, sx * W / 2, Hh + rise, zS - 0.6, sx * W / 2, Hh, zS - 0.6], 3));
      tg.computeVertexNormals();
      g.add(new THREE.Mesh(tg, cladEnd));
    }
    // ridge cap and valley gutter
    const ridge = box(W + 0.8, 0.8, 1.2, frameM); ridge.position.set(0, Hh + rise + 0.2, zS - 0.6); g.add(ridge);
    const gutter = box(W + 0.8, 0.7, 1.6, frameM); gutter.position.set(0, Hh + 0.1, zS - 0.2); g.add(gutter);
    // clerestory panes, one per bay, separated by mullions
    const bw = W / bays;
    for (let b = 0; b < bays; b++) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(bw - 1.6, rise - 1.6), MAT.lampIdle);
      p.position.set(-W / 2 + bw * (b + 0.5), Hh + rise / 2, zS - 0.55);
      g.add(p); panes.push({ p, r, b });
      const mul = box(1.0, rise, 0.9, frameM); mul.position.set(-W / 2 + bw * b, Hh + rise / 2, zS - 0.55); g.add(mul);
    }
  }
  // the nearest row lights first: order panes front row first, west to east
  panes.sort((a, b) => (b.r - a.r) || (a.b - b.b));
  // roller doors with yellow frames on the quay side
  for (let i = 0; i < 4; i++) {
    const fr = box(17, 10.5, 0.6, MAT.ours); fr.position.set(-105 + i * 70, 5.25, D / 2 + 0.3); g.add(fr);
    const dr = box(15, 9.4, 0.7, C2('#9aa3a8')); dr.position.set(-105 + i * 70, 4.7, D / 2 + 0.5); g.add(dr);
  }
  // cooling yard on the east end: fan units with dark grilles
  for (let i = 0; i < 4; i++) {
    const u = box(9, 3.6, 9, MAT.offwhite); u.position.set(W / 2 + 8, 1.8, -27 + i * 18); g.add(u);
    const fan = new THREE.Mesh(new THREE.CircleGeometry(3.2, 20), MAT.dark); fan.rotation.x = -Math.PI / 2; fan.position.set(W / 2 + 8, 3.62, -27 + i * 18); g.add(fan);
  }
  shadowAll(g);
  panes.forEach(o => { o.p.castShadow = false; });
  g.userData.panes = panes.map(o => o.p);
  g.userData.size = [W, D];
  return g;
}
const _c2 = {};
function C2(hex) { return _c2[hex] || (_c2[hex] = new THREE.MeshStandardMaterial({ color: C(hex), roughness: 0.6, metalness: 0.2 })); }

// the cluster lot beside the hall: a poured slab with rack footings; a wing rises on it when ordered
export function clusterLot() {
  const g = new THREE.Group();
  const slab = box(150, 1.2, 80, MAT.concrete); slab.position.y = 0.6; g.add(slab);
  const pads = [];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const p = box(11, 0.8, 9, MAT.quay); p.position.set(-60 + i * 17, 1.4, -24 + j * 16); g.add(p); pads.push(p); }
  // surveyor's stakes at the corners: ours
  const stakes = [];
  for (const [x, z] of [[-75, -40], [75, -40], [75, 40], [-75, 40]]) { const s = cyl(0.5, 0.5, 6, MAT.ours, 6); s.position.set(x, 3.6, z); g.add(s); stakes.push(s); }
  // the closed state: a boom of red and white posts and chain around the slab (same language as Ember)
  const closed = new THREE.Group();
  const pts = [[-80, -45], [80, -45], [80, 45], [-80, 45], [-80, -45]];
  for (let k = 0; k < pts.length - 1; k++) {
    const [a, b] = [pts[k], pts[k + 1]]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.round(len / 16);
    for (let i = 0; i < n; i++) { const t = i / n; const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      const post = cyl(0.7, 0.8, 5, i % 2 ? MAT.white : MAT.red, 8); post.position.set(x, 3.2, z); closed.add(post); }
    const chain = box(Math.abs(b[0] - a[0]) || 1.2, 0.7, Math.abs(b[1] - a[1]) || 1.2, MAT.red); chain.position.set((a[0] + b[0]) / 2, 4.6, (a[1] + b[1]) / 2); closed.add(chain);
  }
  closed.visible = false; g.add(closed);
  // the wing: steel frame, rising with installation; its roof repeats the hall's sawtooth
  const wing = new THREE.Group();
  const steel = MAT.steel;
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 3; j++) { const c = box(1.2, 13, 1.2, steel); c.position.set(-66 + i * 22, 7.5, -36 + j * 24); wing.add(c); }
  for (let j = 0; j <= 3; j++) { const b = box(134, 1.2, 1.2, steel); b.position.set(0, 14, -36 + j * 24); wing.add(b); }
  const roof = computeHall({ W: 140, D: 74, Hh: 0.01, rows: 3, bays: 6, rise: 7 });
  roof.position.y = 13.5; wing.add(roof); wing.userData.roof = roof;
  wing.visible = false; g.add(wing);
  shadowAll(g);
  g.userData = { slab, pads, stakes, closed, wing, roof };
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
  const M = MAT.ours, Md = MAT.oursDark;
  const legH = 42, span = 76, gauge = 30;
  // each side: an A-frame of two tapered legs with a sill beam and diagonal bracing
  for (const sx of [-1, 1]) {
    const x = sx * span / 2;
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, legH, 6), M);
      leg.position.set(x, legH / 2, sz * gauge / 2 * 0.86); leg.rotation.x = sz * 0.07; g.add(leg);
    }
    const sill = box(4, 2.2, gauge + 6, Md); sill.position.set(x, 1.1, 0); g.add(sill);
    for (const [y0, y1, s] of [[4, 20, 1], [20, 36, -1]]) {
      const len = Math.hypot(y1 - y0, gauge * 0.8); const br = box(0.6, len, 0.6, M);
      br.position.set(x, (y0 + y1) / 2, 0); br.rotation.x = s * Math.atan2(gauge * 0.8, y1 - y0); g.add(br);
    }
    const tie = box(1.2, 1.2, gauge, M); tie.position.set(x, 20, 0); g.add(tie);
    for (const sz of [-1, 1]) { const wheel = box(5, 1.6, 2.4, MAT.dark); wheel.position.set(x, 0.4, sz * (gauge / 2 + 1)); g.add(wheel); }
  }
  // twin box girders with a walkway and a trolley
  for (const sz of [-1, 1]) {
    const gird = box(span + 10, 4.2, 2.2, M); gird.position.set(0, legH + 1.6, sz * 7); g.add(gird);
    for (let i = 0; i < 10; i++) { const st = box(0.4, 3.4, 0.3, Md); st.position.set(-span / 2 + i * span / 9, legH + 1.6, sz * 8.2); g.add(st); }
  }
  const walk = box(span + 6, 0.4, 12, Md); walk.position.set(0, legH - 0.6, 0); g.add(walk);
  const trolley = roundedBox(9, 4, 16, 1.0, MAT.white); trolley.position.set(10, legH + 3.7, 0); g.add(trolley);
  const cab = roundedBox(4.5, 3.6, 4.5, 0.8, MAT.white); cab.position.set(-span / 2 + 6, legH - 4.6, 9); g.add(cab);
  const cabWin = box(4.6, 1.4, 4.6, MAT.glass); cabWin.position.set(-span / 2 + 6, legH - 2.2, 9); g.add(cabWin);
  const hook = cyl(0.15, 0.15, 18, MAT.dark, 4); hook.position.set(10, legH - 7, 0); g.add(hook);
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
