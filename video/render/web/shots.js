// One function per shot. Each returns { scene, camera, update(t), bloom? }.
import {
  THREE, at, box, sph, cyl, tor, grp, mat, glow, noShadow, lights, camera, look, lerpV, lerp, ease, easeIO, sr, clamp, rng, noise,
  gradientBg, makeTobi, makeMom, makeTeacher, makeMailman, makeKid, makeToaster, makeTree, makeHouse, makeBalloon, makeKitchen,
  idle, setEyes, setMouth, blinkAmt, sit, cookieGeo, SKIN,
} from './lib.js';

const TAU = Math.PI * 2;
export function base(bgTop, bgBot, fogCol, near = 14, far = 40) {
  const scene = new THREE.Scene();
  scene.background = gradientBg(bgTop, bgBot);
  scene.fog = new THREE.Fog(fogCol, near, far);
  return scene;
}
export function camMove(cam, t, dur, p0, p1, l0, l1, f = easeIO) {
  const k = f(t / dur); look(cam, lerpV(p0, p1, k), lerpV(l0, l1, k));
}
export function blinkEyes(R, t, sy = 1, seed = R.P?.seed ?? 0) { const b = blinkAmt(t, seed); R.eyes.forEach(e => e.g.scale.y = sy * (1 - 0.92 * b)); }
function ghostify(R, opacity) {
  R.root.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = opacity; o.material.depthWrite = false; o.castShadow = false; } });
}

// ---------------- s01: Cubeville street ----------------
function s01() {
  const scene = base('#6cc4ff', '#ffe0f0', 0xffd8ea, 20, 55);
  lights(scene, { keyPos: [7, 11, 9], shadow: 14, target: [0, 0, -6], keyI: 3.2 });
  scene.add(at(box(90, 0.2, 90, 0x86e46e, { r: 0.05 }), 0, -0.1, -25));
  scene.add(at(box(3.4, 0.06, 90, 0x8c93b8, { r: 0.02 }), 0, 0.02, -25));
  for (let z = 4; z > -60; z -= 2.2) scene.add(at(box(0.18, 0.02, 1.0, 0xffffff, { r: 0.01 }), 0, 0.06, z));
  for (const s of [-1, 1]) {
    scene.add(at(box(1.3, 0.14, 90, 0xf2e6da, { r: 0.04 }), s * 2.35, 0.07, -25));
    scene.add(at(box(0.16, 0.18, 90, 0xd8cbbd, { r: 0.04 }), s * 1.72, 0.09, -25));
  }
  const palette = [[0xff8fb8, 0x7b5cff], [0x7fd8ff, 0xff5a5a], [0xffd23f, 0x3fb4a5], [0xb79bff, 0xff8a3d], [0x9df0b0, 0xe8466e], [0xffb37a, 0x4f7bff]];
  let k = 0;
  for (let z = -2; z > -50; z -= 6.5) for (const s of [-1, 1]) {
    const [wcol, rcol] = palette[k++ % palette.length];
    const h = 2.8 + ((k * 7) % 3) * 0.6;
    const house = makeHouse(4.0, h, 3.4, wcol, rcol); at(house, s * 6.0, 0, z, 0, -s * Math.PI / 2, 0); scene.add(house);
    const tree = makeTree(0.85 + (k % 3) * 0.15, [0x3ccf5a, 0x2fb86b, 0x6fdc3c][k % 3]); at(tree, s * 3.4, 0, z - 3.2); scene.add(tree);
    // fence
    for (let i = 0; i < 5; i++) scene.add(at(box(0.12, 0.6, 0.12, 0xffffff, { r: 0.04 }), s * 3.15, 0.3, z + 1.8 - i * 0.5));
    scene.add(at(box(0.08, 0.1, 2.2, 0xffffff, { r: 0.03 }), s * 3.15, 0.45, z + 0.8));
  }
  // lamp posts
  for (const z of [-5, -18, -31]) for (const s of [-1, 1]) {
    scene.add(at(cyl(0.07, 0.09, 2.8, 0x4a4f7a, 10), s * 2.75, 1.4, z));
    scene.add(at(sph(0.2, glow(0xfff2c0, 0.6), 16), s * 2.75, 2.9, z));
  }
  // clouds
  const r = rng(11); const clouds = [];
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Group();
    for (let j = 0; j < 4; j++) c.add(at(box(1.6 - j * 0.2, 1.0, 1.2, mat(0xffffff, { roughness: 0.9 }), { r: 0.45, seg: 4 }), j * 0.9 - 1.3, (j % 2) * 0.35, 0));
    at(c, (r() - 0.5) * 30, 10 + r() * 6, -25 - r() * 20); noShadow(c); scene.add(c); clouds.push(c);
  }
  const T = makeTobi(); scene.add(T.root); at(T.root, 0, 0, 0);
  const cam = camera(45);
  return {
    scene, camera: cam,
    update(t) {
      idle(T, t);
      T.rig.position.y = Math.abs(Math.sin(t * 4)) * 0.06;
      T.armR.rotation.z = 2.55 + Math.sin(t * 9) * 0.38;
      T.armR.rotation.x = -0.2;
      T.head.rotation.z = Math.sin(t * 4.5) * 0.06;
      setMouth(T, 'grin', 1.25);
      clouds.forEach((c, i) => c.position.x += 0.004 * (i % 2 ? 1 : -1));
      camMove(cam, t, 5, [0.6, 3.4, 17], [0.45, 2.0, 4.9], [0.1, 2.4, -3], [0.3, 1.8, 0]);
    },
  };
}

// ---------------- s02: Mom super speed laundry ----------------
function s02() {
  const scene = base('#bff3e6', '#e6fff7', 0xdff8ef, 12, 30);
  lights(scene, { keyPos: [4, 8, 7], shadow: 6, target: [0, 1, -1] });
  for (let i = -6; i <= 6; i++) scene.add(at(box(0.98, 0.12, 12, i % 2 ? 0xe9b27a : 0xdca26b, { r: 0.03 }), i, -0.06, 0));
  scene.add(at(box(14, 7, 0.3, 0x8fe3d0, { r: 0.05 }), 0, 3.5, -3.2));
  for (let i = 0; i < 14; i++) scene.add(at(box(0.08, 7, 0.03, 0xa9ecdc, { r: 0.01 }), -6.5 + i, 3.5, -3.03));
  scene.add(at(box(14, 0.22, 0.1, 0xffffff), 0, 0.11, -3.0));
  // washing machine
  const wm = grp(at(box(1.4, 1.55, 1.2, 0xffffff, { r: 0.15 }), 0, 0.78, 0), at(tor(0.4, 0.07, 0xb8c0d0), 0, 0.72, 0.62),
    at(cyl(0.38, 0.38, 0.05, mat(0x4f7bff, { roughness: 0.15, emissive: 0x2a4bbf, emissiveIntensity: 0.3 }), 32), 0, 0.72, 0.6, Math.PI / 2),
    at(box(1.2, 0.18, 0.06, 0xd7deea, { r: 0.03 }), 0, 1.38, 0.61), at(sph(0.06, 0xff5a5a, 12), 0.4, 1.38, 0.65), at(sph(0.06, 0x3fbf5a, 12), 0.22, 1.38, 0.65));
  at(wm, -2.3, 0, -2.2); scene.add(wm);
  // shelf
  scene.add(at(box(2.2, 0.12, 0.5, 0xffffff, { r: 0.04 }), 1.6, 3.4, -2.8));
  [[0xff6f9f, 0.5], [0xffd23f, 0.4], [0x7b5cff, 0.55], [0x3fb4a5, 0.35]].forEach(([c, h], i) => scene.add(at(box(0.36, h, 0.36, c, { r: 0.08 }), 0.8 + i * 0.5, 3.46 + h / 2, -2.8)));
  // basket
  const SHIRT = [0xff4f6d, 0x4f9dff, 0xffd23f, 0x3fcf7a, 0xb36bff, 0xff9a3d, 0x2fd6d0, 0xff7ac8];
  scene.add(at(box(1.1, 0.6, 0.8, 0xc9874a, { r: 0.12 }), -1.2, 0.3, 0.1));
  for (let i = 0; i < 5; i++) scene.add(at(box(0.5, 0.3, 0.4, SHIRT[i], { r: 0.12 }), -1.6 + (i % 3) * 0.25, 0.62 + (i > 2 ? 0.1 : 0), 0.1 + (i % 2) * 0.12 - 0.06));
  // table
  const tableY = 1.05, TX = 1.2, TZ = -0.75;
  scene.add(at(box(1.1, 0.12, 1.0, 0xffffff, { r: 0.05 }), TX, tableY, TZ));
  for (const x of [-0.45, 0.45]) for (const z of [-0.4, 0.4]) scene.add(at(box(0.1, tableY, 0.1, 0xffffff, { r: 0.04 }), TX + x, tableY / 2, TZ + z));
  // clothesline + dripping shirt
  scene.add(noShadow(at(cyl(0.015, 0.015, 7, 0xffffff, 6), 0, 3.9, -2.0, 0, 0, Math.PI / 2)));
  const wet = new THREE.Group(); wet.position.set(-0.3, 3.9, -2.0);
  const wetC = 0x2f7bd6;
  wet.add(at(box(0.85, 0.95, 0.06, wetC, { r: 0.03 }), 0, -0.55, 0));
  for (const s of [-1, 1]) wet.add(at(box(0.35, 0.3, 0.06, wetC, { r: 0.03 }), s * 0.52, -0.2, 0, 0, 0, s * 0.5));
  for (const s of [-1, 1]) wet.add(at(box(0.06, 0.16, 0.12, 0xff5a5a, { r: 0.02 }), s * 0.3, -0.04, 0.02));
  scene.add(wet);
  const drops = [];
  for (let i = 0; i < 6; i++) { const d = sph(0.045, mat(0x8fd4ff, { roughness: 0.1 }), 12); d.scale.y = 1.5; scene.add(d); drops.push(d); }
  // flying shirts
  const N = 16, shirts = [];
  for (let i = 0; i < N; i++) {
    const g = grp(at(box(0.72, 0.11, 0.52, SHIRT[i % SHIRT.length], { r: 0.04 }), 0, 0, 0), at(box(0.3, 0.04, 0.12, 0xffffff, { r: 0.015 }), 0, 0.06, -0.2));
    scene.add(g); shirts.push(g);
  }
  const r = rng(22); const jit = shirts.map(() => [(r() - 0.5) * 0.08, (r() - 0.5) * 0.25]);
  // mom + speed ghosts
  const moms = [];
  for (let k = 0; k < 6; k++) { const M = makeMom(); if (k) ghostify(M, 0.42 - k * 0.065); scene.add(M.root); moms.push(M); }
  const momX = t => -0.35 + 0.8 * Math.sin(t * TAU * 1.35);
  const cam = camera(45);
  return {
    scene, camera: cam,
    update(t) {
      moms.forEach((M, k) => {
        const tk = t - k * 0.028; const x = momX(tk); const v = Math.cos(tk * TAU * 1.35);
        M.root.position.set(x, 0, 0.35 - k * 0.05);
        M.root.rotation.y = v * 0.35;
        M.rig.rotation.z = -v * 0.12;
        M.rig.position.y = Math.abs(Math.sin(tk * 18)) * 0.08;
        M.legL.rotation.x = Math.sin(tk * 36) * 0.9; M.legR.rotation.x = -Math.sin(tk * 36) * 0.9;
        M.armL.rotation.x = -1.2 + Math.sin(tk * 30) * 0.3; M.armR.rotation.x = -1.2 - Math.sin(tk * 30) * 0.3;
        M.armL.rotation.z = 0.25; M.armR.rotation.z = -0.25;
        setMouth(M, 'grin', 1.3); blinkEyes(M, tk, 1.1);
        M.bun.rotation.z = Math.sin(tk * 20) * 0.1;
      });
      shirts.forEach((g, i) => {
        const t0 = 0.15 + i * 0.27, u = (t - t0) / 0.42;
        const land = [TX + jit[i][0], tableY + 0.12 + i * 0.125, TZ + jit[i][0]];
        if (u < 0) { g.visible = false; return; }
        g.visible = true;
        if (u >= 1) { at(g, ...land, 0, jit[i][1], 0); return; }
        const p0 = [-1.15, 0.9, 0.2];
        const e = ease(u);
        g.position.set(lerp(p0[0], land[0], e), lerp(p0[1], land[1], u) + Math.sin(u * Math.PI) * 1.3, lerp(p0[2], land[2], e));
        g.rotation.set(u * TAU * 1.5 * (1 - u), (1 - u) * 3 + jit[i][1], 0);
      });
      wet.rotation.z = Math.sin(t * 1.8) * 0.04;
      drops.forEach((d, i) => { const ph = (t * 0.9 + i / drops.length) % 1; d.position.set(-0.3 + ((i * 37) % 7 - 3) * 0.1, 2.8 - ph * ph * 2.8, -2.0); d.visible = ph < 0.98; });
      camMove(cam, t, 5, [0.6, 2.6, 8.2], [0.25, 2.4, 7.1], [0.2, 1.9, -0.6], [0.2, 1.95, -0.5]);
    },
    bloom: { strength: 0.2 },
  };
}

// ---------------- s03: mind-reading teacher ----------------
function s03() {
  const scene = base('#fff3c4', '#fff9e6', 0xfff3d6, 12, 30);
  lights(scene, { keyPos: [3, 9, 8], shadow: 6, target: [0, 1, -1], hemiI: 1.0 });
  for (let i = -6; i <= 6; i++) scene.add(at(box(0.98, 0.12, 14, i % 2 ? 0xd9a06a : 0xcc935e, { r: 0.03 }), i, -0.06, 0));
  scene.add(at(box(14, 7, 0.3, 0xfbe7a8, { r: 0.05 }), 0, 3.5, -4.6));
  scene.add(at(box(14, 1.6, 0.1, 0xb7e0ff, { r: 0.03 }), 0, 0.8, -4.42));
  // corkboard with colored notes (no text)
  scene.add(at(box(3.6, 1.8, 0.12, 0xc98a52, { r: 0.05 }), -1.6, 3.9, -4.4));
  [0xff6f9f, 0x7fd8ff, 0xffd23f, 0x9df0b0, 0xb79bff, 0xffffff].forEach((c, i) => scene.add(at(box(0.6, 0.6, 0.03, c, { r: 0.02 }), -2.8 + (i % 3) * 1.2 + (i > 2 ? 0.3 : 0), 4.3 - Math.floor(i / 3) * 0.8, -4.32, 0, 0, (i % 2 ? 0.08 : -0.06))));
  // shelf of books
  scene.add(at(box(2.4, 0.12, 0.5, 0xffffff, { r: 0.04 }), 2.4, 3.3, -4.2));
  for (let i = 0; i < 8; i++) scene.add(at(box(0.22, 0.6 + (i % 3) * 0.1, 0.4, [0xff4f6d, 0x4f9dff, 0xffd23f, 0x3fcf7a][i % 4], { r: 0.04 }), 1.45 + i * 0.27, 3.66 + (i % 3) * 0.05, -4.2));
  // window
  scene.add(at(box(1.8, 1.6, 0.12, 0xffffff, { r: 0.05 }), 2.4, 5.0, -4.42));
  scene.add(at(box(1.6, 1.4, 0.05, mat(0x9fe0ff, { emissive: 0x9fe0ff, emissiveIntensity: 0.6 }), { r: 0.02 }), 2.4, 5.0, -4.34));
  // teacher
  scene.add(at(box(3.4, 0.7, 1.8, 0xc98a52, { r: 0.08 }), 0.6, 0.35, -3.1));
  const Te = makeTeacher(); at(Te.root, 0.62, 0.7, -3.1); Te.root.scale.setScalar(1.12); scene.add(Te.root);
  Te.eyes.forEach(e => { e.wm.color.set(0x8fe0ff); e.wm.emissive = new THREE.Color(0x2fb8ff); e.wm.emissiveIntensity = 3; e.pupil.visible = false; });
  const haloM = glow(0x3fc4ff, 3); haloM.transparent = true;
  const halo = noShadow(tor(0.95, 0.05, haloM)); halo.rotation.x = Math.PI / 2 - 0.15; Te.head.add(halo); halo.position.y = 0.55;
  const waveM = glow(0x6fd8ff, 2); waveM.transparent = true;
  const wave = noShadow(tor(0.95, 0.025, waveM)); wave.rotation.x = Math.PI / 2 - 0.15; Te.head.add(wave); wave.position.y = 0.55;
  const pl = new THREE.PointLight(0x4fc8ff, 6, 6, 1.5); Te.head.add(pl); pl.position.set(0, 0.6, 0.8);
  // kids at desks
  const kidsCfg = [
    { x: -1.3, o: { hair: 'spiky', hairColor: 0x5a3a22, shirt: 0xff4f6d, seed: 21 } },
    { x: 0.0, o: { hair: 'bun', hairColor: 0x2a2236, shirt: 0xb36bff, skin: 0xd99a6c, seed: 22 } },
    { x: 1.3, o: { hair: 'spiky', hairColor: 0xffd23f, shirt: 0x3fcf7a, seed: 23, glasses: 'round' } },
  ];
  const kids = kidsCfg.map(({ x, o }, i) => {
    const K = makeKid({ ...o, hs: 0.9, bodyW: 0.78, bodyH: 0.6 }); at(K.root, x, 0, 0.1); sit(K, 0.75); scene.add(K.root);
    // desk + paper + pencil
    scene.add(at(box(1.15, 0.1, 0.75, 0xffd8a8, { r: 0.04 }), x, 1.32, 0.85));
    scene.add(at(box(1.05, 1.25, 0.06, 0xff9a6a, { r: 0.03 }), x, 0.65, 1.2));
    scene.add(at(box(0.42, 0.015, 0.55, 0xffffff, { r: 0.005 }), x - 0.05, 1.38, 0.85, 0, 0.15 - i * 0.1));
    scene.add(at(cyl(0.025, 0.025, 0.5, 0xffd23f, 6), x + 0.3, 1.4, 0.8, Math.PI / 2, 0, 0.6));
    const sweat = sph(0.05, mat(0x9fe0ff, { roughness: 0.1 }), 12); sweat.scale.y = 1.4; K.head.add(sweat);
    K.armL.rotation.x = K.armR.rotation.x = -1.1;
    return { K, sweat, i };
  });
  const cam = camera(48);
  return {
    scene, camera: cam,
    update(t) {
      idle(Te, t, { blink: false });
      Te.head.rotation.y = Math.sin(t * 0.9) * 0.35; Te.head.rotation.x = 0.12;
      Te.brows.forEach((b, i) => b.rotation.z = (i ? -1 : 1) * 0.3);
      setMouth(Te, 'grin', 0.35);
      Te.armL.rotation.x = Te.armR.rotation.x = -0.25;
      const pulse = 0.5 + 0.5 * Math.sin(t * 6);
      halo.scale.setScalar(1 + pulse * 0.08); haloM.emissiveIntensity = 1.5 + pulse * 2;
      const w = (t * 0.9) % 1; wave.scale.setScalar(1 + w * 0.9); waveM.opacity = 1 - w; wave.position.y = 0.55 + w * 0.2;
      pl.intensity = 1.5 + pulse * 1.5;
      Te.eyes.forEach(e => e.wm.emissiveIntensity = 2.2 + pulse * 1.5);
      kids.forEach(({ K, sweat, i }) => {
        K.rig.position.x = Math.sin(t * 47 + i * 2) * 0.03;
        K.rig.position.y = Math.abs(Math.sin(t * 31 + i)) * 0.02;
        K.head.rotation.z = Math.sin(t * 39 + i) * 0.05;
        K.head.rotation.y = Math.sin(t * 0.7 + i * 2) * 0.25;
        K.eyes.forEach(e => { e.pupil.position.x = Math.sin(t * 1.6 + i) * 0.04; e.pupil.position.y = 0.015; });
        blinkEyes(K, t, 1.15, i * 3);
        K.brows.forEach((b, j) => { b.rotation.z = (j ? 1 : -1) * 0.35; b.position.y = 0.9 * 0.82; });
        setMouth(K, 'grin', 0.22 + Math.abs(Math.sin(t * 25 + i)) * 0.08);
        const sp = (t * 0.6 + i * 0.33) % 1; sweat.position.set(0.47 * 0.9, 0.62 - sp * 0.4, 0.15); sweat.visible = sp < 0.95;
        K.armL.rotation.z = -0.15 + Math.sin(t * 40 + i) * 0.03; K.armR.rotation.z = 0.15 - Math.sin(t * 40 + i) * 0.03;
      });
      const k = easeIO(t / 5);
      look(cam, [lerp(-0.2, 0.2, k), lerp(4.7, 4.5, k), lerp(8.4, 7.6, k)], [0.05, 2.35, -1.2]);
    },
    bloom: { strength: 0.5, threshold: 2.0 },
  };
}

// ---------------- s05: invisible grandma ----------------
function s05() {
  const scene = base('#ffe1c8', '#fff2e4', 0xffe6d2, 12, 30);
  lights(scene, { key: 0xffe2b8, keyPos: [-4, 8, 7], shadow: 7, target: [0, 1, -1], hemiI: 1.15 });
  for (let i = -7; i <= 7; i++) scene.add(at(box(0.98, 0.12, 14, i % 2 ? 0xb4794a : 0xa86f42, { r: 0.03 }), i, -0.06, 0));
  scene.add(at(box(16, 7, 0.3, 0xf7b5c8, { r: 0.05 }), 0, 3.5, -3.6));
  for (let i = 0; i < 18; i++) scene.add(at(box(0.12, 7, 0.03, 0xfcc8d6, { r: 0.01 }), -8 + i * 0.95, 3.5, -3.43));
  scene.add(at(box(16, 0.22, 0.1, 0xffffff), 0, 0.11, -3.42));
  scene.add(at(cyl(2.2, 2.2, 0.05, 0x8fd0c0, 40), -0.6, 0.03, -0.9));
  scene.add(at(cyl(1.6, 1.6, 0.06, 0xffe08a, 40), -0.6, 0.04, -0.9));
  // picture frames (abstract colours only)
  [[-2.2, 3.6, 0xffd23f], [0.6, 3.9, 0x7fd8ff]].forEach(([x, y, c]) => { scene.add(at(box(1.1, 0.9, 0.08, 0xc98a52, { r: 0.04 }), x, y, -3.4)); scene.add(at(box(0.85, 0.65, 0.04, c, { r: 0.02 }), x, y, -3.34)); scene.add(at(sph(0.15, 0xff6f9f, 12), x - 0.15, y - 0.05, -3.3)); });
  // armchair (floral)
  const ch = new THREE.Group(); const cc = 0xff8fb8;
  ch.add(at(box(1.7, 0.6, 1.3, cc, { r: 0.18 }), 0, 0.45, 0));
  ch.add(at(box(1.7, 1.5, 0.4, cc, { r: 0.18 }), 0, 1.2, -0.5));
  for (const s of [-1, 1]) ch.add(at(box(0.35, 0.95, 1.3, cc, { r: 0.15 }), s * 0.85, 0.6, 0));
  ch.add(at(box(1.15, 0.2, 1.0, 0xffb3cf, { r: 0.09 }), 0, 0.82, 0.08));
  const fr = rng(5);
  for (let i = 0; i < 46; i++) {
    const c = [0xffffff, 0xffd23f, 0x7ee0c0, 0xff4f6d][i % 4]; const f = sph(0.06, c, 10); f.scale.z = 0.35;
    if (i < 22) at(f, (fr() - 0.5) * 1.5, 0.6 + fr() * 1.25, -0.29);
    else if (i < 34) at(f, (fr() < 0.5 ? -1 : 1) * 0.85 + (fr() - 0.5) * 0.2, 0.25 + fr() * 0.6, 0.66);
    else at(f, (fr() - 0.5) * 1.5, 0.2 + fr() * 0.45, 0.66);
    ch.add(f);
  }
  for (const x of [-0.7, 0.7]) ch.add(at(cyl(0.06, 0.04, 0.2, 0x7a4a2a, 8), x, 0.1, 0.45));
  at(ch, -0.7, 0, -1.6, 0, 0.25, 0); scene.add(ch);
  // side table + lamp
  scene.add(at(box(0.8, 0.9, 0.8, 0xc98a52, { r: 0.08 }), 1.1, 0.45, -2.3));
  scene.add(at(cyl(0.08, 0.12, 0.7, 0x7b5cff, 10), 1.1, 1.25, -2.3));
  scene.add(at(cyl(0.3, 0.45, 0.5, mat(0xfff0c0, { emissive: 0xffd88a, emissiveIntensity: 0.9 }), 20), 1.1, 1.8, -2.3));
  const lampL = new THREE.PointLight(0xffc880, 5, 6, 1.5); lampL.position.set(1.1, 1.8, -2.0); scene.add(lampL);
  // knitting
  const knit = new THREE.Group(); scene.add(knit);
  const n1 = at(cyl(0.025, 0.02, 0.9, 0xc0c4d0, 8), 0, 0, 0), n2 = at(cyl(0.025, 0.02, 0.9, 0xc0c4d0, 8), 0, 0, 0);
  n1.add(at(sph(0.05, 0xff4f6d, 8), 0, 0.45, 0)); n2.add(at(sph(0.05, 0xff4f6d, 8), 0, 0.45, 0));
  knit.add(n1, n2);
  const scarf = new THREE.Group(); knit.add(scarf);
  const rows = [];
  for (let i = 0; i < 26; i++) { const rr = box(0.5, 0.075, 0.07, [0xff4f6d, 0xffffff, 0x3fb4a5][Math.floor(i / 2) % 3], { r: 0.025 }); rr.position.y = -0.08 - i * 0.075; scarf.add(rr); rows.push(rr); }
  // yarn ball
  const yarn = grp(sph(0.22, 0xff4f6d, 20), at(tor(0.2, 0.025, 0xd93a58), 0, 0, 0, 0.7), at(tor(0.2, 0.025, 0xd93a58), 0, 0, 0, -0.5, 0.8)); at(yarn, 0.3, 0.22, -0.6); scene.add(yarn);
  // teacup + saucer
  const cup = new THREE.Group(); scene.add(cup);
  cup.add(at(cyl(0.18, 0.13, 0.24, 0xffffff, 20), 0, 0, 0)); cup.add(at(tor(0.08, 0.025, 0xffffff), 0.2, 0.02, 0, 0, 0, 0));
  cup.add(at(cyl(0.16, 0.16, 0.02, 0x9a5b2e, 20), 0, 0.1, 0)); cup.add(at(tor(0.18, 0.015, 0x7fd8ff), 0, 0.12, 0, Math.PI / 2));
  const saucer = at(cyl(0.3, 0.22, 0.04, 0xffffff, 24), 0, 0, 0); scene.add(saucer);
  const steam = []; for (let i = 0; i < 3; i++) { const s = sph(0.05, mat(0xffffff, { transparent: true, opacity: 0.6 }), 10); noShadow(s); scene.add(s); steam.push(s); }
  // foreground doorway wall + Tobi peeking
  scene.add(at(box(3, 6, 0.35, 0xf7b5c8, { r: 0.04 }), 2.75, 3, 1.4));
  scene.add(at(box(0.22, 6, 0.5, 0xffffff, { r: 0.06 }), 1.25, 3, 1.4));
  const T = makeTobi(); at(T.root, 1.85, 0, 0.75); scene.add(T.root);
  const cam = camera(45);
  return {
    scene, camera: cam,
    update(t) {
      // knitting needles hovering above seat
      knit.position.set(-0.7 + 0.05, 1.55 + Math.sin(t * 1.5) * 0.04, -1.25);
      knit.rotation.y = 0.25;
      n1.rotation.set(0.2, 0, 0.8 + Math.sin(t * 9) * 0.18); n1.position.set(-0.05 + Math.sin(t * 9) * 0.04, 0, 0.02);
      n2.rotation.set(-0.2, 0, -0.8 - Math.sin(t * 9 + 1.5) * 0.18); n2.position.set(0.05, 0, -0.02);
      const nr = Math.min(rows.length, 7 + Math.floor(t * 3.8));
      rows.forEach((rr, i) => { rr.visible = i < nr; rr.position.x = Math.sin(t * 2 + i * 0.4) * 0.02 * i * 0.2; });
      scarf.rotation.x = Math.sin(t * 1.6) * 0.05; scarf.position.y = -0.05;
      yarn.rotation.y = t * 1.2; yarn.rotation.x = Math.sin(t * 3) * 0.1;
      // teacup sip cycle
      const sip = Math.max(0, Math.sin(t * 1.3 - 1)) ;
      cup.position.set(0.55 + Math.sin(t * 0.9) * 0.08, 1.75 + Math.sin(t * 1.7) * 0.06 + sip * 0.25, -1.15);
      cup.rotation.set(0, 0.4, sip * 0.9);
      saucer.position.set(0.5, 1.2 + Math.sin(t * 1.7 + 0.5) * 0.04, -1.15);
      steam.forEach((s, i) => { const p = (t * 0.5 + i / 3) % 1; s.position.set(cup.position.x + Math.sin(p * 6 + i) * 0.05, cup.position.y + 0.2 + p * 0.6, cup.position.z); s.scale.setScalar(0.6 + p); s.material.opacity = 0.6 * (1 - p); });
      // Tobi peeking: lean out from behind wall, squinting
      const lean = 0.28 + sr(t, 0.2, 1.4) * 0.12 + Math.sin(t * 1.4) * 0.03;
      T.root.rotation.set(0, -0.35, lean);
      T.head.rotation.set(0.05, -0.3 + Math.sin(t * 0.8) * 0.1, 0.1);
      T.armL.rotation.set(-1.1, 0, -0.3);
      T.armR.rotation.set(0, 0, 0.1);
      const sq = 0.35 + 0.08 * Math.sin(t * 2.3);
      T.eyes.forEach(e => { e.g.scale.y = sq; e.pupil.position.x = -0.04; });
      T.brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * 0.25; b.position.y = 0.72; });
      setMouth(T, 'grin', 0.3);
      T.mouth.rotation.z = 0.12;
      camMove(cam, t, 5, [-0.2, 2.2, 6.8], [0.15, 2.05, 5.6], [0.05, 1.55, -0.8], [0.15, 1.6, -0.6]);
    },
  };
}

// ---------------- shared kitchen helpers ----------------
export function kitchenScene(o = {}) {
  const scene = o.night ? base('#0d1530', '#1a2650', 0x141c3a, 10, 26) : base('#ffe7cf', '#fff4e8', 0xfff0e0, 12, 30);
  const K = makeKitchen(scene, o);
  return { scene, K };
}
export function makeTable(scene, x, z, y = 1.25) {
  scene.add(at(box(2.6, 0.12, 1.7, 0xffffff, { r: 0.05 }), x, y, z));
  scene.add(at(box(2.68, 0.3, 1.78, 0xff6f9f, { r: 0.04 }), x, y - 0.12, z));
  for (let i = 0; i < 8; i++) scene.add(at(box(0.3, 0.04, 0.04, 0xffffff, { r: 0.01 }), x - 1.1 + i * 0.32, y - 0.12, z + 0.9));
  for (const dx of [-1.15, 1.15]) for (const dz of [-0.7, 0.7]) scene.add(at(box(0.12, y, 0.12, 0xc98a52, { r: 0.04 }), x + dx, y / 2, z + dz));
}

// ---------------- s07: ...and waited ----------------
function s07() {
  const { scene, K } = kitchenScene({ clock: true, clockPos: [2.9, 4.55, -4.05], clockScale: 1.1 });
  lights(scene, { keyPos: [5, 9, 7], shadow: 6, target: [1, 1, -1], hemiI: 1.1 });
  const T = makeTobi(); at(T.root, 1.25, 0, -0.6); scene.add(T.root);
  // cricket
  const cr = new THREE.Group();
  const cg = 0x4fc43a;
  cr.add(at(box(0.16, 0.1, 0.3, cg, { r: 0.04 }), 0, 0.09, 0));
  cr.add(at(sph(0.07, 0x5ad84a, 12), 0, 0.12, 0.17));
  for (const s of [-1, 1]) {
    cr.add(at(sph(0.02, 0x111111, 8), s * 0.04, 0.16, 0.22));
    cr.add(at(box(0.03, 0.18, 0.03, 0x3a9a2a, { r: 0.01 }), s * 0.1, 0.12, -0.08, -0.9, 0, s * 0.5));
    cr.add(at(box(0.025, 0.1, 0.025, 0x3a9a2a, { r: 0.01 }), s * 0.09, 0.04, 0.08, 0, 0, s * 0.6));
  }
  const ants = [-1, 1].map(s => { const a = at(cyl(0.006, 0.006, 0.3, 0x2a6a1a, 4), s * 0.03, 0.27, 0.25, 0.7, 0, s * 0.3); cr.add(a); return a; });
  cr.traverse(o => o.isMesh && (o.castShadow = true));
  cr.scale.setScalar(1.5); at(cr, 0.35, 0, 1.6, 0, 0.7, 0); scene.add(cr);
  const cam = camera(45);
  return {
    scene, camera: cam,
    update(t) {
      const effort = sr(t, 0.2, 1.2) * (1 - sr(t, 4.9, 5.4) * 0.6);
      const tr = 0.012 + 0.025 * sr(t, 0.5, 4.5);
      T.rig.position.set(Math.sin(t * 61) * tr * effort, -0.04 * effort + Math.abs(Math.sin(t * 43)) * 0.01, 0);
      T.head.rotation.set(0.1 * effort, 0, Math.sin(t * 57) * 0.03 * effort);
      T.armL.rotation.set(-0.25 * effort, 0, -0.42 * effort + Math.sin(t * 50) * 0.03);
      T.armR.rotation.set(-0.25 * effort, 0, 0.42 * effort - Math.sin(t * 50) * 0.03);
      T.armL.position.y = T.armR.position.y = T.hipY + 0.14 + 0.7 - 0.1 + 0.06 * effort;
      T.skinMat.color.set(SKIN).lerp(new THREE.Color(0xff7d6a), sr(t, 0.8, 4.8) * 0.75 * (1 - sr(t, 4.9, 5.6)));
      const peek = sr(t, 5.0, 5.2);
      if (peek > 0.5) {
        setEyes(T, 'open'); T.eyes[0].g.visible = false; T.closed[0].visible = true;
        T.eyes[1].g.scale.y = 1;
      } else setEyes(T, 'closed');
      T.closed.forEach(c => c.rotation.z = 0);
      T.brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * -0.35 * effort; b.position.y = 0.8 - 0.06 * effort; });
      setMouth(T, 'grin', 0.35); T.mouth.scale.x = 1 - 0.2 * effort;
      K.clock.minute.rotation.z = -t * 9; K.clock.hour.rotation.z = -t * 0.75;
      const hop = clamp((t - 3.2) / 0.35);
      cr.position.set(0.35 - hop * 0.35, Math.sin(hop * Math.PI) * 0.35, 1.6 + hop * 0.15);
      ants.forEach((a, i) => a.rotation.z = (i ? 1 : -1) * 0.3 + Math.sin(t * 5 + i) * 0.15);
      camMove(cam, t, 6, [1.75, 2.0, 6.2], [1.5, 2.15, 4.7], [1.4, 2.25, -1.2], [1.35, 2.25, -1.0], ease);
    },
  };
}

// ---------------- s08: talking to the toaster ----------------
function s08() {
  const { scene, K } = kitchenScene();
  lights(scene, { keyPos: [3, 9, 7], shadow: 6, target: [0, 1.5, -2.5], hemiI: 1.15 });
  const To = makeToaster({ envI: 0.4 }); at(To.root, 0.55, K.topY, -3.35, 0, -0.5, 0); scene.add(To.root);
  const T = makeTobi(); at(T.root, -0.75, 0, -2.25, 0, 0.75, 0); scene.add(T.root);
  const sparks = []; const r = rng(8);
  for (let i = 0; i < 46; i++) {
    const c = [0xffd23f, 0xff6fd0, 0x6fe8ff, 0xffffff][i % 4];
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.035 + r() * 0.035), glow(c, 3)); scene.add(m);
    sparks.push({ m, u0: r(), sp: 0.15 + r() * 0.2, rad: 0.12 + r() * 0.28, ph: r() * TAU, w: 3 + r() * 4 });
  }
  const A = new THREE.Vector3(-0.45, 2.0, -2.0), B = new THREE.Vector3(0.3, 2.25, -2.95);
  const cam = camera(45);
  return {
    scene, camera: cam,
    update(t) {
      idle(T, t, { amp: 0.5, blink: false });
      const amaze = sr(t, 0.3, 1.0);
      blinkEyes(T, t, 1 + 0.3 * amaze);
      T.eyes.forEach(e => e.g.scale.x = 1 + 0.25 * amaze);
      T.brows.forEach(b => b.position.y = 0.8 + 0.08 * amaze);
      if (t < 3.3) setMouth(T, 'O', 0.6 + 0.6 * amaze); else setMouth(T, 'grin', 1.5);
      T.head.rotation.x = -0.12;
      T.armL.rotation.set(-0.3 * amaze, 0, -0.15); T.armR.rotation.set(-0.6 * amaze, 0, 0.3 * amaze);
      // toaster talks
      const talk = (t > 0.6 && t < 2.8) || (t > 3.4 && t < 4.7);
      To.mouth.scale.y = talk ? 0.35 + 0.75 * Math.abs(Math.sin(t * 11)) * (0.6 + 0.4 * Math.sin(t * 3.7)) : 0.6;
      To.rig.rotation.z = Math.sin(t * 5.5) * 0.04 * (talk ? 1 : 0.3);
      To.rig.position.y = talk ? Math.abs(Math.sin(t * 11)) * 0.03 : 0;
      const tb = blinkAmt(t, 4); To.eyes.forEach(e => { e.g.scale.y = 1 - 0.92 * tb; e.pupil.position.x = -0.05; });
      To.brows.forEach((b, i) => b.position.y = 0.92 + (talk ? Math.abs(Math.sin(t * 5.5)) * 0.04 : 0));
      sparks.forEach((s, i) => {
        const u = (s.u0 + t * s.sp) % 1;
        const p = A.clone().lerp(B, u);
        p.y += Math.sin(u * Math.PI) * 0.35;
        const a = s.ph + t * s.w; const rr = s.rad * Math.sin(u * Math.PI);
        p.x += Math.cos(a) * rr * 0.6; p.y += Math.sin(a) * rr; p.z += Math.cos(a) * rr * 0.6;
        s.m.position.copy(p); s.m.rotation.set(t * 4 + i, t * 3, 0);
        s.m.scale.setScalar(0.4 + Math.sin(u * Math.PI) * (0.8 + 0.4 * Math.sin(t * 9 + i)));
      });
      const k = easeIO(t / 5);
      look(cam, [lerp(-0.5, 0.4, k), lerp(2.35, 2.2, k), lerp(3.4, 2.8, k)], [-0.1, 1.95, -2.7]);
    },
    bloom: { strength: 0.4, threshold: 3.0 },
  };
}

// ---------------- s09: everybody laughed ----------------
function s09() {
  const { scene } = kitchenScene();
  lights(scene, { keyPos: [3, 9, 8], shadow: 7, target: [0, 1, -1], hemiI: 1.15 });
  const cast = [[makeMom(), -1.5], [makeTeacher(), 0.02], [makeMailman(), 1.55]];
  cast.forEach(([R, x], i) => { at(R.root, x, 0, -1.3, 0, -x * 0.12, 0); scene.add(R.root); setEyes(R, 'happy'); });
  const cam = camera(48);
  return {
    scene, camera: cam,
    update(t) {
      cast.forEach(([R], i) => {
        const ph = i * 1.3, f = 8.5 + i * 0.7;
        const b = Math.abs(Math.sin(t * f + ph));
        R.rig.position.y = b * 0.13;
        R.rig.rotation.x = -0.12 - b * 0.06;
        R.rig.rotation.z = Math.sin(t * 2.1 + ph) * 0.08;
        R.head.rotation.x = -0.38 - Math.sin(t * f * 2 + ph) * 0.07;
        R.head.rotation.z = Math.sin(t * 2.1 + ph) * 0.1;
        setMouth(R, 'grin', 2.4 + Math.sin(t * f * 2 + ph) * 0.4);
        R.armL.rotation.set(-0.75, 0, 0.75 + Math.sin(t * f + ph) * 0.08);
        R.armR.rotation.set(-0.75, 0, -0.75 - Math.sin(t * f + ph) * 0.08);
        if (i === 1) { R.armR.rotation.set(-0.3 + Math.sin(t * f) * 0.4, 0, -0.2); } // teacher slaps knee
        R.legL.rotation.x = Math.sin(t * f + ph) * 0.08;
      });
      const sh = 0.035;
      const sx = noise(t * 9, 1) * sh, sy = noise(t * 9, 2) * sh;
      const k = easeIO(t / 5);
      look(cam, [lerp(-0.3, 0.3, k) + sx, 2.3 + sy, lerp(6.8, 6.1, k)], [sx * 0.5, 2.0 + sy * 0.5, -1.3]);
    },
  };
}

// ---------------- night kitchen lighting ----------------
export function nightLights(scene, target) {
  const L = lights(scene, { key: 0x9ab8ff, keyI: 1.6, keyPos: [-5, 7, 5], target, sky: 0x4a64b0, ground: 0x1c2240, hemiI: 0.9, rim: 0x7f9fff, rimI: 1.2, rimPos: [-2, 5, -6], shadow: 5 });
  return L;
}

// ---------------- s10: the toaster whispers ----------------
function s10() {
  const { scene, K } = kitchenScene({ night: true });
  nightLights(scene, [0, 1.8, -2.8]);
  const To = makeToaster({ envI: 0.15, rough: 0.35 }); at(To.root, 0.72, K.topY, -3.3, 0, -0.55, 0); scene.add(To.root);
  To.slotGlow.forEach(m => m.emissiveIntensity = 4);
  const warm = new THREE.PointLight(0xff8a3a, 2.5, 4, 1.6); warm.position.set(0.05, 2.2, -2.45); scene.add(warm);
  const warmFace = new THREE.PointLight(0xffa860, 1.5, 3, 1.5); warmFace.position.set(0.0, 2.1, -1.6); scene.add(warmFace);
  const T = makeTobi(); at(T.root, -0.62, 0, -2.25, 0, 0.3, 0); scene.add(T.root);
  const sweat = sph(0.05, mat(0x9fe0ff, { roughness: 0.1 }), 12); sweat.scale.y = 1.4; T.head.add(sweat);
  const cam = camera(42);
  return {
    scene, camera: cam,
    update(t) {
      // toaster leans in and whispers
      const lean = sr(t, 0.2, 1.4);
      To.rig.rotation.set(0, 0, 0.2 * lean + Math.sin(t * 1.5) * 0.02);
      To.rig.position.x = -0.12 * lean;
      To.eyes[0].g.scale.y = 1; To.eyes[1].g.scale.y = 1;
      To.eyes[0].g.scale.y = 0.42; // narrowed eye
      To.brows[0].rotation.z = -0.45; To.brows[0].position.y = 0.84;
      To.brows[1].rotation.z = 0.15;
      To.eyes.forEach(e => e.pupil.position.x = -0.06);
      const talk = t > 1.0 && t < 5.4;
      To.mouth.scale.set(0.6, talk ? 0.2 + 0.35 * Math.abs(Math.sin(t * 9)) : 0.25, 1);
      To.slotGlow.forEach(m => m.emissiveIntensity = 3.5 + Math.sin(t * 7) * 0.5);
      warm.intensity = 2.5 + Math.sin(t * 7) * 0.4;
      // Tobi's eyes widen slowly
      const wide = sr(t, 0.8, 5.0);
      T.rig.position.y = 0; T.rig.rotation.z = -0.04 * wide;
      T.head.rotation.set(-0.04, -0.12 + 0.06 * Math.sin(t * 0.6), 0.05 * wide);
      T.eyes.forEach(e => { e.g.scale.set(1 + 0.4 * wide, 1 + 0.55 * wide, 1); e.pupil.scale.setScalar(1 - 0.45 * wide); e.pupil.position.x = 0.035 * wide; });
      T.brows.forEach(b => b.position.y = 0.8 + 0.1 * wide);
      setMouth(T, wide > 0.5 ? 'O' : 'grin', wide > 0.5 ? 0.35 + wide * 0.35 : 0.25);
      T.armL.rotation.set(0, 0, -0.08); T.armR.rotation.set(0, 0, 0.08);
      const sp = clamp((t - 3) / 2.5); sweat.visible = t > 3; sweat.position.set(-0.47, 0.75 - sp * 0.35, 0.2);
      const k = easeIO(t / 6);
      look(cam, [lerp(0.25, 0.1, k), lerp(2.35, 2.2, k), lerp(2.6, 1.5, k)], [0.0, lerp(2.05, 2.0, k), -2.8]);
    },
    bloom: { strength: 0.45, threshold: 1.6 },
  };
}

// ---------------- s12: part two? ask the toaster ----------------
function s12() {
  const { scene, K } = kitchenScene({ wall: 0xffb98f });
  scene.background = gradientBg('#ffb06a', '#ffe2b8'); scene.fog.color.set(0xffd2a0);
  lights(scene, { key: 0xffb765, keyI: 3.4, keyPos: [-6, 6, 6], target: [0, 2, -3], sky: 0xffd9a8, ground: 0xa8704a, hemiI: 1.1, rim: 0xffc890, rimI: 2.2, rimPos: [4, 6, -2], shadow: 5 });
  const gl = new THREE.PointLight(0xffa860, 4, 6, 1.5); gl.position.set(0, 3.2, -1); scene.add(gl);
  const To = makeToaster({ envI: 0.8 }); at(To.root, 0.75, K.topY, -3.35, 0, -0.35, 0); scene.add(To.root);
  const T = makeTobi(); at(T.root, -0.95, 0, -3.1, 0, 0.25, 0); sit(T, K.topY); scene.add(T.root);
  T.legL.rotation.x = -Math.PI / 2 + 0.35; T.legR.rotation.x = -Math.PI / 2 + 0.2;
  T.thumbL.visible = true;
  const cam = camera(45);
  const C = new THREE.Vector3(-0.15, 2.35, -3.15);
  return {
    scene, camera: cam,
    update(t) {
      idle(T, t, { amp: 0.6 });
      T.root.rotation.y = 0.25;
      const thumbs = sr(t, 0.9, 1.4);
      T.armL.rotation.set(-1.25 * thumbs, 0, -0.08 - 0.15 * thumbs + Math.sin(t * 3) * 0.03 * thumbs);
      T.armR.rotation.set(-0.3, 0, 0.35);
      setMouth(T, 'grin', 1.25 + 0.2 * thumbs);
      if (t > 2.6 && t < 3.6) setEyes(T, 'happy'); else setEyes(T, 'open');
      T.head.rotation.y = 0.15 + Math.sin(t * 0.8) * 0.06;
      T.legL.rotation.x = -Math.PI / 2 + 0.3 + Math.sin(t * 3) * 0.2; T.legR.rotation.x = -Math.PI / 2 + 0.3 - Math.sin(t * 3) * 0.2;
      // toaster wink
      const wink = clamp(1 - Math.abs(t - 2.2) / 0.3);
      To.eyes[1].g.scale.y = 1 - 0.92 * wink;
      To.eyes[0].g.scale.y = 1 - 0.92 * blinkAmt(t + 1.4, 6);
      To.brows[1].position.y = 0.92 - 0.06 * wink; To.brows[1].rotation.z = -0.1 - 0.3 * wink;
      To.mouth.scale.y = 1 + 0.5 * wink; To.mouth.rotation.z = 0.15 * wink;
      To.rig.rotation.z = Math.sin(t * 2) * 0.03 + 0.06 * wink;
      To.eyes.forEach(e => e.pupil.position.x = 0.01);
      const a = lerp(-0.42, 0.38, easeIO(t / 5));
      const R0 = 5.7;
      cam.position.set(C.x + Math.sin(a) * R0, 2.95, C.z + Math.cos(a) * R0);
      cam.lookAt(C);
    },
    bloom: { strength: 0.25 },
  };
}

import { s04, s06, s11, s13, s14, s15 } from './shots2.js';
import * as P2 from './shots3.js';
import * as P3 from './shots4.js';
import * as P4 from './shots5.js';
import * as P6 from './shots6.js';
import * as P7 from './shots7.js';
import * as P8 from './shots8.js';
import * as P9 from './shots9.js';
export const SHOTS = { ...P9.Y3, ...P8.Y2, ...P7.Z2, ...P6.Z1, ...P2.PART2, ...P3.PART3, ...P4.PART3R, s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12, s13, s14, s15 };
