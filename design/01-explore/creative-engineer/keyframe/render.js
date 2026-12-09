// FATHOM · Resolve — raw WebGL2 renderer for the company's reconstruction of the basin.
// One mesh, four RGBA8 textures, one shader. Three epistemic states per pixel:
//   prior (plaster, smooth) · measured (crisp, depth-tinted, contoured) · predicted (stochastic samples)
import { WX, GW, GH, LIGHT, ZK, sampleField } from './world.js';

// ---------- tiny mat4 ----------
export const M4 = {
  mul(a, b) { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; },
  persp(fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2); const o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
  look(e, c, u) {
    const z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]); const x = norm(cross(u, z)); const y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
  },
  shift(sx, sy) { const o = new Float32Array(16); o[0] = o[5] = o[10] = o[15] = 1; o[12] = sx; o[13] = sy; return o; },
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };

const VS = `#version 300 es
in vec3 aPos;
uniform mat4 uMVP;
out vec2 vUv; out vec3 vW;
void main(){ vUv = vec2(aPos.x / ${WX.toFixed(3)}, aPos.y); vW = aPos; gl_Position = uMVP * vec4(aPos, 1.0); }`;

const FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vW;
uniform sampler2D T0, T1, T2, T3;
uniform vec3 uL;
uniform float uAcc, uTime, uSeed, uLens, uSamp;
uniform vec3 uBg; uniform vec3 uEye;
uniform vec2 uFc; uniform vec2 uFax; uniform vec2 uFh;   // commission frame: centre, axis (cos,sin), half extents
out vec4 frag;

float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }

// measured depth ramp: light, mineral, never neon
vec3 ramp(float d){
  // celadon on porcelain: pale grey-green in the shallows, cooling to slate in the deep
  vec3 c0 = vec3(0.92,0.93,0.87), c1 = vec3(0.86,0.91,0.86), c2 = vec3(0.78,0.875,0.85),
       c3 = vec3(0.68,0.805,0.805), c4 = vec3(0.60,0.74,0.78), c5 = vec3(0.54,0.68,0.75), c6 = vec3(0.48,0.62,0.70);
  float t = log2(max(d, 4.0));          // 2 (4 m) .. 12.6 (6200 m)
  if (t < 4.6) return mix(c0, c1, (t - 2.0) / 2.6);       // to 25 m
  if (t < 6.3) return mix(c1, c2, (t - 4.6) / 1.7);       // to 80 m
  if (t < 7.8) return mix(c2, c3, (t - 6.3) / 1.5);       // to 220 m
  if (t < 9.8) return mix(c3, c4, (t - 7.8) / 2.0);       // to 900 m
  if (t < 11.3) return mix(c4, c5, (t - 9.8) / 1.5);      // to 2500 m
  return mix(c5, c6, clamp((t - 11.3) / 1.3, 0.0, 1.0));
}
// seabed classes: sand, gravel, rock, mud
vec3 cls(float k){
  if (k < 0.5) return vec3(0.965,0.905,0.76);
  if (k < 1.5) return vec3(0.84,0.81,0.75);
  if (k < 2.5) return vec3(0.60,0.63,0.68);
  return vec3(0.80,0.83,0.75);
}

void main(){
  vec4 t0 = texture(T0, vUv), t1 = texture(T1, vUv), t2 = texture(T2, vUv), t3 = texture(T3, vUv);
  vec3 n = vec3(t0.xy * 2.0 - 1.0, 0.0); n.z = sqrt(max(0.0, 1.0 - dot(n.xy, n.xy)));
  float sh = t0.z, ao = t0.w;
  float covB = t1.x, covS = t1.y, land = t1.w;
  float reg = floor(t1.z * 255.0 / 32.0 + 0.01);
  float prov = floor(mod(t1.z * 255.0, 32.0) / 8.0 + 0.01);
  float lineId = mod(floor(t1.z * 255.0 + 0.5), 8.0);
  float depth = pow(max(-vW.z, 0.0) / ${ZK.toFixed(6)}, 1.0 / 0.62);   // smooth: from the interpolated surface
  float k = floor(t2.z * 255.0 / 64.0 + 0.01);
  float bias = step(0.5, mod(floor(t2.z * 255.0 / 32.0 + 0.01), 2.0));
  float nearD = t2.w;
  float known = t3.x;

  // light: sun (warm) + sky (cool, horizon-occluded)
  float ndl = dot(n, uL);
  float sun = clamp((ndl + 0.1) / 1.1, 0.0, 1.0) * mix(0.25, 1.0, sh);
  vec3 skyC = vec3(0.84, 0.88, 0.92), sunC = vec3(1.0, 0.98, 0.95);
  float skyV = mix(0.5, 1.0, ao);
  vec3 lightC = skyC * 0.62 * skyV + sunC * 0.50 * sun;
  float diff = sun;

  // visibility of the reconstruction: it thins out away from any measurement
  float e = min(min(vUv.x, 1.0 - vUv.x) * ${WX.toFixed(3)}, min(vUv.y, 1.0 - vUv.y));
  float edge = smoothstep(0.0, 0.06, e);
  float vis = smoothstep(0.02, 0.55, t3.z);
  vis = max(vis, t3.w * 0.38);                                  // Ember Ridge: a rumour, locked
  vis *= edge;

  // PRIOR: an underdrawing. Isolines of what altimetry suggests, a breath of form shading.
  vec3 ink = vec3(0.30, 0.37, 0.42);
  float pi_ = depth < 400.0 ? depth / 100.0 : (depth < 2400.0 ? depth / 300.0 : depth / 600.0);
  float pfw = fwidth(pi_);
  float pl = 1.0 - smoothstep(0.0, pfw * 1.25, abs(fract(pi_ - 0.5) - 0.5));
  float pM = depth / 1000.0; float pMfw = fwidth(pM);
  float plM = 1.0 - smoothstep(0.0, pMfw * 1.6, abs(fract(pM - 0.5) - 0.5));
  float crowd = clamp(1.5 - pfw * 5.0, 0.0, 1.0);
  vec3 paper = uBg;
  float sunNs = clamp((ndl + 0.1) / 1.1, 0.0, 1.0);
  vec3 form = vec3(0.97, 0.972, 0.966) * (skyC * 0.62 * mix(0.7, 1.0, ao) + sunC * 0.5 * sunNs);
  vec3 prior = mix(paper, form, 0.36 * vis);
  float lineA = (0.30 * pl * crowd + 0.30 * plM * clamp(1.4 - pMfw * 3.0, 0.0, 1.0)) * smoothstep(0.0, 0.25, vis + 0.08 * edge);
  prior = mix(prior, ink, lineA);

  // MEASURED: celadon relief, depth-tinted, hairline contours
  vec3 meas = ramp(depth) * (0.40 + 0.68 * lightC) * (1.0 + 0.03 * (lineId / 7.0 - 0.5));
  // a soft glaze: measured ground catches the light, the underdrawing never does
  vec3 V = normalize(uEye - vW); vec3 Hh = normalize(uL + V);
  meas += vec3(1.0, 0.99, 0.96) * pow(max(dot(n, Hh), 0.0), 36.0) * 0.16 * sh;
  float ci = depth < 300.0 ? depth / 25.0 : (depth < 2000.0 ? depth / 250.0 : depth / 1000.0);
  float fw = fwidth(ci);
  float cl = 1.0 - smoothstep(0.0, fw * 1.3, abs(fract(ci - 0.5) - 0.5));
  meas = mix(meas, meas * vec3(0.80, 0.85, 0.88), 0.5 * cl * clamp(1.5 - fw * 4.0, 0.0, 1.0));
  // caustics: only on measured shallows (shallow + known = where foundations can go)
  float cz = smoothstep(40.0, 12.0, depth);
  if (cz > 0.0) {
    vec2 q = vW.xy * 150.0;
    float c = 0.0;
    for (int i = 0; i < 3; i++) {
      q = vec2(q.x + 0.9 * sin(q.y * 0.71 + uTime * 0.6 + float(i)), q.y + 0.9 * sin(q.x * 0.63 - uTime * 0.5));
      c += abs(sin(q.x) * sin(q.y));
    }
    c = pow(1.0 - c / 3.0, 5.0);
    meas += vec3(0.95, 1.0, 0.96) * c * 0.30 * cz * sh;
  }
  // looking through water: deeper floor sits behind more pale water
  float colm = clamp(-vW.z / 0.2, 0.0, 1.0);
  meas = mix(meas, vec3(0.85, 0.895, 0.905), 0.22 * colm);

  vec3 col = mix(prior, meas, covB * smoothstep(0.0, 0.05, e));
  float seam = covB * (1.0 - covB) * 4.0;
  col *= 1.0 - 0.08 * seam;
  vec3 plaster = form;

  // commission frame: inside it, Bedrock's seabed classification is rendered
  vec2 fd = vW.xy - uFc; vec2 fl = vec2(dot(fd, uFax), dot(fd, vec2(-uFax.y, uFax.x)));
  float inF = step(abs(fl.x), uFh.x) * step(abs(fl.y), uFh.y) * uLens;
  if (inF > 0.5 && land < 0.5) {
    // measured seabed: the true class. Elsewhere: one sample from the model per pixel.
    float cell = 2.0;
    vec2 g = floor(gl_FragCoord.xy / cell);
    float r1 = h12(g + uSeed), r2 = h12(g * 1.37 + uSeed + 7.1);
    // compute buys confidence near the data; far from any measurement it barely helps
    float pc = clamp(mix(0.50 + 0.15 * (uAcc - 0.74), 0.55 + (uAcc - 0.6) * 2.2, nearD), 0.0, 0.995);
    float pk = r1 < pc ? k : mod(k + 1.0 + floor(r2 * 3.0), 4.0);
    float kk = covS > 0.5 ? k : pk;
    vec3 sc = cls(kk);
    vec3 under = covB > 0.5 ? ramp(depth) : vec3(0.96);
    vec3 soft = mix(vec3(1.0), 0.4 + 0.66 * lightC, 0.7);       // pigment, lightly modelled
    vec3 seabed = mix(under, sc, covS > 0.5 ? 0.9 : 0.72) * soft;
    if (covS > 0.5) seabed *= 1.0 - 0.12 * cl;
    // unmeasured: the model's guess is dots on the underdrawing. One dot per sample:
    // compute sets how many dots there are, nearness to data sets how often they are right
    float dens = clamp((0.15 + 0.8 * uSamp) * (0.72 + 0.28 * nearD), 0.0, 0.95);
    if (covB < 0.5 && covS < 0.5) seabed = mix(prior, seabed, step(h12(g * 0.73 + 4.0), dens));
    col = seabed;
    if (prov > 1.5 && covS > 0.5) col = mix(col, vec3(0.30, 0.42, 0.86), 0.16);
  } else if (prov > 0.5 && prov < 1.5) {
    col = mix(col, col * vec3(1.02, 0.97, 0.95), 0.3);
  }

  // land: calm, warm, flat; a single ink coastline
  vec3 landC = vec3(0.905, 0.895, 0.87) * (0.94 + 0.08 * diff);
  float lvis = smoothstep(0.0, 0.3, t3.z + 0.12) * edge;
  landC = mix(uBg, landC, lvis);
  col = mix(col, landC, land);
  float lw = fwidth(land);
  float coast = 1.0 - smoothstep(0.0, lw * 1.5 + 1e-4, abs(land - 0.5));
  col = mix(col, ink * 0.9, coast * 0.55 * lvis);
  if (max(vis, lvis * land) < 0.004 && covB < 0.01) discard;
  frag = vec4(col, 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

export function createRenderer(canvas, W, baked) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) throw new Error('WebGL2 not available');
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  const U = {}; for (const u of ['uMVP', 'T0', 'T1', 'T2', 'T3', 'uL', 'uBg', 'uEye', 'uAcc', 'uTime', 'uSeed', 'uFc', 'uFax', 'uFh', 'uLens', 'uSamp']) U[u] = gl.getUniformLocation(prog, u);

  // mesh
  const MX = 640, MY = 400;
  const pos = new Float32Array((MX + 1) * (MY + 1) * 3);
  const idx = new Uint32Array(MX * MY * 6);
  let q = 0; for (let j = 0; j < MY; j++) for (let i = 0; i < MX; i++) {
    const a = j * (MX + 1) + i, b = a + 1, c = a + MX + 1, d = c + 1;
    idx[q++] = a; idx[q++] = b; idx[q++] = d; idx[q++] = a; idx[q++] = d; idx[q++] = c;
  }
  const vbo = gl.createBuffer(), ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  const loc = gl.getAttribLocation(prog, 'aPos'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);

  const texs = [0, 1, 2, 3].map(() => gl.createTexture());
  function upload(b) {
    for (let j = 0; j <= MY; j++) for (let i = 0; i <= MX; i++) {
      const x = i / MX * WX, y = j / MY; const o = (j * (MX + 1) + i) * 3;
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = sampleField(b.Zd, x, y);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
    [b.tex0, b.tex1, b.tex2, b.tex3].forEach((data, t) => {
      gl.activeTexture(gl.TEXTURE0 + t); gl.bindTexture(gl.TEXTURE_2D, texs[t]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, GW, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      const filt = t === 2 ? gl.NEAREST : gl.LINEAR;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    });
  }
  upload(baked);

  const R = { gl, mvp: null, W: 0, H: 0, cam: null, upload, params: { acc: 0.74, seed: 1.0, lens: 1, time: 0, samp: 0.5 } };

  R.setCamera = function (cam) {
    R.cam = cam;
    const w = canvas.clientWidth, h = canvas.clientHeight; const dpr = cam.dpr || 1;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); R.W = w; R.H = h;
    const el = cam.el * Math.PI / 180, az = cam.az * Math.PI / 180;
    const t = cam.target; const d = cam.dist;
    const eye = [t[0] + d * Math.cos(el) * Math.sin(az), t[1] - d * Math.cos(el) * Math.cos(az), t[2] + d * Math.sin(el)];
    const V = M4.look(eye, t, [0, 0, 1]);
    const P = M4.persp(cam.fov * Math.PI / 180, w / h, 0.05, 20);
    R.mvp = M4.mul(M4.shift(cam.shiftX || 0, cam.shiftY || 0), M4.mul(P, V));
    R.eye = eye;
  };
  // world → CSS pixels
  R.project = function (x, y, z) {
    const m = R.mvp; const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    return [(cx / cw * 0.5 + 0.5) * R.W, (1 - (cy / cw * 0.5 + 0.5)) * R.H, cw];
  };
  R.frame = { c: [1.13, 0.5], ax: [Math.cos(35 * Math.PI / 180), Math.sin(35 * Math.PI / 180)], h: [0.16, 0.06] };

  R.draw = function () {
    const p = R.params;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(prog); gl.bindVertexArray(vao);
    gl.uniformMatrix4fv(U.uMVP, false, R.mvp);
    [0, 1, 2, 3].forEach(t => { gl.activeTexture(gl.TEXTURE0 + t); gl.bindTexture(gl.TEXTURE_2D, texs[t]); gl.uniform1i(U['T' + t], t); });
    gl.uniform3fv(U.uL, LIGHT); gl.uniform3fv(U.uEye, R.eye); gl.uniform3fv(U.uBg, R.bg || [0.925, 0.933, 0.925]);
    gl.uniform1f(U.uAcc, p.acc); gl.uniform1f(U.uTime, p.time); gl.uniform1f(U.uSeed, p.seed); gl.uniform1f(U.uLens, p.lens); gl.uniform1f(U.uSamp, p.samp);
    gl.uniform2fv(U.uFc, R.frame.c); gl.uniform2fv(U.uFax, R.frame.ax); gl.uniform2fv(U.uFh, R.frame.h);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0);
  };
  // frame timing, GPU-inclusive: a 1-pixel readback forces the frame to complete
  const px = new Uint8Array(4);
  R.measure = function (frames = 10) {
    const ts = [];
    for (let i = 0; i < frames; i++) { const t0 = performance.now(); R.params.time += 0.016; R.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ts.push(performance.now() - t0); }
    ts.sort((a, b) => a - b);
    return { median: ts[Math.floor(ts.length / 2)], min: ts[0], max: ts[ts.length - 1] };
  };
  return R;
}
