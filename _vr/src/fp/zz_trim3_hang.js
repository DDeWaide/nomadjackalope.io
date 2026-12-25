/* ---------- The Christmas trimmings of the forest: hung where the game hangs them ----------
   The game decides where every candle, ball, garland and star is, in which colour, and at which Christmas (aT, uXmas) it comes. It is only
   watched while it does so; its dice fall as they always did. In god mode and first person its own cards, balls and flames then stay away
   (in the chest they are as they were), and three draws take the place of five: everything solid, the glass, the flames. A wish of the
   forest's floor: before the first mushroom none of it is there. PC only (tier high). */
{
  const TR = vkTrim, KH = 4 / 5.8, BIG_ = BIGTREE.h / 5.8;
  { const r0 = Decor.rope; Decor.rope = function (a, b, sag, t0, t1, fl) { const i0 = this.b.length, f0 = fl.length; r0.call(this, a, b, sag, t0, t1, fl); if (TR.rich()) TR.ropes.push({ a: a.clone(), b: b.clone(), sag, t0, t1, no: TR.ropes.length + 1, posts: sag === .9, balls: this.b.slice(i0), fires: fl.slice(f0) }); }; }
  { const d0 = dressTree; dressTree = function (tips, m, t, fl, k = 1) { const i0 = Decor.b.length, f0 = fl.length; d0(tips, m, t, fl, k); if (TR.rich()) TR.dressed.push({ tips: tips.map(q => V(q[0], q[1], q[2]).applyMatrix4(m)), e: m.elements.slice(), big: k > 1.2, balls: Decor.b.slice(i0), fires: fl.slice(f0) }); }; }
  { const b0 = Decor.build; Decor.build = function (sc) { const n = sc.children.length; if (TR.rich()) TR.tops = this.s.slice(); b0.call(this, sc); if (TR.rich()) TR.old = sc.children.slice(n); }; }

  /* --- built once, while the title says "packing", with breaths in between --- */
  async function hang() {
    if (TR.made || !TR.rich() || !TR.ropes.length) return; const H = new TR.Heap(), B = [], F_ = [], rnd = VR.firs.dice(2512), hexes = new Map(), dye = h => { let c = hexes.get(h); if (!c) { const k = new T.Color(h); hexes.set(h, c = [k.r, k.g, k.b]); } return c; }, KINDS = [0, 0, 1, 0, 4, 2, 0, 1, 3, 0, 4, 1, 0, 2];
    let kn = 0; const glass = (a, r, t, w, hangs, j, col, s) => { const c = [a[0], a[1] - hangs, a[2]]; H.set({ t, m: w, s, a, h: 1, j }); H.part(c, t, () => TR.cap(H, a, c, r, 0, s), () => TR.cap(H, a, c, r, 1, s), 1); B.push([a, r, t, w, hangs, s, dye(col), KINDS[kn++ % KINDS.length], j]); };
    const light = (a, up, t, w, j, red, s) => { const b = [a[0], a[1] + up, a[2]], turn = rnd(TAU); H.set({ t, m: w, s, a, h: 0, j }); H.part(b, t, () => TR.candle(H, b, red, 0, turn, s * 9), () => TR.candle(H, b, red, 1), 1); F_.push([[b[0], b[1] + .118, b[2]], rnd(.078, .096), t, s, w, up + .118, j]); };
    const orange = (a, low, r, t, w, j, s) => { const b = [a[0], a[1] - low, a[2]], yaw = rnd(TAU); H.set({ t, m: w, s, a, h: 2, j }); H.part([b[0], b[1] - r, b[2]], t, () => TR.slice(H, b, r, yaw, s, 0), () => TR.slice(H, b, r, yaw, s, 1), 1); };
    const strawy = (a, r, t, w, j, s) => { const yaw = rnd(TAU); H.set({ t, m: w, s, a, h: 2, j }); H.part([a[0], a[1] - r, a[2]], t, () => TR.straw(H, a, r, yaw, s, 0), () => TR.straw(H, a, r, yaw, s, 1), 1); };
    /* garlands: the swag itself, candles on it, balls and slices of orange under it */
    for (const R of TR.ropes) {
      const ax = R.a.x, az = R.a.z, dx = R.b.x - ax, dz = R.b.z - az, l2 = dx * dx + dz * dz, code = (x, z) => { const q = clamp(((x - ax) * dx + (z - az) * dz) / l2); return R.no + 4 * q * (1 - q) * .96; }, tie = p => [0, 0, R.posts ? p[1] * .3 : 0];
      R.lit = R.fires.map(f => [f.x, f.y + .15, f.z]); const W = TR.swag(H, R); for (const f of R.fires) { const p = [f.x, f.y - .1, f.z]; light(p, .108, f.t, code(f.x, f.z), tie(p), 1, rnd()); }
      for (const b of R.balls) { const p = [b[0], b[1] + .16, b[2]], r = b[3] * .84; glass(p, r, b[4], code(b[0], b[2]), .195 + r, tie(p), b[5], rnd()); }
      { const n = Math.ceil(R.a.distanceTo(R.b) / .15); for (let i = 7; i < n - 3; i += 7) { const q = i / n, p = W.at(q); orange(p, .150, rnd(.052, .064), mix(R.t0, R.t1, q) + .055, code(p[0], p[2]), tie(p), rnd()); } }
      await VR.breath();
    }
    for (const [x, r, t, m, s, c, j] of H.berries) B.push([x, r, t, m, 0, s, c, 5, j]);
    /* a tuft and a bow on every post that carries a garland */
    { const seen = new Map(); for (const R of TR.ropes) if (R.posts) for (const [p, t] of [[R.a, R.t0], [R.b, R.t1]]) { const k = Math.round(p.x * 50) + ',' + Math.round(p.z * 50); if (!seen.has(k) || seen.get(k)[1] > t) seen.set(k, [p, t]); } for (const [p, t] of seen.values()) { const P = [p.x, p.y, p.z], l = Math.hypot(p.x, p.z), o = [-p.x / l, 0, -p.z / l], sd = p.x * 77 | 0; H.set({ t, m: 0, s: rnd(), a: P, h: 0, j: [0, 0, p.y * .3] }); H.part(P, t, () => TR.knot(H, P, o, TR.dice(sd), 0), () => TR.knot(H, P, o, TR.dice(sd + 1), 1)); } }
    /* dressed trees: a candle on every second bough, on the others glass, and now and then a slice of orange */
    for (const D of TR.dressed) { await VR.breath(); const e = D.e, k = D.big ? BIG_ : Math.hypot(e[4], e[5], e[6]) * KH; D.tips.forEach((p, i) => { const a = [p.x, p.y, p.z], j = [e[12], e[14], (p.y - e[13]) / k], s = rnd(); if (i % 2 === 0) { const f = D.fires[i / 2]; light(a, .010, f.t, 0, j, 0, s); return; } const b = D.balls[(i - 1) / 2], r = b[3] * .78; if ((i >> 1) % 8 === 5) strawy(a, rnd(.075, .095), b[4], 0, j, s); else if ((i >> 1) % 4 === 2) orange(a, 0, rnd(.056, .070) * (D.big ? 1.15 : 1), b[4], 0, j, s); else glass(a, r, b[4], 0, .046 + r, j, b[5], s); }); }
    for (const [x, y, z, r, t] of TR.tops) { const D = TR.dressed.find(d => Math.hypot(d.e[12] - x, d.e[14] - z) < .01), k = D ? D.big ? BIG_ : Math.hypot(D.e[4], D.e[5], D.e[6]) * KH : 1; H.set({ t, m: 0, s: rnd(), a: [x, y - r * .9, z], h: 0, j: D ? [x, z, (y - D.e[13]) / k] : [0, 0, 0] }); H.always([x, y, z], t, () => TR.star(H, [x, y, z], r)); }
    await VR.breath();
    /* the two candles closest to each ball: it mirrors them */
    for (const b of B) { const [a, , , , low] = b, y = a[1] - low; let d1 = 4, d2 = 4, f1 = null, f2 = null; for (const f of F_) { const X = f[0][0] - a[0], Z = f[0][2] - a[2]; let d = X * X + Z * Z; if (d > 4) continue; d += (f[0][1] + .04 - y) ** 2; if (d < d1) { d2 = d1; f2 = f1; d1 = d; f1 = f; } else if (d < d2) { d2 = d; f2 = f; } } for (const f of [f1, f2]) b.push(f ? [f[0][0] - a[0], f[0][1] + .04 - y, f[0][2] - a[2]] : [0, 0, 0]); }
    TR.balls = new Float32Array(B.filter(b => b[7] !== 5).flatMap(([a, r, t, , low]) => [a[0], a[1] - low, a[2], r, t])); await VR.breath();
    /* the three meshes */
    const g = H.geo(), all = TR.src = H.I.slice(0, H.m), CAP = Math.min(all.length, 72000 * 3), idx = TR.idx = new T.BufferAttribute(new Uint32Array(CAP), 1); idx.setUsage(T.DynamicDrawUsage); g.setIndex(idx); g.boundingSphere = new T.Sphere(V(), 1e4); TR.parts = H.parts; TR.stats = { corners: H.n, tris: H.m / 3, parts: H.parts.length, balls: B.length, flames: F_.length }; idx.array.set(all.subarray(0, 900)); g.setDrawRange(0, 900); await VR.breath();
    const quads = (list, L) => { const q = new T.InstancedBufferGeometry(), pl = new T.PlaneGeometry(1, 1); q.index = pl.index; q.setAttribute('position', pl.attributes.position); for (const [k, n, f] of L) { const A = new Float32Array(list.length * n); list.forEach((o, i) => A.set(f(o), i * n)); q.setAttribute(k, new T.InstancedBufferAttribute(A, n)); } q.instanceCount = list.length; q.boundingSphere = new T.Sphere(V(), 1e4); return q; };
    const put = (geo, mat, name, order) => { const m = new T.Mesh(geo, mat); m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = false; m.renderOrder = order; m.userData.vkR = -1; m.userData.vk = 1; forest.scene.add(m); return m; };
    TR.solidM = put(g, TR.solid(), 'trimmings', 0); TR.solidM.receiveShadow = true;
    TR.glassM = put(quads(B, [['aP', 4, o => [...o[0], o[1]]], ['aQ', 4, o => [o[2], o[3], o[4], o[5]]], ['aR', 4, o => [...o[6], o[7]]], ['aJ', 3, o => o[8]], ['aF', 3, o => o[9]], ['aG', 3, o => o[10]]]), TR.glass(), 'glass balls', 0);
    TR.flameM = put(quads(F_, [['aP', 4, o => [...o[0], o[1]]], ['aS', 4, o => [o[2], o[3], o[4], o[5]]], ['aJ', 3, o => o[6]]]), TR.flame(), 'trim flames', 6);
    /* the game's own flames: those that burn all year first, so that the rest can stay away */
    const F0 = forest.scene.children.find(o => o.geometry && o.geometry.isInstancedBufferGeometry && o.geometry.attributes.aS && o.geometry.attributes.aS.itemSize === 3 && /vS\.y > \.5/.test(o.material.fragmentShader || ''));
    if (F0) { const G2 = F0.geometry, P = G2.attributes.aP, Q = G2.attributes.aS, n = G2.instanceCount, L = [...Array(n).keys()].sort((a, b) => (Q.getZ(a) < 0 ? 0 : 1) - (Q.getZ(b) < 0 ? 0 : 1) || a - b), p = P.array.slice(), q = Q.array.slice(); let keep = 0; L.forEach((i, k) => { for (let c = 0; c < 4; c++) P.array[k * 4 + c] = p[i * 4 + c]; for (let c = 0; c < 3; c++) Q.array[k * 3 + c] = q[i * 3 + c]; if (q[i * 3 + 2] < 0) keep++; }); P.needsUpdate = Q.needsUpdate = true; TR.fl0 = { m: F0, g: G2, n, keep }; TR.halo = forest.scene.children.filter(o => o !== F0 && o.geometry === G2); } else console.warn('VR: the old flames were not found');
    /* the lumps of snow that woods3_snow.js laid along the old garlands: last in their list, so that they can be left out */
    { const m = vkF3.snow; if (m) { const G2 = m.geometry, A = G2.attributes.aH, I = G2.index.array, a = [], b = []; for (let i = 0; i < I.length; i += 3) (A.getW(I[i]) > 0 ? b : a).push(I[i], I[i + 1], I[i + 2]); if (b.length) { const J = new I.constructor(I.length); J.set(a); J.set(b, a.length); G2.setIndex(new T.BufferAttribute(J, 1)); TR.snow0 = { g: G2, n: a.length }; } } }
    /* lumps of snow on the tips of boughs stand where the candles do. The firs' shader takes snow away from the outermost part of a dressed bough (aB.w, 17_firs.js): on those trees the lumps count as outermost now, on all others nothing changes */
    { const done = new Set(); for (const o of forest.scene.children) { const A = o.geometry && /fir/.test(o.name) && o.geometry.attributes.aB, D = A && o.geometry.attributes.aD; if (!A || !D || done.has(A)) continue; done.add(A); let k = 0; for (let i = 0; i < A.count; i++) if (D.getW(i) > .5 && Math.abs(A.getW(i) - .8) < 1e-5) { A.setW(i, .96); k++; } if (k) A.needsUpdate = true; } }
    TR.first = Math.min(...H.parts.map(p => p[3])); TR.made = true;
  }
  { const L = vkFirst.land, l0 = L.load; L.load = async function () { await l0.call(L); try { await hang(); } catch (e) { console.error('VR trimmings', e); } }; }

  /* --- which triangles: written anew when his eyes have moved a step or turned a little, or Christmas has. What lies behind him is left out --- */
  const eye = V(1e9, 0, 0), way = V(); let xm = -1, then = 0;
  const choose = (E, W) => {
    const x = U.uXmas.value; if (E.distanceToSquared(eye) < .3 && Math.abs(x - xm) < .025 && way.dot(W) > .966) return; eye.copy(E); way.copy(W); xm = x; const D = TR.idx.array, A = TR.src, L = TR.u.uTrL.value, M = .95; let n = 0;
    for (const p of TR.parts) { if (p[3] > x + .03) continue; const X = p[0] - E.x, Y = p[1] - E.y, Z = p[2] - E.z, d = Math.sqrt(X * X + Y * Y + Z * Z), k = p[7]; if (d > 1.6 && X * W.x + Y * W.y + Z * W.z < d * .22 - .8) continue; /* 77 degrees and its own width */ let a = p[4], b = p[6]; if (k < 2) { if (d >= (k ? L.w : L.y) + M && d <= 17) a = p[5]; else if (d <= (k ? L.z : L.x) - M) b = p[5]; else if (d > 17) { a = p[5]; b = p[8]; } } if (n + b - a > D.length) continue; for (let i = a; i < b; i++) D[n++] = A[i]; }
    TR.idx.clearUpdateRanges(); TR.idx.addUpdateRange(0, n); TR.idx.needsUpdate = true; TR.solidM.geometry.setDrawRange(0, n); TR.now = n / 3;
  };
  const dress = im => {
    for (const m of TR.old) m.visible = !im; if (TR.fl0) { TR.fl0.g.instanceCount = im ? TR.fl0.keep : TR.fl0.n; TR.fl0.m.visible = !im || TR.fl0.keep > 0; for (const m of TR.halo) m.visible = !im; } if (TR.snow0) TR.snow0.g.setDrawRange(0, im ? TR.snow0.n : Infinity);
    const on = im && U.uXmas.value > TR.first; TR.solidM.visible = TR.glassM.visible = TR.flameM.visible = on; if (!on) return;
    const E = VR.u.vrHead.value, a = VR.airOf('fp'), w = a.wind || 0, L = TR.u.uTrL.value, near = VR.persp === 'god' ? 6.6 : 5.0; if (L.x !== near) { L.set(near, near * 1.2, near * .67, near * .83); xm = -1; } TR.u.uTrE.value.set(E.x, E.y, E.z, 0); TR.u.uTrW.value.set(-Math.sin(a.from) * w, -Math.cos(a.from) * w, w, 0); choose(E, VR.me.look); const t = U.uTime.value; TR.feel(clamp(t - then, 0, .1)); then = t;
  };
  { const c0 = vkCull; vkCull = function (o, sc) { if (TR.made && sc === forest.scene) dress(!!VR.im); c0(o, sc); }; }
  vkFirst.early.push(w => { if (w === 'wood' && TR.made) TR.solidM.visible = TR.glassM.visible = TR.flameM.visible = true; return []; });
}
