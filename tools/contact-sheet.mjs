#!/usr/bin/env node
// Compose screenshots into one labelled comparison sheet.
// Usage: node tools/contact-sheet.mjs --out sheet.png --cols 2 --w 960 \
//          --title "Phase 1 key frames" a.png "Label A" b.png "Label B" ...
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const argv = process.argv.slice(2);
const opt = {}; const items = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) { opt[argv[i].slice(2)] = argv[i + 1]; i++; }
  else { items.push({ file: path.resolve(argv[i]), label: argv[i + 1] || '' }); i++; }
}
const cols = +(opt.cols || 2), cellW = +(opt.w || 960);
const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cells = items.map(it => {
  const b64 = fs.readFileSync(it.file).toString('base64');
  return `<figure><img src="data:image/png;base64,${b64}"><figcaption>${esc(it.label)}</figcaption></figure>`;
}).join('');
const html = `<!DOCTYPE html><html><head><style>
body{margin:0;padding:40px;background:#f4f3ef;font:15px/1.4 system-ui,sans-serif;color:#222}
h1{font-weight:600;font-size:22px;margin:0 0 24px}
.g{display:grid;grid-template-columns:repeat(${cols},${cellW}px);gap:28px 24px}
figure{margin:0}img{width:${cellW}px;display:block;box-shadow:0 1px 0 #0001,0 8px 24px #0000001a}
figcaption{margin-top:10px;font-size:15px}
</style></head><body>${opt.title ? `<h1>${esc(opt.title)}</h1>` : ''}<div class="g">${cells}</div></body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: cols * cellW + (cols - 1) * 24 + 80, height: 800 } });
await page.setContent(html, { waitUntil: 'load' });
await page.screenshot({ path: opt.out || 'sheet.png', fullPage: true });
await browser.close();
console.log('saved', opt.out || 'sheet.png');
