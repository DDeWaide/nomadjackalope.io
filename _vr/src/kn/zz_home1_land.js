/* ---------- The long walk home, part one: the mountain ----------
   When all seventeen are in the sack the night does not end at the gate any more. It ends an hour later, high above the village, on
   the way home. This file makes the place: one height field from the ledge to the farthest peak, the rock wall behind the ledge, the
   sky before sunrise. zz_home2_life.js puts in what stands and lives there, zz_home3_play.js lets it happen.

   Everything stands in a scene of its own. One unit is one metre. The ledge where he rests is the origin; +z is south and down into
   the valley, +x is east, where the sun comes up. The valley floor lies at -50. The same mountain serves three views: he stands on
   it, or it stands before the giant like a model railway, or in the chest.
   The land is one sheet of rings round the ledge, so it is finest where he stands. PC only (tier high), made while the title packs. */
const VkHome = { on: false, ok: false, t: 0, day: 0, scn: null, was: null, DEEP: -50, MID: [-10, 71], TOY: .50 };
{
  const H = VkHome, S = Math.sin, C = Math.cos, PI = Math.PI, D0 = H.DEEP;
  H.rich = () => !!(VR.tier && VR.tier.id === 'high');
  H.SUN = V(.545, .070, .838).normalize(); H.MOON = V(-.80, .40, .45).normalize();

  /* --- noise --- */
  const NT = new Float32Array(65536); for (let i = 0; i < 65536; i++) NT[i] = hash2(i & 255, i >> 8);
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), k = (j & 255) << 8, l = ((j + 1) & 255) << 8, p = i & 255, q = (i + 1) & 255, m = NT[k + p], n = NT[l + p]; return m + (NT[k + q] - m) * u + (n + (NT[l + q] - n) * u - m - (NT[k + q] - m) * u) * v; }, ridge = (x, y) => { const n = 1 - Math.abs(2 * vn(x, y) - 1); return n * n; };
  const ridges = (x, z, wide = 0) => { let s = 0, a = .52, f = 1 / 240, w = 1; for (let i = 0; i < 5 && 1 / f > wide * 2.2; i++) { const n = ridge(x * f + i * 17.3, z * f + i * 9.1); s += a * n * w; w = clamp(n * 1.7); a *= .52; f *= 2.13; } return s; };

  /* --- the way up: in bends to and fro over the slope, along the ledge, on round the rock. x, y, and z where it does not follow from the slope --- */
  const Q_ = -D0 / 74, SLOPE = 1.35, FOOT = 82 * Q_, onFace = y => FOOT - FOOT * Math.pow(clamp((y - D0) / -D0), 1 / SLOPE);
  const WAY = [[-2, D0 + .2, 62], [5, D0 + 1.1], [-26, -41.5], [26, -32], [-24, -22.5], [23, -13.6], [-24, -6.4], [-16, -3.3, 3.3], [-8, -.8, 1.2], [0, 0, .1], [9, .15, -.3], [15, 1.1, -1.3], [21, 3.4, -4.5], [27, 7, -10]];
  H.path = () => { /* one point every half metre: x y z, how far along, which stretch */
    const L = []; let len = 0; for (let i = 0; i + 1 < WAY.length; i++) { const a = WAY[i], b = WAY[i + 1], za = a[2] === undefined ? onFace(a[1]) : a[2], zb = b[2] === undefined ? onFace(b[1]) : b[2], n = Math.ceil(Math.hypot(b[0] - a[0], zb - za) / .5), free = a[2] === undefined && b[2] === undefined; for (let k = 0; k < n; k++) { const u = k / n, y = mix(a[1], b[1], u); L.push([mix(a[0], b[0], u), y, free ? onFace(y) : mix(za, zb, u), 0, i]); } }
    /* the bends are round */ const P = L.map((p, i) => { let x = 0, y = 0, z = 0, w = 0; for (let k = -5; k <= 5; k++) { const q = L[clamp(i + k, 0, L.length - 1)], g = 6 - Math.abs(k); x += q[0] * g; y += q[1] * g; z += q[2] * g; w += g; } return [x / w, y / w, z / w, 0, p[4]]; }); P.forEach((p, i) => { if (i) len += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2]); p[3] = len; }); return P; };
  const CELL_ = 5, cells = new Map(), key = (i, j) => i * 4096 + j; const lay = P => P.forEach((p, n) => { const k = key(Math.floor(p[0] / CELL_) + 99, Math.floor(p[2] / CELL_) + 99); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(n); });
  /* the nearest point of every stretch that passes here. on: 1 on the trodden way. y: its height there */
  const near = { on: 0, y: 0, d: 99 }, D_ = new Float64Array(16), Y_ = new Float64Array(16);
  const wayAt = H.wayAt = (x, z) => { near.on = 0; near.d = 99; if (x < -33 || x > 33 || z < -16 || z > 68) return near; const i = Math.floor(x / CELL_) + 99, j = Math.floor(z / CELL_) + 99; let any = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = cells.get(key(i + a, j + b)); if (!l) continue; if (!any) { any = 1; D_.fill(1e9); } for (const n of l) { const p = H.way[n], q = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (q < D_[p[4]]) { D_[p[4]] = q; Y_[p[4]] = p[1]; } } }
    if (!any) return near; let s = 0, w = 0; for (let e = 0; e < 16; e++) { if (D_[e] > 25) continue; const d = Math.sqrt(D_[e]), k = sstep(4.3, 1.35, d), q = k * k * k * k + 1e-9; if (d < near.d) near.d = d; if (k > near.on) near.on = k; s += q * Y_[e]; w += q; } near.y = w ? s / w : 0; return near; };

  H.survey = () => { H.way = H.path(); lay(H.way); H.horizon(); };

  /* --- how high the land is --- */
  /* the hills are worked out in a larger measure (X Z, 74 deep), the way and the ledge in metres */
  H.river = x => { const X = x / Q_; return Q_ * (163 + 19 * S(X * .019 + .9) + 7 * S(X * .047) + .42 * Math.max(0, X - 50)); };
  const wallZ = H.wallZ = x => -3.05 - .55 * S(x * .55 + 1.2) - .35 * S(x * 1.3) - .10 * Math.max(0, Math.abs(x + 1) - 9);
  /* wide: how far apart the corners are there. What is finer than that is left out */
  H.at = (x, z, wide = 0) => {
    const w = wayAt(x, z), on = w.on, py = w.y, pd = w.d, X = x / Q_, Z = z / Q_, side = Math.abs(X + 12), foot = 82 - 34 * sstep(48, 190, side) + 9 * (vn(X * .021, 3.3) - .5) * sstep(38, 80, Math.abs(X)), d = foot - Z, R = Math.hypot(X, Z - 110), away = Math.min(1, pd / 6);
    let y = 1.5 * (vn(X * .031, Z * .031) - .5) * sstep(30, 60, R);
    if (d > 0) { /* our own mountain: the slope with the way in it, the wall behind the ledge, the summit with its two shoulders */
      const up = d - 82, sx = 1 - .62 * sstep(55, 260, side); let r = d < 82 ? 74 * Math.pow(d / 82, SLOPE) : 74 + 12 * sstep(4.6, 8, up) + up * (1.02 + .25 * vn(X * .03, 8)); const top = 140 + 92 * Math.exp(-(((X + 26) / 52) ** 2)) + 44 * Math.exp(-(((X - 84) / 44) ** 2)) + 34 * (ridge(X * .031, 1.7) - .3); if (r > top - 12) { const q = (r - top + 12) / 12; r = top - 12 + 12 * (1 - Math.exp(-q)) - Math.max(0, up - 150) * 1.25; }
      const g = sstep(1, 26, d) * away, hi = 1 + 1.1 * sstep(82, 150, d), rib = ((vn(X * .085 + 3, Z * .024) - .5) * 9.5 + (ridge(X * .046, Z * .040 + 4) - .33) * 13 + (ridge(X * .020 + 7, Z * .017 + 2) - .33) * 16 * sstep(60, 130, d)) * hi, fine = (vn(X * .21, Z * .21) - .5) * 3.2 + (vn(X * .55, Z * .55) - .5) * 1.0; r = r * sx + (rib + fine) * g; /* bands of rock: steep and flat by turns */ r += 1.3 * S(r * .31 + 9 * vn(X * .03, Z * .03)) * g * sstep(14, 40, d); y = Math.max(y, r); }
    if (R > 84) { /* the others, all round. Toward the sunrise they are low, and the river goes out that way */
      const a = Math.atan2(X, Z - 110), gap = 1 - .86 * Math.exp(-(((a - .82) / .46) ** 2)) * sstep(120, 330, R), Rv = Math.min(R, 66 + 1.05 * Math.abs(Z - H.river(x) / Q_)), k = Math.pow(sstep(86, 430, Rv), 1.15) * 128 + sstep(330, 980, Rv) * 165, m = k * gap * (.14 + 1.28 * ridges(X, Z, wide / Q_)); y = Math.max(y, m) + 3 * Math.min(1, m / 30) * (vn(X * .09, Z * .09) - .5); }
    y = D0 + y * Q_; if (on > 0) y = mix(y, py, on * on * (3 - 2 * on));
    /* the place where he rests: wide enough for two, drifts at the foot of the wall, a lip of blown snow at the edge */
    const q = Math.hypot((x - .6) / 8.2, z > 0 ? (z + .4) / 3.2 : z / 4.7), k = sstep(1.26, .93, q); if (k > 0) y = mix(y, .10 * (vn(x * .9, z * .9) - .5) + .32 * sstep(-1.9, -3.2, z) * (.5 + vn(x * .7, 5)) + .13 * Math.exp(-(((z - 2.30) / .34) ** 2)) + .05 * Math.max(0, x - 5) + .20 * Math.exp(-((x - 3.35) ** 2 + (z - 1.22) ** 2) / .16), k);
    return y; };

  /* --- the sheet: rings round the ledge, close together on the slope, wide apart in the distance --- */
  const rings = () => { const r = [.3]; let s; while ((s = r[r.length - 1]) < 1240) r.push(s + (s < 3.2 ? .24 : s < 12 ? .36 : s < 66 ? .70 : s * .033)); return r; }, spokes = () => { const a = []; let t = -PI; while (t < PI - 1e-6) { a.push(t); t += (Math.abs(t) < 2.0 ? .70 : 1.4) * PI / 180; } if (PI - a[a.length - 1] < .006) a.pop(); return a; };
  H.field = async () => {
    const A = spokes(), Q = rings(), n = A.length, m = Q.length, P = new Float32Array((n * m + 1) * 3), N = new Float32Array((n * m + 1) * 3), K = new Uint8Array((n * m + 1) * 4), I = new Uint32Array(((m - 1) * n * 2 + n) * 3); let o = 3, t0 = performance.now(); P[1] = H.at(0, 0); K[0] = 255; K[2] = 255;
    for (let j = 0; j < m; j++) { if (performance.now() - t0 > 7) { await VR.breath(); t0 = performance.now(); } for (let i = 0; i < n; i++, o += 3) { const x = S(A[i]) * Q[j], z = C(A[i]) * Q[j]; P[o] = x; P[o + 1] = H.at(x, z, Q[j] > 70 ? Q[j] * .033 : 0); P[o + 2] = z; K[o / 3 * 4] = clamp((near.on - .35) / .5) * 255; } }
    await VR.breath(); const at = (j, i) => j < 0 ? 0 : 3 * (1 + j * n + (i + n) % n);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = at(j - 1, i), b = at(Math.min(m - 1, j + 1), i), c = at(j, i - 1), d = at(j, i + 1), ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[d] - P[c], wy = P[d + 1] - P[c + 1], wz = P[d + 2] - P[c + 2]; let x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; const l = Math.hypot(x, y, z) || 1, e = at(j, i); N[e] = x / l; N[e + 1] = y / l; N[e + 2] = z / l; /* how much sky a hollow sees */ const r2 = Math.max(1, Math.hypot(ux, uz)), bend = (P[a + 1] + P[b + 1] + P[c + 1] + P[d + 1]) / 4 - P[e + 1]; K[e / 3 * 4 + 2] = clamp(.86 - bend / r2 * 1.7, .25, 1) * 255; }
    N[1] = 1; if (N[4] < 0) for (let i = 3; i < N.length; i++) N[i] = -N[i]; let k = 0; for (let i = 0; i < n; i++) { I[k++] = 0; I[k++] = 1 + i; I[k++] = 1 + (i + 1) % n; } for (let j = 0; j + 1 < m; j++) for (let i = 0; i < n; i++) { const a = 1 + j * n + i, b = 1 + j * n + (i + 1) % n, c = a + n, d = b + n; I[k++] = a; I[k++] = c; I[k++] = b; I[k++] = b; I[k++] = c; I[k++] = d; }
    return { P, N, K, I };
  };
  /* the wall at his back: a sheet of its own, with shelves, cracks and a brow from which the icicles hang */
  H.WALL = [-21, 17]; H.brow = x => 3.7 + .7 * S(x * .42 + .5) + .3 * S(x * 1.1);
  H.wall = () => {
    const [x0, x1] = H.WALL, n = 150, m = 44, P = [], K = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n), v = j / m, z0 = wallZ(x), top = 7.4 + 3.4 * vn(x * .23, 2) + .6 * S(x * 1.7), y0 = -.5 + (x < -12 ? (x + 12) * .22 : x > 10 ? (x - 10) * .3 : 0), b = H.brow(x); let X = x, Y, Z; const w = Math.min(1, v / .86);
      Y = mix(y0, top, w); const bed = Y * .74 + x * .16 + 1.1 * vn(x * .22, Y * .25), step = bed - Math.floor(bed), blk = Math.floor(x * .52 + 2.2 * vn(Math.floor(bed) * 3.1, 7) + .5 * vn(x * .9, Y * .4)), jut = hash2(blk + 40, Math.floor(bed) + 9) - .5; let out = 1.25 * (ridge(x * .17, Y * .19) - .35) + .95 * jut + .42 * (vn(x * .72, Y * .9) - .5) + .24 * (vn(x * 1.9, Y * 2.3) - .5) - .34 * sstep(.80, 1, step) + .22 * step; out += .95 * Math.exp(-(((Y - b - .35) / .55) ** 2)) * sstep(-15, -11, x) * sstep(12, 8, x); out -= .55 * sstep(b - .5, b - 2.2, Y) * sstep(.2, 1.2, Y); out *= sstep(0, .5, Y - y0) * .8 + .2; Z = z0 - .16 * Y + out;
      const ends = sstep(0, 3, i / n * (x1 - x0)) * sstep(0, 3, (1 - i / n) * (x1 - x0)); Z -= (1 - ends) * 2.2; if (v > .86) { const q = (v - .86) / .14; Z -= q * 3.6; Y = mix(Y, Math.max(H.at(X, Z), top - .4) + .12, sstep(0, 1, q)); } if (j === m) Y = H.at(X, Z) - .5; P.push(X, Y, Z); K.push(0, 0, Math.round(255 * clamp(.34 + .55 * sstep(0, 3, Y) - .5 * Math.exp(-(((Y - b + .7) / .7) ** 2)) + .3 * sstep(5, 8, Y), .2, 1)), 255); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; I.push(a, b, c, b, d, c); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return { P, N: g.attributes.normal.array, K, I };
  };
  H.join = L => { let nv = 0, ni = 0; for (const q of L) { nv += q.P.length / 3; ni += q.I.length; } const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), K = new Uint8Array(nv * 4), I = new Uint32Array(ni); let v = 0, i = 0; for (const q of L) { P.set(q.P, v * 3); K.set(q.K, v * 4); for (let e = 0; e < q.P.length / 3; e++) for (let c = 0; c < 3; c++) N[(v + e) * 4 + c] = Math.round(q.N[e * 3 + c] * 127); for (let e = 0; e < q.I.length; e++) I[i + e] = q.I[e] + v; v += q.P.length / 3; i += q.I.length; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('aM', new T.BufferAttribute(K, 4, true)); g.setIndex(new T.BufferAttribute(I, 1)); g.boundingSphere = new T.Sphere(V(), 1300); return g; };

  /* --- light: the moon goes, the sky grows, the sun comes down the mountains from the top. All of it is worked out in zz_home3_play.js --- */
  H.u = { uTime: U.uTime, uNoise: U.uNoise, uHT: { value: new T.Vector4(0, 0, 0, 400) }, uHMoon: { value: V() }, uHSun: { value: V() }, uHAmb: { value: V() }, uHGlow: { value: V() }, uHHz: { value: V() }, uHHs: { value: V() }, uHMist: { value: new T.Vector4(0, 0, 0, 1) }, uHC: { value: new T.Vector4(0, -50, 0, 0) }, uHV: { value: new T.Vector4(H.MID[0], H.MID[1], 1, 1) } };
  const v3 = v => `vec3(${v.x.toFixed(5)}, ${v.y.toFixed(5)}, ${v.z.toFixed(5)})`;
  H.LIGHT = `uniform sampler2D uNoise; uniform float uTime; uniform vec4 uHT, uHMist, uHC, uHV; uniform vec3 uHMoon, uHSun, uHAmb, uHGlow, uHHz, uHHs; const vec3 HM = ${v3(H.MOON)}, HS = ${v3(H.SUN)};
/* what falls on a point: al its colour, ao how much sky it sees, mo how much of the moon */
vec3 hLit(vec3 P, vec3 N, vec3 al, float ao, float mo) { float g = dot(N, HS) * .5 + .5, s = uHT.z * smoothstep(-7., 9., P.y - uHT.w); vec3 L = uHMoon * max(dot(N, HM), 0.) * mo + (uHAmb * (.42 + .58 * N.y) + uHGlow * g * g * g) * ao + uHSun * smoothstep(-.12, .80, dot(N, HS)) * s * mo;
  vec3 d = uHC.xyz - P; float q = dot(d, d); L += vec3(1.5, .72, .24) * uHC.w / (1. + q * .8) * clamp(dot(N, d) / sqrt(q + .001) * .75 + .25, 0., 1.); return al * L; }
/* the air between: blue by night, on the side of the sun like the inside of a shell; and the mist that lies in the valley */
vec3 hAir(vec3 c, vec3 P) { vec3 d = P - cameraPosition; float far = length(d), s = max(dot(d.xz / (length(d.xz) + .001), normalize(HS.xz)), 0.); vec3 hz = mix(uHHz, uHHs, s * s * s); c = mix(c, hz, 1. - exp(-far * .00125));
  float a = (P.y + 50.) * 1.48, b = (cameraPosition.y + 50.) * 1.48, m = 0.; if (a < 60.) { float w = texture2D(uNoise, P.xz * .0106 + vec2(uTime * .0011, 0.)).g * .7 + texture2D(uNoise, P.xz * .034 - vec2(uTime * .0017, 0.)).b * .3; m = uHMist.w * smoothstep(.32, .74, w) * 7. * abs(exp(-max(a, 0.) / 7.) - exp(-max(b, 0.) / 7.)) / max(abs(b - a), 2.) * far * 1.48 * (.22 + .78 * smoothstep(12., 32., distance(P.xz, uHV.xy))); } return mix(c, mix(uHMist.rgb, hz, .25), 1. - exp(-m)); }
`;
  H.landMat = () => {
    const m = new T.ShaderMaterial({ uniforms: { ...H.u, uDecal: U.uDecal, uRelief: U.uRelief, uRect: U.uRect, uTx: U.uTx, uHG: { value: H.pools = Array.from({ length: 11 }, () => new T.Vector4(0, 0, 1, 0)) }, uHB: { value: H.shade = [0, 1, 2].map(() => new T.Vector4(0, 0, 1, 0)) }, uSh: U.uSh, uShM: U.uShM, uShOn: U.uShOn, uShTx: U.uShTx, uPL: U.uPL },
      vertexShader: 'attribute vec4 aM; varying highp vec3 vP; varying vec3 vN; varying vec4 vM; void main(){ vP = position; vN = normal; vM = aM; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `${H.LIGHT} ${LIGHT_GLSL} uniform sampler2D uDecal, uRelief; uniform vec4 uRect, uHG[11], uHB[3]; uniform float uTx; varying highp vec3 vP; varying vec3 vN; varying vec4 vM;
void main(){ vec3 to = cameraPosition - vP; float far = length(to); vec3 E = to / far, N = normalize(vN); float close_ = 1. - smoothstep(9., 34., far), wall = vM.a, sh = 1., ao = vM.b;
  highp vec3 gx = dFdx(vP), gy = dFdy(vP); vec2 rq = abs(N.x) > abs(N.z) ? vP.zy : vP.xy, rx = abs(N.x) > abs(N.z) ? gx.zy : gx.xy, ry = abs(N.x) > abs(N.z) ? gy.zy : gy.xy, uq = vP.xz, ux = gx.xz, uy = gy.xz; if (N.y < .55) { uq = rq; ux = rx; uy = ry; }
  vec4 n1 = textureGrad(uNoise, uq * .043, ux * .043, uy * .043), n2 = textureGrad(uNoise, uq * .31, ux * .31, uy * .31); float flat_ = N.y + (n1.g - .5) * .24 + (n2.b - .5) * .16;
  /* rock where it is too steep for snow, in slanting beds with cracks between them, and snow on every shelf of it */
  float dist_ = smoothstep(110., 380., far), rock = smoothstep(.65, .50, flat_ + (.86 - vM.b) * .55 * (1. - wall) - .15 * dist_ - .12 * dist_ * (texture2D(uNoise, vP.xz * .011).b - .3)), ice = 0.; vec3 stone = vec3(0.); float crack = 0.;
  if (rock > .02) { float f1 = 1. - smoothstep(22., 80., far), f2 = 1. - smoothstep(7., 30., far); vec3 b1 = texture2D(uNoise, rq * vec2(.041, .067)).rgb, b2 = texture2D(uNoise, rq * vec2(.33, .021) + .3).rgb; float bed = rq.y * .74 + rq.x * .16 + b1.g * 1.7, be = fract(bed), b0 = floor(bed);
    vec3 r0 = texture2D(uRelief, rq * vec2(.052, .083) + b0 * .07).rgb - .5, r1 = texture2D(uRelief, rq * vec2(.19, .30) + b0 * .13).rgb - .5, r2 = vec3(0.), r3 = vec3(0.); if (f2 > .01) { r2 = texture2D(uRelief, rq * vec2(.83, 1.21) + b0 * .31).rgb - .5; r3 = texture2D(uRelief, rq * 3.3).rgb - .5; }
    float h_ = r0.z * 1.5 + r1.z * 1.2 * f1 + r2.z * .8 * f2 + r3.z * .4 * close_; crack = smoothstep(.90, 1., be) * (.35 + .9 * b1.b) * f1; vec3 X = normalize(cross(N, vec3(.02, 1., .03))), Y = cross(X, N); vec2 s2 = r0.xy * 1.9 + r1.xy * 1.7 * f1 + r2.xy * 1.3 * f2 + r3.xy * .8 * close_; N = normalize(N + (X * s2.x + Y * (s2.y - .5 * smoothstep(.72, 1., be) * f1)) * rock); rock *= smoothstep(.78, .56, N.y + h_ * .55);
    stone = mix(vec3(.034, .035, .043), vec3(.185, .180, .182), clamp(.40 + h_ * 1.25 + (b1.b - .45) * .9, 0., 1.)); stone = mix(stone, stone * vec3(1.24, .98, .74), smoothstep(.46, .66, b1.r * .2 + b1.g * .8) * .7); stone *= (1. - .62 * crack) * mix(1., .48, smoothstep(.52, .70, b2.g) * (.4 + .6 * b2.b)); }
  vec3 snow = vec3(.80, .845, .94); N = normalize(N + vec3(n1.g - .5, 0., n1.b - .5) * .18 * (1. - rock) + vec3(n2.g - .5, 0., n2.b - .5) * mix(.10, .20, close_) * (1. - rock));
  if (vP.y < -46.) { /* the river under its ice, the light of the windows on the snow */
    float X = vP.x * 1.48, r = abs(vP.z * 1.48 - 163. - 19. * sin(X * .019 + .9) - 7. * sin(X * .047) - .42 * max(0., X - 50.)) + (n2.g - .5) * 1.6; ice = smoothstep(6.4, 5.6, r) * smoothstep(-46., -47.5, vP.y); snow *= 1. - .35 * smoothstep(1.2, 0., abs(r - 6.6)); if (ice > 0.) { N = normalize(mix(N, vec3(0., 1., 0.), ice * .9)); snow = mix(snow, mix(vec3(.17, .23, .30), vec3(.62, .68, .78), smoothstep(.45, .62, n1.g * .6 + n2.g * .4)), ice); } }
  if (far > 60. && vP.y < 26.) { float fo = texture2D(uNoise, vP.xz * .0125 + .3).g * .75 + texture2D(uNoise, vP.xz * .055).b * .35, t_ = texture2D(uNoise, vP.xz * vec2(.52, .30)).r; fo = smoothstep(.53, .60, fo + .10 * smoothstep(-49., -44., vP.y)) * smoothstep(26., 2., vP.y + n2.g * 14.) * smoothstep(60., 100., far) * step(ice, .1) * smoothstep(24., 34., distance(vP.xz, uHV.xy)); snow = mix(snow, mix(vec3(.030, .042, .050), vec3(.30, .34, .40), smoothstep(.55, .95, t_)), fo * .88); N = normalize(N + vec3(t_ - .5, 0., n2.b - .5) * fo * .8); rock *= 1. - fo * .6; }
  vec3 A = mix(snow, stone, rock); float gl = 0.;
  if (far < 60. && wall < .5 && abs(vP.x) < 27. && abs(vP.z) < 20.) { /* his own prints: the same picture that the village keeps them in */
    vec2 du = (vP.xz - uRect.xy) * uRect.zw; float ty = uTx * uRect.w / uRect.z, px = texture2D(uDecal, du + vec2(uTx, 0.)).g - texture2D(uDecal, du - vec2(uTx, 0.)).g, pz = texture2D(uDecal, du + vec2(0., ty)).g - texture2D(uDecal, du - vec2(0., ty)).g, dp = texture2D(uDecal, du).g * smoothstep(9., 4., abs(vP.y)); N = normalize(N + vec3(px, 0., pz) * 1.5 * smoothstep(60., 20., far)); ao *= 1. - .45 * min(dp, 1.); }
  A *= mix(1., .80 + .16 * n2.g, vM.r * (1. - rock)); /* trodden */
  if (abs(vP.x) < 15. && vP.z > -7. && vP.z < 6. && vP.y > -7.) { vec4 s = uShM * vec4(vP + N * .04, 1.); sh = shade_(vP + N * .04, .0022, 1.4); }
  for (int i = 0; i < 3; i++) if (uHB[i].w > 0.) { vec2 d = vP.xz - uHB[i].xy; float q = dot(d, d) / (uHB[i].z * uHB[i].z); if (q < 1.) ao *= 1. - uHB[i].w * (1. - q) * (1. - q); }
  vec3 c = hLit(vP, N, A, ao * mix(1., .80 + .30 * n1.b, 1. - rock), sh);
  if (vP.y < -46. && distance(vP.xz, uHV.xy) < 40.) { float w = 0.; for (int i = 0; i < 11; i++) { vec2 d = (vP.xz - uHG[i].xy); float q = dot(d, d) / (uHG[i].z * uHG[i].z); w += uHG[i].w * exp(-q * 3.2); } w *= .30 + .45 * n2.g + .3 * n1.b; c += A * mix(vec3(1.10, .46, .14), vec3(1.25, .72, .32), min(w, 1.)) * w / (1. + .7 * w) * .30; }
  /* crystals that flash as the head moves; a cold shine where the sheet turns away */
  if (close_ > .02) { float r = texture2D(uNoise, vP.xz * 2.9).r, sp = smoothstep(.93, .985, r) * smoothstep(.80, 1., fract(r * 97. + dot(E, vec3(17., 11., 23.)))) * close_ * (1. - rock); c += sp * (uHMoon * 5. * sh + uHSun * 1.6 * uHT.z * sh + uHAmb * 2.); }
  c += (uHAmb + uHGlow) * pow(1. - max(dot(N, E), 0.), 4.) * .22 * (1. - rock) * ao; if (ice > 0.) { vec3 R = reflect(-E, N); float s = max(dot(R.xz / (length(R.xz) + .001), normalize(HS.xz)), 0.); c += ice * mix(uHHz, uHHs, s * s) * .55 * pow(1. - max(E.y, 0.), 1.5); }
  gl_FragColor = vec4(hAir(c, vP), 1.); }` }); m.name = 'home land'; m.userData.vr = { grow: false, near: false }; return m;
  };

  /* --- the sky of the last hour --- */
  H.skyMat = () => {
    const m = new T.ShaderMaterial({ uniforms: { ...H.u, uHS1: { value: H.disc = new T.Vector4(0, 0, 0, 0) } }, vertexShader: 'varying highp vec3 vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying highp vec3 vD; ${H.LIGHT} uniform vec4 uHS1;
float h1(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
/* every star has its own hour: the small ones go first, one after the other */
vec3 stars(vec2 q, float cell, float seed, float px, float gone) { vec2 c = floor(q * cell), f = fract(q * cell) - .5; float r = h1(c + seed); vec2 o = (vec2(h1(c + seed + 7.7), h1(c + seed + 3.1)) - .5) * .7; float b = pow(r, 14.) * 1.6 + step(.86, r) * .22, d = length(f - o) / cell, w = max(.0008 + b * .0006, px * .8), t = .80 + .20 * sin(uTime * (1.3 + 3. * h1(c + 9.)) + r * 90.), last = clamp(b * .52 + h1(c + seed + 5.) * .34, 0., 1.); float a = exp(-d * d / (w * w)) * b * t * min(1., .0016 / w + .25) * smoothstep(gone - .02, gone + .05, last); return a * mix(vec3(1., .82, .62), vec3(.72, .84, 1.), h1(c + seed + 1.3)); }
void main(){ vec3 d = normalize(vD); float e = d.y, D = uHT.y, s = dot(normalize(d.xz + 1e-5), normalize(HS.xz)), s1 = s * .5 + .5, s2 = s1 * s1, s8 = s2 * s2; s8 *= s8;
  vec3 zen = mix(vec3(.0016, .0036, .0135), vec3(.050, .098, .235), D * D), hor = mix(vec3(.010, .020, .052), vec3(.215, .215, .335), D); float u = clamp(e * 1.7, 0., 1.); vec3 c = mix(hor, zen, pow(u, .55));
  /* away from the sun the shadow of the earth goes down, with a rose belt over it */ float away_ = 1. - s1; c += vec3(.150, .058, .082) * D * D * away_ * exp(-pow((e - .13) * 9., 2.)); c *= 1. - .30 * D * away_ * smoothstep(.10, .0, e);
  /* over one ridge: first a line of rose, then gold, and it climbs */
  float lo = max(e, 0.), g0 = exp(-lo * mix(34., 9., D)), g1 = exp(-lo * mix(16., 4.2, D)), dn = mix(.10, 1., D); c += vec3(.95, .24, .115) * g0 * s8 * dn * 1.0 + vec3(.98, .52, .17) * g1 * s8 * s2 * D * .95 + vec3(.34, .30, .27) * exp(-lo * 2.6) * s2 * s2 * D * D * .72;
  /* thin clouds, lit from below */
  vec2 cq = d.xz / (lo + .10); float cl = texture2D(uNoise, cq * vec2(.050, .021) + vec2(uTime * .0004, .3)).g * .60 + texture2D(uNoise, cq * vec2(.137, .041) + .5).b * .40; cl = smoothstep(.50, .74, cl) * smoothstep(.015, .10, e) * smoothstep(.72, .30, e); vec3 lit_ = mix(vec3(.020, .030, .062), vec3(.30, .23, .30), D) + (vec3(1.05, .33, .17) * s8 + vec3(.50, .16, .15) * s2) * D * exp(-lo * 2.2) * 1.1; c = mix(c, lit_, cl * mix(.42, .72, D));
  float gone = D * 1.28 - .06, st = smoothstep(.015, .16, e) * (1. - cl * .8); if (gone < 1. && st > .01) { vec3 b = abs(d), w = fwidth(d); float m = max(b.x, max(b.y, b.z)), px = max(w.x, max(w.y, w.z)) / m; vec2 q = b.z >= m ? vec2(d.z < 0. ? d.x : -d.x, d.y) / m + (d.z < 0. ? 0. : 7.3) : b.x >= m ? vec2(d.x > 0. ? d.z : -d.z, d.y) / m + (d.x > 0. ? 17.1 : 31.7) : d.xz / m + 43.9; float k = 1. - s2 * s2 * D; c += (stars(q, 13., 0., px, gone) * 1.7 + stars(q + .37, 29., 40., px, gone + .10) * 1.1 + stars(q + 1.7, 61., 90., px, gone + .22) * .8) * st * k; }
  /* the morning star stands over the place where the sun will come, and is the last to go */ { vec3 M = normalize(vec3(.70, .30, .62)); float a = length(d - M), t = .85 + .15 * sin(uTime * 2.7); c += vec3(.95, .97, 1.) * (exp(-a * a / .0000090) * 1.6 + exp(-a / .0055) * .10) * t * smoothstep(1.02, .80, D); }
  /* the old moon goes down in the west */ { vec3 M = normalize(vec3(-.86, .235, .42)), mx = normalize(cross(vec3(0., 1., 0.), M)), my = cross(M, mx); vec2 q = vec2(dot(d, mx), dot(d, my)) / .036; float r = length(q), md = max(dot(d, M), 0.), aa = length(fwidth(q)) * .8, disc = 1. - smoothstep(1. - aa, 1. + aa, r); c += (vec3(.17, .235, .42) * pow(md, 160.) + vec3(.030, .048, .105) * pow(md, 11.)) * (1. - D * .9); if (disc > 0.) { float z = sqrt(max(1. - r * r, 0.)), sea = texture2D(uNoise, q * .19 + .21).g * .7 + texture2D(uNoise, q * .5 + .6).b * .3; vec3 mc = mix(vec3(1.02, 1., .92), vec3(.62, .66, .72), smoothstep(.44, .6, sea) * .8) * (.66 + .34 * z) * smoothstep(-1.05, .55, q.x * .8 - q.y * .6 + .95); c = mix(c, mix(mc * 1.05, c + mc * .28, smoothstep(.2, 1., D)), disc * (1. - cl * .6)); } }
  /* the sun itself */ if (uHS1.w > 0.) { float a = acos(clamp(dot(d, uHS1.xyz), -1., 1.)); c += (vec3(1.5, .80, .34) * exp(-a * 16.) + vec3(.62, .30, .13) * exp(-a * 4.6)) * uHS1.w; c = mix(c, vec3(3.4, 2.6, 1.55), smoothstep(.0205, .0185, a) * min(1., uHS1.w * 2.)); }
  c = mix(c, mix(uHHz, uHHs, s8), smoothstep(.02, -.05, e)); gl_FragColor = vec4(c, 1.); }` }); m.name = 'home sky'; m.side = T.DoubleSide; m.userData.vr = { cut: false }; return m;
  };

  /* --- the hour itself. t: seconds since the picture opened. After a minute the peaks burn, a little later the sun is there; then it stays morning --- */
  H.rim = 0; H.horizon = () => { let b = -1; const l = Math.hypot(H.SUN.x, H.SUN.z); for (let q = -2; q <= 2; q++) { const a = Math.atan2(H.SUN.x, H.SUN.z) + q * .006; let m = -1; for (let r = 90; r < 1230; r *= 1.02) m = Math.max(m, (H.at(S(a) * r, C(a) * r) - 2.35) / r); b = q === -2 ? m : Math.min(b, m); } return H.rim = Math.atan(b); };
  const put = (v, a, b, k) => v.set(mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k));
  H.lightAt = t => {
    const D = H.day = .05 + .95 * sstep(-4, 76, t), n = 1 - D, u = H.u, d2 = Math.pow(D, 1.35), sun = sstep(33, 50, t), low = t < 52 ? mix(190, 64, sstep(33, 52, t)) : t < 77 ? mix(64, -9, sstep(48, 77, t)) : mix(-9, -64, sstep(77, 190, t)), up = sstep(70, 86, t);
    u.uHT.value.set(t, D, sun, low); put(u.uHMoon.value, [0, 0, 0], [.105, .165, .30], Math.pow(n, 1.15)); put(u.uHAmb.value, [.0175, .028, .064], [.165, .195, .325], d2); put(u.uHGlow.value, [.022, .010, .013], [.60, .285, .185], d2); put(u.uHSun.value, [1.25, .36, .17], [1.75, 1.02, .56], sstep(45, 95, t));
    put(u.uHHz.value, [.0105, .020, .050], [.215, .218, .335], D); put(u.uHHs.value, [.050, .026, .040], [.86, .47, .29], d2); const m = u.uHMist.value; m.x = mix(.020, .40, d2); m.y = mix(.033, .345, d2); m.z = mix(.070, .43, d2); m.w = .085;
    if (H.disc) { const e = H.rim + mix(-.030, .0125, sstep(66, 92, t)), l = Math.hypot(H.SUN.x, H.SUN.z); H.disc.set(H.SUN.x / l * C(e), S(e), H.SUN.z / l * C(e), up * .9 + .12 * sstep(50, 70, t)); } return D; };
}
