// node render.mjs EPISODE [--at 1.5,3,8 --w 360]   stills, or the full silent video when --at is missing
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = import.meta.dirname, ep = process.argv[2], arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const w = arg('w', 1080), at = arg('at'), FPS = 30, N = +arg('workers', 3), dir = `${root}/episodes/${ep}/build`;
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { const f = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0]))); fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0, '127.0.0.1');
await new Promise((r) => srv.once('listening', r));
const url = `http://127.0.0.1:${srv.address().port}/lib/page.html?ep=${ep}&w=${w}`;
const open = async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage(); p.on('pageerror', (e) => { console.error('PAGE', e.stack); process.exit(1); }); p.on('console', (m) => m.type() === 'error' && console.error(m.text())); await p.goto(url); await p.waitForFunction('window.ready', null, { timeout: 90000 }); return [b, p]; };
const grab = async (p, t, o) => Buffer.from((await p.evaluate(([t, o]) => window.renderAt(t, o), [t, o])).split(',')[1], 'base64');
const t0 = Date.now();
if (at) {
  const [b, p] = await open(); fs.writeFileSync(`${dir}/cues.json`, JSON.stringify(await p.evaluate(() => window.info)));
  fs.mkdirSync(`${dir}/stills`, { recursive: true }); let i = 0;
  for (const t of at.split(',')) fs.writeFileSync(`${dir}/stills/${String(i++).padStart(3, '0')}.jpg`, await grab(p, +t, { caption: arg('caption', '1') === '1' }));
  await b.close();
} else {
  const { duration } = JSON.parse(fs.readFileSync(`${dir}/timing.json`)), total = Math.round(duration * FPS), size = Math.ceil(total / N); let done = 0;
  await Promise.all(Array.from({ length: N }, async (_, k) => {
    const [b, p] = await open(); if (!k) fs.writeFileSync(`${dir}/cues.json`, JSON.stringify(await p.evaluate(() => window.info)));
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', FPS, '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', `${dir}/part${k}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = k * size; f < Math.min(total, (k + 1) * size); f++) { if (!ff.stdin.write(await grab(p, f / FPS))) await new Promise((r) => ff.stdin.once('drain', r)); if (++done % 90 === 0) console.log(`${done}/${total} ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close();
  }));
  fs.writeFileSync(`${dir}/parts.txt`, Array.from({ length: N }, (_, k) => `file part${k}.mp4`).join('\n'));
}
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s`); srv.close(); process.exit(0);
