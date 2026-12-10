// FATHOM · The Model Room — the relief: one mesh, a mineral material that changes with what the company knows.
import * as THREE from 'three';
import { GW, GH, TABLE_W, TABLE_D } from './terrain.js';
import { sampleH } from './carving.js';
import { BASE_Y } from './hall.js';

export const PAL = {
  raw: 0xd2ccc0,      // cast skin of uncut stock: warm, matte
  rough: 0xe9e5dc,    // roughed-out estimate: chalk white
  finish: 0xf3f2ee,   // finished, measured: cool satin white
  sand: 0xe2d6bd, gravel: 0xb4b2ab, rock: 0x91949a, mud: 0xb3a797,
  land: 0xa69d8e,     // honed limestone in stacked layers: land is not our product
  graphite: 0x55575c,
  cobalt: 0x2f5cff, green: 0x10a86a, white: 0xfff7ea, black: 0x16171a,
};

const VSEG = 512, HSEG = 320;

function dataTex(data, type = THREE.UnsignedByteType, format = THREE.RGBAFormat, filter = THREE.LinearFilter) {
  const t = new THREE.DataTexture(data, GW, GH, format, type);
  t.magFilter = filter; t.minFilter = filter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.generateMipmaps = false; t.needsUpdate = true; t.colorSpace = THREE.NoColorSpace;
  return t;
}

export function createRelief(statics) {
  const geo = new THREE.PlaneGeometry(TABLE_W, TABLE_D, VSEG, HSEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const baseXZ = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) { baseXZ[i * 2] = pos.getX(i); baseXZ[i * 2 + 1] = pos.getZ(i); }
  const hOld = new Float32Array(pos.count), hNew = new Float32Array(pos.count);

  const tCls = dataTex(statics.cls), tInfo = dataTex(statics.info);
  const priorHalf = new Uint16Array(statics.prior.length); for (let i = 0; i < priorHalf.length; i++) priorHalf[i] = THREE.DataUtils.toHalfFloat(statics.prior[i]);
  const tPrior = dataTex(priorHalf, THREE.HalfFloatType, THREE.RedFormat, THREE.LinearFilter);
  const blank = new Uint8Array(GW * GH * 4);
  const tNrmA = dataTex(new Uint8Array(GW * GH * 4)), tNrmB = dataTex(new Uint8Array(GW * GH * 4));
  const tStA = dataTex(new Uint8Array(GW * GH * 4)), tStB = dataTex(new Uint8Array(GW * GH * 4));
  const tProj = dataTex(blank.slice());
  const flowCanvas = document.createElement('canvas'); flowCanvas.width = 2048; flowCanvas.height = 1280;
  const tFlow = new THREE.CanvasTexture(flowCanvas); tFlow.colorSpace = THREE.NoColorSpace; tFlow.generateMipmaps = true; tFlow.minFilter = THREE.LinearMipmapLinearFilter; tFlow.anisotropy = 4;
  const textCanvas = document.createElement('canvas'); textCanvas.width = 2048; textCanvas.height = 1280;
  const tText = new THREE.CanvasTexture(textCanvas); tText.colorSpace = THREE.NoColorSpace; tText.generateMipmaps = true; tText.minFilter = THREE.LinearMipmapLinearFilter;

  const U = {
    tNrmA: { value: tNrmA }, tNrmB: { value: tNrmB }, tStA: { value: tStA }, tStB: { value: tStB },
    tCls: { value: tCls }, tInfo: { value: tInfo }, tPrior: { value: tPrior }, tProj: { value: tProj }, tFlow: { value: tFlow }, tText: { value: tText },
    uSweep: { value: 99 }, uTable: { value: new THREE.Vector2(TABLE_W, TABLE_D) },
    uToolSp: { value: 0.014 }, uHatchSp: { value: 0.008 },
    uProj: { value: new THREE.Vector4(0, 0, 0, 0) },      // x cobalt lines, y B hatch, z green cores, w footprint
    uFlow: { value: new THREE.Vector4(0.8, 0, 0, 0) },     // x Tidewatch strength, y Halde dimming, z Halde green, w time
    uText: { value: 1 }, uLightDir: { value: new THREE.Vector2(0.002, 0) },
    uPrior: { value: 1 },
    uAbs: { value: new THREE.Vector3(16.0, 9.2, 7.2) },          // cast resin: absorption per metre of depth (r, g, b)
    uScat: { value: new THREE.Color(0x285868) },                  // what deep resin glows with
    uResin: { value: new THREE.Color(0xe4f1f0) },                 // the resin's own faint tint at zero depth
    uLocked: { value: 1 },                                        // Ember Ridge still locked (frosted resin)
    uFresh: { value: 0 },                                         // fresh-cut white behind the gantry
    cRaw: { value: new THREE.Color(PAL.raw) }, cRough: { value: new THREE.Color(PAL.rough) }, cFinish: { value: new THREE.Color(PAL.finish) },
    cSand: { value: new THREE.Color(PAL.sand) }, cGravel: { value: new THREE.Color(PAL.gravel) }, cRock: { value: new THREE.Color(PAL.rock) }, cMud: { value: new THREE.Color(PAL.mud) },
    cLand: { value: new THREE.Color(PAL.land) }, cGraphite: { value: new THREE.Color(PAL.graphite) },
    cCobalt: { value: new THREE.Color(PAL.cobalt) }, cGreen: { value: new THREE.Color(PAL.green) }, cWhite: { value: new THREE.Color(PAL.white) },
  };

  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTab;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTab = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vTab;
uniform sampler2D tNrmA, tNrmB, tStA, tStB, tCls, tInfo, tPrior, tProj, tFlow, tText;
uniform float uSweep, uToolSp, uHatchSp, uText, uPrior, uLocked, uFresh;
uniform vec3 uAbs, uScat, uResin;
uniform vec2 uTable, uLightDir;
uniform vec4 uProj, uFlow;
uniform vec3 cRaw, cRough, cFinish, cSand, cGravel, cRock, cMud, cLand, cGraphite, cCobalt, cGreen, cWhite;
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(hash12(i), hash12(i+vec2(1,0)), u.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), u.x), u.y); }
float aaLine(float x, float w){ float fw = max(fwidth(x), 1e-5); float d = abs(fract(x + 0.5) - 0.5); return 1.0 - smoothstep(w*fw, (w+1.0)*fw, d); }
vec3 gNrmW; float gAO; vec4 gSt; vec4 gInfo; vec2 gUV; vec3 gGlow; vec3 gGlowSea;
`)
      .replace('#include <color_fragment>', `#include <color_fragment>
gUV = vec2(vTab.x / uTable.x + 0.5, 0.5 - vTab.z / uTable.y);
float sw = step(vTab.x, uSweep);   // behind the gantry: the new cut
vec4 nA = texture2D(tNrmA, gUV), nB = texture2D(tNrmB, gUV);
vec4 nn = mix(nA, nB, sw);
gSt = mix(texture2D(tStA, gUV), texture2D(tStB, gUV), sw);
gInfo = texture2D(tInfo, gUV);
gAO = nn.b;
vec2 nxz = nn.rg * 2.0 - 1.0;
gNrmW = normalize(vec3(nxz.x, sqrt(max(0.0, 1.0 - dot(nxz, nxz))), nxz.y));
float land = gInfo.g;
float meas = gSt.r, clsd = gSt.g, modl = gSt.b, prov = gSt.a;
float raw = clamp(1.0 - meas - modl, 0.0, 1.0);
vec4 cw = texture2D(tCls, gUV);
// stone inlay: crisp class borders, gravel speckle
float spk = mix(0.5, vnoise(vTab.xz * 900.0), 1.0 - smoothstep(0.0005, 0.0016, fwidth(vTab.x)));
vec3 inlay = cSand * cw.r + cGravel * cw.g * (0.82 + 0.36 * spk) + cRock * cw.b * (0.9 + 0.2 * mix(0.5, vnoise(vTab.xz * 300.0), 1.0 - smoothstep(0.0015, 0.004, fwidth(vTab.x)))) + cMud * cw.a;
inlay /= max(0.001, cw.r + cw.g + cw.b + cw.a);
vec3 tideInlay = mix(inlay, cGreen, 0.38);
inlay = mix(inlay, tideInlay, prov);
vec3 finish = mix(cFinish, inlay, smoothstep(0.35, 0.65, clsd));
// raw stock skin: mottled, pitted
float mott = vnoise(vTab.xz * 18.0) * 0.6 + vnoise(vTab.xz * 61.0) * 0.4;
float pit = smoothstep(0.86, 0.95, vnoise(vTab.xz * 520.0));
float pitFade = 1.0 - smoothstep(0.0012, 0.0035, fwidth(vTab.x));
vec3 rawC = cRaw * (0.94 + 0.1 * mott) * (1.0 - 0.18 * pit * pitFade);
// scribed prior contours on raw stock
float pd = texture2D(tPrior, gUV).r * 1.0;  // metres of relief depth
float dep = pow(max(pd, 0.0) / 0.00134, 1.0 / 0.62);
float lvl = dep < 200.0 ? dep / 50.0 : (dep < 1000.0 ? 4.0 + (dep - 200.0) / 200.0 : 8.0 + (dep - 1000.0) / 1000.0);
float scribe = aaLine(lvl, 0.35) * (dep > 8.0 ? 1.0 : 0.0) * uPrior;
rawC = mix(rawC, cGraphite, scribe * 0.42);
vec3 col = rawC * raw + cRough * modl + finish * meas;
// fresh-cut stone right behind the gantry: bright, then it settles
{ float fresh = max(0.0, texture2D(tStB, gUV).r - texture2D(tStA, gUV).r);   // only what this month measured
  col = mix(col, vec3(1.0), uFresh * smoothstep(0.02, 0.2, fresh) * step(vTab.x, uSweep) * smoothstep(uSweep - 0.6, uSweep, vTab.x) * 0.85); }
col = mix(col, cLand * (0.94 + 0.1 * vnoise(vTab.xz * 140.0)), land);
// ---- the sea: a sheet of cast resin poured to sea level over the plaster ----
float wd = max(0.0, -vTab.y) * (1.0 - land);
float inSea = smoothstep(0.0, 0.0012, wd);
vec3 Tr = exp(-wd * uAbs);
col = col * mix(vec3(1.0), uResin * Tr, inSea) + uScat * (1.0 - Tr) * inSea * 0.9;
gGlowSea = uScat * (1.0 - Tr) * inSea * 0.16;
// Ember Ridge under a frosted pour while it is locked
float emb = step(4.5, gInfo.r * 255.0 / 36.0) * step(gInfo.r * 255.0 / 36.0, 5.5) * uLocked;
col = mix(col, vec3(0.78, 0.84, 0.86), emb * 0.4 * inSea);
// names etched into the resin: dark fill over shallow water, pale fill over deep
if (uText > 0.5) {
  vec4 et = texture2D(tText, gUV);
  col = mix(col, vec3(0.9, 0.95, 0.96), et.b * 0.55);
  col = mix(col, vec3(0.03, 0.085, 0.115), et.r);
  col = mix(col, vec3(0.93, 0.97, 0.98), et.g * 0.9);
}
// ---- what the projectors throw: coloured light strong enough to read in daylight ----
{
  vec4 pj = texture2D(tProj, gUV);
  float tm = uFlow.w;
  vec3 cobD = vec3(0.07, 0.17, 0.85), grnD = vec3(0.02, 0.5, 0.26);
  float a1 = pj.r * uProj.x;                                     // A: new survey lines, routes
  float hatch = aaLine(dot(vTab.xz, vec2(0.574, 0.819)) / uHatchSp, 0.5);
  float a2 = hatch * pj.b * uProj.y;                             // B: the finer tool path on roughed ground
  float a3 = pj.g * uProj.z;                                     // C: Tidewright's cores
  float a4 = pj.a * uProj.w;                                     // the client's footprint
  vec4 fl = texture2D(tFlow, gUV);
  float dash = 0.75 + 0.25 * sin((fl.g - tm * 0.08) * 6.2832 * 3.0);
  float flow = fl.r * dash * uFlow.x * (1.0 - uFlow.y * fl.b);
  vec3 fc = mix(vec3(0.97, 0.99, 1.0), grnD, uFlow.z * fl.b);   // Tidewatch: fine pale current lines on the resin
  col = mix(col, cobD, clamp(a1 * 0.75, 0.0, 1.0));
  col = mix(col, cobD, clamp(a2 * 0.6, 0.0, 1.0));
  col = mix(col, grnD, clamp(a3 * 0.7, 0.0, 1.0));
  col = mix(col, vec3(1.0), clamp(a4 * 0.5, 0.0, 1.0));
  col = mix(col, fc, clamp(flow * 0.62, 0.0, 1.0));
  gGlow = cCobalt * (a1 * 0.6 + a2 * 0.4) + vec3(0.9, 0.95, 1.0) * flow * 0.12 * (1.0 - uFlow.z * fl.b) + cGreen * (a3 * 0.5 + flow * uFlow.z * fl.b * 0.3) + cWhite * a4 * 0.35;
}
diffuseColor.rgb = col;
`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(mix(0.93, 0.82, modl), mix(0.46, 0.38, clsd), meas);
roughnessFactor = mix(roughnessFactor, 0.55, land);
`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 nW = gNrmW;
  // tool-path ridges on roughed ground: spacing is what compute buys
  if (modl > 0.01) {
    float rg = gInfo.r * 255.0 / 36.0;
    float ang = rg < 1.5 ? 0.0 : (rg < 2.5 ? 1.65 : (rg < 3.5 ? 0.61 : (rg < 4.5 ? 1.57 : 0.9)));
    vec2 dir = vec2(cos(ang), sin(ang));
    float t = dot(vTab.xz, dir) / uToolSp + 0.6 * sin(dot(vTab.xz, vec2(-dir.y, dir.x)) * 9.0);
    float f = fract(t) - 0.5;
    float px = fwidth(t);
    float vis = 1.0 - smoothstep(0.22, 0.42, px);
    float slope = (2.0 * f) * 0.32 * vis * modl;
    nW = normalize(nW + vec3(dir.x, 0.0, dir.y) * slope);
  }
  // raw skin: pits and a faint orange-peel
  float bump = (vnoise(vTab.xz * 240.0) - 0.5) * 0.08 * raw * pitFade;
  nW = normalize(nW + vec3(bump, 0.0, -bump));
  normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
}
`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += gGlow + gGlowSea;
`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
{
  float ao = mix(1.0, gAO, 0.9);
  reflectedLight.indirectDiffuse *= ao;
  reflectedLight.indirectSpecular *= ao;
  reflectedLight.directDiffuse *= mix(1.0, ao, 0.35);
}
`);
    mat.userData.shader = sh;
  };
  mat.customProgramCacheKey = () => 'relief-v1';

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.name = 'relief';

  // the block's cut faces: the relief profile on top, the table below
  const skirtGeo = new THREE.BufferGeometry();
  const NS = 2 * (VSEG + HSEG);
  const sp = new Float32Array(NS * 2 * 3 * 2), suv = new Float32Array(NS * 2 * 2 * 2);
  skirtGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3)); skirtGeo.setAttribute('uv', new THREE.BufferAttribute(suv, 2));
  const border = [];
  for (let i = 0; i <= VSEG; i++) border.push([-TABLE_W / 2 + TABLE_W * i / VSEG, TABLE_D / 2]);
  for (let j = 1; j <= HSEG; j++) border.push([TABLE_W / 2, TABLE_D / 2 - TABLE_D * j / HSEG]);
  for (let i = 1; i <= VSEG; i++) border.push([TABLE_W / 2 - TABLE_W * i / VSEG, -TABLE_D / 2]);
  for (let j = 1; j < HSEG; j++) border.push([-TABLE_W / 2, -TABLE_D / 2 + TABLE_D * j / HSEG]);
  const idx = [];
  for (let q = 0; q < border.length; q++) { const a = q * 2, b = ((q + 1) % border.length) * 2; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const sp2 = new Float32Array(border.length * 2 * 3); skirtGeo.setAttribute('position', new THREE.BufferAttribute(sp2, 3));
  const su2 = new Float32Array(border.length * 2 * 2); skirtGeo.setAttribute('uv', new THREE.BufferAttribute(su2, 2));
  skirtGeo.setIndex(idx);
  let acc = 0;
  border.forEach(([x, z], q) => { if (q) acc += Math.hypot(x - border[q - 1][0], z - border[q - 1][1]); su2[q * 4] = acc; su2[q * 4 + 2] = acc; });
  const faceTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#ebe7df'; g.fillRect(0, 0, 64, 512);
    for (let y = 0; y < 512; y += 1) { const a = 0.025 * Math.sin(y * 0.21) + 0.02 * Math.sin(y * 0.047 + 1); g.fillStyle = a > 0 ? `rgba(255,255,255,${a})` : `rgba(120,110,95,${-a})`; g.fillRect(0, y, 64, 1); }
    for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(130,120,104,0.10)'; g.fillRect(0, 60 + k * 78, 64, 1); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const skirt = new THREE.Mesh(skirtGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, map: faceTex, roughness: 0.88, side: THREE.DoubleSide }));
  skirt.castShadow = true; skirt.receiveShadow = true; skirt.name = 'block-faces';
  function updateSkirt(H) {
    border.forEach(([x, z], q) => {
      const h = sampleH(H, x, z);
      sp2.set([x, h, z], q * 6); sp2.set([x, BASE_Y, z], q * 6 + 3);
      su2[q * 4 + 1] = (h - BASE_Y) * 1.0 / 0.36; su2[q * 4 + 3] = 0;
    });
    skirtGeo.attributes.position.needsUpdate = true; skirtGeo.attributes.uv.needsUpdate = true; skirtGeo.computeVertexNormals(); skirtGeo.computeBoundingSphere();
  }

  // the resin's cut face: where the block is sawn, the poured sea shows in section above the plaster
  const wsGeo = new THREE.BufferGeometry();
  const wsPos = new Float32Array(border.length * 2 * 3), wsCol = new Float32Array(border.length * 2 * 3);
  wsGeo.setAttribute('position', new THREE.BufferAttribute(wsPos, 3)); wsGeo.setAttribute('color', new THREE.BufferAttribute(wsCol, 3));
  wsGeo.setIndex(idx);
  // the pour was cast in layers, one per 500 m of depth: faint lines in the section
  const pourTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 1024);
    for (let d = 500; d < 6500; d += 500) { const hh = 0.00134 * Math.pow(d, 0.62); const y = Math.round(hh / 0.36 * 1024); g.fillStyle = 'rgba(255,255,255,1)'; g.fillRect(0, y - 2, 4, 1); g.fillStyle = 'rgba(150,160,165,1)'; g.fillRect(0, y - 1, 4, 1); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = THREE.RepeatWrapping; return t; })();
  const wsUv = new Float32Array(border.length * 2 * 2); wsGeo.setAttribute('uv', new THREE.BufferAttribute(wsUv, 2));
  const waterSkirt = new THREE.Mesh(wsGeo, new THREE.MeshPhysicalMaterial({ map: pourTex, vertexColors: true, roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide, emissive: 0x0b2b36, emissiveIntensity: 0.55 }));
  waterSkirt.receiveShadow = true; waterSkirt.name = 'resin-faces';
  const cTop = new THREE.Color(0x9cc2c4), cMid = new THREE.Color(0x4a7f8d), cDeep = new THREE.Color(0x24495a);
  const tmpC = new THREE.Color();
  function updateWaterSkirt(H) {
    border.forEach(([x, z], q) => {
      const h = sampleH(H, x, z); const sea = h < 0;
      wsPos.set([x, sea ? 0.0004 : h, z], q * 6); wsPos.set([x, h, z], q * 6 + 3);
      wsUv[q * 4] = 0; wsUv[q * 4 + 1] = 0; wsUv[q * 4 + 2] = 0; wsUv[q * 4 + 3] = Math.max(0, -h) / 0.36;
      const d = Math.min(1, Math.max(0, -h / 0.26));
      tmpC.copy(cTop).lerp(cMid, Math.min(1, d * 2.2)); wsCol.set([tmpC.r, tmpC.g, tmpC.b], q * 6);
      tmpC.copy(cMid).lerp(cDeep, Math.min(1, d * 1.6)); wsCol.set([tmpC.r, tmpC.g, tmpC.b], q * 6 + 3);
    });
    wsGeo.attributes.position.needsUpdate = true; wsGeo.attributes.color.needsUpdate = true; wsGeo.attributes.uv.needsUpdate = true; wsGeo.computeVertexNormals(); wsGeo.computeBoundingSphere();
  }

  const R = {
    mesh, skirt, waterSkirt, U, tProj, tFlow, flowCanvas, textCanvas, tText,
    surfA: null, surfB: null,
    setSurface(surf, immediate = true) {
      // surf: {H, nrm, st}
      if (immediate || !R.surfB) {
        R.surfA = surf; R.surfB = surf;
        tNrmA.image.data.set(surf.nrm); tNrmA.needsUpdate = true;
        tNrmB.image.data.set(surf.nrm); tNrmB.needsUpdate = true;
        tStA.image.data.set(surf.st); tStA.needsUpdate = true;
        tStB.image.data.set(surf.st); tStB.needsUpdate = true;
        for (let i = 0; i < pos.count; i++) { const h = sampleH(surf.H, baseXZ[i * 2], baseXZ[i * 2 + 1]); hOld[i] = h; hNew[i] = h; pos.setY(i, h); }
        pos.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); geo.computeBoundingBox();
        U.uSweep.value = 99; updateSkirt(surf.H); updateWaterSkirt(surf.H);
      } else {
        // stage a re-cut: old stays in A, new goes to B, the sweep reveals it
        R.surfA = R.surfB; R.surfB = surf;
        tNrmA.image.data.set(R.surfA.nrm); tNrmA.needsUpdate = true;
        tStA.image.data.set(R.surfA.st); tStA.needsUpdate = true;
        tNrmB.image.data.set(surf.nrm); tNrmB.needsUpdate = true;
        tStB.image.data.set(surf.st); tStB.needsUpdate = true;
        for (let i = 0; i < pos.count; i++) { hOld[i] = sampleH(R.surfA.H, baseXZ[i * 2], baseXZ[i * 2 + 1]); hNew[i] = sampleH(surf.H, baseXZ[i * 2], baseXZ[i * 2 + 1]); }
        R.setSweep(-99);
      }
    },
    setSweep(x) {
      U.uSweep.value = x;
      for (let i = 0; i < pos.count; i++) pos.setY(i, baseXZ[i * 2] <= x ? hNew[i] : hOld[i]);
      pos.needsUpdate = true; geo.computeVertexNormals();
    },
    heightAt(X, Z) { return sampleH(R.surfB.H, X, Z); },
  };
  return R;
}
