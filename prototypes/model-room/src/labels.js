// FATHOM · The Model Room — type set against the room, anchored to objects.
// Level of detail: every label has a priority and a minimum on-screen size of its anchor's
// neighbourhood; lower-priority labels give way when they would collide. No leaders, no boxes.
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
    Object.assign(it, { pri: 5, tone: 'dark', align: 'left', dx: 0, dy: 0, cls: '', show: true, maxDist: 99 }, o);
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
  function update(camera, W, H) {
    const placed = [];
    const list = [...items.values()].sort((a, b) => b.pri - a.pri);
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
      const r = { x0: x - 4, y0: y - 2, x1: x + it.w + 4, y1: y + it.h + 2 };
      if (r.x1 < 0 || r.y1 < 0 || r.x0 > W || r.y0 > H) { it.el.style.display = 'none'; continue; }
      if (!it.force && placed.some(q => r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0)) { it.el.style.display = 'none'; continue; }
      placed.push(r);
      it.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
  }
  return { set, remove, clear, has, update, items };
}
