// Zombie mini-series, Ep2 "Freezer": shots z201..z212b (voice: assets/vo_z2.wav, lips_z2.json).
import {
  THREE, at, box, sph, cyl, mat, glow, chrome, noShadow, lights, camera, look, lerp, easeIO, sr, clamp, rng, noise,
  makeTobi, makeMom, makeTeacher, makeMailman, makeKid, makePerson, sit, idle,
} from './lib.js';
import { base } from './shots.js';
import { faceFill, runCycle } from './shots3.js';
import { emote, talk, apply, lipFrame } from './face.js';
import {
  makeZoey, makeDad, makeBarber, makeDriver, person, zombie, zface, glowEyes, handPos, screen, phoneMesh, nightStreet, lampSet, market, flicker,
} from './shots6.js';

const TAU = Math.PI * 2;
const LIPS = await (await fetch('./lips_z2.json')).json();
export const Z2_T0 = { z201: 0, z202: 3.05, z203: 4.02, z204: 4.68, z205: 6.05, z206: 8.5, z207: 10.6, z208: 12.75, z209: 15.45, z210: 18.4, z211: 19.85, z212a: 22.9, z212b: 25.55 };
const lip = (s, t, k) => lipFrame(LIPS, Z2_T0[s] + t, k);
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const backOut = t => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const pulse = (t, a, d) => { const u = (t - a) / d; return u < 0 || u > 1 ? 0 : Math.sin(u * Math.PI); };
const shk = (t, a, s = 0) => [noise(t * 14, s) * a, noise(t * 14, s + 7) * a, 0];
const add = (a, b) => a.map((v, i) => v + b[i]);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DET = { angry: 0.55, calm: 0.45 }; // "determined"
const BLOOM = { strength: 0.38, threshold: 1.8 };

// ---------------- props ----------------
export function makeCart() {
  const g = new THREE.Group(), cm = chrome(0.9, 0.25);
  const wire = new THREE.MeshStandardMaterial({ color: 0xdfe4ee, metalness: 0.85, roughness: 0.3, wireframe: true });
  const bk = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.62, 1.35, 6, 4, 8), wire); bk.position.y = 1.05; g.add(bk);
  for (const s of [-1, 1]) {
    g.add(at(box(0.05, 0.05, 1.4, cm, { r: 0.02 }), s * 0.5, 1.37, 0));
    g.add(at(box(0.05, 0.05, 1.2, cm, { r: 0.02 }), s * 0.42, 0.3, 0));
    for (const z of [-0.55, 0.55]) { g.add(at(cyl(0.025, 0.025, 0.75, cm, 8), s * 0.46, 0.62, z)); g.add(noShadow(at(cyl(0.09, 0.09, 0.07, 0x1a1a1a, 14), s * 0.42, 0.09, z, 0, 0, Math.PI / 2))); }
  }
  g.add(at(box(1.1, 0.09, 0.09, 0xe8333a, { r: 0.04 }), 0, 1.45, 0.78)); // handle
  for (const [x, z, c, h] of [[-0.2, -0.3, 0xff8a2a, 0.4], [0.18, 0.1, 0x4a7cff, 0.3], [0.1, -0.35, 0xffd21f, 0.5], [-0.15, 0.35, 0x3fbf5a, 0.25]]) g.add(at(box(0.28, h, 0.24, c, { r: 0.04 }), x, 0.8 + h / 2, z, 0, x * 2, 0));
  return g;
}
export function makeFreezer() {
  const g = new THREE.Group(), W = 1.9, H = 0.95, D = 0.95, th = 0.07, wc = 0xf4f6fa;
  g.add(at(box(W, th, D, wc, { r: 0.02 }), 0, th / 2, 0));
  g.add(at(box(W, H, th, wc, { r: 0.03 }), 0, H / 2, D / 2 - th / 2));
  g.add(at(box(W, H, th, wc, { r: 0.03 }), 0, H / 2, -D / 2 + th / 2));
  for (const s of [-1, 1]) g.add(at(box(th, H, D, wc, { r: 0.03 }), s * (W / 2 - th / 2), H / 2, 0));
  g.add(at(box(W + 0.02, 0.14, 0.02, 0x2a7bff, { r: 0.01 }), 0, H * 0.72, D / 2 + 0.005)); // blue band
  const inner = at(box(W - 2 * th, 0.06, D - 2 * th, mat(0xbfe6ff, { emissive: 0x5fb0ff, emissiveIntensity: 0.25 })), 0, H * 0.5, 0); g.add(inner);
  for (let i = 0; i < 7; i++) g.add(at(box(0.24, 0.16, 0.2, [0x8fd0ff, 0xffffff, 0xff9fd0, 0xbfffd0][i % 4], { r: 0.03 }), -0.7 + i * 0.23, H * 0.5 + 0.1, (i % 2 - 0.5) * 0.3, 0, i, 0));
  const lid = new THREE.Group(); lid.position.set(0, H, -D / 2); g.add(lid);
  lid.add(at(box(W + 0.04, 0.07, D + 0.02, wc, { r: 0.03 }), 0, 0.035, D / 2));
  const gl = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.55 });
  lid.add(at(box(W - 0.3, 0.02, D - 0.3, gl, { r: 0.005 }), 0, 0.075, D / 2));
  lid.add(at(box(0.5, 0.06, 0.06, 0x2a2a2a, { r: 0.02 }), 0, 0.03, D + 0.03));
  const seam = noShadow(at(box(W, 0.025, 0.02, glow(0xbff0ff, 0)), 0, H + 0.005, D / 2 + 0.012)); g.add(seam);
  const L = new THREE.PointLight(0xa8f0ff, 0, 3.5, 1.5); L.position.set(0, H + 0.3, 0.7); g.add(L);
  return { g, lid, seam, L, H, D };
}
export function watermelon(r = 0.3) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#3f9b3a'; x.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 14; i++) { x.fillStyle = '#1f5a22'; x.beginPath(); const u = i * 256 / 14; x.moveTo(u, 0); for (let y = 0; y <= 128; y += 8) x.lineTo(u + Math.sin(y * 0.2 + i) * 4, y); for (let y = 128; y >= 0; y -= 8) x.lineTo(u + 9 + Math.sin(y * 0.2 + i + 1) * 4, y); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), mat(0xffffff, { map: t, roughness: 0.35 })); m.castShadow = true; m.scale.set(1, 0.92, 1);
  return m;
}
export function puff(scene, n = 14, col = 0xe8f6ff) {
  const P = []; const r = rng(5);
  for (let i = 0; i < n; i++) { const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false }); const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), m); scene.add(s); P.push({ s, m, d: V(r() - 0.5, r() * 0.6 + 0.2, r() - 0.5).normalize(), k: 0.6 + r() * 0.8 }); }
  return (o, t, a, dur = 0.8) => P.forEach(({ s, m, d, k }) => { const u = (t - a) / dur; if (u < 0 || u > 1) { m.opacity = 0; return; } s.position.copy(o).addScaledVector(d, easeOut(u) * 0.9 * k); s.scale.setScalar(0.6 + u * 2.2 * k); m.opacity = 0.7 * (1 - u); });
}
export function badge() { // red "1" notification bubble
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#ff2a3a'; x.beginPath(); x.arc(64, 64, 58, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 84px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('1', 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, fog: false }));
}
// Tobi lying on his belly (superman slide), heading along local +z
export function bellyPose(T, t) {
  T.rig.rotation.x = Math.PI / 2; T.rig.position.y = 0.33;
  T.head.rotation.x = -1.05; T.head.rotation.z = 0;
  T.armL.rotation.set(-Math.PI + 0.15, 0, 0.25); T.armR.rotation.set(-Math.PI + 0.15, 0, -0.25);
  T.legL.rotation.x = 0.12 + Math.sin(t * 9) * 0.05; T.legR.rotation.x = 0.2 - Math.sin(t * 9) * 0.05;
}
export function speedLines(scene, n = 24, col = 0xffffff) {
  const L = []; const r = rng(31);
  for (let i = 0; i < n; i++) { const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.0, depthWrite: false }); const b = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 1.2), m); scene.add(b); L.push({ b, m, x: (r() - 0.5) * 3, y: 0.15 + r() * 2.4, o: r() * 6 }); }
  return (t, zc, k = 1, sp = 14) => L.forEach(({ b, m, x, y, o }) => { b.position.set(x, y, zc + 3 - ((t * sp + o * 3) % 8)); m.opacity = 0.35 * k; });
}

// supermarket storefront (glass wall + sliding doors), zombies outside
export function storefront() {
  const scene = base('#02040a', '#0a1220', 0x04070e, 7, 26);
  lights(scene, { key: 0x8fa8ff, keyI: 0.7, keyPos: [2, 8, 4], target: [0, 1, -3], sky: 0x2a3460, ground: 0x121420, hemiI: 0.55, rim: 0x7dff6a, rimI: 2.0, rimPos: [0, 4, -9], shadow: 5 });
  scene.add(at(box(14, 0.1, 10, mat(0xb8bcc8, { roughness: 0.25 })), 0, -0.05, 2));
  scene.add(at(box(30, 0.1, 30, 0x1a1d26), 0, -0.06, -18));
  for (let x = -12; x < 12; x += 3) scene.add(noShadow(at(box(0.12, 0.02, 4, 0xd8d8c8, { r: 0.01 }), x, 0.0, -9)));
  const fm = mat(0x9aa0ad, { metalness: 0.6, roughness: 0.35 });
  scene.add(at(box(14, 0.6, 0.3, 0x3a3e4a), 0, 3.3, -3));
  for (const x of [-6, -3.2, -1.35, 1.35, 3.2, 6]) scene.add(at(box(0.16, 3.1, 0.22, fm), x, 1.55, -3));
  scene.add(at(box(14, 0.14, 0.24, fm), 0, 0.07, -3));
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fd0ff, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false });
  for (const [x, w] of [[-4.6, 2.7], [-2.27, 1.7], [2.27, 1.7], [4.6, 2.7]]) scene.add(noShadow(at(new THREE.Mesh(new THREE.BoxGeometry(w, 3.0, 0.03), glass), x, 1.55, -3)));
  const doors = [-1, 1].map(s => { const d = new THREE.Group(); d.position.set(s * 0.67, 0.07, -3); const p = noShadow(at(new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.9, 0.04), glass.clone()), 0, 1.45, 0)); d.add(p); d.add(at(box(1.3, 0.1, 0.08, fm), 0, 2.9, 0)); d.add(at(box(0.08, 2.9, 0.08, fm), -s * 0.62, 1.45, 0)); d.add(at(box(0.5, 0.06, 0.06, 0xd0d4dc), 0, 1.2, 0.05)); scene.add(d); return d; });
  // OPEN sign
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 96); x.strokeStyle = '#ff3a5a'; x.lineWidth = 6; x.strokeRect(8, 8, 240, 80); x.fillStyle = '#ff6a7a'; x.font = 'bold 60px Arial'; x.textAlign = 'center'; x.fillText('OPEN', 128, 70);
  const st = new THREE.CanvasTexture(c); st.colorSpace = THREE.SRGBColorSpace;
  scene.add(at(new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.38), new THREE.MeshBasicMaterial({ map: st, color: 0xffffff })), 4.1, 2.3, -2.95));
  // inside: checkout + shelves edges
  scene.add(at(box(0.9, 1.0, 2.6, 0x3a3e4a, { r: 0.04 }), -4.2, 0.5, 0.5)); scene.add(at(box(0.95, 0.06, 2.65, 0xcfd3dc), -4.2, 1.02, 0.5));
  scene.add(at(box(0.9, 2.6, 4, 0x3a3e4a, { r: 0.03 }), 4.6, 1.3, 2.2));
  for (const z of [1.5, -1.5]) { const m = glow(0xe8f4ff, 1.4); scene.add(noShadow(at(box(0.18, 0.06, 2.2, m), 0, 3.6, z + 1))); }
  // outside: parking-lot lamp, green haze
  scene.add(at(cyl(0.08, 0.1, 4.2, 0x2a2e3a, 10), -4.5, 2.1, -11));
  scene.add(noShadow(at(sph(0.25, glow(0xc8ffb8, 2.5), 12), -4.2, 4.2, -11)));
  const og = new THREE.PointLight(0x7dff6a, 10, 14, 1.3); og.position.set(0, 3.5, -6.5); scene.add(og);
  // far crowd: silhouettes + glowing eyes ("dozens")
  const r = rng(77), crowd = [], em = new THREE.MeshStandardMaterial({ color: 0x5dff3a, emissive: 0x5dff3a, emissiveIntensity: 3.4 });
  for (let i = 0; i < 34; i++) {
    const g = new THREE.Group(), cz = -5.2 - r() * 8, cx = (r() - 0.5) * (8 + (-cz) * 0.6), h = 0.85 + r() * 0.4;
    const bc = [0x223024, 0x2a2238, 0x1e2a36][i % 3];
    g.add(at(box(0.8, 1.1 * h, 0.45, bc, { r: 0.1 }), 0, 0.55 * h + 0.5, 0)); g.add(at(box(0.8, 0.75, 0.7, 0x3d5a35, { r: 0.12 }), 0, 1.1 * h + 0.9, 0));
    const eyes = [-1, 1].map(s => { const e = noShadow(at(sph(0.075, em, 10), s * 0.18, 1.1 * h + 0.95, 0.36)); g.add(e); return e; });
    at(g, cx, 0, cz, 0, (r() - 0.5) * 0.4, 0.06 * (r() - 0.5)); scene.add(g); crowd.push({ g, eyes, on: 0.15 + r() * 1.5, ph: r() * 6 });
  }
  return { scene, doors, crowd, og };
}

// town hall tower with the giant spiral screen
export function townHall(scene, z = -38) {
  const sc = screen(512, 288);
  const st = 0x6a6478, roof = 0x3a2a4a;
  scene.add(at(box(14, 8, 6, st, { r: 0.1 }), 0, 4, z));
  scene.add(at(box(14.6, 0.5, 6.6, 0x4a4458), 0, 8.2, z));
  scene.add(at(box(4.2, 19.4, 4.2, st, { r: 0.08 }), 0, 9.7, z - 0.5));
  const cone = new THREE.Mesh(new THREE.ConeGeometry(3.4, 4.5, 4), mat(roof)); at(cone, 0, 21.6, z - 0.5, 0, Math.PI / 4, 0); scene.add(cone);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) scene.add(noShadow(at(box(0.9, 1.4, 0.1, glow(0xffd890, 0.25)), s * (2 + i * 1.1), 3.8, z + 3.02)));
  scene.add(at(box(8.2, 4.8, 0.4, 0x1a1a22, { r: 0.08 }), 0, 13.2, z + 1.8));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4.3), sc.m); sc.m.fog = false; at(scr, 0, 13.2, z + 2.02); scene.add(scr);
  const ck = clockTex(); const face = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), ck.m); ck.m.fog = false; at(face, 0, 17.4, z + 1.62); scene.add(face);
  scene.add(at(new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 0.2, 128), mat(0xc8a050, { metalness: 0.6, roughness: 0.3 })), 0, 17.4, z + 1.5, Math.PI / 2, 0, 0));
  scene.add(at(new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.09, 16, 160), mat(0xd8b060, { metalness: 0.7, roughness: 0.25 })), 0, 17.4, z + 1.64)); // smooth gold rim
  const L = new THREE.PointLight(0x9a5cff, 60, 40, 1.2); L.position.set(0, 12, z + 7); scene.add(L);
  const L2 = new THREE.PointLight(0x7dff6a, 30, 30, 1.2); L2.position.set(0, 10, z + 9); scene.add(L2);
  const beams = [0, 1, 2].map(i => { const m = new THREE.MeshBasicMaterial({ color: i === 1 ? 0x7dff6a : 0xb45cff, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); const b = new THREE.Mesh(new THREE.ConeGeometry(4, 34, 24, 1, true), m); const g = new THREE.Group(); g.position.set(0, 13.2, z + 2.2); b.position.y = -17; g.add(b); scene.add(g); return g; });
  return { sc, ck, L, L2, beams, update(t) { ck.draw(49); sc.draw('spiral', t, { gain: 1.25 }); L.intensity = 50 + 14 * Math.sin(t * 6); L2.intensity = 24 + 10 * Math.sin(t * 6 + 2); beams.forEach((g, i) => { g.rotation.set(-1.15 + Math.sin(t * 0.9 + i * 2) * 0.12, 0, (i - 1) * 0.55 + Math.sin(t * 0.7 + i) * 0.15); }); } };
}
export function clockTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  const draw = (min, o = {}) => { // min: minutes after 23:00
    g.clearRect(0, 0, 512, 512);
    g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(256, 256, 250, 0, TAU); g.fill();
    g.strokeStyle = '#2a2230'; g.lineWidth = 14; g.stroke();
    g.fillStyle = '#2a2230'; g.font = 'bold 54px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
    ['XII', 'III', 'VI', 'IX'].forEach((s, i) => { const a = i * Math.PI / 2; g.fillText(s, 256 + Math.sin(a) * 190, 256 - Math.cos(a) * 190); });
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, r0 = i % 5 ? 228 : 214; g.lineWidth = i % 5 ? 4 : 9; g.beginPath(); g.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0); g.lineTo(256 + Math.sin(a) * 242, 256 - Math.cos(a) * 242); g.stroke(); }
    const hand = (a, len, w, col) => { g.save(); g.translate(256, 256); g.rotate(a); g.fillStyle = col; g.fillRect(-w / 2, -len, w, len + 24); g.restore(); };
    hand((11 + min / 60) / 12 * TAU, 130, 22, '#2a2230');
    hand(min / 60 * TAU + (o.wob ?? 0), 200, 13, '#c0102a');
    g.fillStyle = '#c0102a'; g.beginPath(); g.arc(256, 256, 18, 0, TAU); g.fill();
    // digital strip
    g.fillStyle = 'rgba(10,6,14,0.92)'; g.fillRect(146, 318, 220, 74); g.strokeStyle = '#ff2a3a'; g.lineWidth = 4; g.strokeRect(146, 318, 220, 74);
    g.fillStyle = '#ff3a3a'; g.font = 'bold 60px Courier New'; g.fillText(`23:${String(Math.floor(min)).padStart(2, '0')}`, 256, 358);
    tex.needsUpdate = true;
  };
  return { m, draw };
}

// ================= shots =================
// z201: slow-mo — Tobi leaps over a shopping cart toward camera
function z201() {
  const { scene, tubes } = market();
  const C = makeCart(); at(C, 0, 0, 0, 0, Math.PI, 0); scene.add(C);
  const T = person(makeTobi); scene.add(T.root);
  const ff = faceFill(scene, 0xbfd0ff, 3.2);
  const SL = speedLines(scene, 26);
  const cam = camera(42);
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    // time warp: normal run until 0.75, then slow-mo
    const w = t < 0.75 ? t : 0.75 + (t - 0.75) * 0.32;
    const z = w < 0.75 ? lerp(-3.2, -1.0, w / 0.75) : lerp(-1.0, 1.35, clamp((w - 0.75) / 0.62));
    const air = clamp((w - 0.75) / 0.62); const y = Math.sin(air * Math.PI) * 1.75;
    T.root.position.set(0, y, z); T.root.rotation.set(0, 0, 0);
    if (w < 0.75) { runCycle(T, w, 12); T.armR.rotation.x = Math.sin(w * 12) * 0.85; }
    else if (air < 1) {
      T.rig.rotation.x = 0.35; T.rig.position.y = 0;
      T.legL.rotation.x = -1.5; T.legR.rotation.x = -1.1;
      T.armL.rotation.set(-2.4, 0, 0.35); T.armR.rotation.set(-1.6, 0, -0.5);
    } else { T.rig.rotation.x = 0.25; T.legL.rotation.x = -0.4; T.legR.rotation.x = 0.3; }
    T.head.rotation.set(-0.15, 0, 0);
    emote(T.F, DET, { lookY: 0.05, shades: 0 }); apply(T.F, t, { blink: false });
    const hp = new THREE.Vector3(); T.head.getWorldPosition(hp); ff.position.set(hp.x + 0.4, hp.y + 0.6, hp.z + 1.6);
    SL(t, 0, sr(t, 0.7, 1.0) * 0.8, 4);
    const k = easeIO(t / 3.05);
    look(cam, add([lerp(1.0, 0.6, k), lerp(0.8, 1.0, k), lerp(6.8, 6.2, k)], shk(t, 0.01)), [0, lerp(1.4, 2.3, sr(t, 0.6, 2.2)), lerp(-1.2, 0.0, k)]);
  }, bloom: BLOOM };
}

// z202: "I jumped." — belly slide down the aisle toward a low camera
function z202() {
  const { scene, tubes } = market();
  const T = person(makeTobi); scene.add(T.root);
  const ff = faceFill(scene, 0xbfd0ff, 3);
  const SL = speedLines(scene, 30);
  const cam = camera(48);
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    const z = lerp(-6.8, -1.3, easeOut(t / 0.95));
    T.root.position.set(0.1, 0, z); bellyPose(T, t);
    emote(T.F, DET, { open: 0.6, grit: 1, shades: 0 }); apply(T.F, t, { blink: false, nod: false });
    ff.position.set(0.3, 1.2, z + 3.2);
    SL(t, z, 1, 16);
    look(cam, add([0.45, 0.55, 3.6], shk(t, 0.02)), [0.1, 0.5, z + 1.2]);
  }, bloom: BLOOM };
}

// z203: "Grabbed it." — he slides past Zoey and snatches the phone
function z203() {
  const { scene, tubes } = market();
  const Z = person(makeZoey); sit(Z, 0); at(Z.root, 0.25, Z.root.position.y, -0.35, 0, 0, 0); scene.add(Z.root);
  const T = person(makeTobi); scene.add(T.root);
  const S = screen(128, 224); const ph = phoneMesh(S, { s: 0.85 }); scene.add(ph);
  const pl = new THREE.PointLight(0x7dff6a, 3, 2.5, 1.4); scene.add(pl);
  const ff = faceFill(scene, 0xbfd0ff, 2.4); ff.position.set(0.4, 1.9, 1.6);
  const cam = camera(40);
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    S.draw('spiral', t, { gain: 2, bar: 0.97, time: '0:29 / 0:30' });
    idle(Z, t, { amp: 0.1, blink: false }); Z.armR.rotation.set(-1.15, 0, -0.35); Z.armL.rotation.set(-1.0, 0, 0.35);
    const x = -3.7 + 5 * t;
    at(T.root, x, 0, 0.55, 0, Math.PI / 2, 0); bellyPose(T, t); T.armR.rotation.set(-Math.PI + 0.55, 0, -0.1);
    emote(T.F, DET, { open: 0.5, shades: 0 }); apply(T.F, t, { blink: false, nod: false });
    const zp = handPos(Z, 'R').add(V(-0.2, 0.2, 0.15)), tp = handPos(T, 'R').add(V(0.1, 0.05, 0));
    const g = sr(t, 0.27, 0.36);
    ph.position.lerpVectors(zp, tp, g); ph.rotation.set(lerp(-0.25, -1.2, g), -0.35, g * 3);
    pl.position.copy(ph.position).add(V(0, 0.3, 0.3)); pl.intensity = 3 * (1 - g * 0.5);
    emote(Z.F, { calm: 0.5, neutral: 0.5 }, { lid: 0.25, pupS: 0.6, lookY: -0.4, smile: 0.05, open: 0.06 }); apply(Z.F, t, { blink: false, headX: 0.12 }); glowEyes(Z, 1);
    look(cam, add([0.3, 1.35, 3.3], shk(t, 0.03 * pulse(t, 0.25, 0.3))), [0.2, 1.0, -0.1]);
  }, bloom: BLOOM };
}

// z204: "Froze it!" — phone into the chest freezer, lid SLAM
function z204() {
  const { scene, tubes } = market();
  const F = makeFreezer(); at(F.g, 0.55, 0, -1.2, 0, -0.35, 0); scene.add(F.g);
  const T = person(makeTobi); at(T.root, -0.95, 0, 0.1, 0, 0.55, 0); scene.add(T.root);
  const S = screen(128, 224); const ph = phoneMesh(S, { s: 0.85 }); scene.add(ph);
  const ff = faceFill(scene, 0xbfd0ff, 2.6); ff.position.set(-0.3, 2.4, 1.8);
  const pf = puff(scene, 16);
  const cam = camera(44);
  const lidPt = new THREE.Vector3();
  return { scene, camera: cam, update(t) {
    flicker(tubes, t); S.draw('spiral', t, { gain: 2, bar: 0.98, time: '0:29 / 0:30' });
    idle(T, t, { amp: 0.3, blink: false });
    const thr = sr(t, 0.0, 0.18), slam = t < 0.5 ? 0 : easeOut((t - 0.5) / 0.14);
    T.armR.rotation.set(lerp(-2.6, -1.2, thr), 0, -0.3);
    T.armL.rotation.set(slam > 0 ? lerp(-2.2, -1.25, slam) : -2.2 * sr(t, 0.25, 0.48), 0, 0.2);
    // phone flight: hand -> into freezer
    const hp = handPos(T, 'R'); const tgt = F.g.localToWorld(V(0, F.H * 0.5 + 0.25, 0.05));
    const u = clamp((t - 0.12) / 0.34);
    if (t < 0.12) ph.position.copy(hp).add(V(0.05, 0.15, 0.1)); else { ph.position.lerpVectors(hp.clone().add(V(0.05, 0.15, 0.1)), tgt, u); ph.position.y += Math.sin(u * Math.PI) * 0.7; }
    ph.rotation.set(u * 7, u * 2, 0.3); ph.visible = u < 1 || slam < 0.3;
    F.lid.rotation.x = lerp(-1.75, 0, slam) + (slam >= 1 ? Math.sin((t - 0.64) * 60) * 0.03 * Math.exp(-(t - 0.64) * 10) : 0);
    F.L.intensity = slam < 1 ? 2.5 : 0;
    lidPt.copy(F.g.localToWorld(V(0, F.H + 0.1, 0.4))); pf(lidPt, t, 0.62, 0.75);
    const joy = sr(t, 0.6, 0.75);
    emote(T.F, joy > 0.5 ? { joy: 0.8, cool: 0.2 } : DET, { shades: 0, lookX: joy > 0.5 ? 0 : 0.45 });
    talk(T.F, lip('z204', t, 'N'), 0.8); apply(T.F, t);
    if (joy > 0.5) { T.armR.rotation.set(-2.8, 0, -0.4); }
    look(cam, add([lerp(0.2, 0.0, t), 1.9, lerp(3.8, 3.5, t)], shk(t, 0.05 * pulse(t, 0.62, 0.35))), [-0.15, 1.15, -0.6]);
  }, bloom: BLOOM };
}

// z205: Zoey blinks, the green glow fades: "Why do I want to... like something?"
function z205() {
  const { scene, tubes } = market();
  const F = makeFreezer(); at(F.g, -1.0, 0, -1.6, 0, 0.3, 0); scene.add(F.g);
  const Z = person(makeZoey); sit(Z, 0); at(Z.root, 0.2, Z.root.position.y, 0, 0, -0.15, 0); scene.add(Z.root);
  const pl = new THREE.PointLight(0x7dff6a, 2.5, 3, 1.4); scene.add(pl);
  const ff = faceFill(scene, 0xc8d8ff, 2.6); ff.position.set(0.5, 1.9, 1.7);
  const cam = camera(36);
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    idle(Z, t, { amp: 0.25, blink: false });
    const fade = sr(t, 0.05, 0.9);
    Z.armR.rotation.set(lerp(-1.15, -0.35, fade), 0, -0.3); Z.armL.rotation.set(lerp(-1.0, -0.3, fade), 0, 0.3);
    if (t > 1.3) Z.armR.rotation.set(-2.5, 0, -0.25); // finger to chin
    const hp = new THREE.Vector3(); Z.head.getWorldPosition(hp); pl.position.set(hp.x, hp.y - 0.1, hp.z + 0.8); pl.intensity = 2.5 * (1 - fade);
    // forced blinks while waking up
    const bl = Math.max(pulse(t, 0.25, 0.16), pulse(t, 0.55, 0.14), pulse(t, 1.9, 0.14));
    const conf = sr(t, 1.2, 1.5);
    emote(Z.F, conf > 0 ? { thinking: 0.5 * conf, surprised: 0.25, calm: 0.25 * (1 - conf) + 0.25 } : { calm: 0.5, neutral: 0.5 },
      { lid: lerp(0.3, 0.12, fade) + bl * 0.9, pupS: lerp(0.6, 1, fade), lookY: lerp(-0.4, 0.05, fade), lookX: conf * 0.3, tongueOn: 0 });
    talk(Z.F, lip('z205', t, 'Y'), 1); apply(Z.F, t, { blink: false, headX: lerp(0.12, -0.05, fade) });
    glowEyes(Z, 1 - fade); Z.head.rotation.z = conf * 0.15;
    const k = easeIO(t / 2.45);
    look(cam, [lerp(0.45, 0.35, k), lerp(1.45, 1.4, k), lerp(3.0, 2.6, k)], [0.2, 1.15, 0]);
  }, bloom: BLOOM };
}

// z206: "Then the freezer went... ding." — muffled light leaks from the lid
function z206() {
  const { scene, tubes } = market();
  const F = makeFreezer(); at(F.g, 0, 0, -0.6, 0, 0, 0); scene.add(F.g);
  const B = badge(); B.scale.setScalar(0.001); scene.add(B);
  const pf = puff(scene, 10, 0xd8f0ff);
  const cam = camera(40);
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    const D = 1.25, ding = pulse(t, D, 0.5) + (t > D ? 0.35 * Math.exp(-(t - D) * 1.2) : 0);
    F.seam.material.emissiveIntensity = 3.5 * ding; F.L.intensity = 6 * ding;
    F.lid.rotation.x = -0.03 * pulse(t, D, 0.12);
    const b = backOut((t - D - 0.05) / 0.3); B.scale.setScalar(t > D ? 0.42 * b : 0.001); B.position.set(0.3, 1.45 + (t - D) * 0.08, -0.3);
    const k = easeIO(t / 2.1);
    look(cam, add([lerp(0.3, 0.2, k), lerp(2.0, 1.85, k), lerp(2.9, 2.3, k)], shk(t, 0.015 * pulse(t, D, 0.3))), [0, 0.95, -0.6]);
  }, bloom: { strength: 0.5, threshold: 1.6 } };
}

// z207: "They follow notification sounds." — dozens of glowing eyes behind the glass
function z207() {
  const { scene, doors, crowd, og } = storefront();
  const defs = [[makeDad, -1.9], [makeMailman, 0.1], [makeTeacher, 2.0]];
  const Zs = defs.map(([fn, x], i) => { const R = zombie(fn); at(R.root, x, 0, -4.6 - i * 0.3, 0, 0, 0); scene.add(R.root); return R; });
  const cam = camera(46);
  return { scene, camera: cam, update(t) {
    crowd.forEach(({ eyes, on, ph }) => { const k = sr(t, on * 0.9, on * 0.9 + 0.15); eyes.forEach(e => e.scale.setScalar(Math.max(0.01, k * (1 - 0.9 * pulse((t + ph) % 3, 2.6, 0.2))))); });
    Zs.forEach((R, i) => { idle(R, t + i, { amp: 0.3, blink: false }); R.root.position.z = -4.6 - i * 0.3 + sr(t, 0.3, 2.0) * 0.6; R.armL.rotation.set(-1.4, 0, 0.1); R.armR.rotation.set(-1.3, 0, -0.1); zface(R, t + i, null, { open: 0.4, glow: sr(t, 0.2 + i * 0.25, 0.5 + i * 0.25) }); R.head.rotation.z = 0.2 * Math.sin(t * 2 + i); });
    og.intensity = 8 + 3 * Math.sin(t * 5);
    const k = easeIO(t / 2.15);
    look(cam, [lerp(0.3, 0.1, k), lerp(1.4, 1.5, k), lerp(4.8, 3.6, k)], [0, 1.7, -4]);
  }, bloom: BLOOM };
}

// z208: zombie chorus "Like... subscribe..." — crowd presses on the glass, doors give way
function z208() {
  const { scene, doors, crowd, og } = storefront();
  const defs = [[makeDad, {}, -2.2, -3.55], [makeMailman, {}, -0.55, -3.5], [makeTeacher, {}, 0.65, -3.55], [makeBarber, {}, 2.1, -3.6], [makeMom, {}, -1.4, -4.4], [makeDriver, {}, 1.4, -4.5],
    [makeKid, { shirt: 0xff8a3d, pants: 0x2a2a3a, hairColor: 0x5a3a1a, seed: 23 }, 0.0, -4.7]];
  const Zs = defs.map(([fn, o, x, z], i) => { const R = zombie(fn, o); at(R.root, x, 0, z, 0, 0, 0); scene.add(R.root); return { R, x, z }; });
  const cracks = new THREE.Group(); const cm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }); const r = rng(12);
  for (const cx of [-0.5, 0.55]) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r() * 0.3, L = 0.3 + r() * 0.6; const b = new THREE.Mesh(new THREE.BoxGeometry(0.015, L, 0.01), cm); b.position.set(cx + Math.cos(a) * L / 2, 1.55 + Math.sin(a) * L / 2, -2.95); b.rotation.z = a - Math.PI / 2; cracks.add(b); }
  scene.add(cracks);
  const shards = []; const sm = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.6, metalness: 0.3, roughness: 0.05 });
  for (let i = 0; i < 26; i++) { const s = noShadow(new THREE.Mesh(new THREE.BoxGeometry(0.08 + r() * 0.12, 0.08 + r() * 0.15, 0.01), sm)); s.visible = false; scene.add(s); shards.push({ s, p: V((r() - 0.5) * 2.4, 0.4 + r() * 2.4, -2.95), v: V((r() - 0.5) * 2.5, r() * 2.5, 1.5 + r() * 3), w: V(r() * 9, r() * 9, r() * 9) }); }
  const cam = camera(46);
  const BR = 1.85;
  return { scene, camera: cam, update(t) {
    crowd.forEach(({ eyes }) => eyes.forEach(e => e.scale.setScalar(1)));
    const push = Math.sin(t * 7) * 0.5 + 0.5, brk = sr(t, BR, BR + 0.35);
    Zs.forEach(({ R, x, z }, i) => {
      idle(R, t + i, { amp: 0.2, blink: false });
      R.root.position.z = z + push * 0.05 + (t > BR ? easeOut((t - BR) / 0.8) * 1.3 : 0);
      R.rig.rotation.x = 0.12 + (t > BR ? 0.25 * pulse(t, BR, 0.6) : 0);
      R.armL.rotation.set(-1.55 + Math.sin(t * 7 + i) * 0.06, 0, 0.15); R.armR.rotation.set(-1.6 + Math.sin(t * 7 + i + 1) * 0.06, 0, -0.15);
      R.head.rotation.z = 0.2 + Math.sin(t * 2 + i) * 0.08;
      zface(R, t + i, lip('z208', t - i * 0.03, 'Z'), { open: 0.4 });
    });
    cracks.visible = t > 0.9; cracks.scale.setScalar(sr(t, 0.9, 1.6) * 0.8 + 0.2 + brk);
    doors.forEach((d, i) => { const s = i ? 1 : -1; d.position.z = -3 + brk * 0.8; d.rotation.x = brk * 1.45; d.rotation.z = brk * s * 0.2; d.position.y = 0.07 + Math.sin(t * 40) * 0.01 * push * (1 - brk); d.visible = brk < 0.98; });
    shards.forEach(({ s, p, v, w }) => { const u = t - BR; s.visible = u > 0; if (u > 0) { s.position.set(p.x + v.x * u, Math.max(0.02, p.y + v.y * u - 4.9 * u * u), p.z + v.z * u); s.rotation.set(w.x * u, w.y * u, w.z * u); } });
    og.intensity = 8 + 4 * push;
    const k = easeIO(t / 2.7);
    look(cam, add([lerp(0.2, 0.0, k), lerp(1.55, 1.45, k), lerp(4.0, 4.6, k)], shk(t, 0.012 + 0.05 * pulse(t, BR, 0.5))), [0, 1.75, -3.5]);
  }, bloom: BLOOM };
}

// z209: Zoey picks up a watermelon: "Step aside. I'm the bowling champ of our block."
function z209() {
  const { scene, tubes } = market();
  const Z = person(makeZoey); at(Z.root, 0.25, 0, 0, 0, -0.25, 0); scene.add(Z.root);
  const T = person(makeTobi); at(T.root, -1.15, 0, -0.9, 0, 0.6, 0); scene.add(T.root);
  scene.add(at(box(1.0, 0.7, 0.8, 0x8a5a2a, { r: 0.04 }), 1.15, 0.35, -0.5)); // crate
  const pile = [[0.95, -0.4], [1.35, -0.65], [1.3, -0.25]].map(([x, z]) => { const m = watermelon(0.27); at(m, x, 0.94, z, 0, x * 3, 0.3); scene.add(m); return m; });
  const M = watermelon(0.3); scene.add(M);
  const ff = faceFill(scene, 0xc8d8ff, 3); ff.position.set(0.6, 2.3, 2.0);
  const cam = camera(40);
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    idle(Z, t, { amp: 0.3, blink: false }); idle(T, t + 2, { amp: 0.3, blink: false });
    const pick = sr(t, 0.0, 0.5), aim = sr(t, 0.55, 0.95), back = sr(t, 2.45, 2.9);
    Z.root.rotation.y = lerp(-0.7, -0.1, aim);
    Z.armR.rotation.set(lerp(-1.3, -1.2, aim) + back * 2.2, 0, lerp(-0.2, -0.1, aim)); Z.armL.rotation.set(lerp(-0.3, -1.3, aim) * (1 - back), 0, 0.4);
    Z.rig.rotation.x = 0.1 + back * 0.25; Z.legL.rotation.x = -0.3 * back; Z.legR.rotation.x = 0.35 * back;
    const hp = handPos(Z, 'R'); const src = pile[0].position.clone().add(V(-0.15, 0.3, 0.1));
    M.position.lerpVectors(src, hp.clone().add(V(0.0, -0.05, 0.25)), pick); M.rotation.y = t * 0.2;
    const cool = sr(t, 1.7, 2.0);
    emote(Z.F, { cool: 0.4 + 0.4 * cool, calm: 0.6 - 0.4 * cool, angry: 0.2 * aim }, { shades: cool, lookX: lerp(0.4, 0, aim) });
    talk(Z.F, lip('z209', t, 'Y'), 1); apply(Z.F, t, { headX: -0.05 });
    T.armL.rotation.set(-0.5, 0, -0.6 * sr(t, 0.8, 1.2)); T.armR.rotation.set(-0.5, 0, 0.6 * sr(t, 0.8, 1.2)); // shrug
    emote(T.F, t < 1.8 ? { surprised: 0.7, fear: 0.3 } : { joy: 0.8, happy: 0.2 }, { shades: 0, lookX: 0.6 }); apply(T.F, t);
    const k = easeIO(t / 2.95);
    look(cam, [lerp(0.9, 0.55, k), lerp(1.2, 1.1, k), lerp(4.2, 3.4, k)], [0.0, lerp(1.4, 1.55, k), -0.3]);
  }, bloom: BLOOM };
}

// z210: STRIKE! — the watermelon rolls down the aisle, zombies fly like pins
function z210() {
  const { scene, tubes } = market();
  const M = watermelon(0.3); scene.add(M);
  const fns = [[makeDad, {}], [makeBarber, {}], [makeDriver, {}], [makeMom, {}], [makeMailman, {}], [makeTeacher, {}]];
  const pos = [[0, -5.5], [-0.42, -6.1], [0.42, -6.1], [-0.84, -6.7], [0, -6.7], [0.84, -6.7]];
  const r = rng(41);
  const Zs = fns.map(([fn, o], i) => { const R = zombie(fn, o); R.root.scale.setScalar(0.62); at(R.root, pos[i][0], 0, pos[i][1], 0, 0, 0); scene.add(R.root); return { R, p0: V(pos[i][0], 0, pos[i][1]), v: V((pos[i][0] || (r() - 0.5)) * 3.2 + (r() - 0.5), 4.2 + r() * 2.2, -1.5 - r() * 2), w: V((r() - 0.5) * 14, (r() - 0.5) * 10, (r() - 0.5) * 14), d: Math.abs(pos[i][0]) * 0.06 + (-5.5 - pos[i][1]) * 0.08 }; });
  const stars = []; for (let i = 0; i < 12; i++) { const s = noShadow(sph(0.06, glow(0xffe14a, 3), 8)); s.visible = false; scene.add(s); stars.push({ s, a: i / 12 * TAU, v: 1.5 + r() * 1.5 }); }
  const HIT = 0.66;
  const cam = camera(44);
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    const u = clamp(t / HIT); const z = lerp(2.2, -5.2, u) - (t > HIT ? (t - HIT) * 3 : 0);
    M.position.set(Math.sin(t * 3) * 0.05, 0.28, z); M.rotation.x = -(2.2 - z) / 0.3;
    Zs.forEach(({ R, p0, v, w, d }, i) => {
      const tt = t - HIT - d;
      if (tt <= 0) { idle(R, t + i, { amp: 0.2, blink: false }); R.armL.rotation.set(-1.4, 0, 0.1); R.armR.rotation.set(-1.4, 0, -0.1); R.root.position.copy(p0); R.root.rotation.set(0, 0, 0); zface(R, t + i, null, { open: 0.35 + 0.5 * sr(t, HIT - 0.3, HIT), headX: 0.1 }); }
      else {
        R.root.position.set(p0.x + v.x * tt, Math.max(0, v.y * tt - 9 * tt * tt), p0.z + v.z * tt);
        R.root.rotation.set(w.x * tt, w.y * tt, w.z * tt);
        R.armL.rotation.set(-2.8, 0, 0.6); R.armR.rotation.set(-2.8, 0, -0.6); R.legL.rotation.x = 0.6; R.legR.rotation.x = -0.6;
        emote(R.F, { surprised: 1 }, { pupS: 0.45 }); apply(R.F, t, { blink: false }); glowEyes(R, 1);
      }
    });
    stars.forEach(({ s, a, v }) => { const tt = t - HIT; s.visible = tt > 0 && tt < 0.7; s.position.set(Math.cos(a) * v * tt, 1.2 + Math.sin(a) * v * tt, -5.6); });
    const k = easeIO(t / 1.45);
    look(cam, add([lerp(0.15, 0.3, k), lerp(0.75, 1.5, k), lerp(3.4, 0.3, easeOut(t / 0.9))], shk(t, 0.06 * pulse(t, HIT, 0.4))), [0, lerp(0.5, 1.4, k), lerp(-2, -6, k)]);
  }, bloom: BLOOM };
}

// z211: "But then we saw where the video was coming from." — tilt up to the town hall screen
function z211() {
  const { scene, lamps } = nightStreet({ lampZ: [-6, -14] }); lamps.forEach(l => lampSet(l, 0.15));
  scene.fog.near = 14; scene.fog.far = 70;
  const TH = townHall(scene);
  const T = person(makeTobi); at(T.root, -0.45, 0, 0.6, 0, Math.PI, 0); scene.add(T.root);
  const Z = person(makeZoey); at(Z.root, 0.55, 0, 0.45, 0, Math.PI, 0); scene.add(Z.root);
  const cam = camera(46);
  return { scene, camera: cam, update(t) {
    TH.update(t);
    [T, Z].forEach((R, i) => { idle(R, t + i, { amp: 0.2, blink: false }); R.head.rotation.x = -0.35 * sr(t, 0.6, 1.6); R.armL.rotation.z = 0.2; });
    const k = easeIO(clamp((t - 0.2) / 2.6)); cam.fov = lerp(46, 30, k); cam.updateProjectionMatrix();
    look(cam, add([lerp(0.1, 0.1, k), lerp(2.3, 3.8, k), lerp(5.4, 3.2, k)], shk(t, 0.005)), [0, lerp(1.5, 14.5, k), lerp(0, -38, k)]);
  }, bloom: { strength: 0.45, threshold: 1.7 } };
}

// z212a: "At midnight, it plays for the whole town." — kids look up, faces lit by the spiral
function z212a() {
  const { scene, lamps } = nightStreet({ lampZ: [-6, -14] }); lamps.forEach(l => lampSet(l, 0.15));
  scene.fog.near = 14; scene.fog.far = 70;
  const T = person(makeTobi); at(T.root, -0.5, 0, 0, 0, 0.15, 0); scene.add(T.root);
  const Z = person(makeZoey); at(Z.root, 0.55, 0, -0.2, 0, -0.15, 0); scene.add(Z.root);
  const pl = new THREE.PointLight(0x9a5cff, 6, 8, 1.4); pl.position.set(0, 4.5, 2.5); scene.add(pl);
  const gl = new THREE.PointLight(0x7dff6a, 3, 8, 1.4); gl.position.set(0.5, 4, 2.2); scene.add(gl);
  const ff = faceFill(scene, 0xc8d0ff, 2); ff.position.set(0, 2.4, 2.4);
  const cam = camera(40);
  return { scene, camera: cam, update(t) {
    pl.intensity = 5 + 2.5 * Math.sin(t * 6); gl.intensity = 2.5 + 1.5 * Math.sin(t * 6 + 2);
    idle(T, t, { amp: 0.25, blink: false }); idle(Z, t + 1, { amp: 0.25, blink: false });
    const det = sr(t, 1.5, 1.9);
    emote(T.F, det > 0.5 ? DET : { fear: 0.7, surprised: 0.3 }, { shades: 0, lookY: 0.45, lookX: 0.1 });
    talk(T.F, lip('z212a', t, 'N'), 1); apply(T.F, t, { headX: -0.22 });
    Z.armL.rotation.set(0.25, 0, -0.55); Z.armR.rotation.set(0.25, 0, 0.55); // hands on hips-ish
    emote(Z.F, { cool: 0.6, angry: 0.4 }, { shades: 1, lookY: 0.45 }); apply(Z.F, t, { headX: -0.22, shadesDrop: 0 });
    const k = easeIO(t / 2.65);
    look(cam, [lerp(0.15, 0.05, k), lerp(1.35, 1.45, k), lerp(4.5, 3.8, k)], [0.05, 1.8, 0]);
  }, bloom: { strength: 0.42, threshold: 1.7 } };
}

// z212b: "Ten minutes to go." — tower clock 23:49 -> 23:50 (freeze + TO BE CONTINUED in the edit)
function z212b() {
  const scene = base('#05030e', '#1a0c30', 0x0a0618, 20, 60);
  lights(scene, { key: 0x9ab8ff, keyI: 1.0, keyPos: [-4, 30, 8], target: [0, 16, -38], sky: 0x4a64b0, ground: 0x161a34, hemiI: 0.6, rim: 0xcfe0ff, rimI: 1.5, rimPos: [3, 25, -45], shadow: 20 });
  const TH = townHall(scene);
  const cam = camera(34);
  return { scene, camera: cam, update(t) {
    TH.update(t);
    const tick = t < 0.35 ? 49 : 50, wob = t > 0.35 ? Math.sin((t - 0.35) * 40) * 0.06 * Math.exp(-(t - 0.35) * 8) : 0;
    TH.ck.draw(tick, { wob });
    const k = easeOut(t / 1.6);
    look(cam, add([0, lerp(15.6, 16.3, k), lerp(-23.5, -26.5, k)], shk(t, 0.04 * pulse(t, 0.35, 0.3))), [0, lerp(16.0, 16.6, k), -36.4]);
  }, bloom: { strength: 0.45, threshold: 1.7 } };
}

export const Z2 = { z201, z202, z203, z204, z205, z206, z207, z208, z209, z210, z211, z212a, z212b };
