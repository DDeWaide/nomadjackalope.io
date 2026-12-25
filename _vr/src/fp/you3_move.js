/* ---------- How his own body stands, walks and sits ----------
   The chest hangs under his head, the hips over his feet. A boot stays where it stands until he has gone too far from it, then it takes a step;
   while he walks each boot comes down with the game's own footfall, and the print in the snow lies under it. The sleeves run from the mitten
   over an elbow to the neck. The same body sits on the bench of the sleigh with a plaid over its knees. The plain figure of the flat game is only
   there for the shadow now, and lifts its arms when he does. */
if (vkYou.on) {
  const Y = vkYou, J = Y.J, u = Y.u, bones = Array.from({ length: J.n }, () => ({ matrixWorld: new T.Matrix4() })), B = i => bones[i].matrixWorld, UP = V(0, 1, 0), ZERO = new T.Matrix4().makeScale(0, 0, 0);
  const p0 = V(), p1 = V(), p2 = V(), p3 = V(), p4 = V(), p5 = V(), p6 = V(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), m0 = new T.Matrix4(), m1 = new T.Matrix4(), chest = new T.Matrix4(), hips = new T.Matrix4(), ONE = V(1, 1, 1), DOWN = V(0, -1, 0);
  const HANG = new T.Matrix4().makeTranslation(0, -1.62, -.115), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), D = { sx: 0, sy: 0, sz: 0, vx: 0, vy: 0, vz: 0, tip: 0, tv: 0, on: 0, side: 0, x: 0, y: 0, z: 0 };
  let cloth = null, hair = null;
  function make() {
    const sk = new T.Skeleton(bones, bones.map(() => new T.Matrix4())); sk.update = function () { const A = this.boneMatrices; for (let i = 0; i < bones.length; i++) bones[i].matrixWorld.toArray(A, i * 16); if (this.boneTexture !== null) this.boneTexture.needsUpdate = true; };
    const mk = (g, m, n) => { const o = new T.SkinnedMesh(g, m); o.bind(sk, new T.Matrix4()); o.bindMode = 'detached'; o.frustumCulled = false; o.matrixAutoUpdate = false; o.castShadow = false; o.receiveShadow = true; o.boundingSphere = new T.Sphere(V(), 60); o.userData.vkR = -1; o.userData.vkKeep = 1; o.name = n; return o; };
    cloth = mk(Y.shape(), Y.cloth(), 'his body'); hair = mk(Y.hair(), Y.strands(), 'his hair'); Y.meshes = [cloth, hair];
  }
  const show = on => { if (!cloth) { if (!on) return; make(); } if (on) { if (cloth.parent !== scene) scene.add(cloth, hair); } else { cloth.removeFromParent(); hair.removeFromParent(); } };

  /* --- frames. A limb lies along its own y axis, x to his left --- */
  const frame = (out, from, to, left, stretch = 1) => { p5.copy(from).sub(to).normalize(); p4.copy(left).addScaledVector(p5, -left.dot(p5)).normalize(); p6.crossVectors(p4, p5); out.makeBasis(p4, p5, p6); const E = out.elements; if (stretch !== 1) { E[4] *= stretch; E[5] *= stretch; E[6] *= stretch; } out.setPosition(from); return out; };
  const V3 = a => V(a[0], a[1], a[2]), rest = {}; for (const [k, a, b] of [['th', Y.HIP, Y.KNEE], ['sh', Y.KNEE, Y.ANK]]) rest[k] = [1, -1].map(e => { const f = V3(a), t = V3(b); f.x *= e; t.x *= e; return { inv: frame(new T.Matrix4(), f, t, V(1, 0, 0)).invert(), l: f.distanceTo(t) }; }); const restF = [1, -1].map(e => new T.Matrix4().makeTranslation(-e * Y.ANK[0], -Y.ANK[1], -Y.ANK[2]));
  const left = V(), ahead = V(), hj = V(), kn = V(), an = V();
  /* hip, ankle, and which way the knee goes. long: the leg may stretch (on the bench nobody sees how long a shin is) */
  function leg(i, H_, A_, yaw, pitch, knee) {
    const b = J.leg[i], T_ = rest.th[i], C_ = rest.sh[i], L1 = T_.l, L2 = C_.l; p0.copy(A_).sub(H_); let d = p0.length(); const top = (L1 + L2) * .995; if (!knee && d > top) { A_.addScaledVector(p0, -(d - top) / d); d = top; p0.copy(A_).sub(H_); } p0.divideScalar(d || 1);
    if (knee) kn.copy(knee); else { const x = clamp((L1 * L1 - L2 * L2 + d * d) / (2 * Math.max(d, .05)), -L1, L1), h = Math.sqrt(Math.max(0, L1 * L1 - x * x)); p1.copy(ahead).addScaledVector(left, (i ? -1 : 1) * .16).addScaledVector(p0, -ahead.dot(p0)).normalize(); kn.copy(H_).addScaledVector(p0, x).addScaledVector(p1, h); }
    B(b).multiplyMatrices(frame(m0, H_, kn, left, H_.distanceTo(kn) / L1), T_.inv); B(b + 1).multiplyMatrices(frame(m0, kn, A_, left, kn.distanceTo(A_) / L2), C_.inv);
    q0.setFromAxisAngle(UP, yaw); q1.setFromAxisAngle(p1.set(1, 0, 0), pitch); m0.compose(A_, q0.multiply(q1), ONE); B(b + 2).multiplyMatrices(m0, restF[i]);
  }

  /* --- the sleeves --- */
  const AY = Y.AY, P = AY.map(() => V()), X = V(), T_ = V(), Z = V(), R0 = V(0, -.25, -1).normalize(), sh = V(), el = V(), nk = V(), armAt = [{ el: V(), sh: V(), wr: V(), on: 0 }, { el: V(), sh: V(), wr: V(), on: 0 }];
  function arm(i, wr, on, yaw) {
    const j0 = J.arm[i], e = i ? -1 : 1, A = armAt[i]; A.on = on; if (!on) { for (let k = 0; k < 9; k++) B(j0 + k).copy(ZERO); return; }
    sh.set(e * .178, 1.350, -.010).applyMatrix4(chest); nk.set(e * .046, 1.398, -.022).applyMatrix4(chest); p0.copy(wr).sub(sh); let d = p0.length(), L1 = Y.LB, L2 = Y.LA; p0.divideScalar(d || 1); if (d > L1 + L2 - .01) { const k = d / (L1 + L2 - .01); L1 *= k; L2 *= k; } const x = (L1 * L1 - L2 * L2 + d * d) / (2 * Math.max(d, .06)), h = Math.sqrt(Math.max(.0004, L1 * L1 - x * x));
    p1.copy(left).multiplyScalar(e * .42).addScaledVector(ahead, -.28); p1.y -= 1; p1.addScaledVector(p0, -p1.dot(p0)).normalize(); el.copy(sh).addScaledVector(p0, x).addScaledVector(p1, h); A.el.copy(el); A.sh.copy(sh); A.wr.copy(wr);
    P[0].copy(wr); P[1].copy(wr).lerp(el, AY[1] / Y.LA); P[2].copy(wr).lerp(el, AY[2] / Y.LA); P[4].copy(el).lerp(sh, .07 / Y.LB); P[3].copy(P[2]).add(P[4]).multiplyScalar(.25).addScaledVector(el, .5); P[5].copy(el).lerp(sh, .16 / Y.LB); P[6].copy(el).lerp(sh, .24 / Y.LB); p2.copy(sh).lerp(nk, .45); P[7].copy(P[6]).add(p2).multiplyScalar(.25).addScaledVector(sh, .5); P[7].y += .006; P[8].copy(nk);
    T_.copy(P[1]).sub(P[0]).normalize(); q0.setFromAxisAngle(UP, -yaw); p2.copy(T_).applyQuaternion(q0); q1.setFromUnitVectors(R0, p2); X.set(1, 0, 0).applyQuaternion(q1).applyQuaternion(q0.setFromAxisAngle(UP, yaw));
    for (let k = 0; k < 9; k++) { T_.copy(P[Math.min(8, k + 1)]).sub(P[Math.max(0, k - 1)]).normalize(); X.addScaledVector(T_, -X.dot(T_)).normalize(); Z.crossVectors(X, T_); const M_ = B(j0 + k).makeBasis(X, T_, Z); M_.setPosition(P[k].x - T_.x * AY[k], P[k].y - T_.y * AY[k], P[k].z - T_.z * AY[k]); }
  }

  /* --- chest, beard and what they do when he moves --- */
  function upper(yaw, y, off, dt, wind) {
    const e = VR.me.eye, l = VR.me.look, bx = Math.sin(yaw), bz = Math.cos(yaw), t = U.uTime.value; left.set(bz, 0, -bx); ahead.set(bx, 0, bz); q0.setFromAxisAngle(UP, yaw); /* he breathes, and when he laughs his belly laughs with him */ const br = Math.sin(t * 1.5) * .006 + (man.laugh > 0 ? Math.sin(t * 23) * .009 : 0); chest.compose(p0.set(e.x - bx * off, y, e.z - bz * off), q0, p1.set(1 + br, 1 + br * .15, 1 + br * 1.6)); B(J.chest).copy(chest);
    const rot = Math.atan2(VR.me.flat.x, VR.me.flat.z), d = clamp(wrap(rot - yaw), -.95, .95), back = (off - .105) * .24; if (!D.on) { D.tip = 0; D.tv = 0; D.sx = D.sy = D.sz = D.vx = D.vy = D.vz = 0; D.x = e.x; D.y = e.y; D.z = e.z; D.on = 1; }
    /* the end of the beard comes after the chin, and swings past it a little */
    const n = Math.max(1, Math.ceil(dt / .012)), h = Math.min(dt, .06) / n, k = 1 / Math.max(dt, .004); let vx = clamp((e.x - D.x) * k, -7, 7), vy = clamp((e.y - D.y) * k, -3, 3), vz = clamp((e.z - D.z) * k, -7, 7); D.x = e.x; D.y = e.y; D.z = e.z; if (wind) { vx = wind.x; vy = wind.y; vz = wind.z; }
    const gx = -vx * .0085 + Math.sin(t * 2.1) * .0015, gy = -vy * .012 - Math.abs(vx + vz) * .0008, gz = -vz * .0085 + Math.cos(t * 1.7) * .0015; for (let i = 0; i < n; i++) { D.tv += ((d * .30 - D.tip) * 70 - D.tv * 6.5) * h; D.tip += D.tv * h; D.vx += ((gx - D.sx) * 95 - D.vx * 7) * h; D.sx += D.vx * h; D.vy += ((gy - D.sy) * 120 - D.vy * 9) * h; D.sy += D.vy * h; D.vz += ((gz - D.sz) * 95 - D.vz * 7) * h; D.sz += D.vz * h; }
    /* it never swings into him */ const into = D.sx * bx + D.sz * bz, s = into < -.012 ? -.012 - into : 0; u.uSway.value.set(D.sx + bx * s, D.sy, D.sz + bz * s);
    p0.set(e.x - bx * back, e.y - .004, e.z - bz * back); m0.compose(p0, q0.setFromAxisAngle(UP, yaw + d * .80), ONE); B(J.chin).multiplyMatrices(m0, HANG); /* its end lies on the breast, wherever the chin goes */ p0.set(e.x - bx * (off - .105), e.y - .004, e.z - bz * (off - .105)); m0.compose(p0, q0.setFromAxisAngle(UP, yaw + clamp(D.tip, -.6, .6)), ONE); B(J.tip).multiplyMatrices(m0, HANG);
    /* how far the trip has gone with him, read off the flat game's own figure */
    const f = man.n; u.uBe.value = clamp((f.beard.scale.y - .34) / .78); u.uBd.value = clamp((f.belly.scale.x - .8) / .42); Y.fleeceC.setRGB(.17, .165, .155).lerp(Y.white, clamp(U.uFur.value * 1.3));
    /* what cannot be seen is not sent: no fur in autumn, no skirt on the bench, no plaid on his feet */
    const on_ = u.uSit.value > .5; cloth.geometry.setDrawRange(0, on_ ? Infinity : Y.tail); hair.geometry.setDrawRange(0, Y.hairEnd[U.uFur.value < .03 && !on_ ? 0 : on_ ? 1 : 2]);
  }
  /* who looks down at himself puts his head forward: the body stays behind his eyes */
  const offOf = () => .105 + .130 * sstep(.25, .97, -VR.me.look.y);

  /* --- on his feet --- */
  const feet = [1, -1].map(e => ({ e, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, up: 0, air: 0, t: 0, fx: 0, fz: 0, fa: 0, px: 0, pz: 0 })), BALL = .135; let last = null;
  const lead = () => (K.creep > .5 ? .42 : .74) * .40, floorAt = (x, z) => groundH(x, z) + U.uSnow.value * .05;
  function walk(dt, S, cx, cz, yaw) {
    const v = Math.hypot(K.vx, K.vz), ride = clamp(K.ride || 0), go = v > .5 && ride < .3 && !K.act, sn = Math.sin(yaw), cs = Math.cos(yaw), len = K.creep > .5 ? .42 : .74, dx = v > .01 ? K.vx / v : 0, dz = v > .01 ? K.vz / v : 0; if (last === null || Math.hypot(cx - D.cx, cz - D.cz) > 1.2) { last = null; } D.cx = cx; D.cz = cz;
    for (const f of feet) { f.hx = cx + cs * f.e * .118 + sn * .070; f.hz = cz - sn * f.e * .118 + cs * .070; f.ha = yaw + f.e * .13; }
    if (last === null) for (const f of feet) { f.x = f.hx; f.z = f.hz; f.yaw = f.ha; f.air = 0; f.up = f.pitch = 0; f.fx = f.x; f.fz = f.z; f.fa = f.yaw; }
    if (go) {
      const phi = clamp(K.foot / len), next = K.side > 0 ? 1 : 0, sw = feet[next], st = feet[1 - next];
      if (last !== K.side && last !== null) { /* one foot has come down, the other leaves the ground */ if (st.air) { st.air = 0; st.up = 0; } sw.fx = sw.x; sw.fz = sw.z; sw.fa = sw.yaw; }
      if (!sw.air) { sw.air = 1; sw.fx = sw.x; sw.fz = sw.z; sw.fa = sw.yaw; sw.t = 0; } if (st.air) { st.air = 0; }
      const rem = (len - K.foot) + len * .40, tx = cx + dx * rem + cs * sw.e * .10 + sn * .03, tz = cz + dz * rem - sn * sw.e * .10 + cs * .03, k = phi * phi * (3 - 2 * phi); sw.x = mix(sw.fx, tx, k); sw.z = mix(sw.fz, tz, k); sw.yaw = sw.fa + wrap(yaw + sw.e * .08 - sw.fa) * k; sw.up = Math.pow(Math.sin(Math.PI * phi), .8) * (.055 + .022 * v); sw.pitch = .95 * sstep(.45, .0, phi) - .30 * Math.exp(-Math.pow((phi - .92) / .16, 2));
      const behind = (cx - st.x) * dx + (cz - st.z) * dz; st.up = 0; st.pitch = .95 * sstep(.10, .52, behind);
    } else for (let i = 0; i < 2; i++) { const f = feet[i], o = feet[1 - i];
      if (ride > .05) { f.x = f.hx; f.z = f.hz; f.yaw = f.ha; f.air = 0; f.up = ride * .16; f.pitch = 0; continue; }
      if (!f.air) { f.up = 0; f.pitch *= Math.exp(-dt * 12); if (!o.air && (Math.hypot(f.hx - f.x, f.hz - f.z) > .135 || Math.abs(wrap(f.ha - f.yaw)) > .5)) { f.air = 2; f.t = 0; f.fx = f.x; f.fz = f.z; f.fa = f.yaw; } }
      else { if (f.air === 1) { f.air = 2; f.t = .35; f.fx = f.x; f.fz = f.z; f.fa = f.yaw; } f.t = Math.min(1, f.t + dt * 3.7); const k = f.t * f.t * (3 - 2 * f.t); f.x = mix(f.fx, f.hx, k); f.z = mix(f.fz, f.hz, k); f.yaw = f.fa + wrap(f.ha - f.fa) * k; f.up = Math.sin(Math.PI * f.t) * .055; f.pitch = .35 * sstep(.5, 0, f.t); if (f.t >= 1) { f.air = 0; f.up = 0; } } }
    last = K.side;
  }
  function stand(dt, S, H) {
    show(1); u.uSit.value = 0; const e = VR.me.eye, yaw = S.body, off = offOf(), bx = Math.sin(yaw), bz = Math.cos(yaw), cx = e.x - bx * off, cz = e.z - bz * off, y = e.y - 1.62; upper(yaw, y, off, dt); walk(dt, S, cx, cz, yaw);
    /* hips: under the chest, drawn a little to the feet, and never through the ground when he ducks */
    const f0 = feet[0], f1 = feet[1], v = Math.hypot(K.vx, K.vz), pull = .22 * clamp(1 - v), hx = mix(cx, (f0.x + f1.x) / 2 - bx * .05, pull), hz = mix(cz, (f0.z + f1.z) / 2 - bz * .05, pull), idle = Math.sin(U.uTime.value * .47) * .010 * clamp(1 - v), low = Math.max(0, S.y - y), hy = Math.max(y + low * .10, S.y + .24 - Y.HIP[1]) - .010 * clamp(v), sway = (f0.up - f1.up) * .25 * clamp(v);
    q0.setFromAxisAngle(UP, yaw); q1.setFromAxisAngle(p1.set(0, 0, 1), sway); hips.compose(p0.set(hx + bz * idle, hy, hz - bx * idle), q0.multiply(q1), ONE); B(J.hip).copy(hips); B(J.sleigh).copy(ZERO);
    for (let i = 0; i < 2; i++) { const f = feet[i], c = Math.cos(f.pitch), s = Math.sin(f.pitch), g = (f.air ? Math.max(floorAt(f.x, f.z), S.y - .2) : floorAt(f.x, f.z)) + f.up, a = Y.ANK[1], fx = Math.sin(f.yaw), fz = Math.cos(f.yaw), z = BALL - BALL * c + a * s, h = a * c + BALL * s; hj.set(f.e * Y.HIP[0], Y.HIP[1], 0).applyMatrix4(hips); an.set(f.x + fx * z, g + h, f.z + fz * z); leg(i, hj, an, f.yaw, f.pitch); }
  }

  /* --- the shadow: the flat figure does what he does. Its places in the world are those of first.js a moment ago, moved with the chest; the picture's own walk through
     the scene does the rest, so nothing here goes through its hundred parts --- */
  const AXE = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, Math.PI, 0)), qT = new T.Quaternion(), qH = new T.Quaternion(), qI = new T.Quaternion(), qL = new T.Quaternion(), qW = new T.Quaternion(), turnOf = (q, o) => q.setFromRotationMatrix(m0.extractRotation(o.matrixWorld));
  /* turns o so that it points along d; q: how its parent stands. Leaves its own stand in qW */
  const limb = (o, q, d) => { qI.copy(q).invert(); p0.copy(d).normalize().applyQuaternion(qI); o.quaternion.setFromUnitVectors(DOWN, p0); qW.copy(q).multiply(o.quaternion); };
  function shade(S, axe) {
    const n = man.n, r = man.root.position, dx = chest.elements[12] - r.x, dz = chest.elements[14] - r.z; r.x += dx; r.z += dz; turnOf(qT, n.torso); turnOf(qH, n.hip);
    for (let i = 0; i < 2; i++) { const A = armAt[i]; if (!A.on) continue; const a = i ? n.armR : n.armL, f = i ? n.foreR : n.foreL; p1.setFromMatrixPosition(a.matrixWorld); p1.x += dx; p1.z += dz; p2.copy(A.el).sub(p1).normalize(); p1.addScaledVector(p2, .29); limb(a, qT, p2); qL.copy(qW); limb(f, qL, p2.copy(A.wr).sub(p1)); if (i && axe && axe.visible && n.axe.visible) { q1.setFromRotationMatrix(axe.matrix).multiply(AXE); n.axe.quaternion.copy(qW.invert()).multiply(q1); } }
    for (let i = 0; i < 2; i++) { const b = J.leg[i], e = i ? -1 : 1, t = i ? n.legR : n.legL, h = i ? n.shinR : n.shinL; p1.set(e * Y.HIP[0], Y.HIP[1], 0).applyMatrix4(B(b)); p2.set(e * Y.KNEE[0], Y.KNEE[1], Y.KNEE[2]).applyMatrix4(B(b)); p3.set(e * Y.ANK[0], Y.ANK[1], Y.ANK[2]).applyMatrix4(B(b + 1)); p3.sub(p2); p2.sub(p1); limb(t, qH, p2); qL.copy(qW); limb(h, qL, p3); }
  }
  const unbend = () => { const n = man.n, q = man.P || {}; for (const [k, s] of [['L', 'l'], ['R', 'r']]) { n['fore' + k].rotation.set(q[s + 'f'] || 0, 0, 0); n['leg' + k].rotation.set(q[s + 'l'] || 0, 0, 0); n['shin' + k].rotation.set(q[s + 's'] || 0, 0, 0); } };

  /* --- in the wood --- */
  { const W = vkFirst.by.play, e0 = W.enter, l0 = W.leave, h0 = W.hands, own = () => vkFirst.own; W.enter = () => { e0(); D.on = 0; last = null; show(1); for (const m of own().S.fused) m.visible = false; }; W.leave = () => { l0(); show(0); for (const m of own().S.fused) m.visible = true; unbend(); };
    W.hands = (H, dt) => { h0(H, dt); const O = own(), S = O.S; O.beard.visible = false; stand(dt, S, H); for (let i = 0; i < 2; i++) { const a = O.arms[i]; a.fore.visible = a.up.visible = a.fur.visible = false; arm(i, a.wr, a.hand.visible, S.body); if (a.hand.visible) { a.rib.matrix.copy(B(J.arm[i])); a.rib.matrixWorldNeedsUpdate = true; if (!i) { const E = O.lap.matrixWorld.elements, L = armAt[0].el; E[12] += (L.x - a.el.x) * .52; E[13] += (L.y - a.el.y) * .52; E[14] += (L.z - a.el.z) * .52; } } } shade(S, O.axe); };
    /* his prints lie where his boots come down */
    const s0 = Stamps.add; Stamps.add = function (x, z, sx, sz, rot, cell, k) { if (cell === 0 && VR.persp === 'first' && G.mode === 'play') { const v = Math.hypot(K.vx, K.vz) || 1, l = lead() + .05; x += K.vx / v * l; z += K.vz / v * l; } return s0.call(this, x, z, sx, sz, rot, cell, k); }; }

  /* --- on the bench, and later on his cloud --- */
  const wind = V(), wrist = V(), fw = V();
  function onBench(H, dt) {
    if (!vkSeat.arms) return; show(1); u.uSit.value = 1; if (vkS2.lap) vkS2.lap.visible = false; const r = sleigh.root, M_ = r.matrixWorld, yaw = r.rotation.y, e = VR.me.eye, off = offOf() - .005, t = U.uTime.value; if (r.parent) r.updateMatrixWorld(true); fw.set(Math.sin(yaw), 0, Math.cos(yaw)); const sp = G.mode === 'fly' ? speed() * .28 : 1.5; wind.copy(fw).multiplyScalar(sp * (1 + .35 * Math.sin(t * 5.3) * Math.sin(t * 3.1))); wind.x += Math.sin(t * 4.1) * .8; wind.y = -.6 + Math.sin(t * 6.7) * .7;
    upper(yaw, e.y - 1.62, off, dt, wind); hips.copy(M_).multiply(m0.makeTranslation(0, 1.20 - Y.HIP[1], -.47)); B(J.hip).copy(hips); B(J.sleigh).copy(M_);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, w = Math.sin(t * 1.3 + i * 2) * .008; hj.set(s * .105, 1.20, -.47).applyMatrix4(M_); p3.set(s * (.172 + w), 1.145, .185).applyMatrix4(M_); an.set(s * .168, .598, .325).applyMatrix4(M_); leg(i, hj, an, yaw + s * .16, 0, p3); }
    sleeves(H, yaw);
  }
  function sleeves(H, yaw) { for (let k = 0; k < 2; k++) { const a = vkSeat.arms[k]; a.fore.visible = a.up.visible = false; /* the hand hangs in the scene itself */ wrist.copy(a.fore.position).applyMatrix4(H[k].grp.matrix); arm(k, wrist, H[k].on, yaw); } }
  function cloud(H, dt) { /* he stands in the mist and sees himself fly past */
    show(1); u.uSit.value = 0; const e = VR.me.eye, rot = Math.atan2(VR.me.flat.x, VR.me.flat.z), d = wrap(rot - (D.yaw === undefined || !D.on ? rot : D.yaw)); if (D.yaw === undefined || !D.on) D.yaw = rot; else if (Math.abs(d) > .6) D.yaw = wrap(D.yaw + (d - Math.sign(d) * .6) * (1 - Math.exp(-dt * 6))); const yaw = D.yaw, off = offOf(), bx = Math.sin(yaw), bz = Math.cos(yaw), y = e.y - 1.62; upper(yaw, y, off, dt); hips.copy(chest); B(J.hip).copy(chest); B(J.sleigh).copy(ZERO);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; hj.set(s * Y.HIP[0], Y.HIP[1], 0).applyMatrix4(hips); an.set(s * .118, Y.ANK[1], .07).applyMatrix4(hips); leg(i, hj, an, yaw + s * .13, 0); } if (vkSeat.arms) sleeves(H, yaw); }
  { const h0 = vkHands; vkHands = (H, dt) => { h0(H, dt); onBench(H, dt); }; const a0 = vkShowArms; vkShowArms = on => { a0(on); if (vkS2.lap) vkS2.lap.visible = false; D.on = 0; show(on); }; const N = vkFirst.by.moon, h1 = N.hands; N.hands = (H, dt) => { h1(H, dt); if (Mn.sh) cloud(H, dt); }; }

  /* made and drawn once while the title still says packing */
  vkFirst.early.push(() => { if (!cloth) make(); return [cloth, hair]; });
}
