// Cartographic labels with level of detail. Each label has a priority; labels are
// placed greedily in priority order and dropped when they would collide with a more
// important label or a keep-out area. Never more labels than the eye can read.
export class Labels {
  constructor(root) { this.root = root; this.pool = new Map(); }
  // specs: {id, html, x, y, anchor, pri, cls, alts:[[dx,dy,anchor]], keep}
  layout(specs, view, keepouts = []) {
    const { k, ox, oy, W, H } = view; // logical -> screen
    const seen = new Set(); const placed = [];
    const boxes = keepouts.map(b => ({ x: b.x * k + ox, y: b.y * k + oy, w: b.w * k, h: b.h * k }));
    specs.sort((a, b) => b.pri - a.pri);
    for (const s of specs) {
      let el = this.pool.get(s.id);
      if (!el) { el = document.createElement('div'); el.className = 'lbl'; this.root.appendChild(el); this.pool.set(s.id, el); }
      seen.add(s.id);
      if (el._html !== s.html) { el.innerHTML = s.html; el._html = s.html; }
      el.className = 'lbl ' + (s.cls || ''); if (s.data) el.dataset.id = s.data;
      el.style.maxWidth = s.maxW ? s.maxW + 'px' : '';
      el.style.display = 'block'; el.style.visibility = 'hidden';
      const w = el.offsetWidth, h = el.offsetHeight;
      const cands = [[s.dx || 0, s.dy || 0, s.anchor || 'l'], ...(s.alts || [])];
      let ok = null;
      for (const [dx, dy, an] of cands) {
        const sx = s.x * k + ox + dx, sy = s.y * k + oy + dy;
        let x = sx, y = sy;
        if (an === 'l') { y = sy - h / 2; } else if (an === 'r') { x = sx - w; y = sy - h / 2; } else if (an === 'c') { x = sx - w / 2; y = sy - h / 2; }
        else if (an === 't') { x = sx - w / 2; } else if (an === 'b') { x = sx - w / 2; y = sy - h; } else if (an === 'tl') { } else if (an === 'bl') { y = sy - h; } else if (an === 'br') { x = sx - w; y = sy - h; } else if (an === 'tr') { x = sx - w; }
        const box = { x: x - 3, y: y - 2, w: w + 6, h: h + 4 };
        if (x < 4 || y < 2 || x + w > W - 4 || y + h > H - 2) continue;
        if (!s.force && (placed.some(p => hit(p, box)) || boxes.some(p => hit(p, box)))) continue;
        ok = { x, y, box }; break;
      }
      if (!ok) { el.style.display = 'none'; continue; }
      placed.push(ok.box);
      el.style.transform = `translate(${Math.round(ok.x)}px, ${Math.round(ok.y)}px)`; el.style.visibility = 'visible';
      el._box = ok.box;
    }
    for (const [id, el] of this.pool) if (!seen.has(id)) { el.style.display = 'none'; }
    return placed;
  }
  hideAll() { for (const el of this.pool.values()) el.style.display = 'none'; }
}
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
