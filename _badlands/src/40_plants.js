/* ---------- What grows: junipers, sagebrush, grass. Each is one shape drawn many times, and each throws a real shadow that grows long at low sun ---------- */
const plants = BL.plants = { sets: [], tris: 0 };
/* the small map of plant shadows round you, drawn from straight above each frame: R metres to each side */
const mask = BL.mask = { R: 26, size: 1024, on: true, scene: new THREE.Scene(), cam: new THREE.Camera(), rt: new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, stencilBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }) };
mask.rt.texture.colorSpace = THREE.NoColorSpace; U.tMask = { value: mask.rt.texture }; U.uMask = { value: new THREE.Vector4(0, 0, mask.R, 0) };
const hash2i = (i, j, s) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 362437) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

/* a ball of 20 faces, or 80 when split once, with shared corners */
function icosa(detail) {
  const t = (1 + Math.sqrt(5)) / 2, P = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = Math.hypot(...v); return v.map(c => c / l); });
  let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let d = 0; d < detail; d++) { const mid = {}, m = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (mid[k] === undefined) { const v = [0, 1, 2].map(c => P[a][c] + P[b][c]), l = Math.hypot(...v); mid[k] = P.push(v.map(c => c / l)) - 1; } return mid[k]; }; const G = [];
    for (const [a, b, c] of F) { const ab = m(a, b), bc = m(b, c), ca = m(c, a); G.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); } F = G; }
  return { P, F };
}
/* shapes are put together from parts: each part a list of points with its own colours */
function shape(parts) {
  const pos = [], nor = [], col = [], idx = []; let base = 0;
  for (const p of parts) { for (let i = 0; i < p.P.length; i++) { pos.push(...p.P[i]); nor.push(...p.N[i]); col.push(...p.C[i]); } for (const f of p.F) idx.push(f[0] + base, f[1] + base, f[2] + base); base += p.P.length; }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.userData.tris = idx.length / 3; return g;
}
function blob(detail, cx, cy, cz, rx, ry, rz, rough, top, bottom, seed) {
  const b = icosa(detail), P = [], N = [], C = [];
  for (const v of b.P) { const k = 1 + rough * (hash12(v[0] * 9.1 + seed, v[1] * 7.3 + v[2] * 5.7) - .5) * 2, x = v[0] * rx * k, y = v[1] * ry * k, z = v[2] * rz * k, l = Math.hypot(x / rx / rx, y / ry / ry, z / rz / rz) || 1, t = clamp(v[1] * .5 + .5 + (hash12(v[2] * 3.3, v[0] * 4.1 + seed) - .5) * .3);
    P.push([cx + x, cy + y, cz + z]); N.push([x / rx / rx / l, y / ry / ry / l, z / rz / rz / l]); C.push([mix(bottom.x, top.x, t), mix(bottom.y, top.y, t), mix(bottom.z, top.z, t)]); }
  return { P, N, C, F: b.F };
}
function trunk(h, r0, r1, c) { const P = [], N = [], C = [], F = [], n = 6; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI + k * .5, r = k ? r1 : r0; P.push([Math.cos(a) * r + k * .05, k * h, Math.sin(a) * r]); N.push([Math.cos(a), .2, Math.sin(a)]); C.push([c.x * (.8 + .4 * k), c.y * (.8 + .4 * k), c.z * (.8 + .4 * k)]); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push([i, n + i, j], [j, n + i, n + j]); } return { P, N, C, F }; }

/* every plant stands on the ground as the ground is drawn that far from the eye. uCut: shown only between these two distances */
const plantHead = () => `attribute vec4 aI; attribute vec3 color; uniform float uRange, uKeep, uRad; uniform vec2 uCut; varying vec3 vC, vN, vP; varying float vLit, vLogZ, vA;` + GLSL.ground + GLSL.light + GLSL.mask + `
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
bool kept(){ return fract(aI.w * 91.7) <= uKeep; }                           /* when the machine cannot keep up, a share of the plants is left out, evenly */
vec3 place(){ float d = distance(aI.xy, uCamP.xz), k = aI.z * step(uCut.x, d) * (1. - step(uCut.y, d)) * (1. - smoothstep(.88, 1., d / uRange)); if (k <= 0. || !kept()) return vec3(aI.x, -9000., aI.y); vec3 q = position * k; q.xz = rot(aI.w * 6.2832) * q.xz; float h0; return vec3(aI.x + q.x, groundH(aI.xy, d, h0) + q.y, aI.y + q.z); }`;
const plantVert = () => plantHead() + `
void main(){ vP = place(); vec3 n = normal; n.xz = rot(aI.w * 6.2832) * n.xz; vN = n; vC = color * (.8 + .4 * fract(aI.w * 7.31)); vLit = sunOver(aI.xy) * (1. - plantShade(aI.xy + normalize(uSun.xz + vec2(1e-4)) * uRad * aI.z)); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); vLogZ = 1. + gl_Position.w; }`;
/* leaves: a darker and a lighter grain, and a ragged outline where the surface turns away from the eye */
const plantFrag = () => `precision highp float; varying vec3 vC, vN, vP; varying float vLit, vLogZ; uniform float uRag, uGrain, uGloss;` + GLSL.noise + GLSL.where + GLSL.light + `
void main(){ vec3 n = normalize(vN), v = normalize(vP - uCamP); float f = vnoise(vP.xz * 5.3 + vP.y * 3.7), f2 = vnoise(vP.xz * 15. + vP.y * 11.);
  if (uRag > 0. && f2 < (.42 - abs(dot(n, v))) * 2.2 * uRag) discard;
  vec3 alb = vC * mix(1., .5 + .9 * f * (.6 + .8 * f2), uGrain); n = normalize(n + vec3(0., .3 * uGrain, 0.));
  vec3 col = lightOn(alb, n, vLit) + alb * uSunCol * vLit * .18 * uGrain * pow(max(dot(v, uSun), 0.), 3.) + uSunCol * vLit * uGloss * .5 * pow(max(dot(reflect(v, n), uSun), 0.), 48.); gl_FragColor = vec4(leave(col, vP), 1.); gl_FragDepth = log2(vLogZ) * uLogFC; }`;
/* the shadow: every point of the shape slides along the light until it meets the ground. Each spot of ground is darkened once, however many shadows cross there */
const shadeVert = () => plantHead() + `
uniform float uReach, uInMask;
void main(){ float h0, t = 0., far = distance(aI.xy, uCamP.xz);
  if (uSun.y < .012 || far > uReach || !kept()){ gl_Position = vec4(2., 2., 2., 1.); vA = 0.; vLogZ = 1.; return; }
  vec3 P = place(), Q = P;
  for (int i = 0; i < 3; i++){ Q = P - uSun * t; t += (Q.y - groundH(Q.xz, distance(Q.xz, uCamP.xz), h0)) / uSun.y; }
  float lim = 26. * aI.z + 6.; t = clamp(t, 0., lim); Q = P - uSun * t; Q.y = groundH(Q.xz, distance(Q.xz, uCamP.xz), h0) + .012;
  vA = (1. - smoothstep(.55, 1., t / lim)) * sunOver(Q.xz) * smoothstep(.012, .05, uSun.y) * (1. - smoothstep(.8, 1., far / uReach)) * mix(1., maskEdge(Q.xz), uInMask); vP = Q; gl_Position = projectionMatrix * viewMatrix * vec4(Q, 1.); vLogZ = 1. + gl_Position.w; }`;
const shadeFrag = `precision highp float; varying float vA, vLogZ; uniform vec3 uShade; uniform float uLogFC; void main(){ if (vA < .02) discard; gl_FragColor = vec4(1. - vA * uShade, 1.); gl_FragDepth = log2(vLogZ * .9990) * uLogFC; }`;
/* the same shadow drawn from straight above into the small map: where several cross, the darkest counts */
const maskVert = () => plantHead() + `
uniform float uReach;
void main(){ float h0, t = 0., far = distance(aI.xy, uCamP.xz), lim = 26. * aI.z + 6.;
  if (uSun.y < .012 || far > min(uReach, uMask.z * 1.5 + lim) || !kept()){ gl_Position = vec4(2., 2., 2., 1.); vA = 0.; return; }
  vec3 P = place(), Q = P; for (int i = 0; i < 3; i++){ Q = P - uSun * t; t += (Q.y - groundH(Q.xz, distance(Q.xz, uCamP.xz), h0)) / uSun.y; }
  t = clamp(t, 0., lim); Q = P - uSun * t; vA = (1. - smoothstep(.55, 1., t / lim)) * smoothstep(.012, .05, uSun.y) * (1. - smoothstep(.8, 1., far / uReach));
  gl_Position = vec4((Q.x - uMask.x) / uMask.z, (uMask.y - Q.z) / uMask.z, 0., 1.); }`;
const maskFrag = `precision highp float; varying float vA; void main(){ gl_FragColor = vec4(vA, 0., 0., 1.); }`;
/* grass: a tuft of blades, each bent its own way and swaying; some green, some last year's straw */
const grassVert = () => `attribute vec4 aI; attribute vec3 color; uniform float uRange, uKeep, uSeason, uT; uniform vec3 uGrassDry, uGrassGreen; varying vec3 vC, vP; varying float vLit, vLogZ;` + GLSL.ground + GLSL.light + GLSL.mask + `
void main(){ if (fract(aI.w * 91.7) > uKeep){ gl_Position = vec4(2., 2., 2., 1.); vLogZ = 1.; return; } float h0, d = distance(aI.xy, uCamP.xz), a = aI.w * 6.2832 + color.b * 6.2832, k = aI.z * (.55 + .9 * color.g) * (1. - smoothstep(.7, 1., d / uRange)) * smoothstep(.16, .5, d), t = position.y, c = cos(a), s = sin(a);
  vec3 q = vec3(position.x * .011 * (1. - .7 * t) * (.6 + aI.z), t * k, .025 + color.r * t * t * .36 * k); q.xz = mat2(c, -s, s, c) * q.xz;
  float sway = sin(uT * 1.6 + aI.x * .9 + aI.y * .7 + color.g * 6.) * .5 + sin(uT * 2.7 + aI.x * 2.1 + color.b * 9.) * .25; q.x += sway * .06 * t * t * k; q.z += sway * .035 * t * t * k;
  vP = vec3(aI.x + q.x, groundH(aI.xy, d, h0) - .015 + q.y, aI.y + q.z); float straw = step(.62 - .3 * (1. - uSeason), fract(color.g * 7.7 + aI.w * 3.1));
  vec3 tip = mix(mix(uGrassDry, uGrassGreen, uSeason) * 1.25, uGrassDry * 1.35, straw), root = mix(uGrassGreen * .45, uGrassDry * .5, straw);
  vC = mix(root, tip, t) * (.8 + .4 * fract(aI.w * 13.7)); vLit = sunOver(aI.xy) * (1. - plantShade(aI.xy)); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); vLogZ = 1. + gl_Position.w; }`;
const grassFrag = () => `precision highp float; varying vec3 vC, vP; varying float vLit, vLogZ;` + GLSL.where + GLSL.light + `
void main(){ vec3 v = normalize(vP - uCamP); vec3 col = vC * (uSunCol * vLit * (.34 + .3 * uSun.y + .7 * pow(max(dot(v, uSun), 0.), 3.)) + uSkyCol * .8 + uGndCol * .3); gl_FragColor = vec4(leave(col, vP), 1.); gl_FragDepth = log2(vLogZ) * uLogFC; }`;

function scatter(o) {
  const arr = new Float32Array(o.max * 4), attr = new THREE.InstancedBufferAttribute(arr, 4); attr.setUsage(THREE.DynamicDrawUsage); o.geo.setAttribute('aI', attr); o.geo.instanceCount = 0;
  const own = { uRange: { value: o.range }, uReach: { value: o.reach || o.range }, uCut: { value: new THREE.Vector2(o.cut ? o.cut[0] : 0, o.cut ? o.cut[1] : 1e9) }, uKeep: { value: 1 }, uRad: { value: o.rad || .5 }, uInMask: { value: o.shadeOnly ? 0 : 1 }, uRag: { value: o.rag || 0 }, uGrain: { value: o.grain === undefined ? 1 : o.grain }, uGloss: { value: o.gloss || 0 } };
  if (!o.shadeOnly) { const m = new THREE.Mesh(o.geo, new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, own), vertexShader: o.grass ? grassVert() : plantVert(), fragmentShader: o.grass ? grassFrag() : plantFrag(), side: o.grass ? THREE.DoubleSide : THREE.FrontSide })); m.frustumCulled = false; m.renderOrder = 40; BL.scene.add(m); o.m = m; }
  const s = Object.assign(o, { arr, attr, own, reach0: own.uReach.value, at: new V3(1e9, 0, 0), back: new Float32Array(o.max * 4), job: null, count: 0 });
  if (!o.grass && o.reach !== 0) { const sh = new THREE.Mesh(o.geo, new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, own), vertexShader: shadeVert(), fragmentShader: shadeFrag, side: THREE.FrontSide, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
      stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilFuncMask: 0xff, stencilWriteMask: 0xff, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.IncrementStencilOp }));
    sh.frustumCulled = false; sh.renderOrder = 30; BL.scene.add(sh); s.sh = sh;
    if (!o.shadeOnly) { const mm = new THREE.Mesh(o.geo, new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, own), vertexShader: maskVert(), fragmentShader: maskFrag, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); mm.frustumCulled = false; mask.scene.add(mm); } }
  if (!o.fixed) plants.sets.push(s); return s;
}
/* choose where things stand round a centre. It is the same choice every time for the same ground, and it is made a little each frame */
function* choose(s, cx, cz) {
  const c = s.cell, R = s.range, r0 = s.inner || 0, A = s.back, i0 = Math.floor((cx - R) / c), i1 = Math.floor((cx + R) / c), j0 = Math.floor((cz - R) / c), j1 = Math.floor((cz + R) / c); let n = 0, done = 0;
  for (let j = j0; j <= j1 && n < s.max; j++) for (let i = i0; i <= i1 && n < s.max; i++) {
    const x = (i + hash2i(i, j, s.salt)) * c, z = (j + hash2i(i, j, s.salt + 1)) * c, d2 = (x - cx) * (x - cx) + (z - cz) * (z - cz);
    if (d2 <= R * R && d2 >= r0 * r0) { const h = hash2i(i, j, s.salt + 2), size = s.pick(x, z, h); if (size > 0) { A[n * 4] = x; A[n * 4 + 1] = z; A[n * 4 + 2] = size; A[n * 4 + 3] = hash2i(i, j, s.salt + 3); n++; } }
    if (++done % s.batch === 0) yield; }
  s.arr.set(A.subarray(0, n * 4)); s.attr.needsUpdate = true; s.geo.instanceCount = n; s.count = n; s.at.set(cx, 0, cz);
}
const cov = (x, z, ch) => bil4(W.cov, W.w, W.h, (x + W.hx) / W.cell - .5, (z + W.hz) / W.cell - .5, ch), inMap = (x, z) => Math.abs(x) < W.hx - 20 && Math.abs(z) < W.hz - 20;

BL.initPlants = () => {
  const T = BL.tier, jt = lin(64, 80, 52), jb = lin(22, 32, 22), tk = lin(96, 84, 70), st = lin(128, 140, 112), sb = lin(58, 66, 52), D = T.id === 'high' ? 1 : 0; U.uShade = { value: new V3(.5, .5, .5) };
  /* a Rocky Mountain juniper: leaves down to the ground, a cone of rounded masses */
  const junNear = shape([trunk(.34, .06, .04, tk), blob(D, 0, .30, 0, .44, .30, .42, .22, jt, jb, 1), blob(D, .15, .50, .06, .33, .30, .31, .22, jt, jb, 2), blob(0, -.15, .46, -.10, .31, .28, .33, .22, jt, jb, 3), blob(0, .02, .52, .19, .27, .26, .25, .2, jt, jb, 4), blob(0, 0, .76, 0, .25, .26, .24, .2, jt, jb, 5), blob(0, .03, .95, -.02, .14, .17, .14, .18, jt, jb, 6)]);
  const junFar = shape([blob(0, 0, .52, 0, .42, .52, .40, .14, jt, jb, 7)]);
  const sage = shape([blob(0, 0, .22, 0, .34, .26, .32, .3, st, sb, 8), blob(0, .3, .17, .12, .26, .2, .24, .3, st, sb, 9), blob(0, -.27, .18, -.12, .25, .21, .26, .3, st, sb, 10), blob(0, .05, .16, -.3, .22, .18, .2, .3, st, sb, 12), blob(0, -.1, .15, .28, .2, .17, .2, .3, st, sb, 13)]);
  /* a tuft: eight blades. In colour: red how far the blade leans, green its own chance, blue which way it faces */
  const blade = [], nB = T.id === 'low' ? 5 : 8; for (let b = 0; b < nB; b++) { const lean = .3 + .7 * hash12(b, 3), r = hash12(b, 9); for (const [x, y] of [[-1, 0], [1, 0], [-.8, .5], [.8, .5], [0, 1]]) blade.push({ P: [x, y, 0], C: [lean, r, b / nB + r * .1] }); }
  const gp = { P: blade.map(v => v.P), N: blade.map(() => [0, 1, 0]), C: blade.map(v => v.C), F: [] }; for (let b = 0; b < nB; b++) { const o = b * 5; gp.F.push([o, o + 1, o + 2], [o + 1, o + 3, o + 2], [o + 2, o + 3, o + 4]); }
  const jun = (x, z, h) => inMap(x, z) && h < cov(x, z, 2) * .95 ? 2.1 + 2.6 * fract(h * 97.3) : 0;
  scatter({ geo: junNear, max: 1200, range: 86, cell: 4.6, salt: 11, batch: 500, redo: 9, pick: jun, reach: 86, cut: [0, 70], rag: 1 });
  scatter({ geo: junFar, kind: 'far', max: T.trees, range: T.treeRange, inner: 36, cell: 4.6, salt: 11, batch: 4000, redo: 30, pick: jun, reach: T.treeShade, cut: [70, 1e9] });
  scatter({ geo: sage, kind: 'sage', max: T.sage, range: 95, cell: 2.7, salt: 23, batch: 1500, redo: 9, reach: 70, rag: 1, pick: (x, z, h) => { if (!inMap(x, z)) return 0; const g = cov(x, z, 0), w = cov(x, z, 1), j = cov(x, z, 2), p = (.10 * g + .05 * (1 - g) + .5 * sstep(.04, .2, w) * (1 - sstep(.3, .5, w))) * (1 - j) * (1 - sstep(.45, .6, w)) * (.3 + 1.4 * vnoise(x * .021, z * .021)); return h < p ? .45 + .7 * fract(h * 53.1) : 0; } });
  scatter({ geo: shape([gp]), grass: true, max: T.grass, range: T.grassR, cell: .31, salt: 37, batch: 4000, redo: 1.1, pick: (x, z, h) => { if (!inMap(x, z) || W.trailAt(x, z) < .5) return 0; const g = cov(x, z, 0), w = cov(x, z, 1), nz = W.wob(x, z), p = sstep(.40, .50, g + (nz - .5) * .2) * (1 - sstep(.25, .5, w + (nz - .5) * .16) * sstep(.1, .34, bil4(W.mk, W.w, W.h, (x + W.hx) / W.cell - .5, (z + W.hz) / W.cell - .5, 2))) * (.5 + .55 * vnoise(x * .9, z * .9)); return h < p ? .24 + .34 * fract(h * 71.7) : 0; } });
  /* your own shadow: a hare's, with its ears and its antlers */
  { const k = lin(40, 40, 40), b = (cx, cy, cz, rx, ry, rz, i) => blob(0, cx, cy, cz, rx, ry, rz, 0, k, k, 20 + i), parts = [b(0, .13, .03, .075, .085, .17, 0), b(0, .12, .14, .085, .095, .10, 1), b(0, .235, -.15, .05, .055, .07, 2), b(0, .13, .26, .03, .03, .03, 3)];
    for (const s of [-1, 1]) parts.push(b(s * .034, .385, -.115, .016, .12, .03, 4), b(s * .06, .35, -.17, .009, .085, .013, 5), b(s * .088, .39, -.21, .007, .045, .013, 6), b(s * .046, .42, -.145, .007, .04, .01, 7), b(s * .074, .44, -.178, .006, .036, .009, 8));
    plants.self = scatter({ geo: shape(parts), max: 1, range: 1e6, reach: 1e6, shadeOnly: true, fixed: true }); }
  for (const s of plants.sets) plants.tris += s.geo.userData.tris * s.max;
};
/* drawing less, in three steps, for a machine that cannot keep up: thinner grass and brush, fewer far trees, shorter and then no plant shadows */
BL.shed = n => { plants.shedN = n; for (const s of plants.sets) { const k = s.grass ? [1, .6, .35, .15][n] : s.kind === 'sage' ? [1, .7, .45, .3][n] : s.kind === 'far' ? [1, .8, .6, .45][n] : 1; s.own.uKeep.value = k; s.own.uReach.value = s.reach0 * [1, .6, .35, 0][n]; } };
/* the nearest thing of one kind (by its salt) to where you stand: for looking at them in tests */
BL.nearest = (salt, R = 1500) => { const s = plants.sets.find(s => s.salt === salt); if (!s) return null; const c = s.cell, cx = BL.me.x, cz = BL.me.z; let best = null, bd = 1e18;
  for (let j = Math.floor((cz - R) / c); j <= (cz + R) / c; j++) for (let i = Math.floor((cx - R) / c); i <= (cx + R) / c; i++) { const x = (i + hash2i(i, j, s.salt)) * c, z = (j + hash2i(i, j, s.salt + 1)) * c, d = (x - cx) * (x - cx) + (z - cz) * (z - cz); if (d < bd && s.pick(x, z, hash2i(i, j, s.salt + 2)) > 0) { bd = d; best = [x, z]; } } return best; };
/* draws the small shadow map for this frame. It is centred on whole steps of its own grain, so it does not shimmer as you move */
BL.maskStep = (r, cam, back) => { const on = mask.on && U.uSun.value.y > .012, g = 2 * mask.R / mask.size; U.uMask.value.set(Math.round(cam.x / g) * g, Math.round(cam.z / g) * g, mask.R, on ? 1 : 0); if (!on) return;
  const xr = r.xr.enabled; r.xr.enabled = false; r.setRenderTarget(mask.rt); r.setClearColor(0x000000, 1); r.clear(); r.render(mask.scene, mask.cam); r.setRenderTarget(back); r.setClearColor(0x0b0a09, 1); r.xr.enabled = xr; };
BL.plantStep = (cam, all) => {
  for (const s of plants.sets) {
    if (!s.job && Math.hypot(cam.x - s.at.x, cam.z - s.at.z) > s.redo) s.job = choose(s, cam.x, cam.z);
    if (s.job) { let r = s.job.next(); while (all && !r.done) r = s.job.next(); if (r.done) s.job = null; }
  }
  /* how dark a shadow is: what the light itself gave that spot, against what the sky still gives it */
  { const L = U.uSunCol.value, A = U.uSkyCol.value, e = Math.max(U.uSun.value.y, 0) * .92; U.uShade.value.set(L.x * e / (L.x * e + A.x + 1e-5), L.y * e / (L.y * e + A.y + 1e-5), L.z * e / (L.z * e + A.z + 1e-5)); }
  { const s = plants.self, on = BL.me.size === 'hare' && !BL.q.get('noself'); s.geo.instanceCount = on ? 1 : 0; if (on) { s.arr[0] = BL.me.x; s.arr[1] = BL.me.z; s.arr[2] = BL.me.S * BL.head.H / .30; s.arr[3] = (BL.me.yaw + BL.head.yaw) / (2 * Math.PI); s.attr.needsUpdate = true; } }
};
