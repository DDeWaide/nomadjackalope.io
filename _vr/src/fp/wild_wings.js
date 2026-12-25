/* ---------- How the birds, the hedgehog and the snail move ----------
   A bird on a bough is still, then its head is somewhere else. In the air it falls and catches itself: a few beats, then the wings
   are shut (chickadee, woodpecker), or long slow beats and a glide (owl). */
if (vkWi.on) {
  const W = vkWi, { turn, move, grow, sway } = W, S1 = Math.sin, C1 = Math.cos, PI = Math.PI, ab = Math.abs, damp1 = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), e3 = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const a_ = V(), b_ = V(), c_ = V(), f_ = V(), n_ = V(), UP = V(0, 1, 0);
  /* wings shut or open. k 0..1 */
  const open = (A, k) => { const a = k < .5 ? 1 - k * 1.5 : 0, b = k < .15 ? 0 : e3(.1, 1, k); grow(A, 'wfL', a); grow(A, 'wfR', a); grow(A, 'w1L', b); grow(A, 'w1R', b); };
  /* one beat of the wings. p: where in the beat (radians), a: how wide, up: held up or down, tilt: against the body's lean, shut: drawn in */
  const beat = (A, p, a, up, tilt, shut) => { const d = C1(p) * a + up, u = Math.max(0, -S1(p)), in_ = shut + u * a * .55, l1 = C1(p - .75) * a * .55, l2 = C1(p - 1.35) * a * .60, three = A.at.w3L !== undefined; turn(A, 'w1L', -tilt, 0, d); turn(A, 'w1R', -tilt, 0, -d); turn(A, 'w2L', -S1(p) * a * .16, in_ * .9 - .06, l1 - up * .35 - in_ * .2); turn(A, 'w2R', -S1(p) * a * .16, -in_ * .9 + .06, -l1 + up * .35 + in_ * .2); if (three) { turn(A, 'w3L', -S1(p - .4) * a * .18, -in_ * .35 + .10, l2 - up * .3); turn(A, 'w3R', -S1(p - .4) * a * .18, in_ * .35 - .10, -l2 + up * .3); } };
  W.wings = open; W.beat = beat;

  /* --- a way through the air: points, and a time for the whole of it. Looks where it goes, leans into the turns --- */
  const cr = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3); };
  W.along = (P, u, o) => { const n = P.length - 1, f = clamp(u) * n, i = Math.min(n - 1, f | 0), t = f - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; return o.set(cr(a.x, b.x, c.x, d.x, t), cr(a.y, b.y, c.y, d.y, t), cr(a.z, b.z, c.z, d.z, t)); };
  /* puts the bird on its way at u and turns it. pitch: extra lean of the whole body, nose down. Returns its speed */
  W.onWay = (A, P, u, T_, dt, pitch = 0) => { W.along(P, u, A.p); W.along(P, Math.min(1, u + .02), a_); W.along(P, Math.max(0, u - .02), b_); f_.copy(a_).sub(b_); const l = f_.length() || 1e-4, sp = l / ((Math.min(1, u + .02) - Math.max(0, u - .02)) * T_); f_.divideScalar(l); const y = Math.atan2(f_.x, f_.z), dy = A.wy === undefined ? 0 : angDiff(A.wy, y) / Math.max(dt, .001); A.wy = y; const z = A.z; z.bank = damp1(z.bank || 0, clamp(-dy * sp * .055, -1.0, 1.0), 6, dt); A.yaw = y; const hor = Math.hypot(f_.x, f_.z), pt = clamp(-Math.atan2(f_.y, hor), -.9, .9) * .8 + pitch; f_.set(S1(y) * C1(pt), -S1(pt), C1(y) * C1(pt)); n_.crossVectors(f_, UP).normalize(); n_.crossVectors(n_, f_); n_.applyAxisAngle(f_, z.bank); W.stand(A, f_, n_); return sp; };

  /* ================================================================ the owl
     on its bough: look (a point), blink, bob 0..1, fluff 0..1, doze 0..1. In the air: fly 0..1, flap: how much it beats, else it glides */
  W.owlPose = (A, dt, o = {}) => {
    const z = A.z, t = z.t = (z.t || 0) + dt, fly = z.fly = o.fly === undefined ? 0 : o.fly, opn = z.open = damp1(z.open || 0, o.open === undefined ? (fly > .2 ? 1 : 0) : o.open, 16, dt); open(A, opn);
    const lean = z.lean = damp1(z.lean || 0, o.lean === undefined ? fly * 1.28 : o.lean, 8, dt), fl = z.flp = damp1(z.flp || 0, o.flap || 0, 5, dt); z.wp = (z.wp || 0) + dt * TAU * mix(2.2, 3.4, fl); const a = fly * (.10 + .62 * fl), hv = C1(z.wp + .5) * fl * .028 * fly;
    const br = S1(t * 1.7) * .006, ff = z.ff = damp1(z.ff || 0, o.fluff || 0, 7, dt), shk = ff > .3 && ff < .97 ? S1(t * 46) * .10 : 0;
    move(A, 'body', 0, hv, 0); turn(A, 'body', lean + br, 0, S1(t * .8) * .012 * (1 - fly) + shk); grow(A, 'body', 1 + ff * .05 + br * .4);
    const h = W.watch(A, dt, { p: o.look, y: o.ly || 0, x: o.lx || 0, r: o.tilt || 0, quick: fly > .5 ? .22 : .17, hold: .45, max: 2.35, near: .05 }), bx = o.bob ? S1(t * 3.3) * .017 : 0, by = o.bob ? S1(t * 6.6) * .008 : 0; z.bx = damp1(z.bx || 0, bx, 10, dt); z.by = damp1(z.by || 0, by, 10, dt); move(A, 'n1', z.bx * .4, z.by * .4, 0); move(A, 'n2', z.bx * .3, z.by * .3, 0); move(A, 'head', z.bx * .3, z.by * .3 - hv * .8, fly * .01); /* in the air it lies flat: first the neck comes up again, then the head turns */ turn(A, 'n1', -lean * mix(.31, .72, fly), h.y * .33 * (1 - fly), z.bx); turn(A, 'n2', -lean * mix(.31, .20, fly), h.y * mix(.33, .45, fly), z.bx); turn(A, 'head', -lean * mix(.31, 0, fly) + h.x * .8 - z.by * 2, h.y * mix(.34, .55, fly), h.r + z.bx * 2);
    /* lids: a slow blink, now and then only one eye */
    z.bt = (z.bt === undefined ? 1.5 : z.bt) - dt; if (z.bt < 0) { z.bt = 1.6 + Math.random() * 4; z.bk = 0; z.bs = Math.random() < .25 ? .55 : .24; z.bw = Math.random() < (W.tripNow || 0) * .7 + .06 ? (Math.random() < .5 ? 1 : 2) : 3; } if (o.blink) { z.bk = 0; z.bs = .5; z.bw = 3; z.bt = 3; } z.bk = Math.min(1, (z.bk === undefined ? 1 : z.bk) + dt / (z.bs || .24)); const c = Math.max(S1(z.bk * PI), o.doze ? .72 + .08 * S1(t * .7) : 0), lid = w => mix(-2.35, -.42, (z.bw || 3) & w || o.doze ? c : 0); turn(A, 'lidL', lid(1)); turn(A, 'lidR', lid(2));
    beat(A, z.wp, a, mix(.10, .16, fl) * fly + (1 - fly) * .5 + (o.flare || 0) * .55, lean - (o.flare || 0) * .5, (1 - fly) * .5 + (o.tuck || 0)); const fan = .12 + fly * (.22 + .5 * (o.flare || 0)); turn(A, 'taL', (o.flare || 0) * -.7 + (1 - fly) * 0, 0, fan * fly); turn(A, 'taR', (o.flare || 0) * -.7, 0, -fan * fly); grow(A, 'gL', 1 - fly * .5 * (1 - (o.flare || 0))); grow(A, 'gR', 1 - fly * .5 * (1 - (o.flare || 0))); const lg = fly * (1 - (o.flare || 0)); turn(A, 'gL', lg * -.4 - (o.flare || 0) * 1.6 - lean * (1 - fly)); turn(A, 'gR', lg * -.4 - (o.flare || 0) * 1.6 - lean * (1 - fly)); W.finish(A);
  };

  /* ================================================================ the chickadee. hop: 0..1 in a hop, peck, fly, look, flick */
  W.titPose = (A, dt, o = {}) => {
    const z = A.z, t = z.t = (z.t || 0) + dt, fly = o.fly || 0, opn = z.open = damp1(z.open || 0, o.open === undefined ? (fly > .2 ? 1 : 0) : o.open, 26, dt); open(A, opn); const bt = o.beat || 0; z.wp = (z.wp || 0) + dt * TAU * 13.5;
    z.fk = Math.max(0, (z.fk || 0) - dt * 7); if (o.flick) z.fk = 1; const pk = o.peck || 0, hp = o.hop ? S1(o.hop * PI) : 0, br = S1(t * 9) * .008; const ln = z.ln = damp1(z.ln || 0, fly ? (o.flare ? -.75 : .10) : o.crouch ? .30 : -.10, 16, dt);
    move(A, 'body', 0, (fly ? 0 : -.0015 - (o.crouch || 0) * .006 - hp * .0) + C1(z.wp) * -.003 * bt * fly, 0); turn(A, 'body', ln + pk * 1.05 + hp * -.18 + br, 0, 0); grow(A, 'body', 1 + br * .5 + (o.fluff || 0) * .07);
    const h = W.watch(A, dt, { p: o.look, y: o.ly || 0, x: o.lx || 0, r: o.tilt || 0, quick: .055, hold: .16, max: 1.9, near: .12 }); turn(A, 'head', -ln * .8 + h.x * .7 + pk * .25, h.y * (1 - pk), h.r * (1 - pk)); turn(A, 'tail', -.05 - S1(z.fk * PI) * .55 - pk * .35 - (o.flare ? .5 : 0) + hp * .25, 0, 0);
    turn(A, 'wfL', 0, S1(z.fk * PI) * .25, S1(z.fk * PI) * .30); turn(A, 'wfR', 0, -S1(z.fk * PI) * .25, -S1(z.fk * PI) * .30); const shut = fly ? 1 - bt : 1; beat(A, z.wp, (.25 + .75 * bt) * (o.flare ? 1.15 : .95), .10, fly ? ln * .6 : 0, shut * 1.05); const lg = fly ? (o.flare ? -.9 : 1.1) : -(ln + pk * 1.05 + hp * -.18 + br); turn(A, 'gL', lg); turn(A, 'gR', lg); grow(A, 'gL', fly && !o.flare ? .5 : 1); grow(A, 'gR', fly && !o.flare ? .5 : 1); W.finish(A);
  };

  /* ================================================================ the woodpecker. drum 0..1, hop 0..1, fly, look */
  W.peckerPose = (A, dt, o = {}) => {
    const z = A.z, t = z.t = (z.t || 0) + dt, fly = o.fly || 0, opn = z.open = damp1(z.open || 0, o.open === undefined ? (fly > .2 ? 1 : 0) : o.open, 24, dt); open(A, opn); const bt = o.beat || 0; z.wp = (z.wp || 0) + dt * TAU * 10.5; const lean = z.lean = damp1(z.lean || 0, fly ? (o.flare ? .25 : 1.36) : -.30, 14, dt), dr = z.dr = damp1(z.dr || 0, o.drum || 0, 30, dt); z.dp = (z.dp || 0) + dt * TAU * 15.5; const hit = Math.pow(Math.max(0, C1(z.dp)), 2.2), hp = o.hop ? S1(o.hop * PI) : 0;
    move(A, 'body', 0, 0, fly ? 0 : -hp * .012 + dr * (hit - .4) * .0016); turn(A, 'body', lean + dr * (.10 + .05 * hit) + hp * .12, 0, 0); const h = W.watch(A, dt, { p: o.look, y: o.ly || 0, x: o.lx || 0, r: o.tilt || 0, quick: .06, hold: .3, max: 1.5, near: .12 }), k = 1 - dr; turn(A, 'head', fly ? -lean * .85 : -lean * .55 * k + h.x * .5 * k + dr * mix(-.26, .30, hit) - hp * .12, h.y * k, h.r * k); turn(A, 'tail', fly ? .10 : .12 - hp * .25, 0, 0);
    beat(A, z.wp, (.25 + .75 * bt) * (o.flare ? 1.1 : .9), .08, lean, (fly ? 1 - bt : 1) * 1.05); const lg = fly ? (o.flare ? -.4 - lean : 1.2) : -lean * .9; turn(A, 'gL', lg); turn(A, 'gR', lg); W.finish(A); return dr > .5 && hit > .6;
  };
  /* its place on a trunk: h the height of its feet, th the side */
  W.cling = (A, bark, h, th) => { const c = C1(th), s = S1(th); bark.o.at(h, c_); const r = c_.y + .0425 * A.size; A.p.set(c_.x + c * r, h - .055 * A.size, c_.z + s * r); f_.set(-c, 0, -s); W.stand(A, f_, UP); A.yaw = Math.atan2(-c, -s); };

  /* ================================================================ the hedgehog. curl 0..1, v, sniff 0..1 */
  W.hogPose = (A, dt, v, o = {}) => {
    const z = A.z, t = z.t = (z.t || 0) + dt, cu = z.cu = damp1(z.cu || 0, o.curl || 0, o.curl ? 11 : 1.6, dt), sn = z.sn = damp1(z.sn || 0, o.sniff || 0, 5, dt), f = z.f = (z.f || 0) + dt * TAU * clamp(v * 13, 0, 5), w = clamp(v / .08), wk = 1 - cu;
    move(A, 'body', 0, -cu * .010 + ab(S1(f)) * .0022 * w, 0); turn(A, 'body', S1(f * 2) * .02 * w + cu * .16, S1(f) * .05 * w, S1(f) * .055 * w); const s0 = 1 + cu * .10; grow(A, 'body', s0); grow(A, 'bris', 1 + cu * .085 + S1(t * 2.2) * .006); const h = W.watch(A, dt, { y: o.ly || 0, x: o.lx || 0, quick: .3 });
    turn(A, 'head', -sn * .55 * wk + cu * 1.25 + h.x * .5, h.y * wk + S1(t * 2.3) * .10 * wk, 0); move(A, 'head', 0, -cu * .010, -cu * .034); turn(A, 'nose', S1(t * 13) * .10 * wk * (.4 + sn), S1(t * 9.7) * .10 * wk * (.4 + sn), 0); let k = 0; for (const n of ['fL', 'fR', 'hL', 'hR']) { const p = f + (k === 0 || k === 3 ? 0 : PI); turn(A, n, S1(p) * .55 * w); move(A, n, 0, Math.max(0, C1(p)) * .007 * w - cu * -.012, S1(p) * -.003 * w); grow(A, n, 1 - cu * .75); k++; } W.solve(A); W.send(A);
  };

  /* ================================================================ the snail. draw 0..1: drawn in, v */
  W.snailPose = (A, dt, v, o = {}) => {
    const z = A.z, t = z.t = (z.t || 0) + dt, d = z.d = damp1(z.d || 0, o.draw || 0, o.draw ? 3.2 : .5, dt), e = z.e = damp1(z.e || 0, o.draw ? 1 : 0, o.draw ? 9 : .35, dt), w = S1(t * .9) * .5; z.hy = damp1(z.hy || 0, o.ly || 0, .9, dt);
    move(A, 'foot', 0, 0, 0); move(A, 'tail', 0, 0, d * .020 + S1(t * .6) * .0015); grow(A, 'tail', 1 - d * .3); turn(A, 'neck', -.04 - d * .1, z.hy * .5, 0); move(A, 'neck', 0, 0, -d * .013 + S1(t * .6 + 1) * .0015); turn(A, 'head', -.10 + w * .08 + d * .2, z.hy * .6 + S1(t * .37) * .20 * (1 - d), 0); move(A, 'head', 0, -d * .003, -d * .010); grow(A, 'head', 1 - d * .25); for (const s of [1, -1]) { const n = s > 0 ? 'sL' : 'sR', q = clamp(1 - e * 1.05 - Math.max(0, S1(t * .5 + s)) * .10); grow(A, n, Math.max(.12, q)); turn(A, n, S1(t * .8 + s * 2) * .16, S1(t * .6 + s) * .22, S1(t * .45 + s) * .10); } turn(A, 'shell', S1(t * .9) * .02 - d * .06, S1(t * .5) * .03, S1(t * .8) * .035); W.solve(A); W.send(A);
  };
}
