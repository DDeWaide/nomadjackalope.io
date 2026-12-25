/* ---------- What the strings of coloured bulbs throw on the snow ----------
   Very little, but it is coloured, and there are a hundred and forty of them. Their light on the ground is worked out once, for every quarter of
   a metre, into one small picture from above; the fourth number says how high they hang there. The set's shader reads it for whatever looks up:
   snow, cobbles, roofs under a string. When a string falls the picture is made again without it. */
{
  const X = VkTrim, S_ = X.under = { mask: -1 }, W = 136, H = 100, ST = .25, X0 = -17, Z0 = -13, HUE = [[1, .47, .10], [1, .47, .10], [1, .10, .05], [.12, .85, .25], [1, .66, .22], [.16, .42, 1]];
  const u = { uBulbK: { value: 0 }, uBulbM: { value: null }, uBulbR: { value: new T.Vector4(X0, Z0, 1 / (W * ST), 1 / (H * ST)) } };
  S_.paint = () => {
    const A = new Float32Array(W * H * 4), D = S_.data, R_ = 6; for (const b of X.L.bulb) { if (village.things[b.id - 1].dead) continue; const c = HUE[b.c] || HUE[0], i0 = Math.max(0, Math.floor((b.x - R_ - X0) / ST)), i1 = Math.min(W - 1, Math.ceil((b.x + R_ - X0) / ST)), k0 = Math.max(0, Math.floor((b.z - R_ - Z0) / ST)), k1 = Math.min(H - 1, Math.ceil((b.z + R_ - Z0) / ST));
      for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const x = X0 + (i + .5) * ST - b.x, z = Z0 + (k + .5) * ST - b.z, r2 = x * x + z * z; if (r2 > R_ * R_) continue; const q = r2 + b.y * b.y, e = b.y / (q * Math.sqrt(q)) * (1 - r2 / (R_ * R_)) ** 2, o = (k * W + i) * 4; A[o] += c[0] * e; A[o + 1] += c[1] * e; A[o + 2] += c[2] * e; A[o + 3] += e * b.y; } }
    for (let i = 0; i < W * H; i++) { const o = i * 4, x = i % W, y = i / W | 0, edge = Math.min(1, x / 6, (W - 1 - x) / 6, y / 6, (H - 1 - y) / 6), s = Math.max(A[o], A[o + 1], A[o + 2]), w = s > 1e-6 ? A[o + 3] / s : 0; for (let e = 0; e < 3; e++) D[o + e] = T.DataUtils.toHalfFloat(A[o + e] * edge); D[o + 3] = T.DataUtils.toHalfFloat(Math.min(9, w)); }
    S_.tex.needsUpdate = true;
  };
  S_.make = () => { S_.data = new Uint16Array(W * H * 4); const t = S_.tex = new T.DataTexture(S_.data, W, H, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; u.uBulbM.value = t; S_.show(false); };
  S_.show = on => { if (!S_.tex) return; let m = 0; for (let i = 10; i < 16; i++) if (village.things[i].dead) m |= 1 << i; if (m !== S_.mask) { S_.mask = m; S_.paint(); } u.uBulbK.value = on ? .085 * VkN.now() : 0; };
  { const i0 = Stage.init; Stage.init = function () { i0.call(this); if (!X.rich()) return; const m = VkWorld.mats.set, a = 'c += nd > 0. ? vknSnow(alb * tl * .8, snw * .7) : alb * tl * .8;', b = 'uniform sampler2D uA, uL,'; if (!m.fragmentShader.includes(a) || !m.fragmentShader.includes(b)) { console.warn('VR: the set has changed, no light under the bulbs'); return; } u.uBulbM.value = TX.none; Object.assign(m.uniforms, u);
    m.fragmentShader = m.fragmentShader.replace(b, 'uniform sampler2D uBulbM; uniform vec4 uBulbR; uniform float uBulbK; ' + b).replace(a, a + ' if (uBulbK > 0. && N.y > .12) { vec4 b_ = texture2D(uBulbM, (P.xz - uBulbR.xy) * uBulbR.zw); float h_ = b_.a - P.y; if (h_ > .1) c += alb * b_.rgb * uBulbK * N.y * b_.a / max(h_, .9); }'); }; }
}
