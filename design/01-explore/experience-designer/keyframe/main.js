import { renderBase } from './scene.js';
const stage = document.getElementById('stage');
function fit() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = `scale(${s})`;
  // below ~1600 wide the UI switches to a compact density: fewer tertiary labels, larger type
  stage.classList.toggle('compact', s < 0.8);
}
fit(); addEventListener('resize', fit);
renderBase(document.getElementById('sea').getContext('2d'));
await import('./ui.js');
document.documentElement.dataset.ready = '1';
