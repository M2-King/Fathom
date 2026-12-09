#!/usr/bin/env node
// FATHOM design tooling — serve a static folder and capture real screenshots.
//
// Usage:
//   node tools/shot.mjs --root <dir> [--path /index.html] --out <file.png>
//        [--w 1920] [--h 1080] [--scale 1] [--wait 1200]
//        [--steps '<json array>']   // actions run before the capture
//        [--shots '<json array>']   // multiple captures: [{"steps":[...],"out":"a.png"}, ...]
//
// Step objects (run in order):
//   {"click": "css selector"}            {"hover": "css selector"}
//   {"press": "Enter"}                    {"type": ["selector", "text"]}
//   {"mouse": [x, y]}                     {"mouseClick": [x, y]}
//   {"wheel": [dx, dy]}                   {"wait": 500}
//   {"drag": [x1, y1, x2, y2]}            {"down": [x, y]} / {"up": true}   (press-and-hold)
//   {"keydown": "Space"} / {"keyup": "Space"}                               (hold a key)
//   {"eval": "js expression run in page"}
//
// Prints page console errors and failed requests so broken prototypes are obvious.
// Uses the pre-installed Playwright Chromium. Serves on an ephemeral port, so
// several agents can run it at the same time.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); // pre-installed globally (NODE_PATH)

const args = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const k = argv[i];
  if (k.startsWith('--')) { args[k.slice(2)] = argv[i + 1]; i++; }
}
if (!args.root || (!args.out && !args.shots)) {
  console.error('need --root and --out (or --shots)');
  process.exit(2);
}
const root = path.resolve(args.root);
const W = +(args.w || 1920), H = +(args.h || 1080), SCALE = +(args.scale || 1);
const WAIT = +(args.wait || 1200);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.ttf': 'font/ttf', '.glsl': 'text/plain', '.wav': 'audio/wav', '.mp3': 'audio/mpeg',
};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' });
    res.end(buf);
  });
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const url = `http://127.0.0.1:${port}${args.path || '/index.html'}`;

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
const problems = [];
page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver Message|GPU stall/.test(m.text())) problems.push(`[console.${m.type()}] ${m.text()}`); });
page.on('pageerror', e => problems.push(`[pageerror] ${e.message}`));
page.on('requestfailed', r => problems.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`));
page.on('response', r => { if (r.status() >= 400) problems.push(`[http ${r.status()}] ${r.url()}`); });

async function runSteps(steps = []) {
  for (const s of steps) {
    if (s.click) await page.click(s.click);
    else if (s.hover) await page.hover(s.hover);
    else if (s.press) await page.keyboard.press(s.press);
    else if (s.type) await page.fill(s.type[0], s.type[1]);
    else if (s.mouse) await page.mouse.move(s.mouse[0], s.mouse[1], { steps: 8 });
    else if (s.mouseClick) await page.mouse.click(s.mouseClick[0], s.mouseClick[1]);
    else if (s.wheel) await page.mouse.wheel(s.wheel[0], s.wheel[1]);
    else if (s.drag) { await page.mouse.move(s.drag[0], s.drag[1]); await page.mouse.down(); await page.mouse.move(s.drag[2], s.drag[3], { steps: 16 }); await page.mouse.up(); }
    else if (s.down) { await page.mouse.move(s.down[0], s.down[1]); await page.mouse.down(); }
    else if (s.up) await page.mouse.up();
    else if (s.keydown) await page.keyboard.down(s.keydown);
    else if (s.keyup) await page.keyboard.up(s.keyup);
    else if (s.wait) await page.waitForTimeout(s.wait);
    else if (s.eval) await page.evaluate(s.eval);
  }
}

await page.goto(url, { waitUntil: 'load' });
await page.evaluate(() => document.fonts && document.fonts.ready);
await page.waitForTimeout(WAIT);

const shots = args.shots ? JSON.parse(args.shots) : [{ steps: args.steps ? JSON.parse(args.steps) : [], out: args.out }];
for (const s of shots) {
  await runSteps(s.steps || []);
  await page.waitForTimeout(+(s.wait || 400));
  fs.mkdirSync(path.dirname(path.resolve(s.out)), { recursive: true });
  await page.screenshot({ path: s.out });
  console.log('saved', s.out);
}
if (problems.length) { console.log('--- page problems ---'); console.log([...new Set(problems)].join('\n')); }
else console.log('no console errors');
await browser.close();
server.close();
