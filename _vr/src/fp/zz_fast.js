/* ---------- Fliegenpilz on a PC: the same picture with less paint ----------
   Measured on an RTX 3090 (see _vr/PROGRESS.md): corners cost next to nothing, painted points cost everything. The forest floor alone took
   a third of the card's time, half of it for snow that had not fallen yet. So its snow is only worked out while there is some, and the floor is painted
   after whatever stands on it. The sky comes last of all (13_view.js). */
{
  const mm = makeMaterials; makeMaterials = () => { mm(); if (VR.tier.id !== 'high') return; const G = M.ground, f0 = G.onBeforeCompile;
    G.onBeforeCompile = function (s, r) { f0.call(this, s, r); let f = s.fragmentShader, n = 0; const cut = (a, b) => { const t = f.replace(a, b); if (t !== f) n++; f = t; };
      cut(/(vec2 wd_ = [\s\S]*?)vec3 sn_ = (mix\([\s\S]*?)diffuseColor\.rgb = mix\(b_, sn_, s_\);/, 'vec3 sn_ = b_; if (uSnow > .002) { $1sn_ = $2} diffuseColor.rgb = mix(b_, sn_, s_);');
      cut(/float e_ = \.07; float hx_ = ([\s\S]*?), hz_ = ([\s\S]*?); vec2 fz_ = ([\s\S]*?);(\s*\{ vec2 w1_ = [\s\S]*?\* \.85; \}) vec2 q_ = /, 'float hx_ = 0., hz_ = 0.; vec2 fz_ = vec2(0.); if (uSnow > .002) { float e_ = .07; hx_ = $1; hz_ = $2; fz_ = $3;$4 } vec2 q_ = ');
      /* and once the snow lies everywhere, nobody sees the leaves and the moss below it */
      cut(/vec3 lf_ = (mix\(texture2D\(uLeaf, a_\)[\s\S]*?), ms_ = (mix\(texture2D\(uMoss, a_\)[\s\S]*?);\s*vec3 l1_ = ([^;]*?), l2_ = ([^;]*?), m1_ = ([^;]*?), m2_ = ([^;]*?);/, 'vec3 lf_ = vec3(.3), ms_ = lf_, l1_ = vec3(.5, .5, 1.), l2_ = l1_, m1_ = l1_, m2_ = l1_; if (uSnow < .985) { lf_ = $1; ms_ = $2; l1_ = $3; l2_ = $4; m1_ = $5; m2_ = $6; }');
      if (n < 3) console.warn('VR: the floor kept its old shader', n); s.fragmentShader = f; }; };
  /* the shafts of light are four steps wide and as tall as the trees. Whoever's head comes near one has it all over his eyes, sixteen times at the
     take-off, and that cost 4 of 14 ms. So a shaft folds away before he reaches it */
  const as0 = addShafts; addShafts = sc => { const m = as0(sc), s = m.material, v = s.vertexShader, w = '(uv.x - .5) * mix(1.2, 4.2, aP.z)'; if (!v.includes(w)) { console.warn('VR: the shafts kept their old shader'); return m; }
    s.vertexShader = v.replace('vec3 p = b +', 'float nr_ = smoothstep(1.6, 6.5, length(cross(up, cameraPosition - b))); if (nr_ < .01) { vU = vec2(0.); vD = 0.; gl_Position = vec4(2., 2., 2., 1.); return; } vec3 p = b +').replace(w, w + ' * nr_'); return m; };
  vkFirst.early.push(() => { const g = forest.scene.children.find(o => o.material === M.ground); if (g && VR.tier.id === 'high') g.renderOrder = 800; return []; });
}
