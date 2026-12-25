/* ---------- The yard, part one: the night round a house, and the light that falls into it ----------
   In god mode an open house stands before the giant like a doll's house. The painted set ends a few steps outside its walls. Here is
   what lies beyond: snow with a swept path, the house's outer walls and what is left of its roof (yard_body.js), what the people who
   live there keep before the door (yard_own.js), firs, neighbours and the village square further off (yard_far.js).
   Nothing here is a real light. The hearth, the two lanterns and the lamps by the door are the room's own (kn/rooms2.js); how much of
   them comes out over the walls is worked out for every corner, and what stands in the way was pressed flat along the rays once, while
   the page was packing. Only on a strong computer. Room measures: x across, z toward the open front, floor at 0, snow at about -.7. */
const VkY = {
  of: new Map(), cur: null, forced: null, RECT: [-22, -16, 44], ST: .25, G0: -.72, dark: .86, ground: null, mats: {}, rt: null,
  M: V(-.245, .43, -.92).normalize(),   /* the way to the moon that stands in the sky (30_kn.js, part C) */
  rich() { return !!(VR.tier && VR.tier.id === 'high'); },
  u: {
    uYH: { value: new T.Vector4(8.75, 9.1, 0, 1) },   /* inner and outer half of the width, the chimney's middle and half its width */
    uYF: { value: new T.Vector4() }, uYL: { value: [0, 1, 2].map(() => new T.Vector4()) }, uYD: { value: new T.Vector2(1, 1) }, uYK: { value: new T.Vector4() }, uYC: { value: [0, 1, 2, 3].map(() => new T.Vector4()) },   /* hearth, lanterns and tree, lamps by the door, Krampus, candles and embers in the yard */
    uYHt: { value: null }, uYN: { value: null }, uYV: { value: null }, uYR: { value: new T.Vector4(-22, -16, 1 / 44, 1 / 44) },
    uYT: { value: new T.Vector4() }, uYTh: { value: new T.Vector4() },   /* the toy railway: middle, size, height, and how it rises and falls */
    uYFoot: { value: new T.Color() }, uYMoon: { value: V(.135, .205, .365) }, uYAt: { value: Array.from({ length: 24 }, () => new T.Vector4(0, 0, 0, 0)) }, uYGl: { value: Array.from({ length: 24 }, () => new T.Vector2(0, 0)) }
  },
  sky: { value: new T.Vector4(0, 0, 0, 1) },   /* the sky's own idea of how dark it is: the set of a room is painted and stays as it is */

  /* --- light, for the corners of everything --- */
  LIGHT: `uniform vec4 uYH, uYF, uYL[3], uYK, uYC[4]; uniform vec2 uYD; uniform float uTime;
const vec3 YM = vec3(-.23456, .41168, -.88081);
/* how high a side wall stands at z, with its snow */
float yWall(float z) { return z < -1.2 ? 4.74 : z < 4.8 ? mix(4.74, 1.0, (z + 1.2) / 6.) : .86; }
/* the moon past gable, roof edge, chimney and side walls. The farther behind, the softer */
float yMoonAt(vec3 P) { float s = 1.;
  { float t = (-6.2 - P.z) / YM.z; if (t > .02) { vec2 h = P.xy + YM.xy * t; float e = .04 + .024 * t, r = 4.95 + 3.4 * (1. - abs(h.x) / uYH.y); s = 1. - max(smoothstep(-e, e, r - h.y) * smoothstep(-e, e, uYH.y + .1 - abs(h.x)), smoothstep(-e, e, uYH.w - abs(h.x - uYH.z)) * smoothstep(-e, e, 10.1 - h.y)); } }
  { float t = (-4.4 - P.z) / YM.z; if (t > .02) { vec2 h = P.xy + YM.xy * t; float e = .04 + .024 * t, r = 5.0 + 3.4 * (1. - abs(h.x) / uYH.y); s *= 1. - smoothstep(-e, e, r - h.y) * smoothstep(-e, e, h.y - r + .8) * smoothstep(-e, e, uYH.y + .8 - abs(h.x)); } }
  for (int i = 0; i < 2; i++) { float t = ((i == 0 ? uYH.x + .17 : -uYH.x - .17) - P.x) / YM.x; if (t > .15) { vec2 h = P.yz + YM.yz * t; float e = .04 + .024 * t; s *= 1. - smoothstep(-e, e, yWall(h.y) - h.x) * smoothstep(-e, e, 6.25 - abs(h.y)); } }
  return s; }
/* what comes from L inside the house to P outside: over the kerb, through the door, over the low part of the side walls */
float yOut(vec3 P, vec3 L) { float s = 1.; vec3 d = P - L; if (P.z < -6.12) return 0.;
  if (P.z > 6.) { float t = (6. - L.z) / d.z, x = L.x + d.x * t, y = L.y + d.y * t; s *= smoothstep(-.15, .45, y - .28 * smoothstep(1.5, 1.75, abs(x))); }
  float g = P.x < 0. ? -1. : 1., t = (uYH.x + .1 - L.x * g) / max(d.x * g, .001); if (t < 1. && t > 0.) { float z = L.z + d.z * t, y = L.y + d.y * t; if (z < 6.1) s *= smoothstep(-.42, .30, y - yWall(z)); }
  return s; }
/* his own shadow, thrown out over the snow when he passes a lamp */
float yHim(vec3 P, vec3 L) { if (uYK.w < .1) return 1.; vec2 d = P.xz - L.xz, k = uYK.xy - L.xz; float t = dot(k, d) / (dot(d, d) + .001); if (t < .03 || t > .99) return 1.; float w = length(k - d * t), y = mix(L.y, P.y, t), e = .06 + .30 * (1. - t); return 1. - .82 * smoothstep(uYK.z + e, uYK.z - e, w) * smoothstep(uYK.w + e, uYK.w - e, y); }
/* xyz: the way to the light times its strength, w: its strength. f hearth, l lanterns, d the lamps by the door */
void yWarm(vec3 P, out vec4 f, out vec4 l, out vec4 d) { f = l = d = vec4(0.);
  { vec3 e = uYF.xyz - P; float q = dot(e, e); f = vec4(e / sqrt(q + .01), 1.) * uYF.w * .36 / (1. + .0060 * q + .000012 * q * q) * yOut(P, uYF.xyz) * yHim(P, uYF.xyz); }
  for (int i = 0; i < 3; i++) { if (uYL[i].w <= 0.) continue; vec3 e = uYL[i].xyz - P; float q = dot(e, e); l += vec4(e / sqrt(q + .01), 1.) * uYL[i].w * .36 / (1. + .0085 * q + .000030 * q * q) * yOut(P, uYL[i].xyz) * yHim(P, uYL[i].xyz); }
  for (int i = 0; i < 2; i++) { vec3 e = vec3(i == 0 ? -1.75 : 1.75, 1.06, 6.40) - P; float q = dot(e, e); d += vec4(e / sqrt(q + .01), 1.) * (i == 0 ? uYD.x : uYD.y) * 1.5 / (1. + 1.15 * q); }
  for (int i = 0; i < 4; i++) { if (uYC[i].w <= 0.) continue; vec3 e = uYC[i].xyz - P; float q = dot(e, e); d += vec4(e / sqrt(q + .01), 1.) * uYC[i].w / (1. + 1.7 * q); } }
`,
  FRAG: `uniform vec3 uYFoot, uYMoon; const vec3 YF = vec3(1.95, .74, .20), YL = vec3(1.62, .88, .36);
const vec3 YM = vec3(-.23456, .41168, -.88081);
float yIrr(vec4 v, vec3 N, float w) { return max(dot(N, v.xyz) + w * v.w, 0.) / (1. + w); }
float ySh(vec4 v, vec3 N, vec3 E, float p) { float l = length(v.xyz); return l < .001 ? 0. : l * pow(max(dot(N, normalize(v.xyz / l + E)), 0.), p); }
/* snow in lamp light stays snow: cream to soft gold where it is bright, blue-grey where the light runs out (as in kn/night.js) */
vec3 ySnow(vec3 c, float k) { float l = dot(c, vec3(.30, .59, .11)), b = smoothstep(.012, .26, l); return mix(c, l * mix(vec3(.95, .95, 1.02), vec3(1.36, .98, .54), b) * (1. + .15 * b), k * mix(.80, .66, b)); }
/* the far things sink into the night's haze */
vec3 yHaze(vec3 c, float far, float glow) { float f = 1. - exp(-max(far - 15., 0.) * .0135); return mix(c, uYFoot * 1.12 + vec3(.05, .028, .011) * glow, f); }
`,

  /* --- the lie of the land --- */
  far(x, z) { const r = Math.hypot(x, z - 3), n1 = vnoise(x * .055 + 40, z * .055 + 12), n2 = vnoise(x * .17 + 11, z * .17 + 90), n3 = vnoise(x * .019 + 63, z * .019 + 17), up = sstep(8, 95, -z);   /* behind the house the land climbs, so that the giant sees over the gable what lies there */
    return this.G0 + sstep(22, 60, r) * ((n1 - .42) * 2.2 + (n2 - .5) * .7) + up * 8.5 + sstep(60, 210, r) * (2 + 17 * n3) * mix(.55, 1, sstep(-40, 30, -z)); },
  /* one house's own snow: drifts along the walls, the swept path, heaps beside it, a hollow or a mound where something stands. It runs out to nothing at the rim of its square */
  own(Y, x, z) {
    const [x0, z0, w] = this.RECT, e = sstep(0, 5, Math.min(x - x0, x0 + w - x, z - z0, z0 + w - z)); if (e <= 0) return 0; const i = Y.R.idx * 7.3, d = Math.hypot(Math.max(Math.abs(x) - Y.XE, 0), Math.max(Math.abs(z) - 6.45, 0)), p = this.lane(Y, x, z);
    let y = (fbm(x * .21 + i, z * .21 + 5, 3) - .44) * .62 * sstep(.4, 6, d) + (fbm(x * .95 + i, z * .95 + 3, 2) - .37) * .13, front = z > 6.2 ? 1 - .92 * sstep(4.4, 2.5, Math.abs(x)) : 1; y += .40 * Math.exp(-d * d / .8) * (.35 + fbm(x * .7 + i, z * .7, 2)) * front;
    y = mix(y, -.075 + (fbm(x * 2.1, z * 2.1 + i, 2) - .37) * .05, p.on); y += .19 * Math.exp(-Math.pow((p.d - p.w - .44) / .30, 2)) * sstep(7.6, 8.8, z) * (.45 + fbm(x * 1.3 + 9, z * 1.3 + i, 2)) * e; for (const [a, b, r, k] of Y.dents) { const q = ((x - a) ** 2 + (z - b) ** 2) / (r * r); if (q < 7) y += k * Math.exp(-q); } if (Y.track) { const k = Y.track, X = (x - k.c[0]) / 1.35, Z = z - k.c[1], w = sstep(.75, .34, Math.abs(Math.hypot(X, Z) - k.c[2])); if (w > 0) y = mix(y, this.level_(k, Math.atan2(Z, X)) - this.far(x, z), w); } return y * e;
  },
  /* how high the toy railway lies at angle a */
  level_(k, a) { return k.c[3] + k.h[0] * Math.cos(a) + k.h[1] * Math.sin(a) + k.h[2] * Math.cos(a * 2) + k.h[3] * Math.sin(a * 2); },
  lane(Y, x, z) { const c = Y.bend * 4.6 * sstep(9.5, 27, z) + .22 * Math.sin(z * .55 + Y.R.idx), w = 1.22 - .25 * sstep(9, 22, z) + .10 * Math.sin(z * 1.7 + x), d = Math.abs(x - c); return { c, w, d, on: z > 6.4 ? sstep(w + .30, w - .16, d) : 0 }; },
  h(Y, x, z) { const X = this.GX, Z = this.GZ, at = (L, v) => { let a = 0, b = L.length - 1; while (b - a > 1) { const m = a + b >> 1; L[m] <= v ? a = m : b = m; } return a; }, i = at(X, x), j = at(Z, z), y = (a, b) => this.far(X[a], Z[b]) + this.own(Y, X[a], Z[b]), u = clamp((x - X[i]) / (X[i + 1] - X[i])), v = clamp((z - Z[j]) / (Z[j + 1] - Z[j])); return u + v < 1 ? y(i, j) * (1 - u - v) + y(i + 1, j) * u + y(i, j + 1) * v : y(i + 1, j + 1) * (u + v - 1) + y(i, j + 1) * (1 - u) + y(i + 1, j) * (1 - v); },

  /* the ground: fine squares near the house, wider and wider ones out to the hills. The same for all houses; each lays its own snow over it */
  field() {
    const [x0, z0, w] = this.RECT, line = (a, b, steps) => { const L = [a]; for (const [to, s] of steps) while (L[L.length - 1] < to - 1e-6) L.push(L[L.length - 1] + s); let s = 2, lo = a, hi = b; while (hi < 350) { s *= 1.36; lo -= s; hi += s; L.unshift(lo); L.push(hi); } return L; }, X = this.GX = line(x0, x0 + w, [[-12, 2], [-5, 1], [5, .5], [12, 1], [22, 2]]), Z = this.GZ = line(z0, z0 + w, [[-8, 2], [6, 1], [13, .5], [20, 1], [28, 2]]), n = X.length, m = Z.length, P = new Float32Array(n * m * 3), N = new Float32Array(n * m * 3), I = new Uint32Array((n - 1) * (m - 1) * 6);
    for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < n; i++, k += 3) { P[k] = X[i]; P[k + 1] = this.far(X[i], Z[j]); P[k + 2] = Z[j]; }
    for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < n; i++, k += 3) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(m - 1, j + 1); _n.set((P[(j * n + a) * 3 + 1] - P[(j * n + b) * 3 + 1]) / (X[b] - X[a]), 1, (P[(c * n + i) * 3 + 1] - P[(d * n + i) * 3 + 1]) / (Z[d] - Z[c])).normalize(); N[k] = _n.x; N[k + 1] = _n.y; N[k + 2] = _n.z; }
    for (let j = 0, k = 0; j + 1 < m; j++) for (let i = 0; i + 1 < n; i++) { if (Math.abs(X[i] + X[i + 1]) < 14 && Z[j] > -5.5 && Z[j + 1] < 5.5) continue; /* under the floor */ const a = j * n + i, b = a + 1, c = a + n, d = c + 1; I[k++] = a; I[k++] = c; I[k++] = b; I[k++] = b; I[k++] = c; I[k++] = d; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); let q = I.length; while (q && !I[q - 1] && !I[q - 2] && !I[q - 3]) q -= 3; g.setIndex(new T.BufferAttribute(I.slice(0, q), 1)); return g;
  },
  groundMat() {
    const m = new T.ShaderMaterial({ uniforms: { ...this.u, uTime: U.uTime, uNoise: U.uNoise }, vertexShader: `${this.LIGHT} uniform vec4 uYR, uYAt[24]; uniform vec2 uYGl[24]; uniform highp sampler2D uYHt; varying highp vec3 vP; varying vec3 vN, vG; varying vec4 vF, vL, vD;
void main(){ vec3 p = position; vec2 q = (p.xz - uYR.xy) * uYR.zw, e = min(q, 1. - q); if (min(e.x, e.y) > 0.) { vec2 s = vec2(textureSize(uYHt, 0)); p.y += textureLod(uYHt, (q * (s - 1.) + .5) / s, 0.).r; } vP = p; vN = normal; yWarm(p + vec3(0., .02, 0.), vF, vL, vD);
  /* the pools of light before the neighbours' windows and round the lamps of the square */
  vG = vec3(0.); if (dot(p.xz, p.xz) > 200.) for (int i = 0; i < 24; i++) { if (uYGl[i].x <= 0.) continue; vec2 d = p.xz - uYAt[i].xy - vec2(sin(uYAt[i].z), cos(uYAt[i].z)) * uYGl[i].y; vG += vec3(1.5, .80, .30) * uYGl[i].x / (1. + dot(d, d) * .085) * smoothstep(400., 100., dot(d, d)); }
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, fragmentShader: `${this.FRAG} varying highp vec3 vP; varying vec3 vN, vG; varying vec4 vF, vL, vD; uniform sampler2D uNoise, uYN, uYV; uniform vec4 uYR;
void main(){ vec2 q_ = (vP.xz - uYR.xy) * uYR.zw, e_ = min(q_, 1. - q_); float vIn = smoothstep(0., .09, min(e_.x, e_.y)); vec3 to = cameraPosition - vP; float far = length(to); vec3 E = to / far, N = normalize(vN), g1 = texture2D(uNoise, vP.xz * .23).rgb, g2 = texture2D(uNoise, vP.xz * 1.7).rgb; float near_ = 1. - smoothstep(9., 34., far), pk = 0.; vec4 s4 = vec4(1.);
  if (vIn > 0.) { vec2 q = (vP.xz - uYR.xy) * uYR.zw; vec4 n4 = texture2D(uYN, q); vec2 xz = n4.rg * 2.0078 - 1.0039; N = normalize(mix(N, vec3(xz.x, sqrt(max(1. - dot(xz, xz), .02)), xz.y), vIn)); pk = n4.b * vIn; s4 = mix(s4, texture2D(uYV, q), vIn); s4.a *= mix(1., n4.a, vIn); }
  N = normalize(N + vec3(g1.g - .5, 0., g1.b - .5) * .15 + vec3(g2.g - .5, 0., g2.b - .5) * mix(.04, .085 + .25 * pk, near_));
  /* fresh snow, and what boots and the broom have left of it: grey, hard, a little gravel in it */
  vec3 A = mix(vec3(.80, .84, .93), vec3(.50, .51, .56) * (.72 + .56 * g2.g), pk * .72); A *= mix(1., .50, pk * smoothstep(.57, .68, g2.b));
  float ml = max(dot(N, YM), 0.); vec3 c = A * uYMoon * (ml * s4.r + .165 * (.55 + .45 * N.y) * s4.a);
  vec3 w = 3.3 * (YF * yIrr(vF, N, .10) * s4.g + YL * yIrr(vL, N, .10) * s4.b) + 1.25 * YL * yIrr(vD, N, .12); c += ySnow(A * w * mix(.72, 1., s4.a), 1. - .55 * pk) + ySnow(A * vG * (.6 + .4 * N.y) * .16, .8);
  /* crystals that flash as the head moves, wet shine where it is trodden */
  if (near_ > .02) { float r = texture2D(uNoise, vP.xz * 2.9).r, sp = smoothstep(.93, .985, r) * smoothstep(.80, 1., fract(r * 97. + dot(E, vec3(17., 11., 23.)))) * near_ * (1. - pk); c += sp * (uYMoon * 2.2 * s4.r + YL * (vL.w * s4.b + vD.w) * .8); }
  c += pk * (YF * ySh(vF, N, E, 26.) * s4.g + YL * (ySh(vL, N, E, 26.) * s4.b + ySh(vD, N, E, 26.))) * .30; c += vec3(.35, .5, .85) * uYMoon * pow(1. - max(dot(N, E), 0.), 4.) * .10 * s4.r;
  gl_FragColor = vec4(yHaze(c, far, dot(vG, vec3(.4))), 1.); }` });
    m.name = 'yard ground'; m.userData.vr = { grow: false }; return m;
  },

  /* --- what is worked out once --- */
  /* the snow's shape: heights for the corners of the ground, and a finer picture of its slopes with every footprint in it */
  relief(Y) {
    const [x0, z0, w] = this.RECT, st = this.ST, n = Math.round(w / st) + 1, H = new Float32Array(n * n), GX = new Float32Array(n * n), GZ = new Float32Array(n * n), F = new Float32Array(n * n); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const x = x0 + i * st, z = z0 + j * st; H[k] = this.own(Y, x, z); F[k] = H[k] + this.far(x, z); }
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const a = i ? k - 1 : k, b = i < n - 1 ? k + 1 : k, c = j ? k - n : k, d = j < n - 1 ? k + n : k; GX[k] = (F[b] - F[a]) / ((b - a) * st); GZ[k] = (F[d] - F[c]) / ((d - c) / n * st); }
    const hf = new Uint16Array(n * n); for (let i = 0; i < hf.length; i++) hf[i] = T.DataUtils.toHalfFloat(H[i]); const ht = new T.DataTexture(hf, n, n, T.RedFormat, T.HalfFloatType); ht.minFilter = ht.magFilter = T.LinearFilter; ht.needsUpdate = true;
    const m = 1024, px = w / m, D = new Float32Array(m * m), W = new Float32Array(m * m); this.prints(Y, D, W, m, px);
    const B = new Uint8Array(m * m * 4), k = (n - 1) / m; for (let j = 0, o = 0; j < m; j++) { const v = (j + .5) * k, b = v | 0, fb = v - b, up = j ? -m : 0, dn = j < m - 1 ? m : 0; for (let i = 0; i < m; i++, o++) { const u = (i + .5) * k, a = u | 0, fa = u - a, q = b * n + a, A0 = (1 - fa) * (1 - fb), A1 = fa * (1 - fb), A2 = (1 - fa) * fb, A3 = fa * fb, l = i ? -1 : 0, r = i < m - 1 ? 1 : 0;
      const gx = GX[q] * A0 + GX[q + 1] * A1 + GX[q + n] * A2 + GX[q + n + 1] * A3 + (D[o + r] - D[o + l]) / ((r - l) * px), gz = GZ[q] * A0 + GZ[q + 1] * A1 + GZ[q + n] * A2 + GZ[q + n + 1] * A3 + (D[o + dn] - D[o + up]) / ((dn - up) / m * px), s = 127.5 / Math.sqrt(gx * gx + gz * gz + 1), p = o * 4; B[p] = 127.5 - gx * s; B[p + 1] = 127.5 - gz * s; B[p + 2] = Math.min(1, W[o]) * 255; B[p + 3] = Math.max(.5, Math.min(1, 1 + D[o] * 5)) * 255; } }
    const nt = new T.DataTexture(B, m, m); nt.minFilter = T.LinearMipmapLinearFilter; nt.magFilter = T.LinearFilter; nt.generateMipmaps = true; nt.anisotropy = 6; nt.needsUpdate = true; for (const t of [ht, nt]) { renderer.initTexture(t); t.image = { width: t.image.width, height: t.image.height, data: null }; } Y.ht = ht; Y.nt = nt;
  },
  /* boots, small boots, paws, hooves, birds, runners and the broom. Each: kind, x, z, where it points, how deep */
  prints(Y, D, W, m, px) {
    const [x0, z0] = this.RECT, dab = (x, z, a, l, w, dep, u, v, rim = .3) => { const c = Math.cos(a), s = Math.sin(a), X = x + s * u + c * v, Z = z + c * u - s * v, R_ = Math.max(l, w) * 1.5, i0 = Math.max(0, ((X - R_ - x0) / px) | 0), i1 = Math.min(m - 1, Math.ceil((X + R_ - x0) / px)), j0 = Math.max(0, ((Z - R_ - z0) / px) | 0), j1 = Math.min(m - 1, Math.ceil((Z + R_ - z0) / px)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = x0 + (i + .5) * px - X, dz = z0 + (j + .5) * px - Z, q = Math.hypot((dx * s + dz * c) / l, (dx * c - dz * s) / w); if (q > 1.5) continue; const o = j * m + i; D[o] += q < 1 ? -dep * (1 - q * q * q * q) : dep * rim * (1.5 - q) * 2 * (q - 1) * 4; if (q < 1.1) W[o] = Math.max(W[o], .30 * (1.1 - q)); } };
    const KIND = { boot: (x, z, a, d) => { dab(x, z, a, .12, .062, d, .06, 0); dab(x, z, a, .062, .052, d * 1.1, -.115, 0); }, kid: (x, z, a, d) => { dab(x, z, a, .082, .046, d, .04, 0); dab(x, z, a, .044, .038, d, -.08, 0); }, paw: (x, z, a, d) => { dab(x, z, a, .042, .045, d, -.02, 0); for (const e of [-.05, 0, .05]) dab(x, z, a, .022, .016, d, .045 - Math.abs(e) * .3, e, 0); }, hoof: (x, z, a, d) => { for (const e of [-1, 1]) dab(x, z, a + e * .10, .17, .066, d, .03, e * .078, .5); dab(x, z, a, .05, .10, d * .7, -.18, 0); }, bird: (x, z, a, d) => { for (const e of [-.5, 0, .5]) dab(x, z, a + e, .045, .009, d, .04, 0, 0); dab(x, z, a, .028, .008, d, -.03, 0, 0); }, line: (x, z, a, d) => dab(x, z, a, .16, .045, d, 0, 0, .5) };
    for (const [k, x, z, a, d] of Y.prints) KIND[k](x, z, a, d);
    /* the path itself: trodden, and swept in long arcs near the door */
    for (let j = 0, o = 0; j < m; j++) { const z = z0 + (j + .5) * px; for (let i = 0; i < m; i++, o++) { if (z < 6.3) continue; const x = x0 + (i + .5) * px, p = this.lane(Y, x, z); if (p.on <= 0) continue; const e = 1 - sstep(11.5, 15, z); W[o] = Math.max(W[o], p.on * (.62 + .38 * e) * (.55 + .75 * vnoise(x * 2.3 + 7, z * 2.3))); D[o] += .010 * p.on * (vnoise(x * 6.1, z * 6.1) - .5) * 2; if (e > 0) { const q = Math.floor(z / 1.15), f = q % 2 ? 1 : -1, r = Math.hypot(x - p.c - f * 1.5, z - (q + .2) * 1.15); D[o] += .0042 * e * p.on * sstep(.42, .62, vnoise(x * .9 + 3, z * .9)) * Math.sin(r * 58 + 9 * vnoise(x * 1.3, z * 1.3)); } } }
  },
  /* every thing's shadow on the snow. For each lamp, and for the moon from a few places of its disc, the whole yard is pressed flat along
     the rays into one tile of a sheet; then the tiles are added up. Red: moon, green: hearth, blue: lanterns, alpha: open sky */
  shade(Y, geo) {
    const r = renderer, TX_ = 5, TY_ = 4, S_ = 512, [x0, z0, w] = this.RECT; if (!this.sheet) {
      this.sheet = new T.WebGLRenderTarget(TX_ * S_, TY_ * S_, { depthBuffer: false, format: T.RedFormat, type: T.UnsignedByteType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); this.sheet.scissorTest = true; this.flat = new T.ShaderMaterial({ side: T.DoubleSide, depthTest: false, depthWrite: false, uniforms: { uS: { value: new T.Vector4() }, uR: this.u.uYR, uG: { value: this.G0 } }, vertexShader: `attribute vec4 aK; uniform vec4 uS, uR; uniform float uG; void main(){ if (aK.z > 253.5) { gl_Position = vec4(3., 3., 0., 1.); return; } vec3 p = position;
#ifdef USE_INSTANCING
  p = (instanceMatrix * vec4(p, 1.)).xyz;
#endif
  p.y = max(p.y, uG); float w = 1.; vec2 q; if (uS.w > .5) { w = uS.y - p.y; q = uS.xz * w + (p.xz - uS.xz) * (uS.y - uG); } else q = p.xz - uS.xz / uS.y * (p.y - uG); gl_Position = vec4((q - uR.xy * w) * uR.zw * 2. - w, 0., w); }`, fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }' });
      this.flatM = new T.Mesh(geo, this.flat); this.flatM.frustumCulled = false; this.flatS = new T.Scene(); this.flatS.matrixWorldAutoUpdate = false; this.flatS.add(this.flatM); this.cam = new T.Camera();
      this.sum = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uS: { value: this.sheet.texture } }, vertexShader: 'varying vec2 vU; void main(){ vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 vU; uniform sampler2D uS; float t(int i, float o) { float a = float(i) * 2.4 + o; vec2 q = clamp(vU + vec2(cos(a), sin(a)) * (o + 1.) * .00075, .001, .999); return texture2D(uS, (q + vec2(float(i % ${TX_}), float(i / ${TX_}))) / vec2(${TX_}., ${TY_}.)).r; } float u(int i) { return (t(i, 0.) + t(i, 1.)) * .5; }
void main(){ vec4 o = vec4(0.); for (int i = 0; i < 6; i++) o.r += u(i) / 6.; for (int i = 6; i < 10; i++) o.g += u(i) / 4.; for (int i = 10; i < 16; i++) o.b += u(i) / 6.; for (int i = 16; i < 20; i++) o.a += u(i) / 4.; gl_FragColor = 1. - o * vec4(1., .94, .94, .62); }` }); this.sumS = new T.Scene(); this.sumS.matrixWorldAutoUpdate = false; const q = new T.Mesh(new T.PlaneGeometry(2, 2), this.sum); q.frustumCulled = false; this.sumS.add(q); }
    const L = [], M_ = this.M, X_ = V(0, 1, 0).cross(M_).normalize(), Y_ = M_.clone().cross(X_); for (let i = 0; i < 6; i++) { const a = i * 2.4, k = Math.sqrt((i + .5) / 6) * .045, d = M_.clone().addScaledVector(X_, Math.cos(a) * k).addScaledVector(Y_, Math.sin(a) * k); L.push([d.x, d.y, d.z, 0]); }
    const f = Y.lights.fire; for (const [a, b] of [[-1.3, -.2], [-.4, .3], [.5, -.1], [1.4, .2]]) L.push([f[0] + a, f[1] + b, f[2], 1]); for (let i = 0; i < 6; i++) { const q = Y.lights.lamps[i % 2] || Y.lights.lamps[0] || f, a = i * 2.1; L.push([q[0] + Math.cos(a) * .16, q[1] + Math.sin(a * 1.7) * .08, q[2] + Math.sin(a) * .16, 1]); } for (const [a, b] of [[1, .4], [-1, -.4], [.4, -1], [-.4, 1]]) L.push([a * .9, 1, b * .9, 0]);
    const was = r.getRenderTarget(), ac = r.autoClear, xr = r.xr.enabled, al = r.getClearAlpha(); r.getClearColor(_c); const col = _c.clone(); r.xr.enabled = false; r.autoClear = false; r.setClearColor(0, 0); this.flatM.geometry = geo; const trees = this.firs && Y.firs && Y.firs.length ? this.firs(Y.firs, this.flat) : null; if (trees) this.flatS.add(trees); const s = this.sheet; s.viewport.set(0, 0, TX_ * S_, TY_ * S_); s.scissor.copy(s.viewport); r.setRenderTarget(s); r.clear();
    L.forEach((q, i) => { s.viewport.set((i % TX_) * S_, Math.floor(i / TX_) * S_, S_, S_); s.scissor.copy(s.viewport); this.flat.uniforms.uS.value.set(...q); r.setRenderTarget(s); r.render(this.flatS, this.cam); });
    const o = Y.vt = new T.WebGLRenderTarget(S_, S_, { depthBuffer: false, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true }); o.texture.anisotropy = 4; r.setRenderTarget(o); r.render(this.sumS, this.cam); if (trees) { trees.removeFromParent(); trees.dispose(); } r.setRenderTarget(was); r.autoClear = ac; r.xr.enabled = xr; r.setClearColor(col, al);
  },

  /* --- which house is in view, and what burns in it --- */
  tick() {
    const ok = this.forced === null ? VR.persp !== 'first' : this.forced, r = ok && Stage.cur !== village && this.of.has(Stage.cur) ? Stage.cur : null, u = this.u; if (r !== this.cur || this.persp !== VR.persp) { this.persp = VR.persp; if (this.cur) { const Y = this.of.get(this.cur); Y.grp.visible = false; for (const q of Y.set) q[0].setIndex(q[1]); } this.cur = r; if (r) this.enter(r); this.ground.visible = !!r; if (this.see) this.see(!!r); } if (!r) return;
    const t = U.uTime.value, n = Math.sin, F = VkR2.u.uR2F.value, L = VkR2.u.uR2L.value, Y = this.of.get(r), f = Y.lights.fire, C = u.uYC.value, e = VR.me.eye; u.uYF.value.set(f[0], f[1], f[2], (F[0].w + F[1].w) * .66); for (let i = 0; i < 3; i++) u.uYL.value[i].copy(L[i]); u.uYL.value[2].w *= .8;
    /* the lanterns by the door burn until somebody breaks them */
    let k = 0, a = 0, b = 0; for (let i = 0; i < r.things.length; i++) { const q = r.things[i]; if (q.k !== 'doorpost') continue; if (k++) b = q.dead ? 0 : 1; else a = q.dead ? 0 : 1; } u.uYD.value.set(a * (.94 + .06 * n(t * 7.7) * n(t * 5.1)), b * (.94 + .06 * n(t * 6.9 + 2) * n(t * 4.7 + 1)));
    if (G.room === r && kr) u.uYK.value.set(K.x, K.z, .58, 2.45); else u.uYK.value.w = 0; for (let i = 0; i < 4 && i < Y.lamps.length; i++) C[i].w = Y.lamps[i][3] * (.88 + .12 * n(t * (8.3 + i) + i * 9) * n(t * (4.9 + i * .7)));
    /* outer sides and back only while he can see them */
    Y.m.geometry.drawRange.count = Y.parts[VR.persp === 'chest' || (e.z > -4 && Math.abs(e.x) < Y.XE - .2) ? 0 : e.z > -4.5 ? 1 : 2]; if (this.move) this.move(Y, t);
  },
  /* the painted set gives way while the yard is shown: its own bit of snow, its steps and footing, the white rolls on the cut walls. Whole triangles go, by a second list of corners */
  part(R) {
    const L = [], hw = R.W / 2 - .35; for (const t of VkWorld.groups.get(R).list) { const g = t.m.geometry, P = g.attributes.aP.array, N = g.attributes.aN.array, I = g.index.array, k = 1 / 600, J = []; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 4, b = I[i + 1] * 4, c = I[i + 2] * 4; if (!P[a + 3]) { const y0 = Math.min(P[a + 1], P[b + 1], P[c + 1]) * k, y1 = Math.max(P[a + 1], P[b + 1], P[c + 1]) * k, z0 = Math.min(P[a + 2], P[b + 2], P[c + 2]) * k, x0 = Math.min(Math.abs(P[a]), Math.abs(P[b]), Math.abs(P[c])) * k, sn = N[a + 3] >> 1 === 2; if (y1 < -.03 || (z0 > 6.16 && y1 < .05) || (sn && (y1 < .03 || y0 > 4.2 || (y0 > .3 && x0 > hw)))) continue; } J.push(I[i], I[i + 1], I[i + 2]); }
      if (J.length < I.length) L.push([g, g.index, new T.BufferAttribute(new I.constructor(J), 1)]); } return L;
  },
  enter(r) { const Y = this.of.get(r), u = this.u; for (const q of Y.set) q[0].setIndex(q[2]); Y.grp.visible = true; u.uYHt.value = Y.ht; u.uYN.value = Y.nt; u.uYV.value = Y.vt.texture; u.uYH.value.set(Y.HW, Y.XE, Y.hx, Y.hw); if (Y.track) { u.uYT.value.set(...Y.track.c); u.uYTh.value.set(...Y.track.h); } u.uYC.value.forEach((v, i) => { const q = Y.lamps[i]; q ? v.set(...q) : v.set(0, 0, 0, 0); }); if (this.lay) this.lay(Y); },

  /* --- built while the title says "packing" --- */
  async build() {
    if (!this.rich() || typeof VkR2 === 'undefined') return; const t0 = performance.now(); /* few triangles: what stands round the house is seen from ten steps off. The shapes that the village's own things expect to find made are made again, small */ VkYGeo.lean(true); VkNGeo.get('tie', () => new T.TorusGeometry(.128, .02, 4, 9)); VkNGeo.turn('candle', [[0, 0], [1.25, 0], [1, .1], [1, .92], [.5, .97], [0, .97]], 11); VkNGeo.turn('flame', [[0, 0], [.6, .2], [.8, .42], [.45, .75], [0, 1]], 7); VkNGeo.turn('mug', [[.045, 0], [.05, .02], [.047, .1], [.052, .125], [.04, .1]], 12); this.solid(); await this.village(); this.ground = new T.Mesh(this.field(), this.groundMat()); this.ground.name = 'yard ground'; this.ground.renderOrder = 800; this.keep(this.ground); this.ground.visible = false; scene.add(this.ground);
    for (const R of rooms) { const S = seed; seed = 4100 + R.idx * 977; try { await this.house(R); } catch (e) { console.error('VR yard', e); } seed = S; await VR.breath(); } if (this.sheet) { this.sheet.dispose(); this.sheet = this.flatM = this.flatS = null; } const Y = this.of.get(rooms[0]); if (Y) { this.enter(rooms[0]); Y.grp.visible = false; for (const q of Y.set) q[0].setIndex(q[1]); } VkYGeo.lean(false); VkYGeo.made.clear(); this.ms = Math.round(performance.now() - t0);
  },
  keep(o) { o.frustumCulled = false; o.matrixAutoUpdate = false; o.castShadow = o.receiveShadow = false; o.updateMatrixWorld(true); o.matrixWorldAutoUpdate = false; return o; },
  async house(R) {
    const HW = R.W / 2, f = R.fires[0] || { x: 0, s: 2 }, hangs = R.things.filter(t => t.k === 'hang'), Y = { R, HW, XE: HW + .35, hx: f.x, hw: f.s / .62 * .40, bend: [-1, 1, 1, -1, 1, -1, 1, -1][R.idx] || 1, dents: [], prints: [], glows: [], lamps: [], firs: [], grp: new T.Group(), side_: [], back_: [], lights: { fire: [f.x, 3.0, -3.4], lamps: hangs.map(t => [t.x, (t.y || 3.35) + .02, t.z]) } }; Y.grp.name = 'yard ' + R.idx; Y.grp.matrixAutoUpdate = false; Y.grp.visible = false; Y.b = new VkYHeap(); Y.set = this.part(R);
    this.body(Y); await VR.breath(); if (this.things) this.things(Y); if (this.OWN && this.OWN[R.kind]) this.OWN[R.kind](Y); const own = Y.b.k; for (const f of Y.side_) f(); const side = Y.b.k; for (const f of Y.back_) f(); Y.parts = [own, side, Y.b.k]; Y.b.frame(0, 0, 0); this.walked(Y); await VR.breath(); this.relief(Y); await VR.breath(); const m = Y.b.mesh(this.mats.solid); m.name = 'yard'; this.keep(m); Y.grp.add(m); Y.tris = Y.b.tris; Y.m = m; this.shade(Y, m.geometry); if (this.around) this.around(Y); Y.b = null; scene.add(Y.grp); Y.grp.updateMatrixWorld(true); this.of.set(R, Y);
  }
};
/* and it is night: the sky has a uniform of its own, because the painted rooms must not grow dark with it */
if (VkY.rich()) { const m0 = VkSky.make; VkSky.make = () => { const m = m0(); m.uniforms.uNight = VkY.sky; return m; }; const s0 = VkSky.step; VkSky.step = () => { s0(); const n = VkY.sky.value; n.copy(VkN.u.uNight.value); if (!VkY.cur) return; const k = VkY.dark, f = VkSky.foot.value; n.set(k, 1, 0, 1); f.setRGB(f.r * mix(1, .10, k), f.g * mix(1, .125, k), f.b * mix(1, .17, k)); VkY.u.uYFoot.value.copy(f); if (VR.u) VR.u.vrHaze.value.set(f.r, f.g, f.b, 0); }; }
