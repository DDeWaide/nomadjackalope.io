/* ---------- Ropes ----------
   The lead from his hand to the reindeer, the lasso, and on a headset of its own the straps before the sleigh: one shape (Ropes in the flat
   game), written anew for every picture. It stands in the middle of the clearing, wherever its ropes happen to be, and what stands far off or
   behind him is left out (vkOutside in 20_fp.js, more of it in light.js). So a few steps from the fire the lead was gone, and in the flight all
   of the harness: "the reindeer leads are missing". It is never left out now.
   And it was a flat strip. The strip still turns to his eyes, but it is painted round: hemp of three strands on foot, a stitched strap of red
   leather in the harness. aRp: across from -1 to 1, metres along, 1 for hemp and 0 for leather. */
{
  const i0 = Ropes.init, a0 = Ropes.add, e0 = Ropes.end;
  Ropes.init = function () {
    i0.call(this); const n = this.max, s = this.seg = 16, N = n * (s + 1) * 2, g = new T.BufferGeometry(), ix = []; this.p = new Float32Array(N * 3); this.rp = new Float32Array(N * 3); const up = new Float32Array(N * 3); for (let i = 1; i < up.length; i += 3) up[i] = 1;
    for (let r = 0; r < n; r++) for (let i = 0; i < s; i++) { const a = (r * (s + 1) + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('aRp', new T.BufferAttribute(this.rp, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(up, 3)); g.setIndex(ix); this.mesh.geometry.dispose(); this.mesh.geometry = white(g); this.mesh.name = 'ropes'; this.mesh.userData.vkR = -1;
    this.mesh.material = painted(new T.MeshLambertMaterial({ vertexColors: true, color: 0xffffff, side: T.DoubleSide }), { rim: 0, hue: .1, tint: .03, vHead: 'attribute vec3 aRp; varying vec3 vRp;', vBody: 'vRp = aRp;', fHead: 'varying vec3 vRp;',
      fColor: `{ float x_ = vRp.x, fine_ = smoothstep(.016, .004, fwidth(vRp.y)), g_ = texture2D(uNoise, vec2(vRp.y * 1.7, x_ * .09 + vRp.z * .4)).g;
  /* hemp: three strands laid round each other, a dark furrow between them, single fibres on top */
  float s_ = fract(vRp.y * 23. + x_ * .62), f_ = smoothstep(.0, .26, min(s_, 1. - s_)), h_ = texture2D(uNoise, vec2(vRp.y * 5.2 + x_ * .21, x_ * .34 - vRp.y * 1.1)).b; vec3 hemp_ = vec3(.47, .325, .165) * mix(1., (.34 + .80 * f_) * (.62 + .76 * h_), fine_);
  /* leather: worn paler in the middle, its edges cut, a seam of waxed thread down each side */
  float e_ = abs(x_), t_ = smoothstep(.07, .02, abs(e_ - .70)) * smoothstep(-.1, .35, sin(vRp.y * 300.)) * fine_; vec3 skin_ = mix(vec3(.27, .030, .016), vec3(.42, .078, .040), smoothstep(.75, .0, e_)) * (.62 + .76 * g_) * mix(1., .45, smoothstep(.86, 1., e_)); skin_ = mix(skin_, vec3(.78, .60, .30), t_);
  diffuseColor.rgb = mix(skin_, hemp_, vRp.z); }`,
      fNormal: `{ float x_ = vRp.x; vec3 e_ = normalize(cameraPosition - vWP), w_ = dFdx(vWP) * dFdx(x_) + dFdy(vWP) * dFdy(x_); w_ -= e_ * dot(w_, e_); w_ /= max(length(w_), 1e-7); float r_ = mix(.55, .96, vRp.z); normal = normalize(mat3(viewMatrix) * (w_ * x_ * r_ + e_ * sqrt(max(1. - x_ * x_ * r_ * r_, 0.)))); }` });
  };
  /* seen from his own height the lead is as thick as a thumb; from above it stays as wide as ever, or nobody would see it */
  Ropes.add = function (a, b, sag, w = .028) {
    const k = this.k, hemp = w > .024 ? 1 : 0; a0.call(this, a, b, sag, hemp && VR.im && VR.persp === 'first' ? w * .52 : w); if (this.k === k) return; const s = this.seg, P = this.p, Q = this.rp, o = k * (s + 1) * 6; let l = 0, x = 0, y = 0, z = 0;
    for (let i = 0; i <= s; i++) { const q = o + i * 6, X = (P[q] + P[q + 3]) / 2, Y = (P[q + 1] + P[q + 4]) / 2, Z = (P[q + 2] + P[q + 5]) / 2; if (i) l += Math.hypot(X - x, Y - y, Z - z); x = X; y = Y; z = Z; Q[q] = 1; Q[q + 3] = -1; Q[q + 1] = Q[q + 4] = l; Q[q + 2] = Q[q + 5] = hemp; }
  };
  Ropes.end = function () { e0.call(this); this.mesh.geometry.attributes.aRp.needsUpdate = true; };
}
