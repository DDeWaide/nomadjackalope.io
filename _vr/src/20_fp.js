/* ---------- Fliegenpilz in the chest ----------
   Runs inside the game's own function, after its sources, so every name of the game is in reach. */
VR.look.fp = { glsl: `
uniform vec3 uTint_; uniform float uExp_, uFade_, uTripV_;
vec3 vrGrade(vec3 c){ c *= uTint_ * uExp_; c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); float l = dot(c, vec3(.299, .587, .114)); c = max(mix(vec3(l), c, mix(1.06, 1.26, uTripV_)), 0.); c = mix(c, c * vec3(1.05, 1.01, .93), smoothstep(.4, .95, l) * .5); c = pow(max(c, 0.), vec3(1. / 2.2)); return mix(c, vec3(.98, .93, .85), uFade_); }`,
  uniforms: { uTint_: null, uExp_: null, uFade_: null, uTripV_: U.uTrip } };
/* the last pass of the flat game never runs here: only its numbers are used, by the grade above */
Post.size = (w, h) => { Post.w = w; Post.h = h; }; Post.render = () => { };

/* --- materials: which ones may be cut open in front of him --- */
{ const paint0 = painted; painted = (m, o = {}) => { if (o.see) m.userData.vr = Object.assign(m.userData.vr || {}, { see: true }); return paint0(m, o); }; }

/* --- static geometry in cells, so only what the chest shows is drawn --- */
const VkCell = 12, vkTiles = [];
function vkSplit(me, parent) {
  const g = me.geometry, I = g.index, P = g.attributes.position; if (!I || I.count < 1800) return false; g.computeBoundingBox(); const b = g.boundingBox, sx = b.max.x - b.min.x, sz = b.max.z - b.min.z; if (Math.max(sx, sz) < 24) return false;
  const cells = new Map(); for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), c = I.getX(i + 1), d = I.getX(i + 2), x = (P.getX(a) + P.getX(c) + P.getX(d)) / 3, z = (P.getZ(a) + P.getZ(c) + P.getZ(d)) / 3, k = Math.floor(x / VkCell) + ',' + Math.floor(z / VkCell); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(a, c, d); }
  if (cells.size < 2) return false;
  for (const l of cells.values()) { /* own small buffers per cell: the headset only reads what it draws */
    const map = new Map(), idx = new Uint32Array(l.length); let n = 0; for (let i = 0; i < l.length; i++) { let q = map.get(l[i]); if (q === undefined) map.set(l[i], q = n++); idx[i] = q; }
    const G2 = new T.BufferGeometry(); for (const nme in g.attributes) { const A = g.attributes[nme], s = A.itemSize, src = A.array, out = new src.constructor(n * s); for (const [o, q] of map) for (let e = 0; e < s; e++) out[q * s + e] = src[o * s + e]; G2.setAttribute(nme, new T.BufferAttribute(out, s, A.normalized)); }
    G2.setIndex(new T.BufferAttribute(n < 65536 ? new Uint16Array(idx) : idx, 1)); G2.computeBoundingBox(); G2.computeBoundingSphere();
    const m = new T.Mesh(G2, me.material); m.castShadow = me.castShadow; m.receiveShadow = me.receiveShadow; m.name = me.name; m.renderOrder = me.renderOrder; m.matrixAutoUpdate = false; m.position.copy(me.position); m.quaternion.copy(me.quaternion); m.scale.copy(me.scale); m.updateMatrix(); parent.add(m); vkTiles.push({ m, b: G2.boundingBox.clone().applyMatrix4(m.matrix), scene: parent });
  }
  return true;
}
{ const build0 = Batch.prototype.build; Batch.prototype.build = function (parent, o = {}) { const out = build0.call(this, parent, o); if (parent.isScene) for (const k in out) if (vkSplit(out[k], parent)) { parent.remove(out[k]); out[k].geometry.dispose(); } return out; }; }

/* Instances: the game keeps its own list; the chest draws a second one that holds only those inside the window */
const vkInst = [];
function vkMirror(src) {
  if (src.userData.vk || src.instanceMatrix.count < 12 || !src.parent.isScene) return; const g = new T.BufferGeometry(); for (const k in src.geometry.attributes) if (k !== 'aT') g.setAttribute(k, src.geometry.attributes[k]); g.index = src.geometry.index; for (const gr of src.geometry.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  const n = src.instanceMatrix.count, m = new T.InstancedMesh(g, src.material, n); m.frustumCulled = false; m.castShadow = src.castShadow; m.receiveShadow = src.receiveShadow; m.renderOrder = src.renderOrder; m.name = src.name; m.instanceMatrix.setUsage(T.DynamicDrawUsage); if (src.instanceColor) m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  const aT = src.geometry.attributes.aT; if (aT) g.setAttribute('aT', new T.InstancedBufferAttribute(new Float32Array(aT.count * aT.itemSize), aT.itemSize)); src.geometry.computeBoundingSphere(); src.userData.vk = m; src.layers.set(9); m.count = 0; src.parent.add(m); vkInst.push({ src, m, r: src.geometry.boundingSphere.radius + src.geometry.boundingSphere.center.length(), ver: -1, key: '' });
}
function vkCull(o, scene) { /* the window in world units, turned with it. The margin lets shadows fall in from outside */
  const S = o.s, hx = WIN.x * S, hz = WIN.z * S, c = Math.cos(o.yaw), s = Math.sin(o.yaw), M = scene === forest.scene ? 5 : 1;
  for (const t of vkTiles) if (t.scene === scene) { const b = t.b, cx = (b.min.x + b.max.x) / 2 - o.x, cz = (b.min.z + b.max.z) / 2 - o.z, ex = (b.max.x - b.min.x) / 2, ez = (b.max.z - b.min.z) / 2, lx = cx * c - cz * s, lz = cx * s + cz * c, rx = ex * Math.abs(c) + ez * Math.abs(s), rz = ex * Math.abs(s) + ez * Math.abs(c); t.m.visible = Math.abs(lx) < hx + rx + (t.m.castShadow ? M : 0) && Math.abs(lz) < hz + rz + (t.m.castShadow ? M : 0); }
  const key = [o.x, o.z, o.yaw * 20, S].map(v => Math.round(v * 2)).join();
  for (const t of vkInst) { const a = t.src; if (a.parent && a.parent !== t.m.parent) a.parent.add(t.m); let p = a.parent, on = a.visible; while (p && on && p !== scene) { on = p.visible; p = p.parent; } t.m.visible = on && p === scene; if (!t.m.visible) continue; const aT = a.geometry.attributes.aT, ver = a.instanceMatrix.version + (aT ? aT.version * 1e4 : 0) + (a.instanceColor ? a.instanceColor.version * 1e7 : 0) + a.count * 1e9; if (t.key === key && t.ver === ver) continue; t.key = key; t.ver = ver;
    const A = a.instanceMatrix.array, B = t.m.instanceMatrix.array, C = a.instanceColor && a.instanceColor.array, D = C && t.m.instanceColor.array, bT = aT && t.m.geometry.attributes.aT.array, q = aT ? aT.itemSize : 0; let n = 0;
    for (let i = 0; i < a.count; i++) { const j = i * 16, k = Math.max(Math.abs(A[j]) + Math.abs(A[j + 1]) + Math.abs(A[j + 2]), Math.abs(A[j + 4]) + Math.abs(A[j + 5]) + Math.abs(A[j + 6])), r = t.r * k + (a.castShadow ? M : 0); if (k < 1e-4) continue; const x = A[j + 12] - o.x, z = A[j + 14] - o.z; if (Math.abs(x * c - z * s) > hx + r || Math.abs(x * s + z * c) > hz + r) continue; const e = n * 16; for (let f = 0; f < 16; f++) B[e + f] = A[j + f]; if (C) { D[n * 3] = C[i * 3]; D[n * 3 + 1] = C[i * 3 + 1]; D[n * 3 + 2] = C[i * 3 + 2]; } for (let f = 0; f < q; f++) bT[n * q + f] = aT.array[i * q + f]; n++; }
    t.m.count = n; t.m.instanceMatrix.needsUpdate = true; if (C) t.m.instanceColor.needsUpdate = true; if (aT) t.m.geometry.attributes.aT.needsUpdate = true; }
}

/* --- the sky: the lid is a window into it. The direction is taken from each eye, so the stars are as far away as stars are --- */
let vkSky = null; const vkHaze = { value: new T.Color() };
function vkMakeSky() {
  forest.scene.traverse(m => { if (m.material === Sky.mat) m.visible = false; }); village.scene.traverse(m => { if (m.material === Sky.mat) m.visible = false; });
  const f = Sky.mat.fragmentShader.replace(/gl_FragColor = vec4\(c, 1\.\);/, 'c *= uSkyL; c = mix(c, uHazeS, (1. - smoothstep(-.06, .20, vS.y)) * uHazeK); gl_FragColor = vec4(c, 1.);');
  vkSky = new T.ShaderMaterial({ uniforms: Object.assign({}, Sky.u, { uHazeS: vkHaze, uHazeK: { value: 1 }, uUp: { value: .46 }, uSkyL: { value: 1 } }), vertexShader: 'uniform float uUp; attribute vec3 aOpen; varying vec3 d, vS; void main(){ vS = aOpen; vec4 w = modelMatrix * vec4(position, 1.); d = w.xyz - cameraPosition; d.y += uUp * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying vec3 vS; uniform vec3 uHazeS; uniform float uHazeK, uSkyL;\n' + f }); vkSky.userData.vr = { cut: false }; vkSky.name = 'sky';
}

/* --- pointing at things: the same list of things the flat game offers a click, measured from the pointer's ray --- */
const vkO = V(), vkD = V(), vkP = V(), vkN = V();
function vkNear(ray, x, y0, y1, z) { /* how far the ray passes from an upright thing, in units */
  let b = 1e9; for (let i = 0; i <= 3; i++) { vkP.set(x, mix(y0, y1, i / 3), z).sub(ray.o); const t = vkP.dot(ray.d); if (t < 0) continue; vkN.copy(ray.d).multiplyScalar(t); b = Math.min(b, vkP.distanceTo(vkN)); } return b;
}
function vkPickThing(ray) {
  let b = null, bs = 1; const see = (k, o, X, Z, y0, y1, r, w = 1) => { const s = vkNear(ray, X, y0, y1, Z) / r * w; if (s < bs) { bs = s; b = { k, o, x: X, z: Z }; } };
  if (G.ready) see('climb', 0, STOCKS.x, STOCKS.z, .4, 2, 2.4, .5); for (const s of shrooms) if (s.st === 'up') { const h = lift(s.x, s.z); see('mush', s, s.x, s.z, h, h + 1, 1.15, .7); } for (const q of finds) if (q.st === 'lie') see('find', q, q.x, q.z, q.m.position.y, q.m.position.y + .4, 1.1, .7); if (wanted()) for (const d of DEER.list) if (d.st === 'graze' && !d.gone) see('deer', d, d.x, d.z, d.y + .3, d.y + 1.6, 1.4, .8); if (!G.parked) for (const t of forest.trees) if (!t.st) see('tree', t, t.x, t.z, t.y, t.y + 2.6 * t.s, 1.0); return b;
}
function vkGround(ray) { const o = ray.o, d = ray.d; if (d.y > -.02) return null; let h = K.y; for (let i = 0; i < 3; i++) { const t = (h - o.y) / d.y; h = groundH(o.x + d.x * t, o.z + d.z * t); } const t = (h - o.y) / d.y; return [o.x + d.x * t, o.z + d.z * t]; }
function vkTap(ray) { /* tap() of the flat game with a ray in place of a screen point */
  if (G.mode === 'fly') { drop(); return; } if (G.mode !== 'play') return; if (K.act && K.act.k === 'chop') { beat(); const q = vkPickThing(ray); if (!q || (q.k === 'tree' && q.o === K.act.tree)) return; }
  const q = vkPickThing(ray); if (q) { send(q); mark(q.x, q.z, 0xffd766); return; } const g = vkGround(ray); if (g) { const l = Math.hypot(...g), e = EDGE - .5; if (l > e) { g[0] *= e / l; g[1] *= e / l; } send({ k: 'spot', x: g[0], z: g[1] }); mark(g[0], g[1], 0xfff3dc); }
}
/* hints name the hands he has now, not a finger or a mouse */
{ const hint0 = hint, W = { first: 'Point at a tree and pull the trigger. He will go and fell it.', creep: 'Hold a grip to creep while their heads are down. Let go when they look up.', edge: 'Close enough. Hold a grip to creep, and let go when they look up.', beat: 'Pull again just as the axe lands: one clean stroke does the work of two.', fly: 'The stick steers. Pull the trigger when the ring turns gold.' }; hint = (t, key, dur) => hint0(VR.xr && W[key] || t, key, dur); }
/* the wand and the thumb feel what he does */
{ const play0 = Snd.play.bind(Snd), feel = { chop: [.6, 38], crack: [.9, 90], crash: [1, 190], log: [.35, 30], hammer: [.55, 45], pop: [.25, 30], find: [.4, 50], stage: [.8, 260], pick: [.3, 25], munch: [.35, 60], rope: [.5, 60], got: [.5, 70], riser: [.45, 500], drop: [.35, 30], chime: [.8, 60], miss: [.2, 80], bigbell: [.7, 260], bells: [.18, 50], swing: [.15, 20] }; Snd.play = (n, o) => { const f = feel[n]; if (f && VR.mode === 'play') VR.buzz(f[0], f[1]); return play0(n, o); }; }

/* --- the adapter --- */
let vkReady = 0, vkYaw = null, vkZoom = 0, vkStage = 0; const vkNo = { n: 0, of: 0 }, vkFwd = V(); const vkTxt = id => { const e = $(id), f = e.firstChild; return f ? f.textContent : ''; };
const vkCount = { wood: { n: 0, of: 8, plus: 0, done: false }, deer: { n: 0, of: 8, plus: 0, done: false }, gift: { n: 0, of: 12, plus: 0, done: false }, mush: { n: 0, of: 12, plus: 0, done: false } };
return {
  id: 'fp', title: 'Fliegenpilz',
  async load(tell) {
    await boot(); if (!G.ok) throw new Error($('loadmsg').textContent || 'Fliegenpilz did not start');
    const f = Post.fin.uniforms, L = VR.look.fp.uniforms; L.uTint_ = f.uTint; L.uExp_ = f.uExp; L.uFade_ = f.uFade;
    vkMakeSky(); for (const s of [forest.scene, village.scene]) { const list = []; s.traverse(m => { if (m.isInstancedMesh) list.push(m); }); list.forEach(vkMirror); }
    hero.visible = false; vkReady = 1; tell && tell(1);
  },
  G, K, F, In, U, TUNE, Snd, Lq, forest, village, course, get scn() { return scene; }, get saved() { return saved; },
  /* for the tests only: the same shortcuts the flat game's test page has */
  test: { run: n => { for (let i = 0; i < n; i++) { step(.033); } }, trip(t) { G.mush = Math.round(t * 12); G.trip = G.tripT = t; }, win(w) { G.wood = Math.round(w * 56); G.deer = Math.round(w * 8); G.winter = w; G.pile = G.wood; if (w > .2) G.sled = true; }, at(x, z) { K.x = x; K.z = z; K.vx = K.vz = 0; K.trail = []; G.snap = 1; }, startFlight: () => startFlight(), launch: () => launch(), eval: c => VR.q.get('hold') ? eval(c) : 0 },
  start(fresh) { if (G.mode === 'pause') { G.mode = pausedFrom; } if (G.mode !== 'title') { reset(); G.mode = 'title'; $('end').hidden = true; } if (fresh) { clearSave(); saved = null; } else if (!saved) saved = load(); begin(); vkYaw = null; vkStage = Math.min(4, G.mush / 3 | 0); },
  step(dt) { step(dt); draw(dt); if (VR.frameN % 600 === 0) save(); U.uBend.value.set(0, 0); U.uSeen.value.z = 0; const eh = VR.eyeH || 1700; for (const s of [flakes, leaves, flakesF]) s.material.uniforms.uPx.value = eh; vkSky.uniforms.uSkyL.value = scene === forest.scene ? mix(.46, 1, sstep(.3, .8, U.uSnow.value)) : 1; shafts.material.uniforms.uK.value *= .55; const st = Math.min(4, G.mush / 3 | 0); if (st > vkStage) vkZoom = 3.4; vkStage = st; vkZoom = Math.max(0, vkZoom - dt); },
  scene: () => scene, sun: () => scene === forest.scene ? sun : null, sky: () => vkSky,
  input(i) {
    if (G.mode === 'play') { const m = Math.hypot(i.mx, i.mz); In.x = i.mx; In.z = i.mz; In.creep = !!i.act2Held && m > .05; if (i.act2Held && m < .05 && i.act2) { const d = nearHerd(); if (d) send({ k: 'stalk', o: d, x: d.x, z: d.z }); } if (!i.act2Held && !i.actHeld && In.go && In.go.k === 'stalk') letGo(); if (i.pick) vkTap(i.ray); else if (i.act) { In.axe = 1; press(); } if (!i.actHeld) In.axe = 0; }
    else if (G.mode === 'fly') { In.x = i.mx; In.z = 0; if (Math.abs(i.mx) > .08) F.want = null; else if (i.ray && !VR.stickUsed) { const c = course.at(F.s + 8), t = (c.y * .3 - i.ray.o.y) / i.ray.d.y, x = i.ray.o.x + i.ray.d.x * t - c.x, z = i.ray.o.z + i.ray.d.z * t - c.z; F.want = clamp(x * c.rx + z * c.rz, -TUNE.latMax, TUNE.latMax); } if (Math.abs(i.mx) > .08) VR.stickUsed = 1; if (i.act || i.pick || i.act2) press(); }
    else { In.x = In.z = 0; In.axe = 0; }
  },
  view(o) {
    const a = 1 - Math.exp(-3 * .014);
    if (scene === forest.scene) {
      if (G.mode === 'launch') { const s = sleigh.root.position, k = sstep(1.5, 6.5, Lq.t); o.s = mix(18, 34, k); o.x = mix(cam.t.x, s.x, sstep(0, 1.6, Lq.t)); o.z = mix(cam.t.z - .6, s.z - 5, sstep(0, 1.6, Lq.t)); o.y = Math.max(0, s.y - .42 * o.s); }
      else { o.x = cam.t.x; o.z = cam.t.z - .6; o.y = groundH(K.x, K.z) * .5; const z = sstep(0, .7, vkZoom) * sstep(3.4, 2.9, vkZoom); o.s = mix(18, 11, z); if (z > .01) { o.x = mix(o.x, K.x, z); o.z = mix(o.z, K.z - .8, z); } } o.yaw = 0;
    } else if (G.mode === 'moon') { const f = Mn.sh ? V(Mn.dir.x, 0, Mn.dir.z).normalize() : V(Math.sin(Mn.rot), 0, Math.cos(Mn.rot)); if (Mn.sh) { o.s = 28; o.x = Mn.c.x + f.x * 32; o.z = Mn.c.z + f.z * 32; o.y = Mn.c.y - 14.5; o.yaw = Math.atan2(-f.x, -f.z); if (!Mn.vk) { Mn.vk = 1; o.snap = 1; } } else { Mn.vk = 0; const s = sleigh.root.position; o.s = mix(46, 32, sstep(0, 4, Mn.t)); o.x = s.x + f.x * 6; o.z = s.z + f.z * 6; o.y = s.y - .46 * o.s; o.yaw = Math.atan2(-f.x, -f.z); } vkYaw = o.yaw; }
    else { const p = course.at(F.s - 6), x0 = p.x, z0 = p.z, q = course.at(F.s + 30); vkFwd.set(q.x - x0, 0, q.z - z0).normalize(); const y = Math.atan2(-vkFwd.x, -vkFwd.z); if (vkYaw === null) vkYaw = y; let d = y - vkYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); vkYaw += d * a; const c = course.at(F.s + 9); o.s = 46; o.x = c.x + c.rx * F.lat * .25; o.z = c.z + c.rz * F.lat * .25; o.y = Math.max(0, F.alt * .75); o.yaw = vkYaw; }
    o.dim = 0; vkCull(o, scene); vkHaze.value.copy(U.uHaze.value); VR.u.vrHaze.value.set(U.uHaze.value.r, U.uHaze.value.g, U.uHaze.value.b, .9);
    if (G.mode === 'play') VR.u.vrHero.value.set(K.x, K.y + 1, K.z, 2.1); else VR.u.vrHero.value.w = 0;
  },
  hud() {
    const c = vkCount, q = todo(), s = G.sled ? Math.max(0, G.wood - TUNE.sledLogs) : G.wood, W = G.sled ? TUNE.sleighLogs : TUNE.sledLogs, st = Math.min(4, G.mush / 3 | 0), play = G.mode === 'play', t = play ? target() : null, cx = play ? context() : '', watch = cx === 'creep' && G.herd && G.herd.st === 'look'; let tag = null;
    c.wood.n = Math.min(s, W); c.wood.of = W; c.wood.plus = K.carry || 0; c.wood.done = !q.wood && !!G.sled; c.deer.n = Math.min(G.deer, 8); c.deer.plus = K.lead.length; c.deer.done = !q.deer; c.gift.n = G.toys; c.gift.of = TUNE.giftNeed; c.gift.done = !q.gift; c.mush.n = Math.min(TUNE.mushNeed, G.mush); c.mush.of = TUNE.mushNeed; c.mush.done = !q.mush;
    if (t) tag = { x: t.x, y: t.y, z: t.z, text: NAMES[t.k] || 'Pick' }; else if (play && cx === 'creep') tag = { x: K.x, y: K.y + 2.5, z: K.z, text: watch ? 'Stand still' : 'Creep: hold grip', warn: watch }; else if (play && !K.act && cx === 'chop') { const tr = nearestTree(1.75); if (tr) tag = { x: tr.x, y: tr.y + 1.9, z: tr.z, text: 'Chop' }; }
    let eye = null; const gr = G.herd; if (play && gr) { let x = 0, z = 0, n = 0, y = 0; for (const d of gr.d) if (d.st === 'graze') { x += d.x; z += d.z; y = Math.max(y, d.y); n++; } if (n) eye = { x: x / n, y: y + 3, z: z / n, n: gr.notice, st: gr.notice > .12 ? 'bad' : gr.st === 'look' ? 'look' : gr.t < .7 ? 'soon' : 'safe' }; }
    const points = []; if (play) { let b = 1e9, dp = null, gp = null; if (G.deer + K.lead.length < TUNE.deerNeeded) for (const d of DEER.list) if (d.st === 'graze' || d.st === 'bolt') { const l = Math.hypot(d.x - K.x, d.z - K.z); if (l < b) { b = l; dp = d; } } b = 1e9; if (G.sled && G.wood >= WOOD_ALL && !K.lead.length && G.toys < TUNE.giftNeed) for (const f of finds) if (f.st === 'lie') { const l = Math.hypot(f.x - K.x, f.z - K.z); if (l < b) { b = l; gp = f; } } if (Math.hypot(K.x, K.z) > 12.5) points.push({ x: 0, y: 0, z: 0, icon: 'fp-camp', sel: '#pCamp .ic', col: '#f3c566' }); if (dp) points.push({ x: dp.x, y: 0, z: dp.z, icon: 'fp-pdeer', sel: '#pDeer .ic', col: '#e9d2a6' }); if (gp) points.push({ x: gp.x, y: 0, z: gp.z, icon: 'fp-pgift', sel: '#pGift .ic', col: '#ff6a4a' }); }
    let ring = null; const A = K.act; if (play && A && A.k === 'chop' && A.tree) { const tr = A.tree, at = TUNE.chopTime * .56; ring = { x: tr.x + (K.x - tr.x) * .34, y: K.y + .95, z: tr.z + (K.z - tr.z) * .34, u: clamp(1 - A.t / at), good: !!A.sweet, on: A.sweet ? Math.max(0, 1 - (A.t - at) * 4) : A.t < at + .13 ? .95 : 0 }; }
    const say = $('say').classList.contains('on') && (play || G.mode === 'launch' || G.mode === 'fly' || G.mode === 'moon') ? [vkTxt('say'), $('say').children.length ? $('say').children[0].textContent : ''] : null;
    return { mode: G.mode, wood: c.wood, deer: c.deer, gift: c.gift, mush: c.mush, stage: G.mode === 'fly' || G.mode === 'moon' ? 'The Flying Reindeer' : STAGE_NAMES[st], pips: Math.min(12, G.mush), day: hud.day || 1, goal: G.mode === 'fly' ? (F.hot ? 'Now!' : 'Drop a present down every chimney') : hud.goal || '', lit: village.lit, fly: F.p || 0, say, hint: $('hint').classList.contains('on') ? $('hint').textContent : '', tag, eye, points, ring, k: Post.fin.uniforms.uK.value, trip: G.trip, night: G.winter,
      end: G.mode === 'end' ? { title: $('eTitle').textContent, text: $('eText').textContent, lines: [`${$('eC').textContent} chimneys`, `${$('eT').textContent} presents, ${$('eM').textContent} mushrooms, ${$('eA').textContent}`] } : null };
  },
  pause(on) { if ((G.mode === 'pause') !== on) pause(); }, sound(on) { if (Snd.on !== on) sound(); return Snd.on; }, gentle(on) { if (on !== undefined) setGentle(on); return G.gentle; }, quit() { save(); if (G.mode === 'pause') pause(); const s = load(); saved = null; reset(); saved = s; G.mode = 'title'; if (Snd.ctx) Snd.ctx.suspend(); },
};
