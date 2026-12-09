// FATHOM · "Dead Reckoning" key frame (interaction-designer exploration)
// The season's future is the play surface. x = turns, y = the value chain
// from the seabed (bottom) up to cash (top). The present is a line you own.
// All data is simulated placeholder data from the shared brief.

export const P = (t, lo, hi = lo) => ({ t, lo, hi });

// ---------------------------------------------------------------- data
export const D = {
  cash: {
    past: [P(10, 5.30), P(11, 5.18), P(12, 5.04), P(13, 4.95), P(14, 4.82)],
    A: [P(14, 4.82), P(15, 4.69), P(16, 4.56), P(16.82, 4.45), P(17, 7.03), P(18, 6.59, 6.90), P(19, 6.15, 6.77), P(20, 5.71, 6.64), P(21, 5.27, 6.51), P(22, 4.83, 6.38), P(23, 4.39, 6.25)],
    B: [P(14, 4.82), P(14.14, 4.40), P(15, 4.10), P(16, 3.80), P(16.82, 3.52), P(17, 3.50, 6.10), P(18, 3.20, 5.97), P(19, 2.90, 5.84), P(20, 2.60, 5.71), P(21, 2.30, 5.58), P(22, 2.0, 5.45), P(23, 1.7, 5.32)],
    C: [P(14, 4.82), P(15, 4.69), P(16, 4.56), P(16.82, 4.45), P(17, 6.38), P(18, 6.25), P(19, 6.12), P(20, 5.99), P(21, 5.86), P(22, 5.73), P(23, 5.60)],
    runway: { A: 7, B: 5, C: 7 },
  },
  bedrock: {
    past: [P(10, 62), P(11, 65), P(12, 68), P(13, 70), P(14, 71)],
    A: [P(14, 71), P(15, 74), P(16, 79.4), P(17, 84), P(18, 85), P(19, 85.5), P(20, 86), P(21, 86.2), P(22, 86.5), P(23, 86.6)],
    B: [P(14, 71), P(15, 75), P(16, 77.4, 78.6), P(17, 79, 82), P(18, 79.4, 82.6), P(19, 79.8, 83), P(20, 80, 83.2), P(21, 80, 83.4), P(22, 80.1, 83.5), P(23, 80.1, 83.6)],
    C: [P(14, 71), P(15, 76.2), P(16, 80.6), P(17, 83), P(18, 84), P(19, 84.5), P(20, 85), P(21, 85.1), P(22, 85.4), P(23, 85.5)],
  },
  tidewatch: {
    past: [P(10, 79), P(11, 80), P(12, 80.4), P(13, 80.9), P(14, 81)],
    A: [P(14, 81), P(15, 80.4), P(16, 79.8), P(17, 79.3), P(18, 79), P(19, 79.6), P(20, 80.6), P(21, 81.6), P(22, 82.3), P(23, 82.7)],
    B: [P(14, 81), P(15, 81.5), P(16, 82), P(17, 82.5), P(18, 83), P(19, 83.3), P(20, 83.5), P(21, 83.6), P(22, 83.7), P(23, 83.8)],
  },
  shoal: {
    past: [P(10, 61), P(11, 62), P(12, 63), P(13, 63.5), P(14, 64)],
    A: [P(14, 64), P(15, 64.3), P(16, 64.6), P(17, 65), P(18, 65.3), P(19, 65.6), P(20, 66), P(21, 66.2), P(22, 66.4), P(23, 66.5)],
  },
  abyssal: {
    past: [P(11, 68), P(12, 70), P(13, 72), P(14, 74)],
    A: [P(14, 74), P(15, 76), P(16, 78), P(17, 79.6), P(18, 81), P(19, 82), P(20, 82.5), P(21, 83), P(22, 83.4), P(23, 83.6)],
    B: [P(14, 74), P(15, 76.6), P(16, 79.4), P(17, 80.6, 81.8), P(18, 81.6, 82.8), P(19, 82.2, 83.4), P(20, 82.6, 83.8), P(21, 83, 84), P(22, 83.2, 84.2), P(23, 83.3, 84.3)],
  },
  // coverage of the lead domain per region (percent)
  know: {
    vesper: { past: [30, 32, 35, 37, 38], A: [38, 56, 72, 72, 72, 72, 72, 72, 72, 72], B: [38, 38, 38.5, 39, 39, 39, 39.5, 40, 40, 40], C: [38, 66, 66, 66.5, 67, 67, 67, 67.5, 68, 68] },
    shelf: { past: [84, 85, 86, 87, 88], A: [88, 88.4, 88.8, 89.2, 89.6, 90, 90.3, 90.6, 90.8, 91] },
    halde: { past: [22, 30, 38, 46, 54], A: [54, 54, 54, 62, 70, 78, 86, 86, 86, 86], B: [54, 62, 70, 78, 86, 86, 86, 86, 86, 86] },
    corran: { past: [6, 7, 8, 8.5, 9], A: [9, 9.2, 9.5, 9.8, 10, 10.3, 10.6, 10.9, 11.2, 11.5] },
  },
};
// tidewatch / halde: options B and C share the unchanged plan
export function series(key, opt) {
  const s = D[key];
  if (s[opt]) return s[opt];
  if (opt === 'C' && s.B) return s.B;
  return s.A;
}
export function knowSeries(region, opt) {
  const k = D.know[region];
  let f = k[opt] || (opt === 'C' && k.B ? k.B : k.A);
  return { past: k.past.map((v, i) => P(10 + i, v)), fut: f.map((v, i) => P(14 + i, v)) };
}

export const STRATA = [
  { key: 'vesper', name: 'Vesper Banks', depth: '20 to 60 m', domain: 'seabed', cTop: '#d4e9df', cBot: '#bcdcd2', ink: '#2e5a55' },
  { key: 'shelf', name: 'Shelf North', depth: '60 to 240 m', domain: 'weather, biology', cTop: '#b5d6cd', cBot: '#9cc8c0', ink: '#2a5752' },
  { key: 'halde', name: 'Halde Strait', depth: '240 to 900 m', domain: 'currents', cTop: '#8bbdb7', cBot: '#6fa7a4', ink: '#1f4a49' },
  { key: 'corran', name: 'Corran Trench', depth: '900 to 3,800 m', domain: 'bathymetry', cTop: '#4f8285', cBot: '#28494f', ink: '#d8ebe5' },
  { key: 'ember', name: 'Ember Ridge', depth: 'below 3,800 m', domain: '', cTop: '#2b3134', cBot: '#1f2427', ink: '#e9dccb' },
];


// lane thickness follows relevance to the open matter (focus is thickness)
export const WEIGHTS = {
  A: { vesper: 1.75, shelf: 0.52, halde: 1.5, corran: 1.0, ember: 0.42 },
  B: { vesper: 1.45, shelf: 0.55, halde: 1.0, corran: 0.95, ember: 0.42 },
  C: { vesper: 1.75, shelf: 0.52, halde: 1.5, corran: 0.95, ember: 0.42 },
};
