// node art.mjs   -> channel/avatar.png, channel/banner.png
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); const root = import.meta.dirname;
const T = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2' };
const html = fs.readFileSync(`${root}/lib/page.html`, 'utf8').replace('/lib/player.js', '/lib/art.js');
const srv = http.createServer((q, s) => { if (q.url === '/') { s.writeHead(200, { 'content-type': 'text/html' }); return s.end(html); } const f = path.join(root, path.normalize(q.url)); fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0, '127.0.0.1');
await new Promise((r) => srv.once('listening', r));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', (e) => console.error(e.stack));
await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction('window.ready', null, { timeout: 60000 });
for (const k of ['avatar', 'banner']) fs.writeFileSync(`${root}/channel/${k}.png`, Buffer.from((await p.evaluate((k) => window.art(k), k)).split(',')[1], 'base64'));
await b.close(); srv.close();
