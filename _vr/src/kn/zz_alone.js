/* ---------- What a headset on its own does differently while the village is packed ---------- */
if (VR.light()) {
  vkFirst.lean = () => VR.leanPics(Object.values(TX));   /* painted once, never again */
  /* a picture goes to the chip and is packed there without the page waiting for an answer (squeeze.soon in 11_squeeze.js) */
  vkUpload = async t => { const im = t.image, w = im.width, h = im.height; t.needsUpdate = true; renderer.initTexture(t); await VR.breath(); if (t.vk.o.pic && VR.squeeze) await VR.squeeze.soon(t); if (t.vk.rec.blob !== undefined) { if (im.close) im.close(); t.image = { width: w, height: h }; } t.vk = null; return w * h; };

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
    all.length = redo.length = 0;
  };
}
