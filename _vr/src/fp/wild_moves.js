/* ---------- How they move ----------
   A foot that stands on the ground stays where it stands while the body goes over it. A head turns in quick jerks and is quite still
   in between. Before a leap comes a crouch, after it the tail and the ears arrive late. Nothing here decides where to go: that is wild_life.js. */
if (vkWi.on) {
  const W = vkWi, st = sstep, ab = Math.abs, fr = x => x - Math.floor(x), S1 = Math.sin, C1 = Math.cos, PI = Math.PI;
  const e3 = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, damp1 = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  /* a weight on a spring: z[k] follows to, z[k + 'v'] is how fast */
  const sway = W.sway = (z, k, to, stiff, soft, dt) => { const v = k + 'v'; if (z[k] === undefined) { z[k] = to; z[v] = 0; } const n = dt > .02 ? 2 : 1, h = dt / n; for (let i = 0; i < n; i++) { z[v] += ((to - z[k]) * stiff - z[v] * soft) * h; z[k] += z[v] * h; } return z[k]; };
  W.floor = () => 0;                 /* the ground as it is drawn, snow and all. wild_life.js sets it */
  const GROUND = W.GROUND = { put(p) { p.y = W.floor(p.x, p.z); return p; } };
  const f_ = V(0, 0, 1), n_ = V(0, 1, 0), x_ = V(1, 0, 0), a_ = V(), b_ = V(), c_ = V(), m_ = new T.Matrix4();
  /* turns it so that it looks along f and stands on a floor with the normal n */
  W.stand = (A, f, n) => { x_.crossVectors(n, f).normalize(); a_.crossVectors(x_, n); m_.makeBasis(x_, n, a_); A.q.setFromRotationMatrix(m_); };
  /* on open ground: from its bearing and the slope under it */
  W.onGround = (A, dt, fresh) => { const s = S1(A.yaw), c = C1(A.yaw), l = .18 * A.size, h1 = W.floor(A.p.x + s * l, A.p.z + c * l), h0 = W.floor(A.p.x - s * l, A.p.z - c * l), y = (h0 + h1) / 2, sl = Math.atan2(h1 - h0, 2 * l); A.gy = fresh || A.gy === undefined ? y : damp1(A.gy, y, 14, dt); A.sl = fresh || A.sl === undefined ? sl : damp1(A.sl, sl, 8, dt); f_.set(s * C1(A.sl), S1(A.sl), c * C1(A.sl)); n_.set(-s * S1(A.sl), C1(A.sl), -c * S1(A.sl)); W.stand(A, f_, n_); A.p.y = A.gy + (A.lift || 0); };
  /* a trunk as a floor. o.at(y, c): the middle of the trunk at that height, c.x c.z, and its half width c.y */
  W.bark = o => ({ o, put(p) { o.at(p.y, c_); const dx = p.x - c_.x, dz = p.z - c_.z, l = Math.hypot(dx, dz) || 1e-4; p.x = c_.x + dx / l * c_.y; p.z = c_.z + dz / l * c_.y; return p; } });
  /* on a trunk: h its height, th the side it is on, head: 0 up, PI down */
  W.onBark = (A, bark, h, th, head) => { bark.o.at(h, c_); const c = C1(th), s = S1(th); n_.set(c, 0, s); A.p.set(c_.x + c * c_.y, h, c_.z + s * c_.y); f_.set(-s * S1(head), C1(head), c * S1(head)); W.stand(A, f_, n_); A.yaw = Math.atan2(f_.x || n_.x, f_.z || n_.z); };
  /* a bone's turn, all three at once */
  const turn = W.turn = (A, k, x, y = 0, z = 0) => { const i = A.at[k] * 3; A.r[i] = x; A.r[i + 1] = y; A.r[i + 2] = z; }, move = W.move = (A, k, x, y, z) => { const i = A.at[k] * 3; A.o[i] = x; A.o[i + 1] = y; A.o[i + 2] = z; }, grow = W.grow = (A, k, s) => { A.s[A.at[k]] = s; };

  /* --- the head. Where it wants to look is a point in the world, or a bearing beside its own; it goes there in one quick turn, then holds still --- */
  W.watch = (A, dt, o) => { /* o: p a point or null, y x r else a bearing, quick: seconds a turn takes, hold: how long it stays */
    const h = A.face || (A.face = { y: 0, x: 0, r: 0, y0: 0, x0: 0, r0: 0, y1: 0, x1: 0, r1: 0, t: 1, d: .12, rest: 0 }); let ty = o.y || 0, tx = o.x || 0, tr = o.r || 0; if (o.p) { const e = W.at(A, A.at.head, A.P[A.at.head * 3], A.P[A.at.head * 3 + 1], A.P[A.at.head * 3 + 2], a_), dx = o.p.x - e.x, dy = o.p.y - e.y, dz = o.p.z - e.z; ty = angDiff(A.yaw, Math.atan2(dx, dz)); tx = -Math.atan2(dy, Math.hypot(dx, dz)); } ty = clamp(ty, -(o.max || 1.5), o.max || 1.5); tx = clamp(tx, -.9, 1.0);
    h.rest -= dt; h.t += dt; const far = ab(ty - h.y1) + ab(tx - h.x1) + ab(tr - h.r1); if (h.rest <= 0 && h.t > h.d && far > (o.near || .06)) { h.y0 = h.y; h.x0 = h.x; h.r0 = h.r; h.y1 = ty; h.x1 = tx; h.r1 = tr; h.t = 0; h.d = (o.quick || .11) * (.75 + .5 * Math.min(1, far)); h.rest = o.hold || 0; } const u = clamp(h.t / h.d), k = u < 1 ? u * u * (3 - 2 * u) * (1 + .10 * S1(u * PI)) : 1; h.y = mix(h.y0, h.y1, k); h.x = mix(h.x0, h.x1, k); h.r = mix(h.r0, h.r1, k); return h; };

  /* --- four legs --- L.on: when in a round it comes down, L.D: for how long, L.ahead: how far before its resting place */
  const nb = V(), nt = V();
  W.steps = (A, dt, g) => { /* g: vx vy vz how the body moves, T seconds a round, lift, surf, still: it stands */
    const surf = g.surf || GROUND, z = A.size, sp = Math.hypot(g.vx, g.vy || 0, g.vz); x_.set(1, 0, 0).applyQuaternion(A.q); n_.set(0, 1, 0).applyQuaternion(A.q); f_.set(0, 0, 1).applyQuaternion(A.q); let busy = 0; const T_ = g.T;
    for (let j = 0; j < 4; j++) { const L = A.legs[j]; nb.copy(A.p).addScaledVector(n_, -(A.lift || 0)).addScaledVector(x_, L.toe[0] * z * (g.wide || 1)).addScaledVector(f_, (L.toe[2] + (L.ahead || 0)) * z); L.nx = nb.x; L.ny = nb.y; L.nz = nb.z; surf.put(nb); if (L.t.distanceTo(nb) > .035 * z || !L.down) busy = 1; }
    if (g.still && !busy) { for (const L of A.legs) { L.fa = damp1(L.fa, 0, 12, dt); } return; } A.ph = fr((A.ph || 0) + dt / T_);
    for (let j = 0; j < 4; j++) { const L = A.legs[j], p = fr(A.ph - L.on), D = L.D; if (p < D) { if (!L.down) { L.down = 1; L.t.copy(L.to || L.t); surf.put(L.t); L.lift = 0; if (g.land) g.land(L, j); } L.up = 0; }
      else { const u = (p - D) / (1 - D); if (L.down) { L.down = 0; L.from.copy(L.t); L.to = L.to || V(); } const w = (1 - u) * (1 - D) * T_ + D * T_ * .5; nt.set(L.nx + g.vx * w, L.ny + (g.vy || 0) * w, L.nz + g.vz * w); surf.put(nt); L.to.copy(nt); const e = u * u * (3 - 2 * u); L.t.lerpVectors(L.from, nt, e).addScaledVector(n_, S1(PI * Math.pow(u, .8)) * (g.lift || .05) * z * (L.lk || 1) * (sp < .05 ? .45 : 1) + (A.lift || 0) * S1(PI * clamp(u))); L.up = S1(PI * u); }
      /* the foot tips: heel up behind him, toes trailing in the air, flat before it lands */
      const bx = L.nx - L.t.x, by = L.ny - L.t.y, bz = L.nz - L.t.z, back = (bx * f_.x + by * f_.y + bz * f_.z) / z; const want = L.down ? clamp(back * (L.heel || 3.2), -.15, .75) : L.up * (L.curl || 1.0) * (1 - .55 * ((p - D) / (1 - D))); L.fa = damp1(L.fa, want, 26, dt); }
  };
  W.plant = (A, surf) => { x_.set(1, 0, 0).applyQuaternion(A.q); n_.set(0, 1, 0).applyQuaternion(A.q); f_.set(0, 0, 1).applyQuaternion(A.q); for (const L of A.legs) { L.t.copy(A.p).addScaledVector(n_, -(A.lift || 0)).addScaledVector(x_, L.toe[0] * A.size).addScaledVector(f_, L.toe[2] * A.size); (surf || GROUND).put(L.t); L.from.copy(L.t); L.to = V().copy(L.t); L.down = 1; L.fa = 0; } };
  W.finish = A => { W.solve(A); if (A.legs) for (const L of A.legs) if (!L.free) W.reach(A, L); W.send(A); };

  /* ================================================================ the fox: a low even trot, the head level, the brush streaming
     v: metres a second. o: look (a point), paw 0..1 one forefoot lifted, low 0..1 crouched, tilt: the head laid to one side, tail 0..1 up */
  const TROT = { fuL: 0, fuR: .5, huL: .5, huR: 0 }, WALK = { fuL: .25, fuR: .75, huL: 0, huR: .5 };
  W.foxPose = (A, dt, v, o = {}) => {
    const z = A.z, t = z.t = (z.t || 0) + dt, sz = A.size, run = e3(.7, 1.5, v), low = z.low = damp1(z.low || 0, o.low || 0, 7, dt), still = v < .04, tn = z.tn = damp1(z.tn || 0, o.turn || 0, 6, dt);
    { const on = run > .5 ? TROT : WALK, D = run > .5 ? .47 : .64; for (const L of A.legs) { const n = A.names[L.u]; L.on = on[n]; L.D = D; L.ahead = 0; L.curl = n[0] === 'f' ? 1.5 : .9; } }
    const str = mix(.60, .92, run) * sz, T_ = still ? .5 : clamp(str / Math.max(v, .25), .30, 1.1), ph = (A.ph || 0) * TAU, w = clamp(v / .6);
    A.lift = 0; const bob = w * (run > .5 ? .010 * C1(ph * 2 + .5) : .006 * C1(ph * 2)), br = S1(t * 1.9) * .5 + .5;
    move(A, 'hip', S1(ph) * .004 * w, bob - low * .085 - (o.sit || 0) * .10, 0); turn(A, 'hip', -.02 * w * C1(ph * 2) + low * .02 + (o.pitch || 0), S1(ph) * .035 * w - tn * .10, S1(ph) * .03 * w + (o.shake || 0)); turn(A, 'chest', .02 * w * S1(ph * 2) + br * .008 + low * .10, -S1(ph) * .05 * w + tn * .22, -S1(ph) * .02 * w + (o.shake || 0) * .6);
    const h = W.watch(A, dt, { p: o.look, y: o.ly || tn * .5, x: o.lx === undefined ? .06 : o.lx, r: o.tilt || 0, quick: .20, max: 2.0, near: .10 }), hy = h.y, lk = clamp(ab(hy) / 1.2), nod = w * .03 * S1(ph * 2 + 1); const nd = o.nose || 0; /* down to the ground */
    turn(A, 'neck', mix(-.10, -.34, lk) + low * .30 + nd * .95 - (o.look ? .10 : 0) + nod * .5, hy * .56, -hy * .10 + (o.shake || 0) * .4); turn(A, 'head', .10 + h.x * .85 + lk * .22 - low * .30 + nd * .25 - nod, hy * .46, h.r * .9 + hy * .06 + (o.shake || 0) * .5);
    /* ears: forward when it listens, back when it runs, a twitch now and then */
    z.et = (z.et || 2) - dt; if (z.et < 0) { z.et = 1 + Math.random() * 3; z.es = Math.random() < .5 ? 1 : -1; z.tw = 1; } z.tw = Math.max(0, (z.tw || 0) - dt * 5); const eb = sway(z, 'eb', o.look || o.ears ? -.16 : .22 + run * .22, 180, 20, dt); turn(A, 'earL', -eb, (o.look ? -.15 : .35) + (z.es > 0 ? S1(z.tw * PI) * .5 : 0), -.05); turn(A, 'earR', -eb, (o.look ? .15 : -.35) - (z.es < 0 ? S1(z.tw * PI) * .5 : 0), .05);
    /* the brush: each part follows the one before it */
    const up = o.tail === undefined ? mix(-.42, .0, w) : o.tail, wag = still ? S1(t * 1.3) * .10 + (o.wag || 0) * S1(t * 15) * .4 : S1(ph + .6) * .10; const y0 = sway(z, 'ty', wag - tn * .5, 60, 9, dt), x0 = sway(z, 'tx', up + bob * 6, 50, 8, dt), y1 = sway(z, 'ty1', y0, 46, 7, dt), x1 = sway(z, 'tx1', x0, 40, 6.5, dt), y2 = sway(z, 'ty2', y1, 36, 6, dt), x2 = sway(z, 'tx2', x1, 32, 6, dt);
    turn(A, 't0', x0, y0, 0); turn(A, 't1', x1 * .30 + .06, y1 * .8, 0); turn(A, 't2', x2 * .22 + (still ? .14 : -.02), y2 * .8, 0); turn(A, 't3', x2 * .1 + (still ? .22 : -.02), y2 * .7, 0);
    W.steps(A, dt, { vx: S1(A.yaw) * v, vz: C1(A.yaw) * v, T: T_, lift: run > .5 ? .085 : .055, still });
    W.solve(A); const paw = z.paw = damp1(z.paw || 0, o.paw || 0, 9, dt); for (const L of A.legs) { if (paw > .01 && A.names[L.u] === 'fuL') { c_.copy(L.t); const f0 = L.fa; f_.set(0, 0, 1).applyQuaternion(A.q); L.t.y += paw * .105 * sz; L.t.addScaledVector(f_, -.02 * paw * sz); L.fa = mix(L.fa, 1.25, paw); W.reach(A, L); L.t.copy(c_); L.fa = f0; } else W.reach(A, L); } W.send(A);
  };
  /* the leap at a mouse: it listens, sinks back, flies high and comes down nose first. u: seconds since it began, d: how far. Returns 1 when it is over */
  W.foxPounce = (A, dt, z, d, hit) => {
    const u = z.pu = (z.pu || 0) + dt, sz = A.size, t0 = 1.5, t1 = 1.78, t2 = 2.44, t3 = 3.1; if (u < t0) { W.foxPose(A, dt, 0, { low: e3(.2, 1.1, u) * .8, lx: .55, ears: 1, tilt: S1(u * 3.1) * .32 * (u < 1.1 ? 1 : 0), tail: -.1, wag: u > 1.05 ? .5 : 0 }); return 0; }
    if (u < t1) { const k = e3(t0, t1, u); W.foxPose(A, dt, 0, { low: .8 + .4 * k, lx: .45, ears: 1, tail: .1 }); if (u + dt >= t1) { z.px = A.p.x; z.pz = A.p.z; z.hit = 0; } return 0; }
    if (u < t2) { const k = (u - t1) / (t2 - t1), s = S1(A.yaw), c = C1(A.yaw); A.p.x = z.px + s * d * k; A.p.z = z.pz + c * d * k; const y0 = W.floor(A.p.x, A.p.z); A.p.y = y0 + 4 * .60 * sz * k * (1 - k); const pt = mix(-.95, 1.05, e3(.10, .95, k)); f_.set(s * C1(pt), -S1(pt), c * C1(pt)); n_.set(s * S1(pt), C1(pt), c * S1(pt)); W.stand(A, f_, n_); A.lift = 0; move(A, 'hip', 0, 0, 0); turn(A, 'hip', 0); turn(A, 'chest', mix(-.12, .32, k)); turn(A, 'neck', mix(.35, .30, k)); turn(A, 'head', mix(.55, .10, k)); turn(A, 'earL', .5, 0, 0); turn(A, 'earR', .5, 0, 0); turn(A, 't0', mix(-.5, .55, k), 0, 0); turn(A, 't1', mix(-.2, .3, k)); turn(A, 't2', mix(-.2, .25, k)); turn(A, 't3', mix(-.1, .2, k)); W.solve(A);
      x_.set(1, 0, 0).applyQuaternion(A.q); for (const L of A.legs) { const fr_ = A.names[L.u][0] === 'f'; W.at(A, L.par, L.hip[0], L.hip[1], L.hip[2], a_); const an = fr_ ? mix(-.5, .9, e3(.35, .95, k)) : mix(-1.25, -.35, k), ln = (fr_ ? mix(.18, .285, e3(.3, .9, k)) : mix(.31, .20, S1(PI * k))) * sz; L.t.copy(a_).addScaledVector(n_, -C1(an) * ln).addScaledVector(f_, S1(an) * ln); L.fa = fr_ ? mix(1.2, .1, k) : .7; L.down = 0; W.reach(A, L); } W.send(A); A.gy = y0; return 0; }
    /* nose in the leaves, the brush in the air, then it looks up and shakes itself */
    if (!z.hit) { z.hit = 1; A.p.x = z.px + S1(A.yaw) * d; A.p.z = z.pz + C1(A.yaw) * d; W.onGround(A, dt, 1); W.plant(A); if (hit) hit(); } W.onGround(A, dt); const k = u - t2, sh = k > 1.05 && k < 1.75 ? S1(k * 34) * .30 * S1((k - 1.05) / .7 * PI) : 0; W.foxPose(A, dt, 0, { low: .75 * (1 - e3(.6, .9, k)), nose: 1 - e3(.5, .85, k), lx: .2, tail: mix(1.0, -.2, e3(.7, 1.1, k)), wag: k < .7 ? 1 : 0, shake: sh, ears: 1 }); return u > t2 + 2.0 ? 1 : 0;
  };

  /* ================================================================ hare and squirrel on the ground: a bound. Hind feet together past the forefeet, push, fly, land on one forefoot and then the other
     o: d metres a bound, h how high, T seconds. Returns where in the bound it is, 0 = it leaves the ground */
  W.bound = (A, dt, v, o) => {
    const z = A.z, sz = A.size, F_ = o.fly || .42, u = A.ph || 0, N = A.names; for (const L of A.legs) { const n = N[L.u], hind = n[0] === 'h', left = n[n.length - 1] === 'L'; L.on = hind ? .80 : left ? F_ + .09 : F_; L.D = hind ? .20 : .17; L.ahead = hind ? o.reachH || .10 : o.reachF || .02; L.curl = hind ? .5 : 1.1; L.heel = hind ? 4.5 : 3; L.lk = hind ? .7 : 1; }
    const w = u < F_ ? u / F_ : 1; A.lift = (u < F_ ? 4 * o.h * w * (1 - w) : -.10 * o.h * S1(PI * (u - F_) / (1 - F_))) * sz; return u;
  };

  /* ---------------------------------------------------------------- the hare
     v > 0: it bounds. Else it sits: o.up 0..1 upright with its ears high, o.flat 0..1 pressed to the ground, o.groom, o.stand on its hind legs */
  W.harePose = (A, dt, v, o = {}) => {
    const z = A.z, sz = A.size, t = z.t = (z.t || Math.random() * 9) + dt, go = z.go = damp1(z.go || 0, v > .1 ? 1 : 0, 14, dt), run = e3(2.2, 5.5, v), tn = z.tn = damp1(z.tn || 0, o.turn || 0, 9, dt), up = z.up = damp1(z.up || 0, o.up || 0, 7, dt), flat = z.flat = damp1(z.flat || 0, o.flat || 0, 9, dt), gr = z.gr = damp1(z.gr || 0, o.groom || 0, 6, dt), sd = z.sd = damp1(z.sd || 0, o.stand || 0, 7, dt); let u = 0, fx = 0;
    if (v > .1) { const d = mix(.62, 2.1, run) * sz, h = o.hop || mix(.12, .24, run), T_ = clamp(d / v, .26, .62); u = W.bound(A, dt, v, { d, h, reachH: mix(.10, .22, run), reachF: mix(.02, .08, run) }); W.steps(A, dt, { vx: S1(A.yaw) * v, vz: C1(A.yaw) * v, T: T_, lift: .10, land: o.land }); }
    else if (o.jig !== undefined) { /* hops on the spot, to the carol */ const j = S1(PI * clamp(o.jig)); A.lift = j * .15 * sz; x_.set(1, 0, 0).applyQuaternion(A.q); f_.set(0, 0, 1).applyQuaternion(A.q); for (const L of A.legs) { L.t.copy(A.p).addScaledVector(x_, L.toe[0] * sz).addScaledVector(f_, L.toe[2] * sz); L.t.y += j * .035 * sz; L.fa = damp1(L.fa, j * .7, 20, dt); L.down = 1; } }
    else { const u0 = A.ph || 0; if (A.lift > .001 && u0 < .42) { u = W.bound(A, dt, .5, { d: .5 * sz, h: .10 }); W.steps(A, dt, { vx: 0, vz: 0, T: .34, lift: .05, land: o.land }); } else { A.lift = 0; for (const L of A.legs) { L.ahead = 0; L.heel = 2; } W.steps(A, dt, { vx: S1(A.yaw) * .001, vz: C1(A.yaw) * .001, T: .4, lift: .06, still: 1, land: o.land }); } }
    const a = u * TAU, amp = go * mix(.65, 1, run), pt = -.30 * C1(a - .35) * amp, flex = amp * (-.30 * C1(a - .9) - .02 + .42 * Math.pow(Math.max(0, S1(a - 2.9)), 1.4)); fx = flex; const br = S1(t * 3.4) * .5;
    const sit = 1 - go; move(A, 'hip', 0, sit * (-.030 - flat * .040 + sd * .030) - go * .012, sit * (up * .012 - sd * .02)); turn(A, 'hip', pt - fx * .55 + sit * (-.26 * up + .10 * flat - 1.05 * sd), -tn * .15, -tn * .22 * go); turn(A, 'chest', fx * 1.1 + sit * (.12 + br * .012 - .22 * up + .02 * flat - .25 * sd), tn * .25, 0);
    const h = W.watch(A, dt, { p: o.look, y: o.ly || 0, x: o.lx || 0, r: o.tilt || 0, quick: .10, hold: .25, max: 1.3 }); turn(A, 'neck', -pt * .55 - fx * .35 + sit * (.05 + .10 * up + .32 * flat + .55 * sd + gr * .55), h.y * .5, 0); turn(A, 'head', -pt * .30 + go * .16 + sit * (.10 + .20 * up - .30 * flat + .62 * sd + gr * .35) + h.x * .7 * (1 - go), h.y * .5, h.r + gr * .30);
    z.nt = (z.nt || 0) + dt; /* the nose never rests */ z.et = (z.et || 1) - dt; if (z.et < 0) { z.et = .8 + Math.random() * 2.2; z.ea = (Math.random() - .5) * 1.1; z.eb = (Math.random() - .5) * 1.1; }
    const bk = -(run * 1.15 + go * .42 + flat * 1.35 * sit) + sit * (1 - flat) * .06, el = sway(z, 'el', bk + amp * .30 * S1(a + 1), 150, 13, dt), er = sway(z, 'er', bk + amp * .30 * S1(a + .8), 140, 12, dt), yl = sway(z, 'yl', sit * (1 - flat) * (z.ea || 0), 90, 16, dt), yr = sway(z, 'yr', sit * (1 - flat) * (z.eb || 0), 90, 16, dt); const gl = gr * (1.75 + S1(t * 5) * .12);
    turn(A, 'e0L', el + gl, yl * .8, -.05 - gr * .35); turn(A, 'e1L', el * .35 + gl * .35, yl * .3, 0); turn(A, 'e0R', er, yr * .8, .05); turn(A, 'e1R', er * .35, yr * .3, 0); turn(A, 'tl', .35 + pt * .8 + S1(t * 2) * .03 - go * .2);
    W.solve(A); /* forepaws: hang when it stands, stroke the ear when it washes */
    for (const L of A.legs) { const n = N0(A, L), fore = n[0] !== 'h', k = fore ? Math.max(sd, gr) : 0; if (k > .01) { const s = n === 'uL' ? 1 : -1; c_.copy(L.t); if (gr > sd) W.at(A, A.at.head, .030 + s * .014, .235 - .045 * fr(t * .9) + .02, .235 + .022, b_); else W.at(A, A.at.chest, s * .030, .085, .150, b_); L.t.lerp(b_, k); const f0 = L.fa; L.fa = mix(L.fa, .9, k); W.reach(A, L); L.t.copy(c_); L.fa = f0; } else W.reach(A, L); } W.send(A);
  };
  const N0 = (A, L) => A.names[L.u];

  /* ---------------------------------------------------------------- the squirrel
     surf: what it is on. v: metres a second along it. o: sit 0..1 up on its haunches with a cone, climb: on a trunk, bite 0..1, tail: how it is held, flick */
  W.squirrelPose = (A, dt, v, o = {}) => {
    const z = A.z, sz = A.size, t = z.t = (z.t || 0) + dt, sit = z.sit = damp1(z.sit || 0, o.sit || 0, 8, dt), go = z.go = damp1(z.go || 0, v > .08 ? 1 : 0, 20, dt), cl = o.climb ? 1 : 0; let u = 0, pt = 0, fx = 0;
    f_.set(0, 0, 1).applyQuaternion(A.q); const vx = f_.x * v, vy = f_.y * v, vz = f_.z * v;
    if (cl) { A.lift = 0; for (const L of A.legs) { const n = N0(A, L); L.on = n === 'uL' || n === 'huR' ? 0 : .5; L.D = .46; L.ahead = n[0] === 'h' ? .012 : .010; L.curl = .5; L.heel = 2; L.lk = 1; } W.steps(A, dt, { vx, vy, vz, T: v > .08 ? clamp(.105 * sz / v * 1.0, .085, .30) : .16, lift: .014, wide: 1.30, surf: o.surf, still: v < .08 }); const a = (A.ph || 0) * TAU; pt = S1(a * 2) * .05 * go; fx = 0; turn(A, 'hip', pt, S1(a) * .16 * go, 0); turn(A, 'chest', -pt * 1.4 - .06, -S1(a) * .26 * go, 0); move(A, 'hip', 0, -.020 + S1(a * 2) * .002 * go, 0); }
    else { if (v > .08) { const d = o.d || .52, T_ = clamp(d / v, .17, .42); u = W.bound(A, dt, v, { d, h: o.h || .075, reachH: .055, reachF: .020 }); W.steps(A, dt, { vx, vy, vz, T: T_, lift: .030, surf: o.surf, land: o.land }); } else if (A.lift > .001 && (A.ph || 0) < .42) { u = W.bound(A, dt, .3, { d: .3, h: .05 }); W.steps(A, dt, { vx: 0, vz: 0, T: .22, lift: .02, surf: o.surf }); } else { A.lift = 0; for (const L of A.legs) L.ahead = 0; W.steps(A, dt, { vx: 0, vz: 0, T: .22, lift: .022, still: 1, surf: o.surf }); }
      const a = u * TAU, amp = go; pt = -.40 * C1(a - .35) * amp; fx = amp * (-.36 * C1(a - .9) + .55 * Math.pow(Math.max(0, S1(a - 2.9)), 1.4)); const br = S1(t * 5) * .010; turn(A, 'hip', pt - fx * .5 - sit * .98 + br, 0, 0); turn(A, 'chest', fx * 1.1 - sit * .16 + br, 0, 0); move(A, 'hip', 0, -.008 * (1 - go) - sit * .012, sit * -.006); }
    const bt = o.bite || 0, h = W.watch(A, dt, { p: o.look, y: o.ly || 0, x: o.lx || 0, r: o.tilt || 0, quick: .07, hold: .18, max: 1.25, near: .10 }); turn(A, 'neck', -pt * .5 - fx * .3 + sit * .42 - cl * (o.out || 0) * .75, h.y * .45, 0); turn(A, 'head', -pt * .3 + sit * (.62 + .05 * bt * S1(t * 34)) + h.x * .8 * (1 - go) - cl * (o.out || 0) * .55 + go * .1, h.y * .55, h.r);
    /* the brush */
    z.fl = Math.max(0, (z.fl || 0) - dt * 2.6); if (o.flick) { z.fl = 1; z.fd = Math.random() < .5 ? 1 : -1; } const wave = k => { const p = (1 - z.fl) * 1.5 - k * .16; return p > 0 && p < 1 && z.fl > 0 ? S1(p * PI * 2) * (1 - p * .4) : 0; };
    const T1 = cl ? [.10, .06, .04, .02, .04] : null, SIT = [1.95, .62, .18, -.55, -.85], RUN = [.05, .16, .10, -.06, -.14], IDLE = [.55, .50, .22, -.30, -.50], a = u * TAU; for (let i = 0; i < 5; i++) { const base = cl ? T1[i] : mix(mix(IDLE[i], SIT[i], sit), RUN[i], go), x = base + (cl ? 0 : go * .30 * S1(a - i * .55 + 2.2)) + wave(i) * .55 * (i ? 1 : .4), y = (z.fd || 1) * wave(i) * .40 + (cl ? go * .18 * S1((A.ph || 0) * TAU - i * .7) : S1(t * 1.1 - i * .4) * .03); turn(A, 't' + i, sway(z, 'x' + i, x, 260 - i * 34, 21 - i * 2.2, dt), sway(z, 'y' + i, y, 220 - i * 28, 18 - i * 1.8, dt), 0); }
    grow(A, 'ant', W.antler || 0); const has = z.has = damp1(z.has || 0, o.cone ? 1 : 0, 14, dt); grow(A, 'cone', has > .05 ? has : 0);
    /* the cone between its paws, turned a little after every few bites */
    if (o.cone) { z.ct = (z.ct || 0) - dt; if (z.ct < 0) { z.ct = .30 + Math.random() * .5; z.ca = (z.ca || 0) + .7 + Math.random() * .5; } z.cr = damp1(z.cr || 0, z.ca || 0, 16, dt); turn(A, 'cone', z.cr * 1, 0, PI / 2 + S1(z.cr * 2) * .10); }
    W.solve(A); if (sit > .02) { /* where the mouth is */ W.at(A, A.at.head, 0, .0775, .1370, b_); const i = A.at.cone, M = A.M, m = i * 12, k = has; x_.set(1, 0, 0).applyQuaternion(A.q); if (k > .05) { M[m + 3] = b_.x; M[m + 7] = b_.y - .0045 * sz; M[m + 11] = b_.z; } }
    for (const L of A.legs) { const n = N0(A, L); if (sit > .02 && n[0] !== 'h') { const s = n === 'uL' ? 1 : -1; c_.copy(L.t); const f0 = L.fa, tw = S1((z.cr || 0) * 3 + s) * .0025; if (o.cone || has > .4) a_.copy(b_).addScaledVector(x_, s * (.0115 + tw) * sz); else W.at(A, A.at.chest, s * .014, .046, .086, a_); a_.y -= .004 * sz; L.t.lerp(a_, sit); L.fa = mix(L.fa, -.5, sit); W.reach(A, L); L.t.copy(c_); L.fa = f0; } else W.reach(A, L); } W.send(A);
  };
}
