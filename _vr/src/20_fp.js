/* ---------- Fliegenpilz in the chest ----------
   Runs inside the game's own function, after its sources, so every name of the game is in reach. */
VR.look.fp = { glsl: `
uniform vec3 uTint_; uniform float uExp_, uFade_, uTripV_, uFlyV_;
vec3 vrGrade(vec3 c){ c *= uTint_ * uExp_; float m = max(c.r, max(c.g, c.b)); c *= mix(1., 1.15 / max(m, .001), smoothstep(1., 3.2, m) * .82); c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); float l = dot(c, vec3(.299, .587, .114)); c = max(mix(vec3(l), c, mix(1.06, mix(1.08, .98, uFlyV_), uTripV_)), 0.); c = mix(c, c * vec3(1.05, 1.01, .93), smoothstep(.4, .95, l) * .5); c = pow(max(c, 0.), vec3(1. / 2.2)); return mix(c, vec3(.045, .055, .13), uFade_); }`,
  uniforms: { uTint_: null, uExp_: null, uFade_: null, uTripV_: U.uTrip, uFlyV_: U.uFly } };
/* the last pass of the flat game never runs here: only its numbers are used, by the grade above */
Post.size = (w, h) => { Post.w = w; Post.h = h; }; Post.render = () => { };

/* --- materials: which ones may be cut open in front of him --- */
{ const paint0 = painted; painted = (m, o = {}) => { if (o.see) m.userData.vr = Object.assign(m.userData.vr || {}, { see: true }); return paint0(m, o); }; }

/* --- static geometry in cells, so only what the chest shows is drawn --- */
const VkCell = 12, vkTiles = [];
function vkSplit(me, parent) {
  const g = me.geometry, I = g.index, P = g.attributes.position; if (!I || I.count < 1800) return false; g.computeBoundingBox(); const b = g.boundingBox, sx = b.max.x - b.min.x, sz = b.max.z - b.min.z; if (Math.max(sx, sz) < 24) return false;
  const cells = new Map(); for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), c = I.getX(i + 1), d = I.getX(i + 2), x = (P.getX(a) + P.getX(c) + P.getX(d)) / 3, z = (P.getZ(a) + P.getZ(c) + P.getZ(d)) / 3, k = Math.floor(x / VkCell) + ',' + Math.floor(z / VkCell); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(a, c, d); }
  if (cells.size < 2) return false;
  for (const l of cells.values()) { /* own small buffers per cell: the headset only reads what it draws */
    const map = new Map(), idx = new Uint32Array(l.length); let n = 0; for (let i = 0; i < l.length; i++) { let q = map.get(l[i]); if (q === undefined) map.set(l[i], q = n++); idx[i] = q; }
    const G2 = new T.BufferGeometry(); for (const nme in g.attributes) { const A = g.attributes[nme], s = A.itemSize, src = A.array, out = new src.constructor(n * s); for (const [o, q] of map) for (let e = 0; e < s; e++) out[q * s + e] = src[o * s + e]; G2.setAttribute(nme, new T.BufferAttribute(out, s, A.normalized)); }
    G2.setIndex(new T.BufferAttribute(n < 65536 ? new Uint16Array(idx) : idx, 1)); G2.computeBoundingBox(); G2.computeBoundingSphere();
    const m = new T.Mesh(G2, me.material); m.castShadow = me.castShadow; m.receiveShadow = me.receiveShadow; m.name = me.name; m.renderOrder = me.renderOrder; m.matrixAutoUpdate = false; m.position.copy(me.position); m.quaternion.copy(me.quaternion); m.scale.copy(me.scale); m.updateMatrix(); parent.add(m); vkTiles.push({ m, b: G2.boundingBox.clone().applyMatrix4(m.matrix), scene: parent });
  }
  return true;
}
{ const build0 = Batch.prototype.build; Batch.prototype.build = function (parent, o = {}) { const out = build0.call(this, parent, o); if (parent.isScene) for (const k in out) if (vkSplit(out[k], parent)) { parent.remove(out[k]); out[k].geometry.dispose(); } return out; }; }

/* Instances: the game keeps its own list; the chest draws a second one that holds only those inside the window */
const vkInst = [];
function vkMirror(src) {
  const n = src.instanceMatrix.count, vil = src.parent === village.scene; if (src.userData.vk || n < (vil ? 4 : 12) || !src.parent.isScene) return; const g = new T.BufferGeometry(), own = [];
  for (const k in src.geometry.attributes) { const A = src.geometry.attributes[k]; if (!A.isInstancedBufferAttribute) { g.setAttribute(k, A); continue; } const B = new T.InstancedBufferAttribute(new Float32Array(A.count * A.itemSize), A.itemSize); B.setUsage(T.DynamicDrawUsage); g.setAttribute(k, B); own.push([k, A, B]); }
  g.index = src.geometry.index; for (const gr of src.geometry.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  const m = new T.InstancedMesh(g, src.material, n); m.frustumCulled = false; m.castShadow = src.castShadow; m.receiveShadow = src.receiveShadow; m.renderOrder = src.renderOrder; m.name = src.name; m.instanceMatrix.setUsage(T.DynamicDrawUsage); if (src.instanceColor) m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  src.geometry.computeBoundingSphere(); src.userData.vk = m; src.layers.set(9); m.count = 0; src.parent.add(m); vkInst.push({ src, m, own, r: src.geometry.boundingSphere.radius + src.geometry.boundingSphere.center.length(), ver: -1, key: '' });
}
const vkUp = (A, n) => { A.clearUpdateRanges(); A.addUpdateRange(0, n * A.itemSize); A.needsUpdate = true; };
const vkWood = { x: 0, z: 0, yaw: 0 };
function vkCull(o, scene) { /* the window in world units, turned with it. The margin lets shadows fall in from outside */
  if (vkLite(o, scene)) return;   /* fp/light.js: inside the forest, on a headset's own chip */
  /* in first person all of the forest up to where the haze closes stays, and the lists are made anew only every three steps. A headset alone leaves out what lies behind him.
     On a PC god mode and the flight do the same with their own reach: sending sixty lists to the card for every half step cost more than the few things too many */
  const pc = VR.im && VR.tier.id === 'high', wood = scene === forest.scene, near = wood && (VR.persp === 'first' || pc), far = pc && !wood, S = o.s, reach = Math.max(WIN.x, WIN.z) * S * VR.wide + 8, hx = near ? VR.persp === 'first' ? 52 : 60 : far ? reach : WIN.x * S * VR.wide, hz = near || far ? hx : WIN.z * S * VR.wide, c = near || far ? 1 : Math.cos(o.yaw), s = near || far ? 0 : Math.sin(o.yaw), M = wood ? 5 : 7, back = near && VR.tier.id !== 'high' ? Math.round(VR.me.yaw / .2618) : null, bx = back === null ? 0 : -Math.sin(back * .2618), bz = back === null ? 0 : -Math.cos(back * .2618);
  if (near || far) { const q = near ? 3 : 8, me = VR.persp === 'first' && near ? K : o; vkWood.x = Math.round(me.x / q) * q; vkWood.z = Math.round(me.z / q) * q; vkWood.yaw = 0; o = vkWood; }
  for (const t of vkTiles) if (t.scene === scene) { const b = t.b, cx = (b.min.x + b.max.x) / 2 - o.x, cz = (b.min.z + b.max.z) / 2 - o.z, ex = (b.max.x - b.min.x) / 2, ez = (b.max.z - b.min.z) / 2, lx = cx * c - cz * s, lz = cx * s + cz * c, rx = ex * Math.abs(c) + ez * Math.abs(s), rz = ex * Math.abs(s) + ez * Math.abs(c); t.m.visible = Math.abs(lx) < hx + rx + (t.m.castShadow ? M : 0) && Math.abs(lz) < hz + rz + (t.m.castShadow ? M : 0); }
  const key = [o.x, o.z, o.yaw * 20, near || far ? hx : S * VR.wide].map(v => Math.round(v * 2)).join() + (near ? 'f' + back : '');
  for (const t of vkInst) { const a = t.src; if (a.parent && a.parent !== t.m.parent) a.parent.add(t.m); let p = a.parent, on = a.visible; while (p && on && p !== scene) { on = p.visible; p = p.parent; } t.m.visible = on && p === scene; if (!t.m.visible) continue; let ver = a.instanceMatrix.version + (a.instanceColor ? a.instanceColor.version * 1e7 : 0) + a.count * 1e9; for (const q of t.own) ver += q[1].version * 1e4; if (t.key === key && t.ver === ver) continue; t.key = key; t.ver = ver;
    const A = a.instanceMatrix.array, B = t.m.instanceMatrix.array, C = a.instanceColor && a.instanceColor.array, D = C && t.m.instanceColor.array; let n = 0;
    for (let i = 0; i < a.count; i++) { const j = i * 16, k = Math.max(Math.abs(A[j]) + Math.abs(A[j + 1]) + Math.abs(A[j + 2]), Math.abs(A[j + 4]) + Math.abs(A[j + 5]) + Math.abs(A[j + 6])), r = t.r * k + (a.castShadow ? M : 0); if (k < 1e-4) continue; const x = A[j + 12] - o.x, z = A[j + 14] - o.z; if (Math.abs(x * c - z * s) > hx + r || Math.abs(x * s + z * c) > hz + r) continue; if (back !== null && x * bx + z * bz < .3 * Math.sqrt(x * x + z * z) - 8 - r) continue; const e = n * 16; for (let f = 0; f < 16; f++) B[e + f] = A[j + f]; if (C) { D[n * 3] = C[i * 3]; D[n * 3 + 1] = C[i * 3 + 1]; D[n * 3 + 2] = C[i * 3 + 2]; } for (const [, P, Q] of t.own) { const q = P.itemSize; for (let f = 0; f < q; f++) Q.array[n * q + f] = P.array[i * q + f]; } n++; }
    t.m.count = n; if (!n) continue; vkUp(t.m.instanceMatrix, n); if (C) vkUp(t.m.instanceColor, n); for (const q of t.own) vkUp(q[2], n); }
}

/* Single things (presents, mushrooms, robins, the sled) that stand outside the window are not drawn at all */
const vkSph = new T.Sphere(), vkBox = new T.Box3();
function vkOutside(o, scene) {
  const S = o.s, hx = WIN.x * S * VR.wide, hz = WIN.z * S * VR.wide, c = Math.cos(o.yaw), s = Math.sin(o.yaw);
  for (const m of scene.children) { const d = m.userData; if (d.vkR === undefined) { d.vkR = -1; if (m === VR.rig || m.isLight || m.isInstancedMesh || m.isPoints || (!m.isMesh && !m.isGroup) || (m.isMesh && m.material.isShaderMaterial && !m.frustumCulled && m.position.lengthSq() < 1e-4)) continue; if (m.isGroup) { const p = m.position.clone(); let any = 0; m.traverse(q => { if (q.isMesh) any = 1; if (q.isInstancedMesh) any = -99; }); if (any < 1) { if (!any) d.vkR = undefined; continue; } vkBox.setFromObject(m); if (vkBox.isEmpty()) continue; vkBox.getBoundingSphere(vkSph); d.vkR = vkSph.radius + vkSph.center.distanceTo(p) + .6; } else { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const q = m.geometry.boundingSphere; d.vkR = (q.radius + q.center.length()) * m.scale.x + .3; } }
    if (d.vkR < 0) continue; const x = m.position.x - o.x, z = m.position.z - o.z, r = d.vkR, out = Math.abs(x * c - z * s) > hx + r || Math.abs(x * s + z * c) > hz + r; if (out === d.vkOff) continue; d.vkOff = out; m.traverse(q => { if (!q.isMesh) return; if (q.userData.vkL === undefined) q.userData.vkL = q.layers.mask; if (q.userData.vkL !== 1 << 9) q.layers.mask = out ? 1 << 9 : q.userData.vkL; }); }
}

/* --- figures: dozens of small parts become one body per material. The game still moves the parts; each part is a bone --- */
const vkZero = new T.Matrix4().makeScale(0, 0, 0);
function vkFuse(root) {
  const parts = [], by = new Map(); root.updateMatrixWorld(true); root.traverse(m => { if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || Array.isArray(m.material) || m.userData.vkf || m.userData.vkKeep) return; m.userData.vkf = 1; const i = parts.push(m) - 1; let l = by.get(m.material); if (!l) by.set(m.material, l = []); l.push(i); }); if (parts.length < 3) return null;
  const shade = [], sk = new T.Skeleton(parts, parts.map(() => new T.Matrix4())); sk.update = function () { const B = this.boneMatrices; for (let i = 0; i < parts.length; i++) { let p = parts[i], on = true; while (p && p !== root.parent) { if (!p.visible) { on = false; break; } p = p.parent; } (on ? parts[i].matrixWorld : vkZero).toArray(B, i * 16); } if (this.boneTexture !== null) this.boneTexture.needsUpdate = true; };
  for (const [mat, list] of by) {
    const names = new Set(); let nv = 0, ni = 0; for (const i of list) { const g = parts[i].geometry; for (const k in g.attributes) if (!/^skin/.test(k)) names.add(k); nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const G2 = new T.BufferGeometry(), out = {}; for (const k of names) { const f = parts[list.find(i => parts[i].geometry.attributes[k])].geometry.attributes[k].itemSize; out[k] = [new Float32Array(nv * f).fill(k === 'color' ? 1 : 0), f]; } const si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), idx = new Uint32Array(ni); let v = 0, q = 0, cast = false, rec = false;
    for (const i of list) { const m = parts[i], g = m.geometry, n = g.attributes.position.count, flip = m.matrixWorld.determinant() < 0; cast = cast || m.castShadow; rec = rec || m.receiveShadow; for (const k of names) { const A = g.attributes[k], [o, f] = out[k]; if (A) for (let e = 0; e < n; e++) for (let c = 0; c < f; c++) o[(v + e) * f + c] = c < A.itemSize ? A.getComponent(e, c) : 1; } for (let e = 0; e < n; e++) { si[(v + e) * 4] = i; sw[(v + e) * 4] = 1; } const I = g.index, c = I ? I.count : n; for (let e = 0; e < c; e += 3) { const a = I ? I.getX(e) : e, b = I ? I.getX(e + 1) : e + 1, d = I ? I.getX(e + 2) : e + 2; idx[q++] = v + a; idx[q++] = v + (flip ? d : b); idx[q++] = v + (flip ? b : d); } v += n; m.layers.set(9); if (m.castShadow) shade.push(i); }
    for (const k of names) G2.setAttribute(k, new T.BufferAttribute(out[k][0], out[k][1])); G2.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); G2.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); G2.setIndex(new T.BufferAttribute(nv < 65536 ? new Uint16Array(idx) : idx, 1));
    const me = new T.SkinnedMesh(G2, mat); me.frustumCulled = false; me.castShadow = false; me.receiveShadow = rec; me.name = 'fused'; me.renderOrder = parts[list[0]].renderOrder; me.bind(sk, new T.Matrix4()); root.add(me);
  }
  if (shade.length) { let nv = 0, ni = 0; for (const i of shade) { const g = parts[i].geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; } const P = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), idx = new Uint32Array(ni); let v = 0, q = 0;
    for (const i of shade) { const g = parts[i].geometry, A = g.attributes.position, n = A.count, I = g.index, c = I ? I.count : n; for (let e = 0; e < n; e++) { P[(v + e) * 3] = A.getX(e); P[(v + e) * 3 + 1] = A.getY(e); P[(v + e) * 3 + 2] = A.getZ(e); si[(v + e) * 4] = i; sw[(v + e) * 4] = 1; } for (let e = 0; e < c; e++) idx[q++] = v + (I ? I.getX(e) : e); v += n; }
    const G2 = new T.BufferGeometry(); G2.setAttribute('position', new T.BufferAttribute(P, 3)); G2.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); G2.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); G2.setIndex(new T.BufferAttribute(nv < 65536 ? new Uint16Array(idx) : idx, 1)); const me = new T.SkinnedMesh(G2, new T.MeshBasicMaterial({ side: T.DoubleSide })); me.frustumCulled = false; me.castShadow = true; me.name = 'shade'; me.layers.set(10); me.bind(sk, new T.Matrix4()); root.add(me); }
  return sk;
}

/* --- the sky: the lid is a window into it. The direction is taken from each eye, so the stars are as far away as stars are.
   Below it lies what the flat game's haze hid: a line of firs beyond the clearing, and mountains round the village. --- */
let vkSky = null; const vkHaze = { value: new T.Color() }, vkSunV = { value: V(-.5, .16, -.8).normalize() };
const VK_SKY = `
varying vec3 vS; uniform vec3 uHazeS, uSunV; uniform float uHazeK, uVil, uSink;
vec3 vkAu(vec3 n){ float h = max(n.y, 0.); vec3 c = mix(vec3(.86, .40, .115), vec3(.60, .27, .12), smoothstep(0., .14, h)); c = mix(c, vec3(.30, .20, .19), smoothstep(.08, .34, h)); c = mix(c, vec3(.075, .095, .16), smoothstep(.26, .72, h));
  float s = max(dot(n, uSunV), 0.); return c + vec3(1., .46, .12) * pow(s, 7.) * .42 + vec3(1.5, .85, .36) * pow(s, 90.) * .75 + vec3(2.2, 1.6, .9) * smoothstep(.9990, .9994, s); }
/* one row of firs, drooping bough over bough. How much of the sky they cover at bearing a, height e */
float vkFirs(float a, float e, float f, float k, float am){ float x = a * f + k, c = smoothstep(.0011, -.0011, e - am * (.16 + .10 * textureLod(uNoise, vec2(a * 1.7 + k, .4), 0.).g)), d = .0011 * f;
  for (int i = 0; i < 2; i++) { float s = float(i) * .5, id = floor(x + s), q = fract(x + s) - .5; vec2 r = textureLod(uNoise, vec2(id * .1373 + k, .31 + k + s), 0.).rg; r = clamp((r - .5) * 1.9 + .5, 0., 1.); float H = am * (.34 + .86 * r.x), y = e / H, t = y * (6. + 5. * r.y); if (y > 1.) continue; float w = pow(1. - y, .82) * (.27 + .10 * r.y) * mix(1., .52, fract(t)) * smoothstep(-.02, .10, y + .08) + .006; c = max(c, smoothstep(d, -d, abs(q + (r.y - .5) * .34) - w)); }
  return c; }
float vkTri(float x){ return 1. - abs(fract(x) * 2. - 1.); }
float vkRidge(float a){ float n = textureLod(uNoise, vec2(a * .13, .21), 0.).g; return .035 + .150 * vkTri(a * .83 + .31 + n * .5) * (.55 + .7 * n) + .070 * vkTri(a * 1.91 + .67) + .034 * vkTri(a * 4.3 + .13 + n) + .013 * vkTri(a * 10.7) + .006 * vkTri(a * 27.); }
vec3 vkLand(vec3 c, vec3 n, float day, float trip){
  if (uSink > .6) return c; float a = atan(n.x, -n.z), e = n.y + uSink; vec3 hz = uHazeS;
  if (uVil > .5) { for (int i = 0; i < 2; i++) { float fi = float(i), o = fi * 2.3 + 3.1, f = 1. + .4 * fi, k = 1.08 - .44 * fi, h = vkRidge(a * f + o) * k; if (e > h + .002) continue; float h2 = vkRidge(a * f + o + .011) * k, up = clamp(e / h, 0., 1.), g = textureLod(uNoise, vec2(a * 4.6 * f + fi + e * 1.3 * sign(h2 - h), e * 1.15), 0.).g, g2 = textureLod(uNoise, vec2(a * 11.3, e * 6.), 0.).b; float lit = smoothstep(-.30, .42, clamp((h2 - h) * 34., -.6, .6) + (g - .5) * 1.25 + (g2 - .5) * .45); vec3 sn = mix(vec3(.040, .068, .19), vec3(.36, .46, .76), lit) * mix(.35, 1., up * up); sn = mix(sn, sn * (.55 + 1.3 * pal(a * .35 + e * 1.2 - uTime * .02)), .5 * trip); c = mix(c, mix(hz, sn, smoothstep(.0, .75, up) * (.80 + .16 * fi)), smoothstep(.0012, -.0012, e - h)); } }
  vec3 dk = mix(vec3(.006, .012, .034), vec3(.085, .04, .016), day);
  float ft = smoothstep(.075, -.01, e) * .55;
  c = mix(c, mix(hz, dk, .36), vkFirs(a, e, 46., .0, .086)); c = mix(c, mix(hz, dk, .62), vkFirs(a, e, 29., 3.7, .108)); c = mix(c, mix(hz, dk, .86) * (1. + .5 * trip * pal(a * 2. + uTime * .03)), vkFirs(a, e + .012, 17., 7.3, .140)); c = mix(c, hz, ft);
  return c; }
`;
function vkMakeSky() {
  forest.scene.traverse(m => { if (m.material === Sky.mat) m.visible = false; }); village.scene.traverse(m => { if (m.material === Sky.mat) m.visible = false; });
  const rep = (t, a, b) => { if (!t.includes(a)) throw new Error('sky: ' + a.slice(0, 40)); return t.replace(a, b); }; let f = Sky.mat.fragmentShader;
  f = rep(f, 'vec3 au = mix(vec3(1.05, .62, .26), vec3(.42, .5, .52), smoothstep(0., .5, h))', 'vec3 au = vkAu(n)'); f = rep(f, 'c += mix(vec3(.3, .2, .1), vec3(.06, .09, .17), night)', 'c += mix(vec3(.26, .12, .045), vec3(.06, .09, .17), night)');
  f = rep(f, 'void main(){', VK_SKY + 'void main(){'); f = rep(f, 'gl_FragColor = vec4(c, 1.);', 'c = vkLand(c, n, 1. - smoothstep(.3, .85, uSnow), uTrip * uGent * smoothstep(.4, .9, uTrip)); c = mix(c, uHazeS, (1. - smoothstep(-.06, .13, vS.y)) * uHazeK); gl_FragColor = vec4(c, 1.);');
  vkSky = new T.ShaderMaterial({ uniforms: Object.assign({}, Sky.u, { uHazeS: vkHaze, uHazeK: { value: 1 }, uUp: { value: .46 }, uSunV: vkSunV, uVil: { value: 0 }, uSink: { value: 0 } }), vertexShader: 'uniform float uUp; attribute vec3 aOpen; varying vec3 d, vS; void main(){ vS = aOpen; vec4 w = modelMatrix * vec4(position, 1.); d = w.xyz - cameraPosition; d.y += uUp * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: f }); vkSky.userData.vr = { cut: false }; vkSky.name = 'sky';
}

/* --- the village by moonlight: houses and firs throw long shadows on the snow, and stand in a little darkness of their own --- */
const vkMoonD = V(-.52, .74, -.42).normalize(), vkLx = V(), vkLy = V(), vkLp = V();
function vkVillage() {
  vkGarden();
  const m = moonL, q = VR.tier.shadow; m.castShadow = true; m.shadow.mapSize.set(q, q); const c = m.shadow.camera; c.left = c.bottom = -40; c.right = c.top = 40; c.near = 10; c.far = 190; m.shadow.bias = -.0012; m.shadow.normalBias = .09; m.shadow.radius = 2.4; vkLx.set(vkMoonD.z, 0, -vkMoonD.x).normalize(); vkLy.crossVectors(vkMoonD, vkLx).normalize();
  const cast = new Set([M.vwall, M.vroof, M.fir, M.bark, M.vdress, M.vwallL, M.garl]); village.scene.traverse(o => { if (!o.isMesh) return; const mm = o.material; if (mm.isShaderMaterial) return; o.receiveShadow = true; if (cast.has(mm)) o.castShadow = true; if (mm.type === 'MeshLambertMaterial' && o.geometry.type === 'PlaneGeometry') village.ground = o; });
  for (const o of village.scene.children.filter(o => o.isMesh && !o.isInstancedMesh && o !== village.ground && !o.material.isShaderMaterial)) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (b.max.x - b.min.x > 60) continue; if (!village.foot) { const s = course.L * .14, p = course.at(s), x = p.x - p.rx * 12.4, z = p.z - p.rz * 12.4; village.foot = V(x, vilH(x, z), z); } const f = village.foot; vkOne(o, f); }
  village.great.traverse(o => { if (o.isMesh && !o.isInstancedMesh) vkOne(o, null); });
  /* the ground's own picture has a free channel: draw the dark under every wall and tree there */
  const g = village.ground, mat = g.material, f0 = mat.onBeforeCompile, k0 = mat.__key || (() => ''); let tex = null; const probe = { uniforms: {}, vertexShader: '#include <common>', fragmentShader: '#include <common>' }; f0(probe); tex = probe.uniforms.uVM.value; const cv = tex.image, x = cv.getContext('2d'), w = cv.width, X = v => (v + 190) / 380 * w, one = w / 380; x.globalCompositeOperation = 'lighter';
  const blob = (px, pz, r, a) => { const q = x.createRadialGradient(X(px), X(pz), 0, X(px), X(pz), r * one); q.addColorStop(0, `rgba(0,0,255,${a})`); q.addColorStop(.55, `rgba(0,0,255,${a * .6})`); q.addColorStop(1, 'rgba(0,0,255,0)'); x.fillStyle = q; x.fillRect(X(px - r), X(pz - r), r * 2 * one, r * 2 * one); };
  for (const h of village.houses) { x.save(); x.translate(X(h.x), X(h.z)); x.rotate(-h.ry); x.filter = `blur(${(1.1 * one).toFixed(1)}px)`; x.fillStyle = 'rgba(0,0,255,.8)'; x.fillRect(-2.9 * one, -3.4 * one, 5.8 * one, 6.8 * one); x.restore(); } x.filter = 'none';
  const mt = new T.Matrix4(); village.scene.traverse(o => { if (o.isInstancedMesh && o.material === M.fir) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mt); const e = mt.elements, s = Math.hypot(e[0], e[1], e[2]); blob(e[12], e[14], 2.3 * s, .7); } }); village.garden.forEach((L, k) => L.forEach(([px, pz, s]) => blob(px, pz, (k > 1 ? 1.5 : 1.15) * s, .75)));
  /* a trodden path from every door to the lane, in the lane's own channel */
  x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(165,0,0,1)'; x.lineCap = 'round'; for (const h of village.houses) { const p = course.at(h.s), c = Math.cos(h.ry), q = Math.sin(h.ry), dx = h.x + q * 3.6, dz = h.z + c * 3.6, mx = (dx + p.x) / 2 + c * 1.6, mz = (dz + p.z) / 2 - q * 1.6; x.lineWidth = .8 * one; x.beginPath(); x.moveTo(X(dx), X(dz)); x.quadraticCurveTo(X(mx), X(mz), X(p.x), X(p.z)); x.stroke(); }
  x.globalCompositeOperation = 'source-over'; tex.needsUpdate = true;
  mat.onBeforeCompile = function (s, r) { f0.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('diffuseColor.rgb = s_;', 'diffuseColor.rgb = s_ * mix(vec3(1.), vec3(.30, .36, .52), m_.b);').replace('ht_ * 0.42)', 'ht_ * 0.20)').replace('ht_ * 0.12)', 'ht_ * 0.20)'); if (!s.fragmentShader.includes('ht_ * 0.20)')) console.warn('VR: village ground not found'); }; mat.customProgramCacheKey = () => 'vkground' + k0.call(mat);
}
/* --- the last ride: over a sea of cloud, across the moon --- */
let vkSea = null;
function vkClouds() {
  const g = new T.PlaneGeometry(1.31, 1.01, 120, 92); g.rotateX(-Math.PI / 2);
  const m = new T.ShaderMaterial({ uniforms: smallU({ uOff: { value: new T.Vector2() }, uRise: { value: 0 }, uHz: vkHaze }), vertexShader: `uniform float uTime, uRise; uniform vec2 uOff; uniform sampler2D uNoise; varying vec3 vR, vNr; varying float vH;
    float nz(vec2 p){ return texture2D(uNoise, p).g; } float bil(vec2 p){ float q = min(abs(nz(p) * 2. - 1.) * 1.35, 1.); return q * (2. - q); }
    float hg(vec2 p){ vec2 q = p + uOff; float b = smoothstep(.30, .64, nz(q * .62 + uTime * .0012)); float h = .070 * b + (.40 + .8 * b) * (.075 * bil(q * .95 + uTime * .0016) + .034 * bil(q * 2.1 - uTime * .0022) + .012 * bil(q * 4.7)); return -.040 + h * smoothstep(.50, .30, p.y) * mix(1., .55, smoothstep(-.2, -.5, p.y)); }
    void main(){ vec3 p = position; float h = hg(p.xz), e = .019; vNr = normalize(vec3(h - hg(p.xz + vec2(e, 0.)), e, h - hg(p.xz + vec2(0., e)))); vH = h; p.y = mix(-.30, h, uRise); vR = p; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float uTime, uTrip; uniform vec2 uOff; uniform vec3 uHz; uniform sampler2D uNoise; varying vec3 vR, vNr; varying float vH; vec3 pal(float t){ return .5 + .5 * cos(6.2832 * (t + vec3(0., .33, .67))); }
    void main(){ vec2 q = vR.xz + uOff; float d1 = texture2D(uNoise, q * 2.3 - uTime * .002).g, d2 = texture2D(uNoise, q * 6.1 + uTime * .003).b; vec3 n = normalize(vNr + vec3((d1 - .5) * .7, 0., (d2 - .5) * .7)); float l = dot(n, normalize(vec3(-vR.x * .9, .42, -1.))), up = smoothstep(-.02, .17, vH), wd = exp(-vR.x * vR.x * 7.);
      vec3 c = mix(vec3(.026, .038, .115), vec3(.150, .200, .44), smoothstep(-.6, .85, l) * (.45 + .55 * up)); c += vec3(.62, .60, .52) * pow(clamp(l * 1.05, 0., 1.), 2.4) * up * (.22 + .78 * wd); c += vec3(.95, .82, .5) * pow(clamp(l * 1.1, 0., 1.), 9.) * wd * .5;
      c = mix(c, c * (.55 + 1.2 * pal(q.x * .35 + q.y * .2 + vH * 1.5 + uTime * .02)), .38 * uTrip);
      /* the lit village glimmers through where the cloud is thin */
      float th = smoothstep(.030, -.025, vH), v1 = texture2D(uNoise, q * .55 + .3).g, v2 = texture2D(uNoise, q * 2.7).b; c += vec3(1., .44, .12) * th * smoothstep(.46, .74, v1) * (.12 + .5 * smoothstep(.5, .85, v2)) * (.85 + .15 * sin(uTime * 1.7 + v1 * 40.));
      c = mix(c, uHz * 1.25, smoothstep(-.18, -.50, vR.z) * .85); gl_FragColor = vec4(c, 1.); }` });
  vkSea = new T.Mesh(g, m); vkSea.frustumCulled = false; vkSea.visible = false; vkSea.matrixAutoUpdate = false; village.scene.add(vkSea);
}
function vkRide(o) { /* what changes round him from the climb on */
  const on = G.mode === 'moon' || (G.mode === 'end' && scene === village.scene), t = on ? (Mn.sh ? 9 : Mn.t) : 0, k = sstep(.4, 4.2, t), dive = G.mode === 'fly' && !VR.im ? sstep(2.6, 6.5, F.alt) : 0; vkSky.uniforms.uSink.value = k * .62; vkSea.visible = (on || dive > 0) && !VR.im; if (vkSeaW) vkSeaW.visible = on && !!VR.im; moonL.intensity = mix(1.15, Mn.sh ? 1.5 : 1.15, k); vHemi.intensity = mix(.85, Mn.sh ? .26 : .5, k); if (dive) { /* he comes down through the cloud */ const u = vkSea.material.uniforms, c = Math.cos(o.yaw), n = Math.sin(o.yaw); u.uRise.value = dive; u.uOff.value.set((o.x * c - o.z * n) / o.s, (o.x * n + o.z * c) / o.s); vkSea.matrix.copy(VR.toWorld); vkSea.matrixWorldNeedsUpdate = true; } if (!on) return;
  vkSea.material.uniforms.uRise.value = sstep(.2, 3.6, t); if (VR.im) vkSeaAt(o); const u = vkSea.material.uniforms.uOff.value, s = o.s; if (Mn.sh) { u.x += .012 * .033; u.y -= .02 * .033; } else if (!VR.im) u.set(o.x / s * Math.cos(o.yaw) - o.z / s * Math.sin(o.yaw), o.x / s * Math.sin(o.yaw) + o.z / s * Math.cos(o.yaw)); vkSea.matrix.copy(VR.toWorld); vkSea.matrixWorldNeedsUpdate = true;
  if (Mn.sh) Sky.u.uMoonS.value = VR.persp === 'first' ? .10 : .046;
}
function vkOne(o, foot) { /* the same mesh as a crowd of one, so that it has a foot to grow from */
  const g = o.geometry; if (foot) g.translate(-foot.x, -foot.y, -foot.z); const m = new T.InstancedMesh(g, o.material, 1); m.setMatrixAt(0, foot ? new T.Matrix4().makeTranslation(foot.x, foot.y, foot.z) : new T.Matrix4()); m.frustumCulled = false; m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.name = o.name; m.visible = o.visible; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); o.parent.add(m); o.removeFromParent(); return m; }
function vkMoonAt(o) { if ((G.mode === 'moon' || G.mode === 'end') && Mn.sh) vkMoonD.set(Mn.dir.x * .8, .5, Mn.dir.z * .8).normalize(); else vkMoonD.set(-.52, .74, -.42).normalize(); vkLx.set(vkMoonD.z, 0, -vkMoonD.x).normalize(); vkLy.crossVectors(vkMoonD, vkLx).normalize(); const m = moonL, tx = VR.im && VR.keep.on && VR.tier.id === 'high' ? 5 : 80 / VR.tier.shadow; /* on a PC the kept shadows (12_keep.js) are made anew every five steps of the way, not all the time */ vkLp.set(o.x, 0, o.z); const a = vkLp.dot(vkLx), b = vkLp.dot(vkLy), e = vkLp.dot(vkMoonD); vkLp.addScaledVector(vkLx, Math.round(a / tx) * tx - a).addScaledVector(vkLy, Math.round(b / tx) * tx - b); if (tx > 1) vkLp.addScaledVector(vkMoonD, Math.round(e / tx) * tx - e); m.target.position.copy(vkLp); m.position.copy(vkLp).addScaledVector(vkMoonD, 95); m.target.updateMatrixWorld(); m.updateMatrixWorld(); }
/* small things that make a white field a winter field: bushes under snow, stones, haycocks, logs. Low, so that no chimney is hidden */
function vkGarden() {
  const tri = (g, col, flat) => { const n = g.attributes.position.count, c = new Float32Array(n * 3), k = new T.Color(col); for (let i = 0; i < n; i++) { const w = flat ? 1 : .8 + .4 * vnoise(i * .7, n); c[i * 3] = k.r * w; c[i * 3 + 1] = k.g * w; c[i * 3 + 2] = k.b * w; } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; };
  const lump = (r, h, seed, seg = 7) => { const g = new T.SphereGeometry(1, seg, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = .82 + .36 * vnoise(p.getX(i) * 2.1 + seed, p.getZ(i) * 2.1 + p.getY(i) * 1.7); p.setXYZ(i, p.getX(i) * r * k, Math.max(-.1, p.getY(i)) * h * k, p.getZ(i) * r * k); } g.computeVertexNormals(); return g; };
  const join = L => { const b = new Batch(); for (const [g, m, c, k] of L) b.add(k || 'vwall', g, m, c); return b; };
  const kinds = [
    join([[lump(.62, .62, 1), mat4(0, .1, 0), 0x2c4a2c], [lump(.42, .5, 2), mat4(.5, .05, .2), 0x35552f], [lump(.56, .26, 3), mat4(0, .52, 0), 0xeef4ff, 'vroof'], [lump(.36, .2, 4), mat4(.5, .4, .2), 0xeef4ff, 'vroof']]),
    join([[lump(.55, .5, 5), mat4(0, 0, 0), 0x6d6a70], [lump(.34, .3, 6), mat4(.6, 0, -.2), 0x7b7780], [lump(.47, .2, 7), mat4(0, .4, 0), 0xf2f7ff, 'vroof']]),
    join([[new T.ConeGeometry(.75, 1.25, 9), mat4(0, .6, 0), 0xb58a45], [new T.ConeGeometry(.52, .62, 9), mat4(0, 1.05, 0), 0xf2f7ff, 'vroof'], [new T.CylinderGeometry(.03, .03, .5, 4), mat4(0, 1.45, 0), 0x4a3526]]),
    join([...[0, 1, 2].map(i => [new T.CylinderGeometry(.17, .17, 1.5, 7), mat4(0, .17, -.36 + i * .36, 0, 0, Math.PI / 2), 0x5d4330]), ...[0, 1].map(i => [new T.CylinderGeometry(.17, .17, 1.5, 7), mat4(0, .47, -.18 + i * .36, 0, 0, Math.PI / 2), 0x67492f]), [rbox(1.5, .16, .8, .07), mat4(0, .68, 0), 0xf2f7ff, 'vroof']])];
  const want = [150, 90, 26, 26], P = [[], [], [], []], L = course.L; let guard = 0; const free = (x, z, r) => village.houses.every(h => Math.hypot(h.x - x, h.z - z) > r);
  kinds.forEach((_, k) => { while (P[k].length < want[k] && guard++ < 9000) { const s = MR(L), p = course.at(s), o = (Math.random() < .5 ? -1 : 1) * MR(3.4, k > 1 ? 24 : 30), x = p.x + p.rx * o, z = p.z + p.rz * o; if (!free(x, z, k > 1 ? 6.2 : 4.9)) continue; const n = k < 2 ? 1 + (Math.random() * 3 | 0) : 1; for (let i = 0; i < n; i++) P[k].push([x + (i ? MR(-1.6, 1.6) : 0), z + (i ? MR(-1.6, 1.6) : 0), MR(.75, 1.35), MR(TAU)]); } });
  kinds.forEach((b, k) => { for (const mt in b.b) { const m = inst(b.geo(mt), M[mt], P[k].length); P[k].forEach(([x, z, s, a], i) => m.setMatrixAt(i, mat4(x, vilH(x, z) - .06, z, 0, a, 0, s))); village.scene.add(m); } }); village.garden = P;
}
/* soft halos round lanterns, stars and lit houses: the light the flat game's last pass spread */
let vkHalo = null;
function vkHalos() {
  const L = []; village.scene.traverse(o => { if (o.isInstancedMesh && o.material === M.glow) { const mt = new T.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mt); const e = mt.elements; L.push([e[12], e[13] + 2.6, e[14], 2.1, 1, .55, .2, 1]); } } }); village.houses.forEach((h, i) => { L.push([h.x, h.y + 1.7, h.z, 6.5, 1, .56, .2, -1 - i]); });
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); const a = new Float32Array(L.length * 4), b = new Float32Array(L.length * 4); L.forEach((l, i) => { a.set(l.slice(0, 4), i * 4); b.set([l[4], l[5], l[6], l[7] > 0 ? .55 : 0], i * 4); }); g.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); const aC = new T.InstancedBufferAttribute(b, 4); aC.setUsage(T.DynamicDrawUsage); g.setAttribute('aC', aC); g.instanceCount = L.length;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: smallU(), vertexShader: SMALL_GLSL + 'attribute vec4 aP, aC; varying vec2 vU; varying vec4 vC; void main(){ vU = position.xy * 2.; vC = aC; vec3 w_ = aP.xyz; vC.w *= vrPop(w_); vec4 c = viewMatrix * vec4(w_, 1.); c.xy += position.xy * aP.w * 2.; c.z += aP.w * .35; gl_Position = projectionMatrix * c; if (aC.w < .004) gl_Position = vec4(2., 2., 2., 1.); }', fragmentShader: 'varying vec2 vU; varying vec4 vC; void main(){ float d = clamp(1. - length(vU), 0., 1.); gl_FragColor = vec4(vC.rgb * vC.w * (d * d * d * .085 + pow(d, 9.) * .30), 1.); }' })); m.frustumCulled = false; m.renderOrder = 6; village.scene.add(m); const n0 = L.length - village.houses.length;
  { let F0 = null; forest.scene.traverse(o => { if (!F0 && o.geometry && o.geometry.attributes.aP && o.geometry.attributes.aS && o.geometry.attributes.aS.itemSize === 3 && o.geometry.isInstancedBufferGeometry && /vS\.y > \.5/.test(o.material.fragmentShader || '')) F0 = o; }); if (F0) { const c = new T.Mesh(F0.geometry, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: smallU(), vertexShader: SMALL_GLSL + 'attribute vec4 aP; attribute vec3 aS; varying vec2 vU; varying float vS; void main(){ vU = position.xy * 2.; vS = aS.x; float on = smoothstep(aS.z, aS.z + .06, uXmas) * step(aS.y, .5) * step(-.5, aS.z); vec3 w_ = aP.xyz + vec3(0., aP.w * .35, 0.); on *= vrPop(w_); vec4 c = viewMatrix * vec4(w_, 1.); c.xy += position.xy * aP.w * 3.4; c.z += .2; gl_Position = on < .01 ? vec4(2., 2., 2., 1.) : projectionMatrix * c; }', fragmentShader: SMALL_GLSL + 'varying vec2 vU; varying float vS; void main(){ float d = clamp(1. - length(vU), 0., 1.); vec3 c = mix(vec3(1., .47, .13), pal(vS * 3. + uTime * .13), uTrip * uTrip * uGent * .35); gl_FragColor = vec4(c * (d * d * d * d * .030 + pow(d, 14.) * .12) * (.9 + .1 * sin(uTime * 7. + vS * 60.)), 1.); }' })); c.frustumCulled = false; c.renderOrder = 6; F0.parent.add(c); } }
  vkHalo = () => { let ch = 0; village.houses.forEach((h, i) => { const v = h.lit ? Math.min(1, h.t) * .62 : 0; if (b[(n0 + i) * 4 + 3] !== v) { b[(n0 + i) * 4 + 3] = v; ch = 1; } }); if (ch) aC.needsUpdate = true; };
}

/* --- pointing at things: the same list of things the flat game offers a click, measured from the pointer's ray --- */
const vkO = V(), vkD = V(), vkP = V(), vkN = V();
function vkNear(ray, x, y0, y1, z) { /* how far the ray passes from an upright thing, in units */
  let b = 1e9; for (let i = 0; i <= 3; i++) { vkP.set(x, mix(y0, y1, i / 3), z).sub(ray.o); const t = vkP.dot(ray.d); if (t < 0) continue; vkN.copy(ray.d).multiplyScalar(t); b = Math.min(b, vkP.distanceTo(vkN)); } return b;
}
function vkPickThing(ray) {
  let b = null, bs = 1; const see = (k, o, X, Z, y0, y1, r, w = 1) => { const s = vkNear(ray, X, y0, y1, Z) / r * w; if (s < bs) { bs = s; b = { k, o, x: X, z: Z }; } };
  if (G.ready) see('climb', 0, STOCKS.x, STOCKS.z, .4, 2, 2.4, .5); for (const s of shrooms) if (s.st === 'up') { const h = lift(s.x, s.z); see('mush', s, s.x, s.z, h, h + 1, 1.15, .7); } for (const q of finds) if (q.st === 'lie') see('find', q, q.x, q.z, q.m.position.y, q.m.position.y + .4, 1.1, .7); if (wanted()) for (const d of DEER.list) if (d.st === 'graze' && !d.gone) see('deer', d, d.x, d.z, d.y + .3, d.y + 1.6, 1.4, .8); if (!G.parked) for (const t of forest.trees) if (!t.st) see('tree', t, t.x, t.z, t.y, t.y + 4.2 * t.s, 1.2); return b;
}
let vkOver = false;
function vkGround(ray) { const o = ray.o, d = ray.d; if (d.y > -.02) return null; let h = K.y; for (let i = 0; i < 3; i++) { const t = (h - o.y) / d.y; h = groundH(o.x + d.x * t, o.z + d.z * t); } const t = (h - o.y) / d.y; return [o.x + d.x * t, o.z + d.z * t]; }
function vkTap(ray, spot) { /* tap() of the flat game with a ray in place of a screen point */
  if (G.mode === 'fly') { drop(); return; } if (G.mode !== 'play') return; if (K.act && K.act.k === 'chop') { beat(); const q = vkPickThing(ray); if (!q || (q.k === 'tree' && q.o === K.act.tree)) return; }
  const q = vkPickThing(ray); if (q) { send(q); mark(q.x, q.z, 0xffd766); return; } const g = spot ? [spot.x, spot.z] : vkGround(ray); if (g) { const l = Math.hypot(...g), e = EDGE - .5; if (l > e) { g[0] *= e / l; g[1] *= e / l; } send({ k: 'spot', x: g[0], z: g[1] }); mark(g[0], g[1], 0xfff3dc); }
}
/* hints name the hands he has now, not a finger or a mouse */
{ const hint0 = hint, W = { first: 'Point at a tree and pull the trigger. He will go and fell it.', creep: 'Hold a grip to creep while their heads are down. Let go when they look up.', edge: 'Close enough. Hold a grip to creep, and let go when they look up.', beat: 'Pull again just as the axe lands: one clean stroke does the work of two.', fly: 'The stick steers. Pull the trigger when the ring turns gold.' },
  D = { first: 'Click a tree and he will go and fell it.', creep: 'Hold Shift to creep while their heads are down. Let go when they look up.', edge: 'Close enough. Hold Shift to creep, and let go when they look up.', beat: 'Press again just as the axe lands: one clean stroke does the work of two.', fly: 'A and D steer. Press Space when the ring turns gold.' }; hint = (t, key, dur) => hint0((VR.xr ? W : D)[key] || t, key, dur); }
/* the wand and the thumb feel what he does */
{ const play0 = Snd.play.bind(Snd), feel = { chop: [.6, 38], crack: [.9, 90], crash: [1, 190], log: [.35, 30], hammer: [.55, 45], pop: [.25, 30], find: [.4, 50], stage: [.8, 260], pick: [.3, 25], munch: [.35, 60], rope: [.5, 60], got: [.5, 70], riser: [.45, 500], drop: [.35, 30], chime: [.8, 60], miss: [.2, 80], bigbell: [.7, 260], bells: [.18, 50], swing: [.15, 20] }; Snd.play = (n, o) => { const f = feel[n]; if (f && VR.mode === 'play') VR.buzz(f[0], f[1]); return play0(n, o); }; }

/* --- the adapter --- */
const vkLast = { x: 0, y: 0, z: 0 }; let vkReady = 0, vkYaw = null, vkZoom = 0, vkStage = 0; const vkNo = { n: 0, of: 0 }, vkFwd = V(); const vkTxt = id => { const e = $(id), f = e.firstChild; return f ? f.textContent : ''; };
const vkCount = { wood: { n: 0, of: 8, plus: 0, done: false }, deer: { n: 0, of: 8, plus: 0, done: false }, gift: { n: 0, of: 12, plus: 0, done: false }, mush: { n: 0, of: 12, plus: 0, done: false } };
/* what the player's own eyes and hands need. Filled by the files in fp/, used by 13_view.js */
const vkFirst = { early: [] };
/* @parts */
return {
  id: 'fp', title: 'Fliegenpilz',
  async load(tell) {
    await boot(); if (!G.ok) throw new Error($('loadmsg').textContent || 'Fliegenpilz did not start');
    const f = Post.fin.uniforms, L = VR.look.fp.uniforms; L.uTint_ = f.uTint; L.uExp_ = f.uExp; L.uFade_ = f.uFade;
    forest.scene.traverse(o => { const m = o.material; if (m && m.isShaderMaterial && /3\.4, 2\.6, 1\.2/.test(m.fragmentShader)) m.fragmentShader = m.fragmentShader.replace('vec3(3.4, 2.6, 1.2)', 'vec3(2.5, 1.55, .52)').replace('vec3(2.6, 1.05, .16)', 'vec3(1.9, .66, .09)').replace('gl_FragColor = vec4(c * b * 1.1, 1.);', 'gl_FragColor = vec4(c * b * 1.1, b * .94);').replace('rb, tr * .5) * a * .5, 1.); return;', 'rb, tr * .5) * a * .5, 0.); return;'); });
    /* a flame covers what is behind it, so it stays orange before white snow; its halo only adds */
    forest.scene.traverse(o => { const m = o.material; if (m && m.isShaderMaterial && /b \* \.94/.test(m.fragmentShader)) { m.blending = T.CustomBlending; m.blendEquation = T.AddEquation; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.userData.vr = { add: true }; } });
    for (const k of ['garland']) if (M[k]) M[k].userData.vr = Object.assign({}, M[k].userData.vr, { see: true });
    /* what sits on trees and roofs folds with them: candles, smoke, the beams over chimneys */
    const pops = [['vec4 c = viewMatrix * modelMatrix * vec4(aP.xyz, 1.);', 'vec3 w_ = aP.xyz; on *= vrPop(w_); vec4 c = viewMatrix * vec4(w_, 1.);'], ['vec3 p = aP.xyz + vec3(cos(a) * l * l * 2.9 + l * 1.6, l * 9.5, sin(a) * l * l * 2.9);', 'vec3 w_ = aP.xyz; float pk_ = vrPop(w_); vec3 p = w_ + vec3(cos(a) * l * l * 2.9 + l * 1.6, l * 9.5, sin(a) * l * l * 2.9) * pk_;'], ['vU = uv; vec4 c = viewMatrix * vec4(aP.xyz, 1.); float z = -c.z; vA = aP.w', 'vU = uv; vec3 w_ = aP.xyz; float pk_ = vrPop(w_); vec4 c = viewMatrix * vec4(w_, 1.); float z = -c.z; vA = pk_ * aP.w']]; let popN = 0;
    for (const s of [forest.scene, village.scene]) s.traverse(o => { const m = o.material; if (m && m.isShaderMaterial) for (const [a, b] of pops) if (m.vertexShader.includes(a)) { m.vertexShader = m.vertexShader.replace(a, b); popN++; } }); if (popN < 3) console.warn('VR: only', popN, 'of the folding shaders found');
    vkMakeSky(); vkVillage(); vkHalos(); vkClouds(); vkFlyLoad(); /* fp/fly.js */ await vkFirst.land.load(); /* fp/land2.js */ for (const s of [forest.scene, village.scene]) { const list = []; s.traverse(m => { if (m.isInstancedMesh) list.push(m); }); list.forEach(vkMirror); }
    for (const r of [man.root, sleigh.root, sled]) vkFuse(r);
    VR.sortKinds([forest.scene, village.scene]); { const tiles = new Set(vkTiles.map(t => t.m)); for (const s of [forest.scene, village.scene]) VR.still(s, o => tiles.has(o) || (o.isMesh && o.material.isShaderMaterial && !o.frustumCulled && !o.position.lengthSq() && o !== vkSea && !o.userData.halo)); }
    for (const n of ['g_leaf', 'g_moss']) { VR.renderer.initTexture(TX[n]); VR.squeeze(TX[n]); } hero.visible = false; vkReady = 1; tell && tell(1);
  },
  first: vkFirst, keepShade: true, get bits() { return Bits.all; }, G, K, F, In, U, TUNE, Snd, Lq, forest, village, course, get scn() { return scene; }, get saved() { return saved; },
  /* for the tests only: the same shortcuts the flat game's test page has */
  test: { run: n => { for (let i = 0; i < n; i++) { step(.033); } }, trip(t) { G.mush = Math.round(t * 12); G.trip = G.tripT = t; }, win(w) { G.wood = Math.round(w * 56); G.deer = Math.round(w * 8); G.winter = w; G.pile = G.wood; if (w > .2) G.sled = true; if (w >= 1) DEER.list.slice(0, 8).forEach((d, i) => { d.st = 'rail'; d.slot = i; d.x = RAIL.x - 1.25; d.z = RAIL.z - 3.9 + i * 1.1; }); }, at(x, z) { K.x = x; K.z = z; K.vx = K.vz = 0; K.trail = []; G.snap = 1; }, startFlight: () => { if (!G.team || !G.team.length) G.team = DEER.list.slice(0, 8); G.team.forEach(d => { d.st = 'team'; d.gone = false; }); startFlight(); }, moon: () => startMoon(), launch: () => launch(), eval: c => VR.q.get('hold') ? eval(c) : 0 },
  start(fresh) { if (G.mode === 'pause') { G.mode = pausedFrom; } if (G.mode !== 'title') { reset(); G.mode = 'title'; $('end').hidden = true; } if (fresh) { clearSave(); saved = null; } else if (!saved) saved = load(); begin(); vkYaw = null; vkStage = Math.min(4, G.mush / 3 | 0); },
  step(dt) { step(dt); draw(dt); if (VR.frameN % 600 === 0) save(); U.uBend.value.set(0, 0); U.uSeen.value.z = 0; const eh = VR.eyeH || 1700; for (const s of [flakes, leaves, flakesF]) { s.material.uniforms.uPx.value = eh; s.geometry.setDrawRange(0, s.geometry.attributes.position.count * VR.flakes | 0); } vkSky.uniforms.uVil.value = scene === forest.scene ? 0 : 1; if (scene !== forest.scene) vkHalo(); shafts.material.uniforms.uK.value *= .55; const st = Math.min(4, G.mush / 3 | 0); if (st > vkStage) vkZoom = 3.4; vkStage = st; vkZoom = Math.max(0, vkZoom - dt); },
  /* every world and every state, seen once before play */
  warm() { const o = { x: 0, y: 0, z: 0, yaw: 0, s: 20 }; return [
    { extra: () => [...VR.plain(forest.scene), ...vkFirst.early.flatMap(f => f('wood') || [])] },
    { go: () => { G.team = DEER.list.slice(0, 8); F.s = 20; G.mode = 'fly'; scene = village.scene; DEER.to(scene); Bits.to(scene); scene.add(sleigh.root, Ropes.mesh); if (man.root.parent !== sleigh.root) sleigh.root.add(man.root); this.view(o); }, extra: () => [...VR.plain(village.scene), ...[0, 1, 2, 3, 4].map(k => present(k)), ...vkFirst.early.flatMap(f => f('sky') || [])] },
    { last: 1, go: () => { G.mode = 'title'; reset(); G.mode = 'title'; vkYaw = null; } }]; },
  scene: () => scene, sun: () => scene === forest.scene ? sun : moonL, sky: () => vkSky,
  input(i) {
    if (G.mode === 'play') { const m = Math.hypot(i.mx, i.mz); In.x = i.mx; In.z = i.mz; In.creep = !!i.act2Held && m > .05; if (i.act2Held && m < .05 && i.act2) { const d = nearHerd(); if (d) send({ k: 'stalk', o: d, x: d.x, z: d.z }); } if (!i.act2Held && !i.actHeld && In.go && In.go.k === 'stalk') letGo(); if (i.pick) vkTap(i.ray, i.spot); else if (i.act) { In.axe = 1; press(); } if (!i.actHeld) In.axe = 0; if (i.ray && m < .1) { if (VR.frameN % 3 === 0) vkOver = !!vkPickThing(i.ray); i.on = vkOver; } }
    else if (G.mode === 'fly') { In.x = vkSoftEdge(i.mx); In.z = 0; if (Math.abs(i.mx) > .08) F.want = null; else if (i.ray && !VR.stickUsed) { const c = course.at(F.s + 8), t = (c.y * .3 - i.ray.o.y) / i.ray.d.y, x = i.ray.o.x + i.ray.d.x * t - c.x, z = i.ray.o.z + i.ray.d.z * t - c.z; F.want = clamp(x * c.rx + z * c.rz, -TUNE.latMax, TUNE.latMax); } if (Math.abs(i.mx) > .08) VR.stickUsed = 1; if (i.act || i.pick || i.act2) press(); }
    else { In.x = In.z = 0; In.axe = 0; }
  },
  view(o) {
    const a = 1 - Math.exp(-3 * .014);
    if (scene === forest.scene) {
      if (G.mode === 'launch') { const s = sleigh.root.position, k = sstep(1.5, 6.5, Lq.t); o.s = mix(18, 29, k); o.x = mix(cam.t.x, s.x, sstep(0, 1.6, Lq.t)); o.z = mix(cam.t.z - .6, s.z - 5, sstep(0, 1.6, Lq.t)); o.y = Math.max(0, s.y - .37 * o.s); }
      else { o.x = cam.t.x; o.z = cam.t.z - .6; o.y = groundH(K.x, K.z) * .5; const z = sstep(0, .7, vkZoom) * sstep(3.4, 2.9, vkZoom); o.s = mix(18, 11, z); if (z > .01) { o.x = mix(o.x, K.x, z); o.z = mix(o.z, K.z - .8, z); } } o.yaw = 0;
    } else if (G.mode === 'moon' || G.mode === 'end') { const f = Mn.sh ? V(Mn.dir.x, 0, Mn.dir.z).normalize() : V(Math.sin(Mn.rot), 0, Math.cos(Mn.rot)); if (Mn.sh) { o.s = 28; o.x = Mn.c.x + f.x * 32; o.z = Mn.c.z + f.z * 32; o.y = Mn.c.y - 8.4; o.yaw = Math.atan2(-f.x, -f.z); if (!Mn.vk) { Mn.vk = 1; o.snap = 1; } } else { Mn.vk = 0; const s = sleigh.root.position, k = sstep(0, 2.6, Mn.t), y = Math.atan2(-f.x, -f.z); let d = y - (vkYaw === null ? y : vkYaw); d = Math.atan2(Math.sin(d), Math.cos(d)); /* from the rail to the climb without a jump */ o.s = VR.im ? 46 : mix(30, 29, sstep(0, 4, Mn.t)); o.x = s.x + mix(vkLast.x, f.x * 6, k); o.z = s.z + mix(vkLast.z, f.z * 6, k); o.y = mix(vkLast.y, s.y - .41 * o.s, k); o.yaw = (vkYaw === null ? y : vkYaw) + d * a; } vkYaw = o.yaw; }
    else { const p = course.at(F.s - 6), x0 = p.x, z0 = p.z, q = course.at(F.s + 30); vkFwd.set(q.x - x0, 0, q.z - z0).normalize(); const y = Math.atan2(-vkFwd.x, -vkFwd.z); if (vkYaw === null) vkYaw = y; let d = y - vkYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); vkYaw += d * a; const c = course.at(F.s + mix(11.5, 4, sstep(1, 14, F.alt))); o.s = VR.im ? 46 : 30; if (F.t < .06) o.snap = 1; o.x = c.x + c.rx * F.lat * .25; o.z = c.z + c.rz * F.lat * .25; o.y = Math.max(0, F.alt - 3); o.yaw = vkYaw; const s = sleigh.root.position; vkLast.x = o.x - s.x; vkLast.z = o.z - s.z; vkLast.y = o.y; }
    o.look = scene === village.scene && (G.mode === 'moon' || G.mode === 'end') ? (Mn.sh ? 1 : sstep(1, 5, Mn.t)) : 0;
    o.dim = 0; vkCull(o, scene); vkOutside(o, scene); if (scene !== forest.scene) { vkMoonAt(o); vkRide(o); } vkHaze.value.copy(U.uHaze.value); VR.u.vrHaze.value.set(U.uHaze.value.r, U.uHaze.value.g, U.uHaze.value.b, .9);
    if (G.mode === 'play') VR.u.vrHero.value.set(K.x, K.y + 1, K.z, 2.1); else VR.u.vrHero.value.w = 0;
  },
  hud() {
    const c = vkCount, q = todo(), s = G.sled ? Math.max(0, G.wood - TUNE.sledLogs) : G.wood, W = G.sled ? TUNE.sleighLogs : TUNE.sledLogs, st = Math.min(4, G.mush / 3 | 0), play = G.mode === 'play', t = play ? target() : null, cx = play ? context() : '', watch = cx === 'creep' && G.herd && G.herd.st === 'look'; let tag = null;
    c.wood.n = Math.min(s, W); c.wood.of = W; c.wood.plus = K.carry || 0; c.wood.done = !q.wood && !!G.sled; c.deer.n = Math.min(G.deer, 8); c.deer.plus = K.lead.length; c.deer.done = !q.deer; c.gift.n = G.toys; c.gift.of = TUNE.giftNeed; c.gift.done = !q.gift; c.mush.n = Math.min(TUNE.mushNeed, G.mush); c.mush.of = TUNE.mushNeed; c.mush.done = !q.mush;
    if (t) tag = { x: t.x, y: t.y, z: t.z, text: NAMES[t.k] || 'Pick' }; else if (play && cx === 'creep') tag = { x: K.x, y: K.y + 2.5, z: K.z, text: watch ? 'Stand still' : 'Creep: hold grip', warn: watch }; else if (play && !K.act && cx === 'chop') { const tr = nearestTree(1.75); if (tr) tag = { x: tr.x, y: tr.y + 1.9, z: tr.z, text: 'Chop' }; }
    let eye = null; const gr = G.herd; if (play && gr) { let x = 0, z = 0, n = 0, y = 0; for (const d of gr.d) if (d.st === 'graze') { x += d.x; z += d.z; y = Math.max(y, d.y); n++; } if (n) eye = { x: x / n, y: y + 3, z: z / n, n: gr.notice, st: gr.notice > .12 ? 'bad' : gr.st === 'look' ? 'look' : gr.t < .7 ? 'soon' : 'safe' }; }
    const points = []; if (play) { let b = 1e9, dp = null, gp = null; if (G.deer + K.lead.length < TUNE.deerNeeded) for (const d of DEER.list) if (d.st === 'graze' || d.st === 'bolt') { const l = Math.hypot(d.x - K.x, d.z - K.z); if (l < b) { b = l; dp = d; } } b = 1e9; if (G.sled && G.wood >= WOOD_ALL && !K.lead.length && G.toys < TUNE.giftNeed) for (const f of finds) if (f.st === 'lie') { const l = Math.hypot(f.x - K.x, f.z - K.z); if (l < b) { b = l; gp = f; } } if (Math.hypot(K.x, K.z) > 12.5) points.push({ x: 0, y: 0, z: 0, icon: 'fp-camp', sel: '#pCamp .ic', col: '#f3c566' }); if (dp) points.push({ x: dp.x, y: 0, z: dp.z, icon: 'fp-pdeer', sel: '#pDeer .ic', col: '#e9d2a6' }); if (gp) points.push({ x: gp.x, y: 0, z: gp.z, icon: 'fp-pgift', sel: '#pGift .ic', col: '#ff6a4a' }); }
    let ring = null; const A = K.act; if (play && A && A.k === 'chop' && A.tree) { const tr = A.tree, at = TUNE.chopTime * .56; ring = { x: tr.x + (K.x - tr.x) * .34, y: K.y + .95, z: tr.z + (K.z - tr.z) * .34, u: clamp(1 - A.t / at), good: !!A.sweet, on: A.sweet ? Math.max(0, 1 - (A.t - at) * 4) : A.t < at + .13 ? .95 : 0 }; }
    if (play && VR.persp === 'first' && vkFirst.marks) ({ tag, eye, ring } = vkFirst.marks({ tag, eye, ring, cx }));
    const say = $('say').classList.contains('on') && (play || G.mode === 'launch' || G.mode === 'fly' || G.mode === 'moon') ? [vkTxt('say'), $('say').children.length ? $('say').children[0].textContent : ''] : null;
    return { mode: G.mode, wood: c.wood, deer: c.deer, gift: c.gift, mush: c.mush, stage: G.mode === 'fly' || G.mode === 'moon' ? 'The Flying Reindeer' : STAGE_NAMES[st], pips: Math.min(12, G.mush), day: hud.day || 1, goal: G.mode === 'fly' ? (F.hot ? 'Now!' : 'Drop a present down every chimney') : hud.goal || '', lit: village.lit, fly: F.p || 0, say, hint: $('hint').classList.contains('on') ? $('hint').textContent : '', tag, eye, points, ring, k: Post.fin.uniforms.uK.value, trip: G.trip, night: G.winter,
      end: G.mode === 'end' ? { title: $('eTitle').textContent, text: $('eText').textContent, lines: [`${$('eC').textContent} chimneys`, `${$('eT').textContent} presents, ${$('eM').textContent} mushrooms, ${$('eA').textContent}`] } : null };
  },
  pause(on) { if ((G.mode === 'pause') !== on) pause(); }, sound(on) { if (Snd.on !== on) sound(); return Snd.on; }, gentle(on) { if (on !== undefined) setGentle(on); return G.gentle; }, quit() { save(); if (G.mode === 'pause') pause(); const s = load(); saved = null; reset(); saved = s; G.mode = 'title'; if (Snd.ctx) Snd.ctx.suspend(); },
};
