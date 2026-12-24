import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const q = new URLSearchParams(location.search);
const W = +(q.get('w') || 1080), H = Math.round(W * 16 / 9);
const ep = `/episodes/${q.get('ep')}`;
const timing = await (await fetch(`${ep}/build/timing.json`)).json();
await document.fonts.load('80px "Luckiest Guy"');

const L = Object.fromEntries(timing.lines.map((l) => [l.id, l]));
const clean = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
const wordAt = (id, w) => { const f = L[id].words.find((x) => clean(x[0]) === clean(w)); if (!f) throw new Error(`no word "${w}" in ${id}`); return f[1]; };
const talk = (who, t) => {
  const l = timing.lines.find((x) => x.who === who && t >= x.start && t < x.end); if (!l) return 0;
  return .2 + .8 * Math.abs(Math.sin(t * 17) * .7 + Math.sin(t * 29.3) * .3);
};

const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setPixelRatio(1); r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .86;
const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture;
const { build } = await import(`${ep}/scene.js`);
const show = build({ env, L, W: wordAt, talk });
const cam = new THREE.PerspectiveCamera(30, W / H, .05, 60);
const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.append(out);
const x = out.getContext('2d');

// captions: up to 3 words at a time, the current word pops, swearing goes red
const SWEAR = /^(ass|dumbass|bullshit|shit\w*|hell|damn|bastard|fuck\w*)$/, COLOR = { narrator: '#ffe14d', kevin: '#6fe3ff', date: '#ff9bc8', lamp: '#ffb84d', story: '#6fe3ff', huss: '#ffffff', dave: '#ffb84d', mayor: '#d6a5ff' };
const chunks = timing.lines.flatMap((l) => {
  const o = []; let c = [];
  l.words.forEach((w, i) => { c.push(w); const chars = c.reduce((n, k) => n + k[0].length + 1, 0); const nx = l.words[i + 1]; if (!nx || c.length === 3 || /[.,!?]$/.test(w[0]) || chars + nx[0].length > 15) { o.push({ who: l.who, words: c, a: c[0][1], b: nx ? w[2] : w[2] + .12 }); c = []; } });
  return o;
});
function captions(t) {
  const c = chunks.find((k) => t >= k.a && t < k.b); if (!c) return;
  const u = W / 1080, words = c.words.map((w) => w[0].toUpperCase());
  const huss = c.who === 'huss';
  let size = (huss ? 215 : 104) * u; x.font = `${size}px "Luckiest Guy"`; const sp = size * .36;
  const tot = () => words.reduce((n, w) => n + x.measureText(w).width, 0) + sp * (words.length - 1);
  if (tot() > W * .88) { size *= W * .88 / tot(); x.font = `${size}px "Luckiest Guy"`; }
  let px = (W - tot()) / 2; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.textAlign = 'center';
  const inn = Math.min(1, (t - c.a) / .09);
  words.forEach((w, i) => {
    const [raw, a, b] = c.words[i], on = t >= a && t < b, sw = SWEAR.test(clean(raw)), wd = x.measureText(w).width;
    x.save(); x.translate(px + wd / 2, H * .715); const s = (.8 + .2 * inn) * (on ? 1.1 : 1); x.scale(s, s); if (sw) x.rotate(-.05); if (huss) x.rotate(-.07 + .03 * Math.sin(t * 60) * Math.exp(-(t - a) * 6));
    x.lineWidth = size * .24; x.strokeStyle = '#120c14'; x.strokeText(w, 0, size * .06); x.fillStyle = huss ? '#ff8a1f' : sw && t >= a ? '#ff3b3b' : on ? COLOR[c.who] : '#fff'; x.fillText(w, 0, 0); x.restore();
    px += wd + sp;
  });
}
window.renderAt = (t, { caption = true, type = 'image/jpeg' } = {}) => {
  let s = show.shots[0]; for (const k of show.shots) if (t >= k.at) s = k;
  const c = s.fn(t);
  cam.fov = c.fov; cam.position.set(...c.p); cam.lookAt(...c.l); cam.updateProjectionMatrix();
  r.render(s.scene, cam); x.drawImage(r.domElement, 0, 0); if (caption) captions(t);
  return out.toDataURL(type, .94);
};
window.info = { duration: timing.duration, cues: { ...show.cues, shots: show.shots.map((s) => s.at) } };
window.ready = true;
