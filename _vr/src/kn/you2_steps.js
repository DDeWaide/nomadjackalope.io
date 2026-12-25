/* ---------- His own body where he stands ----------
   The trunk hangs under his head and turns with his shoulders, the legs are the flat figure's own, so that hooves come down with their sound and
   on their prints. When he ducks they fold. His shadow lifts its arms as he does and carries the birch in the hand that holds it. */
if (vkYou.on) {
  const Y = vkYou, me = VkMe, u = Y.u, M0 = new T.Matrix4(), DOWN = V(0, -1, 0), p0 = V(), p1 = V(), p2 = V(), p3 = V(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), W = { x: 0, z: 0, vx: 0, vz: 0, on: 0, by: 0 };
  let ready = false, trunk = null; const bells = [];
  function setup() {
    if (ready || !me.root || !me.rigs) return; ready = true; const hair = [], solid = [], skin = Y.skin(), fell = Y.fell(), put = (p, g, l, arm) => { const m = new T.Mesh(g, l === hair ? fell : skin); if (arm !== undefined) m.userData.arm = arm; m.userData.fig = 1; p.add(m); l.push(m); return m; };
    trunk = Y.trunk = G3(scene); trunk.name = 'his trunk'; trunk.matrixAutoUpdate = false; put(trunk, Y.trunkGeo(), solid); put(trunk, Y.trunkHair(), hair);
    const G_ = [Y.bellGeo(Y.bells[0]), Y.bellGeo(Y.bells[1])]; for (const b of Y.bells) { const g = G3(trunk, b.p[0], b.p[1], b.p[2]); g.rotation.order = 'YXZ'; g.rotation.y = -b.a; put(g, G_[b.big ? 1 : 0], solid); bells.push({ g, b, x: 0, z: 0, vx: 0, vz: 0, f: Y.rn(0, 6) }); }
    const F = [Y.foreHair(), Y.upperHair()], H_ = [Y.handHair(-1), Y.handHair(1)]; me.arm.forEach((A, i) => { put(A.fore, F[0], hair, i); put(A.upper, F[1], hair, i); put(A.hand, H_[i], hair, i); });
    const L = [Y.thighHair(), Y.shinHair(), Y.footHair(), Y.hoofGeo(), Y.capGeo()]; for (const s of ['L', 'R']) { const t = kr.leg[s], a = t.fore, b = a.fore; put(t, L[0], hair); put(a, L[1], hair); put(b, L[2], hair); put(b, L[3], solid); put(t, L[4], solid); }
    /* the hide of his legs, darker than the flat figure's; its hooves and all the old shells stay away */
    const old = me.rigs.filter(r => r.m.name === 'his arms' || r.m.name === 'his legs' || r.m.name === 'his legs fur'); for (const r of old) if (r.m.name === 'his legs') for (const m of r.meshes) if (m.geometry.attributes.aFur) { const g = m.geometry.clone(), c = g.attributes.color; for (let i = 0; i < c.array.length; i++) c.array[i] *= .34; const o = put(m.parent, g, solid); o.position.copy(m.position); o.quaternion.copy(m.quaternion); o.scale.copy(m.scale); }
    { const r = me.rigs.find(q => q.m.name === 'his hands'), c = r.m.geometry.attributes.color; let v = 0; for (const m of r.meshes) { const n = m.geometry.attributes.position.count; if (m.geometry.attributes.aFur) for (let i = v * 3; i < (v + n) * 3; i++) c.array[i] *= .34; v += n; } c.needsUpdate = true; }
    const vis = old[0] ? old[0].m.visible : false; for (const r of old) r.drop(); me.rigs = me.rigs.filter(r => !old.includes(r)); const add = [new VkRig(null, solid, skin, { name: 'his body' }), new VkRig(null, hair, fell, { name: 'his fell', extra: [['aTan', 3], ['aH', 4], ['aLen', 1]] })]; for (const r of add) { r.show(vis); me.rigs.push(r); } Y.rigs = add;
  }

  /* --- the plain figure behind it all: it folds its legs when he ducks, and lifts its arms with his. All that is seen of it is its shadow --- */
  const JT = [], WAS = new Float32Array(6); let kept = false;
  { const a0 = animKrampus; animKrampus = (dt, real) => { /* the game eases each joint from where it left it, so its own angles are put back first */ if (kept) { for (let i = 0; i < 6; i++) JT[i].rotation.x = WAS[i]; kept = false; } a0(dt, real); if (!me.on || !ready) return;
    if (!JT.length) for (const s of ['L', 'R']) JT.push(kr.leg[s], kr.leg[s].fore, kr.leg[s].fore.fore); for (let i = 0; i < 6; i++) WAS[i] = JT[i].rotation.x; kept = true; const A = K.atk, low = clamp(VR.me.tilt * .75, -.62, 0), run = clamp(Math.hypot(K.vx, K.vz) / 6.5), own = !(A && A.k === 'vkStamp');
    /* the leg that goes forward is stretched as it comes down, so that he sees the hoof strike beyond his knee */
    for (let i = 0; i < 2 && own; i++) { const f = Math.max(0, Math.sin(kr.phase + i * Math.PI)), w = f * f * .85 * sstep(.1, .5, run), t = JT[i * 3], h = JT[i * 3 + 1], q = JT[i * 3 + 2]; t.rotation.x = mix(t.rotation.x, -.50, w) + 1.1 * low; h.rotation.x = mix(h.rotation.x, .10, w) - 2 * low; q.rotation.x = mix(q.rotation.x, -.10, w) + .85 * low; }
    if (own && low < 0) kr.body.position.y += low; }; }
  const qT = new T.Quaternion(), qI = new T.Quaternion(), qL = new T.Quaternion(), qW = new T.Quaternion(), limb = (o, q, d) => { qI.copy(q).invert(); p0.copy(d).normalize().applyQuaternion(qI); o.quaternion.setFromUnitVectors(DOWN, p0); qW.copy(q).multiply(o.quaternion); };
  /* only the way down to the breast is worked out here; the picture's own walk through the scene does the rest */
  function shade() { kr.chest.updateWorldMatrix(true, false); qT.setFromRotationMatrix(M0.extractRotation(kr.chest.matrixWorld)); for (let i = 0; i < 2; i++) { const A = me.arm[i], a = kr.arm[i ? 'R' : 'L']; if (!A.on) continue; p1.copy(a.position).applyMatrix4(kr.chest.matrixWorld); p2.setFromMatrixPosition(A.upper.matrixWorld).sub(p1).normalize(); p1.addScaledVector(p2, .58); p3.setFromMatrixPosition(A.fore.matrixWorld).sub(p1); limb(a, qT, p2); qL.copy(qW); limb(a.fore, qL, p3); } }
  const birch = own => { const h = kr.arm[own ? 'R' : 'L'].fore.hand; if (kr.birch && kr.birch.parent !== h) h.add(kr.birch); };

  const BACK = .17; { const s0 = Stamps.add; Stamps.add = function (m, x, z, a, b, c, cell, ...q) { if (cell === 12 && me.on) { const f = BACK - .34 * clamp(Math.hypot(K.vx, K.vz) / 3); x += Math.sin(me.body) * f; z += Math.cos(me.body) * f; } return s0.call(this, m, x, z, a, b, c, cell, ...q); }; }
  function stand(H, dt) {
    const e = VR.me.eye, b = me.body, sn = Math.sin(b), cs = Math.cos(b), off = .235 + .085 * sstep(.25, .97, -VR.me.look.y), t = U.uTime.value, v = Math.hypot(K.vx, K.vz), run = clamp(v / 6.5), br = Math.sin(t * 1.7) * .008;
    /* where he looks he goes, but his legs stay under his shoulders */
    kr.root.rotation.y = b + Math.PI + vkTurnTo(K.rot - b - Math.PI) * .25; if (Math.abs(kr.body.rotation.y) > .5) kr.body.rotation.y = 0; /* hips under the belly, not under his eyes */ kr.root.position.x = K.x + sn * BACK; kr.root.position.z = K.z + cs * BACK; /* the flat figure stands a hand's breadth deep in the ground */ if (kr.body.position.y !== W.by) W.by = kr.body.position.y += .075;
    /* sway: what hangs on him comes after */
    const k = 1 / Math.max(dt, .004); if (!W.on) { W.on = 1; W.x = e.x; W.z = e.z; W.vx = W.vz = 0; } const vx = clamp((e.x - W.x) * k, -9, 9), vz = clamp((e.z - W.z) * k, -9, 9), f = 1 - Math.exp(-dt * 14), ax = (vx - W.vx) * f * k, az = (vz - W.vz) * f * k; W.vx += (vx - W.vx) * f; W.vz += (vz - W.vz) * f; W.x = e.x; W.z = e.z; const s = Math.sin(kr.phase) * run;
    trunk.matrix.compose(p0.set(e.x + sn * off, e.y - me.eye, e.z + cs * off), q0.setFromAxisAngle(p1.set(0, 1, 0), b + s * .07).multiply(q1.setFromAxisAngle(p2.set(0, 0, 1), s * .035)), p3.set(1 + br, 1, 1 + br * 1.6)); trunk.matrixWorldNeedsUpdate = true;
    const n = Math.max(1, Math.ceil(dt / .012)), h = Math.min(dt, .05) / n, lx = (ax * cs - az * sn), lz = (ax * sn + az * cs), beat = Math.abs(Math.cos(kr.phase)) * run; for (const q of bells) { const c = Math.cos(q.b.a), d = Math.sin(q.b.a), out = -(lx * d - lz * c) * .020 + beat * .10, side = -(lx * c + lz * d) * .020 + s * .30 * Math.sin(q.f); for (let i = 0; i < n; i++) { q.vx += ((clamp(out, -.8, .8) - q.x) * (q.b.big ? 70 : 120) - q.vx * 3.2) * h; q.x += q.vx * h; q.vz += ((clamp(side, -.8, .8) - q.z) * (q.b.big ? 70 : 120) - q.vz * 3.2) * h; q.z += q.vz * h; } q.x = clamp(q.x, -.12, .9); q.z = clamp(q.z, -.7, .7); q.g.rotation.set(q.x, -q.b.a, q.z); }
    /* indoors the frost goes, and leaves him wet */
    const inn = G.room ? 1 : 0; u.uFrost.value += ((inn ? .05 : 1) - u.uFrost.value) * (1 - Math.exp(-dt * (inn ? .16 : .10))); u.uWet.value += ((inn ? .95 : .45) - u.uWet.value) * (1 - Math.exp(-dt * (inn ? .20 : .05)));
  }

  { const Q = vkFirst.by.play, e0 = Q.enter, l0 = Q.leave, h0 = Q.hands; Q.enter = () => { e0(); setup(); W.on = 0; birch(1); for (const r of me.rigs) r.show(true); }; Q.leave = () => { l0(); birch(0); for (const s of ['L', 'R']) { const f = kr.arm[s].fore; f.rotation.set(f.rotation.x, 0, 0); } }; Q.hands = (H, dt) => { if (!ready) setup(); h0(H, dt); stand(H, dt); shade(); }; }
  vkFirst.early.push(w => { if (w === 'out') setup(); return []; }); Object.assign(Y, { stand, shade });
}
