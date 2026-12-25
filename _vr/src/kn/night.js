/* ---------- The village at night ----------
   The painted pictures know how much of each spot's light came from the moon, from lamps and from the fire. Here the moon is turned
   down to a thin cold edge, the lamps keep their own places, and their light is laid over everything a second time as a volume:
   where it comes from and how strong it is, for every half metre of the village. Whatever is added to the village reads the same
   volume, so it belongs to the same night. VkN.dark: 0 is the village as painted, 1 the darkest. */
const VkN = { dark: .86, lamps: [], parts: [], root: null, near: null,
  u: { uNight: { value: new T.Vector4(0, 0, 0, 0) }, uNV: { value: null }, uNR: { value: new T.Vector3(-27, 0, -25) }, uNS: { value: V(1, 1, 1) } },
  /* light of the lamps at P. xyz: the way to it times its strength, w: all of it */
  glsl: 'uniform vec4 uNight; uniform highp sampler3D uNV; uniform vec3 uNR, uNS; vec4 vknAt(vec3 P) { vec3 q = (P - uNR) * uNS; vec3 e = smoothstep(vec3(0.), vec3(.03), q) * smoothstep(vec3(1.), vec3(.97), q); return texture(uNV, clamp(q, 0., 1.)) * (e.x * e.z); }\n'
    /* snow in lamp light stays snow: cream to soft gold where it is bright, blue-grey where the light runs out, never the brown of dim orange */
    + 'vec3 vknSnow(vec3 c, float k) { float l = dot(c, vec3(.30, .59, .11)), b = smoothstep(.015, .22, l); return mix(c, l * mix(vec3(.80, .93, 1.24), vec3(1.10, 1.0, .82), b) * (1. + .22 * b), k * mix(.86, .56, b)); } '
    + 'float vknLit(vec4 v, vec3 N) { return max(dot(N, v.xyz), 0.) * .82 + v.w * .16; } float vknShine(vec4 v, vec3 N, vec3 E, float p) { float l = length(v.xyz); return l < .001 ? 0. : l * pow(max(dot(N, normalize(v.xyz / l + E)), 0.), p); }\n',
  /* in steps for a headset on its own (VR.slowly, asked for by build.py), in one go for everybody else */
  slow: { gen: () => VkN.volumeG(), done: null }, volume() { if (this.slow.done) { this.slow.done = null; return; } for (const _ of this.volumeG()); },
  * volumeG() {
    const X = 108, Y = 11, Z = 90, st = .5, x0 = -27, y0 = 0, z0 = -25, D = new Float32Array(X * Y * Z * 4), L = this.lamps = DATA.village.lamps.map(l => ({ x: l[0], y: l[1], z: l[2], k: l[3], r: l[4] })); const H = village.houses.map(h => ({ x: h.x, z: h.z, c: Math.cos(h.r), s: Math.sin(h.r), w: h.w / 2 - .35, d: h.d / 2 - .35 }));
    /* does the way from a to b lead through a house? */
    const shut = (h, ax, az, bx, bz) => { const f = (x, z) => [(x - h.x) * h.c - (z - h.z) * h.s, (x - h.x) * h.s + (z - h.z) * h.c], a = f(ax, az), b = f(bx, bz); let t0 = 0, t1 = 1; for (const [p, d, m] of [[a[0], b[0] - a[0], h.w], [a[1], b[1] - a[1], h.d]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(p) > m) return false; continue; } let u = (-m - p) / d, v = (m - p) / d; if (u > v) { const q = u; u = v; v = q; } t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 >= t1) return false; } return true; };
    for (const l of L) { yield; const R_ = l.r * 1.15, near_ = H.filter(h => Math.hypot(h.x - l.x, h.z - l.z) < R_ + 5), i0 = Math.max(0, Math.ceil((l.x - R_ - x0) / st)), i1 = Math.min(X - 1, Math.floor((l.x + R_ - x0) / st)), k0 = Math.max(0, Math.ceil((l.z - R_ - z0) / st)), k1 = Math.min(Z - 1, Math.floor((l.z + R_ - z0) / st));
      for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const dx = l.x - x0 - i * st, dz = l.z - z0 - k * st, h2 = dx * dx + dz * dz; if (h2 > R_ * R_) continue; if (near_.some(h => shut(h, l.x, l.z, x0 + i * st, z0 + k * st))) continue;
        for (let j = 0; j < Y; j++) { const dy = l.y - y0 - j * st, q = h2 + dy * dy, w = 1 - q / (R_ * R_); if (w <= 0) continue; const d = Math.sqrt(q + .02), a = l.k * w * w / (1 + q * .85), o = (k * X * Y + j * X + i) * 4; D[o] += dx / d * a; D[o + 1] += dy / d * a; D[o + 2] += dz / d * a; D[o + 3] += a; } } }
    const F = new Uint16Array(D.length); for (let i = 0; i < D.length; i++) { if (i % 60000 === 0) yield; F[i] = D[i] ? T.DataUtils.toHalfFloat(D[i]) : 0; } const t = new T.Data3DTexture(F, X, Y, Z); t.format = T.RGBAFormat; t.type = T.HalfFloatType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true;
    this.u.uNV.value = t; const S = [X, Y, Z]; this.u.uNS.value.set(1 / (X * st), 1 / (Y * st), 1 / (Z * st)); this.u.uNR.value.set(x0 - st / 2, y0 - st / 2, z0 - st / 2); return S;
  },
  /* how dark it is this moment: not in a room, and dawn takes it away */
  now() { const d = Post.fin.uniforms.uDawn.value; return G.room ? 0 : this.dark * (VR.im ? 1 : .8) * (1 - clamp(d * 1.2)); }
};
{ const i0 = Stage.init; Stage.init = function () { VkN.volume(); i0.call(this); }; }
/* the moon goes down for everyone at once: figures, snow, firs and breath read the same value */
{ const am2 = ambient; ambient = dt => { am2(dt); const k = VkN.now(), n = VkN.u.uNight.value; n.set(k, VR.im ? 1 : 0, 0, VR.im ? 1 : .6); if (k > 0) { U.uFill.value = mix(1.4, .88, k); const m = U.uMoonC.value; m.set(m.x * mix(1, .17, k), m.y * mix(1, .22, k), m.z * mix(1, .32, k)); } }; }
{ const s1 = VkSky.step; VkSky.step = () => { s1(); const k = VkN.now(), f = VkSky.foot.value; if (k > 0) { f.setRGB(f.r * mix(1, .10, k), f.g * mix(1, .125, k), f.b * mix(1, .17, k)); VR.u && VR.u.vrHaze.value.set(f.r, f.g, f.b, .44); } }; }
/* figures keep a thin cold line against the dark, and the lamps near them light the side they stand on */
{ const l3 = live; live = o => { const m = l3(o); Object.assign(m.uniforms, VkN.u); const a = 'gl_FragColor = vec4(aces(c * uExp)'; if (m.fragmentShader.includes(a) && m.fragmentShader.includes('vec3 V_')) { m.fragmentShader = m.fragmentShader.replace('void main() {', VkN.glsl + 'void main() {').replace(a, `if (uNight.x > 0.) { vec4 v_ = vknAt(vP); float e_ = pow(1. - max(dot(N, V_), 0.), 2.5); c += uNight.x * (vec3(.050, .085, .17) * e_ * (.35 + .65 * max(N.y * .5 + .5, 0.)) * uNight.w + (C * .34 + .012) * uHL * vknLit(v_, N) * .20); }\n  ` + a); } return m; }; }
