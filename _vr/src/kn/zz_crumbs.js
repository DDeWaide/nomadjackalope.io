/* ---------- Snow that breaks off ----------
   A smashed snowman, a stall's roof, a kicked drift: in the flat game that is a handful of small white balls, painted like skin because skin was the
   softest stuff there was. From ten metres that is snow; an arm's length away in a headset it is pink bubbles. So on a PC the pieces are lumps now:
   round where the snow was packed, flat where it broke, white, with crumbs on them. Only their shape and stuff change, never how many
   there are, how they fly or how long they lie. */
{
  const rich = () => !!(VR.tier && VR.tier.id === 'high'), SNOW = 8; /* a kind of its own: the painter has no special words for it, and that is right */
  const lump = (r, seed, fine = 14) => {
    let s = seed * 7919 + 13; const q = () => (s = (s * 16807) % 2147483647) / 2147483647, g = new T.SphereGeometry(1, fine, Math.round(fine * .7)), p = g.attributes.position, cut = Array.from({ length: 5 }, () => { const u = q() * 2 - 1, a = q() * TAU, k = Math.sqrt(1 - u * u); return [Math.cos(a) * k, u, Math.sin(a) * k, .52 + .36 * q()]; }), f = [q() * 9, q() * 9, q() * 9], v = V();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + .13 * Math.sin(v.x * 3.1 + f[0] + v.y * 2.2) + .09 * Math.sin(v.z * 5.3 + f[1] - v.x * 3.7) + .05 * Math.sin(v.y * 11 + v.z * 8 + f[2])); for (const c of cut) { const d = v.x * c[0] + v.y * c[1] + v.z * c[2] - c[3]; if (d > 0) { const k = d * .86; v.x -= c[0] * k; v.y -= c[1] * k; v.z -= c[2] * k; } } p.setXYZ(i, v.x * r, v.y * r, v.z * r); }
    g.computeVertexNormals(); const N = g.attributes.normal, w = fine + 1; for (let j = 0; j * w < N.count; j++) { const a = j * w, b = a + fine, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } return g;
  };
  const W = [0xeef3ff, 1.0], c0 = chunk; chunk = (name, c) => {
    const id = name + '|' + (c || 0); if (!CHUNK[id] && rich() && (name === 'snow' || name === 'clod')) CHUNK[id] = part((B, a) => {
      const k = { k: SNOW }; if (name === 'clod') { a(lump(.125, 5), W, 0, 0, 0, 0, 0, 0, 1.15, .85, 1, k); a(lump(.045, 9, 9), W, .10, -.03, .05, 0, 0, 0, 1, 1, 1, k); return; }
      a(lump(.205, 3, 18), W, 0, 0, 0, 0, 0, 0, 1.18, .82, 1, k); a(lump(.118, 11), W, .15, .05, .06, .4, 1, 0, 1, .8, 1.1, k); a(lump(.09, 17, 11), W, -.14, -.03, .09, 0, 2, .5, 1, 1, 1, k); a(lump(.035, 23, 8), W, .04, .15, .10, 0, 0, 0, 1, 1, 1, k); a(lump(.03, 29, 8), W, -.08, .12, -.09, 0, 0, 0, 1, 1, 1, k); });
    return c0(name, c); };
  const i0 = Bits.init; Bits.init = function () { i0.call(this); if (!rich()) return; const B = new Batch(), g = lump(1, 41, 9); B.add('x', g, null, [0xf2f6ff, 1], { k: SNOW }); this.snow.geometry = B.geo(); };
}
