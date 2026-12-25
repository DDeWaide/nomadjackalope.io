/* ---------- The Christmas trimmings of the forest: how they are painted ----------
   Three shaders. The solid things go through the game's own painted(), so snow, haze, the trip's wandering colours and the lantern are those of
   everything else. A glass ball is a small sheet turned to the eye, on which every point finds the ball by itself: it is perfectly round, each eye
   sees its own reflections, and it costs two triangles. What glass, gold and berries reflect is worked out: sky, firs, snow with the light of
   the camp on it, the fire and candles. The flames are those of the village (kn/zz_wick.js): slim, blue at the foot, bright in their hearts. */
{
  const FIRE_ = `vec2(${FIRE.x.toFixed(2)}, ${FIRE.z.toFixed(2)})`;
  vkTrim.u = { uTrW: { value: new T.Vector4() }, uTrE: { value: new T.Vector4(0, 9, 0, 0) }, uTrL: { value: new T.Vector4(4.9, 5.9, 3.3, 4.1) }, uTrB: { value: null }, uTrT: { value: [0, 1, 2, 3].map(() => new T.Vector4()) }, uTrEl: VR.u.vrEyeL, uTrEr: VR.u.vrEyeR };

  /* --- how they move. j: the tree they sit on (x z, and how high up in its own size); 0 0: the posts. w: the number of a swag + how far down it hangs --- */
  const MOVE = `
uniform vec4 uTrW, uTrE, uTrT[4]; uniform float uNearF;
/* what somebody has just touched (zz_trim4_touch.js): how it swings at a */
vec2 trTouch(vec3 a, float k){ vec3 p = a - uTrT[0].xyz, q = a - uTrT[2].xyz; return uTrT[1].xy * exp(-dot(p, p) * uTrT[0].w * k) + uTrT[3].xy * exp(-dot(q, q) * uTrT[2].w * k); }
vec3 trMove(vec3 a, vec3 j, float w){ /* the tree sways as painted() makes it sway */
  float own = abs(j.x) + abs(j.y) < .001 ? 3.33 : 1., b = (.012 + uTrip * uTrip * .05 * uGent) * j.z, p = uTime * (.9 + uTrip * .5) + j.x * .23 + j.y * .19;
  vec3 o = vec3(sin(p) * b + sin(p * 2.3 + j.z * own) * b * .3, sin(uTime * .8 + length(j.xy) * .22) * uTrip * uTrip * uGent * j.z * own * .035, cos(p * .8) * b * .7);
  float n = floor(w), m = (w - n) * 1.0417; if (m > .001) { /* a swag swings in the wind, most in its middle */ float s = n * 2.4 + dot(a.xz, vec2(.21, .17)); vec2 g = uTrW.xy * (.55 + .30 * sin(uTime * 1.25 + s) + .15 * sin(uTime * 2.9 + s * 1.7)); o.xz += (g * .17 + vec2(sin(uTime * .83 + s), cos(uTime * .71 + s * 1.3)) * .012) * m; o.xz += trTouch(a, 1.) * .34 * sqrt(m); o.y += (dot(g, g) * .03 + .006 * sin(uTime * 1.7 + s)) * m; } else o.xz += trTouch(a, 1.5) * .035;
  if (uNearF > .5 && own < 2.) { /* boughs end an arm's length before his face (17_firs.js), and so does what hangs on them */ float d = distance(cameraPosition, a); if (d < .92) { vec2 t = j.xy - a.xz; float l = length(t) + .001; o.xz += t / l * min(l, (.92 - d) * 1.25); } }
  return o; }
vec3 trHang(vec3 p, vec3 a, float s){ float t = uTime * (1.7 + s * .8) + s * 40.; vec2 e = uTrW.xy * .20 * (.6 + .4 * sin(t * .37)) + vec2(sin(t), cos(t * .83 + s * 9.)) * (.018 + .030 * uTrW.z + .045 * uTrip * uTrip * uGent) + trTouch(a, 1.); vec3 d = p - a; d.xz -= e * d.y; d.y *= 1. - .5 * dot(e, e); return a + d; }
`, EYE = `(cameraPosition - (uTrEl.w > .5 ? (${VR.pairs ? 'VR_COPY == 1' : 'false'} ? uTrEr.z : uTrEl.z) : 0.) * vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]))`;

  /* --- what a shiny thing at p sees when it looks along r --- */
  const ENV = `
/* one row of firs on the edge of sight: how high they stand at a, f of them all round */
float trRow(float a, float f, float lo, float hi, float s){ float x = a * f + s, q = abs(fract(x) - .5) * 2., n = texelFetch(uNoise, ivec2(int(mod(floor(x) * 17. + s * 31., 256.)), 77), 0).r; return mix(lo, hi, n) * (1. - q) + lo * .35; }
/* w: how much of all this one point of the picture takes in. Whatever is finer is blurred, or the glass would glitter like sand */
#define TRL(k) max(log2((k) * 256. * w), 0.)
vec3 trEnv(vec3 p, vec3 r, float w){ w = max(w, .0008);
  float tr = uTrip * uTrip * uGent, e = r.y, a = atan(r.z, r.x) * .1591549, win = smoothstep(.15, .6, uSnow); vec3 snow = mix(uSunC * vec3(.05, .035, .015), uSunC * .72 + uHaze * .9, win);
  vec3 c = mix(uHaze * 3.2 + uSunC * .10, uHaze * .7 + vec3(.002, .004, .012), smoothstep(-.02, .55, e));
  if (tr > .01) { float b = textureLod(uNoise, vec2(a * 2. + uTime * .006, .18), TRL(.4)).g; c += pal(a * 3. + e * 1.2 + uTime * .05) * tr * smoothstep(.45, .85, b + .3 - abs(e - .45) * .7) * smoothstep(.02, .2, e) * .26; }
  { float k = dot(r, uSunD); c += (uSunC * 2.4 + .12) * smoothstep(.9962 - w * .05, .9990, k) + uSunC * .22 * pow(max(k, 0.), 24.); }
  { /* the ground, with the light of candles and fire on it, hollows and shadows */ float k = min(max(p.y, .3) / max(-e, .02), 30.), kw = k * w * (1. + min(k, 12.) / max(p.y, .5)); vec3 g = p + r * k; float l = textureLod(uLF, (g.xz - uLFr.xy) / uLFr.zw, 0.).r, n = textureLod(uNoise, g.xz * .11, max(log2(kw * 28.), 0.)).g, n2 = textureLod(uNoise, g.xz * .37, max(log2(kw * 95.), 0.)).b; vec2 q = g.xz - ${FIRE_};
    c = mix(c, snow * (.22 + 1.05 * smoothstep(.28, .72, n * .7 + n2 * .3)) * mix(.30, 1., smoothstep(-1., -.30, e)) + uWarm * l * l * .8 * uLFOn + vec3(1., .40, .10) * .85 * exp(-dot(q, q) * .045), smoothstep(.015, -.03, e)); }
  { /* the firs all round: a pale row far off, a dark one close by with snow on its boughs */ float d = max(w * .8, .008), h = trRow(a, 41., .10, .27, .3), s = textureLod(uNoise, vec2(a * 13., e * 4. + .2), TRL(4.)).b; c = mix(c, mix(uHaze * 1.5, snow * .55, smoothstep(.46, .64, s) * win), smoothstep(d, -d, e - h) * smoothstep(-.05, -.02, e));
    h = trRow(a, 15., .20, .66, .7); s = textureLod(uNoise, vec2(a * 7., e * 3.1 + a * 2.), TRL(3.1)).b * .65 + textureLod(uNoise, vec2(a * 19., e * 7.), TRL(7.)).g * .35; c = mix(c, mix(vec3(.004, .010, .008) + uHaze * .12, snow * .85, smoothstep(.45, .60, s) * win), smoothstep(d, -d, e - h) * smoothstep(-.17, -.13, e + .05 * s)); }
  { vec3 F = vec3(${FIRE_}, .75).xzy - p; float d = length(F), k = acos(clamp(dot(r, F / d), -1., 1.)) * d; c += vec3(2.9, 1.10, .20) * smoothstep(.62, .16, k) + vec3(.9, .30, .06) * .30 * exp(-k * k * .8); }
  if (uXmas > .05 && w < .09 && e > -.12 && e < .42) { /* candles on the trees round about */ vec2 g = vec2(a * 40., e * 11.), i = floor(g); vec4 h = texelFetch(uNoise, ivec2(mod(i * vec2(7., 13.) + 64., 256.)), 0); vec2 f = fract(g) - .5 - (h.gb - .5) * .5; c += mix(vec3(2.4, 1.05, .26), pal(h.g * 3. + uTime * .13) * 2., tr * .5) * smoothstep(.20, .05, length(f * vec2(1., .9))) * step(.80, h.r) * smoothstep(.1, .7, uXmas) * smoothstep(.09, .03, w); }
  return c; }
`;

  /* --- everything solid --- */
  vkTrim.solid = () => {
    const VAR = ' varying vec3 vTd; varying vec2 vTu, vTf; varying vec4 vTk;', m = painted(new T.MeshLambertMaterial({ side: T.DoubleSide }), { uniforms: { ...vkTrim.u, uNearF: U.uNearF }, rim: .14, hue: .55, tint: .17, sat: .34,
      vHead: 'attribute vec4 aD, aK, aA; attribute vec3 aJ; uniform vec4 uTrL;' + VAR + MOVE,
      vBody: `{ int q_ = int(aK.y + .5), k_ = q_ & 15, w_ = q_ >> 4; float g_ = smoothstep(aK.x, aK.x + .05, uXmas); g_ *= 1. + .14 * sin(g_ * 3.1416); if (k_ == 1) g_ *= smoothstep(.22, .95, uSnow); vec3 a_ = aA.xyz;
        vTf = vec2(0., 1.); if (w_ < 4) { vec2 r_ = w_ < 2 ? uTrL.xy : uTrL.zw; float n_ = clamp((r_.y - distance(a_, uTrE.xyz)) / (r_.y - r_.x), 0., 1.); vTf = (w_ & 1) == 0 ? vec2(0., n_) : vec2(n_, 1.); if (vTf.y <= vTf.x) g_ = 0.; }
        transformed = a_ + (transformed - a_) * g_; if (aA.w > 1.5) { /* what is flat turns on its thread */ float t_ = sin(uTime * (.23 + .2 * aK.w) + aK.w * 40.) * .7, c_ = cos(t_), s_ = sin(t_); mat2 M_ = mat2(c_, s_, -s_, c_); transformed.xz = a_.xz + M_ * (transformed.xz - a_.xz); objectNormal.xz = M_ * objectNormal.xz; }
        if (aA.w > .5) transformed = trHang(transformed, a_, aK.w); transformed += trMove(a_, aJ, aK.z); vTd = aD.rgb * aD.rgb * 2.; vTu = uv; vTk = vec4(float(k_), aD.w, aK.x, aK.w); }`,
      fHead: VAR + ' uniform sampler2D uTrB;' + ENV,
      fColor: `{ float i_ = ign(gl_FragCoord.xy); if (i_ < vTf.x || i_ >= vTf.y) discard; } int kd_ = int(vTk.x + .5); float thin_ = 0.; vec4 tb_ = texture2D(uTrB, vTu); float ta_ = (tb_.a - .40) / max(fwidth(tb_.a), .0001) + .5; diffuseColor.rgb = vTd;
        if (kd_ == 0) { if (ta_ <= .02) discard; cov_ *= clamp(ta_, 0., 1.); float l_ = tb_.r / max(tb_.a, .2); diffuseColor.rgb = vTd * mix(.22, 2.1, l_); snow_ = smoothstep(.02, .30, uSnow) * smoothstep(.45, .95, l_) * clamp(normalize(vWN).y * .6 + .55, 0., 1.) * .24; }
        else if (kd_ == 1) { float n1_ = textureLod(uNoise, vWP.xz * .9 + vWP.y * .7, 0.).g, n2_ = textureLod(uNoise, vWP.xz * 3.1 - vWP.y * 2.3, 0.).b; diffuseColor.rgb = vTd * (.86 + .18 * n1_ + .12 * n2_); }
        else if (kd_ == 2) { /* a red ribbon with a woven rib and a thread of gold along each edge */ float e_ = abs(vTu.x * 2. - 1.), f_ = smoothstep(2.6, .7, distance(vWP, cameraPosition)); diffuseColor.rgb = vTd * (1. - .16 * f_ * (.5 + .5 * sin(vTu.y * 1700.)) - .22 * textureLod(uNoise, vTu * vec2(.10, 1.3), 0.).g); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .36, .09), smoothstep(.70, .78, e_) * smoothstep(.97, .90, e_)); }
        else if (kd_ == 5) { /* dried orange: ten segments, their skins, the white under the rind */ float r_ = length(vTu), f_ = atan(vTu.y, vTu.x) * 1.5915494 + vTk.w * 10., w_ = (.5 - abs(fract(f_) - .5)) * .628 * r_, p_ = textureLod(uNoise, vec2(f_ * .61, r_ * .16 + floor(f_) * .31), 0.).b, b_ = textureLod(uNoise, vTu * .31 + vTk.w * 3., 0.).g;
          float sk_ = max(smoothstep(.036, .012, w_) * .8, smoothstep(.12, .06, r_)), pi_ = smoothstep(.79, .85, r_ + (b_ - .5) * .06), ri_ = smoothstep(.925, .950, r_); vec3 c_ = mix(vec3(.62, .170, .008), vec3(.96, .47, .055), clamp(p_ * 1.5 - .35 + (b_ - .5) * .6, 0., 1.)); c_ = mix(c_, vec3(.92, .62, .27), sk_); c_ = mix(c_, vec3(.88, .64, .32), pi_); c_ = mix(c_, vec3(.66, .240, .016), ri_);
          diffuseColor.rgb = c_ * mix(.70, 1.06, smoothstep(.30, .62, b_)); thin_ = (1. - ri_) * mix(1., .50, max(pi_, sk_ * .7)); }
        else if (kd_ == 9) diffuseColor.rgb = vTd * (.72 + .5 * textureLod(uNoise, vTu * vec2(.9, 9.), 0.).b);`,
      fNormal: `{ vec3 N_ = normalize(vWN); if ((kd_ == 0 || kd_ == 2 || kd_ == 4 || kd_ == 5) && dot(N_, cameraPosition - vWP) < 0.) N_ = -N_; if (kd_ == 1) { vec2 q1_ = textureLod(uNoise, vWP.xz * .83 + vWP.y * vec2(.61, -.37), 0.).gb - .5, q2_ = textureLod(uNoise, vWP.xz * 3.7 + vWP.y * vec2(-2.9, 2.3), 0.).gb - .5; N_ = normalize(N_ + vec3(q1_.x * .5 + q2_.x * .4, 0., q1_.y * .5 + q2_.y * .4)); } else if (kd_ == 5) N_ = normalize(N_ + vec3(textureLod(uNoise, vTu * .9, 0.).gb - .5, 0.).xzy * .5); normal = normalize(mat3(viewMatrix) * N_); }`,
      fGlow: `{ float tr_ = uTrip * uTrip * uGent, on_ = smoothstep(vTk.z + .03, vTk.z + .11, uXmas) * (.90 + .10 * sin(uTime * 6.3 + vTk.z * 90.) * sin(uTime * 4.1 + vWP.x * 3.)); vec3 fi_ = mix(vec3(1., .44, .12), pal(vTk.z * 9. + uTime * .13), tr_ * .40), w2_ = normalize(normal * mat3(viewMatrix)); outgoingLight += diffuseColor.rgb * fi_ * vTk.y * on_ * .62; float nv_ = clamp(abs(dot(w2_, vd_)), 0., 1.), fr_ = pow(1. - nv_, 5.); vec3 r2_ = reflect(-vd_, w2_); float rw_ = length(fwidth(r2_));
        if (kd_ == 4) { vec3 E_ = trEnv(vWP, r2_, rw_); outgoingLight = E_ * mix(vTd, vec3(1.), fr_) * 1.55 + outgoingLight * .28 + vTd * fi_ * on_ * .035; }
        else if (kd_ == 3) { /* wax: the flame shines down into it */ float y_ = clamp(vTu.y, 0., 1.); outgoingLight += mix(vTd, vec3(1., .52, .20), .30) * fi_ * on_ * (.07 + 1.25 * pow(y_, 5.)); }
        else if (kd_ == 5) { /* light that comes through from behind */ vec3 F_ = vec3(${FIRE_}, .8).xzy - vWP; float d_f = length(F_); vec3 L_ = vec3(1., .38, .11) * 11. / pow(d_f, 1.5) * clamp(-dot(F_ / d_f, w2_), 0., 1.) * .32 + uSunC * clamp(-dot(uSunD, w2_), 0., 1.) * .9 + uHaze * .8 + fi_ * on_ * (.10 + vTk.y * .8); outgoingLight += diffuseColor.rgb * diffuseColor.rgb * L_ * thin_ * 1.5; }
        else if (kd_ == 7) { outgoingLight += trEnv(vWP, r2_, rw_) * (.045 + .8 * fr_); }
        else if (kd_ == 2) { float s_ = pow(1. - nv_, 2.); outgoingLight += diffuseColor.rgb * (uRim * 1.2 + fi_ * vTk.y * on_) * s_; }
        else if (kd_ == 1) { float g_ = textureLod(uNoise, vWP.xz * 3.9 + vWP.y * 2.7, 0.).r; outgoingLight += step(.965, g_) * (uSunC * .7 + fi_ * vTk.y * on_) * smoothstep(3.5, .8, distance(vWP, cameraPosition)); } }` });
    m.name = 'trimmings'; m.alphaToCoverage = true; vkTrim.u.uTrB.value = VR.firs.sprig(); return m;
  };

  /* --- glass balls. aP: where the thread is tied, and the radius. aQ: the Christmas it needs, the swag, how far below hangs its middle, its number. aR: colour and kind. Berries are the smallest of them --- */
  vkTrim.glass = () => {
    const VAR = ' varying vec4 vBc, vBq; varying vec3 vBe, vBf, vBg; varying vec4 vBs;', m = painted(new T.MeshBasicMaterial(), { uniforms: { ...vkTrim.u, uNearF: U.uNearF }, rim: 0, hue: .45, tint: .10, sat: .34, vHead: 'attribute vec4 aP, aQ, aR; attribute vec3 aJ, aF, aG; uniform vec4 uTrEl, uTrEr;' + VAR + MOVE, vBody: 'vec3 objectNormal = vec3(0., 1., 0.);',
      vWorld: `{ float g_ = smoothstep(aQ.x, aQ.x + .08, uXmas); g_ *= 1. + .18 * sin(g_ * 3.1416); float r_ = aP.w * g_; vec3 c_ = trHang(aP.xyz - vec3(0., aQ.z * g_, 0.), aP.xyz, aQ.w) + trMove(aP.xyz, aJ, aQ.y), e_ = ${EYE}, D_ = c_ - e_; float d_ = max(length(D_), .001); vec3 f_ = D_ / d_, R_ = normalize(cross(f_, vec3(.0013, 1., .0017))), U_ = cross(R_, f_); float k_ = r_ * r_ / d_, h_ = r_ * sqrt(max(1. - k_ / d_, .02)) * 1.05;
        wp_ = vec4(e_ + f_ * (d_ - k_) + (R_ * position.x + U_ * position.y) * 2. * h_, 1.); if (g_ < .02) wp_ = vec4(0., -90., 0., 1.); vBc = vec4(c_, max(r_, .0001)); vBe = e_; vBq = aR; vBf = aF; vBg = aG; vec2 t_ = aJ.xy - aP.xz; vBs = vec4(aQ.w, abs(aJ.x) + abs(aJ.y) < .001 ? vec2(0.) : t_ / max(length(t_), .01), aQ.x); }`,
      fHead: VAR + ENV,
      fColor: `vec3 bD_ = normalize(vWP - vBe), bO_ = vBe - vBc.xyz; float bB_ = dot(bO_, bD_), bE_ = length(bO_ - bD_ * bB_) / vBc.w, bA_ = clamp((1. - bE_) / max(fwidth(bE_), .0001) + .5, 0., 1.); if (bA_ < .02) discard; cov_ *= bA_; vec3 bN_ = normalize(bO_ + bD_ * (-bB_ - sqrt(max(1. - bE_ * bE_, 0.)) * vBc.w)), bP_ = vBc.xyz + bN_ * vBc.w;`,
      fGlow: `{ int fi_ = int(vBq.w + .5); float y_ = bN_.y, w_ = sqrt(max(1. - y_ * y_, 0.)), tu_ = vBs.x * 44. + .5 * sin(uTime * .31 + vBs.x * 40.), an_ = atan(bN_.z, bN_.x) + tu_, pa_ = 0., sa_ = 0.; vec3 N_ = bN_, co_ = mix(vec3(dot(vBq.rgb, vec3(.33))), vBq.rgb, .94), pc_ = vec3(.72, .80, .94);
        if (fi_ == 1) { /* painted by hand: a zigzag between two lines, and dots */ float q_ = an_ * 1.5915494, z_ = abs(fract(q_) - .5) * 2.; pa_ = smoothstep(.034, .016, abs(y_ - (z_ - .5) * .30)); pa_ = max(pa_, smoothstep(.018, .007, abs(abs(y_) - .29))); pa_ = max(pa_, smoothstep(.050, .030, length(vec2((fract(q_ * 2.) - .5) * .314 * w_, abs(y_) - .385)))); }
        else if (fi_ == 2) { /* ribbed like a melon */ N_ = normalize(bN_ + normalize(vec3(-bN_.z, 0., bN_.x) + .0001) * cos(an_ * 12.) * .20 * w_); }
        else if (fi_ == 3) { /* sugared from above */ float n_ = textureLod(uNoise, vec2(an_ * .33, y_ * .5 + vBs.x), 0.).g; pa_ = smoothstep(.02, .30, y_ - .16 + (n_ - .5) * .9); sa_ = pa_; }
        else if (fi_ == 4) { /* a pit pressed into its side, with folds that throw the light about */ vec3 A_ = vec3(cos(tu_), .04, -sin(tu_)); A_ = normalize(A_); float c_ = dot(bN_, A_); if (c_ > .74) { vec3 s_ = bN_ - A_ * c_; float q_ = length(s_) / .6726, p_ = atan(s_.y, dot(s_, vec3(-A_.z, 0., A_.x))); N_ = normalize(A_ - s_ * 1.9 + cross(A_, s_) * cos(p_ * 9.) * 1.5); co_ = mix(vec3(.86, .60, .22), vec3(.80, .82, .86), smoothstep(.55, .60, q_)) * mix(1., .45, smoothstep(.93, 1., q_)); } }
        float nv_ = clamp(dot(N_, -bD_), 0., 1.), fr_ = .05 + .95 * pow(1. - nv_, 5.), lf_ = textureLod(uLF, (bP_.xz - uLFr.xy) / uLFr.zw, 0.).r; vec3 ref_ = reflect(bD_, N_); float rw_ = length(fwidth(ref_)); vec3 E_ = trEnv(bP_, ref_, rw_), li_ = uSunC * clamp(dot(bN_, uSunD), 0., 1.) * .75 + uHaze * 1.2 + uWarm * lf_ * lf_ * uLFOn * .8; float tr_ = uTrip * uTrip * uGent;
        { /* the tree it hangs on stands behind it, and is seen all along its rim */ float w_ = dot(ref_.xz, vBs.yz), n_ = textureLod(uNoise, vec2(atan(ref_.z, ref_.x) * .9, ref_.y * 1.7 + vBs.x * 9.), max(log2(1.7 * 256. * rw_), 0.)).b; E_ = mix(E_, mix(vec3(.006, .014, .008), (uSunC * .5 + uHaze * .6), smoothstep(.46, .62, n_) * smoothstep(.15, .6, uSnow)) + uWarm * lf_ * lf_ * uLFOn * .06, smoothstep(.12, .55, w_)); }
        { /* the one who looks stands in the middle of it, dark */ vec3 v_ = ref_ + bD_; E_ *= mix(.40, 1., smoothstep(.05, .17, length(vec2(length(v_.xz), min(v_.y, 0.) * .35 + max(v_.y, 0.))))); }
        { /* the two candles next to it, where they really are */ vec3 fi2_ = mix(vec3(3.4, 1.65, .46), pal(vBs.x * 3. + uTime * .13) * 2.4 + .3, tr_ * .5) * smoothstep(vBs.w + .02, vBs.w + .12, uXmas); for (int i = 0; i < 2; i++) { vec3 L_ = i == 0 ? vBf : vBg; float l2_ = dot(L_, L_); if (l2_ < .001) continue; L_ = vBc.xyz + L_ - bP_; l2_ = length(L_); L_ /= l2_; vec3 q_ = ref_ - L_; float k_ = length(q_ * vec3(1., .55, 1.)) * l2_; E_ += fi2_ * (smoothstep(.030 + rw_ * l2_ * .5, .012, k_) * 1.6 + .10 * exp(-k_ * k_ * 220.)); li_ += fi2_ * .16 * max(dot(bN_, L_), 0.) / (1. + l2_ * l2_ * 9.); } }
        outgoingLight = E_ * (co_ * 1.45 + fr_ * .75) + co_ * (.022 + li_ * .30 + uTrip * .10); outgoingLight = mix(outgoingLight, pc_ * (li_ + uTrip * .05) + E_ * .06 + sa_ * step(.95, textureLod(uNoise, vec2(an_ * 1.9, y_ * 2.7), 0.).r) * E_ * 1.5, pa_ * .90);
        if (fi_ == 5) { /* a berry: lacquered, with a dry dark eye */ float ey_ = smoothstep(.90, .95, dot(bN_, normalize(vec3(cos(tu_), -.35, -sin(tu_))))); outgoingLight = mix(vBq.rgb, vec3(.035, .018, .012), ey_) * (li_ * 1.2 + .014 + uTrip * .05) + E_ * (.045 + .20 * pow(1. - nv_, 4.)); } }` });
    m.name = 'glass balls'; m.alphaToCoverage = true; return m;
  };

  /* --- flames. aP: the foot of the flame and how high it is. aS: the Christmas it needs, its number, its swag, how high it stands over what carries it --- */
  vkTrim.flame = () => {
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: smallU({ uTrW: vkTrim.u.uTrW, uTrE: vkTrim.u.uTrE, uTrT: vkTrim.u.uTrT, uTrEl: vkTrim.u.uTrEl, uTrEr: vkTrim.u.uTrEr, uNearF: U.uNearF, uTrF: Post.fin.uniforms.uFade }), vertexShader: SMALL_GLSL + `
attribute vec4 aP, aS; attribute vec3 aJ; uniform vec4 uTrEl, uTrEr; varying vec2 vQ, vV; varying vec4 vB; varying vec4 vO; ${MOVE}
void main(){ vQ = vV = vec2(0.); vB = vO = vec4(0.); float on = smoothstep(aS.x, aS.x + .06, uXmas); if (on < .03) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vec3 p = aP.xyz; p += trMove(p - vec3(0., aS.w, 0.), aJ, aS.z); float s = aS.y * 6.2832, t = uTime; vec3 eye = ${EYE}; float far = distance(eye, p);
  /* the wind, and the trembling that no flame is without */
  vec2 le = uTrW.xy * (.20 + .20 * sin(t * 1.3 + p.x * .9 + p.z * .7)) + vec2(sin(t * 2.1 + s) + .5 * sin(t * 5.3 + s * 3.), cos(t * 1.7 + s * 2.) + .5 * sin(t * 4.7 + s)) * .035; float gu = length(le); le /= 1. + gu * .9;
  /* it flares when it is lit. From afar it is drawn a little larger, or the lights of a whole tree would be lost */
  float h = aP.w * mix(1., 2.3, smoothstep(2.5, 14., far)) * (.93 + .07 * sin(t * 7.7 + s) * sin(t * 5.1 + s * 1.7) + .02 * sin(t * 17. + s * 4.)) * (1. - .30 * min(gu, 1.)) * on * (1. + .5 * sin(on * 3.1416)); h = max(h, far * .0046 * on);
  vec3 E = normalize(eye - p - vec3(0., h * .4, 0.)), R = normalize(vec3(E.z, 0., -E.x) + vec3(.0001, 0., 0.)), U_ = cross(E, R); float r = max(h * 1.05, far * .0100 * on); vec2 q = position.xy * 2.; vV = q; vQ = q * r / h + vec2(0., .42 * U_.y);
  vB = vec4(0., U_.y, le.x * R.x + le.y * R.z, le.x * U_.x + le.y * U_.z); vO = vec4(on, aS.y, smoothstep(.030, .012, h / far), 0.); gl_Position = projectionMatrix * viewMatrix * vec4(p + vec3(0., h * .42, 0.) + (R * q.x + U_ * q.y) * r, 1.); }`,
      fragmentShader: SMALL_GLSL + `uniform float uTrF; varying vec2 vQ, vV; varying vec4 vB; varying vec4 vO;
void main(){ float v = dot(vV, vV); if (v > 1.) discard; float S = 0., Y = 0., tr = uTrip * uTrip * uGent; vec2 q = vQ;
  /* eight soft drops of light along a bent line: how high they sit, how wide and how bright they are */
  if (abs(q.x) < .29 + abs(vB.z) && q.y < 1.15) for (int i = 0; i < 8; i++) { float t = (float(i) + .5) / 8., r = .012 + .240 * sqrt(t) * pow(1. - t, .8), r2 = r * r, g; vec2 d = q - vB.xy * (t * 1.05 - .05) - vB.zw * t * t, a = normalize(vB.xy + vB.zw * 2. * t + vec2(0., .0001)); float u = dot(d, a), w = d.x * a.y - d.y * a.x; g = exp(-w * w / r2 - u * u / mix(r2, .0096, vB.y * vB.y)) * mix(.62, 1., smoothstep(0., .22, t)) * mix(1., .62, smoothstep(.75, 1., t)); S += g; Y += g * t; }
  float y = Y / max(S, .001), I = 1. - exp(-S * S * 1.7), hot = smoothstep(.55, 1.55, S); vec3 c = mix(vec3(1., .40, .07), vec3(1., .74, .27), smoothstep(.20, .95, S)); c = mix(c, vec3(1., .95, .74), hot * smoothstep(.14, .36, y) * smoothstep(1., .62, y)); c = mix(vec3(.09, .24, .95) * .85, c, smoothstep(.08, .22, y));
  /* in the trip each burns in a colour of its own, and it wanders. The heart stays bright */
  vec3 rb = pal(vO.y * 3. + uTime * .13); rb /= max(rb.r, max(rb.g, rb.b)); c = mix(c, mix(rb, vec3(1.), .12) * max(c.r, max(c.g, c.b)), tr * .72 * (1. - hot * smoothstep(.10, .3, y) * .55));
  if (vO.z < .9) { /* the dark cone round the wick, and its glowing end */ vec2 d = (q - vB.xy * .13) / vec2(.050, .085); float dk = exp(-dot(d, d)) * (1. - vO.z); c *= 1. - .62 * dk; I *= 1. - .30 * dk; float wy = q.y / max(vB.y, .3), wk = smoothstep(.026, .012, abs(q.x - vB.z * wy * wy)) * smoothstep(-.10, -.06, wy) * smoothstep(.150, .118, wy) * (1. - vO.z); c = mix(c, mix(vec3(.022, .014, .010), vec3(1., .36, .06), smoothstep(.075, .13, wy)), wk * .85); I = max(I, wk); }
  float ha = (exp(-v * 5.) - .0067) * .26, f = vO.x * (1. - uTrF); gl_FragColor = vec4((c * I + mix(vec3(1., .50, .16), rb, tr * .6) * ha * (1. - I * .7)) * f, I * .88 * f); }` });
    m.name = 'trim flames'; m.userData.vr = { grade: false, add: true }; return m;
  };
}
