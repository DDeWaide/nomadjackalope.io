/* ---------- The showman's hands: how they hold, move and see their light ----------
   Two gloves (16_gloves.js, painted by 16_gloves_paint.js) at the places of the player's own hands, in god mode, at the chest and in the
   parlour. In first person the heroes have hands of their own: these come only with the pointer, while a menu is open. Tier high only; two draws.
   A hand sits on the headset's grip pose: the palm round the handle, the thumb along it. The stick and the pointer lie on the pointing ray,
   which leaves the fist at about 45 degrees on a Quest controller, just where a forefinger points. The poses below were worked out for that:
   fingertips on the wood, the lantern's ring over the forefinger. Nothing here changes how lantern, stick or pointer move. */
{
  const T = THREE, rad = Math.PI / 180, TILT = .42, CT = Math.cos(TILT), SF = Math.sin(TILT);
  /* 24 numbers: the thumb's turn (a vector, degrees), its two joints; for each finger three bends and a spread; where in the hand the grip pose lies (mm).
     at: the hold itself. Added to it: trig and grip as far as they are pressed, idle while the forefinger is off the trigger, loose while the thumb is off everything */
  const HOLD = {
    stick: { at: [4.4, -21.3, -13.2, 4, 3, 18.5, 11, 6, 8.1, 51, 69, 49, -14, 80, 64, 29, -14, 88, 79, 52, -14, 12, 72, -33], trig: [0, 2, 0, 0, 6, .8, 39.6, 25.4, 7.8, 1, 1, 2, 0, 1, 1, 2], grip: [0, 1, -1, 1, 5, 0, 1, 2, 0, 3, 5, 6, 0, 4, 5, 8, 0, 4, 6, 9], idle: [0, 0, 0, 0, 0, -9, -5, -3, 0], loose: [-3, -7, 7, -3, -4] },
    lamp: { at: [-5.2, 1.1, -7.1, 17.8, 27.2, 76, 66, 36, 5, 56, 74, 40, -1, 52, 72, 40, -3, 47, 66, 36, -4, -11.3, 92.6, -28], trig: [0, 0, 0, 2, 5, 0, 8, 12, 0, 1, 2, 2], grip: [0, 0, 0, 0, 3, 0, 2, 2, 0, 5, 9, 8, 0, 8, 12, 10, 0, 10, 14, 12], idle: [0], loose: [-2, -5, 5, -3, -5] },
    rod: { at: [-4.2, -11, -15.7, 3, 5, 5, 34.8, 21.7, 0, 18, 88, 52, 8, 22, 88, 36, -3, 20, 84, 33, -5, 6, 72, -29], trig: [0, 1, 0, 2, 10, 1, 9, 9, 0, 2, 2, 2], grip: [0, 0, 0, 0, 2, 0, 2, 2, 0, 4, 2, 4, 0, 16, 4, 8, 0, 20, 4, 10], idle: [0, 0, 0, 0, 0, -5, -4, -2, 0], loose: [-2, -4, 4, -2, -3] },
    free: { at: [6, 12, -4, 12, 16, 20, 26, 12, 1, 27, 32, 16, 0, 32, 36, 18, -1, 35, 36, 18, -2, 6, 72, -29], trig: [0, 0, 0, 0, 0, 22, 40, 24, 0], grip: [4, 8, -4, 10, 18, 0, 0, 0, 0, 40, 50, 26, 0, 40, 50, 26, 0, 40, 48, 26], idle: [0], loose: [0] } };
  const N = 24, GL = VR.gloves = { h: null, HOLD, show: [0, 0] };

  /* a hand's own space (metres) to a right hand's grip pose; the left one is seen in a mirror */
  const gripOf = (m, gx, gy, gz) => { const x = gx * .001, y = gy * .001, z = gz * .001, e = m.elements; e[0] = 0; e[1] = -SF; e[2] = CT; e[4] = 0; e[5] = -CT; e[6] = -SF; e[8] = 1; e[9] = e[10] = 0; e[12] = -z; e[13] = SF * x + CT * y; e[14] = -CT * x + SF * y; e[3] = e[7] = e[11] = 0; e[15] = 1; return m; };
  /* On a Touch Plus controller the ray leaves the grip here and goes this way. Another controller may point a little differently: then the
     hand turns and moves a little (28 degrees and 3 centimetres at most), so that stick and pointer still lie in it */
  const RAY = { o: new V3(-.0100, -.0232, -.0457), d: new V3(-.1219, -.7018, -.7018).normalize() }, REST = RAY.o.clone().addScaledVector(RAY.d, -.055), _f = new M4(), _fq = new Q4(), _fp = new V3(), _fa = new V3(), NOQ = new Q4();
  const fit = (H, h, q, on, dt) => {
    if (on) { _fq.copy(q.rq).invert(); _fa.set(0, 0, -1).transformDirection(h.g.matrix).applyQuaternion(_fq); _fa.x *= H.side; _fp.setFromMatrixPosition(h.g.matrix).sub(q.rp).applyQuaternion(_fq); _fp.x *= H.side; _fp.addScaledVector(_fa, -.055); _fq.setFromUnitVectors(RAY.d, _fa); const a = 2 * Math.acos(Math.min(1, Math.abs(_fq.w))); if (a > .49) _fq.slerp(NOQ, 1 - .49 / a); _fa.copy(REST).applyQuaternion(_fq); _fp.sub(_fa).clampLength(0, .03); } else { _fq.identity(); _fp.set(0, 0, 0); }
    const k = H.fresh ? 1 : 1 - Math.exp(-dt * 9); H.fq.slerp(_fq, k); H.fp.lerp(_fp, k); return _f.compose(H.fp, H.fq, ONE);
  };

  GL.make = () => {
    const S = VR.gloveShape(), paint = VR.glovePaint(S.F), geo = new T.BufferGeometry(), F32 = (a, n) => new T.Float32BufferAttribute(a, n);
    geo.setAttribute('position', F32(S.P, 3)); geo.setAttribute('normal', F32(S.N, 3)); geo.setAttribute('aF', F32(S.AF, 4)); geo.setAttribute('aW', F32(S.AW, 3)); geo.setAttribute('aX', F32(S.AX, 3)); geo.setAttribute('aS', F32(S.AS, 4)); geo.setIndex(S.I); geo.boundingSphere = new T.Sphere(new V3(0, .02, -.02), .23);
    GL.J = S.F.map(f => f.p.map(p => new V3(...p).multiplyScalar(.001))); GL.A = S.F.map(f => f.ax.map(a => new V3(...a))); GL.R = S.F.map(f => [f.r[0], f.r[2], f.r[4], f.r[5]].map(r => r * .001)); S.P = S.N = S.AF = S.AW = S.AX = S.AS = S.I = null;
    /* of stick and pointer only the brass shines, not the wood */
    for (const m of [wandMat, stickMat]) m.fragmentShader = m.fragmentShader.replace('step(.5, vC.r)', 'step(.4, vC.r - vC.b)');
    for (const h of hands) { if (h.stick) knob(h.stick); if (h.wand) birch(h.wand); } GL.h = [0, 1].map(i => { const m = new T.Mesh(geo, paint()); m.name = 'glove'; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = 64.2; m.userData.vkR = -1; rigS.add(m); return { i, side: i ? 1 : -1, m, u: m.material.uniforms, cur: new Float32Array(N), want: new Float32Array(N), fresh: true, inv: new M4(), wr: new V3(), fq: new Q4(), fp: new V3(), shut: 0, pull: 0, idle: 0, loose: 0 }; });
    GL.h.forEach((H, i) => { shaded(hands[i].stick, H, 'stick', 0); shaded(hands[i].wand, H, 'rod', -.0815); });
  };

  /* Hands hold stick and pointer now, and their ends look him in the face. Turned parts are added to a mesh: rings along z (radius, z), a
     colour or a function that gives one */
  const turned = (m, g, parts) => {
    const A = ['position', 'normal', 'color'].map(k => g ? [...g.attributes[k].array] : []), I = g ? [...g.index.array] : [], c = new T.Color();
    for (const [pts, col, z, x = 0, y = 0, seg = 26] of parts) { const k = new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg).rotateX(Math.PI / 2), b = A[0].length / 3, p = k.attributes.position, n = k.attributes.normal, w = pts.length; for (let i = 0; i < p.count; i++) { A[0].push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); A[1].push(n.getX(i), n.getY(i), n.getZ(i)); c.set(typeof col === 'function' ? col(i % w, Math.floor(i / w) % seg) : col).convertLinearToSRGB(); A[2].push(c.r, c.g, c.b); } for (const i of k.index.array) I.push(b + i); }
    const o = new T.BufferGeometry(); ['position', 'normal', 'color'].forEach((k, i) => o.setAttribute(k, new T.Float32BufferAttribute(A[i], 3))); o.setIndex(I); m.geometry = o;
  };
  const BRASS = 0xd2a04a, DARK = 0x8a6426, RING = [[.0106, -.0042], [.0124, -.0036], [.0128, -.0012], [.0119, 0], [.0128, .0012], [.0124, .0036], [.0106, .0042]], h01 = (a, b) => { const s = Math.sin(a * 91.3 + b * 47.7) * 43758.5; return s - Math.floor(s); };
  /* the hazel stick once more, on the same curve and to the same tip, but fine enough for eyes a forearm away: bark with pale dots and two knots,
     and a grip of dark cord wound round it */
  const hazel = m => {
    const zs = [], S = 14, P = [], C = [], I = [], c = new T.Color(), c2 = new T.Color(), L = STICK.long; for (let z = .124; z > -L; z -= z > -.002 ? .00125 : z > -.2 ? .008 : .013) zs.push(z); zs.push(-L);
    zs.forEach((z, i) => { const t = (.125 - z) / (L + .125), cord = z > .016 && z < .116, w = 6.2832 * z / .0050; for (let j = 0; j < S; j++) { const a = j / S * 6.2832, k1 = Math.exp(-Math.pow((t - .42) * 52, 2)), k2 = Math.exp(-Math.pow((t - .71) * 60, 2)), wind = cord ? .5 + .5 * Math.cos(w + a) : 0, r = cord ? .0099 + .0009 * Math.sqrt(wind) : (.0086 - .0048 * t) * (1 + .05 * Math.sin(a * 3 + z * 41) + .03 * Math.sin(a * 5 - z * 90)) + k1 * (.0021 + .0014 * Math.cos(a - 1)) + k2 * (.0015 + .0012 * Math.cos(a + 2));
      P.push(STICK.x(z) - STICK.x(0) + Math.cos(a) * r, STICK.y(z) - STICK.y(0) + Math.sin(a) * r, z); if (cord) c.set(0x5c3018).lerp(c2.set(0x1c0d06), 1 - wind); else { c.set(0x6a4c33).lerp(c2.set(0x94734e), .5 + .5 * Math.sin(a * 2 + z * 60 + Math.sin(z * 23) * 2)); if (h01(i, j) > .92) c.lerp(c2.set(0xc2a77e), .75); c.multiplyScalar(1 - .5 * Math.max(k1, k2) * (.5 + .5 * Math.cos(t * 900))); } c.convertLinearToSRGB(); C.push(c.r, c.g, c.b); } });
    for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S; I.push(a, a + S, b, b, a + S, b + S); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  };
  const knob = m => { const at = z => [z, STICK.x(z) - STICK.x(0), STICK.y(z) - STICK.y(0)], old = m.geometry, z1 = -STICK.long; turned(m, hazel(m), [[[[.0001, -.0104], [.0034, -.0096], [.0056, -.0072], [.0062, -.0040], [.0056, -.0008], [.0047, .0008], [.0060, .0020], [.0061, .0036], [.0050, .0046], [.0052, .0180], [.0046, .0186]], i => i === 5 || i === 8 ? DARK : BRASS, ...at(z1)], [[[.0108, -.0065], [.0128, -.0060], [.0131, -.0035], [.0120, -.0014], [.0126, .0006], [.0119, .0040], [.0098, .0072], [.0064, .0094], [.0030, .0103], [.0001, .0105]], i => i === 3 ? DARK : BRASS, ...at(.121)], [RING, i => i === 3 ? DARK : BRASS, ...at(.012)]]); old.dispose(); };
  /* the pointer: a birch twig with its bark on, a turned handle of dark wood, brass at both ends of it and a small brass tip */
  const birch = m => {
    const n = 64, bark = [], S = 16; for (let i = 0; i <= n; i++) { const t = i / n; bark.push([.0041 + .0026 * t + .00035 * Math.sin(t * 23) + .0009 * Math.exp(-Math.pow((t - .37) * 34, 2)) + .0008 * Math.exp(-Math.pow((t - .71) * 40, 2)), -.130 + .200 * t]); }
    const mark = (i, j) => { const r = Math.floor(i / 2), s = Math.floor(h01(r, 1) * S), l = h01(r, 2) > .52 ? 1 + Math.floor(h01(r, 3) * 5) : 0, q = Math.abs(i / n - .37) < .009 || Math.abs(i / n - .71) < .009; return q ? 0x86705a : i % 2 === 0 && ((j - s + S) % S) < l ? 0x4c3a2c : h01(i, j * 3) > .84 ? 0xc6a878 : h01(i, j) > .5 ? 0xe6d8bd : 0xdccbac; };
    turned(m, null, [[bark, mark, 0, 0, 0, S], [[[.0072, .068], [.0092, .074], [.0099, .084], [.0096, .096], [.0084, .106], [.0089, .114], [.0098, .121], [.0090, .127]], i => i === 4 ? 0x3a1c0c : 0x62331a, 0], [[[.0062, .062], [.0084, .0630], [.0088, .0655], [.0080, .0670], [.0090, .0688], [.0088, .0710], [.0070, .0722]], i => i === 3 ? DARK : BRASS, 0], [[[.0084, .1235], [.0106, .1245], [.0109, .1265], [.0100, .1282], [.0104, .1300], [.0088, .1330], [.0055, .1352], [.0001, .1362]], i => i === 3 ? DARK : BRASS, 0], [[[.0001, -.1405], [.0030, -.1396], [.0052, -.1372], [.0060, -.1340], [.0054, -.1306], [.0044, -.1288], [.0056, -.1276], [.0055, -.1262], [.0040, -.1255]], i => i === 5 ? DARK : BRASS, 0]]);
  };

  const _g = new M4(), _p = [0, 1, 2, 3].map(() => new V3()), _q1 = new Q4(), _q2 = new Q4(), _q3 = new Q4(), _qs = new Q4(), _w = new V3(), _w2 = new V3(), _w3 = new V3(), _ax = new V3(), ZED = new V3(0, 0, 1), body = { yaw: 0, set: false };
  /* the bones in this pose, as capsules for the shades */
  const PALM = [[-13, 17, 1, 11.6, -25.5, 90, 2.5, 10.4], [11, 17, 1, 12, 27, 84, 1, 10]];
  const bones = H => {
    const a = H.cur, C = H.u.uC.value, A = H.u.uA.value; let o = 0;
    { const x = a[0], y = a[1], z = a[2], l = Math.hypot(x, y, z); H.u.uT.value.set(l > 1e-3 ? x / l : 1, l > 1e-3 ? y / l : 0, l > 1e-3 ? z / l : 0, l * rad); } A[1] = a[3] * rad; A[2] = a[4] * rad; for (let k = 0; k < 16; k++) A[4 + k] = a[5 + k] * rad;
    for (let f = 0; f < 5; f++) {
      const J = GL.J[f], X = GL.A[f], R = GL.R[f], k = f * 4; if (f) { _q1.setFromAxisAngle(ZED, A[k + 3]); _q1.multiply(_qs.setFromAxisAngle(X[0], A[k])); } else { const t = H.u.uT.value; _ax.set(t.x, t.y, t.z); _q1.setFromAxisAngle(_ax, t.w); }
      _q2.setFromAxisAngle(X[1], A[k + 1]).premultiply(_q1); _q3.setFromAxisAngle(X[2], A[k + 2]).premultiply(_q2); _p[0].copy(J[0]); _p[1].copy(J[1]).sub(J[0]).applyQuaternion(_q1).add(_p[0]); _p[2].copy(J[2]).sub(J[1]).applyQuaternion(_q2).add(_p[1]); _p[3].copy(J[3]).sub(J[2]).applyQuaternion(_q3).add(_p[2]);
      for (let s = 0; s < 3; s++) { const p = _p[s], q = _p[s + 1]; C[o++] = p.x; C[o++] = p.y; C[o++] = p.z; C[o++] = R[s]; C[o++] = q.x; C[o++] = q.y; C[o++] = q.z; C[o++] = R[s + 1]; }
    }
    for (const p of PALM) for (let k = 0; k < 8; k++) C[o++] = p[k] * .001;
    return o;
  };
  const rodIn = (H, o, m, z0, z1, r) => { const C = H.u.uC.value; if (!r) { C[o + 3] = 0; return; } _w.set(0, 0, z0).applyMatrix4(m).applyMatrix4(H.inv); C[o] = _w.x; C[o + 1] = _w.y; C[o + 2] = _w.z; C[o + 3] = r; _w.set(0, 0, z1).applyMatrix4(m).applyMatrix4(H.inv); C[o + 4] = _w.x; C[o + 5] = _w.y; C[o + 6] = _w.z; C[o + 7] = r; };
  /* where the arm would come from: shoulder and elbow, guessed from the head. The sleeve goes that way, the glove bends at the wrist */
  const wrist = (H, dt) => {
    const c = Math.cos(body.yaw), s = Math.sin(body.yaw), x = H.side * .19; _w.set(headR.p.x + x * c + .03 * s, headR.p.y - .27, headR.p.z - x * s + .03 * c); _w2.setFromMatrixPosition(H.m.matrix); _w3.copy(_w2).sub(_w); const l = Math.max(.02, _w3.length()), h = Math.sqrt(Math.max(.0004, .29 * .29 - l * l * .25)); _w3.divideScalar(l);
    _ax.set(H.side * .42 * c + .30 * s, -1, -H.side * .42 * s + .30 * c); _ax.addScaledVector(_w3, -_ax.dot(_w3)).normalize(); _w.addScaledVector(_w3, l * .5).addScaledVector(_ax, h); _w.applyMatrix4(H.inv).normalize();   /* the elbow, from the wrist, in the hand's space */
    let a = Math.acos(vrClamp(-_w.y, -1, 1)); _ax.set(-_w.z, 0, _w.x); const n = _ax.length() || 1; a = .92 * Math.tanh(a / .92); _ax.multiplyScalar(a / n); if (H.fresh) H.wr.copy(_ax); else H.wr.lerp(_ax, 1 - Math.exp(-dt * 13)); a = H.wr.length(); const u = H.u.uW.value; if (a > 1e-4) u.set(H.wr.x / a, H.wr.y / a, H.wr.z / a, a); else u.set(1, 0, 0, 0);
  };

  /* the light where he stands */
  const light = { sky: new T.Color(), low: new T.Color(), amb: new T.Color(), warm: new T.Color(), moon: 0, rim: 1 }, mixC = (c, r, g, b, r2, g2, b2, k) => c.setRGB(r + (r2 - r) * k, g + (g2 - g) * k, b + (b2 - b) * k), flame = new V3(), sun = new V3(.40, .80, .50).normalize();
  const lights = god => {
    const L = light, g = VR.cur; if (god) { /* night, from 0 to 1. In the forest and in the flight the winter is the night */ const n = g && g.id === 'fp' && g.G ? vrClamp(((g.G.winter || 0) - .3) * 1.6) : g && g.first && g.first.lamp ? vrClamp(g.first.lamp() * 1.1) : 1; if (g && g.id === 'fp') { /* the forest's golden autumn */ mixC(L.sky, .92, .66, .36, .145, .195, .305, n); mixC(L.low, .42, .20, .06, .042, .050, .072, n); } else { mixC(L.sky, .58, .62, .74, .145, .195, .305, n); mixC(L.low, .20, .17, .15, .042, .050, .072, n); } mixC(L.amb, .05, .04, .03, .012, .012, .016, n); L.warm.setRGB(1, .56, .24); L.moon = 1 - .25 * n; L.rim = .35 + .75 * n; }
    else { const U = Rm && Rm.uniforms, i = U && U.cIn ? U.cIn.value : null; L.sky.setRGB(.050, .046, .052); L.low.setRGB(.030, .020, .014); if (i) { L.low.r += i.x * .022; L.low.g += i.y * .022; L.low.b += i.z * .022; } L.amb.setRGB(.030, .020, .013); L.warm.setRGB(1, .58, .27); L.moon = 0; L.rim = 1.3; }
  };
  const lit = (H, god) => {
    const u = H.u, L = light, inv = H.inv, Q = u.uQ.value; u.uSky.value.copy(L.sky); u.uLow.value.copy(L.low); u.uAmb.value.copy(L.amb); u.uWarm.value.copy(L.warm); u.uMoonK.value = L.moon; u.uRim.value = L.rim; u.uE.value.copy(headR.p).applyMatrix4(inv); u.uUp.value.set(0, 1, 0).transformDirection(inv);
    /* the moon stands still in the world while he turns */
    { const c = Math.cos(-seen.yaw), s = Math.sin(-seen.yaw); u.uMoon.value.set(sun.x * c + sun.z * s, sun.y, -sun.x * s + sun.z * c).transformDirection(inv); }
    Q[3] = Q[7] = u.uL.value.w = 0;
    if (god && lamp.g.visible) { flame.set(0, LAMP_FLAME - .017, 0).applyMatrix4(lamp.g.matrix); flame.applyMatrix4(inv); u.uL.value.set(flame.x, flame.y, flame.z, lamp.u.uK.value * 2.9); }
    if (!god) { const U = Rm && Rm.uniforms, cand = U && U.cCand ? U.cCand.value.x / 3.3 : 1, up = U && U.cLamp ? U.cLamp.value.x / 6 : .7; _w.set(H.side * .72, .47, .34).applyMatrix4(inv); Q[0] = _w.x; Q[1] = _w.y; Q[2] = _w.z; Q[3] = 1.15 * cand; _w.set(0, 1.50, .92).applyMatrix4(inv); Q[4] = _w.x; Q[5] = _w.y; Q[6] = _w.z; Q[7] = 2.3 * up; }
  };

  /* where a hand holds them, stick and pointer lie in its shade. Worked out once, for the hold they were made for */
  const shaded = (mesh, H, pose, z) => {
    if (!mesh) return; const g = mesh.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, U = H.u.uC.value, m = new M4(), r = new Q4().setFromUnitVectors(new V3(0, 0, -1), RAY.d), v = new V3(), w = new V3(), a = new V3(), b = new V3(), d = new V3(); H.cur.set(HOLD[pose].at); bones(H); gripOf(m, H.cur[21], H.cur[22], H.cur[23]).invert();
    for (let i = 0; i < p.count; i++) { v.set(p.getX(i) * H.side, p.getY(i), p.getZ(i) + z); if (v.z < -.16) continue; v.applyQuaternion(r).add(RAY.o).applyMatrix4(m); w.set(n.getX(i) * H.side, n.getY(i), n.getZ(i)).applyQuaternion(r).transformDirection(m); let ao = 1;
      for (let k = 0; k < (VR.gloveCaps - 1) * 8; k += 8) { a.set(U[k], U[k + 1], U[k + 2]); b.set(U[k + 4], U[k + 5], U[k + 6]).sub(a); d.copy(v).sub(a); const t = vrClamp(d.dot(b) / b.lengthSq()), q = U[k + 3] + (U[k + 7] - U[k + 3]) * t; d.negate().addScaledVector(b, t); const l = d.length() || 1; ao *= 1 - vrClamp(w.dot(d) / l * .8 + .2) * Math.min(1, q * q / (l * l)) * .85; }
      const k = .22 + .78 * Math.pow(ao, .8); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); }
    H.fresh = true;
  };

  const NOISE = Float32Array.from({ length: N }, (_, i) => .55 + (i * .377) % 1 * .8);
  VR.gloveStep = dt => {
    if (!GL.h) return; const god = !!(VR.im && VR.stage); let any = false;   /* out in the world: sky and lantern. Else the parlour's candles */
    for (let i = 0; i < 2; i++) { const h = hands[i], L = lamp.g.visible && lamp.hand === i; GL.show[i] = L || h.g.visible ? L ? 'lamp' : h.stick && h.stick.visible ? 'stick' : h.wand && h.wand.visible ? 'rod' : 'free' : 0; if (GL.show[i]) any = true; if (h.wand) h.wand.position.z = GL.show[i] === 'rod' ? -.0815 : .03; }
    if (any) { lights(god); const y = yawOf(headR.q); let d = y - body.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (!body.set) { body.yaw = y; body.set = true; } else if (Math.abs(d) > .5) body.yaw += (d - Math.sign(d) * .5) * (1 - Math.exp(-dt * 5)); }
    for (const H of GL.h) {
      const k = GL.show[H.i]; H.m.visible = !!k; if (!k) { H.fresh = true; continue; }
      const h = hands[H.i], q = hand3[H.i], P = HOLD[k], gp = VR.xr && h.src && h.src.gamepad, b = gp && !h.src.hand ? gp.buttons : null, e = 1 - Math.exp(-dt * 24), E = H.fresh ? 1 : e, W = H.want, C = H.cur;
      /* trigger and grip as far as they are pressed; and what his fingers only rest on, for the controllers that know */
      const on = (n, d) => b && b[n] ? b[n].value : d, felt = n => !!(b && b[n] && (b[n].touched || b[n].pressed)); H.pull += (on(0, q.trigNow) - H.pull) * E; H.shut += (on(1, q.gripNow) - H.shut) * E; H.idle += ((b && !felt(0) ? 1 : 0) - H.idle) * E * .7; H.loose += ((b && !(felt(3) || felt(4) || felt(5) || felt(2) || felt(6)) ? 1 : 0) - H.loose) * E * .7;
      const t = VR.now, br = Math.sin(t * 1.55 + H.i * .8);
      for (let n = 0; n < N; n++) { let v = P.at[n] + (P.trig[n] || 0) * H.pull + (P.grip[n] || 0) * H.shut + (P.idle[n] || 0) * H.idle * (1 - H.pull) + (P.loose[n] || 0) * H.loose; if (n < 21) v += (Math.sin(t * NOISE[n] + n * 2.1 + H.i * 1.3) * .55 + Math.sin(t * NOISE[n] * 2.3 + n) * .25 + br * .30) * (k === 'free' ? 1.5 : 1); W[n] = v; C[n] += (v - C[n]) * E; }
      gripOf(_g, C[21], C[22], C[23]).premultiply(fit(H, h, q, k === 'stick' || k === 'rod', dt)); { const e = _g.elements; if (H.side < 0) for (let n = 0; n < 16; n += 4) e[n] = -e[n]; } H.m.matrix.compose(q.rp, q.rq, ONE).multiply(_g); H.m.matrixWorldNeedsUpdate = true; H.inv.copy(H.m.matrix).invert();
      const o = bones(H); if (k === 'stick') rodIn(H, o, h.g.matrix, .125, -.24, .0098); else if (k === 'rod') rodIn(H, o, h.g.matrix, .046, -.20, .0078); else rodIn(H, o, null, 0, 0, 0);
      wrist(H, dt); lit(H, god); H.fresh = false;
    }
  };
  { const init0 = VR.init; VR.init = c => { init0(c); if (VR.tier.id === 'high' && VR.q.get('gloves') !== '0') try { GL.make(); } catch (e) { GL.h = null; VR.fault('gloves', e); } }; }
  { const step0 = VR.viewStep; VR.viewStep = dt => { step0(dt); VR.gloveStep(dt); }; }
}
