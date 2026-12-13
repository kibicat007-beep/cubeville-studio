// Deterministic frame-by-frame renderer: headless system Chrome + three.js -> ffmpeg H.264.
// Usage: node render.mjs [s01 s02 ...] [--stills=0,75,149] [--pr=2]
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const FFMPEG = '/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FRAMES = { s07: 180, s10: 180, s13: 120, s14: 120, s15: 120,
  p02: 90, p03: 75, p04: 120, p05: 90, p06: 90, p07a: 60, p07b: 60, p07c: 60, p08: 120, p09: 120, p10: 105, p11: 90, p12: 90, p13a: 75, p13b: 75, p14: 105, p15: 120, p16: 120,
  q01: 105, q02: 90, q03: 90, q04: 90, q05: 60, q06: 90, q07a: 30, q07b: 30, q07c: 30, q08: 90, q09: 60, q10: 60, q11: 90, q12: 90, q13: 90, q14: 90, q15: 60, q16: 105, q17: 105, q18: 90, r05: 1, r00: 1, r01: 48, r02: 90, r03: 132, r04: 120,
  z00: 1, z01: 119, z02: 105, z03: 101, z04: 89, z05a: 40, z05b: 37, z05c: 40, z06: 90, z07: 75, z08: 78, z09: 86, z10: 59, z11: 48,
  z201: 99, z202: 35, z203: 27, z204: 47, z205: 79, z206: 69, z207: 71, z208: 87, z209: 95, z210: 49, z211: 97, z212a: 85, z212b: 52,
  y201: 95, y202: 33, y203: 23, y204: 45, y205: 77, y206: 66, y207: 68, y208: 84, y209: 92, y210: 47, y211: 95, y212a: 83, y212b: 50,
  y301a: 36, y301b: 36, y301c: 34, y302: 49, y303: 77, y304: 72, y305: 83, y306: 100, y307: 34, y308: 47, y309: 86, y310: 56, y311: 122, y312: 81 };
const Z1 = ['z01', 'z02', 'z03', 'z04', 'z05a', 'z05b', 'z05c', 'z06', 'z07', 'z08', 'z09', 'z10', 'z11'];
const Z2 = ['z201', 'z202', 'z203', 'z204', 'z205', 'z206', 'z207', 'z208', 'z209', 'z210', 'z211', 'z212a', 'z212b'];
const Y2 = ['y201', 'y202', 'y203', 'y204', 'y205', 'y206', 'y207', 'y208', 'y209', 'y210', 'y211', 'y212a', 'y212b'];
const Y3 = ['y301a', 'y301b', 'y301c', 'y302', 'y303', 'y304', 'y305', 'y306', 'y307', 'y308', 'y309', 'y310', 'y311', 'y312'];
const PART3 = ['q01', 'q02', 'q03', 'q04', 'q05', 'q06', 'q07a', 'q07b', 'q07c', 'q08', 'q09', 'q10', 'q11', 'q12', 'q13', 'q14', 'q15', 'q16', 'q17', 'q18'];
const PART2 = ['p02', 'p03', 'p04', 'p05', 'p06', 'p07a', 'p07b', 'p07c', 'p08', 'p09', 'p10', 'p11', 'p12', 'p13a', 'p13b', 'p14', 'p15', 'p16'];
const ALL = Array.from({ length: 15 }, (_, i) => 's' + String(i + 1).padStart(2, '0'));

const argv = process.argv.slice(2);
const shots = argv.filter(a => !a.startsWith('--'));
const opt = Object.fromEntries(argv.filter(a => a.startsWith('--')).map(a => a.slice(2).split('=')));
const list = shots.length ? shots.flatMap(s => s === 'part2' ? PART2 : s === 'part3' ? PART3 : s === 'z1' ? Z1 : s === 'z2' ? Z2 : s === 'y2' ? Y2 : s === 'y3' ? Y3 : [s]) : ALL;
const PR = Number(opt.pr ?? 2);

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: true,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl', '--no-first-run', '--hide-scrollbars'],
});
fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'frames'), { recursive: true });

for (const shot of list) {
  const page = await browser.newPage();
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[${shot} ${m.type()}]`, m.text()); });
  page.on('pageerror', e => console.log(`[${shot} pageerror]`, e.message));
  await page.setViewport({ width: 540, height: 960, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/web/index.html`, { waitUntil: 'load' });
  await page.waitForFunction('window.__ready === true', { timeout: 30000 });
  await page.evaluate((s, pr) => window.__setup(s, pr), shot, PR);
  const n = FRAMES[shot] ?? 150;
  const t0 = Date.now();
  if (opt.stills) {
    for (const f of opt.stills.split(',').map(Number)) {
      const url = await page.evaluate(i => window.__frame(i), f);
      fs.writeFileSync(path.join(ROOT, 'frames', `${shot}_f${String(f).padStart(3, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    }
    console.log(`${shot}: stills done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  } else {
    const outFile = path.join(ROOT, 'out', `${shot}.mp4`);
    const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
      '-vf', 'scale=1080:1920:flags=lanczos:in_range=pc:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20',
      '-r', '30', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-movflags', '+faststart', outFile], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise(r => ff.on('close', r));
    for (let i = 0; i < n; i++) {
      const url = await page.evaluate(k => window.__frame(k), i);
      const buf = Buffer.from(url.split(',')[1], 'base64');
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    const code = await done;
    console.log(`${shot}: ${n} frames, ffmpeg exit ${code}, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  await page.close();
}
await browser.close();
server.close();
