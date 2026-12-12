// "Lights On" finale remake (34.5–47.5 s of vo_p3): face rig v2 + lip-sync, no new TTS.
import {
  THREE, at, box, sph, cyl, tor, grp, mat, glow, noShadow, camera, look, lerp, ease, easeIO, sr, clamp, rng,
  makeTobi, makeToaster, makeMom, makeTeacher, makeMailman, makeKid, idle, cookieGeo,
} from './lib.js';
import { makeTable } from './shots.js';
import { makeGrandma, morningKitchen } from './shots4.js';
import { upgradeFace, emote, talk, apply, lipFrame, EMO } from './face.js';

const LIPS = await (await fetch('./lips_r.json')).json();
const T0 = { r01: 34.5, r02: 36.1, r03: 39.1, r04: 43.5 };
const pulse = (t, a, d) => { const u = (t - a) / d; return u < 0 || u > 1 ? 0 : Math.sin(u * Math.PI); };
const backOut = t => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);

// ---------- poses (from the model sheet) ----------
function pose(R, name, k = 1, t = 0) {
  const L = R.armL, Rr = R.armR; R.thumbR.visible = R.thumbL.visible = false;
  const set = (a, x, y, z) => a.rotation.set(lerp(a.rotation.x, x, k), lerp(a.rotation.y, y, k), lerp(a.rotation.z, z, k));
  if (name === 'cheeks') { set(L, -2.6, 0, 0.12); set(Rr, -2.6, 0, -0.12); }           // scared: hands on cheeks
  if (name === 'chin') { set(Rr, -2.3, 0, -0.62); set(L, -0.9, 0, 0.55); }               // thinking: hand to chin, other hand holds elbow
  if (name === 'idea') { set(Rr, 0, 0, 2.75 + Math.sin(t * 9) * 0.05); set(L, 0, 0, -0.12); } // finger up
  if (name === 'thumbs') { set(Rr, -1.35, 0, -0.15); R.thumbR.visible = k > 0.5; set(L, 0.1, 0, -0.2); }
  if (name === 'cheer') { const s = Math.sin(t * 12); set(L, 0, 0, -2.6 - s * 0.2); set(Rr, 0, 0, 2.6 + s * 0.2); }
  if (name === 'clap') { const c = Math.abs(Math.sin(t * 11)); set(L, -1.2, 0, 0.25 + c * 0.45); set(Rr, -1.2, 0, -0.25 - c * 0.45); }
  if (name === 'explain') { set(Rr, -1.0 - Math.sin(t * 3) * 0.15, 0, -0.35); set(L, -0.5, 0, 0.25); }
}
// ---------- props ----------
function bulb() {
  const g = new THREE.Group();
  const gm = mat(0xfff3a0, { emissive: 0xffd84a, emissiveIntensity: 3.2, roughness: 0.2 });
  const b = sph(0.22, gm, 24); b.scale.set(1, 1.1, 1); g.add(b);
  g.add(at(cyl(0.11, 0.1, 0.16, mat(0x9aa0aa, { metalness: 0.8, roughness: 0.3 }), 16), 0, -0.28, 0));
  for (let i = 0; i < 3; i++) g.add(at(tor(0.105, 0.012, 0x7a8088), 0, -0.23 - i * 0.045, 0, Math.PI / 2));
  const rays = new THREE.Group(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; rays.add(at(box(0.05, 0.16, 0.02, glow(0xffe066, 3), { r: 0.02 }), Math.sin(a) * 0.42, Math.cos(a) * 0.42, 0, 0, 0, -a)); }
  g.add(rays); g.userData.rays = rays;
  noShadow(g); return g;
}
function question() {
  const g = new THREE.Group(), m = mat(0x4a7cff, { emissive: 0x2a5cff, emissiveIntensity: 0.5, roughness: 0.3 });
  g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 10, 24, Math.PI * 1.4), m), 0, 0.17, 0, 0, 0, -Math.PI * 0.35));
  g.add(at(box(0.09, 0.14, 0.09, m, { r: 0.04 }), 0.0, -0.03, 0));
  g.add(at(sph(0.055, m, 12), 0, -0.2, 0));
  noShadow(g); return g;
}
function confetti(scene, n, seed = 4) {
  const r = rng(seed), cols = [0xff4f6d, 0xffd21f, 0x3fbf5a, 0x4a7cff, 0xff8a2a, 0xb05cff];
  return Array.from({ length: n }, (_, i) => {
    const m = box(0.07, 0.11, 0.012, mat(cols[i % 6], { roughness: 0.5, side: THREE.DoubleSide })); m.castShadow = false; scene.add(m);
    return { m, x: (r() - 0.5) * 4.5, z: -2.2 + r() * 3.4, y0: 3.4 + r() * 2.2, v: 0.9 + r() * 0.8, sp: r() * 10, ph: r() * 6 };
  });
}
function runConfetti(C, t, t0) { C.forEach(c => { const u = t - t0; c.m.visible = u > 0; const y = c.y0 - u * c.v; c.m.position.set(c.x + Math.sin(u * 2 + c.ph) * 0.25, y, c.z); c.m.rotation.set(u * c.sp, u * 3 + c.ph, u * 2); }); }
function stoolCookie() { const c = new THREE.Mesh(cookieGeo([{ a: 1.2, r: 0.13 }, { a: 2.4, r: 0.1 }]), mat(0xe0a050, { roughness: 0.75 })); for (let k = 0; k < 4; k++) c.add(at(box(0.06, 0.06, 0.04, 0x4a2512, { r: 0.015 }), Math.cos(k * 1.9) * 0.14, Math.sin(k * 1.9) * 0.14, 0.05)); return c; }
function crumbs(parent, n, area, seed = 2) { const r = rng(seed); for (let i = 0; i < n; i++) parent.add(at(box(0.035 + r() * 0.03, 0.025, 0.035, 0xc98a3c, { r: 0.008 }), area[0] + r() * area[3], area[1], area[2] + r() * area[4], 0, r() * 3, 0)); }

function person(fn, o) { const R = fn(o); R.F = upgradeFace(R); return R; }
function toaster(o) { const R = makeToaster({ envI: 0.45, rough: 0.28, ...o }); R.F = upgradeFace(R); return R; }
const lip = (shot, t, k) => lipFrame(LIPS, T0[shot] + t, k);

// r00: emotion sheet (still) — Tobi in the 12 model-sheet emotions
function r00() {
  const { scene } = morningKitchen(); scene.fog = null;
  const names = ['happy', 'laugh', 'surprised', 'wink', 'angry', 'cool', 'cry', 'scared', 'love', 'thinking', 'idea', 'suspicious'];
  const Ts = names.map((n, i) => {
    const T = person(makeTobi); const c = i % 3, r = Math.floor(i / 3);
    [T.torso, T.legL, T.legR, T.armL, T.armR].forEach(o => o.visible = false);
    at(T.root, (c - 1) * 1.15, 4.6 - r * 1.3 - T.head.position.y, -1.2); scene.add(T.root); return [T, n];
  });
  const cam = camera(30);
  return { scene, camera: cam, update(t) {
    Ts.forEach(([T, n]) => { emote(T.F, { [n]: 1 }); apply(T.F, 0.5 + t, { blink: false, headX: 0.05 }); });
    look(cam, [0, 3.1, 11.6], [0, 3.1, -1.2]);
  } };
}

// r01: toaster close-up: shades drop, "You're welcome." (34.64–35.24), then pops toast
function r01() {
  const { scene, K } = morningKitchen();
  const To = toaster(); at(To.root, 0, K.topY, -3.3); scene.add(To.root);
  const cam = camera(36);
  return { scene, camera: cam, update(t) {
    const sh = backOut(sr(t, 0.0, 0.32) * 1);
    emote(To.F, { cool: 1 }, { shades: sh });
    talk(To.F, lip('r01', t, 'T'), 1); apply(To.F, t);
    const u = t - 1.0, br = To.breads[0];
    if (u < 0) br.position.set(0, 1.12, -0.16); else { br.position.set(0.1 * u, 1.12 + 4.6 * u - 4.4 * u * u, -0.16 + 0.4 * u); br.rotation.set(u * 6, 0, u * 3); }
    const pop = pulse(t, 1.0, 0.22); To.rig.scale.set(1 + pop * 0.08, 1 - pop * 0.1, 1);
    To.rig.rotation.z = Math.sin(t * 5) * 0.03 * (t < 0.9 ? 1 : 0); To.rig.rotation.y = -0.12 + 0.1 * sr(t, 0.1, 0.8);
    const k = easeIO(t / 1.6);
    look(cam, [lerp(0.45, 0.15, k), 2.4, lerp(0.9, 0.3, k)], [0, 1.85, -3.3]);
  }, bloom: { strength: 0.25, threshold: 2.2 } };
}

// r02: Tobi tells it to camera; crowd goes from stunned to cheering on "cheered" (t=1.97)
function r02() {
  const { scene } = morningKitchen();
  const T = person(makeTobi); at(T.root, -0.5, 0, 1.0, 0, 0.25, 0); scene.add(T.root);
  const crowd = [
    [person(makeMom), -1.1, -2.7, 'love'], [person(makeTeacher), 0.15, -3.1, 'laugh'],
    [person(makeMailman), 1.2, -2.1, 'happy'],
  ];
  crowd.forEach(([R, x, z]) => { at(R.root, x, 0, z, 0, -x * 0.1, 0); scene.add(R.root); });
  const C = confetti(scene, 70);
  const cam = camera(44);
  return { scene, camera: cam, update(t) {
    const cheer = sr(t, 1.9, 2.15);
    idle(T, t, { amp: 0.7, blink: false });
    pose(T, 'explain', 1, t);
    T.head.rotation.y = lerp(-0.15, 0.55, sr(t, 2.1, 2.5));
    emote(T.F, cheer > 0.5 ? { laugh: 1 } : (t > 0.75 ? { surprised: 0.35, happy: 0.65 } : { happy: 1 }));
    talk(T.F, lip('r02', t, 'N'), 1); apply(T.F, t);
    crowd.forEach(([R, x, z, emo], i) => {
      idle(R, t, { amp: 0.5, blink: false });
      if (cheer > 0) {
        const j = Math.abs(Math.sin((t - 1.95) * 9 + i)); R.rig.position.y = j * 0.22 * cheer;
        pose(R, i % 2 ? 'cheer' : 'clap', cheer, t + i);
      }
      emote(R.F, cheer > 0.5 ? { [emo]: 1 } : { surprised: 0.5, neutral: 0.5 }, { lookX: cheer > 0.5 ? 0 : -0.3 + x * 0.1 });
      apply(R.F, t + i * 0.7);
    });
    runConfetti(C, t, 1.95);
    look(cam, [lerp(-0.2, 0.2, easeIO(t / 3)), 3.7, lerp(6.6, 6.1, easeIO(t / 3))], [0.05, 1.45, -1.0]);
  } };
}

// table setup for r03/r04
function tableSet() {
  const { scene } = morningKitchen();
  makeTable(scene, 0, -0.6, 1.05);
  const T = person(makeTobi); at(T.root, -0.32, 0, -1.75); scene.add(T.root);
  const To = toaster(); To.root.scale.setScalar(0.55); at(To.root, 0.66, 1.11, -0.75, 0, -0.4, 0); scene.add(To.root);
  return { scene, T, To };
}

// r03: "Turns out talking to toasters / is the best power / in Cubeville." thinking -> idea -> thumbs up + wink
function r03() {
  const { scene, T, To } = tableSet();
  const B = bulb(); scene.add(B); const Q = question(); scene.add(Q);
  const cam = camera(40);
  return { scene, camera: cam, update(t) {
    idle(T, t, { amp: 0.5, blink: false });
    const ph = t < 1.45 ? 'think' : t < 3.3 ? 'idea' : 'win';
    const k = ph === 'think' ? sr(t, 0, 0.3) : ph === 'idea' ? sr(t, 1.45, 1.65) : sr(t, 3.3, 3.55);
    pose(T, ph === 'think' ? 'chin' : ph === 'idea' ? 'idea' : 'thumbs', ph === 'think' ? k : 1, t);
    if (ph === 'think') { emote(T.F, { thinking: 1 }); T.head.rotation.z = 0.12; }
    else if (ph === 'idea') emote(T.F, t < 2.3 ? { idea: 1 } : { happy: 1 });
    else emote(T.F, { wink: 1 });
    talk(T.F, lip('r03', t, 'N'), ph === 'win' ? 0.3 : 1); apply(T.F, t, { headX: ph === 'idea' ? -0.06 : 0 });
    T.head.rotation.y = ph === 'win' ? 0.0 : ph === 'think' ? -0.15 : 0.12;
    const hp = new THREE.Vector3(); T.head.getWorldPosition(hp);
    Q.visible = t > 0.25 && t < 1.5; Q.scale.setScalar(backOut(sr(t, 0.25, 0.5)) * 0.9); at(Q, hp.x + 0.62, hp.y + 1.05 + Math.sin(t * 4) * 0.04, hp.z, 0, 0, Math.sin(t * 3) * 0.15);
    B.visible = t > 1.5; B.scale.setScalar(backOut(sr(t, 1.5, 1.75)) * 0.9); at(B, hp.x, hp.y + 1.45, hp.z); B.userData.rays.rotation.z = t * 1.2;
    B.children[0].material.emissiveIntensity = 3.2 + pulse(t, 1.5, 0.3) * 4;
    // toaster: cool listener, nods, laughs at the end
    idle; To.rig.rotation.x = Math.sin(t * 4) * 0.04;
    emote(To.F, t < 3.3 ? { cool: 1 } : { cool: 0.4, laugh: 0.6 }, { shades: 1 }); apply(To.F, t);
    To.rig.position.y = t > 3.3 ? Math.abs(Math.sin(t * 10)) * 0.04 : 0;
    const kk = easeIO(t / 4.4);
    look(cam, [lerp(-0.1, 0.05, kk), 2.25, lerp(3.6, 3.15, kk)], [0.18, 2.05, -1.3]);
  }, bloom: { strength: 0.3, threshold: 2.4 } };
}

// r04: Grandma leans in: "Now... who ate my cookies?" Tobi panics, the toaster (cookie in its slot) looks guilty
function r04() {
  const { scene, T, To } = tableSet();
  const G = person(makeGrandma); at(G.root, 1.25, 0, -2.0, 0, -0.55, 0); scene.add(G.root);
  To.breads.forEach(b => b.visible = false);
  const ck = stoolCookie(); ck.scale.setScalar(0.85); at(ck, 0, 1.25, -0.16, 0, 0, 0.2); To.rig.add(ck);
  crumbs(To.rig, 6, [-0.2, 0.36, 0.42, 0.4, 0.04], 5);
  crumbs(scene, 9, [0.1, 1.12, -0.8, 0.6, 0.35], 7);
  const cam = camera(40);
  return { scene, camera: cam, update(t) {
    // Grandma slides in from the right and leans
    const gin = easeOut(t / 0.5);
    G.root.position.x = lerp(2.3, 1.2, gin);
    idle(G, t, { amp: 0.4, blink: false });
    G.rig.rotation.z = 0.12 * sr(t, 0.6, 1.0); G.head.rotation.y = -0.25; G.head.rotation.z = 0.1;
    G.armL.rotation.set(-0.3, 0, 0.9); G.armR.rotation.set(-0.3, 0, -0.9); // hands on hips
    emote(G.F, t < 2.3 ? { suspicious: 0.7, angry: 0.3 } : { suspicious: 1 }, { lookX: -0.6 });
    talk(G.F, lip('r04', t, 'G'), 1); apply(G.F, t);
    // Tobi: happy -> freezes on "Now" -> scared on "cookies?"
    idle(T, t, { amp: t < 1.6 ? 0.4 : 0, blink: false });
    const sc = sr(t, 1.7, 1.95);
    if (sc > 0) { pose(T, 'cheeks', sc, t); T.rig.position.y = Math.sin(t * 40) * 0.008 * sc; }
    else { T.armL.rotation.set(-0.2, 0, -0.1); T.armR.rotation.set(-0.2, 0, 0.1); }
    T.head.rotation.y = lerp(0, 0.45, sr(t, 0.3, 0.6));
    emote(T.F, sc > 0.5 ? { scared: 1 } : t > 0.3 ? { surprised: 1 } : { happy: 1 }, { lookX: t > 0.3 ? 0.7 : 0 });
    apply(T.F, t, { blink: sc < 0.5 });
    // toaster: shades slide down its nose, guilty sweat, eyes dart
    const g = sr(t, 2.1, 2.4);
    emote(To.F, g > 0 ? { guilty: 1 } : { cool: 1 }, { shades: g > 0 ? 0.97 : 1, lookX: g > 0 ? -0.7 + Math.sin(t * 6) * 0.15 : 0 });
    apply(To.F, t, { shadesDrop: g });
    To.rig.rotation.y = lerp(0, 0.35, g); To.rig.position.x = Math.sin(t * 30) * 0.004 * g;
    const k = easeIO(t / 4);
    look(cam, [lerp(0.3, 0.2, k), 2.3, lerp(4.1, 3.7, k)], [0.3, 2.0, -1.4]);
  } };
}

// r05: reaction card — joy / sad / fear / calm, left column without tongue, right column with tongue
function r05() {
  const { scene } = morningKitchen(); scene.fog = null;
  const rows = ['joy', 'sad', 'fear', 'calm'];
  const withT = { joy: { tongueOn: 1 }, sad: { tongueOn: 1, open: 0.45 }, fear: { tongueOn: 1 }, calm: { tongueOn: 1, tongue: 1, open: 0.18, lid: 0.3 } };
  const Ts = [];
  rows.forEach((n, r) => [0, 1].forEach(c => {
    const T = person(makeTobi);
    [T.torso, T.legL, T.legR, T.armL, T.armR].forEach(o => o.visible = false);
    at(T.root, (c - 0.5) * 1.75, 5.6 - r * 1.85 - T.head.position.y, -1.2); scene.add(T.root); Ts.push([T, n, c]);
  }));
  const cam = camera(30);
  return { scene, camera: cam, update(t) {
    Ts.forEach(([T, n, c]) => { emote(T.F, { [n]: 1 }, c ? withT[n] : { tongueOn: 0 }); apply(T.F, 0.5, { blink: false, headX: 0.05 }); });
    look(cam, [0, 3.4, 12.6], [0, 3.4, -1.2]);
  } };
}

export const PART3R = { r05, r00, r01, r02, r03, r04 };
