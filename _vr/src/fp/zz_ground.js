/* ---------- The face of the snow ----------
   Close to his boots the winter ground was the noise picture, drawn out three to one along the wind: seen from a standing man's eyes it was brushed
   felt, not snow. Now it has a surface of its own, made here once: soft lumps, grains, the dents of what fell from the boughs, a few needles,
   and crystals that flash one by one as he moves his head. Two looks at that picture (2.6 metres of snow, and the same turned and at 80
   centimetres) stand in for five at the noise. (It comes after zz_fast.js, whose words it replaces.) The drifts (woods3_snow.js) are painted with the ground's own shader, so they get it too. PC only. */
{
  let tile_ = null; const SM = 1.1; /* the steepest slope the picture can say */
  const tile = () => {
    if (tile_) return tile_; const S = 512, H = new Float32Array(S * S), A = new Uint8Array(S * S).fill(128); let s0 = 77123; const r = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647, m_ = 2.6 / S;
    /* lumps: five sizes from half a metre down to two centimetres, each one round and without a direction */
    for (const [n, a] of [[5, .052], [11, .021], [23, .0082], [53, .0030], [127, .0010]]) { const L = new Float32Array(n * n); for (let i = 0; i < L.length; i++) L[i] = r(); const X0 = new Int32Array(S), X1 = new Int32Array(S), F = new Float32Array(S); for (let i = 0; i < S; i++) { const u = i / S * n, k = Math.floor(u), f = u - k; X0[i] = k % n; X1[i] = (k + 1) % n; F[i] = f * f * f * (f * (f * 6 - 15) + 10); }
      for (let y = 0, i = 0; y < S; y++) { const y0 = X0[y] * n, y1 = X1[y] * n, g = F[y]; for (let x = 0; x < S; x++, i++) { const f = F[x], p = L[y0 + X0[x]], q = L[y0 + X1[x]], u = L[y1 + X0[x]], v = L[y1 + X1[x]]; H[i] += a * (p + (q - p) * f + (u - p) * g + (p - q - u + v) * f * g); } } }
    const near = (cx, cy, R, f) => { const k = Math.ceil(R / m_); for (let y = -k; y <= k; y++) for (let x = -k; x <= k; x++) { const d = Math.hypot(x, y) * m_; if (d < R) f(((cy + y + S) % S) * S + (cx + x + S) % S, d, x, y); } };
    /* dents: a hole with a low rim, some in a row */
    for (let i = 0; i < 17; i++) { const R = .012 + .034 * r() * r(), D = R * (.22 + .4 * r()), a = r() * TAU, w = .45 + .55 * r(), ca = Math.cos(a), sa = Math.sin(a), wob = r() * 9; near(r() * S | 0, r() * S | 0, R * 3.4, (j, d0, x, y) => { const u = (x * ca + y * sa) * m_, v = (y * ca - x * sa) * m_ / w, d = Math.hypot(u, v) * (1 + .16 * Math.sin(Math.atan2(v, u) * 3 + wob)); H[j] += -D * Math.exp(-d * d / R / R) + D * .20 * Math.exp(-((d - R * 1.6) ** 2) / (R * R * .34)); }); }
    /* grains */
    for (let i = 0; i < H.length; i++) H[i] += (r() - .5) * .0016;
    /* crystals: one point in seventy has a number of its own */
    for (let i = 0; i < A.length / 70; i++) A[r() * A.length | 0] = 170 + r() * 85;
    /* needles and crumbs of bark, a little sunk in */
    for (let i = 0; i < 46; i++) { let x = r() * S, y = r() * S; const a = r() * TAU, n = 3 + r() * 9, t = 20 + r() * 50; for (let k = 0; k < n; k++) { const j = ((y | 0) + S) % S * S + ((x | 0) + S) % S; A[j] = t; H[j] -= .001; x += Math.cos(a); y += Math.sin(a); } }
    const o = new Uint8Array(S * S * 4), c8 = v => v < 0 ? 0 : v > 255 ? 255 : v; let lo = 9, hi = -9; for (const v of H) { if (v < lo) lo = v; if (v > hi) hi = v; }
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const a = H[y * S + (x + 1) % S] - H[y * S + (x + S - 1) % S], b = H[(y + 1) % S * S + x] - H[(y + S - 1) % S * S + x]; o[i * 4] = c8(128 + a / m_ / 2 / SM * 127); o[i * 4 + 1] = c8(128 + b / m_ / 2 / SM * 127); o[i * 4 + 2] = (H[i] - lo) / (hi - lo) * 255; o[i * 4 + 3] = A[i]; }
    const t = tile_ = new T.DataTexture(o, S, S, T.RGBAFormat, T.UnsignedByteType); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = T.NoColorSpace; t.flipY = false; t.needsUpdate = true; return t;
  };
  const face = s => {
    let f = s.fragmentShader; const put = (a, b) => { if (!f.includes(a)) throw new Error('not found: ' + a.slice(0, 50)); f = f.replace(a, () => b); }, cut = (re, b) => { if (!re.test(f)) throw new Error('not found: ' + String(re).slice(0, 50)); f = f.replace(re, b); };
    /* the colour: white, bluer in the hollows */
    cut(/vec2 wd_ = vec2\([^;]*\); float ru_ = [^;]*?, r2_ = [^;]*;/, 'cr1_ = texture2D(uCru, vWP.xz * .385); cr2_ = texture2D(uCru, mat2(.8, .6, -.6, .8) * vWP.xz * 1.27 + .37); float ru_ = cr1_.b, r2_ = cr2_.b;');
    put('mix(vec3(.46, .60, .95), vec3(.90, .94, 1.), smoothstep(.22, .72, n_ * .42 + ru_ * .44 + r2_ * .2))', 'mix(vec3(.60, .72, .97), vec3(.93, .96, 1.), smoothstep(.20, .70, n_ * .34 + ru_ * .46 + r2_ * .20)); { float nd_ = min(cr1_.a, cr2_.a + .16); sn_ *= mix(vec3(.30, .25, .22), vec3(1.), smoothstep(.22, .46, nd_)); }');
    /* crystals instead of a shimmer that sticks to his head */
    cut(/\{ float dv_ = length\(vWP - cameraPosition\), g_ = [\s\S]*?smoothstep\(11\., 1\.5, dv_\); \}/, '{ vec3 ev_ = cameraPosition - vWP; float dv_ = length(ev_); ev_ /= dv_; float k1_ = max(cr2_.a - .60, 0.) * 2.5, k2_ = max(cr1_.a - .60, 0.) * 2.5, t1_ = abs(sin(k1_ * 91. + dot(ev_, vec3(31., 57., 43.)))), t2_ = abs(sin(k2_ * 77. + dot(ev_, vec3(43., 37., 59.)))); t1_ *= t1_; t1_ *= t1_; t1_ *= t1_; t2_ *= t2_; t2_ *= t2_; t2_ *= t2_; sn_ += vec3(.90, .95, 1.) * (smoothstep(.02, .30, k1_) * t1_ * smoothstep(5., 1., dv_) * 2.4 + smoothstep(.02, .30, k2_) * t2_ * smoothstep(12., 2., dv_) * 2.); }');
    /* the slopes: the long soft waves stay as they were */
    cut(/fz_ = -vec2\(r1_\.r \+ r1_\.g, r1_\.b \+ r1_\.a\) \* \.65; \{ vec2 w1_ = [\s\S]*?hz_ \+= [^;]*; \}/, `{ vec2 a_ = (cr1_.rg - .502) * ${(2 * SM).toFixed(2)}, b_ = (cr2_.rg - .502) * ${(2 * SM).toFixed(2)}; b_ = vec2(b_.x * .8 - b_.y * .6, b_.x * .6 + b_.y * .8); fz_ = -(a_ * 1.15 + b_ * .55); }`);
    f = f.replace(/, r1_ = SLOPE_\(vWP\.xz \* \.9 \+ \.0065\)/, ''); s.uniforms.uCru = { value: tile() }; s.fragmentShader = 'uniform sampler2D uCru; vec4 cr1_ = vec4(.5), cr2_ = vec4(.5);\n' + f;
  };
  const wear = m => { const f0 = m.onBeforeCompile, k0 = m.__key; m.onBeforeCompile = function (s, r) { f0.call(this, s, r); try { face(s); } catch (e) { console.warn('VR: the snow keeps its old face,', e.message); } }; if (k0) m.__key = () => 'vkface' + k0.call(m); };
  const mm = makeMaterials; makeMaterials = () => { mm(); if (VR.tier.id === 'high') wear(M.ground); };
}
