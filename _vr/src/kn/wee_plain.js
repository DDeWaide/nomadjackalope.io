/* ---------- The children, part seven: the same nine for a headset alone ----------
   A headset alone draws the children with the flat game's own light, and from the flat game they keep the face, the arms' and legs' way of
   moving and the voice. Clothes, hair and hats are those of wee_wear.js and wee_hats.js in their simplest grade, about five thousand
   triangles for a child; the stitching, the roses and the stripes are painted here in a few lines of their own. On a strong graphics card
   only the shadow and the golden shape behind furniture come from here, so that they fit the clothes. */
{
  const W = VkWee, S = Math.sin, C = Math.cos, FACE = SKIN;
  const TINY = () => { const g = new T.BufferGeometry(), f = (n, s) => new T.Float32BufferAttribute(new Float32Array(n * s), s); g.setAttribute('position', f(3, 3)); g.setAttribute('normal', f(3, 3)); g.setAttribute('color', f(3, 3)); g.setAttribute('aK', f(3, 2)); g.setIndex([0, 1, 2]); return g; };
  /* the flat game's nightshirts are not sewn at all: they would only be thrown away */
  if (typeof W.body === 'function' && typeof W.head === 'function') kidParts = () => ({ body: TINY(), head: TINY(), arm: TINY(), leg: TINY() });

  /* what a corner is made of there: skin stays skin, wool, felt and linen are cloth. A kind above 8 is painted below */
  const KIND = { [VkPPAINT]: SKINK, [VkPFELT]: CLOTH, [VkPSNOW]: CLOTH, [VkPFIRE]: CLOTH };
  /* the corners of one bone, with the colours this child has, as a shape the flat game knows. add: another such shape to join */
  const cut = (f, bone, pal, motif, add) => {
    const id = new Int32Array(f.n).fill(-1); let n = 0, m = 0; for (let i = 0; i < f.n; i++) if (f.B[i * 4] === bone) id[i] = n++; for (let i = 0; i < f.m; i += 3) if (id[f.I[i]] >= 0) m += 3; const a = add ? add.attributes : null, na = add ? a.position.count : 0, ma = add ? add.index.count : 0;
    const P = new Float32Array((n + na) * 3), N = new Float32Array((n + na) * 3), Q = new Float32Array((n + na) * 3), K_ = new Float32Array((n + na) * 2), A = new Float32Array((n + na) * 2), I = new Uint16Array(m + ma);
    for (let i = 0; i < f.n; i++) { const o = id[i]; if (o < 0) continue; const p = f.A[i * 4], c = p >= 0 ? pal[p] : null, k = f.K[i * 2]; for (let q = 0; q < 3; q++) { P[o * 3 + q] = f.P[i * 3 + q]; N[o * 3 + q] = f.N[i * 3 + q]; Q[o * 3 + q] = f.C[i * 3 + q] * (c ? c[q] : 1); } K_[o * 2] = k === VkPBAND ? [VkPBAND, 19, 20][motif] : KIND[k] === undefined ? k : KIND[k]; K_[o * 2 + 1] = f.K[i * 2 + 1]; if (k === VkPBAND || k === W.ROSE || k === W.LOOM) { A[o * 2] = f.A[i * 4 + 2]; A[o * 2 + 1] = f.A[i * 4 + 3]; } }
    let j = 0; for (let i = 0; i < f.m; i += 3) if (id[f.I[i]] >= 0) for (let q = 0; q < 3; q++) I[j++] = id[f.I[i + q]];
    if (add) { P.set(a.position.array.subarray(0, na * 3), n * 3); N.set(a.normal.array.subarray(0, na * 3), n * 3); Q.set(a.color.array.subarray(0, na * 3), n * 3); K_.set(a.aK.array.subarray(0, na * 2), n * 2); for (let i = 0; i < ma; i++) I[j++] = add.index.array[i] + n; }
    const g = new T.BufferGeometry(), at = (k, v, s) => g.setAttribute(k, new T.BufferAttribute(v, s)); at('position', P, 3); at('normal', N, 3); at('color', Q, 3); at('aK', K_, 2); at('aPat', A, 2); g.setIndex(new T.BufferAttribute(I, 1)); return g; };
  /* the flat game's face without its hair: round eyes, red cheeks */
  const face = (skin, hair, ears) => part((B, a) => { a(ball(.155, 15), skin, 0, .152, 0); a(ball(.022, 7), [skin, .93], 0, .135, .153); for (const e of [-1, 1]) { a(ball(.034, 9), 0xfdf6ea, e * .058, .168, .124, 0, 0, 0, 1, 1.05, .7); a(ball(.018, 8), 0x1a1512, e * .056, .166, .147); a(ball(.038, 8), 0xe58474, e * .094, .1, .113, 0, 0, 0, 1, .8, .5, { k: SKINK }); if (ears) a(ball(.028, 7), skin, e * .152, .14, 0, 0, 0, 0, .5, 1, .8); a(rbox(.05, .012, .02, .005), hair, e * .058, .222, .134, 0, 0, e * -.3); } });

  { const mf0 = makeFigureParts; makeFigureParts = () => {
    mf0(); const rgb = h => { _c.set(h); return [_c.r, _c.g, _c.b]; }, of = (l, k) => l[k % l.length], hairs = [0xb48a4a, 0x6b4526, 0xc9a86a, 0x9c5a2a, 0x3a2618, 0xb89458, 0x7a5228, 0xa87c42, 0x8f6a3a];
    for (let i = 0; i < 9; i++) { const h = W.HUE[i], hair = hairs[i], skin = of(FACE, i), pal = [of(W.linen, i), of(h.two, i), of(h.vest, i + 1), of(h.scarf, i), hair, skin, of(h.hat, i)].map(rgb), f = new VkPform(5000); VkP.shape.reseed(40 + i); W.body(f, 0, i, 1); VkP.shape.reseed(340 + i); f.bone = 1; f.M = null; W.head(f, 0, i); f.M = null;
      const P = PARTS.kids[i], old = [P.body, P.head, P.arm, P.leg]; P.body = cut(f, 0, pal, i % 3); P.head = cut(f, 1, pal, i % 3, face(skin, hair, i % 3 !== 2 && i !== 7)); P.arm = cut(f, 3, pal, i % 3); P.leg = cut(f, 5, pal, i % 3); old.forEach(g => g.dispose()); } }; }

  { const mm0 = makeMaterials; makeMaterials = (...a) => { const r = mm0(...a), lod = s => s.replace(/texture2D\(uNoise, (u \* [\d.]+)\)/g, 'textureLod(uNoise, $1, 1.)');
    VkM.kid = live({ side: T.DoubleSide, vHead: 'attribute vec2 aPat; varying vec2 vPat;', vBody: 'vPat = aPat;', fHead: 'varying vec2 vPat;', fColor: `
  { vec2 af_ = fwidth(vPat); float uf_ = length(fwidth(vO)); if (k > 8.5) { vec4 vA = vec4(vPat, 0., 0.); vec2 h = vec2(0.); soft = .5; gl = .05; sp = 9.;
    if (k == ${VkPBAND}. || k > 18.5) { /* cross-stitch */ vec2 q = vec2(vA.x * 20., fract(vA.y) * 11.), c = floor(q); float far = smoothstep(.9, 2.4, max(af_.x * 20., af_.y * 11.)), p = abs(mod(c.x, 20.) - 10.), v = abs(c.y - 5.), s = p + v, a1 = step(s, 2.5) + step(abs(s - 5.), .1), a2 = step(abs(s - 8.), .1) * step(v, 3.5) + step(8.5, p) * step(v, 1.5), a3 = step(4.5, v), mo = k < 10. ? 0. : k < 19.5 ? .5 : 1.;${W.glsl.MOTIF}
      float lum = dot(C, vec3(.33)); vec3 one = lum > .22 ? vec3(.52, .025, .035) : vec3(.80, .74, .60), two = lum > .22 ? (mo > .66 ? vec3(.035, .06, .20) : mo > .33 ? vec3(.02, .016, .018) : vec3(.05, .16, .10)) : vec3(.72, .42, .09), P_ = mix(mix(mix(C, one, clamp(a1, 0., 1.)), two, clamp(a2, 0., 1.)), one * .8, a3 * .8); C = mix(P_, mix(C, one, .34), far); }
    else if (k == ${W.ROSE}.) {${lod(W.glsl.FLOWERS)}}
    else if (k == ${W.LOOM}.) {${lod(W.glsl.STRIPES)}}
    else if (k == ${W.CURL}.) { float s_ = textureLod(uNoise, u * 11., 1.).g; C *= .50 + .90 * s_; h = vec2(s_ - .5) * .8; soft = .7; }
    else if (k == ${VkPKNIT}.) { vec2 q = vec2((g3.y > .75 ? vO.x : g3.x > g3.z ? vO.z : vO.x) * 118., vO.y * 92.); float cx = fract(q.x) - .5, y2 = q.y + abs(cx) * 1.5, f = smoothstep(1.6, .5, uf_ * 118.); C *= mix(.80, .52 + .62 * pow(.5 + .5 * cos(6.2832 * y2), .6) * (1. - abs(cx) * 1.3), f); }
    else { /* leather */ gl = .32; sp = 34.; soft = 0.; }
    N = normalize(N + tg * h.x + bt * h.y); } }` }); VkM.kid.name = 'kid'; return r; }; }
}
