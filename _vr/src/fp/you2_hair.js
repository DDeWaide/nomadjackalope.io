/* ---------- Beard and fur, strand by strand ----------
   Every strand is a narrow band that turns its flat side to the eyes, with a line of its own and a pointed end. Both shapes again: short, dark
   and unkempt for the woodsman; long, white and in waves for Santa. The white fur sits on the rolls of you1_shape.js. One mesh, one draw. */
if (vkYou.on) {
  const Y = vkYou, rn = Y.rn, H = { A: [], B: [], NA: [], NB: [], TA: [], TB: [], h: [], c: [], si: [], sw: [], ix: [], n: 0 };
  const BEARD = 0, FUR = 1, FLAKE = 2, FRINGE = 3, SKIRT = 4;
  /* PA, PB: the line in both shapes. w: half width at the root. k: what it is. bone(p, t) => [i, j, weight of j]. tip: 0 pointed, 1 blunt */
  const strand = (PA, PB, w, k, tint, nA, nB, bone, o = {}) => {
    const n = PA.length - 1, b0 = H.n, r = k + rn(.02, .98), dir = (P, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, y, z); return l < 1e-7 ? [0, -1, 0] : [x / l, y / l, z / l]; };
    for (let i = 0; i <= n; i++) { const t = i / n, last = i === n && !o.blunt, ta = dir(PA, i), tb = dir(PB, i), wd = w * (o.even ? 1 : (.72 + .55 * Math.sin(Math.min(1, t * 1.5) * Math.PI * .62)) * (last ? 1 : Math.pow(1 - t * .92, .55))), W = bone(PA[i], t), c = Array.isArray(tint) ? tint : [tint, tint, tint];
      for (const e of last ? [0] : [-1, 1]) { H.A.push(...PA[i]); H.B.push(...PB[i]); H.NA.push(...nA); H.NB.push(...nB); H.TA.push(...ta); H.TB.push(...tb); H.h.push(e, wd, t, r); H.c.push(...c); H.si.push(W[0], W[1], 0, 0); H.sw.push(1 - W[2], W[2], 0, 0); H.n++; } }
    for (let i = 0; i < n; i++) { const a = b0 + i * 2; if (i === n - 1 && !o.blunt) H.ix.push(a, a + 1, a + 2); else H.ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  const unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };

  function beard() {
    const J = Y.J, ch = Y.tab([[1.04, .286], [1.10, .282], [1.22, .252], [1.31, .206], [1.37, .160], [1.41, .124], [1.50, .080]]), bone = (p, t) => [J.chin, J.tip, sstep(.05, .85, t)], LOCK = Array.from({ length: 24 }, (_, i) => { const s = (i + .5) / 24 * 2 - 1; return { s: s + rn(-.03, .03), ph: rn(0, TAU), f: rn(.55, 1.15), a: rn(.6, 1.5), l: rn(.66, 1.12), out: rn(-.5, 1), tw: rn(-.06, .06), c: rn(.84, 1.12), nx: rn(-.45, .45), ny: rn(-.35, .35) }; }), spots = [];
    const line = (s, d, L, n, jit) => { const a = s * 1.28, sa = Math.sin(a), ca = Math.cos(a), x0 = sa * .066 * (1 - .22 * d) + jit[0], y0 = 1.512 + .026 * s * s + jit[1] - .010 * d, z0 = .062 + (ca - 1) * .070 - .030 * d, pa = [], pb = [], s2 = s * s, la = mix(.128, .070, s2) * L.l * jit[2], lb = mix(.350, .14, Math.pow(Math.abs(s), 1.25)) * L.l * jit[2];
      for (let i = 0; i <= n; i++) { const t = i / n, go = 1 - Math.exp(-3.2 * t), pull = Math.pow(t, 1.6) * .84, xs = mix(x0, Math.sin(L.s * 1.28) * .058 + L.tw * .4, pull), wv = Math.sin(t * L.f * TAU + L.ph) * t, wz = Math.cos(t * L.f * TAU * .9 + L.ph) * t;
        pa.push([xs * (1 + .22 * go) + wv * .0045 * L.a + jit[3] * t * .010, y0 - la * Math.pow(t, 1.15), z0 + ca * .062 * go * (1 - .35 * d) + wz * .003 * L.a + jit[4] * t * .010 + .006 * L.out * t * t]);
        const y = y0 - lb * Math.pow(t, 1.08), xb = xs * (1 + .42 * Math.sin(Math.min(1, t * 1.25) * Math.PI * .84)) + wv * .0130 * L.a + jit[3] * t * .012 + L.tw * t * .3, zf = ch(y) - 1.1 * xb * xb + .012 + .034 * Math.exp(-xb * xb / .0024) * sstep(1.46, 1.40, y) + (.040 * (1 - d) + .016 * L.out) * Math.sin(Math.min(1, .12 + t) * Math.PI * .86) + wz * .0110 * L.a + jit[4] * t * .014 + .016 * t * t * t * L.out; const zr = z0 + ca * .062 * go * (1 - .5 * d); pb.push([xb, y, mix(zr, Math.max(zr, zf), sstep(0, .46, t))]); }
      return [pa, pb, unit(sa * .8 + L.nx, .12 + L.ny, ca), unit(sa * .55 + x0 * 3 + L.nx, .16 + L.ny, 1)]; };
    for (let i = 0; i < 660; i++) { let s = rn(-1, 1); s = Math.sign(s) * Math.pow(Math.abs(s), 1.12); const L = LOCK[clamp(Math.floor((s + 1) * 12 + rn(-.35, .35)), 0, 23)], d = Math.pow(rn(), 1.3), stray = rn() < .07 ? 2.6 : 1, q = line(s, d, L, 11, [rn(-.004, .004), rn(-.012, .012), rn(.62, 1.06), rn(-1, 1) * stray, rn(-1, 1) * stray]); strand(q[0], q[1], rn(.0011, .0021), BEARD, L.c * rn(.84, 1.14) * mix(1.06, .80, d), q[2], q[3], bone); if (i % 5 === 0 && d < .4) spots.push(q); }
    /* the thick of it: broad dark bands under all, so that no skin and no coat shows through */
    for (let i = 0; i < 90; i++) { const s = rn(-1, 1), L = LOCK[clamp(Math.floor((s + 1) * 12), 0, 23)], q = line(s, 1.0, L, 7, [0, rn(-.006, .010), rn(.70, .86), rn(-1, 1), 0]); strand(q[0], q[1], .0046, BEARD, .66 * rn(.8, 1.1), q[2], q[3], bone); }
    /* snow crystals caught in it: three short bars across each other */
    for (const q of spots.slice(0, 74)) { const i = 2 + Math.floor(rn(0, 8.99)), a = q[0][i], b = q[1][i], z = rn(.0011, .0021), r = rn(0, Math.PI); for (let k = 0; k < 3; k++) { const c = Math.cos(r + k * Math.PI / 3) * z, d = Math.sin(r + k * Math.PI / 3) * z; strand([[a[0] - c, a[1] - d * .7 + .002, a[2] - d * .7 + .003], [a[0] + c, a[1] + d * .7 + .002, a[2] + d * .7 + .003]], [[b[0] - c, b[1] - d * .7 + .002, b[2] - d * .7 + .004], [b[0] + c, b[1] + d * .7 + .002, b[2] + d * .7 + .004]], .00030, FLAKE, 1, q[2], q[3], p => bone(p, i / 11), { blunt: 1, even: 1 }); } }
  }
  /* fur on a roll. P: its line, r: how thick it is, n strands of length l and half width w. span: which part of the way round */
  function pelt(P, r, n, l, w, bone, up, k = FUR, span = [0, TAU], off = 0) {
    for (let i = 0; i < n; i++) { const v = (i + rn(0, 1)) / n, q = rn(span[0], span[1]) + off, p = P(v, 1), o0 = P(v, 0), a = P(Math.min(1, v + .004), 1), b = P(Math.max(0, v - .004), 1), t = unit(a[0] - b[0], a[1] - b[1], a[2] - b[2]), sx = t[1] * up[2] - t[2] * up[1], sy = t[2] * up[0] - t[0] * up[2], sz = t[0] * up[1] - t[1] * up[0], sl = Math.hypot(sx, sy, sz) || 1, S_ = [sx / sl, sy / sl, sz / sl], U_ = [S_[1] * t[2] - S_[2] * t[1], S_[2] * t[0] - S_[0] * t[2], S_[0] * t[1] - S_[1] * t[0]], c = Math.cos(q), d = Math.sin(q), D = [0, 1, 2].map(j => S_[j] * c + U_[j] * d);
      const L = l * rn(.55, 1.15), E = unit(D[0] + rn(-.55, .55) + t[0] * rn(-.4, .4), D[1] + rn(-.55, .55) + t[1] * rn(-.4, .4), D[2] + rn(-.55, .55) + t[2] * rn(-.4, .4)), F = unit(E[0] + rn(-.5, .5), E[1] + rn(-.5, .5), E[2] + rn(-.5, .5)), R0 = r * .80, p0 = [0, 1, 2].map(j => p[j] + D[j] * R0), p1 = p0.map((x, j) => x + E[j] * L * .52), p2 = p1.map((x, j) => x + F[j] * L * .48); strand([o0, o0, o0], [p0, p1, p2], w * rn(.7, 1.25), k, rn(.84, 1.10), D, D, () => bone(o0, p0)); } }
  function fur() {
    const R_ = Y.rolls, J = Y.J, UP = [0, 1, 0], hang = (a, b) => Y.hang(a[0], a[1], a[2]);
    for (const [i, e] of [[0, 1], [1, -1]]) pelt(R_.cuff(e, i), Y.CUFF.h, 2000, .0240, .0021, (a, b) => [J.arm[i], J.arm[i] + 1, clamp(b[1] / Y.AY[1])], UP);
    pelt(R_.neck, .034, 760, .030, .0027, () => [0, 0, 0], UP); for (const e of [-1, 1]) pelt(R_.trim(e, 0), .0215, 560, .026, .0026, hang, [1, 0, 0]);
    for (const [e, b] of [[1, 2], [-1, 5]]) pelt((v, s) => { const a = v * TAU; return [e * .1023 + Math.sin(a) * .075, .374, .003 + Math.cos(a) * .078]; }, .017, 150, .026, .0044, () => [b + 1, 0, 0], UP);
    /* the ends of the plaid */
    for (let i = 0; i < 84; i++) { const u = (i + .5) / 84, p = Y.plaidAt(u, 1), q = [p[0] + rn(-.004, .004), p[1] - rn(.020, .030), p[2] + rn(0, .006)], r = [q[0] + rn(-.006, .006), q[1] - rn(.018, .030), q[2] + rn(-.004, .004)]; strand([p, q, r], [p, q, r], .0021, FRINGE, i % 7 < 3 ? [.05, .16, .09] : i % 7 < 5 ? [.42, .035, .04] : [.6, .5, .32], [0, 0, 1], [0, 0, 1], () => [J.sleigh, 0, 0], { blunt: 1, even: 1 }); }
    H.sit = H.ix.length; for (const e of [-1, 1]) pelt(R_.trim(e, 1), .0225, 250, .028, .0034, hang, [1, 0, 0], SKIRT); pelt(R_.hem, .026, 900, .032, .0042, hang, UP, SKIRT);
  }

  Y.hair = () => {
    beard(); H.fall = H.ix.length; fur(); const g = new T.BufferGeometry(), F = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)); F('position', H.A, 3); F('aPb', H.B, 3); F('normal', H.NA, 3); F('aNb', H.NB, 3); F('aTa', H.TA, 3); F('aTb', H.TB, 3); F('aH', H.h, 4); F('color', H.c, 3); g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(H.si), 4)); F('skinWeight', H.sw, 4); g.setIndex(H.ix); Y.hairTris = H.ix.length / 3; /* how much of it is drawn: in autumn, on the bench, in winter */ Y.hairEnd = [H.fall, H.sit, H.ix.length]; for (const k in H) H[k] = 0; return g;
  };
  Y.strands = () => {
    const m = painted(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), { rim: .12, hue: .05, tint: .01, wave: .08, sat: -.25, uniforms: { ...vkS2.u, ...Y.u, uHairC: { value: M.hair.color }, uFurC: { value: Y.white } },
      vHead: 'attribute vec3 aPb, aNb, aTa, aTb; attribute vec4 aH; uniform float uBd, uBe, uSit; uniform vec3 uS2M, uSway; varying vec4 vH; varying vec3 vTn;',
      vBody: `float ty_ = floor(aH.w), rd_ = fract(aH.w), m_ = ty_ < .5 || ty_ == 2. ? uBe : uBd, wd_ = aH.y; transformed = mix(position, aPb, m_); vec3 t0_ = mix(aTa, aTb, m_) + vec3(0., 1e-5, 0.); vH = vec4(aH.x, aH.z, ty_, rd_);
  bool off_ = ty_ == 1. ? uFur < .03 : ty_ == 4. ? uFur < .03 || uSit > .5 : ty_ == 3. ? uSit < .5 : ty_ == 2. ? uSnow < .15 + rd_ * .7 : false;`,
      vWorld: `{ mat3 k_ = mat3(skinMatrix); vTn = normalize(k_ * t0_); if (ty_ < .5 || ty_ == 2.) { float a_ = ty_ == 2. ? .5 : pow(aH.z, 1.7); wp_.xyz += (uSway * (.7 + .6 * rd_) + vec3(sin(uTime * (1.1 + rd_ * 1.9) + rd_ * 50.), 0., cos(uTime * (1.3 + rd_ * 1.4) + rd_ * 33.)) * .0013) * a_; }
  vec3 e_ = normalize(cameraPosition - wp_.xyz), s_ = normalize(cross(vTn, e_) + 1e-6), h_ = normalize(e_ - vTn * dot(e_, vTn) + 1e-6); wp_.xyz += s_ * aH.x * wd_ * mix(1., 1.5, m_ * step(ty_, .5)); wn_ = normalize(normalize(k_ * mix(normal, aNb, m_)) * .80 + h_ * .30 + s_ * aH.x * .34); vNormal = normalize(mat3(viewMatrix) * wn_); if (off_) wp_.xyz = vec3(0., -60., 0.); }`,
      fHead: vkS2.gl + 'uniform vec3 uHairC, uFurC; varying vec4 vH; varying vec3 vTn; float hr_ = .6;',
      fColor: `{ float nr_ = distance(vWP, cameraPosition); hr_ = .6; if (vH.z < .5 || vH.z == 1. || vH.z == 4.) { /* each band is a bundle of fine hairs, and toward its end one after another is missing */ float x_ = vH.x * .5 + .5, k_ = vH.z < .5 ? .040 : .040; hr_ = texture2D(uNoise, vec2(x_ * k_ + vH.w * 7.3, vH.y * (vH.z < .5 ? .050 : .018) + vH.w * 3.7)).r; cov_ *= (vH.z < .5 ? smoothstep(0., .26, hr_ - vH.y * 1.24 + .42) : smoothstep(0., .30, hr_ - vH.y * 1.50 + .46)) * smoothstep(1.06, .62, abs(vH.x) + (hr_ - .5) * .85); }
  cov_ *= vH.z < .5 ? smoothstep(.095, .185, nr_) : smoothstep(.085, .175, nr_); if (cov_ < .02) discard; vec3 c_ = vH.z < .5 ? uHairC * mix(1.95, .80 - .14 * uFly, smoothstep(0., .5, uHairC.g)) : vH.z == 3. || vH.z == 2. ? vec3(1.) : uFurC; float w_ = smoothstep(0., .3, uHairC.g) + step(.5, vH.z);
  diffuseColor.rgb *= c_ * (vH.z == 2. ? 1. : mix(mix(.34, .60, clamp(w_, 0., 1.)), 1.10, smoothstep(.0, .70, vH.y)) * (.86 + .24 * vH.w) * mix(.58, 1.26, hr_)); if (vH.z < .5) diffuseColor.rgb *= mix(vec3(1.), vec3(1.16, .96, .78), (1. - smoothstep(0., .3, uHairC.g)) * smoothstep(.4, 1., vH.y) * step(.5, vH.w)); }`,
      fNormal: 'normal = normalize(vNormal + mat3(viewMatrix) * cross(normalize(vTn), normalize(cameraPosition - vWP)) * (hr_ - .5) * 1.5);',
      fGlow: `{ vec3 N_ = s2N(normal), t_ = normalize(vTn); float a_ = dot(t_, uS2M), b_ = dot(t_, vd_), s_ = pow(clamp(sqrt(max(1. - a_ * a_, 0.)) * sqrt(max(1. - b_ * b_, 0.)) - a_ * b_, 0., 1.), 22.), e_ = 1. - max(dot(N_, vd_), 0.);
  outgoingLight += diffuseColor.rgb * (s2Lamp(vWP, N_) * 1.0 + .06 + .03 * uFly + .35 * e_ * e_ * (.3 + dot(outgoingLight, vec3(.6)))) + uSunC * s_ * (.03 + .16 * diffuseColor.rgb); if (vH.z == 2.) outgoingLight = vec3(.62, .72, .92) * (.55 + .9 * pow(.5 + .5 * sin(uTime * 2.1 + vH.w * 70. + dot(vWP, vec3(31., 17., 23.))), 4.)); }` });
    const f0 = m.onBeforeCompile; m.onBeforeCompile = s => { f0(s); Y.shadowless(s); }; m.alphaToCoverage = true; m.userData.vr = { cut: false, grow: false }; m.name = 'his beard'; return m;
  };
}
