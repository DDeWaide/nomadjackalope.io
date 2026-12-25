/* ---------- The snow beyond the gate ----------
   The set ends at a straight edge, a hand's breadth higher than the land round it, in another blue, and its last strip is only drawn out. The
   giant stands right over that edge. So on a PC the land comes in over the set's border: it takes the height of the set's own snow there, its
   tongues reach three metres into the picture, it is lit by the same moon, the same lamps and the lantern in his hand, and it has a real surface
   (11_snowface.js). The two sleighs that left the village have been driving on: their tracks, and the prints of those who walked behind them, go
   out through the gate and away over the fields between tall poles that mark the road when the snow is deep. */
{
  const rich = () => !!(VR.tier && VR.tier.id === 'high'), IN = 3.4;
  /* where the road goes: the middle of it, dz metres beyond the edge */
  const road = z => 1.9 * Math.sin((z - 21) * .055) * sstep(22, 40, z) - .1;
  const ROAD = 'float roadX(float z) { return 1.9 * sin((z - 21.) * .055) * smoothstep(22., 40., z) - .1; }';

  /* the set's own snow lies a little higher than the plan of it says: how much, metre by metre */
  VkLand.off = null; VkLand.lift = function (x, z) { const O = this.off; if (!O) return .125; let s = 0, w = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const X = Math.round(x) + i, Z = Math.round(z) + j, c = O.get(X * 1000 + Z); if (!c) continue; const k = c[1] / (.4 + (X - x) ** 2 + (Z - z) ** 2); s += c[0] / c[1] * k; w += k; } return w ? s / w : .125; };
  const m0 = VkLand.measure; VkLand.measure = function* () {
    yield* m0.call(this); if (!rich()) return; const O = new Map(), [a, b, c, d] = this.EDGE, W = 5.5; for (const t of VkWorld.groups.get(village).list) { yield; const m = t.m, P = m.geometry.attributes.aP; if (m.material.name !== 'world' || !P) continue; const k = (P.normalized ? 32767 : 1) / 600, A = P.array, n = P.itemSize; for (let i = 0; i < A.length; i += n) { const q = P.normalized ? 1 / 600 : k, x = A[i] * q, z = A[i + 2] * q; if (x > a + W && x < b - W && z > c + W && z < d - W) continue; const e = A[i + 1] * q - this.height(x, z); if (e > .3 || e < -.05) continue; const key = Math.round(x) * 1000 + Math.round(z), o = O.get(key); if (o) { o[0] += e; o[1]++; } else O.set(key, [e, 1]); } } this.off = O; };
  const a0 = VkLand.at; VkLand.at = function (x, z) { const d = this.out(x, z), y = a0.call(this, x, z); if (d > 9) return y; const [a, b, c, e] = this.EDGE; return y + (rich() ? this.lift(clamp(x, a, b), clamp(z, c, e)) + .07 : .125) * (1 - sstep(.3, 9, d)); };

  const f0 = VkLand.field; VkLand.field = function () {
    if (!rich()) return f0.call(this); const [a, b, c, d] = this.EDGE, S = [], M = 118, K_ = 9, side = (x0, z0, x1, z1, n0) => { for (let i = 0; i <= M; i++) S.push([mix(x0, x1, i / M), mix(z0, z1, i / M), n0]); for (let i = 1; i < K_; i++) S.push([x1, z1, n0 + i / K_ * Math.PI / 2]); };
    side(b, c, b, d, 0); side(b, d, a, d, Math.PI / 2); side(a, d, a, c, Math.PI); side(a, c, b, c, Math.PI * 1.5);
    const D = [-IN, -2.75, -2.1, -1.5, -.95, -.45, 0, .5, 1.1, 1.8, 2.7, 3.8, 5.2, 7, 9, 11.5, 15, 20, 27, 36, 48, 64, 86, 115, 155, 220], n = S.length, P = [], I = [];
    D.forEach(r => S.forEach(([x, z, t]) => { const nx = Math.cos(t), nz = Math.sin(t); let X = x + nx * r, Z = z + nz * r; if (r < 0) { X = clamp(X, a - r, b + r); Z = clamp(Z, c - r, d + r); } P.push(X, r < 0 ? this.height(X, Z) + this.lift(X, Z) + .07 : this.at(X, Z), Z); }));
    for (let k = 0; k + 1 < D.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, p = k * n + i, q = k * n + j; I.push(p, p + n, q, q, p + n, q + n); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; let y = 0; for (let i = 0; i < N.count; i++) y += N.getY(i); if (y < 0) { const J = g.index.array; for (let i = 0; i < J.length; i += 3) { const t = J[i]; J[i] = J[i + 1]; J[i + 1] = t; } g.computeVertexNormals(); } return g;
  };

  /* the same light as on the set (30_kn_b.js, the part for the night), so that nobody can say where one ends */
  const FRAG = E => `
varying vec3 vP, vN, vC; varying float vD; uniform sampler2D uNoise, uCru; uniform vec3 uMoonC, uSun, uFoot, uHF, uHL, uHM, uFl; uniform vec4 uPL[4]; ${VkN.glsl} ${ROAD} ${VR.SNOW_GLINT}
/* a groove: x how deep, y which way its side leans */
vec2 rut(float d, float w) { float a = abs(d); return vec2(smoothstep(w, w * .35, a), sign(d) * smoothstep(w * 1.5, w * .8, a) * smoothstep(w * .2, w * .7, a)); }
/* prints of somebody who walked along x0: how deep, and how they lean */
vec3 prints(vec2 p, float x0, float ph) { float s = p.y / .66 + ph, c = floor(s), h = fract(sin(c * 12.99 + ph * 7.) * 4375.5); vec2 q = vec2(p.x - x0 - (mod(c, 2.) - .5) * .24 - (h - .5) * .07, (fract(s) - .5) * .66 + (h - .5) * .10); vec2 e = q / vec2(.075, .150); float r = length(e); return vec3(smoothstep(1.05, .62, r), e / max(r, .01) * smoothstep(.45, .9, r) * smoothstep(1.35, 1., r)); }
void main(){ highp vec3 E = cameraPosition - vP; float far = length(E); E /= far; vec2 n = texture2D(uNoise, vP.xz * .043).gb, m = texture2D(uNoise, vP.xz * .21 + .2).gb;
  /* its tongues over the set's border */
  float in_ = min(min(vP.x - (${E[0]}), (${E[1]}) - vP.x), min(vP.z - (${E[2]}), (${E[3]}) - vP.z)), cov = 1.; if (in_ > 0.) { float t_ = 1. - in_ / ${IN.toFixed(1)}; cov = clamp((t_ * 1.5 - .66 + ((m.x - .5) * .9 + (n.y - .5) * .5) * (1. - t_ * t_)) * 5. + .5, 0., 1.) * step(.02, t_); if (cov < .02) discard; }
  ${VR.SNOW_LOOK('vP.xz')} vec3 N0 = normalize(vN); vec2 le = sl_ * .85 + (m - .5) * .13 + (n - .5) * .08; float al = .84 + .22 * (k1_.b * .6 + k2_.b * .4) + (n.x - .5) * .16, sky = 1.;
  float z_ = vP.z, s_ = vP.z - (${E[3]}); if (s_ > -${IN.toFixed(1)} && s_ < 46. && abs(vP.x) < 7.) { float x_ = vP.x - roadX(z_), g_ = smoothstep(20.3, 27., z_), k_ = smoothstep(46., 22., s_);
    float A_ = vP.x - mix(-.64 + .134 * (z_ - 20.3), roadX(z_) - .42, g_), B_ = vP.x - mix(.78 - .29 * (z_ - 20.3), roadX(z_) + .30, g_), wv = (m.y - .5) * .10; vec2 r1 = rut(abs(A_ + wv) - .23, .055), r2 = rut(abs(B_ - wv) - .21, .05); r1.y *= sign(A_ + wv); r2.y *= sign(B_ - wv);
    vec3 p1 = prints(vP.xz, roadX(z_) - .95 + (m.x - .5) * .5, .3), p2 = prints(vP.xz, roadX(z_) + .05 + (m.y - .5) * .4, 1.7), p3 = prints(vP.xz, roadX(z_) + 1.05 + (n.x - .5) * .8, 4.1); float tread = smoothstep(1.7, .7, abs(x_) + (m.x - .5) * .9), dp = max(max(r1.x, r2.x) * .8, max(p1.x, max(p2.x, p3.x * step(.45, n.y)))) * k_;
    le += k_ * (vec2(r1.y + r2.y, 0.) * .75 + (p1.yz + p2.yz + p3.yz * step(.45, n.y)) * .55) + (k2_.rg - .5) * tread * .9 * k_; al *= (1. - .30 * dp) * (1. - .10 * tread * k_); sky = 1. - .35 * dp; }
  vec3 N = normalize(N0 + vec3(-le.x, 0., -le.y)); float nd = uNight.x, f_ = max(dot(N, uSun), 0.), f2 = f_ * f_, ml = mix(.30 * (N.y * .5 + .5) + .82 * f2, .024 * sky + .575 * f2 * f2 /* on level ground as bright as the set's, but a slope that turns away does not go black */, mix(nd, 1., smoothstep(.70, .85, nd)));
  { float nd_ = min(k1_.a, k2_.a + .16); al *= mix(.45, 1., smoothstep(.22, .46, nd_)); } vec3 alb = vec3(.89, .85, .77) * al, c = alb * uHM * uMoonC * uFl.x * ml;
  /* the lamps: where the village's map of light ends the two at the gate go on */
  vec4 nv = vknAt(vP + N0 * .06); { float w0 = smoothstep(18.4, 19.8, vP.z); if (w0 > 0.) for (int i = 0; i < 2; i++) { vec3 d = vec3(i == 0 ? -2.5 : 2.5, 2.5, 17.2) - vP; float q = dot(d, d), w = max(1. - q / 64., 0.); nv += vec4(d / sqrt(q + .02), 1.) * (w0 * 3.4 * w * w / (1. + q * .55)); } }
  if (nd > 0.) c += vknSnow(alb * uHL * vknLit(nv, N) * .29 * uFl.y, .9) * nd; vec3 tl = vec3(0.); for (int i = 0; i < 4; i++) { vec3 d = uPL[i].xyz - vP; float q = dot(d, d); tl += uHF * uPL[i].w / (1. + q * .9) * clamp(dot(N, d) / sqrt(q + .001) * .7 + .3, 0., 1.); } c += vknSnow(alb * tl * .8, .7);
  float ne = max(dot(N, E), 0.); c += vec3(.35, .5, .85) * uMoonC * pow(1. - ne, 4.) * mix(.10, .028, nd); c += vec3(.9, .95, 1.) * uMoonC * snowGlint(k1_, k2_, E, far) * .9;
  float o_ = 1. - exp(-max(vD, 0.) * .020), h_ = min(nd * (1. - exp(-far * .021)) * .8, .8); c = mix(c, uFoot * mix(1., 1.35, nd), 1. - (1. - o_) * (1. - h_)); gl_FragColor = vec4(c, cov); }`;
  const mt0 = VkLand.mat; VkLand.mat = function (name, side) {
    const m = mt0.call(this, name, side); if (name !== 'land' || !rich()) return m; Object.assign(m.uniforms, { uCru: { value: VR.snowFace() }, uHL: U.uHL, uHM: U.uHM, ...VkN.u }); m.fragmentShader = FRAG(this.EDGE.map(v => v.toFixed(2))); m.alphaToCoverage = true; m.userData.vr = { grow: false, near: false }; return m;
  };

  /* the poles along the road: split larch, a tuft of straw or a rag tied to the top, no two of them straight */
  const s0 = VkLand.steps; VkLand.steps = function* () {
    const had = !!this.root; yield* s0.call(this); if (had || !rich()) return; const B = new Batch(), P = [], N = [], C = []; let s = 91; const r = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; }, tri = (a, b, c, n, col) => { for (const v of [a, b, c]) { P.push(...v); N.push(...n); C.push(...col); } };
    const quad = (a, b, c, d, n, col) => { tri(a, b, c, n, col); tri(a, c, d, n, col); };
    for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { const z = this.EDGE[3] + 2.6 + i * 5.2 + r(-.6, .6), x = road(z) + e * (2.35 + r(-.15, .3)), y = this.at(x, z) - .1, h = r(2.1, 2.7), lx = r(-.10, .10), lz = r(-.08, .08), w = .034, m = 6, ring = t => Array.from({ length: m }, (_, k) => { const a = k / m * TAU, q = w * (1 - t * .35); return [x + lx * t * h + Math.cos(a) * q, y + t * h, z + lz * t * h + Math.sin(a) * q]; }), R = [0, .5, 1].map(ring);
      for (let j = 0; j < 2; j++) for (let k = 0; k < m; k++) { const k1 = (k + 1) % m, a = (k + .5) / m * TAU, c = r(.75, 1.15); quad(R[j][k], R[j + 1][k], R[j + 1][k1], R[j][k1], [Math.cos(a), .1, Math.sin(a)], [.26 * c, .17 * c, .11 * c]); }
      const top = [x + lx * h, y + h, z + lz * h]; tri(R[2][0], R[2][2], R[2][4], [0, 1, 0], [.8, .85, .95]); /* a cap of snow */ for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, b = (k + 1) / 5 * TAU; tri([top[0] + Math.cos(a) * .05, top[1] - .01, top[2] + Math.sin(a) * .05], [top[0], top[1] + .07, top[2]], [top[0] + Math.cos(b) * .05, top[1] - .01, top[2] + Math.sin(b) * .05], [Math.cos(a) * .6, .8, Math.sin(a) * .6], [.80, .85, .95]); }
      const rag = r() < .5, at = top[1] - .22; if (rag) { const a = r(0, TAU), dx = Math.cos(a), dz = Math.sin(a), red = [.62, .05, .04]; let p = [top[0], at, top[2]], q = [top[0], at - .16, top[2]]; for (let k = 1; k <= 4; k++) { const u = k * .085, f = Math.sin(k * 1.3 + a) * .035, p1 = [top[0] + dx * u - dz * f, at - k * k * .009, top[2] + dz * u + dx * f], q1 = [p1[0], p1[1] - .15 + k * .012, p1[2]]; quad(p, p1, q1, q, [-dz, .2, dx], red); p = p1; q = q1; } }
      else for (let k = 0; k < 22; k++) { const a = r(0, TAU), l = r(.16, .30), q = r(.05, .13), b = a + .5, c = r(.7, 1.2); tri([top[0] + Math.cos(a) * .03, at + .05, top[2] + Math.sin(a) * .03], [top[0] + Math.cos(b) * .03, at + .05, top[2] + Math.sin(b) * .03], [top[0] + Math.cos(a) * q, at - l, top[2] + Math.sin(a) * q], [Math.cos(a), .3, Math.sin(a)], [.72 * c, .52 * c, .22 * c]); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const m = new T.Mesh(g, mt0.call(this, 'poles', T.DoubleSide)); m.name = 'poles'; m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.castShadow = false; this.root.add(m);
  };
}
