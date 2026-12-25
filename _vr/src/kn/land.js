/* ---------- The land round the village ----------
   The set was made to be seen from the south and ends at a straight edge. In the two open views one looks everywhere: from that
   edge snow fields go on into the dark haze, with low hills and firs. The chest never sees any of it. */
const VkLand = { root: null, mats: [],
  EDGE: [-26.1, 26.1, -30.5, 20.9],
  *measure() { /* how far the set's snow really goes */ const e = [99, -99, 99, -99]; for (const t of VkWorld.groups.get(village).list) { yield; const m = t.m, P = m.geometry.attributes.aP, N = m.geometry.attributes.aN; if (m.material.name !== 'world' || !P) continue; const k = (P.normalized ? 32767 : 1) / 600; for (let i = 0; i < P.count; i++) { const x = P.getX(i) * k, z = P.getZ(i) * k; if (Math.abs(P.getY(i) * k - this.height(x, z)) > .3) continue; if (x < e[0]) e[0] = x; if (x > e[1]) e[1] = x; if (z < e[2]) e[2] = z; if (z > e[3]) e[3] = z; } } if (e[1] - e[0] > 30 && e[3] - e[2] > 30) this.EDGE = [e[0] + .06, e[1] - .06, e[2] + .06, e[3] - .06]; },
  height(x, z) { const g = DATA.village.gh, u = clamp((x - g.x0) / g.w) * (g.n - 1), v = clamp((z - g.z0) / g.d) * (g.m - 1), i = Math.min(u | 0, g.n - 2), j = Math.min(v | 0, g.m - 2), a = u - i, b = v - j, k = j * g.n + i; return mix(mix(g.h[k], g.h[k + 1], a), mix(g.h[k + g.n], g.h[k + g.n + 1], a), b); },
  out(x, z) { const [a, b, c, d] = this.EDGE; return Math.hypot(Math.max(a - x, x - b, 0), Math.max(c - z, z - d, 0)); },
  at(x, z) { /* the ground beyond the edge */
    const d = this.out(x, z), [a, b, c, e] = this.EDGE, y0 = this.height(clamp(x, a, b), clamp(z, c, e)), n1 = vnoise(x * .055 + 40, z * .055 + 40), n2 = vnoise(x * .17 + 11, z * .17 + 90), n3 = vnoise(x * .021 + 63, z * .021 + 17), k = sstep(0, 16, d);
    return mix(y0, .15, k) + sstep(1.5, 22, d) * (n1 * 3.1 - 1.15 + (n2 - .5) * .9) + sstep(20, 95, d) * (3.5 + 15 * n3) + (n2 - .5) * .22 * sstep(0, 3, d); },
  frag: `
varying vec3 vP, vN, vC; varying float vD; uniform sampler2D uNoise; uniform vec3 uMoonC, uSun, uFoot, uHF; uniform vec4 uPL[4], uNight; uniform vec3 uFl;
void main(){ vec3 N = normalize(vN), E = normalize(cameraPosition - vP); vec2 n = texture2D(uNoise, vP.xz * .043).gb, m = texture2D(uNoise, vP.xz * .31 + .2).gb; float snow = vC.b > .5 ? 1. : 0.;
  N = normalize(N + vec3(m.x - .5, 0., m.y - .5) * .34 * snow); float md = max(dot(N, uSun), 0.), up = N.y * .5 + .5; float m8 = md * md; m8 *= m8; m8 *= m8; vec3 c = vC * uMoonC * mix(.30 * up + .82 * md * md, .19 * up + .75 * m8, mix(uNight.x, 1., smoothstep(.70, .85, uNight.x))) * mix(1., .78 + .44 * n.x, snow);
  for (int i = 0; i < 4; i++) { vec3 d = uPL[i].xyz - vP; float q = dot(d, d); c += vC * uHF * uPL[i].w / (1. + q * .9) * clamp(dot(N, d) / sqrt(q + .001) * .7 + .3, 0., 1.) * .8; }
  c *= mix(1., .62, uNight.x); c += snow * vec3(.35, .5, .85) * uMoonC * pow(1. - max(dot(N, E), 0.), 4.) * mix(.05, .016, uNight.x); float f = 1. - exp(-max(vD, 0.) * .024); c = mix(c, uFoot, f); gl_FragColor = vec4(c, 1.); }`,
  mat(name, side) { const [a, b, c, d] = this.EDGE.map(v => v.toFixed(2)); const m = new T.ShaderMaterial({ side: side || T.FrontSide, uniforms: { uNoise: U.uNoise, uMoonC: U.uMoonC, uSun: U.uSun, uHF: U.uHF, uPL: U.uPL, uFl: U.uFl, uFoot: VkSky.foot, uNight: VkN.u.uNight }, vertexShader: `attribute vec3 color; varying vec3 vP, vN, vC; varying float vD;
void main(){ mat4 m = modelMatrix;
#ifdef USE_INSTANCING
  m = m * instanceMatrix;
#endif
  vec4 w = m * vec4(position, 1.); vP = w.xyz; vN = mat3(m) * normal; vC = color; vD = length(max(max(vec2(${a}, ${c}) - w.xz, w.xz - vec2(${b}, ${d})), 0.)); gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: this.frag }); m.name = name; m.userData.vr = { cut: false, grow: false }; return m; },
  field() { /* rings that start under the set's edge and go outward from it, corners rounded */
    const [a, b, c, d] = this.EDGE, S = [], M = 26, K_ = 9, side = (x0, z0, x1, z1, n0) => { for (let i = 0; i <= M; i++) S.push([mix(x0, x1, i / M), mix(z0, z1, i / M), n0]); for (let i = 1; i < K_; i++) S.push([x1, z1, n0 + i / K_ * Math.PI / 2]); };
    side(b, c, b, d, 0); side(b, d, a, d, Math.PI / 2); side(a, d, a, c, Math.PI); side(a, c, b, c, Math.PI * 1.5); const D = [-1.6, -.25, 0, .8, 2, 3.6, 5.6, 8, 11, 15, 20, 27, 36, 48, 64, 86, 115, 155, 220], n = S.length, P = [], C = [], I = [];
    D.forEach((r, k) => S.forEach(([x, z, t]) => { const X = x + Math.cos(t) * r, Z = z + Math.sin(t) * r; P.push(X, r < 0 ? this.height(X, Z) - (r < -1 ? .7 : .05) : this.at(X, Z), Z); C.push(.66, .67, .86); if (k) return; }));
    for (let k = 0; k + 1 < D.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, p = k * n + i, q = k * n + j; I.push(p, q, p + n, q, q + n, p + n); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); { const N = g.attributes.normal; let y = 0; for (let i = 0; i < N.count; i++) y += N.getY(i); if (y < 0) { const J = g.index.array; for (let i = 0; i < J.length; i += 3) { const t = J[i]; J[i] = J[i + 1]; J[i + 1] = t; } g.computeVertexNormals(); } } return g;
  },
  fir(seed) { /* boughs in tiers, their tops white */
    const P = [], N = [], C = [], tiers = 11, n = 13, put = (x, y, z, c) => { P.push(x, y, z); C.push(...c); }; let s = seed * 7.31; const r = () => { s = Math.sin(s * 91.7 + 3.1) * 4375.5; s -= Math.floor(s); return s; }, green = k => [.030 * k, .062 * k, .060 * k], white = [.50, .53, .72];
    for (let t = 0; t < tiers; t++) { const u = t / tiers, y0 = .10 + u * .80, R_ = .25 * Math.pow(1 - u, .86) + .018, y1 = y0 + .9 / tiers * 1.7; for (let i = 0; i < n; i++) { const a0 = (i + t * .5) / n * TAU, a1 = (i + 1 + t * .5) / n * TAU, am = (a0 + a1) / 2, k0 = R_ * (.78 + .36 * r()), hang_ = .020 + .022 * r(), A = [Math.cos(am) * k0, y0 - hang_, Math.sin(am) * k0], B = [Math.cos(a0) * R_ * .62, y0 + .012, Math.sin(a0) * R_ * .62], D = [Math.cos(a1) * R_ * .62, y0 + .012, Math.sin(a1) * R_ * .62], T_ = [0, y1, 0], mid = [Math.cos(am) * R_ * .5, y0 + (y1 - y0) * .42, Math.sin(am) * R_ * .5];
      const w = r() > .42; for (const q of [[T_, D, mid], [T_, mid, B], [mid, D, A], [mid, A, B]]) for (const v of q) put(...v, w && v === mid ? white : v === A ? green(1.7) : green(.75)); for (const v of [B, A, D]) put(v[0] * .99, v[1] - .004, v[2] * .99, green(.4)); } }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = (i + 1) / 6 * TAU, q = [[a, 0], [b, .14], [b, 0], [a, 0], [a, .14], [b, .14]]; for (const [t, y] of q) put(Math.cos(t) * .022, y, Math.sin(t) * .022, [.035, .024, .02]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const Q = g.attributes.normal; for (let i = 0; i < Q.count; i++) { _n.set(Q.getX(i) * .55 + P[i * 3] * 2.4, Math.abs(Q.getY(i)) * .55 + .32, Q.getZ(i) * .55 + P[i * 3 + 2] * 2.4).normalize(); Q.setXYZ(i, _n.x, _n.y, _n.z); } return g;
  },
  make() { for (const _ of this.steps()); },
  *steps() { /* a headset on its own breathes between them (zz_alone.js) */
    if (this.root) return; yield* this.measure(); const root = this.root = new T.Group(); root.name = 'land'; const tier = VR.tier ? VR.tier.id : 'mid', add = m => { m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = false; root.add(m); return m; };
    yield; add(new T.Mesh(this.field(), this.mat('land'))).name = 'field'; yield; const count = { high: 760, mid: 420, low: 230 }[tier] || 420, mt = this.mat('firs', T.DoubleSide), at = [[], [], []]; let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, [a, b, c, d] = this.EDGE;
    for (let i = 0, tries = 0; i < count && tries < 9000; tries++) { if (tries % 200 === 199) yield; const x = mix(a - 78, b + 78, r()), z = mix(c - 60, d + 78, r()), o = this.out(x, z), grove = vnoise(x * .06 + 9, z * .06 + 31), south = z > d && Math.abs(x) < 9 + (z - d) * .45; if (o < 2.6 || o > 78 || grove < (o < 12 ? .52 : .40) || (south && o < 34) || r() > 1.05 - o * .008) continue; const h = mix(5.2, 11.5, r()) * (o < 8 ? .78 : 1), q = new T.Matrix4().compose(_v.set(x, this.at(x, z) - .25, z), _q.setFromEuler(_e.set((r() - .5) * .07, r() * TAU, (r() - .5) * .07)), _a.set(h * mix(.85, 1.15, r()), h, h * mix(.85, 1.15, r()))); at[i % 3].push(q); i++; }
    for (const [k, l] of at.entries()) { yield; const m = new T.InstancedMesh(this.fir(k + 1), mt, l.length); l.forEach((q, i) => m.setMatrixAt(i, q)); m.name = 'firs'; add(m); }
    root.updateMatrixWorld(true); root.matrixAutoUpdate = root.matrixWorldAutoUpdate = false; root.visible = false; scene.add(root);
  },
  show(on) { if (on && !this.root) this.make(); if (this.root) this.root.visible = on; }
};
{ const step0 = VkSky.step; VkSky.step = () => { step0(); VkSky.all.value = VR.im ? 1 : 0; VkLand.show(!!VR.im && !G.room); }; }
