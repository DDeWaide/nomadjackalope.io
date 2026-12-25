/* ---------- What a headset on its own does differently while the village is packed ---------- */
if (VR.light()) {
  vkFirst.lean = () => VR.leanPics(Object.values(TX));   /* painted once, never again */
  /* a picture goes to the chip and is packed there without the page waiting for an answer (squeeze.soon in 11_squeeze.js) */
  vkUpload = async t => { const im = t.image, w = im.width, h = im.height; t.needsUpdate = true; renderer.initTexture(t); await VR.breath(); if (t.vk.o.pic && VR.squeeze) await VR.squeeze.soon(t); if (t.vk.rec.blob !== undefined) { if (im.close) im.close(); t.image = { width: w, height: h }; } t.vk = null; return w * h; };

  fbmTile = VR.tileNoise(hash2, fbmTile); VR.oneByOne(vkFirst.early);
  /* how sheltered every corner is (bakeAO): the same answer to the last digit, but the coarse grid is a plain block of numbers instead of a Set, and the directions lie in one row */
  { const slow = bakeAO, D = new Float64Array(DIRS.flat()), nD = DIRS.length;
  bakeAO = (list, cell = .05, k = .95) => {
    const pts = [], at = []; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (const { g, m } of list) { const P = g.attributes.position, N = g.attributes.normal, n = P.count, a = new Float32Array(n * 6), c = new Int32Array(n * 3); _nm.getNormalMatrix(m); for (let i = 0; i < n; i++) { _v.fromBufferAttribute(P, i).applyMatrix4(m); _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); const j = i * 6, X = Math.floor((_v.x - _n.x * cell * .5) / cell), Y = Math.floor((_v.y - _n.y * cell * .5) / cell), Z = Math.floor((_v.z - _n.z * cell * .5) / cell); a[j] = _v.x; a[j + 1] = _v.y; a[j + 2] = _v.z; a[j + 3] = _n.x; a[j + 4] = _n.y; a[j + 5] = _n.z; c[i * 3] = X; c[i * 3 + 1] = Y; c[i * 3 + 2] = Z; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; if (Z < z0) z0 = Z; if (Z > z1) z1 = Z; } pts.push(a); at.push(c); }
    const nx = x1 - x0 + 1, ny = y1 - y0 + 1, nz = z1 - z0 + 1; if (!(nx * ny * nz < 4e6)) return slow(list, cell, k); const box = new Uint8Array(nx * ny * nz); for (const c of at) for (let i = 0; i < c.length; i += 3) box[((c[i] - x0) * ny + c[i + 1] - y0) * nz + c[i + 2] - z0] = 1;
    list.forEach(({ g }, j) => { const a = pts[j], K = g.attributes.aK; for (let i = 0; i < K.count; i++) { const x = a[i * 6], y = a[i * 6 + 1], z = a[i * 6 + 2], nX = a[i * 6 + 3], nY = a[i * 6 + 4], nZ = a[i * 6 + 5]; let tx = Math.abs(nX) > .8 ? 0 : 1, ty = Math.abs(nX) > .8 ? 1 : 0, tz = 0, d = tx * nX + ty * nY; tx -= nX * d; ty -= nY * d; tz -= nZ * d; const l = Math.hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l; const bx = nY * tz - nZ * ty, by = nZ * tx - nX * tz, bz = nX * ty - nY * tx; let o = 0;
      for (let q = 0; q < nD; q++) { const u = D[q * 3], v = D[q * 3 + 1], w = D[q * 3 + 2], ex = tx * u + nX * v + bx * w, ey = ty * u + nY * v + by * w, ez = tz * u + nZ * v + bz * w; for (let p = 0; p < 3; p++) { const s = p === 0 ? 2.1 : p === 1 ? 3.4 : 5, X = Math.floor((x + ex * cell * s) / cell) - x0, Y = Math.floor((y + ey * cell * s) / cell) - y0, Z = Math.floor((z + ez * cell * s) / cell) - z0; if (X >= 0 && X < nx && Y >= 0 && Y < ny && Z >= 0 && Z < nz && box[(X * ny + Y) * nz + Z]) { o += p === 0 ? 1 : p === 1 ? .75 : .5; break; } } }
      K.setY(i, clamp(1 - o / nD * k * 1.5, .12, 1)); } });
  }; }

  /* --- the people ---
     Closing the needless edges of every arm, coat and hat (vkFewer) is the longest work in the whole village: it stood in the way for
     seconds when Krampus and the first villagers were made, and once more for every new face in the middle of the night. So a body is put
     together from its full parts first. The parts are made lighter here, one after the other with a breath between, for all twelve
     villagers and whatever they carry, and then each body gets its lighter skin */
  const few0 = vkFewer, all = [], redo = [], made = new WeakMap(); let late = null;
  vkFewer = (g, err) => late && !VkFew.has(g.uuid + err) ? (late.push(g), g) : few0(g, err);
  { const R0 = VkRig; VkRig = class extends R0 { constructor(key, meshes, mat, o = {}) { const was = late, mine = late = vkS.ready ? null : []; super(key, meshes, mat, o); late = was; if (key && !made.has(this.m.geometry)) made.set(this.m.geometry, meshes.map(m => m.geometry)); if (!vkS.ready) all.push(this); if (mine && mine.length) redo.push({ r: this, key, meshes, o }); } }; }
  /* a villager far off: his parts on a coarse grid. zz_light.js asks for it */
  vkS.far = g => {
    const L = made.get(g); if (!L) return null; const R_ = L.map(q => vkThin(q, .085)); let nv = 0, ni = 0; for (const r of R_) { nv += r.n; ni += r.i.length; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), A = new Float32Array(nv * 2), B = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = new Uint16Array(ni); let v = 0, i = 0;
    R_.forEach((r, b) => { P.set(r.p, v * 3); N.set(r.q, v * 3); C.set(r.c, v * 3); A.set(r.k, v * 2); for (let q = 0; q < r.n; q++) { B[(v + q) * 4] = b; W[(v + q) * 4] = 255; } for (const x of r.i) I[i++] = v + x; v += r.n; });
    const h = new T.BufferGeometry(), at = (k, a, s, n) => h.setAttribute(k, new T.BufferAttribute(a, s, n)); at('position', P, 3); at('normal', N, 3); at('color', C, 3); at('aK', A, 2); at('skinIndex', B, 4); at('skinWeight', W, 4, true); h.setIndex(new T.BufferAttribute(I, 1)); return h;
  };
  vkFirst.ready = async () => {
    let t0 = performance.now(); const rest = async () => { if (performance.now() - t0 > 4) { await VR.breath(); t0 = performance.now(); } };
    for (const P of PARTS.people) for (const k of ['hips', 'torso', 'head', 'upA', 'foA', 'thigh', 'shin']) { const g = P[k]; if (!g) continue; few0(g, k === 'head' ? .024 : .032); await rest(); vkThin(g, .11); vkThin(g, .085); await rest(); vkLean(g); await rest(); }
    for (const k of ['mouth', 'fork', 'torch', 'axe', 'lamp', 'stump']) { const g = PARTS[k]; if (!g) continue; few0(g, k === 'mouth' ? .024 : .032); await rest(); vkThin(g, .11); vkThin(g, .085); vkLean(g); await rest(); }
    for (const q of redo) { const L = []; for (let i = 0; i < q.meshes.length; i++) { const m = q.meshes[i], c = q.o.few && q.o.few(m, i); L.push(c ? few0(m.geometry, c) : m.geometry); await rest(); } const old = q.r.m.geometry, g = vkMerge(L, q.o.extra); if (q.key) { VkSkins.set(q.key, g); made.set(g, q.meshes.map(m => m.geometry)); } for (const r of all) if (r.m.geometry === old) r.m.geometry = g; old.dispose(); await rest(); }
    all.length = redo.length = 0; await VR.steps(vkFirst.armsG()); await VR.steps(VkLand.steps()); await VR.steps(vkFirst.far());
  };
}
