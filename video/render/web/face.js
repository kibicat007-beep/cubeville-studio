// Face rig v2: emotions from the Tobi model sheet + lip-sync mouth.
// upgradeFace(R) works on makePerson() characters and on makeToaster().
// Each frame: emote(F, {happy:1}) or emote(F, {scared:.7, surprised:.3}), then talk(F, lipFrame) optional, then apply(F, t).
import { THREE, at, box, sph, mat, noShadow, clamp, lerp } from './lib.js';

// parameter vector; every preset is a partial override of NEUTRAL
const NEUTRAL = {
  brY: 0, brIn: 0, brAsym: 0, eyeS: 1, lid: 0.12, lidL: 0, lidR: 0, pupS: 1, lookX: 0, lookY: 0, squint: 0,
  smile: 0.45, open: 0.08, round: 0, wide: 1, smirk: 0, grit: 0, tongue: 0,
  hearts: 0, shades: 0, tears: 0, sweat: 0, blush: 0.25, tongueOn: 1,
};
export const EMO = {
  neutral: {},
  happy: { smile: 1, open: 0.45, eyeS: 1.05, brY: 0.03, blush: 0.6, lid: 0.05 },
  laugh: { squint: 1, smile: 1, open: 0.95, brY: 0.06, blush: 0.9 },
  surprised: { eyeS: 1.3, lid: 0, pupS: 0.7, brY: 0.11, brIn: 0.25, smile: 0, open: 0.7, round: 0.85 },
  wink: { smile: 0.95, open: 0.35, tongue: 1, lidR: 1, brAsym: 0.5, blush: 0.6 },
  angry: { brY: -0.07, brIn: -1.25, lid: 0.22, smile: -0.7, open: 0.55, wide: 1.1, grit: 1, pupS: 0.75, blush: 0.7 },
  cool: { shades: 1, smile: 0.55, smirk: 0.8, open: 0.04, brY: 0.02, brAsym: 0.3 },
  cry: { brIn: 1, brY: 0.04, lid: 0.32, tears: 1, smile: -0.9, open: 0.5, lookY: -0.3 },
  scared: { eyeS: 1.35, lid: 0, pupS: 0.5, brIn: 0.9, brY: 0.1, smile: -0.45, open: 1, round: 0.35, sweat: 1, blush: 0 },
  love: { hearts: 1, smile: 1, open: 0.6, blush: 1, brY: 0.05 },
  thinking: { lookX: 0.55, lookY: 0.6, brAsym: 0.8, brIn: 0.15, smile: 0.25, open: 0, smirk: 0.6, lid: 0.2 },
  suspicious: { lid: 0.5, brIn: -0.55, brAsym: 0.6, smile: -0.1, open: 0.02, lookX: -0.4, smirk: -0.3 },
  idea: { eyeS: 1.22, pupS: 0.8, brY: 0.12, smile: 1, open: 0.7, lid: 0, blush: 0.5 },
  // base reactions, combine with { tongueOn: 0 } (no tongue) or { tongueOn: 1 } (tongue visible / out)
  joy: { smile: 1, open: 0.7, eyeS: 1.08, brY: 0.05, blush: 0.7, lid: 0 },
  sad: { brIn: 1, brY: 0.03, lid: 0.35, smile: -1.1, open: 0.04, lookY: -0.35, blush: 0.1, pupS: 1.1 },
  fear: { eyeS: 1.35, lid: 0, pupS: 0.5, brIn: 0.9, brY: 0.1, smile: -0.5, open: 0.8, round: 0.3, sweat: 1, blush: 0 },
  calm: { smile: 0.4, open: 0.02, lid: 0.42, brY: 0.0, blush: 0.35, smirk: 0.1 },
  guilty: { lid: 0.3, lookX: -0.7, lookY: -0.2, brIn: 0.7, smile: 0.1, smirk: 0.5, open: 0.05, sweat: 1 },
};

function heartGeo(s) {
  const h = new THREE.Shape();
  h.moveTo(0, -0.9 * s);
  h.bezierCurveTo(-1.4 * s, -0.1 * s, -0.9 * s, 0.95 * s, 0, 0.35 * s);
  h.bezierCurveTo(0.9 * s, 0.95 * s, 1.4 * s, -0.1 * s, 0, -0.9 * s);
  return new THREE.ExtrudeGeometry(h, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2 });
}

export function upgradeFace(R, o = {}) {
  const toaster = !R.P;
  const hs = R.P?.hs ?? 1;
  const C = {
    eyeR: toaster ? 0.17 : hs * 0.12,
    mw: toaster ? 0.42 : hs * R.P.mouthW,
    fz: toaster ? 0.39 : R.fz,
    lidColor: toaster ? 0x8e94a0 : new THREE.Color(R.P.skin).multiplyScalar(0.93).getHex(),
    parent: toaster ? R.rig : R.head,
    ...o,
  };
  const F = { R, C, toaster, p: { ...NEUTRAL }, blinkSeed: R.P?.seed ?? 3 };
  // hide old mouths, build a new one at the same place
  const mpos = R.mouth.position.clone();
  R.mouth.visible = false; if (R.mouthO) R.mouthO.visible = false; R.mouthO = null;
  const mg = new THREE.Group(); mg.position.copy(mpos); mg.position.z += 0.004; C.parent.add(mg); F.mg = mg;
  F.cav = new THREE.Mesh(new THREE.BufferGeometry(), mat(0x3e0c18, { roughness: 0.55 })); mg.add(F.cav);
  F.teethT = new THREE.Mesh(new THREE.BufferGeometry(), mat(0xffffff, { roughness: 0.3 })); mg.add(F.teethT);
  F.teethB = new THREE.Mesh(new THREE.BufferGeometry(), mat(0xf4f4f4, { roughness: 0.3 })); mg.add(F.teethB);
  F.tongue = sph(C.mw * 0.2, mat(0xff6f86, { roughness: 0.45 }), 16); mg.add(F.tongue);
  noShadow(mg);
  // brows: remember rest pose
  R.brows.forEach(b => { b.scale.set(1.1, 1.5, 1.2); b.position.z += 0.01; if (!toaster) { b.material = b.material.clone(); b.material.color.multiplyScalar(0.62); if (R.glasses) b.position.y -= 0.025; } });
  F.brow0 = R.brows.map(b => ({ y: b.position.y, rz: b.rotation.z }));
  // eyelids (upper + lower) inside each eye group, so squash/visibility follow the eye
  const lidM = mat(C.lidColor, { roughness: 0.55 });
  F.lids = R.eyes.map(e => {
    const up = new THREE.Mesh(new THREE.SphereGeometry(C.eyeR * 1.07, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM);
    const lo = new THREE.Mesh(new THREE.SphereGeometry(C.eyeR * 1.06, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM);
    lo.rotation.z = Math.PI;
    const lash = new THREE.Mesh(new THREE.TorusGeometry(C.eyeR * 1.07, C.eyeR * 0.07, 6, 24, Math.PI), mat(0x2a1a1a));
    lash.rotation.x = Math.PI / 2; up.add(lash);
    const wrap = new THREE.Group(); wrap.scale.z = 0.8; wrap.add(up, lo); e.g.add(wrap); noShadow(wrap);
    return { up, lo };
  });
  // squint arcs (^^) — reuse R.happy if present, else make
  if (!R.happy?.length) {
    R.happy = R.eyes.map(e => { const h = new THREE.Mesh(new THREE.TorusGeometry(C.eyeR * 0.75, C.eyeR * 0.17, 8, 20, Math.PI), mat(0x1a1a1a)); h.position.copy(e.g.position); h.position.z += 0.03; h.visible = false; C.parent.add(h); return h; });
  }
  // hearts
  const hm = mat(0xff2d5a, { emissive: 0xff2d5a, emissiveIntensity: 0.35, roughness: 0.3 });
  F.hearts = R.eyes.map(e => { const h = new THREE.Mesh(heartGeo(C.eyeR * 0.95), hm); h.position.copy(e.g.position); h.position.z += C.eyeR * 0.5; C.parent.add(h); return h; });
  // sunglasses
  const sg = new THREE.Group(); const sm = mat(0x0b0b10, { roughness: 0.15, metalness: 0.4 });
  R.eyes.forEach(e => { const l = at(box(C.eyeR * 2.9, C.eyeR * 1.9, 0.05, sm, { r: C.eyeR * 0.5 }), e.g.position.x, e.g.position.y, 0); sg.add(l);
    sg.add(at(box(C.eyeR * 0.8, C.eyeR * 0.25, 0.02, mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }), { r: 0.01 }), e.g.position.x - C.eyeR * 0.6, e.g.position.y + C.eyeR * 0.45, 0.03, 0, 0, 0.5)); });
  sg.add(at(box(Math.abs(R.eyes[1].g.position.x - R.eyes[0].g.position.x) * 0.6, C.eyeR * 0.3, 0.04, sm, { r: 0.02 }), 0, R.eyes[0].g.position.y + C.eyeR * 0.5, 0));
  sg.position.z = C.fz + (R.glasses ? 0.13 : 0.08); C.parent.add(sg); F.shades = sg; F.shadesY0 = 0;
  // tears, sweat, blush
  const wm = mat(0x8fd8ff, { roughness: 0.05, emissive: 0x3a90c8, emissiveIntensity: 0.3 });
  F.tearDrops = []; R.eyes.forEach((e, i) => { for (let k = 0; k < 3; k++) { const d = sph(C.eyeR * 0.28, wm, 12); d.scale.set(1, 1.35, 0.8); C.parent.add(d); F.tearDrops.push({ d, e, k, s: i ? 1 : -1 }); } });
  F.sweatD = sph(C.eyeR * 0.42, wm, 14); F.sweatD.scale.set(1, 1.4, 0.8); C.parent.add(F.sweatD);
  const bm = mat(0xff7f8f, { roughness: 0.8, transparent: true, opacity: 0.0, emissive: 0xff5f70, emissiveIntensity: 0.1 });
  F.blushM = bm;
  F.blushes = R.eyes.map(e => { const b = sph(C.eyeR * 0.75, bm, 16); b.scale.set(1.25, 0.7, 0.3); at(b, e.g.position.x * 1.45, e.g.position.y - C.eyeR * 1.6, C.fz + 0.005); C.parent.add(b); return b; });
  noShadow(sg);
  F.lastGeo = [];
  return F;
}

// blend presets: emote(F, {happy:1}) or {laugh:.6, love:.4}; extra numeric overrides via o
export function emote(F, weights, o = {}) {
  const p = { ...NEUTRAL }; let tot = 0;
  for (const k in weights) tot += weights[k];
  if (tot > 0) for (const key in NEUTRAL) {
    let v = 0; for (const k in weights) v += (EMO[k][key] ?? NEUTRAL[key]) * weights[k];
    p[key] = v / tot;
  }
  Object.assign(p, o); F.p = p; return p;
}

// add lip-sync on top of the current emotion; lf = {o,r,w} frame, gain = how much the face is "speaking"
export function talk(F, lf, gain = 1) {
  if (!lf) return;
  const p = F.p, o = lf.o * gain;
  p.open = clamp(Math.max(p.open * (1 - 0.6 * gain), 0.05) + o * 1.05, 0, 1.15);
  p.round = lerp(p.round, lf.r, gain * 0.85);
  p.wide = lerp(p.wide, 0.75 + 0.35 * lf.w, gain);
  p.grit *= 1 - gain * 0.5;
  F.talkAmp = (lf.a ?? lf.o) * gain;
}

function curveMouth(hw, cy, topC, botC, n = 18) {
  // closed shape: top edge (quadratic, right->left), bottom edge (left->right)
  const pts = [];
  for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(hw, -hw, u); pts.push([x, cy + (topC - cy) * 4 * u * (1 - u)]); }
  for (let i = 1; i < n; i++) { const u = i / n, x = lerp(-hw, hw, u); pts.push([x, cy + (botC - cy) * 4 * u * (1 - u)]); }
  return pts;
}
function shapeGeo(pts, depth = 0.025) {
  const s = new THREE.Shape(); s.moveTo(...pts[0]); pts.slice(1).forEach(q => s.lineTo(...q)); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: 4 });
}
function setGeo(mesh, g) { mesh.geometry.dispose(); mesh.geometry = g; }

export function blinkAt(t, seed) {
  const period = 2.9 + (seed % 4) * 0.37; const ph = (t + seed * 0.61) % period;
  return ph < 0.16 ? Math.sin(ph / 0.16 * Math.PI) : 0;
}

export function apply(F, t, o = {}) {
  const { R, C, p } = F; const eR = C.eyeR;
  // ---- eyes
  const sq = p.squint > 0.5, hearts = p.hearts > 0.5;
  R.eyes.forEach((e, i) => {
    e.g.visible = !sq && !hearts;
    e.g.scale.set(1 + (p.eyeS - 1) * 0.7, p.eyeS, 1);
    e.pupil.scale.setScalar(p.pupS); e.pupil.position.z = eR * (0.44 + 0.22 * (1 - p.pupS));
    e.pupil.position.x = p.lookX * eR * 0.42; e.pupil.position.y = p.lookY * eR * 0.38;
  });
  R.happy?.forEach(h => { h.visible = sq; });
  const blink = o.blink === false ? 0 : blinkAt(t, F.blinkSeed);
  F.lids.forEach((L, i) => {
    const c = clamp(Math.max(p.lid + (i ? p.lidR : p.lidL), blink));
    L.up.rotation.x = lerp(-1.45, 1.52, c);  // -1.45 tucked back, ~1.5 fully shut
    L.lo.rotation.x = lerp(1.4, -0.55, clamp(p.squint * 0.6 + (p.lid > 0.3 ? 0.3 : 0)));
  });
  // ---- brows
  R.brows.forEach((b, i) => {
    const s = i ? 1 : -1, b0 = F.brow0[i];
    const asym = p.brAsym * (i ? 1 : -0.4);
    b.position.y = b0.y + (p.brY + asym * 0.06) * (F.toaster ? 1.2 : 1) - (p.brIn < 0 ? -p.brIn * 0.02 : 0);
    b.rotation.z = b0.rz * (1 - Math.abs(p.brIn)) - s * p.brIn * 0.42;
  });
  // ---- mouth
  const w = C.mw * (p.wide) * (1 - 0.42 * p.round) * (1 + 0.1 * p.smile);
  const hw = w / 2, U = C.mw * 0.3;
  const open = clamp(p.open, 0, 1.2);
  const cy = p.smile * U * (p.smile < 0 ? 0.6 : 0.32);
  const h = U * (0.06 + open * (1.25 + p.round * 0.5));
  const topC = -open * U * 0.12 + (p.round * open * U * 0.4);
  const botC = cy - Math.max(0, p.smile) * U * 0.45 * (1 - open * 0.3) - h;
  const pts = curveMouth(hw, cy, topC, botC);
  setGeo(F.cav, shapeGeo(pts));
  F.mg.rotation.z = p.smirk * 0.16; F.mg.position.x = p.smirk * C.mw * 0.08;
  // teeth: strip under the top edge, and bottom strip when gritting
  const th = Math.min(U * 0.32, h * 0.38) * (1 - p.round * 0.6);
  const showT = open > 0.12 || p.grit > 0.5;
  F.teethT.visible = showT;
  if (showT) {
    const n = 12, tp = [];
    for (let k = 0; k <= n; k++) { const u = k / n; tp.push([lerp(hw * 0.82, -hw * 0.82, u), cy + (topC - cy) * 4 * u * (1 - u) - 0.004]); }
    for (let k = n; k >= 0; k--) { const u = k / n; tp.push([lerp(hw * 0.82, -hw * 0.82, u), cy + (topC - cy) * 4 * u * (1 - u) - th]); }
    tp.reverse(); setGeo(F.teethT, shapeGeo(tp, 0.03));
  }
  F.teethB.visible = p.grit > 0.5;
  if (F.teethB.visible) {
    const n = 12, bp = [];
    for (let k = 0; k <= n; k++) { const u = k / n; bp.push([lerp(-hw * 0.8, hw * 0.8, u), cy + (botC - cy) * 4 * u * (1 - u) + 0.004]); }
    for (let k = n; k >= 0; k--) { const u = k / n; bp.push([lerp(-hw * 0.8, hw * 0.8, u), cy + (botC - cy) * 4 * u * (1 - u) + th * 0.9]); }
    setGeo(F.teethB, shapeGeo(bp, 0.03));
  }
  const tg = p.tongue;
  F.tongue.visible = p.tongueOn > 0.5 && (open > 0.35 || tg > 0.5);
  F.tongue.scale.set(1 - 0.3 * p.round, 0.55 + tg * 0.6, 0.45);
  F.tongue.position.set(tg * hw * 0.25, lerp(botC + h * 0.25, botC - U * 0.25, tg), 0.02 + tg * 0.05);
  // ---- extras
  F.hearts.forEach((hh, i) => { hh.visible = hearts; const s = 1 + 0.12 * Math.abs(Math.sin(t * 7 + i)); hh.scale.setScalar(s); hh.rotation.z = Math.sin(t * 3 + i) * 0.1; });
  F.shades.visible = p.shades > 0.02;
  F.shades.position.y = (1 - clamp(p.shades)) * eR * 6 + (o.shadesDrop ?? 0) * -eR * 1.2;
  R.eyes.forEach((e, i) => { if (p.shades > 0.98) e.g.visible = false; });
  F.tearDrops.forEach(T => {
    const on = p.tears > 0.3; T.d.visible = on; if (!on) return;
    const ph = ((t * 1.3 + T.k / 3) % 1);
    T.d.position.set(T.e.g.position.x + T.s * eR * 0.55, T.e.g.position.y - eR * 0.7 - ph * eR * 4.2, C.fz + 0.06);
    T.d.scale.setScalar(Math.sin(ph * Math.PI) * 1.1 + 0.2).multiply(new THREE.Vector3(1, 1.35, 0.8));
  });
  const sw = p.sweat > 0.3; F.sweatD.visible = sw;
  if (sw) { const ph = (t * 0.55) % 1; F.sweatD.position.set(R.eyes[1].g.position.x + eR * 2.2, R.eyes[1].g.position.y + eR * 1.6 - ph * eR * 2.8, C.fz - 0.02); }
  F.blushM.opacity = clamp(p.blush) * 0.75;
  // ---- talking head motion: tiny nods on loud syllables
  if (!F.toaster && o.nod !== false) C.parent.rotation.x = (o.headX ?? 0) - (F.talkAmp || 0) * 0.09;
  F.talkAmp = 0;
}

// read a frame of the lip track for speaker k (or any of a list); returns null if someone else talks
export function lipFrame(L, gt, ks) {
  const i = Math.round((gt - L.t0) * L.fps); const f = L.f[Math.max(0, Math.min(L.f.length - 1, i))];
  if (!f) return null;
  return (Array.isArray(ks) ? ks : [ks]).includes(f.k) ? f : { o: 0, r: 0, w: 0.5, a: 0 };
}
