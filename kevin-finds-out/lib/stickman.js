import * as THREE from 'three';

const V = (a) => (a.isVector3 ? a.clone() : new THREE.Vector3(...a));
const UP = new THREE.Vector3(0, 1, 0);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const ramp = (t, a, b) => ease((t - a) / (b - a));
export const pop = (k) => { k = clamp(k); return k === 0 ? 0 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); };
export const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export const glossy = (color, o = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0, envMapIntensity: 0.55, ...o });

export function mesh(geo, mat, parent, pos, scale, rot) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  if (pos) m.position.set(...pos);
  if (scale) m.scale.set(...(Array.isArray(scale) ? scale : [scale, scale, scale]));
  if (rot) m.rotation.set(...rot);
  if (parent) parent.add(m);
  return m;
}

const SPH = new THREE.SphereGeometry(1, 40, 28);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 18, 1);
const SMILE = new THREE.TorusGeometry(1, 0.17, 10, 28, Math.PI);

/** A fully posable 3D stickman. Everything is set from pose(), so any frame can be rendered on its own. */
export class Stickman {
  constructor({ color = 0xf4f4f2, tie, bow, lashes } = {}) {
    this.g = new THREE.Group();
    this.base = new THREE.Color(color);
    this.skin = glossy(color);
    this.black = glossy(0x121216, { roughness: 0.2 });
    this.white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.limbs = {};
    for (const [n, r] of [['armL', .066], ['armR', .066], ['legL', .078], ['legR', .078]]) {
      this.limbs[n] = {
        r, a: mesh(CYL, this.skin, this.g), b: mesh(CYL, this.skin, this.g),
        j: mesh(SPH, this.skin, this.g, null, r), e: mesh(SPH, this.skin, this.g, null, r * 1.5), s: mesh(SPH, this.skin, this.g, null, r),
      };
    }
    this.torso = mesh(CYL, this.skin, this.g);
    this.neck = mesh(CYL, this.skin, this.g);
    this.hipS = mesh(SPH, this.skin, this.g, null, .11);
    this.chestS = mesh(SPH, this.skin, this.g, null, .11);
    this.belly = mesh(SPH, this.skin, this.g);

    const h = (this.head = new THREE.Group());
    this.g.add(h);
    mesh(SPH, this.skin, h, null, .36);
    this.eyes = [-1, 1].map((s) => {
      const e = new THREE.Group();
      e.position.set(s * .125, .05, .318);
      mesh(SPH, this.black, e, null, [.056, .092, .035]);
      const w = mesh(SPH, this.white, e, [.016, .036, .03], .017); w.castShadow = false;
      if (lashes) for (let i = 0; i < 3; i++) mesh(CYL, this.black, e, [s * (.045 + i * .012), .07 - i * .028, .01], [.008, .07, .008], [0, 0, -s * (.6 + i * .35)]);
      h.add(e);
      return e;
    });
    this.brows = [-1, 1].map((s) => mesh(CYL, this.black, h, [s * .13, .2, .3], [.017, .13, .017]));
    this.mouth = mesh(SPH, this.black, h, [0, -.135, .315], .05);
    this.tongue = mesh(SPH, glossy(0xe8505b), h, [0, -.16, .33], .03);
    this.smile = mesh(SMILE, this.black, h, [0, -.12, .325], .08);
    this.bags = [-1, 1].map((s) => mesh(SMILE, glossy(0x8d6fa8), h, [s * .125, -.035, .338], [.062, .035, .05], [.1, 0, Math.PI]));
    this.sweat = [0, 1, 2].map(() => mesh(SPH, glossy(0x58c4ff, { roughness: .1 }), h));
    if (tie) {
      this.tie = new THREE.Group(); this.g.add(this.tie);
      const m = glossy(tie);
      mesh(new THREE.ConeGeometry(.06, .09, 4), m, this.tie, [0, 0, 0], null, [Math.PI, Math.PI / 4, 0]);
      mesh(new THREE.ConeGeometry(.085, .36, 4), m, this.tie, [0, -.2, 0], [1, 1, .5], [0, Math.PI / 4, 0]);
    }
    if (bow) {
      const m = glossy(bow);
      for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(.11, .19, 20), m, h, [s * .1, .37, .06], null, [0, 0, s * Math.PI / 2]);
      mesh(SPH, m, h, [0, .37, .06], .055);
    }
  }

  bone(m, a, b, r) {
    const d = b.clone().sub(a), l = d.length() || 1e-4;
    m.position.copy(a).addScaledVector(d, .5);
    m.scale.set(r, l, r);
    m.quaternion.setFromUnitVectors(UP, d.divideScalar(l));
  }

  limb(n, a, b, L, pole, w = 1) {
    const o = this.limbs[n];
    const d = b.clone().sub(a);
    if (d.length() > 2 * L) b = a.clone().add(d.setLength(2 * L));
    const mid = a.clone().add(b).multiplyScalar(.5);
    const dir = b.clone().sub(a).normalize();
    const p = V(pole); p.addScaledVector(dir, -p.dot(dir)).normalize();
    const half = a.distanceTo(b) / 2;
    const j = mid.addScaledVector(p, Math.sqrt(Math.max(0, L * L - half * half)));
    const R = o.r * w; // w > 1: somebody has been training
    this.bone(o.a, a, j, R); this.bone(o.b, j, b, lerp(o.r, R, .72));
    o.j.scale.setScalar(R); o.s.scale.setScalar(R); o.e.scale.setScalar(lerp(o.r, R, .72) * (w > 1 ? 1.25 : 1.5));
    o.j.position.copy(j); o.e.position.copy(b); o.s.position.copy(a);
  }

  pose(p, t = 0) {
    const hip = V(p.hip ?? [0, .95, 0]), chest = V(p.chest ?? [0, 1.5, 0]), head = V(p.head ?? [0, 2.0, 0]);
    this.bone(this.torso, hip, chest, .11);
    this.bone(this.neck, chest, head, .075);
    this.hipS.position.copy(hip); this.chestS.position.copy(chest);
    const b = p.belly ?? 0;
    this.belly.visible = b > .01;
    this.belly.position.copy(hip).lerp(chest, .42).add(new THREE.Vector3(0, 0, b * .34));
    this.belly.scale.set(.1 + b * .4, .16 + b * .36, .1 + b * .4);
    this.limb('armL', chest.clone().add(V([-.09, -.02, 0])), V(p.hl ?? [-.4, .95, .1]), .37, p.poleArm ?? [-1, -.6, -.4]);
    this.limb('armR', chest.clone().add(V([.09, -.02, 0])), V(p.hr ?? [.4, .95, .1]), .37, p.poleArm ? [-p.poleArm[0], p.poleArm[1], p.poleArm[2]] : [1, -.6, -.4]);
    const lw = p.legW ?? 1, hx = .07 + .055 * (lw - 1), pl = p.poleLeg;
    this.limb('legL', hip.clone().add(V([-hx, 0, 0])), V(p.fl ?? [-.2, .1, 0]), .47, pl ?? [-.15, .3, 1], lw);
    this.limb('legR', hip.clone().add(V([hx, 0, 0])), V(p.fr ?? [.2, .1, 0]), .47, pl ? [-pl[0], pl[1], pl[2]] : [.15, .3, 1], lw);

    const h = this.head;
    h.position.copy(head);
    h.rotation.set(p.nod ?? 0, p.turn ?? 0, p.roll ?? 0);
    const blink = p.eye === undefined && (t * .37 + (p.seed ?? 0)) % 1 < .04 ? .1 : 1;
    const ey = (p.eye ?? 1) * blink;
    for (const e of this.eyes) {
      e.scale.set(p.eyeW ?? 1, Math.max(.09, ey), 1);
      e.position.y = .05; e.position.x = Math.sign(e.position.x) * .125 + (p.lookX ?? 0) * .05;
      e.position.y += (p.lookY ?? 0) * .05;
    }
    this.bags.forEach((m) => (m.visible = !!p.bags));
    const br = p.brow ?? 0; // + worried, - angry
    this.brows.forEach((m, i) => {
      const s = i ? 1 : -1;
      m.rotation.set(0, 0, Math.PI / 2 - s * br * .55);
      m.position.set(s * .13, .195 + (p.browUp ?? 0) * .06, .3 - (p.browUp ?? 0) * .02);
    });
    const talk = p.mouth ?? 0;
    this.mouth.visible = this.tongue.visible = talk > .05;
    this.mouth.scale.set((p.mouthW ?? 1) * (.055 + .03 * talk), .015 + .095 * talk, .035);
    this.tongue.scale.set(.032, .03 * talk, .02);
    this.tongue.position.y = -.145 - .06 * talk;
    this.smile.visible = !this.mouth.visible;
    const sm = p.smile ?? .5;
    this.smile.scale.set(.085, .085 * (Math.abs(sm) + .06), .085);
    this.smile.rotation.set(.4, 0, sm > 0 ? Math.PI : 0);
    this.smile.position.z = .342;
    this.smile.position.y = sm > 0 ? -.11 : -.17;
    const sw = p.sweat ?? 0;
    this.sweat.forEach((m, i) => {
      const k = (t * 1.1 + i / 3) % 1;
      m.visible = sw > 0;
      const s = [-.3, .31, -.2][i];
      m.position.set(s * (1 + k * .12), .2 - k * .34, .24);
      m.scale.set(.025 * sw * (1 - k * .5), .042 * sw * (1 - k * .5), .025 * sw);
    });
    if (this.tie) this.tie.position.set(chest.x, chest.y - .02, chest.z + .115 + b * .3);
    this.skin.color.copy(this.base);
    if (p.tint) this.skin.color.lerp(new THREE.Color(p.tint), p.tintK ?? 1);
  }
}

/** Sitting on a chair, hands on knees. */
export const SIT = {
  hip: [0, .78, 0], chest: [0, 1.36, 0], head: [0, 1.86, .03],
  hl: [-.26, .95, .42], hr: [.26, .95, .42], fl: [-.17, .1, .5], fr: [.17, .1, .5],
};
