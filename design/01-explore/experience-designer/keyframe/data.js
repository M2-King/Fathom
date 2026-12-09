// Simulated state for Turn 14 (placeholder numbers from the shared brief).
// Forecasts per option drive the sky (Tideline), the vista ghosts and the fork text.

export const NOW = 14;

export const company = {
  name: 'Lantern Deep', tier: 2, tierName: 'Regional operator', rep: 62,
  cash: 4.82, revenue: 0.48, costs: 0.61, costParts: { fleet: 0.27, GPU: 0.22, staff: 0.12 },
  share: [
    { who: 'Abyssal', v: 41, col: '#2e2c63' },
    { who: 'Meridian', v: 22, col: '#8b959c' },
    { who: 'Lantern Deep', v: 15, col: '#e2552f' },
    { who: 'Tidewright', v: 9, col: '#2a8a6c' },
    { who: 'others', v: 13, col: '#cfd6d6' },
  ],
};

// cash forecast (M) by turn, 14..24, plus the "dry line" (cash if revenue stopped).
// win at T17 adds payout; under A the Halde renewal at T18 is at risk.
function series(start, net, events) {
  const out = [];
  let c = start;
  for (let t = 14; t <= 24; t++) {
    if (t > 14) c += net(t);
    if (events[t]) c += events[t];
    out.push([t, Math.max(0, c)]);
  }
  return out;
}
const baseNet = () => 0.48 - 0.61;

export const options = {
  none: {
    cash: series(4.82, baseNet, {}),
    dry: { start: 4.82, burn: 0.61 },
    vesper: { us: [72, 75], usLabel: '75', ab: [78, 84], verdict: 'short' },
    halde: { us: [81, 81], usLabel: '81' },
    corran: { us: [9, 14] },
    marks: {},
  },
  A: {
    key: 'A',
    title: 'Divert Petrel to the Banks for two turns',
    short: 'Divert Petrel',
    lines: [
      ['Bedrock', '84%', 'good'],
      ['Halde survey', 'pauses', 'bad'],
      ['Tidewatch', '79% at renewal', 'bad'],
    ],
    cash: series(4.82, t => (t >= 19 ? -0.44 : baseNet()), { 17: 2.6 }),
    cashNote: '+2.6M at turn 17 · renewal revenue at risk from 18',
    dry: { start: 4.82, burn: 0.61 },
    vesper: { us: [84, 84], usLabel: '84', ab: [79, 85], verdict: 'clear' },
    halde: { us: [79, 79], usLabel: '79', risk: true },
    corran: { us: [9, 14] },
    rival: 'Abyssal sees Petrel move and sends a third vessel',
    knowledge: 'Vesper seabed 38 → 64 · Halde currents stall at 54',
    marks: { 16: 'Petrel returns', 20: 'Halde survey ends, 2 late' },
  },
  B: {
    key: 'B',
    title: 'Lease 32 GPUs at spot, retrain on what we have',
    short: 'Lease GPUs',
    lines: [
      ['Bedrock', '79–82%', 'warn'],
      ['Cash', '−0.42M', 'bad'],
      ['Runway', '7 → 5', 'bad'],
    ],
    cash: series(4.40, t => 0.48 - 0.86, {}),
    winBranch: 2.6,
    cashNote: '−0.42M now · burn 0.86 a turn · payout only if Bedrock clears 80',
    dry: { start: 4.40, burn: 0.86 },
    vesper: { us: [79, 82], usLabel: '79–82', ab: [78, 84], verdict: 'coin' },
    halde: { us: [81, 81], usLabel: '81' },
    corran: { us: [9, 14] },
    rival: 'Spot price climbs again: Abyssal buys in the same market',
    knowledge: 'No new water measured · Bedrock infers the Banks from 38%',
    marks: { 16: 'spot price +9%' },
  },
  C: {
    key: 'C',
    title: 'Trade our Halde currents for Tidewright’s samples',
    short: 'Partner with Tidewright',
    lines: [
      ['Bedrock', '83%', 'good'],
      ['Payout', '−25%', 'bad'],
      ['Halde', 'shared', 'bad'],
    ],
    cash: series(4.77, baseNet, { 17: 1.95 }),
    cashNote: '+1.95M at turn 17 (a quarter goes to Tidewright)',
    dry: { start: 4.77, burn: 0.61 },
    vesper: { us: [83, 83], usLabel: '83', ab: [78, 84], verdict: 'clear' },
    halde: { us: [81, 81], usLabel: '81', rivalIn: true },
    corran: { us: [9, 14] },
    rival: 'Tidewright bids for our Halde shipping client',
    knowledge: 'Vesper seabed 38 → 61 (their samples, their method)',
    marks: { 19: 'Tidewright bids|18' },
  },
};

export const pressures = [
  { id: 'vesper', title: 'Vesper Banks wind siting', note: 'bid closes turn 17 · Abyssal is bidding', state: 'open', focus: true },
  { id: 'gpu', title: 'GPU spot price up 18%', note: 'buy the 64-unit cluster for 1.9M?', state: 'open' },
  { id: 'kitti', title: 'Kittiwake leaves dock', note: 'turn 15 · no orders yet', state: 'open' },
  { id: 'auv', title: 'AUV-3 at its depth limit', note: 'held at 3,800 m', state: 'signed' },
];
