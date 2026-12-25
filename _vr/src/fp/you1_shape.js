/* ---------- His own body, as he sees it when he looks down or along his arms (first person, PC) ----------
   Two shapes in one mesh, corner for corner: the woodsman, his coat open over a linen shirt, and Santa, the coat closed over a belly. The trip
   carries one over into the other. Everything is measured in metres from the ground under him: x to his left, y up, z ahead.
   The sleeves are laid out straight, y running from the wrist to the neck, and are bent along the arm by nine joints each.
   you2_hair.js grows beard and fur on it, you3_move.js moves it. */
const vkYou = { on: VR.tier.id === 'high' };
if (vkYou.on) {
  const Y = vkYou, S2 = vkS2;
  /* joints: 0 chest, 1 hips, 2-4 left thigh, shin, foot, 5-7 right, 8-16 left arm, 17-25 right arm, 26 chin, 27 end of the beard, 28 the sleigh */
  Y.J = { chest: 0, hip: 1, leg: [2, 5], arm: [8, 17], chin: 26, tip: 27, sleigh: 28, n: 29 };
  /* where the joints of an arm sit along the sleeve, and how long its parts are when nothing is stretched */
  Y.AY = [0, .13, .215, .285, .355, .445, .525, .61, .725]; Y.LA = .285; Y.LB = .30;
  Y.HIP = [.095, .86, 0]; Y.KNEE = [.10, .47, .012]; Y.ANK = [.105, .09, -.01];
  Y.u = { uSC: { value: [] }, uBd: { value: 0 }, uBe: { value: 0 }, uSit: { value: 0 }, uSway: { value: V() }, uGoneL: { value: 0 }, uGoneR: { value: 0 } };
  const KIND = Y.KIND = { coat: 0, linen: 1, trouser: 2, leather: 3, boot: 4, brass: 5, fleece: 6, scarf: 7, horn: 8, plaid: 9 };

  /* numbers along a line, eased from one to the next */
  const tab = Y.tab = T_ => { const n = T_.length, sl = (i, k) => (T_[i + 1][k + 1] - T_[i][k + 1]) / (T_[i + 1][0] - T_[i][0]), D = T_.map((r, i) => r.slice(1).map((v, k) => i === 0 ? sl(0, k) : i === n - 1 ? sl(n - 2, k) : sl(i - 1, k) * sl(i, k) <= 0 ? 0 : (sl(i - 1, k) + sl(i, k)) / 2));
    return (y, k = 0) => { let i = 0; while (i < n - 2 && y > T_[i + 1][0]) i++; const a = T_[i], b = T_[i + 1], h = b[0] - a[0], t = clamp((y - a[0]) / h), q = t * t, c = q * t; return (2 * c - 3 * q + 1) * a[k + 1] + (c - 2 * q + t) * h * D[i][k] + (3 * q - 2 * c) * b[k + 1] + (c - q) * h * D[i + 1][k]; }; };
  let sd = 77; const rn = Y.rn = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + (b - a) * sd / 2147483647; };
  const bell = (x, w) => Math.exp(-(x * x) / (w * w));

  /* --- gathering corners. f(u, v, s) gives the place in shape s: 0 the woodsman, 1 Santa --- */
  const Q = { A: [], B: [], NA: [], NB: [], uv: [], c: [], k: [], si: [], sw: [], ix: [], n: 0, tail: 0 };
  const E = .0016, nrm = (f, u, v, s, sg, o) => { let a = f(u + E, v, s), b = f(u - E, v, s), c = f(u, v + E, s), d = f(u, v - E, s), x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2], p = c[0] - d[0], q = c[1] - d[1], r = c[2] - d[2], X = (y * r - z * q) * sg, Y_ = (z * p - x * r) * sg, Z = (x * q - y * p) * sg, l = Math.hypot(X, Y_, Z);
    if (l < 1e-11) { if (o) return [0, 1, 0]; return nrm(f, u, v < .5 ? v + .012 : v - .012, s, sg, 1); } return [X / l, Y_ / l, Z / l]; };
  /* o: kind, bone(u, v, p) => [i, j, weight of j], tint(u, v, p), su sv metres of cloth, flip, gone: 1 away when he sits, 2 only there when he sits */
  const grid = Y.grid = (nu, nv, f, o) => {
    const b0 = Q.n, sg = o.flip ? -1 : 1, one = typeof o.bone === 'number'; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = f(u, v, 0), q = f(u, v, 1); Q.A.push(...p); Q.B.push(...q); Q.NA.push(...nrm(f, u, v, 0, sg)); Q.NB.push(...nrm(f, u, v, 1, sg)); Q.uv.push(u * (o.su || .5) * 2.5, v * (o.sv || .5) * 3.6);
      const t = o.tint ? o.tint(u, v, p) : 1; Array.isArray(t) ? Q.c.push(...t) : Q.c.push(t, t, t); Q.k.push(o.kind, o.gone || 0); const w = one ? [o.bone, 0, 0] : o.bone(u, v, p); Q.si.push(w[0], w[1], 0, 0); Q.sw.push(1 - w[2], w[2], 0, 0); Q.n++; }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + j * (nu + 1) + i, b = a + nu + 1; o.flip ? Q.ix.push(a, b, a + 1, a + 1, b, b + 1) : Q.ix.push(a, a + 1, b, a + 1, b + 1, b); } };
  /* a round cord along a line. P(t, s) the line, r(t, s, a) its half thickness */
  const cord = Y.cord = (P, r, n, m, o, up = [0, 0, 1]) => { const f = (u, v, s) => { const p = P(v, s), a = P(v + .004, s), b = P(v - .004, s); let x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2], l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; let sx = y * up[2] - z * up[1], sy = z * up[0] - x * up[2], sz = x * up[1] - y * up[0]; l = Math.hypot(sx, sy, sz) || 1; sx /= l; sy /= l; sz /= l; const q = u * TAU, c = Math.cos(q) * r(v, s, q), d = Math.sin(q) * r(v, s, q), ux = sy * z - sz * y, uy = sz * x - sx * z, uz = sx * y - sy * x; return [p[0] + sx * c + ux * d, p[1] + sy * c + uy * d, p[2] + sz * c + uz * d]; };
    grid(m, n, f, { ...o, flip: !o.flip }); return f; };
  /* a small block with soft corners, c its middle and h its half sizes in both shapes */
  const block = (cA, hA, cB, hB, o) => { for (let ax = 0; ax < 3; ax++) for (const e of [-1, 1]) { const i = (ax + 1) % 3, j = (ax + 2) % 3; grid(2, 2, (u, v, s) => { const c = s ? cB : cA, h = s ? hB : hA, p = [0, 0, 0], x = clamp(u) * 2 - 1, y = clamp(v) * 2 - 1, k = 1 - .10 * (x * x + y * y); p[ax] = c[ax] + e * h[ax] * (.8 + .2 * k); p[i] = c[i] + x * h[i]; p[j] = c[j] + y * h[j]; return p; }, { ...o, flip: e < 0 }); } };
  const knob = (cA, rA, cB, rB, o, flat = .55) => grid(7, 4, (u, v, s) => { const c = s ? cB : cA, r = s ? rB : rA, a = u * TAU, b = (v - .5) * Math.PI; return [c[0] + Math.cos(a) * Math.cos(b) * r, c[1] + Math.sin(a) * Math.cos(b) * r, c[2] + Math.sin(b) * r * flat]; }, o);

  /* --- how thick he is: half width, to the front, to the back, by height --- */
  const T0 = tab([[.56, .255, .235, .20], [.70, .236, .212, .18], [.85, .212, .186, .158], [.98, .203, .172, .148], [1.10, .204, .172, .148], [1.22, .204, .163, .150], [1.31, .194, .142, .142], [1.37, .165, .104, .122], [1.41, .118, .078, .098], [1.445, .078, .060, .076]]);
  const T1 = tab([[.56, .345, .322, .225], [.70, .318, .298, .208], [.85, .296, .284, .190], [.98, .286, .282, .180], [1.10, .276, .276, .176], [1.22, .246, .240, .168], [1.31, .216, .190, .152], [1.37, .178, .130, .132], [1.41, .130, .094, .108], [1.445, .085, .068, .082]]);
  /* the point of the coat at angle a (0 ahead, turning to his left), height y, d further out */
  const at = Y.at = (a, y, s, d = 0) => { const T_ = s ? T1 : T0, c = Math.cos(a), q = Math.sin(a), z = c > 0 ? T_(y, 1) : T_(y, 2), k = Math.pow(Math.pow(Math.abs(q), 2.3) + Math.pow(Math.abs(c), 2.3), -1 / 2.3); return [q * k * (T_(y, 0) + d), y, c * k * (z + d)]; };
  /* how far the coat stands open to each side */
  const OA = tab([[.56, .98], [.75, .90], [.98, .80], [1.15, .66], [1.30, .46], [1.40, .30], [1.445, .24]]), OB = tab([[.56, .46], [.68, .34], [.80, .20], [.90, .07], [.97, .012], [1.445, .012]]), open = Y.open = (y, s) => (s ? OB : OA)(y);
  const flute = (a, y, s) => { const k = sstep(1.02, .60, y); return k * (.013 * Math.sin(a * 9 + 1.3 + Math.sin(y * 7) * .7) + .007 * Math.sin(a * 17 + y * 9)) + (1 - k) * .0045 * Math.sin(a * 6 + y * 21 + Math.sin(a * 3) * 1.4) * sstep(1.42, 1.28, y); };
  /* pulled in under the belt */
  const waist = (y, s) => s ? -.014 * bell(y - .985, .035) + .006 * bell(y - .935, .03) + .006 * bell(y - 1.035, .03) : 0;
  const coatAt = Y.coatAt = (a, y, s, d = 0) => at(a, y, s, d + flute(a, y, s) + waist(y, s) + (s ? 0 : .016 * bell(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) - open(y, 0), .22) * sstep(1.36, 1.05, y)));
  /* what the coat hangs on: chest above, hips below, and the skirt goes a little with the thighs */
  const hang = Y.hang = (x, y, z) => { if (y > .90) return [0, 1, sstep(1.12, .92, y)]; const w = sstep(.88, .60, y) * .62 * sstep(.0, .12, Math.abs(x)) * sstep(-.12, .10, z); return [1, x > 0 ? 2 : 5, w]; };
  const body = (u, v, p) => hang(p[0], p[1], p[2]), dusk = y => mix(1, .50, sstep(1.22, 1.40, y));

  function coat() {
    const a = (u, y, s) => { const o = open(y, s); return o + (TAU - 2 * o) * u; };
    /* upper part, to the belt, then the skirt, which is a piece of its own because it is put away when he sits */
    for (const [y1, y0, n, gone] of [[1.445, .925, 20, 0], [.925, .565, 13, 1]]) {
      grid(46, n, (u, v, s) => { const y = mix(y1, y0, v); return coatAt(a(u, y, s), y, s, .006); }, { kind: KIND.coat, bone: body, flip: 1, su: 1.5, sv: y1 - y0, gone, tint: (u, v, p) => dusk(p[1]) });
      /* its lining, as far as one can look in */
      for (const e of [-1, 1]) grid(5, n >> 1, (u, v, s) => { const y = mix(y1, y0, v), o = open(y, s) + u * .9; return coatAt(e * o, y, s, -.006 - u * .012); }, { kind: KIND.coat, bone: body, flip: e < 0, su: .25, sv: y1 - y0, gone, tint: u => mix(.42, .16, u) });
      /* the edge itself, bound with cord */
      for (const e of [-1, 1]) cord((v, s) => { const y = mix(y1 - .02, y0, v); return coatAt(e * open(y, s), y, s, 0); }, (t, s) => s ? .006 : .0085, n, 5, { kind: KIND.leather, bone: body, gone, su: .05, sv: .6, tint: () => 1.3 });
    }
    /* a turned-down collar, and the dark between it and the neck */
    grid(34, 6, (u, v, s) => { const o = s ? .05 : .34, b = o + (TAU - 2 * o) * u, y = 1.452 - .062 * sstep(.35, 1, v) - .012 * v; return at(b, y, s, mix(-.012, .030, Math.sin(v * 1.75))); }, { kind: KIND.coat, bone: 0, flip: 1, su: .55, sv: .09, tint: (u, v) => mix(.62, .8, v) });
    grid(16, 4, (u, v, s) => { const b = u * TAU, p = at(b, 1.44, s, .004), k = 1 - v; return [p[0] * k, 1.437 - .012 * Math.sin(v * 3) + .02 * v, p[2] * k - .004]; }, { kind: KIND.linen, bone: 0, tint: (u, v) => mix(.30, .10, v) });
    /* two pockets with flaps, away when the coat is Santa's */
    for (const e of [-1, 1]) grid(6, 4, (u, v, s) => { const y = .800 - v * .055, b = e * (1.12 + (u - .5) * .52); return coatAt(b, y, s, s ? -.01 : .012 + .004 * Math.sin(v * 3)); }, { kind: KIND.coat, bone: body, flip: e > 0, gone: 1, su: .12, sv: .05, tint: (u, v) => v > .8 || u < .1 || u > .9 ? .55 : .9 });
    for (let i = 0; i < 4; i++) { const y = 1.27 - i * .098, b = -open(y, 0) - .085, p = coatAt(b, y, 0, .010), q = coatAt(-.05, y, 1, -.03); knob(p, .0105, q, .002, { kind: KIND.horn, bone: body }); }
  }
  function shirt() {
    const z = (x, y, s) => { const a = Math.asin(clamp(x / ((s ? T1 : T0)(y, 0) + .001), -1, 1)); return at(a, y, s, s ? -.045 : -.016); };
    grid(28, 20, (u, v, s) => { const y = mix(1.447, .925, v), a = (u - .5) * 2.7, w = .004 * Math.sin(a * 11 + y * 13 + Math.sin(y * 17)) * sstep(1.38, 1.2, y) + .006 * bell(a, .10) * (.6 + .4 * Math.sin(y * 64)) + .012 * bell(y - .965, .03) * Math.sin(a * 19); return at(a, y, s, (s ? -.045 : -.016) + w); }, { kind: KIND.linen, bone: body, flip: 1, su: .55, sv: .55, tint: (u, v, p) => dusk(p[1]) * (Math.abs(p[0]) < .020 && Math.abs(p[0]) > .0155 ? .72 : 1) });
    for (let i = 0; i < 5; i++) { const y = 1.315 - i * .078; knob([.004, y, z(0, y, 0)[2] + .012], .0085, [0, y, .1], .002, { kind: KIND.horn, bone: body }); }
    /* braces, down to two buttons on the trousers */
    for (const e of [-1, 1]) { grid(2, 18, (u, v, s) => { const y = mix(1.425, .975, v), x = e * mix(.066, .098, sstep(0, .8, v)) + (u - .5) * .030, p = z(x, y, s); p[2] += s ? 0 : .0075 + .002 * Math.sin(v * 14); return p; }, { kind: KIND.leather, bone: body, su: .03, sv: .45, flip: 1, tint: (u, v, p) => dusk(p[1]) * (u < .1 || u > .9 ? .6 : 1.35) }); for (const y of [1.02, .982]) block([e * .098, y, z(.098, y, 0)[2] + .012], [.017, .006, .003], [e * .05, y, .1], [.002, .002, .002], { kind: KIND.brass, bone: body }); knob([e * .088, .962, z(.088, .962, 0)[2] + .018], .009, [0, .96, .1], .002, { kind: KIND.horn, bone: 1 }); }
    /* a knitted scarf, twice round the neck, one end hanging down on the left. It goes with the trip */
    const ring = (v, s) => { const a = v * TAU * 1.9 + .5, k = s ? .02 : 1; return [Math.sin(a) * .098 * k, 1.422 + .016 * Math.sin(a * .5 + 1) + (s ? -.08 : 0), (Math.cos(a) * .088 + .004) * k]; };
    cord(ring, (t, s, q) => (s ? .001 : .027 * (1 + .10 * Math.sin(q * 3 + t * 60) + .05 * Math.sin(t * 150))) * Math.pow(Math.sin(Math.PI * clamp(t, .02, .98)), .16), 48, 8, { kind: KIND.scarf, bone: 0, su: .16, sv: 1.0, tint: () => .85 }, [0, 1, 0]);
    grid(6, 16, (u, v, s) => { const y = mix(1.415, 1.075, v), x = .052 + .030 * v + (u - .5) * mix(.050, .078, sstep(0, .25, v)) + .006 * Math.sin(v * 9), p = z(x, y, 0), h = .024 + .005 * Math.sin(u * 9 + v * 5) + .010 * Math.sin(u * Math.PI); return s ? [.03, 1.35, .05] : [p[0], y, p[2] + h]; }, { kind: KIND.scarf, bone: 0, flip: 1, su: .09, sv: .36, tint: (u, v) => mix(.6, 1, sstep(0, .3, v)) });
    for (let i = 0; i < 13; i++) { const x = .043 + i / 12 * .078, l = rn(.030, .046), j = rn(-.004, .004); cord((t, s) => { if (s) return [.03, 1.35, .05 + t * .001]; const p = z(x + .006, 1.075, 0); return [x + j * t + .006, 1.080 - l * t, p[2] + .034 - .006 * t]; }, t => .0028 * (1 - t * .3), 3, 4, { kind: KIND.scarf, bone: 0, tint: () => 1.1 }); }
  }
  function legs() {
    /* seat of the trousers */
    grid(24, 7, (u, v, s) => { const a = u * TAU, y = mix(1.0, .765, v), k = v < .78 ? 1 : Math.sqrt(Math.max(.0, 1 - Math.pow((v - .78) / .22, 2))), w = .196 - .008 * v, c = Math.cos(a), d = Math.sin(a); return [d * w * (.45 + .55 * k), y, (c > 0 ? c * .158 : c * .152) * k]; }, { kind: KIND.trouser, bone: 1, flip: 1, su: 1.0, sv: .25, tint: () => .8 });
    const SOLE = tab([[0, .0185, .80], [.2, .0215, .985], [.34, .0185, 1], [.68, .002, 1], [.82, -.004, .97], [1, -.004, .2]]), H = Y.HIP, N = Y.KNEE, C = Y.ANK, RX = tab([[.32, .064], [.36, .070], [.41, .067], [.47, .072], [.56, .077], [.70, .088], [.82, .097], [.90, .099]]);
    for (const [e, b] of [[1, 2], [-1, 5]]) {
      const cx = y => e * (y > N[1] ? mix(N[0], H[0], (y - N[1]) / (H[1] - N[1])) : mix(C[0], N[0], (y - C[1]) / (N[1] - C[1]))), cz = y => y > N[1] ? mix(N[2], H[2], (y - N[1]) / (H[1] - N[1])) : mix(C[2], N[2], (y - C[1]) / (N[1] - C[1]));
      grid(18, 32, (u, v) => { const a = u * TAU, y = mix(.905, .322, v), fold = .0045 * Math.sin(y * 66 + Math.sin(a + e) * 2.2) * bell(y - .47, .07) + .007 * Math.sin(y * 118 + Math.sin(a * 2) * .9) * bell(y - .375, .035) + .004 * Math.sin(a * 3 + y * 15), r = RX(y) + fold; return [cx(y) + Math.sin(a) * r, y, cz(y) + Math.cos(a) * r * 1.05]; }, { kind: KIND.trouser, bone: (u, v, p) => p[1] > .74 ? [b, 1, sstep(.78, .90, p[1])] : [b, b + 1, sstep(.535, .41, p[1])], flip: 1, su: .5, sv: .6, tint: (u, v, p) => mix(.75, 1, sstep(.90, .7, p[1])) });
      /* boots: a shaft with creases at the ankle, a last with a toe cap, a sole that stands out, laces */
      grid(16, 15, (u, v) => { const a = u * TAU, y = mix(.372, .075, v), r = .0505 + .024 * sstep(.09, .30, y) + .0035 * bell(y - .362, .008) + .0035 * Math.sin(y * 150 + Math.sin(a) * 1.6) * bell(y - .135, .04), c = Math.cos(a); return [cx(y) + Math.sin(a) * r, y, cz(y) + c * r * (c > 0 ? mix(1.30, 1.08, sstep(.08, .20, y)) : 1.05)]; }, { kind: KIND.boot, bone: (u, v, p) => [b + 1, b + 2, sstep(.19, .10, p[1])], flip: 1, su: .4, sv: .3, tint: (u, v, p) => p[1] > .355 ? 1.5 : 1 });
      const W = tab([[-.085, .012, .040, .062], [-.074, .029, .092, .040], [-.045, .036, .118, .022], [0, .0375, .122, .0], [.05, .039, .104, .0], [.10, .045, .078, .0], [.145, .0475, .066, 0], [.18, .042, .060, 0], [.205, .029, .048, 0], [.2165, .010, .030, 0]]), X0 = e * C[0];
      grid(16, 18, (u, v) => { const q = (1 - Math.cos(v * Math.PI)) / 2, z = mix(-.0845, .216, q), a = u * TAU, w = W(z, 0), h = W(z, 1), c = Math.cos(a), d = Math.sin(a), cap = .0022 * bell(z - .150, .004) * sstep(0, .6, d), in_ = e * .006 * sstep(.02, .16, z); return [X0 - in_ + c * w * Math.pow(Math.abs(d) + .02, d < 0 ? -.10 : 0) * (1 + cap * 20) * .98, .016 + (d > 0 ? Math.pow(d, .86) * (h - .016 + cap) : d * .004), z + C[2]]; }, { kind: KIND.boot, bone: b + 2, su: .24, sv: .32, tint: (u, v) => mix(.55, 1.08, sstep(.0, .5, Math.sin(u * TAU))) });
      grid(22, 5, (u, v) => { const a = u * TAU, z0 = .066 - Math.cos(a) * .1535, w = (W(clamp(z0, -.084, .2155), 0) + .0075) * Math.pow(Math.abs(Math.sin(a)), .25), y = SOLE(v, 0), k = SOLE(v, 1); return [X0 - e * .006 * sstep(.02, .16, z0) + Math.sign(Math.sin(a)) * w * k, y, C[2] + .066 + (z0 - .066) * (k > .5 ? .98 + .02 * k : k)]; }, { kind: KIND.leather, bone: b + 2, tint: (u, v) => v < .3 ? 1.7 : .55 });
      for (let i = 0; i < 6; i++) { const z = .118 - i * .0215, y = W(clamp(z, -.08, .2), 1) + .0025, k = i / 5; for (const d of [-1, 1]) cord(t => [X0 + d * mix(-.021, .021, t), y - .010 * Math.pow(2 * t - 1, 2) + (k > .8 ? .010 : .003 * d), z + C[2] + .016 * t * (1 - k * .4) + (k > .8 ? .004 : 0)], () => .0026, 5, 4, { kind: KIND.horn, bone: b + 2, tint: () => .55 }, [0, 1, 0]); }
      for (const d of [-1, 1]) cord(t => { const a = t * Math.PI; return [X0 + d * (.006 + .030 * Math.sin(a)), .124 + .010 * Math.sin(a) - .006 * t, C[2] + .030 + .026 * (1 - Math.cos(a)) * .5]; }, () => .0026, 8, 4, { kind: KIND.horn, bone: b + 2, tint: () => .55 }, [0, 1, 0]);
      /* a grey sock looks out of the top; Santa's boots carry fur there */
      cord((t, s) => { const a = t * TAU; return [cx(.37) + Math.sin(a) * .073, s ? .374 : .378, cz(.37) + Math.cos(a) * .076]; }, (t, s, q) => s ? .017 : .0125 * (1 + .12 * Math.sin(t * 250)), 28, 6, { kind: KIND.fleece, bone: b + 1, su: .05, sv: .5, tint: () => .9 }, [0, 1, 0]);
    }
  }
  function belt() {
    const R0 = [.186, .1665, .142], X = (a, s, d) => { const p = s ? at(a, .985, 1, -.004) : null, c = Math.cos(a), q = Math.sin(a), k = Math.pow(Math.pow(Math.abs(q), 2.3) + Math.pow(Math.abs(c), 2.3), -1 / 2.3); return s ? [p[0] * (1 + d * 3.4), p[2] * (1 + d * 3.4)] : [q * k * (R0[0] + d), c * k * ((c > 0 ? R0[1] : R0[2]) + d)]; };
    grid(44, 4, (u, v, s) => { const a = u * TAU, h = s ? .034 : .019, w = v * 2 - 1, p = X(a, s, .004 * (1 - w * w * w * w) + (Math.abs(w) > .9 ? -.004 : 0)); return [p[0], (s ? .985 : .968) - w * h, p[1]]; }, { kind: KIND.leather, bone: (u, v, p) => [1, 0, .35], flip: 1, su: 1.5, sv: .05, tint: (u, v) => Math.abs(v - .5) > .32 ? .65 : 1.05 });
    const zA = X(0, 0, .010)[1], zB = X(0, 1, .010)[1], o = { kind: KIND.brass, bone: () => [1, 0, .35] };
    for (const e of [-1, 1]) { block([e * .025, .968, zA], [.0035, .0265, .0035], [e * .054, .985, zB], [.0075, .050, .006], o); block([0, .968 + e * .025, zA], [.0275, .0035, .0035], [0, .985 + e * .046, zB], [.058, .0070, .006], o); } block([-.010, .968, zA + .002], [.016, .0022, .0028], [-.024, .985, zB + .003], [.034, .0048, .0048], o);
    /* the loose end, tucked through a loop */
    grid(8, 3, (u, v, s) => { const a = -.12 - u * .42, h = (s ? .030 : .0165) * (u > .85 ? 1 - (u - .85) * 2.5 : 1), p = X(a, s, .009); return [p[0], (s ? .985 : .968) - (v * 2 - 1) * h, p[1]]; }, { kind: KIND.leather, bone: () => [1, 0, .35], su: .12, sv: .04, tint: () => 1.15 });
    for (const a of [-.40, .55, -1.2]) grid(3, 3, (u, v, s) => { const b = a + (u - .5) * .07, p = X(b, s, .013 - .006 * Math.pow(2 * v - 1, 4)); return [p[0], (s ? .985 : .968) - (v * 2 - 1) * (s ? .038 : .0225), p[1]]; }, { kind: KIND.leather, bone: () => [1, 0, .35], flip: 1, tint: () => .8 });
  }
  /* sleeves: the mouth, a turned-back cuff, then cloth in folds past the elbow and the shoulder, up to the neck. There is no end one could look into */
  const PA = tab([[0, .096, .001], [.024, .095, .046], [.05, .050, .0515], [.08, .017, .0555], [.10, .0105, .0610], [.12, .0150, .0665], [.165, .050, .0715], [.195, .083, .0735], [.21, .0885, .0705], [.225, .0855, .0655], [.24, .097, .0625], [.94, .650, .0805], [1, .748, .001]].map(r => [r[0], r[1], r[2]]));
  const RA = tab([[.09, .0625], [.16, .0635], [.23, .0660], [.285, .0705], [.35, .0715], [.44, .0745], [.53, .0800], [.60, .0850], [.65, .0805]]), RB = tab([[.09, .0600], [.16, .0650], [.23, .0690], [.285, .0745], [.35, .0765], [.44, .0800], [.53, .0860], [.60, .0920], [.65, .0870]]);
  function sleeves() {
    for (const [i, e] of [[0, 1], [1, -1]]) {
      const F = []; for (let k = 0; k < 5; k++) F.push([.222 + k * .031, rn(-.012, .012), rn(0, TAU), Math.PI / 2 + rn(-.5, .5), rn(.7, 1.3), rn(.0068, .0095), rn(.0050, .0085)]); for (let k = 0; k < 7; k++) F.push([rn(.115, .235), rn(.010, .030), rn(0, TAU), rn(0, TAU), rn(.6, 1.2), rn(.007, .011), rn(.0028, .0050)]); for (let k = 0; k < 9; k++) F.push([rn(.34, .62), rn(.015, .045), rn(0, TAU), rn(0, TAU), rn(.6, 1.3), rn(.009, .015), rn(.0035, .0065)]);
      const crease = (a, y) => { let d = 0; for (const [y0, A, ph, c, w, t, h] of F) { const q = (y - y0 - A * Math.sin(a - ph)) / t; if (q * q > 9) continue; const g = Math.cos((a - c) / 2); d += h * (Math.exp(-q * q) - .55 * Math.exp(-(q - 1.5) * (q - 1.5))) * Math.pow(Math.abs(g), 2 / w); } return d; };
      const f = (u, v, s) => { const a = u * TAU, body_ = v > .24 && v < .94, y = v < .24 ? PA(v, 0) : v < .94 ? mix(.097, .650, (v - .24) / .70) : mix(.650, .748, (v - .94) / .06); let r; if (v < .24) { r = PA(v, 1); if (s) r = mix(r, v < .10 ? r - .001 : .0600, sstep(.08, .13, v)); } else if (v < .94) r = (s ? RB : RA)(y); else { const q = (v - .94) / .06; r = (s ? .087 : .0805) * Math.sqrt(Math.max(0, 1 - q * q)); } if (body_) r += crease(a, y) * sstep(.24, .28, v) * sstep(.94, .86, v); else if (v > .12 && v < .23) r += .0016 * Math.sin(a * 5 + 1) + .0010 * Math.sin(a * 11); return [Math.cos(a) * r * e, y, Math.sin(a) * r * 1.02]; };
      const J = Y.J.arm[i], AY = Y.AY, bone = (u, v, p) => { const y = p[1]; let k = 0; while (k < 7 && y > AY[k + 1]) k++; return [J + k, J + k + 1, clamp((y - AY[k]) / (AY[k + 1] - AY[k]))]; };
      grid(20, 92, f, { kind: KIND.coat, bone, flip: e > 0, su: .42, sv: .92, tint: (u, v) => v < .075 ? .22 : v > .205 && v < .235 ? .55 : v > .197 && v < .21 ? 1.18 : v > .9 ? mix(1, .6, (v - .9) / .1) : 1 });
      /* two horn buttons on the cuff, outside, where he can see them */
      for (const y of [.034, .062]) knob([e * .0560, y, .0462], .0078, [e * .030, y, .02], .001, { kind: KIND.horn, bone }, 1);
    }
  }
  /* what the fur of coat, cuffs and boots grows from: a soft white roll. Its lines are used again in you2_hair.js */
  const CUFF = Y.CUFF = { y: .030, r: .0610, h: .0190 };
  const lump = (t, q, k) => 1 + .16 * Math.sin(t * k + Math.sin(q * 2 + t * k * .37) * 1.3) * Math.sin(q * 3 + t * k * .6);
  Y.rolls = {
    hem: (v, s) => { const o = open(.572, s), a = o + (TAU - 2 * o) * v; return coatAt(a, .572, s, s ? .012 : 0); },
    trim: (e, lo) => (v, s) => { const y = lo ? mix(.925, .575, v) : mix(1.405, .925, v), p = coatAt(e * (open(y, s) + (s ? .010 : 0)), y, s, s ? .016 : 0); if (s) p[0] += e * .012 * (lo ? 1 : sstep(.98, .92, y)); return p; },
    neck: (v, s) => { const a = .16 + (TAU - .32) * v; return at(a, 1.418 - .020 * Math.cos(a), s, s ? .012 : -.02); },
    cuff: (e, i) => (v, s) => { const a = v * TAU, r = s ? CUFF.r + .010 : .056; return [Math.cos(a) * r * e, CUFF.y + (s ? 0 : .02), Math.sin(a) * r]; },
  };
  function furBase() {
    const R_ = Y.rolls, o = { kind: KIND.fleece, tint: () => .92, su: .12, sv: 1 }, rad = (big, k) => (t, s, q) => s ? big * lump(t, q, k) : .001;
    cord(R_.hem, rad(.026, 90), 60, 6, { ...o, bone: body, gone: 1 }, [0, 1, 0]); for (const e of [-1, 1]) { cord(R_.trim(e, 0), rad(.0215, 40), 20, 7, { ...o, bone: body }, [1, 0, 0]); cord(R_.trim(e, 1), rad(.0225, 30), 12, 6, { ...o, bone: body, gone: 1 }, [1, 0, 0]); }
    cord(R_.neck, rad(.034, 44), 36, 8, { ...o, bone: 0 }, [0, 1, 0]);
    for (const [i, e] of [[0, 1], [1, -1]]) { const J = Y.J.arm[i]; cord(R_.cuff(e, i), rad(CUFF.h, 24), 34, 9, { ...o, bone: (u, v, p) => [J, J + 1, clamp(p[1] / Y.AY[1])] }, [0, 1, 0]); }
  }
  /* on the bench: a plaid over his knees. In the sleigh's own measures */
  Y.plaidAt = (u, v) => { const x = (u - .5) * .92, ax = Math.abs(x), l = v * 1.02, over = l < .50 ? 0 : l - .50, z = l < .50 ? -.24 + l : .26 + .085 * Math.min(1, over / .10) + .02 * Math.sin(over * 9), leg = .072 * bell(ax - mix(.125, .172, clamp(l * 2)), .098), side = sstep(.255, .46, ax), top = 1.255 + leg - .060 * sstep(.12, .50, l) + .012 * Math.sin(x * 21 + l * 8) * sstep(0, .25, l) + .006 * Math.sin(x * 47 - l * 13), y = mix(top - over * 1.0 - .02 * sstep(0, .06, over), mix(1.02, top - over - .16, sstep(.42, .6, l)), side); return [x * (1 - .10 * side), y, z + .018 * Math.sin(x * 26 + over * 5) * sstep(.52, .8, l) + .030 * leg * 10 * sstep(.44, .6, l)]; };
  function plaid() { Q.tail = Q.ix.length; grid(38, 40, (u, v) => Y.plaidAt(u, v), { kind: KIND.plaid, bone: Y.J.sleigh, gone: 2, flip: 1, su: .92, sv: 1.02, tint: (u, v) => mix(.55, 1, sstep(0, .14, v)) }); }

  Y.shape = () => {
    sd = 77; coat(); shirt(); legs(); belt(); sleeves(); furBase(); plaid();
    const g = new T.BufferGeometry(), F = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)); F('position', Q.A, 3); F('aPb', Q.B, 3); F('normal', Q.NA, 3); F('aNb', Q.NB, 3); F('uv', Q.uv, 2); F('color', Q.c, 3); F('aK', Q.k, 2); g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(Q.si), 4)); F('skinWeight', Q.sw, 4); g.setIndex(Q.ix); Y.tris = Q.ix.length / 3; Y.tail = Q.tail; for (const k in Q) Q[k] = 0; return g;
  };

  /* the plaid's loose edges in the wind of the flight; its fringe follows by the same rule */
  Y.flap = 'vec3 yFlap(vec3 p){ float h = smoothstep(1.20, .88, p.y); return (vec3(.2, .2, 1.) * sin(uTime * 8.3 + p.x * 11. + p.y * 9.) * .012 + vec3(sign(p.x), 0., 0.) * sin(uTime * 6.1 + p.z * 13. + p.y * 7.) * .009) * h; }';

  /* --- the stuff it is made of: one shader, which asks each corner what it is --- */
  Y.shadowless = s => { /* the sun is stopped by trees and houses, not by the plain figure that throws his shadow and stands where he stands */ s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\n worldPosition.xyz += uS2M * 2.4;\n#endif\n#include <shadowmap_vertex>'); };
  Y.cloth = () => {
    const linen = new T.Color(0xc9b98f), brass = new T.Color(0xe0a440), white = new T.Color(0xf2efe8), horn = new T.Color(0xb89a6a), plaid = new T.Color(1, 1, 1);
    Y.fleeceC = new T.Color(0x77756f); Y.white = white; Y.u.uSC.value = [M.coat.color, linen, M.trouser.color, M.leather.color, M.boot.color, brass, Y.fleeceC, M.scarf.color, horn, plaid];
    const m = painted(new T.MeshLambertMaterial({ vertexColors: true, normalMap: TX.cloth_n }), { rim: .10, hue: .05, tint: .01, wave: .08, sat: .12, uniforms: { ...vkS2.u, ...Y.u },
      vHead: 'attribute vec3 aPb, aNb; attribute vec2 aK; uniform float uBd, uSit; uniform vec3 uS2M; varying float vKd; varying vec3 vLP; varying vec2 vLU; ' + Y.flap,
      vBody: 'transformed = mix(position, aPb, uBd); if (aK.x > 8.5) transformed += yFlap(position); vKd = aK.x; vLP = transformed; vLU = uv; { float go_ = aK.y > 1.5 ? 1. - uSit : aK.y > .5 ? uSit : 0.; transformed *= 1. - go_; }',
      fHead: S2.gl + `uniform vec3 uSC[10]; uniform float uSit; varying float vKd; varying vec3 vLP; varying vec2 vLU; float kd_ = 0., hg_ = 0.;
float yKnit(vec2 p){ float a = abs(fract(p.x) - .5), v = fract(p.y - a * 1.7), h = (1. - (2. * v - 1.) * (2. * v - 1.)) * smoothstep(0., .13, a) * smoothstep(.5, .40, a); return mix(h, .42, smoothstep(.30, .80, fwidth(p.y))); }
vec3 yPlaid(vec2 p){ vec3 g = vec3(.020, .085, .045), r = vec3(.33, .018, .022), n = vec3(.012, .022, .055), w = vec3(.62, .55, .40), y = vec3(.60, .33, .05); vec2 q = fract(p); vec3 a = q.x < .36 ? g : q.x < .44 ? n : q.x < .80 ? r : q.x < .88 ? n : g, b = q.y < .36 ? g : q.y < .44 ? n : q.y < .80 ? r : q.y < .88 ? n : g; vec2 l = abs(q - .62), k = abs(q - .18); if (l.x < .012 || k.x < .010) a = l.x < .012 ? y : w; if (l.y < .012 || k.y < .010) b = l.y < .012 ? y : w; float s_ = (p.x + p.y) * 46., t = step(.5, fract(s_)); return mix(a, b, mix(.5, t, smoothstep(.45, .20, fwidth(s_)))); }`,
      fColor: `{ kd_ = floor(vKd + .5); float nr_ = distance(vWP, cameraPosition); cov_ *= smoothstep(.085, .175, nr_); if (cov_ < .02) discard; diffuseColor.rgb *= uSC[int(kd_)]; vec2 q_ = vNormalMapUv; vec4 n4_ = texture2D(uNoise, vLU * .31 + vLP.xz * .4);
  if (kd_ < .5 || kd_ == 2.) { float w_ = texture2D(normalMap, q_).b, f_ = texture2D(uNoise, vLU * 5.3).r; diffuseColor.rgb *= mix(.22, .92, w_) * (.72 + .56 * n4_.g) * (.90 + .20 * f_); hg_ = f_ * .5; }
  else if (kd_ == 1.) { float w_ = texture2D(normalMap, q_ * 1.9).b; diffuseColor.rgb *= mix(.45, 1.02, w_) * (.80 + .36 * n4_.g); }
  else if (kd_ == 3. || kd_ == 4.) { float a_ = texture2D(uNoise, vLP.xz * 3.1 + vLP.y * 2.3).g, b_ = texture2D(uNoise, vLP.zy * 11. + vLP.x * 7.).b; diffuseColor.rgb *= (.55 + .75 * a_) * (.75 + .5 * b_); hg_ = a_ * .6 + b_ * .5; }
  else if (kd_ == 5.) { diffuseColor.rgb *= .70 + .45 * texture2D(uNoise, vLP.xy * 6. + vLP.z * 3.).g; }
  else if (kd_ == 6.) { float a_ = texture2D(uNoise, vLU * vec2(1.7, 1.1)).b * .6 + texture2D(uNoise, vLU * vec2(3.9, 2.7)).g * .4; diffuseColor.rgb *= .34 + .70 * smoothstep(.28, .72, a_); hg_ = a_ * 1.6; }
  else if (kd_ == 7.) { float k_ = yKnit(vLU * vec2(52., 33.)); diffuseColor.rgb *= (.26 + 1.0 * k_) * (.75 + .5 * n4_.g) * mix(vec3(1.), vec3(1.7, 1.35, .85), step(.5, fract(vLU.y * 1.9)) * step(fract(vLU.y * 1.9), .62)); hg_ = k_; }
  else if (kd_ == 8.) { diffuseColor.rgb *= .5 + .8 * texture2D(uNoise, vLP.xy * 21. + vLP.z * 13.).g; }
  else { float w_ = texture2D(normalMap, q_ * 1.3).b, sn_ = smoothstep(.80, .92, texture2D(uNoise, vLU * .9).r * .55 + n4_.b * .55) * uSnow; diffuseColor.rgb = yPlaid(vLU * vec2(2.2, 1.5)) * mix(.45, 1.35, w_) * (.72 + .5 * n4_.g) * vColor * 1.25; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .87, .97), sn_ * .8); }
  /* snow he has walked through clings to his boots */ if (kd_ == 4. && uSnow > .02) { float sn_ = smoothstep(.50, .74, n4_.g * .55 + texture2D(uNoise, vLP.xz * 4.3 + vLP.y * 2.).b * .35 + .26 * normalize(vWN).y + .16 * smoothstep(.22, .0, vLP.y)) * uSnow * (1. - .7 * uSit); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.74, .82, .95), sn_ * .92); hg_ += sn_ * .5; }
  diffuseColor.rgb *= mix(.62, 1., smoothstep(.10, .36, nr_)); }`,
      fNormal: `{ if (kd_ < 2.5 || kd_ == 9.) { vec3 q_ = texture2D(normalMap, vNormalMapUv * (kd_ == 1. ? 1.9 : 1.)).xyz; normal = normalize(normalize(vNormal) + (tbn[0] * (q_.x * 2. - 1.) + tbn[1] * (q_.y * 2. - 1.)) * (kd_ == 1. ? .7 : kd_ == 2. ? .65 : 1.05)); } else normal = normalize(vNormal); if (hg_ > 0. && kd_ > .5) normal = normalize(mat3(viewMatrix) * s2Bump(s2N(normal), hg_, kd_ == 7. ? .0024 : kd_ == 6. ? .010 : .0016)); }`,
      fGlow: `{ vec3 N_ = s2N(normal), R_ = reflect(-vd_, N_); float e_ = 1. - max(dot(N_, vd_), 0.); if (kd_ == 5.) outgoingLight = outgoingLight * .30 + (s2Env(R_, .22) * 1.3 + s2Glint(vWP, R_, 40.) + s2Lamp(vWP, N_) * .35 + uSunC * pow(max(dot(R_, uS2M), 0.), 24.) * .8) * diffuseColor.rgb;
  else if (kd_ == 3. || kd_ == 4. || kd_ == 8.) outgoingLight += diffuseColor.rgb * (s2Lamp(vWP, N_) * 1.1 + .05 * uFly) + (s2Env(R_, .40) * (.035 + .5 * pow(e_, 5.)) + s2Glint(vWP, R_, 22.) * .12 + uSunC * pow(max(dot(R_, uS2M), 0.), 14.) * .05) * (kd_ == 4. ? 1.25 : .8);
  else outgoingLight += diffuseColor.rgb * (s2Lamp(vWP, N_) * 1.1 + .05 + .07 * uFly + e_ * e_ * e_ * (kd_ == 1. ? .25 : .75) * (.35 + dot(outgoingLight, vec3(.5)))); }` });
    const f0 = m.onBeforeCompile; m.onBeforeCompile = s => { f0(s); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(mix(normal, aNb, uBd) + vec3(0., 1e-6, 0.));'); Y.shadowless(s); }; m.alphaToCoverage = true; m.userData.vr = { cut: false, grow: false }; m.name = 'his clothes'; return m;
  };
}
