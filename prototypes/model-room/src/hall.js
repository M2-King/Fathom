// FATHOM · The Model Room — the hall: daylight architecture, the table, the compute wall, the gantry mill.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TABLE_W, TABLE_D } from './terrain.js';

export const FLOOR = -0.95;
export const BASE_Y = -0.34;                 // table top: the block stands on it
export const MARGIN_N = 0.5;                 // near margin: season rail and clients' models
export const RAIL_Z = TABLE_D / 2 + 0.25;    // season rail along the near edge, under the hand
export const RAIL_Y = BASE_Y;
export const RIM_Y = BASE_Y;
export const ROOM = { x0: -6.2, x1: 6.2, z0: -3.1, z1: 7.5, h: 5.6 };

export const HPAL = {
  floor: 0xb7b2a9, plaster: 0xd8d3ca, steel: 0x2a2c30, alu: 0xb8bbbf, white: 0xecebe7, glassDark: 0x1c1f24,
  cobalt: 0x1f48c8, cobaltLight: 0x3d6bff, serve: 0xffe0b0, idle: 0x3a3d42, lease: 0xc9c7c2,
};

function canvasTex(w, h, draw, repeat = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
  return t;
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function std(color, roughness = 0.7, metalness = 0, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }); }
export function enamel(color, extra = {}) { return new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, ...extra }); }

export function createHall(scene) {
  const hall = new THREE.Group(); hall.name = 'hall'; scene.add(hall);
  const rnd = mulberry(5);
  // ---------- floor: polished concrete, saw-cut joints ----------
  const floorTex = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#bdb7ad'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = rnd() * w, y = rnd() * h, r = 30 + rnd() * 160; const a = 0.018 + rnd() * 0.03;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); const c = rnd() > 0.5 ? '255,252,246' : '120,114,104';
      gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    g.strokeStyle = 'rgba(70,66,60,0.18)'; g.lineWidth = 1.5; g.strokeRect(1, 1, w - 2, h - 2);
  }, [7, 6]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.x1 - ROOM.x0, ROOM.z1 - ROOM.z0), std(0xffffff, 0.42, 0, { map: floorTex }));
  floor.rotation.x = -Math.PI / 2; floor.position.set((ROOM.x0 + ROOM.x1) / 2, FLOOR, (ROOM.z0 + ROOM.z1) / 2);
  floor.receiveShadow = true; hall.add(floor);

  // ---------- walls ----------
  const plasterTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#cfc9be'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 90; const a = 0.02 + rnd() * 0.02;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); const c = rnd() > 0.5 ? '255,255,250' : '150,142,130';
      gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  }, [4, 2]);
  const plaster = std(0xffffff, 0.92, 0, { map: plasterTex });
  const H = ROOM.h;
  const wall = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), plaster); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; hall.add(m); return m; };
  wall(ROOM.x1 - ROOM.x0, H, 0, FLOOR + H / 2, ROOM.z0, 0);                 // far wall (compute)
  wall(ROOM.z1 - ROOM.z0, H, ROOM.x1, FLOOR + H / 2, (ROOM.z0 + ROOM.z1) / 2, -Math.PI / 2); // right wall
  wall(ROOM.x1 - ROOM.x0, H, 0, FLOOR + H / 2, ROOM.z1, Math.PI);           // behind the viewer
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.x1 - ROOM.x0, ROOM.z1 - ROOM.z0), std(0xd4d0c8, 0.95));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, FLOOR + H, (ROOM.z0 + ROOM.z1) / 2); hall.add(ceil);
  // ceiling beams (casting long soft shadows at low sun is not wanted; they don't cast)
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(ROOM.x1 - ROOM.x0, 0.42, 0.26), std(0xcfcac1, 0.9)); b.position.set(0, FLOOR + H - 0.21, ROOM.z0 + 0.9 + i * 1.9); hall.add(b); }

  // ---------- the window wall (west): tall glazing, slim anthracite frames ----------
  const frameM = std(HPAL.steel, 0.45, 0.6);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, ROOM.z1 - ROOM.z0), plaster); sill.position.set(ROOM.x0, FLOOR + 0.225, (ROOM.z0 + ROOM.z1) / 2); sill.receiveShadow = true; hall.add(sill);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, ROOM.z1 - ROOM.z0), plaster); head.position.set(ROOM.x0, FLOOR + H - 0.35, (ROOM.z0 + ROOM.z1) / 2); hall.add(head);
  const winTop = FLOOR + H - 0.7, winBot = FLOOR + 0.45;
  for (let z = ROOM.z0 + 0.4; z <= ROOM.z1; z += 3.1) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, winTop - winBot, 0.03), frameM); m.position.set(ROOM.x0, (winTop + winBot) / 2, z); hall.add(m);
  }
  for (const y of [winBot + 0.02, winTop - 0.02]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, ROOM.z1 - ROOM.z0), frameM); m.position.set(ROOM.x0, y, (ROOM.z0 + ROOM.z1) / 2); hall.add(m);
  }
  // outside: pale sky and the real sea, far below and away
  const skyGeo = new THREE.SphereGeometry(80, 32, 16);
  const sky = new THREE.Mesh(skyGeo, new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(0xb9cde6) }, hor: { value: new THREE.Color(0xf2eee6) }, sea: { value: new THREE.Color(0x9fb3c0) }, warm: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top, hor, sea; uniform float warm; varying vec3 vP; void main(){ float y = vP.y; vec3 c = y > -0.03 ? mix(hor, top, pow(clamp(y,0.,1.),0.55)) : mix(hor*0.9, sea, clamp(-y*6.0,0.,1.)); c = mix(c, c*vec3(1.08,0.96,0.86), warm); gl_FragColor = vec4(c,1.); }',
  }));
  sky.position.set(0, FLOOR + 1.5, 0); hall.add(sky); hall.userData.sky = sky;

  // ---------- the table: the cast block stands on a dark steel table with a wide near margin ----------
  const table = new THREE.Group(); table.name = 'table'; hall.add(table);
  const topM = std(0xc4c0b8, 0.46, 0.08);
  const top = new THREE.Mesh(new RoundedBoxGeometry(TABLE_W + 0.5, 0.06, TABLE_D + MARGIN_N + 0.28, 3, 0.012), topM);
  top.position.set(0, BASE_Y - 0.03, (MARGIN_N - 0.28) / 2); top.castShadow = top.receiveShadow = true; table.add(top);
  // the near margin: a pale linoleum mat where the season rail, the clients' models and our papers sit
  const mat = new THREE.Mesh(new RoundedBoxGeometry(TABLE_W + 0.38, 0.004, MARGIN_N - 0.09, 2, 0.0018), std(0xd3cfc6, 0.86));
  mat.position.set(0, BASE_Y - 0.0012, TABLE_D / 2 + 0.05 + (MARGIN_N - 0.09) / 2); mat.receiveShadow = true; table.add(mat);
  // a thin anodised edge where block meets table
  const rimM = std(0x9a9da2, 0.35, 0.85);
  const rimH = 0.018, rimW = 0.02;
  const mkRim = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, rimH, d), rimM); m.position.set(x, BASE_Y + rimH / 2, z); m.castShadow = m.receiveShadow = true; table.add(m); };
  mkRim(TABLE_W + 2 * rimW, rimW, 0, -TABLE_D / 2 - rimW / 2);
  mkRim(TABLE_W + 2 * rimW, rimW, 0, TABLE_D / 2 + rimW / 2);
  mkRim(rimW, TABLE_D, -TABLE_W / 2 - rimW / 2, 0);
  mkRim(rimW, TABLE_D, TABLE_W / 2 + rimW / 2, 0);
  const plinthM = std(0xa19d96, 0.6, 0.1);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(TABLE_W - 0.3, (BASE_Y - 0.06) - FLOOR, TABLE_D - 0.1), plinthM);
  plinth.position.set(0, (FLOOR + BASE_Y - 0.06) / 2, 0.05); plinth.castShadow = plinth.receiveShadow = true; table.add(plinth);
  const toe = new THREE.Mesh(new THREE.BoxGeometry(TABLE_W, 0.05, TABLE_D + 0.3), std(0x8f8b84, 0.7)); toe.position.set(0, FLOOR + 0.025, 0.05); toe.receiveShadow = true; table.add(toe);

  // ---------- lights ----------
  const sun = new THREE.DirectionalLight(0xfff2de, 3.4);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  const sc = sun.shadow.camera; sc.left = -3.4; sc.right = 3.4; sc.top = 3.0; sc.bottom = -3.0; sc.near = 0.5; sc.far = 30;
  sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.012; sun.shadow.radius = 3.2;
  scene.add(sun); scene.add(sun.target);
  const hemi = new THREE.HemisphereLight(0xd8e2f0, 0x8a8070, 0.4); scene.add(hemi);
  // soft bounce from the sunlit floor and the window wall
  const fill = new THREE.DirectionalLight(0xdfe8f6, 0.22); fill.position.set(-6, 3, 2); scene.add(fill);

  return { hall, table, sun, hemi, fill, sky };
}

export function setSun(H, sunInfo) {
  const [x, y, z] = sunInfo.dir; const D = 14;
  H.sun.position.set(x * D, y * D, z * D); H.sun.target.position.set(0, 0, 0);
  H.sun.color.setRGB(...sunInfo.col);
  H.sun.intensity = 4.4 + 1.0 * Math.min(1, sunInfo.el / 0.45);
  H.hemi.intensity = 0.34 + 0.12 * Math.min(1, sunInfo.el / 0.5);
  H.sky.material.uniforms.warm.value = Math.max(0, (sunInfo.t - 0.55) / 0.45);
  H.sun.shadow.camera.updateProjectionMatrix();
}

// ---------- compute: a run of low enamel cabinets along the back wall ----------
// Compute is furniture of the hall, not a server room: pale vitreous-enamel cabinets at waist height with a
// frosted top. Under the frost each 8-unit cabinet has eight lamps, one per unit: cool cobalt-white while the
// unit trains, warm while it serves, dark when idle. The light also washes the plaster wall above the cabinet,
// so load reads across the hall as light on a wall.
export const RACK = { w: 0.6, h: 0.72, d: 0.6, gap: 0.09, z: ROOM.z0 + 0.42, units: 8 };
export function rackX(i, n = 12) { const span = n * RACK.w + (n - 1) * RACK.gap; return -span / 2 + RACK.w / 2 + i * (RACK.w + RACK.gap); }
export const LOAD_COL = { train: [150, 175, 255], serve: [255, 222, 176] };
function washTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const hz = g.createLinearGradient(0, 0, 64, 0); hz.addColorStop(0, 'rgba(0,0,0,1)'); hz.addColorStop(0.3, 'rgba(0,0,0,0)'); hz.addColorStop(0.7, 'rgba(0,0,0,0)'); hz.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = hz; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let WASH_TEX = null;
export function makeRack(leased = false) {
  const g = new THREE.Group();
  const bodyM = new THREE.MeshPhysicalMaterial({ color: leased ? 0xd3cec4 : 0xefece6, roughness: 0.4, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.22 });
  const bh = RACK.h - 0.06;
  const body = new THREE.Mesh(new RoundedBoxGeometry(RACK.w, bh, RACK.d, 4, 0.028), bodyM);
  body.position.y = FLOOR + 0.06 + bh / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  const toe = new THREE.Mesh(new THREE.BoxGeometry(RACK.w - 0.08, 0.06, RACK.d - 0.08), std(0x8d8a84, 0.7)); toe.position.y = FLOOR + 0.03; g.add(toe);
  // two drawer reveals and a long aluminium pull
  const gapM = std(0x9b968d, 0.6);
  for (const y of [0.3, 0.5]) { const r = new THREE.Mesh(new THREE.BoxGeometry(RACK.w - 0.05, 0.005, 0.004), gapM); r.position.set(0, FLOOR + y, RACK.d / 2 + 0.0005); g.add(r); }
  const pull = new THREE.Mesh(new RoundedBoxGeometry(RACK.w * 0.46, 0.014, 0.022, 2, 0.006), std(0xc3c6ca, 0.28, 0.85)); pull.position.set(0, FLOOR + RACK.h - 0.1, RACK.d / 2 + 0.012); pull.castShadow = true; g.add(pull);
  // the frosted top, lit from below
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const topM = new THREE.MeshPhysicalMaterial({ color: 0xe9edf0, roughness: 0.55, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1.6, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const top = new THREE.Mesh(new RoundedBoxGeometry(RACK.w - 0.06, 0.014, RACK.d - 0.06, 2, 0.005), topM); top.position.y = FLOOR + RACK.h + 0.002; g.add(top);
  // light on the wall above
  if (!WASH_TEX) WASH_TEX = washTexture();
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(RACK.w + 0.34, 1.7), new THREE.MeshBasicMaterial({ map: WASH_TEX, color: 0x000000, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  wash.position.set(0, FLOOR + RACK.h + 0.82, ROOM.z0 + 0.004 - RACK.z); g.add(wash);
  if (leased) {
    const band = new THREE.Mesh(new RoundedBoxGeometry(RACK.w + 0.004, 0.045, RACK.d + 0.004, 2, 0.01), std(0x8e8a83, 0.55)); band.position.y = FLOOR + RACK.h - 0.035; g.add(band);
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.075, 0.002), std(0xf6f2e8, 0.85)); tag.position.set(RACK.w * 0.2, FLOOR + RACK.h - 0.19, RACK.d / 2 + 0.03); tag.rotation.z = 0.14; tag.castShadow = true; g.add(tag);
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, 0.05, 4), std(0x6a655c, 0.8)); string.position.set(RACK.w * 0.2 - 0.004, FLOOR + RACK.h - 0.14, RACK.d / 2 + 0.026); string.rotation.z = 0.14; g.add(string);
  }
  g.userData = { cv, tex, top, wash, leased, body };
  return g;
}
export function setRackLoad(rack, roles, scale = 1) {
  // roles: 'train' | 'serve' | 'idle' per unit. Eight lamps under the frost, two rows of four.
  const { cv, tex, wash } = rack.userData; const c = cv.getContext('2d'); const W = cv.width;
  c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, W, W);
  c.globalCompositeOperation = 'lighter';
  let tr = 0, sv = 0;
  for (let i = 0; i < 8; i++) {
    const r = roles[i] || 'idle'; if (r === 'idle') continue;
    const col = LOAD_COL[r]; if (r === 'train') tr++; else sv++;
    const x = W * (0.2 + 0.2 * (i % 4)), y = W * (i < 4 ? 0.33 : 0.67);
    const gr = c.createRadialGradient(x, y, 0, x, y, W * 0.2);
    gr.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${0.95 * scale})`); gr.addColorStop(0.45, `rgba(${col[0]},${col[1]},${col[2]},${0.4 * scale})`); gr.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
    c.fillStyle = gr; c.fillRect(0, 0, W, W);
  }
  c.globalCompositeOperation = 'source-over';
  tex.needsUpdate = true;
  const n = tr + sv; const k = n / 8 * scale;
  const mix = n ? [ (LOAD_COL.train[0] * tr + LOAD_COL.serve[0] * sv) / n, (LOAD_COL.train[1] * tr + LOAD_COL.serve[1] * sv) / n, (LOAD_COL.train[2] * tr + LOAD_COL.serve[2] * sv) / n ] : [0, 0, 0];
  wash.material.color.setRGB(mix[0] / 255 * 0.42 * k, mix[1] / 255 * 0.42 * k, mix[2] / 255 * 0.42 * k);
}

// ---------- the gantry mill: it re-cuts the model where new data has landed ----------
// A bridge mill: tapered aluminium side frames riding rails along the block's long edges, a beam with a
// linear guide and a cable chain, a carriage plate carrying a white enamel spindle with cooling fins.
export function makeGantry() {
  const g = new THREE.Group(); g.name = 'gantry';
  const alu = std(0xd3d6da, 0.26, 0.85), aluDark = std(0x8e9297, 0.34, 0.8), dark = std(0x2f3136, 0.42, 0.4), white = new THREE.MeshPhysicalMaterial({ color: 0xf1efea, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const cob = new THREE.MeshPhysicalMaterial({ color: 0x1d45c4, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 });
  const span = TABLE_D + 0.18, beamY = 0.13;
  // side frames: a tapered plate, wide at the foot
  const sideShape = new THREE.Shape();
  const hgt = beamY - BASE_Y + 0.02, wb = 0.15, wt = 0.07;
  sideShape.moveTo(-wb / 2, 0); sideShape.lineTo(wb / 2, 0); sideShape.lineTo(wt / 2, hgt); sideShape.lineTo(-wt / 2, hgt); sideShape.lineTo(-wb / 2, 0);
  const sideGeo = new THREE.ExtrudeGeometry(sideShape, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
  sideGeo.translate(0, 0, -0.011);
  for (const sg of [-1, 1]) {
    const side = new THREE.Mesh(sideGeo, alu); side.position.set(0, BASE_Y + 0.03, sg * (span / 2)); side.castShadow = true; g.add(side);
    const cut = new THREE.Mesh(new RoundedBoxGeometry(0.035, hgt * 0.5, 0.026, 2, 0.008), dark); cut.position.set(0, BASE_Y + 0.03 + hgt * 0.42, sg * (span / 2)); g.add(cut);
    const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.03, 0.06, 2, 0.008), aluDark); shoe.position.set(0, BASE_Y + 0.018, sg * (span / 2)); shoe.castShadow = true; g.add(shoe);
  }
  // the bridge beam with its linear guide and a cable chain looping along the top
  const beam = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.07, span + 0.05, 3, 0.012), alu); beam.position.set(0, beamY + 0.035, 0); beam.castShadow = true; beam.receiveShadow = true; g.add(beam);
  const guide = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.014, span - 0.04), dark); guide.position.set(-0.032, beamY + 0.03, 0); g.add(guide);
  const linkGeo = new RoundedBoxGeometry(0.018, 0.012, 0.016, 1, 0.003);
  for (let i = 0; i < 70; i++) { const t = i / 69; const z = -span / 2 + 0.06 + t * (span * 0.55); const l = new THREE.Mesh(linkGeo, dark); l.position.set(0.012, beamY + 0.078 + (t > 0.92 ? (t - 0.92) * 0.6 : 0), z); g.add(l); }
  // carriage, spindle, collet, tool
  const carriage = new THREE.Group(); g.add(carriage);
  const plate = new THREE.Mesh(new RoundedBoxGeometry(0.014, 0.13, 0.1, 2, 0.005), alu); plate.position.set(-0.042, beamY + 0.02, 0); plate.castShadow = true; carriage.add(plate);
  const spindle = new THREE.Group(); spindle.position.set(-0.075, beamY - 0.02, 0); carriage.add(spindle);
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.11, 40), white); motor.position.y = 0.04; motor.castShadow = true; spindle.add(motor);
  for (let k = 0; k < 6; k++) { const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.003, 40), aluDark); fin.position.y = 0.07 - k * 0.009; spindle.add(fin); }
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0265, 0.0265, 0.008, 40), cob); band.position.y = 0.005; spindle.add(band);
  const clamp = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.05, 0.062, 2, 0.006), alu); clamp.position.set(0.02, 0.045, 0); spindle.add(clamp);
  const collet = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.007, 0.028, 32), alu); collet.position.y = -0.028; spindle.add(collet);
  const tool = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.05, 12), std(0xb8bcc0, 0.2, 0.9)); tool.position.y = -0.066; tool.castShadow = true; spindle.add(tool);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.005, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); tip.position.y = -0.092; tip.visible = false; spindle.add(tip);
  g.userData = { carriage, spindle, tip, beamY, tipDrop: 0.092, spindleY: beamY - 0.02 };
  return g;
}
// the mill's rails: two slim aluminium tracks along the block's long edges
export function makeMillRails() {
  const g = new THREE.Group();
  const span = TABLE_D + 0.18, len = TABLE_W + 0.5;
  for (const sg of [-1, 1]) {
    const r = new THREE.Mesh(new RoundedBoxGeometry(len, 0.012, 0.022, 2, 0.004), std(0xc9ccd0, 0.3, 0.85)); r.position.set(0.12, BASE_Y + 0.006, sg * (span / 2)); r.receiveShadow = true; g.add(r);
  }
  return g;
}
