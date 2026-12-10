// World labels: words set on the world itself (place names, hull names, numbers on the
// tide staffs). DOM text, projected each frame, with level-of-detail by distance and
// priority, and greedy de-overlap. No panels, no leader lines.
import * as THREE from 'three';

const tmp = new THREE.Vector3();

export class Labels {
  constructor(el, camera) {
    this.el = el; this.camera = camera;
    this.items = new Map();
    this.hidden = false;
    this.reserved = []; // screen boxes the HUD words occupy: [L, T, R, B]
  }
  // spec: { at: [x,y,z] | Object3D, y: lift (m), text, sub, cls, pri (higher wins), max (m), min (m), dy (px) }
  set(id, spec) {
    let it = this.items.get(id);
    if (!it) {
      const d = document.createElement('div');
      d.className = 'lbl';
      this.el.appendChild(d);
      it = { el: d, html: '' };
      this.items.set(id, it);
    }
    it.spec = spec;
    const html = `${spec.text ? `<b>${spec.text}</b>` : ''}${spec.sub ? `<span>${spec.sub}</span>` : ''}`;
    if (html !== it.html) { it.el.innerHTML = html; it.html = html; it.bw = 0; it.bh = 0; }
    const cls = 'lbl ' + (spec.cls || '');
    if (it.el.className !== cls) { it.el.className = cls; it.bw = 0; it.bh = 0; }
    it.live = true;
    return it;
  }
  has(id) { return this.items.has(id); }
  remove(id) { const it = this.items.get(id); if (it) { it.el.remove(); this.items.delete(id); } }
  removePrefix(p) { for (const id of [...this.items.keys()]) if (id.startsWith(p)) this.remove(id); }
  // mark-and-sweep: begin() then set() everything wanted, then sweep()
  begin(prefix) { for (const [id, it] of this.items) if (id.startsWith(prefix)) it.live = false; }
  sweep(prefix) { for (const [id, it] of [...this.items]) if (id.startsWith(prefix) && !it.live) this.remove(id); }

  update(w, h) {
    const cam = this.camera;
    const placed = [];
    const list = [...this.items.values()].sort((a, b) => (b.spec.pri || 0) - (a.spec.pri || 0));
    for (const it of list) {
      const s = it.spec;
      if (this.hidden || s.off) { it.el.style.display = 'none'; continue; }
      if (s.at && s.at.isObject3D) { if (!s.at.visible && !s.force) { it.el.style.display = 'none'; continue; } s.at.getWorldPosition(tmp); }
      else tmp.set(s.at[0], s.at[1], s.at[2]);
      tmp.y += s.y || 0;
      const dist = tmp.distanceTo(cam.position);
      if ((s.max && dist > s.max) || (s.min && dist < s.min)) { it.el.style.display = 'none'; continue; }
      tmp.project(cam);
      if (tmp.z > 1 || tmp.z < -1) { it.el.style.display = 'none'; continue; }
      const x = (tmp.x * 0.5 + 0.5) * w, y = (-tmp.y * 0.5 + 0.5) * h + (s.dy || 0);
      if (x < -200 || x > w + 200 || y < -50 || y > h + 50) { it.el.style.display = 'none'; continue; }
      it.el.style.display = 'block';
      const bw = it.bw || (it.bw = it.el.offsetWidth), bh = it.bh || (it.bh = it.el.offsetHeight);
      // anchor: bottom-centre of the label sits just above the point
      let L = x - bw / 2, T = y - bh;
      if (s.anchor === 'left') { L = x + 10; T = y - bh / 2; }
      if (s.anchor === 'right') { L = x - bw - 10; T = y - bh / 2; }
      if (s.anchor === 'below') { T = y + 6; }
      L = Math.max(8, Math.min(w - bw - 8, L));
      T = Math.max(8, Math.min(h - bh - 8, T));
      const hit = (bx, b) => !(bx[2] < b[0] - 4 || bx[0] > b[2] + 4 || bx[3] < b[1] - 2 || bx[1] > b[3] + 2);
      // keep the world's words out of the sky/shore lines the HUD is set in
      for (const r of this.reserved) {
        if (!hit([L, T, L + bw, T + bh], r)) continue;
        if (!s.always && !s.push && !s.keep) { T = NaN; break; }
        T = r[3] + 8; // words that must be read slide below the HUD line instead
      }
      if (Number.isNaN(T)) { it.el.style.display = 'none'; continue; }
      // re-flow: a label that collides tries a few slots above and below its point before it gives way;
      // tracked numbers (keep) are never dropped
      let box = [L, T, L + bw, T + bh];
      const free = (bx) => !placed.some(b => hit(bx, b)) && !this.reserved.some(r => hit(bx, r));
      if (!s.always && !free(box)) {
        let found = null;
        for (const k of [-1, 1, -2, 2, -3, 3]) {
          const T2 = T + k * (bh + 4);
          if (T2 < 8 || T2 + bh > h - 8) continue;
          const b2 = [L, T2, L + bw, T2 + bh];
          if (free(b2)) { found = b2; break; }
        }
        if (found) { box = found; T = found[1]; }
        else if (!s.keep) { it.el.style.display = 'none'; continue; }
      }
      placed.push(box);
      it.el.style.transform = `translate(${Math.round(L)}px, ${Math.round(T)}px)`;
    }
  }
  // text changed: re-measure next frame
  invalidate() { for (const it of this.items.values()) { it.bw = 0; it.bh = 0; } }
}
