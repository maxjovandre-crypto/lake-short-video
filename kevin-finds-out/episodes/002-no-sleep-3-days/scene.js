import * as THREE from 'three';
import { Stickman, SIT, mesh, glossy, lerp, clamp, ramp, pop, hash } from '/lib/stickman.js';
import { SPH, BOX, CYL, label, lights } from '/lib/kit.js';

const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const tag = (parent, text, color, scale, pos, w = 1024) => { const l = label(text, color, w); l.scale.setScalar(scale); l.position.set(...pos); parent.add(l); return l; };

/** The lamp. Posh, tired, has seen things. */
class Lamp {
  constructor(parent) {
    const g = (this.g = new THREE.Group()); parent.add(g);
    const brass = glossy(0xc98f3a, { metalness: .4, roughness: .3 });
    mesh(CYL, brass, g, [0, .03, 0], [.17, .06, .17]); mesh(CYL, brass, g, [0, .2, 0], [.03, .34, .03]);
    this.h = new THREE.Group(); this.h.position.y = .56; g.add(this.h);
    this.shade = glossy(0xffcf70, { emissive: 0xffa63a, emissiveIntensity: .55, roughness: .8 });
    mesh(new THREE.CylinderGeometry(.19, .33, .46, 40), this.shade, this.h); mesh(new THREE.CylinderGeometry(.335, .335, .03, 40), brass, this.h, [0, -.23, 0]); mesh(new THREE.CylinderGeometry(.195, .195, .03, 40), brass, this.h, [0, .23, 0]);
    this.face = new THREE.Group(); this.h.add(this.face); this.face.rotation.x = -.29; this.face.position.set(0, 0, .262);
    const k = glossy(0x20130a, { roughness: .2 });
    this.eyes = [-1, 1].map((s) => mesh(SPH, k, this.face, [s * .085, .06, 0], [.032, .05, .02]));
    this.lids = [-1, 1].map((s) => mesh(CYL, k, this.face, [s * .09, .135, 0], [.011, .09, .011], [0, 0, Math.PI / 2 + s * .18]));
    this.mouth = mesh(SPH, k, this.face, [0, -.08, .005], [.05, .02, .02]);
    // a proper British moustache
    for (const s of [-1, 1]) mesh(SPH, glossy(0x6b3a1c), this.face, [s * .05, -.03, .015], [.06, .02, .02], [0, 0, -s * .3]);
    this.light = new THREE.PointLight(0xffb45e, 5, 6, 1.6); this.light.position.y = .5; g.add(this.light);
  }
  set({ face = 1, talk = 0, eye = 1, on = 1, tilt = 0, turn = 0 }) {
    this.face.visible = face > .02; this.face.scale.setScalar(Math.max(.02, face)); this.h.rotation.set(0, turn, tilt);
    this.eyes.forEach((e) => (e.scale.y = .05 * eye)); this.mouth.scale.set(.04 + .02 * talk, .012 + .05 * talk, .02);
    this.shade.emissiveIntensity = .55 * on; this.light.intensity = 5 * on;
  }
}

/** Kevin's brain, as a small unreliable employee. */
class Brain {
  constructor(parent) {
    const g = (this.g = new THREE.Group()); parent.add(g);
    const geo = new THREE.SphereGeometry(.5, 90, 70), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const w = Math.sin(x * 15 + 2.2 * Math.sin(y * 9) + z * 4) * Math.sin(y * 13 + 2 * Math.sin(z * 8 + x * 6));
      const q = 1 + .055 * Math.tanh(w * 2.5) - .14 * Math.exp(-Math.pow(x * 13, 2)) * (y > -.1 || z < 0 ? 1 : .2);
      p.setXYZ(i, x * q * 1.12, y * q * .92, z * q);
    }
    geo.computeVertexNormals(); mesh(geo, glossy(0xff8fae, { roughness: .35 }), g);
    const k = glossy(0x121216, { roughness: .2 });
    this.eyes = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(s * .17, .02, .47); g.add(e); mesh(SPH, glossy(0xffffff), e, null, [.11, .13, .06]); e.p = mesh(SPH, k, e, [0, 0, .05], [.045, .055, .025]); e.l = mesh(SPH, glossy(0xe8708f), e, null, [.118, .138, .075]); return e; });
    this.mouth = mesh(SPH, k, g, [0, -.2, .47], [.09, .04, .04]);
    const l = glossy(0xff8fae); this.arms = [-1, 1].map(() => mesh(CYL, l, g)); this.hands = [-1, 1].map(() => mesh(SPH, l, g, null, .07)); this.legs = [-1, 1].map((s) => mesh(CYL, l, g, [s * .18, -.6, 0], [.05, .4, .05]));
  }
  set({ lid = 0, look = [0, 0], mouth = .3, hl = [-.75, -.2, .3], hr = [.75, -.2, .3], legs = true }) {
    this.eyes.forEach((e) => { e.p.position.set(look[0] * .05, look[1] * .05, .05); e.l.position.y = .17 * (1 - lid); e.l.visible = lid > .05; e.p.visible = lid < .85; });
    this.mouth.scale.set(.09, .02 + .07 * mouth, .04);
    [hl, hr].forEach((h, i) => { const a = new THREE.Vector3((i ? 1 : -1) * .5, -.12, .1), b = new THREE.Vector3(...h), d = b.clone().sub(a), n = d.length(); const m = this.arms[i]; m.position.copy(a).addScaledVector(d, .5); m.scale.set(.04, n, .04); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); this.hands[i].position.copy(b); });
    this.legs.forEach((m) => (m.visible = legs));
  }
}

function dayCard(scene, n) {
  const g = new THREE.Group(); scene.add(g); g.visible = false;
  mesh(BOX, glossy(0xffd23f), g, null, [1.3, .52, .06]); mesh(BOX, glossy(0x20142b), g, [0, 0, -.02], [1.4, .62, .05]); tag(g, `DAY ${n}`, '#20142b', .52, [0, 0, .04]);
  return (t, at, y, z = 0, s = 1) => { const k = pop((t - at) / .35); g.visible = k > 0; g.position.set(0, y + (1 - k) * 1.3, z); g.scale.setScalar(s); g.rotation.z = .05 * Math.sin(t * 3) + (1 - k) * .5; };
}

export function build({ env, L, W, talk }) {
  const newScene = (bg, e = .5) => { const s = new THREE.Scene(); s.background = new THREE.Color(bg); s.environment = env; s.environmentIntensity = e; return s; };
  const kevin = (s) => { const k = new Stickman({ tie: 0xe23b3b }); s.add(k.g); return k; };

  /* ---------- BEDROOM ---------- */
  const R = newScene(0x141432, .2); {
    R.tvl = new THREE.SpotLight(0x6fb4ff, 60, 14, .75, .7, 1.5); R.tvl.position.set(-.6, 1.7, 5.5); R.tvl.target.position.set(-.3, 1.2, 0); R.tvl.castShadow = true; R.tvl.shadow.mapSize.set(1024, 1024); R.tvl.shadow.bias = -.001;
    R.amb = new THREE.HemisphereLight(0x8f8fff, 0x40305a, .7); R.add(R.tvl, R.tvl.target, R.amb);
    R.wall = glossy(0x4a4a9a, { roughness: .9 }); mesh(BOX, R.wall, R, [0, 2.5, -2.3], [16, 6, .1]);
    mesh(BOX, glossy(0x7a4a34, { roughness: .6 }), R, [0, -.05, 0], [16, .1, 12]); mesh(CYL, glossy(0x7d5fc4, { roughness: 1 }), R, [0, .01, 1.1], [1.7, .03, 1]);
    for (let i = 0; i < 26; i++) mesh(SPH, basic(0x8a8ae0), R, [(i % 7 - 3) * .62 + (i % 2) * .2, 1.7 + Math.floor(i / 7) * .72, -2.24], [.035, .035, .01]).castShadow = false;
    // bed
    const wood = glossy(0x8a5030, { roughness: .5 });
    mesh(BOX, wood, R, [-.65, .32, -.62], [2.3, .34, 1.5]); mesh(BOX, wood, R, [-1.86, .7, -.62], [.12, 1.4, 1.5]);
    mesh(BOX, glossy(0xf4f0ff, { roughness: .9 }), R, [-.65, .58, -.62], [2.2, .22, 1.44]);
    mesh(SPH, glossy(0xffffff, { roughness: .9 }), R, [-1.45, .78, -.62], [.34, .16, .5]);
    R.blanket = mesh(new THREE.CapsuleGeometry(.32, 1.0, 12, 30), glossy(0x3fb8a8, { roughness: .9 }), R, [-.35, .74, -.62], [1.1, 1, 1.5], [0, 0, Math.PI / 2]);
    R.flat = mesh(BOX, glossy(0x3fb8a8, { roughness: .9 }), R, [-.25, .66, -.62], [1.42, .14, 1.5]);
    // clock
    const c = (R.clock = new THREE.Group()); c.position.set(-.35, 3.0, -2.1); R.add(c); mesh(BOX, glossy(0x181826), c, null, [1.5, .7, .16]);
    R.t3 = tag(c, '3:00 AM', '#ff4d4d', .56, [0, 0, .09]); R.t3b = tag(c, '88:88', '#ff4d4d', .56, [0, 0, .09]);
    // nightstand, lamp
    mesh(BOX, wood, R, [.88, .4, -.1], [.62, .8, .55]); mesh(BOX, glossy(0xa8643e), R, [.88, .56, .18], [.5, .24, .03]); mesh(SPH, glossy(0xffd23f), R, [.88, .56, .21], .03);
    R.lamp = new Lamp(R); R.lamp.g.position.set(.88, .8, -.05);
    for (let i = 0; i < 5; i++) mesh(CYL, glossy([0xe23b3b, 0x3f8de2, 0x57c24f][i % 3], { metalness: .3 }), R, [-1.4 + i * .32 + .1 * hash(i), .08, .75 + .5 * hash(i + 3)], [.06, .17, .06], [i % 2 ? Math.PI / 2 : 0, i, 0]);
    R.k = kevin(R); R.z = [0, 1, 2].map(() => tag(R, 'Z', '#ffffff', .4, [0, 0, 0], 256));
    // hallucinations
    R.fx = new THREE.Group(); R.add(R.fx);
    R.sheep = Array.from({ length: 6 }, (_, i) => { const g = new THREE.Group(); R.fx.add(g); const w = glossy(0xffffff, { roughness: 1 }), d = glossy(0x2a2433); for (let k = 0; k < 9; k++) mesh(SPH, w, g, [.15 * Math.cos(k * .7), .1 * Math.sin(k * .7), .06 * Math.sin(k * 2)], .11); mesh(SPH, d, g, [0, .03, .17], [.075, .09, .06]); for (const s of [-1, 1]) { mesh(SPH, basic(0xffffff), g, [s * .03, .06, .22], .025); mesh(SPH, basic(0x000000), g, [s * .03, .06, .243], .011); mesh(CYL, d, g, [s * .08, -.17, 0], [.02, .14, .02]); } return g; });
    R.eyesOn = [[-1.45, .9, -.1], [-.35, 3.45, -1.9], [.88, .44, .2], [-1.2, 2.4, -2.1], [1.1, 2.3, -2.1]].map((p) => { const g = new THREE.Group(); g.position.set(...p); R.fx.add(g); for (const s of [-1, 1]) { mesh(SPH, glossy(0xffffff), g, [s * .1, 0, 0], [.09, .11, .05]); const q = mesh(SPH, basic(0x111111), g, [s * .1, 0, .045], [.04, .05, .02]); q.userData.s = s; } return g; });
  }
  const room = (t, k = {}, o = {}) => {
    const tv = o.tv ?? 1, fl = .7 + .3 * hash(Math.floor(t * 9)), trip = o.trip ?? 0;
    R.tvl.intensity = 60 * tv * fl; R.tvl.color.setHSL(.58 + .08 * Math.sin(t * 5) + (trip ? t * .3 : 0), .8, .7); R.amb.intensity = o.amb ?? .7;
    R.wall.color.set(0x4a4a9a); if (trip) R.wall.color.setHSL((t * .35) % 1, .7, .5); R.fx.visible = !!trip;
    R.t3.visible = !o.spin; R.t3b.visible = !!o.spin; R.clock.scale.setScalar(1 + (o.spin ? .06 * Math.sin(t * 60) : 0)); R.clock.rotation.z = trip ? .3 * Math.sin(t * 2) : 0;
    R.card?.(-9, 0, 0); R.lamp.set({ face: 0, ...(o.lamp ?? {}) });
    const sl = !!o.sleep, g = R.k.g; R.blanket.visible = sl; R.flat.visible = !sl;
    if (sl) { g.position.set(.25, .78, -.55); g.rotation.set(0, 0, Math.PI / 2); R.blanket.scale.y = 1; R.blanket.scale.x = 1.1 + .05 * Math.sin(t * 2.6); }
    else { g.position.set(o.x ?? -.5, 0, .1); g.rotation.set(0, .08, 0); }
    const br = .012 * Math.sin(t * 2.2);
    R.k.pose(sl ? { hip: [0, .75, 0], chest: [0, 1.22, 0], head: [-.04, 1.66, .06], hl: [-.05, .75, 0], hr: [.05, .75, 0], fl: [-.06, .3, 0], fr: [.06, .3, 0], poleLeg: [0, 0, -1], poleArm: [-.1, 0, -1], bags: 1, ...k } : { ...SIT, chest: [0, 1.36 + br, .02], head: [0, 1.86 + br, .08], bags: 1, mouth: talk('kevin', t), ...k }, t);
    R.z.forEach((z, i) => { const u = (t * .45 + i / 3) % 1; z.visible = sl && (o.z ?? 1); z.position.set(-1.25 + .5 * u + .1 * Math.sin(u * 9), 1.25 + u * 1.3, .1); z.scale.setScalar(.2 + .35 * u); z.material.opacity = Math.sin(u * 3.1); z.rotation.z = -.2 + .3 * Math.sin(u * 6); });
    if (trip) {
      R.sheep.forEach((s, i) => { const a = i / 6 * 6.28 + t * .9; s.position.set(1.25 * Math.cos(a), 2.05 + .85 * Math.sin(a) + .08 * Math.sin(t * 5 + i), -.9 + .3 * Math.sin(a * 2)); s.scale.setScalar(1.15 * pop((t - (o.at ?? 0) - i * .12) / .4)); s.rotation.z = .4 * Math.sin(t * 3 + i); });
      R.eyesOn.forEach((e, i) => { e.scale.setScalar(Math.max(.01, pop((t - (o.at ?? 0) - .5 - i * .15) / .4))); e.children.forEach((c) => { if (c.userData.s) c.position.x = c.userData.s * .1 + .03 * Math.sin(t * 3 + i); }); });
    }
  };

  /* ---------- KITCHEN ---------- */
  const C = newScene(0xffe9b8, .5); {
    lights(C, { k: 2.3, amb: .7, ground: 0xffd9a0, pos: [-3, 5, 6] });
    mesh(BOX, glossy(0x7fd1c7, { roughness: .9 }), C, [0, 2.5, -1.8], [14, 6, .1]); mesh(BOX, glossy(0xd9c7a8), C, [0, -.05, 0], [14, .1, 10]);
    for (let y = 0; y < 3; y++) for (let x = -7; x <= 7; x++) mesh(BOX, glossy(0xffffff, { roughness: .25 }), C, [x * .36 + (y % 2) * .18, 1.25 + y * .24, -1.74], [.34, .22, .03]);
    mesh(BOX, glossy(0xf4f1ea), C, [0, .5, -1.45], [6, 1, .6]); mesh(BOX, glossy(0x8a5030), C, [0, 1.04, -1.42], [6, .08, .7]);
    for (const x of [-1.3, 1.3]) { mesh(BOX, glossy(0xe8734a), C, [x, 2.75, -1.6], [1.0, 1.1, .4]); mesh(SPH, glossy(0xffd23f), C, [x * .75, 2.45, -1.38], .04); }
    mesh(BOX, glossy(0xffffff), C, [0, 2.8, -1.74], [1.2, 1.2, .06]); mesh(BOX, basic(0xfff3b8), C, [0, 2.8, -1.7], [1.05, 1.05, .04]); mesh(BOX, glossy(0xffffff), C, [0, 2.8, -1.67], [.05, 1.1, .03]);
    mesh(BOX, glossy(0xa8643e, { roughness: .4 }), C, [0, .92, .35], [2.3, .09, .8]); for (const x of [-1, 1]) mesh(BOX, glossy(0x8a5030), C, [x, .45, .35], [.09, .9, .6]);
    // shoe
    const s = (C.shoe = new THREE.Group()); C.add(s); const red = glossy(0xe23b5b), wh = glossy(0xffffff);
    mesh(SPH, red, s, [.13, .07, 0], [.17, .09, .1]); mesh(new THREE.CylinderGeometry(.09, .11, .2, 28, 1), red, s, [-.08, .12, 0]); mesh(CYL, glossy(0x3a1c0c, { roughness: .1 }), s, [-.08, .215, 0], [.078, .02, .078]);
    mesh(BOX, wh, s, [.06, 0, 0], [.46, .05, .2]); for (let i = 0; i < 3; i++) mesh(CYL, wh, s, [.03 + i * .055, .155 - i * .014, 0], [.012, .11, .012], [Math.PI / 2, 0, 0]);
    // coffee pot
    const p = (C.pot = new THREE.Group()); C.add(p); mesh(new THREE.CylinderGeometry(.09, .13, .26, 30), glossy(0x2b2b38, { metalness: .5, roughness: .25 }), p); mesh(CYL, glossy(0xe23b3b), p, [0, .15, 0], [.095, .04, .095]); mesh(new THREE.TorusGeometry(.09, .018, 10, 24), glossy(0x111111), p, [.14, 0, 0]); mesh(new THREE.ConeGeometry(.045, .13, 14), glossy(0x2b2b38, { metalness: .5 }), p, [-.13, .07, 0], null, [0, 0, 1]);
    C.stream = mesh(CYL, glossy(0x4a240e, { roughness: .1 }), C); C.puddle = mesh(CYL, glossy(0x4a240e, { roughness: .08 }), C, [-.2, .967, .55], [.01, .006, .01]);
    C.k = kevin(C); C.card = dayCard(C, 1);
    C.stars = Array.from({ length: 5 }, () => mesh(new THREE.OctahedronGeometry(.055), basic(0xffd23f), C));
  }

  /* ---------- ROAD: brain driving ---------- */
  const D = newScene(0x8fd4f7, .5); {
    lights(D, { k: 2.4, amb: .9, ground: 0xb5e08a, pos: [3, 6, 6], size: 6 });
    mesh(BOX, glossy(0x7cc455, { roughness: 1 }), D, [0, -.12, -10], [60, .1, 50]); mesh(BOX, glossy(0x4a4a58, { roughness: .9 }), D, [0, -.06, -10], [3.4, .1, 50]);
    D.dash = Array.from({ length: 12 }, () => mesh(BOX, basic(0xffffff), D, null, [.13, .02, 1.0]));
    D.trees = Array.from({ length: 12 }, (_, i) => { const g = new THREE.Group(); D.add(g); mesh(CYL, glossy(0x8a5030), g, [0, .4, 0], [.09, .8, .09]); mesh(SPH, glossy(0x3f9a4a, { roughness: .9 }), g, [0, 1.25, 0], [.55, .7, .55]); return g; });
    D.cones = Array.from({ length: 5 }, () => { const g = new THREE.Group(); D.add(g); mesh(new THREE.ConeGeometry(.15, .42, 24), glossy(0xff7a1f), g, [0, .21, 0]); mesh(CYL, glossy(0xffffff), g, [0, .2, 0], [.095, .07, .095]); return g; });
    const c = (D.car = new THREE.Group()); D.add(c); const y = glossy(0xffc928, { roughness: .2 }), k = glossy(0x1b1b22);
    mesh(new THREE.CapsuleGeometry(.42, .9, 10, 30), y, c, [0, .42, 0], [1.25, 1, .9], [Math.PI / 2, 0, 0]); mesh(BOX, k, c, [0, .22, .82], [1.1, .13, .16]);
    for (const s of [-1, 1]) { mesh(SPH, basic(0xfff6c8), c, [s * .33, .47, .8], [.11, .11, .06]); for (const z of [-.5, .5]) mesh(CYL, k, c, [s * .54, .17, z], [.2, .14, .2], [0, 0, Math.PI / 2]); }
    mesh(new THREE.TorusGeometry(.17, .025, 10, 30), k, c, [0, 1.0, .42], null, [-.5, 0, 0]);
    D.b = new Brain(c); D.b.g.position.set(0, 1.22, -.08); mesh(new THREE.ConeGeometry(.17, .42, 30), glossy(0x3f8de2), D.b.g, [.16, .6, 0], null, [0, 0, -.35]); mesh(SPH, glossy(0xffffff), D.b.g, [.24, .8, 0], .06);
  }

  /* ---------- BRAIN HQ ---------- */
  const H = newScene(0x4a1f4f, .4); {
    H.key = new THREE.DirectionalLight(0xffe6f0, 2.2); H.key.position.set(2, 5, 6); H.key.castShadow = true; H.key.shadow.mapSize.set(1024, 1024); H.amb = new THREE.HemisphereLight(0xffc4e8, 0x553366, .8); H.add(H.key, H.amb);
    mesh(BOX, glossy(0xc25a8c, { roughness: .8 }), H, [0, 2, -1.2], [12, 7, .1]); mesh(BOX, glossy(0x7a3866), H, [0, -.05, 0], [12, .1, 8]);
    for (let i = 0; i < 15; i++) { const x = (i % 5 - 2) * .42, y = 2.75 + Math.floor(i / 5) * .3; mesh(BOX, glossy(0x3a2350), H, [x, y, -1.12], [.34, .22, .06]); }
    H.bulbs = Array.from({ length: 15 }, (_, i) => mesh(SPH, basic(0xffffff), H, [(i % 5 - 2) * .42, 2.75 + Math.floor(i / 5) * .3, -1.07], .055));
    mesh(BOX, glossy(0x2b2440), H, [.62, 1.35, -1.0], [.85, 1.75, .3]); tag(H, 'AWAKE', '#7dff8a', .3, [.62, 2.02, -.83]); tag(H, 'ASLEEP', '#ff6b6b', .3, [.62, .68, -.83]);
    H.lever = new THREE.Group(); H.lever.position.set(.62, 1.35, -.86); H.add(H.lever); mesh(CYL, glossy(0xd8d8e8, { metalness: .6, roughness: .2 }), H.lever, [0, 0, .28], [.035, .56, .035], [Math.PI / 2, 0, 0]); mesh(SPH, glossy(0xe23b3b), H.lever, [0, 0, .58], .1);
    H.b = new Brain(H); H.b.g.position.set(-.42, .82, 0); const nc = glossy(0x3f6fe2, { roughness: .9 }); mesh(new THREE.ConeGeometry(.3, .55, 30), nc, H.b.g, [-.05, .62, 0], null, [0, 0, .3]); mesh(new THREE.TorusGeometry(.29, .06, 12, 30), glossy(0xffffff), H.b.g, [.02, .4, 0], null, [Math.PI / 2, 0, 0]); mesh(SPH, glossy(0xffffff), H.b.g, [-.15, .9, 0], .09);
    H.card = dayCard(H, 2);
  }

  /* ---------- ROOF ---------- */
  const O = newScene(0x18204e, .35); {
    lights(O, { key: 0xc4d2ff, k: 1.9, amb: .9, pos: [3, 7, 6], size: 5 });
    mesh(SPH, basic(0xfff1bd), O, [-1.0, 5.2, -8], 1.15); for (let i = 0; i < 70; i++) mesh(SPH, basic(0xffffff), O, [(hash(i) - .5) * 12, hash(i + 200) * 9 - 1, -9], .015 + .022 * hash(i + 70)).castShadow = false;
    const tile = glossy(0xb8503e, { roughness: .8 }), tile2 = glossy(0xa14233, { roughness: .8 });
    for (let r = 0; r < 9; r++) for (let x = -5; x <= 5; x++) mesh(BOX, (r + x) % 2 ? tile : tile2, O, [x * .5, .3 - r * .3, .1 + r * .3], [.48, .07, .46], [Math.PI / 4, 0, 0]);
    mesh(BOX, glossy(0x7d2f25), O, [0, .5, -.12], [5.6, .14, .26]);
    mesh(BOX, glossy(0x9a5a48, { roughness: 1 }), O, [.42, 1.1, -.2], [.5, 1.5, .5]); mesh(BOX, glossy(0x6b3a2e), O, [.42, 1.88, -.2], [.62, .12, .62]);
    for (let i = 0; i < 9; i++) { const h = 1 + hash(i + 5) * 3.4; mesh(BOX, glossy(0x2a3568, { roughness: 1 }), O, [(i - 4) * 1.25, h / 2 - 2, -6], [1.1, h, 1]); for (let w = 0; w < 5; w++) if (hash(i * 7 + w) > .4) mesh(BOX, basic(0xffcf6b), O, [(i - 4) * 1.25 + (w % 2 ? .22 : -.22), h - 2.3 - w * .3, -5.48], [.16, .16, .02]); }
    O.k = kevin(O); O.k.g.position.set(-.08, .5, 0);
    O.bird = new THREE.Group(); O.add(O.bird); const g = glossy(0x8d97ad); mesh(SPH, g, O.bird, [0, 0, 0], [.13, .1, .1]); mesh(SPH, g, O.bird, [.1, .12, .02], .07); mesh(new THREE.ConeGeometry(.025, .07, 10), glossy(0xffa51f), O.bird, [.18, .12, .03], null, [0, 0, -Math.PI / 2]); for (const s of [-1, 1]) mesh(SPH, basic(0xff7a1f), O.bird, [.125, .14, .02 + s * .058], .018); mesh(new THREE.ConeGeometry(.06, .16, 10), g, O.bird, [-.17, .01, 0], null, [0, 0, Math.PI / 2]);
    // shower cap and rubber ducky: no explanation given
    mesh(new THREE.SphereGeometry(.385, 30, 20, 0, 6.3, 0, 1.15), glossy(0x7fd8ff, { roughness: .4 }), O.k.head, [0, .035, -.02], null, [-.3, 0, 0]);
    O.duck = new THREE.Group(); O.add(O.duck); const y = glossy(0xffd23f, { roughness: .2 }); mesh(SPH, y, O.duck, null, [.12, .085, .09]); mesh(SPH, y, O.duck, [.07, .11, 0], .065); mesh(new THREE.ConeGeometry(.03, .06, 10), glossy(0xff7a1f), O.duck, [.14, .1, 0], null, [0, 0, -Math.PI / 2]);
  }

  /* ---------- SCIENCE FAIR ---------- */
  const F = newScene(0x7a2230, .5); {
    lights(F, { k: 2.4, amb: .6, pos: [2, 5, 6] });
    for (let i = -12; i <= 12; i++) mesh(CYL, glossy(i % 2 ? 0xc22f45 : 0xa82338, { roughness: .9 }), F, [i * .26, 2.4, -1.7], [.17, 5.6, .17]);
    mesh(BOX, glossy(0xc98a4b, { roughness: .4 }), F, [0, -.05, 0], [12, .1, 7]);
    mesh(BOX, glossy(0xfff8e8), F, [.62, 1.55, -.9], [1.25, 1.35, .06]); mesh(BOX, glossy(0x3f8de2), F, [.62, 1.55, -.94], [1.36, 1.46, .05]); mesh(BOX, glossy(0x8a5030), F, [.62, .45, -.75], [1.3, .9, .6]);
    tag(F, '11 DAYS', '#c22f45', .44, [.62, 1.95, -.85]); tag(F, 'NO SLEEP', '#20142b', .38, [.62, 1.58, -.85]); const zz = tag(F, 'ZZZ', '#3f8de2', .42, [.62, 1.2, -.85], 512); mesh(BOX, basic(0xe23b3b), F, [.62, 1.2, -.82], [.62, .05, .01], [0, 0, .5]); zz.renderOrder = 0;
    mesh(BOX, glossy(0x20142b), F, [0, 3.35, -1.35], [2.2, .55, .08]); tag(F, 'SCIENCE FAIR 1964', '#ffd23f', .33, [0, 3.34, -1.29], 1664);
    F.k = new Stickman({ color: 0xf2c79a }); F.add(F.k.g); F.k.g.position.set(-.5, 0, .1); const hair = glossy(0x5a2f17, { roughness: .8 }); for (let i = 0; i < 9; i++) mesh(new THREE.ConeGeometry(.12, .3, 12), hair, F.k.head, [(i % 5 - 2) * .12, .33 - Math.abs(i % 5 - 2) * .035, i < 5 ? .08 : -.1], null, [i < 5 ? .3 : -.3, 0, -(i % 5 - 2) * .35]);
    F.rib = new THREE.Group(); F.add(F.rib); mesh(new THREE.CylinderGeometry(.12, .12, .03, 12), glossy(0x3f8de2), F.rib, null, null, [Math.PI / 2, 0, 0]); tag(F.rib, '1', '#ffffff', .2, [0, 0, .025], 256); for (const s of [-1, 1]) mesh(BOX, glossy(0x2f6fc2), F.rib, [s * .045, -.17, -.01], [.06, .2, .01], [0, 0, s * .2]);
    F.conf = Array.from({ length: 40 }, (_, i) => mesh(BOX, basic([0xffd23f, 0x6fe3ff, 0xff7ab0, 0x8fd63a][i % 4]), F, null, [.05, .07, .01]));
  }

  /* ---------- TV ---------- */
  const T = newScene(0x0c0c22, .3); {
    lights(T, { key: 0x9ab4ff, k: 1.2, amb: .6, pos: [2, 4, 6] });
    mesh(BOX, glossy(0x2e2e66, { roughness: 1 }), T, [0, 1, -1.2], [12, 8, .1]); mesh(BOX, glossy(0x6b3a22), T, [0, .2, -.3], [2.2, .5, .9]);
    mesh(BOX, glossy(0x7a4a2c, { roughness: .4 }), T, [0, 1.13, -.3], [1.75, 1.35, .7]); mesh(BOX, glossy(0x14141c), T, [-.06, 1.16, .03], [1.5, 1.12, .06]);
    const tex = new THREE.TextureLoader().load('/episodes/002-no-sleep-3-days/assets/tv.jpg'); tex.colorSpace = THREE.SRGBColorSpace; T.scr = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .985), basic(0xffffff, { map: tex })); T.scr.position.set(-.06, 1.16, .07); T.add(T.scr);
    for (const s of [-1, 1]) mesh(CYL, glossy(0xc8c8d8, { metalness: .7 }), T, [s * .25, 2.12, -.3], [.012, .75, .012], [0, 0, -s * .5]);
  }

  /* ---------- DIRECTION ---------- */
  const shots = [], shot = (at, scene, fn) => shots.push({ at, scene, fn }), cam = (p, l, fov = 30) => ({ p, l, fov });
  const jit = (t, a) => [a * Math.sin(t * 71), a * Math.sin(t * 83 + 1)];
  const off = L.twist.end + .35, rewind = W('setup', "here's"), sleepAt = L.night.end + .1, blink = L.bull.end + .12, wake = L.where.start - .3, cars = W('day1', 'brain') - .1;

  shot(0, R, (t) => { const z = ramp(t, 0, L.hook.end); room(t, { eye: .75, brow: .2, smile: .4, lookX: .3 * Math.sin(t * 1.3), hl: [-.16, 1.0, .5], hr: [.16, 1.0, .5] }); return cam(mix3([-.3, 2.2, 6.2], [-.45, 2.0, 4.2], z), mix3([-.3, 2.1, 0], [-.45, 1.9, 0], z)); });
  shot(L.onemore.start - .1, R, (t) => { room(t, { eye: 1.25, eyeW: 1.15, brow: -.3, smile: 1, nod: -.05, browUp: .5 }); return cam([-.42, 1.85, 2.75 - (t - L.onemore.start) * .5], [-.48, 1.8, 0]); });
  shot(L.setup.start - .12, R, (t) => {
    if (t < rewind - .1) { room(t, { eye: 1.5, eyeW: 1.35, brow: 1, browUp: 1.2, smile: -.8, sweat: 1, turn: .55 }, { x: -.35, trip: 1, at: L.setup.start - 1, tv: .5, amb: 1.2, lamp: { talk: .5 + .5 * Math.sin(t * 19), tilt: .15 * Math.sin(t * 6), turn: -.3 } }); return cam([.15, 1.9, 6.0], [.18, 1.6, 0], 34); }
    const s = t - rewind; room(t, { eye: .2, smile: 0 }, { spin: 1, tv: 1.4 }); return cam([-.35, 3.0, 2.6 - s * .6], [-.35 + .05 * Math.sin(t * 50), 3.0, -2.1], 30);
  });
  const kit = (t, o = {}, drink = 0) => {
    const sway = Math.sin(t * 2.6), b = sway * .09;
    C.k.g.position.set(0, .12, -.25);
    const sh = mix3([.02, 1.0, .5], [b * 1.5 + .06, 1.7, .44], drink); C.shoe.position.set(...sh); C.shoe.rotation.set(0, .25 + drink * .4, .75 * drink); C.shoe.scale.setScalar(1.35);
    const pour = drink < .05; C.pot.position.set(pour ? .42 + b * .4 : .6, pour ? 1.56 : 1.1, .5); C.pot.rotation.z = pour ? .95 : 0;
    C.stream.visible = pour; C.stream.position.set(.02 + b * .8, 1.36, .52); C.stream.scale.set(.018, .4, .018); const r = clamp((t - L.day1.start) * .05, .01, .3); C.puddle.scale.set(r * 1.5, .006, r);
    C.k.pose({ chest: [b, 1.5, 0], head: [b * 2, 2.0, .06], roll: -sway * .2, eye: .55, brow: .3, smile: 1, bags: 1, mouth: talk('kevin', t), hl: drink > .05 ? [sh[0] - .14, sh[1] - .1, sh[2] + .28] : [-.35, .95, .45], hr: drink > .05 ? [sh[0] + .2, sh[1] - .06, sh[2] + .28] : [.55 + b * .4, 1.42, .72], ...o }, t);
    C.stars.forEach((m, i) => { const a = i / 5 * 6.28 + t * 3; m.position.set(b * 2 + .45 * Math.cos(a), 2.6, -.2 + .3 * Math.sin(a)); m.rotation.set(t * 4, t * 3, 0); });
  };
  shot(L.day1.start - .1, C, (t) => { C.card(t, L.day1.start - .05, 3.1, .2, 1.1); kit(t); return cam([.1, 2.0, 6.3 - (t - L.day1.start) * .25], [0, 1.95, 0], 32); });
  shot(cars, D, (t) => { // drunk brain at the wheel
    const s = t - cars, x = .75 * Math.sin(s * 2.7), dr = ramp(t, W('day1', 'too') - .1, W('day1', 'too') + .3);
    D.car.position.set(x, .03 * Math.abs(Math.sin(t * 20)), 0); D.car.rotation.set(0, .5 * Math.cos(s * 2.7), .08 * Math.sin(s * 2.7 + 1));
    D.b.g.rotation.z = -.25 * Math.sin(s * 2.7 + .6); D.b.set({ lid: .45 + .15 * Math.sin(t * 5), look: [Math.sin(t * 3), .3], mouth: .5 + .4 * Math.sin(t * 7), hl: [-.17, -.2, .55], hr: dr > .5 ? [.85, .45 + .15 * Math.sin(t * 12), .2] : [.17, -.2, .55], legs: false });
    D.dash.forEach((m, i) => m.position.set(0, 0, ((i * 2.4 + 300 - s * 9) % 28.8) - 24)); D.trees.forEach((g, i) => g.position.set((i % 2 ? 1 : -1) * (2.5 + hash(i)), -.05, ((i * 2.4 + 300 - s * 9) % 28.8) - 25));
    D.cones.forEach((g, i) => { const z = ((i * 2.6 + 300 - s * 9) % 13) - 11, f = clamp((z + .6) / 2.2); g.position.set((i % 2 ? .7 : -.7) * (1 + f * 1.8), f * 1.8 - f * f * .8, z); g.rotation.set(f * 9, 0, f * 7); });
    return cam([x * .3, 1.75, 5.6 - s * .15], [x * .5, 1.0, 0], 34);
  });
  shot(L.amazing.start - .1, C, (t) => { C.card(-9, 0, 0); const k = ramp(t, L.amazing.end - .05, L.shoe.start + .25); kit(t, { eye: k > .5 ? .3 : 1.5, eyeW: k > .5 ? 1 : 1.3, brow: k > .5 ? .4 : -.2, browUp: 1, ...(k > .1 ? { mouth: .2, nod: -.2 * k } : {}) }, Math.max(.06, k)); const z = ramp(t, L.shoe.start - .1, L.shoe.start + .15); return cam(mix3([.2, 2.0, 4.3], [.1, 1.95, 3.3], z), [.05, 1.88, 0]); });
  shot(L.day2.start - .12, H, (t) => { // the brain keeps switching itself off
    H.card(t, L.day2.start - .05, 3.75, -.6, 1.05);
    const a = W('day2', 'switching') + .15, m = W('day2', 'microsleeps'), pulses = [[a, a + .75], [m - .15, m + .55]]; let off = 0; for (const [p, q] of pulses) off = Math.max(off, ramp(t, p, p + .1) * (1 - ramp(t, q, q + .12)));
    H.lever.rotation.x = lerp(-.75, .75, off); H.key.intensity = lerp(2.2, .12, off); H.amb.intensity = lerp(.8, .22, off); H.environmentIntensity = lerp(.4, .06, off);
    H.bulbs.forEach((b, i) => b.material.color.set(off > .5 ? 0x2a1a3a : [0x7dff8a, 0xffd23f, 0x6fe3ff][Math.floor(hash(i + Math.floor(t * 6)) * 3)]));
    const hy = 1.35 - Math.sin(H.lever.rotation.x) * .58, by = .82 + .02 * Math.sin(t * 3) - .08 * off; H.b.g.position.y = by; H.b.g.rotation.z = -.12 + .2 * off;
    H.b.set({ lid: lerp(.4, 1, off), look: [1, .2], mouth: off > .5 ? .5 : .1, hr: [.95, hy - by, -.3], hl: [-.72, -.3, .2] });
    return cam([.1, 2.0, 7.0 - (t - L.day2.start) * .2], [0, 1.95, 0], 34);
  });
  const nod = (t, at) => ramp(t, at, at + .35) * (1 - ramp(t, at + .95, at + 1.02));
  shot(W('day2', 'a') - .08, R, (t) => { // microsleep in close-up
    const a = W('day2', 'a') + .15, n = Math.max(nod(t, a), nod(t, a + 1.3)), w = Math.max(ramp(t, a + .95, a + 1) * (1 - ramp(t, a + 1.25, a + 1.35)), ramp(t, a + 2.25, a + 2.3));
    room(t, { head: [0, 1.86 - .16 * n, .08 + .14 * n], nod: .55 * n, eye: n > .3 ? .1 : lerp(.6, 1.45, w), eyeW: 1 + .2 * w, brow: w, browUp: w, smile: -.1, mouth: 0 }, { tv: .7, amb: 1.1 }); return cam([-.42, 1.85, 3.0], [-.47, 1.72, 0]);
  });
  shot(L.bull.start - .06, R, (t) => { const n = ramp(t, L.bull.end + .02, blink); room(t, { eye: n > .3 ? .1 : 1.3, eyeW: 1.15, brow: -1, smile: -.5, hr: [.5, 1.75 - .7 * n, .45], nod: .4 * n, head: [0, 1.86 - .1 * n, .08] }, { tv: .7, amb: 1.1 }); return cam([-.35, 1.85, 3.3 - (t - L.bull.start) * .3], [-.42, 1.72, 0]); });
  shot(blink + .08, O, (t) => { // wakes up on the roof
    const a = ramp(t, wake, wake + .1), z = ramp(t, L.where.start, L.where.end + .3), [x] = jit(t, .012 * a);
    O.k.pose({ hip: [0, .32, 0], chest: [.03 + x, .88, .02], head: [.02 + x, 1.38, .08], hl: [.18, .78, .34], hr: [.68, .72, .18], fl: [-.3, -.06, .45], fr: [.18, -.08, .5], bags: 1, eye: a > .5 ? 1.5 : .1, eyeW: 1 + .3 * a, brow: a, browUp: a, turn: a * .5 * Math.sin((t - wake) * 5), mouth: talk('kevin', t), smile: a > .5 ? -.8 : .3, sweat: a, roll: .2 * (1 - a), poleArm: [-1, -.2, .6] }, t);
    O.bird.position.set(.42, 2.05 + .02 * Math.abs(Math.sin(t * 6)), -.15); O.bird.rotation.set(0, Math.PI - .5, 0); O.duck.position.set(-.6, .55, .25); O.duck.rotation.y = .4;
    return cam(mix3([-.1, 2.1, 3.0], [.1, 3.1, 7.4], z), mix3([-.04, 1.75, 0], [0, 1.7, 0], z));
  });
  R.card = dayCard(R, 3);
  const trip = (t, k = {}, lamp = {}, at = L.day3.start + .2) => room(t, { eye: 1.4, eyeW: 1.3, brow: 1, browUp: 1.1, smile: -.6, sweat: 1, ...k }, { trip: 1, at, tv: .5, amb: 1.2, lamp });
  shot(L.day3.start - .1, R, (t) => { trip(t, { turn: .7 * Math.sin(t * 2.4), lookX: Math.sin(t * 3) }); R.card(t, L.day3.start - .05, 3.35, .3, .95); const s = t - L.day3.start; return cam([.25 * Math.sin(t * 1.3), 2.1, 6.6 - s * .2], [-.05, 2.0, 0], 35); });
  shot(L.heykev.start - .25, R, (t) => { const f = pop((t - L.heykev.start + .2) / .25); trip(t, { turn: -.4 }, { face: f, talk: talk('lamp', t), turn: -.15, tilt: .08 * Math.sin(t * 4), eye: 1 }); return cam([.72, 1.5, 2.3], [.88, 1.33, 0]); });
  shot(L.knows.start - .12, R, (t) => { trip(t, { eye: 1.6, eyeW: 1.4, turn: .15, hr: [.55, 1.45, .4], browUp: 1.5 }); return cam([-.4, 1.88, 2.7 - (t - L.knows.start) * .4], [-.46, 1.76, 0]); });
  shot(L.lampno.start - .08, R, (t) => { // perfectly ordinary lamp, until nobody's looking
    const w = pop((t - L.lampno.end + .12) / .15); room(t, { turn: .7, eye: 1.2, brow: .8, smile: -.5, bags: 1 }, { x: -.35, tv: .8, amb: 1.1, lamp: { face: w, eye: 1, tilt: .12 * clamp(w), turn: -.35 } }); return cam([.2, 1.8, 6.1 - (t - L.lampno.start) * .2], [.2, 1.5, 0], 34);
  });
  shot(L.record.start - .1, F, (t) => {
    const s = t - L.record.start, b = .07 * Math.sin(t * 2.2), f = ramp(t, W('record', 'for') - .1, W('record', 'for') + .2);
    F.k.pose({ chest: [b, 1.5, 0], head: [b * 1.8, 2.0, .05], roll: -b * 2, eye: .45 + .5 * f, brow: .4, smile: 1, bags: 1, mouth: f > .5 ? .6 : 0, hl: [-.42, .95 + .9 * f, .15], hr: [.3, 1.2, .35] }, t); F.rib.position.set(-.5 + b, 1.38, .16);
    F.conf.forEach((m, i) => { const u = (t - W('record', 'for')) * .55 - hash(i) * .25; m.visible = u > 0; m.position.set((hash(i + 3) - .5) * 2.8 + .1 * Math.sin(t * 4 + i), 4 - u * 5, .2 + hash(i + 9) * .9); m.rotation.set(t * 5 + i, t * 4 + i, 0); });
    const z = f * .28; return cam(mix3([.1, 2.0, 6.7 - s * .15], [-.3, 1.95, 4.4], z), mix3([.02, 1.95, 0], [-.42, 1.8, 0], z), 34);
  });
  shot(L.bed.start - .08, R, (t) => { room(t, { eye: .7, brow: .3, smile: .2, turn: 0 }); return cam([-.38, 1.88, 3.9 - (t - L.bed.start) * .2], [-.45, 1.7, 0]); });
  shot(W('bed', 'watching') - .3, T, (t) => { const s = t - W('bed', 'watching'); T.scr.material.color.setScalar(.92 + .1 * hash(Math.floor(t * 12))); return cam([.1, 1.35, 5.0 - s * .7], [-.03, 1.15, 0], 28); });
  shot(W('bed', 'go') - .1, R, (t) => { room(t, { eye: 1.2, brow: 1, browUp: .6, smile: -.8, lookY: .7, nod: -.15 }); return cam([-.35, 2.0, 3.5], [-.42, 1.76, 0]); });
  shot(L.night.start - .1, R, (t) => {
    if (t < sleepAt) { const k = ramp(t, L.night.start + .35, sleepAt); room(t, { eye: lerp(.5, .15, k), brow: .5, smile: -.3, nod: .3 * k, roll: .2 * k }); return cam([-.3, 1.85, 4.4], [-.4, 1.65, 0]); }
    room(t, { eye: .1, smile: .8, brow: .3 }, { sleep: 1, tv: 0, amb: .75, lamp: { turn: -.2 } }); const s = t - sleepAt; return cam([-.35, 2.0, 8.3 - s * .35], [-.42, 1.5, 0], 36);
  });
  shot(L.twist.start - .35, R, (t) => { // the lamp was real all along
    const f = pop((t - L.twist.start + .22) / .25), on = t < off ? 1 : 0;
    room(t, { eye: .1, smile: .8, brow: .3 }, { sleep: 1, tv: 0, amb: on ? .75 : .1, z: on, lamp: { face: f, talk: talk('lamp', t), eye: t > L.twist.end ? .25 : .8, on, turn: 1.0, tilt: .06 * Math.sin(t * 3) } });
    return cam([3.6 - (t - L.twist.start) * .08, 1.95, 1.6], [.5, 1.2, 0], 32);
  });
  return { shots, cues: { cars, rewind, blink, wake, sleepAt, off } };
}
