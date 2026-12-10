// FATHOM · The Model Room — the resin sea's top surface.
// The sea on the model is a sheet of cast resin poured to sea level over the plaster. The colour of the
// water comes from the relief shader (depth seen through resin); this sheet adds what a polished pour
// does in a daylit room: a faint fresnel sheen, the windows' light, and a sun glint.
import * as THREE from 'three';
import { TABLE_W, TABLE_D } from './terrain.js';

export function createResinTop() {
  const geo = new THREE.PlaneGeometry(TABLE_W, TABLE_D, 1, 1); geo.rotateX(-Math.PI / 2);
  const U = {
    uSunDir: { value: new THREE.Vector3(-0.6, 0.4, 0.5).normalize() },
    uSunCol: { value: new THREE.Color(1, 0.96, 0.9) },
    uHall: { value: new THREE.Color(0xd9d4cb) },
    uSky: { value: new THREE.Color(0xf4f7fa) },
    uStrength: { value: 1.0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      uniform vec3 uSunDir, uSunCol, uHall, uSky; uniform float uStrength; varying vec3 vW;
      void main(){
        vec3 V = normalize(cameraPosition - vW);
        float c = clamp(V.y, 0.0, 1.0);
        float F = 0.035 + 0.965 * pow(1.0 - c, 5.0);
        vec3 R = reflect(-V, vec3(0.0, 1.0, 0.0));
        // the resin mirrors the hall: warm plaster low, the bright clerestory and ceiling higher up
        vec3 refl = mix(uHall, uSky, smoothstep(0.22, 0.55, R.y));
        float glint = pow(max(dot(R, uSunDir), 0.0), 900.0) * 3.0;
        // a polished arris: the pour's edge catches the light
        vec2 e = vec2(${(TABLE_W / 2).toFixed(4)}, ${(TABLE_D / 2).toFixed(4)}) - abs(vW.xz);
        float arris = 1.0 - smoothstep(0.0, 0.006, min(e.x, e.y));
        float a = clamp((F * 0.9 + 0.025) * uStrength + glint + arris * 0.35, 0.0, 1.0);
        gl_FragColor = vec4(refl + uSunCol * glint + arris * 0.2, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.0004; mesh.renderOrder = 2; mesh.name = 'resin-top';
  return { mesh, U };
}
