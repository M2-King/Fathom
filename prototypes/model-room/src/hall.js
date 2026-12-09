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
export const ROOM = { x0: -6.2, x1: 6.2, z0: -5.6, z1: 7.5, h: 5.6 };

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
    g.fillStyle = '#958f86'; g.fillRect(0, 0, w, h);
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
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, ROOM.z1 - ROOM.z0), plaster); sill.position.set(ROOM.x0, FLOOR + 0.225, (ROOM.z0 + ROOM.z1) / 2); sill.castShadow = sill.receiveShadow = true; hall.add(sill);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, ROOM.z1 - ROOM.z0), plaster); head.position.set(ROOM.x0, FLOOR + H - 0.35, (ROOM.z0 + ROOM.z1) / 2); head.castShadow = true; hall.add(head);
  const winTop = FLOOR + H - 0.7, winBot = FLOOR + 0.45;
  for (let z = ROOM.z0 + 0.4; z <= ROOM.z1; z += 3.1) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, winTop - winBot, 0.03), frameM); m.position.set(ROOM.x0, (winTop + winBot) / 2, z); m.castShadow = true; hall.add(m);
  }
  for (const y of [winBot + 0.02, winTop - 0.02]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, ROOM.z1 - ROOM.z0), frameM); m.position.set(ROOM.x0, y, (ROOM.z0 + ROOM.z1) / 2); m.castShadow = true; hall.add(m);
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
  const topM = std(0x4b4946, 0.42, 0.3);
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
  const plinthM = std(HPAL.steel, 0.6, 0.3);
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

// ---------- compute wall ----------
export const RACK = { w: 0.62, h: 2.02, d: 0.95, gap: 0.12, z: ROOM.z0 + 0.75, units: 8 };
export function rackX(i, n = 12) { const span = n * RACK.w + (n - 1) * RACK.gap; return -span / 2 + RACK.w / 2 + i * (RACK.w + RACK.gap); }

// A rack is a pale cabinet with a frosted door. Behind the frost each of its eight units glows by what it
// is doing: cobalt while training, warm white while serving, dark when idle. Heat shows at the crown.
function glowCanvas() { const c = document.createElement('canvas'); c.width = 128; c.height = 512; return c; }
export function makeRack(leased = false) {
  const g = new THREE.Group();
  const bodyM = std(leased ? 0xc9c6bf : 0xe7e5e0, leased ? 0.7 : 0.5, leased ? 0.05 : 0.15);
  const body = new THREE.Mesh(new RoundedBoxGeometry(RACK.w, RACK.h, RACK.d, 3, 0.02), bodyM);
  body.position.y = FLOOR + RACK.h / 2 + 0.03; body.castShadow = body.receiveShadow = true; g.add(body);
  // recessed frame and the frosted door
  const frame = new THREE.Mesh(new RoundedBoxGeometry(RACK.w - 0.05, RACK.h - 0.12, 0.02, 2, 0.008), std(0x3a3c40, 0.5, 0.4));
  frame.position.set(0, FLOOR + RACK.h / 2 + 0.03, RACK.d / 2 + 0.002); g.add(frame);
  const cv = glowCanvas(); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const doorM = new THREE.MeshPhysicalMaterial({ color: 0x4d525a, roughness: 0.6, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1.5, clearcoat: 0.6, clearcoatRoughness: 0.35 });
  const door = new THREE.Mesh(new THREE.PlaneGeometry(RACK.w - 0.08, RACK.h - 0.16), doorM);
  door.position.set(0, FLOOR + RACK.h / 2 + 0.03, RACK.d / 2 + 0.013); g.add(door);
  const handle = new THREE.Mesh(new RoundedBoxGeometry(0.014, 0.32, 0.02, 2, 0.006), std(0xb8bbbf, 0.3, 0.85)); handle.position.set(RACK.w / 2 - 0.07, FLOOR + 1.1, RACK.d / 2 + 0.03); handle.castShadow = true; g.add(handle);
  // the crown vent: warm with load
  const vent = new THREE.Mesh(new THREE.BoxGeometry(RACK.w - 0.14, 0.012, 0.05), new THREE.MeshBasicMaterial({ color: 0x2a2a2a, toneMapped: false }));
  vent.position.set(0, FLOOR + RACK.h - 0.03, RACK.d / 2 + 0.014); g.add(vent);
  if (leased) {
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.003), std(0xf3efe6, 0.8)); tag.position.set(RACK.w / 2 - 0.07, FLOOR + 0.88, RACK.d / 2 + 0.04); tag.rotation.z = 0.12; tag.castShadow = true; g.add(tag);
    const band = new THREE.Mesh(new THREE.BoxGeometry(RACK.w + 0.004, 0.05, RACK.d + 0.004), std(0x8b8780, 0.6)); band.position.y = FLOOR + RACK.h - 0.02; g.add(band);
  }
  g.userData = { cv, tex, door, vent, leased, body };
  return g;
}
export function setRackLoad(rack, roles, ghost = 0) {
  // roles: 'train' | 'serve' | 'idle' per unit, bottom to top. Each unit reads as a sled behind smoked glass:
  // a diffuse wash where the light leaks through the frost, the sled's light pipes, a column of status dots.
  const { cv, tex, vent } = rack.userData; const c = cv.getContext('2d'); const W = cv.width, Hh = cv.height, U = Hh / 8;
  c.filter = 'none'; c.fillStyle = '#07090c'; c.fillRect(0, 0, W, Hh);
  let heat = 0;
  for (let i = 0; i < 8; i++) {
    const r = roles[i] || 'idle'; const y0 = Hh - (i + 1) * U, yc = y0 + U / 2;
    const col = r === 'train' ? [80, 120, 255] : r === 'serve' ? [255, 228, 186] : [60, 64, 70];
    const rgba = (a) => `rgba(${col[0]},${col[1]},${col[2]},${a})`;
    // the sled face: a slightly lighter plate
    c.filter = 'none'; c.fillStyle = '#0d1014'; c.fillRect(4, y0 + 4, W - 8, U - 8);
    if (r !== 'idle') {
      c.filter = 'blur(7px)'; c.fillStyle = rgba(0.55); c.fillRect(16, yc - 12, W - 30, 24);
      c.filter = 'blur(1px)';
      for (let k = -1; k <= 1; k++) { c.fillStyle = rgba(k === 0 ? 0.95 : 0.6); c.fillRect(22, yc + k * 8 - 1.5, W - 40, 3); }
    } else {
      c.filter = 'none'; c.fillStyle = 'rgba(70,74,80,0.5)';
      for (let k = -1; k <= 1; k++) c.fillRect(22, yc + k * 8 - 1, W - 40, 2);
    }
    // status dots on the left edge
    c.filter = 'none';
    for (let d = 0; d < 3; d++) { c.fillStyle = r === 'idle' ? (d === 0 ? 'rgba(255,190,90,0.7)' : 'rgba(60,64,70,0.8)') : rgba(d === 2 ? 0.5 : 1); c.fillRect(9, yc - 9 + d * 8, 4, 3); }
    // the seam between sleds
    c.fillStyle = 'rgba(0,0,0,0.8)'; c.fillRect(0, y0, W, 2);
    heat += r === 'train' ? 1 : r === 'serve' ? 0.55 : 0;
  }
  c.filter = 'none';
  tex.needsUpdate = true;
  const h = heat / 8;
  vent.material.color.setRGB(0.12 + 0.95 * h, 0.1 + 0.42 * h, 0.08 + 0.16 * h);
}

// ---------- the gantry mill: it re-cuts the model where new data has landed ----------
export function makeGantry() {
  // a slim anodised gantry: it re-cuts the model where new data has landed
  const g = new THREE.Group(); g.name = 'gantry';
  const alu = std(0xc9ccd0, 0.3, 0.85), dark = std(0x2c2e33, 0.45, 0.5), white = std(0xeeede9, 0.45, 0.05);
  const span = TABLE_D + 0.16, beamY = 0.2;
  for (const s of [-1, 1]) {
    const up = new THREE.Mesh(new RoundedBoxGeometry(0.05, beamY - BASE_Y + 0.03, 0.05, 2, 0.008), alu); up.position.set(0, (beamY + BASE_Y) / 2 + 0.015, s * (span / 2)); up.castShadow = true; g.add(up);
    const foot = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.03, 0.07, 2, 0.006), dark); foot.position.set(0, BASE_Y + 0.015, s * (span / 2)); foot.castShadow = true; g.add(foot);
  }
  const beam = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.075, span + 0.06, 2, 0.01), alu); beam.position.set(0, beamY + 0.03, 0); beam.castShadow = true; beam.receiveShadow = true; g.add(beam);
  const carriage = new THREE.Group(); g.add(carriage);
  const cb = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.1, 0.08, 2, 0.01), white); cb.position.set(-0.07, beamY + 0.03, 0); cb.castShadow = true; carriage.add(cb);
  const spindle = new THREE.Group(); spindle.position.set(-0.07, beamY - 0.05, 0); carriage.add(spindle);
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 28), dark); motor.castShadow = true; spindle.add(motor);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.025, 28), alu); collar.position.y = -0.052; spindle.add(collar);
  const tool = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.06, 12), alu); tool.position.y = -0.09; tool.castShadow = true; spindle.add(tool);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.006, 16, 12), new THREE.MeshBasicMaterial({ color: 0x6f95ff, toneMapped: false })); tip.position.y = -0.12; tip.visible = false; spindle.add(tip);
  g.userData = { carriage, spindle, tip, beamY, tipDrop: 0.12, spindleY: beamY - 0.05 };
  return g;
}
