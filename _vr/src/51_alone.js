/* ---------- A headset that plays on its own (tiers mid and low) ----------
   No PC behind it: a slower processor, less memory, and a browser that closes a page which does not answer or takes too much.
   So the game he wants first is packed first, and with that he may go in. The other one is packed while he looks at the page or stands
   before the doors, never while he plays: each step of the packing ends in VR.breath(), and there it waits for him to come back.
   What it is measured with: test/alone.py. */
VR.later = null;   /* the game that is being packed second */
VR.order = () => { let a = VR.want || VR.q.get('first'); if (!a) try { a = localStorage.getItem('vr:first'); } catch (e) { } return a === 'kn' ? ['kn', 'fp'] : ['fp', 'kn']; };
{ const free = () => !VR.later || VR.mode === 'doors' || VR.mode === 'boot', wait = ms => new Promise(ok => { const go = () => { if (free()) ok(); else setTimeout(go, 300); }; setTimeout(go, ms); }); VR.breath = () => wait(0); VR.nap = wait; }
VR.packBoth = async () => { const [a, b] = VR.order(); if (!VR.light()) { await VR.pack('fp'); await VR.pack('kn'); return; } VR.which && VR.which(false); await VR.pack(a); VR.later = b; try { await VR.pack(b); } finally { VR.later = null; } };
/* a long maker, step by step (slowly() in build.py puts the steps in). t: { gen, done } */
VR.slowly = async (t, ...a) => { if (!VR.light()) return; const g = t.gen(...a); let r, t0 = performance.now(); for (;;) { r = g.next(); if (r.done) break; if (performance.now() - t0 > 4) { await VR.breath(); t0 = performance.now(); } } t.done = { v: r.value }; };
/* may he go in? */
VR.letIn = () => { const S = VR.state; return VR.light() && (S.fp.ok || S.kn.ok); };
{ const f0 = VR.choose; VR.choose = id => { if (VR.light() && VR.state[id].ok) try { localStorage.setItem('vr:first', id); } catch (e) { } f0(id); }; }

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
VR.leanDrop = a => {
  const L = VR.lean, G = a.vkOf || [], v = a.array; if (!v || a.version !== 0 || a.usage !== 35044) return;
  if (a.vkAs === 'position') for (const q of G) if (q.attributes.position === a) { if (!q.boundingSphere) { if (q.isInstancedBufferGeometry) return; q.computeBoundingSphere(); } if (!q.boundingBox && !q.isInstancedBufferGeometry) q.computeBoundingBox(); }
  /* whoever keeps the numbers himself, to write into them later, finds them again; only those that nobody holds are really gone */
  const none = new v.constructor(0), held = new WeakRef(v), full = L.trap ? v : null, put = x => Object.defineProperty(a, 'array', { configurable: true, enumerable: true, writable: true, value: x }); L.n++; L.bytes += v.byteLength;
  Object.defineProperty(a, 'array', { configurable: true, enumerable: true, set: put, get() { const w = held.deref(), name = (G[0] && (G[0].name || G[0].type) || '?') + '.' + a.vkAs + ' ' + a.count; if (L.trap) L.asked.push(name + ' | ' + String(new Error().stack).split('\n').slice(2, 7).map(x => x.trim().replace(/^at /, '').replace(/\(?https?:.*\/(\w+)(?:\.min)?\.js.*?:(\d+):(\d+)\)?/, '$1:$2:$3')).join(' < ')); if (w || full) { put(w || full); return w || full; } put(none); VR.fault('lean', new Error(name)); return none; } });
};
/* now: all of them in helpings, after a game has been packed. Otherwise a few in a picture, a quarter of a minute after they went up */
VR.leanAll = async () => { const L = VR.lean; let t0 = performance.now(); while (L.up.length) { VR.leanDrop(L.up.pop()); if (performance.now() - t0 > 6) { await VR.breath(); t0 = performance.now(); } } };
VR.leanStep = () => { const L = VR.lean; if (!L.up.length || VR.frameN % 30) return; const t = performance.now(); for (let n = 0; n < 3 && L.up.length && t - L.up[0].vkUp > 15000; n++) VR.leanDrop(L.up.shift()); };
{ const f0 = VR.init; VR.init = c => { f0(c); VR.leanStart(); if (VR.light()) VR.lampWanted = false; /* the lantern would hang there without lighting anything: its light is for a PC (10_patch.js) */ }; }
{ const f0 = VR.warmGame; VR.warmGame = async (g, tell) => { if (VR.light() && g.first && g.first.ready) await g.first.ready(); await f0(g, tell); if (VR.lean.on) await VR.leanAll(); }; }
{ const f0 = VR.viewStep; VR.viewStep = dt => { f0(dt); if (VR.lean.on && VR.mode === 'play') VR.leanStep(); }; }
/* The same for pictures that were painted or unpacked in the page and lie on the chip now. L: textures that nobody paints again */
VR.leanPics = L => {
  if (!VR.lean.on) return; const pr = VR.renderer.properties, done = new Set(); for (const t of L) { if (!t || !t.isTexture || !t.source || done.has(t.source)) continue; const im = t.source.data, p = pr.has && !pr.has(t) ? null : pr.get(t); if (!im || !im.width || !p || !p.__webglTexture || p.__version !== t.version || t.isRenderTargetTexture || t.isDataTexture) continue; done.add(t.source);
    const w = im.width, h = im.height; VR.lean.n++; VR.lean.bytes += w * h * 4; if (VR.lean.trap) { Object.defineProperty(t, 'needsUpdate', { configurable: true, set(v) { if (v) { VR.lean.asked.push('picture ' + (t.name || w + 'x' + h)); t.version++; t.source.needsUpdate = true; } } }); continue; } if (im.close) im.close(); t.source.data = { width: w, height: h }; }
};
{ const f0 = VR.warmGame; VR.warmGame = async (g, tell) => { await f0(g, tell); if (VR.lean.on && g.first && g.first.lean) g.first.lean(); }; }
