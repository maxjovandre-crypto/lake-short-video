import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Stickman, mesh, glossy, hash } from '/lib/stickman.js';
await document.fonts.load('80px "Luckiest Guy"');
const SPH = new THREE.SphereGeometry(1, 40, 28);
window.art = (kind) => {
  const [W, H] = kind === 'banner' ? [2560, 1440] : [800, 800];
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.shadowMap.enabled = true;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .9;
  const s = new THREE.Scene(); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .5;
  const d = new THREE.DirectionalLight(0xfff0dc, 2.6); d.position.set(3, 5, 7); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); s.add(d, new THREE.HemisphereLight(0xffffff, 0xaa6666, .6));
  const c = new THREE.PerspectiveCamera(30, W / H, .1, 50), k = new Stickman({ tie: 0xe23b3b }); s.add(k.g);
  const green = glossy(0x8fd63a, { roughness: .7, emissive: 0x8fd63a, emissiveIntensity: .18 });
  const out = document.createElement('canvas'); out.width = W; out.height = H; const x = out.getContext('2d');
  const bg = x.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * .6); bg.addColorStop(0, '#ff5a68'); bg.addColorStop(1, '#b81f3a'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
  x.save(); x.translate(W / 2, H / 2); x.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 18; i++) { x.rotate(Math.PI / 9); x.beginPath(); x.moveTo(0, 0); x.lineTo(W, -W * .09); x.lineTo(W, W * .09); x.fill(); } x.restore();
  if (kind === 'avatar') {
    k.pose({ eye: 1.35, eyeW: 1.25, brow: 1, browUp: 1, mouth: .85, sweat: 1.2, turn: .12, roll: -.06, hl: [-.5, 1.1, .1], hr: [.5, 1.1, .1] }, .25);
    c.position.set(0, 2.0, 2.0); c.lookAt(0, 1.9, 0);
  } else {
    // all content stays inside YouTube's 1546 x 423 safe strip
    c.position.set(0, 0, 14); c.lookAt(0, 0, 0);
    k.g.position.set(1.62, -.42, 0); k.g.rotation.z = -1.25; k.g.scale.setScalar(.86);
    k.g.rotation.y = 0;
    k.pose({ eye: 1.5, eyeW: 1.3, brow: 1, browUp: 1.2, mouth: 1, mouthW: 1.3, sweat: 1, hl: [-.6, 1.8, .1], hr: [.6, 1.8, .1], fl: [-.25, .05, 0], fr: [.25, .08, 0], roll: .5 }, .2);
    for (let i = 0; i < 9; i++) mesh(SPH, green, s, [1.5 - i * .17, -.42 + .16 * Math.sin(i * 1.9), -.6 + .25 * Math.sin(i * 2.1)], .17 + i * .012 + .12 * hash(i));
  }
  r.render(s, c); x.drawImage(r.domElement, 0, 0);
  if (kind === 'banner') {
    const T = (t, px, py, size, fill) => { x.font = `${size}px "Luckiest Guy"`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = size * .2; x.strokeStyle = '#1a0d14'; x.strokeText(t, px, py); x.fillStyle = fill; x.fillText(t, px, py); };
    T('KEVIN', 540, 625, 170, '#ffffff'); T('FINDS OUT', 540, 775, 150, '#ffe14d'); T('REAL SCIENCE. BAD LANGUAGE. POOR KEVIN.', 545, 885, 44, '#ffffff');
  }
  return out.toDataURL('image/png');
};
window.ready = true;
