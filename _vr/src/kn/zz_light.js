/* ---------- The village from inside, for a headset on its own (tiers mid and low) ----------
   In the two open views all of the village is in sight. The tiles that let the chest leave out what its window does not show are then
   only more draws, so they are joined into a dozen large pieces, and what lies behind the player is left out. The firs outside get
   three shapes by distance. This file comes last, so that it has the last word. */
{
  const open = () => VR.light() && !!VR.im;
  /* what he holds before his eyes: the same things with fewer corners */
  const less = { ball: (F, r, w = 18, h = 12) => F(r, Math.max(6, w * .6 | 0), Math.max(4, h * .6 | 0)), rod: (F, a, b, h, s = 12) => F(a, b, h, Math.max(5, s * .6 | 0)), ring: (F, R_, r, a = 8, b = 28) => F(R_, r, Math.max(4, a * .6 | 0), Math.max(8, b * .5 | 0)), bar: (F, r, l) => new THREE.CapsuleGeometry(r, l, 3, 7), turn: (F, p, s = 26) => F(p, Math.max(10, s * .55 | 0)), horn: (F, p, r, s = 14, q = 9, w) => F(p, r, Math.max(4, s * .5 | 0), Math.max(4, q * .6 | 0), w) };
  for (const k in less) if (VkFine[k]) { const F = VkFine[k]; VkFine[k] = (...a) => VR.light() ? less[k](F, ...a) : F(...a); }

  /* is a ball in sight? The cone is wider than both eyes together, for the head may have turned since the last picture */
  const CO = Math.cos(1.2), SI = Math.sin(1.2), sees = (x, y, z, r) => { const e = VR.me.eye, f = VR.me.look, a = x - e.x, b = y - e.y, c = z - e.z, d = a * f.x + b * f.y + c * f.z, s = Math.sqrt(Math.max(0, a * a + b * b + c * c - d * d)); return s * CO - d * SI < r; };

  /* the needles of the great tree and of the garlands lie behind each other many times over: they go through twice, first only to find out which are in front (12_front.js) */
  let pair = null; const needles = a => { if (a.name !== 'leaf' || !Stage.lean.VK_LEAN || !VR.frontOn()) return a; if (!pair) { const make = pre => { const m = new T.ShaderMaterial({ defines: a.defines, uniforms: { ...a.uniforms, vrPre: { value: pre } }, vertexShader: a.vertexShader, fragmentShader: a.fragmentShader, side: a.side, alphaToCoverage: a.alphaToCoverage }); m.name = a.name; m.userData.vr = a.userData.vr; return m; }; pair = make(0); pair.__front = make(1); } return pair; };

  /* --- the set in large pieces --- */
  const PER = { aP: [Int16Array, 4, false], aN: [Int8Array, 4, false], aU: [Uint16Array, 4, true], aC: [Uint8Array, 4, true] };
  const join = w => {
    const B = new T.Box3(); for (const t of w.list) B.union(t.b); const nx = 4, nz = 3, dx = (B.max.x - B.min.x) / nx, dz = (B.max.z - B.min.z) / nz, by = new Map(); for (const t of w.list) { const i = clamp(Math.floor(((t.b.min.x + t.b.max.x) / 2 - B.min.x) / dx), 0, nx - 1), j = clamp(Math.floor(((t.b.min.z + t.b.max.z) / 2 - B.min.z) / dz), 0, nz - 1), k = t.m.material.uuid + i + ',' + j; if (!by.has(k)) by.set(k, []); by.get(k).push(t); }
    w.big = [...by.values()].map(L => {
      let nv = 0, ni = 0; for (const t of L) { nv += t.m.geometry.attributes.aP.count; ni += t.m.geometry.index.count; } const g = new T.BufferGeometry(), box = new T.Box3(); for (const t of L) box.union(t.b);
      for (const k in PER) { if (!L.some(t => t.m.geometry.attributes[k])) continue; const [A, z, norm] = PER[k], a = new A(nv * z); let o = 0; for (const t of L) { const s = t.m.geometry.attributes[k], n = t.m.geometry.attributes.aP.count; if (s) a.set(s.array, o); else for (let i = 0; i < n; i++) a[o + i * z + 3] = 255; o += n * z; } g.setAttribute(k, new T.BufferAttribute(a, z, norm)); }
      const ix = new (nv > 65535 ? Uint32Array : Uint16Array)(ni); let v = 0, q = 0; for (const t of L) { const I = t.m.geometry.index.array; for (let i = 0; i < I.length; i++) ix[q++] = I[i] + v; v += t.m.geometry.attributes.aP.count; } g.setIndex(new T.BufferAttribute(ix, 1));
      const s = L[0].m, m = new T.Mesh(g, needles(s.material)); m.name = 'large tile'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = s.renderOrder; m.castShadow = s.castShadow; m.receiveShadow = s.receiveShadow; m.visible = false; g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new T.Sphere()); w.g.add(m); m.updateMatrixWorld(true); if (m.material.__front) VR.frontFirst(m); return { m, c: g.boundingSphere.center, r: g.boundingSphere.radius };
    });
  };
  const c0 = VkWorld.cull; VkWorld.cull = function (o) {
    c0.call(this, o); const w = this.groups.get(village), on = open() && Stage.cur === village; if (!w) return; if (on && !w.big) join(w); if (w.big) { for (const b of w.big) b.m.visible = on && sees(b.c.x, b.c.y, b.c.z, b.r); if (on) for (const t of w.list) t.m.visible = false; } if (open()) Stage.u.uFine.value = 0;
  };

  /* --- the people. After a long night there are dozens: those behind him are left out, those farther off have a third of the corners, and only near ones throw a shadow --- */
  const far = new Map(), light = g => { let h = far.get(g); if (!h) { h = vkS.far && vkS.far(g) || VR.fewer(g, .085, 'skinIndex'); h.boundingSphere = g.boundingSphere; far.set(g, h); } return h; }; let swapped = false;
  const figs0 = vkFigures; vkFigures = () => {
    figs0(); if (!open()) { if (swapped) { swapped = false; for (const r of VkFigs.values()) if (r.full) r.m.geometry = r.full; } return; } swapped = true; const e = VR.me.eye;
    for (const [f, r] of VkFigs) { if (!r.m.visible) continue; const M_ = f.b.root.matrixWorld.elements, d = Math.hypot(M_[12] - e.x, M_[14] - e.z), full = r.full || (r.full = r.m.geometry), want = d > 7.5 ? light(full) : full; if (r.m.geometry !== want) r.m.geometry = want; r.m.visible = d < 46 && sees(M_[12], M_[13] + .9, M_[14], 1.6); if (r.c) r.c.visible = d < 9; }
    for (const [k, [r, g]] of VkKids) if (r.m.visible) { const M = k.sack && k.root.matrixWorld.elements, on = M ? sees(M[12], M[13], M[14], 1.6) : sees(k.x, .6, k.z, 1.3); r.m.visible = on; if (!on) g.m.visible = false; }
  };

  /* --- the firs outside --- */
  const small = (tiers, n, sides) => { const P = [], C = [], green = k => [.030 * k, .062 * k, .060 * k], put = (v, c) => { P.push(...v); C.push(...c); }; let s = 3.7; const r = () => { s = Math.sin(s * 91.7 + 3.1) * 4375.5; s -= Math.floor(s); return s; };
    for (let t = 0; t < tiers; t++) { const u = t / tiers, y0 = .10 + u * .80, R_ = .27 * Math.pow(1 - u, .86) + .018, y1 = y0 + .9 / tiers * 1.7; for (let i = 0; i < n; i++) { const a0 = (i + t * .5) / n * TAU, a1 = (i + 1 + t * .5) / n * TAU, am = (a0 + a1) / 2, k0 = R_ * (.8 + .34 * r()), A = [Math.cos(am) * k0, y0 - .03, Math.sin(am) * k0], B = [Math.cos(a0) * R_ * .66, y0 + .012, Math.sin(a0) * R_ * .66], D = [Math.cos(a1) * R_ * .66, y0 + .012, Math.sin(a1) * R_ * .66], T_ = [0, y1, 0], top = r() > .42 ? [.40, .43, .60] : green(.8); for (const q of sides > 2 ? [[T_, D, A], [T_, A, B]] : [[T_, D, B]]) for (const v of q) put(v, v === T_ ? top : v === A ? green(1.7) : green(.75)); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const Q = g.attributes.normal; for (let i = 0; i < Q.count; i++) { _n.set(Q.getX(i) * .55 + P[i * 3] * 2.4, Math.abs(Q.getY(i)) * .55 + .32, Q.getZ(i) * .55 + P[i * 3 + 2] * 2.4).normalize(); Q.setXYZ(i, _n.x, _n.y, _n.z); } return g; };
  const wood = { all: null, sets: null, key: '' }, steps0 = VkLand.steps;
  VkLand.steps = function* () {
    if (this.root) return; yield* steps0.call(this); if (!VR.light()) return; yield; const old = this.root.children.filter(m => m.isInstancedMesh && m.name === 'firs'); if (!old.length) return; const n = old.reduce((s, m) => s + m.count, 0), all = wood.all = new Float32Array(n * 16); let o = 0; for (const m of old) { all.set(m.instanceMatrix.array.subarray(0, m.count * 16), o); o += m.count * 16; }
    wood.sets = [[old[0].geometry, 13, 24], [small(6, 7, 3), 36, 200], [small(4, 6, 2), 999, n]].map(([g, far, max]) => { const m = new T.InstancedMesh(g, old[0].material, Math.min(n, max)); m.count = 0; m.name = 'firs, light'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.root.add(m); m.updateMatrixWorld(true); m.matrixWorldAutoUpdate = false; return { m, far }; }); for (const m of old) { m.removeFromParent(); m.dispose(); }
  };
  const firs = () => { const S = wood.sets, e = VR.me.eye; if (!S) return; const back = Math.round(VR.me.yaw / .2618), key = Math.round(e.x / 3) + ',' + Math.round(e.z / 3) + ',' + back; if (key === wood.key) return; wood.key = key; const bx = -Math.sin(back * .2618), bz = -Math.cos(back * .2618), A = wood.all, N = [0, 0, 0];
    for (let j = 0; j < A.length; j += 16) { const x = A[j + 12] - e.x, z = A[j + 14] - e.z, d = Math.hypot(x, z); if (x * bx + z * bz < .2 * d - 7) continue; let k = d < S[0].far ? 0 : d < S[1].far ? 1 : 2; while (k < 2 && N[k] >= S[k].m.instanceMatrix.count) k++; if (N[k] >= S[k].m.instanceMatrix.count) continue; S[k].m.instanceMatrix.array.set(A.subarray(j, j + 16), N[k]++ * 16); }
    S.forEach((s, k) => { s.m.count = N[k]; s.m.visible = N[k] > 0; const I = s.m.instanceMatrix; I.clearUpdateRanges(); if (N[k]) I.addUpdateRange(0, N[k] * 16); I.needsUpdate = N[k] > 0; }); };
  const step0 = VkSky.step; VkSky.step = () => { step0(); if (open() && !G.room) firs(); };
  /* the large pieces are made while the title still says "packing" */
  vkFirst.far = function* () { const g = VkWorld.groups.get(village); if (g && !g.big) { join(g); yield; } for (const [k, s] of VkSkins) if (/^foe[^|]*$/.test(k)) { light(s); yield; } }; vkFirst.early.push(w => { if (w === 'out' && VR.light()) for (const _ of vkFirst.far()); return []; });
}
