/* ---------- God mode: what the giant's hands touch ----------
   The hand that points carries a short hazel stick, the other one the lantern (14_lamp.js). Where the tip of the stick or the foot of the
   lantern meets something in the small world, the world answers: snow is pressed down and flies up, trees shake, bells ring, and he feels it
   in his fingers. The stick was 64 cm long at first and stood like a mast in the picture; now it ends a hand's length before the fist, and
   the thread of light that leaves its tip presses the snow where it meets the ground, as far away as the long stick reached.
   Nothing breaks and nobody is hurt, and none of it counts in the games.
   A game says what its things do: first.touch(t, i, dt). t.p: the tip in the world, t.v: how fast it moves, t.fresh: it has just come. */
const STICK = { long: .19, reach: .64, butt: .125, grip: [.015, .115], rg: .0105, x: z => .010 * Math.sin(z * 5.1 + .4) + .004 * Math.sin(z * 14.3), y: z => .008 * Math.cos(z * 4.3) + .003 * Math.sin(z * 17.1 + 1),
  /* how thick the wood is, without its two knots, and the knots themselves (0..1), z in front of the fist below nought */
  r: z => z > 0 ? .0078 + .0063 * z : .0078 + .019 * z, knot: [z => Math.exp(-Math.pow((z + .062) / .0118, 2)), z => Math.exp(-Math.pow((z + .131) / .0098, 2))], k: 1 };
/* A headset on its own shows no gloves (16_gloves_on.js), and without a fist round it the thick grip hung in the air like a spyglass. There it is a thin twig without a grip, 21 cm in all, no thicker than a pencil and cut off straight at the hand's end, and it takes the place of the showman's thick wand as well: at the doors, over the chest and in every menu */
if (VR.pickTier().id !== 'high') Object.assign(STICK, { long: .16, butt: .050, grip: null, r: z => .0036 + .0100 * z, k: .52 });
/* drawn after the plate, which lies over the whole world: the stick is in front of it */
const stickMat = wandMat.clone(); stickMat.transparent = true; stickMat.userData.vr = false;
const makeStick = () => {
  const P = [], N = [], C = [], I = [], c = new THREE.Color(), n = 9, R = 34, K = STICK.k, bark = [0x8a6a48, 0x74563a, 0x9a7a55], at = i => STICK.butt - i / R * (STICK.long + STICK.butt), x0 = STICK.x(0), y0 = STICK.y(0);
  for (let i = 0; i <= R; i++) { const z = at(i), knot = (STICK.knot[0](z) * .0020 + STICK.knot[1](z) * .0014) * K, grip = STICK.grip && z > STICK.grip[0] && z < STICK.grip[1], r = (grip ? STICK.rg : STICK.r(z)) + knot; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, u = Math.cos(a), v = Math.sin(a), w = 1 + .06 * Math.sin(k * 2.3 + i * 1.7); P.push(STICK.x(z) - x0 + u * r * w, STICK.y(z) - y0 + v * r * w, z); N.push(u, v, 0); c.set(grip ? (i % 2 ? 0x4a2414 : 0x5a2d18) : bark[(i * 7 + k * 3) % 3]).convertLinearToSRGB(); const d = grip ? 1 : 1 - knot * 170; C.push(c.r * d, c.g * d, c.b * d); } }
  for (let i = 0; i < R; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
  const add = (g, col, x, y, z) => { g.translate(x, y, z); const b = P.length / 3, p = g.attributes.position, m = g.attributes.normal; c.set(col).convertLinearToSRGB(); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(m.getX(i), m.getY(i), m.getZ(i)); C.push(c.r, c.g, c.b); } for (const i of g.index.array) I.push(b + i); };
  const zt = -STICK.long, xt = STICK.x(zt) - x0, yt = STICK.y(zt) - y0; add(new THREE.CylinderGeometry(.0050 * K, .0044 * K, .022 * K, 12).rotateX(-Math.PI / 2), 0xc9973f, xt, yt, zt + .008 * K); add(new THREE.SphereGeometry(.0062 * K, 14, 10), 0xe0ae52, xt, yt, zt - .004 * K); if (!STICK.grip) add(new THREE.CylinderGeometry(STICK.r(STICK.butt), STICK.r(STICK.butt), .001, n).rotateX(-Math.PI / 2), 0xb89a6a, STICK.x(STICK.butt) - x0, STICK.y(STICK.butt) - y0, STICK.butt); else for (const z of [STICK.grip[0] - .003, STICK.grip[1] + .003]) add(new THREE.CylinderGeometry(STICK.rg + .0013, STICK.rg + .0013, .005 * K, 14).rotateX(-Math.PI / 2), 0xc9973f, STICK.x(z) - x0, STICK.y(z) - y0, z);
  STICK.tip = new V3(xt, yt, zt - .006); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.Mesh(g, stickMat); m.name = 'stick'; m.renderOrder = 64; m.visible = false; return m;
};
hands.forEach(h => { h.wand = h.g.children[0]; h.stick = makeStick(); h.g.add(h.stick); if (!STICK.grip) { h.wand.visible = false; h.stick.visible = true; } });

const touch = VR.touch = [0, 1].map(() => ({ p: new V3(), was: new V3(), v: new V3(), spd: 0, r: STICK.long, fresh: true, on: false, lamp: false }));
const _t1 = new V3(), _t2 = new V3(), _tq = new Q4();
VR.touchStep = dt => {
  const g = VR.cur, god = VR.im && VR.persp === 'god' && VR.stage, out = god && VR.mode === 'play' && !ui.menuOn && g && g.first && g.first.touch, long = !STICK.grip || (!!god && !ui.menuOn); /* true or false: Three.js draws what is only 0 */
  for (const h of hands) { h.wand.visible = !long; h.stick.visible = long; }
  hand3.forEach((h, i) => {
    const t = touch[i]; if (!out || !h.on || !(dt > 0)) { t.fresh = true; t.on = false; return; } t.lamp = lamp.g.visible && lamp.hand === i && lamp.k > .6;
    let slide = false; if (t.lamp) _t1.copy(h.rp).addScaledVector(lamp.d, LAMP_L + .134);
    else { /* the tip, or the place where its light meets the ground. From one to the other it glides, and that is not the hand's own speed */
      let r = STICK.long; if (h.rd.y < -.05) { const g = (h0.y - VR.godEye - h.ro.y) / h.rd.y; if (g > r && g < STICK.reach) r = g + .015; } t.r = t.fresh ? r : t.r + (r - t.r) * (1 - Math.exp(-dt * 24)); slide = Math.abs(r - t.r) > .02;
      _tq.setFromUnitVectors(_t2.set(0, 0, -1), h.rd); _t1.set(STICK.tip.x, STICK.tip.y, -t.r).applyQuaternion(_tq).add(h.ro); }
    t.p.copy(_t1).applyMatrix4(VR.toWorld); if (t.fresh || vw.cut || t.p.distanceTo(t.was) > VR.S * .8) { t.fresh = true; t.was.copy(t.p); t.v.set(0, 0, 0); } _t2.copy(t.p).sub(t.was).divideScalar(Math.max(dt, .004)); if (!slide) t.v.lerp(_t2, 1 - Math.exp(-dt * 30)); t.spd = t.v.length(); t.on = true; g.first.touch(t, i, dt); t.was.copy(t.p); t.fresh = false;
  });
};
{ const step0 = VR.viewStep; VR.viewStep = dt => { step0(dt); VR.touchStep(dt); }; }
