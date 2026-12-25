/* ---------- Candle flames in Krampusnacht ----------
   In the painted set every candle carries a small paper diamond. Here each gets a flame: a slim drop on a dark wick, blue at its foot,
   bright in its heart, soft at its edge. It leans in the wind, trembles, bends away when Krampus walks past, shakes with the thing it
   stands on and goes out when that falls. One draw for the village, one for each room.
   A flame is a string of eight soft drops of light along a bent line, and each eye sees how they lie from where it is: so the flame has
   depth and can be looked at from above. Its glow is hardly bigger than itself; from afar it only stays big enough to be seen.
   Where they are: the set's own (found by the shape of the diamond next to each candle's light; the diamonds are taken out of the set),
   the candles of kn/rooms2.js, those on stalls and in shrines and lanterns (kn/night_things.js), and in the yards (kn/yard_own.js).
   Only on a strong computer. */
const VkWick = {
  of: new Map(), got: new Map(), yard: null, n: 0,
  u: { uWiA: { value: new T.Vector4() }, uWiK: { value: new T.Vector4() }, uWiV: { value: new T.Vector4(1, 0, 0, 0) } },
  on() { return !!(VR.tier && VR.tier.id === 'high'); },
  /* p: village or a room. x y z: the foot. h: how high the old one was. id: the thing it stands on. kind: 0 a candle, 1 in a lantern, 2 behind painted glass.
     when: 0 always, 1 first person only, 2 with the yard round a house, 3 in the open views only. fold: the foot it folds with in the chest's window */
  note(p, x, y, z, h, id = 0, kind = 0, when = 0, fold = 0) { let l = this.got.get(p); if (!l) this.got.set(p, l = []); l.push([x, y, z, h, id & 511, fold, kind + when * 8]); },

  /* --- the set's diamonds: triangles near a candle's light that hang together, have a narrow foot, are widest at a quarter of their height and come to a point --- */
  find(p) {
    const w = VkWorld.groups.get(p), G_ = VkGlow.of.get(p); if (!w || !G_) return; const A = G_.userData.all || ['aG', 'aH'].map(k => G_.geometry.attributes[k].array), Q = 1 / 600, C = .25, key = (x, y, z) => ((Math.floor(x / C) + 300) * 1000 + Math.floor(y / C) + 300) * 1000 + Math.floor(z / C) + 300, near = new Set(); let lights = 0;
    for (let i = 0; i < A[0].length / 4; i++) if (A[1][i * 4 + 3] === 1) { lights++; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) near.add(key(A[0][i * 4] * Q + a * C, A[0][i * 4 + 1] * Q + b * C, A[0][i * 4 + 2] * Q + c * C)); }
    const at = new Map(), up = [], P3 = [], tri = [], root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    w.list.forEach((t, k) => { if (t.m.material.name === 'leaf') return; const g = t.m.geometry, P = g.attributes.aP.array, U_ = g.attributes.aU.array, I = g.index.array; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 4, b = I[i + 1] * 4, c = I[i + 2] * 4, id = P[a + 3]; if ((id > 511 && id < 1024) || !near.has(key((P[a] + P[b] + P[c]) * Q / 3, (P[a + 1] + P[b + 1] + P[c + 1]) * Q / 3, (P[a + 2] + P[b + 2] + P[c + 2]) * Q / 3))) continue;
      const v = [a, b, c].map(o => { const s = P[o] + ',' + P[o + 1] + ',' + P[o + 2] + ',' + id; let j = at.get(s); if (j === undefined) { j = up.length; at.set(s, j); up.push(j); P3.push([P[o] * Q, P[o + 1] * Q, P[o + 2] * Q, id, U_[o + 2]]); } return j; }); tri.push([k, i, v[0]]); const r = root(v[0]); up[root(v[1])] = r; up[root(v[2])] = r; } });
    const parts = new Map(); for (const t of tri) { const r = root(t[2]); let q = parts.get(r); if (!q) parts.set(r, q = { t: [], v: [] }); q.t.push(t); } up.forEach((_, i) => { const q = parts.get(root(i)); if (q) q.v.push(P3[i]); });
    const out = new Map(); let n = 0; for (const q of parts.values()) { if (q.t.length < 4 || q.t.length > 16 || q.v.length > 14) continue; let y0 = 1e9, y1 = -1e9; for (const v of q.v) { y0 = Math.min(y0, v[1]); y1 = Math.max(y1, v[1]); } const h = y1 - y0; if (h < .05 || h > .30) continue; const f = q.v.filter(v => v[1] < y0 + h * .08), x = f.reduce((s, v) => s + v[0], 0) / f.length, z = f.reduce((s, v) => s + v[2], 0) / f.length; let r0 = .003, r1 = 0, r2 = .003, far = 0; for (const v of q.v) { const y = (v[1] - y0) / h, r = Math.hypot(v[0] - x, v[2] - z); if (y < .08) r0 = Math.max(r0, r); else if (y > .92) r2 = Math.max(r2, r); else if (y > .12 && y < .42) r1 = Math.max(r1, r); else far = 1; } if (far || r1 < r0 * 1.8 || r1 < r2 * 1.5 || r1 > .09) continue;
      const v = q.v[0], id = v[3]; n++; for (const t of q.t) { let s = out.get(t[0]); if (!s) out.set(t[0], s = new Set()); s.add(t[1]); } const th = id > 0 && id < 512 ? p.things[id - 1] : null; if (p !== village && th && th.k === 'xmas' && typeof VkR2 !== 'undefined') continue; /* the room's tree is another one, with candles of its own */ this.note(p, x, y0, z, h, id > 1023 ? 0 : id, 0, 0, v[4]); }
    for (const [k, s] of out) { const g = w.list[k].m.geometry, I = g.index.array, J = new I.constructor(I.length - s.size * 3); let j = 0; for (let i = 0; i < I.length; i += 3) if (!s.has(i)) { J[j] = I[i]; J[j + 1] = I[i + 1]; J[j + 2] = I[i + 2]; j += 3; } g.setIndex(new T.BufferAttribute(J, 1)); w.list[k].tris = J.length / 3; }
    /* a lantern of the set is a painted box: its flame is seen on the near side of the glass */ for (let i = 0; i < A[0].length / 4; i++) if (A[1][i * 4 + 3] === 0) this.note(p, A[0][i * 4] * Q, A[0][i * 4 + 1] * Q - .055, A[0][i * 4 + 2] * Q, .105, A[0][i * 4 + 3], 2, 0, G_.userData.all ? G_.userData.all[2][i * 2] : 0);
    (this.seen || (this.seen = [])).push([lights, n]);
  },

  /* --- how it is drawn --- */
  mat() {
    if (this.m) return this.m; const m = this.m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { ...Stage.u, ...this.u, uWiL: VR.u.vrEyeL, uWiR: VR.u.vrEyeR }, vertexShader: `
attribute vec4 aP; attribute vec4 aS; uniform highp sampler2D uLut; uniform float uTime; uniform vec4 uDim[8], uWiA, uWiK, uWiV, uWiL, uWiR; varying vec2 vQ, vV; varying vec4 vB; varying vec3 vO; ${VK_SETTLE} ${VK_FOLD}
void main(){ vQ = vV = vec2(0.); vB = vec4(0.); vO = vec3(0.); vec3 p = aP.xyz; int id = int(aS.x + .5), when = int(aS.w / 8. + .01); float kd = aS.w - float(when) * 8., on = uWiV[when], sh = 0., s = aS.z * 6.2832, t = uTime;
  if (id > 0) { vec4 st = texelFetch(uLut, ivec2(id & 511, 0), 0); if (uTop.x > .5 && id == int(uTop.x + .5)) { /* it falls, and the wind of the fall blows it out */ float a = uTop.y, c = cos(a), n = sin(a); p.xy = vec2(uTop.z + (p.x - uTop.z) * c + p.y * n, -(p.x - uTop.z) * n + p.y * c); p.y = max(p.y, .02) * uTop.w; on *= 1. - smoothstep(.08, .45 + .3 * aS.z, abs(a)); } else if (st.x > .5) on = 0.; else { sh = st.z; p.x += sh * clamp(p.y * .8, .3, 2.2); } }
  for (int i = 0; i < 8; i++) { if (uDim[i].w < .01) continue; float d = length(p.xz - uDim[i].xy); on *= 1. - uDim[i].w * smoothstep(uDim[i].z, uDim[i].z * .72, d); }
  if (on < .03) { gl_Position = vec4(0., 0., -9., 1.); return; } vkFold(p, int(aS.y + .5)); vkSettle(p);
  vec3 eye = cameraPosition - (uWiL.w > .5 ? (${VR.pairs ? 'VR_COPY == 1' : 'false'} ? uWiR.z : uWiL.z) : 0.) * vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); float far = distance(eye, p);
  /* the air: wind, his passing, the shaking of what it stands on, and the trembling that no flame is without */
  vec2 k = p.xz - uWiK.xy; float in_ = kd > .5 ? .25 : 1.; vec2 le = (uWiA.xy * (.30 + .30 * sin(t * 1.3 + p.x * .9 + p.z * .7)) + uWiK.zw * .15 * exp(-dot(k, k) * .4)) * in_ + vec2(sin(t * 2.1 + s) + .5 * sin(t * 5.3 + s * 3.), cos(t * 1.7 + s * 2.) + .5 * sin(t * 4.7 + s)) * .035 + vec2(sh * 4., 0.); float gu = length(le); le /= 1. + gu * .9;
  float h = aP.w * mix(.62, 1., smoothstep(1.5, 9., far)) * (.93 + .07 * sin(t * 7.7 + s) * sin(t * 5.1 + s * 1.7) + .02 * sin(t * 17. + s * 4.)) * (1. - .30 * min(gu, 1.)); h = max(h, far * .0042);
  vec3 E = normalize(eye - p - vec3(0., h * .4, 0.)), R = normalize(vec3(E.z, 0., -E.x) + vec3(.0001, 0., 0.)), U = cross(E, R); float r = max(h * (kd > .5 && kd < 1.5 ? 1.9 : 1.05), far * .0095); vec2 q = position.xy * 2.; vV = q; vQ = q * r / h + vec2(0., .42 * U.y);
  vB = vec4(0., U.y, le.x * R.x + le.y * R.z, le.x * U.x + le.y * U.z); vO = vec3(on, kd, smoothstep(.030, .012, h / far)); vec3 w = p + vec3(0., h * .42, 0.) + (R * q.x + U * q.y) * r; if (kd > 1.5) w += (eye - w) * min(.17 / far, .5); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      fragmentShader: `varying vec2 vQ, vV; varying vec4 vB; varying vec3 vO;
void main(){ float v = dot(vV, vV); if (v > 1.) discard; float S = 0., Y = 0.; vec2 q = vQ;
  /* eight soft drops: how high they sit, how wide and how bright they are */
  if (abs(q.x) < .29 + abs(vB.z) && q.y < 1.15) for (int i = 0; i < 8; i++) { float t = (float(i) + .5) / 8., r = .012 + .240 * sqrt(t) * pow(1. - t, .8), r2 = r * r, g; vec2 d = q - vB.xy * (t * 1.05 - .05) - vB.zw * t * t, a = normalize(vB.xy + vB.zw * 2. * t + vec2(0., .0001)); float u = dot(d, a), w = d.x * a.y - d.y * a.x; g = exp(-w * w / r2 - u * u / mix(r2, .0096, vB.y * vB.y)) * mix(.62, 1., smoothstep(0., .22, t)) * mix(1., .62, smoothstep(.75, 1., t)); S += g; Y += g * t; }
  float y = Y / max(S, .001), I = 1. - exp(-S * S * 1.7), hot = smoothstep(.55, 1.55, S); vec3 c = mix(vec3(1., .40, .07), vec3(1., .74, .27), smoothstep(.20, .95, S)); c = mix(c, vec3(1., .95, .74), hot * smoothstep(.14, .36, y) * smoothstep(1., .62, y)); c = mix(vec3(.09, .24, .95) * .85, c, smoothstep(.08, .22, y));
  /* the dark cone round the wick, and the wick with its glowing end */
  if (vO.z < .9) { vec2 d = (q - vB.xy * .13) / vec2(.050, .085); float dk = exp(-dot(d, d)) * (1. - vO.z); c *= 1. - .62 * dk; I *= 1. - .30 * dk; float wy = q.y / max(vB.y, .3), wk = smoothstep(.026, .012, abs(q.x - vB.z * wy * wy)) * smoothstep(-.10, -.06, wy) * smoothstep(.150, .118, wy) * (1. - vO.z); vec3 wc = mix(vec3(.022, .014, .010), vec3(1., .36, .06), smoothstep(.075, .13, wy)); c = mix(c, wc, wk * .85); I = max(I, wk); }
  float ha = (exp(-v * 5.) - .0067) * (vO.y > .5 && vO.y < 1.5 ? .42 : .24); gl_FragColor = vec4((c * I + vec3(1., .50, .16) * ha * (1. - I * .7)) * vO.x, I * .88 * vO.x); }` }); m.name = 'wicks'; m.userData.vr = { grade: false, add: true }; return m;
  },
  build(p) {
    const L = this.got.get(p), old = this.of.get(p); if (!L || !L.length || (old && old.userData.n === L.length)) return; if (old) { old.removeFromParent(); old.geometry.dispose(); this.n -= old.userData.n; } const n = L.length, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1), a = new Float32Array(n * 4), b = new Float32Array(n * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); L.forEach((f, i) => { a.set(f.slice(0, 4), i * 4); b.set([f[4], f[5], (Math.sin(i * 12.9898 + f[0] * 7.1) * 43758.5453) % 1 * .5 + .5, f[6]], i * 4); }); g.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('aS', new T.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
    const m = new T.Mesh(g, this.mat()); m.name = 'candle flames'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 5.5; m.visible = !!old && old.visible; m.userData.n = n; scene.add(m); this.of.set(p, m); this.n += n;
  },
  /* the big soft glow of the candles is not needed any more */
  dim(p) { const m = VkGlow.of.get(p); if (!m) return; const g = m.geometry, k = ['aG', 'aH', 'aX'], S_ = [4, 4, 2], A = m.userData.all || k.map(q => g.attributes[q].array), n = A[0].length / 4; let j = 0; for (let i = 0; i < n; i++) { if (A[1][i * 4 + 3] === 1) continue; if (j !== i) A.forEach((a, e) => { for (let c = 0; c < S_[e]; c++) a[j * S_[e] + c] = a[i * S_[e] + c]; }); j++; } if (m.userData.all) { m.userData.all = A.map((a, e) => a.slice(0, j * S_[e])); m.userData.at = [1e9, 0, 0]; } g.instanceCount = j; for (const q of k) g.attributes[q].needsUpdate = true; },
  show(p) { for (const [q, m] of this.of) m.visible = q === p; },
  step() {
    if (!this.of.size) return; if (this.of.has(Stage.cur)) this.build(Stage.cur); /* what is heaped up late has flames too */ const u = this.u, air = VR.airOf('kn'), w = air.inside > .5 ? .06 : air.wind; u.uWiA.value.set(-Math.sin(air.from) * w, -Math.cos(air.from) * w, 0, 0); u.uWiK.value.set(K.x, K.z, clamp(K.vx || 0, -7, 7), clamp(K.vz || 0, -7, 7)); u.uWiV.value.set(1, VR.persp === 'first' ? 1 : 0, typeof VkY !== 'undefined' && VkY.cur ? 1 : 0, VR.im ? 1 : 0);
  }
};
{
  /* things that are heaped up in code say where their flames are, instead of adding a solid one. A lantern's lit block becomes a stub of wax with a flame on it */
  const take = (h, g, k, x, y, z, sy, p, id, when) => { if (k !== 7 || !p || !VkWick.on()) return false; if (g === VkNGeo.made.tflame || (typeof VkYGeo !== 'undefined' && g === VkYGeo.made['~tflame'])) { VkWick.note(p, x, y, z, sy * 1.15, id, 0, when); return true; } return false; };
  const box = g => g === VkNGeo.bar(.115, .16, .115, .004);
  { const a0 = VkNBatch.prototype.add; VkNBatch.prototype.add = function (g, x, y, z, rx, ry, rz, c, k, sx = 1, sy = sx, sz = sx, snow = this.snow) { if (k === 7 && VkWick.on()) { const e = this.m.elements, X = e[0] * x + e[8] * z + e[12], Y = y + e[13], Z = e[2] * x + e[10] * z + e[14]; if (take(this, g, k, X, Y, Z, sy, village, this.id, 3)) return this; if (box(g)) { VkWick.note(village, X, Y - .028 * sy, Z, .085 * sy, this.id, 1, 3); return a0.call(this, VkNGeo.log(7), x, y - .055 * sy, z, 0, 0, 0, 0xd8c69a, 5, .024 * sy, .05 * sy, .024 * sy, 0); } } return a0.call(this, g, x, y, z, rx, ry, rz, c, k, sx, sy, sz, snow); }; }
  { const p0 = VkYHeap.prototype.put; VkYHeap.prototype.put = function (g, M4, c, k, sx = 1, sy = 1, sz = 1, snow = this.snow) { if (k === 7 && VkWick.yard && VkWick.on()) { const e = M4.elements; if (take(this, g, k, e[12], e[13], e[14], sy, VkWick.yard, 0, 2)) return this; if (box(g)) { VkWick.note(VkWick.yard, e[12], e[13] - .028 * sy, e[14], .085 * sy, 0, 1, 2); return p0.call(this, VkNGeo.log(7), M4.clone().multiply(new T.Matrix4().makeScale(.029, .05, .029).setPosition(0, -.055, 0)), [.62, .52, .30], 5, sy, sy, sy, 0); } } return p0.call(this, g, M4, c, k, sx, sy, sz, snow); }; const h0 = VkY.house; VkY.house = async function (R) { VkWick.yard = R; try { return await h0.call(this, R); } finally { VkWick.yard = null; } }; }
  { const s0 = VkGlow.show; VkGlow.show = function (p) { s0.call(this, p); VkWick.show(p); }; const c0 = VkWorld.cull; VkWorld.cull = function (o) { c0.call(this, o); VkWick.step(); }; }
  const p0 = vkPrepare; vkPrepare = async tell => { await p0(tell); if (!VkWick.on()) return; try { for (const p of [village, ...rooms]) { VkWick.build(p); VkWick.dim(p); await VR.breath(); } VkWick.show(Stage.cur); } catch (e) { console.error('VR wicks', e); } };
}
