/* ---------- The children, part one: faces ----------
   Little rascals of painted wood: eyes low in a round face, cheeks that push up when they grin, a button of a nose, jug ears, a gap
   where a milk tooth was. The face can smile, lift one brow and put out its tongue. Clothes: wee_wear.js; hair and hats: wee_hats.js. Each child
   carries what its face does in its own row of numbers (see VkWee.mark). The face is for a strong graphics card; a headset alone keeps
   the flat game's (wee_plain.js), with the hair and hats and clothes of these. */
const VkWee = { on: VkP.on, vast: { value: V(0, 9, 9) }, eye: [.0595, .151, .098] };
{
  const { rd, rr, gau, seg, furRing } = VkP.shape, S = Math.sin, C = Math.cos, [EX, EY, EZ] = VkWee.eye, ER = .0395, MY = .061, MW = .046, CY = .158, RX = .158, RY = .172, RZ = .152;
  const cutY = ax => MY + .013 * Math.min(1, (ax / MW) ** 2), cutP = a => { const s = S(Math.acos((MY - CY) / RY)); return Math.acos((cutY(Math.abs(S(a)) * s * RX * .95) - CY) / RY); };
  /* the wood itself. a: round the head, 0 in front; p: down from the crown */
  const skull = (a, p, o) => {
    const sp = S(p), z0 = C(a) * sp, y = CY + C(p) * RY, low = sstep(.10, -.01, y), front = sstep(-.15, .5, z0); let X = S(a) * sp * RX * mix(1, .90, low), Z = z0 * RZ * mix(1, z0 > 0 ? .97 : .88, low), d = 0; const ax = Math.abs(X), sg = Math.sign(X);
    if (front > 0) {
      d += .020 * gau(ax - .078, .042) * gau(y - .098, .040) - .013 * gau(ax - EX, .036) * gau(y - EY, .032) + .004 * gau(y - .204, .016) * sstep(.10, .05, ax) + .007 * gau(ax, .042) * gau(y - MY, .026) + .011 * gau(ax, .030) * gau(y - .020, .024) - .0050 * gau(ax, .030) * gau(y - .042, .008);
      d -= .0055 * gau(ax - .031 - (.108 - y) * .60, .0075) * sstep(.056, .070, y) * sstep(.112, .100, y) + .0045 * gau(ax - .066, .008) * gau(y - .068, .010) + .003 * gau(ax, .005) * gau(y - .084, .010); X += sg * front * .012 * gau(ax - .100, .045) * gau(y - .096, .040); }
    o.x = X; o.y = y; o.z = Z + d * front; return front; };
  const skinZ = (x, y) => { const q = {}, p = Math.acos(clamp((y - CY) / RY, -1, 1)); skull(Math.asin(clamp(x / (S(p) * RX * .97 + 1e-4), -.99, .99)), p, q); return q.z; };
  const face = (f, D, v) => {
    const nu = seg(D, 62), col = u => { const t = u * 2 - 1; return Math.PI * (.34 * t + .66 * t * t * t); }; f.bone = 1; f.as(VkPPAINT, 'skin', 1, 1);
    const shade = o => { const ax = Math.abs(o.x); o.ao = o.z < .02 ? 1 : clamp(1 - .38 * gau(ax - EX, .034) * gau(o.y - EY - .016, .020) - .4 * sstep(.022, -.012, o.y) - .30 * gau(ax - .026, .009) * gau(o.y - .104, .012) - .16 * gau(ax - .031 - (.108 - o.y) * .6, .007) * sstep(.056, .07, o.y) * sstep(.112, .10, o.y), .2, 1); };
    f.surf(nu, seg(D, 30), (u, w, o) => { const a = col(u); skull(a, (1 - Math.pow(1 - w, 1.25)) * cutP(a), o); shade(o); if (w > .985 && o.z > .1 && Math.abs(o.x) < MW) { o.z -= .003; o.ao *= .55; } }, 0, 1);
    f.surf(nu, seg(D, 15), (u, w, o) => { const a = col(u), fr = skull(a, mix(cutP(a), 2.95, w), o), ax = Math.abs(o.x), hw = mix(MW * 1.02, .115, sstep(MY, .018, o.y)); shade(o); o.a = fr * sstep(1, .55, ax / hw) * (1 - .55 * sstep(.0, -.012, o.y)); if (w < .02 && o.z > .1 && ax < MW) { o.z -= .003; o.ao *= .55; } }, 0, 1);
    if (D) { /* inside the mouth: a dark hollow that stays behind the skin, milk teeth with a gap, a tongue */
      f.as(WET, 0x2a0508, 1, 1); f.surf(seg(D, 16), seg(D, 8), (u, w, o) => { const a = (u - .5) * Math.PI, p = (w - .5) * Math.PI; o.x = S(a) * C(p) * MW * .98; o.y = MY - .006 + S(p) * .026; o.z = Math.min(.128, skinZ(o.x, o.y) - .009) - C(a) * C(p) * .042; o.ao = .35; o.a = w < .5 ? .9 : 0; }, 0, 0);
      for (const lo of [0, 1]) { f.as(BONE, 0xf4ead4, 1, 1); for (let i = 0; i < 6; i++) { if (!lo && i === v.gap) continue; const x = (i - 2.5) * (lo ? .0098 : .0118), z = skinZ(x, MY) - (lo ? .0135 : .0105), h = lo ? .0080 : .0108 + (i === 2 || i === 3 ? .0028 : 0); f.surf(D === 2 ? 6 : 4, 2, (u, w, o) => { const q = u * TAU, c = w > .7 ? 1 - (w - .7) * 1.1 : 1; o.x = x + S(q) * .0062 * c; o.z = z + C(q) * .0040 * c; o.y = lo ? MY - .003 - h + w * h : cutY(Math.abs(x)) + .002 + h - w * h - .003; o.a = lo * sstep(1, .55, Math.abs(x) / (MW * 1.02)) * .96; o.ao = .8; }, 1, lo ? 0 : 1); } }
      f.as(WET, 0xb8404a, 1, 8); f.surf(seg(D, 12), seg(D, 9), (u, w, o) => { const a = u * TAU, k = Math.pow(Math.max(0, 1 - Math.pow(w * 2 - 1, 6)), .5) * (w > .5 ? 1 : .9); o.x = S(a) * .0195 * k; o.y = MY - .0135 + C(a) * .0062 * k - .0014 * gau(S(a), .3) * (C(a) > 0 ? 1 : 0); o.z = mix(.070, .110, w); o.a = w; o.b = 0; o.ao = .75; }, 1, 1); }
    /* lips no redder than a child's */
    for (const lo of [0, 1]) { f.as(VkPPAINT, 'skin', 1, 1); f.pal = -1; f.c[0] = lo ? .56 : .50; f.c[1] = lo ? .285 : .235; f.c[2] = lo ? .235 : .19; const pts = []; for (let i = 0; i <= 10; i++) { const x = (i / 5 - 1) * MW * 1.02, y = cutY(Math.abs(x)); pts.push([x, y + (lo ? -.0030 : .0026) * (1 - (i / 5 - 1) ** 2 * .8), skinZ(x, y) - .0012 + lo * .0022]); } f.rope(pts, t => (lo ? .0036 : .0030) * Math.pow(S(clamp(t, .03, .97) * Math.PI), .5), seg(D, 16), seg(D, 5), { a: t => lo * Math.pow(S(clamp(t) * Math.PI), .4) }); }
    for (const e of [-1, 1]) { f.as(VkPEYE, 0xf6f1e6, 1, 2); f.surf(seg(D, 22), seg(D, 10), (u, w, o) => { const a = u * TAU, p = w * 1.75; o.x = e * EX + S(a) * S(p) * ER; o.y = EY + C(a) * S(p) * ER; o.z = EZ + C(p) * ER; o.a = e; }, 1, 1);
      f.as(VkPPAINT, 'skin', .93, 3); f.surf(seg(D, 16), seg(D, 6), (u, w, o) => { const a = (u - .5) * 3.0, p = mix(.17, 1.75, w), r = ER * 1.07; o.x = e * EX + S(a) * C(p) * r; o.y = EY + S(p) * r; o.z = EZ + C(a) * C(p) * r; o.a = e; o.b = w; o.t = w < .12 ? .34 : 1; o.ao = .92; }, 0, 0);
      if (v.girl && D === 2) { f.as(HAIR, 0x1d120b, 1, 3); for (let i = 0; i < 9; i++) { const a = e * mix(-.25, 1.15, i / 8), r = ER * 1.08; f.lock(e * EX + S(a) * C(.17) * r, EY + S(.17) * r, EZ + C(a) * C(.17) * r, S(a) * .9 + e * .15, .30, C(a) * .7, .0135 * (.7 + .5 * i / 8), .0011, 0, 1, .2, { seg: 2, fall: -.55, w: e, b: .05 }); } }
      f.as(VkPPAINT, 'skin', .90, 4); f.surf(seg(D, 16), seg(D, 4), (u, w, o) => { const a = (u - .5) * 3.0, p = mix(-.56, -1.5, w), r = ER * 1.055; o.x = e * EX + S(a) * C(p) * r; o.y = EY + S(p) * r; o.z = EZ + C(a) * C(p) * r; o.a = e; o.b = w; o.t = w < .1 ? .62 : 1; o.ao = .92; }, 0, 1); }
    /* a button, turned up */ f.as(VkPPAINT, 'skin', 1.02, 1); f.ball(0, .110, .156, .0205 * v.nose, seg(D, 16), seg(D, 9), 1.10, .92, .88); for (const e of [-1, 1]) { f.ball(e * .0145 * v.nose, .105, .152, .0105 * v.nose, seg(D, 9), seg(D, 6), 1, .82, 1.05); if (D === 2) { f.as(VkPPAINT, 'skin', .32, 1); f.ball(e * .0078 * v.nose, .0955, .1655, .0036, 6, 4, 1.2, .8, 1); f.as(VkPPAINT, 'skin', 1.02, 1); } }
    /* ears that catch every secret, unless a kerchief is over them */ if (v.ear) for (const e of [-1, 1]) { f.as(VkPPAINT, 'skin', .98, 0); const k = v.ear, at = (t, r, lift) => { const h = C(t) * r * .040 * k, d = S(t) * r * .027 * k; return [e * (.143 + (d + .027 * k) * .62 + lift), .122 + h, .004 - d * .80 - .012]; }; for (const back of [0, 1]) f.surf(seg(D, 18), seg(D, 6), (u, w, o) => { const rim = Math.pow(S(clamp(w) * Math.PI), 2) * .008 + gau(w - .86, .13) * .007, q = at(u * TAU, w, back ? -.007 : rim - (w < .5 ? .006 * (1 - w * 2) : 0)); o.x = q[0]; o.y = q[1]; o.z = q[2]; o.ao = back ? .7 : .45 + .55 * sstep(.2, .8, w); }, 1, (e > 0 ? 1 : 0) ^ back); }
    /* brows: short, tousled, ready to go up */ f.as(HAIR, 'hair', .92, 1); const n = seg(D, 34); for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const t = rd(), x = mix(.026, .092, t), y = .2065 + S(t * 2.7) * .010 + rr(-1, 1) * .0036; f.lock(e * x, y, skinZ(x, y) + .0015, e * mix(.45, .95, t), mix(.55, -.05, t) + rr(-.2, .2), .22, .021 * rr(.7, 1.25), D === 2 ? .0026 : .0046, 0, .3, .95, { seg: D === 2 ? 2 : 1, fall: .3, tint: rr(.75, 1.2), b: .55 + .45 * sstep(.6, .0, t) }); }
  };
  /* --- hair and caps --- */
  const lineP = a => { const b = Math.abs(a); return b < 1.05 ? mix(.80, .95, sstep(.2, 1.05, b)) : b < 1.62 ? mix(.95, 1.52, sstep(1.05, 1.62, b)) : mix(1.52, 2.32, sstep(1.62, 2.3, b)); };
  const shock = (f, D, o2 = {}) => { /* a cap of hair close to the head, then locks in their hundreds */
    f.as(HAIR, 'hair', .62); const wrap = u => { const t = u * 2 - 1; return Math.PI * t; }; f.surf(seg(D, 68), seg(D, o2.from ? 9 : 16), (u, w0, o) => { const w = mix(o2.from || 0, 1, w0), a = wrap(u), p = w * lineP(a), q = {}; skull(a, Math.max(.001, p), q); const k = 1.055 + .012 * S(a * 34 + S(p * 6 + a * 3) * 2) + .010 * S(a * 13 + 1) - .045 * sstep(.86, 1, w); o.x = q.x * k; o.y = CY + (q.y - CY) * k; o.z = q.z * k; o.t = .80 + .35 * S(a * 34 + S(p * 6 + a * 3) * 2); o.ao = .62 + .3 * (1 - w); }, 1, 1);
    const n = Math.round(seg(D, o2.n || 520) * .62), q = {}; f.as(HAIR, 'hair', 1); for (let i = 0; i < n; i++) { const a = o2.side ? (rd() < .5 ? -1 : 1) * rr(o2.side, Math.PI) : rr(-Math.PI, Math.PI) /* under a hat: none in front, where it would come out through the brim */, top = o2.top || .25, w = mix(top, .98, Math.pow(rd(), .8)), p = w * lineP(a); skull(a, p, q); const nx = q.x / .16, ny = (q.y - CY) / .17, nz = q.z / .155, tx = S(a) * C(p), ty = -S(p), tz = C(a) * C(p), side = rr(-.32, .32) + (o2.sweep || 0) * C(a); f.lock(q.x * 1.05, CY + (q.y - CY) * 1.05, q.z * 1.05, tx + nx * .16 + C(a) * side, ty + ny * .16, tz + nz * .16 - S(a) * side, (o2.len || .058) * rr(.7, 1.25), D === 2 ? .0052 : .0088, nx, ny, nz, { seg: D === 2 ? 3 : 1, fall: .22, wave: .008, ph: rd() * 6, tint: rr(.66, 1.28), tx: nx * .05, tz: nz * .05 }); } };
  const fringe = (f, D, n0, len, y0) => { f.as(HAIR, 'hair', 1); const n = Math.round(seg(D, n0) * .66); for (let i = 0; i < n; i++) { const t = rr(-1, 1), x = t * .118, y = y0 - t * t * .034 + rr(-.012, .010); f.lock(x * 1.02, y, skinZ(x, y) + .006, t * .45 + rr(-.25, .25), -.72, .42, len * rr(.65, 1.2), D === 2 ? .0044 : .0080, t * .4, .4, .85, { seg: D === 2 ? 3 : 1, fall: .62, tint: rr(.68, 1.26), wave: .007, ph: i }); } };
  VkWee.hair = { shock, fringe, skull, skinZ, lineP };

  /* one child: clothes (wee_wear.js), face, then hair and what sits on it (wee_hats.js) */
  VkWee.count = []; VkP.make2 = (i, D) => {
    VkP.shape.reseed(40 + i); const f = new VkPform(D === 2 ? 46000 : D ? 16000 : 6000), girl = i % 3 === 2, v = { girl, gap: [2, 3, 9, 2, 4, 3, 9, 1, 2][i % 9], nose: [1, 1.12, .92, 1.05, .9, 1, 1.15, .95, .88][i % 9], ear: [1.05, 1.25, 0, 1.3, 1, .8, 1.15, 0, 0][i % 9] };
    VkWee.body(f, D, i); VkP.shape.reseed(340 + i); f.bone = 1; f.M = null; face(f, D, v); f.bone = 1; VkWee.head(f, D, i); f.M = null; VkWee.count.push([i, D, f.m / 3]); return f.geo(); };
  VkP.kidEye = [EX, EY, EZ];

  /* --- what the face can do. Rows 7 to 9 of a figure's numbers hold a villager's wounds; a child has none, ever, and its last number
     there is -1: 7: how dark it is where it hides, how its eyes shine, its grin. 8: tongue, one brow up. 9: flour, soot, freckles.
     Row 5's last number: how much anyone looks up at the giant instead of at Krampus --- */
  VkWee.mark = d => { d[31] = d[35] = d[39] = -1; };
  if (VkWee.on) { const look0 = VkP.look; VkP.look = () => {
    look0(); const m = VkP.mat; let v = m.vertexShader, s = m.fragmentShader, ok = 1; const put = (t, a, b) => { if (!t.includes(a)) { ok = 0; return t; } return t.replace(a, b); };
    v = put(v, 'uniform vec3 uEM, uHero, uGust;', 'uniform vec3 uEM, uHero, uGust, uVast;'); v = put(v, 'lag = 0.; if (b < 2) p.xz *= d1.w;', 'lag = 0.; vec4 kd = dt_(7), ke = dt_(8); bool wee = kd.w < -.5; if (!wee) kd = ke = vec4(0.); vec3 hr = mix(uHero, uVast, clamp(dt_(5).w, 0., 1.)); if (b < 2 && !wee) p.xz *= d1.w;');
    v = put(v, 'vec3 L = (uHero - ', 'vec3 L = (hr - '); v = put(v, '- .16 * bl + .10 * fear - .10)', '- .16 * bl + .10 * fear - .10) + kd.z * (part == 3 ? .10 : -.30)');
    v = put(v, 'vO = part == 2 ? vO : position; vR = normal;', `if (wee && part == 1) { float ax = abs(position.x), sg = sign(position.x), y = position.y, gm = exp(-((ax - .047) * (ax - .047) + (y - .071) * (y - .071)) * 1736.11) * step(.05, position.z), gc = exp(-((ax - .080) * (ax - .080) + (y - .104) * (y - .104)) * 865.05) * step(.02, position.z); p += kd.z * (gm * vec3(sg * .0075, .0125, -.0040) + gc * vec3(sg * .0030, .0085, .0070)); if (aP.w > .4 && position.x > 0.) p.y += ke.y * .020 * aP.w; }
  else if (wee && part == 8) { /* first over the lip, then down */ float tw = max(0., aP.z - .56) / .44; p.y += ke.x * .0075 - gape * .048 * (1. - .78 * ke.x) - ke.x * .040 * tw * tw; p.z += ke.x * (.090 * aP.z - .010 * tw * tw); p.x *= 1. + .30 * ke.x * aP.z; p.x += ke.x * tw * sin(uTime * 13.) * .005; }
  vO = part == 2 ? vO : position; vR = normal;`);
    s = put(s, 'glow = 0., snow = 1.; vec2 h = vec2(0.);', `glow = 0., snow = 1.; vec2 h = vec2(0.); vec4 kd_ = vec4(0.), ke_ = vec4(0.), kf_ = vec4(0.);
  kd_ = wt_(7); if (kd_.w < -.5) { ke_ = wt_(8); kf_ = wt_(9); } else kd_ = vec4(0.);
  bool wee = kd_.w < -.5;`);
    /* the second half gets its own way to the numbers. Grown-ups never have -1 there */
    s = put(s, 'float gau_(vec2 d, float s) {', `
#ifndef USE_SKINNING
uniform highp sampler2D boneTexture;
#endif
vec4 wt_(int i) { int z = textureSize(boneTexture, 0).x, j = 52 + i; return texelFetch(boneTexture, ivec2(j % z, j / z), 0); }
float gau_(vec2 d, float s) {`);
    /* a child has no wounds and never wears blood, whatever else changes here */
    s = put(s, 'C = mix(C, vec3(.20, .004, .008) * (.6 + .8 * n2), bw * .95);', 'if (wee) bw = 0.; C = mix(C, vec3(.20, .004, .008) * (.6 + .8 * n2), bw * .95);');
    s = put(s, 'float d = acos(clamp(dot(q, L), -1., 1.)), sd', 'float d = acos(clamp(dot(q, L), -1., 1.)) * (wee ? .82 : 1.), sd');
    s = put(s, 'if (b == 2.) { vec2 ck', `if (b == 2. && wee) { /* red cheeks, a red tip of the nose, freckles for some */ float f = step(.03, vO.z), bl = gau_(vec2(abs(vO.x) - .082, vO.y - .098), .034) * f; C = mix(C, C * vec3(1.06, .54, .46) + vec3(.02, 0., 0.), bl * (.50 + .20 * fn)); C = mix(C, C * vec3(1.06, .62, .54), gau_(vec2(vO.x, vO.y - .112), .016) * step(.158, vO.z) * .55);
        vec2 fq = vO.xy * 92. + vec2(0., vO.x * 14.), fi = floor(fq); vec2 fh = fract(sin(vec2(dot(fi, vec2(12.99, 78.23)), dot(fi, vec2(39.35, 11.13)))) * 43758.5); float fz = smoothstep(.24, .06, length(fract(fq) - .28 - fh * .44)) * (.35 + .65 * fh.y) * step(.42, fract(fh.x * 7. + fh.y * 3.)) * f * smoothstep(.105, .075, abs(vO.x)) * smoothstep(.036, .012, abs(vO.y - .118 + abs(vO.x) * .12)); C = mix(C, C * vec3(.50, .30, .18), fz * kf_.z * near); }
      else if (b == 2.) { vec2 ck`);
    s = put(s, 'vec3 c = C * L; if (k ==', `if (wee) { float dk = 1. - .95 * kd_.x; L *= dk; S *= dk; Lm *= dk; Lw *= dk; float sn_ = texture2D(uNoise, vO.xy * 3.1 + vO.z * 2.).g; if (k != ${VkPEYE}. && b > .5) { float fl_ = smoothstep(.66, .40, sn_) * kf_.x; C = mix(C, vec3(.80, .76, .68), clamp(fl_ * (.55 + .5 * up), 0., .92)); C *= 1. - .82 * smoothstep(.50, .62, sn_) * kf_.y; } }
  vec3 c = C * L; if (k ==`);
    s = put(s, 'gl_FragColor = vec4(aces(c * uExp) * 1.02, 1.); }', `if (wee && k == ${VkPEYE}.) { float gz = max(dot(N, V_), 0.); c += C * kd_.y * vec3(1.30, 1.06, .74) * (.45 + .55 * gz) + vec3(1.5, 1.25, .85) * kd_.y * smoothstep(.9965, .9985, dot(normalize(vN), normalize(V_ + vec3(-.30, .42, .1)))); }
  gl_FragColor = vec4(aces(c * uExp) * 1.02, 1.); }`);
    if (!ok) { console.warn('VR: the shader of the figures changed, the children keep their faces still'); VkWee.still = 1; return; } m.vertexShader = v; m.fragmentShader = s; m.uniforms.uVast = VkWee.vast; };
  { const d0 = VkP.dressKid; VkP.dressKid = c => { d0(c); const K_ = VkKids.get(c), q = K_ && K_[0].folk; if (q && !q.wee) { q.wee = 1; VkWee.mark(q.d); q.d[38] = [1, 0, .8, 0, 1, .7, 0, 1, 0][c.v % 9]; } }; }
  }
}
