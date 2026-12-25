/* ---------- What flies, and the shine round a present, seen from a man's own height ----------
   The flat game looked at both from twelve metres up. From close by its lumps of snow were dice with twenty faces, as large as a head, and the shine
   round a present, 2.6 m wide, filled his whole view with white when he came to pick it up. */
{
  const inFirst = () => VR.persp === 'first' && VR.me && VR.me.eye, near = { value: 0 };
  /* a lump of snow: round, uneven, a little flat */
  const lump = () => {
    const g = new T.IcosahedronGeometry(1, VR.light() ? 1 : 2), P = g.attributes.position, N = g.attributes.normal, a = V(), b = V(), c = V(), t = V(), u = V(), v = V();
    const f = (o, x) => { const r = 1 + .15 * Math.sin(3.1 * x.x + 1.7) + .12 * Math.sin(4.3 * x.y + 2.1 * x.z) + .09 * Math.sin(6.1 * x.z - 3.3 * x.x + .6); return o.set(x.x * r, x.y * r * .84, x.z * r); };
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); t.set(-v.z, .3, v.x).cross(v); if (t.lengthSq() < 1e-6) t.set(1, 0, 0); /* at the very top and bottom there is no such direction, and a corner without one made its six facets black on the headset */ t.normalize(); u.crossVectors(v, t); f(a, v); f(b, V().copy(v).addScaledVector(t, .06).normalize()).sub(a); f(c, V().copy(v).addScaledVector(u, .06).normalize()).sub(a); b.cross(c).normalize(); if (b.dot(v) < 0) b.negate(); P.setXYZ(i, a.x, a.y, a.z); N.setXYZ(i, b.x, b.y, b.z); }
    return white(g);
  };
  const init0 = Bits.init; Bits.init = function () { init0.call(this); const m = this.all[2], old = m.geometry; m.geometry = lump(); old.dispose(); };
  /* chips and lumps the size they have in life when they pass his face, and as large as ever further off */
  const p0 = V(); Bits.draw = function () {
    const e = inFirst(), c = [0, 0, 0, 0, 0]; near.value = e ? 1 : 0;
    for (const d of this.d) { if (!d.on) continue; const k = d.kind, m = this.all[k], s = e && (k === 0 || k === 2) ? mix(.38, 1, sstep(1.2, 7, p0.copy(d.p).sub(e).length())) : 1; _q.setFromEuler(_e.set(k === 4 ? 0 : d.t * 7 + d.r, d.r, d.t * (k === 4 ? 2 : 6))); _s.setScalar(d.s * s * Math.min(1, d.t * 2.4)); m.setMatrixAt(c[k], _m.compose(d.p, _q, _s)); m.setColorAt(c[k]++, d.c); }
    this.all.forEach((m, i) => { m.count = c[i]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
  };
  const toys0 = initToys; initToys = () => {
    toys0(); const m = forest.toys[0].userData.halo.material, v = m.vertexShader, f = m.fragmentShader; m.uniforms.uNr_ = near;
    m.vertexShader = v.replace('varying vec2 vU;', 'uniform float uNr_; varying float vN_; varying vec2 vU;').replace('c.xy += position.xy * 2.6; c.z += .7;', 'float n_ = mix(1., smoothstep(1.4, 9., length(c.xyz)), uNr_); vN_ = mix(.20, 1., n_); c.xy += position.xy * 2.6 * mix(.40, 1., n_); c.z += .7 * mix(.3, 1., n_);');
    m.fragmentShader = f.replace('varying vec2 vU;', 'varying float vN_; varying vec2 vU;').replace('+ ray * .55)', '+ ray * .55) * vN_'); if (m.vertexShader === v || m.fragmentShader === f) console.warn('VR: the shine round the presents is the old one');
  };
}
