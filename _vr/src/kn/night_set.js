/* ---------- What the village is made of when one stands in it ----------
   Cobbles and icicles come from the village's own model, each at its place (vr/kn/night.bin). The rest is built here: what lies on the
   stalls, leans on walls, hangs from eaves. One material for all of it, lit by the lamps' volume (night.js). Only in the open views and
   only on a strong graphics card. Nothing here stands in the way: he walks past it or through its edge. */
const VkNMat = (inst, more = {}) => { const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...Stage.u, ...(more.u || {}) }, vertexShader: `
attribute vec4 aO, aC; attribute vec3 aK; uniform highp sampler2D uLut; uniform float uTime; varying highp vec3 vP; varying vec3 vN, vC, vO; varying vec2 vK; ${more.vHead || ''}
void main(){ vec3 p = position, n = normal; vC = aC.rgb * aC.rgb; vO = aO.xyz; vK = vec2(aK.x, aK.z); int id = int(aK.y + .5); if (id > 0 && texelFetch(uLut, ivec2(id, 0), 0).x > .5) { gl_Position = vec4(0., 0., -9., 1.); return; }
  ${more.vBody || ''} vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vN = mat3(modelMatrix) * n; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `
varying highp vec3 vP; varying vec3 vN, vC, vO; varying vec2 vK; uniform sampler2D uNoise, uKM; uniform vec4 uER, uDim[8]; uniform vec3 uFl, uMoonC, uHM, uHL, uHF, uSun, uFoot; uniform float uTime; ${LIGHT_GLSL}
${VkN.glsl}
void main(){ vec3 N = normalize(vN), to = cameraPosition - vP; float far = length(to); vec3 E = to / far, C = vC; if (!gl_FrontFacing) N = -N; float kd = floor(vK.x + .5), gl = .06, sp = 18., near_ = 1. - smoothstep(5., 11., far); vec3 em = vec3(0.);
  if (kd > 6.5) { gl_FragColor = vec4(C * 3.2, 1.); return; } /* burning: glass of a lantern, a wick */
  vec2 q = kd < .5 ? vec2(vO.x + vO.z * .71, vO.y) : kd < 1.5 ? vec2(vO.y + vO.z * .71, vO.x) : vO.xy + vO.z * .7; vec3 bump = vec3(0.);
  if (kd < 1.5) { float a = texture2D(uNoise, vec2(q.x * 2.6, q.y * .21)).g, b = texture2D(uNoise, vec2(q.x * 9.7, q.y * .47) + .3).b, d = texture2D(uNoise, vec2(q.x * 9.7 + .05, q.y * .47) + .3).b; C *= mix(1., .42 + .78 * a + .5 * (b - .5), .35 + .65 * near_); C *= 1. - .55 * near_ * smoothstep(.36, .28, b); bump = vec3(b - d) * .9; }
  else if (kd < 2.5) { float a = texture2D(uNoise, q * 1.3).g, w = sin(q.x * 420.) * sin(q.y * 420.); C *= .62 + .72 * a + .12 * w * near_ * smoothstep(2.5, .8, far); bump = vec3(texture2D(uNoise, q * 2.1).b - .5) * .5; }
  else if (kd < 3.5) { float r = texture2D(uNoise, q * 2.7).g; C = mix(C, vec3(.20, .072, .028), smoothstep(.52, .70, r) * .8); gl = .9 * (1. - smoothstep(.50, .66, r)); sp = 34.; }
  else if (kd < 4.5) { float a = texture2D(uNoise, vec2(q.x * 7., q.y * .7)).b; C *= .35 + 1.25 * a; } /* straw and twigs */
  else if (kd < 5.5) { gl = .55; sp = 46.; C *= .82 + .36 * texture2D(uNoise, q * 3.3).g; } /* glazed, baked, wax */
  else { gl = 1.3; sp = 90.; } /* ice */
  N = normalize(N + bump * near_);
  /* snow on whatever looks up, frost toward it */
  float n1 = texture2D(uNoise, vP.xz * 1.9 + vP.y).g, n2 = texture2D(uNoise, vP.xz * 7.1 + vP.y * 3.).b, up = N.y + (n1 - .5) * .55 + (n2 - .5) * .25, sn = vK.y * smoothstep(.62, .78, up), fr = vK.y * smoothstep(.05, .75, up) * .30 * (.4 + n2); C = mix(C, vec3(.70, .74, .84), max(sn, fr)); gl = mix(gl, .10, sn);
  float lamp = uFl.y * (1. - texture2D(uKM, (vP.xz - uER.xy) * uER.zw).r); for (int i = 0; i < 8; i++) { if (uDim[i].w < .01) continue; float d = length(vP.xz - uDim[i].xy); lamp *= 1. - uDim[i].w * smoothstep(uDim[i].z, uDim[i].z * .72, d); }
  float sh = shade_(vP + N * .04, .003, 1.4), fm = max(dot(N, uSun), 0.); vec4 nv = vknAt(vP + N * .05) * lamp;
  vec3 L = uHL * vknLit(nv, N) * .92 + uHM * uMoonC * uFl.x * (.045 * (.5 + .5 * N.y) + .8 * pow(fm, 8.) * sh); { vec3 d = vec3(5.4, .9, 2.8) - vP; float r2 = dot(d, d); L += uHF * uFl.z * 2.6 / (1. + r2 * .42) * clamp(dot(N, d) / sqrt(r2 + .01) * .75 + .25, 0., 1.); }
  for (int i = 0; i < 4; i++) { vec3 d = uPL[i].xyz - vP; float r2 = dot(d, d); L += uHF * uPL[i].w * .8 / (1. + r2 * .9) * clamp(dot(N, d) / sqrt(r2 + .001) * .7 + .3, 0., 1.); }
  vec3 c = vknSnow(C * L, max(sn, fr)) + gl * (uHL * vknShine(nv, N, E, sp) * .55 + uHM * uMoonC * pow(max(dot(N, normalize(uSun + E)), 0.), sp) * sh * .5) + (kd > 5.5 ? vec3(.10, .16, .28) * pow(1. - max(dot(N, E), 0.), 2.) * (.4 + nv.w * .6) : vec3(.0));
  c = mix(c, uFoot * 1.05 + uHL * nv.w * .035, uNight.x * (1. - exp(-far * .021)) * .75); gl_FragColor = vec4(c, 1.); }` }); m.name = more.name || 'night'; m.userData.vr = { grow: false }; return m; };

/* a heap of parts, sorted into squares of the village so that what is behind him is not drawn */
class VkNBatch {
  constructor(cell = 13) { this.cell = cell; this.at = new Map(); this.m = new T.Matrix4(); this.id = 0; this.snow = 1; this.tris = 0; }
  frame(x, y, z, r = 0) { this.m.makeRotationY(r).setPosition(x, y, z); return this; }
  /* geometry, place in the frame, turn, colour, kind: 0 wood along y, 1 wood along x, 2 cloth, 3 iron, 4 straw, 5 glazed, 6 ice, 7 burning */
  add(g, x, y, z, rx, ry, rz, c, k, sx = 1, sy = sx, sz = sx, snow = this.snow) {
    _q.setFromEuler(_e.set(rx, ry, rz)); const M4 = VkNM.compose(_v.set(x, y, z), _q, VkNS.set(sx, sy, sz)).premultiply(this.m), e = M4.elements, key = Math.floor(e[12] / this.cell) + ',' + Math.floor(e[14] / this.cell); let b = this.at.get(key); if (!b) this.at.set(key, b = { P: [], N: [], C: [], O: [], K: [], I: [], n: 0 });
    const P = g.attributes.position.array, N = g.attributes.normal.array, n = g.attributes.position.count, I = g.index ? g.index.array : null, v0 = b.n, det = M4.determinant() < 0; const cr = Math.sqrt((c >> 16) / 255), cg = Math.sqrt((c >> 8 & 255) / 255), cb = Math.sqrt((c & 255) / 255), j = 1 + (Math.random() - .5) * .16;
    for (let i = 0; i < n; i++) { const a = i * 3, X = P[a], Y = P[a + 1], Z = P[a + 2]; b.P.push(e[0] * X + e[4] * Y + e[8] * Z + e[12], e[1] * X + e[5] * Y + e[9] * Z + e[13], e[2] * X + e[6] * Y + e[10] * Z + e[14]); let nx = N[a] / sx, ny = N[a + 1] / sy, nz = N[a + 2] / sz; _n.set(nx, ny, nz).applyQuaternion(_q); nx = this.m.elements[0] * _n.x + this.m.elements[8] * _n.z; nz = this.m.elements[2] * _n.x + this.m.elements[10] * _n.z; ny = _n.y; const l = 1 / (Math.hypot(nx, ny, nz) || 1); b.N.push(nx * l, ny * l, nz * l); b.O.push(X * sx + v0 % 97 * .13, Y * sy + v0 % 53 * .21, Z * sz, 0); b.C.push(Math.min(1, cr * j), Math.min(1, cg * j), Math.min(1, cb * j), 1); b.K.push(k, this.id, snow); }
    if (I) for (let i = 0; i < I.length; i += 3) b.I.push(v0 + I[i], v0 + I[det ? i + 2 : i + 1], v0 + I[det ? i + 1 : i + 2]); else for (let i = 0; i < n; i++) b.I.push(v0 + i); b.n += n; this.tris += (I ? I.length : n) / 3; return this;
  }
  build(root, mat) { for (const b of this.at.values()) { const g = new T.BufferGeometry(), A = (k, a, s, C_ = Float32Array, nm) => g.setAttribute(k, new T.BufferAttribute(new C_(a), s, nm)); A('position', b.P, 3); A('normal', b.N, 3); A('aO', b.O, 4); A('aC', b.C, 4); A('aK', b.K, 3); g.setIndex(new T.BufferAttribute(new Uint32Array(b.I), 1)); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.name = 'night'; m.matrixAutoUpdate = false; m.castShadow = false; root.add(m); } this.at.clear(); }
}
const VkNM = new T.Matrix4(), VkNS = V();
/* plain shapes, unit size, with edges that catch the light */
const VkNGeo = {
  box: null, made: {},
  get(k, f) { return this.made[k] || (this.made[k] = f()); },
  /* a bar w by h by d with its edges planed off */
  bar(w, h, d, r = .012) { return this.get(`b${w.toFixed(2)},${h.toFixed(2)},${d.toFixed(2)},${r}`, () => { r = Math.min(r, w * .3, h * .3, d * .3); const H = [w / 2, h / 2, d / 2], P = [], N = [], I = [], f = (pts, n) => { const v = P.length / 3; for (const p of pts) { P.push(...p); N.push(...n); } I.push(v, v + 1, v + 2); if (pts.length > 3) I.push(v, v + 2, v + 3); }, ax = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
    for (const [a, b, c] of ax) for (const s of [1, -1]) { const p = (u, v) => { const q = [0, 0, 0]; q[a] = s * H[a]; q[b] = u * (H[b] - r); q[c] = v * (H[c] - r); return q; }, n = [0, 0, 0]; n[a] = s; f(s > 0 ? [p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)] : [p(-1, 1), p(1, 1), p(1, -1), p(-1, -1)], n); }
    for (const [a, b, c] of ax) for (const s of [1, -1]) for (const t of [1, -1]) { const p = (o, v) => { const q = [0, 0, 0]; q[a] = s * (H[a] - (o ? r : 0)); q[b] = t * (H[b] - (o ? 0 : r)); q[c] = v * (H[c] - r); return q; }, n = [0, 0, 0]; n[a] = s * .7071; n[b] = t * .7071; f(s * t > 0 ? [p(0, -1), p(1, -1), p(1, 1), p(0, 1)] : [p(0, 1), p(1, 1), p(1, -1), p(0, -1)], n); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }); },
  turn(name, pts, s = 14) { return this.get('t' + name, () => { const g = new T.BufferGeometry(), P = [], N = [], I = [], m = pts.length; for (let j = 0; j < m; j++) for (let i = 0; i <= s; i++) { const a = i / s * TAU, q0 = pts[Math.max(0, j - 1)], q1 = pts[Math.min(m - 1, j + 1)], dx = q1[0] - q0[0], dy = q1[1] - q0[1], l = Math.hypot(dx, dy) || 1; P.push(Math.cos(a) * pts[j][0], pts[j][1], Math.sin(a) * pts[j][0]); N.push(Math.cos(a) * dy / l, -dx / l, Math.sin(a) * dy / l); } for (let j = 0; j + 1 < m; j++) for (let i = 0; i < s; i++) { const a = j * (s + 1) + i, b = a + s + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }); },
  ball(d = 2) { return this.get('s' + d, () => { const g = new T.IcosahedronGeometry(1, d), p = g.attributes.position; for (let i = 0; i < p.count * 3; i++) g.attributes.normal.array[i] = p.array[i]; return g; }); },
  log(s = 11) { return this.turn('log' + s, [[0, -.5], [.93, -.5], [1, -.47], [1, .47], [.93, .5], [0, .5]], s); },
  pipe(k, pts, r, seg = 12, rs = 6) { return this.get('p' + k, () => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), seg, r, rs)); }
};
