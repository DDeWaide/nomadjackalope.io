/* ---------- A headset that plays on its own (tiers mid and low) ----------
   No PC behind it: a slower processor, less memory, and a browser that closes a page which does not answer or takes too much.
   So the game he wants first is packed first, and with that he may go in. The other one is packed while he looks at the page or stands
   before the doors, never while he plays: each step of the packing ends in VR.breath(), and there it waits for him to come back.
   What it is measured with: test/alone.py. */
VR.later = null;   /* the game that is being packed second */
VR.order = () => { let a = VR.want || VR.q.get('first'); if (!a) try { a = localStorage.getItem('vr:first'); } catch (e) { } return a === 'kn' ? ['kn', 'fp'] : ['fp', 'kn']; };
{ const free = () => !VR.later || VR.mode === 'doors' || VR.mode === 'boot', go = ok => { if (free()) ok(); else setTimeout(() => go(ok), 300); };
  /* a timer of nought comes back after four milliseconds, as long as the helping before it; a letter to oneself comes back at once, after whatever else was waiting */
  const post = new MessageChannel(), who = []; post.port1.onmessage = () => { const f = who.shift(); if (f) go(f); };
  VR.breath = () => new Promise(ok => { who.push(ok); post.port2.postMessage(0); }); VR.nap = ms => new Promise(ok => setTimeout(() => go(ok), ms)); }
VR.packBoth = async () => { const [a, b] = VR.order(); if (!VR.light()) { await VR.pack('fp'); await VR.pack('kn'); return; } VR.which && VR.which(false); await VR.pack(a); VR.later = b; try { await VR.pack(b); } finally { VR.later = null; VR.noiseTab = {}; } };
/* a long maker, step by step (slowly() in build.py puts the steps in). t: { gen, done } */
VR.slowly = async (t, ...a) => { if (!VR.light()) return; const g = t.gen(...a); let r, t0 = performance.now(); for (;;) { r = g.next(); if (r.done) break; if (performance.now() - t0 > 4) { await VR.breath(); t0 = performance.now(); } } t.done = { v: r.value }; };
/* Large pictures are unpacked by a helper beside the page. In the page itself the last step, turning ten million points upside down, held everything up for a tenth of a second, for each of them */
if (VR.pickTier().id !== 'high' && window.createImageBitmap && window.Worker) {
  const own = window.createImageBitmap.bind(window), wait = new Map(); let n = 0, w = null; const back = () => { w = null; for (const q of wait.values()) own(q.b, q.o).then(q.ok, q.no); wait.clear(); };
  try { w = new Worker(URL.createObjectURL(new Blob(['onmessage = async e => { const [k, b, o] = e.data; try { const m = await createImageBitmap(b, o); postMessage([k, m], [m]); } catch (x) { postMessage([k, null]); } };'], { type: 'text/javascript' }))); w.onerror = back; w.onmessage = e => { const [k, m] = e.data, q = wait.get(k); if (!q) return; wait.delete(k); if (m) q.ok(m); else own(q.b, q.o).then(q.ok, q.no); }; } catch (e) { w = null; }
  window.createImageBitmap = (b, ...a) => !w || !(b instanceof Blob) || a.length !== 1 ? own(b, ...a) : new Promise((ok, no) => { const k = ++n; wait.set(k, { ok, no, b, o: a[0] }); w.postMessage([k, b, a[0]]); });
}
/* any other maker that stops at every yield */
VR.steps = async g => { let t0 = performance.now(); for (const _ of g) if (performance.now() - t0 > 4) { await VR.breath(); t0 = performance.now(); } };
/* what first person needs early (vkFirst.early) is made one thing after the other; warmGame waits for it */
VR.oneByOne = L => { L.flatMap = async function (f) { const out = []; for (const e of this.slice()) { out.push(...[].concat(f(e) || [])); await VR.breath(); } return out; }; };
/* The noise that repeats itself, of which both games paint their pictures (fbmTile): the same numbers to the last digit, but the corners of its
   four grids are looked up instead of reckoned four times for every point */
VR.noiseTab = {};   /* and whole pictures of it, 256 by 256, made in helpings before the first game paints (makeTextures in build.py); the second game finds them there */
VR.noiseFirst = async f0 => { if (VR.light()) for (const f of [8, 16, 6, 24]) if (!VR.noiseTab[f]) { const t = new Float64Array(65536); await VR.steps((function* () { for (let y = 0; y < 256; y++) { for (let x = 0; x < 256; x++) t[y << 8 | x] = f0(x, y, f); if (y % 8 === 7) yield; } })()); VR.noiseTab[f] = t; } };
VR.tileNoise = (hash2, slow) => {
  const all = new Map(), grids = f => { let L = all.get(f); if (!L) { L = []; for (let o = 0, F = f; o < 4; o++, F *= 2) { const a = new Float64Array(F * F); for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) a[y * F + x] = hash2(x + o * 131, y); L.push(a); } all.set(f, L); } return L; }; let f1 = 0, L1 = null;
  return (x, y, f) => {
    const t = VR.noiseTab[f]; if (t && x === (x | 0) && y === (y | 0)) return t[(y & 255) << 8 | x & 255]; if (!(f >= 1 && f <= 64) || f !== Math.floor(f)) return slow(x, y, f); if (f !== f1) { L1 = grids(f); f1 = f; } let s = 0, a = .5, F = f;
    for (let o = 0; o < 4; o++) { const A = L1[o], c = 256 / F, u = x / c, v = y / c, xi = Math.floor(u), yi = Math.floor(v), q = u - xi, r = v - yi, i = q * q * (3 - 2 * q), j = r * r * (3 - 2 * r), X_ = (xi | 0) % F, Y_ = (yi | 0) % F, X = X_ < 0 ? X_ + F : X_, Y = Y_ < 0 ? Y_ + F : Y_, X1 = X + 1 === F ? 0 : X + 1, y0 = Y * F, y1 = (Y + 1 === F ? 0 : Y + 1) * F, h = A[y0 + X], k = A[y1 + X], m = h + (A[y0 + X1] - h) * i, n = k + (A[y1 + X1] - k) * i; s += a * (m + (n - m) * j); F *= 2; a *= .5; }
    return s;
  };
};
/* may he go in? */
VR.letIn = () => { const S = VR.state; return VR.light() && (S.fp.ok || S.kn.ok); };
{ const f0 = VR.choose; VR.choose = id => { if (VR.light() && VR.state[id].ok) try { localStorage.setItem('vr:first', id); } catch (e) { } f0(id); }; }

/* ---------- No shader may take the page by surprise ----------
   VR.brew (48_warm.js) sends the shaders of everything to the driver and waits beside the page until they are done. It cannot know those that
   Three.js chooses only while it draws, above all the shadows' own, one for every kind of thing; for each of them the page had to stand still.
   So every helping is drawn once with a dry pen that only notes what it would have drawn with, and those shaders go along with the others.
   For all tiers. ?dry=0 leaves it out; test/alone.py counts the shaders that still come as a surprise. */
{ const f0 = VR.brew; VR.brew = async (id, sc, list, lights, cam, rt, tell) => {
  /* where the browser cannot say whether a shader is done (no KHR_parallel_shader_compile) the first question waits for all of them at once. A headset on its own then gets them one by one, with a breath after each */
  const one = VR.light(), ask = one && !VR.gl.getExtension('KHR_parallel_shader_compile'), touch = async () => { for (const p of [...VR.renderer.info.programs]) if (!p.vkSeen) { p.vkSeen = 1; p.getUniforms(); await VR.breath(); } };
  const done = new Set(), bare = { traverseVisible: f => sc.traverseVisible(f) }; if (VR.q.get('dry') !== '0') for (let i = 0; i < list.length; i += 12) {
    const part = list.slice(i, i + 12), up = [], cull = part.map(o => o.frustumCulled), got = []; for (const l of lights) l.layers.enable(11); for (const o of part) { o.layers.enable(11); o.frustumCulled = false; let p = o; while (p) { if (!p.visible) { up.push(p); p.visible = true; } p = p.parent; } }
    aside(id, rt, r => { const pen = r.renderBufferDirect; r.renderBufferDirect = (c, s, g, m, o) => { const k = [m.uuid, m.side, m.alphaTest > 0, !!m.map, !!m.alphaMap, o.isSkinnedMesh ? 3 : o.isInstancedMesh ? o.instanceColor ? 2 : 1 : 0, !!s].join(); if (!done.has(k)) { done.add(k); got.push([m, o, !!s, m.side, m.map, m.alphaMap, m.alphaTest]); } }; try { r.shadowMap.needsUpdate = true; r.render(sc, cam); } finally { r.renderBufferDirect = pen; } });
    for (const o of up) o.visible = false; part.forEach((o, k) => { o.layers.disable(11); o.frustumCulled = cull[k]; });
    for (const [m, o, s, side, map, alphaMap, alphaTest] of got) { aside(id, rt, r => { const was = { side: m.side, map: m.map, alphaMap: m.alphaMap, alphaTest: m.alphaTest }; Object.assign(m, { side, map, alphaMap, alphaTest }); r.compile({ traverse: f => f(Object.create(o, { material: { value: m } })), traverseVisible() { } }, cam, s ? sc : bare); Object.assign(m, was); }); if (ask) await touch(); }
    for (const l of lights) l.layers.disable(11); await VR.breath();
  }
  await f0(id, sc, list, lights, cam, rt, tell); if (one) await touch();
}; }

/* ---------- What was only needed for making goes back ----------
   Every shape lies twice in memory, on the chip and in the page, although nearly all of them never change once they are on the chip. On a
   headset of its own the page's copy goes. Three.js tells when a buffer has arrived (onUploadCallback); one that is marked as fixed and
   was never written to again gives its numbers back a while later. Should anything still ask for them, that is noted as a fault with the
   name of the shape. ?lean=0 keeps everything, ?lean=trap keeps everything but notes who asks (for the tests). */
VR.lean = { on: false, up: [], n: 0, bytes: 0, asked: [] };
VR.leanStart = () => {
  const L = VR.lean, q = VR.q.get('lean'); if (!VR.light() || q === '0' || L.on) return; L.on = true; L.trap = q === 'trap'; const A = THREE.BufferAttribute.prototype, G = THREE.BufferGeometry.prototype;
  A.onUploadCallback = function () { if (this.usage === 35044 && this.version === 0 && !this.isInstancedBufferAttribute && this.array && this.array.byteLength > 2048) { this.vkUp = performance.now(); L.up.push(this); } };
  const s0 = G.setAttribute, i0 = G.setIndex; G.setAttribute = function (n, a) { if (a && !a.isInterleavedBufferAttribute) { (a.vkOf = a.vkOf || []).push(this); a.vkAs = n; } return s0.call(this, n, a); }; G.setIndex = function (a) { const r = i0.call(this, a); if (this.index) { (this.index.vkOf = this.index.vkOf || []).push(this); this.index.vkAs = 'index'; } return r; };
};
/* the ball and the box round every shape while its numbers are still there, first for all of them: a mushroom that opens needs those of its other shapes as well */
VR.leanBall = a => { if (a.vkBall || a.vkAs !== 'position') return; a.vkBall = 1; for (const q of a.vkOf || []) if (q.attributes.position === a && !q.isInstancedBufferGeometry) { if (!q.boundingSphere) q.computeBoundingSphere(); if (!q.boundingBox) q.computeBoundingBox(); } };
VR.leanDrop = a => {
  const L = VR.lean, G = a.vkOf || [], v = a.array; if (!v || a.version !== 0 || a.usage !== 35044) return;
  if (a.vkAs === 'position' && G.some(q => q.attributes.position === a && !q.boundingSphere)) return;
  /* whoever keeps the numbers himself, to write into them later, finds them again; only those that nobody holds are really gone */
  const Of = v.constructor, size = v.length, held = new WeakRef(v), full = L.trap ? v : null, put = x => Object.defineProperty(a, 'array', { configurable: true, enumerable: true, writable: true, value: x }); L.n++; L.bytes += v.byteLength;
  Object.defineProperty(a, 'array', { configurable: true, enumerable: true, set: put, get() { const w = held.deref(), name = (G[0] && (G[0].name || G[0].type) || '?') + '.' + a.vkAs + ' ' + a.count; if (L.trap) L.asked.push(name + ' | ' + String(new Error().stack).split('\n').slice(2, 7).map(x => x.trim().replace(/^at /, '').replace(/\(?https?:.*\/(\w+)(?:\.min)?\.js.*?:(\d+):(\d+)\)?/, '$1:$2:$3')).join(' < ')); if (w || full) { put(w || full); return w || full; } const none = new Of(size); /* as many zeros: who writes all of it anew is served, and nothing breaks */ put(none); VR.fault('lean', new Error(name)); return none; } });
};
/* now: all of them in helpings, after a game has been packed. Otherwise a few in a picture, a quarter of a minute after they went up */
VR.leanAll = async () => { const L = VR.lean; let t0 = performance.now(); for (const a of L.up.slice()) { VR.leanBall(a); if (performance.now() - t0 > 6) { await VR.breath(); t0 = performance.now(); } } while (L.up.length) { VR.leanDrop(L.up.pop()); if (performance.now() - t0 > 6) { await VR.breath(); t0 = performance.now(); } } };
VR.leanStep = () => { const L = VR.lean; if (!L.up.length || VR.frameN % 30) return; const t = performance.now(); { let n = 0; for (const a of L.up) if (!a.vkBall && a.vkAs === 'position') { VR.leanBall(a); if (++n > 2) return; } } for (let n = 0; n < 3 && L.up.length && t - L.up[0].vkUp > 15000; n++) VR.leanDrop(L.up.shift()); };
/* A figure with bones needs a box and a ball round it, to leave it out when it is behind him and for the order of drawing. Three.js bends every
   one of its corners for that. Here each bone has the box of its own corners, found once, and only those boxes are turned */
VR.boneBall = () => {
  const M = new THREE.Matrix4(), X = new THREE.Box3(), W = new THREE.Box3(), of = new WeakMap(), P = THREE.SkinnedMesh.prototype;
  const parts = g => { let L = of.get(g); if (L) return L; L = []; const p = g.attributes.position, s = g.attributes.skinIndex; for (let i = 0; i < p.count; i++) { const b = s.getX(i), x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = L[b] || (L[b] = [x, y, z, x, y, z]); if (x < q[0]) q[0] = x; else if (x > q[3]) q[3] = x; if (y < q[1]) q[1] = y; else if (y > q[4]) q[4] = y; if (z < q[2]) q[2] = z; else if (z > q[5]) q[5] = z; } of.set(g, L); return L; };
  const box = (m, out) => { const k = m.skeleton; out.makeEmpty(); parts(m.geometry).forEach((q, b) => { X.min.set(q[0], q[1], q[2]); X.max.set(q[3], q[4], q[5]); M.multiplyMatrices(k.bones[b].matrixWorld, k.boneInverses[b]).multiply(m.bindMatrix).premultiply(m.bindMatrixInverse); out.union(X.applyMatrix4(M)); }); return out; };
  P.computeBoundingBox = function () { box(this, this.boundingBox || (this.boundingBox = new THREE.Box3())); }; P.computeBoundingSphere = function () { box(this, W).getBoundingSphere(this.boundingSphere || (this.boundingSphere = new THREE.Sphere())); };
};
{ const f0 = VR.init; VR.init = c => { f0(c); VR.leanStart(); if (VR.light()) VR.boneBall(); if (VR.light()) VR.lampWanted = false; /* the lantern would hang there without lighting anything: its light is for a PC (10_patch.js) */ }; }
{ const f0 = VR.warmGame; VR.warmGame = async (g, tell) => { if (VR.light() && g.first && g.first.ready) await g.first.ready(); await f0(g, tell); if (VR.lean.on) await VR.leanAll(); }; }
{ const f0 = VR.viewStep; VR.viewStep = dt => { f0(dt); if (VR.lean.on && VR.mode === 'play') VR.leanStep(); }; }
/* The same for pictures that were painted or unpacked in the page and lie on the chip now. L: textures that nobody paints again */
VR.leanPics = L => {
  if (!VR.lean.on) return; const pr = VR.renderer.properties, done = new Set(); for (const t of L) { if (!t || !t.isTexture || !t.source || done.has(t.source)) continue; const im = t.source.data, p = pr.has && !pr.has(t) ? null : pr.get(t); if (!im || !im.width || !p || !p.__webglTexture || p.__version !== t.version || t.isRenderTargetTexture || t.isDataTexture) continue; done.add(t.source);
    const w = im.width, h = im.height; VR.lean.n++; VR.lean.bytes += w * h * 4; if (VR.lean.trap) { Object.defineProperty(t, 'needsUpdate', { configurable: true, set(v) { if (v) { VR.lean.asked.push('picture ' + (t.name || w + 'x' + h)); t.version++; t.source.needsUpdate = true; } } }); continue; } if (im.close) im.close(); t.source.data = { width: w, height: h }; }
};
{ const f0 = VR.warmGame; VR.warmGame = async (g, tell) => { await f0(g, tell); if (VR.lean.on && g.first && g.first.lean) g.first.lean(); }; }
