// FATHOM · The Model Room — type set against the room, anchored to objects.
// Every label has a priority. Higher ones are placed first. A label that would collide is nudged
// (above, below, aside) before it gives way; labels marked `pin` never give way, and nothing is
// ever placed outside the viewport. No leaders, no boxes.
import * as THREE from 'three';

export function createLabels(root) {
  const items = new Map();
  const v = new THREE.Vector3();
  function set(id, o) {
    let it = items.get(id);
    if (!it) {
      const el = document.createElement('div'); el.className = 'lab'; root.appendChild(el);
      it = { id, el, html: null, w: 0, h: 0 }; items.set(id, it);
    }
    Object.assign(it, { pri: 5, tone: 'dark', align: 'left', valign: 'top', dx: 0, dy: 0, cls: '', show: true, maxDist: 99, pin: false, force: false }, o);
    if (it.html !== o.html || it._cls !== it.cls) {
      it.el.innerHTML = o.html; it.html = o.html; it._cls = it.cls;
      it.el.className = `lab ${it.tone} ${it.cls}`;
      it.w = 0;
    }
    return it;
  }
  function remove(id) { const it = items.get(id); if (it) { it.el.remove(); items.delete(id); } }
  function clear(prefix = '') { for (const id of [...items.keys()]) if (id.startsWith(prefix)) remove(id); }
  function has(id) { return items.has(id); }
  const M = 10, MB = 34; // margins: keep clear of the edges and of the corner mark
  function update(camera, W, H) {
    const placed = [];
    const list = [...items.values()].sort((a, b) => (b.pin - a.pin) || (b.pri - a.pri));
    const hits = (r) => placed.some(q => r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0);
    for (const it of list) {
      if (!it.show) { it.el.style.display = 'none'; continue; }
      const p = typeof it.pos === 'function' ? it.pos() : it.pos;
      if (!p) { it.el.style.display = 'none'; continue; }
      v.copy(p);
      const dist = camera.position.distanceTo(v);
      v.project(camera);
      if (v.z > 1 || v.z < -1 || dist > it.maxDist) { it.el.style.display = 'none'; continue; }
      let x = (v.x * 0.5 + 0.5) * W + it.dx, y = (-v.y * 0.5 + 0.5) * H + it.dy;
      it.el.style.display = 'block';
      if (!it.w) { it.w = it.el.offsetWidth; it.h = it.el.offsetHeight; }
      if (it.align === 'center') x -= it.w / 2; else if (it.align === 'right') x -= it.w;
      if (it.valign === 'bottom') y -= it.h; else if (it.valign === 'middle') y -= it.h / 2;
      // an anchor well off screen hides its label; one near the edge is pulled inside
      if (x + it.w < -it.w * 0.6 || x > W + it.w * 0.6 || y + it.h < -it.h || y > H + it.h) { it.el.style.display = 'none'; continue; }
      const clampR = (x0, y0) => { const cx = Math.max(M, Math.min(W - it.w - M, x0)), cy = Math.max(M, Math.min(H - it.h - MB, y0)); return { x: cx, y: cy, x0: cx - 4, y0: cy - 2, x1: cx + it.w + 4, y1: cy + it.h + 2 }; };
      const step = it.h + 6;
      const tries = [[0, 0], [0, -step], [0, step], [it.w * 0.55 + 8, 0], [-(it.w * 0.55 + 8), 0], [0, -2 * step], [0, 2 * step]];
      let got = null;
      for (const [ox, oy] of (it.force ? [[0, 0]] : tries)) { const r = clampR(x + ox, y + oy); if (it.force || !hits(r)) { got = r; break; } }
      if (!got && it.pin) got = clampR(x, y);
      if (!got) { it.el.style.display = 'none'; continue; }
      placed.push(got);
      it.el.style.transform = `translate(${Math.round(got.x)}px, ${Math.round(got.y)}px)`;
    }
  }
  return { set, remove, clear, has, update, items };
}
