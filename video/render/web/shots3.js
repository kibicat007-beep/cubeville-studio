// Part 2 "The Chase": shots p02..p16. Night, moonlight, rim light on Tobi.
import {
  THREE, at, box, sph, cyl, tor, grp, mat, glow, noShadow, lights, camera, look, lerpV, lerp, ease, easeIO, sr, clamp, rng, noise,
  makeTobi, makeToaster, setEyes, setMouth, blinkAmt, makeEye, SKIN,
} from './lib.js';
import { base, kitchenScene, nightLights } from './shots.js';

const TAU = Math.PI * 2;
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = t => Math.pow(clamp(t), 3);
const backOut = t => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const pulse = (t, a, d) => (t >= a && t < a + d) ? Math.sin((t - a) / d * Math.PI) : 0;
const shake = (t, amp, s = 0) => [noise(t * 13, s) * amp, noise(t * 13, s + 5) * amp, 0];
const add3 = (a, b) => a.map((v, i) => v + b[i]);

// ---------- shared helpers ----------
export function nightScene(top = '#070b1c', bot = '#16224a', fog = 0x0c1430, near = 8, far = 30) { return base(top, bot, fog, near, far); }
export function moonRig(scene, o = {}) {
  return lights(scene, {
    key: 0x9ab8ff, keyI: 1.5, keyPos: [-4, 8, 5], target: [0, 1, 0], sky: 0x4a64b0, ground: 0x161a34, hemiI: 0.7,
    rim: 0xcfe0ff, rimI: 3.2, rimPos: [3, 5, -6], shadow: 6, ...o,
  });
}
export function faceFill(scene, color = 0xa8c0ff, i = 2.5) { const l = new THREE.PointLight(color, i, 5, 1.5); scene.add(l); return l; }
export function runCycle(T, t, f = 11, amp = 1) {
  const s = Math.sin(t * f);
  T.legL.rotation.x = s * 0.95 * amp; T.legR.rotation.x = -s * 0.95 * amp;
  T.armL.rotation.x = -s * 0.85 * amp;
  T.rig.position.y = Math.abs(Math.cos(t * f)) * 0.13 * amp;
  T.rig.rotation.x = 0.16 * amp;
}
export function scaredFace(T, wide = 1.3) {
  setEyes(T, 'open', wide, 1 + (wide - 1) * 0.7);
  T.eyes.forEach(e => e.pupil.scale.setScalar(0.65));
  T.brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * -0.35; b.position.y = 0.86; });
}
// toaster tucked under Tobi's right arm (screen right)
export function carryToaster(T, o = {}) {
  const To = makeToaster({ envI: 0.1, rough: 0.4 }); To.root.scale.setScalar(o.s ?? 0.42);
  at(To.root, ...(o.p ?? [0.74, 0.86, 0.06]), 0, o.ry ?? 0, 0); T.rig.add(To.root);
  T.armR.rotation.set(-0.25, 0, 0.45);
  To.slotGlow.forEach(m => m.emissiveIntensity = o.glow ?? 1.2);
  return To;
}
// toaster held in front with both hands
export function holdToaster(T, o = {}) {
  const To = makeToaster({ envI: 0.1, rough: 0.4 }); To.root.scale.setScalar(o.s ?? 0.45);
  at(To.root, 0, o.y ?? 0.7, o.z ?? 0.55); T.rig.add(To.root);
  T.armL.rotation.set(-0.75, 0, -0.28); T.armR.rotation.set(-0.75, 0, 0.28);
  To.slotGlow.forEach(m => m.emissiveIntensity = o.glow ?? 1.2);
  return To;
}
export function addLenses(T) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, transparent: true, opacity: 0, depthWrite: false, emissive: 0xdfe8ff, emissiveIntensity: 0.25 });
  for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.155, 28), m); d.position.set(s * 0.2, 0.56, 0.035); T.glasses.add(d); }
  return m;
}
export function moonDisc(scene, x, y, z, r) {
  const m = glow(0xfff3c8, 2.6); m.fog = false;
  const d = new THREE.Mesh(new THREE.CircleGeometry(r, 48), m); d.position.set(x, y, z); scene.add(d);
  const hm = new THREE.MeshBasicMaterial({ color: 0x8fa8ff, transparent: true, opacity: 0.18, depthWrite: false, fog: false });
  const h = new THREE.Mesh(new THREE.CircleGeometry(r * 1.6, 48), hm); h.position.set(x, y, z - 0.1); scene.add(h);
  return d;
}
// tall standing shadow creature (same design as s15)
export function makeShade(h0 = 4.1) {
  const darkM = mat(0x05060c, { roughness: 1 });
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  body.add(at(box(0.62, 3.0, 0.42, darkM, { r: 0.2 }), 0, 1.5, 0));
  const arms = new THREE.Group(); g.add(arms);
  for (const s of [-1, 1]) arms.add(at(box(0.16, 2.3, 0.16, darkM, { r: 0.07 }), s * 0.42, -1.05, 0, 0, 0, s * 0.06));
  const head = new THREE.Group(); g.add(head);
  head.add(at(box(0.62, 0.78, 0.5, darkM, { r: 0.26, seg: 4 }), 0, 0.38, 0));
  const eyeM = glow(0xe6f6ff, 4.5);
  const eyes = [-1, 1].map(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 10), eyeM); e.scale.set(1.25, 0.7, 0.3); at(e, s * 0.14, 0.45, 0.25); head.add(e); return e; });
  const setH = h => { body.scale.y = h / 3.0; arms.position.y = h - 0.15; head.position.y = h; };
  setH(h0);
  return { g, head, eyes, arms, setH, darkM };
}
// spider-like crawling shade
export function makeCrawler() {
  const darkM = mat(0x05060c, { roughness: 1 });
  const g = new THREE.Group();
  const torso = at(box(0.55, 0.4, 1.5, darkM, { r: 0.18 }), 0, 1.15, 0); g.add(torso);
  const head = new THREE.Group(); head.position.set(0, 1.3, 0.95); g.add(head);
  head.add(at(box(0.55, 0.55, 0.5, darkM, { r: 0.22 }), 0, 0, 0));
  const eyeM = glow(0xe6f6ff, 5);
  const eyes = [-1, 1].map(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 10), eyeM); e.scale.set(1.3, 0.7, 0.3); at(e, s * 0.13, 0.05, 0.25); head.add(e); return e; });
  const legs = [];
  for (const [sx, sz, ph] of [[-1, 0.55, 0], [1, 0.55, Math.PI], [-1, -0.5, Math.PI], [1, -0.5, 0]]) {
    const hip = new THREE.Group(); hip.position.set(sx * 0.3, 1.15, sz); g.add(hip);
    const upper = at(box(0.12, 1.1, 0.12, darkM, { r: 0.05 }), 0, 0.55, 0); hip.add(upper);
    const knee = new THREE.Group(); knee.position.y = 1.1; hip.add(knee);
    knee.add(at(box(0.1, 1.55, 0.1, darkM, { r: 0.045 }), 0, -0.77, 0));
    legs.push({ hip, knee, sx, ph });
  }
  const animate = (t, f = 9) => legs.forEach(L => {
    const p = t * f + L.ph;
    L.hip.rotation.set(Math.sin(p) * 0.5, 0, -L.sx * (0.75 + Math.max(0, Math.cos(p)) * 0.35));
    L.knee.rotation.set(0, 0, L.sx * (2.15 - Math.max(0, Math.cos(p)) * 0.3));
  });
  return { g, head, eyes, animate, torso };
}
// ---------- sets ----------
export function makeHall(scene) {
  const wood = [0x5a3a26, 0x4e321f];
  for (let i = -3; i <= 3; i++) scene.add(at(box(0.48, 0.1, 24, wood[(i + 3) % 2], { r: 0.03 }), i * 0.5, -0.05, -6));
  for (const s of [-1, 1]) {
    scene.add(at(box(0.2, 3.6, 24, 0x5d5f96, { r: 0.04 }), s * 1.65, 1.8, -6));
    scene.add(at(box(0.08, 0.2, 24, 0xd8d8e8, { r: 0.03 }), s * 1.53, 0.1, -6));
    for (let k = 0; k < 4; k++) {
      const z = 1 - k * 4.2 - (s > 0 ? 2.1 : 0);
      scene.add(at(box(0.08, 2.5, 1.1, 0x6b4426, { r: 0.04 }), s * 1.53, 1.25, z));
      scene.add(at(sph(0.06, 0xd9b44a, 10), s * 1.47, 1.2, z + 0.38));
      const fz = z - 2.1;
      scene.add(at(box(0.06, 0.8, 0.65, 0xc98a52, { r: 0.03 }), s * 1.53, 2.1, fz));
      scene.add(at(box(0.04, 0.6, 0.48, [0x7fd8ff, 0xff8fb8, 0xffd23f, 0x9df0b0][(k + (s > 0 ? 2 : 0)) % 4], { r: 0.02 }), s * 1.5, 2.1, fz));
    }
  }
  scene.add(at(box(3.4, 0.2, 24, 0x2a2c4a, { r: 0.04 }), 0, 3.6, -6));
  scene.add(at(box(1.4, 1.8, 0.1, glow(0x5a78d8, 0.9), { r: 0.04 }), 0, 1.8, -17.8));
  const end = new THREE.PointLight(0x8fb0ff, 14, 16, 1.2); end.position.set(0, 2.2, -16); scene.add(end);
}
export function makeDoor(w = 1.3, h = 2.5) {
  const pivot = new THREE.Group(); const d = new THREE.Group(); pivot.add(d);
  d.add(at(box(w, h, 0.12, 0x6b4426, { r: 0.04 }), w / 2, h / 2, 0));
  for (let i = 0; i < 4; i++) d.add(at(box(0.05, h - 0.15, 0.03, 0x543419, { r: 0.01 }), 0.15 + i * (w - 0.3) / 3, h / 2, 0.07));
  for (const y of [0.5, h - 0.5]) d.add(at(box(w - 0.1, 0.12, 0.04, 0x543419, { r: 0.02 }), w / 2, y, 0.08));
  d.add(at(sph(0.07, 0xd9b44a, 12), w - 0.15, h * 0.45, 0.1));
  return { pivot, d };
}
export function makeAttic(scene, o = {}) {
  const A = {};
  for (let i = -5; i <= 5; i++) scene.add(at(box(0.62, 0.1, 9, [0x6e4a2e, 0x5f3f26][(i + 5) % 2], { r: 0.03 }), i * 0.64, -0.05, 0.5));
  scene.add(at(box(8, 5, 0.25, 0x4a3a52, { r: 0.04 }), 0, 2.5, -3.2)); // back gable wall
  for (const s of [-1, 1]) scene.add(at(box(0.25, 7, 9, 0x3e3048, { r: 0.04 }), s * 3.4, 2.2, 0.5, 0, 0, -s * 0.62));
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) scene.add(at(box(0.18, 6, 0.2, 0x5a3c26, { r: 0.04 }), s * 2.9, 2.4, -2.5 + k * 2, 0, 0, -s * 0.62));
  scene.add(at(box(0.25, 0.25, 9, 0x5a3c26, { r: 0.04 }), 0, 5.0, 0.5));
  // door in back wall
  const D = makeDoor(1.3, 2.5); at(D.pivot, -0.65, 0.12, -3.02); scene.add(D.pivot); A.door = D;
  scene.add(at(box(0.15, 2.7, 0.3, 0x543419, { r: 0.04 }), -0.75, 1.35, -3.0));
  scene.add(at(box(0.15, 2.7, 0.3, 0x543419, { r: 0.04 }), 0.75, 1.35, -3.0));
  scene.add(at(box(1.65, 0.15, 0.3, 0x543419, { r: 0.04 }), 0, 2.72, -3.0));
  // round window
  const W = o.win ?? [-2.0, 2.6, -3.05], R = o.winR ?? 0.65;
  scene.add(at(tor(R, 0.09, 0x6b4426), ...W));
  const pane = new THREE.Mesh(new THREE.CircleGeometry(R, 40), mat(0x1a2c66, { emissive: 0x2a3f90, emissiveIntensity: 0.9 })); pane.position.set(W[0], W[1], W[2] - 0.02); scene.add(pane);
  for (const r of [0, Math.PI / 2]) scene.add(at(box(R * 2, 0.06, 0.06, 0x6b4426, { r: 0.02 }), W[0], W[1], W[2] + 0.03, 0, 0, r));
  A.win = W; A.winR = R;
  // moonbeam
  const beamM = new THREE.MeshBasicMaterial({ color: 0x9fb8ff, transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.9, R * 1.5, 5, 24, 1, true), beamM);
  const from = new THREE.Vector3(...W), to = new THREE.Vector3(0.6, 0, 1.0);
  beam.position.copy(from).add(to).multiplyScalar(0.5);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), from.clone().sub(to).normalize());
  beam.scale.y = from.distanceTo(to) / 5; scene.add(beam); A.beam = { from, to };
  const ml = new THREE.SpotLight(0xa8c0ff, o.beamI ?? 30, 12, 0.35, 0.6, 1.2); ml.position.copy(from).add(new THREE.Vector3(0, 0, 0.3)); ml.target.position.copy(to); scene.add(ml, ml.target);
  // dust specks
  const dm = glow(0xdfe8ff, 2.2); const dust = []; const r = rng(77);
  for (let i = 0; i < 40; i++) { const u = r(); const p = from.clone().lerp(to, 0.15 + u * 0.8); const m = new THREE.Mesh(new THREE.SphereGeometry(0.012 + r() * 0.012, 6, 4), dm); scene.add(m); dust.push({ m, p, s: r() * 10, a: 0.2 + r() * 0.3 }); }
  A.dustUpdate = t => dust.forEach(({ m, p, s, a }) => m.position.set(p.x + Math.sin(t * 0.4 + s) * a, p.y + Math.sin(t * 0.3 + s * 2) * a * 0.6, p.z + Math.cos(t * 0.35 + s) * a));
  // boxes, trunk, rocking chair
  [[1.9, 0.35, -1.9, 0.7, 0xa8784a], [2.2, 1.0, -1.95, 0.55, 0x96683c], [1.3, 0.3, -2.2, 0.6, 0xb4844f], [2.3, 0.3, -0.8, 0.6, 0x8e6238]].forEach(([x, y, z, s, c]) => {
    scene.add(at(box(s * 1.2, s, s, c, { r: 0.05 }), x, y, z, 0, 0.2, 0)); scene.add(at(box(s * 1.21, 0.06, 0.12, 0xd9c08a, { r: 0.01 }), x, y + s / 2, z, 0, 0.2, 0));
  });
  scene.add(at(box(1.1, 0.6, 0.65, 0x5a2e2e, { r: 0.08 }), -2.0, 0.3, -1.9, 0, 0.3, 0));
  const ch = new THREE.Group(); at(ch, -1.9, 0, -0.2, 0, 0.7, 0); scene.add(ch); A.chair = ch;
  const cw = 0x6b4426;
  ch.add(at(box(0.8, 0.08, 0.7, cw, { r: 0.03 }), 0, 0.75, 0));
  for (let i = 0; i < 4; i++) ch.add(at(box(0.07, 1.0, 0.05, cw, { r: 0.02 }), -0.3 + i * 0.2, 1.3, -0.33));
  ch.add(at(box(0.85, 0.1, 0.08, cw, { r: 0.03 }), 0, 1.82, -0.33));
  for (const s of [-1, 1]) { ch.add(at(tor(1.1, 0.04, cw, 0.9), s * 0.35, 1.1, 0, 0, Math.PI / 2, -Math.PI / 2 - 0.45)); for (const z of [-0.28, 0.28]) ch.add(at(box(0.06, 0.6, 0.06, cw, { r: 0.02 }), s * 0.35, 0.45, z)); }
  return A;
}
export function makeRadio() {
  const g = new THREE.Group();
  g.add(at(box(1.3, 1.0, 0.6, 0x7a4a26, { r: 0.22, seg: 5 }), 0, 0.5, 0));
  g.add(at(box(1.15, 0.85, 0.05, 0x5a3418, { r: 0.08 }), 0, 0.5, 0.29));
  const cloth = new THREE.Group(); cloth.position.set(-0.2, 0.52, 0.32); g.add(cloth);
  cloth.add(at(box(0.62, 0.62, 0.04, mat(0xc9b07a, { roughness: 0.95 }), { r: 0.06 }), 0, 0, 0));
  for (let i = 0; i < 5; i++) cloth.add(at(box(0.56, 0.025, 0.02, 0xa88e5a, { r: 0.008 }), 0, -0.24 + i * 0.12, 0.025));
  const eyes = [-1, 1].map(s => { const e = makeEye(0.1); at(e.g, s * 0.14, 0.08, 0.04); cloth.add(e.g); return e; });
  const lids = eyes.map(e => e.g);
  const dialM = mat(0x223318, { emissive: 0x9fff6a, emissiveIntensity: 0 });
  g.add(at(cyl(0.17, 0.17, 0.04, dialM, 32), 0.38, 0.62, 0.33, Math.PI / 2));
  const needle = grp(at(box(0.02, 0.15, 0.02, 0x222222, { r: 0.005 }), 0, 0.07, 0)); needle.position.set(0.38, 0.62, 0.36); g.add(needle);
  for (const x of [0.28, 0.48]) g.add(at(cyl(0.06, 0.06, 0.06, 0x3a2412, 16), x, 0.24, 0.33, Math.PI / 2));
  const mouth = at(box(0.3, 0.05, 0.03, 0x2a1408, { r: 0.015 }), 0, -0.16, 0.03); cloth.add(mouth);
  g.traverse(o => o.isMesh && (o.castShadow = true));
  return { g, cloth, eyes: lids, dialM, needle, mouth };
}
export function roofSkyline(scene, n = 9, seed = 5, z0 = -10, winI = 1.8) {
  const r = rng(seed); const winM = glow(0xffd27a, winI);
  for (let i = 0; i < n; i++) {
    const x = -14 + i * 3.6 + r() * 1.2, z = z0 - r() * 6, h = 3 + r() * 3, w = 2.4 + r();
    scene.add(at(box(w, h, 2.5, 0x1a2040, { r: 0.08 }), x, h / 2, z));
    const rf = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, 1.4, 4), mat(0x121630, { flatShading: true })); rf.rotation.y = Math.PI / 4; rf.position.set(x, h + 0.68, z); scene.add(rf);
    for (let k = 0; k < 3; k++) if (r() < 0.6 && winI > 0) scene.add(at(box(0.4, 0.45, 0.05, winM, { r: 0.03 }), x - w * 0.25 + (k % 2) * w * 0.5, h * (0.35 + (k > 1 ? 0.3 : 0)), z + 1.26));
  }
}
export function tiledRoof(scene, x, y, z, w, d, color = 0x2c3266, rot = 0) {
  const g = new THREE.Group(); at(g, x, y, z, rot, 0, 0); scene.add(g);
  g.add(at(box(w, 0.2, d, 0x1e2448, { r: 0.04 }), 0, -0.1, 0));
  for (let i = 0; i < Math.floor(d / 0.4); i++) g.add(at(box(w, 0.1, 0.42, i % 2 ? color : 0x343c78, { r: 0.04 }), 0, 0.03, -d / 2 + 0.2 + i * 0.4, -0.12, 0, 0));
  return g;
}
export function camOn(cam, pos, tgt, sh = [0, 0, 0]) { look(cam, add3(pos, sh), add3(tgt, sh.map(v => v * 0.5))); }

// ================= shots =================
// p02: ECU, cold breath from behind fogs the glasses
function p02() {
  const scene = nightScene(); const { scene: _s } = { scene };
  makeHall(scene); moonRig(scene, { rimPos: [0, 4, -6] });
  const fill = faceFill(scene, 0xa8c0ff, 2.2); fill.position.set(0.4, 2.0, 1.6);
  const T = makeTobi(); scene.add(T.root);
  const lens = addLenses(T);
  const puffs = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), new THREE.MeshStandardMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0, depthWrite: false, roughness: 1, emissive: 0x8090b0, emissiveIntensity: 0.4 })); scene.add(m); puffs.push({ m, d: i * 0.07, s: i % 2 ? 1 : -1 }); }
  const cam = camera(40);
  return {
    scene, camera: cam, update(t) {
      const wide = backOut((t - 0.35) / 0.25);
      scaredFace(T, 1 + 0.45 * wide);
      T.eyes.forEach(e => e.pupil.scale.setScalar(1 - 0.45 * clamp(wide)));
      setMouth(T, 'O', 0.3 + 0.15 * clamp(wide));
      T.head.rotation.set(0, 0, 0); T.rig.position.set(Math.sin(t * 50) * 0.004, 0, 0);
      T.head.position.y = 1.34 + pulse(t, 0.35, 0.2) * 0.04;
      puffs.forEach(({ m, d, s }) => {
        const u = (t - 0.6 - d) / 1.1;
        if (u < 0 || u > 1) { m.visible = false; return; }
        m.visible = true;
        m.position.set(s * lerp(0.8, 0.22, easeOut(u)), 2.0 + Math.sin(u * 5 + d * 9) * 0.06 - u * 0.12, lerp(-0.6, 0.85, u));
        m.scale.setScalar(0.6 + u * 1.2); m.material.opacity = 0.5 * Math.sin(u * Math.PI);
      });
      lens.opacity = 0.92 * sr(t, 1.0, 1.8);
      const k = easeOut(t / 3);
      camOn(cam, [0.02, 1.86, lerp(3.2, 2.75, k)], [0, 1.82, 0], shake(t, 0.004));
    }, bloom: { strength: 0.3, threshold: 2.2 },
  };
}
// p03: Tobi bolts toward the camera side, whip pan + streaks
function p03() {
  const { scene } = kitchenScene({ night: true }); nightLights(scene, [0, 1.5, -1]);
  const fill = faceFill(scene, 0xa8c0ff, 3); fill.position.set(0.6, 2.3, 1.5);
  const T = makeTobi(); scene.add(T.root);
  const streakM = new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const streaks = []; const r = rng(4); const sg = new THREE.Group(); scene.add(sg);
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.8 + r() * 2.5, 0.015, 0.015), streakM); m.position.set((r() - 0.5) * 3, 0.5 + r() * 3, (r() - 0.5) * 2); sg.add(m); streaks.push(m); }
  const cam = camera(45);
  return {
    scene, camera: cam, update(t) {
      const go = clamp((t - 0.55) / 1.2);
      const pTobi = [lerp(0.2, 3.4, easeIn(go) * 0.4 + go * 0.6), 0, lerp(-1.2, 2.6, go)];
      T.root.position.set(...pTobi);
      T.root.rotation.y = go > 0 ? lerp(0, 0.85, clamp(go * 4)) : 0;
      if (t < 0.55) {
        // startled: snap squash
        const j = pulse(t, 0.1, 0.25); T.rig.scale.set(1 + j * 0.08, 1 - j * 0.1, 1); T.rig.position.y = j * 0.15;
        scaredFace(T, 1.35); setMouth(T, 'O', 0.7);
        T.armL.rotation.set(0, 0, -0.6 * j); T.armR.rotation.set(0, 0, 0.6 * j);
      } else {
        T.rig.scale.set(1, 1, 1); runCycle(T, t, 16, 1.1); T.armR.rotation.x = Math.sin(t * 16) * 0.85;
        scaredFace(T, 1.35); setMouth(T, 'O', 0.9);
      }
      // glasses jump on his face
      T.glasses.position.y = (t > 0.55 ? Math.abs(Math.sin(t * 16)) * 0.09 : pulse(t, 0.1, 0.25) * 0.12);
      T.glasses.rotation.z = Math.sin(t * 16) * 0.08 * (t > 0.55 ? 1 : 0);
      // whip pan: yaw hard right following him
      const w = easeIn(clamp((t - 0.7) / 0.6));
      const tgt = [lerp(0.2, 6.5, w), lerp(1.75, 1.4, w), lerp(-1.2, 3.5, w)];
      sg.position.set(lerp(0, 3, w), 0, lerp(0, 2.5, w));
      streakM.opacity = 0.55 * pulse(t, 0.75, 0.8);
      streaks.forEach((m, i) => { m.lookAt(cam.position); m.rotateY(Math.PI / 2); m.position.x += 0; });
      camOn(cam, [-0.2, 1.85, 3.9], tgt, shake(t, 0.01 + w * 0.03));
    }, bloom: { strength: 0.3, threshold: 2.2 },
  };
}
// p04: hallway run with shadow arm reaching along the wall
function p04() {
  const scene = nightScene(); makeHall(scene);
  moonRig(scene, { keyI: 0.8, hemiI: 0.6, rimPos: [0, 3, -10], rimI: 3.5 });
  const fill = faceFill(scene, 0xa8c0ff, 3); scene.add(fill);
  const wash = new THREE.PointLight(0x8fa8ff, 9, 9, 1.2); scene.add(wash);
  const T = makeTobi(); scene.add(T.root); const To = carryToaster(T);
  const shM = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.82, depthWrite: false });
  const arm = new THREE.Group(); arm.position.set(-1.47, 2.2, 0); scene.add(arm);
  const fore = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.32, 1), shM); arm.add(fore);
  const hand = new THREE.Group(); arm.add(hand);
  hand.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.6, 0.55), shM), 0, 0, 0.2)); hand.scale.setScalar(1.3);
  const fingers = [-0.16, -0.05, 0.06, 0.17].map((y, i) => { const f = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.05, 0.6 + (i % 2) * 0.12), shM); hand.add(f); f.position.set(0, y, 0.6); f.rotation.x = y * 1.2; return f; });
  const cam = camera(45);
  return {
    scene, camera: cam, update(t) {
      const tz = -9 + t * 2.2;
      T.root.position.set(0.15, 0, tz);
      runCycle(T, t, 14, 1.05); T.armR.rotation.set(-0.2 + Math.sin(t * 14) * 0.05, 0, 0.45);
      scaredFace(T, 1.3); setMouth(T, 'O', 0.8);
      T.head.rotation.set(0, Math.sin(t * 1.5) * 0.08 + pulse(t, 2.2, 0.5) * -0.5, 0); // glance back
      To.eyes.forEach(e => e.g.scale.set(1.3, 1.3, 1)); To.mouth.scale.y = 0.5 + Math.abs(Math.sin(t * 14)) * 0.8;
      fill.position.set(0.5, 2.3, tz + 2.2); wash.position.set(1.2, 2.8, tz - 3.5);
      // the arm stretches from far down the hall toward him (tip ~1.4 behind him)
      const base0 = -17, tip = tz - 0.9 - Math.max(0, 1.2 - t) * 1.5 + Math.sin(t * 3) * 0.2;
      const L = tip - base0; fore.scale.z = L; fore.position.z = base0 + L / 2;
      hand.position.z = tip; hand.rotation.x = Math.sin(t * 5) * 0.12;
      fingers.forEach((f, i) => f.rotation.x = (i - 1.5) * 0.18 + Math.sin(t * 6 + i) * 0.1);
      arm.position.y = 2.2 + Math.sin(t * 2) * 0.1;
      const k = clamp(t / 4);
      camOn(cam, [lerp(0.95, 0.85, k), 2.3, tz + 4.6 - k * 0.5], [-0.45, 1.8, tz - 1.0], shake(t, 0.025));
    },
  };
}
// p05: close-up of the toaster in his arms, shouting
function p05() {
  const scene = nightScene(); makeHall(scene);
  moonRig(scene, { keyI: 0.9, rimPos: [0, 3, -8] });
  const fill = faceFill(scene, 0xb8c8ff, 2.5); fill.position.set(0.3, 1.8, 2.2);
  const T = makeTobi(); at(T.root, 0, 0, -1); scene.add(T.root);
  const To = holdToaster(T, { y: 0.72, z: 0.58, s: 0.5, glow: 1.6 });
  const cam = camera(40);
  return {
    scene, camera: cam, update(t) {
      runCycle(T, t, 13, 0.35); T.armL.rotation.set(-0.75, 0, -0.28); T.armR.rotation.set(-0.75, 0, 0.28);
      scaredFace(T, 1.25); setMouth(T, 'O', 0.7);
      const sh = Math.sin(t * 57) * 0.03;
      To.rig.position.set(sh, Math.abs(Math.sin(t * 31)) * 0.04, 0); To.rig.rotation.z = Math.sin(t * 43) * 0.06;
      To.eyes.forEach((e, i) => { e.g.scale.set(1.35, 1.35 * (1 - 0.9 * blinkAmt(t, 3)), 1); e.pupil.scale.setScalar(0.55); e.pupil.position.x = Math.sin(t * 9 + i) * 0.02; });
      To.brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * -0.4; b.position.y = 1.0; });
      const talk = Math.abs(Math.sin(t * 17)) * (0.6 + 0.4 * Math.sin(t * 5.3));
      To.mouth.scale.set(0.9 + talk * 0.2, 0.4 + talk * 1.4, 1);
      const k = easeOut(t / 0.5);
      camOn(cam, [0.2, lerp(1.75, 1.5, k), lerp(3.6, 2.5, k) - 1], [0, 1.25, -0.4], shake(t, 0.02, 2));
    }, bloom: { strength: 0.3, threshold: 2.2 },
  };
}
// p06: flipping a dead light switch; only toaster glow on his face
function p06() {
  const scene = nightScene('#03050d', '#0a1024', 0x05080f, 5, 18); makeHall(scene);
  moonRig(scene, { keyI: 0.3, hemiI: 0.3, rimI: 1.6, rimPos: [-3, 3, -8] });
  const T = makeTobi(); at(T.root, 0.38, 0, -4.2); scene.add(T.root);
  const To = makeToaster({ envI: 0.1, rough: 0.4 }); To.root.scale.setScalar(0.42); at(To.root, -0.74, 0.86, 0.06); T.rig.add(To.root);
  T.armL.rotation.set(-0.25, 0, -0.45);
  const glowL = new THREE.PointLight(0xff8a3a, 2.5, 3, 1.5); scene.add(glowL);
  const plate = at(box(0.05, 0.42, 0.28, 0xe8e4d8, { r: 0.03 }), 1.52, 1.32, -4.2); scene.add(plate);
  const tog = new THREE.Group(); tog.position.set(1.49, 1.32, -4.2); scene.add(tog);
  tog.add(at(box(0.07, 0.14, 0.07, 0xffffff, { r: 0.02 }), -0.03, 0, 0));
  scene.add(at(sph(0.18, mat(0x30303a, { roughness: 0.3 }), 16), 0.4, 3.45, -4.2)); // dead bulb
  const cam = camera(42); const v = new THREE.Vector3();
  const flips = [0.55, 0.95, 1.55, 1.95];
  return {
    scene, camera: cam, update(t) {
      const up = flips.filter(f => t >= f).length % 2 === 1;
      tog.rotation.z = up ? 0.5 : -0.5;
      const reach = easeOut((t - 0.1) / 0.3);
      T.armR.rotation.set(0, 0, reach * (1.5 + (up ? 0.1 : -0.06)));
      T.head.rotation.set(-0.05, 0.45 * reach * (1 - sr(t, 2.2, 2.45)), 0);
      scaredFace(T, 1.2 + pulse(t, 0.6, 0.2) * 0.1 + pulse(t, 1.6, 0.2) * 0.1);
      T.eyes.forEach(e => e.pupil.position.x = t < 2.2 ? 0.035 : 0);
      setMouth(T, t > 2.3 ? 'O' : 'grin', t > 2.3 ? 0.55 : 0.25);
      T.rig.position.y = pulse(t, 0.55, 0.12) * 0.02 + pulse(t, 1.55, 0.12) * 0.02;
      To.slotGlow.forEach(m => m.emissiveIntensity = 3.5 + Math.sin(t * 9) * 0.3);
      To.root.getWorldPosition(v); glowL.position.set(v.x + 0.45, v.y + 0.75, v.z + 0.65);
      glowL.intensity = 2.5 + Math.sin(t * 9) * 0.3;
      const k = ease(t / 3);
      camOn(cam, [lerp(0.55, 0.6, k), lerp(1.75, 1.7, k), lerp(-0.4, -0.8, k)], [0.95, 1.5, -4.2]);
    }, bloom: { strength: 0.45, threshold: 1.6 },
  };
}
// p07a: low angle, running up narrow attic stairs
function p07a() {
  const scene = nightScene('#060a18', '#121a3a', 0x0a1028, 6, 20);
  const L = moonRig(scene, { keyPos: [2, 9, 4], keyI: 1.4, hemiI: 1.0, rimPos: [0, 6, -8], rimI: 3.0 });
  const N = 12, sh = 0.3, sd = 0.45;
  for (let i = 0; i < N; i++) { scene.add(at(box(1.4, sh, sd, [0x6e4a2e, 0x5f3f26][i % 2], { r: 0.03 }), 0, sh * i + sh / 2, -i * sd)); scene.add(at(box(1.42, 0.04, 0.08, 0x3a2414, { r: 0.01 }), 0, sh * (i + 1), -i * sd + sd / 2 - 0.04)); }
  for (const s of [-1, 1]) scene.add(at(box(0.2, 7, 8, 0x3e3a5e, { r: 0.04 }), s * 0.85, 2.5, -2.5));
  scene.add(at(box(1.6, 2.3, 0.1, glow(0x3a5ab8, 0.7), { r: 0.04 }), 0, N * sh + 1.15, -N * sd - 0.2)); // moonlit doorway at top
  const top = new THREE.PointLight(0xa0b8ff, 10, 8, 1.2); top.position.set(0, N * sh + 1.5, -N * sd + 0.5); scene.add(top);
  const fill = faceFill(scene, 0x9ab0ff, 7); fill.position.set(0.3, 1.6, 1.2); fill.distance = 9;
  const T = makeTobi(); scene.add(T.root); const To = carryToaster(T);
  const cam = camera(48);
  return {
    scene, camera: cam, update(t) {
      const s = clamp((t + 0.15) / 2.1) * (N - 3);
      T.root.position.set(0, s * sh, -s * sd + 0.2); T.root.rotation.y = Math.PI;
      runCycle(T, t, 15, 1.1); T.legL.rotation.x -= 0.4; T.legR.rotation.x -= 0.4; T.rig.rotation.x = 0.3;
      T.armR.rotation.set(-0.25, 0, 0.45);
      const k = easeOut(t / 2);
      camOn(cam, [0.15, lerp(0.45, 0.9, k), lerp(1.8, 1.0, k)], [0, s * sh + 1.6, -s * sd - 0.4], shake(t, 0.015));
    },
  };
}
// p07b: attic door slams toward camera, dust burst
function p07b() {
  const scene = nightScene('#060a18', '#121a3a', 0x0a1028, 6, 20);
  moonRig(scene, { keyPos: [2, 6, 5], keyI: 2.0, hemiI: 1.0, rimPos: [0, 4, -5], rimI: 2 });
  scene.add(at(box(6, 5, 0.25, 0x3e3a5e, { r: 0.04 }), 0, 2.5, -0.15));
  for (let i = -3; i <= 3; i++) scene.add(at(box(0.5, 0.1, 5, [0x6e4a2e, 0x5f3f26][(i + 3) % 2], { r: 0.03 }), i * 0.52, -0.05, 1.8));
  // dark doorway behind and door
  scene.add(at(box(1.3, 2.5, 0.05, 0x05070f), 0, 1.25, -0.01));
  scene.add(at(box(0.15, 2.7, 0.35, 0x543419, { r: 0.04 }), -0.74, 1.35, 0.05)); scene.add(at(box(0.15, 2.7, 0.35, 0x543419, { r: 0.04 }), 0.74, 1.35, 0.05)); scene.add(at(box(1.65, 0.15, 0.35, 0x543419, { r: 0.04 }), 0, 2.67, 0.05));
  const D = makeDoor(1.3, 2.5); at(D.pivot, -0.65, 0.0, 0.1); scene.add(D.pivot);
  const dustM = () => new THREE.MeshStandardMaterial({ color: 0xb8b0c8, transparent: true, opacity: 0, depthWrite: false, roughness: 1 });
  const dust = []; const r = rng(12);
  for (let i = 0; i < 26; i++) { const edge = r(); const p = edge < 0.4 ? [lerp(-0.65, 0.65, r()), 0.05, 0.2] : edge < 0.7 ? [-0.7, r() * 2.5, 0.2] : [0.7, r() * 2.5, 0.2]; const m = new THREE.Mesh(new THREE.SphereGeometry(0.08 + r() * 0.08, 10, 8), dustM()); scene.add(m); dust.push({ m, p, v: [(p[0]) * 1.2 + (r() - 0.5), r() * 0.8, 0.6 + r()] }); }
  const fill = faceFill(scene, 0x9ab0ff, 2); fill.position.set(0.5, 2, 2.5);
  const cam = camera(45);
  const ST = 0.55;
  return {
    scene, camera: cam, update(t) {
      const sw = t < ST ? lerp(1.75, 0, easeIn(t / ST)) : -Math.sin((t - ST) * 25) * 0.06 * Math.exp(-(t - ST) * 6);
      D.pivot.rotation.y = -sw;
      dust.forEach(({ m, p, v }) => { const u = (t - ST) / 1.2; if (u < 0 || u > 1) { m.visible = false; return; } m.visible = true; const e = easeOut(u); m.position.set(p[0] + v[0] * e, p[1] + v[1] * e, p[2] + v[2] * e); m.scale.setScalar(0.6 + u * 2.2); m.material.opacity = 0.5 * (1 - u); });
      const hit = t >= ST ? Math.exp(-(t - ST) * 7) : 0;
      camOn(cam, [0.35, 1.5, 3.3], [0, 1.3, 0], shake(t, 0.005 + hit * 0.12, 3));
    },
  };
}
// p07c: key turning hard in an old lock
function p07c() {
  const scene = nightScene('#060a18', '#121a3a', 0x0a1028, 3, 12);
  moonRig(scene, { keyPos: [-2, 4, 4], keyI: 1.0, hemiI: 0.5, rimPos: [2, 3, -2], rimI: 1.5 });
  const glowL = new THREE.PointLight(0xff8a3a, 2.2, 2.5, 1.5); glowL.position.set(0.3, -0.5, 1.0); scene.add(glowL);
  scene.add(at(box(3, 3, 0.12, 0x6b4426, { r: 0.04 }), 0, 0, -0.1));
  for (let i = 0; i < 5; i++) scene.add(at(box(0.05, 3, 0.03, 0x543419, { r: 0.01 }), -1.2 + i * 0.6, 0, -0.02));
  scene.add(at(box(0.55, 0.85, 0.08, mat(0xb08a3a, { metalness: 0.7, roughness: 0.35 }), { r: 0.06 }), 0, 0, 0));
  scene.add(at(cyl(0.05, 0.05, 0.02, 0x111111, 16), 0, 0.02, 0.05, Math.PI / 2));
  const key = new THREE.Group(); key.position.set(0, 0.02, 0.05); scene.add(key);
  const km = mat(0xc9a24a, { metalness: 0.8, roughness: 0.3 });
  key.add(at(cyl(0.025, 0.025, 0.35, km, 12), 0, 0, 0.17, Math.PI / 2));
  key.add(at(tor(0.11, 0.035, km), 0, 0, 0.42));
  const hand = new THREE.Group(); key.add(hand); hand.scale.setScalar(0.7); hand.position.set(0.12, -0.12, 0.2);
  hand.add(at(box(0.3, 0.24, 0.26, SKIN, { r: 0.09 }), 0.02, 0.02, 0.47));
  hand.add(at(box(0.09, 0.09, 0.2, SKIN, { r: 0.04 }), -0.17, 0.08, 0.5));
  hand.add(at(box(0.24, 0.3, 0.26, 0xffd21f, { r: 0.09 }), 0.25, -0.22, 0.6, 0, 0, 0.6));
  const cam = camera(40);
  return {
    scene, camera: cam, update(t) {
      // strain (stuck, jitter) then snap through to 90 degrees
      let a = t < 1.15 ? easeOut(t / 1.0) * 0.35 + Math.sin(t * 60) * 0.02 * sr(t, 0.3, 0.6) : lerp(0.35, Math.PI / 2, backOut((t - 1.15) / 0.15));
      if (t > 1.15) a += 0;
      key.rotation.z = -a;
      const hit = t >= 1.2 ? Math.exp(-(t - 1.2) * 8) : 0;
      camOn(cam, [-0.75, 0.35, 1.35], [0, 0.02, 0.2], shake(t, 0.004 + hit * 0.06 + sr(t, 0.4, 1.1) * 0.008, 6));
    },
  };
}
// p08: attic, Tobi slides down the door, panting
function p08() {
  const scene = nightScene('#070a18', '#151c3a', 0x0b1026, 8, 22);
  const A = makeAttic(scene); moonRig(scene, { keyI: 0.6, hemiI: 0.6, rimPos: [-2, 4, -2], rimI: 1.8 });
  const fill = faceFill(scene, 0xa8c0ff, 2.6); fill.position.set(0.4, 1.8, -0.8);
  const T = makeTobi(); at(T.root, 0, 0, -2.6); scene.add(T.root);
  const To = makeToaster({ envI: 0.2, rough: 0.35 }); To.root.scale.setScalar(0.42); scene.add(To.root);
  To.slotGlow.forEach(m => m.emissiveIntensity = 1.4);
  const cam = camera(45);
  return {
    scene, camera: cam, update(t) {
      const slide = easeIO(clamp(t / 1.6));
      T.root.position.y = -slide * (T.hipY - 0.12);
      T.legL.rotation.x = T.legR.rotation.x = -slide * (Math.PI / 2 - 0.2);
      T.legL.rotation.z = -0.15 * slide; T.legR.rotation.z = 0.15 * slide;
      const pant = Math.sin(t * 9);
      T.rig.scale.set(1 + pant * 0.025, 1 + pant * 0.035, 1 + pant * 0.04);
      T.head.rotation.set(-0.15 - pant * 0.04, 0, 0.05);
      setEyes(T, 'open', 0.8 + 0.1 * pant, 1.05); T.eyes.forEach(e => e.pupil.scale.setScalar(0.8));
      T.brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * -0.25; });
      setMouth(T, 'O', 0.55 + pant * 0.15);
      T.armL.rotation.set(-0.7 * slide, 0, -0.15); T.armR.rotation.set(-0.7 * slide, 0, 0.15);
      // toaster in lap
      To.root.position.set(0, T.root.position.y + T.hipY + 0.05, -2.6 + 0.2 + slide * 0.2);
      To.root.rotation.set(0, 0, Math.sin(t * 9) * 0.02);
      To.eyes.forEach(e => e.g.scale.set(1.2, 1.2 * (1 - 0.9 * blinkAmt(t, 1)), 1));
      A.dustUpdate(t);
      const k = t / 4;
      camOn(cam, [lerp(0.9, 0.7, k), lerp(1.7, 1.55, k), lerp(2.6, 1.9, k)], [0, 0.95, -2.5]);
    }, bloom: { strength: 0.35, threshold: 1.8 },
  };
}
// p09: the old radio wakes up
function p09() {
  const scene = nightScene('#070a18', '#151c3a', 0x0b1026, 6, 20);
  makeAttic(scene); moonRig(scene, { keyI: 1.2, hemiI: 0.7, keyPos: [2, 6, 6], rimPos: [-3, 4, -3] });
  const wf = faceFill(scene, 0xb8c8ff, 2.5); wf.position.set(-0.6, 2.2, 2.4);
  scene.add(at(box(1.6, 1.0, 1.0, 0xa8784a, { r: 0.05 }), 0.2, 0.5, 0.5));
  const Rd = makeRadio(); at(Rd.g, 0.2, 1.0, 0.55, 0, -0.15, 0); scene.add(Rd.g);
  const green = new THREE.PointLight(0x9fff6a, 0, 4, 1.5); green.position.set(0.5, 1.9, 1.6); scene.add(green);
  const cam = camera(40);
  return {
    scene, camera: cam, update(t) {
      const on = sr(t, 0.3, 0.8);
      const flick = t < 1.0 ? (Math.floor(t * 20) % 3 ? 1 : 0.3) : 1;
      Rd.dialM.emissiveIntensity = 1.6 * on * flick; green.intensity = 0.9 * on * flick;
      Rd.needle.rotation.z = lerp(1.0, -0.8, easeOut((t - 0.3) / 1.0)) + Math.sin(t * 23) * 0.04;
      const open = backOut((t - 1.0) / 0.3);
      Rd.eyes.forEach((g, i) => { g.scale.set(1, Math.max(0.02, open) * (1 - 0.9 * blinkAmt(t + 1, 5)), 1); });
      const talk = t > 1.6 ? Math.abs(Math.sin(t * 11)) * (0.6 + 0.4 * Math.sin(t * 3.1)) : 0;
      Rd.cloth.scale.set(1 + talk * 0.04, 1 + talk * 0.04, 1 + talk * 0.8);
      Rd.mouth.scale.set(1, 1 + talk * 4, 1);
      const jit = (Math.floor(t * 30) % 7 === 0) ? 0.02 : 0;
      Rd.g.position.set(0.2 + (noise(t * 40, 1) * 0.01) + jit, 1.0 + noise(t * 40, 2) * 0.005, 0.55);
      const k = easeOut(t / 4);
      camOn(cam, [lerp(0.6, 0.35, k), 1.7, lerp(4.0, 3.2, k)], [0.15, 1.45, 0.5]);
    }, bloom: { strength: 0.45, threshold: 1.6 },
  };
}
// p10: Tobi's face goes pale; slow push-in
function p10() {
  const scene = nightScene('#070a18', '#151c3a', 0x0b1026, 6, 20);
  const A = makeAttic(scene); moonRig(scene, { keyI: 0.8, hemiI: 0.6, rimPos: [-2, 4, -3], rimI: 2.4 });
  const fill = faceFill(scene, 0xb8c8ff, 2.8); fill.position.set(0.5, 2.0, 1.6);
  const T = makeTobi(); at(T.root, 0, 0, 0); scene.add(T.root);
  const pale = new THREE.Color(0x9eabc0); const skin = new THREE.Color(SKIN);
  const cam = camera(40);
  return {
    scene, camera: cam, update(t) {
      const p = sr(t, 0.4, 3.0);
      T.skinMat.color.copy(skin).lerp(pale, p * 0.85);
      setEyes(T, 'open', 1 + 0.25 * p, 1 + 0.15 * p); T.eyes.forEach(e => e.pupil.scale.setScalar(1 - 0.35 * p));
      T.brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * -0.3 * p; b.position.y = 0.8 + 0.06 * p; });
      setMouth(T, 'grin', 0.3 - 0.2 * p); T.mouth.scale.x = 1 - 0.4 * p;
      T.head.rotation.set(0, Math.sin(t * 0.5) * 0.05, 0); T.rig.position.x = Math.sin(t * 40) * 0.003 * p;
      A.dustUpdate(t);
      const k = t / 3.5;
      camOn(cam, [0.05, 1.85, lerp(2.6, 1.95, k)], [0, 1.8, 0]);
    },
  };
}
// p11: the door bangs, frost spreads, fingers slide under
function p11() {
  const scene = nightScene('#070a18', '#151c3a', 0x0b1026, 8, 22);
  const A = makeAttic(scene); moonRig(scene, { keyI: 0.9, hemiI: 0.6, rimPos: [-2, 4, 1] });
  const fill = faceFill(scene, 0xa8c0ff, 3); fill.position.set(0.3, 1.6, -0.5);
  A.door.pivot.position.y = 0.16;
  const frostM = mat(0xeef7ff, { roughness: 0.9, emissive: 0xaed8ff, emissiveIntensity: 0.35 });
  const frost = []; const r = rng(21);
  for (let i = 0; i < 70; i++) { const a = (r() - 0.5) * Math.PI * 0.9, d = r() * 2.4; const m = new THREE.Mesh(new THREE.CircleGeometry(0.06 + r() * 0.1, 10), frostM); m.rotation.x = -Math.PI / 2; m.position.set(Math.sin(a) * d * 0.9, 0.012 + r() * 0.004, -2.95 + Math.cos(a) * d * 0.6); scene.add(m); frost.push({ m, t0: 0.5 + d * 0.9 }); }
  const fM = mat(0x05060c, { roughness: 1 });
  const fingers = [-0.35, -0.12, 0.12, 0.35].map((x, i) => { const f = at(box(0.07, 0.06, 0.9, fM, { r: 0.03 }), x, 0.06, -3.4, 0, (x) * 0.4, 0); scene.add(f); return f; });
  const cam = camera(45);
  return {
    scene, camera: cam, update(t) {
      const bang = pulse(t, 0.6, 0.18) + pulse(t, 1.6, 0.18);
      A.door.d.scale.set(1 + bang * 0.03, 1 + bang * 0.03, 1 + bang * 2.5);
      A.door.d.position.z = bang * 0.12;
      frost.forEach(({ m, t0 }) => { const k = backOut((t - t0) / 0.25); m.visible = k > 0.01; m.scale.setScalar(Math.max(0.01, k)); });
      fingers.forEach((f, i) => { const u = easeOut((t - 1.9 - i * 0.08) / 0.8); f.position.z = -3.4 + u * 0.85 + Math.sin(t * 6 + i) * 0.03 * u; });
      const hit = Math.max(...[0.6, 1.6].map(b => (t >= b ? Math.exp(-(t - b) * 7) : 0)));
      const k = t / 3;
      camOn(cam, [0.4, lerp(1.5, 1.35, k), lerp(2.0, 1.5, k)], [0, 0.9, -3.0], shake(t, 0.004 + hit * 0.08, 4));
    }, bloom: { strength: 0.35, threshold: 1.8 },
  };
}
// p12: round window, huge moon; Tobi and toaster turn to look
function p12() {
  const scene = nightScene('#070a18', '#151c3a', 0x0b1026, 8, 22);
  const A = makeAttic(scene, { win: [-1.2, 2.7, -3.05], winR: 1.0, beamI: 8 });
  moonRig(scene, { keyI: 0.8, hemiI: 0.6, keyPos: [-2, 5, -2], rimPos: [-1.2, 3, -3], rimI: 1.6 });
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.78, 48), glow(0xfff3c8, 1.3)); moon.position.set(-1.05, 2.78, -3.0); scene.add(moon);
  for (const [x, y, s] of [[-1.25, 2.6, 0.12], [-0.85, 3.0, 0.09], [-1.0, 2.55, 0.06]]) { const c = new THREE.Mesh(new THREE.CircleGeometry(s, 20), mat(0xd8cc9c, { emissive: 0xc8bc8c, emissiveIntensity: 1.6 })); c.position.set(x, y, -2.99); scene.add(c); }
  const fill = faceFill(scene, 0xa8c0ff, 4); fill.position.set(0.8, 2.4, 0.4);
  const T = makeTobi(); at(T.root, 0.35, 0, -2.0, 0, 0.1, 0); scene.add(T.root);
  const To = holdToaster(T, { y: 0.72, z: 0.55, s: 0.45 });
  const cam = camera(45);
  return {
    scene, camera: cam, update(t) {
      const turn = easeOut((t - 0.5) / 0.45);
      T.head.rotation.set(-0.22 * turn, -0.85 * turn, 0);
      T.eyes.forEach(e => e.pupil.position.set(-0.03 * turn, 0.02 * turn, e.pupil.position.z));
      setEyes(T, 'open', 1.15 + 0.1 * pulse(t, 0.9, 0.3), 1.1); setMouth(T, 'O', 0.45);
      const tturn = easeOut((t - 0.9) / 0.4);
      To.rig.rotation.set(0, -0.7 * tturn, 0.05 * tturn); To.rig.position.y = pulse(t, 0.9, 0.25) * 0.08;
      To.eyes.forEach(e => { e.pupil.position.set(-0.05 * tturn, 0.05 * tturn, e.pupil.position.z); e.g.scale.y = 1 - 0.9 * blinkAmt(t, 4); });
      T.rig.position.y = Math.sin(t * 6) * 0.01;
      A.dustUpdate(t);
      const k = ease(t / 3);
      camOn(cam, [lerp(0.7, 0.4, k), 2.15, lerp(2.6, 2.0, k)], [lerp(0.0, -0.3, k), 2.3, -2.4]);
    }, bloom: { strength: 0.45, threshold: 1.8 },
  };
}
// rooftop scene base
export function rooftopScene(o = {}) {
  const scene = nightScene('#060a1c', '#1c2a5c', 0x101a40, 12, 40);
  roofSkyline(scene, 10, 5, -12, o.winI ?? 1.8);
  const md = moonDisc(scene, 3.5, 9.5, -38, 4.2); if (o.moonI != null) md.material.emissiveIntensity = o.moonI;
  const L = moonRig(scene, { key: 0xb0c4ff, keyI: 1.7, keyPos: [4, 9, -8], rimPos: [3, 6, -10], rimI: 3.5, target: [0, 3, 0], shadow: 8 });
  return { scene, L };
}
// p13a: side-view leap across the gap between roofs
function p13a() {
  const { scene } = rooftopScene();
  for (const [x, w] of [[-3.0, 4.2], [2.6, 4.0]]) { scene.add(at(box(w, 3, 3, 0x232a55, { r: 0.08 }), x, 1.5, 0)); tiledRoof(scene, x, 3.05, 0, w, 3); scene.add(at(box(0.6, 0.5, 0.05, glow(0xffd27a, 1.6), { r: 0.03 }), x, 1.6, 1.52)); }
  scene.add(at(box(0.5, 1.1, 0.5, 0x5a2a2a, { r: 0.05 }), 3.6, 3.6, -0.8));
  const fill = faceFill(scene, 0xa8c0ff, 3);
  const T = makeTobi(); scene.add(T.root); const To = carryToaster(T);
  const cam = camera(45);
  return {
    scene, camera: cam, update(t) {
      // run (0-0.8), leap (0.8-1.55), land squash, keep running
      const x = 4.2 - t * 3.4;
      let y = 3.1;
      const jt = (t - 0.78) / 0.72;
      if (jt > 0 && jt < 1) y += Math.sin(jt * Math.PI) * 0.9;
      T.root.position.set(x, y, 0.2); T.root.rotation.y = -Math.PI / 2;
      runCycle(T, t, 16, 1.0);
      if (jt > 0 && jt < 1) { T.legL.rotation.x = -1.1; T.legR.rotation.x = 0.6; T.armL.rotation.x = -2.2; T.rig.position.y = 0; T.rig.rotation.x = 0.35; }
      const land = pulse(t, 1.5, 0.15); T.rig.scale.set(1 + land * 0.12, 1 - land * 0.18, 1);
      T.armR.rotation.set(-0.25, 0, 0.45);
      scaredFace(T, 1.25); setMouth(T, 'O', 0.8);
      fill.position.set(x - 1, y + 2, 2);
      camOn(cam, [x * 0.8 - 0.5, 4.4, 7.4], [x * 0.85 - 0.6, 4.0, 0], shake(t, 0.02));
    },
  };
}
// p13b: slides down a sloped roof toward the camera, then jumps
function p13b() {
  const { scene } = rooftopScene();
  const slope = 0.5;
  const roof = tiledRoof(scene, 0, 2.6, -2.0, 3.2, 6, 0x2c3266, slope);
  scene.add(at(box(3.2, 3.5, 5, 0x1e2448, { r: 0.05 }), 0, 0.6, -2.6));
  const fill = faceFill(scene, 0xa8c0ff, 3.2);
  const T = makeTobi(); scene.add(T.root); const To = carryToaster(T);
  const sparkM = glow(0xbfd0ff, 2.5); const sparks = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), sparkM); scene.add(m); sparks.push(m); }
  const cam = camera(45);
  const along = u => { const d = lerp(-2.6, 2.7, u); return [0, 2.65 + 0.12 - Math.sin(slope) * d, -2.0 + Math.cos(slope) * d]; };
  return {
    scene, camera: cam, update(t) {
      const u = clamp(t / 1.45);
      let p = along(easeIn(u) * 0.5 + u * 0.5);
      const jt = (t - 1.45) / 1.0;
      if (jt > 0) { const e = along(1); p = [0, e[1] + Math.sin(clamp(jt) * Math.PI * 0.8) * 1.6 - Math.max(0, jt - 0.8) * 2, e[2] + jt * 2.5]; }
      T.root.position.set(...p);
      if (jt <= 0) {
        T.rig.rotation.x = -slope * 0.8; T.legL.rotation.x = T.legR.rotation.x = -0.6; T.legL.rotation.z = -0.25; T.legR.rotation.z = 0.25;
        T.armL.rotation.set(-0.4, 0, -1.3 + Math.sin(t * 9) * 0.2); T.rig.position.y = Math.sin(t * 30) * 0.02;
      } else {
        T.rig.rotation.x = 0.2; T.legL.rotation.set(-1.3, 0, 0); T.legR.rotation.set(0.4, 0, 0); T.armL.rotation.set(-2.6, 0, -0.3);
      }
      T.armR.rotation.set(-0.25, 0, 0.45);
      scaredFace(T, 1.3); setMouth(T, 'O', 0.9); T.glasses.position.y = Math.abs(Math.sin(t * 20)) * 0.04;
      sparks.forEach((m, i) => { const a = (t * 3 + i / 10) % 1; m.visible = jt < 0; m.position.set(p[0] + (i % 2 ? 0.25 : -0.25) + Math.sin(i * 7) * 0.2 * a, p[1] + a * 0.5 - 0.05, p[2] - a * 0.7); m.scale.setScalar(1 - a); });
      fill.position.set(0.8, p[1] + 2.2, p[2] + 2.2);
      const k = easeOut(t / 0.6);
      camOn(cam, [1.2, lerp(3.4, 2.6, k) + Math.max(0, jt) * 0.8, 5.2 + Math.max(0, jt) * 1.5], [p[0] * 0.5, p[1] + 0.9, p[2] - 0.8], shake(t, 0.025));
    },
  };
}
// p14: monster crawls over the tiles toward a low camera
function p14() {
  const { scene } = rooftopScene();
  tiledRoof(scene, 0, 2.0, -2, 6, 12);
  scene.add(at(box(6, 2.0, 12, 0x1e2448), 0, 0.9, -2));
  const C = makeCrawler(); C.g.scale.setScalar(1.3); scene.add(C.g);
  const eyeL = new THREE.PointLight(0xcfe6ff, 1.2, 3, 1.5); C.head.add(eyeL); eyeL.position.set(0, 0, 0.6);
  const cam = camera(50);
  return {
    scene, camera: cam, update(t) {
      const z = -6.5 + easeIn(clamp(t / 3.5)) * 1.5 + t * 1.6;
      C.g.position.set(Math.sin(t * 2.3) * 0.3, 2.0 + Math.abs(Math.sin(t * 9)) * 0.1, z);
      C.g.rotation.set(0, Math.sin(t * 2.3) * 0.25, Math.sin(t * 9) * 0.05);
      C.animate(t, 9 + t * 1.5);
      C.head.rotation.set(-0.15 + Math.sin(t * 4) * 0.05, Math.sin(t * 3.1) * 0.3, Math.sin(t * 5) * 0.25 + (pulse(t, 1.8, 0.2) * 0.8));
      const bl = t > 2.6 && t < 2.72 ? 0.08 : 1; C.eyes.forEach(e => e.scale.y = 0.7 * bl);
      camOn(cam, [0.3, 2.35, 3.4], [C.g.position.x * 0.7, 3.25, z], shake(t, 0.01 + t * 0.006));
    }, bloom: { strength: 0.5, threshold: 1.6 },
  };
}
// p15: at the roof edge by a chimney; idea gleam
function p15() {
  const { scene } = rooftopScene();
  tiledRoof(scene, 0, 2.6, -1.5, 5, 5); scene.add(at(box(5, 3, 5, 0x1e2448), 0, 1.1, -1.5));
  const chim = grp(at(box(0.8, 1.6, 0.8, 0x6a2e2e, { r: 0.05 }), 0, 0.8, 0), at(box(0.95, 0.15, 0.95, 0x4a1e1e, { r: 0.04 }), 0, 1.65, 0)); at(chim, -1.25, 2.65, -0.4); scene.add(chim);
  const fill = faceFill(scene, 0xa8c0ff, 3); fill.position.set(0.5, 4.6, 1.6);
  const T = makeTobi(); at(T.root, 0, 2.65, 0.4); scene.add(T.root);
  const To = holdToaster(T, { y: 0.7, z: 0.55, s: 0.46 });
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), glow(0xffffff, 6)); star.scale.set(1, 1, 0.2); T.glasses.add(star); star.position.set(0.28, 0.68, 0.03);
  const cam = camera(45);
  return {
    scene, camera: cam, update(t) {
      const pant = Math.sin(t * 9) * (1 - sr(t, 2.5, 3.5) * 0.6);
      T.rig.scale.set(1 + pant * 0.025, 1 + pant * 0.035, 1 + pant * 0.04);
      T.rig.position.y = pulse(t, 0, 0.25) * -0.08; // skid stop
      const down = sr(t, 0.6, 0.9) * (1 - sr(t, 2.3, 2.5));
      T.head.rotation.set(0.42 * down - 0.05, 0, 0);
      T.eyes.forEach(e => e.pupil.position.set(0, -0.035 * down, e.pupil.position.z));
      setEyes(T, 'open', 1.05 + 0.2 * pulse(t, 2.9, 0.4), 1.05);
      setMouth(T, t > 3.0 ? 'grin' : 'O', t > 3.0 ? 0.6 + sr(t, 3.0, 3.3) * 0.5 : 0.5 + pant * 0.15);
      T.brows.forEach((b, i) => { b.rotation.z = t > 3.0 ? (i ? 1 : -1) * 0.25 : (i ? -1 : 1) * -0.2; b.position.y = t > 3.0 ? 0.76 : 0.84; });
      // toaster gulps then looks up at him
      const g = pulse(t, 1.6, 0.35);
      To.rig.scale.set(1 + g * 0.12, 1 - g * 0.2, 1 + g * 0.08);
      const lookUp = sr(t, 1.95, 2.15);
      To.eyes.forEach(e => { e.pupil.position.set(0, 0.07 * lookUp, e.pupil.position.z); e.g.scale.set(1.2, 1.2 * (1 - 0.9 * pulse(t, 1.6, 0.25)), 1); });
      To.mouth.scale.y = 0.4 + g * 0.8;
      const gl = pulse(t, 3.0, 0.45); star.scale.set(gl * 1.6, gl * 1.6, 0.2); star.rotation.z = t * 3; star.visible = gl > 0.01;
      const k = ease(t / 4);
      camOn(cam, [lerp(1.2, 0.8, k), 4.15, lerp(3.4, 2.6, k)], [-0.2, 3.85, 0]);
    }, bloom: { strength: 0.55, threshold: 1.6 },
  };
}
// p16: Tobi turns to face the monster, toaster glows bright
function p16() {
  const { scene } = rooftopScene();
  tiledRoof(scene, 0, 2.6, -4, 5, 11); scene.add(at(box(5, 3, 11, 0x1e2448), 0, 1.1, -4));
  const S = makeShade(3.4); at(S.g, -1.4, 2.65, -0.4, 0, 0.5, 0); scene.add(S.g);
  const T = makeTobi(); at(T.root, 0.9, 2.65, 0); scene.add(T.root);
  const To = holdToaster(T, { y: 0.78, z: 0.62, s: 0.46, glow: 1.0 });
  const warm = new THREE.PointLight(0xff8a3a, 0, 4, 1.5); scene.add(warm);
  const fill = faceFill(scene, 0x8fa8ff, 1.4);
  const cam = camera(55); const v = new THREE.Vector3();
  const target = -Math.PI / 2 + 0.15;
  return {
    scene, camera: cam, update(t) {
      const tt = Math.min(t, 3.5);
      const turn = backOut((tt - 0.3) / 0.4);
      T.root.rotation.y = lerp(-0.2, target, turn);
      T.rig.position.y = pulse(tt, 0.3, 0.3) * 0.12;
      const push = easeOut((tt - 0.9) / 0.4);
      T.armL.rotation.set(-0.75 - 0.75 * push, 0, -0.28); T.armR.rotation.set(-0.75 - 0.75 * push, 0, 0.28);
      To.root.position.set(0, 0.78 + push * 0.45, 0.62 + push * 0.35);
      const g = sr(tt, 1.4, 3.2);
      To.slotGlow.forEach(m => m.emissiveIntensity = 1 + g * 7);
      To.eyes.forEach(e => e.g.scale.set(1.1, 1.1 * (1 - 0.3 * g), 1)); To.brows.forEach((b, i) => b.rotation.z = (i ? 1 : -1) * 0.35 * g);
      To.root.getWorldPosition(v); warm.position.set(v.x + 0.3, v.y + 0.8, v.z + 0.2); warm.intensity = g * 9 + Math.sin(tt * 13) * 0.4 * g;
      fill.position.set(-0.5, 4.6, 2.5);
      setEyes(T, 'open', 0.9, 1.05); T.eyes.forEach(e => e.pupil.scale.setScalar(1));
      T.brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * 0.4 * push; b.position.y = 0.76; });
      setMouth(T, 'grin', 0.35 + push * 0.3); T.mouth.scale.x = 0.8;
      S.head.rotation.z = Math.sin(tt * 0.9) * 0.08; S.g.position.y = 2.65 + Math.sin(tt * 1.2) * 0.04;
      const bl = tt > 2.2 && tt < 2.32 ? 0.08 : 1; S.eyes.forEach(e => e.scale.y = 0.7 * bl);
      const k = easeOut(tt / 0.6), c = ease(tt / 3.5);
      camOn(cam, [lerp(-1.8, -1.5, k), lerp(4.3, 4.1, k), lerp(7.0, 5.8, k) - c * 0.4], [0.1, 4.4, -0.2]);
    }, bloom: { strength: 0.55, threshold: 1.6 },
  };
}

export const PART2 = { p02, p03, p04, p05, p06, p07a, p07b, p07c, p08, p09, p10, p11, p12, p13a, p13b, p14, p15, p16 };
export { easeOut, easeIn, backOut, pulse, shake, add3 };
