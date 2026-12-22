import * as THREE from 'three';
import { mesh, glossy } from '/lib/stickman.js';

export const SPH = new THREE.SphereGeometry(1, 40, 28);
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const CYL = new THREE.CylinderGeometry(1, 1, 1, 40);
export const GREEN = 0x8fd63a;

export function label(text, color = '#1c3305', w = 512) {
  const c = document.createElement('canvas'); c.width = w; c.height = 256;
  const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color;
  x.font = '150px "Luckiest Guy"'; x.fillText(text, w / 2, 138);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w / 256, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
}
/** A cloud of cartoon fart puffs, positioned by a function of (i, t). */
export function puffs(n, parent, color = GREEN) {
  const mat = glossy(color, { roughness: .7, emissive: color, emissiveIntensity: .18 });
  const a = Array.from({ length: n }, () => { const m = mesh(SPH, mat, parent); m.receiveShadow = false; return m; });
  return (f) => a.forEach((m, i) => { const p = f(i); m.visible = !!p && p[3] > .002; if (m.visible) { m.position.set(p[0], p[1], p[2]); m.scale.setScalar(p[3]); } });
}
export function lights(scene, { key = 0xfff0dc, k = 2.6, amb = .55, sky = 0xffffff, ground = 0x886655, pos = [3, 7, 6], size = 5, target = [0, 1, 0] } = {}) {
  const d = new THREE.DirectionalLight(key, k); d.position.set(...pos); d.target.position.set(...target); d.castShadow = true;
  d.shadow.mapSize.set(1536, 1536); d.shadow.radius = 5; d.shadow.bias = -.0004; d.shadow.normalBias = .02;
  Object.assign(d.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: .5, far: 30 });
  scene.add(d, d.target, new THREE.HemisphereLight(sky, ground, amb));
}
