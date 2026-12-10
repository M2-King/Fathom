// GLSL for the sky, the sea and the land. The sea is drawn from simulation state:
// knowledge maps (measured / modelled / unknown) decide how far you can see into it.

export const COMMON = /* glsl */`
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform float uCloudT;
uniform float uCloudCover;
uniform vec3 uFogCol;
uniform float uFogDensity;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform float uStreak; // time-lapse cloud streaking 0..1

float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash12(i),hash12(i+vec2(1.,0.)),u.x), mix(hash12(i+vec2(0.,1.)),hash12(i+vec2(1.,1.)),u.x),u.y); }
float fbm3(vec2 p){ float s=0., a=.5; for(int i=0;i<3;i++){ s+=a*vnoise(p); p=p*2.03+vec2(17.3,-9.1); a*=.5;} return s/0.875; }
float fbm5(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+vec2(17.3,-9.1); a*=.5;} return s/0.96875; }

float cloudDensity(vec2 p){
  vec2 wind = vec2(0.022, 0.009);
  vec2 q = p/2900. + uCloudT*wind;
  q.x += uStreak * 0.0;
  float n = fbm5(q);
  float big = vnoise(q*0.35 + 3.1);
  n = n*0.78 + big*0.32;
  return smoothstep(1.0-uCloudCover, 1.0-uCloudCover+0.20, n);
}
float cloudShadow(vec3 P){
  vec3 s = P + uSunDir * ((2200.-P.y)/max(uSunDir.y, 0.08));
  return cloudDensity(s.xz);
}
vec3 skyBase(vec3 d){
  float h = clamp(d.y, 0.0, 1.0);
  vec3 c = mix(uHorizon, uZenith, pow(h, 0.30));
  // warm low band near the horizon, cooler opposite the sun
  float sd = max(dot(d, uSunDir), 0.0);
  c += uSunCol * (pow(sd, 900.0)*40.0 + pow(sd, 60.0)*0.35 + pow(sd, 6.0)*0.10);
  c = mix(c, uFogCol, exp(-h*26.0)*0.85);
  return c;
}
vec4 cloudsAt(vec3 ro, vec3 d){
  if (d.y <= 0.004) return vec4(0.0);
  float t = (2200.-ro.y)/d.y;
  vec3 p = ro + d*t;
  float dens = cloudDensity(p.xz);
  if (dens <= 0.001) return vec4(0.0);
  vec2 sd2 = normalize(uSunDir.xz + 1e-4);
  float dl = cloudDensity(p.xz + sd2*320.);
  float lit = clamp(0.92 - (dl - dens)*1.25 - dens*0.30, 0.0, 1.0);
  vec3 shade = vec3(0.42, 0.52, 0.70);
  vec3 col = mix(shade, vec3(1.08,1.04,0.98)*1.25, lit*lit);
  float rim = pow(max(dot(d, uSunDir), 0.0), 8.0);
  col += uSunCol*rim*0.25*(1.0-dens);
  float fade = smoothstep(0.0, 0.10, d.y) * exp(-t/70000.);
  col = mix(col, uFogCol, 1.0 - exp(-t/38000.));
  return vec4(col, dens*fade*0.97);
}
vec3 skyColor(vec3 ro, vec3 d){
  vec3 c = skyBase(d);
  vec4 cl = cloudsAt(ro, d);
  return mix(c, cl.rgb, cl.a);
}
vec3 aerial(vec3 col, float dist){
  float f = 1.0 - exp(-pow(dist*uFogDensity, 1.4));
  return mix(col, uFogCol, f);
}
`;

export const SKY_VERT = /* glsl */`
varying vec3 vDir;
void main(){
  vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz);
  vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.0);
  gl_Position = p.xyww;
}`;
export const SKY_FRAG = /* glsl */`
${COMMON}
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  vec3 c;
  if (d.y < 0.0) c = mix(uFogCol, uFogCol*0.9, clamp(-d.y*8.0,0.,1.));
  else c = skyColor(cameraPosition, d);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ------------------------------------------------------------------ the sea
export const WATER_VERT = /* glsl */`
varying vec3 vWorld;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const WATER_FRAG = /* glsl */`
${COMMON}
uniform float uTime;
uniform sampler2D uHeight;
uniform sampler2D uRegion;
uniform sampler2D uKA0; uniform sampler2D uKA1;
uniform sampler2D uKB0; uniform sampler2D uKB1;
uniform sampler2D uKC0; uniform sampler2D uKC1;
uniform float uKnowMix;      // 0..1 between state 0 and state 1
uniform float uFlood;        // 0..1 progress of the month (clearing front), -1 when idle
uniform float uPencil;       // 1 while previewing: draw future water in pencil
uniform vec4 uWorld;         // x0, z0, 1/w, 1/d
uniform vec4 uHTex;          // 1/texel size of height map
uniform int uLens;
uniform float uAcc[5];       // seabed model accuracy per region (shelf, halde, vesper, corran, ember)
uniform float uGround[5];    // seabed data coverage per region
uniform float uCurAcc[5];    // current model (regional)
uniform float uFresh;        // current model freshness
uniform float uUnlocked[5];
uniform float uVivid;        // training compute pushing the guess
uniform float uBioAcc;
uniform vec3 uOurs;          // AUV yellow
uniform vec3 uRivalTint;     // lens tint
uniform float uNoText;
uniform float uInk;          // 1 when the previewed future is committed (ink, not pencil)

varying vec3 vWorld;

vec2 wuv(vec2 xz){ return (xz - uWorld.xy) * uWorld.zw; }
float H(vec2 xz){ return texture2D(uHeight, wuv(xz)).r; }

// surface waves: slope field from a spread of directional waves (no lattice artefacts).
// Each wave fades out once its wavelength drops below the pixel footprint.
vec2 waveSlope(vec2 p, float t, float foot){
  vec2 g = vec2(0.0);
  float L = 74.0, amp = 0.020, ang = 0.62;
  for (int i=0;i<11;i++){
    float fi = float(i);
    ang += 2.39996;                          // golden-angle spread around the wind
    vec2 d = vec2(cos(0.62 + 0.9*sin(ang)), sin(0.62 + 0.9*sin(ang)));
    float k = 6.2831/L;
    float w = sqrt(9.81*k);
    float ph = dot(d, p)*k - w*t*0.55 + fi*1.7;
    float fade = 1.0 - smoothstep(0.04*L, 0.13*L, foot);
    g += d * cos(ph) * amp * fade;
    L *= 0.74; amp *= 0.90;
  }
  return g * 1.2;
}

// seabed materials (albedo, linear). p: xz in metres. detail 0..1 (1 = sharp truth)
vec3 bedMaterial(vec2 p, vec4 rw, float ember, float detail, float steep){
  float nLo = fbm3(p*0.0045);
  vec2 pr = mat2(0.8, 0.6, -0.6, 0.8) * p;
  float nMid = fbm3(pr*0.017 + 3.7)*detail + 0.5*(1.0-detail);
  float nHi = fbm3(pr*0.07 + 9.1)*detail + 0.5*(1.0-detail);
  vec3 sand = vec3(0.70, 0.62, 0.45);
  vec3 paleSand = vec3(0.84, 0.78, 0.60);
  vec3 rock = vec3(0.36, 0.33, 0.29);
  vec3 grass = vec3(0.12, 0.24, 0.10);
  vec3 gravel = vec3(0.50, 0.46, 0.40);
  vec3 mud = vec3(0.34, 0.36, 0.31);
  vec3 basalt = vec3(0.12, 0.11, 0.115);
  // shelf: sand, seagrass meadows and rocky reefs
  vec3 shelf = mix(sand, paleSand, nMid*0.6);
  float meadow = smoothstep(0.55, 0.62, nLo + (nMid-0.5)*0.25*detail);
  shelf = mix(shelf, grass*(0.8+0.4*nHi), meadow*0.9);
  float reef = smoothstep(0.66, 0.70, fbm3(p*0.006+7.0) + (nHi-0.5)*0.12*detail);
  shelf = mix(shelf, rock*(0.7+0.6*nHi), reef);
  // halde: scoured gravel and sand ribbons along the strait
  float rib = smoothstep(0.35, 0.65, vnoise(vec2(p.x*0.012 - p.y*0.004, p.y*0.002)));
  vec3 halde = mix(gravel*(0.75+0.5*nHi), sand, rib*0.85);
  halde = mix(halde, rock, smoothstep(0.62,0.7,nLo)*0.8);
  // vesper: bright sand with sand waves and shell patches
  float a = 0.55; float along = p.x*cos(a) + p.y*sin(a);
  float wav = sin(along/22.0 + nLo*6.0);
  float rip = sin(along/7.0 + nMid*3.0) * detail;
  vec3 ves = mix(sand, paleSand, 0.55 + 0.30*wav*detail + 0.15*rip);
  ves = mix(ves, vec3(0.62,0.55,0.44), smoothstep(0.6,0.66,fbm3(p*0.011+3.0))*0.7*detail);
  ves = mix(ves, rock*0.9, smoothstep(0.73,0.76,nLo)*0.9);
  // corran: mud, rock walls
  vec3 cor = mix(mud, mud*0.8, nMid);
  cor = mix(cor, rock*0.7, steep);
  // ember: basalt with ochre vent fields
  vec3 emb = mix(basalt, vec3(0.45,0.28,0.12), smoothstep(0.66,0.72,nLo)*0.8);
  float open = max(0.0, 1.0 - rw.x - rw.y - rw.z - rw.w - ember);
  vec3 c = shelf*rw.x + halde*rw.y + ves*rw.z + cor*rw.w + emb*ember + mix(mud,sand,0.4)*open;
  return c;
}

// animated caustics (two layers of warped cell edges)
float caustics(vec2 p, float t){
  vec2 q = p*0.085;
  float c = 0.0;
  for (int k=0;k<2;k++){
    vec2 w = q + vec2(sin(q.y*0.9 + t*0.7), cos(q.x*0.8 - t*0.6))*0.55;
    vec2 i = floor(w), f = fract(w);
    float d1 = 8.0, d2 = 8.0;
    for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){
      vec2 o = vec2(float(x),float(y));
      vec2 h = hash22(i+o);
      h = 0.5 + 0.45*sin(t*0.8 + 6.2831*h);
      float d = length(o + h - f);
      if (d < d1){ d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    c += 1.0 - smoothstep(0.0, 0.10, d2 - d1);
    q = q*1.6 + 4.1;
  }
  return c*0.5;
}

// light shafts: soft streaks in the water column, aligned with the sun
float shafts(vec2 p, float t){
  vec2 sd = normalize(uSunDir.xz + 1e-4);
  vec2 pp = vec2(-sd.y, sd.x);
  float u = dot(p, pp);
  float a = vnoise(vec2(u*0.021, t*0.06 + dot(p, sd)*0.0016));
  float b = vnoise(vec2(u*0.047 + 5.0, t*0.09 + dot(p, sd)*0.003));
  return smoothstep(0.6, 0.95, a*0.65 + b*0.45) * vnoise(p*0.004 + 2.0);
}

void main(){
  vec3 P = vWorld; P.y = 0.0;
  vec3 toCam = cameraPosition - P;
  float dist = length(toCam);
  vec3 V = toCam / dist;
  vec2 uv = wuv(P.xz);
  vec4 hP = texture2D(uHeight, uv);
  float h0 = hP.r;
  if (h0 > 1.5) discard;
  vec4 rw = texture2D(uRegion, uv);
  float ember = hP.b;
  float rsum = rw.x+rw.y+rw.z+rw.w+ember;

  // knowledge maps are 25 m texels; read them through a gentle warp so survey edges are drawn
  // by a hand on the water, not by a grid
  vec2 warp = (vec2(vnoise(P.xz*0.009), vnoise(P.xz*0.009 + 17.0)) - 0.5) * 46.0
            + (vec2(vnoise(P.xz*0.05 + 3.0), vnoise(P.xz*0.05 + 9.0)) - 0.5) * 9.0;
  vec2 ku = wuv(P.xz + warp);
  vec4 kA = mix(texture2D(uKA0, ku), texture2D(uKA1, ku), uKnowMix);
  vec4 kB = mix(texture2D(uKB0, ku), texture2D(uKB1, ku), uKnowMix);
  vec4 kC = mix(texture2D(uKC0, ku), texture2D(uKC1, ku), uKnowMix);
  vec4 kA1 = texture2D(uKA1, ku);
  vec4 kC1 = texture2D(uKC1, ku);
  vec4 kA0 = texture2D(uKA0, ku);
  vec4 kB1 = texture2D(uKB1, ku);

  // per-region parameters
  float acc = dot(rw, vec4(uAcc[0],uAcc[1],uAcc[2],uAcc[3])) + ember*uAcc[4];
  float grounded = dot(rw, vec4(uGround[0],uGround[1],uGround[2],uGround[3])) + ember*uGround[4];
  float curAcc = dot(rw, vec4(uCurAcc[0],uCurAcc[1],uCurAcc[2],uCurAcc[3])) + ember*uCurAcc[4];
  float unlockedW = dot(rw, vec4(uUnlocked[0],uUnlocked[1],uUnlocked[2],uUnlocked[3])) + ember*uUnlocked[4] + max(0.0, 1.0-rsum);
  acc /= max(rsum, 0.001); grounded /= max(rsum, 0.001); curAcc /= max(rsum, 0.001);
  float unlocked = step(0.5, unlockedW);

  // ---- which water is this: measured, modelled or unknown (raw fields, 0..1)
  float rawM; float matKnown; float reach = kC.r; float lensRival = 0.0;
  if (uLens == 0) { rawM = max(kA.r, kA.g); matKnown = 1.0; }
  else if (uLens == 1) { rawM = kA.r; matKnown = 1.0; }
  else if (uLens == 2) { rawM = kA.b; matKnown = 0.0; }
  else if (uLens == 3) { rawM = kA.g; matKnown = 1.0; }
  else if (uLens == 4) { rawM = kA.a; matKnown = 1.0; }
  else if (uLens == 5) { rawM = kB.r; matKnown = 0.0; }
  else if (uLens == 6) { rawM = kB.g; matKnown = 0.0; }
  else if (uLens == 7) { rawM = kB.a; matKnown = 1.0; reach = 0.0; lensRival = 1.0; }
  else if (uLens == 8) { rawM = kC.b; matKnown = 1.0; reach = 0.0; lensRival = 1.0; }
  else { rawM = kC.a; matKnown = 1.0; reach = 0.0; lensRival = 1.0; }
  if (uLens != 0 && uLens < 7) reach = 0.0;

  // the month's clearing front: new water clears as the survey front passes
  float newT = kC1.g;               // 0 = not new, else relative time of clearing
  float isNew = step(0.002, newT);
  float rel = (newT*255.0 - 1.0)/254.0;
  float floodSeam = 0.0;
  if (uFlood >= 0.0 && isNew > 0.5) {
    float cleared = smoothstep(rel - 0.015, rel + 0.015, uFlood);
    rawM = max(max(kA0.r, kA0.g), cleared * max(kA1.r, kA1.g));
    floodSeam = (1.0 - smoothstep(0.0, 0.05, abs(rel - uFlood))) * step(uFlood, 0.995) * isNew;
  }
  // preview (pencil) or committed (ink): the water this future would clear
  float pen = isNew * uPencil * (1.0 - lensRival) * step(uFlood, -0.5);
  float provF = kB1.b * uPencil;

  // ---- crisp edges: resolve each field to about one pixel, whatever the distance
  float fwM = max(fwidth(rawM), 1e-4);
  float measured = smoothstep(0.5 - fwM*0.7, 0.5 + fwM*0.7, rawM);
  float frontLine = 1.0 - smoothstep(0.55, 1.6, abs(rawM - 0.5) / fwM);   // ~1.5 px line on the edge
  float rim = smoothstep(0.5, 0.52, rawM) * (1.0 - smoothstep(0.52, 0.9, rawM)); // a lit band just inside
  float fwR = max(fwidth(reach), 1e-4);
  float conf = clamp((acc - 0.55)/0.35, 0.0, 1.0);
  // compute pushed into training (option B) makes the guess confident and spreads it over the Banks
  float vivid = uVivid * rw.z / max(rsum, 0.001);
  float reachV = max(reach, vivid * 0.98);
  float modelledRaw = clamp(reachV - rawM, 0.0, 1.0) * (1.0 - lensRival) * unlocked;
  float modelled = smoothstep(0.28, 0.42, modelledRaw) * (1.0 - measured);
  float penM = smoothstep(0.5 - fwidth(pen)*0.7, 0.5 + fwidth(pen)*0.7, pen);
  measured = max(measured, penM * 0.0);   // the pencil does not pretend the water is clear yet
  measured *= unlocked;
  float unknown = clamp(1.0 - measured - modelled, 0.0, 1.0);
  // on the Banks, sounded depth without seabed samples: the water is clear, but the floor's material is
  // Bedrock's guess (soft and doubled; under heavy training, saturated and contoured)
  float seabedGap = (uLens == 0 ? 1.0 : 0.0) * measured * (1.0 - smoothstep(0.45, 0.55, kA.g)) * (rw.z / max(rsum, 0.001));

  // ---- surface waves (matte and calm where we know nothing)
  vec2 fw2 = fwidth(vWorld.xz);
  float foot = max(fw2.x, fw2.y);
  vec2 sl = waveSlope(P.xz, uTime, foot);
  float known = clamp(measured + modelled, 0.0, 1.0);
  vec3 N = normalize(vec3(-sl.x, 1.0, -sl.y));
  vec3 Nm = normalize(vec3(-sl.x*0.22, 1.0, -sl.y*0.22));
  float shade = cloudShadow(P);
  float sunVis = 1.0 - 0.55*shade;

  vec3 under = vec3(0.0);
  vec3 deepCol = vec3(0.018, 0.085, 0.30);

  // ---------------- measured and modelled: look into the water
  if (known > 0.002) {
    vec3 T = refract(-V, N, 0.752);
    float ty = max(0.06, -T.y);
    float t = max(0.0, -h0) / ty;
    vec3 Q;
    for (int i=0;i<4;i++){ Q = P + T*t; t = max(0.0, -H(Q.xz)) / ty; }
    // modelled water wavers: the guess is not still
    float steady = max(conf*conf, vivid);
    float waverAmp = (1.0 - grounded) * 18.0 * modelled * (1.0 - 0.9*steady);
    vec2 wv = vec2(sin(P.z*0.045 + uTime*1.3 + P.x*0.01), cos(P.x*0.05 - uTime*1.1 + P.z*0.012)) * waverAmp;
    Q = P + T*t;
    vec2 qx = Q.xz + wv;
    float depth = max(0.0, -H(qx));
    // known deep water shows its floor far below: the optical path is compressed with depth
    float eff = depth < 18.0 ? depth : 18.0 + (depth - 18.0) * 0.20;
    float pathLen = mix(t, eff / ty, 0.6);

    float e = mix(1.5, 3.5, modelled*(1.0-acc*0.8));
    vec2 dx = vec2(uHTex.x*e, 0.0), dz = vec2(0.0, uHTex.y*e);
    float hx = H(qx + dx) - H(qx - dx), hz = H(qx + dz) - H(qx - dz);
    vec3 bn = normalize(vec3(-hx, 2.0*e*15.0/2.5, -hz));
    float steep = smoothstep(0.55, 0.85, 1.0 - bn.y);
    float detailAA = 1.0 - smoothstep(1.5, 5.0, foot);

    vec3 albTrue = bedMaterial(qx, rw, ember, detailAA, steep);
    vec3 alb = albTrue;
    float guessW = clamp(modelled / max(known, 0.001) + seabedGap / max(known, 0.001), 0.0, 1.0);
    if (guessW > 0.002) {
      // the guess: shifted off the truth, doubled and soft; compute makes it single, sharp and vivid
      vec2 wrong = (1.0 - grounded) * vec2(150.0, -90.0);
      float sure = max(conf*conf, vivid);
      vec3 g1 = bedMaterial(qx + wrong, rw, ember, (0.15 + 0.85*sure)*detailAA, steep);
      vec2 dbl = vec2(34.0, -22.0) * (1.0 - sure);
      vec3 g2 = bedMaterial(qx + wrong + dbl, rw, ember, (0.15 + 0.85*sure)*detailAA, steep);
      vec3 albGuess = mix(g1, g2, 0.5*(1.0 - sure));
      float lum = dot(albGuess, vec3(0.3,0.59,0.11));
      // vivid: saturated, contrasty, a touch too warm: a confident picture, not a truer one
      albGuess = mix(vec3(lum), albGuess, 0.55 + 2.4*vivid);
      albGuess = mix(albGuess, (albGuess - lum)*1.8 + lum*vec3(1.30, 1.00, 0.58), vivid*0.95);
      albGuess = max(albGuess, 0.0);
      // a model trained hard draws its guess with confident isobaths: crisp contour lines every 4 m,
      // laid on the shifted (wrong) seabed. Without compute the guess has no lines at all.
      float dG = max(0.0, -H(qx + wrong)) / 4.0;
      float cdl = abs(fract(dG) - 0.5) / max(fwidth(dG), 1e-4);
      float cline = (1.0 - smoothstep(0.8, 1.8, cdl)) * (1.0 - smoothstep(0.35, 0.9, fwidth(dG)));
      albGuess = mix(albGuess, albGuess * vec3(1.15, 0.78, 0.45), vivid * 0.55);   // the confident guess runs warm
      albGuess = mix(albGuess, vec3(1.35, 0.95, 0.40), cline * vivid);
      alb = mix(alb, albGuess, guessW);
    }
    if (uLens == 1) alb = mix(vec3(0.72,0.70,0.64), vec3(0.45,0.50,0.55), smoothstep(5.0, 60.0, depth));

    vec3 Ls = normalize(vec3(uSunDir.x, uSunDir.y*1.8, uSunDir.z));
    float ndl = clamp(dot(bn, Ls), 0.0, 1.0);
    float caus = caustics(qx, uTime) * exp(-eff*0.05) * (1.0 - smoothstep(0.12, 0.40, foot));
    float causK = measured / max(known, 0.001);
    vec3 bedLit = alb * (0.30 + 0.85*ndl*sunVis) + alb * uSunCol * caus * 1.05 * sunVis * causK;

    if (uLens == 4 || uLens == 0) {
      float bio = kA.a * rw.x;
      float school = smoothstep(0.72, 0.78, fbm3(qx*0.014 + vec2(uTime*0.02, 0.0))) * bio;
      bedLit = mix(bedLit, bedLit*0.45, school*0.7*(uLens==4 ? 1.0 : 0.5));
    }

    vec3 sigClear = vec3(0.150, 0.034, 0.021);   // red goes first: turquoise to blue
    vec3 sigGuess = vec3(0.150, 0.050, 0.034);
    vec3 sig = mix(sigGuess, sigClear, measured / max(known, 0.001));
    vec3 trans = exp(-sig * pathLen * 0.85);
    float mFrac = measured / max(known, 0.001);
    float deepK = smoothstep(16.0, 140.0, depth);
    // deep measured water is dark and clear: its floor stays faintly visible far below, tinted blue
    trans = max(trans, vec3(0.0, 0.10, 0.20) * deepK * mFrac);
    vec3 clearScatter = mix(vec3(0.02, 0.20, 0.33), vec3(0.004, 0.085, 0.20), deepK);
    vec3 veil = vec3(0.30, 0.52, 0.58);           // the model's milky guess
    vec3 scatter = clearScatter;
    // light shafts in measured water: brighter where the column is deep
    float sh = shafts(P.xz, uTime) * (1.0 - trans.g) * sunVis;
    scatter += vec3(0.04, 0.09, 0.09) * sh * (measured / max(known, 0.001));
    vec3 inside = bedLit*trans + scatter*(1.0 - trans);
    // the guess shimmers behind a milky veil that thins with accuracy and vanishes with compute
    float shimmer = 0.5 + 0.5*sin(dot(P.xz, vec2(0.010, 0.030)) + uTime*0.8 + vnoise(P.xz*0.0035)*6.0);
    float veilA = (1.0 - conf*0.55) * (0.45 + 0.35*shimmer) * (1.0 - vivid);
    vec3 insideM = mix(inside, veil*(0.85+0.2*sunVis), veilA*0.72);
    under = mix(inside, insideM, modelled / max(known, 0.001));
    under *= mix(0.86, 1.0, sunVis);
    under += vec3(0.0, 0.05, 0.05) * measured * exp(-depth*0.08) * sunVis;
  }

  // ---------------- unknown: opaque, matte enamel. No seabed, no depth, no caustics.
  // pewter, not ocean: unknown water carries no colour of its own, so it cannot be read as deep.
  // Colour (turquoise to ultramarine) belongs to water we have seen into. Closed water is darker slate.
  float mott = vnoise(P.xz*0.0016) * 0.6 + vnoise(P.xz*0.0055) * 0.4;
  float lockA = 1.0 - smoothstep(0.25, 0.75, unlockedW);   // closed water; fades as the ridge opens during the flood
  vec3 unk = mix(vec3(0.112, 0.138, 0.192), vec3(0.052, 0.040, 0.078), lockA) * (0.94 + 0.12*mott);
  float sheenF = pow(1.0 - max(dot(Nm, V), 0.0), 4.0);
  vec3 sheenCol = mix(uHorizon, uZenith, 0.25) * 0.9;
  vec3 unkCol = mix(unk, sheenCol, sheenF*0.55);
  vec3 Hm = normalize(V + uSunDir);
  unkCol += uSunCol * pow(max(dot(Nm, Hm), 0.0), 18.0) * 0.045 * sunVis;   // a flat, broad sheen
  unkCol *= mix(0.9, 1.0, sunVis);

  // provenance: partner's samples ringed in their colour
  float prov = kB.b;
  float pring = smoothstep(0.15, 0.45, prov) * (1.0 - smoothstep(0.55, 0.9, prov));
  under = mix(under, vec3(0.95, 0.42, 0.30), pring*0.85*(uLens==0||uLens==3 ? 1.0 : 0.0));

  // currents: streaks on the surface where measured; soft and wavering where modelled
  float curKnown = kA.b;
  float curModel = clamp(kC.r - curKnown, 0.0, 1.0);
  vec2 fdir = normalize(vec2(0.28, 1.0));
  float sAlong = dot(P.xz, fdir), sAcross = dot(P.xz, vec2(-fdir.y, fdir.x));
  float streakN = vnoise(vec2(sAcross*0.05, sAlong*0.0045 - uTime*0.05));
  float crisp = smoothstep(0.80, 0.86, streakN);
  float softS = smoothstep(0.62, 0.95, vnoise(vec2(sAcross*0.03 + sin(uTime*0.7+sAlong*0.01)*0.6, sAlong*0.004 - uTime*0.05)));
  float curField = rw.y * (crisp*curKnown*uFresh + softS*curModel*0.45*clamp((curAcc-0.6)/0.3,0.0,1.0)) * known;
  if (uLens == 2) curField = (crisp*curKnown + softS*curModel*0.6) * min(1.0, rsum);

  // reflection (only known water is glassy)
  float cosT = max(dot(N, V), 0.0);
  float F = 0.02 + 0.98*pow(1.0 - cosT, 5.0);
  F *= 0.46;
  vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02;
  vec3 refl = skyColor(P, normalize(R));
  vec3 colK = mix(under, refl, F);
  // option B's confident guess shows through the surface glare too: the guessed Banks glow amber,
  // saturated and sure of themselves, over a floor that sits 170 m off the truth
  float vivW = vivid * clamp((modelled + seabedGap) / max(known, 0.001), 0.0, 1.0);
  colK = mix(colK, colK*vec3(1.34, 0.95, 0.40) + vec3(0.12, 0.06, -0.03), vivW * 0.78);
  vec3 Hh = normalize(V + uSunDir);
  float spec = pow(max(dot(N, Hh), 0.0), 520.0) * 9.0 + pow(max(dot(N, Hh), 0.0), 60.0)*0.18;
  colK += uSunCol * spec * sunVis;
  colK += vec3(0.85,0.95,1.0) * curField * 0.20 * (1.0 - smoothstep(1500.0, 5000.0, dist));

  vec3 col = mix(unkCol, colK, known);

  // ---- the clarity front: a crisp, lit edge where measured water meets the rest
  float fadeFar = 1.0 - smoothstep(6000.0, 14000.0, dist);
  vec3 frontCol = (lensRival > 0.5 ? uRivalTint*1.25 + 0.18 : vec3(1.0, 0.86, 0.50));   // our line: pale gold, drawn, not surf
  col = mix(col, col*1.10 + vec3(0.03, 0.06, 0.06), rim * 0.6 * unlocked);
  col = mix(col, frontCol * (0.85 + 0.25*sunVis), frontLine * 0.92 * unlocked * fadeFar);
  // a soft darker lip on the unknown side makes the clear water read as cut into the opaque sea
  float lip = smoothstep(0.18, 0.5, rawM) * (1.0 - smoothstep(0.5, 0.52, rawM));
  col = mix(col, col*0.78, lip * 0.5 * unlocked);
  // closed water is drawn as a chart draws a restricted area: magenta hatching that lifts when it opens
  float hp = dot(P.xz, vec2(0.7071, 0.7071)) / 80.0;
  float hd = abs(fract(hp) - 0.5) / max(fwidth(hp), 1e-5);
  float hline = (1.0 - smoothstep(0.6, 1.6, hd)) * (1.0 - smoothstep(0.06, 0.25, fwidth(hp)));
  col = mix(col, vec3(0.62, 0.12, 0.30), hline * 0.65 * lockA);
  // and its limit as a magenta line, legible from the harbour; it goes when the ridge opens
  float fwL = max(fwidth(unlockedW), 1e-4);
  float lockEdge = 1.0 - smoothstep(0.8, 2.2, abs(unlockedW - 0.5) / fwL);
  col = mix(col, vec3(0.85, 0.20, 0.45), lockEdge * 0.9);
  // modelled water's edge: soft and doubled, never a line
  float mEdge = 1.0 - smoothstep(0.0, 2.5, abs(modelledRaw - 0.35) / max(fwidth(modelledRaw), 1e-4));
  col = mix(col, col*1.12 + vec3(0.02,0.05,0.05), mEdge * 0.35 * (1.0 - measured) * fadeFar);

  // the survey front during the month: the water clears behind the hull, with a bright seam
  col = mix(col, vec3(1.0, 0.95, 0.70) * 1.35, floodSeam * 0.9);

  // pencil (preview) and ink (committed) over the water this future would clear
  if (pen > 0.0) {
    vec3 penCol = mix(uOurs, vec3(0.94, 0.39, 0.29), step(0.5, provF));
    float hp = dot(P.xz, normalize(vec2(0.62, 0.78))) / 30.0;
    float hw = fwidth(hp);
    float hatch = 1.0 - smoothstep(0.18 - hw, 0.18 + hw, abs(fract(hp) - 0.5) * 2.0 - 0.62);
    hatch *= 1.0 - smoothstep(0.25, 0.6, hw);
    float fwP = max(fwidth(pen), 1e-4);
    float pIn = smoothstep(0.5 - fwP*0.7, 0.5 + fwP*0.7, pen);
    float pLine = 1.0 - smoothstep(0.6, 1.9, abs(pen - 0.5) / fwP);
    float ink = uInk;
    col = mix(col, col*0.85 + penCol*0.22, pIn * (0.55 + 0.25*ink));
    col = mix(col, penCol * 1.1, hatch * pIn * mix(0.5, 0.75, ink));
    col = mix(col, penCol * 1.25, pLine * mix(0.85, 1.0, ink));
  }

  // foam at shores and on the banks' crests
  float shallow = -h0;
  float foamBand = 1.0 - smoothstep(0.0, 2.4, shallow);
  float fn = vnoise(P.xz*0.08 + vec2(uTime*0.35, -uTime*0.2));
  float foam = foamBand * smoothstep(0.35, 0.7, fn + foamBand*0.35);
  col = mix(col, vec3(0.96,0.98,1.0)*(0.75+0.25*sunVis), foam*0.85);

  // rival lens: their knowledge as their own clear water, tinted in their colour
  if (lensRival > 0.5) {
    // their clear water wears their colour: a stained glass, not a pale copy of ours
    vec3 stained = mix(col*0.55, uRivalTint*1.35 + col*0.30, 0.62);
    col = mix(col, stained, measured*0.82);
  }

  col = aerial(col, dist);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ------------------------------------------------------------------ the land
export const LAND_VERT = /* glsl */`
attribute float aAO;
varying vec3 vWorld; varying vec3 vNormal; varying float vAO;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz; vNormal = normalize(mat3(modelMatrix)*normal); vAO = aAO;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const LAND_FRAG = /* glsl */`
${COMMON}
uniform float uLocked;
varying vec3 vWorld; varying vec3 vNormal; varying float vAO;
void main(){
  vec3 n = normalize(vNormal);
  float slope = 1.0 - n.y;
  float y = vWorld.y;
  vec2 p = vWorld.xz;
  float nz = fbm3(p*0.012), nz2 = vnoise(p*0.06), nz3 = fbm3(p*0.0035 + 11.0);
  vec3 grass = mix(vec3(0.10, 0.21, 0.045), vec3(0.30, 0.33, 0.11), smoothstep(0.40, 0.80, nz));
  vec3 scrub = vec3(0.045, 0.10, 0.03);
  vec3 rock = mix(vec3(0.58,0.53,0.46), vec3(0.40,0.37,0.33), nz2);
  vec3 sand = vec3(0.90, 0.83, 0.66);
  vec3 c = mix(grass, scrub, smoothstep(0.45, 0.70, nz3)*0.85);
  c = mix(c, rock, smoothstep(0.22, 0.45, slope + (nz2-0.5)*0.25));
  c = mix(sand, c, smoothstep(1.5, 6.0, y + nz2*2.5));
  // volcanic islands: dark basalt with green caps
  float volc = smoothstep(-5600.0, -6200.0, vWorld.z) * (1.0 - smoothstep(-500.0, 0.0, vWorld.x));
  c = mix(c, mix(vec3(0.13,0.12,0.12), vec3(0.20,0.27,0.12), smoothstep(0.45,0.8,n.y)*nz), volc);
  float sh = cloudShadow(vWorld);
  float ndl = max(dot(n, uSunDir), 0.0);
  vec3 amb = mix(uHorizon, uZenith, 0.5)*0.55;
  vec3 col = c * (amb*0.8*vAO + uSunCol*ndl*(1.0-0.62*sh)*mix(0.6,1.0,vAO));
  float dist = length(cameraPosition - vWorld);
  col = aerial(col, dist);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
