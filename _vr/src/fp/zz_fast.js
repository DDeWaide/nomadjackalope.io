/* ---------- Fliegenpilz on a PC: the same picture with less paint ----------
   Measured on an RTX 3090 (see _vr/PROGRESS.md): corners cost next to nothing, painted points cost everything. The forest floor alone took
   a third of the card's time, half of it for snow that had not fallen yet. So its snow is only worked out while there is some, and the floor is painted
   after whatever stands on it. The sky comes last of all (13_view.js). */
{
  VR.look.fp.shared = U; /* these numbers are the same for every shader of the game: they travel in one block (12_blocks.js) */
  const mm = makeMaterials; makeMaterials = () => { mm(); if (VR.tier.id !== 'high') return; const G = M.ground, f0 = G.onBeforeCompile; G.userData.vr = Object.assign({}, G.userData.vr, { near: false });
    G.onBeforeCompile = function (s, r) { f0.call(this, s, r); let f = s.fragmentShader, n = 0; const cut = (a, b) => { const t = f.replace(a, b); if (t !== f) n++; f = t; };
      cut(/(vec2 wd_ = [\s\S]*?)vec3 sn_ = (mix\([\s\S]*?)diffuseColor\.rgb = mix\(b_, sn_, s_\);/, 'vec3 sn_ = b_; if (uSnow > .002) { $1sn_ = $2} diffuseColor.rgb = mix(b_, sn_, s_);');
      cut(/float e_ = \.07; float hx_ = ([\s\S]*?), hz_ = ([\s\S]*?); vec2 fz_ = ([\s\S]*?);(\s*\{ vec2 w1_ = [\s\S]*?\* \.85; \}) vec2 q_ = /, 'float hx_ = 0., hz_ = 0.; vec2 fz_ = vec2(0.); if (uSnow > .002) { float e_ = .07; hx_ = $1; hz_ = $2; fz_ = $3;$4 } vec2 q_ = ');
      /* and once the snow lies everywhere, nobody sees the leaves and the moss below it */
      cut(/vec3 lf_ = (mix\(texture2D\(uLeaf, a_\)[\s\S]*?), ms_ = (mix\(texture2D\(uMoss, a_\)[\s\S]*?);\s*vec3 l1_ = ([^;]*?), l2_ = ([^;]*?), m1_ = ([^;]*?), m2_ = ([^;]*?);/, 'vec3 lf_ = vec3(.3), ms_ = lf_, l1_ = vec3(.5, .5, 1.), l2_ = l1_, m1_ = l1_, m2_ = l1_; if (uSnow < .985) { lf_ = $1; ms_ = $2; l1_ = $3; l2_ = $4; m1_ = $5; m2_ = $6; }');
      /* the ripples in the snow are slopes of the noise picture. Twelve looks at the noise found them, now they lie ready in a picture of their own and four do */
      cut(/if \(uSnow > \.002\) \{ float e_ = \.07; hx_ = [\s\S]*?(vec2 w1_ = vec2\([^;]*\);) float a0_ = [^;]*; (float nr_ = [^;]*;) vec2 d_ = vec2\(a1_ - a0_, a2_ - a0_\) \* 3\.6 \+ vec2\(b1_ - b0_, b2_ - b0_\) \* 1\.3 \* nr_;/,
        'if (uSnow > .002) { vec4 r0_ = SLOPE_(vWP.xz * .17), r1_ = SLOPE_(vWP.xz * .9 + .0065); hx_ = r0_.r * 1.19; hz_ = r0_.g * 1.19; fz_ = -vec2(r1_.r + r1_.g, r1_.b + r1_.a) * .65; { $1 $2 vec4 r2_ = SLOPE_(w1_ + .009), r3_ = SLOPE_(w1_ * 3.1 + .01); vec2 d_ = r2_.rg * 3.24 + r3_.ba * 1.3 * nr_;');
      s.uniforms.uSlope = { value: slope() }; f = `uniform sampler2D uSlope;\n#define SLOPE_(q) (texture2D(uSlope, q) * ${(slopeMax * 2).toFixed(4)} - ${(slopeMax * 256 / 255).toFixed(4)})\n` + f;
      if (n < 4) console.warn('VR: the floor kept its old shader', n); s.fragmentShader = f; }; };
  /* how steeply the noise rises to the right and downward, over a fiftieth of the picture: green channel in red and green, blue channel in blue and alpha */
  let slope_ = null, slopeMax = 1; const slope = () => { if (slope_) return slope_; const W = 256, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(TX.noise.image, 0, 0, W, W); const d = g.getImageData(0, 0, W, W).data, f_ = new Float32Array(W * W * 4), o = new Uint8Array(W * W * 4), s = .01 * W, i0 = Math.floor(s), k = s - i0;
    const at = (x, y, ch) => d[((255 - (y & 255)) * W + (x & 255)) * 4 + ch] / 255, /* a canvas stands on its head on the chip */ R_ = (x, y, dx, dy, ch) => at(x + dx * i0, y + dy * i0, ch) * (1 - k) + at(x + dx * (i0 + 1), y + dy * (i0 + 1), ch) * k; for (let y = 0, i = 0; y < W; y++) for (let x = 0; x < W; x++, i += 4) for (let ch = 0; ch < 2; ch++) { f_[i + ch * 2] = R_(x, y, 1, 0, ch + 1) - R_(x, y, -1, 0, ch + 1); f_[i + ch * 2 + 1] = R_(x, y, 0, 1, ch + 1) - R_(x, y, 0, -1, ch + 1); }
    slopeMax = 0; for (const v of f_) slopeMax = Math.max(slopeMax, Math.abs(v)); for (let i = 0; i < o.length; i++) o[i] = Math.round(f_[i] / slopeMax * 127 + 128); /* 128 is level. Four bytes: twice as quick to look up as four half floats */
    const t = slope_ = new T.DataTexture(o, W, W, T.RGBAFormat, T.UnsignedByteType); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.colorSpace = T.NoColorSpace; t.flipY = false; t.needsUpdate = true; return t; };
  /* the shafts of light are four steps wide and as tall as the trees. Whoever's head comes near one has it all over his eyes, sixteen times at the
     take-off, and that cost 4 of 14 ms. So a shaft folds away before he reaches it */
  const as0 = addShafts; addShafts = sc => { const m = as0(sc), s = m.material, v = s.vertexShader, w = '(uv.x - .5) * mix(1.2, 4.2, aP.z)'; if (!v.includes(w)) { console.warn('VR: the shafts kept their old shader'); return m; }
    s.vertexShader = v.replace('vec3 p = b +', 'float nr_ = smoothstep(1.6, 6.5, length(cross(up, cameraPosition - b))); if (nr_ < .01) { vU = vec2(0.); vD = 0.; gl_Position = vec4(2., 2., 2., 1.); return; } vec3 p = b +').replace(w, w + ' * nr_'); return m; };
  vkFirst.early.push(() => { const g = forest.scene.children.find(o => o.material === M.ground); if (g && VR.tier.id === 'high') g.renderOrder = 800; return []; });
}
