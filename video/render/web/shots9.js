// Zombie Ep3 "Low Battery" (finale) — shots y301a..y312, same dynamic language as Ep2 v2 (shots8.js).
// Voice: assets/vo_z3.wav, lips_z3.json (k: N Tobi, Z zombies, Y Zoey, D Dad). Post FX via fx(t) in index.html.
import {
  THREE, at, box, sph, cyl, mat, glow, lights, camera, look, lerp, easeIO, sr, clamp, rng, noise, noShadow,
  makeTobi, makeMom, makeTeacher, makeMailman, makeKid, makeHouse, makeTree, idle,
} from './lib.js';
import { base } from './shots.js';
import { faceFill, runCycle } from './shots3.js';
import { emote, talk, apply, lipFrame, upgradeFace } from './face.js';
import { makeZoey, makeDad, makeBarber, makeDriver, person, zface, zwalk, glowEyes, handPos, screen, phoneMesh, selfie } from './shots6.js';
import { watermelon, puff, bellyPose, speedLines, townHall } from './shots7.js';

const LIPS = await (await fetch('./lips_z3.json')).json();
export const Z3_T0 = { y301a: 0, y301b: 1.15, y301c: 2.28, y302: 3.35, y303: 4.9, y304: 7.4, y305: 9.75, y306: 12.45, y307: 15.7, y308: 16.75, y309: 18.25, y310: 21.05, y311: 22.85, y312: 26.85 };
export const Z3_END = 29.5;
const ORDER = Object.keys(Z3_T0);
const DUR = {}; ORDER.forEach((k, i) => { DUR[k] = (i < ORDER.length - 1 ? Z3_T0[ORDER[i + 1]] : Z3_END) - Z3_T0[k]; });
export const Z3_FRAMES = Object.fromEntries(ORDER.map(k => [k, Math.round(DUR[k] * 30) + 2]));
const lip = (s, t, k) => lipFrame(LIPS, Z3_T0[s] + t, k);
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = t => Math.pow(clamp(t), 2);
const pulse = (t, a, d) => { const u = (t - a) / d; return u < 0 || u > 1 ? 0 : Math.sin(u * Math.PI); };
const decay = (t, a, k = 6) => t >= a ? Math.exp(-(t - a) * k) : 0;
const fl = (t, a, len = 0.1) => (t >= a && t < a + len) ? 1 - (t - a) / len : 0;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DET = { angry: 0.55, calm: 0.45 };
const BLOOM = { strength: 0.38, threshold: 1.8 };
const TAU = Math.PI * 2;

// ---------- camera language (as Ep2 v2) ----------
function setFov(cam, f) { if (Math.abs(cam.fov - f) > 1e-4) { cam.fov = f; cam.updateProjectionMatrix(); } }
function hand(cam, t, a = 1, s = 0) { cam.rotateX(noise(t * 2.3, s) * 0.014 * a); cam.rotateY(noise(t * 2.1, s + 3) * 0.014 * a); cam.rotateZ(noise(t * 1.7, s + 5) * 0.012 * a); }
const WL = 0.14;
function whipAmt(t, dur, wIn = 0, wOut = 0) {
  if (wIn && t < WL) return wIn * Math.pow(1 - t / WL, 2) * 0.85;
  if (wOut && t > dur - WL) return -wOut * Math.pow((t - (dur - WL)) / WL, 2) * 0.85;
  return 0;
}
function fxBase(t, dur, wIn, wOut, o = {}) {
  const wa = Math.abs(whipAmt(t, dur, wIn, wOut));
  const sh = o.shake ?? 0, s = o.seed ?? 0;
  return { vig: o.vig ?? 0.34, mb: wa > 0.02 ? 0.055 : (o.mb ?? 0), n: wa > 0.02 ? 8 : 5, sx: noise(t * 47, s) * sh, sy: noise(t * 53, s + 4) * sh, roll: noise(t * 41, s + 9) * sh * 0.0012, flash: o.flash ?? 0, flashCol: o.flashCol, zoom: o.zoom };
}
function alive(R, t, a = 1, lean = 0) {
  const s = R.P.seed, br = Math.sin(t * 2.4 + s) * 0.024 * a;
  R.torso.scale.set(1 - br * 0.4, 1 + br, 1 - br * 0.4);
  R.rig.rotation.set(0, 0, lean + Math.sin(t * 1.3 + s) * 0.03 * a);
  R.rig.scale.set(1, 1, 1);
}
const breathX = (R, t, a = 1) => Math.sin(t * 2.4 + R.P.seed + 1) * 0.035 * a;
function squash(R, k) { R.rig.scale.set(1 + k * 0.45, 1 - k, 1 + k * 0.45); }
function pop(p, t, a, k = 1) { const u = pulse(t, a, 0.4) * k; p.brY += 0.1 * u; p.eyeS += 0.28 * u; p.pupS *= 1 - 0.25 * u; }

// ---------- zombies that can be cured (green fades back to skin) ----------
const ZG = 0x9fd36f, ZNOSE = 0x7fb055;
const SKINS = new Set([0xf1c48f, 0xe7b98a, 0xe9b083, 0xd8a070, 0xe0a877]);
function zombieR(fn, o) {
  const R = fn(o), skin0 = R.P.skin ?? 0xf1c48f, L = [], seen = new Set();
  R.root.traverse(m => {
    if (!m.isMesh || !m.material?.color || seen.has(m.material)) return; const h = m.material.color.getHex();
    if (h === 0xe0a877 || SKINS.has(h) || h === R.P.skin) { seen.add(m.material); L.push([m.material, m.material.color.clone(), new THREE.Color(h === 0xe0a877 ? ZNOSE : ZG)]); }
  });
  L.forEach(([m, c, z]) => m.color.copy(z)); R.P.skin = ZG;
  R.F = upgradeFace(R);
  const lidZ = new THREE.Color(ZG).multiplyScalar(0.93).getHex();
  R.root.traverse(m => { if (!m.isMesh || !m.material?.color || seen.has(m.material)) return; const h = m.material.color.getHex();
    if (h === ZG || h === lidZ) { seen.add(m.material); const k = h === ZG ? 1 : 0.93; L.push([m.material, new THREE.Color(skin0).multiplyScalar(k), new THREE.Color(h)]); } });
  glowEyes(R, 1);
  R.cure = k => L.forEach(([m, c, z]) => m.color.copy(z).lerp(c, clamp(k)));
  return R;
}
// cheap background zombie: facing group g (rotation.y), tilt group b (rotation.x), head H
const SHIRTS = [0x4f7bff, 0xff6fae, 0x2bb3a8, 0xffd21f, 0x8fb8e8, 0xf2f2f2, 0xff8a3d, 0x7b5cff, 0xe8466e, 0x3fbf5a];
const EYE = glow(0x5dff3a, 4);
function mini(i) {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const sh = SHIRTS[i % SHIRTS.length], pa = [0x2a2a3a, 0x34406b, 0x3a3f5a][i % 3];
  b.add(at(box(0.66, 0.72, 0.44, sh, { r: 0.08 }), 0, 0.98, 0));
  for (const s of [-1, 1]) { b.add(at(box(0.24, 0.64, 0.28, pa, { r: 0.05 }), s * 0.17, 0.32, 0)); b.add(at(box(0.17, 0.17, 0.62, ZG, { r: 0.05 }), s * 0.42, 1.18, 0.28)); }
  const H = new THREE.Group(); H.position.y = 1.38; b.add(H);
  H.add(at(box(0.6, 0.56, 0.54, ZG, { r: 0.14 }), 0, 0.28, 0));
  H.add(at(box(0.62, 0.16, 0.56, [0x3b2416, 0x8a3fd6, 0xd9631a, 0x2a2a2a, 0xa7a9b4][i % 5], { r: 0.06 }), 0, 0.55, -0.02));
  const eyes = [-1, 1].map(s => { const e = sph(0.075, EYE, 10); at(e, s * 0.13, 0.3, 0.27); H.add(e); return e; });
  noShadow(g); return { g, b, H, eyes, ph: i * 1.37 };
}
const miniIdle = (m, t, a = 1) => { m.b.rotation.z = Math.sin(t * 2.1 + m.ph) * 0.08 * a; m.H.rotation.z = 0.15 * Math.sin(t * 1.7 + m.ph) * a; m.H.rotation.x = 0.08 * Math.sin(t * 2.6 + m.ph); };

// ---------- sets ----------
const DA = 0.21, RISE = 0.24, R0 = 2.6, NST = 100;
const helix = (s, r = R0, dy = 0) => V(Math.cos(s * DA) * r, (s + 1) * RISE + dy, Math.sin(s * DA) * r);
const faceDown = s => Math.PI - s * DA; // rotation.y facing down the stairs
function nightBase() {
  const scene = base('#05030e', '#1e0e38', 0x0a0618, 14, 55);
  lights(scene, { key: 0x9ab8ff, keyI: 1.0, keyPos: [-6, 22, 10], target: [0, 6, 0], sky: 0x4a64b0, ground: 0x161a34, hemiI: 0.65, rim: 0xb45cff, rimI: 1.8, rimPos: [4, 18, -10], shadow: 14 });
  const st = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
  const r = rng(77); for (let i = 0; i < 120; i++) { const s = st.clone(); const a = r() * TAU, e = 0.25 + r() * 1.1; s.position.set(Math.cos(a) * 48 * Math.cos(e), 8 + Math.sin(e) * 40, Math.sin(a) * 48 * Math.cos(e)); s.scale.setScalar(0.6 + r() * 1.5); scene.add(s); }
  return scene;
}
function stairSet(o = {}) {
  const scene = nightBase();
  scene.add(at(box(60, 0.2, 60, 0x2a2838, { r: 0.05 }), 0, -0.1, 0));
  scene.add(at(cyl(1.6, 1.75, NST * RISE + 4, 0x6a6478, 40), 0, (NST * RISE + 4) / 2, 0));
  const stepM = mat(0x8a8496), edgeM = mat(0xb45cff, { emissive: 0xb45cff, emissiveIntensity: 0.9 });
  for (let i = 0; i < NST; i++) {
    const a = i * DA, g = new THREE.Group(); at(g, Math.cos(a) * R0, (i + 1) * RISE - 0.2, Math.sin(a) * R0, 0, -a, 0);
    g.add(at(box(2.1, 0.4, 0.66, stepM, { r: 0.03 }), 0, 0, 0));
    g.add(noShadow(at(box(0.08, 0.06, 0.62, edgeM), 1.02, 0.2, 0)));
    scene.add(g);
    if (i % 5 === 2) { const p = helix(i, 3.55); scene.add(at(cyl(0.05, 0.05, 1.0, 0x2a2838, 8), p.x, p.y + 0.5, p.z)); const lb = noShadow(at(sph(0.12, glow(0x9dff7a, 2.2), 10), p.x, p.y + 1.05, p.z)); scene.add(lb); }
  }
  for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.4, y = 3 + k * 3.2; scene.add(noShadow(at(box(0.5, 0.8, 0.1, glow(0xffd890, 0.8)), Math.cos(a) * 1.62, y, Math.sin(a) * 1.62, 0, Math.PI / 2 - a, 0))); }
  const pal = [[0xff8fb8, 0x7b5cff], [0x7fd8ff, 0xff5a5a], [0xffd23f, 0x3fb4a5], [0xb79bff, 0xff8a3d], [0x9df0b0, 0xe8466e]];
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + 0.3, rr = 15 + (k % 3) * 3; const [w, rf] = pal[k % 5]; scene.add(at(makeHouse(4, 2.8 + (k % 3) * 0.6, 3.4, w, rf), Math.cos(a) * rr, 0, Math.sin(a) * rr, 0, -a - Math.PI / 2, 0)); }
  const L1 = new THREE.PointLight(0x9a5cff, 30, 26, 1.3); L1.position.set(4, 14, 5); scene.add(L1);
  const L2 = new THREE.PointLight(0x7dff6a, 14, 18, 1.3); L2.position.set(-4, 5, 4); scene.add(L2);
  const L3 = new THREE.PointLight(0xb8c0ff, 22, 22, 1.2); L3.position.set(7, 4, 2); scene.add(L3);
  // zombies standing on the steps (cheap), skipping a range kept for full rigs
  const minis = []; let n = 0;
  for (let i = o.from ?? 4; i < NST; i++) {
    if (o.skip && i >= o.skip[0] && i <= o.skip[1]) continue;
    for (const rr of i % 2 ? [2.2, 3.05] : [2.6]) {
      const m = mini(n++); const p = helix(i, rr); at(m.g, p.x, p.y, p.z, 0, faceDown(i) + (rr - 2.6) * 0.4, 0); scene.add(m.g); minis.push({ ...m, i });
    }
  }
  return { scene, minis, L1, L2 };
}
function topSet(o = {}) {
  const scene = nightBase();
  scene.fog.near = 9; scene.fog.far = 40;
  scene.add(at(box(12.4, 0.3, 9.5, 0x4a4458, { r: 0.04 }), 0, -0.15, -0.6));
  scene.add(at(box(13, 8, 0.6, 0x6a6478, { r: 0.08 }), 0, 4, -5.6));
  scene.add(at(box(8.3, 4.9, 0.3, 0x1a1a22, { r: 0.08 }), 0, 3.7, -5.2));
  const S = screen(512, 288); S.m.fog = false;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4.3), S.m); at(scr, 0, 3.7, -5.04); scene.add(scr);
  for (const s of [-1, 1]) scene.add(at(box(0.5, 1.15, 9.5, 0x5a5468, { r: 0.05 }), s * 6.0, 0.57, -0.6));
  // socket on the inner face of the right parapet + big plug + cable to the screen
  const SX = 5.72, SY = 0.72, SZ = 1.9;
  scene.add(at(box(0.08, 0.8, 0.8, 0xe8e8e8, { r: 0.04 }), SX, SY, SZ));
  for (const dz of [-0.13, 0.13]) scene.add(at(box(0.05, 0.16, 0.06, 0x1a1a1a), SX - 0.04, SY, SZ + dz));
  const plug = new THREE.Group(); scene.add(plug);
  plug.add(at(box(0.42, 0.46, 0.52, 0x15151c, { r: 0.08 }), -0.26, 0, 0));
  plug.add(at(box(0.18, 0.3, 0.36, 0x15151c, { r: 0.06 }), -0.55, 0, 0));
  for (const dz of [-0.13, 0.13]) plug.add(at(box(0.22, 0.05, 0.06, mat(0xd8c070, { metalness: 0.9, roughness: 0.25 })), -0.02, 0, dz));
  const ringM = new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 8, 40), ringM); ring.rotation.y = Math.PI / 2; scene.add(ring);
  const cabM = mat(0x111118, { roughness: 0.5 });
  const cab = new THREE.Mesh(new THREE.BufferGeometry(), cabM); cab.castShadow = true; scene.add(cab);
  const setPlug = (p, rz = 0) => {
    plug.position.copy(p); plug.rotation.set(0, 0, rz);
    const a = p.clone().add(V(-0.62, 0, 0));
    const pts = [a, a.clone().add(V(-0.5, -0.35, 0)), V(Math.min(a.x - 0.8, 4.6), 0.08, Math.min(a.z, 1.4)), V(4.4, 0.08, -2.5), V(3.9, 0.08, -4.8), V(3.9, 1.3, -5.0)];
    cab.geometry.dispose(); cab.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.075, 8, false);
    ring.position.copy(p).add(V(-0.25, 0, 0));
  };
  setPlug(V(SX - 0.04, SY, SZ));
  const L1 = new THREE.PointLight(0x9a5cff, 0, 16, 1.2); L1.position.set(-1, 3.5, -2.5); scene.add(L1);
  const L2 = new THREE.PointLight(0x7dff6a, 0, 14, 1.2); L2.position.set(1.5, 2.5, -2.5); scene.add(L2);
  const amb = new THREE.PointLight(0x8a9cff, 6, 14, 1.4); amb.position.set(0, 5, 4); scene.add(amb);
  const setScreen = (mode, t, k = 1, o = {}) => {
    if (mode === 'off') { S.draw('black', t); const g = S.g; const hh = S.h * Math.max(0.004, 1 - k) * 0.9; g.fillStyle = '#fff'; g.fillRect(S.w * (0.5 - 0.5 * Math.max(0.02, 1 - k * 0.8)), S.h / 2 - hh / 2, S.w * Math.max(0.02, 1 - k * 0.8), hh); S.tex.needsUpdate = true; L1.intensity = 26 * (1 - k); L2.intensity = 12 * (1 - k); return; }
    if (mode === 'black') { S.draw('black', t); L1.intensity = L2.intensity = 0; return; }
    S.draw('spiral', t, { gain: 1.3 * k }); L1.intensity = (26 + 8 * Math.sin(t * 6)) * k; L2.intensity = (12 + 5 * Math.sin(t * 6 + 2)) * k;
  };
  return { scene, S, plug, ring, ringM, setPlug, setScreen, SX, SY, SZ, L1, L2, amb };
}
// horde on the top platform: full rigs in front, cheap ones behind
function horde(scene, o = {}) {
  const S = screen(128, 224);
  const defs = [[makeDad, {}, 0.9, 0.1], [makeMailman, {}, -0.6, -0.4], [makeTeacher, {}, 2.3, -0.5], [makeBarber, {}, -1.7, 0.4], [makeDriver, {}, 3.5, 0.2], [makeMom, {}, 0.3, -1.6],
    [makeKid, { shirt: 0xff8a3d, pants: 0x2a2a3a, hairColor: 0x5a3a1a, seed: 23 }, -2.6, -1.0], [makeDad, { shirt: 0x3fbf5a, sleeve: 0x3fbf5a, apron: 0, mustache: false, hairColor: 0x2a2a2a, seed: 29 }, 1.6, -1.9]];
  const Zs = defs.map(([fn, oo, x, z], i) => { const R = zombieR(fn, oo); at(R.root, x, 0, z, 0, o.ry ?? Math.PI, 0); scene.add(R.root); return { R, x, z, i }; });
  const ph = selfie(Zs[0].R, S); S.draw('spiral', 0, { gain: 1.2 });
  const minis = []; const r = rng(9);
  for (let k = 0; k < 18; k++) { const m = mini(k + 3); const x = -2.8 + (k % 6) * 1.25 + (r() - 0.5) * 0.4, z = -2.6 - Math.floor(k / 6) * 0.9 + (r() - 0.5) * 0.3; at(m.g, x, 0, z, 0, o.ry ?? Math.PI, 0); scene.add(m.g); minis.push({ ...m, x, z }); }
  return { Zs, minis, S, ph };
}
function roomSet() {
  const scene = base('#ffd9a8', '#fff0dc', 0xffe8c8, 8, 30);
  lights(scene, { key: 0xfff0d0, keyI: 2.6, keyPos: [3, 6, 5], target: [0, 1, 0], sky: 0xfff2e0, ground: 0xd8b890, hemiI: 1.0, rim: 0xffc890, rimI: 1.6, rimPos: [-3, 4, -4], shadow: 5 });
  scene.add(at(box(10, 0.2, 10, 0xb98a5a), 0, -0.1, 0));
  scene.add(at(box(10, 6, 0.2, 0x8fc8ff), 0, 3, -2.6));
  scene.add(at(box(1.9, 1.5, 0.12, 0xffffff, { r: 0.04 }), 1.3, 2.4, -2.5));
  scene.add(noShadow(at(box(1.7, 1.3, 0.1, glow(0xfff4c8, 1.7)), 1.3, 2.4, -2.45)));
  scene.add(at(box(0.06, 1.3, 0.12, 0xffffff), 1.3, 2.4, -2.42)); scene.add(at(box(1.7, 0.06, 0.12, 0xffffff), 1.3, 2.4, -2.42));
  scene.add(at(box(2.2, 0.5, 1.3, 0x3a6ad8, { r: 0.08 }), -2.1, 0.25, -1.6)); scene.add(at(box(0.7, 0.22, 0.9, 0xffffff, { r: 0.08 }), -2.9, 0.6, -1.6));
  scene.add(at(box(0.7, 0.7, 0.6, 0xa0703a, { r: 0.05 }), 0.15, 0.35, -1.9));
  scene.add(at(box(1.1, 0.8, 0.06, 0xff5a6a, { r: 0.03 }), -1.4, 2.6, -2.48)); // poster
  return scene;
}
function crackOverlay(S, k = 1) { const g = S.g, w = S.w, h = S.h, r = rng(4); g.save(); g.strokeStyle = `rgba(255,255,255,${0.7 * k})`; g.lineWidth = 2.5; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(w * 0.8, h * 0.62); let x = w * 0.8, y = h * 0.62; const a = i * 0.79; for (let j = 0; j < 5; j++) { x += Math.cos(a + (r() - 0.5)) * w * 0.11; y += Math.sin(a + (r() - 0.5)) * w * 0.11; g.lineTo(x, y); } g.stroke(); } g.restore(); }
function notif(S, k) { // banner slides down from the top
  const g = S.g, w = S.w, h = S.h, y = lerp(-h * 0.2, h * 0.05, easeOut(k)), bh = h * 0.16;
  g.save(); g.globalAlpha = clamp(k * 3);
  g.fillStyle = 'rgba(250,250,252,0.97)'; g.beginPath(); g.roundRect(w * 0.05, y, w * 0.9, bh, 18); g.fill();
  g.fillStyle = '#ff2a3a'; g.beginPath(); g.roundRect(w * 0.09, y + bh * 0.2, bh * 0.6, bh * 0.6, 12); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); const cx = w * 0.09 + bh * 0.3, cy = y + bh * 0.5; g.moveTo(cx - bh * 0.1, cy - bh * 0.15); g.lineTo(cx + bh * 0.16, cy); g.lineTo(cx - bh * 0.1, cy + bh * 0.15); g.fill();
  g.fillStyle = '#222'; g.textAlign = 'left'; g.font = `bold ${Math.round(bh * 0.25)}px Arial`; g.fillText('New video:', w * 0.09 + bh * 0.75, y + bh * 0.42);
  g.fillStyle = '#d0102a'; g.font = `bold ${Math.round(bh * 0.36)}px Arial`; g.fillText('Part 4', w * 0.09 + bh * 0.75, y + bh * 0.8);
  g.restore(); S.tex.needsUpdate = true;
}
function melonHalves(scene, r = 0.3) {
  const src = watermelon(r); const H = [];
  const capM = new THREE.MeshStandardMaterial({ color: 0xff3a55, roughness: 0.45, side: THREE.DoubleSide });
  for (const s of [0, 1]) {
    const g = new THREE.Group();
    const sh = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20, s * Math.PI, Math.PI), src.material); sh.scale.set(1, 0.92, 1); g.add(sh);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.94, 28), capM); cap.scale.set(1, 0.92, 1); g.add(cap);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; g.add(at(box(0.035, 0.05, 0.02, 0x111111), Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.5, s ? -0.012 : 0.012, 0, 0, a)); }
    g.visible = false; scene.add(g); H.push(g);
  }
  return { whole: src, H };
}
function juice(scene, n = 40) {
  const r = rng(13), P = [];
  for (let i = 0; i < n; i++) { const m = new THREE.MeshStandardMaterial({ color: i % 5 ? 0xff3a55 : 0x111111, roughness: 0.3, transparent: true }); const s = new THREE.Mesh(new THREE.SphereGeometry(i % 5 ? 0.05 + r() * 0.05 : 0.03, 8, 6), m); s.visible = false; scene.add(s); P.push({ s, m, v: V((r() - 0.5) * 4, 1 + r() * 3.5, (r() - 0.5) * 4) }); }
  return (o, t, a) => P.forEach(({ s, m, v }) => { const u = t - a; s.visible = u > 0 && u < 1.2; if (!s.visible) return; s.position.set(o.x + v.x * u, Math.max(o.y - 0.3, o.y + v.y * u - 6 * u * u), o.z + v.z * u); s.scale.set(1, 1 + 1.5 * clamp(1 - u * 3), 1); m.opacity = 1 - clamp((u - 0.7) / 0.5); });
}

// ================= shots =================
// y301a "A hundred stairs." — crash zoom at the base, crane up the spiral
function y301a() {
  const D = DUR.y301a;
  const { scene, minis, L1 } = stairSet({ from: 10 });
  const T = person(makeTobi); at(T.root, 2.15, 0, -2.0, 0, 0.1, 0); scene.add(T.root);
  const Z = person(makeZoey); at(Z.root, 3.1, 0, -2.1, 0, -0.1, 0); scene.add(Z.root);
  const M = watermelon(0.3); scene.add(M);
  const cam = camera(40);
  return { scene, camera: cam, update(t) {
    minis.forEach(m => miniIdle(m, t)); L1.intensity = 26 + 8 * Math.sin(t * 5);
    [T, Z].forEach((R, i) => { idle(R, t + i, { amp: 0.3, blink: false }); alive(R, t + i, 0.7); });
    Z.armR.rotation.set(-0.9, 0, -0.2); M.position.copy(handPos(Z, 'R')).add(V(0, 0.05, 0.25));
    emote(T.F, { fear: 0.7, surprised: 0.3 }, { shades: 0, lookY: 0.8, tongueOn: 0 }); apply(T.F, t, { blink: false, headX: -0.45 });
    emote(Z.F, { cool: 1 }, { shades: 1, lookY: 0.6, tongueOn: 0 }); apply(Z.F, t, { headX: -0.4 });
    const k = easeIO(t / D);
    look(cam, [lerp(4.6, 5.0, k), lerp(0.5, 1.2, k), lerp(-6.4, -7.0, k)], [lerp(2.6, 0.5, k), lerp(2.2, 12, k), lerp(-1.5, 1, k)]);
    setFov(cam, lerp(72, 46, easeOut(t / 0.18)) - 6 * k); hand(cam, t, 1.2, 1);
    cam.rotateY(whipAmt(t, D, 0, 1));
  }, fx: t => fxBase(t, D, 0, 1, { flash: 0.4 * fl(t, 0, 0.1), flashCol: '#e8d0ff', shake: 8 * decay(t, 0.0, 7) }), bloom: { strength: 0.45, threshold: 1.6 } };
}

// y301b "Two hundred zombies." — on the stairs, eyes ignite up the spiral, heads snap to us
function y301b() {
  const D = DUR.y301b;
  const { scene, minis } = stairSet({ from: 4, skip: [5, 12] });
  const fns = [makeMailman, makeTeacher, makeDad, makeBarber, makeDriver, makeMom];
  const Zs = [5, 6.5, 8, 9.3, 10.6, 12].map((s, i) => { const R = zombieR(fns[i]); const p = helix(s, 2.4 + (i % 2) * 0.5); at(R.root, p.x, p.y, p.z, 0, faceDown(s), 0); scene.add(R.root); return { R, i }; });
  const cam = camera(40); const SNAP = 0.5;
  return { scene, camera: cam, update(t) {
    const snap = sr(t, SNAP, SNAP + 0.07);
    minis.forEach(m => { miniIdle(m, t, 1 - snap); const on = sr(t, (m.i - 10) * 0.012, (m.i - 10) * 0.012 + 0.1); m.eyes.forEach(e => e.scale.setScalar(Math.max(0.01, on * (1 + 0.8 * pulse(t, SNAP, 0.25))))); m.H.rotation.x = lerp(m.H.rotation.x, -0.25, snap); });
    Zs.forEach(({ R, i }) => {
      idle(R, t + i, { amp: 0.3, blink: false }); zwalk(R, t * 0.6, i, 0.3);
      const p0 = R.root.position, fd = R.base ?? (R.base = R.root.rotation.y); R.root.rotation.y = lerp(fd, Math.atan2(cam.position.x - p0.x, cam.position.z - p0.z), snap);
      R.head.rotation.y = lerp(R.head.rotation.y + 0.5 * Math.sin(i * 2.1), 0, snap); R.head.rotation.z = lerp(R.head.rotation.z, 0, snap);
      zface(R, t + i, null, { open: 0.35 + 0.35 * snap, glow: sr(t, 0.05 + i * 0.06, 0.2 + i * 0.06) * (1 + 0.6 * pulse(t, SNAP, 0.3)), headX: lerp(0.15, -0.15, snap) });
    });
    const k = easeIO(t / D), c = helix(lerp(5.5, 6.5, k), lerp(7.2, 6.4, k), 0.2), l = helix(9, 2.6, 1.8);
    look(cam, c.toArray(), l.toArray()); setFov(cam, 44 - 7 * sr(t, SNAP, SNAP + 0.06)); cam.rotateZ(0.12); hand(cam, t, 1.3, 2);
    cam.rotateY(whipAmt(t, D, 1, 0));
  }, fx: t => fxBase(t, D, 1, 0, { flash: 0.35 * fl(t, SNAP, 0.1), flashCol: '#b8ffb0', shake: 7 * decay(t, SNAP, 8) }), bloom: { strength: 0.5, threshold: 1.6 } };
}

// y301c "One watermelon." — hero close-up: Zoey flips the melon up, spins it, shades glint; Tobi gulps
function y301c() {
  const D = DUR.y301c;
  const { scene, minis } = stairSet({ from: 3 });
  const Z = person(makeZoey); at(Z.root, 3.2, 0, -2.4, 0, -0.25, 0); scene.add(Z.root);
  const T = person(makeTobi); at(T.root, 2.0, 0, -2.6, 0, 0.3, 0); scene.add(T.root);
  const M = watermelon(0.3); scene.add(M);
  const ff = faceFill(scene, 0xc8d8ff, 3); ff.position.set(2.8, 2.3, -0.4);
  const cam = camera(36); const FLIP = 0.12, GL = 0.62;
  return { scene, camera: cam, update(t) {
    minis.forEach(m => miniIdle(m, t));
    idle(Z, t, { amp: 0.3, blink: false }); alive(Z, t, 0.8);
    const up = sr(t, FLIP, FLIP + 0.18);
    Z.armR.rotation.set(lerp(-0.6, -3.0, up), 0, -0.15);
    const hp = handPos(Z, 'R'); M.position.copy(hp).add(V(0, lerp(0.05, 0.33, up), lerp(0.25, 0, up)));
    M.position.y += up * 0.5 * pulse(t, FLIP + 0.05, 0.3); M.rotation.set(0.2 * up, t * (1 + 18 * up), 0);
    const p = emote(Z.F, { cool: 0.8, joy: 0.2 }, { shades: 1, tongueOn: 0, lookX: -0.2 }); pop(p, t, FLIP, 0.8);
    apply(Z.F, t, { headX: -0.08 + breathX(Z, t) + 0.15 * pulse(t, GL - 0.05, 0.25) });
    idle(T, t + 2, { amp: 0.3, blink: false }); alive(T, t + 2, 1);
    T.root.position.y = -0.04 * pulse(t, 0.5, 0.2); // gulp
    const tp = emote(T.F, { fear: 0.6, surprised: 0.4 }, { shades: 0, lookX: 0.6, tongueOn: 0, sweat: 1 }); pop(tp, t, 0.5, 1);
    apply(T.F, t, { headX: breathX(T, t) });
    const k = easeIO(t / D), zc = Z.root.position;
    look(cam, [zc.x - lerp(0.6, 0.45, k), 1.5, zc.z + lerp(3.4, 2.7, k)], [zc.x - 0.45, lerp(1.6, 2.2, up), zc.z]); setFov(cam, 40 - 4 * pulse(t, FLIP + 0.1, 0.3)); hand(cam, t, 1, 3);
    cam.rotateY(whipAmt(t, D, 0, 1));
  }, fx: t => fxBase(t, D, 0, 1, { flash: 0.45 * fl(t, GL, 0.1), flashCol: '#fff6d0', shake: 5 * decay(t, FLIP + 0.15, 8) }), bloom: BLOOM };
}

// y302 "Zoey cleared the way..." — bowling release, melon rolls UP the spiral, zombies topple like dominoes
function y302() {
  const D = DUR.y302;
  const { scene, minis } = stairSet({ from: 2, skip: [2, 13] });
  const fns = [makeMailman, makeTeacher, makeBarber, makeDriver, makeMom, makeKid];
  const Zs = [2.5, 4.3, 6.1, 7.9, 9.7, 11.6].map((s, i) => { const R = zombieR(fns[i], i === 5 ? { shirt: 0xff8a3d, seed: 23 } : undefined); const p = helix(s, 2.5 + (i % 2) * 0.4); at(R.root, p.x, p.y, p.z, 0, faceDown(s), 0); scene.add(R.root); return { R, s, i }; });
  const Z = person(makeZoey); scene.add(Z.root);
  const M = watermelon(0.3); scene.add(M);
  const SL = speedLines(scene, 20);
  const ff = faceFill(scene, 0xc8d8ff, 3);
  const cam = camera(48); const REL = 0.22, CB = 0.36;
  const S = t => t < REL ? -1.2 : lerp(-1.2, 16, easeIn((t - REL) / (D - REL)) * 0.35 + 0.65 * (t - REL) / (D - REL));
  return { scene, camera: cam, update(t) {
    const s = S(t);
    // Zoey bowling lunge at the bottom of the stairs
    const zp = helix(-2.2, 2.6); at(Z.root, zp.x, 0, zp.z, 0, 2.2 * DA, 0);
    idle(Z, t, { amp: 0.2, blink: false }); alive(Z, t, 0.4);
    const sw = sr(t, 0, 0.12), fw = sr(t, 0.12, REL);
    Z.armR.rotation.set(lerp(lerp(-0.3, 1.1, sw), -1.0, fw), 0, -0.1); Z.armL.rotation.set(-0.6, 0, 0.9 * fw);
    Z.legL.rotation.x = -0.9 * fw; Z.legR.rotation.x = 0.7 * fw; Z.rig.rotation.x = 0.4 * fw; Z.root.position.y = -0.12 * fw; squash(Z, 0.1 * fw);
    emote(Z.F, { cool: 0.7, angry: 0.3 }, { shades: 1, tongueOn: 0 }); apply(Z.F, t, { headX: 0.1 });
    if (t < REL) { M.position.copy(handPos(Z, 'R')).add(V(0, -0.1, 0)); } else { M.position.copy(helix(s, 2.6, 0.3 + 0.06 * Math.abs(Math.sin(s * Math.PI)))); if (s < 0) M.position.y = 0.3; }
    M.rotation.set(-s * 2.2, s * DA, 0);
    minis.forEach(m => { const f = sr(s, m.i - 0.7, m.i + 0.1); m.b.rotation.x = -1.3 * f; m.g.position.y = helix(m.i).y - 0.1 * f; if (f === 0) miniIdle(m, t); });
    Zs.forEach(({ R, s: zs, i }) => {
      const f = sr(s, zs - 0.6, zs + 0.15);
      idle(R, t + i, { amp: 0.3, blink: false });
      if (f === 0) { zwalk(R, t * 0.5, i, 0.3); zface(R, t + i, null, { open: 0.35, headX: 0.15 }); }
      else { R.rig.rotation.set(-1.35 * f, 0, 0.2 * Math.sin(i)); R.armL.rotation.set(-2.8 + Math.sin(t * 20 + i) * 0.4, 0, 0.6); R.armR.rotation.set(-2.8 + Math.sin(t * 20 + i + 2) * 0.4, 0, -0.6); R.legL.rotation.x = 0.5 * f; emote(R.F, { surprised: 1 }, { pupS: 0.45, tongueOn: 0 }); apply(R.F, t, { blink: false }); glowEyes(R, 1); }
    });
    SL(t, 0, t > REL ? 0.6 : 0, 10);
    if (t < CB) { // A: low side on the release
      look(cam, [zp.x + 1.9, 0.6, zp.z + 1.9], [zp.x, 1.0, zp.z]); setFov(cam, 46); cam.rotateZ(-0.08); hand(cam, t, 1.4, 2);
      cam.rotateY(whipAmt(t, D, 1, 0)); ff.position.set(zp.x + 1, 2, zp.z + 1.5);
    } else { // B: floor-level, chasing the melon up the spiral
      const c = helix(Math.max(-0.6, s - 2.6), 2.75, 0.45), l = helix(s + 2.2, 2.55, 0.6);
      look(cam, c.toArray(), l.toArray()); setFov(cam, lerp(70, 50, easeOut((t - CB) / 0.12))); cam.rotateZ(0.1); hand(cam, t, 1.2, 4);
      ff.position.copy(c).add(V(0, 1, 0));
    }
  }, fx: t => fxBase(t, D, 1, 0, { mb: t > CB ? 0.03 : 0, flash: 0.3 * fl(t, CB, 0.08), shake: 6 * decay(t, CB, 8) + 2.5 * (t > CB ? 1 : 0) }), bloom: BLOOM };
}

// y303 "until the watermelon broke." + Zoey "Oops." — slow-mo crack, juice splash, then Zoey's guilty grin
function y303() {
  const D = DUR.y303;
  const { scene, minis } = stairSet({ from: 2, skip: [14, 20] });
  const fns = [makeDad, makeTeacher, makeBarber];
  const Zs = [16.5, 18.2, 19.6].map((s, i) => { const R = zombieR(fns[i]); const p = helix(s, 2.5 + (i % 2) * 0.4); at(R.root, p.x, p.y, p.z, 0, faceDown(s), 0); scene.add(R.root); return { R, i }; });
  const { whole: M, H } = melonHalves(scene); scene.add(M);
  const J = juice(scene, 46), splat = puff(scene, 14, 0xff4a66);
  const Z = person(makeZoey); const T = person(makeTobi); scene.add(Z.root, T.root);
  const ff = faceFill(scene, 0xc8d8ff, 3);
  const cam = camera(42); const BRK = 0.95, CB = 1.72;
  const w = t => t < BRK ? t : t < BRK + 0.45 ? BRK + (t - BRK) * 0.3 : BRK + 0.135 + (t - BRK - 0.45); // slow-mo on the crack
  const S = t => t < BRK ? lerp(10.5, 14.2, easeOut(t / BRK)) : 14.2;
  return { scene, camera: cam, update(t) {
    const tw = w(t), s = S(t), brk = t >= BRK;
    minis.forEach(m => { if (m.i < 14) { m.b.rotation.x = -1.3; m.g.position.y = helix(m.i).y - 0.1; } else miniIdle(m, t); });
    const mp = helix(s, 2.6, 0.3 + (brk ? 0 : 0.12 * pulse(t, BRK - 0.18, 0.18)));
    M.position.copy(mp); M.rotation.set(-s * 2.2 + (brk ? 0 : 0), s * DA, 0); M.visible = !brk;
    M.scale.set(1 + 0.25 * pulse(t, BRK - 0.06, 0.08), 0.92 - 0.2 * pulse(t, BRK - 0.06, 0.08), 1);
    const u = Math.max(0, tw - BRK);
    H.forEach((h, i) => { h.visible = brk; const sd = i ? 1 : -1; const tan = V(-Math.sin(s * DA), 0, Math.cos(s * DA)); h.position.copy(mp).addScaledVector(tan, sd * 0.9 * u).add(V(0, 2.2 * u - 5 * u * u, 0)); h.position.y = Math.max(mp.y - 0.15, h.position.y); h.rotation.set(sd * 3 * u, s * DA + (i ? Math.PI : 0) + Math.PI / 2, sd * 2 * u); });
    J(mp, tw, BRK); splat(mp, tw, BRK, 0.7);
    Zs.forEach(({ R, i }) => { idle(R, t + i, { amp: 0.3, blink: false }); zwalk(R, t * 0.5, i, 0.3); zface(R, t + i, null, { open: 0.35 + 0.4 * sr(t, CB + 0.4, CB + 0.5), glow: 1 + 0.6 * pulse(t, CB + 0.45, 0.3), headX: 0.15 }); });
    // Zoey + Tobi at the bottom
    const zb = helix(-2.0, 2.6); at(Z.root, zb.x, 0, zb.z, 0, 2 * DA - 0.5, 0); at(T.root, zb.x - 0.7, 0, zb.z - 0.5, 0, 2 * DA - 0.2, 0);
    idle(Z, t, { amp: 0.3, blink: false }); alive(Z, t, 0.8); idle(T, t + 1, { amp: 0.3, blink: false }); alive(T, t + 1, 0.8);
    const oo = sr(t, CB + 0.08, CB + 0.2);
    Z.armR.rotation.set(lerp(-0.3, -2.6, oo), 0, lerp(-0.1, 0.3, oo)); Z.armL.rotation.set(-0.4, 0, 0.2); // scratches her head
    Z.head.rotation.z = 0.18 * oo;
    const zpp = emote(Z.F, oo > 0 ? { guilty: 0.55, joy: 0.25, surprised: 0.2 } : { cool: 0.8, surprised: 0.2 }, { shades: 1 - 0.55 * oo, tongueOn: oo > 0.5 ? 1 : 0, sweat: oo, lookX: oo > 0 ? 0.3 : 0 });
    pop(zpp, t, CB + 0.1, 1.1);
    talk(Z.F, lip('y303', t, 'Y'), 1); apply(Z.F, t, { headX: breathX(Z, t), shadesDrop: 0.9 * oo });
    T.armR.rotation.set(lerp(-0.3, -2.9, sr(t, CB + 0.3, CB + 0.45)), 0, 0.5 * sr(t, CB + 0.3, CB + 0.45)); // facepalm
    const tp = emote(T.F, { fear: 0.5, surprised: 0.5 }, { shades: 0, tongueOn: 0, lookX: -0.5 }); apply(T.F, t, { headX: 0.2 * sr(t, CB + 0.3, CB + 0.45) });
    if (t < CB) { // A: side, melon level, slow-mo crack
      const c = helix(lerp(11.5, 12.6, easeIO(t / BRK)), 3.25, 0.7), l = helix(lerp(13, 14.2, easeIO(t / BRK)), 2.6, 0.35);
      look(cam, c.toArray(), l.toArray()); setFov(cam, brk ? lerp(56, 40, easeOut((t - BRK) / 0.1)) : 42); cam.rotateZ(-0.07); hand(cam, t, 1, 2);
      ff.position.copy(c).add(V(0, 0.8, 0));
    } else { // B: Zoey close-up "Oops."
      const k = easeIO((t - CB) / (D - CB)), zc = Z.root.position;
      const fw = V(Math.sin(Z.root.rotation.y), 0, Math.cos(Z.root.rotation.y));
      look(cam, [zc.x + fw.x * lerp(3.4, 3.0, k) + 0.3, 1.55, zc.z + fw.z * lerp(3.4, 3.0, k)], [zc.x - 0.2, 1.55, zc.z]); setFov(cam, 36); hand(cam, t, 1, 5);
      ff.position.set(zc.x + fw.x * 1.6, 2.3, zc.z + fw.z * 1.6);
      cam.rotateY(whipAmt(t, D, 0, 1));
    }
  }, fx: t => fxBase(t, D, 0, 1, { flash: 0.7 * fl(t, BRK, 0.1) + 0.25 * fl(t, CB, 0.06), flashCol: t < CB ? '#ffd0d8' : '#fff', shake: 13 * decay(t, BRK, 6) }), bloom: BLOOM };
}

// y304 chorus "Like... subscribe..." — top of the tower, horde closes in, kids pressed to the wall
function y304() {
  const D = DUR.y304;
  const P = topSet(); const { scene } = P;
  const { Zs, minis, S } = horde(scene, { ry: -Math.PI / 2 });
  const T = person(makeTobi); at(T.root, -5.15, 0, -0.5, 0, Math.PI / 2, 0); scene.add(T.root);
  const Z = person(makeZoey); at(Z.root, -5.15, 0, 0.6, 0, Math.PI / 2, 0); scene.add(Z.root);
  const ff = faceFill(scene, 0xc8d0ff, 3);
  const cam = camera(44); const CB = 1.05;
  return { scene, camera: cam, update(t) {
    P.setScreen('black', t); S.draw('spiral', t, { gain: 1.2 });
    const adv = easeOut(t / D) * 1.3;
    Zs.forEach(({ R, x, z, i }) => { idle(R, t + i, { amp: 0.3, blink: false }); zwalk(R, t + i * 0.3, i, 1); R.root.position.set(x + 0.6 - adv, 0, z); zface(R, t + i, lip('y304', t - i * 0.03, 'Z'), { open: 0.45, headX: Math.sin(t * 4 + i * 2) * 0.12 }); });
    minis.forEach(m => { miniIdle(m, t); m.g.position.x = m.x + 0.6 - adv; m.b.rotation.x = 0.1; });
    [T, Z].forEach((R, i) => { idle(R, t + i, { amp: 0.4, blink: false }); alive(R, t + i, 1.3, (i ? 1 : -1) * 0.04); R.armL.rotation.set(0.35, 0, -0.5); R.armR.rotation.set(0.35, 0, 0.5); });
    const tp = emote(T.F, { scared: 0.7, fear: 0.3 }, { shades: 0, tongueOn: 0, lookX: 0.3 }); pop(tp, t, 0.2, 1); apply(T.F, t, { blink: false, headX: breathX(T, t, 2) });
    const zp = emote(Z.F, { guilty: 0.5, fear: 0.5 }, { shades: 0.35, tongueOn: 0, lookX: 0.4 }); apply(Z.F, t, { headX: breathX(Z, t, 2), shadesDrop: 0.9 });
    T.root.position.x = -5.15 - 0.04 * sr(t, 0, 0.3); Z.root.position.x = T.root.position.x;
    if (t < CB) { // A: wide from the front, kids flat against the wall
      const k = easeIO(t / CB);
      look(cam, [lerp(-1.2, -1.8, k), 1.3, lerp(6.2, 5.2, k)], [-3.0, 1.3, 0]); setFov(cam, 46); cam.rotateZ(0.1); hand(cam, t, 1.4, 1);
      ff.position.set(-3.5, 2.4, 1.5); cam.rotateY(whipAmt(t, D, 1, 0));
    } else { // B: low dutch on the moaning faces, Dad's selfie stick high
      const k = easeIO((t - CB) / (D - CB)), d = Zs[0].R.root.position;
      look(cam, [d.x - lerp(3.6, 3.0, k), 1.25, d.z + 1.6], [d.x, 1.75, d.z - 0.3]); setFov(cam, 42); cam.rotateZ(-0.14); hand(cam, t, 1.2, 3);
      ff.position.set(d.x - 1.5, 2.4, d.z + 1.2);
    }
  }, fx: t => fxBase(t, D, 1, 0, { flash: 0.25 * fl(t, CB, 0.08), flashCol: '#b8ffb0', shake: 2.5 }), bloom: BLOOM };
}

// y305 "Eleven fifty-nine. The screen woke up." — clock ticks to 23:59, the giant screen bursts on
function y305() {
  const D = DUR.y305;
  const scene = nightBase(); scene.fog.near = 20; scene.fog.far = 70;
  const TH = townHall(scene);
  scene.add(at(box(11, 0.35, 5, 0x4a4458, { r: 0.04 }), 0, 10.5, -33.6));
  const minis = []; for (let k = 0; k < 11; k++) { const m = mini(k); at(m.g, -4 + k * 0.8 + (k % 2) * 0.1, 10.68, -32.6 + (k % 2) * 0.7, 0, Math.PI, 0); scene.add(m.g); minis.push(m); }
  const cam = camera(34); const TICK = 0.55, CB = 1.1, ON = 1.55;
  return { scene, camera: cam, update(t) {
    TH.update(t);
    TH.ck.draw(t < TICK ? 58 : 59, { wob: t > TICK ? Math.sin((t - TICK) * 40) * 0.08 * Math.exp(-(t - TICK) * 7) : 0 });
    const flick = t < ON ? 0 : t < ON + 0.18 ? (Math.sin((t - ON) * 90) > 0 ? 1 : 0.15) : 1;
    if (t < ON) { TH.sc.draw('black', t); } else TH.sc.draw('spiral', t, { gain: 1.3 * flick });
    TH.L.intensity *= flick; TH.L2.intensity *= flick; TH.beams.forEach(b => b.visible = flick > 0.5);
    minis.forEach(m => { miniIdle(m, t, 0.5); const lk = sr(t, ON, ON + 0.15); m.H.rotation.x = lerp(0.1, -0.45, lk); m.eyes.forEach(e => e.scale.setScalar(1 + pulse(t, ON, 0.4))); });
    if (t < CB) { // A: tower clock crash zoom on the tick
      const k = easeOut(t / CB);
      look(cam, [0, lerp(16.4, 16.9, k), lerp(-27, -29, k)], [0, 17.2, -36.4]); setFov(cam, t < TICK ? lerp(40, 30, easeOut(t / 0.3)) : lerp(22, 26, easeOut((t - TICK) / 0.5)));
      cam.rotateZ(-0.05 + 0.03 * Math.sin(t * 3)); cam.rotateY(whipAmt(t, D, 1, 0));
    } else { // B: low over the zombie heads, screen powers on
      const k = easeIO((t - CB) / (D - CB));
      look(cam, [lerp(0.8, 0.3, k), 12.4, lerp(-26.5, -27.5, k)], [0, lerp(12.9, 13.3, k), -36]); setFov(cam, lerp(50, 44, k) - 6 * sr(t, ON, ON + 0.06)); hand(cam, t, 1, 2);
    }
  }, fx: t => fxBase(t, D, 1, 0, { flash: 0.45 * fl(t, TICK, 0.1) + 0.9 * fl(t, ON + 0.18, 0.14), flashCol: t < CB ? '#ff4a5a' : '#e8d0ff', shake: 8 * decay(t, TICK, 7) + 12 * decay(t, ON + 0.18, 6) }), bloom: { strength: 0.5, threshold: 1.6 } };
}

// y306 "The plug was ten steps away. Behind the crowd." — macro on the plug, then whip back behind the kids: the crowd in between
function y306() {
  const D = DUR.y306;
  const P = topSet(); const { scene } = P;
  const { Zs, minis, S } = horde(scene, { ry: Math.PI });
  const T = person(makeTobi); at(T.root, -4.9, 0, 0.2, 0, Math.PI / 2 + 0.25, 0); scene.add(T.root);
  const Z = person(makeZoey); at(Z.root, -5.0, 0, 1.2, 0, Math.PI / 2 + 0.3, 0); scene.add(Z.root);
  const sparks = []; const r = rng(3); for (let i = 0; i < 12; i++) { const s = noShadow(sph(0.025, glow(0xffe14a, 5), 6)); scene.add(s); sparks.push({ s, v: V(-r() * 1.5, r() * 1.5, (r() - 0.5) * 1.5), o: r() }); }
  const ff = faceFill(scene, 0xc8d0ff, 3);
  const cam = camera(40); const CB = 1.85, BH = 2.1;
  return { scene, camera: cam, update(t) {
    P.setScreen('on', t); S.draw('spiral', t, { gain: 1.2 });
    Zs.forEach(({ R, i }) => { idle(R, t + i, { amp: 0.3, blink: false }); zwalk(R, t * 0.4 + i, i, 0.4); zface(R, t + i, null, { open: 0.35, headX: -0.25 + Math.sin(t * 2 + i) * 0.05 }); R.rig.rotation.z = Math.sin(t * 1.8 + i) * 0.08; });
    minis.forEach(m => { miniIdle(m, t); m.H.rotation.x = -0.25; });
    const spk = (t * 2.2) % 1;
    sparks.forEach(({ s, v, o }) => { const u = ((t * 1.7 + o) % 0.5) / 0.5; s.visible = t < CB && spk < 0.5; s.position.set(P.SX - 0.1 + v.x * u * 0.4, P.SY + 0.2 + v.y * u * 0.4 - u * u * 0.3, P.SZ + v.z * u * 0.4); });
    P.ringM.opacity = t > CB ? 0.85 * (0.5 + 0.5 * Math.sin(t * 14)) : 0; P.ring.scale.setScalar(1 + 0.15 * Math.sin(t * 14));
    [T, Z].forEach((R, i) => { idle(R, t + i, { amp: 0.3, blink: false }); alive(R, t + i, 0.9); });
    const d = sr(t, BH, BH + 0.12);
    T.armR.rotation.set(lerp(-0.3, -1.5, d), 0, lerp(-0.1, 0.3, d)); // points at the plug
    const tp = emote(T.F, d > 0.5 ? DET : { fear: 0.5, thinking: 0.5 }, { shades: 0, tongueOn: 0, lookX: 0.4 }); pop(tp, t, BH, 1.2); apply(T.F, t, { headX: breathX(T, t) });
    const zp = emote(Z.F, { suspicious: 0.6, cool: 0.4 }, { shades: 0.4, tongueOn: 0, lookX: 0.4 }); apply(Z.F, t, { headX: breathX(Z, t), shadesDrop: 0.6 });
    if (t < CB) { // A: macro on the plug, slow push, cable glow
      const k = easeIO(t / CB);
      look(cam, [P.SX - lerp(1.6, 1.1, k), P.SY + lerp(0.5, 0.25, k), P.SZ + lerp(1.4, 0.9, k)], [P.SX - 0.2, P.SY, P.SZ]); setFov(cam, 36); hand(cam, t, 0.8, 2);
      cam.rotateY(whipAmt(t, D, 1, 1) * 0.6);
    } else { // B: behind the kids — crowd between them and the blinking plug
      const k = easeIO((t - CB) / (D - CB));
      look(cam, [lerp(-7.2, -6.6, k), lerp(1.9, 1.7, k), lerp(2.6, 2.2, k)], [lerp(1.5, 3.2, k), 1.0, 1.0]); setFov(cam, 46 - 8 * sr(t, BH, BH + 0.08)); hand(cam, t, 1, 4);
      cam.rotateY(whipAmt(t - CB, D - CB, 1, 0));
      ff.position.set(-4, 2.4, 2.4);
    }
  }, fx: t => fxBase(t, D, 0, 0, { mb: Math.abs(t - CB) < 0.12 ? 0.05 : 0, flash: 0.3 * fl(t, BH, 0.08), flashCol: '#fff6d0', shake: 6 * decay(t, BH, 8) }), bloom: { strength: 0.45, threshold: 1.6 } };
}

// y307 Zoey "DING-G-G!" — she cups her hands and rings like a phone; every zombie snaps toward her
function y307() {
  const D = DUR.y307;
  const P = topSet(); const { scene } = P;
  const { Zs, minis, S } = horde(scene, { ry: Math.PI });
  const T = person(makeTobi); at(T.root, -4.9, 0, 0.2, 0, Math.PI / 2 + 0.25, 0); scene.add(T.root);
  const Z = person(makeZoey); at(Z.root, -4.6, 0, 1.4, 0, Math.PI / 2 - 0.2, 0); scene.add(Z.root);
  const ff = faceFill(scene, 0xc8d0ff, 3);
  const cam = camera(36); const CB = 0.4, SNAP = 0.46;
  return { scene, camera: cam, update(t) {
    P.setScreen('on', t); S.draw('spiral', t, { gain: 1.2 });
    const snap = sr(t, SNAP, SNAP + 0.06);
    Zs.forEach(({ R, i }) => { idle(R, t + i, { amp: 0.2, blink: false }); zwalk(R, t * 0.4 + i, i, 0.3); R.root.rotation.y = lerp(Math.PI, -Math.PI / 2 - 0.1 + 0.1 * Math.sin(i), snap); R.root.position.y = 0.08 * pulse(t, SNAP + i * 0.01, 0.15);
      zface(R, t + i, null, { open: 0.35 + 0.4 * snap, glow: 1 + 0.8 * pulse(t, SNAP, 0.3), headX: lerp(-0.25, 0, snap) }); });
    minis.forEach(m => { miniIdle(m, t, 1 - snap); m.g.rotation.y = lerp(Math.PI, -Math.PI / 2, snap); m.H.rotation.x = lerp(-0.25, 0, snap); m.eyes.forEach(e => e.scale.setScalar(1 + 0.8 * pulse(t, SNAP, 0.3))); });
    idle(Z, t, { amp: 0.3, blink: false }); alive(Z, t, 1);
    const cup = sr(t, 0, 0.08);
    Z.armL.rotation.set(lerp(-0.3, -2.3, cup), 0, lerp(0.2, -0.75, cup)); Z.armR.rotation.set(lerp(-0.3, -2.3, cup), 0, lerp(-0.2, 0.75, cup));
    Z.root.position.y = 0.05 * Math.abs(Math.sin(t * 22)) * (t < 0.9 ? 1 : 0);
    const zp = emote(Z.F, { wink: 0.35, joy: 0.35, cool: 0.3 }, { shades: 0, tongueOn: 0, open: 0.8 }); pop(zp, t, 0.08, 1.2);
    talk(Z.F, lip('y307', t, 'Y'), 1.2); apply(Z.F, t, { headX: -0.12 + breathX(Z, t) });
    idle(T, t, { amp: 0.3, blink: false }); const tp = emote(T.F, { surprised: 0.8, fear: 0.2 }, { shades: 0, tongueOn: 0, lookX: 0.5 }); apply(T.F, t, {});
    if (t < CB) { // A: Zoey close-up, crash zoom
      const zc = Z.root.position;
      look(cam, [zc.x + 3.0, 1.6, zc.z + 0.9], [zc.x, 1.6, zc.z]); setFov(cam, lerp(60, 32, easeOut(t / 0.1))); hand(cam, t, 1.5, 1);
      ff.position.set(zc.x + 1.5, 2.4, zc.z + 0.6); cam.rotateY(whipAmt(t, CB, 0, 1));
    } else { // B: from the plug side — all heads snap left
      const k = easeIO((t - CB) / (D - CB));
      look(cam, [lerp(5.4, 5.0, k), 1.45, lerp(3.4, 3.0, k)], [-1.0, 1.6, -0.6]); setFov(cam, 50 - 7 * snap); cam.rotateZ(0.1); hand(cam, t, 1.3, 3);
      cam.rotateY(whipAmt(t - CB, D - CB, 1, 1));
    }
  }, fx: t => fxBase(t, D, 1, 0, { flash: 0.3 * fl(t, 0.08, 0.08) + 0.4 * fl(t, SNAP, 0.1), flashCol: t < CB ? '#fff6d0' : '#b8ffb0', shake: 6 * decay(t, 0.08, 9) + 10 * decay(t, SNAP, 7) }), bloom: BLOOM };
}

// y308 "And I PULLED IT!" — belly slide behind their backs, slow-mo grip, YANK, flash, screen dies
function y308() {
  const D = DUR.y308;
  const P = topSet(); const { scene } = P;
  const { Zs, minis, S } = horde(scene, { ry: -Math.PI / 2 });
  const T = person(makeTobi); scene.add(T.root);
  const sparks = []; const r = rng(8); for (let i = 0; i < 26; i++) { const s = noShadow(sph(0.03, glow(0xffe14a, 6), 6)); s.visible = false; scene.add(s); sparks.push({ s, v: V(-0.5 - r() * 3, r() * 3, (r() - 0.5) * 3) }); }
  const SL = speedLines(scene, 30);
  const ff = faceFill(scene, 0xffe0c8, 3);
  const cam = camera(44); const CA = 0.5, YANK = 0.98, CC = 1.12;
  const w = t => t < CA ? t : t < YANK - 0.08 ? CA + (t - CA) * 0.35 : t; // slow grip, real-time yank
  return { scene, camera: cam, update(t) {
    const tw = w(t), yank = sr(t, YANK, YANK + 0.06), off = t > YANK + 0.06;
    if (!off) { P.setScreen('on', t); S.draw('spiral', t, { gain: 1.2 }); } else P.setScreen('off', t, sr(t, YANK + 0.06, YANK + 0.3));
    if (off) { P.amb.intensity = 3; S.draw('black', t); }
    const frz = off ? 0 : 1;
    Zs.forEach(({ R, i }) => { idle(R, (off ? YANK : t) + i, { amp: 0.2 * frz, blink: false }); zwalk(R, (off ? YANK : t) * 0.4 + i, i, 0.3); R.root.rotation.y = -Math.PI / 2 - 0.1 + 0.1 * Math.sin(i);
      zface(R, t + i, null, { open: off ? 0.7 : 0.4, glow: off ? 1 - 0.5 * sr(t, YANK + 0.1, D) : 1, headX: 0 }); if (off) R.F.p.eyeS = 1.3; });
    minis.forEach(m => { if (!off) miniIdle(m, t); m.g.rotation.y = -Math.PI / 2; });
    // Tobi
    let tp;
    if (t < CA) {
      const x = lerp(-3.8, 4.3, tw / CA); at(T.root, x, 0, 2.1, 0, Math.PI / 2, 0); bellyPose(T, tw); idle(T, t, { amp: 0, blink: false });
      tp = emote(T.F, DET, { shades: 0, tongueOn: 0 }); apply(T.F, t, { blink: false, nod: false }); T.head.rotation.x = -1.05;
    } else {
      at(T.root, 4.75 + 0.25 * yank * 0 - 0.5 * yank, 0, P.SZ, 0, Math.PI / 2, 0); idle(T, t, { amp: 0.2, blink: false }); alive(T, t, 0.5);
      T.rig.rotation.x = lerp(0.35, -0.35, yank); squash(T, 0.1 * (1 - yank) - 0.12 * pulse(t, YANK, 0.2));
      T.armR.rotation.set(-1.45 + 0.4 * yank, 0, -0.15); T.armL.rotation.set(-1.45 + 0.4 * yank, 0, 0.15);
      T.legL.rotation.x = -0.4 * (1 - yank) + 0.5 * yank; T.legR.rotation.x = 0.5;
      tp = emote(T.F, yank > 0.5 ? { joy: 0.6, surprised: 0.4 } : { angry: 0.8, calm: 0.2 }, { shades: 0, tongueOn: 0, grit: 1 - yank, lookX: 0.3 * (1 - yank) }); pop(tp, t, YANK, 1.5);
      apply(T.F, t, { blink: false, headX: -0.1 });
      T.root.position.x += Math.sin(t * 60) * 0.01 * (1 - yank);
    }
    talk(T.F, lip('y308', t, 'N'), t < CA ? 0.6 : 1);
    const pp = V(P.SX - 0.04 - 1.5 * easeOut(yank) - (off ? (t - YANK) * 0.4 : 0), P.SY + 0.25 * yank, P.SZ);
    P.setPlug(pp, 0.4 * yank); P.ringM.opacity = 0;
    sparks.forEach(({ s, v }) => { const u = t - YANK; s.visible = u > 0 && u < 0.45; if (s.visible) s.position.set(P.SX - 0.1 + v.x * u, P.SY + v.y * u - 4 * u * u, P.SZ + v.z * u); });
    SL(t, 2.1, t < CA ? 1 : 0, 16);
    if (t < CA) { // A: low tracking in front of the crowd, zombies looking away
      const x = T.root.position.x;
      look(cam, [x + 1.4, 0.45, 4.2], [x + 0.2, 0.6, 1.8]); setFov(cam, 52); cam.rotateZ(0.08); hand(cam, t, 1.6, 1);
      ff.position.set(x + 1, 1.6, 3.5);
    } else if (t < CC) { // B: slow-mo grip, push in
      const k = easeIO((t - CA) / (CC - CA)), tc = T.root.position;
      look(cam, [tc.x + lerp(0.9, 0.7, k), 1.4, tc.z + lerp(3.0, 2.5, k)], [tc.x + 0.45, 1.05, tc.z]); setFov(cam, t < YANK ? 40 : lerp(64, 42, easeOut((t - YANK) / 0.08))); cam.rotateZ(-0.08); hand(cam, t, 1, 2);
      ff.position.set(tc.x, 2.2, tc.z + 1.6);
    } else { // C: wide — the screen collapses to a line, silence
      const k = easeOut((t - CC) / (D - CC));
      look(cam, [lerp(1.5, 1.2, k), 2.0, lerp(6.6, 7.2, k)], [0, 2.6, -3]); setFov(cam, 50);
    }
  }, fx: t => fxBase(t, D, 0, 0, { mb: t < CA ? 0.04 : 0, flash: fl(t, YANK, 0.16), flashCol: '#ffffff', shake: 20 * decay(t, YANK, 5), vig: t > YANK ? 0.5 : 0.34 }), bloom: { strength: 0.45, threshold: 1.6 } };
}

// y309 Dad: "Why am I holding a selfie stick?" — green drains from the faces, eyes stop glowing
function y309() {
  const D = DUR.y309;
  const P = topSet(); const { scene } = P; P.setScreen('black', 0); P.amb.intensity = 9;
  const { Zs, minis, S } = horde(scene, { ry: 0.3 });
  const dawn = new THREE.DirectionalLight(0xffc0a0, 0.8); dawn.position.set(4, 3, 8); scene.add(dawn);
  const ff = faceFill(scene, 0xffe0c8, 3.2);
  const cam = camera(36); const CB = 1.25;
  const dad = Zs[0].R;
  return { scene, camera: cam, update(t) {
    S.draw('black', t);
    const cure = sr(t, 0.05, 1.0);
    Zs.forEach(({ R, i }) => {
      const c = sr(t, 0.05 + i * 0.06, 0.9 + i * 0.06); R.cure(c); glowEyes(R, 1 - c);
      idle(R, t + i, { amp: 0.4, blink: false }); alive(R, t + i, 0.8);
      if (i === 0) { R.armR.rotation.set(-2.45 + 0.05 * Math.sin(t * 2), 0, -0.15); R.armL.rotation.set(lerp(-0.3, -0.9, sr(t, 1.6, 1.9)), 0, 0.3); if (R.selfie) R.selfie.rotation.x = -R.armR.rotation.x; }
      else { R.armL.rotation.set(lerp(-1.45, -0.2, c), 0, 0.1); R.armR.rotation.set(lerp(-1.4, -0.2, c), 0, -0.1); }
      const look_ = sr(t, 1.3, 1.6);
      const p = emote(R.F, c < 0.6 ? { neutral: 1 } : i === 0 ? { thinking: 0.5 * look_, surprised: 0.4, neutral: 0.6 - 0.5 * look_ } : { surprised: 0.6, thinking: 0.4 }, { tongueOn: 0, lid: lerp(0.4, 0.1, c), pupS: lerp(0.45, 1, c), lookY: i === 0 ? 0.7 * look_ : 0, lookX: i === 0 ? 0.3 * look_ : 0 });
      if (i === 0) { p.brAsym += 0.6 * look_; talk(R.F, lip('y309', t, 'D'), 1); }
      apply(R.F, t, { blink: c > 0.8, headX: i === 0 ? -0.35 * look_ + 0.12 * (1 - c) : 0.1 * (1 - c) });
      if (i === 0) R.head.rotation.z = 0.15 * look_;
    });
    minis.forEach(m => { const c = sr(t, 0.3, 1.2); m.eyes.forEach(e => e.scale.setScalar(Math.max(0.01, 1 - c))); m.H.rotation.x = 0.1; miniIdle(m, t, 0.5); });
    const dp = dad.root.position;
    if (t < CB) { // A: medium — the glow drains out of the crowd
      const k = easeIO(t / CB);
      look(cam, [dp.x + lerp(1.4, 1.0, k), 1.8, dp.z + lerp(4.4, 3.8, k)], [dp.x - 0.2, 1.75, dp.z - 0.5]); setFov(cam, 40); hand(cam, t, 1, 1);
      cam.rotateY(whipAmt(t, D, 1, 0));
    } else { // B: Dad close, staring up at the stick
      const k = easeIO((t - CB) / (D - CB));
      look(cam, [dp.x + lerp(1.3, 1.1, k), 1.6, dp.z + lerp(3.6, 3.1, k)], [dp.x - 0.05, lerp(1.9, 2.15, k), dp.z]); setFov(cam, 36); hand(cam, t, 0.8, 4);
    }
    ff.position.set(dp.x + 0.8, 2.6, dp.z + 1.8);
  }, fx: t => fxBase(t, D, 1, 0, { flash: 0.15 * fl(t, CB, 0.06) }), bloom: { strength: 0.3, threshold: 2.0 } };
}

// y310 "And Cube-ville woke up." — sunrise over the town, hugs, Dad brings pancakes
function pancakes() {
  const g = new THREE.Group();
  g.add(at(cyl(0.42, 0.38, 0.04, 0xffffff, 32), 0, 0, 0));
  for (let i = 0; i < 6; i++) g.add(at(cyl(0.3 - (i % 2) * 0.01, 0.3, 0.07, 0xe0a050, 28), 0, 0.06 + i * 0.07, 0));
  g.add(at(box(0.14, 0.06, 0.14, 0xfff0a0, { r: 0.02 }), 0, 0.5, 0));
  g.add(at(cyl(0.22, 0.27, 0.03, mat(0x8a3a10, { roughness: 0.15 }), 28), 0, 0.46, 0));
  return g;
}
function y310() {
  const D = DUR.y310;
  const scene = base('#ff7a4a', '#ffd49a', 0xffc8a0, 14, 50);
  const Lg = lights(scene, { key: 0xffc890, keyI: 2.6, keyPos: [-3, 5, -14], target: [0, 1, 0], sky: 0xffd8b0, ground: 0x8a7a6a, hemiI: 1.15, rim: 0xffa060, rimI: 2.0, rimPos: [0, 5, -14], shadow: 9 });
  scene.add(at(box(60, 0.2, 70, 0x5fbf6a, { r: 0.05 }), 0, -0.1, -20));
  scene.add(at(box(3.4, 0.06, 70, 0x8a8496, { r: 0.02 }), 0, 0.02, -20));
  const pal = [[0xff8fb8, 0x7b5cff], [0x7fd8ff, 0xff5a5a], [0xffd23f, 0x3fb4a5], [0xb79bff, 0xff8a3d], [0x9df0b0, 0xe8466e], [0xffb37a, 0x4f7bff]];
  let q = 0; for (let z = -4; z > -40; z -= 6.5) for (const s of [-1, 1]) { const [w, rf] = pal[q++ % 6]; scene.add(at(makeHouse(4, 2.8 + (q % 3) * 0.6, 3.4, w, rf), s * 6, 0, z, 0, -s * Math.PI / 2, 0)); scene.add(at(makeTree(0.9, 0x2f9a52), s * 3.6, 0, z - 3.2)); }
  scene.add(at(cyl(1.6, 1.75, 16, 0x6a6478, 32), 0, 8, -42));
  const sun = noShadow(sph(2.6, new THREE.MeshBasicMaterial({ color: 0xffe08a, fog: false }), 32)); scene.add(sun);
  const halo = noShadow(sph(4.2, new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.25, fog: false }), 32)); scene.add(halo);
  const T = person(makeTobi), Z = person(makeZoey), Dd = person(makeDad), Mm = person(makeMom), Ml = person(makeMailman), Tc = person(makeTeacher);
  [[T, -0.6, 0.4, 0.2], [Z, 0.5, 0.3, -0.2], [Dd, 1.6, -1.6, -0.5], [Mm, -1.85, -1.4, 0.9], [Ml, -1.25, -1.5, -0.9], [Tc, 2.3, -2.6, -0.4]].forEach(([R, x, z, ry]) => { at(R.root, x, 0, z, 0, ry, 0); scene.add(R.root); });
  const PC = pancakes(); scene.add(PC);
  const ff = faceFill(scene, 0xffe8c8, 2.6);
  const cam = camera(40); const CB = 0.62, JMP = 0.75;
  return { scene, camera: cam, update(t) {
    const sy = lerp(1.5, 6.5, easeOut(t / D)); sun.position.set(4.5, sy, -46); halo.position.copy(sun.position); halo.material.opacity = 0.22 + 0.06 * Math.sin(t * 5);
    Lg.key.intensity = lerp(1.6, 2.8, t / D);
    // hugs
    [Mm, Ml].forEach((R, i) => { idle(R, t + i, { amp: 0.4 }); alive(R, t + i, 1, (i ? 1 : -1) * 0.12); R.armL.rotation.set(-1.4, 0, -0.5 + 0.1 * Math.sin(t * 6)); R.armR.rotation.set(-1.4, 0, 0.5 - 0.1 * Math.sin(t * 6)); emote(R.F, { laugh: 0.6, joy: 0.4 }, { tongueOn: 0 }); apply(R.F, t, { headX: -0.1 }); R.root.position.y = 0.05 * Math.abs(Math.sin(t * 6 + i)); });
    // Dad strides in with pancakes held high
    const dw = clamp(t / 1.2); Dd.root.position.set(lerp(2.8, 1.5, easeOut(dw)), 0, lerp(-3.4, -1.4, easeOut(dw)));
    idle(Dd, t, { amp: 0.4 }); runCycle(Dd, t, 8, 0.5 * (1 - dw)); Dd.armR.rotation.set(-2.6, 0, 0.1); Dd.armL.rotation.set(-0.4 + 0.3 * Math.sin(t * 8), 0, 0.4);
    emote(Dd.F, { joy: 0.8, happy: 0.2 }, { tongueOn: 0 }); apply(Dd.F, t, {});
    PC.position.copy(handPos(Dd, 'R')).add(V(0, 0.12, 0)); PC.rotation.set(0, t, 0);
    idle(Tc, t + 3, { amp: 0.4 }); alive(Tc, t + 3, 1); Tc.armL.rotation.set(-2.7, 0, 0.3 + 0.2 * Math.sin(t * 14)); emote(Tc.F, { joy: 1 }, { tongueOn: 0 }); apply(Tc.F, t, {});
    // Tobi + Zoey: jump + cheer
    [T, Z].forEach((R, i) => {
      idle(R, t + i, { amp: 0.4, blink: false }); alive(R, t + i, 1);
      const j = Math.max(0, Math.sin(clamp((t - JMP - i * 0.08) / 0.4) * Math.PI)); R.root.position.y = 0.45 * j; squash(R, -0.12 * j + 0.12 * pulse(t, JMP + i * 0.08 - 0.08, 0.1));
      R.armL.rotation.set(-2.8 + 0.3 * Math.sin(t * 20 + i), 0, 0.4); R.armR.rotation.set(-2.8 + 0.3 * Math.sin(t * 20 + i + 1), 0, -0.4);
      const p = emote(R.F, { joy: 0.7, laugh: 0.3 }, { shades: 0, tongueOn: 0 }); pop(p, t, JMP, 1);
      if (i === 0) talk(R.F, lip('y310', t, 'N'), 0.5);
      apply(R.F, t, { headX: -0.1 });
    });
    if (t < CB) { // A: sunrise over the roofs, tilt down
      const k = easeIO(t / CB);
      look(cam, [0.3, lerp(3.6, 2.6, k), 6.5], [0, lerp(5.5, 2.5, k), -30]); setFov(cam, 42); hand(cam, t, 0.8, 1); cam.rotateY(whipAmt(t, D, 1, 0));
    } else { // B: the crowd celebrates
      const k = easeIO((t - CB) / (D - CB));
      look(cam, [lerp(0.7, 0.4, k), 1.7, lerp(7.2, 6.4, k)], [0.3, 1.4, -1.0]); setFov(cam, 46); hand(cam, t, 1, 3);
    }
    ff.position.set(0, 2.5, 3);
  }, fx: t => fxBase(t, D, 1, 0, { flash: 0.35 * fl(t, CB, 0.1), flashCol: '#fff0c8', vig: 0.22 }), bloom: { strength: 0.4, threshold: 1.6 } };
}

// y311 "Next morning, my phone finally charged. And I got a notification." — cracked phone hits 100%, then: "New video: Part 4"
function y311() {
  const D = DUR.y311;
  const scene = roomSet();
  const T = person(makeTobi); at(T.root, -0.4, 0, -0.9, 0, 0.35, 0); scene.add(T.root);
  const S = screen(384, 672); const ph = phoneMesh(S, { s: 0.85 }); scene.add(ph);
  const HD = new THREE.Group(); scene.add(HD);
  HD.add(at(box(0.24, 0.24, 0.24, 0xf1c48f, { r: 0.09 }), 0, 0, 0)); HD.add(at(box(0.09, 0.09, 0.22, 0xf1c48f, { r: 0.04 }), -0.12, 0.08, 0.1));
  HD.add(at(box(0.26, 0.9, 0.28, 0xffd21f, { r: 0.09 }), 0.12, -0.5, -0.05, 0, 0, 0.3));
  const pl = new THREE.PointLight(0x9dff9a, 0, 2.5, 1.4); scene.add(pl);
  const ff = faceFill(scene, 0xffe8c8, 2.4);
  const cam = camera(40); const CB = 1.1, FULL = 1.95, NOTE = 3.0;
  return { scene, camera: cam, update(t) {
    const fill = lerp(0.35, 1, sr(t, CB + 0.1, FULL));
    S.draw('charged', t, { fill, gain: 1.15 }); crackOverlay(S, 1);
    if (t > NOTE) notif(S, sr(t, NOTE, NOTE + 0.2)); else S.tex.needsUpdate = true;
    idle(T, t, { amp: 0.4, blink: false }); alive(T, t, 1);
    const grab = sr(t, 0.25, 0.6);
    T.armR.rotation.set(lerp(-0.3, -1.5, grab), 0, lerp(-0.1, 0.25, grab)); T.armL.rotation.set(-0.2 - 2.4 * pulse(t, 0.0, 0.5), 0, 0.3); // yawn-stretch
    const tp = emote(T.F, t < 0.5 ? { calm: 0.7, happy: 0.3 } : { happy: 0.6, joy: 0.4 }, { shades: 0, tongueOn: 0, lookX: 0.3, lookY: -0.4, lid: t < 0.45 ? 0.5 : undefined });
    if (t < 0.45) tp.open = 0.8 * pulse(t, 0, 0.45); // yawn
    talk(T.F, lip('y311', t, 'N'), 0.8); apply(T.F, t, { headX: 0.12 + breathX(T, t) });
    if (t < CB) {
      ph.visible = true; HD.visible = false;
      if (grab < 0.5) { ph.position.set(0.15, 0.73, -1.85); ph.rotation.set(-Math.PI / 2, 0, 0); } else { ph.position.copy(handPos(T, 'R')).add(V(0, 0.1, 0.12)); ph.rotation.set(-0.3, 0.4, 0); }
      const k = easeIO(t / CB);
      look(cam, [lerp(1.6, 1.3, k), 1.6, lerp(2.6, 2.1, k)], [-0.2, 1.3, -1.2]); setFov(cam, 40); hand(cam, t, 1, 1);
      ff.position.set(0.5, 2.3, 0.8); pl.intensity = 0;
    } else { // insert: phone held up to us, battery fills, notification drops in
      const k = (t - CB) / (D - CB);
      ph.position.set(lerp(-0.08, 0.06, k), 1.42, 2.0); ph.visible = true; HD.visible = true;
      const nz = sr(t, NOTE, NOTE + 0.12);
      const cp = V(ph.position.x * 0.5, 1.47 + 0.08 * nz, lerp(3.25, 3.05, k) - 0.35 * nz);
      look(cam, cp.toArray(), [ph.position.x * 0.6, 1.42 + 0.12 * nz, 2.0]); setFov(cam, 40);
      ph.lookAt(cp); ph.rotateZ(-0.12 + 0.08 * k);
      HD.position.copy(ph.position).add(V(0.16, -0.2, -0.06)); HD.rotation.set(0, 0, -0.5 + 0.1 * k);
      ff.position.copy(cp).add(V(0, 0.4, -0.2)); pl.position.copy(ph.position).add(V(0, 0.2, 0.3)); pl.intensity = 1.2 + 1.8 * pulse(t, FULL, 0.4);
      hand(cam, t, 0.6, 3);
    }
  }, fx: t => fxBase(t, D, 1, 0, { flash: 0.3 * fl(t, FULL, 0.08) + 0.55 * fl(t, NOTE, 0.1), flashCol: t < NOTE ? '#d8ffd8' : '#fff', shake: 9 * decay(t, NOTE, 8), vig: 0.25 }), bloom: { strength: 0.3, threshold: 2.2 } };
}

// y312 "Wait... did YOU watch to the end?" — Tobi turns to us, points, slow push-in, eyes flash green behind the glasses
function y312() {
  const D = DUR.y312;
  const scene = roomSet();
  const T = person(makeTobi); at(T.root, 0, 0, 0, 0, 0, 0); scene.add(T.root);
  const S = screen(256, 448); const ph = phoneMesh(S, { s: 0.85 }); scene.add(ph);
  const gl = new THREE.PointLight(0x5dff3a, 0, 2, 1.5); scene.add(gl);
  const ff = faceFill(scene, 0xffe8c8, 2.6);
  const cam = camera(36); const TURN = 0.15, YOU = 1.25, EYES = 2.28;
  return { scene, camera: cam, update(t) {
    S.draw('charged', t, { fill: 1 }); crackOverlay(S, 1); notif(S, 1);
    const turn = sr(t, TURN, TURN + 0.28);
    T.root.rotation.y = lerp(-1.1, 0, turn);
    idle(T, t, { amp: 0.3, blink: false }); alive(T, t, 0.7);
    const pt = sr(t, YOU - 0.12, YOU) * (1 - sr(t, 2.0, 2.3));
    T.armR.rotation.set(lerp(-1.2, -1.55, pt), lerp(0, -0.25, pt), lerp(0.1, 0.05, pt)); T.armL.rotation.set(-0.3, 0, 0.15);
    ph.position.copy(handPos(T, 'L')).add(V(0.05, 0.08, 0.1)); ph.rotation.set(-0.4, 0, 0); ph.visible = pt < 0.5 && t < YOU;
    if (pt > 0.5 || t >= YOU) { ph.visible = true; ph.position.copy(handPos(T, 'L')).add(V(0, 0.05, 0.08)); }
    const g = sr(t, EYES, EYES + 0.06);
    const p = emote(T.F, t < TURN + 0.2 ? { surprised: 0.6, thinking: 0.4 } : { suspicious: 0.75, thinking: 0.25 }, { shades: 0, tongueOn: 0, lookX: lerp(-0.6, 0, turn) });
    pop(p, t, TURN + 0.1, 0.9); pop(p, t, YOU, 0.8);
    if (g > 0) { p.smirk = 0.9; p.smile = 0.5; p.lid = 0.25; }
    talk(T.F, lip('y312', t, 'N'), 1); apply(T.F, t, { headX: breathX(T, t) - 0.05 * pulse(t, YOU, 0.3), blink: false });
    glowEyes(T, g * (0.42 + 0.08 * Math.sin(t * 30))); gl.position.set(0, 1.9, 0.8); gl.intensity = 0.35 * g;
    const k = easeIO(t / D);
    look(cam, [lerp(0.25, 0.05, k), lerp(1.65, 1.78, k), lerp(3.6, 2.9, k)], [0, 1.72, 0]); setFov(cam, 36 - 3 * sr(t, EYES, EYES + 0.05)); hand(cam, t, 0.6, 2);
    ff.position.set(0.3, 2.3, 1.6);
  }, fx: t => fxBase(t, D, 1, 0, { flash: 0.35 * fl(t, EYES, 0.1), flashCol: '#9dff7a', shake: 5 * decay(t, EYES, 8), vig: 0.25 + 0.2 * sr(t, 1.2, D) }), bloom: { strength: 0.32, threshold: 1.8 } };
}

export const Y3 = { y301a, y301b, y301c, y302, y303, y304, y305, y306, y307, y308, y309, y310, y311, y312 };
