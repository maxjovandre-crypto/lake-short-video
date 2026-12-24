import * as THREE from 'three';
import { Stickman, mesh, glossy, lerp, clamp, ramp, pop, hash } from '/lib/stickman.js';
import { SPH, BOX, CYL, label } from '/lib/kit.js';

const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
const flat = (color, o = {}) => glossy(color, { roughness: .75, ...o });
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const tag = (parent, text, color, s, pos, w = 1024) => { const l = label(text, color, w); l.scale.setScalar(s); l.position.set(...pos); parent.add(l); return l; };

/** Blocky townsperson. legW / armW are the whole joke. */
class Block {
  constructor(parent, { skin = 0xf2c08a, shirt = 0x3f8de2, pants = 0x2b3a67, hair = 0x4a2a17, hat, name } = {}) {
    const g = (this.g = new THREE.Group()); parent.add(g); this.b = new THREE.Group(); g.add(this.b);
    const S = flat(skin), T = flat(shirt), P = flat(pants), K = glossy(0x141418, { roughness: .25 });
    this.torso = mesh(BOX, T, this.b); this.legs = [-1, 1].map(() => { const h = new THREE.Group(); this.b.add(h); h.m = mesh(BOX, P, h); h.f = mesh(BOX, flat(0x222228), h); return h; });
    this.arms = [-1, 1].map(() => { const h = new THREE.Group(); this.b.add(h); h.s = mesh(BOX, T, h); h.u = mesh(BOX, S, h); h.e = new THREE.Group(); h.add(h.e); h.l = mesh(BOX, S, h.e); return h; });
    const h = (this.head = new THREE.Group()); this.b.add(h); mesh(BOX, S, h, [0, .26, 0], [.52, .52, .5]);
    if (hair) { mesh(BOX, flat(hair), h, [0, .52, -.02], [.56, .12, .56]); mesh(BOX, flat(hair), h, [0, .36, -.24], [.56, .34, .1]); }
    if (hat) { mesh(BOX, K, h, [0, .57, 0], [.78, .06, .74]); mesh(BOX, K, h, [0, .82, 0], [.5, .48, .48]); mesh(BOX, glossy(0xe23b3b), h, [0, .65, 0], [.52, .09, .5]); }
    this.eyes = [-1, 1].map((s) => mesh(BOX, K, h, [s * .12, .31, .255], [.065, .12, .02]));
    this.brows = [-1, 1].map((s) => mesh(BOX, K, h, [s * .12, .43, .258], [.13, .03, .02]));
    this.mouth = mesh(BOX, K, h, [0, .12, .255], [.16, .03, .02]);
    if (name) tag(this.b, name, '#20142b', .42, [0, 0, 0], 1024).userData.name = 1;
  }
  /** arms: [swing, spread, elbow] in radians for each side */
  set({ legW = .2, armW = .19, legL = .72, chest = .62, squat = 0, aL = [0, .1, 0], aR = [0, .1, 0], mouth = 0, brow = 0, eye = 1, turn = 0, nod = 0, roll = 0, fall = 0, wob = 0 } = {}) {
    const ll = legL * (1 - squat * .45), H = .74;
    this.b.rotation.z = fall; this.b.rotation.x = wob;
    this.legs.forEach((h, i) => { const s = i ? 1 : -1, x = s * Math.max(.13, legW * .56); h.position.set(x, 0, 0); h.m.position.set(s * squat * .1, ll / 2 + .03, squat * .1); h.m.scale.set(legW, ll, legW * 1.05); h.f.position.set(0, .04, .04); h.f.scale.set(Math.max(.12, legW * 1.05), .08, Math.max(.2, legW * 1.3)); });
    this.torso.position.set(0, ll + H / 2, -squat * .12); this.torso.scale.set(chest, H, .3 + (chest - .6) * .35);
    [aL, aR].forEach((a, i) => { const s = i ? 1 : -1, h = this.arms[i], L = .4; h.position.set(s * (chest / 2 + armW * .42), ll + H - armW * .4, -squat * .12); h.rotation.set(-a[0], 0, s * a[1]); h.s.position.y = -.05; h.s.scale.set(armW * 1.06, armW * .95, armW * 1.06); h.u.position.y = -L / 2; h.u.scale.set(armW, L, armW); h.e.position.y = -L; h.e.rotation.set(-a[2], 0, 0); h.l.position.y = -L / 2 + armW * .15; h.l.scale.set(armW * .88, L, armW * .88); });
    this.head.position.set(0, ll + H, -squat * .12); this.head.rotation.set(nod, turn, roll);
    this.eyes.forEach((e) => (e.scale.y = .12 * eye)); this.mouth.scale.set(.15 + .05 * mouth, .03 + .13 * mouth, .02);
    this.brows.forEach((m, i) => { m.rotation.z = (i ? -1 : 1) * brow * .45; });
    this.b.children.forEach((c) => { if (c.userData.name) c.position.set(0, ll + H + 1.05, 0); });
  }
}
const SWOLE = { armW: .46, chest: 1.05, legW: .07, legL: .62 }, FLEX = { aL: [0, 1.45, 0], aR: [0, 1.45, 0] };

export function build({ env, L, W, talk }) {
  const huss = ['a', 'b', 'c', 'd'].map((k) => [1, 2, 3].map((i) => L[k + i].start));
  /** 0 = standing, 1 = bottom of the squat; explodes upward on every huss */
  const squat = (t, hs) => { let v = ramp(t, hs[0] - .32, hs[0] - .04); hs.forEach((h, i) => { v *= 1 - ramp(t, h, h + .13); if (i < 2) v = Math.max(v, ramp(t, h + .26, hs[i + 1] - .04) * (t < hs[i + 1] + .13 ? 1 - ramp(t, hs[i + 1], hs[i + 1] + .13) : 0)); }); return v; };
  const hit = (t, hs, d = .3) => Math.max(0, ...hs.map((h) => (t >= h ? Math.exp(-(t - h) / d * 3) : 0)));

  /* ---------- TOWN ---------- */
  const T = new THREE.Scene(); T.environment = env; T.background = new THREE.Color(); const N = {};
  {
    N.key = new THREE.DirectionalLight(0xffffff, 2.5); N.key.castShadow = true; N.key.shadow.mapSize.set(2048, 2048); N.key.shadow.bias = -.0005; N.key.shadow.normalBias = .03; N.key.shadow.radius = 3; Object.assign(N.key.shadow.camera, { left: -6, right: 6, top: 8, bottom: -3, far: 40 });
    N.amb = new THREE.HemisphereLight(0xcfe8ff, 0x7fae5a, .9); T.add(N.key, N.key.target, N.amb);
    mesh(BOX, flat(0x6cc24a, { roughness: 1 }), T, [0, -.1, -6], [60, .2, 40]); mesh(BOX, flat(0x8a8f9c, { roughness: 1 }), T, [0, -.07, .6], [60, .2, 3.4]);
    for (let i = -8; i <= 8; i++) mesh(BOX, flat(0xf4e04d), T, [i * 1.8, .035, 1.9], [.9, .01, .1]);
    N.win = [];
    const house = (x, z, c, roof, sign) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); T.add(g); mesh(BOX, flat(c), g, [0, 1.1, 0], [2.3, 2.2, 1.8]); for (let i = 0; i < 4; i++) mesh(BOX, flat(roof), g, [0, 2.3 + i * .24, 0], [2.6 - i * .62, .25, 2.1 - i * .3]);
      mesh(BOX, flat(0x6b3a22), g, [0, .55, .92], [.55, 1.1, .06]); for (const s of [-1, 1]) { const m = basic(0xffffff); N.win.push(m); mesh(BOX, flat(0xffffff), g, [s * .75, 1.3, .91], [.6, .6, .05]); mesh(BOX, m, g, [s * .75, 1.3, .94], [.48, .48, .04]); }
      if (sign) { mesh(BOX, flat(0x20142b), g, [0, 2.12, 1.0], [2.1, .42, .08]); tag(g, sign, '#ffd23f', .34, [0, 2.11, 1.05]); } return g; };
    house(-4.6, -4, 0xf2a65a, 0xb5493a); house(-1.55, -4.4, 0xe86a92, 0x7a3b69, 'ARMS GYM'); house(1.55, -4.4, 0x7fc8f8, 0x35589a, 'ARM SHOP'); house(4.6, -4, 0xb8e07a, 0x4c8a3a);
    for (const [x, z] of [[-3.1, -2.7], [3.1, -2.7], [-6.4, -2.8], [6.4, -2.8]]) { mesh(BOX, flat(0x8a5030), T, [x, .5, z], [.26, 1, .26]); mesh(BOX, flat(0x3f9a4a), T, [x, 1.5, z], [1.05, 1.0, 1.05]); mesh(BOX, flat(0x4fb05a), T, [x, 2.15, z], [.7, .5, .7]); }
    N.clouds = Array.from({ length: 7 }, (_, i) => { const g = new THREE.Group(); T.add(g); g.position.set((i - 3) * 3.4 + hash(i), 5.2 + 2.6 * hash(i + 4), -11); for (let k = 0; k < 3; k++) mesh(BOX, flat(0xffffff, { roughness: 1 }), g, [(k - 1) * .7, .2 * (k % 2), 0], [1.0, .5 + .3 * (k % 2), .6]).castShadow = false; return g; });
    N.moon = mesh(BOX, basic(0xfff3c4), T, [1.5, 6.1, -11], [1.7, 1.7, .1]); N.sun = mesh(BOX, basic(0xffe45c), T, [-2.6, 7.4, -12], [1.8, 1.8, .1]);
    N.stars = new THREE.Group(); T.add(N.stars); for (let i = 0; i < 80; i++) mesh(BOX, basic(0xffffff), N.stars, [(hash(i) - .5) * 22, 2 + hash(i + 200) * 11, -12.5], .04 + .05 * hash(i + 70)).castShadow = false;
  }
  const time = (kind) => { // day | night | doom
    const n = kind === 'night', d = kind === 'doom';
    T.background.set(n ? 0x131a45 : d ? 0xd8552e : 0x74cdfa); T.environmentIntensity = n ? .16 : d ? .3 : .5; N.key.color.set(n ? 0x9db8ff : d ? 0xff9a5a : 0xfff4dc); N.key.intensity = n ? 1.5 : 2.4; N.amb.intensity = n ? .45 : d ? .6 : .85; N.key.position.set(n ? 5 : -4, 9, 8);
    N.moon.visible = N.stars.visible = n; N.sun.visible = kind === 'day'; N.clouds.forEach((c) => (c.visible = !n)); N.win.forEach((m) => m.color.set(n ? 0xffcf5e : d ? 0x6b2a20 : 0x9fdcff));
  };

  /* ---------- CAST ---------- */
  const dave = new Block(T, { shirt: 0xe8734a, hair: 0x2a1a10, name: 'BIG DAVE' });
  const mayor = new Block(T, { shirt: 0x5b3a8c, pants: 0x2a2433, hair: null, hat: true, skin: 0xe8b088 });
  const folk = [{ shirt: 0x3f8de2, skin: 0x9a6340, hair: 0x15100c }, { shirt: 0xffd23f, hair: 0xc9662e }, { shirt: 0x57c24f, skin: 0xd99a66, hair: 0x2a1a10 }, { shirt: 0xff7ab0, hair: 0xf0d060 }].map((o) => new Block(T, o));
  const all = [dave, mayor, ...folk];
  const k = new Stickman({ tie: 0xe23b3b }); T.add(k.g);
  // Kevin's shorts, and what's under them
  const sh = flat(0x2f6fe2), un = flat(0xffffff); const shorts = [0, 1].map(() => mesh(CYL, sh, k.g)), belt = mesh(CYL, sh, k.g), undies = mesh(CYL, un, k.g);
  const hearts = [0, 1, 2, 3, 4].map((i) => mesh(SPH, basic(0xff3b6b), k.g)), rags = Array.from({ length: 14 }, (_, i) => mesh(BOX, sh, T, null, [.1 + .1 * hash(i), .12, .02]));
  const kevin = (t, p = {}, o = {}) => {
    k.g.visible = true; const q = p.sq ?? 0, lw = p.legW ?? 1, w = Math.max(.22, .1 + .1 * lw), y = .98 - .46 * q;
    k.pose({ hip: [0, y, -.2 * q], chest: [0, y + .56, .02 + .08 * q], head: [0, y + 1.05, .1 * q + .03], fl: [-w, .06 + .03 * lw, 0], fr: [w, .06 + .03 * lw, 0], hl: [-.16, y + .5, .3 + .5 * q], hr: [.16, y + .5, .3 + .5 * q], poleLeg: [-.35, .1, 1], ...p }, t);
    dress(); const pants = o.pants ?? 'undies'; belt.visible = pants === 'shorts'; undies.visible = !belt.visible; const hw = .13 + .075 * (lw - 1) + .05; const hy = p.hip ? p.hip[1] : y, hz = p.hip ? p.hip[2] : -.2 * q;
    for (const m of [belt, undies]) { m.position.set(0, hy + .02, hz); m.scale.set(hw * 1.08 + .02, .2, Math.max(.16, .085 * lw + .06)); }
    hearts.forEach((m, i) => { m.visible = undies.visible; const a = (i - 2) * .5; m.position.set(Math.sin(a) * hw * 1.1, hy + .03 + .04 * (i % 2 ? 1 : -1), hz + Math.cos(a) * undies.scale.z * 1.03); m.scale.setScalar(.026); });
    shorts.forEach((m, i) => { const th = k.limbs[i ? 'legR' : 'legL']; m.visible = belt.visible; const a = th.s.position, b = th.j.position; k.bone(m, a.clone(), a.clone().lerp(b, .8), .078 * lw * 1.18 + .01); });
  };

  // trainers and knee bands
  const kick = [0, 1].map(() => { const g = new THREE.Group(); k.g.add(g); const red = flat(0xe23b3b, { roughness: .4 }), wh = flat(0xffffff); mesh(SPH, red, g, [0, .02, .3], [.95, .72, 1.5]); mesh(BOX, wh, g, [0, -.52, .32], [1.75, .3, 2.75]); mesh(CYL, red, g, [0, .55, -.1], [.92, .7, .92]); mesh(CYL, wh, g, [0, .92, -.1], [.97, .16, .97]); for (let i = 0; i < 3; i++) mesh(BOX, wh, g, [0, .6 - i * .13, .72 + i * .34], [.95, .1, .13], [.45, 0, 0]); return g; });
  const bands = [0, 1].map(() => mesh(SPH, flat(0xffd23f), k.g));
  const dress = () => ['legL', 'legR'].forEach((n, i) => { const o = k.limbs[n], a = o.j.position, b = o.e.position, up = a.clone().sub(b).normalize(); const f = kick[i], R = o.e.scale.x; f.position.copy(b); f.scale.setScalar(R * .98); f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up.lerp(new THREE.Vector3(0, 1, 0), up.y > .5 ? 1 : 0).normalize()); const q = o.j.scale.x; bands[i].position.copy(a); bands[i].quaternion.copy(o.b.quaternion); bands[i].scale.set(q * 1.06, q * .5, q * 1.06); });

  /* props */
  const bird = new THREE.Group(); T.add(bird); { const y = flat(0x58c4ff); mesh(BOX, y, bird, null, [.2, .16, .26]); mesh(BOX, y, bird, [0, .13, .1], [.14, .13, .14]); mesh(BOX, flat(0xffa51f), bird, [0, .12, .2], [.05, .04, .08]); for (const s of [-1, 1]) mesh(BOX, basic(0x111111), bird, [s * .072, .15, .12], [.01, .035, .035]); bird.w = [-1, 1].map((s) => mesh(BOX, flat(0x3f9fe0), bird, [s * .17, .03, 0], [.18, .03, .16])); }
  const barrow = new THREE.Group(); T.add(barrow); { const m = flat(0xc0392b), s = flat(0x8a5030); mesh(BOX, m, barrow, [0, .42, 0], [.95, .1, .85]); mesh(BOX, m, barrow, [-.5, .58, 0], [.08, .36, .85]); mesh(BOX, m, barrow, [.5, .58, 0], [.08, .36, .85]); mesh(BOX, m, barrow, [0, .58, -.42], [.95, .36, .08]); mesh(CYL, flat(0x222228), barrow, [0, .2, .3], [.2, .12, .2], [0, 0, Math.PI / 2]); for (const x of [-1, 1]) mesh(BOX, s, barrow, [x * .42, .45, -.7], [.07, .07, .9]); }
  const stairs = new THREE.Group(); T.add(stairs); { for (let i = 0; i < 4; i++) mesh(BOX, flat(0xc9c4ba), stairs, [0, .13 + i * .26, -i * .3], [1.3, .26, .5]); mesh(BOX, flat(0xffd23f), stairs, [0, .95, .42], [1.15, .5, .05]); mesh(BOX, flat(0x8a5030), stairs, [0, .4, .4], [.08, .8, .05]); tag(stairs, 'DANGER!', '#d62828', .36, [0, .95, .46]); }
  const car = new THREE.Group(); T.add(car); { const r = flat(0xe23b3b, { roughness: .35 }), b = flat(0x9fdcff, { roughness: .1 }); mesh(BOX, r, car, [0, .3, 0], [2.3, .42, 1.0]); mesh(BOX, r, car, [0, .68, 0], [1.25, .4, .9]); mesh(BOX, b, car, [0, .68, .02], [1.05, .28, .92]); for (const x of [-.72, .72]) for (const z of [-.48, .48]) mesh(CYL, flat(0x222228), car, [x, .1, z], [.22, .12, .22], [Math.PI / 2, 0, 0]); mesh(BOX, basic(0xfff3b0), car, [1.16, .34, .3], [.02, .14, .2]);
    const c = new THREE.Group(); car.add(c); c.position.set(0, .88, 0); car.cow = c; const w = flat(0xffffff), k2 = flat(0x222228); mesh(BOX, w, c, [0, .42, 0], [.8, .4, .42]); mesh(BOX, k2, c, [.12, .46, .012], [.26, .24, .42]); mesh(BOX, k2, c, [-.25, .56, .01], [.18, .16, .42]); for (const x of [-.3, .3]) for (const z of [-.14, .14]) mesh(BOX, w, c, [x, .12, z], [.1, .26, .1]); c.h = new THREE.Group(); c.h.position.set(.5, .62, .05); c.add(c.h); mesh(BOX, w, c.h, null, [.3, .3, .3]); mesh(BOX, flat(0xffa8b8), c.h, [.02, -.09, .12], [.26, .13, .14]); for (const s of [-1, 1]) { mesh(BOX, basic(0x111111), c.h, [s * .08, .06, .155], [.045, .06, .01]); mesh(BOX, k2, c.h, [s * .2, .08, 0], [.12, .07, .06]); } }
  const home = new THREE.Group(); T.add(home); { const c = flat(0xffe08a); mesh(BOX, c, home, [0, .8, -.75], [1.7, 1.6, .08]); for (const s of [-1, 1]) mesh(BOX, c, home, [s * .85, .8, 0], [.08, 1.6, 1.55]); mesh(BOX, c, home, [-.62, .8, .75], [.46, 1.6, .08]); mesh(BOX, c, home, [.62, .8, .75], [.46, 1.6, .08]); home.roof = new THREE.Group(); home.add(home.roof); for (let i = 0; i < 4; i++) mesh(BOX, flat(0xc0453a), home.roof, [0, i * .2, 0], [2.0 - i * .46, .21, 1.8 - i * .4]); mesh(BOX, flat(0x8a8f9c), home.roof, [.6, .42, 0], [.22, .5, .22]); mesh(BOX, flat(0x6b3a22), home, [.0, 1.75, .8], [1.0, .26, .06]); tag(home, 'KEVIN', '#ffffff', .24, [0, 1.745, .84], 512); }
  const jar = new THREE.Group(); T.add(jar); { mesh(CYL, new THREE.MeshStandardMaterial({ color: 0xbfe8d0, transparent: true, opacity: .5, roughness: .05 }), jar, null, [.15, .3, .15]); for (let i = 0; i < 4; i++) mesh(new THREE.CapsuleGeometry(.035, .14, 6, 12), flat(0x6a9a2a), jar, [.07 * Math.cos(i * 1.6), -.02, .07 * Math.sin(i * 1.6)]); mesh(CYL, flat(0xe23b3b), jar, [0, .17, 0], [.16, .06, .16]); mesh(BOX, flat(0xffffff), jar, [0, 0, .15], [.2, .13, .01]); }
  const dumb = new THREE.Group(); T.add(dumb); { mesh(CYL, flat(0xc0c4d0, { metalness: .5 }), dumb, null, [.018, .2, .018], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) mesh(CYL, flat(0xff5ea8), dumb, [s * .09, 0, 0], [.05, .06, .05], [0, 0, Math.PI / 2]); }
  // meteor: enormous, unimpressed
  const met = new THREE.Group(); T.add(met); { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = Math.round(p.getX(i) * 50) * 3 + Math.round(p.getY(i) * 50) * 7 + Math.round(p.getZ(i) * 50) * 13, q = .92 + .16 * hash(n); p.setXYZ(i, p.getX(i) * q, p.getY(i) * q, p.getZ(i) * q); } g.computeVertexNormals(); mesh(g, new THREE.MeshStandardMaterial({ color: 0x7a5a4e, roughness: .95, flatShading: true, emissive: 0xff4a12, emissiveIntensity: .12 }), met);
    met.face = new THREE.Group(); met.add(met.face); const K = basic(0x140a08), Wh = basic(0xfff4e0), Rk = flat(0x5e443a); met.eyes = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(s * .33, .16, .92); met.face.add(e); mesh(BOX, Wh, e, null, [.34, .34, .08]); e.p = mesh(BOX, K, e, [0, -.04, .05], [.13, .15, .02]); e.l = mesh(BOX, Rk, e, [0, .12, .04], [.38, .2, .1]); return e; }); met.mouth = mesh(BOX, K, met.face, [0, -.34, .97], [.5, .06, .05]);
    met.fire = Array.from({ length: 22 }, (_, i) => mesh(new THREE.ConeGeometry(.24, 1, 5), basic([0xff5a1f, 0xffa51f, 0xffe04a][i % 3]), met)); }
  const meteor = (t, { pos, s, lid = .1, mouth = 0, look = 0, fire = 1, spin = 0 }) => { met.visible = true; met.position.set(...pos); met.scale.setScalar(s); met.rotation.set(spin, 0, spin * .7); met.eyes.forEach((e) => { e.p.position.set(look * .08, -.04, .05); e.l.position.y = .27 - .17 * lid; e.l.scale.y = .08 + .2 * lid; }); met.mouth.scale.set(mouth > .3 ? .3 : .5, .06 + .3 * mouth, .05); met.fire.forEach((f, i) => { const a = i / 22 * 6.28, l = .75 + .45 * Math.abs(Math.sin(t * 17 + i * 2.3)); f.visible = fire > .05; f.position.set(Math.cos(a) * .92, Math.sin(a) * .8 + .32, -.35); f.scale.set(1, l * fire, 1); f.rotation.z = -Math.cos(a) * .7; }); };
  const dust = Array.from({ length: 34 }, () => mesh(BOX, flat(0xd9cfc0, { roughness: 1 }), T)); const cracks = Array.from({ length: 9 }, (_, i) => mesh(BOX, basic(0x3a3d48), T, [0, .036, 0], [.07, .008, 1.1], [0, i * .7 + .3, 0]));
  const poof = (t, at, [x, y, z], n = 18, r = 1) => dust.forEach((m, i) => { const u = (t - at) / .7; m.visible = i < n && u > 0 && u < 1; const a = i * 2.4, e = (1 - Math.pow(1 - clamp(u), 3)) * r * (.6 + .7 * hash(i)); m.position.set(x + Math.cos(a) * e, y + .1 + .35 * hash(i + 3) * e, z + Math.sin(a) * e * .8); m.scale.setScalar(Math.max(.001, .2 * r * (1 - u) * (.6 + hash(i + 8)))); m.rotation.set(i, i * 2, 0); });

  /* ---------- SPACE ---------- */
  const flash = mesh(new THREE.IcosahedronGeometry(1, 0), basic(0xffffff), T); const rays = Array.from({ length: 14 }, (_, i) => mesh(new THREE.ConeGeometry(.09, 1.4, 4), basic(i % 2 ? 0xffe04a : 0xffffff), T));
  const speed = Array.from({ length: 26 }, () => mesh(BOX, basic(0xffffff), T)); const twinkle = mesh(new THREE.OctahedronGeometry(.3), basic(0xffffff), T);

  /* ---------- DIRECTION ---------- */
  const shots = [], cam = (p, l, fov = 34) => ({ p, l, fov });
  const shot = (at, fn) => shots.push({ at, scene: T, fn: (t) => {
    time('day'); all.forEach((b) => { b.g.visible = false; b.g.scale.setScalar(1); b.g.rotation.set(0, 0, 0); }); k.g.visible = false; k.g.position.set(0, 0, 0); k.g.rotation.set(0, 0, 0); k.g.scale.setScalar(1);
    [bird, barrow, stairs, car, home, jar, dumb, met, flash, twinkle, ...dust, ...cracks, ...rays, ...speed, ...rags].forEach((m) => (m.visible = false)); N.sky = 0; return fn(t); } });
  const put = (b, x, z, ry, p) => { b.g.visible = true; b.g.position.set(x, .035, z); b.g.rotation.y = ry; b.set(p); };
  const flexing = (t, i) => { const c = 1.9 + .35 * Math.sin(t * 6 + i); return { ...SWOLE, aL: [0, 1.5, c], aR: [0, 1.5, c], turn: .3 * Math.sin(t * 2 + i), wob: .02 * Math.sin(t * 9 + i), brow: -.6 }; };
  const armUp = (h) => { h.arms.forEach((a, i) => { a.rotation.set(0, 0, (i ? 1 : -1) * 1.5); a.e.rotation.set(0, 0, (i ? 1 : -1) * 1.65); }); };
  const flexer = (b, x, z, ry, t, i, o = {}) => { put(b, x, z, ry, { ...flexing(t, i), ...o }); armUp(b); b.arms.forEach((a, j) => (a.e.rotation.z = (j ? 1 : -1) * (1.6 + .25 * Math.sin(t * 8 + i)))); };
  const shake = (t, at, a) => { const u = t - at; return u > 0 ? a * Math.exp(-u * 5) * Math.sin(t * 85) : 0; };
  const birdAt = W('dave', 'bird'), fall = W('dave', 'he') + .1, rip = W('day10', 'ripped') + .08, burst = W('day50', "couldn't"), launch = L.c3.start, impact = W('kick', 'kicked') + .1, first = L.a1.start - .42;

  shot(0, (t) => { flexer(folk[0], -.95, -.5, .2, t, 1); flexer(folk[3], .95, -.5, -.2, t, 3); flexer(dave, 0, .4, 0, t, 0); dave.b.children.at(-1).visible = false; return cam([0, 1.3, 9.9 - t * .5], [0, 1.5, 0], 36); });
  shot(L.except.start - .12, (t) => { const s = t - L.except.start; flexer(folk[1], -1.3, -1.9, .3, t, 1); flexer(folk[2], 1.3, -1.9, -.3, t, 2); kevin(t, { sq: .5 - .5 * Math.cos(s * 9), brow: -.7, smile: .7, legW: 1 }, { pants: 'shorts' }); k.g.position.z = .6; return cam([.15, 1.5, 5.0 - s * .8], [0, 1.25, .6], 32); });
  shot(L.dave.start - .08, (t) => { // Big Dave vs. a bird
    dave.b.children.at(-1).visible = true; const f = clamp((t - fall) / .42), a = 1.5 * f * f, l = clamp((t - birdAt + .45) / .45); const tw = ramp(t, birdAt, birdAt + .2) * (1 - f);
    flexer(dave, .7, .3, 0, t, 0, { wob: 0, fall: a + .05 * tw * Math.sin(t * 30), eye: tw > .5 ? 1.4 : 1, brow: tw > .5 ? .8 : -.6, mouth: tw > .5 ? .6 : 0 });
    if (t > birdAt - .45) { bird.visible = true; const up = ramp(t, fall, fall + .5); bird.position.set(lerp(2.2, .7, l) - .1 * f, lerp(3.4, 1.98, l) + up * .55 + .04 * Math.sin(t * 20) * up, .35); bird.rotation.y = lerp(-1.2, 0, l); bird.w.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * ((l < 1 || up > .1) ? .8 * Math.sin(t * 38) : -.2))); }
    poof(t, fall + .4, [-.5, 0, .4], 24, 1.2); const z = ramp(t, birdAt - .3, birdAt); return cam([.1, 1.5 + shake(t, fall + .4, .09), 8.4 - .4 * z], [.12, 1.5, 0], 36); });
  shot(L.mayor.start - .12, (t) => { const s = t - L.mayor.start; const no = ramp(t, W('mayor', 'stairs') - .15, W('mayor', 'stairs') + .1); barrow.visible = stairs.visible = true; barrow.position.set(-.45, .035, .6); barrow.rotation.set(0, .3, .03 * Math.sin(t * 9)); stairs.position.set(.85, .035, -.6);
    put(mayor, -.45, .62, .3, { ...SWOLE, legL: .3, legW: .08, aL: [no * 1.2, .5 + .3 * Math.sin(t * 5), .8], aR: [no * 2.4, .4, .6], turn: lerp(-.1, .6, no), eye: 1 + .5 * no, brow: no, mouth: .7 * no }); mayor.g.position.y = .42; return cam([.1, 1.7, 8.3 - s * .3], [.05, 1.4, 0], 36); });
  shot(L.laugh.start - .08, (t) => { // laughing, then night falls
    if (t < W('laugh', 'every') - .1) { const h = Math.abs(Math.sin(t * 15)); [folk[0], folk[3], dave].forEach((b, i) => { put(b, [-.85, .85, 0][i], [.1, .1, -.6][i], [.15, -.15, 0][i], { ...SWOLE, mouth: .5 + .5 * h, eye: .25, brow: .6, nod: -.25 * h, aR: i === 1 ? [0, .5, 0] : [1.5, 0, .1], aL: i === 1 ? [1.5, 0, .1] : [0, .5, .5], wob: -.04 * h }); }); dave.b.children.at(-1).visible = false; return cam([0, 1.0, 7.2], [0, 1.45, 0], 36); }
    time('night'); const s = ramp(t, L.laugh.end - .4, L.laugh.end); kevin(t, { sq: 0, brow: -.8, smile: -.3, legW: 1.15, hl: [-.42, 1.1, .1], hr: [.42, 1.1, .1] }, { pants: 'shorts' }); return cam(mix3([.5, 1.2, 4.2], [.25, 1.3, 4.8], s), [0, 1.35, 0], 34); });
  shot(first, (t) => { time('night'); const q = squat(t, huss[0]), h = hit(t, huss[0]), i = huss[0].filter((x) => t >= x).length; kevin(t, { sq: q, brow: -1, mouth: h > .25 ? .8 : 0, smile: -.6, eye: h > .3 ? .3 : 1, sweat: 1.3, legW: 1.15 + .12 * i }, { pants: 'shorts' }); return cam([.2 - .12 * i, .95 + .1 * i + .03 * h * Math.sin(t * 80), 4.7 - .55 * i - .25 * h], [0, 1.3 - .25 * q, 0], 34); });
  shot(L.day10.start - .12, (t) => { const g = ramp(t, L.day10.start, rip), r = t > rip; const lw = lerp(1.6, 2.3, g) + (r ? .5 * pop((t - rip) / .25) : .1 * g * Math.sin(t * 50)); kevin(t, { legW: lw, brow: r ? 1 : -.4, browUp: r ? 1.2 : 0, eye: r ? 1.5 : 1, eyeW: r ? 1.3 : 1, smile: r ? -.7 : .5, nod: r ? .25 : 0, hl: r ? [-.28, 1.0, .32] : [-.5, 1.1, .1], hr: r ? [.28, 1.0, .32] : [.5, 1.1, .1] }, { pants: r ? 'undies' : 'shorts' });
    if (r) rags.forEach((m, i) => { const u = t - rip, a = i * 2.4; m.visible = u < 1.2; m.position.set(Math.cos(a) * (.2 + u * 3.2), .85 + u * (2 + 3 * hash(i)) - 5 * u * u, .3 + Math.abs(Math.sin(a)) * u * 2.4); m.rotation.set(t * 11 + i, t * 9, i); }); const z = ramp(t, rip + .05, rip + .4); return cam(mix3([.3, .85, 3.5], [.1, 1.4, 5.4], z), mix3([0, .8, 0], [0, 1.25, 0], z).map((v, i) => v + (i === 1 ? shake(t, rip, .06) : 0)), 34); });
  shot(L.day50.start - .12, (t) => { // the house is now a hat
    const u = clamp((t - burst) / .2), b = pop(u), y = 1.0 * b; home.visible = true; home.position.set(0, y * .82, 0); home.rotation.z = .05 * b * Math.sin(t * 7); home.roof.position.set(0, 1.65 + .5 * b, 0); home.roof.rotation.z = .16 * b; poof(t, burst, [0, 0, .4], 26, 1.7);
    kevin(t, { legW: 3.6, fl: [-.55, .16, 0], fr: [.55, .16, 0], brow: b > .3 ? .9 : -.2, eye: 1.2, smile: b > .3 ? -.5 : .4, hl: [-.7, 1.45 - .1, .75], hr: [.7, 1.45 - .1, .75], turn: .25 * Math.sin(t * 6) }); k.g.scale.setScalar(lerp(.8, 1.22, b)); return cam([.35, 1.5, 6.8 + .5 * b], [0, 1.45 + .2 * b + shake(t, burst, .09), 0], 36); });
  shot(L.b1.start - .3, (t) => { // night two: car, cow
    time('night'); const q = squat(t, huss[1]), h = hit(t, huss[1]), i = huss[1].filter((x) => t >= x).length; kevin(t, { sq: q, brow: -1, mouth: h > .25 ? .9 : 0, smile: -.7, eye: h > .3 ? .25 : 1, sweat: 1.5, legW: 3.6 + .25 * i, fl: [-.52, .17, 0], fr: [.52, .17, 0], hl: [-.42, 2.1 - .46 * q, .12], hr: [.42, 2.1 - .46 * q, .12], poleArm: [-1, -.2, .2] });
    car.visible = true; const fly = .12 * h; car.position.set(0, 2.33 - .46 * q + fly, .02); car.rotation.z = .04 * Math.sin(t * 13); car.cow.position.y = .88 + fly * 1.6; car.cow.h.rotation.z = .15 * Math.sin(t * 8); poof(t, huss[1][Math.max(0, i - 1)], [0, 0, .3], 12, .9); return cam([-.4 + .3 * i, .9, 6.9 - .15 * i], [0, 1.85 + .04 * h * Math.sin(t * 80), 0], 36); });
  shot(L.meteor.start - .1, (t) => { time('doom'); const s = t - L.meteor.start; meteor(t, { pos: [.1, 6.8 - s * .55, -5], s: 1.2 + s * .55, lid: .35 }); [folk[0], folk[1], folk[2], mayor].forEach((b, i) => put(b, [-1.35, -.45, .5, 1.4][i], [.9, .3, .4, .9][i], Math.PI + [-.15, -.05, .05, .15][i], { ...SWOLE, aL: [2.6, .3 + .2 * Math.sin(t * 20 + i), .2], aR: [2.6, .3 + .2 * Math.sin(t * 22 + i), .2], nod: -.4, wob: .03 * Math.sin(t * 25 + i) })); return cam([0, .9, 7.8], [0, 2.7 + .02 * Math.sin(t * 60), 0], 42); });
  shot(L.flex.start - .1, (t) => { time('doom'); dave.b.children.at(-1).visible = false; meteor(t, { pos: [1.1, 4.7, -5], s: 1.6, lid: .4, look: -.6 }); flexer(dave, -.25, .4, .15, t, 0, { mouth: .5, brow: -1, turn: .3 }); return cam([-.3, .8, 6.4 - (t - L.flex.start) * .6], [0, 1.75, 0], 38); });
  shot(L.noshit.start - .12, (t) => { time('doom'); const s = t - L.noshit.start; meteor(t, { pos: [0, 6, -5], s: 1.5, lid: .55 + .4 * ramp(t, W('noshit', 'give'), W('noshit', 'shit')), look: Math.sin(t * 1.5), mouth: 0 }); return cam([.2, 5.8, 1.7 - s * .5], [0, 6.1, -5], 34); });
  shot(L.jump.start - .1, (t) => { time('doom'); put(mayor, 0, .5, 0, { ...SWOLE, aL: [2.8, .5 + .25 * Math.sin(t * 24), .2], aR: [2.8, .5 + .25 * Math.sin(t * 26), .2], mouth: .35 + .65 * talk('mayor', t), eye: 1.4, brow: 1, wob: .03 * Math.sin(t * 30) }); return cam([0, 1.5, 5.4 - (t - L.jump.start) * .4], [0, 1.65, .4], 36); });
  shot(L.cant.start - .08, (t) => { // the saddest jumping you've ever seen
    if (t < L.me.start - .18) { time('doom'); [folk[0], folk[3], folk[2]].forEach((b, i) => { const u = ((t - L.cant.start) * 2.1 + i * .33) % 1, hop = Math.max(0, Math.sin(u * 6.28)) * .05; const f = i === 1 ? ramp(t, W('cant', 'town'), W('cant', 'town') + .35) : 0; put(b, [-1.05, 0, 1.05][i], [.2, .7, .2][i], 0, { ...SWOLE, squat: .35 * (u > .5), aL: [2.7, .3, 0], aR: [2.7, .3, 0], mouth: .5, brow: .8, fall: i === 1 ? -1.5 * f * f : 0 }); b.g.position.y += hop; }); poof(t, W('cant', 'town') + .33, [.6, 0, .8], 14, .9); return cam([0, .9, 8.4], [0, 1.25, 0], 38); }
    time('doom'); const s = t - L.me.start; [folk[1], folk[2]].forEach((b, i) => put(b, i ? 1.5 : -1.5, -1.4, i ? -.6 : .6, { ...SWOLE, mouth: .5, eye: 1.3, brow: .6, turn: i ? -.3 : .3 })); kevin(t, { legW: 4.4, fl: [-.6, .19, 0], fr: [.6, .19, 0], brow: -1, smile: .6, eye: .8, hl: [-.42, 1.12, .12], hr: [.42, 1.12, .12] }); return cam([.25, .5, 5.0 - s * .7], [0, 1.25, 0], 36); });
  shot(L.c1.start - .28, (t) => { time('doom'); const hs = huss[2], i = hs.filter((x) => t >= x).length, up = Math.max(0, t - launch); let q = .4 * ramp(t, hs[0] - .2, hs[0]) + .32 * ramp(t, hs[1] - .1, hs[1] + .06) + .4 * ramp(t, launch - .22, launch - .06); const h = hit(t, hs); if (up > 0) q = 0;
    const y = up * 9 + up * up * 16; kevin(t, { sq: q, legW: 4.4, fl: [up ? -.3 : -.62, up ? -.1 : .19, 0], fr: [up ? .3 : .62, up ? -.1 : .19, 0], brow: -1, mouth: h > .2 || up ? .9 : 0, smile: -.7, sweat: 1, eye: .9, ...(up ? { hl: [-.2, .9, -.1], hr: [.3, 2.35, .1] } : { hl: [-.5, .95 - .4 * q, -.3], hr: [.5, .95 - .4 * q, -.3] }) }); k.g.position.y = y; k.g.position.x = q > .6 ? .02 * Math.sin(t * 70) : 0;
    cracks.forEach((m, j) => { const c = clamp((t - hs[0]) * 3 - j * .12) * .5 + (up ? .8 : .25 * (i > 1)); m.visible = c > .02; m.scale.set(.06 + .05 * !!up, .012, c * 1.6); m.position.set(Math.sin(j * .7 + .3) * c * .8, .04, Math.cos(j * .7 + .3) * c * .8); }); poof(t, up ? launch : hs[Math.max(0, i - 1)], [0, 0, .2], up ? 34 : 12, up ? 2.3 : 1);
    const f = ramp(up, .05, .5); return cam([.1, lerp(.75, .9, f), 5.6 - .35 * i + 2 * f], [0, 1.15 - .25 * q + 5 * f + shake(t, launch, .14) + .03 * h * Math.sin(t * 80), 0], 36); });
  const sky = launch + .55, SY = 60;
  shot(sky, (t) => { // the kick
    time('night'); N.moon.visible = false; T.background.set(0x0c1030); N.stars.position.set(0, SY - 6, 4); N.stars.visible = true; N.key.intensity = 2.4; N.key.color.set(0xffe0c0); T.environmentIntensity = .35;
    const a = clamp((t - sky) / (impact - sky)), u = t - impact, hitd = u > 0;
    const w = clamp((impact - t) / .35); const kick = 1 - w * w;
    if (!hitd) { meteor(t, { pos: [.75, SY + lerp(4.6, .75, a), lerp(-2.5, 0, a)], s: 1.0, lid: a > .75 ? 0 : .45, look: -1, mouth: a > .75 ? .7 : 0 }); }
    else { const d = u * 26; meteor(t, { pos: [.75 + d * .16, SY + .75 + d * .2, -d], s: 1.0, lid: 0, mouth: 1, spin: -u * 9, fire: .6 }); if (d > 34) { met.visible = false; } }
    kevin(t, { hip: [0, .95, 0], chest: [-.18 * kick, 1.45, 0], head: [-.25 * kick, 1.95, .04], legW: 4.4, fl: [-.28, .02, -.1], fr: [lerp(.3, .86, kick), lerp(.05, 1.22, kick), lerp(-.4, .12, kick)], hl: [-.75, 1.6, .1], hr: [.45, 1.2, -.3], brow: -1, mouth: .9, eye: .9, poleLeg: [-.2, .4, 1], turn: .4 }); k.g.position.set(-.55, SY - 1.15 + .25 * a + .1 * Math.sin(t * 4), 0); k.g.rotation.z = -.05 + .16 * kick;
    speed.forEach((m, i) => { m.visible = !hitd; m.position.set((hash(i) - .5) * 5.5, SY + 5 - ((t * 16 + hash(i + 9) * 10) % 10), -2.5 + hash(i + 4)); m.scale.set(.02, .9, .02); });
    const fl = u > 0 && u < .22; flash.visible = u > 0 && u < .09; flash.position.set(.55, SY + .4, .6); flash.scale.setScalar(.7 + u * 9); rays.forEach((m, i) => { m.visible = fl; const an = i / 14 * 6.28, r = .7 + u * 9; m.position.set(.55 + Math.cos(an) * r, SY + .4 + Math.sin(an) * r, .5); m.rotation.z = an - Math.PI / 2; m.scale.set(1 - u * 3, 1, 1); });
    const tw = (u - 1.3) / .45; twinkle.visible = tw > 0 && tw < 1; if (twinkle.visible) { twinkle.position.set(1.45, SY + 2.35, -6); const z = Math.sin(tw * 3.14); twinkle.scale.set(z * .5, z * 2.2, .3); twinkle.rotation.z = tw; }
    return cam([0, SY + .1 + shake(t, impact, .2), 7.4 + .5 * a], [.1, SY + .35 + shake(t, impact, .16), 0], 40); });
  const LEGS = { legW: .42, armW: .055, chest: .56, legL: .74 };
  shot(L.now.start - .1, (t) => { const s = t - L.now.start, q = .5 - .5 * Math.cos(s * 10.5); [folk[0], folk[3], dave, folk[2], mayor].forEach((b, i) => put(b, [-1.02, 1.02, 0, -1.75, 1.75][i], [.3, .3, .8, -1.3, -1.3][i], 0, { ...LEGS, squat: q * .9, aL: [1.5, 0, .1], aR: [1.5, 0, .1], mouth: .4 * (q < .3), brow: -.7 })); dave.b.children.at(-1).visible = false; return cam([0, 1.25, 8.4 - s * .3], [0, 1.15, 0], 38); });
  const turnAt = L.jar.end + .15;
  shot(L.jar.start - .12, (t) => { dave.b.children.at(-1).visible = false; const k1 = ramp(t, turnAt, turnAt + .2), tr = t < L.jar.end ? .02 * Math.sin(t * 60) : 0; put(folk[0], -1.02, -.35, .3, { ...LEGS, aL: [.3, .1, .2], aR: [.3, .1, .2], turn: lerp(.35, -.3, k1), brow: .6 }); put(folk[3], 1.02, -.35, -.3, { ...LEGS, aL: [.3, .1, .2], aR: [.3, .1, .2], turn: lerp(-.35, .3, k1), brow: .6 }); put(dave, 0, .5, 0, { ...LEGS, aL: [.75, -.2, 1.0], aR: [.75, -.2, 1.0], mouth: talk('dave', t), brow: lerp(-1, .8, k1), eye: k1 > .5 ? 1.2 : .7, nod: lerp(.3, 0, k1), wob: tr }); jar.visible = true; jar.position.set(tr, 1.02, 1.12); jar.rotation.set(.1, tr * 9, 0); return cam([.1, 1.55, lerp(6.4, 5.9, k1)], [0, 1.35, .3], 34); });
  shot(turnAt + .42, (t) => { // back to work
    const hs = huss[3], h = hit(t, hs, .4), i = hs.filter((x) => t >= x).length, c = Math.max(0, ...hs.map((x) => (t > x - .1 ? Math.exp(-Math.max(0, t - x - .12) * 5) * ramp(t, x - .1, x + .08) : 0))); const tired = t < hs[0] - .1; const hy = lerp(1.1, 1.62, c); kevin(t, { legW: 4.4, fl: [-.6, .19, 0], fr: [.6, .19, 0], brow: tired ? .5 : -1, eye: tired ? .45 : h > .3 ? .3 : 1, turn: tired ? 0 : .3, smile: -.6, mouth: h > .25 ? .8 : 0, sweat: tired ? 0 : 1.3, hr: [.46, hy, .34], hl: [-.42, 1.12, .12], poleArm: [-.6, -1, -.3] }); dumb.visible = true; dumb.position.set(.46, hy + .03, .42); dumb.rotation.z = .1 * Math.sin(t * 20) * c; return cam([.2, 1.5, 5.0 - .4 * i], [.06, 1.35, 0], 34); });
  return { shots, cues: { birdAt, fall, rip, burst, launch, sky, impact, turnAt } };
}
