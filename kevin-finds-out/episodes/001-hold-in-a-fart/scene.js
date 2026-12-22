import * as THREE from 'three';
import { Stickman, SIT, mesh, glossy, lerp, clamp, ramp, ease, pop, hash } from '/lib/stickman.js';

const SPH = new THREE.SphereGeometry(1, 40, 28);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 40);
const GREEN = 0x8fd63a;

function label(text, color = '#1c3305', w = 512) {
  const c = document.createElement('canvas'); c.width = w; c.height = 256;
  const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color;
  x.font = '150px "Luckiest Guy"'; x.fillText(text, w / 2, 138);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w / 256, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
}
/** A cloud of cartoon fart puffs, positioned by a function of (i, t). */
function puffs(n, parent, color = GREEN) {
  const mat = glossy(color, { roughness: .7, emissive: color, emissiveIntensity: .18 });
  const a = Array.from({ length: n }, () => { const m = mesh(SPH, mat, parent); m.receiveShadow = false; return m; });
  return (f) => a.forEach((m, i) => { const p = f(i); m.visible = !!p && p[3] > .002; if (m.visible) { m.position.set(p[0], p[1], p[2]); m.scale.setScalar(p[3]); } });
}
function lights(scene, { key = 0xfff0dc, k = 2.6, amb = .55, sky = 0xffffff, ground = 0x886655, pos = [3, 7, 6], size = 5, target = [0, 1, 0] } = {}) {
  const d = new THREE.DirectionalLight(key, k); d.position.set(...pos); d.target.position.set(...target); d.castShadow = true;
  d.shadow.mapSize.set(1536, 1536); d.shadow.radius = 5; d.shadow.bias = -.0004; d.shadow.normalBias = .02;
  Object.assign(d.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: .5, far: 30 });
  scene.add(d, d.target, new THREE.HemisphereLight(sky, ground, amb));
}

export function build({ env, L, W, talk }) {
  const newScene = (bg) => { const s = new THREE.Scene(); s.background = new THREE.Color(bg); s.environment = env; s.environmentIntensity = .5; return s; };
  const kevin = () => new Stickman({ tie: 0xe23b3b });

  /* ---------- RESTAURANT ---------- */
  const R = newScene(0x5a1f2e); {
    lights(R, { k: 2.1, amb: .5, pos: [2.5, 3.9, 5.5] });
    const lamp = new THREE.PointLight(0xffb45e, 14, 9, 1.7); lamp.position.set(0, 3.0, .3); R.add(lamp);
    const floor = document.createElement('canvas'); floor.width = floor.height = 256;
    const f = floor.getContext('2d'); f.fillStyle = '#e9d6b4'; f.fillRect(0, 0, 256, 256); f.fillStyle = '#2d2a35'; f.fillRect(0, 0, 128, 128); f.fillRect(128, 128, 128, 128);
    const ft = new THREE.CanvasTexture(floor); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(9, 9); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
    mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshStandardMaterial({ map: ft, roughness: .35 }), R, [0, 0, 0], null, [-Math.PI / 2, 0, 0]);
    const wall = glossy(0xa83246, { roughness: .9 }), wood = glossy(0x6b3a22, { roughness: .5 });
    mesh(BOX, wall, R, [0, 2.5, -2.3], [16, 5, .1]);
    mesh(BOX, wood, R, [0, .55, -2.22], [16, 1.1, .1]); mesh(BOX, glossy(0x8a5030), R, [0, 1.12, -2.2], [16, .08, .16]);
    for (let i = -8; i <= 8; i++) mesh(BOX, glossy(0x7d4529), R, [i * .7, .55, -2.16], [.5, .8, .04]);
    for (let i = -14; i <= 14; i++) mesh(BOX, glossy(0xb94257, { roughness: .9 }), R, [i * .5, 3.1, -2.24], [.2, 3.9, .02]);
    // window with a moon
    mesh(BOX, glossy(0xf0d9a8), R, [0, 2.75, -2.2], [1.5, 1.9, .1]);
    mesh(BOX, new THREE.MeshBasicMaterial({ color: 0x18264f }), R, [0, 2.75, -2.16], [1.3, 1.7, .08]);
    mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xfff3c4 }), R, [.32, 3.2, -2.1], [.17, .17, .02]);
    for (let i = 0; i < 16; i++) mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xffffff }), R, [-.6 + hash(i) * 1.2, 2.0 + hash(i + 40) * 1.5, -2.11], [.012, .012, .01]);
    mesh(BOX, glossy(0xf0d9a8), R, [0, 2.75, -2.1], [.06, 1.75, .06]); mesh(BOX, glossy(0xf0d9a8), R, [0, 2.75, -2.1], [1.4, .06, .06]);
    // hearts
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * 1.45, 2.75, -2.15); R.add(g);
      mesh(BOX, glossy(0xe8b64c, { metalness: .4 }), g, [0, 0, 0], [.75, .75, .05]); mesh(BOX, glossy(0xfff4e0), g, [0, 0, .02], [.62, .62, .04]);
      const h = glossy(0xe23b5b); for (const k of [-1, 1]) mesh(SPH, h, g, [k * .085, .05, .05], [.11, .11, .03]);
      mesh(new THREE.ConeGeometry(.185, .27, 32), h, g, [0, -.1, .05], [1, 1, .16], [Math.PI, 0, 0]);
    }
    // table
    const cloth = glossy(0xfdf6ec, { roughness: .85 });
    mesh(CYL, cloth, R, [0, .95, .1], [.42, .05, .42]);
    mesh(new THREE.CylinderGeometry(.42, .5, .5, 40, 1, true), glossy(0xfdf6ec, { roughness: .85, side: THREE.DoubleSide }), R, [0, .7, .1]);
    mesh(CYL, wood, R, [0, .3, .1], [.07, .6, .07]); mesh(CYL, wood, R, [0, .04, .1], [.35, .06, .35]);
    mesh(CYL, glossy(0xfff8e8), R, [0, 1.1, .1], [.035, .26, .035]);
    R.flame = mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xffc04a }), R, [0, 1.28, .1], [.022, .05, .022]);
    const glass = new THREE.MeshStandardMaterial({ color: 0xdff2ff, transparent: true, opacity: .4, roughness: .05 }), wine = glossy(0x8e1230, { roughness: .1 });
    for (const s of [-1, 1]) {
      mesh(CYL, glass, R, [s * .24, 1.05, .3], [.01, .14, .01]); mesh(CYL, glass, R, [s * .24, .98, .3], [.05, .01, .05]);
      mesh(SPH, wine, R, [s * .24, 1.15, .3], [.055, .05, .055]); mesh(SPH, glass, R, [s * .24, 1.17, .3], [.07, .085, .07]);
    }
    mesh(CYL, wood, R, [0, 4.0, .1], [.012, 1.6, .012]);
    mesh(new THREE.ConeGeometry(.42, .34, 40, 1, true), glossy(0xe8b64c, { side: THREE.DoubleSide, metalness: .3 }), R, [0, 3.2, .1]);
    mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xffe9b0 }), R, [0, 3.08, .1], .1);
    const ceil = mesh(BOX, glossy(0x7a2b38, { roughness: 1 }), R, [0, 4.75, 0], [16, .1, 6]); ceil.castShadow = false;
    for (const s of [-1, 1]) { // chairs
      const g = new THREE.Group(); g.position.set(s * .78, 0, 0); g.rotation.y = -s * .62; R.add(g);
      const c = glossy(0x8a5030); mesh(BOX, glossy(0xd9a441), g, [0, .62, 0], [.5, .08, .5]);
      for (const x of [-.2, .2]) { mesh(CYL, c, g, [x, .3, .2], [.03, .6, .03]); mesh(CYL, c, g, [x, .75, -.22], [.03, 1.5, .03]); }
      mesh(BOX, c, g, [0, 1.35, -.22], [.46, .18, .05]); mesh(BOX, c, g, [0, 1.05, -.22], [.46, .1, .05]);
    }
    // the hole Kevin leaves
    R.hole = new THREE.Group(); R.add(R.hole); R.hole.position.set(-.78, 4.68, 0);
    const shape = (r, seed) => { const s = new THREE.Shape(); for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI * 2, q = r * (.78 + .4 * hash(i % 18 + seed)); i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0); } return new THREE.ShapeGeometry(s); };
    mesh(shape(.72, 3), glossy(0xd9b58c, { side: THREE.DoubleSide }), R.hole, [0, 0, 0], null, [Math.PI / 2, 0, 0]);
    mesh(shape(.58, 3), new THREE.MeshBasicMaterial({ color: 0x18264f, side: THREE.DoubleSide }), R.hole, [0, -.01, 0], null, [Math.PI / 2, 0, 0]);
    R.debris = Array.from({ length: 16 }, (_, i) => mesh(BOX, glossy(i % 2 ? 0x7a2b38 : 0xd9b58c), R, null, [.06 + .12 * hash(i), .05, .06 + .1 * hash(i + 9)]));
    R.k = kevin(); R.k.g.position.set(-.78, 0, 0); R.k.g.rotation.y = .62; R.add(R.k.g);
    R.d = new Stickman({ color: 0xffc2d4, bow: 0xe2347a, lashes: true }); R.d.g.position.set(.78, 0, 0); R.d.g.rotation.y = -.62; R.add(R.d.g);
    R.puff = puffs(46, R);
  }

  /* ---------- COLON ---------- */
  const C = newScene(0x4a0f22); {
    lights(C, { key: 0xffd6d0, k: 2.3, amb: .7, pos: [2, 4, 7], target: [0, 0, 0] });
    const g = new THREE.CylinderGeometry(2.1, 2.1, 16, 90, 160, true); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)); const q = 1 - .2 * Math.pow(Math.abs(Math.cos(y * 1.5 + .25 * Math.sin(a * 3))), 6) + .03 * Math.sin(a * 7 + y * 2); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); }
    g.computeVertexNormals();
    C.tube = mesh(g, glossy(0xe56f7d, { side: THREE.BackSide, roughness: .3 }), C, [0, 0, -4], null, [Math.PI / 2, 0, 0]);
    C.sign = new THREE.Group(); C.add(C.sign); C.sign.position.set(0, 1.45, 0);
    mesh(BOX, glossy(0x2d7a46), C.sign, null, [1.75, .5, .06]); const sl = label('YOUR COLON', '#ffffff', 1024); sl.scale.setScalar(.4); sl.position.set(0, 0, .04); C.sign.add(sl);
    const face = (parent, r) => { for (const s of [-1, 1]) { mesh(SPH, glossy(0x111111, { roughness: .2 }), parent, [s * r * .3, r * .33, r * .94], [r * .1, r * .16, r * .06]); } };
    C.mol = [['N2', 0x7db8ff, 'nitrogen'], ['H2', 0xffe066, 'hydrogen'], ['CO2', 0xd3d3dd, 'carbon'], ['CH4', 0xff8a3d, 'methane']].map(([n, c, w], i) => {
      const h = new THREE.Group(); C.add(h); mesh(SPH, glossy(c, { roughness: .2 }), h, null, .42); face(h, .42);
      const l = label(n); l.scale.setScalar(.36); l.position.set(0, -.1, .425); h.add(l);
      h.userData = { at: W('gas', w), x: [-.42, .42, -.44, .4][i], y: [.62, .46, -.1, -.24][i] };
      return h;
    });
    C.fire = Array.from({ length: 14 }, (_, i) => mesh(new THREE.ConeGeometry(.12, .5, 12), new THREE.MeshBasicMaterial({ color: [0xff5a1f, 0xffa51f, 0xffe04a][i % 3] }), C));
    C.small = puffs(26, C);
  }

  /* ---------- SKY / BALLOON ---------- */
  const B = newScene(0x74c7f2); {
    lights(B, { k: 2.6, amb: 1.0, ground: 0xbfe6a8, pos: [3, 5, 6], target: [0, 0, 0] });
    const w = glossy(0xffffff, { roughness: 1, emissive: 0xffffff, emissiveIntensity: .25 });
    B.clouds = Array.from({ length: 7 }, (_, i) => { const g = new THREE.Group(); for (let k = 0; k < 5; k++) mesh(SPH, w, g, [(k - 2) * .42, .12 * hash(k + i), 0], [.36 + .2 * hash(k * 3 + i), .3 + .18 * hash(k + i * 5), .3]).castShadow = false; g.position.set((hash(i) - .5) * 6, -3 + i * 1.0, -3 - 2 * hash(i + 3)); B.add(g); return g; });
    B.g = new THREE.Group(); B.add(B.g);
    B.k = kevin(); B.g.add(B.k.g);
    mesh(new THREE.CylinderGeometry(.3, .24, .34, 24), glossy(0xb5793c, { roughness: .8 }), B.g, [0, -.85, .1]); mesh(new THREE.TorusGeometry(.3, .035, 10, 30), glossy(0x8a5528), B.g, [0, -.68, .1], null, [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) for (const z of [-.12, .32]) { const r = mesh(CYL, glossy(0x8a5528), B.g, [s * .38, -.28, z], [.012, .9, .012], [0, 0, -s * .22]); }
    B.stripes = Array.from({ length: 5 }, (_, i) => mesh(new THREE.TorusGeometry(1, .035, 10, 60), glossy(i % 2 ? 0xffd23f : 0xe23b3b), B.k.g, null, 1, [0, 0, 0]));
    B.puff = puffs(10, B.g);
  }

  /* ---------- BLOOD VESSEL ---------- */
  const X = newScene(0x3a0410); {
    lights(X, { key: 0xffc9b8, k: 2.4, amb: .6, pos: [1, 4, 8], target: [0, 0, 0] });
    const g = new THREE.CylinderGeometry(1.9, 1.9, 24, 80, 120, true); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)); const q = 1 + .05 * Math.sin(a * 5 + y) + .05 * Math.sin(y * 2.1); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); }
    g.computeVertexNormals(); mesh(g, glossy(0xb3192b, { side: THREE.BackSide, roughness: .35 }), X, [0, 0, -8], null, [Math.PI / 2, 0, 0]);
    const pts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI; pts.push(new THREE.Vector2(.36 * Math.sin(a) + .0001, (a < Math.PI / 2 ? 1 : -1) * (.05 + .1 * Math.pow(Math.sin(a), 3) * Math.abs(Math.cos(a)) * 2.4) * (i === 10 ? 0 : 1))); }
    const cell = new THREE.LatheGeometry(pts, 36), cm = glossy(0xe8293c, { roughness: .28, side: THREE.DoubleSide });
    X.cells = Array.from({ length: 34 }, () => mesh(cell, cm, X));
    X.riders = [0, 1, 2].map((i) => { const h = new THREE.Group(); X.add(h); mesh(SPH, glossy(GREEN, { roughness: .25, emissive: GREEN, emissiveIntensity: .15 }), h, null, .36);
      for (const s of [-1, 1]) mesh(SPH, glossy(0x111111, { roughness: .2 }), h, [s * .11, .07, .33], [.04, .075, .03]);
      mesh(new THREE.TorusGeometry(.12, .022, 8, 24, Math.PI), glossy(0x111111), h, [0, -.04, .345], null, [0, 0, Math.PI]);
      mesh(CYL, glossy(0x1c3fae), h, [0, .33, 0], [.25, .1, .25]); mesh(CYL, glossy(0x1c3fae), h, [0, .29, .2], [.2, .025, .18]); return h; });
  }

  /* ---------- X-RAY ---------- */
  const Y = newScene(0x061a3d); {
    lights(Y, { key: 0xaed4ff, k: 1.6, amb: .8, pos: [2, 4, 6] });
    const grid = new THREE.GridHelper(12, 40, 0x1d5aa8, 0x123a75); grid.rotation.x = Math.PI / 2; grid.position.set(0, 1.5, -1.5); Y.add(grid);
    Y.k = kevin(); Y.k.tie.visible = false; Y.add(Y.k.g);
    for (const m of [Y.k.skin]) Object.assign(m, { transparent: true, opacity: .42, depthWrite: false });
    Y.lungs = [-1, 1].map((s) => mesh(SPH, glossy(0xff8fa3, { emissive: 0xff4d6d, emissiveIntensity: .3 }), Y));
    const pm = glossy(0xff8fa3); mesh(CYL, pm, Y, [0, 1.58, .2], [.03, .34, .03]);
    const gut = new THREE.CatmullRomCurve3([[-.16, .72, .2], [-.2, 1.02, .22], [0, 1.08, .24], [.2, 1.02, .22], [.18, .82, .22], [0, .86, .26], [-.05, .74, .24]].map((a) => new THREE.Vector3(...a)));
    mesh(new THREE.TubeGeometry(gut, 60, .055, 12), glossy(0xe88a5a, { emissive: 0xc0501f, emissiveIntensity: .3 }), Y);
    Y.dots = puffs(40, Y);
  }

  /* ---------- OUTSIDE ---------- */
  const O = newScene(0x141f4a); {
    lights(O, { key: 0xbfd0ff, k: 1.6, amb: .7, pos: [4, 9, 8], size: 7, target: [0, 2, 0] });
    mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xfff1bd }), O, [1.1, 8.6, -7], 1.5);
    for (let i = 0; i < 90; i++) mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xffffff }), O, [(hash(i) - .5) * 14, hash(i + 200) * 16, -8], .015 + .025 * hash(i + 70)).castShadow = false;
    mesh(BOX, glossy(0x2f3e35, { roughness: 1 }), O, [0, -.1, 0], [30, .2, 16]);
    const lit = new THREE.MeshBasicMaterial({ color: 0xffcf6b });
    mesh(BOX, glossy(0xa8503c, { roughness: .9 }), O, [0, 1.1, -1], [3, 2.2, 2]); mesh(BOX, glossy(0x5c2b25), O, [0, 2.28, -1], [3.3, .18, 2.3]);
    for (const x of [-.95, .95]) mesh(BOX, lit, O, [x, 1.05, .02], [.7, .8, .04]);
    mesh(BOX, glossy(0x4a2417), O, [0, .65, .02], [.62, 1.3, .06]);
    for (let i = 0; i < 8; i++) mesh(BOX, glossy(i % 2 ? 0xffffff : 0xe23b3b), O, [-1.33 + i * .38, 1.68, .25], [.38, .06, .6], [.5, 0, 0]);
    mesh(BOX, glossy(0x20142b), O, [0, 2.72, -.1], [2.3, .62, .1]); const s = label('CHEZ GAS', '#ff7ab0', 1024); s.scale.setScalar(.56); s.position.set(0, 2.71, -.03); O.add(s);
    for (let i = 0; i < 6; i++) { const h = 1.4 + hash(i + 5) * 2; mesh(BOX, glossy(0x26305c, { roughness: 1 }), O, [(i - 2.5) * 2.1, h / 2, -5], [1.7, h, 1]); }
    O.k = kevin(); O.add(O.k.g); O.puff = puffs(60, O);
    O.bits = Array.from({ length: 20 }, (_, i) => mesh(BOX, glossy(i % 2 ? 0xa8503c : 0x5c2b25), O, null, .08 + .14 * hash(i)));
  }

  /* ---------- DIRECTION ---------- */
  const boom = L.relax.end + 1.05, out = boom + .62, land = W('normal', 'so') + .35, boom2 = L.twist.end + .45;
  const shots = [];
  const shot = (at, scene, fn) => shots.push({ at, scene, fn });
  const cam = (p, l, fov = 30) => ({ p, l, fov });
  const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const sit = (o) => ({ ...SIT, ...o });
  // the restaurant, with overrides
  const rest = (t, k = {}, d = {}) => {
    const after = t > boom;
    R.flame.scale.set(.022, .05 + .008 * Math.sin(t * 23), .022);
    R.hole.visible = after; R.debris.forEach((m) => (m.visible = false));
    R.k.g.position.set(-.78, 0, 0); R.k.g.rotation.set(0, .62, 0); R.d.g.position.set(.78, 0, 0); R.d.g.rotation.set(0, -.62, 0);
    const br = Math.sin(t * 2.4) * .012;
    R.k.pose(sit({ chest: [0, 1.36 + br, 0], head: [0, 1.86 + br, .03], mouth: talk('kevin', t), ...k }), t);
    R.d.pose(sit({ chest: [0, 1.36 - br, 0], head: [0, 1.86 - br, .03], mouth: talk('date', t), smile: .7, seed: .5, turn: -.35, hl: [-.1, 1.02, .5], hr: [.18, 1.0, .52], ...d }), t);
    R.puff(() => null);
  };
  const jit = (t, a) => [a * Math.sin(t * 71), a * Math.sin(t * 83 + 1)];

  shot(0, R, (t) => { // wide date, then crash zoom on his face
    const b = W('hook', 'betrayed'), k = ramp(t, b - .1, b + .18);
    const [jx] = jit(t, .012 * k);
    rest(t, { turn: lerp(.35, -.35, k), eyeW: 1 + .25 * k, eye: k > .1 ? 1.3 : undefined, brow: k, browUp: k, smile: lerp(.8, -.6, k), sweat: k, chest: [jx, 1.36, 0] }, { mouth: 0, nod: .05 * Math.sin(t * 5) });
    R.puff((i) => i < 5 && k > 0 ? [-1.12 - .13 * i * k - (t - b) * .12, .72 + .06 * Math.sin(i * 2 + t * 3), .02 - i * .05, .045 * (1 - i * .12) * k] : null);
    const c = mix3([0, 1.75, 7.6 - t * .25], [-.5, 1.9, 3.5], k); return cam(c, mix3([0, 1.5, 0], [-.76, 1.74, 0], k), lerp(36, 30, k));
  });
  shot(L.ohshit.start - .06, R, (t) => { const [x, y] = jit(t, .01); rest(t, { turn: -.45, eye: 1.35, eyeW: 1.25, brow: 1, browUp: 1, smile: -.8, sweat: 1.2, lookX: Math.sin(t * 9) * .6, head: [x, 1.86 + y, .03] }); return cam([-.45, 1.88, 2.75 - (t - L.ohshit.start) * .25], [-.76, 1.82, 0]); });
  shot(L.hold.start - .05, R, (t) => { // clenching
    const k = ramp(t, L.hold.start, L.hold.start + .5), [x, y] = jit(t, .016 * k), at = W('hold', "Here's");
    rest(t, { chest: [x, 1.4, 0], head: [x * 1.6, 1.92 + y, .03], eye: .35, brow: -1, smile: -.9, sweat: 1.3, hl: [-.12, .8, .24], hr: [.12, .8, .24], fl: [-.05, .1, .45], fr: [.05, .1, .45], tint: 0xff6a5a, tintK: .55 * k * (.75 + .25 * Math.sin(t * 14)) }, { roll: .12, brow: .4, smile: .4 });
    const z = ramp(t, at + .3, L.hold.end + .15); return cam(mix3([.1, 1.7, 5.2], [-.3, 1.05, 1.0], z * z), mix3([-.45, 1.35, 0], [-.78, .95, .1], z));
  });
  shot(L.gas.start - .12, C, (t) => {
    const s = t - L.gas.start; C.sign.position.y = 1.22 + (1 - pop(s / .4)) * 1.5; C.sign.rotation.z = .05 * Math.sin(t * 3);
    C.mol.forEach((h, i) => { const u = h.userData, k = pop((t - u.at + .08) / .4); h.visible = k > 0; h.scale.setScalar(k * .8); h.position.set(u.x + .04 * Math.sin(t * 2.3 + i * 2), u.y + .05 * Math.sin(t * 3 + i), .1 + i * .05); h.rotation.set(0, .2 * Math.sin(t * 2 + i), .12 * Math.sin(t * 2.7 + i)); });
    C.small((i) => { const k = ramp(t, L.gas.start + i * .16, L.gas.start + i * .16 + .5); const a = hash(i) * 6.28, r = .7 + .7 * hash(i + 5); return [Math.cos(a + t * .2) * r, Math.sin(a + t * .2) * r, -1.2 - 4 * hash(i + 11), k * (.1 + .15 * hash(i + 3))]; });
    const f = ramp(t, W('gas', 'flammable') - .1, W('gas', 'flammable') + .15), m = C.mol[3];
    C.fire.forEach((c, i) => { const a = i / 14 * 6.28; c.visible = f > 0; c.position.set(m.position.x + Math.cos(a) * .4, m.position.y + Math.sin(a) * .3 + .22, m.position.z - .12); c.scale.set(f, f * (.9 + .5 * Math.sin(t * 31 + i * 2.1)), f); c.rotation.z = -Math.cos(a) * .5; });
    const z = f * .55, [jx, jy] = jit(t, .012 * f); return cam([jx + .3 * z + .15 * Math.sin(t * .8), jy - .4 * z, 5.1 - s * .1 - z * 2.1], [.42 * z, -.3 * z, 0], 36);
  });
  shot(L.balloon.start - .06, B, (t) => {
    const s = t - L.balloon.start, b = pop(s / .55) * 1.5; B.g.position.set(.12 * Math.sin(t * 1.7), -.95 + s * .3, 0); B.g.rotation.z = .07 * Math.sin(t * 2.1);
    const fine = t > L.fine.start - .05;
    B.k.pose({ hip: [0, 0, 0], chest: [0, .62, 0], head: [0, 1.5, .12], fl: [-.14, -.72, .1], fr: [.14, -.72, .1], hl: [-.85, 1.0 + .1 * Math.sin(t * 11), .2], hr: [.85, 1.0 - .1 * Math.sin(t * 11), .2], belly: b, eye: 1.3, eyeW: 1.15, brow: 1, browUp: 1, mouth: talk('kevin', t), smile: fine ? .9 : -.7, sweat: 1 }, t);
    const c = B.k.belly.position, q = B.k.belly.scale; B.k.tie.visible = false;
    B.stripes.forEach((m, i) => { const a = (i - 2) * .5; m.position.copy(c); m.rotation.set(0, Math.PI / 2 + a, 0); m.scale.set(q.z * 1.0, q.y, q.x * .9); m.rotation.y = Math.PI / 2 + a; });
    B.clouds.forEach((g, i) => (g.position.y = ((-3 + i * 1.2 - s * 1.3 + 40.4) % 8.4) - 4));
    B.puff((i) => { const k = (t * 1.6 + i / 10) % 1; return [.1 * Math.sin(i * 4), -1.1 - k * 1.3, .1, .16 * Math.sin(k * 3.1)]; });
    const z = ramp(t, L.fine.start - .1, L.fine.start + .15); return cam([0, .2 + .7 * z, 7.4 - 3.4 * z], [0, .1 + .62 * z + s * .18 * z, 0], 32);
  });
  shot(L.notfine.start - .06, R, (t) => {
    const p = ramp(t, W('notfine', 'bloated') - .15, W('notfine', 'bloated') + .3), h = ramp(t, W('notfine', 'hurts') - .1, W('notfine', 'hurts') + .1), [x] = jit(t, .02 * h);
    rest(t, { belly: .75 * p + .04 * Math.sin(t * 9) * p, chest: [x, 1.36, 0], head: [x, 1.86 - .08 * h, .03 + .1 * h], hl: [-.3, 1.08, .3 + .2 * p], hr: [.3, 1.08, .3 + .2 * p], eye: h > .5 ? .15 : 1.1, brow: 1, smile: h > .5 ? -1 : lerp(.8, -.7, p), sweat: 1.2, tint: 0xff6a5a, tintK: .5 * h, turn: -.2 }, { roll: .15 * p, brow: .7 * p, smile: .5 - p, turn: -.5 });
    return cam([-.15, 1.65, 4.3 - (t - L.notfine.start) * .3], [-.72, 1.35, 0]);
  });
  const blood = (t) => {
    const s = t - L.blood.start;
    X.cells.forEach((m, i) => { const z = ((hash(i) * 14 + s * (3.4 + hash(i + 8))) % 14) - 10.5, a = hash(i + 20) * 6.28, r = .75 + .75 * hash(i + 31); m.position.set(Math.cos(a) * r, Math.sin(a) * r, z); m.rotation.set(t * 1.3 + i, t * .9 + i * 2, 0); });
  };
  shot(L.blood.start - .08, X, (t) => {
    blood(t); const on = W('blood', 'soaks');
    X.riders.forEach((h, i) => { const k = pop((t - on - i * .3) / .5); h.visible = k > 0; h.scale.setScalar(k * 1.1); h.position.set([-.5, .52, .02][i] + .07 * Math.sin(t * 3 + i), [.28, .5, -.5][i] + .08 * Math.sin(t * 4 + i * 2), lerp(-2.5, [.3, .1, .6][i], ramp(t, on + i * .3, on + i * .3 + .9))); h.rotation.set(.1, .15 * Math.sin(t * 2 + i), .15 * Math.sin(t * 5 + i)); });
    return cam([.2 * Math.sin(t), .15 * Math.cos(t * 1.2), 5], [0, 0, 0], 34);
  });
  shot(L.what.start - .05, R, (t) => { const [x, y] = jit(t, .008); rest(t, { eye: 1.5, eyeW: 1.35, brow: 1, browUp: 1.4, smile: -.7, sweat: 1, belly: .55, head: [x, 1.86 + y, .06], turn: -.5 }); return cam([-.5, 1.88, 2.5], [-.76, 1.76, 0]); });
  shot(L.lungs.start - .05, Y, (t) => {
    const s = t - L.lungs.start, br = .5 + .5 * Math.sin(t * 3.2), o = W('lungs', 'breathe');
    Y.k.pose({ hip: [0, .75, 0], chest: [0, 1.5, 0], head: [0, 2.05, 0], hl: [-.5, .95, .1], hr: [.5, .95, .1], eye: 1.2, brow: 1, mouth: t > o ? .8 : 0, smile: -.5, belly: 0, turn: .5 * ramp(t, o - .3, o) }, t);
    Y.lungs.forEach((m, i) => { const q = i ? 1 : -1; m.position.set(q * .16, 1.38, .16); m.rotation.z = q * .18; m.scale.set(.12 + .018 * br, .21 + .02 * br, .09); m.material.color.lerpColors(new THREE.Color(0xff8fa3), new THREE.Color(GREEN), ramp(t, L.lungs.start + 1.1, o)); });
    Y.dots((i) => { const u = (s * .55 + i / 40) % 1, q = i % 2 ? 1 : -1; if (s < i * .035) return null;
      let p; if (u < .4) { const k = u / .4; p = [q * (.05 + .2 * Math.sin(k * 3.1)), lerp(.85, 1.36, k), .3]; } else if (u < .65) { const k = (u - .4) / .25; p = [q * .15 * (1 - k), lerp(1.36, 1.6, k), .3]; } else { if (t < o - .2) return null; const k = (u - .65) / .35; p = [.17 + k * .9, 1.95 + k * .1 + .12 * k * Math.sin(i * 3), .38 + k * .5]; }
      return [...p, u < .65 ? .034 : .04 + .13 * (u - .65) / .35]; });
    return cam([.05, 1.6, 4.7 - s * .25], [.08, 1.52, 0], 30);
  });
  shot(L.mouth.start - .08, R, (t) => { // breathing it onto the date
    const s = t - L.mouth.start, k = ramp(s, .3, 1.1), g = ramp(s, .9, 1.6), [x] = jit(t, .012 * g);
    rest(t, { mouth: .75, mouthW: .8, eye: 1.2, brow: 1, browUp: .6, turn: .55, belly: .4, head: [0, 1.86, .1] },
      { turn: -.5 + .1 * g, head: [x - .02, 1.86, .03 - .16 * g], eye: lerp(1, .12, g), brow: lerp(0, 1, g), smile: lerp(.7, -1, g), tint: 0xa6d84a, tintK: .75 * g, hl: [-.1, lerp(1.02, 1.6, g), .5], hr: [.18, lerp(1, 1.65, g), .45] });
    R.puff((i) => { const u = (s * .75 + i / 40) % 1; if (i > 39 || s < i * .02) return null; return [lerp(-.55, .72, u), 1.76 + .1 * Math.sin(i * 2.4 + t * 2) * (.4 + u), .42 + .14 * Math.sin(i * 1.7) * u, (.03 + .13 * u) * Math.min(1, (1 - u) * 5) * k + .001]; });
    return cam([.05, 1.85, 6.5 - s * .16], [0, 1.55, 0], 38);
  });
  shot(L.rest.start - .3, R, (t) => { const s = t - L.rest.start, z = ramp(t, L.rest.start, L.rest.end); rest(t, { belly: .5 + .05 * Math.sin(t * 7), lookX: Math.sin(t * 2.2), eye: 1.1, brow: .7, smile: -.3, sweat: .8, hl: [-.28, 1.05, .45], hr: [.28, 1.05, .45] }, { turn: -.9, smile: -.2, tint: 0xa6d84a, tintK: .3 }); return cam([-.5, 1.55, 4.3 - z * .9], [-.76, 1.5 - .08 * z, 0]); });
  shot(L.relax.start - .08, R, (t) => { // relief ... rumble ... boom
    const k = ramp(t, L.relax.start, L.relax.start + .5), r = ramp(t, L.relax.end + .25, L.relax.end + .5), q = ramp(t, boom - .3, boom), [x, y] = jit(t, .035 * q + .012 * r), up = Math.max(0, t - boom);
    rest(t, { chest: [x, 1.36, -.06 * k * (1 - r)], head: [x * 1.5, 1.86 + y, -.1 * k * (1 - r)], nod: -.15 * k * (1 - r), eye: r > .5 ? 1.55 : .12, eyeW: 1 + .35 * r, brow: r > .5 ? 1 : .3, browUp: r * 1.4, smile: r > .5 ? -.9 : 1, sweat: r, belly: .35 + .5 * r + .1 * q * Math.sin(t * 60), hl: r > .5 ? [-.5, 1.0, .1] : [-.26, .95, .42], hr: r > .5 ? [.5, 1.0, .1] : [.26, .95, .42] }, { turn: -.55, eye: r > .5 ? 1.3 : undefined, brow: r, browUp: r, smile: .3 - r });
    if (up > 0) {
      const h = up * 6.5 + up * up * 14; R.k.g.position.y = h; R.k.g.rotation.z = -.1;
      R.k.pose({ mouth: 1, mouthW: 1.4, eye: 1.6, eyeW: 1.4, brow: 1, browUp: 1.5, hl: [-.6, 1.9, .1], hr: [.6, 1.9, .1], fl: [-.25, .05, 0], fr: [.25, .05, 0], belly: .5, sweat: 1 }, t);
      R.puff((i) => { const a = i * 2.4, e = clamp(up * 4 - i * .015); const col = i % 3 === 0; return col ? [-.78 + .12 * Math.sin(i), Math.min(h, 4.4) * (i / 46) + .3, .1, .24 * e] : [-.78 + Math.cos(a) * e * (.4 + .9 * hash(i)), .3 + .5 * hash(i + 4) * e, .2 + Math.sin(a) * e * .8, (.16 + .2 * hash(i + 2)) * e]; });
      R.hole.visible = h > 2.6; const f = up - .3; if (f > 0) R.debris.forEach((m, i) => { m.visible = true; m.position.set(-.78 + (hash(i + 3) - .5) * 3 * f * 2.2, 4.6 - 3 * f - 9 * f * f, (hash(i + 7)) * 2.4 * f * 2); m.rotation.set(t * 9 + i, t * 7, i); });
    }
    const sh = up > 0 ? .09 * Math.exp(-up * 3) : 0, w = ramp(up, 0, .16), v = ramp(up, .12, .55);
    const p = mix3([-.45, 1.75, 3.7 - .4 * r], [0, 1.6, 6.9], w), l = mix3([-.76, 1.58, 0], [-.3, 1.5 + 1.4 * v, 0], w);
    return cam([p[0] + sh * Math.sin(t * 90), p[1] + sh * Math.sin(t * 77), p[2]], l, lerp(30, 38, w));
  });
  shot(out, O, (t) => {
    const s = t - out, y = 2.2 + s * 5.4, x = .25 + .9 * s * .6;
    O.k.g.position.set(x, y, -.6); O.k.g.rotation.set(0, .3, -.35 + .2 * Math.sin(s * 14));
    O.k.pose({ mouth: 1, mouthW: 1.4, eye: 1.6, eyeW: 1.4, brow: 1, browUp: 1.5, hl: [-.7, 1.7 + .2 * Math.sin(t * 30), .1], hr: [.7, 1.7 - .2 * Math.sin(t * 30), .1], fl: [-.35, .1, .1], fr: [.35, .15, -.1] }, t);
    O.puff((i) => { const k = i / 60, yy = 2.2 + k * 8, e = clamp((y - .1 - yy) * 1.1); return e > 0 ? [.25 + .54 * (yy - 2.2) / 5.4 + .16 * Math.sin(i * 2.1), yy - .3, -.6 + .16 * Math.cos(i * 1.3), (.16 + .15 * hash(i)) * pop(e)] : null; });
    O.bits.forEach((m, i) => { const a = i * 2.4; m.position.set(.2 + Math.cos(a) * s * (1 + 2 * hash(i)), 2.4 + s * (3 + 3 * hash(i + 4)) - 6 * s * s, -.4 + Math.abs(Math.sin(a)) * s * 2); m.rotation.set(t * 8 + i, t * 6, 0); });
    const sh = .12 * Math.exp(-s * 4); return cam([sh * Math.sin(t * 90), 1.6 + s * 1.2, 11.5], [.15, 3.0 + s * 2.5, 0], 36);
  });
  const burnt = { tint: 0x4a4648, tintK: .8 };
  shot(L.normal.start - .1, R, (t) => { // date alone, then he drops back in
    const f = t - land, y = f < 0 ? Math.min(6, 9 * f * f * 1.6 - f * 2) : 0, sq = f > 0 ? .3 * Math.exp(-f * 7) * Math.cos(f * 26) : 0;
    rest(t, { ...burnt, eye: 1.2, brow: .3, smile: -.4, turn: .1, lookX: 0, roll: .06, ...(f < 0 ? { mouth: 1, hl: [-.6, 1.9, 0], hr: [.6, 1.9, 0] } : {}) }, { turn: f < 0 ? .5 : -.55, nod: f < 0 ? -.35 : 0, lookY: f < 0 ? .8 : 0, eye: 1.2, browUp: .8, smile: -.1 });
    R.k.g.position.y = y; R.k.g.scale.set(1 + sq * .6, 1 - sq, 1 + sq * .6); R.k.g.visible = f > -.9;
    R.debris.forEach((m, i) => { m.visible = true; m.position.set(-.78 + (hash(i + 3) - .5) * 2.3, .04, .3 + hash(i + 7) * 1.3); m.rotation.set(0, i, 0); });
    R.puff((i) => { if (f < 0) return null; if (i < 20) { const a = i * 1.7, e = clamp(f * 3); return [-.78 + Math.cos(a) * e * .9, .15 + .1 * hash(i), .1 + Math.sin(a) * e * .8, .15 * (1 - clamp(f * 1.6))]; } const k = (t * .5 + i / 26) % 1; return i < 30 ? [-.78 + .1 * Math.sin(i + t * 2), 2.25 + k * .8, 0, .06 * Math.sin(k * 3.1)] : null; });
    const sh = f > 0 ? .06 * Math.exp(-f * 6) * Math.sin(t * 80) : 0, z = ramp(t, land + .5, L.normal.end);
    return cam([.2 * (1 - z), 1.8 + sh, 7.6 - .7 * z], [0, 1.95 - .4 * z + sh, 0], 35);
  });
  shot(L.twist.start - .12, R, (t) => {
    R.k.g.scale.set(1, 1, 1);
    const e = t - L.twist.end, up = Math.max(0, t - boom2), w = ramp(e, .05, .2), q = ramp(t, boom2 - .3, boom2), [x, y] = jit(t, .03 * q);
    rest(t, { ...burnt, turn: .5, eye: 1.3, browUp: 1 * w + .3, brow: w, smile: -.6 }, { turn: lerp(-.1, -.5, w), smile: 1, eye: talk('date', t) > .05 ? undefined : lerp(1, .12, w), roll: .1 * Math.sin(t * 3), hr: [.2, 1.5, .4], head: [x, 1.86 + y, .03], belly: .1 + .7 * q });
    if (up > 0) {
      const h = up * 6.5 + up * up * 14; R.d.g.position.y = h;
      R.d.pose({ mouth: 1, mouthW: 1.3, smile: 1, eye: 1.2, browUp: 1.3, hl: [-.6, 1.95, .1], hr: [.6, 1.95, .1], turn: -.2, fl: [-.2, .05, 0], fr: [.2, .05, 0] }, t);
      R.puff((i) => { const a = i * 2.4, c = clamp(up * 4 - i * .015); return i % 3 === 0 ? [.78 + .12 * Math.sin(i), Math.min(h, 4.4) * (i / 46) + .3, .1, .24 * c] : [.78 + Math.cos(a) * c * (.4 + .9 * hash(i)), .3 + .5 * hash(i + 4) * c, .2 + Math.sin(a) * c * .8, (.16 + .2 * hash(i + 2)) * c]; });
    }
    const sh = up > 0 ? .09 * Math.exp(-up * 3) * Math.sin(t * 90) : 0;
    return cam(mix3([.42, 1.9, 3.2 - (t - L.twist.start) * .12], [0, 1.7 + sh, 7.2], w), mix3([.74, 1.78, 0], [sh, 1.7, 0], w), lerp(30, 36, w));
  });

  return { shots, cues: { boom, out, land, boom2 }, scenes: { R, C, B, X, Y, O } };
}
