/* ---------- A piece of snow, seen from close by ----------
   2.6 metres square, made here once and used by both games (fp/zz_ground.js, kn/zz_land.js): soft lumps, grains, the dents of what fell from
   the boughs, a few needles. Red and green: how steep it is, .502 is level, times VR.SNOW_STEEP * 2. Blue: how high. Alpha: .50 plain, above
   .66 a crystal with a number of its own, below .3 a needle or a crumb of bark. */
VR.SNOW_STEEP = 1.1;
VR.snowFace = () => {
  if (VR.snowFace.tex) return VR.snowFace.tex; const T = THREE, TAU = Math.PI * 2, S = 512, SM = VR.SNOW_STEEP, H = new Float32Array(S * S), A = new Uint8Array(S * S).fill(128); let s0 = 77123; const r = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647, m_ = 2.6 / S;
  /* lumps: five sizes from half a metre down to two centimetres, each one round and without a direction */
  for (const [n, a] of [[5, .052], [11, .021], [23, .0082], [53, .0030], [127, .0010]]) { const L = new Float32Array(n * n); for (let i = 0; i < L.length; i++) L[i] = r(); const X0 = new Int32Array(S), X1 = new Int32Array(S), F = new Float32Array(S); for (let i = 0; i < S; i++) { const u = i / S * n, k = Math.floor(u), f = u - k; X0[i] = k % n; X1[i] = (k + 1) % n; F[i] = f * f * f * (f * (f * 6 - 15) + 10); }
    for (let y = 0, i = 0; y < S; y++) { const y0 = X0[y] * n, y1 = X1[y] * n, g = F[y]; for (let x = 0; x < S; x++, i++) { const f = F[x], p = L[y0 + X0[x]], q = L[y0 + X1[x]], u = L[y1 + X0[x]], v = L[y1 + X1[x]]; H[i] += a * (p + (q - p) * f + (u - p) * g + (p - q - u + v) * f * g); } } }
  /* dents: a hole with a low rim, none of them quite round */
  for (let i = 0; i < 17; i++) { const R = .012 + .034 * r() * r(), D = R * (.22 + .4 * r()), a = r() * TAU, w = .45 + .55 * r(), ca = Math.cos(a), sa = Math.sin(a), wob = r() * 9, cx = r() * S | 0, cy = r() * S | 0, k = Math.ceil(R * 3.4 / m_);
    for (let y = -k; y <= k; y++) for (let x = -k; x <= k; x++) { if (Math.hypot(x, y) * m_ >= R * 3.4) continue; const u = (x * ca + y * sa) * m_, v = (y * ca - x * sa) * m_ / w, d = Math.hypot(u, v) * (1 + .16 * Math.sin(Math.atan2(v, u) * 3 + wob)); H[((cy + y + S) % S) * S + (cx + x + S) % S] += -D * Math.exp(-d * d / R / R) + D * .20 * Math.exp(-((d - R * 1.6) ** 2) / (R * R * .34)); } }
  /* grains; crystals: one point in seventy has a number of its own */
  for (let i = 0; i < H.length; i++) H[i] += (r() - .5) * .0016; for (let i = 0; i < A.length / 70; i++) A[r() * A.length | 0] = 170 + r() * 85;
  /* needles and crumbs of bark, a little sunk in */
  for (let i = 0; i < 46; i++) { let x = r() * S, y = r() * S; const a = r() * TAU, n = 3 + r() * 9, t = 20 + r() * 50; for (let k = 0; k < n; k++) { const j = ((y | 0) + S) % S * S + ((x | 0) + S) % S; A[j] = t; H[j] -= .001; x += Math.cos(a); y += Math.sin(a); } }
  const o = new Uint8Array(S * S * 4), c8 = v => v < 0 ? 0 : v > 255 ? 255 : v; let lo = 9, hi = -9; for (const v of H) { if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const a = H[y * S + (x + 1) % S] - H[y * S + (x + S - 1) % S], b = H[(y + 1) % S * S + x] - H[(y + S - 1) % S * S + x]; o[i * 4] = c8(128 + a / m_ / 2 / SM * 127); o[i * 4 + 1] = c8(128 + b / m_ / 2 / SM * 127); o[i * 4 + 2] = (H[i] - lo) / (hi - lo) * 255; o[i * 4 + 3] = A[i]; }
  const t = VR.snowFace.tex = new T.DataTexture(o, S, S, T.RGBAFormat, T.UnsignedByteType); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = T.NoColorSpace; t.flipY = false; t.needsUpdate = true; return t;
};
/* the two looks, for a shader that has a point vPOS on the ground: k1_, k2_ (as above) and sl_, how the surface leans there */
VR.SNOW_LOOK = p => `vec4 k1_ = texture2D(uCru, ${p} * .385), k2_ = texture2D(uCru, mat2(.8, .6, -.6, .8) * ${p} * 1.27 + .37); vec2 sa_ = (k1_.rg - .502) * ${(2 * VR.SNOW_STEEP).toFixed(2)}, sb_ = (k2_.rg - .502) * ${(2 * VR.SNOW_STEEP).toFixed(2)}, sl_ = sa_ * 1.15 + vec2(sb_.x * .8 - sb_.y * .6, sb_.x * .6 + sb_.y * .8) * .55;`;
/* crystals that flash one by one as the head moves. ev: the way to the eyes, dv: how far they are. Gives how bright */
VR.SNOW_GLINT = `float snowGlint(vec4 k1, vec4 k2, vec3 ev, float dv) { float a = max(k2.a - .60, 0.) * 2.5, b = max(k1.a - .60, 0.) * 2.5, s = abs(sin(a * 91. + dot(ev, vec3(31., 57., 43.)))), t = abs(sin(b * 77. + dot(ev, vec3(43., 37., 59.)))); s *= s; s *= s; s *= s; t *= t; t *= t; t *= t; return smoothstep(.02, .30, a) * s * smoothstep(5., 1., dv) * 2.4 + smoothstep(.02, .30, b) * t * smoothstep(12., 2., dv) * 2.; }`;
