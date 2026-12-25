/* ---------- What a headset on its own does differently while the village is packed ---------- */
if (VR.light()) {
  vkFirst.lean = () => { VR.leanPics(Object.values(TX)); /* painted once, never again */ if (VR.lean.trap) return; for (const k in VkWorld.files) { const f = VkWorld.files[k]; if (f.b) VR.lean.bytes += f.b.byteLength; f.b = f.un = null; } /* the files the village was unpacked from */ };
  /* a picture goes to the chip and is packed there without the page waiting for an answer (squeeze.soon in 11_squeeze.js) */
  vkUpload = async t => { const im = t.image, w = im.width, h = im.height; t.needsUpdate = true; renderer.initTexture(t); await VR.breath(); if (t.vk.o.pic && VR.squeeze) await VR.squeeze.soon(t); if (t.vk.rec.blob !== undefined) { if (im.close) im.close(); t.image = { width: w, height: h }; } t.vk = null; return w * h; };

  fbmTile = VR.tileNoise(hash2, fbmTile); VR.oneByOne(vkFirst.early);
  /* how sheltered every corner is (bakeAO): the same answer, but the coarse grid is a plain block of numbers instead of a Set, the directions lie in one row, and one corner is one small function that the browser soon runs at full speed */
  { const slow = bakeAO, D = new Float64Array(DIRS.flat()), nD = D.length; let box = null, nx = 0, ny = 0, nz = 0;
  const full = (X, Y, Z) => X >= 0 && X < nx && Y >= 0 && Y < ny && Z >= 0 && Z < nz && box[(X * ny + Y) * nz + Z] === 1;
  const look = (x, y, z, X, Y, Z) => { /* a place, counted in cells, and the way it faces */
    let tx = Math.abs(X) > .8 ? 0 : 1, ty = 1 - tx, tz = 0, o = 0; const d = tx * X + ty * Y; tx -= X * d; ty -= Y * d; tz -= Z * d; const l = Math.sqrt(tx * tx + ty * ty + tz * tz); tx /= l; ty /= l; tz /= l; const bx = Y * tz - Z * ty, by = Z * tx - X * tz, bz = X * ty - Y * tx;
    for (let q = 0; q < nD; q += 3) { const u = D[q], v = D[q + 1], w = D[q + 2], ex = tx * u + X * v + bx * w, ey = ty * u + Y * v + by * w, ez = tz * u + Z * v + bz * w; if (full(Math.floor(x + ex * 2.1), Math.floor(y + ey * 2.1), Math.floor(z + ez * 2.1))) o += 1; else if (full(Math.floor(x + ex * 3.4), Math.floor(y + ey * 3.4), Math.floor(z + ez * 3.4))) o += .75; else if (full(Math.floor(x + ex * 5), Math.floor(y + ey * 5), Math.floor(z + ez * 5))) o += .5; }
    return o; };
  const place = (P, N, m, cell) => { const n = P.count, a = new Float64Array(n * 6); _nm.getNormalMatrix(m); for (let i = 0, j = 0; i < n; i++, j += 6) { _v.fromBufferAttribute(P, i).applyMatrix4(m); _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); a[j] = _v.x / cell; a[j + 1] = _v.y / cell; a[j + 2] = _v.z / cell; a[j + 3] = _n.x; a[j + 4] = _n.y; a[j + 5] = _n.z; } return a; };
  const reach = (a, B) => { for (let j = 0; j < a.length; j += 6) for (let k = 0; k < 3; k++) { const q = Math.floor(a[j + k] - a[j + 3 + k] * .5); if (q < B[k]) B[k] = q; if (q > B[k + 3]) B[k + 3] = q; } };
  const fill = (a, B) => { for (let j = 0; j < a.length; j += 6) box[((Math.floor(a[j] - a[j + 3] * .5) - B[0]) * ny + Math.floor(a[j + 1] - a[j + 4] * .5) - B[1]) * nz + Math.floor(a[j + 2] - a[j + 5] * .5) - B[2]] = 1; };
  const paint = (K, a, B, k) => { for (let i = 0, j = 0; i < K.count; i++, j += 6) K.setY(i, clamp(1 - look(a[j] - B[0], a[j + 1] - B[1], a[j + 2] - B[2], a[j + 3], a[j + 4], a[j + 5]) / (nD / 3) * k * 1.5, .12, 1)); };
  bakeAO = (list, cell = .05, k = .95) => {
    const at = list.map(({ g, m }) => place(g.attributes.position, g.attributes.normal, m, cell)), B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const a of at) reach(a, B); nx = B[3] - B[0] + 1; ny = B[4] - B[1] + 1; nz = B[5] - B[2] + 1; if (!(nx * ny * nz < 4e6)) return slow(list, cell, k);
    box = new Uint8Array(nx * ny * nz); for (const a of at) fill(a, B); list.forEach(({ g }, i) => paint(g.attributes.aK, at[i], B, k)); box = null;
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
  /* what falls and rolls when a room is wrecked is made lighter one thing at a time (vkPrepare does it again, and finds it done) */
  { const p0 = vkPrepare, light = g => { vkThin(g, .045); vkLean(g); }; vkPrepare = async f => { for (const [k, L] of [['bauble', XC], ['bulb', [0xffb040, 0xff4a2a, 0x4ac86a, 0xffd070, 0x5a9aff]], ['bough', [undefined]], ['sprig', [undefined]]]) for (const c of L) { light(chunk(k, c)); await VR.breath(); } return p0(f); }; }
  /* --- the first moment of a night ---
     Three things made the page stop there: the echo of the village, two seconds of noise that dies away, reckoned grain by grain; the footprints of the
     evening, looked up one by one; and what both left lying about. The echo is made here beforehand (the graph below is Snd.build of the flat game,
     word for word), the footprints are remembered, for they are the same every night */
  let echo = null; const hall = function* () { const n = 105600, L = []; /* 48000 times 2.2 */ for (let k = 0; k < 2; k++) { const d = new Float32Array(n); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += (Math.random() * 2 - 1 - y) * mix(.5, .08, t); d[i] = y * Math.pow(1 - t, 3); if (i % 8000 === 7999) yield; } L.push(d); } echo = L; };
  { const b0 = Snd.build; Snd.build = function () {
    const c = this.ctx, L = echo; if (!L) return b0.call(this); echo = null; const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 9; lim.attack.value = .003; lim.release.value = .16; lim.connect(c.destination); const low = c.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 190; low.gain.value = 3.5; low.connect(lim); const hi = c.createBiquadFilter(); hi.type = 'highshelf'; hi.frequency.value = 6500; hi.gain.value = -2; hi.connect(low);
    this.out = this.gain(1, hi); this.fx = this.gain(.95, this.out); this.bed = this.gain(.8, this.out); this.song = this.gain(.85, this.out); const r = c.sampleRate, ir = c.createBuffer(2, Math.floor(r * 2.2), r); L.forEach((d, k) => { if (r === 48000) { ir.copyToChannel(d, k); return; } const q = ir.getChannelData(k), z = 48000 / r; for (let i = 0; i < q.length; i++) q[i] = d[i * z | 0]; }); const rv = c.createConvolver(); rv.buffer = ir; rv.connect(this.gain(.7, this.out)); this.wet = this.gain(1, rv); }; }
  { let kept = null; const t0 = VkN.tread; VkN.tread = function () { const q = village.surf && village.surf.q; if (!q) return; if (!kept) { const n = q.length; t0.call(this); kept = q.slice(n).map(e => e.slice()); return; } for (const e of kept) q.push(e.slice()); }; }
  const evening = () => { const q = village.surf && village.surf.q; if (!q) return; const n = q.length; VkN.tread(); q.length = n; };
  vkFirst.ready = async () => {
    let t0 = performance.now(); const rest = async () => { if (performance.now() - t0 > 4) { await VR.breath(); t0 = performance.now(); } };
    for (const P of PARTS.people) for (const k of ['hips', 'torso', 'head', 'upA', 'foA', 'thigh', 'shin']) { const g = P[k]; if (!g) continue; few0(g, k === 'head' ? .024 : .032); await rest(); vkThin(g, .11); vkThin(g, .085); await rest(); vkLean(g); await rest(); }
    for (const k of ['mouth', 'fork', 'torch', 'axe', 'lamp', 'stump']) { const g = PARTS[k]; if (!g) continue; few0(g, k === 'mouth' ? .024 : .032); await rest(); vkThin(g, .11); vkThin(g, .085); vkLean(g); await rest(); }
    for (const q of redo) { const L = []; for (let i = 0; i < q.meshes.length; i++) { const m = q.meshes[i], c = q.o.few && q.o.few(m, i); L.push(c ? few0(m.geometry, c) : m.geometry); await rest(); } const old = q.r.m.geometry, g = vkMerge(L, q.o.extra); if (q.key) { VkSkins.set(q.key, g); made.set(g, q.meshes.map(m => m.geometry)); } for (const r of all) if (r.m.geometry === old) r.m.geometry = g; old.dispose(); await rest(); }
    all.length = redo.length = 0; await VR.steps(vkFirst.armsG()); await VR.steps(VkLand.steps()); await VR.steps(vkFirst.far()); await VR.steps(hall()); evening(); await VR.breath();
  };
}
