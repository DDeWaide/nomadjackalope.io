/* ---------- The face of the snow ----------
   Close to his boots the winter ground was the noise picture, drawn out three to one along the wind: seen from a standing man's eyes it was brushed
   felt, not snow. Now it has a surface of its own (11_snowface.js): soft lumps, grains, the dents of what fell from the boughs, a few needles,
   and crystals that flash one by one as he moves his head. Two looks at that picture (2.6 metres of snow, and the same turned and at 80
   centimetres) stand in for five at the noise. (It comes after zz_fast.js, whose words it replaces.) The drifts (woods3_snow.js) are painted with the ground's own shader, so they get it too. PC only. */
{
  const SM = VR.SNOW_STEEP;
  const face = s => {
    let f = s.fragmentShader; const put = (a, b) => { if (!f.includes(a)) throw new Error('not found: ' + a.slice(0, 50)); f = f.replace(a, () => b); }, cut = (re, b) => { if (!re.test(f)) throw new Error('not found: ' + String(re).slice(0, 50)); f = f.replace(re, b); };
    /* the colour: white, bluer in the hollows */
    cut(/vec2 wd_ = vec2\([^;]*\); float ru_ = [^;]*?, r2_ = [^;]*;/, 'cr1_ = texture2D(uCru, vWP.xz * .385); cr2_ = texture2D(uCru, mat2(.8, .6, -.6, .8) * vWP.xz * 1.27 + .37); float ru_ = cr1_.b, r2_ = cr2_.b;');
    put('mix(vec3(.46, .60, .95), vec3(.90, .94, 1.), smoothstep(.22, .72, n_ * .42 + ru_ * .44 + r2_ * .2))', 'mix(vec3(.60, .72, .97), vec3(.93, .96, 1.), smoothstep(.20, .70, n_ * .34 + ru_ * .46 + r2_ * .20)); { float nd_ = min(cr1_.a, cr2_.a + .16); sn_ *= mix(vec3(.30, .25, .22), vec3(1.), smoothstep(.22, .46, nd_)); }');
    /* crystals instead of a shimmer that sticks to his head */
    cut(/\{ float dv_ = length\(vWP - cameraPosition\), g_ = [\s\S]*?smoothstep\(11\., 1\.5, dv_\); \}/, '{ vec3 ev_ = cameraPosition - vWP; float dv_ = length(ev_); ev_ /= dv_; float k1_ = max(cr2_.a - .60, 0.) * 2.5, k2_ = max(cr1_.a - .60, 0.) * 2.5, t1_ = abs(sin(k1_ * 91. + dot(ev_, vec3(31., 57., 43.)))), t2_ = abs(sin(k2_ * 77. + dot(ev_, vec3(43., 37., 59.)))); t1_ *= t1_; t1_ *= t1_; t1_ *= t1_; t2_ *= t2_; t2_ *= t2_; t2_ *= t2_; sn_ += vec3(.90, .95, 1.) * (smoothstep(.02, .30, k1_) * t1_ * smoothstep(5., 1., dv_) * 2.4 + smoothstep(.02, .30, k2_) * t2_ * smoothstep(12., 2., dv_) * 2.); }');
    /* the slopes: the long soft waves stay as they were */
    cut(/fz_ = -vec2\(r1_\.r \+ r1_\.g, r1_\.b \+ r1_\.a\) \* \.65; \{ vec2 w1_ = [\s\S]*?hz_ \+= [^;]*; \}/, `{ vec2 a_ = (cr1_.rg - .502) * ${(2 * SM).toFixed(2)}, b_ = (cr2_.rg - .502) * ${(2 * SM).toFixed(2)}; b_ = vec2(b_.x * .8 - b_.y * .6, b_.x * .6 + b_.y * .8); fz_ = -(a_ * 1.15 + b_ * .55); }`);
    f = f.replace(/, r1_ = SLOPE_\(vWP\.xz \* \.9 \+ \.0065\)/, ''); s.uniforms.uCru = { value: VR.snowFace() }; s.fragmentShader = 'uniform sampler2D uCru; vec4 cr1_ = vec4(.5), cr2_ = vec4(.5);\n' + f;
  };
  const wear = m => { const f0 = m.onBeforeCompile, k0 = m.__key; m.onBeforeCompile = function (s, r) { f0.call(this, s, r); try { face(s); } catch (e) { console.warn('VR: the snow keeps its old face,', e.message); } }; if (k0) m.__key = () => 'vkface' + k0.call(m); };
  const mm = makeMaterials; makeMaterials = () => { mm(); if (VR.tier.id === 'high') wear(M.ground); };
}
