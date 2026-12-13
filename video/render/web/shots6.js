// Zombie mini-series, Ep1 "Don't Watch": shots z01..z11 (voice: assets/vo_z1.wav, lips_z1.json).
import {
  THREE, at, box, sph, cyl, tor, mat, glow, chrome, noShadow, lights, camera, look, lerp, easeIO, sr, clamp, rng, noise,
  makeTobi, makeMom, makeTeacher, makeMailman, makeKid, makePerson, makeHouse, makeTree, idle, sit,
} from './lib.js';
import { base, kitchenScene, nightLights } from './shots.js';
import { nightScene, moonRig, faceFill } from './shots3.js';
import { upgradeFace, emote, talk, apply, lipFrame } from './face.js';

const TAU = Math.PI * 2;
const LIPS = await (await fetch('./lips_z1.json')).json();
export const Z1_T0 = { z01: 0, z02: 3.75, z03: 7.05, z04: 10.2, z05a: 12.95, z05b: 14.1, z05c: 15.15, z06: 16.3, z07: 19.1, z08: 21.4, z09: 23.8, z10: 26.45, z11: 28.2 };
const lip = (s, t, k) => lipFrame(LIPS, Z1_T0[s] + t, k);
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const backOut = t => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const pulse = (t, a, d) => { const u = (t - a) / d; return u < 0 || u > 1 ? 0 : Math.sin(u * Math.PI); };
const shk = (t, a, s = 0) => [noise(t * 14, s) * a, noise(t * 14, s + 7) * a, 0];
const add = (a, b) => a.map((v, i) => v + b[i]);

// ---------------- characters ----------------
const ZG = 0x9fd36f, ZNOSE = 0x7fb055, GLOWC = new THREE.Color(0x5dff3a);
const SKINS = new Set([0xf1c48f, 0xe7b98a, 0xe9b083, 0xd8a070, 0xe0a877]);
export function makeZoey(o = {}) {
  const R = makePerson({ shirt: 0x2fbf71, sleeve: 0x2fbf71, pants: 0x2fbf71, pantsH: 0.3, legColor: 0x2fbf71, shoes: 0xffffff, hair: 'bun', hairColor: 0x3b2416, browColor: 0x3b2416, skin: 0xd8a070, flare: 0.06, hs: 0.98, mouthW: 0.38, seed: 11, ...o });
  const hs = R.P.hs; R.bun.scale.setScalar(0.72); R.bun.position.set(-hs * 0.36, hs * 1.12, -hs * 0.05);
  const b2 = R.bun.clone(); b2.position.x = hs * 0.36; R.head.add(b2);
  R.torso.add(at(box(0.06, R.P.bodyH * 0.8, 0.04, 0xffe14a, { r: 0.015 }), 0, 0.14 + R.P.bodyH * 0.5, R.P.bodyD / 2 + 0.03)); // zip
  return R;
}
export const makeDad = o => makePerson({ shirt: 0x4f7bff, sleeve: 0x4f7bff, pants: 0x3a3f5a, pantsH: 0.4, legColor: 0x3a3f5a, shoes: 0x5a3a2a, hair: 'spiky', hairColor: 0xd9631a, browColor: 0xb8501a, mustache: true, apron: 0xff5a6a, flare: 0.06, hs: 1.0, bodyH: 0.92, bodyW: 1.0, legH: 0.78, armLen: 0.74, seed: 13, mouthW: 0.4, ...o });
export function makeBarber(o = {}) {
  const R = makePerson({ shirt: 0xf2f2f2, sleeve: 0xf2f2f2, pants: 0x2a2a3a, pantsH: 0.4, legColor: 0x2a2a3a, shoes: 0x1a1a1a, hair: 'none', hairColor: 0x2a2a2a, browColor: 0x2a2a2a, mustache: true, flare: 0.04, bodyH: 0.9, legH: 0.8, armLen: 0.74, seed: 15, ...o });
  const hs = R.P.hs; R.head.add(at(box(hs * 1.06, hs * 0.34, 0.14, 0x2a2a2a, { r: 0.05 }), 0, hs * 0.62, -hs * 0.42)); for (const s of [-1, 1]) R.head.add(at(box(0.12, hs * 0.3, hs * 0.6, 0x2a2a2a, { r: 0.04 }), s * hs * 0.51, hs * 0.62, -hs * 0.12));
  R.torso.add(at(box(0.3, 0.12, 0.08, 0xd0203a, { r: 0.03 }), 0, 0.14 + R.P.bodyH - 0.06, R.P.bodyD / 2 + 0.04)); // bow tie
  return R;
}
export const makeDriver = o => makePerson({ shirt: 0x8fb8e8, sleeve: 0x8fb8e8, pants: 0x2a3a6a, pantsH: 0.4, legColor: 0x2a3a6a, shoes: 0x1a1a1a, hair: 'none', hairColor: 0x5a3a2a, cap: 0x23306a, flare: 0.08, bodyH: 0.9, bodyW: 1.05, legH: 0.75, armLen: 0.72, seed: 17, ...o });

export function person(fn, o) { const R = fn(o); R.F = upgradeFace(R); return R; }
function zombify(R) {
  R.root.traverse(m => {
    if (!m.isMesh || !m.material?.color) return; const h = m.material.color.getHex();
    if (h === 0xe0a877) m.material.color.setHex(ZNOSE); else if (SKINS.has(h) || h === R.P.skin) m.material.color.setHex(ZG);
  });
  R.P.skin = ZG;
}
export function zombie(fn, o) { const R = fn(o); zombify(R); R.F = upgradeFace(R); glowEyes(R, 1); return R; }
export function glowEyes(R, k) {
  R.eyes.forEach(e => {
    if (!e.c0) e.c0 = e.wm.color.clone();
    e.wm.color.copy(e.c0).lerp(GLOWC, clamp(k)); e.wm.emissive.copy(GLOWC); e.wm.emissiveIntensity = k * 3.4;
    e.pupil.visible = k < 0.55;
  });
}
// zombie face: droopy lids, slack mouth, glowing eyes; lf = lip frame (moan)
export function zface(R, t, lf, o = {}) {
  emote(R.F, { neutral: 1 }, { lid: 0.3, smile: -0.2, open: 0.35, brIn: 0.5, blush: 0, pupS: 0.45, tongueOn: 0, ...o });
  if (lf) talk(R.F, lf, 1);
  apply(R.F, t, { blink: false, headX: o.headX ?? 0 }); glowEyes(R, o.glow ?? 1);
}
// shuffle walk, left arm reaching, right arm raising a selfie stick
export function zwalk(R, t, ph = 0, amp = 1) {
  const s = Math.sin(t * 4 + ph);
  R.legL.rotation.x = s * 0.35 * amp; R.legR.rotation.x = -s * 0.35 * amp;
  R.rig.rotation.z = Math.sin(t * 2 + ph) * 0.07; R.rig.position.y = Math.abs(Math.cos(t * 4 + ph)) * 0.04 * amp;
  R.head.rotation.z = 0.18 + Math.sin(t * 2 + ph) * 0.08; R.head.rotation.y = Math.sin(t * 1.3 + ph) * 0.1;
  R.armL.rotation.set(-1.45 + Math.sin(t * 3 + ph) * 0.06, 0, 0.1);
  R.armR.rotation.set(-2.45 + Math.sin(t * 2.5 + ph) * 0.05, 0, -0.15);
  if (R.selfie) R.selfie.rotation.x = -R.armR.rotation.x;
}
const hv = new THREE.Vector3();
export function handPos(R, side = 'R') { (side === 'R' ? R.armR : R.armL).children[1].getWorldPosition(hv); return hv.clone(); }

// ---------------- screens (canvas textures) ----------------
export function screen(w = 256, h = 448) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  const S = { c, g, tex, m, w, h };
  S.draw = (mode, t, o = {}) => {
    g.save();
    if (mode === 'spiral') {
      g.fillStyle = '#2a0a4a'; g.fillRect(0, 0, w, h);
      const R = Math.max(w, h) * 0.75, cx = w / 2, cy = h * (o.cy ?? 0.5);
      g.translate(cx, cy); g.rotate(t * 2.6);
      for (let arm = 0; arm < 2; arm++) {
        g.beginPath();
        for (let th = 0; th < 6 * TAU; th += 0.07) { const r = th / (6 * TAU) * R, a = th + arm * Math.PI; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        g.strokeStyle = arm ? '#b45cff' : '#8dff4a'; g.lineWidth = R * 0.075; g.stroke();
      }
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, R * 0.04, 0, TAU); g.fill();
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (o.label) { g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 0, w, h * 0.11); g.fillStyle = '#fff'; g.font = `bold ${Math.round(h * 0.06)}px Arial`; g.textAlign = 'center'; g.fillText(o.label, w / 2, h * 0.075, w * 0.92); }
      if (o.bar != null) {
        const y = h * 0.9; g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, y - h * 0.05, w, h * 0.1);
        g.fillStyle = '#777'; g.fillRect(w * 0.06, y, w * 0.88, h * 0.014);
        g.fillStyle = '#ff2a2a'; g.fillRect(w * 0.06, y, w * 0.88 * o.bar, h * 0.014);
        g.beginPath(); g.arc(w * 0.06 + w * 0.88 * o.bar, y + h * 0.007, h * 0.016, 0, TAU); g.fill();
        if (o.time) { g.fillStyle = '#fff'; g.font = `bold ${Math.round(h * 0.04)}px Arial`; g.textAlign = 'left'; g.fillText(o.time, w * 0.06, y - h * 0.015); }
      }
    } else if (mode === 'battery' || mode === 'charged') {
      const full = mode === 'charged', col = full ? '#4dff6a' : '#ff3030';
      g.fillStyle = '#050505'; g.fillRect(0, 0, w, h);
      const bw = w * 0.56, bh = w * 0.28, bx = (w - bw) / 2, by = h * 0.36;
      g.strokeStyle = '#e8e8e8'; g.lineWidth = w * 0.035; g.strokeRect(bx, by, bw, bh);
      g.fillStyle = '#e8e8e8'; g.fillRect(bx + bw, by + bh * 0.3, w * 0.045, bh * 0.4);
      g.fillStyle = col; g.fillRect(bx + w * 0.035, by + w * 0.035, (bw - w * 0.07) * (full ? clamp(o.fill ?? 1) : 0.05), bh - w * 0.07);
      g.font = `bold ${Math.round(w * 0.2)}px Arial`; g.textAlign = 'center'; g.fillText(full ? '100%' : '1%', w / 2, by + bh + w * 0.3);
      if (o.crack) {
        g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2.5; const r = rng(4);
        for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(w * 0.82, h * 0.12); let x = w * 0.82, y = h * 0.12; const a = 1.6 + i * 0.32; for (let k = 0; k < 5; k++) { x += Math.cos(a + (r() - 0.5)) * w * 0.12; y += Math.sin(a + (r() - 0.5)) * w * 0.12; g.lineTo(x, y); } g.stroke(); }
      }
    } else { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
    if (o.dim) { g.fillStyle = `rgba(0,0,0,${clamp(o.dim)})`; g.fillRect(0, 0, w, h); }
    g.restore();
    m.color.setScalar(mode === 'black' ? 1 : (o.gain ?? 1.15) * (1 - clamp(o.dim ?? 0)) + clamp(o.dim ?? 0) * 0.3);
    tex.needsUpdate = true;
  };
  return S;
}
export function phoneMesh(S, o = {}) {
  const g = new THREE.Group(), s = o.s ?? 1;
  g.add(at(box(0.34 * s, 0.62 * s, 0.05 * s, 0x15151c, { r: 0.04 * s }), 0, 0, 0));
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.3 * s, 0.56 * s), S.m); sc.position.z = 0.027 * s; g.add(sc);
  if (o.both) { const b = sc.clone(); b.position.z = -0.027 * s; b.rotation.y = Math.PI; g.add(b); }
  noShadow(g); return g;
}
export function selfie(R, S) {
  const g = new THREE.Group(); g.position.y = -R.P.armLen - 0.06; R.armR.add(g);
  g.add(at(cyl(0.025, 0.025, 1.0, 0x2a2a2a, 8), 0, -0.5, 0));
  const ph = phoneMesh(S, { both: true, s: 0.8 }); const pg = new THREE.Group(); pg.position.y = -1.05; pg.add(ph); g.add(pg);
  R.selfie = pg; return pg;
}

// ---------------- sets ----------------
export function nightStreet(o = {}) {
  const scene = nightScene('#050816', '#1c1440', 0x0d1030, 9, 32);
  moonRig(scene, { keyI: 1.2, rimI: 2.6 });
  scene.add(at(box(60, 0.2, 70, 0x1f3a2a, { r: 0.05 }), 0, -0.1, -20));
  scene.add(at(box(3.4, 0.06, 70, 0x3a3f5c, { r: 0.02 }), 0, 0.02, -20));
  for (let z = 4; z > -50; z -= 2.2) scene.add(at(box(0.18, 0.02, 1.0, 0xd8d8c8, { r: 0.01 }), 0, 0.06, z));
  for (const s of [-1, 1]) scene.add(at(box(1.3, 0.14, 70, 0x8a8496, { r: 0.04 }), s * 2.35, 0.07, -20));
  const pal = [[0xff8fb8, 0x7b5cff], [0x7fd8ff, 0xff5a5a], [0xffd23f, 0x3fb4a5], [0xb79bff, 0xff8a3d], [0x9df0b0, 0xe8466e], [0xffb37a, 0x4f7bff]];
  let k = 0;
  for (let z = -3; z > -45; z -= 6.5) for (const s of [-1, 1]) {
    const [w, r] = pal[k++ % 6]; const h = 2.8 + ((k * 7) % 3) * 0.6;
    scene.add(at(makeHouse(4, h, 3.4, w, r), s * 6, 0, z, 0, -s * Math.PI / 2, 0));
    scene.add(at(makeTree(0.9, 0x2f9a52), s * 3.6, 0, z - 3.2));
  }
  const lamps = [];
  for (const z of o.lampZ ?? [-2, -9, -16, -23]) for (const s of [-1, 1]) {
    scene.add(at(cyl(0.07, 0.09, 3.0, 0x3a3f5a, 10), s * 2.75, 1.5, z));
    scene.add(at(box(0.5, 0.08, 0.12, 0x3a3f5a), s * 2.55, 3.0, z));
    const bm = glow(0xfff0b8, 3); scene.add(noShadow(at(sph(0.2, bm, 16), s * 2.35, 2.88, z)));
    const L = new THREE.PointLight(0xffd890, 7, 8, 1.6); L.position.set(s * 2.35, 2.6, z); scene.add(L);
    lamps.push({ bm, L, z, s });
  }
  return { scene, lamps };
}
export const lampSet = (l, k) => { l.bm.emissiveIntensity = 3 * k; l.L.intensity = 7 * k; };

function barberShop() {
  const scene = base('#0b0f18', '#141a28', 0x0b0f18, 8, 20);
  lights(scene, { key: 0xbfd0ff, keyI: 1.2, keyPos: [3, 7, 5], target: [0, 1, -1.5], sky: 0x50608a, ground: 0x1a1a26, hemiI: 0.8, rim: 0x9fffb0, rimI: 1.4, rimPos: [-3, 4, -5], shadow: 5 });
  const cc = document.createElement('canvas'); cc.width = cc.height = 64; const cg = cc.getContext('2d');
  cg.fillStyle = '#e8e8e8'; cg.fillRect(0, 0, 64, 64); cg.fillStyle = '#1a1a1a'; cg.fillRect(0, 0, 32, 32); cg.fillRect(32, 32, 32, 32);
  const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace; ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(9, 7); ct.magFilter = THREE.NearestFilter;
  const fl = new THREE.Mesh(new THREE.BoxGeometry(14, 0.1, 10), mat(0xffffff, { map: ct, roughness: 0.35 })); fl.receiveShadow = true; at(fl, 0, -0.05, 0); scene.add(fl);
  scene.add(at(box(14, 6, 0.2, 0x2a8a84), 0, 3, -3.2));
  scene.add(at(box(0.2, 6, 10, 0x247a74), -3.6, 3, 0));
  scene.add(at(box(2.7, 1.7, 0.06, 0xd8b060), -0.7, 2.45, -3.09));
  scene.add(at(box(2.5, 1.5, 0.06, chrome(0.7, 0.05)), -0.7, 2.45, -3.05));
  scene.add(at(box(3.4, 0.12, 0.62, 0xe8e0d0), 0.3, 1.25, -2.8));
  scene.add(at(box(3.4, 1.2, 0.56, 0x6a3a2a), 0.3, 0.62, -2.82));
  for (const [x, c] of [[-0.9, 0x3a7bff], [-0.6, 0xff5a8a], [1.6, 0xffd23f]]) scene.add(at(box(0.16, 0.36, 0.16, c, { r: 0.05 }), x, 1.49, -2.85));
  // chair
  const ch = chrome(0.8, 0.2);
  scene.add(at(box(0.95, 0.25, 0.85, 0xd02a3a, { r: 0.08 }), -1.7, 0.95, -1.4));
  scene.add(at(box(0.95, 1.0, 0.2, 0xd02a3a, { r: 0.08 }), -1.7, 1.55, -1.78));
  scene.add(at(cyl(0.08, 0.12, 0.82, ch), -1.7, 0.41, -1.4));
  scene.add(at(cyl(0.42, 0.42, 0.06, ch), -1.7, 0.03, -1.4));
  // barber pole
  const pc = document.createElement('canvas'); pc.width = 64; pc.height = 64; const pg = pc.getContext('2d');
  pg.fillStyle = '#fff'; pg.fillRect(0, 0, 64, 64);
  for (let i = -2; i < 4; i++) { pg.fillStyle = i % 2 ? '#e02020' : '#2040d0'; pg.beginPath(); pg.moveTo(0, i * 32); pg.lineTo(64, i * 32 + 32); pg.lineTo(64, i * 32 + 44); pg.lineTo(0, i * 32 + 12); pg.fill(); }
  const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(1, 2);
  scene.add(at(cyl(0.17, 0.17, 1.4, mat(0xffffff, { map: pt, emissive: 0xffffff, emissiveMap: pt, emissiveIntensity: 0.7, roughness: 0.2 })), 2.4, 2.3, -3.0));
  for (const y of [1.55, 3.05]) scene.add(at(cyl(0.21, 0.21, 0.12, ch), 2.4, y, -3.0));
  const L = new THREE.PointLight(0xfff0d0, 2.2, 9, 1.5); L.position.set(-0.6, 3.6, 0.6); scene.add(L);
  return { scene, pole: pt, L };
}

function busInterior() {
  const scene = base('#04060e', '#0a1022', 0x05070f, 6, 18);
  lights(scene, { key: 0x9ab0ff, keyI: 1.1, keyPos: [3, 6, 4], target: [0, 1.5, 0], sky: 0x3a4670, ground: 0x1a1a24, hemiI: 0.9, rim: 0x7dff6a, rimI: 1.6, rimPos: [-2, 4, -4], shadow: 4 });
  scene.add(at(box(4, 0.1, 9, 0x2a2a35), 0, -0.05, -2));
  scene.add(at(box(0.15, 1.1, 9, 0xf2b52a), -1.45, 0.55, -2));
  scene.add(at(box(0.05, 1.1, 9, mat(0x0a1430, { emissive: 0x1a2a60, emissiveIntensity: 0.7, roughness: 0.1 })), -1.45, 1.65, -2));
  scene.add(at(box(0.15, 0.7, 9, 0xf2b52a), -1.45, 2.55, -2));
  scene.add(at(box(4, 0.1, 9, 0xe8e0c8), 0, 2.95, -2));
  for (let z = -0.8; z > -6; z -= 1.4) scene.add(at(cyl(0.035, 0.035, 2.9, chrome(0.8, 0.2), 10), 0.55, 1.45, z));
  for (const z of [-1.4, -2.8, -4.2]) for (const x of [-0.85, 1.0]) { scene.add(at(box(0.9, 0.18, 0.8, 0x2a4ab0, { r: 0.06 }), x, 0.95, z)); scene.add(at(box(0.9, 0.9, 0.16, 0x2a4ab0, { r: 0.06 }), x, 1.4, z - 0.38)); }
  const outside = []; for (let i = 0; i < 5; i++) { const s = noShadow(at(sph(0.25, glow(0xffd890, 3), 12), -3.2, 2.4, -i * 3)); scene.add(s); outside.push(s); }
  scene.add(at(box(2.2, 1.05, 0.5, 0x2a2a30), 0, 0.52, 0.78));
  const wheel = at(tor(0.34, 0.05, 0x1a1a1a), 0.05, 1.33, 0.48, -1.1); scene.add(wheel);
  scene.add(at(cyl(0.05, 0.05, 0.5, 0x2a2a2a, 8), 0.05, 1.12, 0.62, -0.5));
  return { scene, outside, wheel };
}

export function market() {
  const scene = base('#03050c', '#070b16', 0x05070e, 5, 20);
  lights(scene, { key: 0x8fa8ff, keyI: 0.9, keyPos: [2, 9, 5], target: [0, 0, -2], sky: 0x2a3460, ground: 0x121420, hemiI: 0.6, rim: 0x7fffd0, rimI: 0.9, rimPos: [-2, 5, -8], shadow: 5 });
  scene.add(at(box(10, 0.1, 30, mat(0xb8bcc8, { roughness: 0.25 })), 0, -0.05, -8));
  const r = rng(9), pal = [0xff4f6d, 0xffd21f, 0x3fbf5a, 0x4a7cff, 0xff8a2a, 0xb05cff, 0xf2f2f2, 0x2ad1c9];
  const geo = new THREE.BoxGeometry(1, 1, 1), N = 2 * 4 * 60;
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.55 }), N); im.castShadow = im.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(); let i = 0;
  for (const s of [-1, 1]) {
    scene.add(at(box(0.9, 2.6, 18, 0x3a3e4a, { r: 0.03 }), s * 2.05, 1.3, -6.5));
    for (const y of [0.35, 0.95, 1.55, 2.15]) {
      scene.add(at(box(0.95, 0.05, 18, 0xcfd3dc, { r: 0.01 }), s * 1.85, y, -6.5));
      for (let z = 2.3; z > -15.3 && i < N; z -= 0.3) {
        const w = 0.18 + r() * 0.08, h = 0.24 + r() * 0.24;
        m4.compose(new THREE.Vector3(s * 1.62, y + 0.025 + h / 2, z), q, new THREE.Vector3(0.22, h, w)); im.setMatrixAt(i, m4);
        im.setColorAt(i, col.setHex(pal[Math.floor(r() * pal.length)])); i++;
      }
    }
  }
  im.count = i; scene.add(im);
  const tubes = [];
  for (const z of [1.5, -3.5, -8.5, -13.5]) {
    const m = glow(0xe8f4ff, 2.5); scene.add(noShadow(at(box(0.18, 0.06, 2.2, m), 0, 3.6, z)));
    const L = new THREE.PointLight(0xcfe0ff, 3.5, 7, 1.5); L.position.set(0, 3.3, z); scene.add(L); tubes.push({ m, L });
  }
  scene.add(noShadow(at(box(1.0, 0.35, 0.08, glow(0x3dff6a, 3)), 0, 3.1, -15.8)));
  scene.add(at(box(10, 5, 0.2, 0x1a1e2a), 0, 2.5, -16.2));
  return { scene, tubes };
}
export function flicker(tubes, t) { tubes.forEach((u, i) => { const k = i === 1 ? (noise(t * 9, 3) > 0.25 ? 0.1 : 1) : 1; u.m.emissiveIntensity = 2.5 * k; u.L.intensity = 3.5 * k; }); }
// kids hiding on the floor of the aisle
function kidsOnFloor(scene) {
  const T = person(makeTobi); sit(T, 0); at(T.root, -0.55, T.root.position.y, 0.0, 0, 0.3, 0); scene.add(T.root);
  const Z = person(makeZoey); sit(Z, 0); at(Z.root, 0.5, Z.root.position.y, 0.15, 0, -0.3, 0); scene.add(Z.root);
  return { T, Z };
}
function chips() {
  const g = new THREE.Group();
  g.add(at(box(0.34, 0.44, 0.13, 0xff5a1a, { r: 0.05 }), 0, 0, 0));
  g.add(at(box(0.35, 0.1, 0.135, 0xffd21f, { r: 0.03 }), 0, 0.05, 0));
  for (let i = 0; i < 3; i++) g.add(at(box(0.09, 0.02, 0.07, 0xf0c060, { r: 0.008 }), -0.08 + i * 0.08, 0.24, 0, 0.3, i, 0.2));
  return g;
}

// ================= shots =================
// z01: Tobi to camera at night; streetlights die far -> near
function z01() {
  const { scene, lamps } = nightStreet();
  const T = person(makeTobi); at(T.root, 0.9, 0, 0.6, 0, -0.08, 0); scene.add(T.root);
  const ff = faceFill(scene, 0xa8c0ff, 2.4); ff.position.set(1.3, 2.4, 2.6);
  const cam = camera(40);
  return { scene, camera: cam, update(t) {
    lamps.forEach(l => { const ot = 1.85 + (23 + l.z) / 7 * 0.32; lampSet(l, t < ot - 0.3 ? 1 : t < ot ? (Math.sin(t * 80 + l.z) > 0 ? 1 : 0.15) : 0); });
    idle(T, t, { amp: 0.35, blink: false });
    const out = sr(t, 2.7, 2.9);
    emote(T.F, out < 0.5 ? { suspicious: 0.55, fear: 0.45 } : { scared: 0.8, fear: 0.2 }, { lookX: -0.5 * pulse(t, 2.75, 0.7) });
    talk(T.F, lip('z01', t, 'N'), 1); apply(T.F, t);
    const k = easeIO(t / 3.8);
    look(cam, add([lerp(0.7, 0.8, k), lerp(2.0, 1.95, k), lerp(5.3, 4.2, k)], shk(t, 0.012 * out)), [0.85, 1.7, 0.6]);
  }, bloom: { strength: 0.26, threshold: 1.8 } };
}

// z02: the hypnotic spiral on every screen in town
function z02() {
  const { scene, lamps } = nightStreet({ lampZ: [-5, -13] }); lamps.forEach(l => lampSet(l, 0.3));
  const B = screen(512, 288);
  scene.add(at(box(5.1, 3.0, 0.25, 0x222230), 0, 4.4, -9.2));
  scene.add(at(new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.7), B.m), 0, 4.4, -9.05));
  for (const x of [-1.6, 1.6]) scene.add(at(cyl(0.09, 0.09, 3.0, 0x2a2a3a, 10), x, 1.5, -9.3));
  const S2 = screen(256, 192);
  for (const s of [-1, 1]) scene.add(at(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.82), S2.m), s * 3.93, 1.9, -1.5 - (s + 1) * 3, 0, -s * Math.PI / 2, 0));
  const gl = new THREE.PointLight(0x9a5cff, 14, 16, 1.3); gl.position.set(0, 4, -7.2); scene.add(gl);
  const gl2 = new THREE.PointLight(0x7dff6a, 8, 12, 1.4); gl2.position.set(0, 2, -4); scene.add(gl2);
  const P = [
    person(makeKid, { shirt: 0x4f7bff, pants: 0x2a2a3a, hairColor: 0x3a2412, seed: 21 }), person(makeMom), person(makeMailman),
  ];
  const pos = [[-0.6, -1.0], [0.9, -2.0], [-1.4, -3.4]];
  P.forEach((R, i) => { at(R.root, pos[i][0], 0, pos[i][1], 0, Math.PI, 0); scene.add(R.root); });
  const cam = camera(48);
  return { scene, camera: cam, update(t) {
    B.draw('spiral', t, { gain: 1.0, label: 'VIRAL  •  9.9M views', bar: 0.3 + t * 0.05 });
    S2.draw('spiral', t + 1, { gain: 1.0 });
    gl.intensity = 9 + 3 * Math.sin(t * 6); gl2.intensity = 4 + 2 * Math.sin(t * 6 + 2);
    P.forEach((R, i) => { idle(R, t + i, { amp: 0.15, blink: false }); R.rig.rotation.z = Math.sin(t * 1.4 + i) * 0.05; emote(R.F, { neutral: 1 }, { lid: 0.3 }); apply(R.F, t, { headX: -0.3, blink: false }); });
    const k = easeIO(t / 3.4);
    look(cam, [lerp(0.4, 0.0, k), lerp(1.3, 2.3, k), lerp(4.6, 3.2, k)], [0, lerp(1.6, 4.0, k), lerp(-2, -9, k)]);
  }, bloom: { strength: 0.41, threshold: 1.8 } };
}

// z03: barber watches to the end... turns around: THIS.
function z03() {
  const { scene, pole } = barberShop();
  const S = screen(); const ph = phoneMesh(S); at(ph, 1.25, 1.62, -2.6, -0.25, -0.35, 0); scene.add(ph);
  const gl = new THREE.PointLight(0x7dff6a, 4, 3.5, 1.5); gl.position.set(1.1, 1.8, -2.2); scene.add(gl);
  const B = zombie(makeBarber); at(B.root, 0.25, 0, -1.55, 0, Math.PI, 0); scene.add(B.root);
  const cam = camera(42);
  return { scene, camera: cam, update(t) {
    const bar = clamp(t / 1.65); S.draw('spiral', t, { bar, time: bar < 1 ? `0:${String(Math.floor(bar * 30)).padStart(2, '0')} / 0:30` : 'THE END' });
    pole.offset.y = -t * 0.6;
    const turn = backOut(sr(t, 1.75, 2.05));
    idle(B, t, { amp: 0.2, blink: false });
    B.root.rotation.y = lerp(Math.PI - 0.25, 0.12, turn);
    B.head.rotation.y += lerp(0, -0.2, turn);
    B.armL.rotation.set(lerp(-0.5, -1.45, turn), 0, 0.12); B.armR.rotation.set(lerp(-0.7, -1.35, turn), 0, -0.12);
    const flash = pulse(t, 1.85, 0.4);
    zface(B, t, null, { open: lerp(0.1, 0.85, turn), glow: lerp(0.4, 1, turn) + flash * 0.6, lid: lerp(0.3, 0.05, flash) });
    gl.intensity = 4 + 3 * Math.sin(t * 7);
    const pk = easeOut((t - 1.95) / 0.45);
    const p0 = [0.1, 2.3, 2.6], p1 = [0.25, 2.15, 1.35];
    look(cam, add(t < 1.95 ? [lerp(0.1, 0.15, t / 2), 2.3, lerp(2.6, 2.3, t / 2)] : [lerp(0.15, p1[0], pk), lerp(2.3, p1[1], pk), lerp(2.3, p1[2], pk)], shk(t, 0.03 * pulse(t, 1.95, 0.6))),
      t < 1.95 ? [0.5, 1.75, -2.0] : [lerp(0.5, 0.25, pk), lerp(1.75, 2.0, pk), lerp(-2.0, -1.55, pk)]);
  }, bloom: { strength: 0.41, threshold: 1.8 } };
}

// z04: "Like... subscribe..." the selfie-stick horde shuffles at us
function z04() {
  const { scene, lamps } = nightStreet({ lampZ: [-4, -12] }); lamps.forEach(l => { lampSet(l, 0.45); l.L.color.set(0xc8ffb8); });
  const S = screen(128, 224);
  const defs = [
    [makeKid, { shirt: 0xff8a3d, pants: 0x2a2a3a, hairColor: 0x5a3a1a, seed: 23 }, -0.55, -0.6],
    [makeMom, {}, 0.85, -1.3], [makeMailman, {}, -1.3, -2.4], [makeTeacher, {}, 0.25, -2.9],
    [makeKid, { shirt: 0x9b7bff, pants: 0x3a2a5a, hair: 'bun', hairColor: 0x2a1a1a, seed: 25 }, 1.4, -3.6],
    [makePerson, { shirt: 0x3fb4a5, pants: 0x2a3a5a, hairColor: 0x2a1a1a, hair: 'spiky', bodyH: 0.88, legH: 0.75, armLen: 0.72, seed: 27 }, -0.6, -4.6],
  ];
  const Zs = defs.map(([fn, o, x, z], i) => { const R = zombie(fn, o); selfie(R, S); at(R.root, x, 0, z, 0, -x * 0.08, 0); scene.add(R.root); return { R, x, z, ph: i * 1.7 }; });
  const gl = new THREE.PointLight(0x7dff6a, 3, 7, 1.4); gl.position.set(0, 3.2, -1.2); scene.add(gl);
  const cam = camera(52);
  return { scene, camera: cam, update(t) {
    S.draw('spiral', t, { gain: 2.0 });
    Zs.forEach(({ R, x, z, ph }, i) => {
      R.root.position.z = z + t * 0.45;
      zwalk(R, t, ph);
      zface(R, t + i, lip('z04', t - i * 0.04, 'Z'), { headX: -0.05 });
    });
    gl.intensity = 3 + 1.2 * Math.sin(t * 5);
    const k = easeIO(t / 2.9);
    look(cam, [lerp(0.1, -0.1, k), lerp(1.15, 1.05, k), lerp(4.4, 4.9, k)], [0, 1.95, -2]);
  }, bloom: { strength: 0.41, threshold: 1.8 } };
}

// z05a: the bus driver
function z05a() {
  const { scene, outside } = busInterior();
  const S = screen(128, 224);
  const D = zombie(makeDriver); at(D.root, 0, 0, 0); scene.add(D.root); selfie(D, S);
  const Pz = zombie(makeKid, { shirt: 0xff5a8a, hair: 'bun', hairColor: 0x3a2a1a, seed: 29 }); sit(Pz, 0.95); at(Pz.root, 1.0, Pz.root.position.y, -2.65); scene.add(Pz.root);
  const S2 = screen(128, 224); const pp = phoneMesh(S2, { both: true, s: 0.7 }); scene.add(pp);
  const gl = new THREE.PointLight(0x7dff6a, 1.5, 4, 1.5); gl.position.set(-0.4, 2.6, 0.9); scene.add(gl);
  const cam = camera(46);
  return { scene, camera: cam, update(t) {
    S.draw('spiral', t, { gain: 2 }); S2.draw('spiral', t + 0.5, { gain: 2 });
    outside.forEach((s, i) => { s.position.z = 3 - ((t * 9 + i * 3) % 15); });
    idle(D, t, { amp: 0.2, blink: false });
    D.armL.rotation.set(-1.05, 0, -0.1); D.armR.rotation.set(-2.35, 0, -0.35); D.selfie.rotation.x = -D.armR.rotation.x;
    const turn = backOut(sr(t, 0.12, 0.42));
    D.head.rotation.y = lerp(0.3, -0.6, turn); D.head.rotation.z = 0.15 * turn;
    zface(D, t, null, { open: lerp(0.2, 0.7, turn), glow: 1 + pulse(t, 0.3, 0.3) * 0.6 });
    idle(Pz, t + 1, { amp: 0.2, blink: false }); Pz.armR.rotation.set(-1.3, 0, -0.3); Pz.armL.rotation.set(-1.2, 0, 0.3);
    pp.position.copy(handPos(Pz, 'R')).add(new THREE.Vector3(-0.15, 0.15, 0.1)); pp.rotation.set(-0.3, 0, 0);
    zface(Pz, t, null, { headX: 0.25 });
    look(cam, add([lerp(-1.35, -1.2, t), lerp(2.5, 2.45, t), lerp(4.3, 3.9, t)], shk(t, 0.01)), [0.1, 1.95, -0.3]);
  }, bloom: { strength: 0.38, threshold: 1.8 } };
}

// z05b: the barber, selfie + snipping scissors
function z05b() {
  const { scene, pole } = barberShop();
  const S = screen(128, 224);
  const B = zombie(makeBarber); at(B.root, 0.2, 0, -1.4, 0, 0.25, 0); scene.add(B.root); selfie(B, S);
  const sc = new THREE.Group(); const bl = [0, 1].map(i => { const b = at(box(0.05, 0.42, 0.03, chrome(1, 0.15), { r: 0.01 }), 0, 0.18, 0); const g = new THREE.Group(); g.add(b); g.add(at(tor(0.06, 0.015, 0xd02020), 0, -0.07, 0)); sc.add(g); return g; });
  scene.add(sc);
  const gl = new THREE.PointLight(0x7dff6a, 3, 3, 1.5); gl.position.set(0.6, 2.8, -0.6); scene.add(gl);
  const cam = camera(42);
  return { scene, camera: cam, update(t) {
    S.draw('spiral', t, { gain: 2 }); pole.offset.y = -t * 0.6;
    idle(B, t, { amp: 0.3, blink: false });
    B.armR.rotation.set(-2.45, 0, -0.35); B.selfie.rotation.x = -B.armR.rotation.x;
    B.armL.rotation.set(-1.9, 0, 0.5);
    const hp = handPos(B, 'L'); sc.position.copy(hp).add(new THREE.Vector3(0.02, 0.12, 0.1)); sc.rotation.set(0, 0, -0.3);
    const sn = Math.abs(Math.sin(t * 14)) * 0.45; bl[0].rotation.z = sn; bl[1].rotation.z = -sn;
    zface(B, t, null, { smile: 0.55, open: 0.55, glow: 1, headX: -0.08 });
    B.head.rotation.z = 0.2;
    look(cam, [lerp(0.95, 0.85, t), lerp(2.45, 2.4, t), lerp(2.9, 2.6, t)], [0.25, 2.25, -1.4]);
  }, bloom: { strength: 0.38, threshold: 1.8 } };
}

// z05c: Dad flips a pancake... onto his phone
function z05c() {
  const { scene, K } = kitchenScene({ night: true });
  nightLights(scene, [0, 1.8, -2.4]);
  const warm = new THREE.PointLight(0xffb070, 3, 6, 1.5); warm.position.set(-0.3, 3.0, -1.0); scene.add(warm);
  const S = screen(); const ph = phoneMesh(S, { s: 0.9 }); at(ph, 0.8, K.topY + 0.04, -3.2, -Math.PI / 2, 0, 0.3); scene.add(ph);
  const gl = new THREE.PointLight(0x7dff6a, 3, 3, 1.5); gl.position.set(0.8, 2.1, -3.0); scene.add(gl);
  const Dd = zombie(makeDad); at(Dd.root, -0.4, 0, -2.0, 0, 0.45, 0); scene.add(Dd.root);
  const pan = new THREE.Group(); pan.add(at(cyl(0.3, 0.26, 0.07, 0x2a2a2e, 20), 0, 0, 0)); pan.add(at(box(0.5, 0.05, 0.08, 0x1a1a1a, { r: 0.02 }), -0.42, 0.01, 0)); scene.add(pan);
  const pc = cyl(0.23, 0.23, 0.05, mat(0xe8a850, { roughness: 0.7 }), 20); scene.add(pc);
  const p1 = new THREE.Vector3(0.8, K.topY + 0.1, -3.2);
  const cam = camera(44);
  return { scene, camera: cam, update(t) {
    S.draw('spiral', t, { gain: 1.9 });
    idle(Dd, t, { amp: 0.2, blink: false });
    const flip = pulse(t, 0.12, 0.25);
    Dd.armR.rotation.set(-1.15 - flip * 0.5, 0.3, -0.1); Dd.armL.rotation.set(-0.3, 0, 0.1);
    Dd.head.rotation.y = lerp(0, 0.35, sr(t, 0.4, 0.8)); Dd.head.rotation.x = 0;
    zface(Dd, t, null, { open: 0.4, headX: 0.15 });
    const hp = handPos(Dd, 'R'); pan.position.copy(hp).add(new THREE.Vector3(0.32, 0.02, 0.12)); pan.rotation.set(-flip * 0.4, 0.45, 0);
    const p0 = pan.position.clone().add(new THREE.Vector3(0, 0.06, 0));
    const u = clamp((t - 0.18) / 0.55);
    if (t < 0.18) { pc.position.copy(p0); pc.rotation.set(0, 0, 0); pc.scale.set(1, 1, 1); }
    else if (u < 1) { pc.position.lerpVectors(p0, p1, u); pc.position.y += 4 * 1.0 * u * (1 - u); pc.rotation.set(u * TAU, 0, u * 0.6); pc.scale.set(1, 1, 1); }
    else { const b = pulse(t, 0.73, 0.2); pc.position.copy(p1); pc.rotation.set(0, 0, 0); pc.scale.set(1 + b * 0.25, 1 - b * 0.5, 1 + b * 0.25); }
    gl.intensity = u >= 1 ? 0.6 : 3;
    look(cam, add([lerp(1.45, 1.35, t), lerp(2.85, 2.8, t), lerp(2.7, 2.4, t)], shk(t, 0.02 * pulse(t, 0.73, 0.3))), [0.2, 1.95, -2.5]);
  }, bloom: { strength: 0.34, threshold: 1.8 } };
}

// z06: "But not me. My phone died at one percent." cracked 1% -> black
function z06() {
  const { scene, lamps } = nightStreet({ lampZ: [-6, -14] }); lamps.forEach(l => lampSet(l, 0));
  const T = person(makeTobi); at(T.root, 0, 0, 0.6); scene.add(T.root);
  const S = screen(); const ph = phoneMesh(S); scene.add(ph);
  const ff = faceFill(scene, 0xa8c0ff, 2.6); ff.position.set(0.5, 2.4, 2.4);
  const red = new THREE.PointLight(0xff4040, 2, 2.5, 1.5); scene.add(red);
  const cam = camera(40);
  return { scene, camera: cam, update(t) {
    const dead = sr(t, 2.3, 2.45);
    S.draw('battery', t, { crack: true, dim: dead, gain: 1.6 + (t > 2.1 && t < 2.3 ? Math.sin(t * 90) * 0.6 : 0) });
    idle(T, t, { amp: 0.35, blink: false });
    T.armR.rotation.set(-1.25, 0, -0.45); T.armL.rotation.set(-0.15, 0, -0.1);
    const hp = handPos(T, 'R'); ph.position.copy(hp).add(new THREE.Vector3(-0.1, 0.25, 0.22)); ph.rotation.set(-0.1, 0, -0.05);
    red.position.copy(ph.position).add(new THREE.Vector3(0, 0.3, 0.5)); red.intensity = 1.2 * (1 - dead);
    emote(T.F, t < 0.9 ? { calm: 0.6, happy: 0.4 } : t < 2.45 ? { calm: 0.4, happy: 0.6 } : { happy: 0.7, cool: 0.3 }, { shades: 0, smirk: 0.5, lookX: t > 1.1 && t < 2.2 ? -0.2 : 0, lookY: t > 1.1 && t < 2.2 ? -0.35 : 0 });
    talk(T.F, lip('z06', t, 'N'), 1); apply(T.F, t);
    const k = easeIO(t / 2.9);
    look(cam, [lerp(0.25, 0.1, k), lerp(1.9, 1.85, k), lerp(4.4, 3.8, k)], [0.05, 1.5, 0.6]);
  }, bloom: { strength: 0.30, threshold: 1.8 } };
}

// z07: hiding in the dark supermarket; Zoey munches chips
function z07() {
  const { scene, tubes } = market(); const { T, Z } = kidsOnFloor(scene);
  const C = chips(); scene.add(C);
  const cam = camera(44);
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    idle(T, t, { amp: 0.2, blink: false }); idle(Z, t + 2, { amp: 0.3, blink: false });
    T.armL.rotation.set(-2.5, 0, 0.15); T.armR.rotation.set(-2.5, 0, -0.15); // hands on cheeks
    T.head.rotation.y = 0.35 + Math.sin(t * 3) * 0.25;
    emote(T.F, { fear: 0.75, suspicious: 0.25 }, { lookX: -0.4 }); apply(T.F, t);
    const bite = Math.abs(Math.sin(t * 3.2));
    Z.armL.rotation.set(-0.9, 0, 0.45); Z.armR.rotation.set(lerp(-1.0, -2.5, bite), 0, -0.45);
    C.position.copy(handPos(Z, 'L')).add(new THREE.Vector3(0.12, 0.15, 0.12)); C.rotation.set(-0.3, -0.3, -0.2);
    emote(Z.F, { happy: 0.5, calm: 0.5 }, { open: 0.08 + 0.32 * Math.abs(Math.sin(t * 10)), lid: 0.35, tongueOn: 0 }); apply(Z.F, t);
    const k = easeIO(t / 2.4);
    look(cam, [lerp(0.15, 0.0, k), lerp(2.0, 1.9, k), lerp(4.9, 4.4, k)], [0, 1.0, -1.2]);
  }, bloom: { strength: 0.34, threshold: 1.8 } };
}

// z08: Zoey: "Tobi... my phone is fully charged." — it lights up by itself
function z08() {
  const { scene, tubes } = market(); const { T, Z } = kidsOnFloor(scene);
  const C = chips(); at(C, 0.95, 0.15, 0.75, -1.2, 0, 0.3); scene.add(C);
  const S = screen(); const ph = phoneMesh(S, { s: 0.85 }); scene.add(ph);
  const pl = new THREE.PointLight(0xb8ffd0, 0, 3, 1.5); scene.add(pl);
  const cam = camera(42);
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    const on = sr(t, 0.05, 0.2);
    if (on < 0.05) S.draw('black', t); else S.draw('charged', t, { gain: 1.9 * on, fill: sr(t, 1.2, 1.55) * 0.9 + 0.1 });
    idle(Z, t, { amp: 0.3, blink: false }); idle(T, t + 1, { amp: 0.3, blink: false });
    Z.armR.rotation.set(-1.15, 0, -0.35); Z.armL.rotation.set(-1.0, 0, 0.35);
    ph.position.copy(handPos(Z, 'R')).add(new THREE.Vector3(-0.2, 0.2, 0.15)); ph.rotation.set(-0.25, -0.35, 0);
    pl.position.copy(ph.position).add(new THREE.Vector3(0, 0.25, 0.35)); pl.intensity = 3.5 * on;
    emote(Z.F, t < 0.5 ? { surprised: 1 } : { surprised: 0.45, fear: 0.55 }, { lookX: t < 1.0 ? -0.6 : -0.1, lookY: t < 1.0 ? 0 : -0.3, sweat: 0 });
    talk(Z.F, lip('z08', t, 'Y'), 1); apply(Z.F, t);
    T.head.rotation.y = 0.55; T.armL.rotation.set(-0.6, 0, 0.2);
    emote(T.F, { surprised: 0.6, fear: 0.4 }, { lookX: 0.6, lookY: -0.2 }); apply(T.F, t);
    const k = easeIO(t / 2.5);
    look(cam, [lerp(0.45, 0.4, k), lerp(1.75, 1.7, k), lerp(3.7, 3.3, k)], [0.2, 1.15, 0.1]);
  }, bloom: { strength: 0.38, threshold: 1.8 } };
}

// z09: insert — the video starts by itself, progress bar crawls to the end
function z09() {
  const { scene, tubes } = market();
  const S = screen(); const ph = phoneMesh(S); at(ph, 0, 1.3, 0.8); scene.add(ph);
  const hm = mat(0xd8a070); const hands = [-1, 1].map(s => { const h = box(0.16, 0.24, 0.14, hm, { r: 0.06 }); scene.add(h); return h; });
  const pl = new THREE.PointLight(0x9a5cff, 3, 3, 1.4); pl.position.set(0, 1.4, 1.4); scene.add(pl);
  const cam = camera(36);
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    const bar = lerp(0.6, 0.95, clamp(t / 2.6));
    S.draw('spiral', t, { gain: 1.0, bar, time: `0:${String(Math.floor(bar * 30)).padStart(2, '0')} / 0:30`, label: 'DON\'T WATCH TO THE END' });
    ph.rotation.set(0.05 + Math.sin(t * 1.3) * 0.02, Math.sin(t) * 0.03, 0.02);
    hands.forEach((h, i) => { const s = i ? 1 : -1; h.position.set(ph.position.x + s * 0.19, ph.position.y - 0.12, ph.position.z - 0.02); h.rotation.z = -s * 0.2; });
    pl.intensity = 3 + Math.sin(t * 6) * 1.2;
    const k = easeIO(t / 2.7);
    look(cam, add([0.02, 1.33, lerp(1.95, 1.62, k)], shk(t, 0.004)), [0, 1.3, 0.8]);
  }, bloom: { strength: 0.38, threshold: 1.8 } };
}

// z10: "Five... four..." Zoey's eyes start to glow
function z10() {
  const { scene, tubes } = market(); const { T, Z } = kidsOnFloor(scene);
  T.root.visible = false;
  const pl = new THREE.PointLight(0x7dff6a, 4, 3, 1.4); scene.add(pl);
  const cam = camera(36);
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    idle(Z, t, { amp: 0.1, blink: false }); Z.armR.rotation.set(-1.15, 0, -0.35); Z.armL.rotation.set(-1.0, 0, 0.35);
    const hp = new THREE.Vector3(); Z.head.getWorldPosition(hp);
    pl.position.set(hp.x - 0.15, hp.y - 0.15, hp.z + 0.75); pl.intensity = 1.6 + 0.9 * Math.sin(t * 7); pl.color.setHex(Math.sin(t * 7) > 0 ? 0x7dff6a : 0x9a5cff);
    const g = sr(t, 0.15, 1.5);
    emote(Z.F, { calm: 0.5, neutral: 0.5 }, { lid: lerp(0.1, 0.25, g), pupS: 0.6, lookY: -0.35, lookX: -0.15, smile: 0.05, open: 0.06, blush: 0.1 });
    apply(Z.F, t, { blink: false, headX: 0.12 }); glowEyes(Z, g * 1.05);
    const k = easeIO(t / 1.8);
    look(cam, add([lerp(0.6, 0.55, k), lerp(1.6, 1.58, k), lerp(4.3, 3.7, k)], shk(t, 0.004 + 0.01 * g)), [0.48, 1.3, 0.15]);
  }, bloom: { strength: 0.45, threshold: 1.8 } };
}

// z11: "ZOEY, DON'T WATCH!" Tobi lunges — freeze frame happens in the edit
function z11() {
  const { scene, tubes } = market();
  const T = person(makeTobi); scene.add(T.root);
  const Z = person(makeZoey); sit(Z, 0); at(Z.root, 0.9, Z.root.position.y, -0.6, 0, -0.5, 0); scene.add(Z.root);
  const S = screen(128, 224); const ph = phoneMesh(S, { s: 0.85 }); scene.add(ph);
  const pl = new THREE.PointLight(0x7dff6a, 3, 2.5, 1.4); scene.add(pl);
  const ff = faceFill(scene, 0xa8c0ff, 3); ff.position.set(0.3, 2.3, 2.6);
  const cam = camera(44);
  return { scene, camera: cam, update(t) {
    flicker(tubes, t); S.draw('spiral', t, { gain: 2 });
    idle(Z, t, { amp: 0.1, blink: false }); Z.armR.rotation.set(-1.15, 0, -0.35); Z.armL.rotation.set(-1.0, 0, 0.35);
    ph.position.copy(handPos(Z, 'R')).add(new THREE.Vector3(-0.2, 0.2, 0.15)); ph.rotation.set(-0.25, -0.35, 0);
    pl.position.copy(ph.position).add(new THREE.Vector3(0, 0.3, 0.3));
    emote(Z.F, { calm: 0.5, neutral: 0.5 }, { lid: 0.25, pupS: 0.6, lookY: -0.4, smile: 0.05, open: 0.06 }); apply(Z.F, t, { blink: false, headX: 0.12 }); glowEyes(Z, 1);
    const L = easeOut(t / 0.45);
    at(T.root, lerp(-0.7, -0.25, L), 0, lerp(-0.4, 0.75, L), 0, lerp(0.6, 0.15, L), 0);
    T.rig.rotation.x = 0.25 * L; T.rig.position.y = Math.sin(clamp(t / 0.45) * Math.PI) * 0.2;
    T.legL.rotation.x = -0.6 * L; T.legR.rotation.x = 0.4 * L;
    T.armR.rotation.set(lerp(-0.3, -1.75, L), 0, 0.15); T.armL.rotation.set(lerp(-0.3, -1.2, L), 0, -0.3);
    T.head.rotation.y = 0.1; T.head.rotation.z = -0.05;
    emote(T.F, { scared: 0.6, angry: 0.4 }, { lookX: 0.25 });
    talk(T.F, lip('z11', t, 'N'), 1); apply(T.F, t, { blink: false });
    look(cam, add([lerp(0.5, 0.3, L), lerp(2.0, 2.0, L), lerp(5.8, 5.1, L)], shk(t, 0.02 + 0.03 * pulse(t, 0.3, 0.6))), [0.15, 1.6, 0.0]);
  }, bloom: { strength: 0.38, threshold: 1.8 } };
}

// cast sheet (still) — every Ep1 face with upgradeFace + an emotion
function z00() {
  const { scene } = market();
  const cast = [[person(makeTobi), 'scared'], [person(makeZoey), 'surprised'], [zombie(makeDad), 'Z'], [zombie(makeBarber), 'Z'], [zombie(makeDriver), 'Z'], [zombie(makeMom), 'Z']];
  cast.forEach(([R], i) => { at(R.root, (i % 3 - 1) * 1.6, i < 3 ? 1.9 : 0, -1.2); scene.add(R.root); });
  const cam = camera(40);
  return { scene, camera: cam, update(t) {
    cast.forEach(([R, e]) => { if (e === 'Z') zface(R, t, null, { open: 0.5 }); else { emote(R.F, { [e]: 1 }); apply(R.F, 0.5, { blink: false }); } });
    look(cam, [0, 2.6, 8.5], [0, 2.4, -1.2]);
  }, bloom: { strength: 0.38, threshold: 1.8 } };
}

export const Z1 = { z00, z01, z02, z03, z04, z05a, z05b, z05c, z06, z07, z08, z09, z10, z11 };
