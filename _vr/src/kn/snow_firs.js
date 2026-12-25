/* ---------- Firs under snow, in the village and round it ----------
   The set's boughs are painted cards with holes: from close by they are white blotches on paper. Each card knows where its bough grows, so
   in god mode and first person real boughs with cushions on them (17_firs.js) take their places:
     the great tree and the little ones   bough for bough, so every ball and candle still has one under it. They shake, fall and are gone
                                          with the game's own things
     the firs at the edge of the set, and those of the land beyond (land.js)   one shape for all, drawn as finely as it is near
   PC only (tier high). */
const VkF = { on: false, root: null, X: null, S: [], tree: null, u: { uF3: { value: 0 }, uFirT: { value: null }, uFirB: { value: null }, uCru: { value: null }, uNearF: { value: 0 }, uShed: { value: new T.Vector4(0, 0, 0, 0) } } };
{
  const FIR = VR.firs, F = VkF, rich = () => !!(VR.tier && VR.tier.id === 'high'), GREAT = 17;

  /* --- every bough of the set, read from its card: which thing it belongs to, where it leaves the trunk, the way to its tip, the light at its tip --- */
  function cards() {
    const by = new Map(), seen = new Set(), k_ = 1 / 600;
    for (const t of VkWorld.groups.get(village).list) { const m = t.m; if (m.material.name !== 'leaf') continue; const g = m.geometry, P = g.attributes.aP.array, U_ = g.attributes.aU.array, C = g.attributes.aC.array, I = g.index.array, at = new Float32Array(P.length / 4 * 2).fill(NaN);
      for (let i = 0; i < at.length / 2; i++) { const x = U_[i * 4] / 65535 * 1024, y = (1 - U_[i * 4 + 1] / 65535) * 1024; let a, b; if (y < 564) { a = (x % 340) / 300 - .06; b = (y % 282) / 300 - .46; } else if (x < 510) { a = (x % 168) / 146 - .06; b = ((y - 566) % 142) / 146 - .47; } else continue; at[i * 2] = a; at[i * 2 + 1] = b; }
      for (let i = 0; i < I.length; i += 3) { let p = -1, q = -1; for (let e = 0; e < 3; e++) { const v = I[i + e], a = at[v * 2], b = at[v * 2 + 1]; if (Math.abs(b) > .06) continue; if (a < .0) p = v; else if (a > .95) q = v; } if (p < 0 || q < 0) continue;
        const key = P[p * 4] + ',' + P[p * 4 + 1] + ',' + P[p * 4 + 2] + ',' + P[q * 4] + ',' + P[q * 4 + 1] + ',' + P[q * 4 + 2]; if (seen.has(key)) continue; seen.add(key); const d = [0, 1, 2].map(e => (P[q * 4 + e] - P[p * 4 + e]) * k_ / 1.1), id = P[p * 4 + 3], L = [0, 1, 2].map(e => (C[q * 4 + e] / 255) ** 2 * 3.8); let l = by.get(id); if (!l) by.set(id, l = []); l.push({ x: P[p * 4] * k_ + d[0] * .05, y: P[p * 4 + 1] * k_ + d[1] * .05, z: P[p * 4 + 2] * k_ + d[2] * .05, d, L, w: C[q * 4 + 3] / 255 }); } }
    return by;
  }

  /* --- how it is painted: the land's moonlight, the lamps' volume, the torches, the haze --- */
  const LIT = `uniform sampler2D uNoise, uKM, uCru; ${VR.SNOW_GLINT} uniform vec4 uER, uPL[4]; uniform vec3 uFl, uMoonC, uHM, uHL, uHF, uSun, uFoot; ${VkN.glsl}
float grain_(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
vec3 moon_(vec3 N) { float md = max(dot(N, uSun), 0.), up = N.y * .5 + .5, m8 = md * md; m8 *= m8; m8 *= m8; return uMoonC * uFl.x * mix(.30 * up + .82 * md * md, .19 * up + .75 * m8, mix(uNight.x, 1., smoothstep(.70, .85, uNight.x))) * mix(1., .62, uNight.x); }
/* C: its colour, sn: 1 for snow, out_: how far beyond the village's edge */
vec3 lit_(vec3 P, vec3 N, vec3 C, float sn, float out_, vec3 own) { vec3 to = cameraPosition - P; float far = length(to); vec3 E = to / far; float lamp = uFl.y * (1. - texture2D(uKM, (P.xz - uER.xy) * uER.zw).r); vec4 nv = vknAt(P + N * .12) * lamp;
  vec3 warm = uHL * mix(vknLit(nv, N) * .92, max(dot(N, nv.xyz), 0.) * .66 + nv.w * (.04 + .04 * max(N.y, 0.)), sn) + own * lamp * mix(1., .55 + .45 * clamp(N.y + .25, 0., 1.), sn); { vec3 d = vec3(5.4, .9, 2.8) - P; float r2 = dot(d, d); warm += uHF * uFl.z * 2.6 / (1. + r2 * .42) * clamp(dot(N, d) / sqrt(r2 + .01) * .75 + .25, 0., 1.); }
  for (int i = 0; i < 4; i++) { vec3 d = uPL[i].xyz - P; float r2 = dot(d, d); warm += uHF * uPL[i].w * .8 / (1. + r2 * .9) * clamp(dot(N, d) / sqrt(r2 + .001) * .7 + .3, 0., 1.); }
  vec3 c = C * moon_(N) + vknSnow(C * warm, sn); c += sn * vec3(.35, .5, .85) * uMoonC * pow(1. - max(dot(N, E), 0.), 4.) * .016;
  float f = 1. - exp(-max(out_, 0.) * .024) * mix(1., mix(1., exp(-far * .021), .75), uNight.x); return mix(c, uFoot * mix(1.05, 1., smoothstep(0., 9., out_)) + uHL * nv.w * .035, f); }
`;
  const SNOW = `{ if (!gl_FrontFacing) discard; float n1_ = texture2D(uNoise, vP.xz * .9 + vP.y * .7).g, n2_ = texture2D(uNoise, vP.xz * 3.1 - vP.y * 2.3).b; C = vDy * (.80 + .20 * n1_ + .14 * n2_); vec2 q1_ = texture2D(uNoise, vP.xz * .83 + vP.y * vec2(.61, -.37)).gb - .5, q2_ = texture2D(uNoise, vP.xz * 3.7 + vP.y * vec2(-2.9, 2.3)).gb - .5; N = normalize(N + vec3(q1_.x * .5 + q2_.x * .4, 0., q1_.y * .5 + q2_.y * .4)); }`;
  /* and right before the eyes: the ground's own snow (FIR.CRUST) */
  const CLOSE = `if (!gl_FrontFacing) discard; ${FIR.CRUST('vP', 'vNu')} C = vDy * al_ * .97 + vec3(.90, .95, 1.) * gli_ * .7; ${FIR.LEAN('N', 'vP')}`;
  const TEETH = t => `{ float t_ = ${t}, u_ = gl_FrontFacing ? 1. : .4; C = vDy * mix(.40, 2., t_) * u_; float du_ = (u_ - .4) * 1.6 * (.16 + .5 * smoothstep(.35, .75, t_)) * smoothstep(.25, .9, vOu + t_ * .3) * .42; C = mix(C, vec3(.62, .66, .80), du_); }`;
  const BRUSH = `{ vec4 t_ = texture2D(uFirB, vNu); a_ = clamp((t_.a - .40) / max(fwidth(t_.a), .0001) + .5, 0., 1.); if (a_ < .1) discard; float l_ = t_.r / max(t_.a, .2); C = vDy * mix(.24, 1.8, l_); C = mix(C, vec3(.62, .66, .80), smoothstep(.45, .95, l_) * clamp(N.y * .6 + .55, 0., 1.) * .20); }`;
  const mat = (name, vert, frag, o = {}) => { const m = new T.ShaderMaterial({ side: o.side === undefined ? T.DoubleSide : o.side, alphaToCoverage: !!o.holes, uniforms: { ...Stage.u, ...F.u, ...(F.X ? F.X.u : {}) }, vertexShader: vert, fragmentShader: frag }); m.name = name; if (o.vr) m.userData.vr = o.vr; return m; };
  /* the crowds */
  function crowdMat(name, l, body, o) { const [a, b, c, d] = VkLand.EDGE.map(v => v.toFixed(2)), V_ = 'varying highp vec3 vP; varying vec3 vN; varying vec2 vNu; varying float vOu, vD;';
    return mat(name, `${FIR.HEAD} uniform float uNearF; ${V_} void main(){ vec3 p = position; ${FIR.bend(l, { near: 'uNearF' })} mat4 wm_ = modelMatrix;
#ifdef USE_INSTANCING
wm_ = modelMatrix * instanceMatrix;
#endif
vec4 w = wm_ * vec4(p, 1.); vP = w.xyz; vN = mat3(wm_) * normal; vNu = vSn > .5 ? uv * sc_ + aB.y * vec2(17.3, 9.1) : uv; vOu = aB.w; vD = length(max(max(vec2(${a}, ${c}) - w.xz, w.xz - vec2(${b}, ${d})), 0.)); gl_Position = projectionMatrix * viewMatrix * w; }`,
      `${FIR.FHEAD} ${V_} uniform sampler2D uFirT, uFirB; ${LIT} void main(){ ${FIR.sift('grain_(gl_FragCoord.xy)')} float a_ = 1., star_ = vSn; vec3 N = normalize(vN), C; ${body} gl_FragColor = vec4(lit_(vP, N, C, star_, vD, vec3(0.)), a_); }`, o); }
  /* the things that stand in the village. aB: which thing, its bough, 1 where close by something finer takes over, how far out. aL: the light the painter gave this
     bough, and how warm it was. near: 1 for that finer part */
  const thingMat = (name, near, body, o) => mat(name, `attribute vec3 aC; attribute vec4 aB, aD, aL; uniform highp sampler2D uLut; uniform float uF3; uniform vec4 uShed, uFirE; varying vec3 vDy; varying float vSn; varying vec2 vFd; varying highp vec3 vP; varying vec3 vN; varying vec2 vNu; varying float vOu; varying vec4 vL; ${VK_SETTLE} ${VK_FOLD}
void main(){ vec3 p = position; int id = int(aB.x + .5); vDy = aD.rgb * aD.rgb * 2.; vSn = aD.a; vN = normal; vNu = vSn > .5 ? uv + aB.y * vec2(17.3, 9.1) : uv; vOu = aB.w; vL = vec4(aL.rgb * aL.rgb * 4., aL.a); vec4 st = texelFetch(uLut, ivec2(id & 511, 0), 0); bool top = uTop.x > .5 && id == int(uTop.x + .5);
  float n_ = aB.z > .5 ? distance(aC, uFirE.xyz) + (fract(aB.y * 7.31) - .5) * 1.1 : 9.; n_ = ${near === 1 ? '1. - smoothstep(4.25, 4.42, n_)' : near ? 'smoothstep(0., .5, uShed.y)' : `max(1. - smoothstep(4.08, 4.25, n_), id == ${GREAT} ? smoothstep(.5, 1., uShed.y) : 0.)`}; /* each bough changes over at a distance of its own */ vFd = ${near ? 'vec2(0., n_)' : 'vec2(n_, 1.)'}; if ((!top && st.x > .5) || ${near ? 'n_ < .002' : 'n_ > .998'}) { gl_Position = vec4(0., 0., -9., 1.); return; }
  if (vSn > .5 && id == ${GREAT}) { float o_ = smoothstep(aB.y * .9, aB.y * .9 + .1, uShed.x); if (o_ > 0.) { p = mix(p, aC, smoothstep(.55, 1., o_)); p.y -= o_ * o_ * 2.2; if (o_ > .995) { gl_Position = vec4(0., 0., -9., 1.); return; } } }
  if (top) { float a = uTop.y, c = cos(a), s = sin(a); p.xy = vec2(uTop.z + (p.x - uTop.z) * c + p.y * s, -(p.x - uTop.z) * s + p.y * c); p.y = max(p.y, .02) * uTop.w; } else p.x += st.z * clamp(p.y * .8, .3, 2.2);
  if (uF3 > 1.5) { vkFold(p, id & 511); vkSettle(p); }
  vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, `${FIR.FHEAD} varying highp vec3 vP; varying vec3 vN; varying vec2 vNu; varying float vOu; varying vec4 vL; uniform sampler2D uFirT, uFirB; ${LIT} void main(){ ${FIR.sift('grain_(gl_FragCoord.xy)')} float a_ = 1.; vec3 N = normalize(vN), C; ${body} vec3 own = vL.rgb * vL.a * vL.a * mix(.55, .30, vSn); gl_FragColor = vec4(lit_(vP, N, C, vSn, 0., own), a_); }`, { ...o, vr: { grow: false } });

  /* --- the trees that are things --- */
  function things(by) {
    const lod = { ...FIR.LOD[1], tooth: .15, w: .066 }, far = new FIR.Heap(), big = new FIR.Heap(), plain = new FIR.Heap(), L = { far: [], big: [], plain: [] }, sectors = Array.from({ length: 8 }, () => [new FIR.Heap(), new FIR.Heap()].map(H => ({ H, L: [] })));
    for (const [id, list] of by) { if (!id) continue; const great = id === GREAT, pot = village.things[id - 1] && village.things[id - 1].k === 'pot', r = FIR.dice(id * 77 + 5); let X = 0, Z = 0, top = 0; for (const b of list) { X += b.x / list.length; Z += b.z / list.length; top = Math.max(top, b.y); }
      list.forEach((b, i) => { const Lh = Math.hypot(b.d[0], b.d[2]), a = Math.atan2(b.d[2], b.d[0]), len = Math.min(great ? 1.75 : 9, great ? Lh * .5 + .35 : Lh * 1.02), k0 = 1 - len / Lh, up = b.d[1] / Lh; if (Lh < .05 || (!great && !pot && i % 3 === 2)) return;
        /* only the outer part of a long bough is ever seen: that part grows from its own root */
        const N = new FIR.Heap(), W = new FIR.Heap(), dr = r(.22, .42), o = { y: b.y + b.d[1] * Math.max(k0, 0), a, L: len, rise: up + .84 * dr, droop: dr, bend: r(-.10, .10), hw: great ? r(.27, .35) : .44, k: great ? mix(.80, 1.12, b.y / top) : 1, id: (i * .61803) % 1, thr: 0, r: FIR.dice(id * 7919 + i * 104729) }, x = b.x + b.d[0] * Math.max(k0, 0), z = b.z + b.d[2] * Math.max(k0, 0), low = b.y < 5.4, Q_ = great ? { H: big, L: L.big } : { H: far, L: L.far }, own = (B, q, snow) => { const n0 = q.H.n; q.H.take(B, snow, x, 0, z); for (let e = n0; e < q.H.n; e++) { q.H.B[e * 4] = id; q.H.B[e * 4 + 1] = o.id; q.H.B[e * 4 + 2] = great && low ? 1 : 0; q.L.push(b.L[0], b.L[1], b.L[2], b.w); if (great) { q.H.A[e * 3] = mid[0]; q.H.A[e * 3 + 1] = mid[1]; q.H.A[e * 3 + 2] = mid[2]; } } }, mid = FIR.frame(o, .55, {}).p; mid[0] += x; mid[2] += z; /* all corners of a bough of the great tree know its middle: it changes over, and lets go of its snow, as one */
        if (pot) { o.hw = .5; FIR.petal(N, W, o, r() < .8 ? r(.7, 1.2) : 0, 1); own(W, Q_, 1); own(N, Q_, 0); return; }
        o.pairs = FIR.pairs(o, great ? len > 1.1 ? 5 : len > .6 ? 4 : 3 : 2); FIR.needles(N, o, great ? low ? lod : { ...lod, tooth: .21, w: .088 } : { ...lod, tooth: .11, along: 3 }); const u = r(), v1 = great ? r(.86, 1.0) : r(.92, 1.02);
        const sector = sectors[((a / TAU + 1) * 8 | 0) % 8]; if (u < (great ? .64 : .74)) { const q = r(.62, 1.15), v0 = u < .08 ? r(.4, .55) : .05, ve = u > .56 ? r(.45, .65) : v1, how = { ...FIR.LOD[1], ...(great ? { soft: [7, 10], fold: .55 } : {}), up: great ? .034 : .014, reach: great ? .88 : .9, ...(great ? {} : { round: 6, blunt: 0 }) }; o.r = FIR.dice(i * 31 + 7); FIR.cushion(W, o, how, q, v0, ve); if (great && low) { const S_ = new FIR.Heap(); o.r = FIR.dice(i * 31 + 7); FIR.cushion(S_, o, { ...how, soft: [11, 18] }, q, v0, ve); own(S_, sector[0], 1); } }
        else if (great) for (let c = 0; c < 2; c++) { const v = r(.4, .95), G_ = FIR.frame(o, v, {}); FIR.clump(W, o, G_.p[0] + r(-.1, .1), G_.p[1] + .02, G_.p[2] + r(-.1, .1), r(.03, .055)); }
        own(W, Q_, 1); own(N, Q_, 0); if (great) { const A_ = new FIR.Heap(), B_ = new FIR.Heap(); FIR.petal(A_, B_, { ...o, hw: o.hw * 1.12, r: FIR.dice(i * 3 + 1) }, u < .64 ? 1 : .25, 1); own(B_, { H: plain, L: L.plain }, 1); own(A_, { H: plain, L: L.plain }, 0); } if (great && low) { const B = new FIR.Heap(); o.r = FIR.dice(i * 13 + 3); FIR.brush(B, o); own(B, sector[1], 0); } });
      /* the dark inside */
      if (great) { const D = new FIR.Heap(), y0 = list.reduce((m, b) => Math.min(m, b.y), 99); D.b = [0, 0, 0, 0]; for (let t = 0; t < 14; t++) { const f = t / 14, y = mix(y0 + .2, top, f), R0 = mix(2.35, .12, Math.pow(f, .82)), dy = (top - y0) / 14 * 1.5, c = D.v(0, y + dy * .6, 0, 0, 1, 0, .008, .018, .010, 0, y, 0, 0), ri = []; for (let i = 0; i < 36; i++) { const a = i / 36 * TAU + t, k = i % 2 ? r(.76, .86) : r(.98, 1.12); ri.push(D.v(Math.cos(a) * R0 * k, y - dy * (i % 2 ? .1 : .4), Math.sin(a) * R0 * k, Math.cos(a), .35, Math.sin(a), .013, .028, .015, 0, y, 0, .3, i * .3, R0 * 2)); } for (let i = 0; i < 36; i++) D.t(c, ri[(i + 1) % 36], ri[i]); } for (const [H, l] of [[big, L.big], [plain, L.plain]]) { const n1 = H.n; H.take(D, 0, X, 0, Z); for (let e = n1; e < H.n; e++) { H.B[e * 4] = id; H.B[e * 4 + 2] = 0; l.push(.02, .02, .02, .5); } } F.tree = { x: X, z: Z, top }; } }
    const light = l => { const a = new Array(l.length); for (let i = 0; i < l.length; i++) a[i] = i % 4 === 3 ? l[i] * 255 : Math.sqrt(clamp(l[i] / 4)) * 255; return [['aL', a, 4, 1]]; }, add = (g, m, name) => { const q = new T.Mesh(g, m); q.name = name; q.frustumCulled = false; q.matrixAutoUpdate = false; q.renderOrder = -8; /* before Krampus's red shape (-5), which shows where something in front hides him */ F.root.add(q); return q; };
    const both = `if (vSn > .5) ${SNOW} else ${TEETH('texture2D(uFirT, vNu * 1.7).r')}`, m0 = thingMat('thing firs', 0, both); F.things = add(far.geo(0, light(L.far)), m0, 'firs that are things'); F.great = add(big.geo(0, light(L.big)), m0, 'the great tree'); F.plain = add(plain.geo(0, light(L.plain)), thingMat('thing firs, far', 2, both.replace(/texture2D\(uFirT, vNu \* 1\.7\)\.r/, '.45')), 'the great tree, far'); const m = [thingMat('thing snow', 1, CLOSE, { side: T.FrontSide }), thingMat('thing sprigs', 1, BRUSH, { holes: 1 })]; F.close = sectors.flatMap((q, i) => q.map((h, k) => { const o = add(h.H.geo(k ? 0 : 1, light(h.L)), m[k], 'great tree, close by'), a = (i + .5) / 8 * TAU; o.userData.c = [F.tree.x + Math.cos(a) * 2.6, F.tree.z + Math.sin(a) * 2.6]; return o; })); F.tris = [far, big, plain].map(H => H.tris);
  }

  /* --- the firs of the set and of the land: one shape --- */
  const H0 = 5.8, SHAPE = { h: H0, w: .31, rows: 17, full: 7, seed: 12, load: 1.1, bare: .07 }, R0 = H0 * .31;
  function crowds() {
    /* where they stand, how high they are: the set's own list of feet, and the dark cones that stood in for their insides (hidden now, see below) */
    const w = VkWorld.groups.get(village), feet = w.j.feet.slice(F.foot0), lo = new Float32Array(feet.length).fill(99), hi = new Float32Array(feet.length).fill(-99), M_ = []; let n = 0; for (const t of w.list) { const m = t.m; if (m.material.name !== 'world') continue; const P = m.geometry.attributes.aP.array, U_ = m.geometry.attributes.aU.array; for (let i = 0; i < P.length; i += 4) { const k = U_[i + 2] - F.foot0; if (k < 0 || k >= feet.length) continue; const y = P[i + 1] / 600; if (y < lo[k]) lo[k] = y; if (y > hi[k]) hi[k] = y; } }
    feet.forEach(([x, y, z, r], i) => { const h = r / .33; if (h < 1.5) return; if (lo[i] < 90) y = lo[i]; M_.push(new T.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(0, x * 3.7 + z, 0)), _a.set(h * .345 / R0, h / H0, h * .345 / R0))); });
    const flat = L => { const a = new Float32Array(L.length * 16); L.forEach((q, i) => q.toArray(a, i * 16)); return a; }; F.S = [{ A: flat(M_), n: M_.length, h: 1, w: 1, vary: 1 }]; n = M_.length;
    if (VkLand.root) for (const m of VkLand.root.children.filter(o => o.name === 'firs')) { F.S.push({ A: m.instanceMatrix.array, n: m.count, h: 1 / H0, w: .275 / R0, vary: 1 }); n += m.count; m.removeFromParent(); m.geometry.dispose(); }
    const X = F.X = new FIR.Crowds(n, [30, n, n, n]), G_ = [2, 1, 0, 3].map(lod => FIR.tree({ ...SHAPE, lod, trunk: 1, one: lod === 2 ? 0 : 1 })), L = X.L; X.u.uFirL.value.set(3.4, 4.3, 8.5, 11); X.max = [6, 24];
    X.mesh('fir snow, near', G_[0].snow, crowdMat('fir snow', 0, CLOSE, { side: T.FrontSide }), L[0]); X.mesh('fir sprigs, near', G_[0].needles, crowdMat('fir sprigs', 0, BRUSH, { holes: 1 }), L[0]); const both = `if (vSn > .5) ${SNOW} else ${TEETH('texture2D(uFirT, vNu * 1.7).r')}`, star = t => `{ if (gl_FrontFacing) N = normalize(N + normalize(cross(dFdx(vP), dFdy(vP))) * .42); ${FIR.STAR('vP', 'N', 'texture2D(uNoise, vP.xz * .55 + vP.y * .43).g', t)} C = mix(gr_, wh_, sn_); C = mix(C, vec3(.62, .66, .80), (gl_FrontFacing ? 1. - sn_ : 0.) * .10 * smoothstep(.25, .9, vOu)); star_ = sn_; }`;
    X.mesh('firs', G_[1].all, crowdMat('firs mid', 1, both), L[1]); X.mesh('firs, far', G_[2].all, crowdMat('firs far', 2, star('texture2D(uFirT, vNu * 1.5).r')), L[2]); X.mesh('firs, farthest', G_[3].all, crowdMat('firs last', 3, star('.42')), L[3]); for (const C of L) for (const m of C.all) F.root.add(m);
  }

  F.make = () => {
    if (F.root || !rich()) return; const t0 = performance.now(); if (!VkLand.root) VkLand.make(); F.foot0 = DATA.village.things.length + 11; F.u.uFirT.value = FIR.tile(); F.u.uFirB.value = FIR.sprig(); F.u.uCru.value = VR.snowFace(); const root = F.root = new T.Group(); root.name = 'firs'; root.matrixAutoUpdate = false; const by = cards(); crowds(); things(by); root.updateMatrixWorld(true); root.matrixWorldAutoUpdate = false; root.visible = false; scene.add(root); F.ms = performance.now() - t0;
  };
  const eye = V(); let shed = 0;
  F.show = () => {
    /* in the chest the great tree and the little ones have real boughs too; what stands at the edge of the set stays the set's own there */
    const on = !G.room && rich() && (!!VR.im || !!F.root && VR.stage), box = on && !VR.im; if (on && !F.root) F.make(); F.u.uF3.value = on ? box ? 2 : 1 : 0; if (!F.root) return; F.root.visible = on; if (!on) return; eye.copy(VR.u.vrHead.value); F.u.uNearF.value = VR.persp === 'first' && !box ? 1 : 0; const X = F.X;
    if (box) { if (!F.box) for (const C of X.L) for (const m of C.all) m.visible = false; X.u.uFirE.value.set(eye.x, eye.y, eye.z, 0); } else if (F.box || X.due(eye, VR.me.look)) X.sort(F.S, eye, VR.me.look); F.box = box;
    { const t = F.tree, dx = eye.x - t.x, dz = eye.z - t.z, d = Math.hypot(dx, dz) + .01, far = Math.hypot(d, Math.max(eye.y - 6, 0)); F.u.uShed.value.y = box ? 0 : clamp((far - 26) / 2.5); F.great.visible = box || far < 28.5; F.plain.visible = !box && far > 26; /* from the giant's place it is 20: bough by bough it costs him nothing, and the plain one looked like shelves */
      for (const m of F.close) { const c = m.userData.c; m.visible = Math.hypot(eye.x - c[0], Math.max(eye.y - 6, 0), eye.z - c[1]) < 6.8 && ((c[0] - t.x) * dx + (c[1] - t.z) * dz) / 2.6 / d > -.38; /* what is behind the trunk is hidden */ } }
    /* the great tree lets go of its snow, a little with every blow */
    const t = village.things[GREAT - 1], want = t && t.hp0 ? clamp(1 - t.hp / t.hp0) * .8 : 0; if (want < shed) shed = want; shed = Math.min(want, shed + .006); F.u.uShed.value.x = shed;
  };
  { const s2 = VkSky.step; VkSky.step = () => { s2(); F.show(); }; }
  /* the cards of these trees are not drawn while the real boughs stand there */
  { const i0 = Stage.init; Stage.init = function () { i0.call(this); if (!rich()) return; const a = 'int id = int(aP.w + .5);', no = '{ gl_Position = vec4(0., 0., -9., 1.); return; }'; for (const [m, when] of [[VkWorld.mats.leaf, '!(aU.x > .499 && aU.y < .448) && (uF3 < 1.5 || (id & 511) > 0)'], [VkWorld.mats.set, `uF3 < 1.5 && aU.z * 65535. > ${DATA.village.things.length + 10}.5`]]) { if (!m.vertexShader.includes(a)) { console.warn('VR: the set has changed'); continue; } m.uniforms.uF3 = F.u.uF3; m.vertexShader = 'uniform float uF3;\n' + m.vertexShader.replace(a, `${a} if (uF3 > .5 && ${when}) ${no}`); } }; }
  vkFirst.early.push(w => { if (w === 'out' && rich()) { F.make(); F.root.visible = true; for (const C of F.X.L) for (const m of C.all) { m.count = Math.max(1, m.count); m.visible = true; } } return []; });
}
