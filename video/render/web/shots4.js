// Part 3 "Lights On": shots q02..q18 (happy ending).
import {
  THREE, at, box, sph, cyl, tor, grp, mat, glow, noShadow, lights, camera, look, lerpV, lerp, ease, easeIO, sr, clamp, rng, noise,
  makeTobi, makeToaster, makeMom, makeTeacher, makeMailman, makePerson, makeHouse, makeTree, setEyes, setMouth, blinkAmt, idle, sit, cookieGeo, SKIN, renderer,
} from './lib.js';
import { base, kitchenScene, makeTable, blinkEyes } from './shots.js';
import {
  nightScene, moonRig, faceFill, holdToaster, makeShade, makeRadio, roofSkyline, tiledRoof, moonDisc, camOn, rooftopScene, scaredFace,
  easeOut, easeIn, backOut, pulse, shake,
} from './shots3.js';

const TAU = Math.PI * 2;

// ---------- helpers ----------
export function makeGrandma(o = {}) {
  const G = makePerson({
    skin: 0xf2c9a2, shirt: 0xc06a8e, sleeve: 0xc06a8e, pants: 0x6a5a92, pantsH: 0.42, pantsFlare: 0.22, legColor: 0xf2c9a2, shoes: 0x5a3a2a,
    hair: 'bun', hairColor: 0xc9c9d2, browColor: 0xb0b0ba, glasses: 'round', glassesColor: 0x8a6a3a, flare: 0.1,
    hs: 0.95, bodyH: 0.74, bodyW: 0.9, legH: 0.52, armLen: 0.58, mouthW: 0.36, seed: 11, ...o,
  });
  const P = G.P, front = P.bodyD / 2;
  // cardigan opening (blouse strip), buttons, pockets
  G.torso.add(at(box(0.2, P.bodyH * 0.95, 0.04, 0xfff3e4, { r: 0.02 }), 0, 0.14 + P.bodyH / 2, front * (1 + P.flare * 0.15) + 0.01, -P.flare * 0.2));
  for (let i = 0; i < 3; i++) G.torso.add(at(sph(0.035, 0xffe9a8, 10), 0.13, 0.14 + P.bodyH * (0.78 - i * 0.25), front * (1 + P.flare * (0.1 + i * 0.15)) + 0.03));
  for (const s of [-1, 1]) G.torso.add(at(box(0.22, 0.16, 0.04, 0xa8557a, { r: 0.03 }), s * 0.27, 0.32, front * (1 + P.flare * 0.5) + 0.02, -P.flare * 0.3));
  return G;
}
export function cookiePlate(n = 6) {
  const g = new THREE.Group();
  g.add(at(cyl(0.55, 0.45, 0.06, 0xffffff, 32), 0, 0.03, 0));
  const r = rng(5);
  for (let i = 0; i < n; i++) {
    const c = new THREE.Mesh(cookieGeo([]), mat(0xe0a050, { roughness: 0.75 })); c.castShadow = true; c.scale.setScalar(0.75);
    const a = i / n * TAU; at(c, i < n - 1 ? Math.cos(a) * 0.22 : 0, 0.09 + (i === n - 1 ? 0.05 : 0), i < n - 1 ? Math.sin(a) * 0.22 : 0, -Math.PI / 2 + (r() - 0.5) * 0.2, 0, r() * 3);
    for (let k = 0; k < 4; k++) c.add(at(box(0.06, 0.06, 0.04, 0x4a2512, { r: 0.015 }), Math.cos(k * 1.7) * 0.15, Math.sin(k * 1.7) * 0.15, 0.05));
    g.add(c);
  }
  return g;
}
function warmNightLights(scene, o = {}) {
  return moonRig(scene, { keyI: 1.8, hemiI: 1.0, sky: 0x6a80c8, ground: 0x2a2440, ...o });
}
function wink(eye, t, at_, d = 0.4) { const w = pulse(t, at_, d); eye.g.scale.y = Math.max(0.06, 1 - w * 1.2); }
function sparkleField(scene, n, box_, seed = 3) {
  const r = rng(seed); const cols = [0xffd27a, 0xfff0c0, 0xffa860];
  return Array.from({ length: n }, (_, i) => {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.03 + r() * 0.04), (() => { const g = mat(cols[i % 3], { emissive: cols[i % 3], emissiveIntensity: 4 }); return g; })());
    scene.add(m);
    return { m, x: box_[0] + r() * box_[3], z: box_[2] + r() * box_[5], y0: box_[1] + r() * box_[4], sp: 0.3 + r() * 0.5, ph: r() * 10 };
  });
}
function streetLamp(scene, x, z) {
  scene.add(at(cyl(0.07, 0.09, 2.8, 0x3a3f66, 10), x, 1.4, z));
  scene.add(at(box(0.5, 0.08, 0.08, 0x3a3f66, { r: 0.03 }), x, 2.8, z));
  const bm = mat(0xfff2c0, { emissive: 0xffd88a, emissiveIntensity: 0 });
  scene.add(at(sph(0.2, bm, 16), x, 2.95, z));
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.03, z); scene.add(pool);
  return { bm, pool };
}
function nightStreet(scene, o = {}) {
  scene.add(at(box(60, 0.2, 60, 0x2e5a3a, { r: 0.05 }), 0, -0.1, -10));
  scene.add(at(box(3.4, 0.06, 60, 0x3a3f5a, { r: 0.02 }), 0, 0.02, -10));
  for (const s of [-1, 1]) scene.add(at(box(1.3, 0.14, 60, 0x8a8aa0, { r: 0.04 }), s * 2.35, 0.07, -10));
  const winMats = [];
  const pal = [[0xff8fb8, 0x7b5cff], [0x7fd8ff, 0xff5a5a], [0xffd23f, 0x3fb4a5], [0xb79bff, 0xff8a3d]];
  let k = 0;
  for (let z = -2; z > -36; z -= 6.5) for (const s of [-1, 1]) {
    const [w, rf] = pal[k++ % 4]; const h = makeHouse(4.0, 3.2, 3.4, w, rf); at(h, s * 6, 0, z, 0, -s * Math.PI / 2, 0); scene.add(h);
    const wm = mat(0xffd27a, { emissive: 0xffc060, emissiveIntensity: o.win ?? 1.2 }); winMats.push(wm);
    for (const dz of [-1.2, 1.2]) scene.add(at(box(0.08, 0.8, 0.8, wm, { r: 0.03 }), s * 3.98, 2.0, z + dz));
  }
  return winMats;
}

// ================= shots =================
// readable moonlit shade: blue-grey body + cool rim light from behind
function moonlitShade(scene, S, pos = [1.5, 7, -7]) {
  S.darkM.color.set(0x323a5e); S.darkM.roughness = 0.6; S.darkM.emissive.set(0x0a0f22); S.darkM.emissiveIntensity = 1;
  const front = new THREE.PointLight(0x9fb8ff, 3.5, 9, 1.2); front.position.set(S.g.position.x + 1.5, S.g.position.y + 3, S.g.position.z + 3); scene.add(front);
  const rim = new THREE.DirectionalLight(0xbcd4ff, 4.5); rim.position.set(...pos); rim.target.position.set(0, 3, 0); scene.add(rim); scene.add(rim.target);
  return rim;
}
// q01: dark roof standoff (town lights OFF), slow push-in
function q01() {
  const { scene } = rooftopScene({ winI: 0, moonI: 0.7 });
  tiledRoof(scene, 0, 2.6, -4, 5, 11); scene.add(at(box(5, 3, 11, 0x1e2448), 0, 1.1, -4));
  const S = makeShade(3.4); at(S.g, -1.4, 2.65, -0.4, 0, 0.5, 0); scene.add(S.g); moonlitShade(scene, S, [-3, 7, -6]);
  const T = makeTobi(); at(T.root, 0.9, 2.65, 0); scene.add(T.root);
  const To = holdToaster(T, { y: 1.23, z: 0.97, s: 0.46, glow: 1.0 });
  T.armL.rotation.set(-1.5, 0, -0.28); T.armR.rotation.set(-1.5, 0, 0.28);
  const warm = new THREE.PointLight(0xff8a3a, 0, 4, 1.5); scene.add(warm);
  const fill = faceFill(scene, 0x8fa8ff, 2.2); fill.position.set(-0.5, 4.6, 2.5);
  const cam = camera(55); const v = new THREE.Vector3();
  T.root.rotation.y = -Math.PI / 2 + 0.55;
  return {
    scene, camera: cam, update(t) {
      const g = 0.75 + 0.25 * Math.sin(t * 2.2);
      To.slotGlow.forEach(m => m.emissiveIntensity = 2 + g * 4);
      To.eyes.forEach(e => e.g.scale.set(1.1, 0.85, 1)); To.brows.forEach((b, i) => b.rotation.z = (i ? 1 : -1) * 0.3);
      To.root.getWorldPosition(v); warm.position.set(v.x + 0.3, v.y + 0.8, v.z + 0.4); warm.intensity = 5 + g * 3;
      setEyes(T, 'open', 0.9, 1.05);
      T.brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * 0.35; b.position.y = 0.76; });
      setMouth(T, 'grin', 0.5); T.mouth.scale.x = 0.8;
      S.head.rotation.z = Math.sin(t * 0.9) * 0.08; S.g.position.y = 2.65 + Math.sin(t * 1.2) * 0.04;
      const bl = t > 2.2 && t < 2.32 ? 0.08 : 1; S.eyes.forEach(e => e.scale.y = 0.7 * bl);
      const c = ease(t / 3.5);
      camOn(cam, [lerp(-1.2, -0.9, c), lerp(4.2, 4.0, c), lerp(6.6, 5.6, c)], [0.0, 4.3, -0.2]);
    }, bloom: { strength: 0.45, threshold: 1.8 },
  };
}

// q02: monster rises to full height, eyes flare
function q02() {
  const { scene } = rooftopScene({ winI: 0, moonI: 0.7 });
  tiledRoof(scene, 0, 2.6, -1.5, 6, 7); scene.add(at(box(6, 3, 7, 0x1e2448), 0, 1.1, -1.5));
  const S = makeShade(1.5); at(S.g, 0, 2.65, -2.2); scene.add(S.g); moonlitShade(scene, S, [2, 8, -9]);
  const eyeM = S.eyes[0].material;
  const eyeL = new THREE.PointLight(0xcfe6ff, 0, 5, 1.5); S.head.add(eyeL); eyeL.position.set(0, 0.45, 0.6);
  const front = faceFill(scene, 0x8fa8ff, 6); front.position.set(0.5, 4.5, 2.5);
  const cam = camera(55);
  return {
    scene, camera: cam, update(t) {
      const rise = easeIO(clamp(t / 2.2));
      S.setH(lerp(1.4, 4.6, rise));
      S.head.rotation.z = Math.sin(t * 1.3) * 0.05;
      S.arms.rotation.z = 0;
      const flare = backOut((t - 2.1) / 0.3);
      eyeM.emissiveIntensity = 4 + 10 * clamp(flare); S.eyes.forEach(e => e.scale.set(1.25 * (1 + 0.4 * flare), 0.7 * (1 + 0.3 * flare), 0.3));
      eyeL.intensity = 1 + 5 * clamp(flare);
      const k = easeOut(t / 3);
      camOn(cam, [0.5, 2.85, lerp(5.2, 4.4, k)], [0, lerp(4.2, 5.6, rise), -2.2], shake(t, 0.004 + pulse(t, 2.1, 0.4) * 0.05));
    }, bloom: { strength: 0.35, threshold: 2.0 },
  };
}
// q03: embarrassed shrug holding up the toaster
function q03() {
  const { scene } = rooftopScene();
  tiledRoof(scene, 0, 2.6, -1.5, 6, 7); scene.add(at(box(6, 3, 7, 0x1e2448), 0, 1.1, -1.5));
  const fill = faceFill(scene, 0xffd8b0, 3.5); fill.position.set(0.6, 4.8, 2.5);
  const T = makeTobi(); at(T.root, 0, 2.65, 0); scene.add(T.root);
  const To = holdToaster(T, { y: 0.55, z: 0.55, s: 0.45, glow: 1.5 });
  const cam = camera(45);
  return {
    scene, camera: cam, update(t) {
      const up = backOut((t - 0.3) / 0.4);
      To.root.position.set(0, 0.55 + 0.12 * up, 0.55 + 0.1 * up);
      T.armL.rotation.set(-0.75 - 0.15 * up, 0, -0.28); T.armR.rotation.set(-0.75 - 0.15 * up, 0, 0.28);
      const shrug = pulse(t, 0.9, 0.7) + pulse(t, 1.9, 0.6) * 0.7;
      T.armL.position.y = T.armR.position.y = T.hipY + 0.14 + 0.7 - 0.1 + shrug * 0.1;
      T.head.rotation.set(-0.05, 0.1, 0.22 * ease(t / 0.8) + Math.sin(t * 3) * 0.03);
      blinkEyes(T, t, 1.0);
      T.brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * -0.3; b.position.y = 0.86 + shrug * 0.04; });
      setMouth(T, 'grin', 0.5); T.mouth.rotation.z = 0.12;
      T.cheeks.forEach(c => c.scale.setScalar(0.01));
      To.eyes.forEach(e => { e.pupil.position.x = 0.04; e.g.scale.y = 0.85 * (1 - 0.9 * blinkAmt(t, 2)); });
      To.mouth.scale.y = 0.4; To.mouth.rotation.z = -0.15;
      const k = ease(t / 3);
      camOn(cam, [0.3, 4.1, lerp(3.9, 3.4, k)], [0, 4.0, 0]);
    }, bloom: { strength: 0.35, threshold: 2.0 },
  };
}
// q04: toaster close-up, determined
function q04() {
  const { scene } = rooftopScene();
  const fill = faceFill(scene, 0xa8c0ff, 2.5); fill.position.set(0.3, 1.8, 2.2);
  const To = makeToaster({ envI: 0.15, rough: 0.35 }); scene.add(To.root);
  scene.add(at(box(2.5, 0.2, 2, 0x2c3266, { r: 0.04 }), 0, -0.1, 0));
  const warm = new THREE.PointLight(0xff8a3a, 0, 3, 1.5); warm.position.set(0, 1.5, 0.4); scene.add(warm);
  const cam = camera(40);
  return {
    scene, camera: cam, update(t) {
      const g = sr(t, 0.2, 1.2);
      To.slotGlow.forEach(m => m.emissiveIntensity = 1 + 2.5 * g + Math.sin(t * 11) * 0.2 * g);
      warm.intensity = 1.5 * g;
      const nar = easeOut((t - 0.8) / 0.3);
      To.eyes.forEach((e, i) => { e.g.scale.set(1.05, 1 - 0.45 * nar, 1); e.pupil.position.set(0, -0.02 * nar, e.pupil.position.z); });
      To.brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * 0.45 * nar; b.position.y = 0.92 - 0.1 * nar; });
      To.mouth.scale.set(1 - 0.35 * nar, 0.7 - 0.4 * nar, 1);
      To.rig.position.y = pulse(t, 0.8, 0.25) * 0.05; To.rig.scale.set(1 - pulse(t, 0.8, 0.25) * 0.04, 1 + pulse(t, 0.8, 0.25) * 0.05, 1);
      const k = easeOut(t / 3);
      camOn(cam, [0, 0.8, lerp(4.4, 3.6, k)], [0, 0.7, 0]);
    }, bloom: { strength: 0.5, threshold: 1.6 },
  };
}
// q05: push-in on Tobi's face, glint in glasses
function q05() {
  const { scene } = rooftopScene();
  const fill = faceFill(scene, 0xffc898, 3.2); fill.position.set(0.3, 2.4, 1.6);
  const T = makeTobi(); scene.add(T.root);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 8 })); star.scale.set(1, 1, 0.2); T.glasses.add(star); star.position.set(0.3, 0.7, 0.04);
  const cam = camera(40);
  return {
    scene, camera: cam, update(t) {
      setEyes(T, 'open', 0.9, 1.05); T.brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * 0.3; b.position.y = 0.77; });
      setMouth(T, 'grin', 0.45 + sr(t, 1.0, 1.4) * 0.5); T.mouth.rotation.z = 0.06;
      const gl = pulse(t, 0.9, 0.5); star.scale.set(gl * 1.6, gl * 1.6, 0.2); star.rotation.z = t * 4; star.visible = gl > 0.01;
      camOn(cam, [0.05, 1.85, lerp(3.0, 2.3, t / 2)], [0, 1.8, 0]);
    }, bloom: { strength: 0.6, threshold: 1.5 },
  };
}
// q06: toaster overhead like a torch, low angle, moon behind
function q06() {
  const scene = nightScene('#060a1c', '#1c2a5c', 0x101a40, 12, 60);
  roofSkyline(scene, 10, 8, -14, 0);
  moonDisc(scene, 0, 24, -40, 7).material.emissiveIntensity = 0.7;
  moonRig(scene, { keyI: 1.4, rimPos: [0, 8, -10], rimI: 3.5, target: [0, 3, 0] });
  tiledRoof(scene, 0, 2.6, -1, 5, 6); scene.add(at(box(5, 3, 6, 0x1e2448), 0, 1.1, -1));
  const T = makeTobi(); at(T.root, 0, 2.65, 0); scene.add(T.root);
  const To = makeToaster({ envI: 0.15, rough: 0.35 }); To.root.scale.setScalar(0.45); T.rig.add(To.root); at(To.root, 0, 2.58, 0);
  const warm = new THREE.PointLight(0xff9a40, 0, 8, 1.3); scene.add(warm);
  const cam = camera(50); const v = new THREE.Vector3();
  return {
    scene, camera: cam, update(t) {
      const raise = backOut((t - 0.1) / 0.45);
      T.armL.rotation.set(0, 0, -lerp(0.1, 2.75, raise)); T.armR.rotation.set(0, 0, lerp(0.1, 2.75, raise));
      To.root.position.y = lerp(1.0, 2.58, clamp(raise));
      const g = sr(t, 0.4, 1.4);
      To.slotGlow.forEach(m => m.emissiveIntensity = 1 + 3.5 * g + Math.sin(t * 13) * 0.3 * g);
      To.root.getWorldPosition(v); warm.position.set(v.x, v.y - 0.6, v.z + 1.4); warm.intensity = 5 * g;
      setEyes(T, 'closed'); T.closed.forEach((c, i) => c.rotation.z = (i ? 1 : -1) * 0.2);
      setMouth(T, 'O', 1.0 + Math.sin(t * 18) * 0.12 * g); T.mouthO.scale.set(1.2, 1.6, 0.3);
      T.head.rotation.x = -0.25;
      T.rig.position.y = pulse(t, 0.3, 0.3) * 0.15; T.rig.scale.set(1, 1 + pulse(t, 0.3, 0.3) * 0.05, 1);
      To.eyes.forEach(e => e.g.scale.set(1.2, 1.2, 1)); To.mouth.scale.y = 1.2;
      camOn(cam, [0.2, 3.0, 4.2], [0, 5.0, 0], shake(t, 0.006 + g * 0.01));
    }, bloom: { strength: 0.4, threshold: 1.9 },
  };
}
// q07a: streetlamps blink on one by one
function q07a() {
  const scene = nightScene('#0a1030', '#26306a', 0x1a2250, 10, 40);
  moonRig(scene, { keyI: 1.2, hemiI: 1.0 });
  nightStreet(scene, { win: 0.4 });
  const lamps = [];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) lamps.push({ L: streetLamp(scene, s * 2.75, -2 - i * 5), on: 0.05 + i * 0.11 + (s > 0 ? 0.05 : 0) });
  const cam = camera(50);
  return {
    scene, camera: cam, update(t) {
      lamps.forEach(({ L, on }) => { const k = backOut((t - on) / 0.12); L.bm.emissiveIntensity = 5 * clamp(k) + (k > 1 ? 1 : 0); L.pool.material.opacity = 0.35 * clamp(k); });
      camOn(cam, [0.4, 1.9, lerp(5.5, 4.8, t)], [0, 2.0, -12]);
    }, bloom: { strength: 0.7, threshold: 1.4 },
  };
}
// q07b: blocky car, headlights flare on
function q07b() {
  const scene = nightScene('#0a1030', '#26306a', 0x1a2250, 10, 40);
  moonRig(scene, { keyI: 1.2, hemiI: 1.0, keyPos: [5, 7, 6] });
  nightStreet(scene, { win: 0.8 });
  const car = new THREE.Group(); at(car, 0, 0, -1, 0, 0.5, 0); scene.add(car);
  car.add(at(box(1.7, 0.6, 3.0, 0xe83a4a, { r: 0.22 }), 0, 0.6, 0));
  car.add(at(box(1.45, 0.6, 1.6, 0xe83a4a, { r: 0.2 }), 0, 1.15, -0.2));
  car.add(at(box(1.35, 0.42, 0.05, mat(0x9fd8ff, { emissive: 0x3a6a9a, emissiveIntensity: 0.4, roughness: 0.15 }), { r: 0.04 }), 0, 1.18, 0.6, -0.25));
  for (const x of [-0.85, 0.85]) for (const z of [-1, 1]) car.add(at(cyl(0.32, 0.32, 0.25, 0x222230, 20), x, 0.32, z, 0, 0, Math.PI / 2));
  car.add(at(box(1.5, 0.14, 0.1, 0xd0d0e0, { r: 0.05 }), 0, 0.38, 1.52));
  const hm = mat(0xfff8e0, { emissive: 0xfff0c0, emissiveIntensity: 0 });
  const beamM = new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  for (const x of [-0.55, 0.55]) {
    car.add(at(cyl(0.16, 0.16, 0.08, hm, 20), x, 0.68, 1.5, Math.PI / 2));
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.9, 5, 24, 1, true), beamM); b.rotation.x = -Math.PI / 2; b.position.set(x, 0.6, 1.5 + 2.5); car.add(b);
  }
  const hl = new THREE.SpotLight(0xfff0c0, 0, 12, 0.5, 0.5, 1.2); hl.position.set(0, 0.7, 1.6); car.add(hl); car.add(hl.target); hl.target.position.set(0, 0, 6);
  const cam = camera(48);
  return {
    scene, camera: cam, update(t) {
      const on = backOut((t - 0.25) / 0.15);
      hm.emissiveIntensity = 5 * clamp(on) + (on > 1 ? (on - 1) * 8 : 0); beamM.opacity = 0.05 * clamp(on); hl.intensity = 12 * clamp(on);
      car.position.y = pulse(t, 0.25, 0.2) * 0.05;
      camOn(cam, [3.6, 1.6, lerp(3.6, 3.2, t)], [0, 0.8, -0.4]);
    }, bloom: { strength: 0.5, threshold: 1.4 },
  };
}
// q07c: fridge door swings open, light pours out
function q07c() {
  const { scene } = kitchenScene({ night: true });
  moonRig(scene, { keyI: 1.0, hemiI: 0.9 });
  const fr = new THREE.Group(); at(fr, 0.2, 0, -1.4); scene.add(fr);
  fr.add(at(box(1.5, 3.4, 1.2, 0xb4f0d6, { r: 0.15 }), 0, 1.7, 0));
  fr.add(at(box(1.3, 3.1, 0.06, mat(0xfff6e0, { emissive: 0xfff0c8, emissiveIntensity: 1.9 }), { r: 0.02 }), 0, 1.7, 0.6));
  for (const y of [0.9, 1.7, 2.5]) fr.add(at(box(1.2, 0.05, 0.5, 0xffffff, { r: 0.02 }), 0, y, 0.35));
  [[0xff4f6d, -0.3, 1.05], [0x3fcf7a, 0.2, 1.05], [0xffd23f, -0.1, 1.85], [0x7fd8ff, 0.3, 2.65]].forEach(([c, x, y]) => fr.add(at(box(0.25, 0.32, 0.25, c, { r: 0.06 }), x, y, 0.4)));
  const door = new THREE.Group(); door.position.set(0.75, 0, 0.62); fr.add(door);
  door.add(at(box(1.5, 3.4, 0.14, 0xb4f0d6, { r: 0.08 }), -0.75, 1.7, 0.07));
  door.add(at(box(0.08, 0.9, 0.12, 0xffffff, { r: 0.03 }), -1.35, 2.3, 0.18));
  const beamM = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 4), beamM); beam.position.set(0.2, 1.6, 0.8); scene.add(beam);
  const sl = new THREE.PointLight(0xfff0c8, 0, 8, 1.3); sl.position.set(0.2, 1.8, 1.2); scene.add(sl);
  const cam = camera(48);
  return {
    scene, camera: cam, update(t) {
      const o = easeOut((t - 0.1) / 0.45);
      door.rotation.y = o * 1.9;
      beamM.opacity = 0.035 * o; sl.intensity = 3 * o;
      camOn(cam, [-1.6, 1.9, 4.6], [0.4, 1.6, -1.2]);
    }, bloom: { strength: 0.25, threshold: 1.8 },
  };
}
// q08: the old radio in a window, happy
function q08() {
  const scene = nightScene('#0a1030', '#26306a', 0x1a2250, 10, 40);
  moonRig(scene, { keyI: 1.4, hemiI: 1.0, keyPos: [3, 6, 6] });
  scene.add(at(box(6, 6, 0.3, 0x7fd8ff, { r: 0.05 }), 0, 1.5, -0.3)); // house wall (we cut a hole by framing a dark inset)
  scene.add(at(box(2.0, 1.7, 0.05, mat(0x3a2a20, { emissive: 0xffb060, emissiveIntensity: 0.5 }), { r: 0.02 }), 0, 1.5, -0.13));
  scene.add(at(box(2.3, 0.18, 0.5, 0xffffff, { r: 0.05 }), 0, 0.6, 0.0));
  for (const x of [-1.08, 1.08]) scene.add(at(box(0.16, 1.9, 0.25, 0xffffff, { r: 0.05 }), x, 1.5, -0.05));
  scene.add(at(box(2.3, 0.16, 0.25, 0xffffff, { r: 0.05 }), 0, 2.42, -0.05));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.7), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false })); glass.position.set(0, 1.5, 0.12); scene.add(glass);
  const Rd = makeRadio(); Rd.g.scale.setScalar(0.85); at(Rd.g, 0, 0.69, -0.05); scene.add(Rd.g);
  Rd.mouth.visible = false;
  const smile = tor(0.13, 0.025, 0x2a1408, Math.PI); smile.rotation.z = Math.PI; smile.position.set(0, -0.12, 0.04); Rd.cloth.add(smile);
  const inside = new THREE.PointLight(0xffb060, 3, 4, 1.5); inside.position.set(0, 1.8, -0.6); scene.add(inside);
  const green = new THREE.PointLight(0x9fff6a, 1.0, 2.5, 1.5); green.position.set(0.4, 1.4, 0.8); scene.add(green);
  const cam = camera(42);
  return {
    scene, camera: cam, update(t) {
      Rd.dialM.emissiveIntensity = 1.8 + Math.sin(t * 6) * 0.2;
      Rd.needle.rotation.z = Math.sin(t * 2) * 0.5;
      Rd.eyes.forEach(g => g.scale.y = (1 - 0.9 * blinkAmt(t + 0.5, 5)));
      const bob = Math.abs(Math.sin(t * 6)) * 0.03; Rd.g.position.y = 0.69 + bob;
      Rd.cloth.scale.set(1, 1, 1 + Math.abs(Math.sin(t * 9)) * 0.6);
      Rd.g.rotation.z = Math.sin(t * 3) * 0.04;
      camOn(cam, [0.3, 1.5, lerp(4.6, 4.1, ease(t / 3))], [0, 1.4, 0]);
    }, bloom: { strength: 0.4, threshold: 1.8 },
  };
}
// q09: monster lunges, fingers reaching
function makeLunger() {
  const darkM = mat(0x161a30, { roughness: 1 });
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  body.add(at(box(0.7, 2.8, 0.45, darkM, { r: 0.22 }), 0, 1.4, 0));
  const head = new THREE.Group(); head.position.y = 2.95; body.add(head);
  head.add(at(box(0.66, 0.8, 0.52, darkM, { r: 0.26, seg: 4 }), 0, 0.38, 0));
  const eyeM = mat(0xe6f6ff, { emissive: 0xe6f6ff, emissiveIntensity: 6 });
  const eyes = [-1, 1].map(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 10), eyeM); e.scale.set(1.3, 0.7, 0.3); at(e, s * 0.15, 0.45, 0.26); head.add(e); return e; });
  const arms = [-1, 1].map(s => {
    const sh = new THREE.Group(); sh.position.set(s * 0.45, 2.7, 0); body.add(sh);
    sh.add(at(box(0.16, 2.2, 0.16, darkM, { r: 0.07 }), 0, -1.1, 0));
    const hand = new THREE.Group(); hand.position.y = -2.25; sh.add(hand);
    hand.add(at(box(0.32, 0.3, 0.12, darkM, { r: 0.05 }), 0, 0, 0));
    const fingers = [-0.12, -0.04, 0.04, 0.12].map((x, i) => { const f = new THREE.Group(); f.position.set(x, -0.14, 0); hand.add(f); f.add(at(box(0.05, 0.55 + (i % 2) * 0.12, 0.05, darkM, { r: 0.02 }), 0, -0.3, 0)); return f; });
    return { sh, hand, fingers, s };
  });
  return { g, body, head, eyes, arms };
}
function q09() {
  const { scene } = rooftopScene();
  tiledRoof(scene, 0, 2.6, -2, 6, 9); scene.add(at(box(6, 3, 9, 0x1e2448), 0, 1.1, -2));
  const M = makeLunger(); at(M.g, 0, 2.65, -4.5); scene.add(M.g);
  const fill = faceFill(scene, 0x9ab0ff, 5); fill.position.set(0, 4.5, 1.5);
  const cam = camera(62);
  return {
    scene, camera: cam, update(t) {
      const l = easeIn(clamp((t - 0.2) / 0.9));
      M.g.position.z = -4.5 + l * 2.2;
      M.body.rotation.x = 0.55 * l;
      M.arms.forEach(({ sh, hand, fingers, s }) => {
        sh.rotation.set(-lerp(0.2, 1.55, l) + Math.sin(t * 7 + s) * 0.08, 0, s * lerp(0.1, -0.25, l));
        hand.rotation.x = -0.3 * l;
        fingers.forEach((f, i) => f.rotation.set(-0.4 * l + Math.sin(t * 12 + i) * 0.1, 0, (i - 1.5) * 0.25 * l));
      });
      M.eyes.forEach(e => e.scale.set(1.3 + l * 0.3, 0.7, 0.3));
      M.head.rotation.set(-0.3 * l, 0, Math.sin(t * 4) * 0.1);
      camOn(cam, [0.15, 3.5, 3.4], [0, 4.6, -3], shake(t, 0.01 + l * 0.04));
    }, bloom: { strength: 0.6, threshold: 1.5 },
  };
}
// q10: whole town flashes orange-white
function q10() {
  const scene = nightScene('#0a1030', '#26306a', 0x1a2250, 20, 80);
  moonRig(scene, { keyI: 1.2, hemiI: 1.0, shadow: 20 });
  moonDisc(scene, 8, 20, -70, 5);
  scene.add(at(box(80, 0.2, 80, 0x2e5a3a, { r: 0.05 }), 0, -0.1, -15));
  const winM = mat(0xffd27a, { emissive: 0xffc060, emissiveIntensity: 0 });
  const pal = [[0xff8fb8, 0x7b5cff], [0x7fd8ff, 0xff5a5a], [0xffd23f, 0x3fb4a5], [0xb79bff, 0xff8a3d]];
  const r = rng(9); const bulbs = mat(0xfff2c0, { emissive: 0xffd88a, emissiveIntensity: 0.5 });
  for (let i = -4; i <= 4; i++) for (let j = 0; j < 6; j++) {
    if ((i === 0)) continue;
    const x = i * 5 + (r() - 0.5), z = -4 - j * 6, h = 2.6 + r() * 1.5, [w, rf] = pal[(i + j + 8) % 4];
    const hs = makeHouse(3.4, h, 3, w, rf); at(hs, x, 0, z); scene.add(hs);
    for (const dx of [-0.8, 0.8]) scene.add(at(box(0.6, 0.6, 0.05, winM, { r: 0.03 }), x + dx, h * 0.62, z + 1.56));
    if (j % 2 === 0) scene.add(at(sph(0.18, bulbs, 10), x + 2.3, 2.8, z + 2.4));
  }
  scene.add(at(box(3.4, 0.06, 80, 0x3a3f5a), 0, 0.02, -15));
  const hemiBoost = new THREE.HemisphereLight(0xffd8a0, 0xffa060, 0); scene.add(hemiBoost);
  const cam = camera(55);
  return {
    scene, camera: cam, update(t) {
      const f = sr(t, 0.4, 0.85) * (1 - 0.25 * sr(t, 1.1, 1.9));
      winM.emissiveIntensity = 7 * f; bulbs.emissiveIntensity = 8 * f; winM.color.setHex(f > 0.02 ? 0xffd27a : 0x2a2a3a);
      hemiBoost.intensity = 1.6 * f;
      renderer.toneMappingExposure = 1 + 0.35 * f;
      camOn(cam, [0, lerp(15, 14, t / 2), lerp(14, 12.5, t / 2)], [0, 0, -16]);
    }, bloom: { strength: 0.9, threshold: 1.3, radius: 0.6 },
  };
}
// q11: monster shrinks, flickers, bursts into dark cubes
function q11() {
  const { scene } = rooftopScene();
  tiledRoof(scene, 0, 2.6, -1.5, 6, 7); scene.add(at(box(6, 3, 7, 0x1e2448), 0, 1.1, -1.5));
  const warm = new THREE.PointLight(0xffa860, 6, 10, 1.3); warm.position.set(0.5, 4.5, 3); scene.add(warm);
  const S = makeShade(3.8); at(S.g, 0, 2.65, -2); scene.add(S.g);
  const cubes = []; const r = rng(42); const darkM = mat(0x0a0c18, { roughness: 0.9 });
  const sparkM = mat(0xe6f6ff, { emissive: 0xe6f6ff, emissiveIntensity: 5 });
  for (let i = 0; i < 70; i++) { const s = 0.1 + r() * 0.18; const m = box(s, s, s, i % 9 === 0 ? sparkM : darkM, { r: s * 0.2, seg: 1 }); scene.add(m); cubes.push({ m, v: new THREE.Vector3((r() - 0.5) * 5, 1 + r() * 4, (r() - 0.5) * 4 + 1), sp: (r() - 0.5) * 12, y0: 0.3 + r() * 2 }); }
  const BT = 1.5;
  const cam = camera(50);
  return {
    scene, camera: cam, update(t) {
      const sh = 1 - 0.6 * easeIn(clamp(t / BT));
      S.g.scale.set(sh * (1 + Math.sin(t * 30) * 0.03), sh, sh);
      S.g.visible = t < BT && !(t > 0.7 && Math.floor(t * 20) % 3 === 0);
      S.eyes.forEach(e => e.scale.set(1.25, 0.7 * (Math.floor(t * 17) % 4 ? 1 : 0.1), 0.3));
      cubes.forEach(({ m, v, sp, y0 }) => {
        const u = t - BT; if (u < 0) { m.visible = false; return; }
        m.visible = true;
        m.position.set(v.x * u, 2.65 + y0 * sh * 0.6 + v.y * u - 4.9 * u * u, -2 + v.z * u);
        if (m.position.y < 2.7) m.position.y = 2.7;
        m.rotation.set(sp * u, sp * u * 0.7, 0); m.scale.setScalar(Math.max(0.01, 1 - u / 1.5));
      });
      camOn(cam, [0.3, 3.8, 5.0], [0, 4.2, -2], shake(t, 0.004 + pulse(t, BT, 0.4) * 0.06));
    }, bloom: { strength: 0.5, threshold: 1.6 },
  };
}
// q12: sparkles settle on the roof; a small silhouette in warm light
function q12() {
  const { scene } = rooftopScene();
  tiledRoof(scene, 0, 2.6, -2, 8, 10); scene.add(at(box(8, 3, 10, 0x1e2448), 0, 1.1, -2));
  const G = makeGrandma(); at(G.root, 0.4, 2.65, -3.2); scene.add(G.root);
  G.root.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.22); } });
  const halo = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40), new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.set(0.4, 3.9, -3.6); scene.add(halo);
  const back = new THREE.PointLight(0xffb060, 14, 6, 1.4); back.position.set(0.4, 3.8, -4.2); scene.add(back);
  const sp = sparkleField(scene, 60, [-2.5, 3.0, -4.5, 5, 3, 5]);
  const cam = camera(50);
  return {
    scene, camera: cam, update(t) {
      sp.forEach(s => { const y = Math.max(2.72, s.y0 + 1.2 - t * s.sp); s.m.position.set(s.x + Math.sin(t * 2 + s.ph) * 0.1 * (y > 2.75 ? 1 : 0), y, s.z); s.m.rotation.y = t * 3 + s.ph; s.m.material.emissiveIntensity = y > 2.75 ? 4 : 2 + Math.sin(t * 6 + s.ph); });
      halo.material.opacity = 0.4 + 0.15 * Math.sin(t * 2);
      camOn(cam, [0.2, 3.6, lerp(5.5, 4.8, ease(t / 3))], [0.3, 3.5, -3]);
    }, bloom: { strength: 0.7, threshold: 1.4 },
  };
}
// roof scene lit warmly for Grandma
function warmRoof() {
  const { scene } = rooftopScene();
  tiledRoof(scene, 0, 2.6, -1.5, 6, 7); scene.add(at(box(6, 3, 7, 0x1e2448), 0, 1.1, -1.5));
  const warm = faceFill(scene, 0xffc890, 6); warm.position.set(0.8, 4.6, 2.2); warm.distance = 8;
  const sp = sparkleField(scene, 30, [-2, 3.0, -3, 4, 3, 3], 8);
  return { scene, sp };
}
// q13: Grandma reveal, medium close-up
function q13() {
  const { scene, sp } = warmRoof();
  const G = makeGrandma(); at(G.root, 0, 2.65, 0); scene.add(G.root);
  const cam = camera(42);
  return {
    scene, camera: cam, update(t) {
      idle(G, t, { amp: 0.6 });
      setMouth(G, 'grin', 0.65 + sr(t, 0.8, 1.4) * 0.35);
      G.head.rotation.z = 0.12 * ease(t / 1.5) + Math.sin(t * 1.2) * 0.03;
      G.armL.rotation.set(-0.5, 0, 0.25); G.armR.rotation.set(-0.5, 0, -0.25);
      sp.forEach(s => { s.m.position.set(s.x + Math.sin(t + s.ph) * 0.2, s.y0 + Math.sin(t * 0.8 + s.ph) * 0.3, s.z); s.m.rotation.y = t * 2 + s.ph; });
      camOn(cam, [0.15, 4.25, lerp(4.0, 3.5, ease(t / 3))], [0, 4.2, 0]);
    }, bloom: { strength: 0.5, threshold: 1.6 },
  };
}
// q14: Grandma brushes dust off her cardigan and winks
function q14() {
  const { scene, sp } = warmRoof();
  const G = makeGrandma(); at(G.root, 0, 2.65, 0); scene.add(G.root);
  const dust = []; const r = rng(4);
  for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05 + r() * 0.05, 8, 6), new THREE.MeshStandardMaterial({ color: 0xb8b0a8, transparent: true, opacity: 0, depthWrite: false })); scene.add(m); dust.push({ m, t0: 0.3 + (i % 3) * 0.4 + r() * 0.2, v: [(r() - 0.2) * 1.2, r() * 0.6, 0.4 + r() * 0.5], y: 3.6 + r() * 0.4 }); }
  const cam = camera(42);
  return {
    scene, camera: cam, update(t) {
      idle(G, t, { amp: 0.5, blink: false });
      const brushing = t < 1.6;
      const b = Math.sin(t * 14);
      G.armR.rotation.set(brushing ? -1.0 : -0.4, 0, brushing ? -0.9 + b * 0.35 : -0.2);
      G.armL.rotation.set(-0.3, 0, 0.15);
      G.head.rotation.x = brushing ? 0.25 : 0.0; G.head.rotation.z = brushing ? 0 : 0.1 * sr(t, 1.6, 2.0);
      dust.forEach(({ m, t0, v, y }) => { const u = (t - t0) / 0.8; if (u < 0 || u > 1) { m.visible = false; return; } m.visible = true; m.position.set(0.25 + v[0] * u, y + v[1] * u, 0.4 + v[2] * u); m.scale.setScalar(0.6 + u * 1.5); m.material.opacity = 0.5 * (1 - u); });
      setEyes(G, 'open'); blinkEyes(G, t + 0.4, 1);
      if (t > 1.9) wink(G.eyes[1], t, 2.0, 0.55);
      G.brows[1].position.y = 0.8 - 0.06 * pulse(t, 2.0, 0.55);
      setMouth(G, 'grin', brushing ? 0.5 : 0.7 + 0.4 * sr(t, 1.9, 2.2)); G.mouth.rotation.z = t > 1.9 ? 0.12 : 0;
      sp.forEach(s => { s.m.position.set(s.x + Math.sin(t + s.ph) * 0.2, s.y0 + Math.sin(t * 0.8 + s.ph) * 0.3, s.z); });
      camOn(cam, [0.15, 4.25, 3.8], [0, 4.15, 0]);
    }, bloom: { strength: 0.5, threshold: 1.6 },
  };
}
export function morningKitchen(o = {}) {
  const { scene, K } = kitchenScene({ wall: 0xffd2b0 });
  scene.background.dispose?.();
  lights(scene, { key: 0xffe2b0, keyI: 3.4, keyPos: [-6, 8, 6], target: [0, 1, -1], sky: 0xfff0d8, ground: 0xf0c8a0, hemiI: 1.3, rim: 0xfff0c8, rimI: 1.6, ...o });
  return { scene, K };
}
// q15: smug toaster pops a slice of toast
function q15() {
  const { scene, K } = morningKitchen();
  const To = makeToaster({ envI: 0.45, rough: 0.3 }); at(To.root, 0, K.topY, -3.3); scene.add(To.root);
  const cam = camera(42);
  return {
    scene, camera: cam, update(t) {
      To.eyes.forEach((e, i) => { e.g.scale.set(1, 0.6, 1); e.pupil.position.set(0.03, -0.02, e.pupil.position.z); });
      To.brows[0].rotation.z = -0.1; To.brows[0].position.y = 0.88; To.brows[1].rotation.z = -0.35; To.brows[1].position.y = 0.97 + pulse(t, 0.35, 0.4) * 0.05;
      To.mouth.scale.set(1.1, 0.7, 1); To.mouth.rotation.z = 0.18;
      const u = t - 0.4;
      const br = To.breads[0];
      if (u < 0) { br.position.set(0, 1.12, -0.16); br.rotation.set(0, 0, 0); }
      else { const y = 1.12 + 5.0 * u - 4.9 * u * u * 0.9; br.position.set(0.15 * u, y, -0.16 + 0.5 * u); br.rotation.set(u * 6, 0, u * 3); }
      const pop = pulse(t, 0.4, 0.2); To.rig.scale.set(1 + pop * 0.08, 1 - pop * 0.1, 1);
      camOn(cam, [0.1, 2.5, -0.3], [0, lerp(2.2, 2.6, sr(t, 0.4, 1.0)), -3.3]);
    }, bloom: { strength: 0.25, threshold: 2.2 },
  };
}
// q16: Mom, teacher and floating mailman clap in the morning kitchen
function q16() {
  const { scene } = morningKitchen();
  const cast = [[makeMom(), -1.5, 0], [makeTeacher(), 0.02, 0], [makeMailman(), 1.55, 0.18]];
  cast.forEach(([R, x, y]) => { at(R.root, x, y, -1.3, 0, -x * 0.12, 0); scene.add(R.root); });
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.set(1.55, 0.01, -1.3); scene.add(blob);
  const cam = camera(48);
  return {
    scene, camera: cam, update(t) {
      cast.forEach(([R, x, y], i) => {
        const f = 9 + i * 0.6, ph = i;
        const c = Math.abs(Math.sin(t * f + ph));
        R.rig.position.y = Math.abs(Math.sin(t * f * 0.5 + ph)) * 0.06;
        R.armL.rotation.set(-1.15, 0, 0.25 + c * 0.45); R.armR.rotation.set(-1.15, 0, -0.25 - c * 0.45);
        setEyes(R, 'happy'); setMouth(R, 'grin', 1.6 + Math.sin(t * 6 + i) * 0.2);
        R.head.rotation.z = Math.sin(t * 2 + i) * 0.08;
      });
      cast[2][0].root.position.y = 0.18 + Math.sin(t * 2.5) * 0.04;
      camOn(cam, [lerp(-0.3, 0.3, easeIO(t / 3.5)), 2.3, 6.2], [0, 2.0, -1.3]);
    },
  };
}
// table scene for q17 / q18
function tableScene() {
  const { scene, K } = morningKitchen();
  makeTable(scene, 0, -0.6, 1.05);
  const T = makeTobi(); at(T.root, -0.75, 0, -1.45); sit(T, 0.6); scene.add(T.root);
  const G = makeGrandma(); at(G.root, 0.75, 0, -1.45); sit(G, 0.6); scene.add(G.root);
  const To = makeToaster({ envI: 0.45, rough: 0.3 }); To.root.scale.setScalar(0.55); at(To.root, 0.05, 1.11, -0.75, 0, 0, 0); scene.add(To.root);
  const plate = cookiePlate(6); at(plate, -0.05, 1.11, 0.0); scene.add(plate);
  return { scene, T, G, To };
}
// q17: everyone happy at the table
function q17() {
  const { scene, T, G, To } = tableScene();
  const cam = camera(45);
  return {
    scene, camera: cam, update(t) {
      [T, G].forEach((R, i) => {
        idle(R, t, { amp: 0.6 });
        R.rig.position.y = Math.abs(Math.sin(t * 5 + i)) * 0.04;
        R.armL.rotation.set(-1.1, 0, 0.1); R.armR.rotation.set(-1.1, 0, -0.1);
        setMouth(R, 'grin', 1.3 + Math.sin(t * 4 + i) * 0.15);
      });
      if (t > 1.6 && t < 2.6) setEyes(T, 'happy'); else setEyes(T, 'open');
      T.head.rotation.y = 0.2 + Math.sin(t) * 0.05; G.head.rotation.y = -0.2;
      To.eyes.forEach(e => { e.g.scale.y = 1 - 0.9 * blinkAmt(t, 3); e.pupil.position.x = Math.sin(t * 1.5) * 0.04; });
      To.mouth.scale.y = 1.2; To.rig.position.y = Math.abs(Math.sin(t * 5)) * 0.04;
      camOn(cam, [lerp(-0.25, 0.25, easeIO(t / 3.5)), 2.4, 4.6], [0, 1.6, -0.8]);
    },
  };
}
// q18: Grandma winks at the camera, toaster looks away guiltily
function q18() {
  const { scene, T, G, To } = tableScene();
  const crumbs = []; for (let i = 0; i < 5; i++) { const c = box(0.05, 0.03, 0.05, 0xc98a3c, { r: 0.01 }); at(c, 0.5 + i * 0.07, 1.12, -0.35 + (i % 2) * 0.08); scene.add(c); }
  const sweat = sph(0.06, mat(0x9fe0ff, { roughness: 0.1 }), 12); sweat.scale.y = 1.4; To.rig.add(sweat);
  const cam = camera(42);
  return {
    scene, camera: cam, update(t) {
      idle(G, t, { amp: 0.5, blink: false }); setEyes(G, 'open');
      G.head.rotation.set(0, -0.25, 0.08);
      if (t > 0.9) wink(G.eyes[1], t, 1.0, 0.6);
      setMouth(G, 'grin', 0.9 + 0.3 * sr(t, 0.9, 1.2)); G.mouth.rotation.z = 0.1;
      G.armL.rotation.set(-1.1, 0, 0.1); G.armR.rotation.set(-1.1, 0, -0.1);
      idle(T, t, { amp: 0.4 }); setMouth(T, 'grin', 1.2); T.armL.rotation.set(-1.1, 0, 0.1); T.armR.rotation.set(-1.1, 0, -0.1);
      const away = easeOut((t - 1.4) / 0.4);
      To.eyes.forEach(e => { e.pupil.position.set(-0.08 * away, 0.02 * away, e.pupil.position.z); e.g.scale.y = 1 - 0.35 * away; });
      To.brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * -0.25 * away; });
      To.mouth.scale.set(0.6, 0.35 + 0.2 * (1 - away), 1);
      To.rig.rotation.y = 0.3 * away;
      T.root.visible = false; To.root.position.x = 0.32; sweat.visible = t > 1.8; const sp = clamp((t - 1.8) / 1.0); sweat.position.set(0.62, 1.0 - sp * 0.35, 0.3);
      camOn(cam, [0.85, 2.5, lerp(3.6, 3.2, ease(t / 3))], [0.6, 1.95, -1.0]);
    },
  };
}

export const PART3 = { q01, q02, q03, q04, q05, q06, q07a, q07b, q07c, q08, q09, q10, q11, q12, q13, q14, q15, q16, q17, q18 };
