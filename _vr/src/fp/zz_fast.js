/* ---------- Fliegenpilz on a PC: the same picture with less paint ----------
   Measured on an RTX 3090 (see _vr/PROGRESS.md): corners cost next to nothing, painted points cost everything. The forest floor alone took
   a third of the card's time, half of it for snow that had not fallen yet. So its snow is only worked out while there is some, and the floor is painted
   after whatever stands on it. The sky comes last of all (13_view.js). */
{
  const mm = makeMaterials; makeMaterials = () => { mm(); if (VR.tier.id !== 'high') return; const G = M.ground, f0 = G.onBeforeCompile;
    G.onBeforeCompile = function (s, r) { f0.call(this, s, r); let f = s.fragmentShader, n = 0; const cut = (a, b) => { const t = f.replace(a, b); if (t !== f) n++; f = t; };
      cut(/(vec2 wd_ = [\s\S]*?)vec3 sn_ = (mix\([\s\S]*?)diffuseColor\.rgb = mix\(b_, sn_, s_\);/, 'vec3 sn_ = b_; if (uSnow > .002) { $1sn_ = $2} diffuseColor.rgb = mix(b_, sn_, s_);');
      cut(/float e_ = \.07; float hx_ = ([\s\S]*?), hz_ = ([\s\S]*?); vec2 fz_ = ([\s\S]*?);(\s*\{ vec2 w1_ = [\s\S]*?\* \.85; \}) vec2 q_ = /, 'float hx_ = 0., hz_ = 0.; vec2 fz_ = vec2(0.); if (uSnow > .002) { float e_ = .07; hx_ = $1; hz_ = $2; fz_ = $3;$4 } vec2 q_ = ');
      if (n < 2) console.warn('VR: the floor kept its old shader', n); s.fragmentShader = f; }; };
  vkFirst.early.push(() => { const g = forest.scene.children.find(o => o.material === M.ground); if (g && VR.tier.id === 'high') g.renderOrder = 800; return []; });
}
