// Round 2: fixed shots (s04, s06, s11) and the "mystery" shots (s13, s14, s15). Snappier timing.
import {
  THREE, at, box, sph, cyl, tor, grp, mat, glow, noShadow, lights, camera, look, lerpV, lerp, ease, easeIO, sr, clamp, rng, noise,
  makeTobi, makeMailman, makeToaster, makeTree, makeHouse, makeBalloon, envTex,
  idle, setEyes, setMouth, blinkAmt, cookieGeo, SKIN,
} from './lib.js';
import { base, blinkEyes, kitchenScene, makeTable, nightLights } from './shots.js';

const TAU = Math.PI * 2;
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const backOut = t => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const pulse = (t, a, d) => (t >= a && t < a + d) ? Math.sin((t - a) / d * Math.PI) : 0; // 0..1..0 bump

// flicker controller: remembers base intensities, scales them all
function flicker(ls) { const b = ls.map(l => l.intensity); return m => ls.forEach((l, i) => l.intensity = b[i] * m); }

// bitten cookie with chips (chips inside bites are hidden)
const BITES = [0.3, 1.25, 2.5, -0.9, 3.6];
function makeCookie(color = 0xe0a050) {
  const geos = [cookieGeo([])]; for (let k = 1; k <= 4; k++) geos.push(cookieGeo(BITES.slice(0, k).map(a => ({ a, r: 0.17 }))));
  const mesh = new THREE.Mesh(geos[0], mat(color, { roughness: 0.75 })); mesh.castShadow = true;
  const chips = []; const r = rng(3);
  for (let i = 0; i < 9; i++) { const a = r() * TAU, rr = Math.sqrt(r()) * 0.24; const c = at(box(0.06, 0.06, 0.04, 0x4a2512, { r: 0.015 }), Math.cos(a) * rr, Math.sin(a) * rr, 0.05); mesh.add(c); chips.push({ c, x: Math.cos(a) * rr, y: Math.sin(a) * rr }); }
  const setBites = n => {
    mesh.geometry = geos[Math.min(n, 4)];
    chips.forEach(({ c, x, y }) => c.visible = !BITES.slice(0, n).some(a => Math.hypot(x - Math.cos(a) * 0.32, y - Math.sin(a) * 0.32) < 0.2));
  };
  const g = new THREE.Group(); g.add(mesh);
  return { g, mesh, setBites };
}

// ---------------- s04 (fixed): mailman flies low, terrified face to camera ----------------
export function s04() {
  const scene = base('#5fbfff', '#d9f3ff', 0xcdeeff, 16, 45);
  lights(scene, { keyPos: [7, 10, 9], shadow: 9, target: [0, 0, 0], keyI: 3.2 });
  scene.add(at(box(140, 0.2, 60, 0x6fdc5a, { r: 0.05 }), 0, -0.1, -10));
  const r = rng(44);
  for (let i = 0; i < 260; i++) {
    const x = -8 + r() * 26, z = 4 - r() * 10;
    if (r() < 0.55) scene.add(at(box(0.14, 0.22, 0.14, 0x4cc44a, { r: 0.05 }), x, 0.1, z, 0, r(), (r() - 0.5) * 0.4));
    else { scene.add(at(cyl(0.02, 0.02, 0.3, 0x3a9a3a, 6), x, 0.15, z)); scene.add(at(sph(0.08, [0xff6f9f, 0xffd23f, 0xffffff, 0xb36bff][i % 4], 10), x, 0.32, z)); }
  }
  for (let x = -16; x <= 20; x += 0.55) scene.add(at(box(0.16, 1.0, 0.1, 0xffffff, { r: 0.05 }), x, 0.5, -4));
  scene.add(at(box(37, 0.12, 0.08, 0xffffff, { r: 0.03 }), 2, 0.75, -3.94));
  [[-9, 0xff8fb8, 0x7b5cff], [-3, 0xffd23f, 0x3fb4a5], [3.5, 0x7fd8ff, 0xff5a5a], [10, 0xb79bff, 0xff8a3d], [16, 0xff8fb8, 0x3fb4a5]].forEach(([x, w, rf]) => { const h = makeHouse(4.2, 3.2, 3.5, w, rf); at(h, x, 0, -8); scene.add(h); });
  [-6, 0.5, 6.5, 13].forEach((x, i) => { const tr = makeTree(1.1, [0x3ccf5a, 0x2fb86b][i % 2]); at(tr, x, 0, -5.5); scene.add(tr); });
  // small gnome, far side of the path, kept at the frame edge
  const gnome = new THREE.Group();
  gnome.add(at(box(0.42, 0.45, 0.38, 0x3f6fe0, { r: 0.12 }), 0, 0.25, 0));
  const gh = new THREE.Group(); gh.position.y = 0.5; gnome.add(gh);
  gh.add(at(sph(0.17, 0xf7c79a, 16), 0, 0.08, 0));
  gh.add(at(sph(0.06, 0xff9a8a, 10), 0, 0.06, 0.17));
  gh.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.3, 12), mat(0xffffff, { roughness: 0.9 })), 0, -0.06, 0.08, Math.PI));
  gh.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.45, 14), mat(0xe8333a)), 0, 0.38, 0, -0.15));
  for (const s of [-1, 1]) gh.add(at(sph(0.035, 0x111111, 8), s * 0.07, 0.13, 0.15));
  gnome.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const GP = new THREE.Vector3(4.3, 0, -2.0); at(gnome, GP.x, 0, GP.z); gnome.scale.setScalar(0.75); scene.add(gnome);
  // mailman
  const M = makeMailman(); const fly = new THREE.Group(); scene.add(fly);
  M.root.position.set(0, -1.35, 0); fly.add(M.root);
  M.armR.rotation.z = Math.PI - 0.1; M.armL.rotation.z = -0.25;
  const blob = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x2f7a2a, transparent: true, opacity: 0.25, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.scale.set(1.5, 0.4, 1); blob.position.y = 0.02; scene.add(blob);
  const letters = [];
  for (let i = 0; i < 7; i++) { const L = grp(at(box(0.34, 0.22, 0.025, 0xffffff, { r: 0.01 }), 0, 0, 0), at(box(0.07, 0.07, 0.03, [0xff4f6d, 0x4f9dff, 0x3fcf7a][i % 3], { r: 0.01 }), 0.11, 0.05, 0.005)); scene.add(L); letters.push(L); }
  const cam = camera(45);
  return {
    scene, camera: cam,
    update(t) {
      const mx = -2.6 + t * 1.9;
      const sh = s => Math.sin(t * 53 + s) * 0.02 + Math.sin(t * 37 + s * 2) * 0.014;
      fly.position.set(mx + sh(1), 0.72 + Math.sin(t * 3) * 0.05 + sh(2), 0.2);
      fly.rotation.set(0.05 + sh(3), 0.45, -Math.PI / 2 + Math.sin(t * 3) * 0.04);
      // head lifted upright, facing camera; jerks + one terrified peek at the ground
      const peek = t > 2.3 && t < 2.75;
      const jerk = pulse(t, 2.3, 0.18) * 0.25 - pulse(t, 2.75, 0.2) * 0.3 + pulse(t, 0.9, 0.15) * 0.15;
      M.head.rotation.set(-0.1 + jerk, 0, Math.PI / 2 - 0.05 + sh(4) * 2);
      if (peek) {
        setEyes(M, 'open', 1.35, 1.2); M.eyes.forEach(e => { e.pupil.position.set(0.03, -0.03, e.pupil.position.z); e.pupil.scale.setScalar(0.55); });
        setMouth(M, 'O', 0.95);
        M.brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * -0.45; });
      } else {
        setEyes(M, 'closed'); M.closed.forEach((c, i) => c.rotation.z = (i ? 1 : -1) * 0.2 + sh(5) * 3);
        setMouth(M, 'grin', 0.42 + Math.sin(t * 50) * 0.07);
        M.brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * 0.4; });
      }
      const squash = 1 + pulse(t, 2.75, 0.2) * 0.12;
      M.head.scale.set(squash, 1 / squash, 1);
      M.mustache.rotation.z = Math.sin(t * 47) * 0.14; M.mustache.scale.set(1 + Math.sin(t * 31) * 0.06, 1, 1);
      M.legL.rotation.x = Math.sin(t * 13) * 0.25; M.legR.rotation.x = -Math.sin(t * 13) * 0.25;
      M.armL.rotation.x = Math.sin(t * 40) * 0.08; M.armR.rotation.x = Math.sin(t * 43) * 0.05;
      blob.position.x = mx - 0.3;
      letters.forEach((L, i) => {
        const back = 1.3 + i * 0.6;
        L.position.set(mx - back, 0.95 + Math.sin(t * 5 + i * 1.7) * 0.25 + i * 0.04, 0.0 + Math.sin(t * 4 + i) * 0.35);
        L.rotation.set(t * 4 + i, t * 3 + i * 2, Math.sin(t * 6 + i) * 0.8);
      });
      gh.rotation.y = clamp(Math.atan2(mx - GP.x, 0.2 - GP.z), -1.3, 1.3);
      // whip pan in, then fast push to a front three-quarter close shot
      const w = easeOut(t / 0.4), p = easeOut((t - 0.25) / 0.8);
      const pos = [mx + lerp(3.6, 2.5, p), lerp(1.3, 1.1, p), lerp(4.8, 3.5, p)];
      const tgt = lerpV([mx + 5, 2.4, -3], [mx + 0.25, 0.98, 0.2], w);
      look(cam, pos, tgt);
    },
  };
}

// ---------------- s06 (fixed): birthday candles, face always clear ----------------
export function s06() {
  const { scene } = kitchenScene();
  lights(scene, { keyPos: [-2, 9, 7], shadow: 6, target: [0, 1, -1], hemiI: 1.15 });
  makeTable(scene, 0, -0.45, 0.9);
  const tY = 0.96;
  const cake = new THREE.Group(); at(cake, 0.5, tY, -0.15); scene.add(cake);
  cake.add(at(cyl(0.68, 0.68, 0.05, 0xffffff, 40), 0, 0.02, 0));
  cake.add(at(cyl(0.52, 0.54, 0.42, 0x6b3a1f, 40), 0, 0.26, 0));
  cake.add(at(cyl(0.54, 0.52, 0.07, 0x4a2512, 40), 0, 0.49, 0));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; const d = sph(0.07, 0x4a2512, 10); d.scale.y = 1.6; cake.add(at(d, Math.cos(a) * 0.52, 0.4, Math.sin(a) * 0.52)); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.3; cake.add(at(sph(0.05, [0xff4f6d, 0xffffff, 0x7fd8ff][i % 3], 10), Math.cos(a) * 0.43, 0.54, Math.sin(a) * 0.43)); }
  cake.add(at(sph(0.08, 0xe8333a, 14), 0, 0.58, 0));
  const flames = [], smokes = [];
  const flameM = () => mat(0xffa02a, { emissive: 0xff8a1a, emissiveIntensity: 3.5, roughness: 0.4 });
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU;
    const x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3;
    cake.add(at(cyl(0.028, 0.028, 0.22, [0xff6f9f, 0x7fd8ff, 0xffd23f, 0x9df0b0, 0xb79bff][i % 5], 10), x, 0.63, z));
    const f = new THREE.Group(); at(f, x, 0.78, z);
    const fc = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 12), flameM()); fc.position.y = 0.045; f.add(fc);
    f.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), flameM()), 0, -0.005, 0));
    f.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 6), glow(0xfff2a0, 4)), 0, 0.01, 0.02));
    cake.add(f); flames.push(f);
    const sm = []; for (let k = 0; k < 3; k++) { const s = sph(0.05, mat(0xc8c8d4, { transparent: true, opacity: 0, depthWrite: false }), 10); s.castShadow = false; cake.add(s); sm.push(s); }
    smokes.push({ sm, x, z });
  }
  // ripple order: candles nearest Tobi (left/back) go out first
  const order = flames.map((f, i) => i).sort((a, b) => (flames[a].position.x - flames[a].position.z) - (flames[b].position.x - flames[b].position.z));
  const outT = []; order.forEach((idx, k) => outT[idx] = 2.45 + k * 0.035);
  const cl = new THREE.PointLight(0xffa040, 6, 5, 1.5); cl.position.set(0.5, tY + 1.0, 0.1); scene.add(cl);
  const balloons = [[-1.6, -1.9, 0xff4f6d, 2.7], [1.6, -1.4, 0x4f9dff, 2.9], [-1.0, -2.4, 0xffd23f, 3.2], [1.1, -2.3, 0x3fcf7a, 3.0]].map(([x, z, c, l]) => { const b = makeBalloon(c, l); at(b, x, 0, z); scene.add(b); return b; });
  const T = makeTobi(); at(T.root, -0.45, 0, -1.55, 0, 0.5, 0); scene.add(T.root);
  const hat = new THREE.Group(); hat.position.set(0.12, 1.12, 0); hat.rotation.z = -0.25; T.head.add(hat);
  hat.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.75, 24), mat(0x7b5cff)), 0, 0.37, 0));
  for (let i = 0; i < 3; i++) hat.add(noShadow(at(tor(0.25 - i * 0.075, 0.025, 0xffd23f), 0, 0.12 + i * 0.2, 0, Math.PI / 2)));
  hat.add(at(sph(0.1, 0xff6f9f, 14), 0, 0.76, 0));
  hat.traverse(o => o.isMesh && (o.castShadow = true));
  const cam = camera(45);
  return {
    scene, camera: cam,
    update(t) {
      idle(T, t, { amp: 0.6, blink: false });
      // 0-0.4 pop in; 1.5-2.1 big inhale (stretch); 2.15-3.1 blow (cheeks puffed); 3.3 happy jump
      const inhale = sr(t, 1.5, 2.0) * (1 - sr(t, 2.1, 2.2));
      const blow = sr(t, 2.1, 2.2) * (1 - sr(t, 3.0, 3.25));
      const jump = pulse(t, 3.35, 0.45);
      const pop = backOut(t / 0.4);
      T.rig.rotation.x = 0.04 * pop - inhale * 0.08 + blow * 0.06;
      const st = 1 + inhale * 0.07 - blow * 0.04 + jump * 0.06 - pulse(t, 3.3, 0.1) * 0.08;
      T.rig.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
      T.rig.position.y = jump * 0.35;
      T.head.rotation.y = 0.15; T.head.rotation.x = -0.05;
      T.cheeks.forEach(c => c.scale.setScalar(0.01 + clamp(blow * 1.15 + inhale * 0.4)));
      if (blow > 0.2) setMouth(T, 'O', 0.4); else if (inhale > 0.3) setMouth(T, 'O', 0.75); else setMouth(T, 'grin', t > 3.2 ? 1.5 : 1.15);
      if (t > 3.3) setEyes(T, 'happy'); else if (blow > 0.2) setEyes(T, 'open', 0.55); else { setEyes(T, 'open'); blinkEyes(T, t, 1.12); }
      T.armL.rotation.set(-0.4, 0, -0.1 - jump * 2.2); T.armR.rotation.set(-0.4, 0, 0.1 + jump * 2.2);
      flames.forEach((f, i) => {
        const o = outT[i], k = 1 - clamp((t - o) / 0.06);
        const wind = blow * clamp((t - 2.15) / 0.3);
        f.scale.set(k * (1 + Math.sin(t * 31 + i) * 0.1), k * (1 + Math.sin(t * 23 + i * 2) * 0.18 - wind * 0.3), k);
        f.rotation.set(wind * 0.7 + Math.sin(t * 17 + i) * 0.06, 0, -wind * 0.9);
        f.visible = k > 0.01;
        smokes[i].sm.forEach((s, j) => {
          const u = (t - o - j * 0.09) / 1.1;
          if (u < 0 || u > 1) { s.visible = false; return; }
          s.visible = true; s.position.set(smokes[i].x + u * 0.25 + Math.sin(u * 6 + j) * 0.05, 0.82 + u * 0.75, smokes[i].z + u * 0.2);
          s.scale.setScalar(0.7 + u * 2.4); s.material.opacity = 0.6 * (1 - u);
        });
      });
      cl.intensity = 0.6 * flames.filter(f => f.visible).length + Math.sin(t * 29) * 0.3;
      balloons.forEach((b, i) => { b.rotation.z = Math.sin(t * 1.6 + i) * 0.07 + pulse(t, 2.3, 0.6) * 0.12; b.rotation.x = Math.sin(t * 1.3 + i * 2) * 0.05; });
      // fast push-in, then a small punch-in on the blow
      const p = easeOut(t / 0.7), q = easeOut((t - 2.1) / 0.35) * (1 - 0.0);
      const pos = lerpV([-2.6, 3.7, 5.0], [-1.5, 3.0, 3.1], p);
      pos[2] -= q * 0.35; pos[1] -= q * 0.1;
      look(cam, pos, [0.05, 1.75, -0.75]);
    },
    bloom: { strength: 0.35, threshold: 2.5, radius: 0.35 },
  };
}

// ---------------- s11 (fixed): bright floating cookie jar ----------------
function makeJar(lidColor = 0xe8333a) {
  const jar = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ color: 0xcfefff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, envMap: envTex, envMapIntensity: 0.5, emissive: 0x24404c, emissiveIntensity: 0.3 });
  jar.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.9, 40, 1, true), glass), 0, 0.45, 0));
  jar.add(at(cyl(0.44, 0.44, 0.04, glass, 40), 0, 0.02, 0));
  const rimM = mat(0xf4fbff, { roughness: 0.1, emissive: 0x9fd8ff, emissiveIntensity: 0.5 });
  jar.add(noShadow(at(tor(0.44, 0.035, rimM), 0, 0.9, 0, Math.PI / 2)));
  jar.add(noShadow(at(tor(0.44, 0.025, rimM), 0, 0.04, 0, Math.PI / 2)));
  const hiM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
  for (const [a, w] of [[-0.55, 0.06], [-0.35, 0.025], [0.75, 0.04]]) jar.add(at(new THREE.Mesh(new THREE.PlaneGeometry(w, 0.72), hiM), Math.sin(a) * 0.445, 0.46, Math.cos(a) * 0.445, 0, a, 0));
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Mesh(cookieGeo([]), mat(0xe8a850, { roughness: 0.7 }));
    at(c, (i % 2 - 0.5) * 0.24, 0.16 + i * 0.1, (i % 3 - 1) * 0.08, Math.PI / 2 + (i - 2.5) * 0.35, 0, i * 0.8); c.scale.setScalar(0.9);
    for (let k = 0; k < 4; k++) c.add(at(box(0.06, 0.06, 0.04, 0x4a2512, { r: 0.015 }), Math.cos(k * 1.7) * 0.15, Math.sin(k * 1.7) * 0.15, 0.05));
    jar.add(c);
  }
  const lid = grp(at(cyl(0.48, 0.48, 0.12, lidColor, 40), 0, 0, 0), at(cyl(0.42, 0.42, 0.08, 0xc41e2a, 40), 0, -0.08, 0), at(sph(0.11, lidColor, 16), 0, 0.1, 0));
  lid.traverse(o => o.isMesh && (o.castShadow = true));
  return { jar, lid };
}
export function s11() {
  const { scene, K } = kitchenScene({ night: true });
  nightLights(scene, [1.5, 1.5, -2]);
  const hallL = new THREE.PointLight(0xffc070, 10, 6, 1.5); hallL.position.set(2.9, 2.6, -5.8); scene.add(hallL);
  const faceL = new THREE.PointLight(0xffd7a0, 4, 5, 1.5); faceL.position.set(2.6, 2.4, -2.6); scene.add(faceL);
  const To = makeToaster({ envI: 0.2, rough: 0.35 }); at(To.root, -0.3, K.topY, -3.35, 0, 0.45, 0); scene.add(To.root);
  To.slotGlow.forEach(m => m.emissiveIntensity = 3.5);
  // open fridge at frame left: glowing interior throws warm light on the jar
  const fr = new THREE.Group(); at(fr, -1.25, 0, 0.9, 0, 0.5, 0); scene.add(fr);
  fr.add(at(box(1.3, 3.4, 1.1, 0xb4f0d6, { r: 0.15 }), 0, 1.7, -0.1));
  fr.add(at(box(1.1, 3.1, 0.06, glow(0xfff1c8, 0.8), { r: 0.02 }), 0.0, 1.7, 0.47));
  for (const y of [0.9, 1.7, 2.5]) fr.add(at(box(1.05, 0.05, 0.5, 0xffffff, { r: 0.02 }), 0, y, 0.25));
  fr.add(at(box(1.2, 3.3, 0.14, 0xb4f0d6, { r: 0.08 }), 0.75, 1.7, 0.85, 0, -1.2, 0));
  const fridgeL = new THREE.SpotLight(0xffe2b0, 4, 9, 0.75, 0.6, 1.3); fridgeL.position.set(-1.0, 1.9, 1.3);
  scene.add(fridgeL, fridgeL.target);
  const fill = new THREE.PointLight(0xfff0d8, 1.2, 3.5, 1.5); scene.add(fill);
  const T = makeTobi(); at(T.root, 2.9, 0, -4.35); scene.add(T.root);
  T.eyes.forEach(e => { e.g.scale.setScalar(1.3); e.pupil.scale.setScalar(0.6); });
  T.brows.forEach(b => b.position.y = 0.9);
  const { jar, lid } = makeJar(); jar.scale.setScalar(0.85); lid.scale.setScalar(0.85); scene.add(jar, lid);
  const C = makeCookie(); scene.add(C.g);
  const biteT = [1.15, 1.65, 2.15, 2.65, 3.15];
  const crumbs = []; const rr = rng(9);
  biteT.forEach((bt, k) => { for (let j = 0; j < 8; j++) { const c = box(0.045 + rr() * 0.03, 0.04, 0.04, 0xc98a3c, { r: 0.012 }); scene.add(c); crumbs.push({ c, bt, a: BITES[k], vx: (rr() - 0.5) * 0.9, vz: (rr() - 0.5) * 0.5, sp: rr() * 8 }); } });
  const cam = camera(45);
  const JP = new THREE.Vector3(0.7, 1.25, -0.4);
  return {
    scene, camera: cam,
    update(t) {
      jar.position.set(JP.x + Math.sin(t * 1.3) * 0.04, JP.y + Math.sin(t * 1.8) * 0.06, JP.z); jar.rotation.set(0.12, 0, 0.12 + Math.sin(t * 1.4) * 0.05);
      const lo = backOut(t / 0.45);
      lid.position.set(JP.x - 0.25 * lo, JP.y + 0.92 + 0.55 * lo + Math.sin(t * 1.6) * 0.05, JP.z - 0.1);
      lid.rotation.set(0.35 * lo, 0, 0.7 * lo + Math.sin(t * 1.2) * 0.06);
      fridgeL.target.position.copy(jar.position); fill.position.set(JP.x - 0.6, JP.y + 1.0, JP.z + 0.9);
      // cookie rises out of the jar, then gets eaten bite by bite
      const rise = easeOut((t - 0.2) / 0.6);
      const CP = new THREE.Vector3(lerp(JP.x, 1.25, rise), lerp(JP.y + 0.7, 2.55, rise), lerp(JP.z, 0.2, rise));
      const n = biteT.filter(b => t >= b).length;
      C.g.visible = n < 5; C.setBites(n);
      const chomp = Math.max(0, ...biteT.map(b => (t >= b && t < b + 0.14) ? 1 - (t - b) / 0.14 : 0));
      C.g.position.set(CP.x + Math.sin(t * 1.7) * 0.04, CP.y + Math.sin(t * 2.1) * 0.04 - chomp * 0.06, CP.z);
      C.g.rotation.set(-0.25 + chomp * 0.25, 0.35, Math.sin(t * 1.2) * 0.1 + chomp * 0.2);
      C.g.scale.set(1 + chomp * 0.12, 1 - chomp * 0.15, 1);
      crumbs.forEach(({ c, bt, a, vx, vz, sp }) => {
        const u = t - bt; if (u < 0) { c.visible = false; return; }
        c.visible = true; const y = 2.55 + Math.sin(a) * 0.3 - 4.9 * u * u;
        c.position.set(1.25 + Math.cos(a) * 0.3 + vx * u, Math.max(0.03, y), 0.2 + vz * u);
        c.rotation.set(sp * u, sp * u * 0.7, 0);
      });
      // Tobi frozen: jaw drops with a pop, flinches on each bite
      const drop = backOut((t - 0.5) / 0.3);
      setMouth(T, 'O', 0.6 + 0.75 * drop);
      T.mouthO.position.y = 0.25 - 0.05 * drop;
      const fl = chomp * 0.04;
      T.rig.position.set(Math.sin(t * 60) * 0.006, -fl, 0);
      T.head.rotation.set(-fl * 2, 0, 0);
      T.armL.rotation.set(-0.2, 0, -0.5 - drop * 0.3); T.armR.rotation.set(-0.2, 0, 0.5 + drop * 0.3);
      T.eyes.forEach(e => e.pupil.position.set(-0.02, 0.01, e.pupil.position.z));
      To.eyes.forEach(e => { e.pupil.position.x = 0.05; e.pupil.position.y = 0.04; e.g.scale.y = 1 - 0.92 * blinkAmt(t, 2); });
      const p = easeOut(t / 0.8);
      look(cam, lerpV([0.0, 2.3, 6.0], [0.65, 2.1, 4.1], p).map((v, i) => v + (i === 2 ? -t * 0.06 : 0)), [1.45, 1.95, -2.0]);
    },
    bloom: { strength: 0.4, threshold: 1.8 },
  };
}

// ---------------- s13: "Grandma?" the cookie freezes ----------------
export function s13() {
  const { scene, K } = kitchenScene({ night: true });
  const L = nightLights(scene, [2, 1.5, -2]);
  L.key.intensity = 1.1; L.hemi.intensity = 0.55;
  const hallL = new THREE.PointLight(0x9ab0ff, 3, 6, 1.5); hallL.position.set(2.9, 2.6, -5.8); scene.add(hallL);
  const faceL = new THREE.PointLight(0xaec4ff, 3.2, 5, 1.5); faceL.position.set(2.4, 2.4, -1.6); scene.add(faceL);
  const fl = flicker([L.key, L.hemi, L.rim, hallL, faceL]);
  const To = makeToaster({ envI: 0.15, rough: 0.35 }); at(To.root, 0.2, K.topY, -3.35, 0, 0.4, 0); scene.add(To.root);
  To.slotGlow.forEach(m => m.emissiveIntensity = 1.5);
  const T = makeTobi(); at(T.root, 3.1, 0, -3.6, 0, -0.3, 0); scene.add(T.root);
  const C = makeCookie(); C.setBites(2); scene.add(C.g);
  const CP = new THREE.Vector3(1.95, 1.6, -1.7);
  const crumbs = []; const r = rng(17);
  for (let i = 0; i < 14; i++) { const c = box(0.04 + r() * 0.03, 0.035, 0.035, 0xc98a3c, { r: 0.01 }); scene.add(c); crumbs.push({ c, o: new THREE.Vector3((r() - 0.5) * 0.6, -0.2 - r() * 0.9, (r() - 0.5) * 0.4), rot: [r() * 3, r() * 3, r() * 3], v: r() }); }
  const cam = camera(42);
  return {
    scene, camera: cam,
    update(t) {
      // cookie drifts as if carried, then stops dead at 0.55s and never moves again
      const tm = Math.min(t, 0.55);
      const halt = pulse(t, 0.55, 0.12) * 0.03; // tiny "thunk" on the stop
      C.g.position.set(CP.x - (0.55 - tm) * 1.2, CP.y + Math.sin(tm * 9) * 0.05 + halt, CP.z + (0.55 - tm) * 0.5);
      C.g.rotation.set(-0.2, 0.45, 0.25 + (0.55 - tm) * 1.5);
      crumbs.forEach(({ c, o, rot, v }) => {
        const fall = Math.max(0, 0.55 - t) * (1 + v); // crumbs were falling, now hang motionless
        c.position.set(CP.x + o.x, CP.y + o.y * (0.3 + v * 0.2) + fall * 0.8, CP.z + o.z);
        c.rotation.set(...rot);
      });
      // single flicker
      const f = t > 2.45 && t < 2.75 ? (Math.floor(t * 30) % 3 === 0 ? 0.6 : 0.06) : 1; fl(f);
      // Tobi: scared, whispering, one hand forward
      const reach = easeOut((t - 0.2) / 0.5);
      T.armL.rotation.set(-1.25 * reach, 0, -0.1); T.armR.rotation.set(-0.15, 0, 0.35);
      T.armL.rotation.z = -0.1 + Math.sin(t * 40) * 0.02;
      T.rig.rotation.x = 0.08 * reach; T.rig.position.x = Math.sin(t * 50) * 0.006;
      T.head.rotation.set(0.05 + pulse(t, 2.45, 0.25) * -0.12, -0.08, 0);
      setEyes(T, 'open', 1.2 + pulse(t, 2.5, 0.3) * 0.15, 1.15); T.eyes.forEach(e => { e.pupil.scale.setScalar(0.7); e.pupil.position.set(-0.02, 0.005, e.pupil.position.z); });
      T.brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * -0.35; b.position.y = 0.86; });
      const whisper = t > 0.9 && t < 2.3;
      setMouth(T, 'O', whisper ? 0.28 + Math.abs(Math.sin(t * 10)) * 0.2 : 0.3);
      // slow creepy push-in toward the frozen cookie
      const k = ease(t / 4);
      look(cam, [lerp(1.2, 1.5, k), lerp(2.3, 2.05, k), lerp(4.6, 1.5, k)], [lerp(2.4, 2.25, k), lerp(1.8, 1.65, k), -2.2]);
    },
    bloom: { strength: 0.35, threshold: 2.0 },
  };
}

// ---------------- s14: the toaster goes cold ----------------
export function s14() {
  const { scene, K } = kitchenScene({ night: true });
  const L = nightLights(scene, [0.3, 2, -3.3]);
  L.hemi.intensity = 0.7;
  const To = makeToaster({ envI: 0.12, rough: 0.3 }); at(To.root, 0.3, K.topY, -3.35); scene.add(To.root);
  const warm = new THREE.PointLight(0xff8a3a, 5, 4, 1.5); warm.position.set(0.3, K.topY + 1.45, -2.9); scene.add(warm);
  const front = new THREE.PointLight(0xffc89a, 1.6, 4, 1.5); front.position.set(0.3, 2.4, -1.4); scene.add(front);
  // frost patches (front face, top front edge, sides), edges first, creeping inward
  const frostM = mat(0xf4fbff, { roughness: 0.95, emissive: 0xbfe6ff, emissiveIntensity: 0.12 });
  const frost = []; const r = rng(31);
  const avoid = (x, y) => Math.hypot(x - 0.27, y - 0.68) < 0.24 || Math.hypot(x + 0.27, y - 0.68) < 0.24 || (Math.abs(x) < 0.27 && Math.abs(y - 0.4) < 0.11);
  let tries = 0;
  while (frost.length < 95 && tries++ < 5000) {
    const side = r();
    let p, n, d;
    if (side < 0.72) { const x = (r() - 0.5) * 1.22, y = 0.17 + r() * 0.86; if (avoid(x, y)) continue; p = [x, y, 0.395]; n = 'z'; d = Math.min(0.61 - Math.abs(x), y - 0.17, 1.03 - y); }
    else if (side < 0.86) { const x = (r() - 0.5) * 1.22, z = 0.27 + r() * 0.1; p = [x, 1.075, z]; n = 'y'; d = 0.02 + r() * 0.05; }
    else { const s = r() < 0.5 ? -1 : 1, y = 0.2 + r() * 0.8, z = (r() - 0.5) * 0.6; p = [s * 0.675, y, z]; n = 'x'; d = 0.02 + r() * 0.08; }
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.025 + r() * 0.035, 10, 6), frostM);
    m.position.set(...p); m.scale.set(n === 'x' ? 0.25 : 1, n === 'y' ? 0.25 : 1, n === 'z' ? 0.25 : 1);
    m.rotation.set(0, 0, r() * 3); To.rig.add(m);
    frost.push({ m, t0: 1.2 + d / 0.32 * 2.1 + r() * 0.25, base: m.scale.clone() });
  }
  const warmC = new THREE.Color(0xff8a2a), coldC = new THREE.Color(0x6fc8ff);
  const chromeW = new THREE.Color(0xf2f4f8), chromeC = new THREE.Color(0xb8dcff);
  const cam = camera(40);
  return {
    scene, camera: cam,
    update(t) {
      const cold = sr(t, 0.45, 1.7);
      To.slotGlow.forEach(m => { m.emissive.copy(warmC).lerp(coldC, cold); m.emissiveIntensity = 3.5 - cold * 1.0; });
      warm.color.copy(warmC).lerp(coldC, cold); warm.intensity = 5 - cold * 2;
      front.color.set(0xffc89a).lerp(new THREE.Color(0x9ec8ff), cold);
      To.chromeMat.color.copy(chromeW).lerp(chromeC, cold);
      frost.forEach(({ m, t0, base }) => { const k = backOut((t - t0) / 0.3); m.visible = k > 0.01; m.scale.set(base.x * k, base.y * k, base.z * k); });
      // eyes: friendly -> snap to wide terror (0.85s), pupils shrink
      const scare = backOut((t - 0.85) / 0.25);
      const blink = blinkAmt(t + 2.2, 1) * (t < 0.8 ? 1 : 0);
      To.eyes.forEach((e, i) => {
        e.g.scale.set(1 + 0.3 * scare, (1 + 0.4 * scare) * (1 - 0.92 * blink), 1);
        e.pupil.scale.setScalar(1 - 0.4 * clamp(scare));
        e.pupil.position.set(Math.sin(t * 23 + i) * 0.012 * clamp(scare), 0, e.pupil.position.z);
      });
      To.brows.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = lerp(s * 0.1, -s * 0.4, clamp(scare)); b.position.y = 0.92 + 0.1 * clamp(scare); });
      // mouth: smile, then speaking in a trembling whisper
      const talk = t > 1.15 && t < 3.4;
      To.mouth.scale.set(lerp(1, 0.75, clamp(scare)), talk ? 0.35 + 0.9 * Math.abs(Math.sin(t * 10)) * (0.6 + 0.4 * Math.sin(t * 3.3)) : lerp(0.8, 0.45, clamp(scare)), 1);
      To.mouth.rotation.z = Math.sin(t * 37) * 0.04 * clamp(scare);
      // shiver + recoil pop
      const shiver = 0.012 * sr(t, 0.9, 2.5);
      To.rig.position.set(Math.sin(t * 61) * shiver - pulse(t, 0.85, 0.25) * 0.05, pulse(t, 0.85, 0.2) * 0.06, 0);
      To.rig.scale.set(1 - pulse(t, 0.85, 0.2) * 0.06, 1 + pulse(t, 0.85, 0.2) * 0.08, 1);
      To.rig.rotation.z = Math.sin(t * 47) * shiver;
      // ECU with a slow creep, then a fast push-in at the end
      const creep = t / 4, punch = easeOut((t - 3.25) / 0.5);
      const z = lerp(0.1, -0.35, creep) - punch * 0.6;
      look(cam, [0.3 + punch * 0.0, 2.25 - punch * 0.05, z], [0.3, 2.2 - punch * 0.04, -3.35]);
    },
    bloom: { strength: 0.4, threshold: 1.8 },
  };
}

// ---------------- s15: "Don't look behind you." ----------------
export function s15() {
  const { scene, K } = kitchenScene({ night: true });
  scene.fog.near = 6; scene.fog.far = 18;
  const L = nightLights(scene, [0, 1.5, -1]);
  L.key.intensity = 0.55; L.hemi.intensity = 0.4; L.rim.intensity = 0.8;
  const faceL = new THREE.PointLight(0xa8c0ff, 6, 6, 1.5); faceL.position.set(0.2, 2.5, 2.2); scene.add(faceL);
  const fl = flicker([L.key, L.hemi, L.rim, faceL]);
  const T = makeTobi(); at(T.root, -0.15, 0, 0.4); scene.add(T.root);
  const sweat = sph(0.05, mat(0x9fe0ff, { roughness: 0.1 }), 12); sweat.scale.y = 1.4; T.head.add(sweat);
  // tall thin silhouette (kid-friendly: soft rounded shapes, no features but eyes)
  const darkM = mat(0x05060c, { roughness: 1 });
  const fig = new THREE.Group(); at(fig, 0.75, 0, -2.2); scene.add(fig);
  const body = new THREE.Group(); fig.add(body);
  body.add(at(box(0.62, 3.0, 0.42, darkM, { r: 0.2 }), 0, 1.5, 0));
  const shoulders = new THREE.Group(); fig.add(shoulders);
  for (const s of [-1, 1]) shoulders.add(at(box(0.16, 2.3, 0.16, darkM, { r: 0.07 }), s * 0.42, -1.05, 0, 0, 0, s * 0.06));
  const head = new THREE.Group(); fig.add(head);
  head.add(at(box(0.62, 0.78, 0.5, darkM, { r: 0.26, seg: 4 }), 0, 0.38, 0));
  const eyeM = glow(0xe6f6ff, 4.5);
  const eyes = [-1, 1].map(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 10), eyeM); e.scale.set(1.25, 0.7, 0.3); at(e, s * 0.14, 0.45, 0.25); head.add(e); return e; });
  const eyeL = new THREE.PointLight(0xcfe6ff, 0.8, 2.5, 1.5); head.add(eyeL); eyeL.position.set(0, 0.45, 0.5);
  const cam = camera(45);
  return {
    scene, camera: cam,
    update(t) {
      // figure rises slowly (stretches up from a crouch)
      const rise = ease((t - 0.3) / 2.6);
      const h = lerp(1.3, 4.1, rise);
      body.scale.y = h / 3.0 + 0.0; body.position.y = 0;
      shoulders.position.y = h - 0.15; head.position.y = h; head.rotation.z = Math.sin(t * 0.8) * 0.06 + (1 - rise) * 0.25;
      fig.position.x = 0.75 + Math.sin(t * 0.6) * 0.04;
      // flickers: 1.2, 2.0, 2.8 (last one: the eyes blink)
      const fwin = [[1.2, 0.12], [2.0, 0.16], [2.8, 0.3]];
      let f = 1; fwin.forEach(([a, d]) => { if (t >= a && t < a + d) f = (Math.floor((t - a) * 30) % 2 ? 0.35 : 0.04); });
      fl(f);
      const bl = t >= 2.92 && t < 3.06 ? 0.06 : 1; eyes.forEach(e => e.scale.y = 0.7 * bl);
      // Tobi frozen with fear
      const fear = backOut((t - 0.2) / 0.3);
      T.rig.position.set(Math.sin(t * 58) * 0.008, 0, 0);
      T.head.rotation.set(-0.03, 0, 0);
      const jerk = pulse(t, 1.2, 0.15) + pulse(t, 2.0, 0.15) + pulse(t, 2.8, 0.15);
      T.rig.scale.set(1 + jerk * 0.03, 1 - jerk * 0.04, 1);
      setEyes(T, 'open', 1 + 0.45 * fear, 1 + 0.3 * fear);
      T.eyes.forEach(e => { e.pupil.scale.setScalar(1 - 0.5 * clamp(fear)); e.pupil.position.set(0, 0, e.pupil.position.z); });
      T.brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * -0.3; b.position.y = 0.88; });
      setMouth(T, 'O', 0.35 + 0.08 * Math.sin(t * 40));
      T.armL.rotation.set(-0.15, 0, -0.25 - jerk * 0.1); T.armR.rotation.set(-0.15, 0, 0.25 + jerk * 0.1);
      sweat.visible = t > 0.6; const sp = clamp((t - 0.6) / 2.6); sweat.position.set(0.47, 0.8 - sp * 0.4, 0.2);
      // snap push-in, slow creep, then hold the final frame
      const p = easeOut(t / 0.45), c = ease(clamp((t - 0.45) / 2.8));
      const pos = lerpV([0.25, 2.5, 6.2], [0.25, 2.55, 4.6], p); pos[2] -= c * 0.5;
      look(cam, pos, [0.25, 2.65, -1.0]);
    },
    bloom: { strength: 0.5, threshold: 1.6 },
  };
}
