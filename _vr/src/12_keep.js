/* ---------- Shadows of what stands still are kept ----------
   In the forest some two hundred things throw a shadow, 750,000 triangles, and nearly all of them stand where they stood in the last
   picture. Drawing them again every time took a millisecond and a half of the thirteen there are. So this file keeps a shadow picture
   of the still things. In each picture it is copied under the shadows of those that move, and only these are drawn.
   Nobody has to say what is still: every caster is watched (its place, its crowd, seen or not), and whoever keeps quiet for a moment
   joins. When something still changes, or the sun's picture moves on with the player, the kept picture is made anew beside the old one,
   a third of it in each frame, so that no single frame has to pay for all of it. For a PC, and for games that ask for it
   (keepShade). ?keep=0 turns it off. */
const keep = VR.keep = { on: true, sc: null, light: null, rec: new Map(), all: [], rt: [null, null], snap: null, job: null, redo: false, at: 0, view: null, jobs: 0 };
const KEEP_PARTS = 3; VR.startKeep = () => { keep.on = VR.q.get('keep') !== '0'; };
const keepSees = (o, sc, c) => { if (!o.visible || !o.layers.test(c.layers)) return false; for (let p = o.parent; p; p = p.parent) { if (p === sc) return true; if (!p.visible) return false; } return false; };
/* has this one changed since the last picture? */
const keepSame = (q, o, sc, c) => {
  const v = keepSees(o, sc, c), a = o.isInstancedMesh ? o.instanceMatrix.version : 0, n = o.isInstancedMesh ? o.count : 0, g = o.geometry, b = g.attributes.position.version, e = o.matrixWorld.elements, m = q.m; if (!v && !q.v) return true;
  let same = v === q.v && a === q.a && n === q.n && g === q.g && b === q.b; if (same) for (let i = 0; i < 15; i++) if (e[i] !== m[i]) { same = false; break; }
  if (!same) { q.v = v; q.a = a; q.n = n; q.g = g; q.b = b; for (let i = 0; i < 15; i++) m[i] = e[i]; } return same;
};
/* everybody who throws a shadow. The kept picture is drawn from stand-ins without children, so that nobody brings his arms and legs along */
const keepGather = (sc, c) => {
  const seenNow = new Set(); sc.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || Array.isArray(o.material)) return; const q = keep.rec.get(o); if (!q && !o.castShadow) return; seenNow.add(o); if (!q) { const w = { m: new Float64Array(15), v: false, a: -1, n: -1, g: null, b: 0, heat: 0, calm: 0, still: false, join: false, ghost: Object.create(o, { children: { value: [] }, castShadow: { value: true, writable: true } }) }; keepSame(w, o, sc, c); keep.rec.set(o, w); } });
  for (const [o, q] of keep.rec) if (!seenNow.has(o)) { if (q.still) { o.castShadow = true; keep.redo = true; } keep.rec.delete(o); } keep.all = [...keep.rec];
};
const keepDrop = () => { for (const [o, q] of keep.rec) if (q.still) o.castShadow = true; keep.rec.clear(); keep.all = []; keep.snap = keep.job = keep.view = null; keep.redo = false; keep.sc = keep.light = null; };
const keepMap = (i, w, h) => { let t = keep.rt[i]; if (t && t.width === w) return t; if (t) t.dispose(); const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; return keep.rt[i] = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: d }); };
/* where the sun and its picture stand, as one short number after the other */
const keepAt = l => { const a = l.matrixWorld.elements, b = l.target.matrixWorld.elements, p = l.shadow.camera.projectionMatrix.elements; return [a[12], a[13], a[14], b[12], b[13], b[14], p[0], p[5], p[10], p[14]]; };
/* the sun sinks very slowly through the weeks: a finger's breadth, seen from thirty steps, is not worth a new picture */
const keepNear = (a, b) => { for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > (i < 6 ? .02 : 1e-4)) return false; return true; };
const _kp = new M4();
VR.keepDraw = (draw, lights, sc, c) => {
  const K = keep, r = VR.renderer, sm = r.shadowMap, l = lights[0], g = VR.cur, can = K.on && VR.eyes && VR.shadeHW && !VR.thin && sm.needsUpdate && lights.length === 1 && l.isDirectionalLight && l.shadow.map && g && g.keepShade && VR.tier.id === 'high' && VR.stage;
  if (!can) { if (K.sc && !VR.thin && sm.needsUpdate) keepDrop(); draw(lights, sc, c); return; }
  const s = l.shadow, main = s.map, n = VR.frameN; if (K.sc !== sc || K.light !== l) { keepDrop(); K.sc = sc; K.light = l; K.at = n + 26; keepGather(sc, c); } else if (n % 60 === 0) keepGather(sc, c);
  if (!s.vrOwn) { s.vrOwn = 1; const um = s.updateMatrices; s.updateMatrices = function (q, i) { return um.call(this, keep.view && q === keep.light ? keep.view : q, i); }; }
  /* who moved, who has come to rest: a third of them is asked in each picture */
  const A = K.all; for (let i = n % 3; i < A.length; i += 3) { const o = A[i][0], q = A[i][1], same = keepSame(q, o, sc, c); q.heat = q.heat * .885 + (same ? 0 : 1); if (q.still) { if (!same) { K.redo = true; if (q.heat > 1.7) { q.still = false; o.castShadow = true; } } } else if (!same) { q.calm = 0; q.join = false; } else q.calm++; }
  if (n >= K.at && n % 3 === 0) { let some = false; for (let i = 0; i < A.length; i++) { const q = A[i][1]; if (!q.still && !q.join && q.v && q.calm > 8 && q.heat < .4) q.join = some = true; } if (some) { K.at = n + 72; K.redo = true; } }
  /* a new picture of the still ones? */
  const here = keepAt(l);
  if (!K.job && (K.redo || (K.snap && !keepNear(here, K.snap.at)))) {
    K.redo = false; const L = []; for (const [o, q] of K.rec) if ((q.still || q.join) && q.v) L.push([o, q]);
    if (!L.length) K.snap = null; else { const cost = e => { const G = e[0].geometry; return 8 + (G.index ? G.index.count : G.attributes.position.count) / 3 * (e[0].isInstancedMesh ? e[0].count : 1) / 2500; }; const parts = Array.from({ length: KEEP_PARTS }, () => ({ sum: 0, list: [] })); L.map(e => [cost(e), e]).sort((a, b) => b[0] - a[0]).forEach(([w, e]) => { const p = parts.reduce((a, b) => b.sum < a.sum ? b : a); p.sum += w; delete e[1].ghost.boundingSphere; p.list.push(e[1].ghost); }); K.job = { at: here, matrixWorld: l.matrixWorld.clone(), target: { matrixWorld: l.target.matrixWorld.clone() }, proj: s.camera.projectionMatrix.clone(), L, parts, i: 0 }; }
  }
  const clear0 = r.clear, P = s.camera.projectionMatrix; _kp.copy(P);
  if (K.job) {
    const J = K.job, first = !J.i; s.map = keepMap(1, main.width, main.height); K.view = J; P.copy(J.proj); if (!first) r.clear = () => { };
    try { draw(lights, { visible: true, layers: sc.layers, children: J.parts[J.i].list }, c); } finally { r.clear = clear0; s.map = main; K.view = null; P.copy(_kp); }
    if (++J.i >= J.parts.length) { K.rt.reverse(); K.snap = J; K.job = null; K.jobs++; for (const [o, q] of J.L) if (q.join || q.still) { q.join = false; q.still = true; o.castShadow = false; } }
    sm.needsUpdate = true;
  }
  /* the kept picture below, and those that move on top of it, seen by the same sun */
  if (K.snap) { const J = K.snap, gl = VR.gl; K.view = J; P.copy(J.proj); r.clear = () => { const f = t => r.properties.get(t).__webglFramebuffer; r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, f(K.rt[0])); gl.blitFramebuffer(0, 0, main.width, main.height, 0, 0, main.width, main.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST); r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, f(main)); }; }
  try { draw(lights, sc, c); } finally { r.clear = clear0; K.view = null; P.copy(_kp); }
};
