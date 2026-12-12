// Shared toolkit: renderer, materials, clay primitives, lights, characters, props, sets.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
export { THREE };

export const W = 540, H = 960;
export let renderer = null, envTex = null;
let composer = null;

// ---------- renderer ----------
export function initRenderer(canvas, pr = 2) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(pr);
  renderer.setSize(W, H, false);
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
}
export function initComposer(scene, camera, bloom = {}) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(1);
  composer.setSize(size.x, size.y);
  composer.addPass(new RenderPass(scene, camera));
  const b = { strength: 0.25, radius: 0.45, threshold: 2.2, ...bloom };
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(size.x, size.y), b.strength, b.radius, b.threshold));
  composer.addPass(new OutputPass());
}
export function renderFrame() { composer.render(); }

// ---------- math ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeIO = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const sr = (t, a, b) => ease((t - a) / (b - a));
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// smooth deterministic noise
export const noise = (t, s = 0) => Math.sin(t * 1.7 + s) * 0.5 + Math.sin(t * 3.13 + s * 2.1) * 0.3 + Math.sin(t * 7.7 + s * 0.7) * 0.2;

// ---------- materials & primitives ----------
export function mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o }); }
export function glow(color, intensity = 2) { return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.5 }); }
export function chrome(intensity = 1, rough = 0.2) { return new THREE.MeshStandardMaterial({ color: 0xf2f4f8, metalness: 1, roughness: rough, envMap: envTex, envMapIntensity: intensity }); }
function mk(geo, color) {
  const m = new THREE.Mesh(geo, color && color.isMaterial ? color : mat(color));
  m.castShadow = true; m.receiveShadow = true; return m;
}
export function box(w, h, d, color, o = {}) {
  const r = Math.min(o.r ?? Math.min(w, h, d) * 0.2, Math.min(w, h, d) / 2 - 0.001);
  return mk(new RoundedBoxGeometry(w, h, d, o.seg ?? 3, r), color);
}
export function sph(r, color, seg = 24) { return mk(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), color); }
export function cyl(rt, rb, h, color, seg = 24) { return mk(new THREE.CylinderGeometry(rt, rb, h, seg), color); }
export function tor(r, tube, color, arc = Math.PI * 2) { return mk(new THREE.TorusGeometry(r, tube, 10, 32, arc), color); }
export function at(o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; }
export function grp(...ch) { const g = new THREE.Group(); ch.forEach(c => g.add(c)); return g; }
export function noShadow(o) { o.traverse(m => { if (m.isMesh) { m.castShadow = false; } }); return o; }

export function gradientBg(top, bottom) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function camera(fov = 45) { return new THREE.PerspectiveCamera(fov, W / H, 0.1, 200); }
export function look(cam, p, tgt) { cam.position.set(...p); cam.lookAt(new THREE.Vector3(...tgt)); }
export function lerpV(a, b, t) { return a.map((v, i) => lerp(v, b[i], t)); }

// ---------- lights ----------
export function lights(scene, o = {}) {
  const c = {
    key: 0xfff0d8, keyI: 3.0, keyPos: [5, 9, 7], target: [0, 1, 0],
    sky: 0xd8ecff, ground: 0xf5d9b8, hemiI: 1.2,
    rim: 0xffffff, rimI: 1.6, rimPos: [-6, 6, -7], shadow: 7, ...o,
  };
  const hemi = new THREE.HemisphereLight(c.sky, c.ground, c.hemiI); scene.add(hemi);
  const key = new THREE.DirectionalLight(c.key, c.keyI);
  key.position.set(...c.keyPos); key.target.position.set(...c.target);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const s = c.shadow; Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.5, far: 60 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5; key.shadow.blurSamples = 16;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(c.rim, c.rimI); rim.position.set(...c.rimPos); rim.target.position.set(...c.target);
  scene.add(rim, rim.target);
  return { hemi, key, rim };
}

// ---------- faces ----------
function mouthGeo(w, h) {
  const s = new THREE.Shape(); s.moveTo(w / 2, 0);
  for (let i = 1; i <= 20; i++) { const a = (i / 20) * Math.PI; s.lineTo((w / 2) * Math.cos(a), -h * Math.sin(a)); }
  s.lineTo(w / 2, 0);
  return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
}
export function makeEye(r, white = 0xffffff) {
  const g = new THREE.Group();
  const wm = mat(white, { roughness: 0.3 });
  const w = sph(r, wm); w.scale.z = 0.6; g.add(w);
  const pupil = grp(); const p = sph(r * 0.52, mat(0x111111, { roughness: 0.25 })); p.scale.z = 0.5;
  const hl = sph(r * 0.16, mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 })); hl.position.set(r * 0.18, r * 0.2, r * 0.26);
  pupil.add(p, hl); pupil.position.z = r * 0.42; g.add(pupil);
  noShadow(g);
  return { g, white: w, pupil, wm };
}
const DARK = 0x2a1a1a;

// ---------- characters ----------
export const SKIN = 0xf1c48f;
/**
 * Generic chunky clay person. Faces +z, feet at y=0.
 * R = root.userData.R holds animatable parts.
 */
export function makePerson(o = {}) {
  const P = {
    skin: SKIN, hs: 1.0, bodyW: 0.9, bodyH: 0.7, bodyD: 0.62, legH: 0.48, armLen: 0.56, bootH: 0.24,
    shirt: 0xffd21f, sleeve: null, pants: 0x23306a, shoes: 0xe8333a, legColor: null, flare: 0.16, pantsH: 0.26, pantsFlare: 0,
    hair: 'spiky', hairColor: 0xff7a1a, glasses: null, glassesColor: 0x151515, freckles: false, pocket: false,
    mustache: false, cap: false, apron: false, bag: false, browColor: null, mouthW: 0.42, seed: 1, ...o,
  };
  const r = rng(P.seed * 97 + 13);
  const root = new THREE.Group(); const rig = new THREE.Group(); root.add(rig);
  const R = { root, rig, P }; root.userData.R = R;
  const hipY = P.legH; R.hipY = hipY;
  // legs
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * P.bodyW * 0.24, hipY, 0);
    g.add(at(box(0.27, P.legH, 0.29, P.legColor ?? P.skin), 0, -P.legH / 2 + 0.05, 0));
    g.add(at(box(0.35, P.bootH, 0.44, P.shoes, { r: 0.08 }), 0, -P.legH + P.bootH / 2, 0.05));
    rig.add(g); R[s < 0 ? 'legL' : 'legR'] = g;
  }
  // torso
  const torso = new THREE.Group(); torso.position.y = hipY; rig.add(torso); R.torso = torso;
  const pants = box(P.bodyW * 0.94, P.pantsH, P.bodyD * 0.92, P.pants);
  if (P.pantsFlare) flareGeo(pants.geometry, P.pantsH, P.pantsFlare);
  pants.position.y = 0.1 - (P.pantsH - 0.26) / 2; torso.add(pants);
  const coat = box(P.bodyW, P.bodyH, P.bodyD, P.shirt, { r: 0.14 });
  flareGeo(coat.geometry, P.bodyH, P.flare);
  coat.position.y = 0.14 + P.bodyH / 2; torso.add(coat); R.coat = coat;
  const front = P.bodyD / 2;
  if (P.pocket) {
    const s = new THREE.Shape(); const pts = [[0.02, 0.2], [-0.1, -0.01], [-0.005, -0.01], [-0.07, -0.2], [0.11, 0.05], [0.015, 0.05], [0.09, 0.2]];
    s.moveTo(...pts[0]); pts.slice(1).forEach(p => s.lineTo(...p)); s.closePath();
    const bolt = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2 }), mat(0xe62a2a, { roughness: 0.5 }));
    bolt.castShadow = true; at(bolt, P.bodyW * 0.2, 0.14 + P.bodyH * 0.66, front + 0.0, -0.05); torso.add(bolt);
    for (let i = 0; i < 3; i++) torso.add(at(sph(0.035, 0xd9a400, 12), -0.05, 0.14 + P.bodyH * (0.78 - i * 0.24), front + 0.03 + i * P.flare * 0.08));
    torso.add(at(box(P.bodyW * 0.7, 0.16, 0.3, P.shirt, { r: 0.07 }), 0, 0.14 + P.bodyH + 0.02, -0.12)); // hood/collar
  }
  if (P.apron) {
    const ap = box(P.bodyW * 0.72, P.bodyH * 0.9 + 0.22, 0.06, P.apron, { r: 0.03 });
    at(ap, 0, 0.0 + (P.bodyH * 0.9 + 0.22) / 2, front * (1 + P.flare * 0.5) + 0.02, -P.flare * 0.25); torso.add(ap);
    torso.add(at(box(0.3, 0.18, 0.04, 0xffffff), 0, 0.28, front * (1 + P.flare * 0.6) + 0.06, -P.flare * 0.25));
  }
  if (P.bag) {
    const strap = box(0.09, P.bodyH * 1.55, 0.05, 0x6b3d1c, { r: 0.02 }); at(strap, 0, 0.14 + P.bodyH * 0.5, front + 0.04, 0, 0, 0.75); torso.add(strap);
    const bag = box(0.52, 0.46, 0.24, 0x8a5226, { r: 0.08 }); at(bag, P.bodyW / 2 + 0.12, 0.2, 0.08); torso.add(bag); R.bag = bag;
    torso.add(at(box(0.54, 0.18, 0.27, 0x6b3d1c, { r: 0.06 }), P.bodyW / 2 + 0.12, 0.37, 0.08));
  }
  // arms
  const shY = hipY + 0.14 + P.bodyH - 0.1;
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * (P.bodyW / 2 + 0.12), shY, 0);
    g.add(at(box(0.23, P.armLen, 0.25, P.sleeve ?? P.shirt, { r: 0.09 }), 0, -P.armLen / 2 + 0.06, 0));
    const hand = at(box(0.24, 0.24, 0.24, P.skin, { r: 0.09 }), 0, -P.armLen - 0.06, 0); g.add(hand);
    const thumb = at(box(0.09, 0.09, 0.22, P.skin, { r: 0.04 }), -s * 0.04, -P.armLen - 0.02, 0.16); thumb.visible = false; g.add(thumb);
    g.rotation.z = s * 0.08;
    rig.add(g); R[s < 0 ? 'armL' : 'armR'] = g; R[s < 0 ? 'thumbL' : 'thumbR'] = thumb;
  }
  // head
  const hs = P.hs, head = new THREE.Group(); head.position.y = hipY + 0.14 + P.bodyH + 0.02; rig.add(head); R.head = head;
  const skinM = mat(P.skin); R.skinMat = skinM;
  const hm = box(hs, hs * 0.92, hs * 0.9, skinM, { r: 0.16 }); hm.position.y = hs * 0.46; head.add(hm);
  const fz = hs * 0.45; R.fz = fz;
  head.add(at(box(0.13, 0.12, 0.1, 0xe0a877, { r: 0.04 }), 0, hs * 0.42, fz + 0.03)); // nose
  for (const s of [-1, 1]) head.add(at(box(0.08, 0.17, 0.14, P.skin, { r: 0.035 }), s * (hs * 0.5 + 0.02), hs * 0.47, 0)); // ears
  R.eyes = []; R.closed = []; R.happy = []; R.brows = []; R.cheeks = [];
  for (const s of [-1, 1]) {
    const e = makeEye(hs * 0.12); at(e.g, s * hs * 0.2, hs * 0.56, fz + 0.01); head.add(e.g); R.eyes.push(e);
    const c = at(box(hs * 0.22, 0.04, 0.04, DARK, { r: 0.015 }), s * hs * 0.2, hs * 0.55, fz + 0.03); c.visible = false; head.add(c); R.closed.push(c);
    const h = at(tor(hs * 0.085, 0.022, DARK, Math.PI), s * hs * 0.2, hs * 0.53, fz + 0.03); h.visible = false; head.add(h); R.happy.push(h);
    const b = at(box(hs * 0.22, 0.055, 0.05, P.browColor ?? P.hairColor, { r: 0.02 }), s * hs * 0.2, hs * (P.glasses ? 0.8 : 0.74), fz + 0.03); head.add(b); R.brows.push(b);
    const ck = at(sph(0.15, skinM), s * hs * 0.3, hs * 0.3, fz - 0.05); ck.scale.setScalar(0.01); head.add(ck); R.cheeks.push(ck);
    head.add(at(noShadow(sph(0.075, mat(0xff8f8f, { roughness: 0.8 }), 16)), s * hs * 0.33, hs * 0.33, fz - 0.03)).children.at(-1).scale.z = 0.4; // blush
  }
  if (P.freckles) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const f = sph(0.018, 0xb06a3a, 8); f.scale.z = 0.4; head.add(at(f, s * hs * (0.22 + i * 0.05), hs * (0.36 + (i % 2) * 0.035), fz + 0.005));
  }
  // mouth
  const mg = new THREE.Group(); mg.position.set(0, hs * (P.mustache ? 0.22 : 0.27), fz - 0.008);
  const mw = hs * P.mouthW, mh = 0.13;
  const mouth = new THREE.Mesh(mouthGeo(mw, mh), mat(0x5a1424, { roughness: 0.5 })); mg.add(mouth);
  mg.add(at(box(mw * 0.78, 0.045, 0.03, 0xffffff, { r: 0.012 }), 0, -0.025, 0.025));
  const tongue = sph(mw * 0.2, 0xff6f7f, 16); tongue.scale.set(1, 0.5, 0.3); at(tongue, 0, -mh * 0.75, 0.03); mg.add(tongue);
  noShadow(mg); head.add(mg); R.mouth = mg;
  const mo = sph(0.1, mat(0x4a0f1c, { roughness: 0.5 })); mo.scale.set(1, 1.25, 0.3); at(mo, 0, hs * 0.25, fz + 0.01); mo.visible = false; head.add(mo); R.mouthO = mo;
  // hair
  const hc = P.hairColor;
  if (P.hair === 'spiky') {
    head.add(at(box(hs * 1.06, hs * 0.22, hs * 0.98, hc, { r: 0.08 }), 0, hs * 0.95, -0.01));
    head.add(at(box(hs * 1.06, hs * 0.55, 0.16, hc, { r: 0.07 }), 0, hs * 0.7, -hs * 0.42));
    for (let i = 0; i < 11; i++) {
      const sz = 0.2 + r() * 0.12;
      const x = (i % 4 - 1.5) * hs * 0.27 + (r() - 0.5) * 0.08, z = (Math.floor(i / 4) - 1) * hs * 0.3 + (r() - 0.5) * 0.06;
      head.add(at(box(sz, sz * 1.25, sz, hc, { r: 0.05 }), x, hs * 1.08 + r() * 0.06, z, (r() - 0.5) * 0.9 - 0.2, r() * 1.5, (r() - 0.5) * 1.0 + x * 0.6));
    }
    for (let i = 0; i < 4; i++) head.add(at(box(0.2, 0.18, 0.16, hc, { r: 0.05 }), (i - 1.5) * hs * 0.26, hs * 0.9, fz - 0.03, 0.4, 0, (r() - 0.5) * 0.8));
  } else if (P.hair === 'bun') {
    head.add(at(box(hs * 1.07, hs * 0.26, hs * 0.98, hc, { r: 0.1 }), 0, hs * 0.94, -0.02));
    head.add(at(box(hs * 1.07, hs * 0.7, 0.18, hc, { r: 0.08 }), 0, hs * 0.6, -hs * 0.41));
    for (const s of [-1, 1]) head.add(at(box(0.14, hs * 0.5, hs * 0.7, hc, { r: 0.06 }), s * hs * 0.5, hs * 0.68, -hs * 0.1));
    const bun = sph(hs * 0.27, hc); bun.position.set(0, hs * 1.17, -hs * 0.18); head.add(bun); R.bun = bun;
  }
  // glasses
  if (P.glasses) {
    const gm = mat(P.glassesColor, { roughness: 0.35 });
    const gg = new THREE.Group(); gg.position.z = fz + 0.07; head.add(gg); R.glasses = gg;
    for (const s of [-1, 1]) {
      const ring = at(tor(hs * 0.165, 0.032, gm), s * hs * 0.2, hs * 0.56, 0);
      if (P.glasses === 'cateye') { ring.scale.set(1.25, 0.85, 1); gg.add(at(box(0.16, 0.06, 0.04, gm, { r: 0.02 }), s * hs * 0.4, hs * 0.66, 0, 0, 0, s * 0.55)); }
      gg.add(ring);
      gg.add(at(box(hs * 0.13, 0.03, 0.03, gm, { r: 0.012 }), s * hs * 0.43, hs * 0.58, -0.02));
      gg.add(at(box(0.03, 0.03, hs * 0.5, gm, { r: 0.012 }), s * hs * 0.51, hs * 0.58, -hs * 0.27));
    }
    gg.add(at(box(hs * 0.09, 0.03, 0.03, gm, { r: 0.012 }), 0, hs * 0.6, 0));
  }
  if (P.mustache) {
    const mm = mat(0x6b3a1a, { roughness: 0.8 }); const mu = new THREE.Group(); mu.position.set(0, hs * 0.34, fz + 0.06); head.add(mu); R.mustache = mu;
    for (const s of [-1, 1]) mu.add(at(box(0.32, 0.13, 0.12, mm, { r: 0.05 }), s * 0.15, 0, 0, 0, 0, -s * 0.28));
  }
  if (P.cap) {
    const cm = mat(P.cap);
    head.add(at(box(hs * 1.1, 0.3, hs * 1.0, cm, { r: 0.1 }), 0, hs * 1.02, -0.01));
    head.add(at(box(hs * 0.9, 0.06, 0.42, cm, { r: 0.025 }), 0, hs * 0.9, fz + 0.15, 0.08));
    head.add(at(cyl(0.09, 0.09, 0.03, 0xffd23f), 0, hs * 1.03, fz + 0.06, Math.PI / 2));
    head.add(at(box(hs * 1.06, hs * 0.3, 0.14, P.hairColor, { r: 0.05 }), 0, hs * 0.75, -hs * 0.41));
  }
  return R;
}
function flareGeo(geo, h, f) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.5 - p.getY(i) / h; const s = 1 + f * (k - 0.35); p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); }
  p.needsUpdate = true;
}

export function makeTobi(o = {}) {
  return makePerson({ shirt: 0xffd21f, pants: 0x1f2c66, shoes: 0xe8333a, hair: 'spiky', hairColor: 0xff7a1a, browColor: 0xe0601a, glasses: 'round', freckles: true, pocket: true, flare: 0.2, mouthW: 0.46, seed: 3, ...o });
}
export function makeMom(o = {}) {
  return makePerson({ shirt: 0xff6fae, pants: 0xd94f92, pantsH: 0.4, pantsFlare: 0.25, legColor: SKIN, shoes: 0x7a3cc8, hair: 'bun', hairColor: 0x8a3fd6, apron: 0x3fbf5a, flare: 0.08, hs: 0.95, bodyH: 0.78, legH: 0.62, armLen: 0.62, seed: 5, mouthW: 0.38, ...o });
}
export function makeTeacher(o = {}) {
  return makePerson({ shirt: 0x2bb3a8, pants: 0x34406b, pantsH: 0.5, pantsFlare: 0.2, legColor: 0xe7b98a, skin: 0xe7b98a, shoes: 0x3a2a4a, hair: 'bun', hairColor: 0xa7a9b4, glasses: 'cateye', glassesColor: 0xe02434, flare: 0.05, hs: 0.95, bodyH: 0.95, bodyW: 0.86, legH: 0.85, armLen: 0.8, seed: 7, mouthW: 0.34, ...o });
}
export function makeMailman(o = {}) {
  return makePerson({ shirt: 0x2f6fe0, sleeve: 0x2f6fe0, pants: 0x1e3f99, pantsH: 0.3, legColor: 0x1e3f99, skin: 0xe9b083, shoes: 0x2a2a2a, hair: 'none', hairColor: 0x6b3a1a, cap: 0x2a5bd0, mustache: true, bag: true, flare: 0.06, hs: 0.98, bodyH: 0.85, bodyW: 1.0, legH: 0.7, armLen: 0.7, seed: 9, ...o });
}
export function makeKid(o = {}) { return makePerson({ flare: 0.05, mouthW: 0.36, ...o }); }

// expression / animation helpers
export function blinkAmt(t, seed = 0) {
  const period = 2.6 + (seed % 3) * 0.45; const ph = ((t + seed * 0.77) % period) / period * period;
  return ph < 0.14 ? Math.sin(ph / 0.14 * Math.PI) : 0;
}
export function setEyes(R, mode = 'open', sy = 1, sx = 1) {
  R.eyes.forEach(e => { e.g.visible = mode === 'open'; e.g.scale.set(sx, sy, 1); });
  R.closed.forEach(c => c.visible = mode === 'closed');
  R.happy.forEach(c => c.visible = mode === 'happy');
}
export function setMouth(R, mode = 'grin', open = 1) {
  R.mouth.visible = mode === 'grin'; R.mouthO.visible = mode === 'O';
  if (mode === 'grin') R.mouth.scale.set(1, open, 1);
  if (mode === 'O') R.mouthO.scale.set(open, open * 1.25, 0.3);
}
export function idle(R, t, o = {}) {
  const amp = o.amp ?? 1, seed = R.P.seed;
  R.rig.position.y = Math.abs(Math.sin(t * 2.2 + seed)) * 0.03 * amp;
  R.head.rotation.z = Math.sin(t * 1.3 + seed) * 0.04 * amp;
  R.head.rotation.y = Math.sin(t * 0.9 + seed * 2) * 0.08 * amp;
  R.armL.rotation.z = -0.08 - Math.sin(t * 2.2 + seed) * 0.04 * amp;
  R.armR.rotation.z = 0.08 + Math.sin(t * 2.2 + seed) * 0.04 * amp;
  if (o.blink !== false) { const b = blinkAmt(t, seed); R.eyes.forEach(e => e.g.scale.y = (o.eyeScale ?? 1) * (1 - 0.92 * b)); }
}
export function sit(R, seatY) {
  R.legL.rotation.x = R.legR.rotation.x = -Math.PI / 2 + 0.15;
  R.root.position.y = seatY - R.hipY + 0.1;
}

// ---------- toaster ----------
export function makeToaster(o = {}) {
  const T = { envI: 1, ...o };
  const root = new THREE.Group(); const rig = new THREE.Group(); root.add(rig);
  const R = { root, rig }; root.userData.R = R;
  const cm = chrome(T.envI, T.rough ?? 0.2); R.chromeMat = cm;
  rig.add(at(box(1.42, 0.1, 0.86, 0x2b2b33, { r: 0.04 }), 0, 0.07, 0));
  for (const x of [-0.55, 0.55]) for (const z of [-0.3, 0.3]) rig.add(at(cyl(0.07, 0.08, 0.06, 0x222228, 12), x, 0.03, z));
  rig.add(at(box(1.34, 0.95, 0.78, cm, { r: 0.22, seg: 5 }), 0, 0.6, 0));
  // stripe band
  rig.add(at(box(1.36, 0.08, 0.8, mat(0xff4f6d, { roughness: 0.4 }), { r: 0.03 }), 0, 0.2, 0));
  R.slotGlow = [];
  for (const z of [-0.16, 0.16]) {
    rig.add(at(box(0.98, 0.05, 0.17, 0x1b1b20, { r: 0.02 }), 0, 1.07, z));
    const gl = at(box(0.94, 0.02, 0.13, mat(0x000000, { emissive: 0xff8a2a, emissiveIntensity: 0 }), { r: 0.005 }), 0, 1.09, z); rig.add(gl); R.slotGlow.push(gl.material);
    const bread = new THREE.Group(); bread.position.set(0, 1.12, z);
    bread.add(at(box(0.86, 0.5, 0.11, 0xc4823a, { r: 0.05 }), 0, 0, 0));
    bread.add(at(box(0.78, 0.44, 0.125, 0xf6d8a0, { r: 0.04 }), 0, 0.0, 0));
    for (const s of [-1, 1]) bread.add(at(sph(0.17, 0xc4823a, 16), s * 0.27, 0.2, 0)).children.at(-1).scale.set(1, 0.75, 0.33);
    rig.add(bread); (R.breads ??= []).push(bread);
  }
  rig.add(at(box(0.12, 0.08, 0.28, 0x1e1e24, { r: 0.03 }), 0.72, 0.75, 0)); // lever
  rig.add(at(box(0.04, 0.5, 0.06, 0x111111, { r: 0.015 }), 0.69, 0.7, 0));
  // face
  const fz = 0.39; R.eyes = []; R.brows = [];
  for (const s of [-1, 1]) {
    const e = makeEye(0.17); at(e.g, s * 0.27, 0.68, fz); rig.add(e.g); R.eyes.push(e);
    const b = at(box(0.26, 0.06, 0.05, 0x1a1a1a, { r: 0.02 }), s * 0.27, 0.92, fz + 0.02, 0, 0, s * 0.1); rig.add(b); R.brows.push(b);
  }
  const mg = new THREE.Group(); mg.position.set(0, 0.42, fz - 0.005);
  mg.add(new THREE.Mesh(mouthGeo(0.4, 0.14), mat(0x2a0a12, { roughness: 0.5 })));
  const tg = sph(0.07, 0xff6f7f, 12); tg.scale.set(1, 0.5, 0.3); at(tg, 0, -0.1, 0.03); mg.add(tg);
  rig.add(mg); R.mouth = mg;
  return R;
}

// ---------- props ----------
export function makeTree(s = 1, c = 0x3ccf5a) {
  return grp(at(box(0.32 * s, 1.2 * s, 0.32 * s, 0x9a5b2e), 0, 0.6 * s, 0), at(box(1.5 * s, 1.4 * s, 1.5 * s, c, { r: 0.5 * s, seg: 5 }), 0, 1.7 * s, 0), at(box(0.9 * s, 0.8 * s, 0.9 * s, c, { r: 0.3 * s, seg: 4 }), 0.3 * s, 2.5 * s, 0.1 * s));
}
export function makeHouse(w, h, d, wall, roof, door = 0x8a4b2a) {
  const g = new THREE.Group();
  g.add(at(box(w, h, d, wall, { r: 0.14 }), 0, h / 2, 0));
  const rf = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.6, 4, 1), mat(roof, { flatShading: true }));
  rf.castShadow = rf.receiveShadow = true; rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); rf.position.y = h + h * 0.3 - 0.02; g.add(rf);
  g.add(at(box(w * 0.22, h * 0.5, 0.12, door, { r: 0.05 }), 0, h * 0.25, d / 2));
  for (const s of [-1, 1]) {
    g.add(at(box(w * 0.2, w * 0.2, 0.1, mat(0xbfeaff, { emissive: 0x6fb8e8, emissiveIntensity: 0.25, roughness: 0.25 }), { r: 0.03 }), s * w * 0.3, h * 0.62, d / 2 + 0.01));
    g.add(at(box(w * 0.26, 0.07, 0.16, 0xffffff, { r: 0.03 }), s * w * 0.3, h * 0.62 - w * 0.12, d / 2 + 0.03));
  }
  return g;
}
export function makeBalloon(color, len = 1.6) {
  const g = new THREE.Group();
  const b = sph(0.32, mat(color, { roughness: 0.25 })); b.scale.set(1, 1.18, 1); b.position.y = len; g.add(b);
  g.add(at(cyl(0.05, 0.07, 0.08, color, 10), 0, len - 0.4, 0));
  g.add(noShadow(at(cyl(0.008, 0.008, len - 0.4, 0xffffff, 6), 0, (len - 0.4) / 2, 0)));
  return g;
}
export function makeClock() {
  const g = new THREE.Group();
  g.add(at(cyl(0.62, 0.62, 0.14, 0xff4f6d, 40), 0, 0, 0, Math.PI / 2));
  g.add(at(cyl(0.53, 0.53, 0.16, 0xfffbf0, 40), 0, 0, 0.01, Math.PI / 2));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.add(at(box(0.05, i % 3 ? 0.08 : 0.14, 0.03, 0x333344, { r: 0.01 }), Math.sin(a) * 0.43, Math.cos(a) * 0.43, 0.09, 0, 0, -a)); }
  const hour = grp(at(box(0.07, 0.28, 0.03, 0x222233, { r: 0.015 }), 0, 0.12, 0)); hour.position.z = 0.11;
  const minute = grp(at(box(0.05, 0.42, 0.03, 0x222233, { r: 0.015 }), 0, 0.19, 0)); minute.position.z = 0.13;
  g.add(hour, minute, at(sph(0.05, 0xff4f6d, 12), 0, 0, 0.15));
  return { g, hour, minute };
}
export function cookieGeo(bites = [], R0 = 0.32) {
  const s = new THREE.Shape(); const N = 72;
  for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2; let r = R0;
    for (const b of bites) { // push the rim inward where a bite circle covers it
      const bx = Math.cos(b.a) * R0, by = Math.sin(b.a) * R0;
      for (let k = 0; k < 40; k++) { const px = Math.cos(a) * r, py = Math.sin(a) * r; if (Math.hypot(px - bx, py - by) < b.r) r -= R0 / 40; else break; }
    }
    r = Math.max(r, 0.02);
    i === 0 ? s.moveTo(Math.cos(a) * r, Math.sin(a) * r) : s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 });
  g.translate(0, 0, -0.025); return g;
}

// ---------- sets ----------
export function makeKitchen(scene, o = {}) {
  const K = {}; const g = new THREE.Group(); scene.add(g); K.g = g;
  // checker floor
  const tg = new RoundedBoxGeometry(0.98, 0.1, 0.98, 2, 0.03);
  const ca = [], cb = [];
  for (let x = -8; x <= 8; x++) for (let z = -6; z <= 8; z++) ((x + z) & 1 ? ca : cb).push([x, z]);
  for (const [arr, col] of [[ca, 0xfff0d2], [cb, 0x8fdcc8]]) {
    const im = new THREE.InstancedMesh(tg, mat(col, { roughness: 0.55 }), arr.length); im.receiveShadow = true;
    const m4 = new THREE.Matrix4(); arr.forEach(([x, z], i) => { m4.makeTranslation(x, -0.05, z); im.setMatrixAt(i, m4); }); g.add(im);
  }
  const wall = o.wall ?? 0xffc4a8, wz = -4.25;
  g.add(at(box(10.2, 6.5, 0.3, wall, { r: 0.05 }), -2.9, 3.25, wz));
  g.add(at(box(4.4, 6.5, 0.3, wall, { r: 0.05 }), 5.8, 3.25, wz));
  g.add(at(box(1.4, 3.3, 0.3, wall, { r: 0.05 }), 2.9, 4.85, wz));
  g.add(at(box(16, 0.22, 0.12, 0xffffff, { r: 0.04 }), 0, 0.11, wz + 0.18)); // baseboard
  g.add(at(box(16, 0.08, 0.06, 0xffffff, { r: 0.02 }), 0, 1.9, wz + 0.17)); // rail
  for (let i = 0; i < 14; i++) g.add(at(box(0.1, 1.7, 0.03, 0xffb08f, { r: 0.01 }), -7.6 + i * 0.75, 1.0, wz + 0.16)); // lower wall stripes
  // doorway + hallway
  g.add(at(box(0.16, 3.3, 0.4, 0xffffff, { r: 0.05 }), 2.12, 1.65, wz));
  g.add(at(box(0.16, 3.3, 0.4, 0xffffff, { r: 0.05 }), 3.68, 1.65, wz));
  g.add(at(box(1.72, 0.16, 0.4, 0xffffff, { r: 0.05 }), 2.9, 3.28, wz));
  g.add(at(box(4, 6, 0.3, o.hall ?? 0xffd98a, { r: 0.05 }), 2.9, 3, -7.5));
  g.add(at(box(0.3, 6, 3.4, o.hall ?? 0xffd98a), 1.9, 3, -5.9));
  g.add(at(box(0.3, 6, 3.4, o.hall ?? 0xffd98a), 3.9, 3, -5.9));
  g.add(at(box(2.2, 0.1, 3.4, 0xb4794a), 2.9, -0.04, -5.9));
  // counter
  const cx0 = -5.6, cx1 = 1.6, cw = cx1 - cx0, cxm = (cx0 + cx1) / 2;
  K.topY = 1.55; K.frontZ = -2.88;
  g.add(at(box(cw, 1.4, 1.2, 0x7cc6f6, { r: 0.06 }), cxm, 0.7, -3.5));
  g.add(at(box(cw + 0.2, 0.15, 1.35, 0xfff8ee, { r: 0.05 }), cxm, 1.475, -3.45));
  for (let x = cx0 + 0.55; x < cx1 - 0.3; x += 1.05) {
    g.add(at(box(0.92, 1.05, 0.06, 0x9fd8ff, { r: 0.03 }), x, 0.72, -2.88));
    g.add(at(sph(0.05, 0xffd23f, 12), x + 0.32, 1.0, -2.83));
  }
  // upper cabinets
  for (const [x0, x1] of [[-5.6, -3.0], [-0.1, 1.6]]) {
    g.add(at(box(x1 - x0, 1.2, 0.75, 0x7cc6f6, { r: 0.06 }), (x0 + x1) / 2, 4.1, -3.85));
    for (let x = x0 + 0.62; x < x1; x += 1.25) { g.add(at(box(1.1, 1.0, 0.05, 0x9fd8ff, { r: 0.03 }), x, 4.1, -3.46)); g.add(at(sph(0.05, 0xffd23f, 12), x + 0.4, 3.75, -3.42)); }
  }
  // window
  const wx = -1.55, wy = 3.0;
  g.add(at(box(2.1, 1.7, 0.16, 0xffffff, { r: 0.06 }), wx, wy, -4.08));
  const pane = mat(o.night ? 0x0d1a40 : 0xbfe9ff, { emissive: o.night ? 0x1a2f70 : 0x9fd8ff, emissiveIntensity: o.night ? 0.5 : 0.7, roughness: 0.2 });
  g.add(at(box(1.8, 1.4, 0.06, pane, { r: 0.02 }), wx, wy, -4.0));
  g.add(at(box(0.08, 1.4, 0.1, 0xffffff, { r: 0.02 }), wx, wy, -3.96));
  g.add(at(box(1.8, 0.08, 0.1, 0xffffff, { r: 0.02 }), wx, wy, -3.96));
  if (o.night) { const moon = at(sph(0.22, glow(0xfff4c8, 2.2)), wx + 0.45, wy + 0.35, -3.98); moon.scale.z = 0.2; g.add(moon); }
  // fridge
  g.add(at(box(1.6, 3.8, 1.3, 0xb4f0d6, { r: 0.18 }), -6.6, 1.9, -3.5));
  g.add(at(box(0.08, 0.9, 0.12, 0xffffff, { r: 0.03 }), -6.0, 2.6, -2.8));
  // canisters & pot plant on counter
  for (const [x, c, h] of [[-4.9, 0xff7aa8, 0.6], [-4.4, 0xffd23f, 0.45], [-3.95, 0x9b7bff, 0.52]]) g.add(at(box(0.38, h, 0.38, c, { r: 0.1 }), x, K.topY + h / 2, -3.7));
  g.add(at(box(0.4, 0.38, 0.4, 0xe8754a, { r: 0.08 }), 1.2, K.topY + 0.19, -3.8));
  g.add(at(box(0.55, 0.5, 0.55, 0x3ccf5a, { r: 0.25 }), 1.2, K.topY + 0.62, -3.8));
  if (o.clock) { const c = makeClock(); at(c.g, ...(o.clockPos ?? [-3.9, 3.0, -4.05])); c.g.scale.setScalar(o.clockScale ?? 1); g.add(c.g); K.clock = c; }
  return K;
}
