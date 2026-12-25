/* ---------- A sea of cloud by moonlight ----------
   Three things make a hill of vapour look like vapour and not like a boulder. Light goes through it: so for every point the way of
   the moonlight through the cloud was measured once, and lies in a picture beside its height. Its edges are not edges: where a crest
   turns away from the eyes it thins out, and what lies behind shows through. And it has no bottom: hollows fill up with blue mist.
   The tops are built the way they grow, bubble upon bubble upon bubble.
   All of it is measured from the place of the last picture: q.x metres to the right of the moon, q.y metres toward it. */
const vkNb = { ready: 0, sea: null, box: null, heaps: null, isles: null, mist: null };
{
  const NB = vkNb, U_ = NB.u = { uTile: { value: null }, uC: { value: V() }, uR: { value: new T.Vector2(1, 0) }, uF: { value: new T.Vector2(0, -1) }, uE: { value: new T.Vector2() }, uDr: { value: new T.Vector4() }, uLv: { value: 0 }, uSl: { value: new T.Vector4(0, 24, 3, 0) }, uWk: { value: new T.Vector4(0, 0, 0, 0) }, uAp: { value: new T.Vector4(0, 24, 30, 170) }, uNr: { value: 8 }, uFi: { value: new T.Vector4(0, 0, 0, 0) }, uSp: { value: V() }, uMi: { value: new T.Vector4(90, 0, 30, 0) }, uGo: { value: 0 } };

  /* a row of chance numbers of its own, the same every evening */
  const own = k => () => { k = k + 0x6D2B79F5 | 0; let t = Math.imul(k ^ k >>> 15, 1 | k); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  /* --- one tile of cloud tops, S by S. Red: how much moonlight comes through to this point (the moon stands toward the first row).
         Green: how open it lies to the sky. Blue: its height, full scale is a ninth of the tile's width. Alpha: a finer grain of vapour --- */
  const HI = .112; async function tile(S) {
    const rest = VR.breath, M_ = S - 1, H = new Float32Array(S * S), lat = {}, r = own(4711);
    const nz = (u, v, f, k) => { const key = f * 100 + k; let L = lat[key]; if (!L) L = lat[key] = new Float32Array(f * f).map(own(k * 7919 + f)); u = (u - Math.floor(u)) * f; v = (v - Math.floor(v)) * f; const x = u | 0, y = v | 0, a = u - x, b = v - y, i = a * a * (3 - 2 * a), j = b * b * (3 - 2 * b), X = (x + 1) % f, Y = (y + 1) % f; return mix(mix(L[(y % f) * f + x % f], L[(y % f) * f + X], i), mix(L[Y * f + x % f], L[Y * f + X], i), j); };
    const fb = (u, v, f, k) => nz(u, v, f, k) * .55 + nz(u, v, f * 2, k + 1) * .29 + nz(u, v, f * 4, k + 2) * .16;
    let t_ = performance.now(); const may = async () => { if (performance.now() - t_ > 5) { await rest(); t_ = performance.now(); } };   /* no step longer than it has to be */
    for (let y = 0; y < S; y++) { for (let x = 0; x < S; x++) H[y * S + x] = .020 * fb(x / S, y / S, 4, 3); await may(); }
    /* a soft cap: middle, reach, where it sits, how high it stands, how softly it joins what is there */
    const puff = (cx, cy, r, z, h, k) => { const rr = Math.ceil(r), r2 = r * r; for (let y = -rr; y <= rr; y++) { const Y = ((cy + y + S | 0) & M_) * S, w = Math.floor(Math.sqrt(Math.max(0, r2 - y * y))); for (let x = -w; x <= w; x++) { const d = 1 - (x * x + y * y) / r2; if (d <= 0) continue; const i = Y + ((cx + x + S | 0) & M_), a = H[i], b = z + h * (.45 * Math.sqrt(d) + .55 * d * (2 - d)), e = k - Math.abs(a - b); H[i] = (a > b ? a : b) + (e > 0 ? e * e / (4 * k) : 0); } } };
    const at = (x, y) => H[((y + S | 0) & M_) * S + ((x + S | 0) & M_)], gap = (a, b) => { const d = Math.abs(a - b); return Math.min(d, S - d); }, heaps = []; await rest();
    /* the cover: domes as close as eggs in a nest, wide ones and small ones, each growing out of what is there. Then bubbles on them, and bubbles on the bubbles */
    let guard = 0; while (heaps.length < 420 && guard++ < 14000) { const k = guard / 14000, u = r(), v = r(), q = S * mix(.075, .018, Math.pow(k, .42)) * mix(.75, 1.25, r()); if (heaps.some(p => Math.hypot(gap(p[0], u * S), gap(p[1], v * S)) < (p[2] + q) * .72)) continue; heaps.push([u * S, v * S, q, fb(u, v, 3, 11)]); await may(); }
    heaps.sort((a, b) => b[2] - a[2]); await rest(); for (const [x, y, q, m] of heaps) { puff(x, y, q * 1.45, at(x, y) - q / S * .20, q / S * mix(.42, .74, r()) * (.45 + 1.1 * m), q / S * .30); await may(); } await rest();
    for (const [x, y, q, m] of heaps) { await may(); const n2 = Math.round((5 + r() * 7) * (.3 + 1.4 * m)); for (let i = 0; i < n2; i++) { const a = r() * TAU, d = q * Math.sqrt(r()) * 1.05, s = q * mix(.26, .56, r()), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; puff(X, Y, s, at(X, Y) - s / S * .34, s / S * mix(.50, .74, r()), s / S * .24);
        if (s < 6 || m < .42) continue; const n3 = 4 + (r() * 6 | 0); for (let j = 0; j < n3; j++) { const b = r() * TAU, e = s * Math.sqrt(r()) * 1.02, w = s * mix(.24, .46, r()), X3 = X + Math.cos(b) * e, Y3 = Y + Math.sin(b) * e; if (w > 2) puff(X3, Y3, w, at(X3, Y3) - w / S * .36, w / S * .66, w / S * .22); } } }
    await rest();
    /* no bubble is a circle: the whole sheet is pulled about a little */
    { const O = H.slice(), n = 128, W = [0, 1].map(k => { const A = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) A[y * n + x] = ((nz(x / n, y / n, 9, 31 + k) - .5) * .020 + (nz(x / n, y / n, 29, 41 + k) - .5) * .010) * S; return A; }), q = n / S, look = (A, x, y) => { const X = x | 0, Y = y | 0, a = x - X, b = y - Y, x1 = (X + 1) % n, y1 = (Y + 1) % n; return (A[Y * n + X] * (1 - a) + A[Y * n + x1] * a) * (1 - b) + (A[y1 * n + X] * (1 - a) + A[y1 * n + x1] * a) * b; };
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { if (x === 0) await may(); const u = x + look(W[0], x * q, y * q) + S, v = y + look(W[1], x * q, y * q) + S, X = u | 0, Y = v | 0, a = u - X, b = v - Y, x0 = X & M_, x1 = (X + 1) & M_, y0 = (Y & M_) * S, y1 = ((Y + 1) & M_) * S; H[y * S + x] = (O[y0 + x0] * (1 - a) + O[y0 + x1] * a) * (1 - b) + (O[y1 + x0] * (1 - a) + O[y1 + x1] * a) * b; } }
    await rest();
    /* a blur of any width at the same price */
    const blur = (A, q) => { const B = new Float32Array(S * S), O = new Float32Array(S * S), w = 1 / (2 * q + 1), c = new Float32Array(S); for (let y = 0; y < S; y++) { const Y = y * S; let s = 0; for (let x = -q; x <= q; x++) s += A[Y + (x & M_)]; for (let x = 0; x < S; x++) { B[Y + x] = s * w; s += A[Y + ((x + q + 1) & M_)] - A[Y + ((x - q) & M_)]; } } for (let y = -q; y <= q; y++) { const Y = (y & M_) * S; for (let x = 0; x < S; x++) c[x] += B[Y + x]; } for (let y = 0; y < S; y++) { const Y = y * S, a = ((y + q + 1) & M_) * S, b = ((y - q) & M_) * S; for (let x = 0; x < S; x++) { O[Y + x] = c[x] * w; c[x] += B[a + x] - B[b + x]; } } return O; };
    /* moonlight, from four heights of the great disc. s: the highest line of shade that falls here from the crests before it. The deeper below it, the darker, and shade spreads sideways as it goes */
    const L0 = new Float32Array(S * S); let s = new Float32Array(S), z = new Float32Array(S); for (const [m, w] of [[.09, .30], [.20, .32], [.38, .24], [.66, .14]]) { const q = m / S, len = .0052 * (1 + 1.5 * m); s.fill(-9); for (let k = 0; k < S * 1.6; k++) { const Y = (k & M_) * S, on = k >= S * .6; for (let x = 0; x < S; x++) { const v = (s[(x - 1) & M_] + s[(x + 1) & M_]) * .22 + s[x] * .56 - q, h = H[Y + x]; z[x] = v > h ? v : h; if (on && k < S * 1.6) L0[Y + x] += w * Math.exp((h - z[x]) / len); } const t = s; s = z; z = t; if (k % 16 === 0) await may(); } await rest(); }
    const soft = async (A, q) => { await may(); return blur(A, q); }, L1 = await soft(L0, Math.round(S * .004)), L2 = await soft(L0, Math.round(S * .024)), ra = Math.round(S * .005), rb = Math.round(S * .016), rc = Math.round(S * .045), b1 = await soft(H, ra), b2 = await soft(H, rb), b3 = await soft(H, rc), hs = await soft(await soft(H, Math.round(S * .005)), Math.round(S * .004)), px = new Uint8Array(S * S * 4); await rest();
    const c8 = v => v < 0 ? 0 : v > 1 ? 255 : v * 255 + .5 | 0; for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { if (x === 0) await may(); const h = H[i], o = i * 4; px[o] = c8(.50 * L0[i] + .26 * L1[i] + .30 * L2[i]); px[o + 1] = c8(.55 + .26 * (h - b1[i]) / .005 + .30 * (h - b2[i]) / .016 + .34 * (h - b3[i]) / .045); px[o + 2] = c8(hs[i] / HI); px[o + 3] = c8(fb(x / S, y / S, 32, 21) * 1.5 - .25); }
    const t = new T.DataTexture(px, S, S, T.RGBAFormat, T.UnsignedByteType); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = T.NoColorSpace; t.anisotropy = VR.tier.id === 'high' ? 8 : 2; t.needsUpdate = true; U_.uTile.value = t; return t;
  }

  const SPIRE = [38.5, 86, 79, .507];   /* the church: x and y on the sea, how far from him, and at what angle beside the moon */
  /* --- what every shader of the sea shares --- */
  const N1 = 330, N2 = 61;   /* how wide the tile lies, in metres: once for the great heaps, once for the small ones on them */
  const KIT = SMALL_GLSL + `uniform sampler2D uTile, uNoise; uniform vec3 uC, uMoon, uHz, uSp; uniform vec2 uR, uF, uE; uniform vec4 uDr, uSl, uWk, uAp; uniform float uMoonS, uLv, uK, uFd, uNr;
    vec2 toQ(vec2 w){ w -= uC.xz; return vec2(dot(w, uR), dot(w, uF)); }
    vec2 uv1(vec2 q){ return mat2(.956, .292, -.292, .956) * vec2(q.x, -q.y) * ${(1 / N1).toFixed(6)} + uDr.xy; }
    vec2 uv2(vec2 q){ return mat2(.970, -.242, .242, .970) * vec2(q.x, -q.y) * ${(1 / N2).toFixed(6)} + uDr.zw; }
    /* how much of the great heaps stands here: low and thin where the sleigh flies, all of it far off */
    float far1(vec2 q){ return smoothstep(uAp.z, uAp.w, length(q - uAp.xy)); }
    /* his way round before the moon. x: metres beside it, y: how much of a round ago he came by, z: how deep the runners went, w: how near the way comes to the cloud here */
    vec4 wake(vec2 q){ vec2 ab = vec2(${vkOval.a.toFixed(2)}, ${vkOval.b.toFixed(2)}), w = (q - vec2(0., 31.)) / ab; float p = max(length(w), .05), s = (p - 1.) * p / length(w / ab), th = atan(w.x, -w.y), ag = fract((uWk.x - th) / 6.28319), near = mix(.45, 1., smoothstep(.75, -.85, sin(th * 2. + .4))) * uWk.z; return vec4(s, ag, near * step(ag * 62., uWk.y) * smoothstep(0., .012, ag) * exp(-ag * 2.3), near); }
    /* the cloud is drawn up a little toward the sleigh, and the runners leave two soft lines in it that close again */
    float rut(vec4 k){ if (abs(k.x) > 7.) return 0.; float w = .24 + k.y * 1.2, a = abs(k.x), x = (a - .60) / w, y = (a - 1.35 - k.y) / (.45 + k.y); return k.w * .62 * exp(-k.x * k.x / 6.) + k.z * (exp(-y * y) * .34 - exp(-x * x) * .85 * (.2 / w + .25)); }
    /* blue night, and moonlight that comes through. l: how much of it, o: how open to the sky, m: how much of it is thrown his way */
    vec3 vapour(float l, float o, vec2 m){ return mix(vec3(.007, .016, .046), vec3(.032, .066, .165), o) + vec3(.002, .022, .020) * uK * o + mix(vec3(.40, .55, .95), vec3(1.02, .94, .76), m.y) * l * l * l * m.x; }
    /* the lamps of the village shine up through the cloud round the spire, and the sleigh's own lanterns down on it */
    vec3 glow(vec2 q){ vec2 p = q - uSp.xy; float r = dot(p, p) / (uSp.z * uSp.z); vec2 l = q - uSl.xy; vec3 la = vec3(1., .48, .15) * .30 * exp(-dot(l, l) / 7.) * exp(-max(uSl.z, 0.) * .30) * uWk.z; if (r > 3600.) return la; float n = texture2D(uNoise, q * .021 / uSp.z + .3).g; return la + vec3(1., .43, .115) * (exp(-r / 60.) * .28 + exp(-r / 520.) * .30 * smoothstep(.42, .68, n)) * mix(.40, 1., uSp.z); }
    /* most of it goes on the way it came, so it is brightest toward the moon, and a path of it lies on the sea */
    vec2 thrown(vec3 e){ float a = max(dot(e, normalize(vec3(uF.x, .16, uF.y))), 0.), p = dot(normalize(e.xz + 1e-5), uF), w = exp((p - 1.) * 34.) * smoothstep(-1., -.10, e.y); return vec2(.14 + .30 * a * a * a + .95 * pow(a, 16.) + .34 * w, min(a * a * .8 + w * .5, 1.)); }
    vec3 veil(vec3 c, float d, vec3 e){ vec3 hz = uHz * .95 + vec3(.40, .38, .34) * pow(max(dot(e, normalize(vec3(uF.x, .16, uF.y))), 0.), 12.) * .7; return mix(c, hz, (1. - exp(-pow(d / 640., 1.35))) * .95); }
  `;
  const kitU = o => smallU({ ...U_, uMoon: Sky.u.uMoon, uMoonS: Sky.u.uMoonS, uHz: vkHaze, uK: vkAK, uFd: vkAFd, ...o });

  /* --- the open sea: a wheel of rings round him, fine near his feet and coarse far away. The farthest ring is painted first, so that every
         crest may be thin at its edge and what lies behind it is already there --- */
  function wheel(nr, na, r0, end) { const top = ring(nr, na, r0, end, 0), low = ring(60, 72, 6, end, top.n), P = new Float32Array(top.P.length + low.P.length), ix = new Uint32Array(low.ix.length + top.ix.length); P.set(top.P); for (let k = 1; k < low.P.length; k += 3) low.P[k] *= -1; P.set(low.P, top.P.length); ix.set(low.ix); ix.set(top.ix, low.ix.length); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(new T.BufferAttribute(ix, 1)); return g; }
  function ring(nr, na, r0, end, from) {
    const g_ = (() => { let a = 1.0001, b = 1.6; for (let i = 0; i < 44; i++) { const g = (a + b) / 2; r0 * (Math.pow(g, nr) - 1) / (g - 1) > end ? b = g : a = g; } return a; })(), P = new Float32Array((nr + 1) * (na + 1) * 3), ix = new Uint32Array(nr * na * 6); let n = 0;
    for (let i = 0, k = 0; i <= nr; i++) { const r = r0 * (Math.pow(g_, i) - 1) / (g_ - 1), s = Math.max(r0 * Math.pow(g_, i), r * TAU / na); for (let j = 0; j <= na; j++, k += 3) { const a = (j + (i & 1) * .5) / na * TAU; P[k] = Math.sin(a) * r; P[k + 1] = s; P[k + 2] = Math.cos(a) * r; } }
    for (let i = nr - 1; i >= 0; i--) for (let j = 0; j < na; j++) { const b = from + i * (na + 1) + j, c = b + na + 1; ix[n++] = b; ix[n++] = b + 1; ix[n++] = c; ix[n++] = b + 1; ix[n++] = c + 1; ix[n++] = c; }
    return { P, ix, n: (nr + 1) * (na + 1) };
  }
  const H1 = (N1 * HI).toFixed(2), H2 = (N2 * HI).toFixed(2);
  const HG = `
    float hT(vec2 uv, float f, float sp){ return textureLod(uTile, uv, log2(max(sp * f, 1.))).b; }
    float am(float e1){ return mix(.46, .80, e1); }
    /* the height of the cloud over its own level. x: the great shapes, y: the small ones on them. sp: how far apart the corners stand here */
    vec2 hg(vec2 q, float sp){ float e1 = far1(q), a = hT(uv1(q), ${(1024 / N1).toFixed(3)}, sp), b = hT(uv2(q), ${(1024 / N2).toFixed(3)}, sp), n = textureLod(uNoise, q * .0016 + .21, 0.).g; vec4 k_ = wake(q); return vec2(k_.w * .62 * exp(-k_.x * k_.x / 6.) + (n - .5) * mix(2., 14., e1) + (a - .34) * ${H1} * mix(.05, .62, e1), (b - .30) * ${H2} * am(e1)); }`;
  /* in the chest the same cloud fills the box: a sheet that leans on the walls, slopes to the front, creeps over the rim and thins out on the
     sloping board before it. uFi: x how far it has come up, y the hill it makes to hide the change of the scene */
  const BOX = `uniform mat4 vrRoom; uniform vec4 uFi; const float U1 = 28.;
    vec2 uvb(vec2 q){ return uv1(q * 2.6 + 40.); }
    float rim(float x){ float n = textureLod(uNoise, vec2(x * .33 + .17, uTime * .0021), 0.).g, k = textureLod(uNoise, vec2(x * .9 + .6, uTime * .0017), 0.).b; return .06 + smoothstep(.36, .64, n) * .40 + (k - .5) * .22; }
    /* metres over the chest's floor line, at x and z of the box */
    float lay(vec3 p, vec2 q){ float b = p.z, w = .655 - abs(p.x), y = mix(.205, .052, smoothstep(-.20, .47, b)) + (textureLod(uTile, uvb(q), 1.5).b - .36) * mix(.30, .08, smoothstep(-.1, .46, b)) + .020 * smoothstep(.10, 0., w);
      y = mix(-.12, y, uFi.x) + uFi.y * (.36 * (1. - smoothstep(.34, .655, abs(p.x))) * smoothstep(.47, .14, b) + .06 * smoothstep(.47, .2, b));
      if (b > .47) { float u = (b - .47) / .13, desk = min(.036, .035 - (b - .515) * .94); y = mix(y, desk + .020 * (1. - u) + .012, smoothstep(0., .42, u)); } return y; }
  `;
  function seaMat(box) {
    const hi = VR.tier.id === 'high'; return new T.ShaderMaterial({ transparent: true, side: box ? T.DoubleSide : T.FrontSide, defines: box ? { STEPS: hi ? 7 : 2, FINE: '.10', BOXED: 1 } : { STEPS: hi ? 8 : 1, FINE: '.42', ...(hi ? {} : { LITE: 1 }) }, uniforms: kitU(box ? { uFi: U_.uFi, vrRoom: VR.u.vrRoom, vrDim: VR.u.vrDim } : {}),
      /* the wheel is a loose cover a hand's breadth over the cloud. What he sees begins under it */
      vertexShader: KIT + HG + (box ? BOX : '') + `varying vec3 vP; varying vec4 vQ; varying vec4 vM; varying vec3 vB;
        ` + (box ? `void main(){ vec3 b = position; vec2 q = toQ((vrRoom * vec4(b, 1.)).xz); float S = length(vrRoom[0].xyz), e = .012, h = lay(b, q), hx = lay(b + vec3(e, 0., 0.), toQ((vrRoom * vec4(b + vec3(e, 0., 0.), 1.)).xz)), hz = lay(b + vec3(0., 0., e), toQ((vrRoom * vec4(b + vec3(0., 0., e), 1.)).xz)); vec3 X = vrRoom[0].xyz, Z = vrRoom[2].xyz; vec2 q0 = q; q.y += h * S * .7;   /* on a steep front the picture is drawn along the slope, not down it */
          float a2 = ${H2} * .55 * smoothstep(.56, .30, b.z) * (1. - .6 * uFi.y), sm = max(hT(uv2(q), 17., .18), max(max(hT(uv2(q + .35), 17., .18), hT(uv2(q - .35), 17., .18)), max(hT(uv2(q + vec2(.35, -.35)), 17., .18), hT(uv2(q + vec2(-.35, .35)), 17., .18)))) - .30;
          vec2 gr = (hx - h) / e * vec2(dot(X.xz, uR), dot(X.xz, uF)) / S + (hz - h) / e * vec2(dot(Z.xz, uR), dot(Z.xz, uF)) / S; vM = vec4(h * S, gr, a2); vB = b; q = q0; vQ = vec4(q, h * S + sm * a2 + .34 * smoothstep(.60, .50, b.z), .3); vP = (vrRoom * vec4(b.x, vQ.z / S, b.z, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }` : `void main(){ vB = vec3(0.); vec2 q = position.xz + uE; float lo = step(position.y, 0.), sp = abs(position.y), e = max(sp, .8), r = length(position.xz), lift = lo > .5 ? -4. - .02 * r : .28 + .30 * sp, w1 = max(sp, .25); vec2 h = hg(q, sp), hx = hg(q + vec2(e, 0.), sp), hy = hg(q + vec2(0., e), sp);
          /* over a steep flank the cover follows the highest point near by, so that it never cuts into the cloud */
          h.y = max(max(h.y, max(hg(q + vec2(w1, 0.), sp).y, hg(q - vec2(w1, 0.), sp).y)), max(hg(q + vec2(0., w1), sp).y, hg(q - vec2(0., w1), sp).y));
          vM = vec4(h.x, (hx.x - h.x) / e, (hy.x - h.x) / e, 0.); vQ = vec4(q, h.x + h.y * (1. - lo) + lift, position.y); vec2 w = uC.xz + uR * q.x + uF * q.y; vP = vec3(w.x, uLv + vQ.z - r * r * .0000060, w.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`),
      fragmentShader: KIT + (box ? BOX + 'uniform float vrDim;' : '') + `varying vec3 vP; varying vec4 vQ; varying vec4 vM; varying vec3 vB; float am(float e1){ return mix(.46, .80, e1); }
        float G3(float s){ return s < 0. ? 0. : s < 1. ? s * s * s * .33333 : s - .66667; }
        void main(){ vec3 e = vP - cameraPosition; float d = length(e); e /= d; vec2 q = vQ.xy, eq = vec2(dot(e.xz, uR), dot(e.xz, uF)), m = thrown(e), u0 = uv2(q), du = uv2(q + eq) - u0;
          #ifdef BOXED
          u0 = uv2(q + vec2(0., vM.x * .7)); du = uv2(q + eq + vec2(0., dot(vM.yz, eq) * .7)) - uv2(q); float e1 = .55, A2 = vM.w; vec4 a = texture2D(uTile, uvb(q));
          #else
          float e1 = far1(q), A2 = am(e1) * ${H2}; if (vQ.w < 0.) { gl_FragColor = vec4(veil(vapour(.58, .45, m), d, e), 1.); return; } vec4 a = texture2D(uTile, uv1(q));
          #ifdef LITE
          { vec4 b = texture2D(uTile, u0); gl_FragColor = vec4(veil(vapour(mix(.86, a.r, .12 + .88 * e1) * b.r, mix(.60, a.g, .15 + .85 * e1) * .5 + b.g * .5, m), d, e), smoothstep(1500., 1050., d) * smoothstep(.14, .42, d / uNr)); return; }
          #endif
          #endif
           vec4 g4 = texture2D(uTile, u0 * 3.7 + uDr.yx * 2.); float g = g4.a - .5, nr = smoothstep(60., 14., d), lift = .28 + .30 * vQ.w; vec2 v = texture2D(uNoise, vec2(q.x * .016 + q.y * .006, q.y * .058) + uDr.zw * 3.).gb;
          vec4 wk = wake(q); float rk = rut(wk) - wk.w * .62 * exp(-wk.x * wk.x / 6.), fi = texture2D(uNoise, vec2(q.x * .058 + q.y * .022 + v.x * .12, q.y * .17) + uDr.wz * 4.).b, th = (1. - e1) * (v.x * .7 + v.y * .5 - .60 + (fi - .5) * FINE * nr + clamp(rk, -.7, .4) * 1.6), la = (mix(.86, a.r, .12 + .88 * e1) + th * .75) * mix(1., .84 + .22 * g4.r, nr), oa = mix(.60, a.g, .15 + .85 * e1) + th * .8 + (g4.g - .55) * .26 * nr, soft = 1.05 + .012 * d, H0 = vM.x + rk + g * .55 * smoothstep(190., 90., d) - .30 * A2, sl = dot(vM.yz, eq);
          /* a short way into it, along his look: the vapour thickens softly under its surface, and a thin crest is left again on its far side.
             Between two looks into the picture the cloud is taken as a straight slope and summed up exactly, so that no steps show */
          float way = min((lift * 1.6 + soft * 1.05) / max(-e.y, .11), 6.5 + .045 * d);
          #ifdef BOXED
          /* the walls end it: near them there is less of it before the wood */
          vec3 r3 = vec3(dot(e, vrRoom[0].xyz), 0., dot(e, vrRoom[2].xyz)) / dot(vrRoom[0].xyz, vrRoom[0].xyz); float wall = min((.655 - vB.x * sign(r3.x)) / max(abs(r3.x), 1e-5), (.505 + vB.z) / max(-r3.z, 1e-5)); way = min(way, max(wall, .02));
          #endif
          int n = d > 240. ? (STEPS + 1) / 2 : STEPS; float dt = way / float(n), al = 0., lod = max(1.35 * smoothstep(46., 12., d), log2(d * ${(1024 / N2 * .0011).toFixed(5)}) + .4), t = -dt * texture2D(uTile, q * exp2(floor(log2(1.6 / d)))).a, s0, s1; vec3 c = vec3(0.); vec4 b0 = textureLod(uTile, u0 + du * t, lod), b1; s0 = (H0 + sl * t + b0.b * A2 - vQ.z - e.y * t) / soft;
          for (int i = 0; i < n; i++) { t += dt; b1 = textureLod(uTile, u0 + du * t, lod); s1 = (H0 + sl * t + b1.b * A2 - vQ.z - e.y * t) / soft; float ds = s1 - s0, x1 = clamp(s1, 0., 1.), in_ = abs(ds) > .01 ? (G3(s1) - G3(s0)) / ds : x1 * x1, k = 1. - exp(-in_ * 2.6 * dt), w = mix(s0 < 0. && ds > 0. ? min(-s0 / ds, 1.) : 0., 1., .30); vec4 b = mix(b0, b1, w);
            c += (1. - al) * k * vapour(la * b.r * (.60 + .40 * exp(-max(mix(s0, s1, w), 0.))), oa * .5 + b.g * .5, m); al += (1. - al) * k; s0 = s1; b0 = b1; if (al > .985) break; }
          /* and where it goes on down inside the loose cover it will meet the cloud a little farther on: nothing is left open there */
          c = mix(vapour(la * (.35 + .5 * b1.r), .5 * oa + .5 * b1.g, m), c / max(al, .001), smoothstep(.0, .5, al)); al = mix(al, 1., smoothstep(-1., -.45, s1 * soft / lift)); { vec3 lamp = glow(q) * (.45 + .8 * (1. - b0.g)); c = c * (1. - min(lamp.r * 2.2, .6) * vec3(0., .30, 1.)) + lamp; }
          
          #ifdef BOXED
          float edge = .655 - abs(vB.x), sp_ = max(vB.z - .515, 0.) / .085; al *= smoothstep(0., .010, edge + (g + .1) * .010) * smoothstep(0., .30, rim(vB.x) - sp_ + g * .13 + 2. * smoothstep(.514, .484, vB.z + g * .012)) * smoothstep(.0, .12, uFi.x); c *= vrDim * (.62 + .38 * smoothstep(0., .10, edge)) * (1. - .30 * smoothstep(.40, .56, vB.z));
          #else
          c = veil(c, d, e); al *= smoothstep(1500., 1050., d) * smoothstep(.14, .42, d / uNr);
          #endif
          if (al < .015) discard; gl_FragColor = vec4(c, al); }` });
  }
  function seaMake() {
    const hi = VR.tier.id === 'high', m = seaMat(false); m.userData.vr = { cut: false }; m.name = 'cloud sea'; const o = NB.sea = vkFree(hi ? wheel(290, 410, .32, 1480) : wheel(vkAN(1, 74, 50), vkAN(1, 120, 84), 1.2, 1480), m, -5); o.visible = false; village.scene.add(o);
    /* the sheet in the box, its back row first */
    const nx = vkAN(230, 90, 60), nz = vkAN(190, 76, 52), P = new Float32Array((nx + 1) * (nz + 1) * 3), ix = new Uint32Array(nx * nz * 6); let k = 0, n = 0; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { P[k++] = (i / nx - .5) * 1.310; P[k++] = 0; P[k++] = -.505 + j / nz * 1.105; } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix[n++] = a; ix[n++] = b; ix[n++] = a + 1; ix[n++] = a + 1; ix[n++] = b; ix[n++] = b + 1; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(new T.BufferAttribute(ix, 1)); const b = seaMat(true); b.userData.vr = { cut: false }; b.name = 'cloud in the chest'; const q = NB.box = vkFree(g, b, -5); q.visible = false; village.scene.add(q);
  }
  /* --- heaps: real shapes that stand out of the sea, the near ones low, the far ones like towers. Each is a clump of balls with balls
         on them, seen from its middle, so that it needs only the half that he sees. How much moonlight comes through is worked out for
         three places of the moon: behind it, to its left and to its right --- */
  const A0 = -1.95, A1 = 1.95, E0 = -.30, E1 = Math.PI / 2;
  function heap(no, nA, nE, tall) {
    const r = own(no * 977 + 5), rr = (a, b) => a + (b - a) * r(), B = new Float32Array(nA * nE).fill(.05), dA = (A1 - A0) / (nA - 1), dE = (E1 - E0) / (nE - 1);
    /* a ball at x y z (z: toward him), seen from the middle: the farthest point of it on every line */
    const ball_ = (x, y, z, q, k) => { const l2 = x * x + y * y + z * z, l = Math.sqrt(l2), ar = l > q ? Math.asin(q / l) : 4, ec = l > 1e-4 ? Math.asin(y / l) : 0, ac = Math.atan2(x, z), j0 = Math.max(0, Math.floor((ec - ar - E0) / dE)), j1 = Math.min(nE - 1, Math.ceil((ec + ar - E0) / dE)); for (let j = j0; j <= j1; j++) { const e = E0 + j * dE, ce = Math.cos(e), se = Math.sin(e), w = ar > 1.2 || ce < .25 ? 9 : ar / Math.max(ce, .05) * 1.3; const i0 = Math.max(0, Math.floor((ac - w - A0) / dA)), i1 = Math.min(nA - 1, Math.ceil((ac + w - A0) / dA)); for (let i = i0; i <= i1; i++) { const a = A0 + i * dA, b = x * Math.sin(a) * ce + y * se + z * Math.cos(a) * ce, d = b * b - l2 + q * q; if (d <= 0) continue; const v = b + Math.sqrt(d), o = j * nA + i, u = B[o]; if (v <= 0) continue; const f = k - Math.abs(u - v); B[o] = (u > v ? u : v) + (f > 0 ? f * f / (4 * k) : 0); } } };
    const n0 = 5 + (r() * 3 | 0); for (let i = 0; i < n0; i++) { const x = (i / (n0 - 1) * 2 - 1) * .72 + rr(-.1, .1); ball_(x, rr(.0, .14) + (1 - Math.abs(x)) * .16 * tall, rr(-.22, .22), rr(.27, .42) * (1.12 - .4 * Math.abs(x)), .09); } for (let i = 0; i < 2 + tall * 2; i++) { const u = r(); ball_(rr(-.42, .42) * (1 - u * .55), (.24 + .62 * u) * tall, rr(-.15, .12), rr(.21, .34) * (1.05 - .3 * u), .08); }
    /* no gaps between lobe and lobe: from every far point the shape falls off gently to its neighbours */
    for (let z = 0; z < 2; z++) { const cA = i => 1 - 1.15 * dA * Math.max(.3, Math.cos(E0 + i * dE)), cE = 1 - 1.15 * dE; for (let j = 0; j < nE; j++) { const f = cA(j), o = j * nA; for (let i = 1; i < nA; i++) B[o + i] = Math.max(B[o + i], B[o + i - 1] * f); for (let i = nA - 2; i >= 0; i--) B[o + i] = Math.max(B[o + i], B[o + i + 1] * f); } for (let i = 0; i < nA; i++) { for (let j = 1; j < nE; j++) B[j * nA + i] = Math.max(B[j * nA + i], B[(j - 1) * nA + i] * cE); for (let j = nE - 2; j >= 0; j--) B[j * nA + i] = Math.max(B[j * nA + i], B[(j + 1) * nA + i] * cE); } }
    const on = (q, sink, k) => { const j = Math.min(nE - 1, r() * nE * .93 | 0), i = r() * nA | 0, e = E0 + j * dE, a = A0 + i * dA, d = B[j * nA + i] - q * sink; ball_(Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d, q, k); };
    for (let i = 0; i < 46; i++) on(rr(.13, .25), .42, .04); for (let i = 0; i < 120; i++) on(rr(.06, .12), .38, .022); for (let i = 0; i < 300; i++) on(rr(.03, .062), .34, .012);
    const n = nA * nE, P = new Float32Array(n * 3), C = new Uint8Array(n * 4), ix = []; for (let j = 0, k = 0; j < nE; j++) for (let i = 0; i < nA; i++, k++) { const e = E0 + j * dE, a = A0 + i * dA, d = B[k]; P[k * 3] = Math.sin(a) * Math.cos(e) * d; P[k * 3 + 1] = Math.sin(e) * d; P[k * 3 + 2] = Math.cos(a) * Math.cos(e) * d; }
    for (let j = 0; j < nE - 1; j++) for (let i = 0; i < nA - 1; i++) { const a = j * nA + i, b = a + nA; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals();
    /* how open: against the mean of its neighbours. And the light: a walk toward the moon, counting how much cloud lies on the way */
    const mean = (w) => { const O = new Float32Array(n); for (let j = 0; j < nE; j++) for (let i = 0; i < nA; i++) { let s = 0, c = 0; for (let y = -w; y <= w; y++) for (let x = -w; x <= w; x++) { const J = j + y, I = i + x; if (J < 0 || I < 0 || J >= nE || I >= nA) continue; s += B[J * nA + I]; c++; } O[j * nA + i] = s / c; } return O; }, m1 = mean(2), m2 = mean(5);
    const rad = (x, y, z) => { const l = Math.hypot(x, y, z); if (y < -.12 * 1) return 0; let a = Math.abs(Math.atan2(x, z)); if (a > A1) a = Math.PI - a; a = x < 0 ? -a : a; const e = Math.asin(y / l), i = Math.min(nA - 1, Math.max(0, Math.round((a - A0) / dA))), j = Math.min(nE - 1, Math.max(0, Math.round((e - E0) / dE))); return B[j * nA + i] - l; }, Ls = [[0, .26, -.966], [-.93, .26, -.26], [.93, .26, -.26]], c8 = v => v < 0 ? 0 : v > 1 ? 255 : v * 255 + .5 | 0;
    for (let k = 0; k < n; k++) { const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2]; for (let q = 0; q < 3; q++) { const L = Ls[q]; let th = 0, st = .035, t = .02; for (let s = 0; s < 11; s++) { t += st; const v = rad(x + L[0] * t, y + L[1] * t, z + L[2] * t); if (v > 0) th += st * Math.min(1, v * 14); st *= 1.17; } C[k * 4 + q] = c8(Math.exp(-th / .15)); } C[k * 4 + 3] = c8(.60 + (B[k] - m1[k]) * 5 + (B[k] - m2[k]) * 2.6); }
    return { P, N: g.attributes.normal.array, C, ix, n };
  }
  /* where they stand: x and y on the sea, half their width, how tall, which shape. Before the moon they stay low */
  function field() {
    const r = own(88), rr = (a, b) => a + (b - a) * r(), L = [], ex = 0, ey = 17, put = (D0, D1, n, w0, w1, h) => { for (let i = 0, g = 0; i < n && g < 900; g++) { const a = (i + rr(-.45, .45)) / n * TAU, D = rr(D0, D1), x = ex + Math.sin(a) * D, y = ey + Math.cos(a) * D, w = rr(w0, w1) * (.7 + .6 * (D - D0) / (D1 - D0)), az = a > Math.PI ? a - TAU : a, front = Math.exp(-az * az / .24); if (D < 150 && Math.hypot(x - SPIRE[0], y - SPIRE[1]) < w + 9) { i++; continue; } if (Math.hypot(x / (vkOval.a + 5.5 + w), (y - 31) / (vkOval.b + 5.5 + w)) < 1) { i++; continue; } if (L.some(q => Math.hypot(q[0] - x, q[1] - y) < (q[2] + w) * .55)) continue; L.push([x, y, w, h * rr(.7, 1.25) * mix(1, .52, front) * (D < SPIRE[2] ? mix(1, .35, Math.exp(-Math.pow(az - SPIRE[3], 2) / .012)) : 1), L.length, D]); i++; } };
    put(17, 33, 13, 2.4, 4.6, .62); put(34, 78, 26, 4.5, 10, .74); put(84, 190, 21, 12, 25, .95); put(210, 420, 22, 30, 58, 1.15); put(460, 800, 17, 60, 105, 1.3); return L.sort((a, b) => b[5] - a[5]);
  }
  async function heapsMake() {
    const hi = VR.tier.id === 'high'; if (!hi) return; const F = field(), kinds = [], K_ = 7, rest = VR.breath; for (let k = 0; k < K_ * 2; k++) { kinds.push(heap(k % K_, k < K_ ? 74 : 48, k < K_ ? 45 : 31, k % 2 ? 1.15 : .75)); await rest(); }
    let nv = 0, ni = 0; const pickK = (f, i) => kinds[i % K_ + (f[5] > 200 ? K_ : 0)]; F.forEach((f, i) => { const h = pickK(f, i); nv += h.n; ni += h.ix.length; });
    const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), C = new Uint8Array(nv * 4), W = new Float32Array(nv * 3), ix = new Uint32Array(ni); let v = 0, q = 0; const orders = new Map();
    F.forEach((f, i) => { const h = pickK(f, i), [x, y, w, tall] = f, ex = 0, ey = 17, a = Math.atan2(x - ex, y - ey), s = Math.sin(a), c = Math.cos(a), fl = i % 3 === 1 ? -1 : 1, wb = Math.max(c, 0), wl = Math.max(s, 0), wr = Math.max(-s, 0), wf = Math.max(-c, 0), sum = wb + wl + wr + wf, Lx = -s * .966, Lz = -c * .966, H_ = w * tall / (h.tall || (h.tall = h.P.reduce((m, p, k) => k % 3 === 1 && p > m ? p : m, 0)));
      for (let k = 0; k < h.n; k++) { const X = h.P[k * 3] * fl, Y = h.P[k * 3 + 1], Z = h.P[k * 3 + 2], nx = h.N[k * 3] * fl, ny = h.N[k * 3 + 1], nz = h.N[k * 3 + 2], o = (v + k) * 3, o4 = (v + k) * 4; P[o] = x + (X * c - Z * s) * w; P[o + 1] = Y * H_; P[o + 2] = y + (-X * s - Z * c) * w;
        const n0 = nx * c - nz * s, n2 = -nx * s - nz * c; N[o4] = n0 * 127; N[o4 + 1] = ny * 127; N[o4 + 2] = n2 * 127; const T_ = (wb * h.C[k * 4] + wl * h.C[k * 4 + (fl > 0 ? 1 : 2)] + wr * h.C[k * 4 + (fl > 0 ? 2 : 1)] + wf * 255) / sum / 255, lam = Math.min(1, Math.max(0, .55 + .55 * (nx * Lx + ny * .26 + nz * Lz))); C[o4] = 255 * T_ * lam; C[o4 + 1] = h.C[k * 4 + 3]; W[o] = X * w; W[o + 1] = Y * H_; W[o + 2] = w; }
      /* within a heap, too, the farthest corner is painted first */
      const key = h; let od = orders.get(key); if (!od) { const m = h.ix.length / 3, z = new Float32Array(m), id = new Uint32Array(m); for (let k = 0; k < m; k++) { id[k] = k; z[k] = h.P[h.ix[k * 3] * 3 + 2] + h.P[h.ix[k * 3 + 1] * 3 + 2] + h.P[h.ix[k * 3 + 2] * 3 + 2]; } id.sort((a, b) => z[a] - z[b]); orders.set(key, od = id); }
      for (const k of od) { const A = v + h.ix[k * 3], B = v + h.ix[k * 3 + 1], D = v + h.ix[k * 3 + 2]; ix[q++] = A; ix[q++] = fl > 0 ? D : B; ix[q++] = fl > 0 ? B : D; } v += h.n; });
    await rest(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aN', new T.BufferAttribute(N, 4, true)); g.setAttribute('aC', new T.BufferAttribute(C, 4, true)); g.setAttribute('aW', new T.BufferAttribute(W, 3)); g.setIndex(new T.BufferAttribute(ix, 1));
    const m = new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: kitU({}), vertexShader: KIT + HG + `attribute vec4 aN, aC; attribute vec3 aW; varying vec3 vP, vN, vW; varying vec4 vC;
        void main(){ vec2 q = position.xz, h = hg(q, 2. + aW.z * .1); vec2 w = uC.xz + uR * q.x + uF * q.y; float r = length(q); vP = vec3(w.x, uLv + position.y - aW.z * .10 - r * r * .0000060, w.y); vN = vec3(uR.x * aN.x + uF.x * aN.z, aN.y, uR.y * aN.x + uF.y * aN.z); vW = aW; vC = vec4(aC.rg, position.y - aW.z * .10 - h.x - h.y, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragmentShader: KIT + `varying vec3 vP, vN, vW; varying vec4 vC;
        void main(){ vec3 e = vP - cameraPosition; float d = length(e); e /= d; vec4 t = texture2D(uTile, vec2(vW.x, -vW.y * 1.2) / (vW.z * 3.4) + fract(vW.z * vec2(.37, .73)) + vec2(uTime * .0006, uTime * .0011)); float nv = dot(normalize(vN), -e), al = smoothstep(.0, .55, nv + (t.a - .5) * .62);
          al *= smoothstep(0., 1. + vW.z * .16, vC.z + (t.a - .5) * vW.z * .10); if (al < .015) discard; float l = vC.x * mix(.66, 1.12, t.r), o = clamp(vC.y * .75 + t.g * .35, 0., 1.) * (.45 + .55 * smoothstep(-.1, .6, vC.z / vW.z + .2)); vec2 m = thrown(e); m.x += .16; vec3 c = vapour(clamp(.28 + .80 * l, 0., 1.), o, m) + mix(vec3(.10, .15, .30), vec3(.95, .88, .70), m.y) * smoothstep(.75, .1, nv) * l * m.x * .55; gl_FragColor = vec4(veil(c, d, e), al); }` });
    m.userData.vr = { cut: false }; m.name = 'cloud heaps'; const o = NB.heaps = vkFree(g, m, -4); o.visible = false; village.scene.add(o); NB.count = [F.length, nv, ni / 3];
  }
  /* --- what stands out of the sea: the summits he flew between, and the spire of the village church with its lit clock and its star --- */
  function islesMake(church) {
    if (VR.tier.id !== 'high') return; const P = [], C = [], K_ = [], ix = [];
    for (const [az, D, H_, R_, sd, n] of [[-.66, 600, 118, 230, 3, 84], [-1.02, 830, 150, 260, 11, 60], [.86, 700, 112, 240, 23, 74], [1.45, 640, 84, 200, 31, 48], [2.65, 560, 92, 210, 41, 54], [-2.2, 620, 104, 220, 57, 54]]) {
      const cx = Math.sin(az) * D, cy = 17 + Math.cos(az) * D, b = P.length / 3, top = [[0, 0, 1, sd], [.34, .10, .72, sd + 2], [-.42, -.06, .62, sd + 5], [.62, -.1, .42, sd + 9]];
      const h = (x, y) => { let v = -9; for (const [px, py, k, q] of top) { const X = x - px, Y = y - py, r = Math.hypot(X, Y), a = Math.atan2(Y, X) + q, rib = Math.pow(Math.abs(Math.sin(a * 1.5 + .6 * Math.sin(a * 2 + q))), .7); v = Math.max(v, k - r * mix(1.15, 2.1, rib) * (1 + .25 * r)); } const f = 1 - Math.abs(fbm(x * 3.1 + sd, y * 3.1 + sd * 1.7, 5) * 2.1 - 1), g = 1 - Math.abs(fbm(x * 9 + sd * 3, y * 9 + sd, 3) * 2.2 - 1); return v + (f - .55) * .34 * (.25 + Math.min(1, Math.hypot(x, y) * 1.6)) + (g - .5) * .085; };
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = (i / n * 2 - 1), v = (j / n * 2 - 1), x = u * (.6 + .4 * Math.abs(u)), y = v * (.6 + .4 * Math.abs(v)); P.push(cx + x * R_, h(x, y) * H_, cy + y * R_); C.push(1, 1, 1); K_.push(0); if (i < n && j < n) { const a = b + j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } } }
    const g0 = new T.BufferGeometry(); g0.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g0.setIndex(ix.slice()); g0.computeVertexNormals(); const N = Array.from(g0.attributes.normal.array);
    /* only what is above the cloud is taken along */
    const turn = .62, c = Math.cos(turn), q = Math.sin(turn), low = 4.5, V0 = new Map(); for (const [g, kind] of church || []) { const A = g.attributes, I = g.index, m = I ? I.count : A.position.count; V0.clear(); const add = i => { let v = V0.get(i); if (v !== undefined) return v; v = P.length / 3; const x = A.position.getX(i), y = A.position.getY(i), z = A.position.getZ(i), nx = A.normal.getX(i), nz = A.normal.getZ(i); P.push(SPIRE[0] + x * c + z * q, y - 7.4, SPIRE[1] - x * q + z * c); N.push(nx * c + nz * q, A.normal.getY(i), -nx * q + nz * c); if (A.color) C.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)); else C.push(1, 1, 1); K_.push(kind); V0.set(i, v); return v; };
      for (let i = 0; i < m; i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2; if (Math.max(A.position.getY(a), A.position.getY(b), A.position.getY(d)) < low || Math.abs(A.position.getZ(a)) > 4) continue; ix.push(add(a), add(b), add(d)); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aN', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(K_, 1)); g.setIndex(ix);
    const m = new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: kitU({ vrDim: VR.u.vrDim }), vertexShader: KIT + HG + `attribute vec3 aN, aC; attribute float aK; varying vec3 vP, vN, vC; varying vec4 vK;
        void main(){ vec2 q = position.xz, h; float y = position.y; if (uSp.z < .9) { q = (q - vec2(${SPIRE[0].toFixed(1)}, ${SPIRE[1].toFixed(1)})) * uSp.z + uSp.xy; y *= uSp.z; h = vec2(0.); } else h = hg(q, aK > .5 ? 1.5 : 7.); vec2 w = uC.xz + uR * q.x + uF * q.y; vP = vec3(w.x, uLv + y - dot(q, q) * .0000060, w.y); vN = vec3(uR.x * aN.x + uF.x * aN.z, aN.y, uR.y * aN.x + uF.y * aN.z); vC = aC; vK = vec4(aK, y / uSp.z - h.x - h.y, q); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); if (uSp.z < .9 && aK < .5) gl_Position = vec4(2., 2., 2., 1.); }`,
      fragmentShader: KIT + `uniform float vrDim; varying vec3 vP, vN, vC; varying vec4 vK;
        void main(){ vec3 e = vP - cameraPosition, n = normalize(vN); float d = length(e), hi_ = vK.x; e /= d; vec2 m = thrown(e); vec3 L = normalize(vec3(uF.x, .42, uF.y)), c; float l = clamp(dot(n, L) * .62 + .38, 0., 1.), foot;
          if (hi_ < .5) { vec2 w = vec2(dot(vP.xz, uR), vP.y * 1.3); vec3 a = texture2D(uNoise, w * .011).rgb, b = texture2D(uNoise, vK.zw * .021).rgb; float st = n.y + (a.g - .5) * .55 + (b.b - .5) * .35, sn = smoothstep(.40, .56, st); vec3 ro = mix(vec3(.010, .015, .036), vec3(.090, .105, .165), l * (.5 + b.g)), sw = mix(vec3(.036, .058, .145), vec3(.42, .50, .72), l * l * (.75 + .5 * a.b)); c = mix(ro, sw, sn); c += mix(vec3(.16, .22, .40), vec3(.9, .82, .62), m.y) * pow(1. - abs(dot(n, e)), 3.) * m.x * l; foot = smoothstep(30., 0., vK.y + (a.g - .5) * 26.); }
          else { c = hi_ < 1.5 ? vC * mix(vec3(.05, .08, .19), vec3(.34, .40, .58), l * l) : hi_ < 2.5 ? mix(vec3(.05, .085, .20), vec3(.60, .70, .95), l * l) : vC; if (hi_ < 2.5) c += vec3(1., .46, .13) * exp(-max(vK.y + 1., 0.) * .42) * .13 + mix(vec3(.10, .15, .30), vec3(.95, .88, .70), m.y) * pow(1. - abs(dot(n, e)), 2.) * m.x * .5; foot = smoothstep(2.6, .3, vK.y + (texture2D(uNoise, vec2(dot(vP.xz, uR), vP.y) * .06 + uTime * .004).g - .5) * 4.); }
          if (foot > .97) discard; gl_FragColor = vec4((hi_ > .5 ? c : veil(c, d * .72, e)) * vrDim, 1. - foot); }` });
    m.userData.vr = { cut: false }; m.name = 'isles'; const o = NB.isles = vkFree(g, m, -4.5); o.visible = false; village.scene.add(o); NB.count.push(P.length / 3, ix.length / 3);
  }
  /* --- the way up: he climbs through a bank of it. Two shells of mist round his eyes: the far one swallows the valley first, the near one
         comes in through the reindeer and the sleigh until all is white and blue, and there the scene changes --- */
  function mistMake() {
    const A = new T.SphereGeometry(1, 40, 26), n = A.attributes.position.count, P = new Float32Array(n * 6), K_ = new Float32Array(n * 2), ix = []; P.set(A.attributes.position.array); P.set(A.attributes.position.array, n * 3); K_.fill(1, n); for (let k = 0; k < 2; k++) for (const i of A.index.array) ix.push(i + k * n);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aS', new T.BufferAttribute(K_, 1)); g.setIndex(ix); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.BackSide, uniforms: kitU({ uMi: U_.uMi, uGo: U_.uGo }),
      vertexShader: 'attribute float aS; uniform vec4 uMi; varying vec3 vD; varying float vA; void main(){ vD = position; vec2 k = aS < .5 ? uMi.xy : uMi.zw; vA = k.y; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * k.x, 1.); if (k.y < .004) gl_Position = vec4(2., 2., 2., 1.); }',
      fragmentShader: KIT + `varying vec3 vD; varying float vA; uniform float uGo;
        void main(){ vec3 e = normalize(vD), w = normalize(vec3(uF.x, .40, uF.y)), X = normalize(cross(w, vec3(0., 1., 0.))), Y = cross(X, w); float f = dot(e, w), a = atan(dot(e, Y), dot(e, X)) / 6.28318, v = log((1.03 - f) / (1.03 + f)) * .5;
          float n = textureLod(uNoise, vec2(a * 3., v * .42 - uGo), 0.).g * .62 + textureLod(uNoise, vec2(a * 6. + .3, v * .95 - uGo * 1.6), 0.).b * .38, k = mix(.62, smoothstep(.20, .80, n), smoothstep(.0, .55, 1. - f) * smoothstep(-1., -.6, f)), al = clamp(vA * 1.55 - (1. - k) * .55 * (1. - vA * vA), 0., 1.); if (al < .006) discard;
          gl_FragColor = vec4(vapour(.52 + .34 * k, .55 + .45 * k, thrown(e)) * 1.12, al); }` });
    m.userData.vr = { cut: false }; m.name = 'mist'; const o = NB.mist = vkFree(g, m, 25); o.visible = false; village.scene.add(o);
  }
  function mistStep(dt, open) {
    const M_ = U_.uMi.value, t = Mn.t, S = VR.S || 1; let r0 = 90, a0 = 0, r1 = 30, a1 = 0; if (open && !Mn.sh) { a0 = vkEase(1.4, 3.9, t); r0 = mix(120, 30, vkEase(1.4, 4.6, t)); a1 = vkEase(3.2, 4.75, t); r1 = mix(36, .34 * S, vkEase(3.2, 5, t)); } else if (open) { a1 = 1 - vkEase(.25, 1.7, t); r1 = mix(.34 * S, 34, vkEase(.1, 1.6, t)); a0 = 1 - vkEase(.7, 2.7, t); r0 = mix(38, 260, vkEase(.3, 2.7, t)); }
    M_.set(r0, a0, r1, a1); U_.uGo.value = (U_.uGo.value + dt * (Mn.sh ? .10 + .30 * a1 : .42)) % 1000; NB.mist.visible = a0 > .004 || a1 > .004;
  }

  /* --- the woods at the feet of the mountains. Seen small, a fir's picture loses its top and becomes a stub. There a drawn outline takes over:
         pointed, with a few boughs, each tree a little different, its foot in the mist of the valley --- */
  function farTrees() {
    const o = vkFirst.land.woods, m = o && o.material; if (!m) return; let f = m.fragmentShader, n = 0; const put = (a, b) => { const t = f.replace(a, b); if (t !== f) n++; f = t; };
    put('float a = (t.a - .30) / max(fwidth(t.a), .02) + .5;', 'float px_ = fwidth(vU.y), sm_ = smoothstep(.012, .040, px_), y_ = clamp(vU.y / mix(.80, 1., vU.z), 0., 1.), bo_ = abs(fract(y_ * mix(4., 6.5, vU.z) + vU.z * 7.) - .5) * 2., w_ = pow(1. - y_, mix(.80, 1.15, fract(vU.z * 5.3))) * (.62 + .20 * fract(vU.z * 13.7)) * mix(1., .72 + .28 * bo_, .8 - .5 * smoothstep(.03, .09, px_)); float a = mix((t.a - .30) / max(fwidth(t.a), .02) + .5, (w_ - abs(vU.x)) / max(fwidth(vU.x), .01) + .5, sm_);');
    put('gl_FragColor = vec4(mix(c, vkLhz(), k), clamp(a, 0., 1.));', 'float fa_ = smoothstep(110., 300., d); c *= mix(1., mix(.55, 1.35, fract(vU.z * 9.1)), fa_); k = 1. - (1. - k) * (1. - fa_ * (.10 + .72 * exp(-max(vU.y, 0.) * 2.6))); gl_FragColor = vec4(mix(c, vkLhz() * 1.06, k), clamp(a, 0., 1.));');
    if (n < 2) console.warn('VR: the far woods kept their stubs', n); m.fragmentShader = f; m.needsUpdate = true;
  }

  /* --- made with the rest of the valley, before the shaders are warmed up --- */
  { const l0 = vkFirst.land.load; vkFirst.land.load = async () => {
    await l0(); valley = village.scene.children.filter(o => !o.isLight && (o.isInstancedMesh || (o.isMesh && !o.material.isShaderMaterial) || (o.isGroup && o !== VR.rig))); farTrees(); const hi = VR.tier.id === 'high', A = vkFirst.land.mat, kind = A ? new Map([[A.wall, 1], [A.snow, 2], [A.glow, 3]]) : null; await tile(hi ? 1024 : 512); await VR.breath(); seaMake(); if (hi) mistMake(); await VR.breath(); await heapsMake(); await VR.breath(); islesMake(village.scene.children.filter(o => o.name === 'church' && kind.has(o.material)).map(o => [o.geometry, kind.get(o.material)])); for (const o of [NB.sea, NB.box, NB.heaps, NB.isles, NB.mist]) if (o) o.matrixAutoUpdate = false; NB.ready = 1;
  }; }

  /* --- the valley lies under the cloud now, and nobody sees it. So it is not drawn: its ground alone was a third of the picture --- */
  let valley = [], hid = null;
  function valleyOff(off) { if (off === !!hid) return; if (off) { hid = valley.filter(o => o.visible); for (const o of hid) o.visible = false; } else { for (const o of hid) o.visible = true; hid = null; } }
  { const c0 = vkCull; vkCull = (o, sc) => { c0(o, sc); if (sc === village.scene && hid) for (const t of vkTiles) if (t.scene === sc) t.m.visible = false; }; }   /* a list whose first copy is hidden is left out by vkCull itself */

  /* --- once a frame --- */
  const night = new T.Color(.031, .050, .112), D = [0, 0, 0, 0]; NB.level = () => VR.persp === 'first' ? 2.6 : 2; NB.where = (p, o) => { const x = p.x - Mn.c.x, z = p.z - Mn.c.z; return o.set(x * U_.uR.value.x + z * U_.uR.value.y, x * U_.uF.value.x + z * U_.uF.value.y); };
  let hold = null; function seaStep(dt) {
    const vil = scene === village.scene, on = vil && (G.mode === 'moon' || G.mode === 'end'), sh = on && !!Mn.sh, open = sh && !!VR.im, dive = vil && G.mode === 'fly' && !VR.im ? sstep(2.6, 6.5, F.alt) : 0; NB.sea.visible = open; if (NB.heaps) { NB.heaps.visible = open; NB.isles.visible = sh; } if (NB.mist) mistStep(dt, on && !!VR.im); { const lost = on && !!VR.im && !sh && U_.uMi.value.y > .999, LA = vkFirst.land; valleyOff(sh || lost); if (lost && LA.far) LA.far.visible = LA.woods.visible = false; } NB.box.visible = !VR.im && (on || dive > 0); if (!on && !dive) { hold = null; return; }
    if (on) U.uHaze.value.lerp(night, sh ? .92 : sstep(1.5, 5, Mn.t) * .92);
    /* which way the moon stands, and from where the sea is measured */
    let X, Z; if (on) { const f = Math.hypot(Mn.dir.x, Mn.dir.z) || 1; X = Mn.dir.x / f; Z = Mn.dir.z / f; hold = null; } else { hold = hold || [-Math.sin(vkYaw || 0), -Math.cos(vkYaw || 0)]; [X, Z] = hold; } const p = sleigh.root.position, w = U_.uWk.value; if (sh) U_.uC.value.copy(Mn.c); else U_.uC.value.set(0, 0, 0); U_.uF.value.set(X, Z); U_.uR.value.set(-Z, X); U_.uNr.value = VR.S || 1;
    D[0] += dt * .00042; D[1] += dt * (sh && !VR.im ? .0040 : .0011); D[2] += dt * .0034; D[3] += dt * .0078; U_.uDr.value.set(D[0] % 1, D[1] % 1, D[2] % 1, D[3] % 1);
    /* in the chest it flows in when the valley sinks away, rises over the sleigh for the change, and settles */
    { const t = Mn.t, v = U_.uFi.value; if (on) { v.x = sh ? 1 : sstep(.1, 2.4, t); v.y = sh ? 1 - sstep(.15, 2.1, t) : sstep(4.05, 5.0, t); } else { v.x = dive; v.y = 0; } }
    if (VR.im) U_.uSp.value.set(SPIRE[0], SPIRE[1], 1); else U_.uSp.value.set(12.4, sh ? 40.6 : 1e4, .43); if (!sh) { w.z = 0; return; } U_.uLv.value = Mn.c.y + (VR.im ? NB.level() : -3.3); NB.where(VR.me.eye, U_.uE.value); if (U_.uE.value.length() > 90) U_.uE.value.set(0, 19.6); NB.where(p, _nq); U_.uSl.value.set(_nq.x, _nq.y, p.y - U_.uLv.value, 0); w.set(Math.atan2(_nq.x / vkOval.a, -(_nq.y - 31) / vkOval.b), Mn.t * 6.6, VR.im ? 1 : 0, 0);
    if (VR.im) { vkGlit.material.uniforms.uK.value = Math.min(vkGlit.material.uniforms.uK.value, .10); vkAWk.m.material.uniforms.uK.value = .9; }   /* the lines in the cloud are seen, not a band of dashes over them */
  }
  const _nq = new T.Vector2(); { const d0 = draw; draw = dt => { d0(dt); if (NB.ready) seaStep(dt); }; }
  Object.assign(NB, { tile, seaMake, heapsMake, islesMake });   /* for the small test page */
}
