// The stage: places crafted props from a view model and keeps them in step with the sim.
import * as THREE from 'three';
import * as P from './props.js';
import { MAT } from './props.js';
import { HARBOUR, ANCHOR, VOLCANOES, REGIONS } from './basin.js';
import { PALETTE } from './world.js';
import { fbm, mulberry, smooth } from './noise.js';

const SHIP = 2.6; // hulls are drawn 2.6x so they read at sea distances

// warm concrete paving with joints and weathering, drawn on a canvas
function apronMaterial() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#b7afa2'; x.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 2600; i++) { const a = Math.random(); x.fillStyle = `rgba(${a > 0.5 ? 255 : 60},${a > 0.5 ? 250 : 55},${a > 0.5 ? 240 : 50},${0.02 + Math.random() * 0.04})`; const r = 4 + Math.random() * 40; x.beginPath(); x.arc(Math.random() * 1024, Math.random() * 256, r, 0, 7); x.fill(); }
  // faint slab joints, staggered like poured bays, and a crane rail pair along the edge
  x.strokeStyle = 'rgba(80,72,62,0.10)'; x.lineWidth = 1;
  for (let i = 0; i <= 1024; i += 48) { x.beginPath(); x.moveTo(i + ((i / 48) % 2) * 6, 18); x.lineTo(i, 256); x.stroke(); }
  for (let j = 18; j <= 256; j += 60) { x.beginPath(); x.moveTo(0, j); x.lineTo(1024, j); x.stroke(); }
  for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(60,56,50,${0.04 + Math.random() * 0.05})`; x.beginPath(); x.ellipse(Math.random() * 1024, 30 + Math.random() * 220, 6 + Math.random() * 30, 2 + Math.random() * 6, Math.random() * 3, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(40,40,42,0.55)'; x.fillRect(0, 22, 1024, 1.6); x.fillRect(0, 34, 1024, 1.6);
  x.fillStyle = 'rgba(246,194,28,0.9)'; x.fillRect(0, 8, 1024, 2.4); // quay edge safety line
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
}
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

export class Stage {
  constructor(world) {
    this.world = world;
    this.root = new THREE.Group(); world.scene.add(this.root);
    this.preview = new THREE.Group(); world.scene.add(this.preview);
    this.picks = [];
    P.initMaterials();
    this._harbour();
    this._ports();
    this._ember();
    this._fleet();
    this._rivals();
    this._clients();
    this._staffs();
    this._fairway();
    this.wakes = new THREE.Group(); world.scene.add(this.wakes);
    this._rings();
    this.pv = new THREE.Group(); this.preview.add(this.pv); // per-preview ribbons
    this.course = new THREE.Group(); world.scene.add(this.course); // committed courses
    this.extraVessels = {}; this.extraAuvs = {};
    // the ordered cluster's wing, in pencil, for its preview
    const gw = P.clusterLot().userData.wing; gw.visible = false;
    gw.traverse(o => { if (o.isMesh) { o.material = MAT.ghostOurs; o.castShadow = false; } });
    gw.position.set(HARBOUR.clusterLot[0], 6.5, HARBOUR.clusterLot[1]); this.preview.add(gw); this.ghostWing = gw;
    // a client that leaves us, in pencil: the shipping alliance's hull sailing for Abyssal's port
    this.ghostClient = P.containerShip(1); this.ghostClient.scale.setScalar(SHIP);
    this.ghostClient.traverse(o => { if (o.isMesh) { o.material = MAT.ghostAbyssal; o.castShadow = false; } });
    this.ghostClient.visible = false; this.preview.add(this.ghostClient);
    // ink: the committed future, drawn solid until the month runs
    this.inkMat = {
      ours: new THREE.MeshStandardMaterial({ color: PALETTE.ours, roughness: 0.4, transparent: true, opacity: 0.94, depthWrite: true, emissive: PALETTE.ours, emissiveIntensity: 0.12 }),
      abyssal: new THREE.MeshStandardMaterial({ color: PALETTE.abyssal, roughness: 0.4, transparent: true, opacity: 0.94, depthWrite: true, emissive: PALETTE.abyssal, emissiveIntensity: 0.2 }),
    };
    this.clientWakes = new THREE.Group(); world.scene.add(this.clientWakes);
    // open-order grips on the three levers
    this.grips = {};
    for (const k of ['A', 'B', 'C']) { const f = P.orderFlag(); f.visible = false; world.scene.add(f); this.grips[k] = f; }
  }
  gripAt(k, x, y, z, on, inked = false) {
    const f = this.grips[k]; f.visible = on; if (!on) return;
    const d = this.world.camera.position.distanceTo(new THREE.Vector3(x, y, z));
    f.position.set(x, y, z); f.scale.setScalar(Math.max(1.2, d * 0.0021));
    f.userData.pen.material.emissiveIntensity = inked ? 0.05 : 0.18;
  }
  // Ember's boom: 0 = across the approach, 1 = hauled aside against the western shore
  setGate(k) {
    const [a, b] = ANCHOR.emberGate;
    this.gateK = k;
    this.gate.children.forEach((bu, i) => {
      if (!bu.userData.base) return;
      const [x0, z0] = bu.userData.base, t = bu.userData.t;
      const x1 = a[0] + 40 + Math.sin(t * 3) * 30, z1 = a[1] - t * 520;
      bu.position.x = x0 + (x1 - x0) * k; bu.position.z = z0 + (z1 - z0) * k;
    });
    if (this.gateBoom) this.gateBoom.visible = k < 0.02;
  }

  // hover and selection rings laid on the water (or the apron)
  _rings() {
    const mk = (inner, op) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(inner, 1, 64, 1), new THREE.MeshBasicMaterial({ color: PALETTE.ours, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2; m.renderOrder = 6; m.visible = false; this.world.scene.add(m); return m;
    };
    // hover: a thin line with a ripple running out from it; held: a double line
    this.hoverRing = mk(0.955, 0.9);
    this.ripple = mk(0.975, 0.6);
    this.selectRing = mk(0.93, 0.95);
    this.selectRing.add(new THREE.Mesh(new THREE.RingGeometry(0.84, 0.865, 64, 1), this.selectRing.material));
    this.holdRing = new THREE.Mesh(new THREE.RingGeometry(1.08, 1.28, 64, 1, Math.PI / 2, 0.001), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }));
    this.holdRing.rotation.x = -Math.PI / 2; this.holdRing.renderOrder = 7; this.holdRing.visible = false; this.world.scene.add(this.holdRing);
  }
  // the hall answers a touch by brightening its clerestory, not with a decal ring round the whole quay
  hallGlow(on) {
    if (this._hallGlow === on) return; this._hallGlow = on;
    MAT.lampTrain.color.set(on ? '#fff1c2' : '#ffcf62'); MAT.lampServe.color.set(on ? '#f2fcff' : '#c4ecff');
  }
  ringAt(ring, x, y, z, r) {
    const d = this.world.camera.position.distanceTo(new THREE.Vector3(x, y, z));
    ring.visible = true; ring.position.set(x, y + 0.6, z); ring.scale.setScalar(Math.max(r, d * 0.022));
  }
  setHold(x, y, z, r, t) {
    const h = this.holdRing;
    if (t <= 0) { h.visible = false; return; }
    h.geometry.dispose();
    h.geometry = new THREE.RingGeometry(1.08, 1.30, 64, 1, Math.PI / 2, -Math.PI * 2 * Math.min(1, t));
    h.visible = true; h.position.set(x, y + 0.8, z); h.scale.setScalar(r);
  }

  // ------------------------------------------------------------ previews (the future in pencil)
  // pv: { ghostPetrel, course, ghostAbyssal, containers, exchange, staffs, fairway, turbines, panes }
  _skin(obj, mat) { obj.traverse(o => { if (o.isMesh) o.material = mat; }); }
  setPreview(pv) {
    this.clearPreview();
    if (!pv) return;
    this.pvOn = pv;
    const ink = !!pv.ink;
    this._skin(this.ghostPetrel, ink ? this.inkMat.ours : MAT.ghostOurs);
    this._skin(this.ghostAbyssal, ink ? this.inkMat.abyssal : MAT.ghostAbyssal);
    this._skin(this.ghostClient, ink ? this.inkMat.abyssal : MAT.ghostAbyssal);
    for (const S of Object.values(this.staffs)) { S.ghost.material = ink ? this.inkMat.ours : MAT.ghostOurs; S.ghostR.material = ink ? this.inkMat.abyssal : MAT.ghostAbyssal; }
    if (pv.ghostPetrel) { const g = this.ghostPetrel; g.visible = true; g.position.set(pv.ghostPetrel.pos[0], 0, pv.ghostPetrel.pos[1]); g.rotation.y = -pv.ghostPetrel.heading; }
    if (pv.ghostAbyssal) { const g = this.ghostAbyssal; g.visible = true; g.position.set(pv.ghostAbyssal.pos[0], 0, pv.ghostAbyssal.pos[1]); g.rotation.y = -pv.ghostAbyssal.heading; }
    if (pv.ghostClient) { const g = this.ghostClient; g.visible = true; g.position.set(pv.ghostClient.pos[0], 0, pv.ghostClient.pos[1]); g.rotation.y = pv.ghostClient.rot; }
    // the ridge opens in that future: the boom is redrawn in our pencil
    if (pv.gateOpens && this.gateBoom) { const u = this.gateBoom.material.uniforms; u.uCol.value.set('#f6c21c'); u.uDash.value = 46; u.uOp.value = 1; }
    for (const ln of pv.lines || []) {
      const rb = P.ribbon(ln.pts, ln.w || 9, ln.color, ln.op ?? 0.9, { taper: false, y: 0.9 });
      if (ln.dash) { rb.material.uniforms.uDash.value = ln.dash; }
      this.pv.add(rb);
    }
    if (pv.containers) {
      const nC = this.containers.filter(c => c.visible).length;
      this.ghostContainers.forEach((c, i) => {
        const k = nC + i;
        c.visible = i < pv.containers;
        c.position.set(HARBOUR.containers[0] + (k % 2) * 27, 6.5 + Math.floor(k / 4) * 10.4, HARBOUR.containers[1] + (Math.floor(k / 2) % 2) * 12);
      });
    }
    if (pv.panes != null) {
      const panes = this.hall.userData.panes;
      panes.forEach((p, i) => { if (p.visible) p.material = i < pv.panes.training ? MAT.lampTrain : (i < pv.panes.training + pv.panes.inference ? MAT.lampServe : MAT.lampIdle); });
    }
    for (const [id, g] of Object.entries(pv.staffs || {})) {
      const S = this.staffs[id], st = this.view.staffs[id];
      if (!S || !st) continue;
      if (g.ours != null) { S.ghost.visible = true; S.ghost.position.set(0, this.staffY(st, g.ours), 0); }
      if (g.lo != null) {
        const y0 = this.staffY(st, g.lo), y1 = this.staffY(st, g.hi);
        S.sleeve.visible = true; S.sleeve.scale.set(1, Math.max(1.5, y1 - y0), 1); S.sleeve.position.set(0, (y0 + y1) / 2, 0);
      }
      if (g.rival != null) { S.ghostR.visible = true; S.ghostR.position.set(0, this.staffY(st, g.rival), -9); }
      if (g.rlo != null) {
        const y0 = this.staffY(st, g.rlo), y1 = this.staffY(st, g.rhi);
        S.sleeveR.visible = true; S.sleeveR.scale.set(1, Math.max(1.5, y1 - y0), 1); S.sleeveR.position.set(0, (y0 + y1) / 2, -9);
      }
    }
    if (pv.fairway != null) {
      const now = this.view.company.runway, fut = pv.fairway;
      this.fairway.forEach((b, i) => {
        if (!b.visible) return;
        if (i >= Math.floor(fut + 0.25)) { b.position.y = -6; b.rotation.z = 0.7; b.scale.y = 0.7; b.userData.sinking = true; }
      });
      this.fairwayGhost.forEach((g, i) => {
        const [x, z] = this.fairwayPos(i);
        g.position.set(x, 0, z);
        g.visible = i >= Math.floor(now + 0.25) && i < Math.floor(fut + 0.25);
        g.scale.setScalar(2.2);
      });
    }
    if (pv.turbines) this.setTurbinesPreview(pv.turbines, !!pv.ink);
    if (pv.cluster) this._gpu(this.view.gpu, true);
  }
  setCourse(lines) {
    while (this.course.children.length) { const c = this.course.children.pop(); c.geometry.dispose(); c.material.dispose(); }
    for (const ln of lines) this.course.add(P.ribbon(ln.pts, ln.w || 12, ln.color, ln.op ?? 1, { taper: false, y: 1.0 }));
  }
  clearPreview() {
    this.pvOn = null;
    this.ghostPetrel.visible = false; this.ghostAbyssal.visible = false; this.ghostClient.visible = false;
    if (this.gateBoom) { const u = this.gateBoom.material.uniforms; u.uCol.value.set('#c8372d'); u.uDash.value = 0; u.uOp.value = 0.9; }
    while (this.pv.children.length) { const c = this.pv.children.pop(); c.geometry.dispose(); c.material.dispose(); }
    this.ghostContainers.forEach(c => { c.visible = false; });
    this.fairwayGhost.forEach(g => { g.visible = false; });
    this.fairway.forEach(b => { if (b.userData.sinking) { b.position.y = 0; b.rotation.z = 0; b.scale.y = b.scale.x; b.userData.sinking = false; } });
    for (const S of Object.values(this.staffs)) { S.ghost.visible = false; S.ghostR.visible = false; S.sleeve.visible = false; S.sleeveR.visible = false; }
    if (this.view) { this._gpu(this.view.gpu); const vw = this.view.contracts.find(c => c.id === 'vesper-wind'); this.setTurbines(vw ? vw.status : (this.view.contracts.find(c => c.id === 'vesper-maint') ? 'won' : 'bidding'), this._mixed()); }
  }
  setTurbinesPreview({ status, partner = 0 }, ink = false) {
    const who = status === 'won' ? 'ours' : status === 'lost' ? 'abyssal' : null;
    this.turbines.forEach((t, i) => {
      const owner = who === 'ours' && i >= this.turbines.length - partner ? 'tidewright' : who;
      this.paintTurbine(t, owner, ink ? 'ink' : 'ghost');
    });
    this.turbinesSpin = false;
  }
  // owner: null | 'ours' | 'abyssal' | 'tidewright'; mode: 'ghost' (a future), 'ink' (committed), 'built'
  paintTurbine(t, owner, mode) {
    const solid = { ours: MAT.ours, abyssal: MAT.abyssal, tidewright: MAT.tidewright }[owner];
    const ghost = { ours: MAT.ghostOurs, abyssal: MAT.ghostAbyssal, tidewright: MAT.ghostTidewright }[owner] || MAT.ghost;
    const towerMat = mode === 'built' ? MAT.white : MAT.ghost;
    const partMat = mode === 'ghost' ? ghost : (solid || MAT.white);
    const U = t.userData;
    t.traverse(o => { if (o.isMesh) { o.material = partMat; o.castShadow = mode === 'built'; } });
    for (const m of U.tower) m.material = towerMat;
    if (U.band) U.band.material = mode === 'built' ? (solid || MAT.white) : partMat;
  }
  _mixed() {
    const p = (this.view?.partnerships || []).find(q => q.rival === 'tidewright');
    return p ? { partner: Math.round(this.turbines.length * p.payoutShare) } : null;
  }

  // ------------------------------------------------------------ on-demand hulls for the late state
  _extraVessel(id) {
    if (!this.extraVessels[id]) {
      const v = P.surveyVessel({ auvs: 1 }); v.scale.setScalar(SHIP); this.root.add(v); this.extraVessels[id] = v;
      this.pick(v, { kind: 'vessel', id });
    }
    return this.extraVessels[id];
  }
  _extraAuv(id) {
    if (!this.extraAuvs[id]) {
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: P.softDisc(), color: PALETTE.ours, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
      glow.scale.set(120, 70, 1); this.root.add(glow);
      const fl = P.buoy('fairway'); fl.scale.setScalar(1.6); this.root.add(fl);
      this.extraAuvs[id] = { glow, fl };
      this.pick(fl, { kind: 'vessel', id });
    }
    return this.extraAuvs[id];
  }
  _extraStaff(id, at, rivalMat) {
    const g = new THREE.Group();
    const st = P.staff(); g.add(st);
    const bar = P.staffBar(); g.add(bar);
    const fOurs = P.staffFloat(MAT.ours, 11); g.add(fOurs);
    const fOurs2 = P.staffFloat(MAT.ours, 6); g.add(fOurs2); fOurs2.visible = false;
    const fRival = P.staffFloat(rivalMat || MAT.abyssal, 10); g.add(fRival);
    const ghost = P.staffFloat(MAT.ghostOurs, 11); g.add(ghost); ghost.visible = false;
    const ghostR = P.staffFloat(MAT.ghostAbyssal, 10); g.add(ghostR); ghostR.visible = false;
    const sleeve = P.staffSleeve(MAT.ghostOurs); g.add(sleeve); sleeve.visible = false;
    const sleeveR = P.staffSleeve(MAT.ghostAbyssal); g.add(sleeveR); sleeveR.visible = false;
    const pennant = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([v3(0, 0, 0), v3(26, -7, 0), v3(0, -14, 0)]), new THREE.MeshStandardMaterial({ color: PALETTE.ours, side: THREE.DoubleSide }));
    pennant.geometry.setIndex([0, 1, 2]); pennant.geometry.computeVertexNormals(); pennant.visible = false; g.add(pennant);
    g.position.set(at[0], 0, at[1]); g.scale.setScalar(1.6); this.root.add(g);
    this.staffs[id] = { g, bar, fOurs, fOurs2, fRival, ghost, ghostR, sleeve, sleeveR, pennant };
    this.pick(g, { kind: 'contract', id });
    return this.staffs[id];
  }

  pick(obj, info) { obj.userData.pick = info; obj.traverse(o => { o.userData.pick = info; }); this.picks.push(obj); }

  ground(x, z) { return Math.max(0, this.world.heightAt(x, z)); }

  // ------------------------------------------------------------ static harbour
  _harbour() {
    const r = this.root;
    // quay wall and apron
    const qz = HARBOUR.quayZ;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1100, 10, 10), MAT.quay); wall.position.set(-110, 1.2, qz + 4); wall.receiveShadow = true; r.add(wall);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(1060, 1, 176), apronMaterial()); apron.position.set(-110, 6.05, qz + 88); apron.receiveShadow = true; r.add(apron);
    const coping = new THREE.Mesh(new THREE.BoxGeometry(1100, 1.4, 3.2), MAT.concrete); coping.position.set(-110, 6.2, qz + 0.2); coping.receiveShadow = true; r.add(coping);
    for (let i = 0; i < 18; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 1.6, 8), MAT.dark); b.position.set(-560 + i * 56, 7.2, qz + 3); r.add(b);
      const fd = new THREE.Mesh(new THREE.BoxGeometry(2.2, 6.5, 1.4), MAT.black); fd.position.set(-560 + i * 56 + 28, 2.4, qz - 1.6); r.add(fd); }
    // mole: rock armour + crown wall
    r.add(P.rockArmour(HARBOUR.mole, 30));
    const M = HARBOUR.mole;
    for (let i = 0; i < M.length - 1; i++) {
      const a = M[i], b = M[i + 1]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const c = new THREE.Mesh(new THREE.BoxGeometry(len + 6, 5, 9), MAT.concrete);
      c.position.set((a[0] + b[0]) / 2, 3.4, (a[1] + b[1]) / 2); c.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      c.castShadow = true; c.receiveShadow = true; r.add(c);
    }
    const lh = P.lighthouse(); lh.position.set(HARBOUR.light[0], 4, HARBOUR.light[1]); lh.scale.setScalar(1.25); r.add(lh); this.lighthouse = lh;
    this.pick(lh, { kind: 'lantern' });
    // the compute hall
    const H = HARBOUR.hall;
    const hall = P.computeHall(); hall.position.set(H.x, 6.5, H.z); r.add(hall); this.hall = hall;
    this.pick(hall, { kind: 'hall' });
    // rented capacity sits on the apron beside the hall
    this.containers = [];
    for (let i = 0; i < 8; i++) {
      const c = P.gpuContainer(false);
      c.position.set(HARBOUR.containers[0] + (i % 2) * 27, 6.5 + Math.floor(i / 4) * 10.4, HARBOUR.containers[1] + (Math.floor(i / 2) % 2) * 12);
      c.visible = false; r.add(c); this.containers.push(c);
      this.pick(c, { kind: 'hall' });
    }
    this.ghostContainers = [];
    for (let i = 0; i < 4; i++) {
      const c = P.gpuContainer(true);
      c.position.set(HARBOUR.containers[0] + 54 + (i % 2) * 27, 6.5 + Math.floor(i / 2) * 10.4, HARBOUR.containers[1] + 6);
      c.visible = false; this.preview.add(c); this.ghostContainers.push(c);
    }
    // the 64-unit cluster lot: a slab with rack footings; a wing rises on it when ordered
    // two lots west of the hall: the first cluster's wing rises on the nearer one, the next order goes on the far one
    this.lots = [HARBOUR.clusterLot, [HARBOUR.clusterLot[0] - 172, HARBOUR.clusterLot[1] + 4]].map(([x, z]) => {
      const lot = P.clusterLot(); lot.position.set(x, 6.5, z); r.add(lot); this.pick(lot, { kind: 'cluster' }); return lot;
    });
    this.clusterLot = this.lots[0];
    // gantry over the dry berth
    const gc = P.gantryCrane(); gc.position.set(HARBOUR.drydock[0], 6.5, HARBOUR.drydock[1]); r.add(gc);
    const blocks = new THREE.Mesh(new THREE.BoxGeometry(90, 3, 14), MAT.dark); blocks.position.set(HARBOUR.drydock[0], 8, HARBOUR.drydock[1]); r.add(blocks);
    // no village and no trees on the headland: grass and coastal rock (the land shader) frame the harbour
    // our pilot station boat (port pilotage contract)
    const pb = P.pilotBoat(); pb.position.set(ANCHOR.pilot[0], 0, ANCHOR.pilot[1]); pb.rotation.y = 0.6; pb.scale.setScalar(SHIP); r.add(pb); this.pilotBoat = pb;
  }

  _sign(text, w, h) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 160;
    const x = c.getContext('2d');
    x.fillStyle = '#f6c21c'; x.fillRect(0, 0, 1024, 160);
    x.fillStyle = '#1b1d20'; x.font = '700 104px "Alegreya Sans"'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, 512, 86);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
    m.userData.canvas = c; m.userData.text = text;
    return m;
  }
  setNoText(on) { this.noText = on; }

  // ------------------------------------------------------------ rival homes
  _ports() {
    const r = this.root;
    const [ax, az] = ANCHOR.abyssalPort;
    for (let i = 0; i < 5; i++) { const s = P.shed(120, 26, 50, MAT.offwhite, MAT.abyssal); s.position.set(ax + i * 60, this.ground(ax + i * 60, az + 120) + 1, az + 120 + (i % 2) * 70); r.add(s); }
    for (let i = 0; i < 5; i++) { const c = P.quayCrane(MAT.abyssal); c.scale.setScalar(1.6); c.position.set(ax - 120 + i * 80, this.ground(ax - 120 + i * 80, az + 20) + 1, az + 20); c.rotation.y = Math.PI / 2; r.add(c); }
    this.abyssalPort = new THREE.Group(); this.abyssalPort.position.set(ax, 0, az); r.add(this.abyssalPort);
    for (let i = 0; i < 3; i++) { const sh = P.abyssalShip(); sh.scale.setScalar(SHIP); sh.position.set(ax - 260 + i * 140, 0, az - 80 - i * 30); sh.rotation.y = Math.PI / 2; r.add(sh); this.pick(sh, { kind: 'rival', id: 'abyssal' }); }
    const [mx, mz] = ANCHOR.meridianBase;
    for (let i = 0; i < 3; i++) { const s = P.shed(70, 16, 36, MAT.offwhite, MAT.meridian); s.position.set(mx - 40 + i * 50, this.ground(mx - 40 + i * 50, mz) + 1, mz + i * 50); r.add(s); }
    const mm = P.meridianShip(); mm.scale.setScalar(SHIP); mm.position.set(mx + 140, 0, mz + 60); mm.rotation.y = -1.3; r.add(mm); this.pick(mm, { kind: 'rival', id: 'meridian' });
    const [tx, tz] = ANCHOR.tidewrightSlip;
    const ts = P.shed(36, 10, 20, MAT.white, MAT.tidewright); ts.position.set(tx, this.ground(tx, tz) + 0.5, tz); r.add(ts);
    this.pick(ts, { kind: 'rival', id: 'tidewright' });
  }

  _ember() {
    const r = this.root;
    this.plumes = [];
    for (const v of VOLCANOES.slice(0, 3)) { const p = P.plume(320); p.position.set(v[0] + 40, v[3] * 0.7, v[1]); r.add(p); this.plumes.push(p); }
    // the closed approach: a boom of red and white buoys across the water
    const [a, b] = ANCHOR.emberGate;
    this.gate = new THREE.Group();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24; const bu = P.buoy('gate'); bu.scale.setScalar(3.4);
      bu.position.set(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t + Math.sin(t * 9) * 30);
      bu.userData.base = [bu.position.x, bu.position.z]; bu.userData.t = t;
      this.gate.add(bu);
    }
    const boom = P.ribbon([...Array(25).keys()].map(i => { const t = i / 24; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * 9) * 30]; }), 5, '#c8372d', 0.9, { taper: false, y: 0.8 });
    this.gate.add(boom); this.gateBoom = boom;
    r.add(this.gate);
    this.pick(this.gate, { kind: 'ember' });
  }

  // ------------------------------------------------------------ our fleet
  _fleet() {
    this.vessels = {};
    for (const id of ['petrel', 'kittiwake']) {
      const v = P.surveyVessel({ auvs: id === 'petrel' ? 2 : 0 });
      v.scale.setScalar(SHIP); this.root.add(v); this.vessels[id] = v;
      this.pick(v, { kind: 'vessel', id });
    }
    // the at-risk AUV in Corran: a light under opaque water, and its surface float
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: P.softDisc(), color: PALETTE.ours, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.set(150, 90, 1); this.root.add(glow); this.skuaGlow = glow;
    const fl = P.buoy('fairway'); fl.scale.setScalar(1.6); this.root.add(fl); this.skuaFloat = fl;
    this.pick(fl, { kind: 'vessel', id: 'auv-3' }); this.pick(glow, { kind: 'vessel', id: 'auv-3' });
    // glider swarm
    this.gliders = new THREE.Group();
    for (let i = 0; i < 12; i++) { const g = P.glider(); g.scale.setScalar(4.5); this.gliders.add(g); }
    this.root.add(this.gliders);
    this.pick(this.gliders, { kind: 'vessel', id: 'gliders' });
    // ghosts for previews
    this.ghostPetrel = P.surveyVessel({ auvs: 2 }); this.ghostPetrel.scale.setScalar(SHIP);
    this.ghostPetrel.traverse(o => { if (o.isMesh) { o.material = MAT.ghostOurs; o.castShadow = false; } });
    this.ghostPetrel.visible = false; this.preview.add(this.ghostPetrel);
  }

  _rivals() {
    this.rivalShips = {};
    const mk = { abyssal: P.abyssalShip, tidewright: P.tidewrightBoat, meridian: P.meridianShip };
    for (const id of ['abyssal-vesper', 'abyssal-corran', 'abyssal-halde', 'tidewright-halde', 'meridian-corran']) {
      const rv = id.split('-')[0];
      const s = mk[rv](); s.scale.setScalar(SHIP * (rv === 'tidewright' ? 1.4 : 1)); s.visible = false; this.root.add(s); this.rivalShips[id] = s;
      this.pick(s, { kind: 'rival', id: rv, ship: id });
    }
    this.ghostAbyssal = P.abyssalShip(); this.ghostAbyssal.scale.setScalar(SHIP);
    this.ghostAbyssal.traverse(o => { if (o.isMesh) { o.material = MAT.ghostAbyssal; o.castShadow = false; } });
    this.ghostAbyssal.visible = false; this.preview.add(this.ghostAbyssal);
  }

  // ------------------------------------------------------------ clients and their deadlines
  _clients() {
    this.turbines = ANCHOR.turbines.map(([x, z]) => { const t = P.windTurbine(MAT.ghost); t.position.set(x, 0, z); t.rotation.y = 0.2; t.scale.setScalar(1.7); this.root.add(t); return t; });
    this.turbines.forEach(t => this.pick(t, { kind: 'contract', id: 'vesper-wind' }));
    this.clientShips = {
      'vesper-wind': P.jackUp(),
      'halde-shipping': P.containerShip(1),
      'corran-cable': P.cableShip(),
    };
    for (const [id, s] of Object.entries(this.clientShips)) { s.scale.setScalar(SHIP); this.root.add(s); this.pick(s, { kind: 'contract', id }); }
    this.laneShip = P.containerShip(2); this.laneShip.scale.setScalar(SHIP); this.root.add(this.laneShip);
    this.pick(this.laneShip, { kind: 'contract', id: 'halde-shipping' });
    this.deadlineBuoys = {};
    for (const id of Object.keys(this.clientShips)) {
      const arr = []; for (let i = 0; i < 10; i++) { const b = P.buoy('client'); b.scale.setScalar(2.2); b.visible = false; this.root.add(b); arr.push(b); }
      this.deadlineBuoys[id] = arr;
    }
  }

  _staffs() {
    this.staffs = {};
    for (const id of ['vesper-wind', 'halde-shipping', 'corran-cable']) {
      const g = new THREE.Group();
      const st = P.staff(); g.add(st);
      const bar = P.staffBar(); g.add(bar);
      const fOurs = P.staffFloat(MAT.ours, 11); g.add(fOurs);
      const fOurs2 = P.staffFloat(MAT.ours, 6); g.add(fOurs2);
      const fRival = P.staffFloat(id === 'corran-cable' ? MAT.meridian : MAT.abyssal, 10); g.add(fRival);
      const ghost = P.staffFloat(MAT.ghostOurs, 11); g.add(ghost); ghost.visible = false;
      const ghostR = P.staffFloat(MAT.ghostAbyssal, 10); g.add(ghostR); ghostR.visible = false;
      const sleeve = P.staffSleeve(MAT.ghostOurs); g.add(sleeve); sleeve.visible = false;
      const sleeveR = P.staffSleeve(MAT.ghostAbyssal); g.add(sleeveR); sleeveR.visible = false;
      const pennant = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([v3(0, 0, 0), v3(26, -7, 0), v3(0, -14, 0)]), new THREE.MeshStandardMaterial({ color: PALETTE.ours, side: THREE.DoubleSide }));
      pennant.geometry.setIndex([0, 1, 2]); pennant.geometry.computeVertexNormals(); pennant.visible = false; g.add(pennant);
      const [x, z] = ANCHOR[{ 'vesper-wind': 'vesperStaff', 'halde-shipping': 'haldeStaff', 'corran-cable': 'corranStaff' }[id]];
      g.position.set(x, 0, z);
      g.scale.setScalar(1.6);
      this.root.add(g);
      this.staffs[id] = { g, bar, fOurs, fOurs2, fRival, ghost, ghostR, sleeve, sleeveR, pennant };
      this.pick(g, { kind: 'contract', id });
    }
  }

  _fairway() {
    this.fairway = []; this.fairwayGhost = [];
    for (let i = 0; i < 16; i++) {
      const b = P.buoy('fairway'); b.scale.setScalar(2.2); this.root.add(b); this.fairway.push(b);
      const g = P.buoy('ghost'); g.scale.setScalar(2.2); g.visible = false; this.preview.add(g); this.fairwayGhost.push(g);
      this.pick(b, { kind: 'money' });
    }
  }
  fairwayPos(i) { return [ANCHOR.fairway0[0] + ANCHOR.fairwayStep[0] * i, ANCHOR.fairway0[1] + ANCHOR.fairwayStep[1] * i]; }

  // where a client's hull sits: on its approach line one buoy per month out, docked at the staff once won,
  // and sailing for the rival's port once lost
  shipPose(v, c) {
    const st = v.staffs[c.id]; if (!st) return null;
    if (c.status === 'lost' || c.status === 'lapsed') {
      const port = st.rival?.id === 'meridian' ? ANCHOR.meridianBase : ANCHOR.abyssalPort;
      const k = 0.4, x = st.at[0] + (port[0] - st.at[0]) * k, z = st.at[1] + (port[1] - st.at[1]) * k;
      return { x, z, rot: -Math.atan2(port[1] - st.at[1], port[0] - st.at[0]), lost: true, from: st.at };
    }
    const ap = ANCHOR.approach[c.id] || st.approach || { dir: [0.3, -1], step: 260 };
    const left = Math.max(0, c.turnsLeft ?? 0);
    const d = c.status === 'won' ? 0.55 : left + 0.75;
    return { x: st.at[0] + ap.dir[0] * ap.step * d + (c.status === 'won' ? 60 : 0), z: st.at[1] + ap.dir[1] * ap.step * d, rot: -Math.atan2(-ap.dir[1], -ap.dir[0]) };
  }
  staffY(st, a) { return Math.max(0, Math.min(1, (a - st.lo) / (st.hi - st.lo))) * P.STAFF.H; }

  // ------------------------------------------------------------ update from a view
  apply(v, t = 0) {
    this.view = v;
    // our vessels (hulls the company does not have are put away)
    const have = new Set(v.fleet.map(f => f.id));
    for (const [id, m] of Object.entries(this.vessels)) m.visible = have.has(id) && v.fleet.find(f => f.id === id).place !== 'lost';
    for (const [id, m] of Object.entries(this.extraVessels)) m.visible = have.has(id);
    for (const [id, a] of Object.entries(this.extraAuvs)) { a.glow.visible = a.fl.visible = have.has(id); }
    if (!have.has('gliders')) this.gliders.visible = false; else this.gliders.visible = true;
    if (!have.has('auv-3')) { this.skuaGlow.visible = false; this.skuaFloat.visible = false; }
    for (const f of v.fleet) {
      if (f.kind === 'vessel') {
        const m = this.vessels[f.id] || this._extraVessel(f.id);
        m.position.set(f.pos[0], f.place === 'drydock' ? 9.5 : 0, f.pos[1]);
        m.rotation.y = -(f.heading || 0);
        if (f.place === 'drydock') m.rotation.y = 0;
        m.userData.view = f;
        // AUVs aboard
        const aboard = v.auvsAboard[f.id] || 0;
        let k = 0; m.traverse(o => { if (o.userData.isAuvSlot) o.visible = k++ < aboard; });
      } else if (f.kind === 'auv' && f.id !== 'auv-3' && f.place === 'dive') {
        const a = this._extraAuv(f.id);
        a.glow.position.set(f.pos[0], 2, f.pos[1]); a.fl.position.set(f.pos[0] + 30, 0, f.pos[1] + 10); a.fl.userData.view = f;
      } else if (f.id === 'auv-3') {
        const lost = f.place === 'lost';
        this.skuaGlow.visible = !lost && f.place === 'dive';
        this.skuaFloat.visible = !lost;
        if (f.pos) { this.skuaGlow.position.set(f.pos[0], 2, f.pos[1]); this.skuaFloat.position.set(f.pos[0] + 30, 0, f.pos[1] + 10); }
        this.skuaFloat.userData.view = f;
      } else if (f.kind === 'swarm') {
        this.gliders.userData.view = f;
        this.gliders.children.forEach((g, i) => {
          const a = i * 2.39996, r = 60 + 34 * Math.sqrt(i);
          g.position.set(f.pos[0] + Math.cos(a) * r, 0.6, f.pos[1] + Math.sin(a) * r * 0.7);
          g.rotation.y = -f.heading + Math.sin(i) * 0.3;
        });
      }
    }
    this._wakes(v);
    // rivals
    for (const s of Object.values(this.rivalShips)) s.visible = false;
    for (const rs of v.rivalShips) {
      const m = this.rivalShips[rs.id]; if (!m) continue;
      m.visible = true; m.position.set(rs.pos[0], 0, rs.pos[1]); m.rotation.y = -rs.heading; m.userData.view = rs;
    }
    // contracts: client approach lines, staffs, turbines
    for (const S of Object.values(this.staffs)) S.g.visible = false;
    for (const sh of Object.values(this.clientShips)) sh.visible = false;
    for (const arr of Object.values(this.deadlineBuoys)) arr.forEach(b => { b.visible = false; });
    while (this.clientWakes.children.length) { const c = this.clientWakes.children.pop(); c.geometry.dispose(); c.material.dispose(); }
    for (const c of v.contracts) {
      const st = v.staffs[c.id];
      if (!st) continue;
      if (!this.clientShips[c.id] && c.id === 'tidewatch-port') { this.clientShips[c.id] = this.pilotBoat; this.deadlineBuoys[c.id] = []; }
      if (!this.clientShips[c.id]) {
        const sh = P.containerShip(5 + Object.keys(this.clientShips).length); sh.scale.setScalar(SHIP); this.root.add(sh); this.clientShips[c.id] = sh; this.pick(sh, { kind: 'contract', id: c.id });
        const arr = []; for (let i = 0; i < 10; i++) { const b = P.buoy('client'); b.scale.setScalar(2.2); b.visible = false; this.root.add(b); arr.push(b); }
        this.deadlineBuoys[c.id] = arr;
      }
      if (!this.staffs[c.id]) this._extraStaff(c.id, st.at, st.rival?.id === 'meridian' ? MAT.meridian : MAT.abyssal);
      const ship = this.clientShips[c.id];
      const ap = ANCHOR.approach[c.id] || st.approach || { dir: [0.3, -1], step: 260 };
      const left = Math.max(0, c.turnsLeft ?? 0);
      const done = c.status === 'won' || c.status === 'lost' || c.status === 'lapsed';
      const buoys = this.deadlineBuoys[c.id];
      buoys.forEach((b, i) => {
        b.visible = !done && i < left;
        b.position.set(st.at[0] + ap.dir[0] * ap.step * (i + 1), 0, st.at[1] + ap.dir[1] * ap.step * (i + 1));
        b.userData.turn = v.turn + i + 1;
      });
      const pose = this.shipPose(v, c);
      if (buoys.length && pose) { ship.position.set(pose.x, 0, pose.z); ship.rotation.y = pose.rot; }
      if (pose && pose.lost) {
        const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push([pose.from[0] + (pose.x - pose.from[0]) * t, pose.from[1] + (pose.z - pose.from[1]) * t]); }
        this.clientWakes.add(P.ribbon(pts, 9, '#ffffff', 0.55), P.ribbon(pts, 3, '#7a3c92', 0.85));
      }
      ship.userData.view = c;
      const S = this.staffs[c.id];
      S.g.visible = !st.hidden; ship.visible = true;
      S.bar.position.y = this.staffY(st, st.bar);
      S.fOurs.position.set(0, this.staffY(st, st.ours[0].v), 0);
      S.fOurs2.visible = st.ours.length > 1;
      if (st.ours[1]) S.fOurs2.position.set(-1, this.staffY(st, st.ours[1].v), 7);
      S.fRival.visible = !!st.rival;
      if (st.rival) S.fRival.position.set(0, this.staffY(st, st.rival.v), -9);
      S.g.userData.view = { contract: c, staff: st };
      S.pennant.visible = c.status === 'won' || c.status === 'lost';
      S.pennant.material.color.copy(c.status === 'won' ? PALETTE.ours : PALETTE.abyssal);
      S.pennant.position.set(1.5, P.STAFF.H + 16, 0);
    }
    const vw = v.contracts.find(c => c.id === 'vesper-wind');
    this.setTurbines(vw ? vw.status : (v.contracts.find(c => c.id === 'vesper-maint') ? 'won' : 'bidding'), this._mixed());
    // the shipping lane keeps moving
    this.laneShip.position.set(ANCHOR.laneShips[0][0], 0, ANCHOR.laneShips[0][1]); this.laneShip.rotation.y = Math.PI / 2 - 0.16;
    // GPU: hall panes and rented containers
    this._gpu(v.gpu);
    // money: the fairway (one buoy per month of runway)
    const rw = v.company.runway;
    this.fairway.forEach((b, i) => {
      const [x, z] = this.fairwayPos(i);
      b.position.set(x, 0, z);
      b.visible = i < Math.floor(rw + 0.001) || (i < rw && rw - i > 0.25);
      const part = Math.max(0, Math.min(1, rw - i));
      b.scale.setScalar(2.2 * (part >= 1 ? 1 : 0.6 + 0.4 * part));
      b.userData.index = i;
    });
    // progression: the Ember boom stands across the approach while the ridge is locked; it is hauled aside when it opens
    this.gate.visible = true;
    if (this.gateHold == null) this.setGate(v.regions.ember.unlocked ? 1 : 0);
  }

  // the month in motion: hulls and floats slide from one view to the next
  tweenView(a, b, t) {
    const side = t < 0.5 ? a : b;
    if (this._tweenSide !== side) { this._tweenSide = side; this.apply(side); }
    const lerp = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    for (const fb of b.fleet) {
      const fa = a.fleet.find(x => x.id === fb.id);
      if (!fa || !fa.pos || !fb.pos || fb.kind !== 'vessel') continue;
      const m = this.vessels[fb.id] || this.extraVessels[fb.id]; if (!m) continue;
      if (fa.place === 'drydock' || fb.place === 'drydock') continue; // leaves or enters the dock at the turn of the tide
      let p = lerp(fa.pos, fb.pos, t);
      const D = Math.hypot(fb.pos[0] - fa.pos[0], fb.pos[1] - fa.pos[1]);
      if (D > 1200) { // long passages bend north of the islands
        const w = [(fa.pos[0] + fb.pos[0]) / 2, Math.max(fa.pos[1], fb.pos[1]) + 0.25 * D];
        const u = 1 - t; p = [u * u * fa.pos[0] + 2 * u * t * w[0] + t * t * fb.pos[0], u * u * fa.pos[1] + 2 * u * t * w[1] + t * t * fb.pos[1]];
      }
      m.position.x = p[0]; m.position.z = p[1];
      if (fa.place !== 'drydock' && fb.place !== 'drydock') m.position.y = 0;
      else m.position.y = (fa.place === 'drydock' ? 9.5 * (1 - t) : 0) + (fb.place === 'drydock' ? 9.5 * t : 0);
      const hd = Math.atan2(fb.pos[1] - fa.pos[1], fb.pos[0] - fa.pos[0]);
      if (Math.hypot(fb.pos[0] - fa.pos[0], fb.pos[1] - fa.pos[1]) > 200 && t > 0.02 && t < 0.98) m.rotation.y = -hd;
    }
    for (const rb of b.rivalShips) {
      const ra = a.rivalShips.find(x => x.id === rb.id);
      const m = this.rivalShips[rb.id]; if (!m) continue;
      if (!ra) { m.visible = t > 0.3; const k = Math.min(1, (t - 0.3) / 0.7); m.position.set(rb.pos[0] + 900 * (1 - k), 0, rb.pos[1] + 600 * (1 - k)); continue; }
      const p = lerp(ra.pos, rb.pos, t); m.position.x = p[0]; m.position.z = p[1];
    }
    for (const [id, S] of Object.entries(this.staffs)) {
      const sa = a.staffs[id], sb = b.staffs[id]; if (!sa || !sb) continue;
      S.fOurs.position.y = this.staffY(sb, sa.ours[0].v + (sb.ours[0].v - sa.ours[0].v) * t);
      if (sa.ours[1] && sb.ours[1]) S.fOurs2.position.y = this.staffY(sb, sa.ours[1].v + (sb.ours[1].v - sa.ours[1].v) * t);
      if (sa.rival && sb.rival) S.fRival.position.y = this.staffY(sb, sa.rival.v + (sb.rival.v - sa.rival.v) * t);
    }
    // client hulls sail their part of the month: one buoy closer, into the dock, or away to a rival
    for (const cb of b.contracts) {
      const ca = a.contracts.find(x => x.id === cb.id); const ship = this.clientShips[cb.id];
      if (!ca || !ship || !a.staffs[cb.id] || !b.staffs[cb.id] || !this.deadlineBuoys[cb.id]?.length) continue;
      const pa = this.shipPose(a, ca), pb = this.shipPose(b, cb); if (!pa || !pb) continue;
      ship.visible = true;
      ship.position.x = pa.x + (pb.x - pa.x) * t; ship.position.z = pa.z + (pb.z - pa.z) * t;
      ship.rotation.y = t > 0.5 ? pb.rot : pa.rot;
    }
    // the fairway: buoys rise one by one as months of runway are added, and sink as they are spent
    const rw = a.company.runway + (b.company.runway - a.company.runway) * t;
    this.fairway.forEach((bu, i) => {
      const part = Math.max(0, Math.min(1, rw - i));
      bu.visible = part > 0.02;
      bu.position.y = -10 * (1 - Math.min(1, part * 1.25));
    });
  }

  setTurbines(status, mixed = null) {
    const built = status === 'won' || status === 'lost';
    this.turbines.forEach((t, i) => {
      const owner = status === 'won' ? ((mixed && i >= this.turbines.length - mixed.partner) ? 'tidewright' : 'ours') : status === 'lost' ? 'abyssal' : null;
      this.paintTurbine(t, owner, built ? 'built' : 'ghost');
    });
    this.turbinesSpin = built;
  }

  _gpu(g, preview = false) {
    const panes = this.hall.userData.panes;
    const nOwned = Math.min(g.owned, panes.length);
    // allocation fills units in order: training, then serving, then idle
    const unitMat = (u) => u < g.training ? MAT.lampTrain : (u < g.training + g.inference ? MAT.lampServe : MAT.lampIdle);
    panes.forEach((p, i) => { p.material = i < nOwned ? unitMat(i) : MAT.lampIdle; p.visible = true; });
    // leased units: one container per 8 units
    const rented = g.leased + g.blockUnits;
    const nC = Math.ceil(rented / 8);
    this.containers.forEach((c, i) => {
      c.visible = i < nC;
      const u0 = g.owned + i * 8 + 4; // the container's middle unit decides its strip
      c.userData.strip.material = unitMat(u0);
      c.userData.block = i >= Math.ceil(g.leased / 8);
    });
    // owned units beyond the hall's own panes stand in built wings on the lots, one wing per cluster
    const nHall = panes.length;
    const built = Math.max(0, Math.floor((g.owned - nHall) / g.clusterUnits));
    const afford = this.view ? this.view.company.cash >= g.clusterPrice : true;
    this.lots.forEach((lot, i) => {
      const L = lot.userData;
      const isBuilt = i < built, isOrdered = !!g.cluster && i === built, isNext = i === built + (g.cluster ? 1 : 0);
      L.wing.visible = isBuilt || isOrdered;
      L.roof.visible = isBuilt || (isOrdered && g.cluster.installLeft <= 1);
      // the next lot: staked out in our yellow while we can pay for it, roped off in red and white when we cannot
      L.closed.visible = isNext && !afford;
      L.stakes.forEach(st => { st.visible = isNext || isOrdered; st.material = isNext && !afford ? MAT.red : MAT.ours; });
      const wp = L.roof.userData.panes || [];
      wp.forEach((p, k) => { p.material = isBuilt ? unitMat(nHall + i * g.clusterUnits + Math.floor(k * g.clusterUnits / wp.length)) : MAT.lampIdle; });
    });
    this.nextLot = this.lots[Math.min(this.lots.length - 1, built + (g.cluster ? 1 : 0))];
    this.clusterLot = g.cluster ? this.lots[Math.min(this.lots.length - 1, built)] : this.nextLot;
    this.ghostWing.visible = preview && !g.cluster;
    this.ghostWing.position.copy(this.nextLot.position);
  }

  _wakes(v) {
    while (this.wakes.children.length) { const c = this.wakes.children.pop(); c.geometry.dispose(); }
    const add = (pts, w, col, op) => { if (pts && pts.length > 2) this.wakes.add(P.ribbon(pts, w, col, op)); };
    for (const f of v.fleet) if (f.wake && f.kind === 'vessel') add(f.wake, 7, '#ffffff', 0.55);
    for (const rs of v.rivalShips) {
      if (!rs.wake) continue;
      add(rs.wake, 6, '#ffffff', 0.4);
      // their survey trail, in their colour
      add(rs.wake, 2.4, rs.rival === 'abyssal' ? '#7a3c92' : rs.rival === 'tidewright' ? '#f0634a' : '#8a99a8', 0.75);
    }
  }

  tick(time) {
    this.ripple.visible = this.hoverRing.visible;
    if (this.ripple.visible) {
      const ph = (time * 0.7) % 1;
      this.ripple.position.copy(this.hoverRing.position); this.ripple.position.y -= 0.1;
      this.ripple.scale.copy(this.hoverRing.scale).multiplyScalar(1 + 0.45 * ph);
      this.ripple.material.opacity = 0.65 * (1 - ph);
    }
    for (const t of this.turbines) if (t.userData.rotor) t.userData.rotor.rotation.x = this.turbinesSpin ? time * 0.9 : 0.3;
    for (const f of Object.values(this.grips)) if (f.visible) f.userData.pen.rotation.y = Math.sin(time * 2.1) * 0.25;
    for (const p of this.plumes) p.children.forEach((s, i) => { s.position.y = 40 + (i / 8) * 320 + Math.sin(time * 0.3 + i) * 6; });
    if (this.skuaGlow.visible) this.skuaGlow.material.opacity = 0.55 + 0.25 * Math.sin(time * 2.2);
  }
}
