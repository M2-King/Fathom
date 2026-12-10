// Soundings palette tokens. Every colour on screen comes from here.
// Proof pass: the cream-serif-rust register is gone. Stone is cooled to grey-green and
// slate, water falls from sunlit sea-glass into genuine dark, and vermilion is kept for
// what we own or have pencilled.
export const P = {
  // air (day; the grade pass moves it to dusk and night)
  skyZenith: '#8fb6d3', skyMid: '#bcd6e4', skyHorizon: '#e9efe9', sunGlow: '#fff7e4', cloud: '#f7f8f6', cloudShade: '#c5d0da',
  // water: light falls through it and is used up with depth
  surface: '#8fd1c4', shallow: '#5fb3b0', mid: '#3a8a98', deep: '#21566f', abyss: '#112b40', haze: '#07131d',
  // stone: grey-green at the lit lip, slate in depth (the value anchor)
  cap: '#a7ae9f', stone1: '#8b9389', stone2: '#6a7369', stone3: '#4d5551', anchor: '#30373a', anchorDeep: '#1b2124',
  land: '#a6ad97', landShade: '#7c8676', grass: '#8a9d70',
  // ink
  ink: '#1f2c38', ink2: '#3f4d5f', ink3: '#5d6a79', paper: '#f7f8f5',
  // ours (signal vermilion, kept for owned and pencilled things)
  ours: '#e4572e', oursLight: '#f2a07c', oursDeep: '#b8401f', lampWarm: '#ffd59a', lampTrain: '#ff9a4d',
  // others
  abyssal: '#3b3350', abyssalLight: '#776d93', tidewright: '#2e7a58', tidewrightLight: '#7fb79a', meridian: '#4a5d79',
  ghost: '#ffffff', ember: '#b86f55', warn: '#a8322b', good: '#2e7a58',
  // the guess, seen in the dark: candidate seabeds glow faintly
  dusk: '#9fc4e6',
};
// water by depth (metres). Depth is light used up, not distance.
export const WATER = [[0, '#8fcfc3'], [6, '#6dbdb5'], [20, '#4fa3a6'], [60, '#368396'], [150, '#25637c'], [350, '#1a4864'], [800, '#12324a'], [1600, '#0c2236'], [3200, '#081726'], [6500, '#050e18']];
// sediment classes (seabed composition), cooled
export const SEDIMENT = {
  sand: { name: 'sand', fill: '#d6cba1', mark: '#a8955f' },
  gravel: { name: 'gravel', fill: '#b5b5a2', mark: '#6f7064' },
  mud: { name: 'mud', fill: '#8d9086', mark: '#5f625b' },
  rock: { name: 'rock', fill: '#7b827b', mark: '#4c524d' },
  basalt: { name: 'basalt', fill: '#4f5354', mark: '#2c3031' },
};
