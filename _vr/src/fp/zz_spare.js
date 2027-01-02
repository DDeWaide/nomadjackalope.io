/* ---------- The forest on a headset of its own: less paint ----------
   First Damon's headset, standing alone, showed the forest in the high 40s, sleigh ride in the mid 60s. The bill for one picture (test/bill.py: points painted times steps for
   each) said why. Four tenths went to the needles of the far firs: painted fourteen times over, one behind the other, each time with everything a leaf at
   arm's length has. Then the floor, 31 looks into pictures for every point; then the sky, whose painted woods were worked out anew for each point.
   46_thin.js takes from every shader what has nothing to say. This file does the rest, for tiers mid and low only (?spare=0: as it was):
     - needles and leaves go through once without colour, then only what is in front is painted (12_front.js)
     - far off nobody sees the grain of bark or the relief of a needle, so far things do without
     - the floor looks its leaves up both ways round only where the pattern would show, the snow only while there is some
     - the row of firs on the sky is painted once, into a strip that goes all round */
{ /* on every tier: the curtains of light above the forest shine from three tenths of the trip on, the mist is gone in the snow. Before and after that they were drawn all the same, and in god mode they lie over everything */
  const d0 = draw; draw = function (real) { d0(real); if (scene === forest.scene) { if (aurora) aurora.visible = U.uTrip.value > .3; if (mist) mist.visible = U.uSnow.value < .6; } }; }
if (VR.spareOn()) {
  /* --- 1 with the woodsman's own eyes, 0 from above: then a leaf is smaller than a point --- */
  U.uEye1 = { value: 0 }; { const v0 = vkFirst.view; vkFirst.view = p => { v0 && v0(p); U.uEye1.value = p === 'first' ? 1 : 0; }; }

  /* --- the floor --- */
  GROUND.fHead = GROUND.fHead.replace('uniform sampler2D uMask,', 'uniform float uEye1; uniform sampler2D uMask,');
  GROUND.fColor = `
{ vec2 mu_ = (vWP.xz - uRect.xy) * uRect.zw; vec4 mk_ = texture2D(uMask, mu_); float pr_ = texture2D(uDecal, mu_).r, s_ = 0.;
  float n_ = texture2D(uNoise, vWP.xz * .16).g, n2_ = texture2D(uNoise, vWP.xz * .73).b, n3_ = texture2D(uNoise, vWP.xz * .043).g; vec3 b_ = vec3(.3), nn_ = vec3(0., 0., .5);
  if (uSnow < .985) { /* once the snow lies everywhere nobody sees the leaves below it */
    vec2 a_ = vWP.xz * .25, c_ = vec2(vWP.z, -vWP.x) * .25 + .37; float sw_ = smoothstep(.47, .53, n3_ * .55 + n_ * .45); vec3 lf_ = mix(texture2D(uLeaf, a_).rgb, texture2D(uLeaf, c_).rgb, sw_), ms_ = texture2D(uMoss, a_).rgb, ln_ = nn_, mn_ = nn_;
    if (uEye1 > .5) { vec3 l1_ = texture2D(uLeafN, a_).rgb, l2_ = texture2D(uLeafN, c_).rgb; l1_.xy = l1_.xy * 2. - 1.; l2_.xy = l2_.xy * 2. - 1.; ln_ = mix(l1_, vec3(-l2_.y, l2_.x, l2_.z), sw_); mn_ = texture2D(uMossN, a_).rgb; mn_.xy = mn_.xy * 2. - 1.; } else { ln_.z = clamp(.196 + dot(lf_, vec3(3.11, -5.85, 13.95)), 0., 1.); mn_.z = clamp(.166 + dot(ms_, vec3(1.8, 2.4, .6)), 0., 1.); } /* from above the height is read out of the colours, with the mean and the spread of the true one (.56 and .20 for leaves, .54 and .20 for moss): so the snow comes as early and leaves as much bare */
    float mo_ = smoothstep(.40, .60, mk_.g * .62 + n_ * .5 + (mn_.z - ln_.z) * .22); b_ = mix(lf_ * (.66 + .62 * n3_), ms_ * (.75 + .6 * n_), mo_); nn_ = mix(ln_, mn_, mo_);
    float pa_ = smoothstep(.34, .72, mk_.r + (n_ - .5) * .4 - nn_.z * .28); b_ = mix(b_, mix(vec3(.105, .066, .038), vec3(.2, .132, .078), n2_), pa_ * .85); nn_.xy *= 1. - pa_ * .6; b_ *= 1. - pr_ * .45; }
  if (uSnow > .002) { b_ = mix(b_, vec3(.62, .68, .7), smoothstep(.62, .82, mk_.b * .5 + n2_ * .55) * .25 * step(.02, uSnow));
    float th_ = n_ * .5 + nn_.z * .34 + n2_ * .14 + mk_.r * .16 + pr_ * .1; s_ = smoothstep(th_ - .03, th_ + .13, uSnow * 1.42 - .06);
    vec3 sn_ = mix(vec3(.70, .79, .95), vec3(.86, .90, .97), n_); sn_ *= 1. - .07 * smoothstep(.5, .8, n2_); sn_ = mix(sn_, vec3(.42, .53, .80), clamp(pr_ * .8, 0., 1.));
    if (uEye1 > .5) { float g_ = texture2D(uNoise, vWP.xz * 1.9).r * texture2D(uNoise, vWP.xz * 1.13 + .5).r; sn_ += step(.93, g_) * (.5 + .5 * sin(uTime * 2.4 + g_ * 400.)) * .9; }
    b_ = mix(b_, sn_, s_); }
  diffuseColor.rgb = b_; vK2_ = s_; gn_ = vec4(nn_, s_); }`;
  /* the edges of his prints only where there is one; the soft waves of the snow only in the snow */
  GROUND.fNormal = `
{ vec2 mu_ = (vWP.xz - uRect.xy) * uRect.zw, g2_ = vec2(0.), q_ = gn_.xy * 1.35; if (textureLod(uDecal, mu_, 0.).r > .004) g2_ = vec2(textureLod(uDecal, mu_ + vec2(uTx, 0.), 0.).r - textureLod(uDecal, mu_ - vec2(uTx, 0.), 0.).r, textureLod(uDecal, mu_ + vec2(0., uTx), 0.).r - textureLod(uDecal, mu_ - vec2(0., uTx), 0.).r);
  if (uSnow > .002) { float e_ = .07; float h0_ = texture2D(uNoise, vWP.xz * .17).g; vec2 h_ = vec2(texture2D(uNoise, (vWP.xz + vec2(e_, 0.)) * .17).g - h0_, texture2D(uNoise, (vWP.xz + vec2(0., e_)) * .17).g - h0_) * 2.; vec2 fz_ = uEye1 > .5 ? (texture2D(uNoise, vWP.xz * .9).gb - .5) * .16 : vec2(0.); q_ = mix(q_, h_ * -3.4 + fz_ * 1.1 + gn_.xy * .2, gn_.w); }
  normal = normalize(normal + mat3(viewMatrix) * vec3(q_.x + g2_.x * (.6 + uSnow * 1.1), 0., q_.y + g2_.y * (.6 + uSnow * 1.1))); }`;

  /* the glowing pattern in the frost: four folds of it instead of six, how it lies worked out once for the whole picture, in candle gold, and only as far as one can make it out */
  U.uFrost_ = { value: new T.Vector3(1, 0, 0) }; { const d0 = draw; draw = function (real) { const a = U.uTime.value * .05; U.uFrost_.value.set(Math.cos(a), Math.sin(a), sstep(.42, .95, U.uTrip.value) * U.uGent.value * (1 - .9 * U.uFly.value)); d0(real); }; }
  GROUND.fHead = GROUND.fHead.replace('i < 6', 'i < 4') + ' uniform vec3 uFrost_;'; if (!GROUND.fHead.includes('i < 4')) console.warn('VR: the frost was not found');
  GROUND.fGlow = `if (uFrost_.z > .001 && d_ < 21.) { vec2 q_ = mod(vWP.xz * FROSTSCALE + 1.7, 3.4) - 1.7; float f_ = frost(vec2(uFrost_.x * q_.x - uFrost_.y * q_.y, uFrost_.y * q_.x + uFrost_.x * q_.y) * 1.25) * uFrost_.z * clamp(2.6 - d_ * .125, 0., 1.); outgoingLight += (vec3(1., .56, .12) + rb_ * .5) * (f_ * .26); }`;

  /* --- needles and leaves: one shader with and without colour --- */
  const mm = makeMaterials; makeMaterials = () => { mm(); for (const k of ['fir', 'twig', 'furW']) VR.frontMat(M[k]); /* furW: the fur at his wrists, a third of what he sees by the end, nine skins one over the other */
    /* looked at along the floor a picture was read eight times for one point */
    for (const [k, n] of [['g_leaf', 4], ['g_moss', 4], ['g_leaf_n', 2], ['g_moss_n', 2], ['fir', 2], ['plant', 2], ['fir_n', 1], ['plant_n', 1]]) if (TX[k]) TX[k].anisotropy = Math.min(TX[k].anisotropy, n); };
  vkFirst.early.push(() => { const g = forest.scene.children.find(o => o.material === M.ground); if (g) g.renderOrder = 800; return []; });   /* after whatever stands on it */

  /* a crowd's own material. far: without grain and relief, and without the part that dissolves needles right before his eyes */
  const LN = /normal = normalize\(normalize\(vNormal\) \+ \(tbn\[0\] \* mapN\.x \+ tbn\[1\] \* mapN\.y\) \* [\d.]+\);/, NEAR = / if \(uNearF > \.5\) \{ vec3 n_e = [^}]*\}/;
  const own = (m, far) => {
    const c = VR.twin(m.material); if (far) { const f0 = c.onBeforeCompile, k0 = c.__key || (() => ''); c.normalMap = c.bumpMap = null; c.onBeforeCompile = function (s, r) { f0.call(this, s, r); s.fragmentShader = s.fragmentShader.replace(LN, 'normal = normalize(vNormal);').replace(NEAR, ''); }; c.customProgramCacheKey = () => 'far' + k0.call(c); c.name = (m.material.name || '') + ' far'; }
    m.material = c; return m; };
  { const make0 = vkLiteMake; vkLiteMake = function* () {
    yield* make0(); const L = VkLite; for (const k in L.far) own(L.far[k], 1); VR.frontFirst(L.far.fir); VR.frontFirst(L.far.twig); yield;
    for (const q of L.list) { if (q.low && (q.low.material.bumpMap || q.low.material.normalMap)) own(q.low, 1); if (q.part === 'fir' || q.part === 'twig') VR.frontFirst(own(q.t.m)); }
    const single = []; forest.scene.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.name === 'fir' && !m.userData.front) single.push(m); }); for (const m of single) VR.frontFirst(own(m)); /* the tall one by the camp stands in a group of its own */ }; }

  /* --- the sky --- */
  const strip = { value: null };
  /* the three rows of painted firs, all round the horizon, each in a colour of its own */
  const paintStrip = () => {
    const r = VR.renderer, rt = new T.WebGLRenderTarget(4096, 128, { depthBuffer: false, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping }), i = VK_SKY.indexOf('float vkFirs('), one = VK_SKY.slice(i, VK_SKY.indexOf('float vkTri('));
    const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uNoise: U.uNoise }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy * 2., 0., 1.); }', fragmentShader: 'varying vec2 vU; uniform sampler2D uNoise;\n' + one + '\nvoid main(){ float a = (vU.x - .5) * 6.2831853, e = vU.y * .22 - .05; gl_FragColor = vec4(vkFirs(a, e, 46., .0, .086), vkFirs(a, e, 29., 3.7, .108), vkFirs(a, e + .012, 17., 7.3, .140), 1.); }' });
    const q = new T.Mesh(new T.PlaneGeometry(1, 1), m), sc = new T.Scene(), was = r.getRenderTarget(), xr = r.xr.enabled, sm = r.shadowMap.needsUpdate, eyes = VR.eyes; q.frustumCulled = false; sc.add(q); VR.eyes = false; r.xr.enabled = false; r.setRenderTarget(rt); r.render(sc, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)); r.setRenderTarget(was); r.xr.enabled = xr; r.shadowMap.needsUpdate = sm; VR.eyes = eyes; m.dispose(); q.geometry.dispose(); strip.value = rt.texture; };
  { const mk0 = vkMakeSky; vkMakeSky = () => {
    mk0(); let f = vkSky.fragmentShader; const put = (a, b) => { if (!f.includes(a)) throw new Error('the lean sky: ' + a.slice(0, 50)); f = f.replace(a, () => b); };
    try {
      /* by day the day, by night the night */
      put('vec3 c = mix(au, ni, smoothstep(.15, .85, uSnow));', 'vec3 c = ni; if (uSnow < .85) c = mix(vkAu(n), ni, smoothstep(.15, .85, uSnow));'); put('vec3 au = vkAu(n), ni = ', 'vec3 ni = ');
      put('md = 1. - dot(n, uMoon); vec3 mx = normalize(cross(vec3(0., 1., 0.), uMoon)), my = cross(uMoon, mx); vec2 mp = vec2(dot(n, mx), dot(n, my)) / sqrt(2. * uMoonS); float lod = log2(max(length(fwidth(mp)) * 360., 1.));', 'md = 1. - dot(n, uMoon), lod = 0.; vec2 mp = vec2(0.); if (night > .002) { vec3 mx = normalize(cross(vec3(0., 1., 0.), uMoon)), my = cross(uMoon, mx); mp = vec2(dot(n, mx), dot(n, my)) / sqrt(2. * uMoonS); lod = log2(max(length(fwidth(mp)) * 360., 1.)); }');
      put('if (uInk > .01) {', 'if (uInk > .01 && night > .002) {'); put('if (md < uMoonS * 1.01) {', 'if (night > .002 && md < uMoonS * 1.01) {');
      /* the rows of firs from the strip */
      put('vkFirs(a, e, 46., .0, .086)', 'w_.r'); put('vkFirs(a, e, 29., 3.7, .108)', 'w_.g'); put('vkFirs(a, e + .012, 17., 7.3, .140)', 'w_.b'); put('float ft = smoothstep(.075, -.01, e) * .55;', 'float ft = smoothstep(.075, -.01, e) * .55; vec4 w_ = e > .17 ? vec4(0.) : textureLod(uStrip, vec2(a * .15915494 + .5, (e + .05) / .22), 0.);');
      f = f.replace(VK_SKY.slice(VK_SKY.indexOf('/* one row of firs'), VK_SKY.indexOf('float vkTri(')), 'uniform sampler2D uStrip;\n'); if (/vkFirs\(/.test(f)) throw new Error('the lean sky: a row of firs is left');
      paintStrip(); vkSky.uniforms.uStrip = strip; vkSky.fragmentShader = f; vkSky.needsUpdate = true;
    } catch (e) { console.warn('VR:', e.message); } }; }
}
