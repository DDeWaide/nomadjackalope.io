/* ---------- The Christmas trimmings of the forest, close up: their shapes ----------
   The flat game hangs cards, plain balls and flat flames in its forest. Close by, in god mode and first person on a PC, these stand in
   their places: swags of fir sprigs wound round a rope, with a red ribbon, cones, berries and a little snow; candles of wax on tin
   clips; caps, loops and threads for the glass balls; slices of dried orange; gilded stars. All that is solid is ONE still heap of
   corners. What of it is drawn, and how finely, is decided by a list of its triangles that is written anew when the eyes have moved
   (zz_trim3_hang.js). Every corner knows where it grows from, so the game's own numbers let it swell out of the forest as before.
   Corners: position, normal, aD (dye: the square root of half the colour; last: how near a candle is, 0..1),
     aK (the Christmas it needs, its kind + 16 * how it takes part, how far down a swag it hangs + the number of the swag, a number of its own),
     aA (the point it grows from and hangs on, and how freely it hangs), aJ (the tree it sits on, x z, and how high up in the tree's own size), uv */
const vkTrim = { made: false, ropes: [], dressed: [], tops: [], old: [], rich() { return !!(VR.tier && VR.tier.id === 'high'); } };
{
  const FIR = VR.firs, mx = FIR.mix, cl = FIR.cl, st = FIR.ss, vn = FIR.vn, S = Math.sin, C = Math.cos;
  /* kinds of stuff, for the shader. PART: 0 swag close by, 1 swag from afar, 2 a small thing close by, 3 a small thing from afar, 4 always */
  const NEEDLE = 0, SNOW = 1, CLOTH = 2, WAX = 3, METAL = 4, SLICE = 5, WOOD = 6, GLOSS = 7, THREAD = 8, RIND = 9;
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross_ = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, sum = (...L) => { const o = [0, 0, 0]; for (let i = 0; i < L.length; i += 2) for (let c = 0; c < 3; c++) o[c] += L[i][c] * L[i + 1]; return o; };

  class Heap {
    constructor() { this.L = { P: [3, Float32Array, 'position'], N: [4, Int8Array, 'normal'], D: [4, Uint8Array, 'aD'], K: [4, Float32Array, 'aK'], A: [4, Float32Array, 'aA'], J: [3, Float32Array, 'aJ'], U: [2, Float32Array, 'uv'] }; this.cap = 65536; for (const k in this.L) this[k] = new this.L[k][1](this.cap * this.L[k][0]); this.I = new Uint32Array(this.cap * 3); this.n = this.m = 0; this.parts = []; this.berries = []; this.lights = null; this.q = { t: 0, kind: 0, part: 4, m: 0, s: 0, a: [0, 0, 0], h: 0, j: [0, 0, 0] }; }
    more() { this.cap *= 2; for (const k in this.L) { const o = this[k]; this[k] = new o.constructor(o.length * 2); this[k].set(o); } }
    /* p place, n which way it faces, c colour, u w: where on its picture */
    v(p, n, c, u = 0, w = 0) {
      if (this.n === this.cap) this.more(); const q = this.q, i = this.n++, a = i * 3, b = i * 4, x = p[0], y = p[1], z = p[2], l = 127 / (Math.hypot(n[0], n[1], n[2]) || 1); let g = 0; if (this.lights) { for (const e of this.lights) { const X = x - e[0], Z = z - e[2]; let d = X * X + Z * Z; if (d < .3) { const Y = y - e[1]; g += Math.exp(-(d + Y * Y) * 16); } } if (g > 1) g = 1; }
      this.P[a] = x; this.P[a + 1] = y; this.P[a + 2] = z; this.N[b] = n[0] * l; this.N[b + 1] = n[1] * l; this.N[b + 2] = n[2] * l; this.D[b] = cl(Math.sqrt(Math.max(c[0], 0) / 2)) * 255; this.D[b + 1] = cl(Math.sqrt(Math.max(c[1], 0) / 2)) * 255; this.D[b + 2] = cl(Math.sqrt(Math.max(c[2], 0) / 2)) * 255; this.D[b + 3] = g * 255;
      this.K[b] = q.t; this.K[b + 1] = q.kind + q.part * 16; this.K[b + 2] = q.m; this.K[b + 3] = q.s; this.A[b] = q.a[0]; this.A[b + 1] = q.a[1]; this.A[b + 2] = q.a[2]; this.A[b + 3] = q.h; this.J[a] = q.j[0]; this.J[a + 1] = q.j[1]; this.J[a + 2] = q.j[2]; this.U[i * 2] = u; this.U[i * 2 + 1] = w; return i;
    }
    t(a, b, c) { if (this.m + 3 > this.I.length) { const o = this.I; this.I = new Uint32Array(o.length * 2); this.I.set(o); } this.I[this.m++] = a; this.I[this.m++] = b; this.I[this.m++] = c; }
    f(a, b, c, d) { this.t(a, b, c); this.t(a, c, d); }
    set(o) { Object.assign(this.q, o); return this; }
    /* round: every corner since v0 faces the way its triangles do (from i0 on), outward from c */
    smooth(v0, i0, c) { const P = this.P, A = new Float32Array((this.n - v0) * 3); for (let i = i0; i < this.m; i += 3) { const a = this.I[i] * 3, b = this.I[i + 1] * 3, d = this.I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (x * (P[a] - c[0]) + y * (P[a + 1] - c[1]) + z * (P[a + 2] - c[2]) < 0) { x = -x; y = -y; z = -z; } for (const e of [a, b, d]) { const k = e - v0 * 3; A[k] += x; A[k + 1] += y; A[k + 2] += z; } } for (let i = v0; i < this.n; i++) { const k = (i - v0) * 3, l = 127 / (Math.hypot(A[k], A[k + 1], A[k + 2]) || 1); for (let e = 0; e < 3; e++) this.N[i * 4 + e] = A[k + e] * l; } }
    /* one thing: its middle, the Christmas it needs, what it is close by and from afar. small: it changes over sooner than a swag. far may say with cut(): what comes now is left out beyond 17 metres */
    cut() { this.end = this.m; }
    part(c, t, near, far, small) { const a = this.m; this.q.part = small ? 2 : 0; if (near) near(); const b = this.m; this.q.part = small ? 3 : 1; this.end = -1; if (far) far(); this.parts.push([c[0], c[1], c[2], t, a, b, this.m, small ? 1 : 0, this.end < 0 ? this.m : this.end]); }
    always(c, t, f) { const a = this.m; this.q.part = 4; f(); this.parts.push([c[0], c[1], c[2], t, a, a, this.m, 2, this.m]); }
    geo() { const g = new T.BufferGeometry(); for (const k in this.L) { const [s, A, name] = this.L[k]; g.setAttribute(name, new T.BufferAttribute(this[k].slice(0, this.n * s), s, A !== Float32Array)); this[k] = null; } return g; }
  }

  /* --- plain helpers --- */
  /* something turned on a lathe round an upright line at c. prof: [radius, height, normal out, normal up, colour, v]; null starts a new skin */
  function turned(H, c, prof, n, wob) { let pv = null; for (const q of prof) { if (!q) { pv = null; continue; } const [r, y, no, nu, col, v = 0] = q, row = []; if (r < 1e-5) row.push(H.v([c[0], c[1] + y, c[2]], [0, nu, 0], col, .5, v)); else for (let i = 0; i < n; i++) { const a = i / n * TAU, k = wob ? 1 + wob(a, y) : 1; row.push(H.v([c[0] + C(a) * r * k, c[1] + y, c[2] + S(a) * r * k], [C(a) * no, nu, S(a) * no], col, i / n, v)); }
      if (pv) for (let i = 0; i < n; i++) { const e = (i + 1) % n; if (pv.length === 1) H.t(pv[0], row[i], row[e]); else if (row.length === 1) H.t(pv[i], row[0], pv[e]); else H.f(pv[i], row[i], row[e], pv[e]); } pv = row; } }
  /* a box along three directions of its own (half lengths x y z) */
  function block(H, c, x, y, z, col) { for (const [a, b, n, s] of [[x, y, z, 1], [x, y, z, -1], [y, z, x, 1], [y, z, x, -1], [z, x, y, 1], [z, x, y, -1]]) { const o = add(c, n, s), N = [n[0] * s, n[1] * s, n[2] * s]; H.f(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => H.v(add(add(o, a, i), b, j), N, col))); } }
  /* a thread: two thin strips, crossed */
  function thread(H, a, b, w, col) { H.q.kind = THREAD; const d = unit(add(b, a, -1)), s = unit(Math.abs(d[1]) > .9 ? cross_(d, [1, 0, 0]) : cross_(d, [0, 1, 0])), u = cross_(s, d); for (const e of [s, u]) H.f(H.v(add(a, e, -w), e, col), H.v(add(a, e, w), e, col), H.v(add(b, e, w), e, col), H.v(add(b, e, -w), e, col)); }
  const ICO = (() => { const g = (1 + Math.sqrt(5)) / 2, V_ = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(unit); return [V_, [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1]]; })();
  function bead(H, c, r, col) { const b = H.n; for (const n of ICO[0]) H.v(add(c, n, r), n, col); for (let i = 0; i < 60; i += 3) H.t(b + ICO[1][i], b + ICO[1][i + 1], b + ICO[1][i + 2]); }

  /* --- fir --- */
  const GREEN = [.022, .066, .042], YOUNG = [.058, .142, .072];
  /* one twig: a folded strip that carries the painted brush of needles (VR.firs.sprig), and a second one across it. o: away from the rope */
  function twig(H, p, d, o, l, w, hang, tone, young, fold, over) {
    H.q.kind = NEEDLE; const n = unit(add(o, d, -dot(o, d))), s = cross_(d, n), v0 = 1 - Math.min(1, l / .40), at = t => { const q = add(p, d, l * t); q[1] -= hang * l * t * t; return q; }, dye = (t, e) => { const y = young * t, k = tone * mx(.50, 1.18, t) * e; return [mx(GREEN[0], YOUNG[0], y) * k, mx(GREEN[1], YOUNG[1], y) * k, mx(GREEN[2], YOUNG[2], y) * k]; };
    const lay = (a, b, es, W, drop, lean) => [0, 1].map(t => { const q = at(t * 1.02); return es.map(e => H.v(add(add(q, a, W * e), b, e ? -W * drop : 0), add(n, a, e * lean), dye(t, e ? 1.12 : .82), .5 + e * .5, t ? 1 : v0)); }), join = ([a, b]) => { for (let i = 0; i + 1 < a.length; i++) { H.t(a[i + 1], a[i], b[i]); H.t(a[i + 1], b[i], b[i + 1]); } };
    join(lay(s, n, fold ? [-1, 0, 1] : [-1, 1], w, fold ? .24 : 0, .8)); if (over) join(lay(n, s, [-1, 1], w * .82, 0, .5)); return [s, at];
  }
  /* a spruce cone, hanging along d: a dark core and five rows of scales, their edges pale */
  function cone_(H, c, d, l, r, rnd, frost) {
    H.q.kind = WOOD; const x = unit(Math.abs(d[1]) > .9 ? cross_(d, [1, 0, 0]) : cross_(d, [0, 1, 0])), z = cross_(d, x), A0 = [.060, .030, .014], A1 = frost ? [.70, .68, .66] : [.36, .225, .125], at = (t, a, k) => add(add(add(c, d, l * t), x, C(a) * k), z, S(a) * k), out = a => add([x[0] * C(a), x[1] * C(a), x[2] * C(a)], z, S(a)), fat = t => r * Math.pow(Math.max(S(Math.PI * cl(t * .86 + .13)), 0), .62);
    { const a = [], b = []; const top = H.v(at(0, 0, 0), [-d[0], -d[1], -d[2]], A0), end = H.v(at(1, 0, 0), d, A0); for (let i = 0; i < 5; i++) { const e = i / 5 * TAU; a.push(H.v(at(.22, e, r * .66), out(e), A0)); b.push(H.v(at(.68, e, r * .60), out(e), A0)); } for (let i = 0; i < 5; i++) { const e = (i + 1) % 5; H.t(top, a[i], a[e]); H.f(a[i], b[i], b[e], a[e]); H.t(b[i], end, b[e]); } }
    for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { const t = .06 + j * .145, a = (i + j * .5) / 5 * TAU + rnd(-.1, .1), w = .66, t1 = t + .24, R1 = fat(t + .13) * 1.10, N = add(out(a), d, .55), p = H.v(at(t, a, fat(t) * .52), N, A0), e = H.v(at(t + .14, a - w, R1 * .93), N, [.165, .095, .048]), g = H.v(at(t + .14, a + w, R1 * .93), N, [.165, .095, .048]), f = H.v(at(t1, a, R1 * 1.06), N, A1); H.t(p, e, g); H.t(e, f, g); }
  }
  /* a small cushion of snow that lies along t: l long, w wide, h high */
  function cushion(H, c, t, l, w, h, rnd, n) {
    H.q.kind = SNOW; const v0 = H.n, i0 = H.m, s = unit([-t[2], 0, t[0]]), sd = rnd(50), rows = n > 6 ? [[1, -.25], [.90, .38], [.52, .84]] : [[1, -.15], [.66, .74]]; let pv = null; const col = (y) => [0, 1, 2].map(e => mx(FIR.LOW[e], mx(FIR.RIM[e], FIR.SKY[e], cl(y * 1.3)), st(-.25, .25, y)));
    for (const [k, y] of rows) { const row = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + sd, q = .62 + .76 * vn(C(a) * 1.9 + sd, S(a) * 1.9 + sd), x = C(a) * l * k * q, z = S(a) * w * k * q; const p = add(add(c, t, x), s, z); p[1] += y * h * (.75 + .5 * vn(x * 30 + sd, z * 30)) - (z * z) / w * .85 - (x * x) / l * .10 - (y < 0 ? .012 : 0); row.push(H.v(p, sum(t, C(a) * k, s, S(a) * k * 1.2, [0, 1, 0], .25 + y), col(y), y, 0)); } if (pv) for (let i = 0; i < n; i++) { const e = (i + 1) % n; H.f(pv[i], row[i], row[e], pv[e]); } pv = row; }
    const top = H.v(add(c, [0, h, 0]), [0, 1, 0], col(1), 1, 0); for (let i = 0; i < n; i++) H.t(pv[i], top, pv[(i + 1) % n]); H.smooth(v0, i0, add(c, [0, 1, 0], -h * .6));
  }

  /* --- things that hang and stand --- */
  const TIN = [.78, .47, .165], BRASS = [1.0, .62, .20], CREAM = [.80, .70, .50], RED = [.46, .016, .012];
  /* a candle on its clip. b: the twig it is clipped to. Its flame stands at b + .118 */
  function candle(H, b, red, far, turn, sd) {
    const W = red ? RED : CREAM; if (far) { H.q.kind = WAX; turned(H, b, [[.0145, -.012, 1, 0, W, 0], [.0125, .108, 1, .2, W, 1]], 3); return; }
    H.q.kind = METAL; const x = [C(turn), 0, S(turn)], z = [-S(turn), 0, C(turn)]; for (const e of [-1, 1]) block(H, add(add(b, x, e * .0075), [0, 1, 0], -.018), sum(x, .0014, [0, 1, 0], -e * .0004), sum([0, 1, 0], .022, x, e * .0028), sum(z, .0062), TIN);
    turned(H, b, [[.012, .003, 0, 1, TIN], [.0225, .004, -.15, 1, TIN], [.0320, .0112, -.75, .7, TIN]], 12, (a, y) => y > .008 ? .055 * C(a * 6) : 0); turned(H, b, [[.0150, .004, 1, 0, TIN], [.0146, .021, 1, .1, TIN]], 7);
    H.q.kind = WAX; const run = (a, y) => y > .03 && y < .104 ? .16 * Math.pow(Math.max(0, vn(C(a) * 1.6 + sd, S(a) * 1.6 + sd) - .45) * 1.8, 1.5) : 0;
    turned(H, b, [[.0126, .008, 1, 0, W, 0], [.0124, .060, 1, 0, W, .45], [.0118, .100, 1, .1, W, .92], [.0108, .1055, .5, .85, W, 1], [.0066, .1035, -.6, .8, W, 1], [0, .1010, 0, 1, W, 1]], 8, run);
    H.q.kind = THREAD; turned(H, b, [[.0016, .100, 1, 0, [.02, .012, .008]], [.0010, .1165, 1, 0, [.05, .02, .01]]], 3);
  }
  /* the cap of a glass ball, its wire loop and the thread it hangs on. a: the twig, c: the middle of the ball, r: how big it is */
  function cap(H, a, c, r, far, sd) {
    const k = Math.max(.24 * r, .013), y0 = r * .955, h = k * .62; H.q.kind = METAL; if (far) { H.cut(); turned(H, c, [[k, y0, 1, .3, BRASS], [0, y0 + h * 1.5, 0, 1, BRASS]], 4); return; }
    turned(H, c, [[k * 1.10, y0 - .001, .9, -.3, BRASS], [k * .98, y0 + h * .30, 1, 0, BRASS], [k * .94, y0 + h, 1, .2, BRASS], null, [k * .94, y0 + h, .2, 1, BRASS], [0, y0 + h * 1.18, 0, 1, BRASS]], 8, (A, y) => y < y0 ? .07 * C(A * 4) : 0);
    const R0 = k * .52, m = [c[0], c[1] + y0 + h * 1.1 + R0 * .8, c[2]], x = [C(sd * 6.3), 0, S(sd * 6.3)], z = [-x[2], 0, x[0]], w = .0014; let pv = null; for (let i = 0; i <= 7; i++) { const e = i / 7 * TAU, o = sum(x, C(e), [0, 1, 0], S(e)), row = [H.v(add(add(m, o, R0), z, -w), o, BRASS), H.v(add(add(m, o, R0), z, w), o, BRASS)]; if (pv) H.f(pv[0], row[0], row[1], pv[1]); pv = row; }
    thread(H, add(m, [0, 1, 0], R0), add(a, [0, 1, 0], .004), .0011, [.55, .05, .04]);
  }
  /* a dried slice of orange on a thread. uv: from its middle, 1 at the rind */
  function slice(H, a, r, yaw, sd, far) {
    const c = add(a, [0, 1, 0], -.040 - r), X = [C(yaw), 0, S(yaw)], Z = [-S(yaw), 0, C(yaw)], th = .0055, at = (k, e, z) => add(add(add(c, X, C(e) * k * r), [0, 1, 0], S(e) * k * r), Z, z + r * .13 * k * k * S(2 * e + sd * 9) + r * .05 * k * S(5 * e + sd * 31)), W = [1, 1, 1];
    if (far) { H.q.kind = SLICE; const n = 8, m = H.v(c, Z, W, 0, 0), row = []; for (let i = 0; i < n; i++) { const e = i / n * TAU; row.push(H.v(at(1.03, e, 0), Z, W, C(e) * 1.02, S(e) * 1.02)); } for (let i = 0; i < n; i++) H.t(m, row[i], row[(i + 1) % n]); return; }
    const n = 15, k = .945; for (const s of [1, -1]) { H.q.kind = SLICE; const N = [Z[0] * s, 0, Z[2] * s], m = H.v(add(c, Z, th * s * .7), N, W, 0, 0), row = []; for (let i = 0; i < n; i++) { const e = i / n * TAU; row.push(H.v(at(k, e, th * s), N, W, C(e) * k, S(e) * k)); } for (let i = 0; i < n; i++) H.t(m, row[i], row[(i + 1) % n]); }
    H.q.kind = RIND; const O = [.60, .175, .012]; let pv = null, first = null; for (let i = 0; i <= n; i++) { const e = i / n * TAU, o = sum(X, C(e), [0, 1, 0], S(e)); const row = [[k, th, .8], [1, 0, 0], [k, -th, -.8]].map(([q, z, w]) => H.v(at(q, e, z), add(o, Z, w), O, i / n * 7, z)); if (pv) { H.f(pv[0], row[0], row[1], pv[1]); H.f(pv[1], row[1], row[2], pv[2]); } pv = row; first = first || row; }
    thread(H, add(c, [0, 1, 0], r * .84), add(a, [0, 1, 0], .004), .0011, [.62, .45, .20]);
  }
  /* a gilded star with fourteen points, to be looked at from every side. It sits on the leader of its tree */
  function star(H, c, R0) {
    H.q.kind = METAL; const G_ = [1.0, .60, .17], d3 = .5774, L = [[[0, 1, 0], 1.18], [[0, -1, 0], .74], [[1, 0, 0], 1], [[-1, 0, 0], 1], [[0, 0, 1], 1], [[0, 0, -1], 1]]; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) L.push([[x * d3, y * d3, z * d3], .60]);
    for (const [d, k] of L) { const x = unit(Math.abs(d[1]) > .9 ? [1, 0, 0] : cross_(d, [0, 1, 0])), y = cross_(d, x), tip = add(c, d, R0 * k), b = .150 * R0 * (k < .7 ? .92 : 1), o = add(c, d, R0 * .13), P = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => add(add(o, x, i * b), y, j * b)); for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4]; let n = unit(cross_(add(q, p, -1), add(tip, p, -1))); if (dot(n, add(add(p, q), c, -2)) < 0) n = [-n[0], -n[1], -n[2]]; const T_ = t => [G_[0] * t, G_[1] * t, G_[2] * t]; H.t(H.v(p, n, T_(.72)), H.v(q, n, T_(.72)), H.v(tip, n, T_(1.12))); } }
    turned(H, add(c, [0, 1, 0], -R0 * .62), [[R0 * .085, 0, 1, .2, G_], [R0 * .15, -R0 * .52, 1, .2, G_]], 8);
  }

  /* a straw star on a thread: sixteen rays of split straw, laced together with a red thread */
  function straw(H, a, r, yaw, sd, far) {
    const c = add(a, [0, 1, 0], -.030 - r), X = [C(yaw), 0, S(yaw)], Z = [-S(yaw), 0, C(yaw)], ray = (e, k, w, z) => { const d = sum(X, C(e), [0, 1, 0], S(e)), o = sum(X, -S(e), [0, 1, 0], C(e)), g = .86 + .3 * vn(e * 7 + sd * 50, sd), A = [.74 * g, .50 * g, .165 * g], c0 = add(c, Z, z), m = add(c0, d, r * k * .64); H.t(H.v(add(c0, o, -w * .4), Z, A), H.v(add(m, o, w), Z, A), H.v(add(c0, d, r * k), Z, A)); H.t(H.v(add(c0, o, w * .4), Z, A), H.v(add(m, o, -w), Z, A), H.v(add(c0, d, r * k), Z, A)); };
    H.q.kind = WOOD; if (far) { for (let i = 0; i < 8; i++) { const e = i / 8 * TAU, d = sum(X, C(e), [0, 1, 0], S(e)), o = sum(X, -S(e), [0, 1, 0], C(e)), A = [.74, .50, .165]; H.t(H.v(add(c, o, -.007), Z, A), H.v(add(c, o, .007), Z, A), H.v(add(c, d, r * (i % 2 ? .8 : 1)), Z, A)); } return; }
    for (let i = 0; i < 8; i++) ray(i / 8 * TAU, 1, .0062, .0008); for (let i = 0; i < 8; i++) ray((i + .5) / 8 * TAU, .74, .0046, -.0008);
    H.q.kind = THREAD; let pv = null; for (let i = 0; i <= 16; i++) { const e = i / 16 * TAU, k = i % 2 ? .27 : .33, z = i % 2 ? .003 : -.003, d = sum(X, C(e), [0, 1, 0], S(e)), row = [H.v(add(add(c, d, r * k - .0013), Z, z), d, [.50, .015, .015]), H.v(add(add(c, d, r * k + .0013), Z, z), d, [.50, .015, .015])]; if (pv) H.f(pv[0], row[0], row[1], pv[1]); pv = row; }
    thread(H, add(c, [0, 1, 0], r * .97), add(a, [0, 1, 0], .004), .0011, [.50, .03, .03]);
  }
  /* where two swags meet on a post: a tuft of fir, and a red bow with two tails on either side. o: the way to the fire */
  function knot(H, p, o, rnd, far) {
    const y = [0, 1, 0], x = cross_(y, o), RED_ = [.50, .012, .014]; for (let i = 0, n = far ? 9 : 34; i < n; i++) { const e = i * 2.39996, d = unit(sum(o, C(e), x, S(e), y, rnd(-1.25, .30))); twig(H, add(add(p, d, .05), y, rnd(-.05, .03)), d, unit(add(y, d, .6)), rnd(.17, .27) * (far ? 1.1 : 1), FIR.REACH * (far ? 1.5 : 1.05), rnd(.05, .30), rnd(.75, 1.15), rnd() < .7 ? rnd(.25, 1) : 0, far ? 0 : 1, far ? 0 : 1); }
    for (const s of [1, -1]) { const O = [o[0] * s, 0, o[2] * s], c = add(add(p, O, .158), y, -.045), n = far ? 4 : 11; H.q.kind = CLOTH;
      for (const e of [-1, 1]) { let pv = null; const w = unit(sum(O, .62, y, .72, x, e * .25)); for (let i = 0; i <= n; i++) { const t = i / n, a = Math.PI * t, m = add(sum(x, e * .150 * Math.pow(S(a), .75), y, .052 * S(2 * a) + .018 * S(a), O, .030 * S(a) + (t > .5 ? -.008 : .008)), c), N = unit(sum(y, C(2 * a) >= 0 ? .7 : -.7, x, e * S(a) * .7, O, .55)), k = .030 * (.55 + .45 * S(a)); const row = [H.v(add(m, w, -k), N, RED_, 0, t * .4), H.v(add(m, w, k), N, RED_, 1, t * .4)]; if (pv) H.f(pv[0], row[0], row[1], pv[1]); pv = row; }
        /* a tail: it hangs in waves, its end cut like a swallow's */
        pv = null; const L = rnd(.30, .40), n2 = far ? 2 : 6, ph = rnd(6); for (let i = 0; i <= n2; i++) { const t = i / n2, m = add(sum(x, e * (.012 + .085 * t + .012 * S(t * 7 + ph)), y, -.012 - L * t, O, .012 + .020 * S(t * 9 + ph) * t + .03 * t), c), W = unit(sum(x, 1, O, .5 * S(t * 6 + ph), y, e * .16)), N = unit(sum(O, 1, y, .3 * C(t * 9 + ph), x, -.4 * S(t * 6 + ph))), k = .025, row = [H.v(add(m, W, -k), N, RED_, 0, t * L), H.v(add(m, W, k), N, RED_, 1, t * L)]; if (i === n2) { const cut = H.v(add(m, y, .028), N, RED_, .5, t * L); H.t(pv[0], row[0], cut); H.t(pv[0], cut, pv[1]); H.t(pv[1], cut, row[1]); } else if (pv) H.f(pv[0], row[0], row[1], pv[1]); pv = row; } }
      if (!far) bead(H, add(c, O, .012), .027, RED_); }
  }
  /* --- one swag. R: a b sag t0 t1 (as in the game), no: its number, posts: it hangs on the posts of the camp --- */
  function swag(H, R) {
    const rnd = FIR.dice(4100 + R.no * 131), { a, b, sag } = R, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz) * (1 + 2.6 * (sag * sag) / (dx * dx + dz * dz)), hz = Math.hypot(dx, dz), side = [-dz / hz, 0, dx / hz], at = q => [a.x + dx * q, a.y + dy * q - sag * 4 * q * (1 - q), a.z + dz * q];
    const frame = q => { const t = unit([dx, dy - sag * 4 * (1 - 2 * q), dz]), u = cross_(side, t); if (u[1] < 0) for (let i = 0; i < 3; i++) u[i] = -u[i]; return { p: at(q), t, s: side, u }; }, body = q => mx(.70, 1, st(0, .16, Math.min(q, 1 - q)));
    /* what every corner at q has to know */
    const here = (q, s) => { const p = at(q); H.set({ t: mx(R.t0, R.t1, q), m: R.no + 4 * q * (1 - q) * .96, s, a: p, h: 0, j: [0, 0, R.posts ? p[1] * .3 : 0] }); return p; }, round = (F, e) => sum(F.s, C(e), F.u, S(e));
    const steps = Math.ceil(Math.hypot(dx, dy, dz) / .15), np = Math.max(3, Math.round(L / .70)), turn0 = rnd(TAU), twist = L / .62, tone0 = rnd(.95, 1.12); H.lights = R.lit;
    const ribbon = (q0, q1, step) => { const n = Math.max(2, Math.round((q1 - q0) * twist * step)); let pv = null; for (let i = 0; i <= n; i++) { const q = mx(q0, q1, i / n), F = frame(q), e = turn0 + q * twist * TAU, o = round(F, e), g = sum(F.s, -S(e), F.u, C(e)), rho = (.122 + .022 * vn(q * L * 2.7, R.no * 3.1)) * body(q), h = unit(sum(F.t, .62, g, TAU * rho)), w = unit(cross_(h, o)), c = add(F.p, o, rho); c[1] -= .010 * (1 - o[1]); here(q, .3); H.q.kind = CLOTH; const row = [-1, 1].map(k => H.v(add(c, w, k * .0245), add(o, w, k * .25), [.50, .012, .014], k * .5 + .5, q * L)); if (pv) H.f(pv[0], row[0], row[1], pv[1]); pv = row; } };
    const rope = (q0, q1, n, k = 1) => { let pv = null; for (const q of [q0, q1]) { const F = frame(q), row = []; here(q, .5); H.q.kind = WOOD; for (let i = 0; i < n; i++) { const o = round(F, i / n * TAU); row.push(H.v(add(F.p, o, (k > 1 ? .063 : .027) * body(q)), o, k > 1 ? [.012, .022, .011] : [.034, .040, .020], i / n, q * L)); } if (pv) for (let i = 0; i < n; i++) { const e = (i + 1) % n; H.f(pv[i], row[i], row[e], pv[e]); } pv = row; } };
    /* sprigs all the way round, tips forward, the way such a garland is wound. A third lies close to the rope and hides it. Those close by have side shoots */
    const needles = (q0, q1, n, big, near) => { for (let i = 0; i < n; i++) { const q = cl(mx(q0, q1, (i + rnd()) / n), .004, .996), F = frame(q), e = (i * 2.39996 + rnd(-.35, .35)) % TAU, o = round(F, e), k = body(q), al = i % 3 ? rnd(.48, .98) : rnd(.12, .42), d = unit(sum(F.t, C(al), o, S(al))), l = rnd(.150, .245) * k * big, w = FIR.REACH * rnd(.74, .96) * (near ? 1 : 1.95), dn = rnd(.04, .26) + .12 * Math.max(0, -o[1]), tone = tone0 * rnd(.74, 1.24) * mx(.72, 1.1, S(e) * .5 + .5), y = rnd() < .72 ? rnd(.25, 1) : 0; here(q, rnd()); const [sd, along] = twig(H, add(F.p, o, i % 3 ? .012 : .030), d, o, l, w, dn, tone, y, near, near);
      if (near && l > .165) for (const s of [-1, 1]) { if (rnd() < .22) continue; const t = rnd(.20, .58); twig(H, along(t), unit(sum(d, .78, sd, s * rnd(.52, .74), o, rnd(-.10, .28))), o, l * rnd(.36, .54), w * .84, dn, tone * rnd(.9, 1.15), rnd(), 0, 0); } } };
    for (let k = 0; k < np; k++) {
      const q0 = k / np, q1 = (k + 1) / np, qm = (q0 + q1) / 2, l = L / np;
      H.part(at(qm), mx(R.t0, R.t1, q0), () => {
        rope(q0, q1, 5); needles(q0, q1, Math.round(l * (R.posts ? 90 : 66)), 1, 1); ribbon(q0, q1, 22);
        /* cones, one or two, and berries in small bunches */
        for (let j = 0; j < 2; j++) { if (rnd() < .22) continue; const q9 = mx(q0, q1, (j + rnd(.15, .85)) / 2) * steps, w9 = q9 % 7, q = cl((q9 - w9 + (w9 < 3 ? rnd(1.25, 1.75) : rnd(4.35, 5.75))) / steps, .01, .99), F = frame(q), e = rnd(3.35, 6.05), o = round(F, e), d = unit(sum(o, .60, [0, -1, 0], .55, F.t, rnd(-.4, .4))), n = rnd() < .45 ? 2 : 1; for (let i = 0; i < n; i++) { here(q, rnd()); cone_(H, add(add(F.p, o, .135 * body(q)), F.t, i * .046), unit(add(d, F.t, i ? .60 : -.15)), rnd(.092, .128), rnd(.024, .030), rnd, rnd() < .35); } }
        /* the berries themselves are drawn with the glass (zz_trim2_paint.js): round, for two triangles each. Here are only their stalks */
        for (let j = 0; j < 2; j++) { if (rnd() < .2) continue; const q = mx(q0, q1, rnd(.05, .95)), F = frame(q), e = rnd(-.6, 3.7), o = round(F, e), c = add(F.p, o, mx(.142, .108, st(.2, .8, S(e))) * body(q)), n = 3 + (rnd() * 4 | 0), p = here(q, rnd()); for (let i = 0; i < n; i++) { const w = i * 2.4 + rnd(.5), g = .008 + .0085 * Math.sqrt(i), r = rnd(.0105, .0150), x = add(add(add(c, F.t, C(w) * g * 1.25), sum(F.s, -S(e), F.u, C(e)), S(w) * g * 1.25), o, rnd(-.006, .010)); thread(H, add(F.p, o, .07 * body(q)), x, .0011, [.13, .10, .045]); H.berries.push([x, r, H.q.t, H.q.m, rnd(), rnd() < .8 ? [.52, .012, .012] : [.66, .050, .014], H.q.j.slice()]); } void p; }
        for (let j = 0; j < 5; j++) { if (rnd() < .18) continue; const q = mx(q0, q1, (j + rnd(.1, .9)) / 5), F = frame(q), z = rnd(-.075, .075), l = rnd() < .4 ? rnd(.075, .125) : rnd(.032, .066); here(q, rnd()); cushion(H, add(add(F.p, F.u, (.098 - z * z * 7) * body(q)), F.s, z), unit(add(F.t, F.s, rnd(-.5, .5))), l, rnd(.028, .052), rnd(.026, .046), rnd, 9); }
      }, () => { rope(q0, q1, 4, 1.5); ribbon(q0, q1, 6); needles(q0, q1, Math.round(l * 17), 1.26, 0); H.cut(); needles(q0, q1, Math.round(l * 25), 1.20, 0); const q = mx(q0, q1, rnd(.2, .8)), F = frame(q); here(q, rnd()); cushion(H, add(F.p, F.u, .10 * body(q)), F.t, rnd(.10, .17), .055, .046, rnd, 6); });
    }
    H.lights = null; return { at, L };
  }
  Object.assign(vkTrim, { Heap, swag, candle, cap, slice, star, straw, knot, dice: FIR.dice, KINDS: { NEEDLE, SNOW, CLOTH, WAX, METAL, SLICE, WOOD, GLOSS, THREAD, RIND } });
}
