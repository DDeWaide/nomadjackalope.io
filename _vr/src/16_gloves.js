/* ---------- The showman's hands: their shape ----------
   In god mode, at the chest and in the parlour the player is the travelling showman, and these are his hands: worn leather gloves, a brass
   button at the wrist, a white cuff, the end of a dark sleeve with gold braid. This file makes the shape, 16_gloves_on.js moves and paints it.
   Everything here is in the hand's own space, in millimetres: x across (thumb at -x, little finger at +x), y from the wrist to the
   fingertips, z out of the back of the hand. It is a right hand, flat and open; the left one is its mirror image.
   The glove is one skin: a field of distances to the bones and pads of a hand, blended softly, and the net where that distance is nothing.
   Each point of the net knows its finger and how much of each joint's bend it takes, so a bent finger keeps its thickness. */
VR.gloveShape = () => {
  const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, st = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, soft = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * .5 + t * t * (3 - 2 * t) * .5; };
  const len = v => Math.hypot(v[0], v[1], v[2]), nor = v => { const l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mad = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mid = (a, b, t = .5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  /* the bones. p: the three joints of a finger and the middle of its tip. r: how thick it is at the joints and between them */
  const chain = (p, deg, L) => { const a = deg * Math.PI / 180, e = [Math.sin(a), Math.cos(a), 0], o = [p]; for (const l of L) o.push(mad(o[o.length - 1], e, l)); return o; };
  const F = [
    { p: [[-19, 19, -10], [-46.5, 50.5, -21.5], [-62.5, 78, -27], [-70.5, 97.5, -29.5]], r: [14.5, 13.2, 12.2, 11.0, 10.9, 9.0], n: [-.66, -.10, .74] },
    { p: chain([-25.5, 90, 2.5], -6.5, [44, 26, 18.5]), r: [11.0, 10.2, 10.0, 9.2, 8.8, 7.5], n: [0, 0, 1] },
    { p: chain([-4, 94.5, 5.5], -1, [48.5, 30, 19]), r: [11.2, 10.4, 10.2, 9.4, 8.9, 7.6], n: [0, 0, 1] },
    { p: chain([16.5, 89, 3.5], 5.5, [45, 28, 19]), r: [10.9, 9.9, 9.7, 8.9, 8.5, 7.3], n: [0, 0, 1] },
    { p: chain([34.5, 79.5, -1.5], 13, [35.5, 21, 17]), r: [9.8, 8.7, 8.5, 7.8, 7.5, 6.5], n: [0, 0, 1] }];
  for (const f of F) { f.e = []; f.nn = []; f.l = []; f.ax = []; f.at = [0]; for (let k = 0; k < 3; k++) { const d = sub(f.p[k + 1], f.p[k]), e = nor(d), n = nor(mad(f.n, e, -dt(f.n, e))); f.e.push(e); f.nn.push(n); f.l.push(crs(e, n)); f.ax.push(crs(n, e)); f.at.push(f.at[k] + len(d)); } }

  /* ---------- the field ---------- */
  const cone = (a, ra, b, rb) => { const d = sub(b, a); return [a[0], a[1], a[2], d[0], d[1], d[2], 1 / Math.max(dt(d, d), 1e-6), ra, rb - ra]; };
  const dc = (c, x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; let t = (x * c[3] + y * c[4] + z * c[5]) * c[6]; t = t < 0 ? 0 : t > 1 ? 1 : t; x -= c[3] * t; y -= c[4] * t; z -= c[5] * t; return Math.sqrt(x * x + y * y + z * z) - c[7] - c[8] * t; };
  const sm = (a, b, k) => { const h = k - Math.abs(a - b); return h > 0 ? Math.min(a, b) - h * h / (4 * k) : a < b ? a : b; };
  F.forEach((f, i) => {
    const p = f.p, r = f.r, n = f.nn, c = f.c = []; c.push(cone(p[0], r[0], mid(p[0], p[1]), r[1]), cone(mid(p[0], p[1]), r[1], p[1], r[2]), cone(p[1], r[2], mid(p[1], p[2]), r[3]), cone(mid(p[1], p[2]), r[3], p[2], r[4]), cone(p[2], r[4], p[3], r[5]));
    /* the soft pads on the inner side, the bones' heads on the outer one */
    const pad = (k, a, b, off, q) => c.push(cone(mad(mid(p[k], p[k + 1], a), n[k], -off), q, mad(mid(p[k], p[k + 1], b), n[k], -off), q)); if (i) { pad(0, .46, .72, 2.9, r[1] - 1.9); pad(1, .34, .62, 2.5, r[3] - 1.7); pad(2, .30, .74, 1.6, r[5] - .1); } else { pad(1, .34, .66, 2.4, r[3] - 1.4); pad(2, .20, .74, 2.0, r[5] + .4); }
    c.push(cone(mad(p[1], n[0], 1.7), r[2] - 1.2, mad(p[1], n[0], 1.7), r[2] - 1.2), cone(mad(p[2], n[1], 1.2), r[4] - .9, mad(p[2], n[1], 1.2), r[4] - .9)); f.big = cone(p[0], r[0] + 3, p[3], r[5] + (i ? 4 : 9));
  });
  /* the bones' own cones meet without a seam; what lies on them is blended */
  const fd = (i, x, y, z) => { const c = F[i].c; let d = dc(c[0], x, y, z); for (let k = 1; k < 5; k++) d = Math.min(d, dc(c[k], x, y, z)); for (let k = 5; k < c.length; k++) d = sm(d, dc(c[k], x, y, z), 3); return d; }, near = (i, x, y, z, lim) => { const b = dc(F[i].big, x, y, z); return b > lim ? b : fd(i, x, y, z); };
  const M = F.map(f => f.p[0]), pal = [
    cone([-13, 17, 1], 14, M[1], 10.8), cone([-4, 15, 3.5], 14, M[2], 11), cone([6, 15, 2.5], 14, M[3], 10.6), cone([15, 17, -1.5], 13, M[4], 9.8),
    cone([1, 42, -2.5], 12, [0, 72, -3], 10.6),                                        /* the middle of the palm */
    cone([-12, 14, -11.5], 14, [-37, 45, -20.5], 12.2),                                /* the ball of the thumb */
    cone([21.5, 14, -9], 13, [31, 60, -7.5], 10.8),                                    /* the edge of the hand */
    cone([-20, 90, -5], 9, [30, 80, -6.5], 8.2),                                       /* the row of pads under the fingers */
    cone([-31, 42, -8], 10, [-27.5, 72, -3], 8.8),                                     /* the muscle between thumb and forefinger */
    cone([-10, 26, -1], 13.5, [-11.8, -8, -1.5], 17.9), cone([10, 26, -1], 13.5, [11.8, -8, -1.5], 17.7), cone([-11.8, -8, -1.5], 17.9, [-10, -52, -1], 19.6), cone([11.8, -8, -1.5], 17.7, [10, -52, -1], 19.6)];   /* the wrist */
  const pd = (x, y, z) => { let d = dc(pal[0], x, y, z); for (let k = 1; k < pal.length; k++) d = sm(d, dc(pal[k], x, y, z), k > 10 ? 3 : k > 3 ? 14 : 9); return d; };
  const knob = M.slice(1).map((m, i) => cone([m[0], m[1] - 3, m[2] + 3], F[i + 1].r[0] - 2.8, [m[0], m[1] + 2, m[2] + 2.6], F[i + 1].r[0] - 3));
  const D = (x, y, z) => { let p = pd(x, y, z); if (p < 16) for (const k of knob) p = sm(p, dc(k, x, y, z), 7); let f = near(1, x, y, z, p + 8); for (let i = 2; i < 5; i++) f = sm(f, near(i, x, y, z, Math.min(p + 8, f + 3)), 2.2); return Math.min(sm(p, near(0, x, y, z, p + 12), 11), sm(p, f, 7)); };
  const grad = (x, y, z, e = .45) => { const a = D(x + e, y - e, z - e), b = D(x - e, y - e, z + e), c = D(x - e, y + e, z - e), d = D(x + e, y + e, z + e); return nor([a - b - c + d, c - a - b + d, b - a - c + d]); };

  /* ---------- who moves a point ---------- */
  const place = (i, x, y, z) => { const f = F[i]; let k = 0; if (!i) { let b = 1e9; for (let j = 0; j < 3; j++) { const a = f.p[j], e = f.e[j], t = cl((x - a[0]) * e[0] + (y - a[1]) * e[1] + (z - a[2]) * e[2], 0, f.at[j + 1] - f.at[j]), d = Math.hypot(x - a[0] - e[0] * t, y - a[1] - e[1] * t, z - a[2] - e[2] * t); if (d < b - .01) { b = d; k = j; } } } const a = f.p[k], v = [x - a[0], y - a[1], z - a[2]]; return [f.at[k] + dt(v, f.e[k]), dt(v, f.l[k]), dt(v, f.nn[k])]; };
  const share = (i, s) => { const a = F[i].at, r = F[i].r, j = i ? 1 : 1; return [i ? soft(-8.5, 11.5, s) : 0, soft(a[1] - r[2] * .82, a[1] + r[2] * .82, s), soft(a[2] - r[4] * .78, a[2] + r[4] * .78, s)]; };
  const skin = (x, y, z) => {
    const o = { a: 0, b: 0, k: 0, w0: 1 - soft(-19, 15, y), w: [0, 0, 0], x: [0, 0, 0], s: [0, 0, 0] }, d = [0, 1, 2, 3, 4].map(i => near(i, x, y, z, 26));
    let a = 1; for (let i = 2; i < 5; i++) if (d[i] < d[a]) a = i; let b = a === 1 ? 2 : a === 4 ? 3 : d[a - 1] < d[a + 1] ? a - 1 : a + 1;
    /* the thumb: all of it beyond its ball, less and less toward the palm and the forefinger */
    const dT = Math.min(d[0], dc(pal[5], x, y, z) + 1.5), dI = Math.max(.01, Math.min(d[1], dc(pal[0], x, y, z), dc(pal[4], x, y, z) + 2)), pt = place(0, x, y, z), g = Math.max(st(.18, .80, dI / (dI + Math.max(dT, 0) + .01)) * (1 - st(4, 21, dT)), 1 - st(0, 5, d[0] + Math.max(0, 24 - pt[0]) * .8)) * st(-8, 20, pt[0]);
    const pa = place(a, x, y, z), wa = share(a, pa[0]), by = 1 - st(4, 13, d[a]); wa[0] *= by; wa[1] *= by; wa[2] *= by;
    if (g > .004 && wa[0] < .004) { o.a = 0; o.b = 0; o.w = share(0, pt[0]); o.w[0] = g; o.s = pt; if (g < .9) { o.w[1] *= g; o.w[2] *= g; } return o; }
    o.a = a; o.w = wa; o.s = pa; o.b = b;
    if (g > .004) { o.b = 0; o.k = -1; o.x = share(0, pt[0]); o.x[0] = g; o.x[1] *= g; o.x[2] *= g; return o; }
    o.x = share(b, place(b, x, y, z)[0]); o.k = .5 * (1 - cl((d[b] - d[a]) / 7)) * (1 - st(13, 25, pa[0])); return o;
  };

  /* ---------- the net ---------- */
  const P = [], N = [], AF = [], AW = [], AX = [], AS = [], I = [];
  /* kinds: 0 leather, 1 linen, 2 coat, 3 braid, 4 brass, 5 a seam that stands out, 6 the strap */
  const put = (p, n, kind, s, w) => { const k = w || skin(p[0], p[1], p[2]); P.push(...p); N.push(...n); AF.push(k.a, k.b, k.k, k.w0); AW.push(...k.w); AX.push(...k.x); const q = s || k.s; AS.push(q[0], q[1], q[2], kind); return P.length / 3 - 1; };
  const h = 3, lo = [-90, -34, -48], nx = 53, ny = 86, nz = 26, val = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), at = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz; k += 4) for (let j = 0; j < ny; j += 4) for (let i = 0; i < nx; i += 4) { /* far from the skin one look is enough for a whole block */
    const m = D(lo[0] + (i + 1.5) * h, lo[1] + (j + 1.5) * h, lo[2] + (k + 1.5) * h), far = Math.abs(m) > 13; for (let c = k; c < Math.min(nz, k + 4); c++) for (let b = j; b < Math.min(ny, j + 4); b++) for (let a = i; a < Math.min(nx, i + 4); a++) val[id(a, b, c)] = far ? m : D(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h); }
  const ED = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) ED.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of ED) { const va = val[id(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))], vb = val[id(i + (b & 1), j + (b >> 1 & 1), k + (b >> 2))]; if (va < 0 === vb < 0) continue; const t = va / (va - vb); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    if (!n) continue; let p = [lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h]; const g = grad(...p); p = mad(p, g, -D(...p)); p = mad(p, g, -D(...p) * .9); at[id(i, j, k)] = put(p, grad(...p, .8), 0);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; const v = q => [P[q * 3], P[q * 3 + 1], P[q * 3 + 2]], e = (m, n) => { const q = sub(v(m), v(n)); return dt(q, q); }; const T = e(a, c) < e(b, d) ? [a, b, c, a, c, d] : [b, c, d, b, d, a]; for (let i = 0; i < 6; i += 3) f ? I.push(T[i], T[i + 1], T[i + 2]) : I.push(T[i], T[i + 2], T[i + 1]); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const v = val[id(i, j, k)] < 0, X = val[id(i + 1, j, k)] < 0, Y = val[id(i, j + 1, k)] < 0, Z = val[id(i, j, k + 1)] < 0, A = (a, b, c) => at[id(i + a, j + b, k + c)]; if (v !== X) quad(A(0, -1, -1), A(0, 0, -1), A(0, 0, 0), A(0, -1, 0), v); if (v !== Y) quad(A(-1, 0, -1), A(-1, 0, 0), A(0, 0, 0), A(0, 0, -1), v); if (v !== Z) quad(A(-1, -1, 0), A(0, -1, 0), A(0, 0, 0), A(-1, 0, 0), v); }
  const own = I.length / 3;

  /* where a line from outside meets the glove */
  const meet = (p, d, L = 60) => { let a = 0, b = L; for (let t = 0; t < L; t += 1.5) { const q = mad(p, d, t); if (D(...q) < 0) { b = t; a = Math.max(0, t - 1.5); break; } } for (let i = 0; i < 12; i++) { const m = (a + b) / 2; D(...mad(p, d, m)) < 0 ? b = m : a = m; } return mad(p, d, b); };
  /* a net of rows. f(i, j) gives [place, kind, s]; its normals come from its neighbours */
  const sheet = (n, m, f, wrap, flip, weigh) => {
    const g = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) g.push(f(i / n, j / m)); const w = m + 1, b = P.length / 3;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const q = (a, c) => g[cl(a, 0, n) * w + (wrap ? (c + m) % m : cl(c, 0, m))][0], u = sub(q(i + 1, j), q(i - 1, j)), v = sub(q(i, j + 1), q(i, j - 1)), k = g[i * w + (wrap ? j % m : j)], nn = nor(crs(u, v)); put(k[0], flip ? nn.map(x => -x) : nn, k[1], k[2], weigh && weigh(k[0])); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = b + i * w + j, c = a + w; flip ? I.push(a, a + 1, c, a + 1, c + 1, c) : I.push(a, c, a + 1, a + 1, c, c + 1); }
  };
  /* the three points on the back of the hand: raised seams that run from between the knuckles toward the wrist */
  for (const L of [[[-15.5, 88], [-13, 66], [-9.5, 46]], [[6, 90], [4, 66], [2, 44]], [[25.5, 82], [19, 62], [13, 45]]]) {
    const n = 18, c = []; for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), e = t * t, x = L[0][0] * a + L[1][0] * b + L[2][0] * e, y = L[0][1] * a + L[1][1] * b + L[2][1] * e, q = meet([x, y, 34], [0, 0, -1]); c.push([q, grad(...q)]); }
    sheet(n, 6, (i, j) => { const k = Math.round(i * n), [q, g] = c[k], d = nor(sub(c[Math.min(n, k + 1)][0], c[Math.max(0, k - 1)][0])), l = crs(d, g), a = (j - .5) * Math.PI * 1.12, r = 1.05 * Math.min(1, .25 + 5 * Math.min(i, 1 - i)); return [mad(mad(q, l, Math.sin(a) * r * 1.25), g, Math.cos(a) * r - .25), 5, [i * 46, Math.sin(a), 0]]; }, false, true);
  }
  /* the strap over the back of the wrist, and its button. a goes round the wrist, 0 on top */
  const round = (a, y) => meet([Math.sin(a) * 62, y, Math.cos(a) * 62 - 1], [-Math.sin(a), 0, -Math.cos(a)]), yS = -7;
  sheet(26, 8, (i, j) => { const e = .5 - Math.abs(j - .5), t = i, tip = Math.sqrt(Math.max(0, 1 - Math.pow(cl((t - .87) / .13), 2))), wd = 5.4 * (t > .87 ? Math.max(.04, tip) : 1), a = -1.32 + 1.66 * t, y = yS + (j - .5) * 2 * wd, q = round(a, y), g = grad(...q), up = e < .01 || i > .999 ? -.6 : e < .13 ? .95 : 1.35; return [mad(q, g, up), 6, [t * 52, (j - .5) * 2 * wd, wd]]; }, false, false);
  { const a = -1.32 + 1.66 * .885, q = round(a, yS), g = grad(...q), u = nor(crs(g, [0, 1, 0])), v = crs(g, u), c = mad(q, g, 1.1), R = [[4.5, -.3], [4.75, .5], [4.6, 1.25], [4.1, 1.7], [3.55, 1.75], [3.2, 1.45], [2.2, 1.75], [1.1, 1.95], [.02, 2.0]]; sheet(R.length - 1, 18, (i, j) => { const k = R[Math.round(i * (R.length - 1))], t = j * Math.PI * 2; return [mad(mad(mad(c, u, Math.cos(t) * k[0]), v, Math.sin(t) * k[0]), g, k[1]), 4, [k[0], Math.cos(t), Math.sin(t)]]; }, true, true); }

  /* ---------- cuff and sleeve: rings round the arm, which goes on along -y ---------- */
  const arm = { a: 0, b: 0, k: 0, w0: 1, w: [0, 0, 0], x: [0, 0, 0], s: [0, 0, 0] }, ring = (rows, m, f, kind) => sheet(rows.length - 1, m, (i, j) => { const k = rows[Math.round(i * (rows.length - 1))], t = j * Math.PI * 2, q = f(k, t); return [q, kind, [k[1], t, k[2] || 0]]; }, true, false, () => arm);
  const oval = (t, a, b) => [Math.sin(t) * a, Math.cos(t) * b - 1.5], sn = Math.sin;
  /* the cuff: linen, folded over at its edge. Its ends lie over each other on the little finger's side */
  ring([[-2.6, -34], [-2.4, -23.5], [-1.9, -21.4], [-.9, -20.3], [.2, -20.2], [1.0, -21.2], [1.25, -23], [1.3, -27], [1.5, -33], [1.7, -40], [1.6, -52]], 44, (k, t) => { const o = oval(t, 33.4 + k[0], 23.6 + k[0]), w = 1 + .010 * sn(t * 3 + 1) + .006 * sn(t * 7 + k[1] * .1); return [o[0] * w, k[1] + .8 * sn(t * 2 + .6), o[1] * w]; }, 1);
  /* the sleeve: heavy wool, wider toward the elbow, with folds that run round it */
  const wool = (k, t) => { const y = k[1], b = -y - 30, a = 38.6 + k[0] + b * .100, c = 29.4 + k[0] + b * .125, f = st(8, 45, b), w = 1 + f * (.030 * sn(y * .16 + 2.2 * sn(t + .7) + .4) + .020 * sn(y * .27 - 1.6 * sn(t * 2 + 2)) + .014 * sn(t * 5 + y * .05)), o = oval(t, a, c); return [o[0] * w, y + .7 * sn(t + 2) , o[1] * w - b * .02]; };
  const first = I.length; { const R = [[-3.6, -48], [-3.4, -34.5], [-2.8, -32.0], [-1.6, -30.6], [-.2, -30.4], [.9, -31.2], [1.3, -33]]; for (let y = -37; y > -190; y -= y > -60 ? 4.5 : 7) R.push([1.4, y]); ring(R, 48, wool, 2); }
  /* the sleeve is painted first: where it has faded nothing inside it shows. Who looks in at its end sees the dark */
  I.unshift(...I.splice(first)); sheet(3, 24, (i, j) => { const t = j * Math.PI * 2, r = (1 - i) * 1.02, q = wool([-1.5, -66], t); return [[q[0] * r, -66 + 4 * i, q[2] * r], 7, [0, 0, 0]]; }, true, false, () => arm);
  /* the braid: a flat woven band and a thin cord behind it */
  ring([[1.1, -36.0], [2.3, -36.3], [2.6, -37.4], [2.65, -39.2], [2.6, -41.0], [2.3, -42.1], [1.1, -42.4]], 48, wool, 3); ring([[1.0, -45.1], [2.1, -45.4], [2.35, -46.2], [2.1, -47.0], [1.0, -47.3]], 48, wool, 3);
  return { F, P, N, AF, AW, AX, AS, I, own, D, palm: pd };
};
