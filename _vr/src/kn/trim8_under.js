/* ---------- What the strings of coloured bulbs throw on the snow ----------
   Very little, but it is coloured, and there are a hundred and forty of them. The set's shader is full, no further picture goes in. So their light
   lies in a picture that it reads for every pixel anyway: the small map, seen from above, of the lamps that have gone out. That one needs only its
   red; green, blue and alpha are free and hold the light of the bulbs. Worked out once, and again when a string has fallen. */
{
  const X = VkTrim, S_ = X.under = { mask: -1, top: 1, D: null }, HUE = [[1, .47, .10], [1, .47, .10], [1, .10, .05], [.12, .85, .25], [1, .66, .22], [.16, .42, 1]], u = { uBulbK: { value: 0 } }, HANG = 1.25; /* they hang at three metres; reckoned lower the colours do not all run into one */
  S_.paint = () => {
    const { w: W, h: H } = village.dark, r = village.map.rect, sx = r[2] / W, sz = r[3] / H, A = new Float32Array(W * H * 3), D = S_.D, R_ = 5; let top = 1e-4;
    for (const b of X.L.bulb) { if (village.things[b.id - 1].dead) continue; const c = HUE[b.c] || HUE[0], i0 = Math.max(0, Math.floor((b.x - R_ - r[0]) / sx)), i1 = Math.min(W - 1, Math.ceil((b.x + R_ - r[0]) / sx)), k0 = Math.max(0, Math.floor((b.z - R_ - r[1]) / sz)), k1 = Math.min(H - 1, Math.ceil((b.z + R_ - r[1]) / sz));
      for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const x = r[0] + (i + .5) * sx - b.x, z = r[1] + (k + .5) * sz - b.z, r2 = x * x + z * z; if (r2 > R_ * R_) continue; const q = r2 + HANG * HANG, e = HANG / (q * Math.sqrt(q)) * (1 - r2 / (R_ * R_)) ** 2 * Math.min(1, 9 / (b.y * b.y)) ** 1.5, o = (k * W + i) * 3; for (let n = 0; n < 3; n++) top = Math.max(top, A[o + n] += c[n] * e); } }
    for (let i = 0; i < W * H; i++) { const x = i % W, y = i / W | 0, edge = x === 0 || y === 0 || x === W - 1 || y === H - 1 ? 0 : 255 / top; for (let n = 0; n < 3; n++) D[i * 4 + 1 + n] = A[i * 3 + n] * edge; } S_.top = top;
  };
  S_.make = () => {
    const p = village, d = p.dark, old = p.darkT; if (!d || !old || old.format !== T.RedFormat || !VkWorld.mats.set.uniforms.uBulbK) return; const D = S_.D = new Uint8Array(d.w * d.h * 4), t = new T.DataTexture(D, d.w, d.h, T.RGBAFormat, T.UnsignedByteType); t.unpackAlignment = 1; t.minFilter = t.magFilter = T.LinearFilter;
    /* whoever puts out a lamp writes the old map and then tells the picture: that is the moment to copy the red */
    Object.defineProperty(t, 'needsUpdate', { set(v) { if (!v) return; for (let i = 0; i < d.a.length; i++) D[i * 4] = d.a[i]; this.version++; this.source.needsUpdate = true; } });
    p.darkT = t; if (U.uKM.value === old) U.uKM.value = t; old.dispose(); S_.show(false); t.needsUpdate = true;
  };
  S_.show = on => { if (!S_.D) return; let m = 0; for (let i = 10; i < 16; i++) if (village.things[i].dead) m |= 1 << i; if (m !== S_.mask) { S_.mask = m; S_.paint(); village.darkT.needsUpdate = true; } u.uBulbK.value = on ? .062 * S_.top * VkN.now() : 0; };
  { const i0 = Stage.init; Stage.init = function () { i0.call(this); if (!X.rich()) return; const m = VkWorld.mats.set, a = 'c += nd > 0. ? vknSnow(alb * tl * .8, snw * .7) : alb * tl * .8;', b = 'float lamp = uFl.y * (1. - texture2D(uKM, (P.xz - uER.xy) * uER.zw).r);', h = 'uniform sampler2D uA, uL,'; if (![a, b, h].every(s => m.fragmentShader.includes(s))) { console.warn('VR: the set has changed, no light under the bulbs'); return; } Object.assign(m.uniforms, u);
    m.fragmentShader = m.fragmentShader.replace(h, 'uniform float uBulbK; ' + h).replace(b, 'vec4 km_ = texture2D(uKM, (P.xz - uER.xy) * uER.zw); float lamp = uFl.y * (1. - km_.r);').replace(a, a + ' if (uBulbK > 0. && N.y > .12) c += alb * km_.gba * (uBulbK * N.y * smoothstep(3.6, 2.2, P.y) * 3.2 / max(3.2 - P.y, .9));'); }; }
}
