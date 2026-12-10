// FATHOM · The Model Room — the pieces on and around the table, all built in code.
// Ours are cobalt enamel. Rivals keep their own enamel. Clients' models are unglazed white.
// Proposals laid on the table by colleagues are frosted glass until committed.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, enamel, BASE_Y, RAIL_Z } from './hall.js';
import { TABLE_W, TABLE_D } from './terrain.js';

export const COL = {
  cobalt: 0x1d45c4, cobaltLight: 0x3d6bff,
  abyssal: 0x141518, tide: 0x0e7f52, meridian: 0xc08a16,
  client: 0xf1efea, whiteDeck: 0xf3f1ec, glass: 0xdfe6f2, boot: 0x1b1c1f,
};
export const M = {
  cobalt: enamel(COL.cobalt), abyssal: enamel(COL.abyssal, { roughness: 0.25 }), tide: enamel(COL.tide), meridian: enamel(COL.meridian),
  deck: std(COL.whiteDeck, 0.45), client: std(COL.client, 0.78), boot: std(COL.boot, 0.5), alu: std(0xb7babe, 0.3, 0.85),
  window: std(0x1a1d22, 0.15, 0.2), darkAlu: std(0x55585e, 0.35, 0.8),
  rod: new THREE.MeshPhysicalMaterial({ color: 0xeef2f6, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.38, depthWrite: false }),
  glassCobalt: new THREE.MeshPhysicalMaterial({ color: 0x7f9dff, roughness: 0.55, metalness: 0, transparent: true, opacity: 0.55, depthWrite: true, clearcoat: 0.5 }),
  ghostBlack: new THREE.MeshPhysicalMaterial({ color: 0x2a2b30, roughness: 0.6, transparent: true, opacity: 0.5, depthWrite: false }),
  ghostCobalt: new THREE.MeshPhysicalMaterial({ color: 0x6f8fff, roughness: 0.35, metalness: 0, transparent: true, opacity: 0.5, depthWrite: false, clearcoat: 0.6 }),
  ghostGreen: new THREE.MeshPhysicalMaterial({ color: 0x3fc48a, roughness: 0.35, metalness: 0, transparent: true, opacity: 0.6, depthWrite: false, clearcoat: 0.6 }),
  ghostRust: new THREE.MeshPhysicalMaterial({ color: 0xd2683c, roughness: 0.35, metalness: 0, transparent: true, opacity: 0.55, depthWrite: false, clearcoat: 0.6 }),
  ghostClient: new THREE.MeshPhysicalMaterial({ color: 0xe8e6e1, roughness: 0.6, transparent: true, opacity: 0.32, depthWrite: false }),
  leaving: new THREE.MeshStandardMaterial({ color: 0xa9a59e, roughness: 0.85 }),
  glassWhite: new THREE.MeshPhysicalMaterial({ color: 0xf6f8ff, roughness: 0.3, metalness: 0, transparent: true, opacity: 0.72, depthWrite: true, clearcoat: 0.8 }),
  ghostAmber: new THREE.MeshPhysicalMaterial({ color: 0xe2a23a, roughness: 0.35, metalness: 0, transparent: true, opacity: 0.6, depthWrite: false, clearcoat: 0.6 }),
  rust: enamel(0xb4441c), amber: enamel(0xc98a1c),
};

// ---------- hull ----------
function hullGeometry(L, B, Hh, bowSharp = 0.42) {
  const s = new THREE.Shape();
  const sx = -L / 2, bx = L / 2;
  s.moveTo(sx + 0.006, -B / 2);
  s.lineTo(bx - L * bowSharp, -B / 2);
  s.bezierCurveTo(bx - L * bowSharp * 0.35, -B / 2, bx - L * 0.02, -B * 0.16, bx, 0);
  s.bezierCurveTo(bx - L * 0.02, B * 0.16, bx - L * bowSharp * 0.35, B / 2, bx - L * bowSharp, B / 2);
  s.lineTo(sx + 0.006, B / 2);
  s.quadraticCurveTo(sx, B / 2, sx, B / 2 - 0.006);
  s.lineTo(sx, -B / 2 + 0.006);
  s.quadraticCurveTo(sx, -B / 2, sx + 0.006, -B / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: Hh, bevelEnabled: true, bevelThickness: 0.0025, bevelSize: 0.0022, bevelSegments: 3, curveSegments: 18 });
  g.rotateX(-Math.PI / 2); // extrude up
  // V the bottom and give the sheer a lift toward the bow
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const t = Math.max(0, Math.min(1, y / Hh));
    const k = 0.5 + 0.5 * Math.pow(t, 0.6);
    const bowLift = Math.max(0, (x - L * 0.15) / (L * 0.35)) * 0.006 * t;
    p.setXYZ(i, x, y + bowLift, z * k);
  }
  g.computeVertexNormals();
  return g;
}

function rb(w, h, d, r = 0.002) { return new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)); }
function cyl(r, h, rt = r, seg = 20) { return new THREE.CylinderGeometry(rt, r, h, seg); }

// survey vessel: hull, deckhouse, bridge glass, mast, funnel, A-frame aft
export function makeVessel({ L = 0.13, hullMat = M.cobalt, deckMat = M.deck, aframe = true, kind = 'survey' } = {}) {
  const g = new THREE.Group();
  const B = L * 0.24, Hh = L * 0.13;
  const hull = new THREE.Mesh(hullGeometry(L, B, Hh), hullMat); hull.position.y = -Hh * 0.55; hull.castShadow = true; hull.receiveShadow = true; g.add(hull);
  const boot = new THREE.Mesh(hullGeometry(L * 1.005, B * 1.01, Hh * 0.16), M.boot); boot.position.y = -Hh * 0.62; g.add(boot);
  const deckY = -Hh * 0.55 + Hh + 0.0025;
  const deck = new THREE.Mesh(rb(L * 0.9, 0.002, B * 0.86, 0.001), std(0xd9d6cf, 0.7)); deck.position.set(-L * 0.03, deckY, 0); g.add(deck);
  // deckhouse forward of midships
  const dh = new THREE.Mesh(rb(L * 0.34, Hh * 0.9, B * 0.8, 0.003), deckMat); dh.position.set(L * 0.1, deckY + Hh * 0.45, 0); dh.castShadow = true; dh.receiveShadow = true; g.add(dh);
  const br = new THREE.Mesh(rb(L * 0.22, Hh * 0.7, B * 0.72, 0.003), deckMat); br.position.set(L * 0.13, deckY + Hh * 1.2, 0); br.castShadow = true; g.add(br);
  const glass = new THREE.Mesh(rb(L * 0.012, Hh * 0.28, B * 0.66, 0.001), M.window); glass.position.set(L * 0.24, deckY + Hh * 1.28, 0); g.add(glass);
  const glassS = new THREE.Mesh(rb(L * 0.2, Hh * 0.26, B * 0.735, 0.001), M.window); glassS.position.set(L * 0.13, deckY + Hh * 1.28, 0); g.add(glassS);
  const roof = new THREE.Mesh(rb(L * 0.25, Hh * 0.08, B * 0.78, 0.002), deckMat); roof.position.set(L * 0.13, deckY + Hh * 1.58, 0); g.add(roof);
  const mast = new THREE.Mesh(cyl(0.0012, Hh * 1.4, 0.0009, 8), M.alu); mast.position.set(L * 0.1, deckY + Hh * 2.3, 0); mast.castShadow = true; g.add(mast);
  const yard = new THREE.Mesh(rb(0.0016, 0.0016, B * 0.7, 0.0005), M.alu); yard.position.set(L * 0.1, deckY + Hh * 2.55, 0); g.add(yard);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(B * 0.09, 14, 10), deckMat); dome.position.set(L * 0.04, deckY + Hh * 1.72, B * 0.18); g.add(dome);
  const funnel = new THREE.Mesh(rb(L * 0.07, Hh * 0.75, B * 0.3, 0.003), deckMat); funnel.position.set(-L * 0.06, deckY + Hh * 0.85, 0); funnel.castShadow = true; g.add(funnel);
  const band = new THREE.Mesh(rb(L * 0.072, Hh * 0.14, B * 0.305, 0.001), hullMat); band.position.set(-L * 0.06, deckY + Hh * 1.1, 0); g.add(band);
  if (aframe) {
    // working deck and the stern A-frame
    const ax = -L * 0.44;
    const legGeo = cyl(0.0017, Hh * 1.9, 0.0014, 10);
    for (const sgn of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, deckMat); leg.position.set(ax + 0.004, deckY + Hh * 0.85, sgn * B * 0.36); leg.rotation.z = 0.32; leg.rotation.x = -sgn * 0.08; leg.castShadow = true; g.add(leg);
    }
    const cross = new THREE.Mesh(rb(0.004, 0.004, B * 0.78, 0.0012), deckMat); cross.position.set(ax - 0.006 + 0.004, deckY + Hh * 1.75, 0); cross.castShadow = true; g.add(cross);
    const block = new THREE.Mesh(rb(0.004, 0.005, 0.005, 0.001), hullMat); block.position.set(ax - 0.003, deckY + Hh * 1.6, 0); g.add(block);
    const winch = new THREE.Mesh(cyl(0.0035, B * 0.4, 0.0035, 14), M.darkAlu); winch.rotation.x = Math.PI / 2; winch.position.set(-L * 0.25, deckY + 0.004, 0); g.add(winch);
    const crane = new THREE.Mesh(cyl(0.0012, Hh * 1.3, 0.0012, 6), deckMat); crane.position.set(-L * 0.18, deckY + Hh * 0.7, -B * 0.32); crane.rotation.z = -0.9; g.add(crane);
  }
  g.userData.deckY = deckY; g.userData.L = L; g.userData.B = B;
  return g;
}

export function makeAUV(len = 0.045, mat = M.cobalt) {
  const g = new THREE.Group();
  const r = len * 0.11;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(r, len - 2 * r, 8, 18), mat); body.rotation.z = Math.PI / 2; body.castShadow = true; g.add(body);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(r * 1.002, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.deck); nose.rotation.z = -Math.PI / 2; nose.position.x = len / 2 - r; g.add(nose);
  for (let a = 0; a < 4; a++) {
    const fin = new THREE.Mesh(rb(len * 0.14, 0.0008, r * 2.4, 0.0003), M.deck); fin.position.x = -len / 2 + len * 0.1; fin.rotation.x = a * Math.PI / 2; g.add(fin);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.05, r * 0.18, 8, 20), M.darkAlu); ring.rotation.y = Math.PI / 2; ring.position.x = -len / 2 + 0.002; g.add(ring);
  return g;
}

export function makeGlider(len = 0.03) {
  const g = new THREE.Group();
  const r = len * 0.08;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(r, len - 2 * r, 6, 12), M.cobalt); body.rotation.z = Math.PI / 2; body.castShadow = true; g.add(body);
  const wing = new THREE.Mesh(rb(len * 0.22, 0.0007, len * 0.95, 0.0003), M.deck); wing.position.x = -len * 0.05; wing.rotation.y = 0.0; wing.castShadow = true; g.add(wing);
  const tail = new THREE.Mesh(rb(len * 0.12, len * 0.18, 0.0007, 0.0003), M.deck); tail.position.set(-len * 0.45, len * 0.08, 0); g.add(tail);
  const ant = new THREE.Mesh(cyl(0.0005, len * 0.5, 0.0005, 5), M.darkAlu); ant.position.set(-len * 0.55, len * 0.18, 0); ant.rotation.z = 0.9; g.add(ant);
  return g;
}

// the pin a piece stands on: from sea level down to the relief
const rodGeo = cyl(0.0022, 1, 0.0022, 10); rodGeo.translate(0, -0.5, 0);
const footGeo = cyl(0.009, 0.003, 0.009, 24);
export function pinTo(group, seaY, groundY, mat = M.rod) {
  const h = Math.max(0.004, seaY - groundY);
  let rod = group.userData.rod;
  if (!rod) {
    rod = new THREE.Mesh(rodGeo, mat); group.add(rod); group.userData.rod = rod;
    const foot = new THREE.Mesh(footGeo, std(0xd8dde3, 0.3, 0.2, { transparent: true, opacity: 0.6 })); group.add(foot); group.userData.foot = foot;
  }
  rod.scale.set(1, h, 1); rod.position.y = 0;
  group.userData.foot.position.y = -h + 0.0015;
}

// ---------- clients' scale models (unglazed white) ----------
export function makeTurbine(h = 0.075, bold = 1, band = null) {
  const g = new THREE.Group();
  const tower = new THREE.Mesh(cyl(h * 0.035 * bold, h, h * 0.02 * bold, 16), M.client); tower.position.y = h / 2; tower.castShadow = true; g.add(tower);
  const nac = new THREE.Mesh(rb(h * 0.13, h * 0.055 * Math.sqrt(bold), h * 0.055 * Math.sqrt(bold), 0.0015), M.client); nac.position.set(-h * 0.03, h + h * 0.01, 0); nac.castShadow = true; g.add(nac);
  const hub = new THREE.Group(); hub.position.set(h * 0.05, h + h * 0.01, 0); g.add(hub);
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.Mesh(rb(0.0016 * bold, h * 0.46, h * 0.04 * Math.sqrt(bold), 0.0006), M.client); blade.geometry.translate(0, h * 0.23, 0);
    blade.rotation.x = b * Math.PI * 2 / 3 + 0.3; blade.castShadow = true; hub.add(blade);
  }
  const mono = new THREE.Mesh(cyl(h * 0.045 * bold, h * 0.25, h * 0.045 * bold, 14), M.client); mono.position.y = -h * 0.12; g.add(mono);
  // the transition piece, in the colour of whoever sited it
  const tp = new THREE.Mesh(cyl(h * 0.05 * bold, h * 0.08, h * 0.05 * bold, 16), band || M.client); tp.position.y = h * 0.04; tp.castShadow = true; g.add(tp);
  g.userData = { tp };
  return g;
}
export const TURBINE_SITES = [[-0.11, -0.02], [-0.065, 0.025], [-0.02, -0.025], [0.025, 0.02], [0.07, -0.03], [0.115, 0.015]]; // Vesper local (u, v)
export function makeWindFarmModel() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(rb(0.2, 0.012, 0.11, 0.003), M.client); base.position.y = 0.006; base.castShadow = true; base.receiveShadow = true; g.add(base);
  const turbines = [];
  TURBINE_SITES.forEach(([u, v], i) => { const t = makeTurbine(0.075); t.position.set(u * 0.75, 0.012 + 0.018, v * 1.2); t.rotation.y = -0.5; g.add(t); turbines.push(t); });
  g.userData.turbines = turbines;
  return g;
}
export function makeCableModel() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(rb(0.13, 0.012, 0.09, 0.003), M.client); base.position.y = 0.006; base.castShadow = true; g.add(base);
  const drum = new THREE.Group(); drum.position.set(-0.015, 0.05, 0); g.add(drum);
  const core = new THREE.Mesh(cyl(0.026, 0.05, 0.026, 32), M.client); core.rotation.x = Math.PI / 2; drum.add(core);
  for (const s of [-1, 1]) { const fl = new THREE.Mesh(cyl(0.038, 0.004, 0.038, 40), M.client); fl.rotation.x = Math.PI / 2; fl.position.z = s * 0.027; fl.castShadow = true; drum.add(fl); }
  for (let k = 0; k < 7; k++) { const turn = new THREE.Mesh(new THREE.TorusGeometry(0.0285, 0.0026, 8, 40), M.client); turn.position.z = -0.021 + k * 0.007; drum.add(turn); }
  const stand = new THREE.Mesh(rb(0.008, 0.05, 0.07, 0.002), M.client); stand.position.set(-0.015, 0.025, 0); g.add(stand);
  // the cable paying out across the base
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.015, 0.023, 0.0), new THREE.Vector3(0.02, 0.016, 0.01), new THREE.Vector3(0.05, 0.014, -0.015), new THREE.Vector3(0.06, 0.013, -0.03)]);
  const cab = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.0024, 8), M.client); cab.castShadow = true; g.add(cab);
  return g;
}
export function makeShipModel() {
  // a container ship for the shipping alliance (white, larger than our tokens)
  const g = new THREE.Group();
  const L = 0.15, B = L * 0.16, Hh = L * 0.09;
  const hull = new THREE.Mesh(hullGeometry(L, B, Hh, 0.3), M.client); hull.position.y = -Hh * 0.5; hull.castShadow = true; g.add(hull);
  const deckY = -Hh * 0.5 + Hh + 0.002;
  for (let i = 0; i < 6; i++) { const stack = new THREE.Mesh(rb(L * 0.09, Hh * (0.6 + (i % 3) * 0.12), B * 0.86, 0.0012), M.client); stack.position.set(L * 0.28 - i * L * 0.105, deckY + Hh * 0.32, 0); stack.castShadow = true; g.add(stack); }
  const house = new THREE.Mesh(rb(L * 0.08, Hh * 1.5, B * 0.9, 0.002), M.client); house.position.set(-L * 0.39, deckY + Hh * 0.75, 0); house.castShadow = true; g.add(house);
  return g;
}
export function makePilotBoat() {
  const g = makeVessel({ L: 0.07, hullMat: M.client, deckMat: M.client, aframe: false });
  return g;
}

// ---------- the season rail ----------
export function makeRail(season = 36) {
  const g = new THREE.Group();
  const len = TABLE_W;
  const bar = new THREE.Mesh(rb(len + 0.06, 0.016, 0.05, 0.004), M.alu); bar.position.set(0, BASE_Y + 0.008, RAIL_Z); bar.receiveShadow = true; bar.castShadow = true; g.add(bar);
  const groove = new THREE.Mesh(new THREE.BoxGeometry(len, 0.002, 0.012), std(0x55585e, 0.4, 0.8)); groove.position.set(0, BASE_Y + 0.0162, RAIL_Z); g.add(groove);
  const tickGeo = new THREE.BoxGeometry(0.0022, 0.0006, 0.012);
  const ticks = [];
  for (let t = 1; t <= season; t++) {
    const x = railX(t);
    const tk = new THREE.Mesh(tickGeo, std(0x34363b, 0.5, 0.4)); tk.position.set(x, BASE_Y + 0.0163, RAIL_Z - 0.019); tk.scale.z = t % 6 === 0 ? 1.6 : 1; g.add(tk); ticks.push(tk);
  }
  return g;
}
export const railX = (turn, season = 36) => -TABLE_W / 2 + (turn - 0.5) * (TABLE_W / season);

// cash is carried on the carriage as a stack of enamel discs, a quarter of a million each
export const DISC_M = 0.25;
const coinGeo = cyl(0.024, 0.0042, 0.024, 40);
export function makeCoinStack(mat = M.cobalt, max = 60) {
  const g = new THREE.Group(); g.userData.coins = [];
  for (let i = 0; i < max; i++) { const c = new THREE.Mesh(coinGeo, mat); c.position.y = 0.0021 + i * 0.0048; c.castShadow = true; c.visible = false; g.add(c); g.userData.coins.push(c); }
  return g;
}
export function setCoins(stack, value, mat = null) {
  const n = Math.max(0, Math.round(value / DISC_M));
  stack.userData.coins.forEach((c, i) => { c.visible = i < n; if (mat) c.material = mat; });
  stack.userData.n = n; return n;
}
export function makeCarriage(mat = M.cobalt, pointerMat = M.deck) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(rb(0.068, 0.026, 0.074, 0.005), mat); body.position.y = 0.013; body.castShadow = true; g.add(body);
  const pointer = new THREE.Mesh(rb(0.004, 0.006, 0.078, 0.001), pointerMat); pointer.position.set(0, 0.027, 0); g.add(pointer);
  // hold-to-pass: a white enamel sleeve fills round the carriage as you hold
  const fill = new THREE.Mesh(rb(0.072, 0.03, 0.078, 0.005), std(0xffffff, 0.35)); fill.position.y = 0.013; fill.scale.x = 0.001; fill.visible = false; g.add(fill);
  const stack = makeCoinStack(mat); stack.position.set(0, 0.028, -0.006); g.add(stack);
  g.userData = { body, stack, fill };
  return g;
}
export function makeRunwayRod(mat = M.cobalt) {
  const g = new THREE.Group();
  const rod = new THREE.Mesh(cyl(0.0042, 1, 0.0042, 14), mat); rod.rotation.z = Math.PI / 2; rod.castShadow = true; g.add(rod);
  const cap = new THREE.Mesh(rb(0.012, 0.018, 0.022, 0.003), mat); cap.castShadow = true; g.add(cap);
  g.userData = { rod, cap };
  return g;
}
export function setRunway(rr, x0, x1) {
  const L = Math.max(0.001, x1 - x0);
  rr.userData.rod.scale.y = L; rr.userData.rod.position.x = x0 + L / 2;
  rr.userData.cap.position.x = x1;
}
// a map pin stuck in the rail at the month a consequence lands: glass while it is only an 'if', enamel once committed
export function makeRailPin(mat) {
  const g = new THREE.Group();
  const needle = new THREE.Mesh(cyl(0.0018, 0.085, 0.0018, 8), M.alu); needle.position.y = 0.0425; g.add(needle);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.016, 28, 18), mat); head.position.y = 0.09; head.castShadow = true; g.add(head);
  g.userData = { head };
  return g;
}
// a seal set on the client's site: whose the Banks will be
export function makeSeal(mat) {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(cyl(0.05, 0.008, 0.05, 48), mat); disc.position.y = 0.004; disc.castShadow = true; g.add(disc);
  const boss = new THREE.Mesh(cyl(0.022, 0.012, 0.026, 40), mat); boss.position.y = 0.012; g.add(boss);
  return g;
}

// commission gauge: a precision staff. Scale 70 to 90 percent.
export const GAUGE = { h: 0.36, lo: 0.7, hi: 0.9 };
const GY = (v, lo, hi) => 0.03 + (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * GAUGE.h;
export const gaugeY = (v, lo = GAUGE.lo, hi = GAUGE.hi) => 0.03 + (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * GAUGE.h;
export function makeGauge(lo = GAUGE.lo, hi = GAUGE.hi) {
  const g = new THREE.Group();
  const foot = new THREE.Mesh(rb(0.05, 0.012, 0.04, 0.003), M.darkAlu); foot.position.y = 0.006; foot.castShadow = true; g.add(foot);
  const staff = new THREE.Mesh(rb(0.008, GAUGE.h + 0.04, 0.008, 0.002), M.alu); staff.position.y = 0.012 + (GAUGE.h + 0.04) / 2; staff.castShadow = true; g.add(staff);
  const step = (hi - lo) <= 0.25 ? 2 : 10; for (let p = Math.round(lo * 100); p <= Math.round(hi * 100); p += step) { const major = p % (step * 5) === 0; const t = new THREE.Mesh(new THREE.BoxGeometry(major ? 0.016 : 0.01, 0.0014, 0.0014), std(0x2a2c31, 0.5)); t.position.set(-0.006, gaugeY(p / 100, lo, hi), 0.0043); g.add(t); }
  const bar = new THREE.Mesh(rb(0.05, 0.005, 0.05, 0.0015), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 1 })); bar.castShadow = true; g.add(bar);
  const barEdge = new THREE.Mesh(rb(0.052, 0.0015, 0.052, 0.0005), std(0x2a2c31, 0.5)); barEdge.position.y = -0.003; bar.add(barEdge);
  const ours = new THREE.Mesh(rb(0.034, 0.016, 0.034, 0.004), M.cobalt); ours.castShadow = true; g.add(ours);
  const theirs = new THREE.Mesh(rb(0.034, 0.016, 0.034, 0.004), M.abyssal); theirs.castShadow = true; g.add(theirs);
  const band = new THREE.Mesh(rb(0.024, 1, 0.024, 0.002), new THREE.MeshPhysicalMaterial({ color: 0x5c80ff, transparent: true, opacity: 0.5, roughness: 0.4 })); g.add(band);
  const tband = new THREE.Mesh(rb(0.022, 1, 0.022, 0.002), new THREE.MeshPhysicalMaterial({ color: 0x303136, transparent: true, opacity: 0.45, roughness: 0.4 })); g.add(tband);
  const short = new THREE.Mesh(rb(0.012, 1, 0.012, 0.002), M.ghostRust); short.visible = false; g.add(short);
  g.userData = { bar, ours, theirs, band, tband, staff, short, lo, hi };
  return g;
}
export function setGauge(gg, { bar, ours, lo, hi, theirs, tlo, thi, ghost = false }) {
  const u = gg.userData; const gaugeY = (v) => GY(v, u.lo, u.hi);
  const short = ours != null && bar != null && ours < bar - 0.02 && u.hi - u.lo > 0.5;
  u.short.visible = short; if (short) { u.short.scale.y = GY(bar, u.lo, u.hi) - GY(ours, u.lo, u.hi); u.short.position.set(0, (GY(bar, u.lo, u.hi) + GY(ours, u.lo, u.hi)) / 2, 0.012); }
  u.ours.material = short ? M.rust : M.cobalt;
  u.bar.position.y = gaugeY(bar);
  u.ours.visible = ours != null; if (ours != null) u.ours.position.set(0.0, gaugeY(ours), 0);
  u.theirs.visible = theirs != null; if (theirs != null) u.theirs.position.set(0.0, gaugeY(theirs), 0);
  u.ours.position.x = -0.0; u.theirs.position.x = 0.0;
  // side by side when close
  if (ours != null && theirs != null && Math.abs(gaugeY(ours) - gaugeY(theirs)) < 0.017) { u.ours.position.x = -0.019; u.theirs.position.x = 0.019; }
  const showB = lo != null && hi != null && hi - lo > 0.004;
  u.band.visible = showB; if (showB) { u.band.scale.y = gaugeY(hi) - gaugeY(lo); u.band.position.set(u.ours.position.x, (gaugeY(hi) + gaugeY(lo)) / 2, 0); }
  const showT = tlo != null && thi != null && thi - tlo > 0.004;
  u.tband.visible = showT; if (showT) { u.tband.scale.y = gaugeY(thi) - gaugeY(tlo); u.tband.position.set(u.theirs.position.x, (gaugeY(thi) + gaugeY(tlo)) / 2, 0); }
}

// ---------- market share: stacks of machined enamel discs, 2 points a disc ----------
const discGeo = cyl(0.03, 0.0055, 0.03, 40);
export function makeShareStack(mat) {
  const g = new THREE.Group(); g.userData.mat = mat; g.userData.discs = [];
  const base = new THREE.Mesh(cyl(0.036, 0.004, 0.036, 40), M.darkAlu); base.position.y = 0.002; base.receiveShadow = true; g.add(base);
  return g;
}
export const GHOST = new THREE.MeshPhysicalMaterial({ color: 0xbfcdf5, roughness: 0.4, transparent: true, opacity: 0.45, depthWrite: false });
export function setShare(stack, share, projected = null) {
  const n = Math.round(share * 50); // 2% per disc
  const np = projected == null ? n : Math.round(projected * 50);
  const u = stack.userData;
  while (u.discs.length < 40) { const d = new THREE.Mesh(discGeo, u.mat); d.castShadow = true; d.receiveShadow = true; stack.add(d); u.discs.push(d); }
  u.discs.forEach((d, i) => {
    d.visible = i < Math.max(n, np); d.position.y = 0.004 + 0.0029 + i * 0.006;
    d.material = i >= n ? (u.ghost || (u.ghost = (() => { const m = GHOST.clone(); m.color.copy(u.mat.color).lerp(new THREE.Color(0xffffff), 0.45); return m; })())) : (i >= np ? (u.fade || (u.fade = (() => { const m = u.mat.clone(); m.transparent = true; m.opacity = 0.28; m.depthWrite = false; return m; })())) : u.mat);
  });
  return n;
}

// ---------- Ember Ridge: a frosted plate bolted over the locked frontier ----------
export function makeLid(w, d) {
  // a clear-frosted acrylic cover in a slim aluminium frame, bolted down on posts over the resin:
  // you can see the ridge's rough shape through it, not touch it
  const g = new THREE.Group();
  const plate = new THREE.Mesh(rb(w, 0.006, d, 0.003), new THREE.MeshPhysicalMaterial({ color: 0xf3f5f6, roughness: 0.66, metalness: 0, transparent: true, opacity: 0.52, clearcoat: 1, clearcoatRoughness: 0.15, depthWrite: false }));
  plate.receiveShadow = false; g.add(plate);   // a frosted plate takes no shadow map: no smudges on the lid
  const fm = std(0xc7cacd, 0.28, 0.85);
  for (const [fw, fd, x, z] of [[w + 0.008, 0.008, 0, d / 2], [w + 0.008, 0.008, 0, -d / 2], [0.008, d, w / 2, 0], [0.008, d, -w / 2, 0]]) {
    const f = new THREE.Mesh(rb(fw, 0.009, fd, 0.003), fm); f.position.set(x, 0.002, z); f.castShadow = true; g.add(f);
  }
  g.userData.posts = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const post = new THREE.Mesh(cyl(0.0025, 1, 0.0025, 12), M.alu); post.geometry.translate(0, -0.5, 0); post.position.set(sx * (w / 2 - 0.004), -0.004, sz * (d / 2 - 0.004)); g.add(post); g.userData.posts.push(post);
    const bolt = new THREE.Mesh(cyl(0.007, 0.005, 0.007, 6), M.darkAlu); bolt.position.set(sx * (w / 2), 0.009, sz * (d / 2)); g.add(bolt);
  }
  return g;
}

// ---------- Tidewright's offer: a tray of sample cores in their green ----------
export function makeCoreTray(n = 12) {
  const g = new THREE.Group();
  const tray = new THREE.Mesh(rb(0.16, 0.014, 0.07, 0.004), M.tide); tray.position.y = 0.007; tray.castShadow = true; tray.receiveShadow = true; g.add(tray);
  const cores = [];
  for (let i = 0; i < n; i++) {
    const c = makeCore(); c.position.set(-0.065 + (i % 6) * 0.026, 0.014, -0.015 + Math.floor(i / 6) * 0.03); c.rotation.z = 0; g.add(c); cores.push(c);
  }
  g.userData.cores = cores;
  return g;
}
const coreGeo = cyl(0.0042, 0.032, 0.0042, 16); coreGeo.translate(0, 0.016, 0);
const coreCapGeo = cyl(0.0052, 0.004, 0.0052, 16); coreCapGeo.translate(0, 0.034, 0);
export function makeCore() {
  const g = new THREE.Group();
  const c = new THREE.Mesh(coreGeo, std(0xbfb59f, 0.85)); c.castShadow = true; g.add(c);
  const cap = new THREE.Mesh(coreCapGeo, M.tide); cap.castShadow = true; g.add(cap);
  return g;
}

// ---------- a desk plaque: a company's name block (ours on the margin, rivals' on their bench) ----------
// A wedge of vitreous enamel on an aluminium foot, its face tilted toward whoever stands at the table.
export function makePlaque(mat, w = 0.24) {
  const g = new THREE.Group();
  const sh = new THREE.Shape(); const d = 0.06, h = 0.034;
  sh.moveTo(0, 0); sh.lineTo(d, 0); sh.lineTo(d * 0.18, h); sh.lineTo(0, h); sh.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 3 });
  geo.translate(0, 0, -w / 2); geo.rotateY(-Math.PI / 2); geo.translate(0, 0.006, -d / 2);
  const body = new THREE.Mesh(geo, mat); body.castShadow = true; body.receiveShadow = true; g.add(body);
  const foot = new THREE.Mesh(rb(w + 0.02, 0.006, d + 0.016, 0.002), M.alu); foot.position.y = 0.003; foot.receiveShadow = true; g.add(foot);
  g.userData = { body, w, d, h };
  return g;
}
export function makeNameplate() {
  const g = makePlaque(M.cobalt, 0.24);
  // five tier pins along the foot: raised white enamel up to the company's tier
  const pins = [];
  for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(cyl(0.0045, 0.008, 0.0045, 16), M.deck); p.position.set(-0.08 + i * 0.04, 0.012, 0.045); g.add(p); pins.push(p); }
  g.userData.pins = pins;
  return g;
}
export function setTier(np, tier) { np.userData.pins.forEach((p, i) => { p.material = i < tier ? M.deck : M.darkAlu; p.scale.y = i < tier ? 1.8 : 0.5; p.position.y = i < tier ? 0.0135 : 0.008; }); }

// a hand-shaped shadow caster (never seen, only its shadow): palm, four fingers, thumb, forearm
export function makeHandCaster() {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const parts = [];
  const add = (geo, x, y, z, rx = 0, ry = 0, rz = 0) => { const p = new THREE.Mesh(geo, m); p.position.set(x, y, z); p.rotation.set(rx, ry, rz); p.castShadow = true; g.add(p); parts.push(p); };
  add(new THREE.CapsuleGeometry(0.035, 0.07, 4, 10), 0, 0, 0, 0, 0, Math.PI / 2);         // palm (along x)
  for (let f = 0; f < 4; f++) add(new THREE.CapsuleGeometry(0.0085, 0.06 - Math.abs(f - 1.5) * 0.008, 4, 8), 0.085, -0.004, -0.027 + f * 0.018, 0, 0, Math.PI / 2 - 0.25);
  add(new THREE.CapsuleGeometry(0.011, 0.05, 4, 8), 0.025, 0, 0.05, 0, -0.9, Math.PI / 2);   // thumb
  add(new THREE.CapsuleGeometry(0.038, 0.32, 4, 10), -0.24, 0.05, -0.01, 0, 0, Math.PI / 2 + 0.2); // forearm and sleeve
  g.userData.parts = parts;
  g.visible = false;
  return g;
}

export { rb, cyl };
