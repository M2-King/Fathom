// Soundings palette tokens. Every colour on screen comes from here.
export const P = {
  // air
  skyZenith: '#bfd5e4', skyMid: '#d8e6ec', skyHorizon: '#f1e5d3', sunGlow: '#fff3dc', cloud: '#f8f6f1', cloudShade: '#d3dae2',
  // water: depth is distance, not darkness
  surface: '#c6ece2', shallow: '#a3d8cf', mid: '#8fbfca', deep: '#93a9cc', abyss: '#ada7d6', haze: '#cdc7e6',
  // stone: light at the cut, rich basalt in depth (the value anchor)
  cap: '#e6e1d4', stone1: '#cfc7b8', stone2: '#a89f91', stone3: '#7a7270', anchor: '#4a4552', anchorDeep: '#36323f',
  land: '#ddd6c6', landShade: '#b9b09d',
  // ink
  ink: '#22303f', ink2: '#46546a', ink3: '#6c7889', paper: '#fbfaf6',
  // ours (signal orange, under ~5% of pixels)
  ours: '#e4572e', oursLight: '#f2a07c', oursDeep: '#b8401f', lampWarm: '#ffd59a', lampTrain: '#ff9a4d',
  // others
  abyssal: '#3b3350', abyssalLight: '#776d93', tidewright: '#2e7a58', tidewrightLight: '#7fb79a', meridian: '#4a5d79',
  ghost: '#ffffff', ember: '#b86f55', warn: '#a8322b', good: '#2e7a58',
};
// sediment classes (seabed composition)
export const SEDIMENT = {
  sand: { name: 'sand', fill: '#e8d9b2', mark: '#b59b62' },
  gravel: { name: 'gravel', fill: '#d9d2c2', mark: '#8c8270' },
  mud: { name: 'mud', fill: '#c9c4bb', mark: '#8a8478' },
  rock: { name: 'rock', fill: '#bdb8b2', mark: '#6c6763' },
  basalt: { name: 'basalt', fill: '#a9a1a3', mark: '#5b5459' },
};
