/* ---------- The firs of the forest: real boughs under real snow ----------
   The flat game's firs are cards with holes, and its snow is those cards painted white. Here the shapes of 17_firs.js stand in their places, as
   high and as wide as before. The game keeps its own lists (where each tree stands, shakes, falls and shrinks); they are only read. When he has
   gone a step, turned his head a little or a tree has moved, they are sorted anew into four crowds, from close by with every sprig to the edge
   of sight (VR.firs.Crowds). The cushions grow with the winter, and a tree that is struck lets go of some of them. PC only (tier high). */
const vkF3 = { made: false, src: [], X: null, big: null, shade: null };
{
  const F = vkF3, FIR = VR.firs, rich = () => VR.tier.id === 'high', H0 = 5.8, W0 = .29, SHAPE = { h: H0, w: W0, rows: 17, full: 7, seed: 3 };
  /* height and width of the game's kinds against that shape */
  const KIND = { sprA: [5.8, .29], sprB: [4.6, .34], keep: [4, .37], giant: [10.5, .27], small: [1.5, .4] }; for (const k in KIND) { const [h, w] = KIND[k]; KIND[k] = [h / H0, h * w / (H0 * W0)]; }
  const BIG = BIGTREE.h / H0, EXTRA = 120; /* the firs behind the last ones, first person only (fp/first.js) */

  /* --- how it is painted --- */
  const FU = { uFirT: { value: null }, uFirB: { value: null }, uCru: { value: null } };
  function f3mats(u) {
    Object.assign(FU, u); FU.uFirT.value = FIR.tile(); FU.uFirB.value = FIR.sprig(); FU.uCru.value = VR.snowFace(); const NV = ' varying vec2 vNu; varying float vOu;', SIFT = FIR.sift('ign(gl_FragCoord.xy)'), M_ = F.mats = {}, make = (name, side, o, kind = {}) => { const m = painted(new T.MeshLambertMaterial({ side, ...kind }), { uniforms: FU, see: 1, sway: 1, trans: .30, ...o }); m.name = 'fir ' + name; return M_[name] = m; };
    const body = (l, cushions) => `vec3 p = transformed; ${FIR.bend(l, { snow: 'uSnow', near: 'uNearF', cushions })} transformed = p; vNu = uv; vOu = aB.w;`, vHead = FIR.HEAD + NV + ' uniform float uNearF;', fHead = FIR.FHEAD + NV;
    /* snow close by has a grain */
    const GRAIN = '{ float n1_ = texture2D(uNoise, vWP.xz * .9 + vWP.y * .7).g, n2_ = texture2D(uNoise, vWP.xz * 3.1 - vWP.y * 2.3).b; diffuseColor.rgb = vDy * (.86 + .18 * n1_ + .12 * n2_); }', LUMPS = '{ vec2 q1_ = texture2D(uNoise, vWP.xz * .83 + vWP.y * vec2(.61, -.37)).gb - .5, q2_ = texture2D(uNoise, vWP.xz * 3.7 + vWP.y * vec2(-2.9, 2.3)).gb - .5; normal = normalize(normal + mat3(viewMatrix) * vec3(q1_.x * .55 + q2_.x * .42, 0., q1_.y * .55 + q2_.y * .42)); }';
    /* before the snow the greens are lighter and warmer, and a low sun shines through the young tips */
    const WARM = 'mix(vec3(1.28, 1.62, .95), vec3(1.), smoothstep(.05, .55, uSnow))', SUN = 'if (vSn < .5) outgoingLight += diffuseColor.rgb * uSunC * pow(clamp(dot(-vd_, uSunD) * .5 + .5, 0., 1.), 3.) * (1. - uSnow) * smoothstep(.45, 1., vOu) * .5;';
    /* needles: grey, with a dusting on what looks up */
    const teeth = t => `{ float t_ = ${t}, up_ = gl_FrontFacing ? 1. : 0.; diffuseColor.rgb = vDy * ${WARM} * mix(.40, 2.0, t_) * mix(.45, 1.1, up_); snow_ = up_ * smoothstep(.02, .30, uSnow) * (.16 + .5 * smoothstep(.35, .75, t_)) * smoothstep(.25, .9, vOu + t_ * .3) * .55; }`;
    /* close by: the brushes are the only thing with holes, and no wider than a needle is long */
    make('sprigs', T.DoubleSide, { rim: .10, vHead, fHead: fHead + ' uniform sampler2D uFirB;', vBody: body(0),
      fColor: `${SIFT} { vec4 t_ = texture2D(uFirB, vNu); float a_ = (t_.a - .40) / max(fwidth(t_.a), .0001) + .5; if (a_ <= .02) discard; cov_ *= clamp(a_, 0., 1.); float l_ = t_.r / max(t_.a, .2), up_ = clamp(normalize(vWN).y * .6 + .55, 0., 1.); diffuseColor.rgb = vDy * ${WARM} * mix(.25, 2.1, l_); snow_ = smoothstep(.02, .30, uSnow) * smoothstep(.45, .95, l_) * up_ * .30; }`, fNormal: 'normal = normalize(vNormal);', fGlow: SUN });
    /* the snow right before him is the ground's own (FIR.CRUST), and it lets light through: it is not dark at once where the sun or the moon no longer reaches. Its picture
       is unrolled along the bough, so it neither smears nor swims in the wind */
    make('snow', T.FrontSide, { rim: .16, tint: .2, vHead, fHead: fHead + ` uniform sampler2D uCru; ${VR.SNOW_GLINT}`, vBody: body(0) + ' vNu = uv * sc_ + vec2(aB.y * 17.3, hb_ * 5.1);',
      fColor: `${SIFT} ${FIR.CRUST('vWP', 'vNu')} diffuseColor.rgb = vDy * al_ + vec3(.90, .95, 1.) * gli_ * .5;`, fNormal: `{ vec3 wn_ = normalize(vWN); ${FIR.LEAN('wn_', 'vWP')} normal = normalize(mat3(viewMatrix) * wn_); }`,
      fGlow: '{ float nl_ = dot(normal, normalize(mat3(viewMatrix) * uSunD)), wr_ = clamp((nl_ + .5) / 1.5, 0., 1.); outgoingLight += diffuseColor.rgb * uSunC * max(wr_ * wr_ - max(nl_, 0.), 0.) * .3; }' });
    /* a few steps off, far, farthest: needles and snow in one. The inner side of a cushion is never seen */
    make('mid', T.DoubleSide, { rim: .12, vHead, fHead: fHead + ' uniform sampler2D uFirT;', vBody: body(1), fColor: `${SIFT} if (vSn > .5) { if (!gl_FrontFacing) discard; ${GRAIN} } else ${teeth('texture2D(uFirT, vNu * 1.7).r')}`, fNormal: `normal = normalize(vNormal); if (vSn > .5) ${LUMPS}`, fGlow: SUN });
    /* out to some forty metres: the game's own boughs, with its painted needles, and cushions of ours on them. Under snow they are darker */
    make('cards', T.DoubleSide, { leafy: 1, rim: .12, trans: .28, vHead, fHead, vBody: body(2, 1), fNormal: 'normal = normalize(normalize(vNormal) + (tbn[0] * mapN.x + tbn[1] * mapN.y) * 1.);',
      fColor: `${SIFT} { float q_ = texture2D(uNoise, vWP.xz * 1.9 + vWP.y * 2.7).b; diffuseColor.rgb *= vDy * mix(1.06, .66, smoothstep(.1, .8, uSnow)); snow_ = smoothstep(.02, .5, uSnow) * smoothstep(.40, .75, q_ + dot(diffuseColor.rgb, vec3(.6))) * clamp(normalize(vWN).y + .2, 0., 1.) * .34; }` }, { map: TX.fir, normalMap: TX.fir_n });
    make('drape', T.FrontSide, { rim: .16, tint: .2, vHead, fHead, vBody: body(2, 1), fColor: SIFT + GRAIN, fNormal: 'normal = normalize(vNormal);' });
    /* and behind that stars */
    make('last', T.DoubleSide, { rim: .12, vHead, fHead, vBody: body(3), fColor: `${SIFT} { ${FIR.STAR('vWP', 'vWN', 'texture2D(uNoise, vWP.xz * .55 + vWP.y * .43).g', '.42')} diffuseColor.rgb = mix(gr_ * ${WARM}, wh_, sn_); snow_ = (gl_FrontFacing ? 1. - sn_ : 0.) * smoothstep(.02, .30, uSnow) * .16 * smoothstep(.25, .9, vOu); }`,
      fNormal: 'normal = normalize(vNormal); if (gl_FrontFacing) normal = normalize(normal + normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))) * .42);' });
    for (const k in M_) M_[k].alphaToCoverage = k === 'sprigs' || k === 'cards'; for (const k of ['sprigs', 'mid', 'cards']) VR.frontMat(M_[k]); return M_;
  }

  /* --- the game plants its forest as always; its dice fall as they always did. Only what holds the candles moves to the tips of the new boughs --- */
  let busy = false, geos = null, bigG = null, own = null;
  /* b: the corners of one fir as the game has built it. A bough there is a card, three corners across and three or four along, tip first. Each gets a cushion: four rows of
     five corners, its rim on the card, its foot on the bough's spine. Gives { cards, snow } */
  function dress(b, seed) {
    const n = b.p.length / 3, P = b.p, U_ = b.u, H = new FIR.Heap(), W = new FIR.Heap(), r = FIR.dice(seed), B_ = new Float32Array(n * 4), A = [0, 0, 0], K = [0, 0, 0], E = [0, 0, 0];
    for (let i = 0; i < n; i++) { B_[i * 4] = P[i * 3 + 1]; B_[i * 4 + 3] = .15; }
    for (let k = 0; k < n; k++) { if (Math.abs(U_[k * 2] - .004) > 1e-4 || U_[k * 2 + 1] < .999) continue; let rows = 1; while (rows < 5 && U_[(k + rows * 3) * 2 + 1] < U_[(k + rows * 3 - 3) * 2 + 1] - 1e-4) { rows++; if (U_[(k + rows * 3 - 3) * 2 + 1] < 1e-4) break; }
      const c = (j, i) => (k + j * 3 + i) * 3, t0 = c(0, 1), r0 = c(rows - 1, 1), y0 = P[r0 + 1], L = Math.hypot(P[t0] - P[r0], P[t0 + 1] - y0, P[t0 + 2] - P[r0 + 2]), az = ((Math.atan2(P[t0 + 2], P[t0]) / TAU) % 1 + 1) % 1, thr = r(.02, .30);
      for (let j = 0; j < rows; j++) for (let i = 0; i < 3; i++) { const e = (k + j * 3 + i) * 4; B_[e] = y0; B_[e + 1] = az; B_[e + 3] = Math.max(.02, U_[(k + j * 3 + i) * 2 + 1]); }
      const lies = r(); if (lies < .14 || L < .16) { k += rows * 3 - 1; continue; }
      const on = (v, s, q) => { const t = (1 - v) * (rows - 1), j = Math.min(rows - 2, t | 0), f = t - j, e = Math.abs(s), i = s < 0 ? 0 : 2; for (let a = 0; a < 3; a++) { const m = mix(P[c(j, 1) + a], P[c(j + 1, 1) + a], f); q[a] = mix(m, mix(P[c(j, i) + a], P[c(j + 1, i) + a], f), e); } return q; };
      const th = (.045 + .085 * L) * r(.8, 1.25), v0 = lies < .24 ? r(.25, .4) : .07, v1 = lies > .86 ? r(.6, .75) : .93, base = W.n; on(.5, 1, A); on(.5, -1, K); const sx = A[0] - K[0], sz = A[2] - K[2], sl = Math.hypot(sx, sz) || 1; W.b = [y0, az, thr, 0];
      for (let j = 0; j < 4; j++) { const f = j / 3, v = mix(v0, v1, f) + (j % 3 ? r(-.05, .05) : 0), wide = [.24, .64, .56, .15][j], high = [.25, 1, .86, .22][j] * r(.85, 1.2); for (let i = 0; i < 5; i++) { const s = (i - 2) / 2, w = wide * (i === 2 ? 0 : (s < 0 ? -1 : 1) * (i % 4 ? .58 : r(.82, 1.12))), up = [0, .78, 1, .78, 0][i] * high * th; on(v, w, A); on(v, 0, E); const d = f * 2 - 1, k_ = 1 - Math.abs(s) * .42, sh = i % 4 ? 1 : .8;
          W.v(A[0], A[1] + up - (i % 4 ? 0 : .008), A[2], sx / sl * s * .95 + (P[t0] - P[r0]) / L * d * .5, .75 * k_ + .2, sz / sl * s * .95 + (P[t0 + 2] - P[r0 + 2]) / L * d * .5, mix(FIR.RIM[0], FIR.SKY[0], k_) * sh, mix(FIR.RIM[1], FIR.SKY[1], k_) * sh, mix(FIR.RIM[2], FIR.SKY[2], k_) * sh, E[0], E[1] - .01, E[2], v, up); } }
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const a = base + j * 5 + i, e = a + 1, f = a + 5, g = f + 1; W.t(a, f, e); W.t(e, f, g); } k += rows * 3 - 1; }
    /* which way round: the first big triangle must look up */
    { let up = 0; for (let i = 0; i < W.I.length; i += 3) { const [a, e, f] = [W.I[i] * 3, W.I[i + 1] * 3, W.I[i + 2] * 3], p = W.P; up += (p[e + 2] - p[a + 2]) * (p[f] - p[a]) - (p[e] - p[a]) * (p[f + 2] - p[a + 2]); } if (up < 0) for (let i = 0; i < W.I.length; i += 3) { const q = W.I[i + 1]; W.I[i + 1] = W.I[i + 2]; W.I[i + 2] = q; } }
    const g = new T.BufferGeometry(), C = new Uint8Array(n * 4); for (let i = 0; i < n * 3; i++) C[(i / 3 | 0) * 4 + i % 3] = Math.sqrt(clamp(b.c[i] / 2)) * 255; g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U_, 2)); g.setAttribute('aD', new T.BufferAttribute(C, 4, true)); g.setAttribute('aB', new T.BufferAttribute(B_, 4)); g.setIndex(b.i.slice()); return { cards: g, snow: W.geo(1) };
  }
  const tipsOf = kind => { const [h, w] = KIND[kind]; return geos.near.boughs.map(b => { const p = FIR.spine(b, .955, [0, 0, 0]); return [p[0] * w, p[1] * h, p[2] * w]; }); };
  { const s0 = spruce; spruce = function (B, x, y, z, h, o) { const tips = s0(B, x, y, z, h, o); if (!busy) return tips; if (h === H0 && !own) own = dress(B.b.fir, 11);
      if (h === 4) { const L = tipsOf('keep'), used = new Set(); return tips.map(q => { let b = -1, bd = 1e9; L.forEach((p, i) => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 * 2 + (p[2] - q[2]) ** 2; if (d < bd && !used.has(i)) { bd = d; b = i; } }); used.add(b); return b < 0 ? q : [...L[b], q[3]]; }); }
      if (h === BIGTREE.h) { const s = { h: H0, w: .34, low: .07, rows: 21, full: 10, few: 5, seed: 8, load: .92, tips: tips.map(q => [q[0] / BIG, q[1] / BIG, q[2] / BIG, q[3]]) }; bigG = { near: FIR.tree({ ...s, lod: 2, soft: [13, 27] }), mid: FIR.tree({ ...s, lod: 1, one: 1 }) }; /* he stands right before this one: it may have more corners */ delete B.b.fir; }
      return tips; }; }
  { const b0 = buildForest; buildForest = function () { busy = rich(); if (busy) geos = { near: FIR.tree({ ...SHAPE, lod: 2 }), mid: FIR.tree({ ...SHAPE, lod: 1, one: 1 }), far: FIR.tree({ ...SHAPE, lod: 0, one: 1 }), last: FIR.tree({ ...SHAPE, lod: 3, one: 1 }) }; b0(); busy = false; if (rich()) f3setup(); }; }

  /* --- the crowds --- */
  function f3setup() {
    const sc = forest.scene; let total = EXTRA; for (const k in KIND) { const m = k === 'small' ? sc.children.find(o => o.isInstancedMesh && o.material === M.fir && !F.src.some(q => q.m === o)) : forest.sets[k].find(o => o.material === M.fir); if (!m) { console.warn('VR: no firs of the kind', k); continue; }
      m.layers.set(9); m.userData.vk = 1; m.castShadow = false; const list = new Array(m.instanceMatrix.count).fill(null); for (const L of [forest.trees, forest.keep]) for (const t of L) if (t.kind === k) list[t.i] = t; F.src.push({ m, A: m.instanceMatrix.array, n: 0, h: KIND[k][0], w: KIND[k][1], at: i => list[i], vary: k === 'keep' ? 0 : 1, dress: k === 'keep' ? 1 : 0, keep: k === 'keep' }); total += m.instanceMatrix.count; }
    const X = F.X = new FIR.Crowds(total, [40, total, total, total]), P = f3mats(X.u), G_ = geos, L = X.L;
    X.mesh('fir snow, near', G_.near.snow, P.snow, L[0]); X.mesh('fir sprigs, near', G_.near.needles, P.sprigs, L[0]); X.mesh('firs', G_.mid.all, P.mid, L[1]); X.mesh('firs, far', own.cards, P.cards, L[2]); X.mesh('fir snow, far', own.snow, P.drape, L[2]); X.u.uFirL.value.set(3.7, 4.7, 9, 11.5); X.u.uFirG.value.set(34, 39); X.max = [8, 22]; X.mesh('firs, farthest', G_.last.all, P.last, L[3]); for (const C of L) for (const m of C.all) sc.add(m); for (const C of L.slice(0, 3)) for (const m of C.all.slice()) if (/sprigs|firs/.test(m.name)) VR.frontFirst(m);
    /* the plainest shape throws the shadows of all */
    { const C = F.shade = X.slots(total), g = new T.BufferGeometry(); g.setAttribute('position', G_.far.all.attributes.position); g.index = G_.far.all.index; /* 250 triangles each */ const m = new T.InstancedMesh(g, M.fir, 1); m.instanceMatrix = C.m; m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = false; m.layers.set(10); m.matrixAutoUpdate = false; m.userData.vkR = -1; m.userData.vk = 1; m.name = 'fir shade'; C.all = [m]; sc.add(m); }
    /* the tree in the camp: its own shape, with a bough under every candle */
    { const p = F.bigAt = forest.big.position, C = F.big = X.slots(1); mat4(p.x, p.y, p.z, 0, 0, 0, BIG).toArray(C.m.array, 0); C.a.setXYZW(0, 0, 0, 0, 2); X.mesh('camp fir snow, near', bigG.near.snow, P.snow, C); X.mesh('camp fir sprigs', bigG.near.needles, P.sprigs, C); X.mesh('camp fir', bigG.mid.all, P.mid, C).castShadow = true; for (const m of C.all) { m.count = 1; sc.add(m); } for (const m of C.all.slice()) if (!/snow/.test(m.name)) VR.frontFirst(m); }
    F.made = true; geos = bigG = own = null;
  }

  /* --- sorted anew --- */
  const eye = V(); let ver0 = -1, view0 = '', wx = 1e9, wz = 1e9, ws = 0, more = null; const lists = [];
  /* the ring of firs behind the last ones is laid out by fp/first.js. It joins the crowd */
  const ring = () => { const g = forest.sets.giant.find(o => o.userData.vk === 1).geometry; for (const o of forest.scene.children) if (o.name === 'far firs' && o.geometry === g) { more = { A: new Float32Array(o.instanceMatrix.array), n: Math.min(o.count, EXTRA), h: KIND.giant[0], w: KIND.giant[1], vary: 1 }; o.layers.set(9); o.visible = false; } };
  function f3show(o) {
    const X = F.X, first = VR.persp === 'first', dir = VR.im ? VR.me.look : null, S = o.s * VR.wide, sx = sun.target.position.x, sz = sun.target.position.z; eye.copy(VR.u.vrHead.value); if (first && !more) ring(); let ver = 0; for (const q of F.src) { q.n = q.m.count; ver += q.m.instanceMatrix.version; }
    /* the painted boughs reach further out while they are green: from afar snow hides what they are made of */
    { const G = X.u.uFirG.value, g = 34 - 9 * clamp((U.uSnow.value - .3) / .5); if (Math.abs(G.x - g) > .4) { G.set(g, g + 5); F.dirty = true; }
      /* and they begin right behind the nearest: green, they are fuller than ours with teeth */
      const E = X.E0 || (X.E0 = X.u.uFirL.value.clone()), w = clamp((U.uSnow.value - .15) / .4), z = mix(4.9, 10.2, w), kd = U.uXmas.value > .08 ? 1 : 0; if (Math.abs(E.z - z) > .15) { E.z = z; E.w = mix(5.4, 11.5, w); F.dirty = true; }
      /* trees with candles keep the shape that the candles hang on, but only once there are candles */
      for (const q of F.src) if (q.keep && q.dress !== kd) { q.dress = kd; F.dirty = true; } }
    const moved = ver !== ver0 || F.dirty, turned = X.due(eye, dir) || view0 !== VR.persp || Math.abs(S - ws) > .2 || (!dir && Math.abs(o.x - wx) + Math.abs(o.z - wz) > .4);
    if (moved || turned) { ver0 = ver; F.dirty = false; view0 = VR.persp; ws = S; wx = o.x; wz = o.z; const hx = first ? 60 : WIN.x * S, hz = first ? 60 : WIN.z * S, c = Math.cos(o.yaw), s = Math.sin(o.yaw); lists.length = 0; lists.push(...F.src); if (first && more) lists.push(more); X.sort(lists, eye, dir, (x, z, r) => { x -= o.x; z -= o.z; return Math.abs(x * c - z * s) < hx + r && Math.abs(x * s + z * c) < hz + r; }); }
    if (moved || Math.abs(sx - F.sx) + Math.abs(sz - F.sz) > 1.5) { F.sx = sx; F.sz = sz; const C = F.shade, B = C.m.array; C.n = 0; for (const q of F.src) for (let i = 0; i < q.n; i++) { const j = i * 16, A = q.A; if (Math.abs(A[j + 12] - sx) > 29 || Math.abs(A[j + 14] - sz) > 29 || Math.abs(A[j + 4]) + Math.abs(A[j + 5]) + Math.abs(A[j + 6]) < .004) continue; const v = C.n++ * 16; for (let f = 0; f < 3; f++) { B[v + f] = A[j + f] * q.w; B[v + 4 + f] = A[j + 4 + f] * q.h; B[v + 8 + f] = A[j + 8 + f] * q.w; B[v + 12 + f] = A[j + 12 + f]; } B[v + 15] = 1; } C.a.clearUpdateRanges(); X.send(C); }
    const snow = U.uSnow.value > .02; X.L[0].all[0].visible = snow && X.L[0].n > 0; X.L[2].all[1].visible = snow && X.L[2].n > 0;
    { const p = F.bigAt, y = Math.max(eye.y - p.y - 4.35 * BIG, 0), d = Math.hypot(eye.x - p.x, y, eye.z - p.z) / BIG, E = X.u.uFirL.value, [a, b, c] = F.big.all; b.visible = d < E.y + .1; a.visible = snow && b.visible; c.visible = d > E.x - .1; }
  }
  { const c0 = vkCull; vkCull = function (o, scene) { c0(o, scene); if (F.made && scene === forest.scene) f3show(o); }; }

  /* --- a tree that is struck lets go of its snow: some with every blow, the rest as it falls --- */
  const puff = V();
  function f3drop(t, n, r) { if (U.uSnow.value < .25) return; for (let i = 0; i < n; i++) { const a = MR(TAU), q = MR(.25, r), y = MR(1.2, 3.6) * t.s; puff.set(t.x + Math.cos(a) * q, t.y + y, t.z + Math.sin(a) * q); Bits.burst(2, puff, 3, .5, { s: .055, t: 1.5, c: 0xe8f0ff, spread: .16 }); } }
  { const s0 = stepTrees; stepTrees = function (dt) { s0(dt); if (!F.made) return;
      for (const t of forest.trees) { if (t.kind[0] !== 's') continue; if (!t.st && t.hp === TUNE.chops) { t.vkHp = t.hp; if (t.vkShed) { t.vkShed = 0; F.dirty = true; } continue; }
        if (t.vkHp !== t.hp && !t.st) { t.vkHp = t.hp; f3drop(t, 9, 1.5 * t.s); } const want = t.st ? 1 : Math.min(.62, (TUNE.chops - t.hp) * .13), k = t.vkShed || 0; if (k < want) { t.vkShed = Math.min(want, k + dt * (t.st ? 1.1 : .42)); F.dirty = true; } } }; }

  /* the old sprays of needles on the nearest trees are not needed any more */
  const calm = () => { const L = vkW2.all, i = L.findIndex(m => m.name === 'w2 needles'); if (i >= 0) { L[i].removeFromParent(); L.splice(i, 1); } };
  { const P = vkFirst.by.play, e0 = P.enter; P.enter = () => { e0(); if (F.made) { calm(); F.dirty = true; } }; }
  /* each shader is drawn once before play, so nothing may be empty then */
  vkFirst.early.push(w => { if (w === 'wood' && F.made) for (const C of [...F.X.L, F.shade]) for (const m of C.all) { if (!m.count) m.count = 1; m.visible = true; } return []; });
}
