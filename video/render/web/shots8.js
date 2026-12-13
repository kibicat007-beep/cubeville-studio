// Zombie Ep2 "Freezer" v2 — livelier, more dynamic re-shoot: shots y201..y212b.
// Same voice track / lip track / timing as z2 (assets/vo_z2.wav, lips_z2.json); post FX via fx(t) in index.html.
import {
  THREE, at, box, mat, glow, lights, camera, look, lerp, easeIO, sr, clamp, rng, noise,
  makeTobi, makeMom, makeTeacher, makeMailman, makeKid, sit, idle,
} from './lib.js';
import { base } from './shots.js';
import { faceFill, runCycle } from './shots3.js';
import { emote, talk, apply, lipFrame } from './face.js';
import {
  makeZoey, makeDad, makeBarber, makeDriver, person, zombie, zface, glowEyes, handPos, screen, phoneMesh, nightStreet, lampSet, market, flicker,
} from './shots6.js';
import { Z2_T0, makeCart, makeFreezer, watermelon, puff, badge, bellyPose, speedLines, storefront, townHall } from './shots7.js';

const LIPS = await (await fetch('./lips_z2.json')).json();
const ORDER = ['201', '202', '203', '204', '205', '206', '207', '208', '209', '210', '211', '212a', '212b'];
const DUR = {}; ORDER.forEach((k, i) => { DUR[k] = i < ORDER.length - 1 ? Z2_T0['z' + ORDER[i + 1]] - Z2_T0['z' + k] : 27.1 - 25.55; });
const lip = (s, t, k) => lipFrame(LIPS, Z2_T0['z' + s] + t, k);
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = t => Math.pow(clamp(t), 2);
const pulse = (t, a, d) => { const u = (t - a) / d; return u < 0 || u > 1 ? 0 : Math.sin(u * Math.PI); };
const decay = (t, a, k = 6) => t >= a ? Math.exp(-(t - a) * k) : 0;
const fl = (t, a, len = 0.1) => (t >= a && t < a + len) ? 1 - (t - a) / len : 0;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DET = { angry: 0.55, calm: 0.45 };
const BLOOM = { strength: 0.38, threshold: 1.8 };

// ---------- camera language ----------
function setFov(cam, f) { if (Math.abs(cam.fov - f) > 1e-4) { cam.fov = f; cam.updateProjectionMatrix(); } }
function hand(cam, t, a = 1, s = 0) { cam.rotateX(noise(t * 2.3, s) * 0.014 * a); cam.rotateY(noise(t * 2.1, s + 3) * 0.014 * a); cam.rotateZ(noise(t * 1.7, s + 5) * 0.012 * a); }
const WL = 0.14; // whip pan length (s) at the head / tail of a shot; dir +1 keeps panning right across the cut
function whipAmt(t, dur, wIn = 0, wOut = 0) {
  if (wIn && t < WL) return wIn * Math.pow(1 - t / WL, 2) * 0.85;
  if (wOut && t > dur - WL) return -wOut * Math.pow((t - (dur - WL)) / WL, 2) * 0.85;
  return 0;
}
function fxBase(t, dur, wIn, wOut, o = {}) {
  const wa = Math.abs(whipAmt(t, dur, wIn, wOut));
  const sh = o.shake ?? 0, s = o.seed ?? 0;
  return { vig: 0.34, mb: wa > 0.02 ? 0.055 : (o.mb ?? 0), n: wa > 0.02 ? 8 : 5, sx: noise(t * 47, s) * sh, sy: noise(t * 53, s + 4) * sh, roll: noise(t * 41, s + 9) * sh * 0.0012, flash: o.flash ?? 0, flashCol: o.flashCol, zoom: o.zoom };
}

// ---------- body acting ----------
function alive(R, t, a = 1, lean = 0) {
  const s = R.P.seed, br = Math.sin(t * 2.4 + s) * 0.024 * a;
  R.torso.scale.set(1 - br * 0.4, 1 + br, 1 - br * 0.4);
  R.rig.rotation.set(0, 0, lean + Math.sin(t * 1.3 + s) * 0.03 * a);
  R.rig.scale.set(1, 1, 1);
}
const breathX = (R, t, a = 1) => Math.sin(t * 2.4 + R.P.seed + 1) * 0.035 * a;
function squash(R, k) { R.rig.scale.set(1 + k * 0.45, 1 - k, 1 + k * 0.45); }
function pop(p, t, a, k = 1) { const u = pulse(t, a, 0.4) * k; p.brY += 0.1 * u; p.eyeS += 0.28 * u; p.pupS *= 1 - 0.25 * u; }

// ================= shots =================
// y201: "Three seconds left. So I did the dumbest thing I could." run -> crouch -> slow-mo leap over the cart
function y201() {
  const D = DUR['201'];
  const { scene, tubes } = market();
  const C = makeCart(); at(C, 0, 0, 0, 0, Math.PI, 0); scene.add(C);
  const T = person(makeTobi); scene.add(T.root);
  const ff = faceFill(scene, 0xbfd0ff, 3.2);
  const SL = speedLines(scene, 30);
  const cam = camera(42); const hp = new THREE.Vector3();
  const TO = 2.0, AIR = 1.1;
  const warp = t => t < 2.2 ? t : t < 2.8 ? 2.2 + (t - 2.2) * 0.25 : 2.35 + (t - 2.8) * 2.4; // speed ramp: slow-mo apex, then rush
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    const w = warp(t);
    idle(T, w, { amp: 0.3, blink: false }); alive(T, w, 0.4);
    let z, y = 0;
    if (w < TO) {
      z = lerp(-7.6, -1.25, w / TO);
      runCycle(T, w, 13, 1.1); T.armR.rotation.x = Math.sin(w * 13) * 0.95;
      const ant = sr(w, TO - 0.24, TO - 0.03); // anticipation crouch
      if (ant > 0) {
        squash(T, 0.22 * ant); T.rig.rotation.x = 0.16 + 0.35 * ant;
        T.armL.rotation.x = lerp(T.armL.rotation.x, 1.0, ant); T.armR.rotation.x = lerp(T.armR.rotation.x, 1.0, ant);
        T.legL.rotation.x = lerp(T.legL.rotation.x, -0.7, ant); T.legR.rotation.x = lerp(T.legR.rotation.x, 0.35, ant);
      }
    } else {
      const air = (w - TO) / AIR;
      z = lerp(-1.25, 2.0, air); y = Math.sin(clamp(air) * Math.PI) * 1.85;
      T.rig.rotation.x = 0.32 - 0.25 * air;
      squash(T, -0.2 * clamp(1 - air * 3)); // stretch off the ground
      T.legL.rotation.x = -1.6; T.legR.rotation.x = -1.0 + Math.sin(w * 20) * 0.2;
      T.armL.rotation.set(-2.4 + Math.sin(w * 22) * 0.7, 0, 0.5 + Math.sin(w * 17) * 0.3);
      T.armR.rotation.set(-2.0 + Math.sin(w * 22 + 2) * 0.7, 0, -0.6 - Math.sin(w * 15) * 0.3);
    }
    T.root.position.set(0, y, z);
    const k1 = sr(t, 0.7, 1.05), k2 = sr(w, TO - 0.1, TO + 0.08);
    const p = emote(T.F, k2 > 0 ? { angry: 0.55 * (1 - k2) + 0.35 * k2, calm: 0.45 * (1 - k2), joy: 0.65 * k2 } : { surprised: 1 - k1, fear: 0.4 * (1 - k1), angry: 0.55 * k1, calm: 0.45 * k1 }, { shades: 0, tongueOn: 0 });
    if (k2 > 0) { p.open = lerp(p.open, 1.0, k2); p.grit = 0; }
    pop(p, t, 0.45, 1.2); pop(p, t, 1.75, 0.8);
    apply(T.F, t, { nod: false, headX: -0.12 + breathX(T, t) });
    T.head.getWorldPosition(hp); ff.position.set(hp.x + 0.4, hp.y + 0.6, hp.z + 1.6);
    SL(t, z, w >= TO ? 0.9 : sr(t, 1.1, 1.6) * 0.5, w >= TO ? 4 : 10);
    if (t < 1.1) { // A: tracking close-up, he runs at us
      look(cam, [0.35, 1.5, z + lerp(4.6, 3.5, easeIO(t / 1.1))], [0, 1.65, z]); setFov(cam, 40); hand(cam, t, 2.4);
    } else if (t < 1.95) { // B: low dutch by the cart
      const k = (t - 1.1) / 0.85;
      look(cam, [1.3, 0.3, lerp(1.7, 1.35, k)], [0, lerp(0.9, 1.15, k), z]); setFov(cam, lerp(50, 40, easeOut(k))); cam.rotateZ(-0.15); hand(cam, t, 1.6, 3);
    } else { // C: under the jump, slow-mo, whip out
      const k = easeIO((t - 1.95) / 1.1);
      look(cam, [lerp(1.0, 0.7, k), 0.35, lerp(4.3, 4.9, k)], [0, lerp(1.0, y + 1.3, sr(t, 1.95, 2.3)), z - 0.3]); setFov(cam, 44); cam.rotateZ(0.1);
      cam.rotateY(whipAmt(t, D, 0, 1));
    }
  }, fx: t => fxBase(t, D, 0, 1, { mb: t > 2.8 ? 0.03 : 0, shake: 3 * decay(t, 2.0, 8) }), bloom: BLOOM };
}

// y202: "I jumped." — belly-flop landing, skid down the aisle, arms flailing
function y202() {
  const D = DUR['202'];
  const { scene, tubes } = market();
  const T = person(makeTobi); scene.add(T.root);
  const ff = faceFill(scene, 0xbfd0ff, 3);
  const SL = speedLines(scene, 36);
  const zAt = t => lerp(-6.8, -1.5, easeOut(t / 0.95));
  const dust = [0, 0.16, 0.32, 0.5].map(a => ({ a, f: puff(scene, 8, 0xd8dce8), o: V(0.1, 0.15, zAt(a) - 0.2) }));
  const cam = camera(50);
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    const z = zAt(t);
    idle(T, t, { amp: 0, blink: false }); alive(T, t, 0);
    T.root.position.set(0.1, 0.2 * pulse(t, 0.04, 0.22), z); bellyPose(T, t);
    const land = decay(t, 0, 12);
    T.rig.scale.set(1 + 0.25 * land, 1 + 0.1 * land, 1 - 0.3 * land);
    T.armL.rotation.z += Math.sin(t * 28) * 0.55; T.armR.rotation.z += Math.sin(t * 28 + 1.5) * 0.55;
    T.armL.rotation.x += Math.sin(t * 19) * 0.35; T.armR.rotation.x += Math.sin(t * 19 + 2) * 0.35;
    T.legL.rotation.x += Math.sin(t * 24) * 0.4; T.legR.rotation.x -= Math.sin(t * 24) * 0.4;
    dust.forEach(d => d.f(d.o, t, d.a, 0.6));
    const p = emote(T.F, { angry: 0.4, joy: 0.6 }, { shades: 0, grit: 0, tongueOn: 0 }); pop(p, t, 0.05, 1.2);
    talk(T.F, lip('202', t, 'N'), 1); apply(T.F, t, { nod: false, blink: false });
    T.head.rotation.x = -1.05;
    ff.position.set(0.3, 1.2, z + 3.2);
    SL(t, z, 1, 18);
    look(cam, [0.45, 0.38, 3.4], [0.1, 0.62, z + 1.2]); setFov(cam, lerp(70, 48, easeOut(t / 0.16)));
    cam.rotateZ(0.08 * Math.sin(t * 3)); cam.rotateY(whipAmt(t, D, 1, 0));
  }, fx: t => fxBase(t, D, 1, 0, { shake: 11 * decay(t, 0.03, 8), flash: 0.35 * fl(t, 0.03, 0.1) }), bloom: BLOOM };
}

// y203: "Grabbed it." — snatch, then a short slow-mo close-up of the phone (spiral + 0:29 clearly readable)
function y203() {
  const { scene, tubes } = market();
  const Z = person(makeZoey); sit(Z, 0); at(Z.root, 0.25, Z.root.position.y, -0.35, 0, 0, 0); scene.add(Z.root);
  const T = person(makeTobi); scene.add(T.root);
  const S = screen(256, 448); const ph = phoneMesh(S, { s: 0.85 }); scene.add(ph);
  const pl = new THREE.PointLight(0x7dff6a, 3, 2.5, 1.4); scene.add(pl);
  const ff = faceFill(scene, 0xbfd0ff, 2.6);
  const SL = speedLines(scene, 24);
  const cam = camera(40); const CU = 0.2;
  const HD = new THREE.Group(); scene.add(HD); // insert hand + sleeve
  HD.add(at(box(0.24, 0.24, 0.24, 0xf1c48f, { r: 0.09 }), 0, 0, 0)); HD.add(at(box(0.09, 0.09, 0.22, 0xf1c48f, { r: 0.04 }), -0.12, 0.08, 0.1));
  HD.add(at(box(0.26, 0.9, 0.28, 0xffd21f, { r: 0.09 }), 0.12, -0.5, -0.05, 0, 0, 0.3));
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    S.draw('spiral', t * 0.6, { gain: 1.0, bar: 0.97, time: '0:29 / 0:30' });
    const w = t < CU ? t : CU + (t - CU) * 0.3; // slow-mo after the cut
    idle(Z, w, { amp: 0.1, blink: false });
    const g = sr(w, 0.1, 0.19);
    Z.armR.rotation.set(lerp(-1.15, -1.9, g), 0, -0.35); Z.armL.rotation.set(lerp(-1.0, -1.8, g), 0, 0.35);
    const x = lerp(-3.9, -1.2, w / 0.34);
    at(T.root, x, 0, 0.55, 0, Math.PI / 2, 0); bellyPose(T, w); T.armR.rotation.set(-Math.PI + 0.55, 0, -0.1);
    T.armL.rotation.z += Math.sin(w * 30) * 0.4;
    const p = emote(T.F, g > 0.5 ? { joy: 0.8, angry: 0.2 } : DET, { open: 0.5, shades: 0, tongueOn: 0 }); pop(p, t, 0.22, 1.3);
    talk(T.F, lip('203', t, 'N'), 0.7); apply(T.F, t, { blink: false, nod: false });
    const zp = handPos(Z, 'R').add(V(-0.2, 0.2, 0.15)), tp = handPos(T, 'R').add(V(0.12, 0.08, 0.05));
    ph.position.lerpVectors(zp, tp, g);
    const sp = emote(Z.F, { calm: 0.5, neutral: 0.5 }, { lid: 0.25, pupS: 0.6, lookY: -0.4, smile: 0.05, open: 0.06 }); sp.open += 0.3 * g;
    apply(Z.F, t, { blink: false, headX: 0.12 }); glowEyes(Z, 1);
    if (t < CU) {
      ph.rotation.set(lerp(-0.25, -1.2, g), -0.35, g * 3);
      T.root.visible = Z.root.visible = true; HD.visible = false;
      look(cam, [0.3, 1.35, 3.3], [0.2, 1.0, -0.1]); setFov(cam, 40); hand(cam, t, 2, 2);
      ff.position.set(0.4, 1.9, 1.6);
    } else { // close-up: camera rides with the phone, screen turned to us
      const k = (t - CU) / 0.46;
      T.root.visible = Z.root.visible = false; HD.visible = true;
      // insert shot: Tobi's hand holds the phone up to us (characters hidden), slow-mo drift left -> right
      ph.position.set(lerp(-0.22, 0.2, k), 1.42 + 0.04 * Math.sin(k * 3), 2.0);
      const cp = V(ph.position.x * 0.5, 1.5, 3.35);
      look(cam, cp.toArray(), [ph.position.x * 0.6, 1.33, 2.0]); setFov(cam, 40);
      ph.lookAt(cp); ph.rotateZ(-0.2 + 0.12 * k);
      HD.position.copy(ph.position).add(V(0.16, -0.2, -0.06)); HD.rotation.set(0, 0, -0.5 + 0.12 * k);
      ff.position.copy(cp).add(V(0, 0.4, -0.2));
    }
    pl.position.copy(ph.position).add(V(0, 0.3, 0.3)); pl.intensity = 2.2;
    SL(t, 0.3, t < CU ? 0.3 : 0.6, 6);
  }, fx: t => fxBase(t, 0.66, 0, 0, { mb: t < CU ? 0.035 : 0, flash: 0.5 * fl(t, CU, 0.07), shake: 4 * decay(t, CU, 10) }), bloom: { strength: 0.3, threshold: 2.2 } };
}

// y204: "Froze it!" — wind-up throw, low-angle lid SLAM, victory hop
function y204() {
  const D = DUR['204'];
  const { scene, tubes } = market();
  const F = makeFreezer(); at(F.g, 0.55, 0, -1.2, 0, -0.35, 0); scene.add(F.g);
  const T = person(makeTobi); at(T.root, -0.95, 0, 0.1, 0, 0.55, 0); scene.add(T.root);
  const S = screen(128, 224); const ph = phoneMesh(S, { s: 0.85 }); scene.add(ph);
  const ff = faceFill(scene, 0xbfd0ff, 2.6); ff.position.set(-0.3, 2.4, 1.8);
  const pf = puff(scene, 18), frost = puff(scene, 10, 0xbfefff);
  const cam = camera(44); const lidPt = new THREE.Vector3();
  const REL = 0.22, LAND = 0.46, SLAM = 0.52, CB = 0.46, CC = 0.88;
  return { scene, camera: cam, update(t) {
    flicker(tubes, t); S.draw('spiral', t, { gain: 2, bar: 0.98, time: '0:29 / 0:30' });
    idle(T, t, { amp: 0.3, blink: false }); alive(T, t, 0.6);
    const wind = sr(t, 0, 0.15), rel = sr(t, 0.15, 0.27), back = sr(t, 0.5, 0.8);
    T.armR.rotation.set(lerp(lerp(-1.6, -3.1, wind), -0.8, rel), 0, -0.3);
    T.armL.rotation.set(lerp(-0.3, -1.4, rel) * (1 - back), 0, 0.3);
    T.rig.rotation.x = lerp(-0.2 * wind, 0.32, rel) * (1 - back);
    T.root.rotation.y = 0.55 + lerp(0.3 * wind, -0.35, rel) * (1 - back);
    squash(T, 0.12 * wind * (1 - rel) - 0.12 * pulse(t, 0.17, 0.16));
    T.root.position.y = 0;
    const hy = t > CC ? Math.max(0, Math.sin(clamp((t - CC) / 0.32) * Math.PI)) * 0.38 : 0;
    if (t > CC) { // victory hop + fist pumps
      const h = t - CC; T.root.position.y = hy; T.root.rotation.y = 0.25;
      squash(T, -0.14 * pulse(h, 0, 0.3) + 0.16 * pulse(h, 0.29, 0.14));
      T.armR.rotation.set(-2.9 + 0.3 * Math.sin(h * 26), 0, -0.35); T.armL.rotation.set(-2.9 + 0.3 * Math.sin(h * 26 + 1), 0, 0.35);
      T.legL.rotation.x = -0.5 * pulse(h, 0, 0.3); T.legR.rotation.x = 0.3 * pulse(h, 0, 0.3);
    }
    const hp = handPos(T, 'R'); const tgt = F.g.localToWorld(V(0, F.H * 0.5 + 0.25, 0.05));
    const u = clamp((t - REL) / (LAND - REL));
    if (t < REL) ph.position.copy(hp).add(V(0.05, 0.15, 0.1)); else { ph.position.lerpVectors(hp.clone().add(V(0.05, 0.15, 0.1)), tgt, u); ph.position.y += Math.sin(u * Math.PI) * 0.8; }
    ph.rotation.set(u * 9, u * 3, 0.3); ph.visible = t < LAND + 0.03;
    const slam = easeIn((t - (SLAM - 0.08)) / 0.08);
    F.lid.rotation.x = lerp(-1.75, 0, slam) + (t > SLAM ? Math.sin((t - SLAM) * 60) * 0.05 * Math.exp(-(t - SLAM) * 9) : 0);
    F.L.intensity = t < SLAM ? 2.5 : 0;
    lidPt.copy(F.g.localToWorld(V(0, F.H + 0.1, 0.4))); pf(lidPt, t, SLAM, 0.75); frost(lidPt, t, SLAM + 0.05, 1.0);
    const joy = sr(t, SLAM + 0.05, SLAM + 0.2);
    const p = emote(T.F, joy > 0.5 ? { joy: 0.7, laugh: 0.3 } : { angry: 0.7, calm: 0.3 }, { shades: 0, tongueOn: 0, lookX: joy > 0.5 ? 0 : 0.45 });
    pop(p, t, SLAM, 1.3); pop(p, t, CC + 0.05, 0.8);
    talk(T.F, lip('204', t, 'N'), 0.9); apply(T.F, t, { headX: breathX(T, t) - 0.1 * pulse(t, CC, 0.3) });
    if (t < CB) { // A: follow the throw
      const k = sr(t, 0.12, 0.46);
      look(cam, [lerp(-0.5, 0.5, k), 1.7, lerp(3.2, 3.5, k)], [lerp(-0.7, 0.45, k), 1.25, lerp(-0.2, -0.9, k)]); setFov(cam, 44); hand(cam, t, 2);
    } else if (t < CC) { // B: low angle at the freezer, crash zoom on the slam
      look(cam, [1.55, 1.25, 1.6], [0.45, 0.85, -1.2]); setFov(cam, lerp(68, 48, easeOut((t - CB) / 0.1))); cam.rotateZ(0.12);
    } else { // C: push in on the victory hop, whip out
      const k = easeIO((t - CC) / (D - CC));
      look(cam, [lerp(-0.1, -0.4, k), 1.2, lerp(3.6, 3.0, k)], [-0.9, 1.6 + hy * 0.7, 0.1]); setFov(cam, 42); hand(cam, t, 1.5, 5);
      cam.rotateY(whipAmt(t, D, 0, 1));
    }
  }, fx: t => fxBase(t, D, 0, 1, { mb: t > 0.14 && t < 0.3 ? 0.03 : 0, flash: 0.85 * fl(t, SLAM, 0.1), shake: 15 * decay(t, SLAM, 8) }), bloom: BLOOM };
}

// y205: Zoey wakes up — dazed -> shocked -> confused: "Why do I want to... like something?"
function y205() {
  const D = DUR['205'];
  const { scene, tubes } = market();
  const F = makeFreezer(); at(F.g, -1.0, 0, -1.6, 0, 0.3, 0); scene.add(F.g);
  const Z = person(makeZoey); sit(Z, 0); at(Z.root, 0.2, Z.root.position.y, 0, 0, -0.15, 0); scene.add(Z.root);
  const pl = new THREE.PointLight(0x7dff6a, 2.5, 3, 1.4); scene.add(pl);
  const ff = faceFill(scene, 0xc8d8ff, 2.6); ff.position.set(0.5, 1.9, 1.7);
  const cam = camera(36); const hp = new THREE.Vector3();
  const SH = 0.92, CB = 1.25;
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    idle(Z, t, { amp: 0.3, blink: false }); alive(Z, t, 0.8);
    const fade = sr(t, 0.05, 0.85), sh = sr(t, SH - 0.06, SH + 0.04), conf = sr(t, 1.3, 1.6);
    Z.armR.rotation.set(lerp(lerp(-1.15, -0.35, fade), -2.5, sr(t, 1.35, 1.6)), 0, -0.3); // finger to chin
    Z.armL.rotation.set(lerp(-1.0, -0.3, fade) - 0.8 * pulse(t, SH, 0.5), 0, 0.3 + 0.4 * pulse(t, SH, 0.5));
    Z.head.rotation.y += Math.sin(t * 17) * 0.3 * pulse(t, 0.25, 0.55); // shakes the daze off
    Z.root.position.y += 0.06 * pulse(t, SH, 0.3); // startle
    Z.head.getWorldPosition(hp); pl.position.set(hp.x, hp.y - 0.1, hp.z + 0.8); pl.intensity = 2.5 * (1 - fade);
    const bl = Math.max(pulse(t, 0.7, 0.13), pulse(t, 0.86, 0.13), pulse(t, 2.25, 0.14));
    const p = emote(Z.F, { calm: 0.5 * (1 - sh), neutral: 0.5 * (1 - sh), surprised: sh * (1 - conf), thinking: 0.65 * conf, suspicious: 0.3 * conf }, { tongueOn: 0 });
    p.lid = Math.max(lerp(lerp(0.32, 0.12, fade), p.lid, sh), bl); p.pupS = lerp(0.6, p.pupS, fade);
    if (sh < 0.5) p.lookY = lerp(-0.4, 0.05, fade);
    pop(p, t, SH, 0.8); pop(p, t, 2.0, 0.5); p.brAsym += 0.6 * pulse(t, 2.0, 0.4);
    talk(Z.F, lip('205', t, 'Y'), 1); apply(Z.F, t, { blink: false, headX: lerp(0.12, -0.05, fade) + breathX(Z, t) });
    glowEyes(Z, 1 - fade); Z.head.rotation.z = conf * 0.18 + 0.05 * Math.sin(t * 2);
    if (t < CB) {
      const k = easeIO(t / CB);
      look(cam, [lerp(0.6, 0.4, k), 1.45, lerp(3.2, 2.7, k)], [0.2, 1.15, 0]); setFov(cam, 36 - 6 * sr(t, SH - 0.04, SH + 0.03)); hand(cam, t, 1.2, 1);
      cam.rotateY(whipAmt(t, D, 1, 0));
    } else {
      const k = easeIO((t - CB) / (D - CB));
      look(cam, [lerp(0.75, 0.55, k), 1.5, lerp(3.0, 2.65, k)], [0.2, 1.35, 0]); setFov(cam, 34); cam.rotateZ(0.12); hand(cam, t, 0.9, 4);
    }
  }, fx: t => fxBase(t, D, 1, 0, { shake: 5 * decay(t, SH, 9) }), bloom: BLOOM };
}

// y206: "Then the freezer went... ding." — Tobi relaxes, DING crash-zoom, sweat-drop reaction
function y206() {
  const D = DUR['206'];
  const { scene, tubes } = market();
  const F = makeFreezer(); at(F.g, 0.3, 0, -0.6, 0, -0.15, 0); scene.add(F.g);
  const T = person(makeTobi); at(T.root, -1.05, 0, -0.1, 0, 0.35, 0); scene.add(T.root);
  const B = badge(); B.scale.setScalar(0.001); scene.add(B);
  const ff = faceFill(scene, 0xbfd0ff, 2.8); ff.position.set(-0.6, 2.3, 1.8);
  const cam = camera(40);
  const DG = 1.25, CC = 1.68;
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    const ding = pulse(t, DG, 0.5) + (t > DG ? 0.35 * Math.exp(-(t - DG) * 1.2) : 0);
    F.seam.material.emissiveIntensity = 2.4 * ding; F.L.intensity = 4 * ding;
    F.lid.rotation.x = -0.06 * pulse(t, DG, 0.12);
    const b = clamp(1 + 2.9 * Math.pow(clamp((t - DG - 0.04) / 0.28) - 1, 3) + 1.9 * Math.pow(clamp((t - DG - 0.04) / 0.28) - 1, 2));
    B.scale.setScalar(t > DG + 0.04 ? 0.42 * b : 0.001); B.position.set(0.55, 1.45 + (t - DG) * 0.08, -0.3);
    idle(T, t, { amp: 0.4, blink: false }); alive(T, t, 0.9, 0.05 * (1 - sr(t, DG, DG + 0.1)));
    const wipe = pulse(t, 0.15, 0.8), st = sr(t, DG, DG + 0.08);
    T.armL.rotation.set(lerp(lerp(-0.2, -2.8, wipe), -2.6, st), 0, lerp(0.1, 0.7, wipe) + Math.sin(t * 14) * 0.15 * wipe);
    T.armR.rotation.set(lerp(-0.5, -2.6, st), 0, lerp(0.6, -0.5, st));
    if (st > 0) { T.armL.rotation.z += Math.sin(t * 40) * 0.1 * decay(t, DG, 3); T.armR.rotation.z += Math.sin(t * 40 + 1) * 0.1 * decay(t, DG, 3); }
    T.root.position.y = 0.3 * pulse(t, DG + 0.02, 0.26);
    squash(T, 0.14 * pulse(t, DG - 0.04, 0.08) - 0.12 * pulse(t, DG + 0.04, 0.2) + 0.1 * pulse(t, DG + 0.26, 0.12));
    T.head.rotation.y += lerp(0, 0.6, sr(t, DG + 0.45, 2.0));
    const rel = 1 - st;
    const p = emote(T.F, st > 0 ? { surprised: 0.6, fear: 0.4 } : { calm: 0.6, happy: 0.4 }, { shades: 0, tongueOn: 0, sweat: st, lookX: st > 0 ? 0.6 : 0 });
    if (rel > 0) p.lid = Math.max(p.lid, 0.45 * rel * sr(t, 0.2, 0.6));
    pop(p, t, DG, 1.6);
    apply(T.F, t, { headX: breathX(T, t) + 0.12 * wipe, blink: st === 0 });
    if (t < DG) {
      const k = easeIO(t / DG);
      look(cam, [lerp(-0.2, -0.45, k), 1.85, lerp(4.1, 3.4, k)], [-0.6, 1.65, -0.4]); setFov(cam, 40); hand(cam, t, 1, 2);
    } else if (t < CC) { // crash zoom on the glowing lid seam
      look(cam, [0.5, 1.45, 1.3], [0.45, 1.15, -0.5]); setFov(cam, lerp(60, 36, easeOut((t - DG) / 0.08))); cam.rotateZ(-0.1);
    } else { // Tobi close-up: eyes wide, sweat drop, whip out
      const k = easeIO((t - CC) / (D - CC));
      look(cam, [lerp(-0.5, -0.6, k), 1.75, lerp(2.4, 2.15, k)], [-1.0, 1.65, -0.1]); setFov(cam, 36); hand(cam, t, 1.2, 6);
      cam.rotateY(whipAmt(t, D, 0, 1));
    }
  }, fx: t => fxBase(t, D, 0, 1, { flash: 0.8 * fl(t, DG, 0.1), flashCol: '#dff6ff', shake: 11 * decay(t, DG, 7) }), bloom: { strength: 0.5, threshold: 1.6 } };
}

// y207: "They follow notification sounds." — low dutch angles, wobbling zombies, heads snap to us
function y207() {
  const D = DUR['207'];
  const { scene, crowd, og } = storefront();
  const defs = [[makeDad, -1.9], [makeMailman, 0.1], [makeTeacher, 2.0]];
  const Zs = defs.map(([fn, x], i) => { const R = zombie(fn); at(R.root, x, 0, -4.6 - i * 0.3, 0, 0, 0); scene.add(R.root); return { R, x }; });
  const cam = camera(46);
  const SNAP = 1.25, CB = 1.05;
  return { scene, camera: cam, update(t) {
    crowd.forEach(({ eyes, on, ph }) => { const k = sr(t, on * 0.75, on * 0.75 + 0.12); eyes.forEach(e => e.scale.setScalar(Math.max(0.01, k * (1 + 0.6 * pulse(t, on * 0.75, 0.2)) * (1 - 0.9 * pulse((t + ph) % 3, 2.6, 0.2))))); });
    const snap = sr(t, SNAP, SNAP + 0.08);
    Zs.forEach(({ R, x }, i) => {
      idle(R, t + i, { amp: 0.3, blink: false });
      const bump = i === 0 ? -0.25 * pulse(t, 0.55, 0.35) : i === 1 ? 0.15 * Math.sin(t * 3) - 0.2 * pulse(t, 0.45, 0.3) : 0.18 * Math.sin(t * 2.3 + 1);
      R.root.position.set(x + bump, 0, -4.6 - i * 0.3 + sr(t, 0.3, 2.0) * 0.7);
      R.rig.rotation.set(0.1 * snap, 0, (Math.sin(t * 3.1 + i * 2) * 0.16 + (i === 0 ? -0.3 * pulse(t, 0.55, 0.35) : 0)) * (1 - 0.6 * snap));
      R.armL.rotation.set(lerp(-1.4, -1.75, snap) + Math.sin(t * 6 + i) * 0.1, 0, 0.1); R.armR.rotation.set(lerp(-1.3, -1.75, snap) + Math.sin(t * 6 + i + 2) * 0.1, 0, -0.1);
      zface(R, t + i, null, { open: 0.4 + 0.3 * snap, glow: sr(t, 0.15 + i * 0.2, 0.4 + i * 0.2) * (1 + 0.6 * pulse(t, SNAP, 0.4)), headX: lerp(Math.sin(t * 5 + i * 1.7) * 0.22, -0.1, snap) });
      R.head.rotation.z = lerp(0.25 * Math.sin(t * 2.3 + i * 2.1), 0, snap); R.head.rotation.y = lerp(0.4 * Math.sin(t * 1.7 + i * 2.6), 0, snap);
    });
    og.intensity = 8 + 3 * Math.sin(t * 5) + 6 * pulse(t, SNAP, 0.3);
    if (t < CB) {
      const k = easeIO(t / CB);
      look(cam, [lerp(0.7, 0.35, k), 0.55, lerp(4.8, 4.0, k)], [0, 1.95, -4]); setFov(cam, 46); cam.rotateZ(0.16); hand(cam, t, 1.3, 1);
      cam.rotateY(whipAmt(t, D, 1, 0));
    } else {
      const k = easeIO((t - CB) / (D - CB));
      look(cam, [lerp(-0.55, -0.35, k), 0.95, lerp(1.4, 0.4, k)], [-0.4, 2.05, -4.4]); setFov(cam, 40 - 6 * sr(t, SNAP, SNAP + 0.06)); cam.rotateZ(-0.14); hand(cam, t, 1, 3);
    }
  }, fx: t => fxBase(t, D, 1, 0, { flash: 0.3 * fl(t, SNAP, 0.1), flashCol: '#b8ffb0', shake: 5 * decay(t, SNAP, 8) }), bloom: BLOOM };
}

// y208: chorus "Like... subscribe..." — faces on the glass, cracks, doors burst (slow-mo), comic pile-up
function y208() {
  const D = DUR['208'];
  const { scene, doors, crowd, og } = storefront();
  const defs = [[makeDad, {}, -2.2, -3.55], [makeMailman, {}, -0.55, -3.5], [makeTeacher, {}, 0.65, -3.55], [makeBarber, {}, 2.1, -3.6], [makeMom, {}, -1.4, -4.4], [makeDriver, {}, 1.4, -4.5],
    [makeKid, { shirt: 0xff8a3d, pants: 0x2a2a3a, hairColor: 0x5a3a1a, seed: 23 }, 0.0, -4.7]];
  const Zs = defs.map(([fn, o, x, z], i) => { const R = zombie(fn, o); at(R.root, x, 0, z, 0, 0, 0); scene.add(R.root); return { R, x, z, back: z < -4 }; });
  const cracks = new THREE.Group(); const cm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }); const r = rng(12);
  for (const cx of [-0.5, 0.55]) for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 + r() * 0.3, L = 0.3 + r() * 0.7; const b = new THREE.Mesh(new THREE.BoxGeometry(0.016, L, 0.01), cm); b.position.set(cx + Math.cos(a) * L / 2, 1.55 + Math.sin(a) * L / 2, -2.95); b.rotation.z = a - Math.PI / 2; cracks.add(b); }
  scene.add(cracks);
  const shards = []; const sm = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.6, metalness: 0.3, roughness: 0.05 });
  for (let i = 0; i < 34; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.08 + r() * 0.12, 0.08 + r() * 0.15, 0.01), sm); s.castShadow = false; s.visible = false; scene.add(s); shards.push({ s, p: V((r() - 0.5) * 2.4, 0.4 + r() * 2.4, -2.95), v: V((r() - 0.5) * 2.5, r() * 2.5, 1.5 + r() * 3.5), w: V(r() * 9, r() * 9, r() * 9) }); }
  const cam = camera(46);
  const BR = 1.85, CB = 0.95;
  const warp = t => t < BR ? t : t < BR + 0.3 ? BR + (t - BR) * 0.35 : BR + 0.105 + (t - BR - 0.3) * 1.25;
  return { scene, camera: cam, update(t) {
    const w = warp(t);
    crowd.forEach(({ g, eyes, ph }) => { eyes.forEach(e => e.scale.setScalar(1)); g.rotation.z = Math.sin(t * 3 + ph) * 0.06; });
    const brk = sr(w, BR, BR + 0.35);
    Zs.forEach(({ R, x, z, back }, i) => {
      idle(R, w + i, { amp: 0.2, blink: false });
      const push = Math.sin(w * 7 + i * 1.3) * 0.5 + 0.5;
      const go = w > BR ? easeOut((w - BR) / 0.7) : 0;
      const fall = sr(w, BR + 0.22 + (back ? 0.14 : 0) + (i % 3) * 0.03, BR + 0.5 + (back ? 0.14 : 0) + (i % 3) * 0.03);
      R.root.position.set(x * (1 - 0.4 * go) + Math.sin(w * 4 + i) * 0.04, back ? 0.55 * fall : 0.02 * fall, z + push * 0.09 + go * (back ? 2.2 : 1.6));
      R.rig.rotation.set(0.12 + 0.06 * push + fall * 1.45, 0, Math.sin(w * 2.6 + i * 1.9) * 0.08 * (1 - fall));
      if (w < BR) { R.armL.rotation.set(-1.55 + Math.sin(w * 7 + i) * 0.12, 0, 0.15); R.armR.rotation.set(-1.6 + Math.sin(w * 7 + i + 1) * 0.12, 0, -0.15); }
      else { R.armL.rotation.set(-2.8 + Math.sin(w * 20 + i) * 0.4, 0, 0.6); R.armR.rotation.set(-2.8 + Math.sin(w * 20 + i + 2) * 0.4, 0, -0.6); R.legL.rotation.x = 0.5 * fall; R.legR.rotation.x = -0.3 * fall; }
      R.head.rotation.z = 0.2 * Math.sin(w * 2.2 + i * 1.7) + 0.08 * Math.sin(w * 6 + i);
      if (w < BR + 0.1) zface(R, w + i, lip('208', t - i * 0.03, 'Z'), { open: 0.4, headX: Math.sin(w * 4 + i * 2) * 0.12 });
      else { emote(R.F, { surprised: 1 }, { pupS: 0.45, tongueOn: 0 }); apply(R.F, t, { blink: false }); glowEyes(R, 1); }
    });
    cracks.visible = w > 0.95; cracks.scale.setScalar(sr(w, 0.95, 1.8) * 0.9 + 0.1 + brk);
    const rattle = sr(w, 1.0, 1.85);
    doors.forEach((d, i) => { const s = i ? 1 : -1; d.position.set(s * 0.67 + Math.sin(w * 45 + i) * 0.012 * rattle * (1 - brk), 0.07, -3 + brk * 0.9); d.rotation.x = brk * 1.45; d.rotation.z = brk * s * 0.25; d.visible = brk < 0.98; });
    shards.forEach(({ s, p, v, w: wr }) => { const u = w - BR; s.visible = u > 0; if (u > 0) { s.position.set(p.x + v.x * u, Math.max(0.02, p.y + v.y * u - 4.9 * u * u), p.z + v.z * u); s.rotation.set(wr.x * u, wr.y * u, wr.z * u); } });
    og.intensity = 8 + 4 * Math.sin(t * 7) + 10 * pulse(t, BR, 0.3);
    if (t < CB) { // A: faces mashed on the glass
      const k = easeIO(t / CB);
      look(cam, [lerp(0.5, 0.25, k), 1.7, lerp(-0.4, -0.8, k)], [-0.25, 2.05, -3.6]); setFov(cam, 50); cam.rotateZ(0.1); hand(cam, t, 1.8, 2);
    } else if (t < BR) { // B: wide low dutch, cracks spreading
      const k = easeIO((t - CB) / (BR - CB));
      look(cam, [lerp(0.6, 0.2, k), 0.8, lerp(3.7, 3.2, k)], [0, 1.85, -3.5]); setFov(cam, 46); cam.rotateZ(0.13); hand(cam, t, 1.2, 4);
    } else { // C: burst, slow-mo, pile-up
      const k = easeIO((t - BR) / (D - BR));
      look(cam, [0.5, 0.8, lerp(2.8, 3.3, k)], [0, 1.0, -2.0]); setFov(cam, lerp(64, 46, easeOut((t - BR) / 0.12))); cam.rotateZ(-0.09);
    }
  }, fx: t => fxBase(t, D, 0, 0, { flash: 0.95 * fl(t, BR, 0.12), shake: (t < BR ? 5 * sr(t, 1.0, 1.85) : 0) + 18 * decay(t, BR, 4.5) }), bloom: BLOOM };
}

// y209: Zoey swaggers in — "Step aside. I'm the bowling champ of our block." — orbit, melon spin, shades flip
function y209() {
  const D = DUR['209'];
  const { scene, tubes } = market();
  const Z = person(makeZoey); scene.add(Z.root);
  const T = person(makeTobi); scene.add(T.root);
  scene.add(at(box(1.0, 0.7, 0.8, 0x8a5a2a, { r: 0.04 }), 1.15, 0.35, -0.5)); // crate
  const pile = [[0.95, -0.4], [1.35, -0.65], [1.3, -0.25]].map(([x, z]) => { const m = watermelon(0.27); at(m, x, 0.94, z, 0, x * 3, 0.3); scene.add(m); return m; });
  const M = watermelon(0.3); scene.add(M);
  const ff = faceFill(scene, 0xc8d8ff, 3);
  const cam = camera(40);
  const CB = 1.15, PICK = 1.2, SPIN = 1.55, SHADES = 1.76;
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    // Zoey: swagger walk in, then plant
    const wk = clamp(t / 1.0), walking = t < 1.0;
    Z.root.position.set(lerp(-0.3, 0.3, easeOut(wk)), 0, lerp(-1.6, 0.05, easeOut(wk)));
    idle(Z, t, { amp: 0.4, blink: false }); alive(Z, t, 0.8, walking ? Math.sin(t * 7) * 0.09 : 0.04 * Math.sin(t * 2.2));
    if (walking) { runCycle(Z, t, 7, 0.45); Z.rig.rotation.x = 0.0; Z.root.position.y = Math.abs(Math.sin(t * 7)) * 0.05; }
    Z.root.rotation.y = walking ? -0.15 + Math.sin(t * 3.5) * 0.12 : lerp(-0.25, -0.1, sr(t, 1.0, 1.4));
    const sweep = pulse(t, 0.3, 0.55);
    Z.armL.rotation.set(-1.3 * sweep + (walking ? Math.sin(t * 7) * 0.4 : 0), 0, -1.1 * sweep);
    // melon: pick up, spin on a finger, catch and cradle
    const pick = sr(t, PICK, PICK + 0.28), spin = sr(t, SPIN, SPIN + 0.15) * (1 - sr(t, 2.45, 2.6));
    Z.armR.rotation.set(lerp(lerp(walking ? -Math.sin(t * 7) * 0.4 : -0.2, -1.3, pick), -3.0, spin), 0, -0.15);
    if (t > 2.5) Z.armR.rotation.set(lerp(-3.0, -1.1, sr(t, 2.45, 2.65)), 0, -0.15);
    const hp = handPos(Z, 'R'); const src = pile[0].position.clone().add(V(-0.15, 0.3, 0.1));
    M.position.lerpVectors(src, hp.clone().add(V(0.0, -0.05, 0.25)), pick);
    if (spin > 0) { M.position.lerp(hp.clone().add(V(0, 0.33, 0)), spin); M.position.y += 0.08 * Math.abs(Math.sin(t * 9)); }
    M.rotation.set(0.2 * spin, t * (0.3 + 16 * spin), 0);
    const nod = pulse(t, SHADES - 0.05, 0.28);
    const sh = sr(t, SHADES, SHADES + 0.1);
    const p = emote(Z.F, { cool: 0.5 + 0.4 * sh, calm: 0.3 * (1 - sh), joy: 0.2 }, { shades: sh, tongueOn: 0, lookX: lerp(-0.5, 0, sr(t, 0.9, 1.3)) });
    pop(p, t, 0.3, 0.8); pop(p, t, SHADES - 0.25, 1.0);
    talk(Z.F, lip('209', t, 'Y'), 1); apply(Z.F, t, { headX: -0.05 + breathX(Z, t) + 0.22 * nod, shadesDrop: 0.4 * pulse(t, SHADES + 0.08, 0.2) });
    // Tobi: shoved aside (stumble), shrug, then grins
    const shove = sr(t, 0.5, 0.8);
    T.root.position.set(lerp(-1.0, -1.65, shove), 0.16 * pulse(t, 0.5, 0.3), lerp(-0.6, -1.0, shove)); T.root.rotation.y = 0.6;
    idle(T, t + 2, { amp: 0.4, blink: false }); alive(T, t + 2, 0.8, 0.25 * pulse(t, 0.5, 0.4));
    T.armL.rotation.set(-2.4 * pulse(t, 0.5, 0.45) - 0.5, 0, -0.6 * sr(t, 1.0, 1.3)); T.armR.rotation.set(-2.4 * pulse(t, 0.52, 0.45) - 0.5, 0, 0.6 * sr(t, 1.0, 1.3));
    const tp = emote(T.F, t < 1.9 ? { surprised: 0.7, fear: 0.3 } : { joy: 0.8, happy: 0.2 }, { shades: 0, lookX: 0.6, tongueOn: 0 }); pop(tp, t, 0.5, 1.2); pop(tp, t, 1.95, 0.8);
    apply(T.F, t, { headX: breathX(T, t) });
    const zc = Z.root.position;
    ff.position.set(zc.x + 0.4, 2.3, zc.z + 2.0);
    if (t < CB) {
      const k = easeIO(t / CB);
      look(cam, [lerp(1.0, 0.7, k), 0.7, lerp(4.4, 3.6, k)], [0.1, 1.55, lerp(-0.9, -0.3, k)]); setFov(cam, 40); hand(cam, t, 1.2, 1);
    } else { // orbit around Zoey
      const k = easeIO((t - CB) / (D - CB)); const a = lerp(-0.75, 0.55, k), rr = lerp(2.9, 2.35, k);
      look(cam, [zc.x + Math.sin(a) * rr, lerp(1.15, 1.35, k), zc.z + Math.cos(a) * rr], [zc.x, lerp(1.7, 1.9, spin), zc.z]); setFov(cam, 40); hand(cam, t, 0.8, 3);
    }
  }, fx: t => fxBase(t, D, 0, 0, { flash: 0.3 * fl(t, SHADES + 0.08, 0.1), flashCol: '#fff6d0' }), bloom: BLOOM };
}

// y210: STRIKE! — low lunge release, slow-mo roll ramping fast, impact crash-zoom, zombies fly
function y210() {
  const D = DUR['210'];
  const { scene, tubes } = market();
  const Z = person(makeZoey); at(Z.root, 0, 0, 2.6, 0, Math.PI, 0); scene.add(Z.root);
  const M = watermelon(0.3); scene.add(M);
  const fns = [[makeDad, {}], [makeBarber, {}], [makeDriver, {}], [makeMom, {}], [makeMailman, {}], [makeTeacher, {}]];
  const pos = [[0, -5.5], [-0.42, -6.1], [0.42, -6.1], [-0.84, -6.7], [0, -6.7], [0.84, -6.7]];
  const r = rng(41);
  const Zs = fns.map(([fn, o], i) => { const R = zombie(fn, o); R.root.scale.setScalar(0.62); at(R.root, pos[i][0], 0, pos[i][1], 0, 0, 0); scene.add(R.root); return { R, p0: V(pos[i][0], 0, pos[i][1]), v: V((pos[i][0] || (r() - 0.5)) * 3.4 + (r() - 0.5), 4.6 + r() * 2.4, -1.5 - r() * 2), w: V((r() - 0.5) * 16, (r() - 0.5) * 12, (r() - 0.5) * 16), d: Math.abs(pos[i][0]) * 0.06 + (-5.5 - pos[i][1]) * 0.08 }; });
  const stars = []; for (let i = 0; i < 16; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), glow(0xffe14a, 3)); s.visible = false; scene.add(s); stars.push({ s, a: i / 16 * Math.PI * 2, v: 1.5 + r() * 2 }); }
  const SL = speedLines(scene, 26);
  const ff = faceFill(scene, 0xc8d8ff, 3.5); ff.position.set(0.9, 2.3, 1.0);
  const HIT = 0.66, REL = 0.24, CB = 0.3, CC = 0.62;
  const prog = t => { if (t < REL) return 0; const s = (t - REL) / (HIT - REL); return s < 0.55 ? 0.3 * s / 0.55 : 0.3 + 0.7 * (s - 0.55) / 0.45; };
  const cam = camera(44);
  return { scene, camera: cam, update(t) {
    flicker(tubes, t);
    // Zoey bowling lunge
    idle(Z, t, { amp: 0.2, blink: false }); alive(Z, t, 0.4);
    const sw = sr(t, 0, 0.14), fw = sr(t, 0.14, 0.24);
    Z.armR.rotation.set(lerp(lerp(-0.3, 1.1, sw), -1.0, fw), 0, -0.1);
    Z.armL.rotation.set(-0.6, 0, 0.9 * fw);
    Z.legL.rotation.x = -0.9 * fw; Z.legR.rotation.x = 0.7 * fw; Z.rig.rotation.x = 0.4 * fw; Z.root.position.y = -0.12 * fw;
    squash(Z, 0.1 * fw);
    emote(Z.F, { cool: 0.7, angry: 0.3 }, { shades: 1, tongueOn: 0 }); apply(Z.F, t, { headX: 0.1 });
    // melon
    let mz;
    if (t < REL) { const hp = handPos(Z, 'R'); M.position.copy(hp).add(V(0, -0.1, -0.15)); mz = M.position.z; }
    else { mz = lerp(2.2, -5.2, clamp(prog(t))) - (t > HIT ? (t - HIT) * 3 : 0); M.position.set(Math.sin(t * 3) * 0.05, 0.28, mz); }
    M.rotation.x = -(2.2 - mz) / 0.3;
    Zs.forEach(({ R, p0, v, w, d }, i) => {
      const tt = t - HIT - d;
      if (tt <= 0) {
        idle(R, t + i, { amp: 0.3, blink: false }); R.root.position.copy(p0); R.root.rotation.set(0, 0, Math.sin(t * 4 + i * 1.7) * 0.08);
        const n = sr(t, 0.35 + i * 0.02, 0.5);
        R.armL.rotation.set(lerp(-1.4, -2.6, n), 0, 0.1 + 0.5 * n); R.armR.rotation.set(lerp(-1.4, -2.6, n), 0, -0.1 - 0.5 * n);
        if (n > 0) { emote(R.F, { surprised: 1 }, { pupS: 0.45, tongueOn: 0 }); apply(R.F, t, { blink: false, headX: 0.1 }); glowEyes(R, 1); }
        else zface(R, t + i, null, { open: 0.35, headX: 0.1 });
      } else {
        R.root.position.set(p0.x + v.x * tt, Math.max(0, v.y * tt - 9 * tt * tt), p0.z + v.z * tt);
        R.root.rotation.set(w.x * tt, w.y * tt, w.z * tt);
        R.armL.rotation.set(-2.8, 0, 0.6); R.armR.rotation.set(-2.8, 0, -0.6); R.legL.rotation.x = 0.6; R.legR.rotation.x = -0.6;
        emote(R.F, { surprised: 1 }, { pupS: 0.45 }); apply(R.F, t, { blink: false }); glowEyes(R, 1);
      }
    });
    stars.forEach(({ s, a, v }) => { const tt = t - HIT; s.visible = tt > 0 && tt < 0.8; s.position.set(Math.cos(a) * v * tt, 1.2 + Math.sin(a) * v * tt, -5.6); });
    SL(t, mz - 1, t > REL && t < HIT ? 0.8 : 0, 12);
    if (t < CB) { // A: low side angle on the release
      look(cam, [lerp(1.25, 1.1, t / CB), 1.05, lerp(-0.9, -0.7, t / CB)], [-0.1, 1.15, 2.5]); setFov(cam, 50); cam.rotateZ(-0.08); hand(cam, t, 1.5, 2);
    } else if (t < CC) { // B: floor-level tracking behind the melon
      look(cam, [0.4, 0.32, mz + 1.5], [0, 0.5, mz - 3]); setFov(cam, 52); cam.rotateZ(0.07);
    } else { // C: impact
      const k = easeIO((t - CC) / (D - CC));
      look(cam, [0.2, lerp(0.9, 1.1, k), lerp(-2.1, -2.6, k)], [0, 1.4, -6]); setFov(cam, lerp(72, 44, easeOut((t - CC) / 0.1)));
      cam.rotateY(whipAmt(t, D, 0, 1));
    }
  }, fx: t => fxBase(t, D, 0, 1, { mb: t > 0.45 && t < CC ? 0.035 : 0, flash: fl(t, HIT, 0.12), shake: 20 * decay(t, HIT, 4.5) }), bloom: BLOOM };
}

// y211: "But then we saw where the video was coming from." — faces turn up, then a clean crane up to the tower
function y211() {
  const D = DUR['211'];
  const { scene, lamps } = nightStreet({ lampZ: [-6, -14] }); lamps.forEach(l => lampSet(l, 0.15));
  scene.fog.near = 14; scene.fog.far = 70;
  const TH = townHall(scene);
  const T = person(makeTobi); at(T.root, -0.45, 0, 0.6, 0, 0, 0); scene.add(T.root);
  const Z = person(makeZoey); at(Z.root, 0.55, 0, 0.45, 0, 0, 0); scene.add(Z.root);
  const pl = new THREE.PointLight(0x9a5cff, 5, 8, 1.4); pl.position.set(0, 4.5, 2.8); scene.add(pl);
  const ff = faceFill(scene, 0xc8d0ff, 2); ff.position.set(0, 2.2, 3);
  const cam = camera(40);
  const CB = 1.0;
  return { scene, camera: cam, update(t) {
    TH.update(t);
    const vis = t < CB; T.root.visible = Z.root.visible = vis;
    pl.intensity = 4 + 2.5 * Math.sin(t * 6);
    const up = sr(t, 0.15, 0.7), sh = sr(t, 0.45, 0.6);
    [T, Z].forEach((R, i) => { idle(R, t + i, { amp: 0.3, blink: false }); alive(R, t + i, 0.8, -0.04 * up); R.armL.rotation.set(-0.5 * sh, 0, 0.3 * sh); R.armR.rotation.set(-0.5 * sh, 0, -0.3 * sh); });
    const tp = emote(T.F, { surprised: 0.3 + 0.4 * sh, fear: 0.3 * sh + 0.4 * (1 - sh) }, { shades: 0, lookY: 0.6 * up, tongueOn: 0 }); pop(tp, t, 0.48, 1.4);
    apply(T.F, t, { headX: -0.4 * up + breathX(T, t) });
    const zp = emote(Z.F, { cool: 0.6 * (1 - sh), calm: 0.4 * (1 - sh), surprised: sh }, { shades: lerp(1, 0.97, sh), lookY: 0.6 * up, tongueOn: 0 }); pop(zp, t, 0.5, 1.2);
    apply(Z.F, t, { headX: -0.4 * up + breathX(Z, t), shadesDrop: 1.6 * sh });
    if (t < CB) { // A: low two-shot from the front, faces lit by the screen
      const k = easeIO(t / CB);
      look(cam, [lerp(0.2, 0.05, k), 1.0, lerp(3.4, 2.9, k)], [0.05, 1.75, 0.5]); setFov(cam, 40); hand(cam, t, 1, 1);
      cam.rotateY(whipAmt(t, D, 1, 0));
    } else { // B: crane up from the street to the screen (kids out of frame)
      const k = easeIO(clamp((t - CB) / (D - CB - 0.1)));
      look(cam, [0.1, lerp(1.8, 3.8, k), lerp(2.5, 3.0, k)], [0, lerp(2.0, 14.5, k), lerp(-8, -38, k)]); setFov(cam, lerp(48, 28, k)); hand(cam, t, 0.5, 5);
    }
  }, fx: t => fxBase(t, D, 1, 0, { flash: 0.25 * fl(t, CB, 0.08), flashCol: '#d8b8ff' }), bloom: { strength: 0.45, threshold: 1.7 } };
}

// y212a: "At midnight, it plays for the whole town." — punch-in on MIDNIGHT, Tobi fear -> resolve, Zoey's shades flip
function y212a() {
  const D = DUR['212a'];
  const { scene, lamps } = nightStreet({ lampZ: [-6, -14] }); lamps.forEach(l => lampSet(l, 0.15));
  scene.fog.near = 14; scene.fog.far = 70;
  const T = person(makeTobi); at(T.root, -0.5, 0, 0, 0, 0.15, 0); scene.add(T.root);
  const Z = person(makeZoey); at(Z.root, 0.55, 0, -0.2, 0, -0.15, 0); scene.add(Z.root);
  const pl = new THREE.PointLight(0x9a5cff, 6, 8, 1.4); pl.position.set(0, 4.5, 2.5); scene.add(pl);
  const gl = new THREE.PointLight(0x7dff6a, 3, 8, 1.4); gl.position.set(0.5, 4, 2.2); scene.add(gl);
  const ff = faceFill(scene, 0xc8d0ff, 2); ff.position.set(0, 2.4, 2.4);
  const cam = camera(40);
  const MID = 0.19, RES = 1.0, CB = 1.3, UP = 1.45, DOWN = 2.15;
  return { scene, camera: cam, update(t) {
    pl.intensity = 5 + 2.5 * Math.sin(t * 6); gl.intensity = 2.5 + 1.5 * Math.sin(t * 6 + 2);
    idle(T, t, { amp: 0.3, blink: false }); alive(T, t, 1); idle(Z, t + 1, { amp: 0.3, blink: false }); alive(Z, t + 1, 0.8);
    const det = sr(t, RES, RES + 0.15);
    T.root.position.y = -0.05 * pulse(t, MID, 0.3);
    squash(T, 0.08 * pulse(t, MID, 0.3) + 0.06 * pulse(t, RES, 0.2));
    T.armL.rotation.set(lerp(-0.3, -1.3, det), 0, lerp(0.15, -0.25, det)); T.armR.rotation.set(lerp(-0.3, -1.3, det) + Math.sin(t * 30) * 0.05 * det, 0, lerp(-0.15, 0.25, det)); // fists up
    const tp = emote(T.F, det > 0.5 ? DET : { fear: 0.7, surprised: 0.3 }, { shades: 0, lookY: 0.4, lookX: 0.1, tongueOn: 0 }); pop(tp, t, MID, 1.3); pop(tp, t, RES, 0.8);
    talk(T.F, lip('212a', t, 'N'), 1); apply(T.F, t, { headX: -0.2 + breathX(T, t) + 0.1 * pulse(t, RES, 0.25) });
    Z.armL.rotation.set(0.25, 0, -0.55); Z.armR.rotation.set(lerp(0.25, -2.7, pulse(t, UP - 0.1, DOWN - UP + 0.25)), 0, lerp(0.55, -0.2, pulse(t, UP - 0.1, DOWN - UP + 0.25))); // hand to the shades
    const shOff = sr(t, UP, UP + 0.1) * (1 - sr(t, DOWN, DOWN + 0.08));
    const zp = emote(Z.F, shOff > 0.5 ? DET : { cool: 0.6, angry: 0.4 }, { shades: 1 - 0.75 * shOff, lookY: 0.4, tongueOn: 0 }); pop(zp, t, UP + 0.05, 1.2);
    if (t > DOWN) zp.smirk = 0.9;
    apply(Z.F, t, { headX: -0.2 + breathX(Z, t) + 0.25 * pulse(t, DOWN - 0.05, 0.3), shadesDrop: 0 });
    if (t < CB) { // A: low hero two-shot, punch on MIDNIGHT
      const k = easeIO(t / CB);
      look(cam, [lerp(0.15, 0.05, k), 1.1, lerp(4.4, 3.7, k)], [0.05, 1.85, 0]); setFov(cam, 40 - 7 * pulse(t, MID, 0.45)); hand(cam, t, 1.2, 1);
    } else { // B: Zoey close, shades up -> snap down, Tobi nods beside her
      const k = easeIO((t - CB) / (D - CB));
      look(cam, [lerp(1.15, 0.9, k), 1.5, lerp(2.2, 1.75, k)], [0.3, 1.78, -0.2]); setFov(cam, 38); cam.rotateZ(-0.08); hand(cam, t, 1, 4);
    }
  }, fx: t => fxBase(t, D, 0, 0, { flash: 0.4 * fl(t, MID, 0.1) + 0.3 * fl(t, DOWN + 0.05, 0.08), flashCol: t < 1 ? '#e8d0ff' : '#fff6d0', shake: 7 * decay(t, MID, 7) }), bloom: { strength: 0.42, threshold: 1.7 } };
}

// y212b: "Ten minutes to go." — tower clock 23:49 -> 23:50, crash zoom on the tick (freeze + TO BE CONTINUED in the edit)
function y212b() {
  const D = DUR['212b'];
  const scene = base('#05030e', '#1a0c30', 0x0a0618, 20, 60);
  lights(scene, { key: 0x9ab8ff, keyI: 1.0, keyPos: [-4, 30, 8], target: [0, 16, -38], sky: 0x4a64b0, ground: 0x161a34, hemiI: 0.6, rim: 0xcfe0ff, rimI: 1.5, rimPos: [3, 25, -45], shadow: 20 });
  const TH = townHall(scene);
  const cam = camera(34);
  const TICK = 0.35;
  return { scene, camera: cam, update(t) {
    TH.update(t);
    const tick = t < TICK ? 49 : 50, wob = t > TICK ? Math.sin((t - TICK) * 40) * 0.08 * Math.exp(-(t - TICK) * 7) : 0;
    TH.ck.draw(tick, { wob });
    const k = easeOut(t / D);
    look(cam, [0, lerp(15.2, 16.3, k), lerp(-21.5, -26.5, k)], [0, lerp(15.6, 16.7, k), -36.4]);
    setFov(cam, t < TICK ? 34 : lerp(26, 30, easeOut((t - TICK) / 0.6)));
  }, fx: t => fxBase(t, D, 0, 0, { flash: 0.45 * fl(t, TICK, 0.1), flashCol: '#ff4a5a', shake: 9 * decay(t, TICK, 7) }), bloom: { strength: 0.45, threshold: 1.7 } };
}

export const Y2 = { y201, y202, y203, y204, y205, y206, y207, y208, y209, y210, y211, y212a, y212b };
