
/* ---------- Part D: figures, debris and the fallen in a handful of draws ----------
   Each figure becomes one mesh whose parts follow the game's own groups like bones, so severing a limb needs nothing special.
   Pieces that fly share one mesh. What comes to rest is copied into one still mesh and stays on the snow. */

/* fewer corners: these figures stand seven centimetres tall */
{ const lo = (n, k, m) => n === undefined ? n : Math.max(m, Math.round(n * k)), S0 = T.SphereGeometry, C0 = T.CylinderGeometry, N0 = T.ConeGeometry, O0 = T.TorusGeometry, L0 = T.LatheGeometry;
  T.SphereGeometry = class extends S0 { constructor(r, w = 16, h = 10, ...a) { super(r, r < .03 ? 5 : lo(w, .62, 6), r < .03 ? 3 : lo(h, .62, 4), ...a); } }; T.CylinderGeometry = class extends C0 { constructor(a, b, h, s = 12, ...q) { super(a, b, h, Math.max(a, b) < .03 ? 4 : lo(s, .7, 5), ...q); } }; T.ConeGeometry = class extends N0 { constructor(r, h, s = 12, ...q) { super(r, h, r < .03 ? 4 : lo(s, .7, 5), ...q); } };
  T.TorusGeometry = class extends O0 { constructor(R_, r, s = 8, t = 20, ...q) { super(R_, r, r < .03 ? 3 : lo(s, .6, 4), lo(t, .55, R_ < .06 ? 8 : 9), ...q); } }; T.LatheGeometry = class extends L0 { constructor(p, s = 12, ...q) { super(p, lo(s, .62, 7), ...q); } }; }
lathe = (pts, s = 14) => { const q = (pts[0][1] > pts[pts.length - 1][1] ? pts.slice().reverse() : pts).map(p => V(Math.max(p[0], .0001), p[1], 0)); const c = q.length > 2 ? new T.CatmullRomCurve3(q, false, 'catmullrom', .35).getPoints(Math.max(q.length, Math.round(q.length * 1.25))) : q; return new T.LatheGeometry(c.map(p => new T.Vector2(Math.max(p.x, .0001), p.y)), Math.round(s * 1.25)); };
rbox = (w, h, d, r = .04, j = 0) => { /* two corners on each edge are enough: the light runs round them */
  r = Math.min(r, w * .48, h * .48, d * .48); const big = Math.max(w, h, d) > .3 && r > .03, g = new T.BoxGeometry(1, 1, 1, big ? 3 : 1, big ? 3 : 1, big ? 3 : 1), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2]; if (!big) { for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 2, y = p.getY(i) * 2, z = p.getZ(i) * 2, k = .92; p.setXYZ(i, x * H[0] * k + MR(-j, j) * .5, y * H[1] * k + MR(-j, j) * .5, z * H[2] * k); _n.set(n.getX(i) + x * .3, n.getY(i) + y * .3, n.getZ(i) + z * .3).normalize(); n.setXYZ(i, _n.x, _n.y, _n.z); } g.scale(1 / .955, 1 / .955, 1 / .955); return g; }
  for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)], o = [0, 0, 0]; for (let a = 0; a < 3; a++) { const s = q[a], inner = H[a] - r, pos = Math.abs(s) > .4 ? Math.sign(s) * H[a] : Math.sign(s) * inner; q[a] = pos; o[a] = clamp(pos, -inner, inner); } const dx = q[0] - o[0], dy = q[1] - o[1], dz = q[2] - o[2], l = Math.hypot(dx, dy, dz) || 1; p.setXYZ(i, o[0] + dx / l * r, o[1] + dy / l * r, o[2] + dz / l * r); n.setXYZ(i, dx / l * .6 + n.getX(i) * .4, dy / l * .6 + n.getY(i) * .4, dz / l * .6 + n.getZ(i) * .4); } return g; };
{ const tube0 = tube; tube = (pts, rad, seg = 14, rs = 7, ridge = 0) => tube0(pts, rad, ridge ? Math.round(seg * .75) : Math.max(3, Math.round(seg * .5)), ridge ? 7 : Math.max(4, Math.round(rs * .65)), ridge); }

/* the shared shader learns to follow a bone. Row four of a bone's matrix carries how bloody that part is */
{ const live1 = live; live = o => { const m = live1(o); m.vertexShader = m.vertexShader.replace('uniform sampler2D uE, uKM;', '#include <skinning_pars_vertex>\nvarying float vWet; uniform sampler2D uE, uKM;').replace('mat4 m = modelMatrix;', `mat4 m = modelMatrix; vWet = 0.;
#ifdef USE_SKINNING
  m = getBoneMatrix(skinIndex.x); vWet = m[0][3] * 1e4; m[0][3] = 0.;
#endif`).replace(/transpose\(mat3\(modelMatrix\)\)/g, 'transpose(mat3(m))'); m.fragmentShader = 'varying float vWet;\n' + m.fragmentShader; m.userData.vr = { grow: false }; return m; }; }
const VkM = {}; { const mm0 = makeMaterials; makeMaterials = () => { mm0(); VkM.foe = live({ side: T.DoubleSide, fColor: '{ if (vWet > .01) { vec2 q_ = vO.xy * 2.3 + vO.z * .7; float n_ = texture2D(uNoise, mat2(.8, .6, -.6, .8) * q_).g * .6 + texture2D(uNoise, mat2(.33, -.94, .94, .33) * q_ * .83 + .37).b * .4, b_ = smoothstep(.70, .79, n_ + .25) * vWet; C = mix(C, vec3(.3, .004, .008), b_ * .95); gl = mix(gl, 1.1, b_); sp = mix(sp, 60., b_); } }' }); VkM.foe.name = 'foe';
  /* the same look for things drawn by the hundred, and for still heaps: a material that is used in two ways makes Three.js look up its shader again at every change */
  for (const k of ['inst', 'still']) { const m = M.figure, t = VkM[k] = m.clone(); t.uniforms = m.uniforms; if (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) t.onBeforeCompile = m.onBeforeCompile; t.name = k; } }; }

/* --- merging: parts [geometry, mesh] into one, each corner knowing its part --- */
const VkSkins = new Map();
function vkMerge(list, extra = []) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), A = new Float32Array(nv * 2), B = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni), X = extra.map(([, s]) => new Float32Array(nv * s)); let v = 0, i = 0;
  list.forEach((g, b) => { const p = g.attributes.position, n = p.count, x = g.index; P.set(p.array.subarray(0, n * 3), v * 3); N.set(g.attributes.normal.array.subarray(0, n * 3), v * 3); if (g.attributes.color) C.set(g.attributes.color.array.subarray(0, n * 3), v * 3); if (g.attributes.aK) A.set(g.attributes.aK.array.subarray(0, n * 2), v * 2); extra.forEach(([k, s], e) => { if (g.attributes[k]) X[e].set(g.attributes[k].array.subarray(0, n * s), v * s); }); for (let q = 0; q < n; q++) { B[(v + q) * 4] = b; W[(v + q) * 4] = 255; } if (x) for (let q = 0; q < x.count; q++) I[i++] = v + x.array[q]; else for (let q = 0; q < n; q++) I[i++] = v + q; v += n; });
  const G_ = new T.BufferGeometry(), at = (k, a, s, nrm) => G_.setAttribute(k, new T.BufferAttribute(a, s, nrm)); at('position', P, 3); at('normal', N, 3); at('color', C, 3); at('aK', A, 2); at('skinIndex', B, 4); at('skinWeight', W, 4, true); extra.forEach(([k, s], e) => at(k, X[e], s)); G_.setIndex(new T.BufferAttribute(I, 1)); G_.boundingSphere = new T.Sphere(V(), 60); return G_;
}
/* a plain copy of the same parts for the shadow: only shape, few corners */
function vkMergeThin(list, cell) { const l = list.map(g => vkThin(g, cell)); let nv = 0, ni = 0; for (const r of l) { nv += r.n; ni += r.i.length; } const P = new Float32Array(nv * 3), B = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = new Uint16Array(ni); let v = 0, i = 0; l.forEach((r, b) => { P.set(r.p, v * 3); for (let q = 0; q < r.n; q++) { B[(v + q) * 4] = b; W[(v + q) * 4] = 255; } for (const x of r.i) I[i++] = v + x; v += r.n; }); const G_ = new T.BufferGeometry(); G_.setAttribute('position', new T.BufferAttribute(P, 3)); G_.setAttribute('skinIndex', new T.BufferAttribute(B, 4)); G_.setAttribute('skinWeight', new T.BufferAttribute(W, 4, true)); G_.setIndex(new T.BufferAttribute(I, 1)); G_.boundingSphere = new T.Sphere(V(), 60); return G_; }
/* the lighter copy as a geometry of its own */
const vkGeoOf = (g, cell) => { const r = vkThin(g, cell), q = new T.BufferGeometry(), at = (k, a, s) => q.setAttribute(k, new T.BufferAttribute(a, s)); at('position', r.p, 3); at('normal', r.q, 3); at('color', r.c, 3); at('aK', r.k, 2); q.setIndex(new T.BufferAttribute(r.i, 1)); return q; };
const vkZero = new Float32Array(16), vkOff = m => m.layers.set(31); /* the game still moves the piece, but nobody draws it on its own */
const VkDark = new T.MeshBasicMaterial(); VkDark.userData.vr = false;
class VkRig { /* one mesh that follows many */
  constructor(key, meshes, mat, o = {}) {
    let g = key && VkSkins.get(key); if (!g) { g = vkMerge(meshes.map((m, i) => { const c = o.cell && o.cell(m, i); return c ? vkGeoOf(m.geometry, c) : m.geometry; }), o.extra); if (key) VkSkins.set(key, g); } this.meshes = meshes; this.gone = new Uint8Array(meshes.length); this.wet = null; if (o.shells) { const q = new T.InstancedBufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(g.index); q.instanceCount = o.shells; q.boundingSphere = g.boundingSphere; g = q; }
    const s = this.skel = o.skel || new T.Skeleton(meshes, meshes.map(() => new T.Matrix4())), me = this; if (!o.skel) s.update = function () { const a = this.boneMatrices; for (let i = 0; i < meshes.length; i++) { const m = meshes[i]; if (me.gone[i] || !m.visible) a.set(vkZero, i * 16); else { m.matrixWorld.toArray(a, i * 16); if (me.wet && me.wet[i]) a[i * 16 + 3] = 1e-4 * me.wet[i]; } } if (this.boneTexture) this.boneTexture.needsUpdate = true; };
    const mk = (geo, mt) => { const m = new T.SkinnedMesh(geo, mt); m.bind(s, new T.Matrix4()); m.bindMode = 'detached'; m.frustumCulled = false; m.boundingSphere = new T.Sphere(V(), 60); m.matrixAutoUpdate = false; scene.add(m); return m; };
    const m = this.m = mk(g, mat); m.castShadow = false; m.renderOrder = o.order || 0; m.name = o.name || 'rig'; if (o.cast) { const k2 = key && key + '|shade'; let h = k2 && VkSkins.get(k2); if (!h) { h = vkMergeThin(meshes.map(q => q.geometry), o.cast); if (k2) VkSkins.set(k2, h); } const c = this.c = mk(h, VkDark); c.castShadow = true; c.layers.set(10); c.name = 'shade'; } if (!o.quiet) meshes.forEach(vkOff);
  }
  show(v) { this.m.visible = v; if (this.c) this.c.visible = v; }
  drop() { this.m.removeFromParent(); if (this.c) this.c.removeFromParent(); if (this.skel.boneTexture) { this.skel.boneTexture.dispose(); this.skel.boneTexture = null; } }
}

/* villagers */
const VkFigs = new Map(); /* foe -> rig */
{ const F0 = Foe; Foe = class extends F0 { constructor(...a) { super(...a); const l = [], b = this.b; b.root.traverse(m => { if (m.isMesh) l.push(m); }); const r = new VkRig('foe' + b.k % PARTS.people.length + this.kind, l, VkM.foe, { name: 'foe', cast: .11, cell: m => { let p = m, limb = 0; while (p && p !== b.root) { if (p === b.arm.L || p === b.arm.R || p === b.leg.L || p === b.leg.R) limb = 1; p = p.parent; } return limb ? .034 : 0; } }); r.wet = new Float32Array(l.length); r.soaks = [l.indexOf(b.mT), l.indexOf(b.mH)]; VkFigs.set(this, r); const so = b.soak.bind(b); b.soak = () => { so(); for (const i of r.soaks) if (i >= 0) r.wet[i] = 1; }; } }; }
/* children: one mesh, and one more in gold where furniture hides them */
const VkKids = new Map();
{ const K0 = Kid; Kid = class extends K0 { constructor(...a) { super(...a); const l = []; this.root.traverse(m => { if (m.isMesh && !this.ghosts.includes(m)) l.push(m); }); this.ghosts.forEach(vkOff); const r = new VkRig('kid' + this.v, l, M.figure, { name: 'kid', cast: .09 }), g = new VkRig('kid' + this.v, l, M.ghostKid, { name: 'ghost', order: -5, skel: r.skel, quiet: 1 }); VkKids.set(this, [r, g]); } }; }
/* Krampus */
const VkFur = 9;
{ const Kr0 = Krampus; Krampus = class extends Kr0 { constructor() { super(); const skin = [], fig = [], fur = [], sack = [];
  this.root.traverse(m => { if (!m.isMesh || this.ghosts.includes(m)) return; if (m.isInstancedMesh) fur.push(m); else if (m.material === M.skin) skin.push(m); else if (m.material === M.sack) sack.push(m); else fig.push(m); }); this.ghosts.forEach(vkOff);
  this.vk = { skin: new VkRig(null, skin, M.skin, { name: 'krampus skin', cast: .1 }), fig: new VkRig(null, fig, M.figure, { name: 'krampus gear', cast: .1 }), fur: new VkRig(null, fur, M.fur, { name: 'krampus fur', shells: VkFur, extra: [['aFur', 1], ['aFuv', 2]] }), sack: new VkRig(null, sack, M.sack, { name: 'krampus sack', cast: .12 }) }; M.fur.uniforms.uShells.value = VkFur; this.chain.material = VkM.inst;
  const all = [...skin, ...sack]; this.vk.ghost = new VkRig(null, all, M.ghost, { name: 'ghost', order: -5, quiet: 1 }); } }; }

/* --- where something hides him he glows through it. The pattern sits on him, not on the screen, so both eyes agree --- */
{ const mf0 = makeFigureParts; makeFigureParts = () => { mf0(); const mk = c => { const m = new T.ShaderMaterial({ depthFunc: T.GreaterDepth, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { uC: { value: c } }, vertexShader: `#include <skinning_pars_vertex>
    varying vec3 vN, vE; ${VkPull}
    void main(){ mat4 m = modelMatrix;
#ifdef USE_SKINNING
      m = getBoneMatrix(skinIndex.x); m[0][3] = 0.;
#endif
      vec4 w = m * vec4(position, 1.), c = viewMatrix * w; vN = mat3(m) * normal; vE = cameraPosition - w.xyz; vec4 p = projectionMatrix * c; float k; vec4 q = projectionMatrix * vkPull(c, .75, k); p.z = q.z / q.w * p.w; gl_Position = p; }`, fragmentShader: 'varying vec3 vN, vE; uniform vec3 uC; void main(){ float r = 1. - abs(dot(normalize(vN), normalize(vE))); float a = .16 + .62 * r * r; gl_FragColor = vec4(uC * a, a * .55); }' }); m.userData.vr = { grade: false }; return m; }; M.ghost = mk(V(.95, .16, .08)); M.ghostKid = mk(V(1, .72, .24)); }; }

/* --- lighter copies: corners that fall into the same small cell become one --- */
const VkLight = new Map();
function vkThin(g, cell = .05) {
  const key = g.uuid + cell; let r = VkLight.get(key); if (r) return r; const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, K_ = g.attributes.aK, map = new Map(), id = new Int32Array(P.count), a = []; g.computeBoundingBox(); const b = g.boundingBox.getSize(_v), c = Math.min(cell, Math.max(b.x, b.y, b.z) / 4);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), k = Math.round(x / c) + ',' + Math.round(y / c) + ',' + Math.round(z / c) + ',' + (C ? Math.round(C.getX(i) * 6) + Math.round(C.getY(i) * 6) * 9 + Math.round(C.getZ(i) * 6) * 81 : 0) + ',' + (nx > .5 ? 1 : nx < -.5 ? 2 : ny > .5 ? 3 : ny < -.5 ? 4 : nz > 0 ? 5 : 6); let q = map.get(k); if (q === undefined) { q = a.length; map.set(k, q); a.push([0, 0, 0, 0, 0, 0, C ? C.getX(i) : 1, C ? C.getY(i) : 1, C ? C.getZ(i) : 1, K_ ? K_.getX(i) : 0, 0, 0]); } const e = a[q]; e[0] += x; e[1] += y; e[2] += z; e[3] += nx; e[4] += ny; e[5] += nz; e[10] += K_ ? K_.getY(i) : 1; e[11]++; id[i] = q; }
  const I = g.index ? g.index.array : null, n = I ? I.length : P.count, T_ = [], seen_ = new Set(); for (let i = 0; i < n; i += 3) { const x = id[I ? I[i] : i], y = id[I ? I[i + 1] : i + 1], z = id[I ? I[i + 2] : i + 2]; if (x === y || y === z || x === z) continue; const k = [x, y, z].sort((p, q) => p - q).join(); if (seen_.has(k)) continue; seen_.add(k); T_.push(x, y, z); }
  r = { n: a.length, p: new Float32Array(a.length * 3), q: new Float32Array(a.length * 3), c: new Float32Array(a.length * 3), k: new Float32Array(a.length * 2), i: new Uint16Array(T_) }; a.forEach((e, i) => { const w = e[11], l = Math.hypot(e[3], e[4], e[5]) || 1; r.p.set([e[0] / w, e[1] / w, e[2] / w], i * 3); r.q.set([e[3] / l, e[4] / l, e[5] / l], i * 3); r.c.set([e[6], e[7], e[8]], i * 3); r.k.set([e[9], e[10] / w], i * 2); }); VkLight.set(key, r); return r;
}
/* a mesh that is written by hand: pieces are copied in where they stand */
class VkHeap {
  constructor(nv, ni, name, o = {}) { this.nv = nv; this.ni = ni; this.v = this.i = 0; const g = this.g = new T.BufferGeometry(), at = (k, s) => { const a = new T.BufferAttribute(new Float32Array(nv * s), s); a.setUsage(o.still ? T.StaticDrawUsage : T.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.P = at('position', 3); this.N = at('normal', 3); this.C = at('color', 3); this.K = at('aK', 2); this.I = new T.BufferAttribute(new Uint16Array(ni), 1); this.I.setUsage(T.DynamicDrawUsage); g.setIndex(this.I); g.boundingSphere = new T.Sphere(V(), 60); g.setDrawRange(0, 0); const m = this.m = new T.Mesh(g, o.mat || VkM.still); m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = !!o.cast; m.name = name; scene.add(m); }
  put(r, M4, wet = 0) { /* returns [first corner, corners, first index, indices] or null when full */
    if (this.v + r.n > this.nv || this.i + r.i.length > this.ni) return null; const e = M4.elements, P = this.P.array, N = this.N.array, v0 = this.v, i0 = this.i, I = this.I.array; for (let i = 0, a = v0 * 3; i < r.n; i++, a += 3) { const j = i * 3, x = r.p[j], y = r.p[j + 1], z = r.p[j + 2], nx = r.q[j], ny = r.q[j + 1], nz = r.q[j + 2]; P[a] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[a + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[a + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; N[a] = e[0] * nx + e[4] * ny + e[8] * nz; N[a + 1] = e[1] * nx + e[5] * ny + e[9] * nz; N[a + 2] = e[2] * nx + e[6] * ny + e[10] * nz; }
    const C = this.C.array; C.set(r.c, v0 * 3); if (wet) for (let i = 0; i < r.n; i++) { const q = vnoise(r.p[i * 3] * 7 + v0, r.p[i * 3 + 1] * 7 + r.p[i * 3 + 2] * 5); if (q > .42) { const a = (v0 + i) * 3, k = sstep(.42, .62, q) * wet; C[a] = mix(C[a], .26, k); C[a + 1] = mix(C[a + 1], .006, k); C[a + 2] = mix(C[a + 2], .008, k); } } this.K.array.set(r.k, v0 * 2); for (let i = 0; i < r.i.length; i++) I[i0 + i] = v0 + r.i[i]; this.v += r.n; this.i += r.i.length; return [v0, r.n, i0, r.i.length]; }
  touch() { /* only what is written goes to the graphics chip */ for (const a of [this.P, this.N, this.C, this.K, this.I]) { if (a.addUpdateRange) { a.clearUpdateRanges(); a.addUpdateRange(0, a === this.I ? this.i : this.v * a.itemSize); } a.needsUpdate = true; } this.g.setDrawRange(0, this.i); this.m.visible = this.i > 0; }
  clear() { this.v = this.i = 0; }
}
/* the fallen and the broken stay where they came to rest: a heap for each place, the oldest making room for the new */
const VkRest = {
  heaps: new Map(), of(p) { let h = this.heaps.get(p); if (!h) { h = new VkHeap(p === village ? 42000 : 16000, p === village ? 60000 : 24000, 'rest', { still: 1 }); h.list = []; h.at = []; this.heaps.set(p, h); } return h; },
  add(p, geo, M4, wet, cell) { const h = this.of(p), r = vkThin(geo, cell); let q = h.put(r, M4, wet); if (!q) { this.squeeze(h); q = h.put(r, M4, wet); } if (q) h.list.push(q); h.dirty = 1; },
  squeeze(h) { /* let go of the oldest third */ const n = Math.max(1, h.list.length / 3 | 0), cut = h.list.splice(0, n), e = cut[cut.length - 1], v0 = e[0] + e[1], i0 = e[2] + e[3]; for (const a of [h.P, h.N, h.C, h.K]) a.array.copyWithin(0, v0 * a.itemSize, h.v * a.itemSize); const I = h.I.array; for (let i = i0; i < h.i; i++) I[i - i0] = I[i] - v0; h.v -= v0; h.i -= i0; for (const q of h.list) { q[0] -= v0; q[2] -= i0; } h.at.splice(0, h.at.length / 3 | 0); },
  clear(p) { const h = this.heaps.get(p); if (h) { h.clear(); h.list.length = 0; h.at.length = 0; h.dirty = 1; } },
  step() { for (const [p, h] of this.heaps) { if (h.dirty) { h.touch(); h.dirty = 0; } h.m.visible = p === Stage.cur && h.i > 0; } }
};
/* the game asks for a body to be painted into the picture: here its shape is kept instead */
Bodies.stamp = function (p, o, r) {
  o.updateMatrixWorld(true); let body = false; for (const [f, rig] of VkFigs) rig.meshes.forEach((m, i) => { if (rig.gone[i] || !m.visible) return; let q = m; while (q && q !== o) q = q.parent; if (q) { VkRest.add(p, m.geometry, m.matrixWorld, rig.wet[i] ? 1 : .55, .06); rig.gone[i] = 1; m.userData.fig = 1; if (f.b.root === o) body = true; } });
  o.traverse(m => { if (m.isMesh && !m.isSkinnedMesh && !m.userData.fig && m.visible) VkRest.add(p, m.geometry, m.matrixWorld, m.geometry === PARTS.stump ? .5 : 0, .045); }); if (body) VkRest.of(p).at.push([o.position.x, o.position.y, o.position.z]); o.removeFromParent();
};
{ const c0 = Bodies.clear; Bodies.clear = function (p) { VkRest.clear(p); return c0.call(this, p); }; }

/* everything loose that is not part of a figure: written anew each frame */
const VkLoose = { heap: null, props: null, room: null, n: -1,
  step() {
    if (!this.heap) { this.heap = new VkHeap(14000, 24000, 'debris', { cast: 1 }); this.props = new VkHeap(26000, 42000, 'props', { cast: 1, still: 1 }); for (const r of VkFigs.values()) r.meshes.forEach(m => { m.userData.fig = 1; }); } const h = this.heap; h.clear(); const put = m => { if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || m.userData.fig) return; if (m.layers.mask === 1) vkOff(m); h.put(vkThin(m.geometry, .045), m.matrixWorld, m.geometry === PARTS.stump ? .5 : 0); };
    for (const l of loose) if (l.o.parent) { l.o.updateMatrixWorld(true); l.o.traverse(put); } for (const f of foes) if (f.st !== 'dead' && VkFigs.has(f)) { for (const k in f.lost) { f.b.root.updateMatrixWorld(true); f.b.root.traverse(m => { if (m.geometry === PARTS.stump) put(m); }); break; } } if (!G.room) for (const m of hands) if (m.visible) put(m); h.touch();
    const r = G.room, n = r && r.live ? r.live.length : 0; if (r !== this.room || n !== this.n) { this.room = r; this.n = n; const p = this.props; p.clear(); if (r && r.live) for (const q of r.live) { q.o.updateMatrixWorld(true); q.o.traverse(m => { if (m.isMesh) { vkOff(m); p.put(vkThin(m.geometry, .04), m.matrixWorld); } }); } p.touch(); }
  } };
/* the eight stars that say a house is still lit */
let vkStars = null; { const a0 = makeAmbience; makeAmbience = () => { a0(); starM.forEach(vkOff); vkStars = new T.InstancedMesh(starM[0].geometry, VkM.inst, starM.length); for (const m of Bits.all) if (m.material === M.figure) m.material = VkM.inst;
  /* sparks: small round embers with a glow, not solids */
  Bits.spark.geometry.dispose(); Bits.spark.geometry = new T.PlaneGeometry(1, 1); const sp = Bits.spark.material = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; mat4 m = modelMatrix * instanceMatrix; vec4 c = viewMatrix * vec4(m[3].xyz, 1.); c.xy += position.xy * length(m[0].xyz) * 11.; gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec2 vU; void main(){ float d = dot(vU, vU); if (d > 1.) discard; gl_FragColor = vec4(vec3(1., .47, .12) * ((exp(-d * 4.6) - .01) * .30) + vec3(1., .72, .34) * exp(-d * 46.) * 1.5, 1.); }' }); sp.userData.vr = { grade: false, grow: false }; sp.name = 'spark'; Bits.spark.renderOrder = 6; vkStars.frustumCulled = false; vkStars.renderOrder = 4; vkStars.name = 'stars'; scene.add(vkStars); snowF[1].removeFromParent(); }; }
/* is this spot inside the chest's window, or within m units of it */
const vkIn = (x, z, m = 0) => { const w = Stage.u.uWin.value; return Math.abs(x - w.x) < .65 * w.z + m && Math.abs(z - w.y) < .5 * w.z + m; };
/* figures come and go: what the game took off the stage leaves here too */
function vkFigures() {
  for (const f of foes) if (f.kind === 'lamp' && !f.dropped && !f.lost.armR) { /* the lantern hangs from the hand */ const a = f.w.rotation.x, c = Math.cos(a), s = Math.sin(a); f.w.position.set(0, -.30 + .3 * c + .02 * s, .01 + .3 * s - .02 * c); f.w.updateMatrixWorld(true); }
  for (const [f, r] of VkFigs) { let on = false; for (let i = 0; i < r.meshes.length; i++) { r.meshes[i].userData.fig = 1; if (!r.gone[i]) { let q = r.meshes[i]; while (q.parent) q = q.parent; if (q === scene) { on = true; break; } } } if (!on) { r.drop(); VkFigs.delete(f); } else r.show(Object.keys(f.lost).length > 0 || f.st === 'air' || f.st === 'held' || vkIn(f.x, f.z, 1.7)); }
  for (const [k, [r, g]] of VkKids) { if (!k.root.parent) { r.drop(); g.m.removeFromParent(); VkKids.delete(k); } else { r.show(k.root.visible); g.m.visible = k.root.visible && k.st === 'hid'; } }
  let n = 0; for (const m of starM) if (m.visible) { m.updateMatrix(); vkStars.setMatrixAt(n++, m.matrix); } vkStars.count = n; vkStars.instanceMatrix.needsUpdate = true; VkLoose.step(); VkRest.step();
}
/* soft shade under those who lie still */
{ const am0 = ambient; ambient = dt => { const e0 = blobs.end; blobs.end = function () { const h = VkRest.heaps.get(Stage.cur); if (h) for (const [x, y, z] of h.at.slice(-40)) this.put(x, y, z, .8, .62, 0, .42); e0.call(this); }; try { am0(dt); } finally { delete blobs.end; } }; }
