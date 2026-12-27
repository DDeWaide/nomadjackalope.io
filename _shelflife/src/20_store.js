/* ---------- The building and its furniture ----------
Made by _shelflife/bake/store (geometry from LAY, baked once: run bake/store/all.sh again after a change of 15_layout.js).
SL.STORE.load()            data/store.bin + .json, data/surf_a.ktx2 (colour), data/surf_n.ktx2 (normal, roughness)
SL.STORE.update(W, dt)     moves what opens, picks the size class of every piece by distance to SL.ME.head
SL.STORE.parts             { name: { name, kind, grab: Vector3 (where a hand takes it, moves along), open: 0..1 now, want: 0..1 wanted, both (swings either way: -1..1) } }
SL.STORE.set(name, v, now) opens (1) or shuts (0) a thing.   SL.STORE.at(p, r) the nearest thing one could take hold of
   freezer0..15  swingAL AR BL BR (give way by themselves to whoever walks)  doorA doorB doorBreak doorOffice  stall1..4  tank1..4  hatch  grille  dock1 dock2  panel  baler  fridge fridgetop  microwave  locker0..5  safe  fireexit (locked)  sky0..47 stk-22 ... (roof windows, open = broken)
SL.STORE.chunks            [{ name, lo, hi, mesh }] boxes of the pieces, for whoever wants to cull along
SL.STORE.solids            boxes of things that are not in LAY.solids and stop a person (front glass, carts, tables, loads in the stock room), same form
SL.STORE.signs             where the printed signs hang */
const STORE = SL.STORE = { group: new THREE.Group(), parts: {}, list: [], chunks: [], solids: [], signs: [], near: 4.5, mid: 13.5 };
{
  const K = STORE, U = { uA: { value: null }, uN: { value: null }, uPart: { value: null } }; K.U = U; K.group.name = 'store';
  const VERT = /* glsl */`
in vec4 aP; in vec4 aN; in vec4 aT; in vec2 aUv; in vec4 aC; in vec4 aM;
out highp vec3 vP; out vec3 vN; out vec3 vT; out highp vec2 vUv; out vec4 vC; flat out vec4 vM; flat out float vL;
#ifdef PARTS
uniform highp vec4 uPart[PARTS * 2];
vec3 turn(vec3 p, vec3 k, float a){ float c = cos(a), s = sin(a); return p * c + cross(k, p) * s + k * dot(k, p) * (1. - c); }
#endif
void main(){
  highp vec3 p = (modelMatrix * vec4(aP.xyz, 1.)).xyz; vec3 n = aN.xyz, t = aT.xyz;
#ifdef PARTS
  int i = int(aT.w + .5) * 2 - 2; highp vec4 P = uPart[i], Q = uPart[i + 1]; if (Q.w > -.5) { p += Q.xyz * Q.w; p.y = min(p.y, P.x); } else { p = turn(p - P.xyz, Q.xyz, P.w) + P.xyz; n = turn(n, Q.xyz, P.w); t = turn(t, Q.xyz, P.w); }
#endif
  vP = p; vN = n; vT = t; vUv = vec2(aUv.x, -aUv.y) / 4096.; vC = vec4(aC.rgb * (aC.rgb * (aC.rgb * .305306011 + .682171111) + .012522878), aC.a); vM = vec4(aM.x * .01, aM.yz / 255., aM.w); vL = aN.w; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
  const FRAG = /* glsl */`
in highp vec3 vP; in vec3 vN; in vec3 vT; in highp vec2 vUv; in vec4 vC; flat in vec4 vM; flat in float vL;
uniform mediump sampler2DArray uA; uniform mediump sampler2DArray uN;
void main(){
  vec3 a = texture(uA, vec3(vUv, vL)).rgb; vec3 q = texture(uN, vec3(vUv, vL)).rgb; vec3 v = normalize(cameraPosition - vP), N = normalize(vN);
#ifdef LEAF
  if (dot(a, vec3(1.)) < .014) discard; vec3 alb = a * vC.rgb; frag = slOut(slShadeEx(vP, N, v, alb, .55, 0., vC.a, alb * vec3(.7, .8, .3)), 1.);
#else
  vec2 m = q.xy * 2. - 1.; float ml = length(m); bool fl = vM.w > .5 && vM.w < 2.5; /* eight bits are too coarse for a mirror: what is nearly flat is flat */ m *= fl ? .6 * smoothstep(.03, .09, ml) : smoothstep(.010, .035, ml); vec3 T = normalize(vT - N * dot(vT, N)), B = cross(N, T); vec3 n = normalize(N * sqrt(max(1. - dot(m, m), .05)) + T * m.x + B * m.y);
  float f = vM.w, ao = vC.a, r = q.z * vM.x, me = vM.y; vec3 alb = a * vC.rgb;
  if (f > .5 && f < 2.5) {
    vec4 g = texture(uA, vec3((vP.x + 30.) / 76., (vP.z + 31.) / 56., 15.)); ao = g.b; float w = g.r, s = g.g; vec3 k = mix(vec3(.42, .36, .29), vec3(1.), w); alb *= k * mix(.55, 1., s); r = min(r + (1. - w) * .16 + (1. - s) * .12, .5 + r * .1);
    if (f > 1.5) { highp vec2 c = floor(vP.xz / .3 + .001); float h = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.547); alb *= .955 + .07 * h; n = normalize(n + vec3(h - .5, 0., fract(h * 7.7) - .5) * .0045); r += (fract(h * 17.3) - .5) * .05; }
  } else if (f > 4.5 && f < 5.5) { float y = vP.y; alb *= mix(vec3(.70, .66, .60), vec3(1.), smoothstep(-.05, .55, y + (a.g - .7) * 1.2)); }
  if (me > .5 || vM.x < 1.3) r = min(r, .6); else r = max(r, .64); if (vP.z < -26.94 && vP.y < 2.72 && vP.x > -14. && vP.x < 8.) r = max(r, .64);
  /* the daylight is stored coarsely: keep the bright garden from shining round the wall between */
  highp vec3 p = vP; p.x = p.x < 29.97 ? min(p.x, 29.45) : max(p.x, 30.6);
  vec3 c = slShade(p, n, v, alb, r, me, ao);
  if (f > 3.5 && f < 4.5) { float up = abs(N.y); c += alb * mix(slSide * 1.25, slUp * .62, smoothstep(.3, .9, up)) * (.72 + .28 * n.y + .2 * dot(n, T)); }
  else if (f > 7.5 && f < 8.5) c += alb * slUp * (.10 + .55 * smoothstep(5.8, 6.25, vP.y)) * ao;
  frag = slOut(c, 1.);
#endif
}`;
  const GV = VERT.replace('in vec4 aP;', 'in vec4 aP; in vec4 aG; out vec4 vG;').replace('vP = p;', 'vP = p; vG = aG;');
  /* glass: what it mirrors, a little dust, and fog where the cold still sits. Colour already multiplied by its cover */
  const GLASS = /* glsl */`
in highp vec3 vP; in vec3 vN; in vec4 vG; uniform mediump sampler2DArray uA;
void main(){
  vec3 v = normalize(cameraPosition - vP), n = normalize(vN); if (dot(n, v) < 0.) n = -n; float d = texture(uA, vec3(vG.xy * vec2(.6, .6), 5.)).g, e = 1. - texture(uA, vec3(vG.xy * .37 + .3, 1.)).g;
  float dust = .035 + .22 * (1. - smoothstep(.60, .84, d)), fog = vG.z * smoothstep(.5, .04, vG.w + (e - .55) * .5) * .5; float a = clamp(dust + fog, 0., .9);
  vec3 c = slShade(vP, n, v, vec3(0.), .07, 0., 1.) + slAmb(vP, n) * vec3(.82, .86, .86) * a; vec4 o = slOut(c, 1.); float nv = max(dot(n, v), 0.); frag = vec4(o.rgb, clamp(a + .05 + .55 * pow(1. - nv, 4.), 0., 1.));
}`;
  const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.matrixAutoUpdate = false; K.group.add(o); return o; };
  K.load = async () => {
    const base = SL.base || 'data/', [J, bin, A, N] = await Promise.all([SL.json(base + 'store.json'), SL.bytes(base + 'store.bin'), SL.tex(base + 'surf_a.ktx2', { aniso: 8 }), SL.tex(base + 'surf_n.ktx2', { aniso: 2 })]); await THREE.MeshoptDecoder.ready; const D = THREE.MeshoptDecoder, src = new Uint8Array(bin);
    for (const t of [A, N]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; } U.uA.value = A; U.uN.value = N; K.J = J; K.solids = J.solids;
    const np = J.parts.length, pv = U.uPart.value = new Float32Array(np * 8); K.pv = pv; const opaque = K.mat = SL.shader({ vertex: VERT, fragment: FRAG, uniforms: U }), leaf = SL.shader({ vertex: VERT, fragment: FRAG, uniforms: U, defines: { LEAF: 1, SL_FLAT: 1 } }), moving = SL.shader({ vertex: VERT, fragment: FRAG, uniforms: U, defines: { PARTS: np } });
    for (const c of J.chunks) {
      const vb = new Uint8Array(c.nv * 28), ib = new Uint8Array(c.ni * 4); D.decodeGltfBuffer(vb, c.nv, 28, src.subarray(c.v[0], c.v[0] + c.v[1]), 'ATTRIBUTES'); D.decodeGltfBuffer(ib, c.ni, 4, src.subarray(c.i[0], c.i[0] + c.i[1]), 'TRIANGLES');
      const s16 = new Int16Array(vb.buffer), u16 = new Uint16Array(vb.buffer), i8 = new Int8Array(vb.buffer), P = new Int16Array(c.nv * 4), nn = new Int8Array(c.nv * 4), tt = new Int8Array(c.nv * 4), uv = new Uint16Array(c.nv * 2), cc = new Uint8Array(c.nv * 4), mm = new Uint8Array(c.nv * 4);
      for (let i = 0; i < c.nv; i++) { const h = i * 14, b = i * 28, q = i * 4; P[q] = s16[h]; P[q + 1] = s16[h + 1]; P[q + 2] = s16[h + 2]; for (let k = 0; k < 4; k++) { nn[q + k] = i8[b + 8 + k]; tt[q + k] = i8[b + 12 + k]; cc[q + k] = vb[b + 20 + k]; mm[q + k] = vb[b + 24 + k]; } uv[i * 2] = u16[h + 8]; uv[i * 2 + 1] = u16[h + 9]; }
      const g = new THREE.BufferGeometry(), set = (n, a, s, z) => g.setAttribute(n, new THREE.BufferAttribute(a, s, z)); set('aP', P, 4, true); set('aN', nn, 4, false); set('aT', tt, 4, false); set('aUv', uv, 2, false); set('aC', cc, 4, true); set('aM', mm, 4, false); const idx = new Uint32Array(ib.buffer); g.setIndex(new THREE.BufferAttribute(c.nv < 65536 ? new Uint16Array(idx) : idx, 1)); for (const k in g.attributes) g.attributes[k].onUpload(function () { this.array = null; });
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.hypot(c.hi[0] - c.lo[0], c.hi[1] - c.lo[1], c.hi[2] - c.lo[2]) / 2 / c.s); const o = mesh(g, c.name === 'parts' ? moving : c.name === 'leaf' ? leaf : opaque, 'store ' + c.name); o.matrix.makeScale(c.s, c.s, c.s).setPosition(...c.c); o.matrixWorld.copy(o.matrix); if (c.name === 'parts') { o.frustumCulled = false; K.moving = o; } c.mesh = o; K.chunks.push(c); }
    /* what opens */
    for (const [i, p] of J.parts.entries()) { K.parts[p.name] = Object.assign(p, { i, now: p.open, want: p.open, grab0: new THREE.Vector3(...p.grab), grab: new THREE.Vector3(...p.grab), speed: p.slide ? .5 : 2.2, v: 0 }); K.list.push(p); place(p); }
    glass(J); roofs(); await signs(J, base); K.group.matrixAutoUpdate = false; K.update(null, 0);
  };
  const ax = new THREE.Vector3(), pivot = new THREE.Vector3();
  const place = p => { const o = p.i * 8, v = K.pv; ax.set(...p.axis); if (p.slide) { v[o] = p.clip || 99; v[o + 4] = p.axis[0]; v[o + 5] = p.axis[1]; v[o + 6] = p.axis[2]; v[o + 7] = p.now * p.slide; p.grab.copy(p.grab0).addScaledVector(ax, p.now * p.slide); } else { v[o] = p.pivot[0]; v[o + 1] = p.pivot[1]; v[o + 2] = p.pivot[2]; v[o + 3] = p.now * p.turn; v[o + 4] = p.axis[0]; v[o + 5] = p.axis[1]; v[o + 6] = p.axis[2]; v[o + 7] = -1; pivot.set(...p.pivot); p.grab.copy(p.grab0).sub(pivot).applyAxisAngle(ax, p.now * p.turn).add(pivot); } };
  const glass = J => { const V = [], Nn = [], Tt = [], G = [], I = []; for (const [a, b, y0, y1, part, fog] of J.glass) { const n = V.length / 4, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; for (const [q, y, u, w] of [[a, y0, 0, 0], [b, y0, 1, 0], [b, y1, 1, 1], [a, y1, 0, 1]]) { V.push(q[0], y, q[1], 0); Nn.push(-dz / L, 0, dx / L, 0); Tt.push(0, 0, 0, part); G.push(u * L + n * .37, w * (y1 - y0), fog, w); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const g = new THREE.BufferGeometry(), nv = V.length / 4; g.setAttribute('aP', new THREE.Float32BufferAttribute(V, 4)); g.setAttribute('aN', new THREE.Float32BufferAttribute(Nn, 4)); g.setAttribute('aT', new THREE.Float32BufferAttribute(Tt, 4)); g.setAttribute('aG', new THREE.Float32BufferAttribute(G, 4)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(new Float32Array(nv * 2), 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(new Float32Array(nv * 4).fill(1), 4)); g.setAttribute('aM', new THREE.Float32BufferAttribute(new Float32Array(nv * 4), 4)); g.setIndex(I);
    const vert = GV.replace('int i = int(aT.w + .5) * 2 - 2;', 'int i = max(int(aT.w + .5) * 2 - 2, 0);').replace('if (Q.w > -.5)', 'if (aT.w < .5) {} else if (Q.w > -.5)'), m = SL.shader({ vertex: vert, fragment: GLASS, uniforms: U, defines: { PARTS: J.parts.length }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); const o = K.glass = mesh(g, m, 'store glass'); o.frustumCulled = false; o.renderOrder = 5; };
  /* the clear domes on the roof. broken: gone but for a few teeth in the frame */
  const roofs = () => { const V = [], I = [], nx = 6, nz = 10; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = i / nx - .5, z = j / nz - .5, e = (1 - Math.pow(abs(x * 2), 3.5)) * (1 - Math.pow(abs(z * 2), 4.5)); V.push(x * 1.34, Math.pow(max(e, 0), .55) * .24, z * 2.64); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, d, a, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); g.computeVertexNormals(); const L = LAY.lights.roof, m = SL.shader({ side: THREE.DoubleSide, uniforms: U, vertex: 'out highp vec3 vP; out vec3 vN; out vec2 vQ; flat out float vK; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vP = w.xyz; vN = normal; vQ = position.xz; vK = instanceMatrix[3].x * .37 + instanceMatrix[3].z * .11; gl_Position = projectionMatrix * viewMatrix * w; }', fragment: /* glsl */`
in highp vec3 vP; in vec3 vN; in vec2 vQ; flat in float vK; uniform mediump sampler2DArray uA;
void main(){ vec3 v = normalize(cameraPosition - vP), n = normalize(vN); if (dot(n, v) < 0.) n = -n; vec2 q = fract(vQ * 22.) - .5; float pr = 1. - .22 * smoothstep(.2, .5, max(abs(q.x), abs(q.y))) + .10 * (q.x + q.y); float d = texture(uA, vec3(vQ * .4 + vK, 1.)).g, e = max(abs(vQ.x) / .65, abs(vQ.y) / 1.3), dirt = mix(1., .55, smoothstep(.72, 1.02, e + (.32 - d) * .7)) * (.80 + .5 * d); vec3 c = slUp * vec3(.97, 1., .99) * pr * dirt * 1.02 + slShade(vP, n, v, vec3(.55), .25, 0., 1.) * .25;
#ifdef TEETH
c = c * .42 + slUp * .12 * vec3(.8, 1., .95);
#endif
frag = slOut(c, 1.); }` });
    const o = K.sky = new THREE.InstancedMesh(g, m, L.length); o.name = 'store roof windows'; o.frustumCulled = false; const M = new THREE.Matrix4(); L.forEach((r, i) => { M.makeTranslation(r.x, r.y + .4, r.z); o.setMatrixAt(i, M); const p = K.parts[r.id] = { name: r.id, kind: 'sky', sky: i, now: 0, want: 0, open: 0, r, grab: new THREE.Vector3(r.x, r.y + .4, r.z), speed: 9 }; K.list.push(p); }); K.group.add(o); o.matrixAutoUpdate = false;
    /* the teeth that stay in the frame of a broken one */
    const T = [], r = RND(41), side = (x, z, dx, dz, n, nx, nz) => { for (let i = 0; i < n; i++) { const a = (i + r() * .35) / n, b = (i + .65 + r() * .35) / n, c = (a + b) / 2 + (r() - .5) * .1, l = .05 + r() * r() * .32; T.push(x + dx * a, .02, z + dz * a, x + dx * b, .02, z + dz * b, x + dx * c + nx * l, .03 + r() * .1, z + dz * c + nz * l); } }; side(-.66, -1.31, 1.32, 0, 9, 0, 1); side(-.66, 1.31, 1.32, 0, 9, 0, -1); side(-.66, -1.31, 0, 2.62, 16, 1, 0); side(.66, -1.31, 0, 2.62, 16, -1, 0); const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); t.computeVertexNormals(); const q = K.teeth = new THREE.InstancedMesh(t, m.clone(), L.length); q.material.uniforms = m.uniforms; q.material.defines = Object.assign({}, m.defines, { TEETH: 1 }); q.name = 'store broken roof windows'; q.frustumCulled = false; q.visible = false; M.makeScale(0, 0, 0); for (let i = 0; i < L.length; i++) q.setMatrixAt(i, M); K.group.add(q); q.matrixAutoUpdate = false; };
  const M0 = new THREE.Matrix4(), breakSky = p => { M0.makeTranslation(p.r.x, p.r.y + .4, p.r.z); if (p.now > .5) M0.scale(ax.set(0, 0, 0)); K.sky.setMatrixAt(p.sky, M0); K.sky.instanceMatrix.needsUpdate = true; M0.makeTranslation(p.r.x, p.r.y + .4, p.r.z); if (p.now <= .5) M0.scale(ax.set(0, 0, 0)); K.teeth.setMatrixAt(p.sky, M0); K.teeth.instanceMatrix.needsUpdate = true; K.teeth.visible = K.list.some(q => q.kind === 'sky' && q.now > .5); if (SL.LIGHT && SL.LIGHT.roof) SL.LIGHT.roof(p.name, p.now > .5); };
  K.set = (n, v, now) => { const p = K.parts[n]; if (!p || p.kind === 'locked') return false; p.want = p.both ? clamp(v, -1, 1) : clamp(v); if (now) { p.now = p.want; p.open = abs(p.now); p.sky !== undefined ? breakSky(p) : place(p); } return true; };
  K.at = (q, r = .25, kind) => { let b = null, d = r * r; for (const p of K.list) { if (kind ? p.kind !== kind : p.sky !== undefined) continue; const e = p.grab.distanceToSquared(q); if (e < d) { d = e; b = p; } } return b; };
  /* printed signs: { id, c middle, u half of the width, v half of the height }. Artwork: labels.json, page and place by id. What has none yet gets a plain board drawn here */
  const signs = async (J, base) => {
    let S = {}, L = null; try { L = await SL.json(base + 'labels.json'); S = L.signs || {}; } catch (e) { } const by = {}, miss = []; K.signs = J.signs; for (const s of J.signs) { const r = S[s.id]; if (r) (by[r[0]] = by[r[0]] || []).push([s, r.slice(1)]); else miss.push(s); }
    const make = (list, tex) => { const V = [], Nn = [], T = [], I = [], a = new THREE.Vector3(), b = new THREE.Vector3(); for (const [s, r] of list) { const n = a.set(...s.u).cross(b.set(...s.v)).normalize(), k = V.length / 3; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { for (let i = 0; i < 3; i++) V.push(s.c[i] + s.u[i] * p + s.v[i] * q); Nn.push(n.x, n.y, n.z); T.push(r[0] + (p + 1) / 2 * r[2], r[1] + (q + 1) / 2 * r[3]); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); const m = SL.shader({ uniforms: { uS1: { value: tex } }, vertex: 'out highp vec3 vP; out vec3 vN; out highp vec2 vT; void main(){ vP = position; vN = normal; vT = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragment: 'in highp vec3 vP; in vec3 vN; in highp vec2 vT; uniform sampler2D uS1; void main(){ vec4 c = texture(uS1, vT); frag = slOut(slShade(vP, normalize(vN), normalize(cameraPosition - vP), c.rgb, .45, 0., 1.), 1.); }' }); const o = mesh(g, m, 'store signs'); o.frustumCulled = false; (K.signMeshes = K.signMeshes || []).push(o); };
    for (const pg in by) make(by[pg], K.page ? await K.page(+pg) : await SL.tex(base + L.pages[pg], { srgb: true, aniso: 8 }));
    if (miss.length) { const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d'), ids = [...new Set(miss.map(s => s.id))], n = ceil(sqrt(ids.length)), w = 1024 / n, at = {}; ids.forEach((id, i) => { const x = i % n * w, y = floor(i / n) * w; at[id] = [x / 1024, 1 - (y + w) / 1024, w / 1024, w / 1024]; g.fillStyle = '#1c6a66'; g.fillRect(x, y, w, w); g.fillStyle = '#f6f3ea'; g.font = `800 ${w / 7}px Arial`; g.textAlign = 'center'; g.fillText(id.replace(/^\w+_/, ''), x + w / 2, y + w / 2, w * .9); }); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; make(miss.map(s => [s, at[s.id]]), t); }
  };
  /* ---- every picture ---- */
  const eye = new THREE.Vector3(0, 1.65, 18), DOOR = [[-9.7, 'A'], [10.3, 'B']];
  K.update = (W, dt) => {
    if (!K.J) return; if (SL.ME && SL.ME.head) eye.copy(SL.ME.head);
    /* swing doors lean away from whoever stands in them and fall shut behind */
    for (const [x, n] of DOOR) { const dz = eye.z + 21, on = abs(eye.x - x) < 1.45 && abs(dz) < 1.25, c = K.cart && abs(K.cart.x - x) < 1.6 && abs(K.cart.z + 21) < 1.4 ? K.cart.z + 21 : 0; for (const [s, k] of [['L', 1], ['R', 1]]) { const p = K.parts['swing' + n + s]; if (!p || p.held) continue; if (on || c) { if (!p.dir) p.dir = (on ? dz : c) > 0 ? -1 : 1; p.want = p.dir * clamp(1.35 - abs(on ? dz : c) * .5); p.speed = 4; } else { p.want = 0; p.dir = 0; p.speed = 1.3; } } }
    let moved = false; for (const p of K.list) { if (p.now === p.want) continue; const d = p.want - p.now, s = p.speed * dt * (p.slide ? 1 : clamp(abs(d) * 3 + .12, .12, 1)); p.now = abs(d) <= s ? p.want : p.now + sign(d) * s; p.open = abs(p.now); if (p.sky !== undefined) breakSky(p); else place(p); moved = true; if (p.now === p.want) SL.tell('door', p); }
    if (moved && K.moving) K.moving.material.uniformsNeedUpdate = true;
    /* what can be seen at all, and how finely */
    const P = K.parts, shut = ['swingAL', 'swingAR', 'swingBL', 'swingBR'].every(n => P[n].open < .03), back = eye.z < -20.9, byDoor = DOOR.some(([x]) => Math.hypot(eye.x - x, eye.z + 21) < (back ? 3.2 : 7)), thru = !shut || byDoor, inn = eye.z < -26.8 && eye.x > -14.2 && eye.x < 8.2, wc = inn || ['doorA', 'doorB', 'doorBreak', 'doorOffice'].some(n => P[n].open > .02);
    for (const c of K.chunks) { const m = c.mesh, n = c.name; let v = true; if (n === 'stock') v = back || thru; else if (n === 'rooms') v = back && wc; else if (n === 'out') v = !back; else if (n === 'garden') v = !back && (eye.x > 6 || abs(eye.z + 10) < 9); else if (n === 'shell' || n[0] === 'c') v = !back || thru; m.visible = v; if (!v) continue;
      const dx = max(c.lo[0] - eye.x, 0, eye.x - c.hi[0]), dy = max(c.lo[1] - eye.y, 0, eye.y - c.hi[1]), dz = max(c.lo[2] - eye.z, 0, eye.z - c.hi[2]), d = Math.hypot(dx, dy, dz), k = c.k === undefined ? 0 : c.k, q = SL.tier && SL.tier.id === 'pc' ? 1.7 : 1, a = K.near * q, b = K.mid * q; const l = d < a + (k === 0 ? .6 : 0) ? 0 : d < b + (k <= 1 ? 1 : 0) ? 1 : 2; if (l !== c.k) { c.k = l; m.geometry.setDrawRange(c.lod[l][0], c.lod[l][1]); } }
  };
}
