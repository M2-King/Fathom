// FATHOM · "Soundings" key frame.
// The world is a living cross-section of one basin. Everything is drawn here, in code.
// Scene data is simulated (brief §3 placeholders).

const W = 1920, H = 1080, WL = 282;           // WL: the waterline
const svg = document.getElementById('world');

/* ------------------------------------------------------------------ utils */
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const R = rng(1407);
const f1 = n => (Math.round(n * 10) / 10).toString();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const poly = pts => 'M' + pts.map(p => f1(p[0]) + ',' + f1(p[1])).join('L');
const out = [];
const put = s => out.push(s);

/* ------------------------------------------------------------ the seabed */
// The true profile, shore (left) to abyss (right). Vertical scale is exaggerated, as in any section.
const CP = [
  [-10, 214], [28, 209], [66, 212], [94, 232], [110, 262], [124, 290], [160, 324], [230, 348], [310, 368], [390, 394], [440, 410],
  [500, 394], [570, 380], [640, 373], [720, 377], [790, 392], [845, 428], [890, 504], [935, 596], [985, 666], [1045, 694],
  [1105, 688], [1160, 648], [1200, 612], [1234, 604], [1268, 644], [1306, 760], [1346, 918], [1386, 1058], [1430, 1160],
  [1480, 1186], [1530, 1146], [1570, 1036], [1610, 926], [1655, 836], [1705, 760], [1750, 680], [1790, 604], [1826, 566],
  [1858, 572], [1890, 606], [1930, 650],
];
function spline(pts, steps = 40) {
  const o = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const c = k => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      o.push([c(0), c(1)]);
    }
  }
  o.push(pts[pts.length - 1]);
  return o;
}
const dense = spline(CP);
const SB = new Float32Array(W + 1);
{
  let j = 0;
  for (let x = 0; x <= W; x++) {
    while (j < dense.length - 2 && dense[j + 1][0] < x) j++;
    const a = dense[j], b = dense[j + 1];
    SB[x] = lerp(a[1], b[1], clamp((x - a[0]) / ((b[0] - a[0]) || 1), 0, 1));
  }
}
const sb = x => SB[clamp(Math.round(x), 0, W)];

/* ------------------------------------------------- regions & soundings */
const SURVEY = { from: 880, done: 1046, to: 1226 };    // Petrel's Halde track, 4 of 8 moons run
const EMBER = 1700;

// Every place Lantern Deep has dropped a measurement. Density is what it knows.
const SOUND = [];
for (let x = 128; x < 440; x += 6) if (R() > 0.07) SOUND.push(x + R() * 2);
for (let x = 446; x < 858; x += 9) { if ((x > 612 && x < 650) || (x > 770 && x < 806) || R() < 0.12) continue; SOUND.push(x + R() * 3); }
for (let x = 862; x < SURVEY.from; x += 16) SOUND.push(x);
for (let x = SURVEY.from; x < SURVEY.done; x += 6) SOUND.push(x + R() * 1.5);
for (let x = SURVEY.done + 34; x < 1236; x += 46) SOUND.push(x);
[1262, 1318, 1612].forEach(x => SOUND.push(x));
SOUND.sort((a, b) => a - b);

// Uncertainty is pinched at every sounding and swells between them, more with depth.
const AMP = new Float32Array(W + 1);
{
  let k = 0;
  for (let x = 0; x <= W; x++) {
    while (k < SOUND.length - 1 && Math.abs(SOUND[k + 1] - x) <= Math.abs(SOUND[k] - x)) k++;
    const d = Math.abs(SOUND[k] - x);
    const depth = Math.max(0, SB[x] - WL);
    const base = Math.min(130, 5 + 0.17 * depth);
    const sig = 14 + depth * 0.02;
    let a = base * (1 - Math.exp(-(d * d) / (2 * sig * sig)));
    if (x < 124 || SB[x] < WL + 14) a = 0;
    AMP[x] = a;
  }
}
{
  const tmp = Float32Array.from(AMP);
  for (let x = 0; x <= W; x++) {
    let a = 0, n = 0;
    for (let k = Math.max(0, x - 14); k <= Math.min(W, x + 14); k++) { a += tmp[k]; n++; }
    AMP[x] = (x < 124 || SB[x] < WL + 14) ? 0 : a / n;
  }
}
const CANDS = [];
for (let i = 0; i < 11; i++) {
  const ph = [R() * 6.28, R() * 6.28, R() * 6.28], wl = [80 + R() * 60, 180 + R() * 90, 420 + R() * 200];
  const sgn = (i / 10) * 2 - 1;
  const c = new Float32Array(W + 1);
  for (let x = 0; x <= W; x++) {
    const n = 0.55 * sgn + 0.45 * (0.5 * Math.sin(x / wl[0] * 6.28 + ph[0]) + 0.3 * Math.sin(x / wl[1] * 6.28 + ph[1]) + 0.2 * Math.sin(x / wl[2] * 6.28 + ph[2]));
    c[x] = Math.max(WL + 8, SB[x] + AMP[x] * n);
  }
  CANDS.push(c);
}
const LO = new Float32Array(W + 1), HI = new Float32Array(W + 1);
for (let x = 0; x <= W; x++) {
  let lo = SB[x], hi = SB[x];
  for (const c of CANDS) { lo = Math.min(lo, c[x]); hi = Math.max(hi, c[x]); }
  LO[x] = lo; HI[x] = hi;
}
const GB = new Float32Array(W + 1);      // ground boundary: deepest possibility, or the land itself
for (let x = 0; x <= W; x++) GB[x] = SB[x] < WL ? SB[x] : HI[x];

/* ------------------------------------------------------------- palette */
const C = {
  ink: '#1c2a33', ink2: '#44545e', ink3: '#7b8a90',
  sig: '#ee5220', sigD: '#c8401a',
  abyssal: '#3a3350', tide: '#1e7f66', meridian: '#2f4d73',
};

/* --------------------------------------------------------------- defs */
put(`<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="${WL}" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#d3e3ea"/><stop offset=".5" stop-color="#e8eeec"/><stop offset=".86" stop-color="#f5efe6"/><stop offset="1" stop-color="#f9efe2"/>
  </linearGradient>
  <linearGradient id="water" x1="0" y1="${WL}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#cbe7de"/><stop offset=".08" stop-color="#b6dad4"/><stop offset=".26" stop-color="#9cc5ca"/>
    <stop offset=".5" stop-color="#8ea8c6"/><stop offset=".74" stop-color="#9796c2"/><stop offset="1" stop-color="#a596c8"/>
  </linearGradient>
  <linearGradient id="shoreGlow" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#eaf4e4" stop-opacity=".8"/><stop offset="1" stop-color="#eaf4e4" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="sheen" x1="0" y1="${WL}" x2="0" y2="${WL + 30}" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#ffffff" stop-opacity=".75"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffffff" stop-opacity=".34"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="fringe" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset=".55" stop-color="#ffffff" stop-opacity=".55"/><stop offset="1" stop-color="#ffffff" stop-opacity=".95"/>
  </linearGradient>
  <linearGradient id="harpW" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffffff" stop-opacity=".25"/><stop offset="1" stop-color="#ffffff" stop-opacity=".95"/>
  </linearGradient>
  <linearGradient id="harpA" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${C.abyssal}" stop-opacity=".1"/><stop offset="1" stop-color="${C.abyssal}" stop-opacity=".62"/>
  </linearGradient>
  <linearGradient id="plume" x1="0" y1="1" x2="0" y2="0">
    <stop offset="0" stop-color="#ff925e" stop-opacity=".42"/><stop offset=".6" stop-color="#ffbe98" stop-opacity=".16"/><stop offset="1" stop-color="#ffd8c0" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="skyPlume" x1="0" y1="1" x2="0" y2="0">
    <stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="moonGlow"><stop offset="0" stop-color="#fffaf0" stop-opacity=".95"/><stop offset="1" stop-color="#fffaf0" stop-opacity="0"/></radialGradient>
  <radialGradient id="vent"><stop offset="0" stop-color="#ff7440" stop-opacity=".42"/><stop offset="1" stop-color="#ff7440" stop-opacity="0"/></radialGradient>
  <radialGradient id="lamp"><stop offset="0" stop-color="#ffb070" stop-opacity=".9"/><stop offset="1" stop-color="#ffb070" stop-opacity="0"/></radialGradient>
  <filter id="soft" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="soft2" x="-50%" y="-20%" width="200%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
  <pattern id="pSand" width="6" height="5" patternUnits="userSpaceOnUse"><rect width="6" height="5" fill="#e6dcc4"/><circle cx="1.5" cy="1.5" r=".75" fill="#ad9670"/><circle cx="4.5" cy="3.8" r=".6" fill="#ad9670"/></pattern>
  <pattern id="pGravel" width="8" height="6" patternUnits="userSpaceOnUse"><rect width="8" height="6" fill="#d9ded4"/><circle cx="2" cy="2" r="1.3" fill="none" stroke="#748174" stroke-width=".65"/><circle cx="6" cy="4.4" r="1" fill="none" stroke="#748174" stroke-width=".65"/></pattern>
  <pattern id="pRock" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="5" height="5" fill="#d0d4d9"/><line x1="0" y1="0" x2="0" y2="5" stroke="#66707c" stroke-width=".8"/></pattern>
  <pattern id="pMud" width="6" height="3" patternUnits="userSpaceOnUse"><rect width="6" height="3" fill="#dcd8e3"/><line x1="0" y1="1.5" x2="4" y2="1.5" stroke="#8a83a0" stroke-width=".55"/></pattern>
  <pattern id="pLease" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="4" stroke="${C.ink2}" stroke-width=".5" opacity=".6"/></pattern>
  <filter id="feather" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>
  <mask id="textMask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="#fff"/>
    <rect x="34" y="596" width="300" height="230" fill="#000" filter="url(#feather)"/>
    <rect x="486" y="472" width="372" height="470" fill="#000" filter="url(#feather)"/>
  </mask>
  <clipPath id="waterClip"><path d="${waterPath()}"/></clipPath>
</defs>`);

function waterPath() {
  const pts = [[124, WL]];
  for (let x = 124; x <= 1850; x += 2) pts.push([x, Math.max(WL, GB[x])]);
  pts.push([1850, WL]);
  return poly(pts) + 'Z';
}

/* ---------------------------------------------------------------- sky */
put(`<rect width="${W}" height="${WL + 1}" fill="url(#sky)"/>`);
function cloud(x, y, w, h, o) {
  put(`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="#ffffff" opacity="${o}" filter="url(#soft)"/>`);
  put(`<ellipse cx="${x + w * 0.12}" cy="${y + h * 0.9}" rx="${w * 0.75}" ry="${h * 0.4}" fill="#d6dfe2" opacity="${o * 0.55}" filter="url(#soft)"/>`);
}
cloud(300, 150, 240, 11, .9); cloud(1240, 112, 320, 10, .85); cloud(1640, 196, 220, 9, .75); cloud(980, 238, 300, 7, .6); cloud(560, 44, 200, 8, .55);

/* far shore: the rivals' coast, hazed by distance */
{
  const hills = [[1160, WL], [1210, WL - 5], [1262, WL - 8], [1320, WL - 13], [1384, WL - 11], [1436, WL - 19], [1500, WL - 15], [1560, WL - 21], [1620, WL - 12], [1680, WL - 8], [1740, WL - 3], [1790, WL]];
  put(`<path d="${poly(spline(hills, 12))}Z" fill="#dbe1e1"/>`);
  put(`<path d="M1426 ${WL - 16} L1431 ${WL - 94} L1447 ${WL - 100} L1452 ${WL - 16} Z" fill="#bebacb"/>`);
  put(`<rect x="1424" y="${WL - 106}" width="30" height="8" fill="#b2adc3"/>`);
  put(`<path d="M1432 ${WL - 110} C 1420 ${WL - 150}, 1470 ${WL - 172}, 1452 ${WL - 236} L 1494 ${WL - 236} C 1502 ${WL - 172}, 1454 ${WL - 150}, 1450 ${WL - 110} Z" fill="url(#skyPlume)" opacity=".8" filter="url(#soft2)"/>`);
  put(`<path d="M1540 ${WL - 18} L1540 ${WL - 34} A 16 13 0 0 1 1572 ${WL - 34} L1572 ${WL - 18} Z" fill="#bdc6cf"/><line x1="1556" y1="${WL - 47}" x2="1556" y2="${WL - 64}" stroke="#aab6c1" stroke-width="1.2"/>`);
  put(`<rect x="1624" y="${WL - 20}" width="22" height="9" fill="#bacdc5"/><path d="M1648 ${WL - 11} L1650 ${WL - 34} L1666 ${WL - 28}" fill="none" stroke="#a9c3b9" stroke-width="1.2"/>`);
}

/* ---------------------------------------------------------- the moons */
// One turn is one month is one moon. The season is an arc of 36 moons across the sky.
const NOW = 14, AX0 = 150, AX1 = 1840, AY = 262, AH = 214;
const arcAt = t => [AX0 + t * (AX1 - AX0), AY - AH * Math.sin(Math.PI * t)];
const moonAt = i => arcAt((i - 1) / 35);
{
  const arc = [];
  for (let i = 0; i <= 160; i++) arc.push(arcAt(i / 160));
  put(`<path d="${poly(arc)}" fill="none" stroke="${C.ink}" stroke-width=".6" opacity=".2"/>`);
  for (let i = 1; i <= 36; i++) {
    if (i === NOW) continue;
    const [x, y] = moonAt(i);
    if (i < NOW) put(`<circle cx="${f1(x)}" cy="${f1(y)}" r="1.9" fill="${C.ink}" opacity=".32"/>`);
    else put(`<circle cx="${f1(x)}" cy="${f1(y)}" r="2.7" fill="#f7f5f0" stroke="${C.ink}" stroke-width=".7" opacity=".62"/>`);
  }
}
function runwayPath(to) {
  const pts = [];
  for (let i = NOW * 10; i <= to * 10; i++) {
    const t = (i / 10 - 1) / 35;
    const [x, y] = arcAt(t);
    const dx = AX1 - AX0, dy = -AH * Math.PI * Math.cos(Math.PI * t);
    const len = Math.hypot(dx, dy);
    pts.push([x + (dy / len) * 8, y - (dx / len) * 8]);
  }
  return poly(pts);
}
function moonTick(i, color, len = 8) {
  const [x, y] = moonAt(i);
  return `<line x1="${f1(x)}" y1="${f1(y - 4)}" x2="${f1(x)}" y2="${f1(y - 4 - len)}" stroke="${color}" stroke-width="1.3"/>`;
}
put(`<g class="pv-not-b"><path d="${runwayPath(21)}" fill="none" stroke="${C.sig}" stroke-width="2" stroke-linecap="round"/>${moonTick(21, C.sig, 10)}
  <text x="${f1(moonAt(21)[0] + 6)}" y="${f1(moonAt(21)[1] - 20)}" class="pen sig">cash runs dry</text></g>`);
function pennant(i, drop, html, cls = '') {
  const [x, y] = moonAt(i);
  return `<line x1="${f1(x)}" y1="${f1(y + 4)}" x2="${f1(x)}" y2="${f1(y + drop)}" stroke="${C.ink}" stroke-width=".7" opacity=".5"/>` +
    `<circle cx="${f1(x)}" cy="${f1(y + drop)}" r="1.6" fill="${C.ink}" opacity=".7"/>` +
    `<text x="${f1(x + 6)}" y="${f1(y + drop + 4)}" class="pen ${cls}">${html}</text>`;
}
put(`<g id="pennants">
  ${pennant(17, 28, '<tspan class="bold">17</tspan>  Vesper bid closes')}
  <g class="pv-not-a">${pennant(18, 60, '<tspan class="bold">18</tspan>  shipping renewal')}</g>
  ${pennant(22, 30, '<tspan class="bold">22</tspan>  Corran cable bid')}
</g>`);
{
  const [x, y] = moonAt(NOW);
  put(`<g id="moon" style="cursor:pointer">
    <circle cx="${f1(x)}" cy="${f1(y)}" r="44" fill="url(#moonGlow)"/>
    <circle cx="${f1(x)}" cy="${f1(y)}" r="17" fill="#fdfaf2" stroke="${C.ink}" stroke-width=".8"/>
    <path d="M${f1(x)} ${f1(y - 17)} A17 17 0 0 0 ${f1(x)} ${f1(y + 17)} A9 17 0 0 1 ${f1(x)} ${f1(y - 17)}Z" fill="#d6dee5" opacity=".95"/>
    <circle cx="${f1(x)}" cy="${f1(y)}" r="24" fill="none" stroke="${C.ink}" stroke-width=".6" opacity=".25"/>
    <circle class="hold" cx="${f1(x)}" cy="${f1(y)}" r="24" fill="none" stroke="${C.sig}" stroke-width="2" stroke-linecap="round" transform="rotate(-90 ${f1(x)} ${f1(y)})" stroke-dasharray="0 151"/>
    <text x="${f1(x - 32)}" y="${f1(y + 4)}" text-anchor="end" class="moonlbl">Moon 14</text>
    <text x="${f1(x - 32)}" y="${f1(y + 21)}" text-anchor="end" class="tiny">of 36 &#183; hold to let it pass</text>
  </g>`);
}

/* -------------------------------------------------------------- water */
put(`<rect x="0" y="${WL}" width="${W}" height="${H - WL}" fill="url(#water)"/>`);
put(`<rect x="0" y="${WL}" width="820" height="${H - WL}" fill="url(#shoreGlow)"/>`);
put(`<g clip-path="url(#waterClip)">${[[250, 130], [600, 90], [980, 160], [1330, 130], [1560, 90]].map(([x, w]) =>
  `<path d="M${x} ${WL} L${x + w} ${WL} L${x + w - 140} ${WL + 520} L${x - 190} ${WL + 520}Z" fill="url(#shaft)" opacity=".5"/>`).join('')}</g>`);
{
  // the basin's far wall, seen through the water behind the section plane
  const far1 = [], far2 = [];
  for (let x = 0; x <= W; x += 4) {
    const a = SB[clamp(Math.round(x * 0.93 + 90), 0, W)], b = SB[clamp(Math.round(x * 0.86 + 210), 0, W)];
    far1.push([x, Math.max(WL + 18, WL + (a - WL) * 0.74 + 16 * Math.sin(x / 140))]);
    far2.push([x, Math.max(WL + 40, WL + (b - WL) * 0.55 + 22 * Math.sin(x / 210 + 1))]);
  }
  put(`<path d="${poly([[0, H], ...far2, [W, H]])}Z" fill="#b9d2d4" opacity=".3"/>`);
  put(`<path d="${poly([[0, H], ...far1, [W, H]])}Z" fill="#a6bfca" opacity=".3"/>`);
}
put(`<rect x="0" y="${WL}" width="${W}" height="30" fill="url(#sheen)"/>`);
{
  const top = [], hl = [];
  for (let x = 124; x <= W; x += 3) { const y = WL - 1.1 - 1.1 * Math.sin(x / 23) - .7 * Math.sin(x / 7.3 + 1); top.push([x, y]); }
  put(`<path d="${poly([[124, WL + 1], ...top, [W, WL + 1]])}Z" fill="#cbe7de"/>`);
  put(`<path d="${poly(top)}" fill="none" stroke="#ffffff" stroke-width="1" opacity=".9"/>`);
}

/* marine snow and one whale: the deep is alive, and big */
{
  let m = '';
  for (let i = 0; i < 150; i++) {
    const x = 880 + R() * 1000, y = 420 + Math.pow(R(), .8) * 660;
    if (y > GB[clamp(Math.round(x), 0, W)] - 4) continue;
    m += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(.5 + R() * .8)}" opacity="${f1(.25 + R() * .45)}"/>`;
  }
  put(`<g id="snow" fill="#ffffff">${m}</g>`);
  // a sperm whale, far behind the section plane, hazed by distance
  put(`<g id="whale" transform="translate(1508,640) rotate(14) scale(1.05)" fill="#7f90b2" opacity=".42">
    <path d="M0 0 C 2 -11, 14 -14, 34 -12 C 52 -10, 70 -6, 86 -2 C 92 -1, 98 0, 104 3 L 116 -4 C 117 -1, 116 4, 112 6 C 116 9, 117 13, 116 15 L 104 8 C 90 10, 60 12, 30 10 C 12 9, 0 6, 0 0Z"/>
  </g>`);
}

/* compute heat rising through the shelf water */
function plume(x, wTop, strength) {
  const y0 = sb(x) + 1;
  let s = `<path d="M${x - 9} ${f1(y0)} C ${x - 16} ${f1(y0 - 26)}, ${x - wTop} ${WL + 26}, ${x - wTop - 6} ${WL + 1} L ${x + wTop + 6} ${WL + 1} C ${x + wTop} ${WL + 26}, ${x + 16} ${f1(y0 - 26)}, ${x + 9} ${f1(y0)} Z" fill="url(#plume)" opacity="${strength}"/>`;
  for (let k = 0; k < 3; k++) {
    const ox = (k - 1) * 6;
    s += `<path d="M${x + ox} ${f1(y0)} C ${x + ox - 8} ${f1(y0 - 14)}, ${x + ox + 9} ${f1(y0 - 28)}, ${x + ox * 1.8} ${WL + 4}" fill="none" stroke="#ff8a55" stroke-width=".5" opacity="${0.12 * strength}" class="shim" style="animation-delay:${k * 1.3}s"/>`;
  }
  return s;
}
put(`<g id="plume">${plume(258, 24, 1)}</g>`);

/* currents: Tidewatch's layer. Tapered streaks; crisp where measured, thin and dotted where guessed. */
const SBS = (() => { const o = new Float32Array(W + 1); for (let x = 0; x <= W; x++) { let a = 0, n = 0; for (let k = Math.max(0, x - 90); k <= Math.min(W, x + 90); k += 3) { a += SB[k]; n++; } o[x] = a / n; } return o; })();
function streak(x0, x1, f, wob, ph, th) {
  const top = [], bot = [];
  const n = Math.max(3, Math.round((x1 - x0) / 4));
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n;
    const t0 = WL + 8, b0 = Math.min(sb(x), SBS[clamp(Math.round(x), 0, W)]) - 10;
    const y = t0 + f * (b0 - t0) + Math.sin(x / 80 + ph) * wob;
    const w = th * Math.sin(Math.PI * i / n);
    top.push([x, y - w]); bot.unshift([x, y + w]);
  }
  return poly(top.concat(bot)) + 'Z';
}
{
  let s = '';
  const layers = [0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.82];
  layers.forEach((f, i) => {
    let x = 868 + R() * 30;
    while (x < 1232) {
      const len = 40 + R() * 80, x1 = Math.min(1234, x + len);
      const measured = x1 < SURVEY.done + 10;
      if (measured) s += `<path d="${streak(x, x1, f, 4, i * 1.7, 1.1 + R() * .5)}" fill="#ffffff" opacity="${f1(.55 + R() * .3)}"/>`;
      else s += `<path d="${streak(x, x1, f, 4, i * 1.7, .5)}" fill="#ffffff" opacity=".32"/>`;
      x = x1 + 14 + R() * 30;
    }
  });
  [0.35, 0.68].forEach((f, i) => {
    let x = 452 + R() * 20;
    while (x < 840) { const len = 30 + R() * 60, x1 = Math.min(850, x + len); s += `<path d="${streak(x, x1, f, 2, i * 2, .8)}" fill="#ffffff" opacity=".42"/>`; x = x1 + 20 + R() * 40; }
  });
  put(`<g id="currents" clip-path="url(#waterClip)">${s}</g>`);
}

/* life: a school over the outer shelf */
{
  let s = '';
  const cx = 412, cy = 318;
  for (let i = 0; i < 140; i++) {
    const u = R() * 2 - 1, v = R() * 2 - 1;
    if (u * u + v * v > 1) continue;
    const taper = 1 - Math.max(0, u) * .55;
    const x = cx + u * 46, y = cy + v * 9 * taper + Math.sin(u * 2.4) * 4;
    const ang = Math.cos(u * 2.4) * .18 - .05;
    s += `<line x1="${f1(x)}" y1="${f1(y)}" x2="${f1(x + 3.6 * Math.cos(ang))}" y2="${f1(y + 3.6 * Math.sin(ang))}"/>`;
  }
  put(`<g id="shoal" stroke="#2b3d47" stroke-width=".9" opacity=".62" stroke-linecap="round">${s}</g>`);
}

/* soundings: the material of knowledge.
   Every sounding hangs a faint plumb line and leaves a bright fringe at the seabed it pinned. */
{
  let faint = '', fringe = '', pins = '';
  for (const x of SOUND) {
    const y = sb(x);
    if (y <= WL + 6) continue;
    faint += `<line x1="${f1(x)}" y1="${WL + 2}" x2="${f1(x)}" y2="${f1(y - 1)}"/>`;
    const h = Math.min(54, (y - WL) * 0.7);
    fringe += `<rect x="${f1(x - .45)}" y="${f1(y - h)}" width=".9" height="${f1(h - 1)}"/>`;
    pins += `<circle cx="${f1(x)}" cy="${f1(y)}" r="1.3"/>`;
  }
  put(`<g id="plumbs" stroke="#ffffff" stroke-width=".6" opacity=".26">${faint}</g>`);
  put(`<g id="fringe" fill="url(#fringe)">${fringe}</g>`);
  // this moon's soundings under Petrel: the harp, being played right now
  let harp = '';
  for (const x of SOUND) if (x > SURVEY.done - 64 && x < SURVEY.done) harp += `<rect x="${f1(x - .5)}" y="${WL + 3}" width="1" height="${f1(sb(x) - WL - 4)}"/>`;
  put(`<g id="harp" fill="url(#harpW)" class="pv-not-a">${harp}</g>`);
  put(`<g id="pins" fill="${C.sig}">${pins}</g>`);
}
/* Abyssal's soundings over the same Banks: the race, in their ink */
{
  let s = '';
  for (let x = 690; x < 856; x += 5) s += `<rect x="${f1(x - .35)}" y="${WL + 3}" width=".7" height="${f1(sb(x) - WL - 4)}"/>`;
  put(`<g id="abyHarp" fill="url(#harpA)">${s}</g>`);
}

/* gliders: twelve, spread through the shelf water, wings out */
{
  let s = '';
  const G = [[226, 318], [246, 326], [262, 316], [278, 334], [292, 321], [306, 342], [318, 326], [332, 350], [344, 333], [258, 340], [286, 349], [318, 356]];
  G.forEach(([x, y], i) => {
    const yy = Math.min(y, sb(x) - 9), ang = i % 2 ? 20 : -20;
    s += `<g transform="translate(${x},${f1(yy)}) rotate(${ang})"><path d="M-4 0 C -4 -1.3, 3 -1.4, 4.4 0 C 3 1.4, -4 1.3, -4 0Z" fill="${C.sig}"/><path d="M-3.6 -.6 L-5.2 -2.6" stroke="${C.sig}" stroke-width=".8" stroke-linecap="round"/></g>`;
  });
  put(`<g id="gliders">${s}</g>`);
}

/* ------------------------------------------------------------ the ground */
// The cut earth: a pale mineral laid down in strata that remember the seabed's shape.
const smooth = (arr, win) => {
  const o = new Float32Array(W + 1), half = Math.floor(win / 2);
  for (let x = 0; x <= W; x++) {
    let a = 0, n = 0;
    for (let k = Math.max(0, x - half); k <= Math.min(W, x + half); k += 2) { a += arr[k]; n++; }
    o[x] = a / n;
  }
  return o;
};
{
  // the band of possible seabeds
  const band = [];
  for (let x = 124; x <= 1846; x += 2) band.push([x, LO[x]]);
  for (let x = 1846; x >= 124; x -= 2) band.push([x, HI[x]]);
  put(`<path d="${poly(band)}Z" fill="#eef0ea" opacity=".5"/>`);

  const offs = [0, 16, 34, 58, 88, 124, 168, 220, 282, 354, 436, 528, 632, 748];
  const tones = ['#e8eae4', '#e3e6df', '#e7e9e3', '#e1e4dd', '#e4e6e0', '#dee2db', '#e1e4dd', '#dbdfd8', '#dee1da', '#d8dcd5', '#dbded7', '#d5d9d2', '#d8dbd4', '#d2d6cf'];
  let fills = '', lines = '';
  offs.forEach((o, k) => {
    const sm = o === 0 ? GB : smooth(GB, 24 + o * 1.5);
    const pts = [[-2, H + 2]];
    for (let x = 0; x <= W; x += 3) pts.push([x, Math.max(GB[x], sm[x] + o)]);
    pts.push([W + 2, GB[W] + o], [W + 2, H + 2]);
    fills += `<path d="${poly(pts)}Z" fill="${tones[k]}"/>`;
    if (k > 0) {
      let seg = [];
      for (let x = 0; x <= W; x += 3) {
        const y = sm[x] + o;
        if (y < GB[x] + 3 || y > H + 2) { if (seg.length > 1) lines += `<path d="${poly(seg)}"/>`; seg = []; continue; }
        seg.push([x, y]);
      }
      if (seg.length > 1) lines += `<path d="${poly(seg)}"/>`;
    }
  });
  put(`<g id="ground">${fills}</g>`);
  put(`<g id="strata" fill="none" stroke="#c9cec5" stroke-width=".8" opacity=".9" mask="url(#textMask)">${lines}</g>`);
}

/* sediment: what the seabed is made of, where Lantern Deep knows it */
const SED = [
  [138, 262, 'pSand'], [292, 378, 'pSand'], [398, 438, 'pGravel'],
  [452, 520, 'pSand'], [588, 640, 'pGravel'], [758, 800, 'pMud'],
  [890, 1010, 'pRock'],
];
const GAPS = [[440, 452, 'pSand'], [520, 588, 'pSand'], [640, 758, 'pGravel'], [800, 852, 'pMud']];
function bandPath(x0, x1, th = 10, off = 1) {
  const top = [], bot = [];
  for (let x = x0; x <= x1; x += 2) { top.push([x, sb(x) + off]); bot.unshift([x, sb(x) + off + th]); }
  return poly(top.concat(bot)) + 'Z';
}
{
  let s = '';
  for (const [a, b, p] of SED) s += `<path d="${bandPath(a, b)}" fill="url(#${p})"/>`;
  // Bedrock's guesses where nobody has sampled: faint, outlined in dots
  for (const [a, b, p] of GAPS) s += `<path d="${bandPath(a, b)}" fill="#f1f2ee"/><path d="${bandPath(a, b)}" fill="url(#${p})" opacity=".3"/><path d="${bandPath(a, b)}" fill="none" stroke="${C.ink}" stroke-width=".55" stroke-dasharray="1.5 2.5" stroke-opacity=".5"/>`;
  put(`<g id="sediment">${s}</g>`);
}

/* the seabed line: crisp where measured, dissolving into the shimmer where not */
{
  let s = '', seg = [], cur = -1;
  const flush = () => { if (seg.length > 1 && cur > 0) s += `<path d="${poly(seg)}" opacity="${cur}"/>`; };
  for (let x = 0; x <= W; x += 2) {
    const o = Math.round(clamp(1 - AMP[x] / 8, 0, 1) * 10) / 10;
    if (o !== cur) { flush(); seg = seg.length ? [seg[seg.length - 1]] : []; cur = o; }
    seg.push([x, SB[x]]);
  }
  flush();
  put(`<g id="seabed" fill="none" stroke="${C.ink}" stroke-width="1.3" stroke-linejoin="round">${s}</g>`);
  let c = '', w = '';
  for (const cand of CANDS) {
    let pts = [], warm = false;
    const flushC = () => { if (pts.length > 1) { const d = `<path d="${poly(pts)}"/>`; if (warm) w += d; else c += d; } pts = []; };
    for (let x = 124; x <= 1846; x += 3) {
      const isWarm = x >= EMBER;
      if (isWarm !== warm) { const last = pts[pts.length - 1]; flushC(); warm = isWarm; if (last) pts.push(last); }
      if (AMP[x] > 1.2) pts.push([x, cand[x]]); else flushC();
    }
    flushC();
  }
  put(`<g id="candidates" fill="none" stroke="#3a3c5a" stroke-width=".65" opacity=".5" class="shim">${c}</g>`);
  put(`<g id="candWarm" fill="none" stroke="#b4532f" stroke-width=".65" opacity=".46" class="shim">${w}</g>`);
}
put(`<g class="pv-not-a pv-not-b pv-not-c"><text x="494" y="430" class="pen"><tspan style="font-family:Newsreader,serif;font-style:italic;font-size:calc(14px * var(--k));fill:#1c2a33">Bedrock v2</tspan>  training, 6 of 10</text>${fitGlyph(708, 425, .74, .6)}<text x="494" y="446" class="pen">heading for <tspan class="bold">74%</tspan>: has seen <tspan class="bold">38%</tspan> of this seabed</text></g>`);
/* the bid area, hugging the Banks' seabed */
{
  const pts = [];
  for (let x = 452; x <= 850; x += 3) pts.push([x, sb(x) - 7]);
  put(`<g id="bidArea"><path d="${poly(pts)}" fill="none" stroke="${C.sig}" stroke-width="1.1" opacity=".9"/>
    <line x1="452" y1="${f1(sb(452) - 12)}" x2="452" y2="${f1(sb(452) - 2)}" stroke="${C.sig}" stroke-width="1.1"/>
    <line x1="850" y1="${f1(sb(850) - 12)}" x2="850" y2="${f1(sb(850) - 2)}" stroke="${C.sig}" stroke-width="1.1"/></g>`);
}

/* ------------------------------------------- the lantern hall (compute, in the bedrock) */
// 64 units as lamps in a hall cut under the home shelf. 48 owned + 16 leased (behind the dashed wall).
// Signal lamps are training, pale lamps are serving, dark sockets are idle. The heat goes up as the plume.
const HALL = { x0: 142, x1: 432, y0: 446, y1: 512 };
function hallLamps(kinds, cols, x0, pitchX, y0, pitchY, rows) {
  let s = '';
  kinds.forEach((k, i) => {
    const c = Math.floor(i / rows), r = i % rows;
    const x = x0 + c * pitchX, y = y0 + r * pitchY;
    if (k === 't') s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="5.5" fill="#ff6a30" opacity=".22"/><circle cx="${f1(x)}" cy="${f1(y)}" r="2.3" fill="#ff7a40"/>`;
    else if (k === 's') s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="4.5" fill="#e9f3f2" opacity=".12"/><circle cx="${f1(x)}" cy="${f1(y)}" r="2.1" fill="#e4eeee"/>`;
    else s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="2" fill="none" stroke="#7d8b93" stroke-width=".7"/>`;
  });
  return s;
}
{
  const { x0, x1, y0, y1 } = HALL;
  let s = '';
  s += `<path d="M252 ${f1(sb(252) + 2)} L252 ${y0 - 2}" stroke="${C.ink}" stroke-width="2.2"/><path d="M262 ${f1(sb(262) + 2)} L262 ${y0 - 2}" stroke="${C.ink}" stroke-width=".9"/>`;
  const bw = (x1 - x0 - 3 * 3) / 4;
  const bays = [Array(16).fill('t'), Array(16).fill('t'), [...Array(2).fill('t'), ...Array(10).fill('s'), ...Array(4).fill('i')], [...Array(6).fill('t'), ...Array(10).fill('s')]];
  bays.forEach((kinds, b) => {
    const bx = x0 + b * (bw + 3), leased = b === 3;
    const d = `M${f1(bx)} ${y1} L${f1(bx)} ${y0 + 8} C${f1(bx + bw * .1)} ${y0 - 2} ${f1(bx + bw * .9)} ${y0 - 2} ${f1(bx + bw)} ${y0 + 8} L${f1(bx + bw)} ${y1}Z`;
    s += leased ? `<path d="${d}" fill="#2c3740" stroke="${C.ink}" stroke-width="1" stroke-dasharray="3 2.5"/>` : `<path d="${d}" fill="#26313a"/>`;
    s += hallLamps(kinds, 4, bx + bw / 2 - 1.5 * 15, 15, y0 + 17, 12, 4);
  });
  s += `<line x1="${x0 - 10}" y1="${y1}" x2="${x1 + 10}" y2="${y1}" stroke="${C.ink}" stroke-width="1.3"/>`;
  put(`<g id="hall">${s}</g>`);
  put(`<g class="pv-not-b"><text x="${x0}" y="${y1 + 23}" class="st"><tspan class="bold">The Lantern Hall</tspan>  64 units, 16 of them leased</text>
    <text x="${x0}" y="${y1 + 39}" class="tiny"><tspan class="sig">40 training</tspan>  &#183;  20 serving  &#183;  4 idle  &#183;  lease price +18%</text></g>`);
}

/* ------------------------------------------------------- land above water */
{
  const top = [];
  for (let x = 0; x <= 126; x += 2) top.push([x, SB[x]]);
  put(`<path d="${poly(top)}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`);
}

/* ------------------------------------------------------------ vessels */
// Research vessel in profile: stern at 0, bow at L, waterline at 0.
function vessel(x, L, o = {}) {
  const hull = o.hull || C.sig, sup = o.sup || '#fbfbf8', ink = o.ink || C.ink;
  const P = (px, py) => `${f1(px)},${f1(py)}`;
  let s = `<g transform="translate(${x},${WL})">`;
  s += `<path d="M${P(L * .46, -11)} L${P(L * .46, -25)} L${P(L * .62, -27)} L${P(L * .76, -27)} L${P(L * .82, -11)}Z" fill="${sup}" stroke="${ink}" stroke-width=".8"/>`;
  s += `<path d="M${P(L * .56, -27)} L${P(L * .56, -34)} L${P(L * .71, -34)} L${P(L * .74, -27)}" fill="${sup}" stroke="${ink}" stroke-width=".8"/>`;
  s += `<line x1="${f1(L * .63)}" y1="-23" x2="${f1(L * .79)}" y2="-23" stroke="${ink}" stroke-width="1.6" opacity=".8"/>`;
  s += `<line x1="${f1(L * .64)}" y1="-34" x2="${f1(L * .64)}" y2="-52" stroke="${ink}" stroke-width=".9"/><line x1="${f1(L * .6)}" y1="-46" x2="${f1(L * .68)}" y2="-46" stroke="${ink}" stroke-width=".8"/>`;
  s += `<rect x="${f1(L * .4)}" y="-24" width="${f1(L * .05)}" height="13" fill="${sup}" stroke="${ink}" stroke-width=".8"/>`;
  s += `<path d="M${P(L * .03, -11)} L${P(L * .09, -31)} L${P(L * .15, -11)}" fill="none" stroke="${ink}" stroke-width="1"/>`;
  s += `<line x1="${f1(L * .09)}" y1="-31" x2="${f1(L * .09)}" y2="-20" stroke="${ink}" stroke-width=".6"/>`;
  s += `<path d="M${P(2, -11)} L${P(L * .8, -12)} Q${P(L * .93, -12.5)} ${P(L, -17)} Q${P(L * .965, -3)} ${P(L * .91, 6)} L${P(L * .14, 7)} Q${P(L * .04, 6)} ${P(0, 1)} Z" fill="${hull}" stroke="${ink}" stroke-width=".8"/>`;
  s += `<line x1="2" y1="-7.5" x2="${f1(L * .95)}" y2="-8.5" stroke="${sup}" stroke-width="1.1" opacity=".9"/>`;
  if (o.deck) s += o.deck(L);
  s += `</g>`;
  s += `<rect x="${x - 2}" y="${WL + 0.6}" width="${L + 4}" height="9" fill="#c2e0d8" opacity=".55"/>`;
  return s;
}
function wake(x, len, dir = -1) {
  let s = '';
  for (let k = 0; k < 3; k++) {
    const x0 = x + dir * k * 10, x1 = x + dir * (len - k * 18);
    s += `<path d="M${x0} ${WL - .5 + k * .3} Q ${(x0 + x1) / 2} ${WL - 2.2 + k}, ${x1} ${WL - .5}" fill="none" stroke="#ffffff" stroke-width="${1.6 - k * .4}" opacity="${.9 - k * .25}"/>`;
  }
  return s;
}
function birds(list) {
  return list.map(([x, y, s]) => `<path d="M${x - 4 * s} ${y} Q ${x - 2 * s} ${y - 2.5 * s}, ${x} ${y} Q ${x + 2 * s} ${y - 2.5 * s}, ${x + 4 * s} ${y}" fill="none" stroke="${C.ink}" stroke-width=".9" opacity=".7"/>`).join('');
}

// Kittiwake, in refit at the home quay
put(`<path d="M92 ${WL - 3} L138 ${WL - 3}" stroke="${C.ink}" stroke-width="2"/>`);
put(vessel(120, 104, {}));
put(`<g stroke="${C.ink}" stroke-width=".9" fill="none"><path d="M150 ${WL - 4} L156 ${WL - 74} L206 ${WL - 74} L212 ${WL - 4}"/><path d="M156 ${WL - 66} L206 ${WL - 66}"/><line x1="181" y1="${WL - 66}" x2="181" y2="${WL - 42}" stroke-dasharray="2 2"/></g>`);

// HQ: a pavilion and the Lantern on the headland
put(`<g id="hq">
  <rect x="10" y="194" width="82" height="16" fill="#f7f7f3" stroke="${C.ink}" stroke-width=".9"/>
  <line x1="14" y1="201" x2="88" y2="201" stroke="${C.ink}" stroke-width="2.2" opacity=".75"/>
  <path d="M44 194 L46 140 L56 140 L58 194Z" fill="#f7f7f3" stroke="${C.ink}" stroke-width=".9"/>
  <circle cx="51" cy="132" r="28" fill="url(#lamp)" opacity=".55" class="breathe"/>
  <rect x="43" y="126" width="16" height="14" fill="#ffd2b0" stroke="${C.ink}" stroke-width=".9"/>
  <line x1="51" y1="126" x2="51" y2="140" stroke="${C.ink}" stroke-width=".6"/>
  <path d="M41 126 L51 117 L61 126Z" fill="${C.sig}" stroke="${C.ink}" stroke-width=".8"/>
  <line x1="51" y1="117" x2="51" y2="106" stroke="${C.ink}" stroke-width=".8"/>
  <line x1="82" y1="194" x2="82" y2="166" stroke="${C.ink}" stroke-width=".8"/><line x1="77" y1="174" x2="87" y2="174" stroke="${C.ink}" stroke-width=".7"/>
</g>`);

// Petrel, running the Halde survey line, profiling currents
const PX = 1008;
put(`<g id="petrel" class="pv-not-a">
  ${wake(PX, 110)}
  <line x1="${PX + 11}" y1="${WL + 4}" x2="${PX + 11}" y2="${f1(sb(PX + 11) - 24)}" stroke="${C.ink}" stroke-width=".7"/>
  <rect x="${PX + 7}" y="${f1(sb(PX + 11) - 32)}" width="8" height="9" rx="1.5" fill="${C.sig}" stroke="${C.ink}" stroke-width=".6"/>
  ${vessel(PX, 120, { deck: L => `<path d="M${f1(L * .18)} -14.5 h10" stroke="${C.sig}" stroke-width="3" stroke-linecap="round"/><path d="M${f1(L * .29)} -14.5 h10" stroke="${C.sig}" stroke-width="3" stroke-linecap="round"/>` })}
</g>`);
put(`<g id="track"><line x1="${SURVEY.from}" y1="${WL + 3}" x2="${SURVEY.done}" y2="${WL + 3}" stroke="${C.sig}" stroke-width="1.6"/>
  <line x1="${SURVEY.done}" y1="${WL + 3}" x2="${SURVEY.to}" y2="${WL + 3}" stroke="${C.sig}" stroke-width="1.6" stroke-dasharray="1 5" stroke-linecap="round"/></g>`);

// Abyssal Analytics' survey ship over the Banks
put(vessel(724, 166, { hull: C.abyssal, sup: '#e9e7ef', ink: '#241f33', deck: L => `<rect x="${f1(L * .86)}" y="-19" width="${f1(L * .1)}" height="2" fill="#241f33"/>` }));

// Tidewright's workboat at the sill
put(vessel(1236, 62, { hull: C.tide, sup: '#f3f7f4', ink: '#163c32' }));

// the shipping alliance's traffic across Halde: the client's lane, a ghost on the horizon
put(`<g id="cargo" opacity=".6" transform="translate(904,${WL - 1}) scale(.5)" fill="#ffffff" stroke="${C.ink}" stroke-width="1.2" stroke-dasharray="3 2">
  <path d="M0 -10 L148 -10 L158 -18 L154 2 L4 2Z"/><path d="M14 -10 v-12 h28 v12 M46 -10 v-16 h30 v16 M80 -10 v-12 h30 v12 M114 -10 v-14 h22 v14"/><path d="M4 -10 v-26 h12 v26"/>
</g>`);

/* turbines the wind consortium wants: ghosts until someone can prove the seabed */
function turbine(x, hubY, rot, solid = false) {
  const st = solid ? `stroke="${C.ink}" stroke-width=".9" fill="#ffffff"` : `stroke="#ffffff" stroke-width="1.25" fill="#ffffff" fill-opacity=".28" stroke-dasharray="4 3"`;
  let s = `<g ${st}>`;
  s += `<path d="M${x - 3} ${WL} L${x - 1.6} ${hubY} L${x + 1.6} ${hubY} L${x + 3} ${WL}Z"/>`;
  s += `<rect x="${x - 3}" y="${hubY - 4}" width="13" height="7" rx="2"/>`;
  for (let k = 0; k < 3; k++) {
    s += `<path transform="rotate(${rot + k * 120} ${x} ${hubY})" d="M${x} ${hubY - 2} C ${x + 4} ${hubY - 18}, ${x + 3} ${hubY - 38}, ${x} ${hubY - 54} C ${x - 2} ${hubY - 36}, ${x - 3} ${hubY - 16}, ${x} ${hubY - 2}Z"/>`;
  }
  s += `</g>`;
  const yb = sb(x);
  s += `<line x1="${x}" y1="${WL + 2}" x2="${x}" y2="${f1(yb - 9)}" stroke="#ffffff" stroke-width="${solid ? 4 : 3}" opacity="${solid ? .95 : .7}" ${solid ? '' : 'stroke-dasharray="3 3"'}/>`;
  return s;
}
put(`<g id="turbines" class="pv-not-a pv-not-c">${[[482, 188, 8], [556, 180, 47], [630, 184, 81], [690, 192, 23]].map(([x, h, r]) => turbine(x, h, r)).join('')}</g>`);

/* AUV-3: past its rated depth in Corran Trench, contact uncertain */
{
  const x = 1440, y = 1008;
  put(`<g id="auv3">
    <line x1="1300" y1="976" x2="1660" y2="976" stroke="${C.sig}" stroke-width=".9" stroke-dasharray="5 4" clip-path="url(#waterClip)"/>
    <text x="1376" y="968" class="tiny sig">fleet rated depth, 1110 fm</text>
    <path d="M${x} ${y - 12} L${x} 700" stroke="${C.sig}" stroke-width=".9" stroke-dasharray="1 7" opacity=".7"/>
    <g transform="translate(${x},${y}) rotate(12)"><path d="M-13 0 C -13 -3.4, 9 -3.4, 12 0 C 9 3.4, -13 3.4, -13 0Z" fill="${C.sig}" stroke="${C.ink}" stroke-width=".7"/><path d="M-13 0 l-4 -4 M-13 0 l-4 4" stroke="${C.ink}" stroke-width=".8"/></g>
    <circle cx="${x}" cy="${y}" r="16" fill="none" stroke="${C.sig}" stroke-width=".8" opacity=".5" class="breathe"/>
  </g>`);
}

/* the telecom's cable route into Corran: a ghost following a seabed nobody has drawn */
{
  const pts = [[1270, WL + 2]];
  for (let x = 1274; x <= 1690; x += 4) pts.push([x, sb(x) - 14]);
  put(`<path d="${poly(pts)}" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="6 5" opacity=".85" clip-path="url(#waterClip)"/>`);
  put(`<circle cx="1270" cy="${WL - 2}" r="3" fill="#ffffff" stroke="${C.ink}" stroke-width=".8"/>`);
}

/* Ember Ridge: locked, known only from old charts. Warm threads rise from its vents. */
{
  let e = '';
  [[1808, 1], [1836, .8], [1868, .9]].forEach(([x, k], i) => {
    const y = sb(x);
    e += `<path d="M${x - 3} ${f1(y + 2)} L${x - 1.5} ${f1(y - 14 * k)} L${x + 1.5} ${f1(y - 14 * k)} L${x + 3} ${f1(y + 2)}Z" fill="#b4532f" opacity=".5"/>`;
    for (let j = 0; j < 3; j++) e += `<path d="M${x + (j - 1) * 2} ${f1(y - 14 * k)} C ${x - 8 + j * 6} ${f1(y - 40)}, ${x + 10 - j * 5} ${f1(y - 70)}, ${x - 4 + j * 5} ${f1(y - 120 - j * 20)}" fill="none" stroke="#d4683e" stroke-width=".7" opacity=".38" class="shim" style="animation-delay:${i + j * .7}s"/>`;
  });
  put(`<g id="ember">${e}</g>`);
}

/* the depth ruler: fathoms, and how deep the fleet is rated to go */
{
  let r = '';
  const x = 1896, fm = y => Math.round((y - WL) * 1.6);
  r += `<line x1="${x}" y1="${WL}" x2="${x}" y2="${H}" stroke="${C.ink}" stroke-width=".7" opacity=".4"/>`;
  for (let y = WL; y <= H - 40; y += 25) {
    const major = (y - WL) % 125 === 0;
    r += `<line x1="${x - (major ? 9 : 4)}" y1="${y}" x2="${x}" y2="${y}" stroke="${C.ink}" stroke-width=".7" opacity=".45"/>`;
    if (major && y > WL) r += `<text x="${x - 13}" y="${y + 4}" text-anchor="end" class="tiny">${fm(y)} fm</text>`;
  }
  put(`<g id="ruler">${r}</g>`);
}

/* ------------------------------------------------------- region names */
put(`<text x="146" y="${WL + 27}" class="region" style="font-size:calc(20px * var(--k))">Shelf North</text>`);
put(`<text x="716" y="${WL + 28}" class="region" style="font-size:calc(20px * var(--k))">Vesper Banks</text>`);
put(`<text x="892" y="${WL + 72}" class="region">Halde Strait</text>`);
put(`<text x="1292" y="${WL + 150}" class="region deep">Corran Trench</text>`);
put(`<text x="1610" y="${WL + 150}" class="region deep">Ember Ridge</text>`);

/* model fit glyph: a model is not a bar. It is a line laid over the world's line; the gap is its error.
   A model still training only draws part of its line. */
function fitGlyph(x, y, acc, trained = 1, w = 58) {
  const wl = [], ml = [];
  for (let i = 0; i <= 29; i++) {
    const u = i / 29, xx = x + u * w;
    const yw = y + Math.sin(u * 7.2 + .6) * 3.2 + Math.sin(u * 15 + 1) * 1.2;
    wl.push([xx, yw]);
    if (u <= trained + 1e-6) ml.push([xx, yw + (1 - acc) * 13 * Math.sin(u * 4.1 + 2.2)]);
  }
  let g = `<path d="${poly(wl)}" fill="none" stroke="${C.ink}" stroke-width=".9" opacity=".7"/>`;
  g += `<path d="${poly(ml)}" fill="none" stroke="${C.sig}" stroke-width="1.3" stroke-linecap="round"/>`;
  if (trained < 1) g += `<circle cx="${f1(ml[ml.length - 1][0])}" cy="${f1(ml[ml.length - 1][1])}" r="1.8" fill="${C.sig}"/>`;
  return g;
}

/* ------------------------------------------------------------ labels */
function label(x, y, name, status, opts = {}) {
  const anchor = opts.anchor || 'start';
  let s = '';
  if (opts.lead) s += `<path class="lead" d="${opts.lead}"/>`;
  if (name) s += `<text x="${x}" y="${y}" text-anchor="${anchor}" class="nm" ${opts.nmStyle || ''}>${name}</text>`;
  [].concat(status || []).forEach((st, k) => { s += `<text x="${x}" y="${y + 16 + k * 15}" text-anchor="${anchor}" class="st">${st}</text>`; });
  return `<g ${opts.attrs || ''}>${s}</g>`;
}
put(label(132, 172, 'Kittiwake', 'refit, sails next moon', { lead: `M181 182 L181 ${WL - 76}` }));
put(label(470, 104, 'Planned turbines', 'wind consortium', { attrs: 'class="pv-not-a pv-not-c"' }));
put(label(724, 206, 'Abyssal Analytics', 'surveying the Banks', { nmStyle: `style="fill:${C.abyssal}"` }));
put(label(1008, 196, 'Petrel', ['current survey, 4 of 8', '2 AUVs aboard'], { attrs: 'class="pv-not-a"' }));
put(label(1280, 206, 'Tidewright', 'open to a data trade', { nmStyle: `style="fill:${C.tide}"` }));
put(`<text x="904" y="${WL - 24}" class="tiny">shipping lane</text>`);
put(`<text x="1418" y="${WL - 114}" text-anchor="end" class="tiny" style="fill:${C.abyssal}">Abyssal 41% &#183; +128 units</text>`);
put(`<text x="1556" y="${WL - 72}" text-anchor="middle" class="tiny" style="fill:${C.meridian}">Meridian 22%</text>`);
put(`<text x="1652" y="${WL - 40}" class="tiny pv-not-c" style="fill:${C.tide}">Tidewright 9%</text>`);
put(fitGlyph(516, 347, .64, 1, 32)); put(`<text x="366" y="352" class="st"><tspan style="font-family:Newsreader,serif;font-style:italic;font-size:calc(13.5px * var(--k));fill:#1c2a33">Shoal v1</tspan>  stocks 64%</text>`);
put(label(150, 394, '12 gliders', 'weather and life', { lead: `M246 330 L246 ${f1(sb(246) + 14)} L222 378`, nmStyle: 'style="font-size:calc(13.5px * var(--k))"' }));
put(label(900, WL + 104, 'Tidewatch v3', ['currents 81% &#183; serving 2 clients', 'Halde currents 54% charted'], {})); put(fitGlyph(1024, WL + 99, .81));
put(label(1292, WL + 176, 'Cable route', ['telecom &#183; needs half the trench charted', '9% charted today'], {}));
put(label(1466, 1016, 'AUV-3', 'below rated depth, contact uncertain', {}));
put(`<text x="1610" y="${WL + 172}" class="st">opens at tier 3</text><text x="1610" y="${WL + 187}" class="tiny">known from Meridian's old charts</text>`);


/* ================================================================ previews
   Hovering or choosing A, B or C projects that future into the same world. */
const PV = { a: '', b: '', c: '' };
function ghostVessel(x, L, color) {
  const P = (px, py) => `${f1(px)},${f1(py)}`;
  return `<g transform="translate(${x},${WL})" fill="${color}" fill-opacity=".14" stroke="${color}" stroke-width="1.1" stroke-dasharray="3 2">
    <path d="M${P(L * .46, -11)} L${P(L * .46, -25)} L${P(L * .62, -27)} L${P(L * .76, -27)} L${P(L * .82, -11)}Z"/>
    <path d="M${P(2, -11)} L${P(L * .8, -12)} Q${P(L * .93, -12.5)} ${P(L, -17)} Q${P(L * .965, -3)} ${P(L * .91, 6)} L${P(L * .14, 7)} Q${P(L * .04, 6)} ${P(0, 1)} Z"/>
    <path d="M${P(L * .03, -11)} L${P(L * .09, -31)} L${P(L * .15, -11)}" fill="none"/></g>`;
}
function filledGaps(opacity, tint) {
  let g = '';
  for (const [a, b, p] of GAPS) {
    g += `<path d="${bandPath(a, b)}" fill="url(#${p})" opacity="${opacity}"/>`;
    if (tint) g += `<path d="${bandPath(a, b)}" fill="${tint}" opacity=".28"/>`;
  }
  return g;
}
function proj(x, y, txt, cls = 'sig') { return `<text x="${x}" y="${y}" class="pen ${cls}" style="font-weight:500">${txt}</text>`; }
function moonMark(i, txt, dy = -16, color = C.sig) {
  const [x, y] = moonAt(i);
  return `<circle cx="${f1(x)}" cy="${f1(y)}" r="4.2" fill="${color}"/><text x="${f1(x)}" y="${f1(y + dy)}" text-anchor="middle" class="pen" style="fill:${color};font-weight:500">${txt}</text>`;
}
const solidTurbines = [[482, 188, 8], [556, 180, 47], [630, 184, 81], [690, 192, 23]].map(([x, h, r]) => turbine(x, h, r, true)).join('');

// A: send Petrel to the Banks
{
  let a = '';
  const route = [];
  for (let x = 1004; x >= 690; x -= 4) route.push([x, WL + 7 + Math.sin((x - 690) / 314 * Math.PI) * 5]);
  a += `<path d="${poly(route)}" fill="none" stroke="${C.sig}" stroke-width="1.6" stroke-dasharray="7 5"/>`;
  a += `<path d="M698 ${WL + 3} L688 ${WL + 7} L698 ${WL + 11}" fill="none" stroke="${C.sig}" stroke-width="1.6"/>`;
  a += solidTurbines;
  a += ghostVessel(560, 120, C.sig);
  // two moons of new soundings over the Banks
  for (let x = 452; x < 850; x += 4.5) a += `<rect x="${f1(x - .4)}" y="${WL + 3}" width=".8" height="${f1(sb(x) - WL - 4)}" fill="url(#harpW)" opacity=".75"/>`;
  a += filledGaps(.95);
  a += proj(494, 430, 'Bedrock 84% by moon 16'); a += proj(494, 446, 'seabed seen 38% → 66%');
  // Halde stalls
  a += `<line x1="${SURVEY.done}" y1="${WL + 3}" x2="${SURVEY.to}" y2="${WL + 3}" stroke="${C.ink3}" stroke-width="2.4"/>`;
  a += `<text x="${SURVEY.done + 6}" y="${WL + 20}" class="pen">survey paused two moons</text>`;
  a += proj(900, WL + 166, 'Tidewatch 81% → 79% by moon 17');
  // Tidewright reads the gap
  a += ghostVessel(1110, 62, C.tide);
  a += `<path d="M1232 ${WL + 6} Q 1200 ${WL + 12} 1178 ${WL + 7}" fill="none" stroke="${C.tide}" stroke-width="1.2" stroke-dasharray="4 3"/>`;
  a += `<text x="1110" y="${WL - 40}" class="pen" style="fill:${C.tide}">Tidewright moves into Halde</text>`;
  // the sky: what this does to the moons ahead
  a += moonMark(16, 'Bedrock 84%');
  a += pennant(18, 60, '<tspan class="bold" style="fill:#c8401a">18</tspan>  <tspan fill="#c8401a">shipping renewal at risk</tspan>');
  a += `<text x="470" y="104" class="nm">Turbines, likely yours</text><text x="470" y="120" class="st">bid strong at moon 17</text>`;
  PV.a = a;
}
// B: lease 32 more units and retrain on what you have
{
  let b = '';
  const { x0, x1, y1 } = HALL;
  const gy = y1 + 6, gh = 30;
  b += `<rect x="${x0}" y="${gy}" width="${x1 - x0}" height="${gh}" rx="4" fill="#2c3740" stroke="${C.sig}" stroke-width="1" stroke-dasharray="3 2.5"/>`;
  for (let i = 0; i < 32; i++) { const x = x0 + 12 + (i % 16) * 17.3, y = gy + 9 + Math.floor(i / 16) * 12; b += `<circle cx="${f1(x)}" cy="${f1(y)}" r="5.5" fill="#ff6a30" opacity=".22"/><circle cx="${f1(x)}" cy="${f1(y)}" r="2.3" fill="#ff7a40"/>`; }
  b += `<text x="${x0}" y="${gy + gh + 20}" class="pen sig" style="font-weight:500">The Lantern Hall, 96 units: +32 leased at spot price, −0.42M</text>`;
  // inference: the model leaning harder on what it already has
  for (const [a0, b0] of GAPS) for (let x = a0 + 4; x < b0; x += 9) b += `<line x1="${x1 + 2}" y1="${HALL.y0 + 20}" x2="${x}" y2="${f1(sb(x) + 6)}" stroke="${C.sig}" stroke-width=".5" opacity=".5"/>`;
  b += filledGaps(.6);
  for (const [a0, b0] of GAPS) b += `<path d="${bandPath(a0, b0)}" fill="url(#pLease)" opacity=".9"/>`;
  b += proj(494, 430, 'Bedrock 79–82% by moon 17'); b += proj(494, 446, 'same 38% of seabed, guessed harder');
  b += plume(258, 40, 1.6);
  b += `<path d="${runwayPath(19)}" fill="none" stroke="${C.sig}" stroke-width="2" stroke-linecap="round"/>${moonTick(19, C.sig, 10)}`;
  b += `<text x="${f1(moonAt(19)[0] + 6)}" y="${f1(moonAt(19)[1] - 22)}" class="pen sig">cash runs dry</text>`;
  b += moonMark(17, 'Bedrock 79–82%', -18);
  b += `<text x="1418" y="${WL - 128}" text-anchor="end" class="pen" style="fill:${C.abyssal};font-weight:500">Abyssal can outspend you here</text>`;
  PV.b = b;
}
// C: trade Halde currents for Tidewright's Banks samples
{
  let c = '';
  const strand = (off, col, dir) => {
    const xa = 1262, xb = 626, cy = 90 + off;
    const d = `M${xa} ${WL - 6} C ${xa} ${cy}, ${620 + off} ${cy}, ${xb + off * .6} ${WL - 6}`;
    const ex = dir < 0 ? xb + off * .6 : xa;
    const head = `M${ex - 5} ${WL - 16} L${ex} ${WL - 6} L${ex + 5} ${WL - 16}`;
    return `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.4" stroke-dasharray="6 4"/><path d="${head}" fill="none" stroke="${col}" stroke-width="1.4"/>`;
  };
  c += strand(0, C.tide, -1) + strand(14, C.sig, 1);
  c += `<text x="934" y="172" text-anchor="middle" class="pen" style="fill:${C.tide};font-weight:500">their Banks samples, to you</text>`;
  c += `<text x="934" y="188" text-anchor="middle" class="pen sig" style="font-weight:500">your Halde currents, to them</text>`;
  c += solidTurbines;
  c += filledGaps(.95, C.tide);
  for (const [a0, b0] of GAPS) for (let x = a0 + 5; x < b0; x += 11) c += `<circle cx="${x}" cy="${f1(sb(x) + 5)}" r="2" fill="${C.tide}"/>`;
  c += proj(494, 430, 'Bedrock 83% by moon 16'); c += proj(494, 446, 'seabed seen 38% → 63%, via Tidewright');
  // Halde currents now shared: tinted in their colour
  c += `<g clip-path="url(#waterClip)" opacity=".5">`;
  for (let k = 0; k < 5; k++) { const f = .16 + k * .16; let x = 892 + k * 9; while (x < 1210) { const x1 = Math.min(1220, x + 50); c += `<path d="${streak(x, x1, f, 4, k * 1.7, .8)}" fill="${C.tide}"/>`; x = x1 + 40; } }
  c += `</g>`;
  c += `<path d="M1624 ${WL - 11} L1624 ${WL - 44} L1648 ${WL - 44} L1648 ${WL - 11}Z" fill="#a9c9bd"/><text x="1654" y="${WL - 52}" class="pen" style="fill:${C.tide};font-weight:500">Tidewright 9% → 13%</text>`;
  c += `<text x="470" y="104" class="nm">Turbines, likely won</text><text x="470" y="120" class="st">Tidewright takes 25% of the payout</text>`;
  c += moonMark(16, 'Bedrock 83%');
  PV.c = c;
}
put(`<g class="pv pv-a">${PV.a}</g><g class="pv pv-b">${PV.b}</g><g class="pv pv-c">${PV.c}</g>`);

put(`<g id="menu" style="cursor:pointer" opacity=".7"><rect x="1866" y="14" width="34" height="34" fill="transparent"/><line x1="1876" y1="22" x2="1876" y2="38" stroke="${C.ink}" stroke-width="1.4"/><line x1="1883" y1="22" x2="1883" y2="42" stroke="${C.ink}" stroke-width="1.4"/><line x1="1890" y1="22" x2="1890" y2="33" stroke="${C.ink}" stroke-width="1.4"/><circle cx="1876" cy="38" r="1.7" fill="${C.sig}"/><circle cx="1883" cy="42" r="1.7" fill="${C.sig}"/><circle cx="1890" cy="33" r="1.7" fill="${C.sig}"/></g>`);
/* -------------------------------------------------------------- write */
svg.innerHTML = out.join('\n');

/* ------------------------------------------------------- fit to screen */
const stage = document.getElementById('stage');
function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = `translate(${(innerWidth - W * s) / 2}px, ${(innerHeight - H * s) / 2}px) scale(${s})`;
  document.documentElement.style.setProperty('--k', Math.min(1.2, Math.pow(1 / s, 0.5)).toFixed(3));
  document.body.classList.toggle('compact', s < 0.8);
}
addEventListener('resize', fit); fit();

/* -------------------------------------------------------- interaction */
const body = document.body;
const opts = [...document.querySelectorAll('#opts li')];
const TXT = {
  '':  { cash: '4.82', run: '7 moons', end: '21', pay: '2.6M', hint: 'Choose a way to see the Banks. The month passes when you let the moon go.' },
  a:   { cash: '4.82', run: '7 moons', end: '21', pay: '2.6M', hint: 'Petrel turns for the Banks. Hold the moon to let the month pass.' },
  b:   { cash: '4.40', run: '5 moons', end: '19', pay: '2.6M', hint: '32 units leased at spot price. Hold the moon to let the month pass.' },
  c:   { cash: '4.82', run: '7 moons', end: '21', pay: '1.95M', hint: 'Tidewright accepts. Hold the moon to let the month pass.' },
};
function choose(k) {
  body.dataset.choice = k;
  opts.forEach(li => li.classList.toggle('on', li.dataset.opt === k));
  const t = TXT[k];
  document.getElementById('cashN').textContent = t.cash;
  document.getElementById('runwayN').textContent = t.run;
  document.getElementById('runwayEnd').textContent = t.end;
  document.getElementById('payN').textContent = t.pay;
  document.getElementById('commitHint').textContent = t.hint;
  document.getElementById('ledger').classList.toggle('changed', k === 'b');
  document.getElementById('decision').classList.toggle('changed', k === 'c');
}
opts.forEach(li => li.addEventListener('mouseenter', () => { if (!body.dataset.choice) li.classList.add('peek'); }));
opts.forEach(li => {
  li.addEventListener('click', () => choose(body.dataset.choice === li.dataset.opt ? '' : li.dataset.opt));
  li.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); li.click(); } });
});
window.__choose = choose;
addEventListener('keydown', e => {
  if (e.key === '1' || e.key === '2' || e.key === '3') choose('abc'[+e.key - 1]);
  else if (e.key === 'Escape') choose('');
});
