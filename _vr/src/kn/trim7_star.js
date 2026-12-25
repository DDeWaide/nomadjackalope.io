/* ---------- The star over every house that is still lit ----------
   A Herrnhut star: seventeen four-sided and eight three-sided points of paper round a small body, a lamp in its heart, dark seams where the
   sheets are glued, hung from a cable between two hooks. It hangs where the flat game's marker hung, as large, and is gone when that is gone
   (30_kn.js, vkStars, is asked every picture). One draw, in place of the marker's own. */
{
  const X = VkTrim, S_ = X.star = {}, TIP = .385, BODY = .128;
  S_.geo = () => {
    const P = [], N = [], W = [], K = [], tri = (a, b, c, wa, wb, wc, k) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; for (const [p, w] of [[a, wa], [b, wb], [c, wc]]) { P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); W.push(...w); K.push(k); } };
    const q = 1 + Math.SQRT2, f = BODY / Math.hypot(1, 1, q), len = v => { const l = Math.hypot(...v); return v.map(e => e / l); };
    /* one point: the corners of its foot in order, the way it looks */
    const point = (B, d, k, r) => { const D = len(d), t = D.map(e => e * r), n = B.length; for (let i = 0; i < n; i++) { let a = B[i].map(e => e * f), b = B[(i + 1) % n].map(e => e * f); const c = [(a[1] - t[1]) * (b[2] - t[2]) - (a[2] - t[2]) * (b[1] - t[1]), (a[2] - t[2]) * (b[0] - t[0]) - (a[0] - t[0]) * (b[2] - t[2]), (a[0] - t[0]) * (b[1] - t[1]) - (a[1] - t[1]) * (b[0] - t[0])], m = [a[0] + b[0], a[1] + b[1], a[2] + b[2]].map((e, j) => e / 2 - D[j] * (a[0] * D[0] + a[1] * D[1] + a[2] * D[2])); if (c[0] * m[0] + c[1] * m[1] + c[2] * m[2] < 0) [a, b] = [b, a]; tri(a, b, t, [1, 0, 0], [0, 1, 0], [0, 0, 1], k); } };
    for (let a = 0; a < 3; a++) for (const s of [1, -1]) { if (a === 1 && s > 0) continue; const v = (x, y, z) => { const o = [0, 0, 0]; o[a] = x; o[(a + 1) % 3] = y; o[(a + 2) % 3] = z; return o; }; point([v(s * q, 1, 1), v(s * q, 1, -1), v(s * q, -1, -1), v(s * q, -1, 1)], v(s, 0, 0), 0, TIP); }
    for (let a = 0; a < 3; a++) for (const s of [1, -1]) for (const t of [1, -1]) { const v = (x, y, z) => { const o = [0, 0, 0]; o[a] = z; o[(a + 1) % 3] = x; o[(a + 2) % 3] = y; return o; }; point([v(s * q, t, 1), v(s * q, t, -1), v(s, t * q, -1), v(s, t * q, 1)], v(s, t, 0), 0, TIP * .985); }
    for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) point([[x * q, y, z], [x, y * q, z], [x, y, z * q]], [x, y, z], 1, TIP * .95);
    /* the collar on top: a small tin cup the cable goes into */
    const top = q * f, ring = (r, y) => Array.from({ length: 10 }, (_, i) => [Math.sin(i / 10 * TAU) * r, y, Math.cos(i / 10 * TAU) * r]), R = [ring(.052, top - .004), ring(.040, top + .022), ring(.014, top + .034), ring(.010, top + .075), ring(0, top + .080)], o = [0, 0, 0]; for (let j = 0; j < 4; j++) for (let i = 0; i < 10; i++) { const a = R[j][i], b = R[j][(i + 1) % 10], c = R[j + 1][(i + 1) % 10], d = R[j + 1][i]; tri(a, b, c, o, o, o, 2); tri(a, c, d, o, o, o, 2); }
    /* cables: 3 moves with the star at its lower end, 4 stays with the house */
    const cable = (a, b, r, ka, kb) => { const d = len([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), s = len(Math.abs(d[1]) > .9 ? [-d[1], d[0], 0] : [d[2], 0, -d[0]]), u = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]], at = (p, i) => { const c = Math.cos(i / 4 * TAU) * r, e = Math.sin(i / 4 * TAU) * r; return [0, 1, 2].map(k => p[k] + s[k] * c + u[k] * e); }; for (let i = 0; i < 4; i++) { const a0 = at(a, i), a1 = at(a, i + 1), b0 = at(b, i), b1 = at(b, i + 1), n0 = K.length; tri(a0, a1, b1, o, o, o, 3); tri(a0, b1, b0, o, o, o, 3); [ka, ka, kb, ka, kb, kb].forEach((k, j) => K[n0 + j] = k); } };
    cable([0, top + .07, 0], [0, .52, 0], .0045, 3, 4); const sag = t => [.86 * t, .52 + .46 * t * t + .10 * t, -.92 * t]; for (const e of [1, -1]) for (let i = 0; i < 5; i++) { const a = sag(i / 5), b = sag((i + 1) / 5); a[0] *= e; b[0] *= e; cable(a, b, .0045, 4, 4); }
    const g = new T.InstancedBufferGeometry(), A = (k, a, s) => g.setAttribute(k, new T.Float32BufferAttribute(a, s)); A('position', P, 3); A('normal', N, 3); A('aW', W, 3); A('aK', K, 1); S_.a = new T.InstancedBufferAttribute(new Float32Array(8 * 4), 4); S_.b = new T.InstancedBufferAttribute(new Float32Array(8 * 4), 4); S_.a.setUsage(T.DynamicDrawUsage); g.setAttribute('iP', S_.a); g.setAttribute('iB', S_.b); g.instanceCount = 1; g.boundingSphere = new T.Sphere(V(), 60); return g;
  };
  S_.make = root => {
    const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...Stage.u, ...X.u }, vertexShader: `
attribute vec3 aW; attribute float aK; attribute vec4 iP, iB; uniform vec4 uAir; uniform float uTime; varying highp vec3 vP, vO; varying vec3 vN, vW, vC; varying float vK;
void main() { vec3 p = position, n = normal; vK = aK; vW = aW; vO = position; float c = cos(iB.x), s = sin(iB.x), t = uTime + iB.y * 7.;
  if (aK < 3.5) { /* it turns a very little and swings from the cable's knot */ float a = iP.w - iB.x, c1 = cos(a), s1 = sin(a); p.xz = vec2(p.x * c1 + p.z * s1, p.z * c1 - p.x * s1); n.xz = vec2(n.x * c1 + n.z * s1, n.z * c1 - n.x * s1); vec2 w = vec2(sin(t * 1.9), cos(t * 1.6)) * (.012 + .05 * uAir.z) + uAir.xy * .10; vec3 q = vec3(-w.y, 0., w.x); p -= vec3(0., .52, 0.); p += cross(q, p); p.y += .52; n += cross(q, n); }
  vC = iP.xyz; vN = vec3(n.x * c + n.z * s, n.y, n.z * c - n.x * s); vP = iP.xyz + vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`, fragmentShader: `
varying highp vec3 vP, vO; varying vec3 vN, vW, vC; varying float vK; ${X.glass.LIGHT}
void main() { vec3 N = normalize(vN), to = cameraPosition - vP; float far = length(to); vec3 E = to / far; if (dot(N, E) < 0.) N = -N; vec4 nv = vknAt(vP + N * .06) * lampOn_(vP); vec3 L = warm_(vP, N, nv) + moon_(N), c;
  if (vK > 2.5) c = vec3(.030, .026, .024) * L; else if (vK > 1.5) c = vec3(.40, .33, .20) * L * .8 + vec3(1., .5, .16) * .10;
  else { /* paper with the lamp behind it: brightest over the heart, darker toward the tips and where two sheets are glued */
    float r = length(vO) / ${TIP}, tri = step(.5, vK), e = min(vW.x, vW.y) * .087, px = max(fwidth(e), .0004), seam = smoothstep(.0052 + px, .0052 - px, e), edge = smoothstep(.0012 + px, 0., e); float f1 = texture2D(uNoise, vO.xy * 1.7 + vO.z * 1.3).g, f2 = texture2D(uNoise, vO.zy * 7.1 + vO.x * 5.).b;
    vec3 q = vP - vC; q -= E * dot(q, E); float h2 = dot(q, q), lit = 1. / (1. + 7.5 * r * r) + .55 * exp(-h2 * 95.) * smoothstep(1., .35, r); lit *= (.86 + .20 * f1 + .16 * f2) * mix(1., .56, seam) * mix(1., .72, edge) * (.88 + .12 * abs(dot(N, E)));
    vec3 a = mix(vec3(1., .66, .25), vec3(1., .30, .055), smoothstep(.25, 1., r)); a = mix(a, a * vec3(1., .72, .55), tri); c = a * lit * mix(2.25, 2.0, tri) + vec3(.62, .50, .34) * L * .16; float sn = smoothstep(.55, .85, N.y + (f1 - .5) * .8) * smoothstep(.4, .7, f2 + f1 * .5); c = mix(c, vec3(.60, .64, .74) * L * .7 + a * lit * .5, sn * .5); }
  gl_FragColor = vec4(mist_(c, vP, nv, far * .6), 1.); }` }); m.name = 'house stars'; m.userData.vr = { grow: false };
    const q = S_.m = new T.Mesh(S_.geo(), m); q.name = 'house stars'; q.frustumCulled = false; q.matrixAutoUpdate = false; q.castShadow = q.receiveShadow = false; root.add(q);
  };
  /* every picture: where the game's own marks are. on: these instead of those */
  S_.show = on => {
    if (typeof vkStars === 'undefined' || !vkStars) return; vkStars.visible = !on; if (!on || !S_.m) return; const M = vkStars.instanceMatrix.array, n = Math.min(8, vkStars.count), H = village.houses; let k = 0;
    for (let i = 0; i < n; i++) { const o = i * 16, x = M[o + 12], z = M[o + 14]; let h = null; for (const q of H) if (Math.abs(q.star[0] - x) < .05 && Math.abs(q.star[2] - z) < .05) { h = q; break; } if (!h) continue; const yaw = Math.atan2(M[o + 8], M[o + 10]), d = Math.atan2(Math.sin(yaw - h.r), Math.cos(yaw - h.r)); S_.a.setXYZW(k, x, h.star[1], z, h.r + d * .45); const e = H.indexOf(h) * .137; if (S_.b.array[k * 4 + 1] !== e || S_.b.array[k * 4] !== h.r) { S_.b.setXYZW(k, h.r, e, 0, 0); S_.b.needsUpdate = true; } k++; }
    S_.n = k; S_.m.visible = k > 0; S_.m.geometry.instanceCount = k; S_.a.needsUpdate = true;
  };
  /* a soft light in the air round each of them, among the fires' own */
  { const a0 = ambient; ambient = dt => { const e0 = fire.end; fire.end = function () { if (X.on && S_.n) for (let i = 0; i < S_.n; i++) this.halo(S_.a.array[i * 4], S_.a.array[i * 4 + 1], S_.a.array[i * 4 + 2], 1.5, .42); e0.call(this); }; try { a0(dt); } finally { delete fire.end; } }; }
}
