/* What glitters when the head moves, and does each eye get its own picture and nothing of the other's? For a real card. In the console of
   /vr/?hold=1&warm=1&room=0 after cost.js (it needs EY, BL, LOOKAT, GO); room=1 for the parlour and the chest.
     SPARK()          draws the same moment twice, the head half a point of the screen further the second time. A calm picture moves half a point with it: every
                      new point lies between its old neighbours. What does not, has jumped, and in a headset, where the head is never still, it glitters.
                      Shows a map of those points and says how many of a thousand they are. SPARK([x0, y0, x1, y1]) counts only there (left eye, 2064 x 2272).
                      2 to 3 of 1000 is good for a wood or a lit village; knitting made from the neighbours' differences (dFdx of a height) had 11.
     PDIFF()          draws the same moment with both eyes in one walk (12_pair.js) and with one walk for each eye. Above the first picture, below what differs.
                      Has to be 0.0 but for flames and what gives way by chance. It once showed half the chest hanging over into the other eye.
     CROP(x, y, w, h) that piece of the left eye's picture, point by point, as large as the window. STRIPS([[yaw, pitch], ...], x, y, w, h): the same piece from several heads.
     LATE('kn', 'god')  a test player plays a whole game (bots_page.js) and every shader that was only compiled in the middle of it is named. There should be none.
     CLEAR()          takes the maps away again.
   Not while somebody wears the headset. */
{
  const W = 2064, H = 2272, PX = 2.342 / W, shown = (w, h) => { let c = document.getElementById('calm'); if (!c) { c = document.createElement('canvas'); c.id = 'calm'; c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;width:100vw;height:100vh'; document.body.appendChild(c); } c.width = w; c.height = h; c.style.display = 'block'; return c.getContext('2d'); };
  window.CLEAR = () => { const c = document.getElementById('calm'); if (c) c.style.display = 'none'; };
  /* turns the camera a little after the game has placed it */
  window.JIT = (yaw, pitch) => { if (!vrCam.jit) { vrCam.jit = new THREE.Matrix4(); const up = THREE.PerspectiveCamera.prototype.updateMatrixWorld; vrCam.updateMatrixWorld = function (f) { up.call(this, f); this.matrixWorld.multiply(this.jit); this.matrixWorldInverse.copy(this.matrixWorld).invert(); }; } vrCam.jit.makeRotationFromEuler(new THREE.Euler(pitch, yaw, 0)); };
  const work = document.createElement('canvas'), pen = work.getContext('2d', { willReadFrequently: true }), still = () => { VR.tick(1e-5); VR.tick(1e-5); };
  const grey = () => { pen.drawImage(VR.renderer.domElement, 0, 0, W, H, 0, 0, W, H); const D = pen.getImageData(0, 0, W, H).data, L = new Uint8Array(W * H); for (let i = 0, o = 0; i < L.length; i++, o += 4) L[i] = (D[o] * 77 + D[o + 1] * 150 + D[o + 2] * 29) >> 8; return L; };
  window.SPARK = (part, step = .5, limit = 24) => {
    work.width = W; work.height = H; EY(true); JIT(0, 0); still(); const A = grey(); JIT(step * PX, step * PX * .6); still(); const B = grey(); JIT(0, 0); EY(false); VR.tick(1e-5);
    const E = new Uint8Array(W * H); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const o = j * W + i; let lo = 255, hi = 0; for (let v = -W; v <= W; v += W) for (let u = -1; u <= 1; u++) { const q = A[o + v + u]; if (q < lo) lo = q; if (q > hi) hi = q; } E[o] = Math.max(0, B[o] - hi, lo - B[o]); }
    const k = 4, w = W / k | 0, h = H / k | 0, M = new Uint8ClampedArray(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let m = 0; for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) m = Math.max(m, E[(j * k + v) * W + i * k + u]); const o = (j * w + i) * 4, z = Math.min(255, m * 4); M[o] = z; M[o + 1] = z > 120 ? (z - 120) * 1.9 : 0; M[o + 2] = z > 230 ? 255 : 0; M[o + 3] = 255; }
    shown(w, h).putImageData(new ImageData(M, w, h), 0, 0); const [x0, y0, x1, y1] = part || [8, 8, W - 8, H - 8]; let hot = 0, sum = 0; for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const e = E[j * W + i]; sum += e; if (e > limit) hot++; }
    const n = (x1 - x0) * (y1 - y0); return 'jumps: ' + (hot / n * 1000).toFixed(2) + ' of 1000, mean ' + (sum / n).toFixed(3); };
  window.PDIFF = (limit = 24) => {
    const w = 2 * W / 4, h = H / 4, one = v => { window.PAIR = v; EY(true); still(); pen.drawImage(VR.renderer.domElement, 0, 0, 2 * W, H, 0, 0, w, h); EY(false); return pen.getImageData(0, 0, w, h).data; }, was = window.PAIR; work.width = w; work.height = h; pen.imageSmoothingEnabled = false; const A = one(false), B = one(true); window.PAIR = was;
    const M = new Uint8ClampedArray(w * h * 4); let n = 0; for (let i = 0; i < M.length; i += 4) { const e = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); if (e > limit) n++; M[i] = Math.min(255, e * 4); M[i + 1] = e > 40 ? 160 : 0; M[i + 3] = 255; }
    const q = shown(w, h * 2); q.putImageData(new ImageData(new Uint8ClampedArray(B), w, h), 0, 0); q.putImageData(new ImageData(M, w, h), 0, h); return 'differs: ' + (n / w / h * 100).toFixed(2) + ' %'; };
  window.CROP = (x, y, w, h) => { const src = VR.renderer.domElement; EY(true); still(); const q = shown(innerWidth, innerHeight); q.imageSmoothingEnabled = false; q.drawImage(src, x, y, w, h, 0, 0, innerWidth, innerWidth * h / w); EY(false); VR.tick(1e-5); };
  window.STRIPS = (heads, x, y, w, h) => { const q = shown(innerWidth, innerHeight), t = innerHeight / heads.length, src = VR.renderer.domElement; EY(true); heads.forEach(([a, b], i) => { JIT(a, b); VR.tick(1e-5); q.drawImage(src, x, y, w, h, 0, i * t, innerWidth, t - 3); q.fillStyle = '#fff'; q.fillText(a + ' ' + b, 8, i * t + 14); }); JIT(0, 0); EY(false); VR.tick(1e-5); };
  window.LATE = async (what, view, every = 10) => {
    const r = VR.renderer, draw = r.render, known = new Set(r.info.programs.map(p => p.id)), late = [], slow = []; let n = 0;
    r.render = function (sc, c) { const t = performance.now(), o = draw.call(r, sc, c), ms = performance.now() - t; let fresh = 0; n++; for (const p of r.info.programs) if (!known.has(p.id)) { known.add(p.id); fresh++; const who = []; sc.traverse(x => { for (const m of [].concat(x.material || [])) { const q = r.properties.get(m); if (q && q.currentProgram === p && who.length < 3) who.push(LAB(x, m)); } }); late.push(Math.round(ms) + ' ms ' + p.type + ': ' + who.join(' + ')); } if (!fresh && ms > 9) slow.push(Math.round(ms)); return o; };
    if (!window.BOT) (0, eval)(await (await fetch('https://raw.githubusercontent.com/DDeWaide/nomadjackalope.io/vr/_vr/test/bots_page.js')).text());
    let out; try { const o = await (0, eval)('(' + String(window.BOT).replace(/HOOK\((60|15)\)/g, (_, k) => `HOOK(${Math.min(every, +k)})`) + ')')(what, view); out = o.out.slice(0, 90) + ', faults ' + o.faults.length; } catch (e) { out = 'broke: ' + e; } r.render = draw;
    return [what + ' ' + view + ', ' + n + ' pictures: ' + out, 'compiled late: ' + (late.join('; ') || 'none'), 'other pictures over 9 ms: ' + slow.length].join('\n'); };
}
