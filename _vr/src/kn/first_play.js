/* ---------- With his own eyes, part two: where the eyes stand, what the hands do ---------- */
{ const p0 = V(), p1 = V(), p2 = V(), p3 = V(), dz = V(), dx = V(), dy = V(), qa = new T.Quaternion(), qb = new T.Quaternion(), m4 = new T.Matrix4(), one3 = V(1, 1, 1), me = VkMe, N_ = 13, GAP = .056, rope = { p: Array.from({ length: N_ }, () => V()), o: Array.from({ length: N_ }, () => V()), fresh: 1, bx: 0, bz: 0 }, handAt = [V(), V()];
/* what stands beside or before him, in the turn of his shoulders: right, up from the eyes, forward */
const beside = (out, r, u, f) => { const c = Math.cos(me.body), s = Math.sin(me.body), e = VR.me.eye; return out.set(e.x + r * c - f * s, e.y + u, e.z - r * s - f * c); };
const make = () => {
  const n = me.n = { high: 16, mid: 11, low: 8 }[VR.tier ? VR.tier.id : 'mid'] || 11, A = me.arm = [vkArm(-1), vkArm(1)], skin = [], gear = [], fur = [], sack = []; me.root = 1; A.forEach((a, i) => { for (const [l, q] of [[a.skin, skin], [a.gear, gear], [a.fur, fur]]) for (const m of l) { m.userData.arm = i; m.userData.fig = 1; q.push(m); } });
  /* the sack over the left shoulder: the same cloth the others see */
  const S = me.sack = G3(scene); S.name = 'his sack'; kr.sack.updateMatrixWorld(true); for (const m of kr.sack.children) if (m.isMesh && m.geometry.attributes.aK && !kr.ghosts.includes(m)) { const q = new T.Mesh(m.geometry, m.material); q.position.copy(m.position); q.quaternion.copy(m.quaternion); q.scale.copy(m.scale); q.userData.fig = 1; S.add(q); (m.material === M.sack ? sack : gear).push(q); }
  /* his own legs, seen from above */
  const legS = [], legF = [], mine = m => { for (let q = m; q; q = q.parent) if (q === kr.leg.L || q === kr.leg.R) return true; return m.parent === kr.hips; }; kr.root.traverse(m => { if (!m.isMesh || kr.ghosts.includes(m) || !mine(m)) return; if (m.isInstancedMesh) legF.push(m); else if (m.material === M.skin) legS.push(m); });
  const f = { shells: n, extra: [['aFur', 1], ['aFuv', 2]] }; me.rigs = [new VkRig(null, skin, M.skin, { name: 'his hands' }), new VkRig(null, fur, M.fur, { name: 'his arms', ...f }), new VkRig(null, gear, M.figure, { name: 'his gear' }), new VkRig(null, sack, M.sack, { name: 'his sack' }), new VkRig(null, legS, M.skin, { name: 'his legs', quiet: 1 }), new VkRig(null, legF, M.fur, { name: 'his legs fur', quiet: 1, ...f })];
  const g = new THREE.TorusGeometry(.0245, .0078, 8, 18); g.scale(1, 1.42, 1); { const k = g.attributes.position.count, c = new Float32Array(k * 3); for (let i = 0; i < k; i++) { const v = .75 + .5 * vnoise(i * .7, 3); c.set([.36 * v, .27 * v, .21 * v], i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); kinds(g, METAL); } me.chain = new T.InstancedMesh(g, VkM.inst, N_ - 1); me.chain.frustumCulled = false; me.chain.name = 'his chain'; scene.add(me.chain);
  me.trail = [new Trail(14, 4), new Trail(14, 2)]; me.trail[0].life = .13; me.trail[1].life = .16; me.trail[0].mat.uniforms.uC.value.set(1, .92, .85); me.trail[1].mat.uniforms.uC.value.set(.75, .66, .52); for (const t of me.trail) { t.mat.uniforms.uK.value = .55; t.m.visible = false; }
};
const wear = on => { /* on: seen by others; off: seen by himself */
  if (kr && kr.vk) { for (const k of ['skin', 'fig', 'fur', 'sack', 'ghost']) kr.vk[k].m.visible = on; kr.chain.visible = on; } M.fur.uniforms.uShells.value = on || !me.n ? VkFur : me.n; if (me.rigs) for (const r of me.rigs) r.show(!on); if (me.chain) { me.chain.visible = !on; for (const t of me.trail) t.m.visible = false; } };
vkFirst.mouth = me.mouth; vkFirst.on = false;
/* all of it is made and drawn once while the chest is being packed: it stands in the scene, so the warm-up finds it there */
vkFirst.early.push(w => { if (w === 'out') { if (!me.root) { make(); wear(true); } if (!VkLand.root) VkLand.make(); } return []; });
vkFirst.view = p => { if (p !== 'first' && vkFirst.on !== null) { vkFirst.on = me.on = false; if (kr) wear(true); } };

/* a blow goes where he looks. Whoever stands behind him is not aimed at; what the blow then reaches is the game's affair */
const strike = (sx, sz) => { const l = VR.me.flat, all = foes; K.rot = VR.me.yaw + Math.PI; foes = all.filter(f => { const x = f.x - K.x, z = f.z - K.z, d = Math.hypot(x, z); return d < 1.3 || (x * l.x + z * l.z) / d > .2; }); try { attack({ x: K.x + l.x * 2.2 + sx, z: K.z + l.z * 2.2 + sz }); } finally { foes = all; } me.next = 0; };
const take = () => { /* the child nearest to the claw */ const R_ = G.room; if (!R_ || G.mode !== 'play') { grab(); return; } const h = handAt[me.by], l = VR.me.flat; let b = null, bs = 1e9; for (const k of R_.kids) { if (k.st === 'grab' || k.st === 'gone') continue; const x = k.x - K.x, z = k.z - K.z, d = Math.hypot(x, z); if (d >= 2.75) continue; const s = Math.hypot(k.x - h.x, k.z - h.z) + d * (1 - (x * l.x + z * l.z) / Math.max(d, .1)) * .7; if (s < bs) { bs = s; b = k; } } const all = R_.kids; if (b) R_.kids = [b]; try { grab(); } finally { R_.kids = all; } };

vkFirst.by = vkFirst.by || {};
vkFirst.by.play = {
  enter() { vkFirst.on = me.on = true; me.wait = 2; me.place = undefined; rope.fresh = 1; if (!me.root) make(); wear(false); },
  leave() { vkFirst.on = me.on = false; wear(true); },
  input(i, H, dt) {
    vkS.goal = null; if (G.mode !== 'play') { In.x = In.z = In.atk = 0; me.next = 0; return; } In.x = i.mx; In.z = i.mz; In.atk = 0; let hold = i.act2, hit = i.act; for (const h of H) { if (h.grip) { me.by = h.i; hold = 1; } if (h.trig) hit = 1; }
    /* he faces where he looks; while he strikes, the one he strikes at pulls a little */
    const A = K.atk, front = VR.me.yaw + Math.PI, q = A && (A.kid && !A.done ? A.kid : A.foe && A.foe.st !== 'dead' && A.foe.st !== 'held' ? A.foe : null); K.rot = front; if (q) { const d = vkTurnTo(Math.atan2(q.x - K.x, q.z - K.z) - front); if (Math.abs(d) < 1.3 || A.kid) K.rot = front + d * .85; }
    let go = 0, sx = 0, sz = 0; if (i.swing) { const h = i.swing.h, l = VR.me.flat, side = i.swing.v.x * -l.z + i.swing.v.z * l.x; go = 1; me.by = h; const k = clamp(side * .10, -.8, .8); sx = -l.z * k; sz = l.x * k; } else if (hit || ((i.actHeld || H[0].trigNow || H[1].trigNow) && !A)) { go = 1; const h = hit ? (H[0].trig && !H[1].trig ? 0 : 1) : me.held++ & 1; if (!A && me.arm[h]) me.arm[h].kick = 1; }
    if (go) { if (!A) strike(sx, sz); else if (A.t > A.a.dur * .5) me.next = 1; } else if (me.next && !A) strike(0, 0); if (hold) take();
  },
  pose(o, dt) {
    const hy = VR.me.yaw - me.was, now = G.room || null; let turn = 0; if (me.wait > 0) { if (--me.wait === 0) turn = 1; me.place = now; } else if (me.place !== now) { me.place = now; turn = 1; }
    if (turn) { VR.turn = vkTurnTo(K.rot - Math.PI - hy); o.cut = 1; } if (turn || me.wait > 0) { me.x = K.x; me.y = K.y; me.z = K.z; me.body = vkTurnTo(K.rot - Math.PI); rope.fresh = 1; } me.was = VR.turn;
    const k = 1 - Math.exp(-dt * 24); me.x += (K.x - me.x) * k; me.z += (K.z - me.z) * k; me.y += (K.y - me.y) * (1 - Math.exp(-dt * 9)); o.x = me.x; o.y = me.y + me.eye; o.z = me.z; o.yaw = 0; o.s = 1; o.turn = 1; o.move = G.mode === 'play' && !G.fade ? Math.hypot(K.vx, K.vz) : 0;
    o.dim = G.fade ? (G.fade.t < .26 ? G.fade.t / .26 : clamp(1 - (G.fade.t - .3) / .26)) : 0; o.hurt = clamp(G.hurt || 0); if (!G.room && snowF[0]) snowF[0].material.uniforms.uC.value.set(o.x, 11, o.z); wear(false); for (const t of trails) t.m.visible = false;
    /* a child on its way, small as a kitten held by its collar: up to his hand, low past his left side, into the sack. Nothing happens to it */
    if (G.room) for (const q of G.room.kids) if (q.st === 'grab' && q.from) { const u = clamp(q.g / .62), h = handAt[me.by], r = q.root, l = VR.me.flat, z = q.size * mix(mix(1, .46, sstep(0, .36, u)), .34, sstep(.45, .85, u)); p0.set(h.x + l.x * .14, h.y - .92 * q.size * .46, h.z + l.z * .14); if (u < .45) r.position.copy(q.from).lerp(p0, sstep(0, .45, u)); else { const e = sstep(.45, 1, u), a = 1 - e; beside(p1, -1.0, -1.15, .60); beside(p2, -.55, -.90, -.62); r.position.set(p0.x * a * a + p1.x * 2 * a * e + p2.x * e * e, p0.y * a * a + p1.y * 2 * a * e + p2.y * e * e, p0.z * a * a + p1.z * 2 * a * e + p2.z * e * e); } r.rotation.set(0, q.rot + u * 1.1, Math.sin(U.uTime.value * 14) * .08); r.scale.setScalar(z); }
  },
  hands(H, dt) {
    if (!me.root) make(); const E = VR.me.eye, d_ = vkTurnTo(VR.me.yaw - me.body); if (Math.abs(d_) > .45) me.body = vkTurnTo(me.body + (d_ - Math.sign(d_) * .45) * (1 - Math.exp(-dt * 7)));
    { const f = VR.me.look, r = p0.set(-VR.me.flat.z, 0, VR.me.flat.x); me.mouth.matrixWorld.makeBasis(r, dy.crossVectors(r, f), f).setPosition(E); }
    for (const h of H) { const i = h.i, A = me.arm[i], s = A.s; if (A.root.parent !== h.grp) h.grp.add(A.root); A.on = h.on; if (!h.on) { beside(handAt[i], s * .3, -.45, .5); continue; } handAt[i].copy(h.p);
      const want = i ? .95 : h.gripNow ? 1 : h.trigNow ? .6 : .13 + .05 * Math.sin(U.uTime.value * 1.4); A.curl += (want - A.curl) * (1 - Math.exp(-dt * 22)); A.kick = Math.max(0, A.kick - dt * 3.6); const c = A.curl, e = Math.sin(Math.min(1, (1 - A.kick) * 1.5) * Math.PI) * (A.kick > 0 ? 1 : 0);
      for (const [a, b, q] of A.joints) { a.rotation.set(q * (1 - c), s * (.08 + c * 1.22), 0); b.rotation.y = s * (.20 + c * 1.42); } A.thumb[0].rotation.set(.72 - c * .55, s * (.42 + c * .62), 0); A.thumb[1].rotation.y = s * (.18 + c * .85);
      A.sway.position.set(-s * .16 * e, -.05 * e, -.36 * e); A.sway.rotation.set(-.75 * e, s * .55 * e, 0); if (A.rod) { p0.copy(h.v).applyQuaternion(qa.copy(h.q).invert()); A.lag.lerp(p0, 1 - Math.exp(-dt * 15)); A.rod.rotation.set(clamp(-A.lag.y * .075, -.5, .5), clamp(A.lag.x * .075, -.5, .5), 0); }
      /* the arm lies between the hand and where his elbow must be */
      h.grp.updateMatrixWorld(true); p1.set(0, -.006, .13).applyMatrix4(A.hand.matrixWorld); beside(p2, s * .46, -.52, -.02).lerp(p1, .42); p2.y -= .17; p2.sub(p1).normalize(); A.sway.getWorldQuaternion(qb).invert(); dz.copy(p2).applyQuaternion(qb); dy.set(0, 1, 0).applyQuaternion(A.hand.quaternion); dx.crossVectors(dy, dz).normalize(); dy.crossVectors(dz, dx); A.fore.quaternion.setFromRotationMatrix(m4.makeBasis(dx, dy, dz)); A.fore.position.set(0, -.006, .13).applyQuaternion(A.hand.quaternion).add(A.hand.position); A.sway.updateMatrixWorld(true);
      /* a streak behind a fast claw or rod */
      const t = me.trail[i]; if (A.rod) { p0.set(0, -.01, -.42).applyMatrix4(A.rod.matrixWorld); p1.set(0, -.02, -.94).applyMatrix4(A.rod.matrixWorld); } else { p0.set(-s * .02, .085, -.23).applyMatrix4(A.hand.matrixWorld); p1.set(-s * .02, -.085, -.23).applyMatrix4(A.hand.matrixWorld); } p3.copy(p1).sub(A.tip).divideScalar(Math.max(dt, .004)); A.tip.copy(p1); p3.x -= K.vx; p3.z -= K.vz; const fast = p3.length(); t.step(dt, fast > 3.4 && fast < 60, p0, p1);
    }
    for (const r of me.rigs) for (let k = 0; k < r.meshes.length; k++) { const a = r.meshes[k].userData.arm; if (a !== undefined) r.gone[k] = me.arm[a].on ? 0 : 1; }
    /* the sack: its mouth on his left shoulder, the rest on his back. It grows as the game's own does */
    { const S = me.sack, z = (kr.sackS || .5), pop = Math.sin((kr.sackPop || 0) * Math.PI * 3) * (kr.sackPop || 0) * .16, w = z * .52, run = Math.min(1, Math.hypot(K.vx, K.vz) / 7); beside(S.position, -.38 - z * .05, -.33 + Math.sin(U.uTime.value * 11) * .012 * run, -.05); S.rotation.set(-1.02 + Math.sin(U.uTime.value * 11 + 1) * .03 * run, me.body, .10, 'YXZ'); S.scale.set(w * (1 + pop), w * (1 - pop), w * (1 + pop)); S.updateMatrixWorld(true); }
    /* the chain at his left wrist */
    { const A = me.arm[0], R_ = rope, c = me.chain; c.visible = A.on; if (A.on) { p0.set(0, -.130, .060).applyMatrix4(A.fore.matrixWorld); const bx = me.x - R_.bx, bz = me.z - R_.bz; R_.bx = me.x; R_.bz = me.z; if (R_.fresh || p0.distanceTo(R_.p[0]) > 1.5) { R_.fresh = 0; for (let i = 0; i < N_; i++) { R_.p[i].set(p0.x, p0.y - i * GAP, p0.z); R_.o[i].copy(R_.p[i]); } } const g = 9.8 * Math.min(dt, .03) ** 2; for (let i = 1; i < N_; i++) { const p = R_.p[i], o = R_.o[i]; p.x += bx; p.z += bz; o.x += bx; o.z += bz; p1.copy(p); p.x += (p.x - o.x) * .975; p.y += (p.y - o.y) * .975 - g; p.z += (p.z - o.z) * .975; o.copy(p1); } R_.p[0].copy(p0); R_.o[0].copy(p0);
      for (let k = 0; k < 7; k++) for (let i = 1; i < N_; i++) { const a = R_.p[i - 1], b = R_.p[i]; p1.copy(b).sub(a); const l = p1.length() || 1e-4, e = (l - GAP) / l; if (i === 1) b.addScaledVector(p1, -e); else { a.addScaledVector(p1, e * .5); b.addScaledVector(p1, -e * .5); } }
      for (let i = 1; i < N_; i++) { const a = R_.p[i - 1], b = R_.p[i]; p1.copy(b).sub(a); const l = p1.length(); if (l > GAP) b.copy(a).addScaledVector(p1, GAP / l); }
      for (let i = 0; i < N_ - 1; i++) { const a = R_.p[i], b = R_.p[i + 1]; dy.copy(a).sub(b).normalize(); dx.set(1, 0, .2); dz.crossVectors(dx, dy).normalize(); dx.crossVectors(dy, dz); m4.makeBasis(dx, dy, dz); qa.setFromRotationMatrix(m4); qb.setFromAxisAngle(p2.set(0, 1, 0), i % 2 * 1.45 + .2); qa.multiply(qb); m4.compose(p1.copy(a).add(b).multiplyScalar(.5), qa, one3); c.setMatrixAt(i, m4); } c.instanceMatrix.needsUpdate = true; } }
  }
};
/* above it all: a house lies round his feet, the village before them */
vkFirst.god = q => { if (G.room) { q.x = 0; q.z = 0; q.s = G.room.W / 3.4; q.off = G.room.D / 2 / q.s - .10; q.up = 1.45; q.near = .45; } else { q.s = 4.4; q.off = .7; } };
}
