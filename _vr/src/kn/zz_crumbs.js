/* ---------- Snow that breaks off ----------
   A smashed snowman, a stall's roof, a kicked drift: in the flat game that is a handful of small white balls, painted like skin because skin was the
   softest stuff there was. From ten metres that is snow; an arm's length away in a headset it is pink bubbles. So on a PC the pieces are lumps now:
   round where the snow was packed, flat where it broke, white, with crumbs on them. Only their shape and stuff change, never how many
   there are, how they fly or how long they lie. */
{
  const rich = () => !!(VR.tier && VR.tier.id === 'high'), SNOW = 8; /* a kind of its own: the painter has no special words for it, and that is right */
  const lump = (r, seed, fine = 3) => {
    let s = seed * 7919 + 13; const q = () => (s = (s * 16807) % 2147483647) / 2147483647, src = new T.IcosahedronGeometry(1, fine).attributes.position, at = new Map(), P = [], I = [], v = V();
    const cut = Array.from({ length: 5 }, () => { const u = q() * 2 - 1, a = q() * TAU, k = Math.sqrt(1 - u * u); return [Math.cos(a) * k, u, Math.sin(a) * k, .52 + .36 * q()]; }), f = [q() * 9, q() * 9, q() * 9];
    for (let i = 0; i < src.count; i++) { v.fromBufferAttribute(src, i); const key = v.toArray().map(e => Math.round(e * 1e4)).join(); let n = at.get(key); if (n === undefined) { n = P.length / 3; at.set(key, n); v.multiplyScalar(1 + .13 * Math.sin(v.x * 3.1 + f[0] + v.y * 2.2) + .09 * Math.sin(v.z * 5.3 + f[1] - v.x * 3.7) + .05 * Math.sin(v.y * 11 + v.z * 8 + f[2])); for (const c of cut) { const d = v.x * c[0] + v.y * c[1] + v.z * c[2] - c[3]; if (d > 0) { const k = d * .86; v.x -= c[0] * k; v.y -= c[1] * k; v.z -= c[2] * k; } } P.push(v.x * r, v.y * r, v.z * r); } I.push(n); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  };
  const W = [0xeef3ff, 1.0], c0 = chunk; chunk = (name, c) => {
    const id = name + '|' + (c || 0); if (!CHUNK[id] && rich() && (name === 'snow' || name === 'clod')) CHUNK[id] = part((B, a) => {
      const k = { k: SNOW }; if (name === 'clod') { a(lump(.125, 5, 2), W, 0, 0, 0, 0, 0, 0, 1.15, .85, 1, k); a(lump(.045, 9, 1), W, .10, -.03, .05, 0, 0, 0, 1, 1, 1, k); return; }
      a(lump(.205, 3, 3), W, 0, 0, 0, 0, 0, 0, 1.18, .82, 1, k); a(lump(.118, 11, 2), W, .15, .05, .06, .4, 1, 0, 1, .8, 1.1, k); a(lump(.09, 17, 2), W, -.14, -.03, .09, 0, 2, .5, 1, 1, 1, k); a(lump(.035, 23, 1), W, .04, .15, .10, 0, 0, 0, 1, 1, 1, k); a(lump(.03, 29, 1), W, -.08, .12, -.09, 0, 0, 0, 1, 1, 1, k); });
    return c0(name, c); };
  /* and it lies in the same light as the snow it falls on. Lit like cloth or skin it was pink beside the blue ground */
  { const l0 = live; live = o => { const m = l0(o), q = 'gl_FragColor = vec4(aces(c * uExp)'; if (rich() && m.fragmentShader.includes('vknSnow') && m.fragmentShader.includes(q)) m.fragmentShader = m.fragmentShader.replace(q, `if (k == ${SNOW}.) c = vknSnow(c * mix(1., .30, uNight.x), 1.);\n  ` + q); return m; }; }
  const i0 = Bits.init; Bits.init = function () { i0.call(this); if (!rich()) return; const B = new Batch(), g = lump(1, 41, 1); B.add('x', g, null, [0xf2f6ff, 1], { k: SNOW }); this.snow.geometry = B.geo(); };
}
