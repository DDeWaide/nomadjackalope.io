/* ---------- The forest from inside, for a headset on its own (tiers mid and low) ----------
   The game's own lists of trees, stones and bushes are sorted anew every few steps and every fifteen degrees the head turns: near
   the eyes the full shape, farther off a light one, nothing behind him. All far firs share one shape and one draw, whatever their
   kind. Shadows come from the light shapes, and only from what stands near. */
const VkLite = { on: false, list: null, far: null, key: '', scene: null };
/* a crown far off: every second bough, flat and wider; the dark mass inside stays */
function vkFarFir(g) {
  const P = g.attributes.position, c = VR.recast(g), at = i => V(P.getX(i), P.getY(i), P.getZ(i)); let j = 0;
  for (const p of VR.pieces(g)) { const n = p.length;
    if (n === 9 || n === 12) { if (j++ % 2) continue; const [a, m, d] = [p[0], p[1], p[2]], [b, , e] = [p[n - 3], p[n - 2], p[n - 1]], w = (i, k, s) => at(i).sub(at(k)).multiplyScalar(s).add(at(k)), q = at(b).add(at(e)).multiplyScalar(.5), bw = at(b).sub(q).multiplyScalar(1.55).add(q), ew = at(e).sub(q).multiplyScalar(1.55).add(q), k = [c.add(a, w(a, m, 1.55)), c.add(b, bw), c.add(e, ew), c.add(d, w(d, m, 1.55))]; c.tri(k[0], k[1], k[3]); c.tri(k[1], k[2], k[3]); }
    else if (n === 4) { const k = p.map(i => c.add(i)); c.tri(k[0], k[2], k[1]); c.tri(k[2], k[3], k[1]); }
    else { const h = n / 2, step = 1, k = p.map(i => c.add(i)); for (let i = 0; i + 1 < h; i += step) { c.tri(k[i], k[h + i], k[i + 1]); c.tri(k[h + i], k[h + i + 1], k[i + 1]); } } }
  return c.done();
}
/* a stem or a branch far off: three sides, few joints */
function vkFarWood(g, rings) {
  const c = VR.recast(g); for (const p of VR.pieces(g)) { const spec = rings[p.length]; if (!spec) continue; const [per, take, side] = spec, K_ = take.map(r => side.map(s => c.add(p[r * per + s]))); for (let r = 0; r + 1 < K_.length; r++) for (let s = 0; s + 1 < side.length; s++) { c.tri(K_[r][s], K_[r + 1][s], K_[r][s + 1]); c.tri(K_[r + 1][s], K_[r + 1][s + 1], K_[r][s + 1]); } } return c.done();
}
function vkFarTwigs(g) { const P = g.attributes.position, c = VR.recast(g); VR.pieces(g).forEach((p, j) => { if (j % 2) return; const m = V(); p.forEach(i => m.add(V(P.getX(i), P.getY(i), P.getZ(i)))); m.multiplyScalar(1 / p.length); const k = p.map(i => c.add(i, V(P.getX(i), P.getY(i), P.getZ(i)).sub(m).multiplyScalar(1.45).add(m))); c.tri(k[0], k[2], k[1]); c.tri(k[2], k[3], k[1]); }); return c.done(); }
/* made while the title says "packing", with a breath between the shapes (zz_alone.js); all at once only if that did not happen */
function* vkLiteMake() {
  const sc = forest.scene, F = forest.sets, max = 420, L = VkLite, crowd = (name, geo, mat, n) => { const m = new T.InstancedMesh(geo, mat, n); m.name = name; m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.userData.vkR = -1; m.userData.lite = 1; sc.add(m); return m; };
  const of = (k, mat) => F[k].find(m => m.material === mat), firG = vkFarFir(of('sprA', M.fir).geometry), twigG = vkFarTwigs(of('birchA', M.twig).geometry), birchG = vkFarWood(of('birchA', M.birch).geometry, { 88: [8, [0, 3, 10], [0, 2, 5, 7]], 25: [5, [0, 4], [0, 1, 3, 4]] }), stemG = vkFarWood(of('sprA', M.bark).geometry, { 18: [9, [0, 1], [0, 3, 6, 8]] });
  L.far = { fir: crowd('far firs, light', firG, M.fir, max), stem: crowd('far stems', stemG, M.bark, max), birch: crowd('far birches', birchG, M.birch, 120), twig: crowd('far twigs', twigG, M.twig, 120) };
  L.shade = { fir: crowd('fir shade', firG, M.fir, 60), twig: crowd('twig shade', twigG, M.twig, 60), birch: crowd('birch shade', birchG, M.birch, 60) }; for (const k in L.shade) { const m = L.shade[k]; m.castShadow = true; m.layers.set(10); }
  /* what is not a tree. near: full shape up to here. cell: grid for the light shape. end: not drawn beyond. shade: throws a shadow up to here */
  const spec = t => { const g = t.src.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3, m = t.src.material, r = t.r; if (m === M.fir) return { near: 9, geo: 'fir', end: 40, shade: 0 }; if (m === M.plant) return { end: n > 6 ? 21 : 16, shade: n > 6 ? 9 : 0 }; if (m === M.holly) return { end: 24, shade: 10 }; if (m === M.berry) return { near: 7, cell: .13, end: 18 }; if (m === M.stone) return { near: 8, cell: .62, end: 44, shade: 12 }; if (m === M.drift) return { near: 7, cell: .5, end: 44 }; if (m === M.agaricS) return { near: 5, cell: .17, end: 26, shade: 7 }; if (m === M.bauble) return { near: 3.6, cell: r * .75, end: 40 }; if (m === M.antler) return { near: 9, cell: .10, end: 60, shade: 16 }; if (m === M.deer) return { near: 11, cell: .11, end: 60, shade: 16 }; if (n > 300) return { near: 9, cell: r * .28, end: 50, shade: 14 }; return { end: 60, shade: 14 }; };
  const kind = new Map(); for (const k in F) for (const m of F[k]) kind.set(m, k); const H = { sprA: 5.8, sprB: 4.6, keep: 4, giant: 10.5, birchA: 6.2, birchB: 5.2 };
  L.list = vkInst.filter(t => t.src.parent === sc || t.m.parent === sc).map(t => { const k = kind.get(t.src), o = { t, k, h: k ? H[k] : 0 }; if (k) { const m = t.src.material; o.part = m === M.fir ? 'fir' : m === M.bark ? 'stem' : m === M.birch ? 'birch' : 'twig'; o.f = k[0] === 'b' ? H[k] / H.birchA : H[k] / H.sprA; o.near = 13; } else { Object.assign(o, spec(t)); if (o.geo === 'fir') { o.part = 'fir'; o.f = 1.5 / H.sprA; } } o.cast = t.m.castShadow; return o; });
  yield; for (const o of L.list) if (!o.part && o.cell) { yield; const g = VR.fewer(o.t.src.geometry, o.cell), a = (g.index.count) / 3, s = o.t.src, b = (s.geometry.index ? s.geometry.index.count : s.geometry.attributes.position.count) / 3; if (a > b * .62 || a < 4) { o.near = o.cell = 0; continue; } o.own = []; for (const [q, P] of o.t.own) { const B = new T.InstancedBufferAttribute(new Float32Array(P.count * P.itemSize), P.itemSize); B.setUsage(T.DynamicDrawUsage); g.setAttribute(q, B); o.own.push([q, P, B]); } const m = o.low = crowd(s.name + ' light', g, s.material, s.instanceMatrix.count); m.renderOrder = s.renderOrder; if (s.instanceColor) m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(s.instanceMatrix.count * 3), 3); }
}
/* single things (presents, robins, reindeer): the small ones far off and all of them behind him are not drawn. In a headset's own budget that is a third of all draws */
{ const gone = new Set(), out0 = vkOutside, put = (m, d) => { d.vkHid ? gone.add(m) : gone.delete(m); d.vkWas = d.vkOff; m.traverse(q => { if (!q.isMesh) return; if (q.userData.vkL === undefined) q.userData.vkL = q.layers.mask; if (q.userData.vkL !== 1 << 9) q.layers.mask = d.vkHid || d.vkOff ? 1 << 9 : q.userData.vkL; }); };
  vkOutside = function (o, scene) { out0(o, scene); const L = VkLite, sc = forest.scene; if (!L.on) { if (L.hid) { L.hid = false; for (const m of [...gone]) { m.userData.vkHid = false; put(m, m.userData); } } return; } /* not only those that still stand in the wood: the sleigh has flown off with whatever hid it */ L.hid = true; const e = VR.me.eye, fx = -Math.sin(VR.me.yaw), fz = -Math.cos(VR.me.yaw);
    for (const m of sc.children) { const d = m.userData; if (!(d.vkR > 0)) continue; const x = m.position.x - e.x, z = m.position.z - e.z, l = Math.hypot(x, z), r = d.vkR, hid = l > 13 + 15 * r || (l > 6 + r && x * fx + z * fz < .22 * l - r - 1); if (hid !== !!d.vkHid || d.vkOff !== d.vkWas) { d.vkHid = hid; put(m, d); } } }; }
/* the flat page's list is walked once; every thing in it goes to the near list, to the far one, or nowhere */
function vkLite(o, scene) {
  const L = VkLite, want = VR.light() && VR.im && scene === forest.scene; if (!want) { if (L.on) { L.on = false; L.key = ''; if (L.own) { L.own = false; for (const m of man.root.children) if (m.name === 'fused') m.layers.mask = 1; } for (const k in L.far) L.far[k].visible = false; for (const k in L.shade) L.shade[k].visible = false; for (const q of L.list) { if (q.low) q.low.visible = false; q.t.key = ''; q.t.m.castShadow = q.cast; } } return false; }
  if (!L.list) for (const _ of vkLiteMake()); if (!L.on) { L.on = true; L.key = ''; for (const q of L.list) q.t.m.castShadow = false; }
  /* his own face is not in his sight */
  { const own = VR.persp === 'first' && G.mode === 'play'; if (own !== !!L.own) { L.own = own; const face = new Set([M.hat, M.hair, M.eye, M.blush, M.skin]); for (const m of man.root.children) if (m.name === 'fused' && face.has(m.material)) m.layers.mask = own ? 1 << 9 : 1; } }
  const e = VR.me.eye, back = Math.round(VR.me.yaw / .2618), bx = -Math.sin(back * .2618), bz = -Math.cos(back * .2618), ex = Math.round(e.x / 2.5) * 2.5, ez = Math.round(e.z / 2.5) * 2.5, ey = Math.max(0, e.y - 2.4), key = [ex, ez, Math.round(ey), back].join(), hx = K.x, hz = K.z; let ver = 0; for (const q of L.list) { const a = q.t.src; q.ver = a.instanceMatrix.version + (a.instanceColor ? a.instanceColor.version * 1e7 : 0) + a.count * 1e9 + (a.visible ? 0 : .5); for (const w of q.t.own) q.ver += w[1].version * 1e4; if (q.part) ver += q.ver; }
  const moved = key !== L.key, trees = moved || ver !== L.ver; L.key = key; L.ver = ver; const N = L.N || (L.N = { fir: 0, stem: 0, birch: 0, twig: 0 }), S = L.S || (L.S = { fir: 0, twig: 0, birch: 0 }); if (trees) { for (const k in N) N[k] = 0; for (const k in S) S[k] = 0; }
  const copy = (B, n, A, j, f) => { const q = n * 16; for (let i = 0; i < 12; i++) B[q + i] = A[j + i] * f; B[q + 3] = B[q + 7] = B[q + 11] = 0; B[q + 12] = A[j + 12]; B[q + 13] = A[j + 13]; B[q + 14] = A[j + 14]; B[q + 15] = 1; };
  for (const q of L.list) {
    const t = q.t, a = t.src; if (q.part ? !trees : !moved && q.was === q.ver) continue; q.was = q.ver; let p = a.parent, on = a.visible; while (p && on && p !== scene) { on = p.visible; p = p.parent; } on = on && p === scene; let n = 0, m = 0, sh = 0; const A = a.instanceMatrix.array, B = t.m.instanceMatrix.array, C = a.instanceColor && a.instanceColor.array, D = C && t.m.instanceColor.array, low = q.low, B2 = low && low.instanceMatrix.array, D2 = low && C && low.instanceColor.array, end = q.end || 99, near = q.near ? q.near * q.near : 1e9;
    if (on) for (let i = 0; i < a.count; i++) {
      const j = i * 16, k = Math.max(Math.abs(A[j]) + Math.abs(A[j + 1]) + Math.abs(A[j + 2]), Math.abs(A[j + 4]) + Math.abs(A[j + 5]) + Math.abs(A[j + 6])); if (k < 1e-4) continue; const x = A[j + 12] - ex, z = A[j + 14] - ez, d2 = x * x + z * z + ey * ey, r = t.r * k, d = Math.sqrt(d2), behind = x * bx + z * bz < .24 * d - 5 - r;
      if (q.part && q.part !== 'stem') { const X = A[j + 12] - hx, Z = A[j + 14] - hz, W = L.shade[q.part]; if (X * X + Z * Z < 210 && S[q.part] < 60) copy(W.instanceMatrix.array, S[q.part]++, A, j, q.f); }
      if (behind || d > end + r) continue;
      if (d2 < near) { const w = n * 16; for (let f = 0; f < 16; f++) B[w + f] = A[j + f]; if (C) { D[n * 3] = C[i * 3]; D[n * 3 + 1] = C[i * 3 + 1]; D[n * 3 + 2] = C[i * 3 + 2]; } for (const [, P, Q] of t.own) { const s = P.itemSize; for (let f = 0; f < s; f++) Q.array[n * s + f] = P.array[i * s + f]; } n++; }
      else if (q.part) { const F_ = L.far[q.part]; if (N[q.part] < F_.instanceMatrix.count) copy(F_.instanceMatrix.array, N[q.part]++, A, j, q.f); }
      else if (low) { const w = m * 16; for (let f = 0; f < 16; f++) B2[w + f] = A[j + f]; if (C) { D2[m * 3] = C[i * 3]; D2[m * 3 + 1] = C[i * 3 + 1]; D2[m * 3 + 2] = C[i * 3 + 2]; } for (const [, P, Q] of q.own) { const s = P.itemSize; for (let f = 0; f < s; f++) Q.array[m * s + f] = P.array[i * s + f]; } m++; }
      if (!q.part && q.shade && !sh) { const X = A[j + 12] - hx, Z = A[j + 14] - hz; if (X * X + Z * Z < q.shade * q.shade) sh = 1; }
    }
    t.key = ''; t.m.count = n; t.m.visible = n > 0; t.m.castShadow = !!(sh && q.cast && !q.part); if (n) { vkUp(t.m.instanceMatrix, n); if (C) vkUp(t.m.instanceColor, n); for (const w of t.own) vkUp(w[2], n); }
    if (low) { low.count = m; low.visible = m > 0; if (m) { vkUp(low.instanceMatrix, m); if (C) vkUp(low.instanceColor, m); for (const w of q.own) vkUp(w[2], m); } }
  }
  if (trees) {
    /* the ring of firs that first person sets behind the last trees joins the far ones */
    if (!L.ring) for (const m of scene.children) if (m.name === 'far firs') { if (m.material === M.fir) { L.ring = new Float32Array(m.instanceMatrix.array); } } for (const m of scene.children) if (m.name === 'far firs' && !m.userData.lite) m.visible = false;
    if (L.ring) { const A = L.ring, F_ = L.far.fir, f = 10.5 / 5.8; for (let j = 0; j < A.length; j += 16) { const x = A[j + 12] - ex, z = A[j + 14] - ez; if (x * bx + z * bz < .24 * Math.hypot(x, z) - 8 || N.fir >= F_.instanceMatrix.count) continue; copy(F_.instanceMatrix.array, N.fir++, A, j, f); } }
    for (const k in L.far) { const m = L.far[k]; m.count = N[k]; m.visible = N[k] > 0; if (N[k]) vkUp(m.instanceMatrix, N[k]); } for (const k in L.shade) { const m = L.shade[k]; m.count = S[k]; m.visible = S[k] > 0; if (S[k]) vkUp(m.instanceMatrix, S[k]); }
  }
  return true;
}
