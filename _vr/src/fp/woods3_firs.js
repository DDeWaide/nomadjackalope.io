/* ---------- The firs of the forest: real boughs under real snow ----------
   The flat game's firs are cards with holes, and its snow is those cards painted white. Here the shapes of 17_firs.js stand in their places, as
   high and as wide as before. The game keeps its own lists (where each tree stands, shakes, falls and shrinks); they are only read. When he has
   gone a step, turned his head a little or a tree has moved, they are sorted anew into three crowds: close by with every sprig, a few steps off,
   and far. What lies behind him is left out, and the nearest come first, so that little is painted twice. From one crowd to the next a tree
   changes grain by grain. The cushions grow with the winter, and a tree that is struck lets go of some of them. PC only (tier high). */
const vkF3 = { made: false, on: false, crowds: null, src: [], big: null, shade: null, u: { uFirT: { value: null }, uFirB: { value: null }, uFirE: { value: new T.Vector4(0, 0, 0, 0) }, uFirL: { value: new T.Vector4(5.4, 6.6, 13.5, 16) } } };
{
  const F = vkF3, UF = F.u, rich = () => VR.tier.id === 'high', H0 = 5.8, W0 = .29, SHAPE = { h: H0, w: W0, rows: 17, full: 7, seed: 3 };
  /* height and width of the game's kinds against that shape */
  const KIND = { sprA: [5.8, .29], sprB: [4.6, .34], keep: [4, .37], giant: [10.5, .27], small: [1.5, .4] }; for (const k in KIND) { const [h, w] = KIND[k]; KIND[k] = [h / H0, h * w / (H0 * W0)]; }
  const BIG = BIGTREE.h / H0;

  /* --- how it is painted --- */
  /* aI: its own number, how freely its boughs differ from the shape, how much has been shaken off, 1 if it carries candles at its tips (2: and has no far shape) */
  const HEAD = 'attribute vec3 aC; attribute vec4 aB, aD, aI; varying vec3 vDy; varying vec2 vFd; uniform vec4 uFirE, uFirL;';
  /* every tree turns, stretches and lifts its boughs a little differently; under snow they hang lower */
  const bend = (snow, lod) => `float hb_ = fract(aB.y * 7.31 + aI.x * 13.7), hd_ = fract(hb_ * 5.7); vDy = aD.rgb * aD.rgb * 2.; vec3 fi_ = instanceMatrix[3].xyz; float sc_ = length(instanceMatrix[1].xyz);
{ vec3 de_ = uFirE.xyz - fi_; de_.y = max(de_.y - 4.35 * sc_, 0.); float ds_ = length(de_) / max(sc_, .001), n2_ = 1. - smoothstep(uFirL.x, uFirL.y, ds_), f0_ = smoothstep(uFirL.z, uFirL.w, ds_) * step(aI.w, 1.5); vFd = ${['vec2(0., f0_)', 'vec2(max(n2_, f0_), 1.)', 'vec2(0., n2_)'][lod]}; }
{ float ln_ = 1. + (hb_ - .55) * .34 * aI.y, tw_ = (hd_ - .5) * .46 * aI.y, k1_ = cos(tw_), k2_ = sin(tw_);
${snow ? 'float g_ = smoothstep(aB.z, aB.z + .62, uSnow * 1.06) * (1. - min(aI.w, 1.) * smoothstep(.80, .90, aB.w)), of_ = smoothstep(hd_ * .86, hd_ * .86 + .14, aI.z); g_ *= 1. - smoothstep(.75, 1., of_); if (g_ < .012) transformed = aC = vec3(0., aB.x, 0.); transformed = mix(aC, transformed, g_); transformed.y -= of_ * of_ * 1.5;' : ''}
transformed.xz *= ln_; transformed.y = aB.x + (transformed.y - aB.x) * mix(1., ln_, .7); transformed.y += dot(transformed.xz, transformed.xz) * (1. - uSnow * (1. - .5 * aI.z)) * .055 * aI.y; transformed.xz = vec2(transformed.x * k1_ - transformed.z * k2_, transformed.x * k2_ + transformed.z * k1_); }`.replace(/aC/g, snow ? 'cc_' : 'aC').replace('{ float ln_', snow ? '{ vec3 cc_ = aC; float ln_' : '{ float ln_');
  const FHEAD = 'varying vec3 vDy; varying vec2 vFd; uniform float uNearF;', SIFT = '{ if (vFd.x > .001 || vFd.y < .999) { float ig_ = ign(gl_FragCoord.xy); if (ig_ < vFd.x || ig_ >= vFd.y) discard; } }';
  /* what hangs right before his eyes gives way, so that he can stand under a fir and see its trunk */
  const NEAR = 'if (uNearF > .5) { vec3 ne_ = vWP - cameraPosition; cov_ *= max(smoothstep(1.05, 1.85, length(ne_)), smoothstep(-.80, -1.20, ne_.y)); if (cov_ < .02) discard; }';
  function f3mats() {
    UF.uFirT.value = VR.firs.tile(); UF.uFirB.value = VR.firs.sprig(); const lam = o => new T.MeshLambertMaterial(o), far = { uniforms: UF, see: 1, sway: 1 }, NV = ' varying vec2 vNu; varying float vOu;', M_ = F.mats = {};
    /* teeth of needles, a few steps off and far */
    const teeth = lod => painted(lam({ side: T.DoubleSide }), { ...far, rim: .10, trans: .30, vHead: HEAD + NV, fHead: FHEAD + NV + ' uniform sampler2D uFirT;', vBody: bend(0, lod) + ' vNu = uv; vOu = aB.w;',
      fColor: `${SIFT} ${lod ? NEAR : ''} { float t_ = ${lod ? 'texture2D(uFirT, vNu * 1.7).r' : '.45'}, up_ = gl_FrontFacing ? 1. : 0.; diffuseColor.rgb = vDy * mix(.40, 2.0, t_) * mix(.45, 1.1, up_); snow_ = up_ * smoothstep(.02, .30, uSnow) * (.16 + .5 * smoothstep(.35, .75, t_)) * smoothstep(.25, .9, vOu + t_ * .3) * .55; }`, fNormal: 'normal = normalize(vNormal);' });
    M_.n0 = teeth(0); M_.n1 = teeth(1);
    /* close by: the brushes. The only thing with holes, and no wider than a needle is long */
    M_.n2 = painted(lam({ side: T.DoubleSide }), { ...far, leafy: 1, rim: .10, trans: .30, vHead: HEAD + NV, fHead: FHEAD.replace(' uniform float uNearF;', '') + NV + ' uniform sampler2D uFirB;', vBody: bend(0, 2) + ' vNu = uv; vOu = aB.w;',
      fColor: `${SIFT} { vec4 t_ = texture2D(uFirB, vNu); float a_ = (t_.a - .40) / max(fwidth(t_.a), .0001) + .5; if (a_ <= .02) discard; cov_ *= clamp(a_, 0., 1.); float l_ = t_.r / max(t_.a, .2), up_ = clamp(normalize(vWN).y * .6 + .55, 0., 1.); diffuseColor.rgb = vDy * mix(.25, 2.1, l_); snow_ = smoothstep(.02, .30, uSnow) * smoothstep(.45, .95, l_) * up_ * .30; }`, fNormal: 'normal = normalize(vNormal);' });
    /* snow. Close by it has a grain, and here and there a crystal that flashes as the head moves */
    const snow = lod => painted(lam({}), { ...far, rim: .16, tint: .2, vHead: HEAD, fHead: FHEAD, vBody: bend(1, lod),
      fColor: lod ? `${SIFT} ${NEAR} { float n1_ = texture2D(uNoise, vWP.xz * .9 + vWP.y * .7).g, n2_ = texture2D(uNoise, vWP.xz * 3.1 - vWP.y * 2.3).b; diffuseColor.rgb = vDy * (.86 + .18 * n1_ + .12 * n2_); }` : `${SIFT} diffuseColor.rgb = vDy * .98;`,
      ...(lod ? { fNormal: '{ vec2 q1_ = texture2D(uNoise, vWP.xz * .83 + vWP.y * vec2(.61, -.37)).gb - .5, q2_ = texture2D(uNoise, vWP.xz * 3.7 + vWP.y * vec2(-2.9, 2.3)).gb - .5; normal = normalize(normal + mat3(viewMatrix) * vec3(q1_.x * .55 + q2_.x * .42, 0., q1_.y * .55 + q2_.y * .42)); }' } : {}) });
    M_.s0 = snow(0); M_.s1 = snow(1); M_.s2 = snow(2); for (const k in M_) { M_[k].name = 'fir ' + k; M_[k].alphaToCoverage = k[1] !== '0'; }
  }

  /* --- the game plants its forest as always; its dice fall as they always did. Only what holds the candles moves to the tips of the new boughs --- */
  let busy = false, geos = null, bigG = null;
  const tipsOf = kind => { const [h, w] = KIND[kind]; return geos[1].boughs.map(b => { const p = VR.firs.spine(b, .955, [0, 0, 0]); return [p[0] * w, p[1] * h, p[2] * w]; }); };
  { const s0 = spruce; spruce = function (B, x, y, z, h, o) { const tips = s0(B, x, y, z, h, o); if (!busy) return tips;
      if (h === 4) { const L = tipsOf('keep'), used = new Set(); return tips.map(q => { let b = -1, bd = 1e9; L.forEach((p, i) => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 * 2 + (p[2] - q[2]) ** 2; if (d < bd && !used.has(i)) { bd = d; b = i; } }); used.add(b); return b < 0 ? q : [...L[b], q[3]]; }); }
      if (h === BIGTREE.h) { const s = { h: H0, w: .34, low: .07, rows: 24, full: 12, few: 5, seed: 8, load: .86, tips: tips.map(q => [q[0] / BIG, q[1] / BIG, q[2] / BIG, q[3]]) }; bigG = [null, VR.firs.tree({ ...s, lod: 1 }), VR.firs.tree({ ...s, lod: 2 })]; delete B.b.fir; }
      return tips; }; }
  { const b0 = buildForest; buildForest = function () { busy = rich(); if (busy) geos = [0, 1, 2].map(lod => VR.firs.tree({ ...SHAPE, lod })); b0(); busy = false; if (rich()) f3setup(); }; }

  /* --- the crowds --- */
  const EXTRA = 120; /* the firs behind the last ones, first person only (fp/first.js) */
  function f3crowd(name, geo, mat, C) { const g = new T.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.index = geo.index; g.setAttribute('aI', C.a); const m = new T.InstancedMesh(g, mat, 1); m.instanceMatrix = C.m; m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.vkR = -1; m.userData.vk = 1; m.name = name; return m; }
  const slots = n => { const C = { m: new T.InstancedBufferAttribute(new Float32Array(n * 16), 16), a: new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), n: 0, max: n, all: [] }; C.m.setUsage(T.DynamicDrawUsage); C.a.setUsage(T.DynamicDrawUsage); return C; };
  function f3setup() {
    const sc = forest.scene; f3mats(); const own = new Set(); let total = EXTRA;
    for (const k in KIND) { const m = k === 'small' ? sc.children.find(o => o.isInstancedMesh && o.material === M.fir && !own.has(o)) : forest.sets[k].find(o => o.material === M.fir); if (!m) { console.warn('VR: no firs of the kind', k); continue; } own.add(m); m.layers.set(9); m.userData.vk = 1; m.castShadow = false; const n = m.instanceMatrix.count, at = new Array(n).fill(null); for (const L of [forest.trees, forest.keep]) for (const t of L) if (t.kind === k) at[t.i] = t; F.src.push({ k, m, n, h: KIND[k][0], w: KIND[k][1], at, vary: k === 'keep' ? 0 : 1, dress: k === 'keep' ? 1 : 0 }); total += n; }
    const G_ = F.crowds = [0, 1, 2].map(l => { const C = slots(l === 2 ? 40 : total); C.all = [f3crowd('fir snow ' + l, geos[l].snow, F.mats['s' + l], C), f3crowd('fir needles ' + l, geos[l].needles, F.mats['n' + l], C)]; C.snow = C.all[0]; for (const m of C.all) sc.add(m); return C; });
    /* one far shape throws the shadows of all */
    { const C = F.shade = slots(total), g = new T.BufferGeometry(), a = geos[0].needles, b = geos[0].snow, P = new Float32Array(a.attributes.position.array.length + b.attributes.position.array.length), n = a.attributes.position.count, I = new Uint32Array(a.index.count + b.index.count); P.set(a.attributes.position.array); P.set(b.attributes.position.array, n * 3); I.set(a.index.array); for (let i = 0; i < b.index.count; i++) I[a.index.count + i] = b.index.array[i] + n; g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(new T.BufferAttribute(I, 1)); const m = new T.InstancedMesh(g, M.fir, 1); m.instanceMatrix = C.m; m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = false; m.layers.set(10); m.matrixAutoUpdate = false; m.userData.vkR = -1; m.userData.vk = 1; m.name = 'fir shade'; C.all = [m]; sc.add(m); }
    /* the tree in the camp: its own shape, with a bough under every candle */
    { const p = forest.big.position, at = mat4(p.x, p.y, p.z, 0, 0, 0, BIG); F.big = [1, 2].map(l => { const C = slots(1); at.toArray(C.m.array, 0); C.a.setXYZW(0, 0, 0, 0, 2); C.all = [f3crowd('camp fir snow', bigG[l].snow, F.mats['s' + l], C), f3crowd('camp fir', bigG[l].needles, F.mats['n' + l], C)]; C.snow = C.all[0]; for (const m of C.all) { m.count = 1; sc.add(m); } return C; }); F.bigAt = p; F.big[0].all[1].castShadow = F.big[0].all[0].castShadow = true; }
    F.key = new Float32Array(total); F.idx = new Uint16Array(total); F.what = new Uint16Array(total); F.made = true; geos = bigG = null;
  }

  /* --- sorted anew --- */
  const eye = V(), dir = V(), was = { eye: V(1e9, 0, 0), dir: V(), ver: -1, persp: '', x: 1e9, z: 1e9, snow: -1, s: 0 }; let more = null, moreN = 0;
  /* the ring of firs behind the last ones is laid out by fp/first.js. It joins the far crowd */
  const ring = () => { if (more) return; const g = forest.sets.giant.find(o => o.userData.vk === 1); for (const o of forest.scene.children) if (o.name === 'far firs' && o.geometry === g.geometry) { more = new Float32Array(o.instanceMatrix.array); moreN = Math.min(o.count, EXTRA); o.layers.set(9); o.visible = false; } };
  function f3sort(o) {
    const first = VR.persp === 'first', im = !!VR.im; eye.copy(VR.u.vrHead.value); if (im) dir.copy(VR.me.look); else dir.set(0, 0, 0); UF.uFirE.value.set(eye.x, eye.y, eye.z, 0); if (first) ring(); let ver = 0; for (const q of F.src) ver += q.m.instanceMatrix.version;
    const S = o.s * VR.wide; if (!F.dirty && ver === was.ver && was.persp === VR.persp && Math.abs(S - was.s) < .2 && eye.distanceToSquared(was.eye) < .5 && (!im || dir.dot(was.dir) > .982) && (im || Math.abs(o.x - was.x) + Math.abs(o.z - was.z) < .4)) return;
    F.dirty = false; was.ver = ver; was.persp = VR.persp; was.s = S; was.eye.copy(eye); was.dir.copy(dir); was.x = o.x; was.z = o.z;
    const hx = first ? 60 : WIN.x * S, hz = first ? 60 : WIN.z * S, c = Math.cos(o.yaw), s = Math.sin(o.yaw), L = UF.uFirL.value, key = F.key, idx = F.idx, what = F.what, sx = sun.target.position.x, sz = sun.target.position.z, SH = F.shade, SM = SH.m.array; let n = 0, sn = 0;
    /* what is seen at all: the way to its middle, how far, and where it is kept (which list, which one) */
    for (let e = 0; e < F.src.length + (first && more ? 1 : 0); e++) { const q = F.src[e], A = q ? q.m.instanceMatrix.array : more, N = q ? q.m.count : moreN, h = q ? q.h : KIND.giant[0], w = q ? q.w : KIND.giant[1];
      for (let i = 0; i < N; i++) { const j = i * 16, k = Math.hypot(A[j + 4], A[j + 5], A[j + 6]) * h; if (k < .004) continue; const x = A[j + 12], y = A[j + 13], z = A[j + 14];
        if (q && sn < SH.max && Math.abs(x - sx) < 29 && Math.abs(z - sz) < 29) { const u = sn++ * 16; for (let f = 0; f < 4; f++) { SM[u + f] = A[j + f] * w; SM[u + 4 + f] = A[j + 4 + f] * h; SM[u + 8 + f] = A[j + 8 + f] * w; SM[u + 12 + f] = A[j + 12 + f]; } }
        const X = x - o.x, Z = z - o.z, r = 3.4 * k; if (Math.abs(X * c - Z * s) > hx + r || Math.abs(X * s + Z * c) > hz + r) continue; const ex = x - eye.x, ez = z - eye.z, ey = y + 2.9 * k - eye.y; if (im) { const D = Math.sqrt(ex * ex + ey * ey + ez * ez); if (D > r * 1.6) { const a = (ex * dir.x + ey * dir.y + ez * dir.z) / D; /* 74 degrees and its own width */ if (a < .275 - r / D) continue; } }
        const dy = Math.max(eye.y - y - 4.35 * k, 0); key[n] = Math.sqrt(ex * ex + ez * ez + dy * dy); what[n] = e * 512 + i; idx[n] = n; n++; } }
    const U_ = idx.subarray(0, n); U_.sort((a, b) => key[a] - key[b]); const G_ = F.crowds, slack = .85; for (const C of G_) C.n = 0;
    for (let u = 0; u < n; u++) { const t = U_[u], e = what[t] >> 9, i = what[t] & 511, q = F.src[e], A = q ? q.m.instanceMatrix.array : more, h = q ? q.h : KIND.giant[0], w = q ? q.w : KIND.giant[1], j = i * 16, k = Math.hypot(A[j + 4], A[j + 5], A[j + 6]) * h, d = key[t] / k, m = slack / k, tr = q && q.at[i], x = A[j + 12], z = A[j + 14];
      for (let l = 0; l < 3; l++) { if (l === 2 ? d > L.y + m : l === 1 ? d < L.x - m || d > L.w + m : d < L.z - m) continue; const C = G_[l]; if (C.n >= C.max) continue; const B = C.m.array, v = C.n * 16, a = C.a.array, b = C.n * 4; for (let f = 0; f < 4; f++) { B[v + f] = A[j + f] * w; B[v + 4 + f] = A[j + 4 + f] * h; B[v + 8 + f] = A[j + 8 + f] * w; B[v + 12 + f] = A[j + 12 + f]; } B[v + 3] = B[v + 7] = B[v + 11] = 0; B[v + 15] = 1;
        /* its number comes from where it is planted: a falling tree must not change its boughs */
        const n1 = Math.sin((tr ? tr.x : x) * 12.9898 + (tr ? tr.z : z) * 78.233) * 43758.5; a[b] = n1 - Math.floor(n1); a[b + 1] = q ? q.vary : 1; a[b + 2] = tr ? tr.vkShed || 0 : 0; a[b + 3] = q ? q.dress : 0; C.n++; } }
    SH.n = sn; for (const C of [...G_, SH]) { for (const m of C.all) m.count = C.n; for (const A of C === SH ? [C.m] : [C.m, C.a]) { A.clearUpdateRanges(); A.addUpdateRange(0, Math.max(1, C.n) * A.itemSize); A.needsUpdate = true; } }
  }
  function f3show(o) { const w = U.uSnow.value, snow = w > .02; f3sort(o); for (const C of F.crowds) { for (const m of C.all) m.visible = C.n > 0; if (!snow) C.snow.visible = false; } F.shade.all[0].visible = F.shade.n > 0;
    { const p = F.bigAt, x = eye.x - p.x, z = eye.z - p.z, y = Math.max(eye.y - p.y - 4.35 * BIG, 0), d = Math.sqrt(x * x + y * y + z * z) / BIG, L = UF.uFirL.value, [a, b] = F.big; for (const m of a.all) m.visible = d > L.x - .1; for (const m of b.all) m.visible = d < L.y + .1; if (!snow) a.snow.visible = b.snow.visible = false; } }
  { const c0 = vkCull; vkCull = function (o, scene) { c0(o, scene); if (F.made && scene === forest.scene) f3show(o); }; }

  /* --- a tree that is struck lets go of its snow: some with every blow, the rest as it falls --- */
  const puff = V(); const white_ = 0xe8f0ff;
  function f3drop(t, n, r) { if (U.uSnow.value < .25) return; for (let i = 0; i < n; i++) { const a = MR(TAU), q = MR(.25, r), y = MR(1.2, 3.6) * t.s; puff.set(t.x + Math.cos(a) * q, t.y + y, t.z + Math.sin(a) * q); Bits.burst(2, puff, 3, .5, { s: .055, t: 1.5, c: white_, spread: .16 }); } }
  { const s0 = stepTrees; stepTrees = function (dt) { s0(dt); if (!F.made) return;
      for (const t of forest.trees) { if (t.kind[0] !== 's') continue; if (!t.st && t.hp === TUNE.chops && !t.vkShed) { t.vkHp = t.hp; continue; }
        if (!t.st && t.hp === TUNE.chops) { t.vkShed = 0; t.vkHp = t.hp; F.dirty = true; continue; } /* a new evening */
        if (t.vkHp !== t.hp && !t.st) { t.vkHp = t.hp; f3drop(t, 9, 1.5 * t.s); } const want = t.st ? 1 : Math.min(.62, (TUNE.chops - t.hp) * .13), k = t.vkShed || 0; if (k < want) { t.vkShed = Math.min(want, k + dt * (t.st ? 1.1 : .42)); F.dirty = true; } } }; }

  /* the old sprays of needles on the nearest trees are not needed any more */
  const calm = () => { const L = vkW2.all, i = L.findIndex(m => m.name === 'w2 needles'); if (i >= 0) { L[i].removeFromParent(); L.splice(i, 1); } };
  { const P = vkFirst.by.play, e0 = P.enter; P.enter = () => { e0(); if (F.made) { calm(); F.dirty = true; } }; }
  vkFirst.early.push(w => { if (w !== 'wood' || !F.made) return []; for (const C of [...F.crowds, F.shade]) for (const m of C.all) if (!m.count) m.count = 1; return []; });
}
