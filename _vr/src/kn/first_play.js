/* ---------- With his own eyes, part two: where the eyes stand, what the hands do ---------- */
{ const p0 = V(), p1 = V(), p2 = V(), p3 = V(), dz = V(), dx = V(), dy = V(), qa = new T.Quaternion(), qb = new T.Quaternion(), m4 = new T.Matrix4(), m5 = new T.Matrix4(), hp = V(), hq = new T.Quaternion(), el = V(), dq = V(), t0 = [V(), V()], TW = [.10, .22, .32, .36], me = VkMe, handAt = [V(), V()];
/* what stands beside or before him, in the turn of his shoulders: right, up from the eyes, forward */
const beside = (out, r, u, f) => { const c = Math.cos(me.body), s = Math.sin(me.body), e = VR.me.eye; return out.set(e.x + r * c - f * s, e.y + u, e.z - r * s - f * c); };
/* in steps, so that a headset on its own can breathe in between (zz_alone.js) */
const makeG = function* () {
  const n = me.n = { high: 16, mid: 11, low: 8 }[VR.tier ? VR.tier.id : 'mid'] || 11, A = [vkArm(-1)], skin = [], gear = [], fur = [], sack = []; yield; A.push(vkArm(1)); me.arm = A; me.root = 1; yield; A.forEach((a, i) => { for (const [l, q] of [[a.skin, skin], [a.gear, gear], [a.fur, fur]]) for (const m of l) { m.userData.arm = i; m.userData.fig = 1; q.push(m); } });
  /* the sack over the left shoulder: the same cloth the others see */
  const S = me.sack = G3(scene); S.name = 'his sack'; kr.sack.updateMatrixWorld(true); for (const m of kr.sack.children) if (m.isMesh && m.geometry.attributes.aK && !kr.ghosts.includes(m)) { const q = new T.Mesh(m.geometry, m.material); q.position.copy(m.position); q.quaternion.copy(m.quaternion); q.scale.copy(m.scale); q.userData.fig = 1; S.add(q); (m.material === M.sack ? sack : gear).push(q); }
  /* his own legs, seen from above */
  const legS = [], legF = [], mine = m => { for (let q = m; q; q = q.parent) if (q === kr.leg.L || q === kr.leg.R) return true; return m.parent === kr.hips; }; kr.root.traverse(m => { if (!m.isMesh || kr.ghosts.includes(m) || !mine(m)) return; if (m.isInstancedMesh) legF.push(m); else if (m.material === M.skin) legS.push(m); });
  const f = { shells: n, extra: [['aFur', 1], ['aFuv', 2]] }; yield; me.rigs = []; for (const [l, m, o] of [[skin, M.skin, { name: 'his hands' }], [fur, M.fur, { name: 'his arms', ...f }], [gear, M.figure, { name: 'his gear' }], [sack, M.sack, { name: 'his sack' }], [legS, M.skin, { name: 'his legs', quiet: 1 }], [legF, M.fur, { name: 'his legs fur', quiet: 1, ...f }]]) { me.rigs.push(new VkRig(null, l, m, o)); yield; }
  VkC.make(); yield;
  me.trail = [new Trail(14, 4), new Trail(14, 2)]; me.trail[0].life = .075; me.trail[1].life = .07; me.trail[0].mat.uniforms.uC.value.set(1, .92, .85); me.trail[1].mat.uniforms.uC.value.set(.75, .66, .52); for (const t of me.trail) { t.mat.vertexShader = t.mat.vertexShader.replace('c.z += .3', 'c.z += .012'); t.mat.uniforms.uK.value = .34; t.m.visible = false; }
};
const make = () => { for (const _ of makeG()); };
const wear = on => { /* on: seen by others; off: seen by himself */
  if (kr && kr.vk) { for (const k of ['skin', 'fig', 'fur', 'sack', 'ghost']) kr.vk[k].m.visible = on; kr.chain.visible = on; } M.fur.uniforms.uShells.value = on || !me.n ? VkFur : me.n; if (me.rigs) for (const r of me.rigs) r.show(!on); if (me.trail) { if (me.on !== !on || on) VkC.show(!on); for (const t of me.trail) t.m.visible = false; } };
vkFirst.armsG = function* () { if (!me.root) { yield* makeG(); wear(true); } }; vkFirst.mouth = me.mouth; vkFirst.on = false;
/* all of it is made and drawn once while the chest is being packed: it stands in the scene, so the warm-up finds it there */
vkFirst.early.push(w => { if (w === 'out') { if (!me.root) { make(); wear(true); } if (!VkLand.root) VkLand.make(); } VkC.early(w); return []; });
vkFirst.view = p => { if (p !== 'first' && vkFirst.on !== null) { vkFirst.on = me.on = false; if (kr) wear(true); } };

const take = H => VkC.throw(H);
/* a throw of the left hand: forward, and nobody with a pitchfork in the way */
const cast = v => { const l = VR.me.look, s = v.length() || 1; if ((v.x * l.x + v.y * l.y + v.z * l.z) / s < .45) return false; for (const f of foes) if (f.standing) { const x = f.x - K.x, z = f.z - K.z, d = Math.hypot(x, z); if (d < 2.5 && (x * l.x + z * l.z) / d > .5) return false; } return true; };

vkFirst.by = vkFirst.by || {};
vkFirst.by.play = {
  enter() { VkB.reset(); vkFirst.on = me.on = true; me.wait = 2; me.place = undefined; if (!me.root) make(); wear(false); VkC.show(true); },
  leave() { VkB.reset(); VkC.show(false); vkFirst.on = me.on = false; wear(true); },
  input(i, H, dt) {
    vkS.goal = null; if (G.mode !== 'play') { In.x = In.z = In.atk = 0; VkB.next = 0; return; } In.x = i.mx; In.z = i.mz; In.atk = 0; let hold = i.act2, hit = i.act; for (const h of H) { if (h.grip) { me.by = h.i; hold = 1; } if (h.trig) hit = 1; }
    /* he faces where he looks; while he strikes, the one he strikes at pulls a little */
    const A = K.atk, front = VR.me.yaw + Math.PI, q = A && (A.kid && !A.done ? A.kid : A.foe && A.foe.st !== 'dead' && A.foe.st !== 'held' ? A.foe : null); K.rot = front; if (q) { const d = vkTurnTo(Math.atan2(q.x - K.x, q.z - K.z) - front); if (Math.abs(d) < 1.3 || A.kid) K.rot = front + d * .85; }
    if (i.swing && i.swing.h === 0 && VkC.aim && cast(i.swing.v)) { i.swing = null; take(H); }
    /* a swing of his own arm, or a pull of the trigger; both triggers bring both arms down */
    if (i.swing) VkB.swing(i.swing.h, i.swing.v); else if (hit || ((i.actHeld || H[0].trigNow || H[1].trigNow) && !A)) { const l = H[0].trigNow || H[0].trig, r = H[1].trigNow || H[1].trig; VkB.pull(l && !r ? 0 : r && !l ? 1 : me.held++ & 1, l && r && hit); } if (hold) take(H);
  },
  pose(o, dt) {
    const hy = VR.me.yaw - me.was, now = G.room || null; let turn = 0; if (me.wait > 0) { if (--me.wait === 0) turn = 1; me.place = now; } else if (me.place !== now) { me.place = now; turn = 1; }
    if (turn) { VR.turn = vkTurnTo(K.rot - Math.PI - hy); o.cut = 1; } if (turn || me.wait > 0) { me.x = K.x; me.y = K.y; me.z = K.z; me.body = vkTurnTo(K.rot - Math.PI); } me.was = VR.turn;
    const k = 1 - Math.exp(-dt * 24); me.x += (K.x - me.x) * k; me.z += (K.z - me.z) * k; me.y += (K.y - me.y) * (1 - Math.exp(-dt * 9)); o.x = me.x; o.y = me.y + me.eye; o.z = me.z; o.yaw = 0; o.s = 1; o.turn = 1; o.move = G.mode === 'play' && !G.fade ? Math.hypot(K.vx, K.vz) : 0;
    o.dim = G.fade ? (G.fade.t < .26 ? G.fade.t / .26 : clamp(1 - (G.fade.t - .3) / .26)) : 0; o.hurt = clamp(G.hurt || 0); if (!G.room && snowF[0]) snowF[0].material.uniforms.uC.value.set(o.x, 11, o.z); wear(false); for (const t of trails) t.m.visible = false;
    /* a child on its way, small as a kitten held by its collar: up to his hand, low past his left side, into the sack. Nothing happens to it */
    if (G.room) for (const q of G.room.kids) if (q.st === 'grab' && q.from && !VkC.carry(q, beside, handAt[0])) { const u = clamp(q.g / .62), h = handAt[me.by], r = q.root, l = VR.me.flat, z = q.size * mix(mix(1, .46, sstep(0, .36, u)), .34, sstep(.45, .85, u)); p0.set(h.x + l.x * .14, h.y - .92 * q.size * .46, h.z + l.z * .14); if (u < .45) r.position.copy(q.from).lerp(p0, sstep(0, .45, u)); else { const e = sstep(.45, 1, u), a = 1 - e; beside(p1, -1.0, -1.15, .60); beside(p2, -.55, -.90, -.62); r.position.set(p0.x * a * a + p1.x * 2 * a * e + p2.x * e * e, p0.y * a * a + p1.y * 2 * a * e + p2.y * e * e, p0.z * a * a + p1.z * 2 * a * e + p2.z * e * e); } r.rotation.set(0, q.rot + u * 1.1, Math.sin(U.uTime.value * 14) * .08); r.scale.setScalar(z); }
  },
  hands(H, dt) {
    if (!me.root) make(); const E = VR.me.eye, d_ = vkTurnTo(VR.me.yaw - me.body); if (Math.abs(d_) > .45) me.body = vkTurnTo(me.body + (d_ - Math.sign(d_) * .45) * (1 - Math.exp(-dt * 7)));
    { const f = VR.me.look, r = p0.set(-VR.me.flat.z, 0, VR.me.flat.x); me.mouth.matrixWorld.makeBasis(r, dy.crossVectors(r, f), f).setPosition(E); }
    for (const h of H) { const i = h.i, A = me.arm[i], s = A.s; if (A.root.parent !== h.grp) h.grp.add(A.root); A.on = h.on; if (!h.on) { beside(handAt[i], s * .3, -.45, .5); continue; } handAt[i].copy(h.p);
      const S = VkB.arm[i], held = S && (S.name === 'take' || S.name === 'keep'), want = i ? .95 : S ? held ? S.t < .15 ? .12 : S.name === 'take' && S.t > .74 ? .1 : .92 : S.name === 'whirl' ? .95 : S.name === 'claw' || S.name === 'rendL' || S.real ? .30 : .5 : h.gripNow ? 1 : h.trigNow ? .6 : .13 + .05 * Math.sin(U.uTime.value * 1.4); A.curl += (want - A.curl) * (1 - Math.exp(-dt * (S ? 34 : 22))); const c = A.curl, wide = S && !i && !held ? .10 : .0;
      A.joints.forEach(([a, b, q]) => { a.rotation.set(q * (1 - c) * (1 + wide * 9), s * (.08 + c * 1.22), 0); b.rotation.y = s * (.20 + c * 1.42 + wide * 3); }); A.thumb[0].rotation.set(.72 - c * .55, s * (.42 + c * .62), 0); A.thumb[1].rotation.y = s * (.18 + c * .85);
      /* the hand as it is shown: his own, or carried on by a blow; a throw of the chain flicks the wrist */
      A.flick = Math.max(0, A.flick - dt * 4.4); if (VkB.pose(i, h, A, dt, hp, hq)) { qa.copy(h.q).invert(); A.sway.position.copy(hp).sub(h.p).applyQuaternion(qa); A.sway.quaternion.copy(qa).multiply(hq); } else { const e = A.flick > 0 ? Math.sin(Math.PI * Math.pow(1 - A.flick, .6)) : 0; A.sway.position.set(-s * .03 * e, .02 * e, -.20 * e); A.sway.rotation.set(-.55 * e, 0, 0); }
      h.grp.updateMatrixWorld(true);
      /* two bones from the wrist to his shoulder, elbow low and outward; a long reach stretches both */
      p1.set(0, -.006, .13).applyMatrix4(A.hand.matrixWorld); beside(p2, s * .40, -.46, -.10); const LF = .40, LU = .47; p3.copy(p2).sub(p1); const d = Math.max(.06, p3.length()), k = Math.max(1, d / ((LF + LU) * .985)), lf = LF * k, lu = LU * k, along = clamp((lf * lf - lu * lu + d * d) / (2 * d), -lf, lf), off = Math.sqrt(Math.max(0, lf * lf - along * along)); p3.divideScalar(d); beside(p0, s * .62, -1, -.42).sub(E); p0.addScaledVector(p3, -p0.dot(p3)).normalize(); el.copy(p1).addScaledVector(p3, along).addScaledVector(p0, off);
      m5.copy(A.sway.matrixWorld).invert(); A.sway.getWorldQuaternion(qb).invert(); dq.set(0, 1, 0).applyQuaternion(A.hand.quaternion); for (const [o, from, to, len] of [[A.fore, p1, el, lf], [A.upper, el, p2, lu]]) { dz.copy(to).sub(from).normalize().applyQuaternion(qb); dx.crossVectors(dq, dz).normalize(); dy.crossVectors(dz, dx); o.quaternion.setFromRotationMatrix(m4.makeBasis(dx, dy, dz)); o.position.copy(from).applyMatrix4(m5); o.scale.set(1, 1, k); } A.sway.updateMatrixWorld(true);
      /* the birch gives way to the air and springs back past its line */
      const t = me.trail[i], at = t0[i]; if (A.rod) p1.set(0, -.02, -.23).applyMatrix4(A.twig[3].matrixWorld); else p1.set(-s * .02, -.01, -.24).applyMatrix4(A.hand.matrixWorld); p3.copy(p1).sub(at).divideScalar(Math.max(dt, .004)); at.copy(p1); p3.x -= K.vx; p3.z -= K.vz; const fast = p3.length(); if (fast > 60) p3.set(0, 0, 0);
      if (A.rod) { p3.applyQuaternion(A.sway.getWorldQuaternion(qb).invert()); const n = Math.max(1, Math.ceil(dt / .008)), q = Math.min(dt, .05) / n, g = [clamp(-p3.y * .085, -1.1, 1.1), clamp(p3.x * .085, -1.1, 1.1)]; for (let u = 0; u < 2; u++) { for (let w = 0; w < n; w++) { A.bv[u] += ((g[u] - A.bend[u]) * 1500 - A.bv[u] * 24) * q; A.bend[u] = clamp(A.bend[u] + A.bv[u] * q, -1.15, 1.15); } } A.twig.forEach((o, u) => o.rotation.set(A.bend[0] * TW[u], A.bend[1] * TW[u], 0)); A.rod.updateMatrixWorld(true); }
      /* where the weapon is, for the blow; and a thin smear behind its end */
      if (A.rod) { p0.set(0, -.02, -.06).applyMatrix4(A.twig[3].matrixWorld); p1.set(0, -.02, -.24).applyMatrix4(A.twig[3].matrixWorld); A.tip0.set(0, 0, 0).applyMatrix4(A.twig[1].matrixWorld); } else { p0.set(-s * .03, .075, -.235).applyMatrix4(A.hand.matrixWorld); p1.set(-s * .03, -.075, -.235).applyMatrix4(A.hand.matrixWorld); A.tip0.copy(hp).lerp(p1, .4); } A.tip.copy(p1); t.step(dt, fast > 5 && fast < 60, p0, p1);
    }
    for (const r of me.rigs) for (let k = 0; k < r.meshes.length; k++) { const a = r.meshes[k].userData.arm; if (a !== undefined) r.gone[k] = me.arm[a].on ? 0 : 1; }
    /* the sack: its mouth on his left shoulder, the rest on his back. It grows as the game's own does */
    { const S = me.sack, z = (kr.sackS || .5), pop = Math.sin((kr.sackPop || 0) * Math.PI * 3) * (kr.sackPop || 0) * .16, w = z * .52, run = Math.min(1, Math.hypot(K.vx, K.vz) / 7); beside(S.position, -.38 - z * .05, -.33 + Math.sin(U.uTime.value * 11) * .012 * run, -.05); S.rotation.set(-1.02 + Math.sin(U.uTime.value * 11 + 1) * .03 * run, me.body, .10, 'YXZ'); S.scale.set(w * (1 + pop), w * (1 - pop), w * (1 + pop)); S.updateMatrixWorld(true); }
    VkC.look(H); VkC.draw(dt, me.arm[0], me);
  }
};
/* above it all: a house lies round his feet, the village before them */
vkFirst.god = q => { if (G.room) { q.x = 0; q.z = 0; q.s = G.room.W / 3.4; q.off = G.room.D / 2 / q.s - .10; q.up = 1.45; q.near = .45; q.lo = 1; } else { q.s = 4.4; q.off = .7; } };
}
