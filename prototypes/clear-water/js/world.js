// The world renderer: sky, sea and land, plus the scene graph the props live in.
import * as THREE from 'three';
import { WORLD, REGION_ORDER, regionWeights, heightAt } from './basin.js';
import { N as KN } from './knowledge.js';
import { SKY_VERT, SKY_FRAG, WATER_VERT, WATER_FRAG, LAND_VERT, LAND_FRAG } from './shaders.js';

export const PALETTE = {
  ours: new THREE.Color('#f6c21c'),        // AUV yellow
  oursDeep: new THREE.Color('#d99a00'),
  abyssal: new THREE.Color('#5b2a6e'),     // aubergine
  tidewright: new THREE.Color('#f0634a'),  // coral
  meridian: new THREE.Color('#6f7f8e'),    // state slate
  client: new THREE.Color('#f4f6f8'),
  hull: new THREE.Color('#f7f7f4'),
};

const HN = 640; // height map resolution

export class World {
  constructor(canvas, { w, h, dpr = 1 }) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, w / h, 2, 40000);
    this.clock = 0;

    // shared atmosphere uniforms
    const sun = new THREE.Vector3(0.52, 0.62, -0.30).normalize();
    this.common = {
      uSunDir: { value: sun },
      uSunCol: { value: new THREE.Color(1.0, 0.94, 0.84).multiplyScalar(1.55) },
      uCloudT: { value: 0 },
      uCloudCover: { value: 0.40 },
      uFogCol: { value: new THREE.Color(0.50, 0.68, 0.92) },
      uFogDensity: { value: 1 / 30000 },
      uZenith: { value: new THREE.Color(0.018, 0.13, 0.62) },
      uHorizon: { value: new THREE.Color(0.33, 0.58, 0.92) },
      uStreak: { value: 0 },
    };
    this.scene.fog = new THREE.FogExp2(this.common.uFogCol.value.clone(), 1 / 36000);

    this._buildHeight();
    this._buildSky();
    this._buildWater();
    this._buildLand();
    this._buildLights();
  }

  _buildHeight() {
    const n = HN, data = new Float32Array(n * n);
    const half = new Uint16Array(n * n * 4);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = WORLD.x0 + (i + 0.5) / n * WORLD.w, z = WORLD.z0 + (j + 0.5) / n * WORLD.d;
      const h = heightAt(x, z);
      data[j * n + i] = h;
      let em = 0;
      if (z < -5000) em = regionWeights(x, z).ember;
      const q = (j * n + i) * 4;
      half[q] = THREE.DataUtils.toHalfFloat(h);
      half[q + 1] = 0;
      half[q + 2] = THREE.DataUtils.toHalfFloat(em);
      half[q + 3] = THREE.DataUtils.toHalfFloat(1);
    }
    this.heightData = data; this.HN = n;
    const tex = new THREE.DataTexture(half, n, n, THREE.RGBAFormat, THREE.HalfFloatType);
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    this.heightTex = tex;
    // region weights
    const rn = KN, rd = new Uint8Array(rn * rn * 4);
    for (let j = 0; j < rn; j++) for (let i = 0; i < rn; i++) {
      const x = WORLD.x0 + (i + 0.5) / rn * WORLD.w, z = WORLD.z0 + (j + 0.5) / rn * WORLD.d;
      const w = regionWeights(x, z);
      const q = (j * rn + i) * 4;
      rd[q] = 255 * w.shelf; rd[q + 1] = 255 * w.halde; rd[q + 2] = 255 * w.vesper; rd[q + 3] = 255 * w.corran;
    }
    const rt = new THREE.DataTexture(rd, rn, rn, THREE.RGBAFormat);
    rt.magFilter = THREE.LinearFilter; rt.minFilter = THREE.LinearFilter; rt.needsUpdate = true;
    this.regionTex = rt;
  }

  // bilinear height lookup from the baked map (cheap, matches the shader)
  heightAt(x, z) {
    const n = this.HN;
    const fx = (x - WORLD.x0) / WORLD.w * n - 0.5, fz = (z - WORLD.z0) / WORLD.d * n - 0.5;
    const i = Math.max(0, Math.min(n - 2, Math.floor(fx))), j = Math.max(0, Math.min(n - 2, Math.floor(fz)));
    const u = Math.max(0, Math.min(1, fx - i)), v = Math.max(0, Math.min(1, fz - j));
    const d = this.heightData;
    const a = d[j * n + i], b = d[j * n + i + 1], c = d[(j + 1) * n + i], e = d[(j + 1) * n + i + 1];
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + e * u) * v;
  }

  _buildSky() {
    const mat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG,
      uniforms: { ...this.common }, side: THREE.BackSide, depthWrite: false, depthTest: false,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(30000, 48, 24), mat);
    sky.renderOrder = -10; sky.frustumCulled = false;
    this.scene.add(sky);
    this.sky = sky;
  }

  _knowTex() {
    const t = new THREE.DataTexture(new Uint8Array(KN * KN * 4), KN, KN, THREE.RGBAFormat);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    return t;
  }

  _buildWater() {
    this.know = { A0: this._knowTex(), A1: this._knowTex(), B0: this._knowTex(), B1: this._knowTex(), C0: this._knowTex(), C1: this._knowTex() };
    const u = {
      ...this.common,
      uTime: { value: 0 },
      uHeight: { value: this.heightTex },
      uRegion: { value: this.regionTex },
      uKA0: { value: this.know.A0 }, uKA1: { value: this.know.A1 },
      uKB0: { value: this.know.B0 }, uKB1: { value: this.know.B1 },
      uKC0: { value: this.know.C0 }, uKC1: { value: this.know.C1 },
      uKnowMix: { value: 0 }, uFlood: { value: -1 }, uPencil: { value: 0 },
      uWorld: { value: new THREE.Vector4(WORLD.x0, WORLD.z0, 1 / WORLD.w, 1 / WORLD.d) },
      uHTex: { value: new THREE.Vector4(WORLD.w / HN, WORLD.d / HN, 0, 0) },
      uLens: { value: 0 },
      uAcc: { value: [0.7, 0.7, 0.7, 0.7, 0.7] },
      uGround: { value: [0.5, 0.5, 0.5, 0.5, 0.5] },
      uCurAcc: { value: [0.8, 0.8, 0.8, 0.8, 0.8] },
      uFresh: { value: 1 },
      uUnlocked: { value: [1, 1, 1, 1, 0] },
      uVivid: { value: 0.3 },
      uBioAcc: { value: 0.64 },
      uOurs: { value: PALETTE.ours.clone() },
      uRivalTint: { value: new THREE.Color(1, 1, 1) },
      uNoText: { value: 0 },
      uInk: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, uniforms: u });
    const geo = new THREE.PlaneGeometry(WORLD.w * 9, WORLD.d * 9, 1, 1);
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, mat);
    m.position.set((WORLD.x0 + WORLD.x1) / 2, 0, (WORLD.z0 + WORLD.z1) / 2);
    m.frustumCulled = false;
    m.renderOrder = 1;
    this.scene.add(m);
    this.water = m;
    this.wu = u;
  }

  _buildLand() {
    const nx = 420, nz = 490;
    const geo = new THREE.PlaneGeometry(WORLD.w, WORLD.d, nx, nz);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const ao = new Float32Array(pos.count);
    const cx = (WORLD.x0 + WORLD.x1) / 2, cz = (WORLD.z0 + WORLD.z1) / 2;
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k) + cx, z = pos.getZ(k) + cz;
      let h = this.heightAt(x, z);
      if (h < 0) h = Math.max(h, -12);
      pos.setY(k, h);
      const r = 60;
      const avg = (this.heightAt(x + r, z) + this.heightAt(x - r, z) + this.heightAt(x, z + r) + this.heightAt(x, z - r)) / 4;
      ao[k] = Math.max(0.45, Math.min(1, 1 - (avg - h) * 0.012));
    }
    geo.setAttribute('aAO', new THREE.BufferAttribute(ao, 1));
    geo.computeVertexNormals();
    const mat = new THREE.ShaderMaterial({ vertexShader: LAND_VERT, fragmentShader: LAND_FRAG, uniforms: { ...this.common, uLocked: { value: 0 } } });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(cx, 0, cz);
    m.receiveShadow = false;
    this.scene.add(m);
    this.land = m;
  }

  _buildLights() {
    const sunL = new THREE.DirectionalLight(0xfff1dc, 2.6);
    sunL.position.copy(this.common.uSunDir.value).multiplyScalar(3000);
    sunL.castShadow = true;
    sunL.shadow.mapSize.set(2048, 2048);
    const sc = sunL.shadow.camera;
    sc.left = -1000; sc.right = 1000; sc.top = 700; sc.bottom = -700; sc.near = 100; sc.far = 7000;
    sunL.shadow.bias = -0.0006; sunL.shadow.normalBias = 0.6;
    sunL.target.position.set(-100, 0, 640);
    sunL.position.set(-100 + 3000 * this.common.uSunDir.value.x, 3000 * this.common.uSunDir.value.y, 640 + 3000 * this.common.uSunDir.value.z);
    this.scene.add(sunL, sunL.target);
    this.sunLight = sunL;
    const hemi = new THREE.HemisphereLight(0xbfdcff, 0x6d8a7a, 1.05);
    this.scene.add(hemi);
    this.hemi = hemi;
  }

  setEnvironment() {
    // image-based light from our own sky, so hulls pick up blue sky and warm sun
    const pm = new THREE.PMREMGenerator(this.renderer);
    const s = new THREE.Scene();
    const skyMat = this.sky.material.clone();
    skyMat.uniforms = { ...this.common };
    const m = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.ShaderMaterial({
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
      fragmentShader: this.sky.material.fragmentShader.replace('uniform float uStreak;', 'uniform float uStreak;'),
      uniforms: { ...this.common }, side: THREE.BackSide,
    }));
    s.add(m);
    const rt = pm.fromScene(s, 0.02);
    this.scene.environment = rt.texture;
    this.scene.environmentIntensity = 0.55;
    pm.dispose();
  }

  uploadKnowledge(slot, k) {
    const set = (tex, arr) => { tex.image.data.set(arr); tex.needsUpdate = true; };
    set(this.know['A' + slot], k.A); set(this.know['B' + slot], k.B); set(this.know['C' + slot], k.C);
  }

  setRegionParams(p) {
    const u = this.wu;
    REGION_ORDER.forEach((id, i) => {
      u.uAcc.value[i] = p[id].seabedAcc;
      u.uGround.value[i] = p[id].grounded;
      u.uCurAcc.value[i] = p[id].currentsAcc;
      u.uUnlocked.value[i] = p[id].unlocked;
    });
    u.uVivid.value = p.shelf.vivid;
  }

  resize(w, h) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  render(dt) {
    this.wu.uTime.value = this.clock;
    this.renderer.render(this.scene, this.camera);
  }
}
