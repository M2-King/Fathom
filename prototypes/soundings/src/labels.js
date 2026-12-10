// Cartographic labels with level of detail. Each label has a priority; labels are
// placed greedily in priority order and dropped when they would collide with a more
// important label or a keep-out area (a line, a hull, the moon arc). Never more labels
// than the eye can read. Labels marked force (the moon, cash, the company, the orders,
// the dated matters, hover captions) are never dropped: they search outward for the
// nearest clear place, and only as a last resort sit over a line.
export class Labels {
  constructor(root) { this.root = root; this.pool = new Map(); }
  // specs: {id, html, x, y, anchor, pri, cls, alts:[[dx,dy,anchor]], force}
  layout(specs, view, keepouts = []) {
    const { k, ox, oy, W, H } = view; // logical -> screen
    const seen = new Set(); const placed = [];
    const boxes = keepouts.map(b => ({ x: b.x * k + ox, y: b.y * k + oy, w: b.w * k, h: b.h * k }));
    specs.sort((a, b) => b.pri - a.pri);
    for (const s of specs) {
      let el = this.pool.get(s.id);
      if (!el) { el = document.createElement('div'); el.className = 'lbl'; this.root.appendChild(el); this.pool.set(s.id, el); }
      seen.add(s.id);
      // a label whose place is outside the view (zoomed in) is not shown; one near the edge is slid inside
      { const ax = s.x * k + ox, ay = s.y * k + oy; if (ax < -60 || ay < -60 || ax > W + 60 || ay > H + 60) { el.style.display = 'none'; continue; } }
      if (el._html !== s.html) { el.innerHTML = s.html; el._html = s.html; }
      el.className = 'lbl ' + (s.cls || ''); if (s.data) el.dataset.id = s.data;
      el.style.maxWidth = s.maxW ? s.maxW + 'px' : ''; el.style.whiteSpace = s.maxW ? 'normal' : '';
      el.style.display = 'block'; el.style.visibility = 'hidden';
      const w = el.offsetWidth, h = el.offsetHeight;
      const at = (x, y) => { x = Math.max(6, Math.min(W - 6 - w, x)); y = Math.max(4, Math.min(H - 4 - h, y)); return { x, y, box: { x: x - 3, y: y - 2, w: w + 6, h: h + 4 } }; };
      const free = (c, strict) => !placed.some(p => hit(p, c.box)) && !(strict && boxes.some(p => hit(p, c.box)));
      const cands = [[s.dx || 0, s.dy || 0, s.anchor || 'l'], ...(s.alts || [])].map(([dx, dy, an]) => {
        const sx = s.x * k + ox + dx, sy = s.y * k + oy + dy; let x = sx, y = sy;
        if (an === 'l') { y = sy - h / 2; } else if (an === 'r') { x = sx - w; y = sy - h / 2; } else if (an === 'c') { x = sx - w / 2; y = sy - h / 2; }
        else if (an === 't') { x = sx - w / 2; } else if (an === 'b') { x = sx - w / 2; y = sy - h; } else if (an === 'bl') { y = sy - h; } else if (an === 'br') { x = sx - w; y = sy - h; } else if (an === 'tr') { x = sx - w; }
        return at(x, y); });
      const first = cands[0];
      const ring = (strict) => { for (let r = 20; r <= 300; r += 20) for (let a = 0; a < 16; a++) { const c = at(first.x + Math.cos(a * Math.PI / 8) * r, first.y + Math.sin(a * Math.PI / 8) * r * 0.6); if (free(c, strict)) return c; } return null; };
      let ok = cands.find(c => free(c, true)) || null;
      if (!ok && s.force) ok = ring(true) || cands.find(c => free(c, false)) || ring(false) || first;
      if (!ok) { el.style.display = 'none'; continue; }
      placed.push(ok.box);
      // a label set on stone reads the stone under it: dark rock takes light type, pale rock dark type
      if (view.tone && s.cls && /on-(stone|dark)/.test(s.cls)) { const L = view.tone(ok.box); if (L != null) { const want = L < 0.5 ? 'on-dark' : 'on-stone'; el.className = 'lbl ' + s.cls.replace(/on-(stone|dark)/, want); } }
      el.style.transform = `translate(${Math.round(ok.x)}px, ${Math.round(ok.y)}px)`; el.style.visibility = 'visible';
      el._box = ok.box;
    }
    for (const [id, el] of this.pool) if (!seen.has(id)) { el.style.display = 'none'; }
    return placed;
  }
  hideAll() { for (const el of this.pool.values()) el.style.display = 'none'; }
  visibleCount() { let n = 0; for (const el of this.pool.values()) if (el.style.display !== 'none' && el.style.visibility !== 'hidden') n++; return n; }
}
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
