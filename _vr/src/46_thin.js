/* ---------- Less paint for a headset that plays on its own ----------
   What a picture costs there is points times steps: how many points are painted, the hidden ones too, and how much is reckoned for each.
   test/bill.py works out both. The shapes had been made light for the headset's own chip, the painting never was: every stone, sleeve and leaf went
   through all of the mushroom trip, the snow, the lamps of the winter night and the chest's walls, on a clear autumn morning when none of it shows.
   So here the parts that have nothing to say are skipped. The numbers that decide it (uTrip, uSnow, uLFOn) are the same for the whole picture, and a chip leaps
   over such a part at next to no cost. What is painted stays what it was, but for changes far below what an eye tells apart: a turn of the hue
   by three degrees, a tint of two in a hundred.
   The rules change the shaders' text just before the chip gets it, for tiers mid and low only. ?spare=0 leaves them as they were. test/spare.py counts
   how often each rule found its place, for a rule that finds nothing any more helps nobody. */
{
  const R = VR.spareRules = [], rule = (name, re, to, game = 'fp') => R.push({ name, re, to, game, n: 0 });
  /* --- painted(), the flat games' own look ---
     the wandering colours: the wave they come from is only looked up while somebody is on his trip */
  rule('wave', /float ph_ = (d_ \* \.045 - uTime \* \.11 \+ texture2D\(uNoise, vWP\.xz \* \.017\)\.g \* 1\.6 \+ vWP\.y \* \.03); vec3 rb_ = pal\(ph_\);/g, 'bool vkT_ = uTrip > .001; float ph_ = 0.; vec3 rb_ = vec3(0.); if (vkT_) { ph_ = $1; rb_ = pal(ph_); }');
  rule('rim', /float rim_ = pow\(1\. - abs\(dot\(n_, vd_\)\), 3\.\); outgoingLight \+= mix\(uRim, rb_ \* 1\.5, uTrip \* uTrip \* \.8 \* uGent\) \* rim_ \* (-?[\d.]+) \* \(1\. \+ uTrip \* uGent\) \* \(\.3 \+ diffuseColor\.rgb\);/g,
    (a, k) => +k ? `float rim_ = 1. - abs(dot(n_, vd_)); rim_ *= rim_ * rim_; outgoingLight += (vkT_ ? mix(uRim, rb_ * 1.5, uTrip * uTrip * .8 * uGent) * (1. + uTrip * uGent) : uRim) * (rim_ * ${k}) * (.3 + diffuseColor.rgb);` : '');
  rule('trip', /float l_ = dot\(outgoingLight, vec3\(\.3, \.59, \.11\)\); outgoingLight = max\(mix\(vec3\(l_\), outgoingLight, 1\. \+ uTrip \* (-?[\d.]+)\), 0\.\);\s*float ht_ = uTrip \* uTrip \* uGent; outgoingLight = max\(hue\(outgoingLight, sin\(ph_ \* 6\.2832\) \* ht_ \* (-?[\d.]+)\), 0\.\); outgoingLight = mix\(outgoingLight, l_ \* 1\.5 \* rb_ \+ rb_ \* \.03, ht_ \* (-?[\d.]+)\);/g,
    (a, s, h, t) => `float l_ = 0., ht_ = 0.; if (vkT_) { ht_ = uTrip * uTrip * uGent;${+s || +t > .021 ? ' l_ = dot(outgoingLight, vec3(.3, .59, .11));' : ''}${+s ? ` outgoingLight = max(mix(vec3(l_), outgoingLight, 1. + uTrip * ${s}), 0.);` : ''}${+h > .061 ? ` outgoingLight = max(hue(outgoingLight, sin(ph_ * 6.2832) * ht_ * ${h}), 0.);` : ''}${+t > .021 ? ` outgoingLight = mix(outgoingLight, l_ * 1.5 * rb_ + rb_ * .03, ht_ * ${t});` : ''} }`);
  rule('pulse', /float pr_ = (length\(vWP\.xz - uPulse\.xy\) - uPulse\.z); float pk_ = exp\(-pr_ \* pr_ \* \.55\) \* uPulse\.w; outgoingLight = mix\(outgoingLight, \(l_ \* 1\.6 \+ \.12\) \* pal\(d_ \* \.12 \+ uTime \* \.2\) \* 1\.7, pk_ \* (-?[\d.]+)\);/g,
    (a, r, k) => +k ? `if (uPulse.w > .001) { float pr_ = ${r}, pk_ = exp(-pr_ * pr_ * .55) * uPulse.w; outgoingLight = mix(outgoingLight, (dot(outgoingLight, vec3(.3, .59, .11)) * 1.6 + .12) * pal(d_ * .12 + uTime * .2) * 1.7, pk_ * ${k}); }` : '');
  rule('haze', /vec3 hc_ = (mix\(uHaze, uHaze \* \.7 \+ pal\(ph_ \* \.5 \+ \.1\) \* \.16, ht_\));/g, 'vec3 hc_ = uHaze; if (vkT_) hc_ = $1;');
  rule('sun in the haze', /float s_ = pow\(clamp\(dot\(-vd_, uSunD\) \* \.5 \+ \.5, 0\., 1\.\), 5\.\); hc_ \+= uSunC \* s_ \* \.16;/g, 'float s_ = dot(-vd_, uSunD) * .5 + .5, s2_ = s_ * s_; hc_ += uSunC * (s2_ * s2_ * s_ * .16);');
  rule('lamplight', /\{ vec4 lf_ = texture2D\(uLF, \(vWP\.xz - uLFr\.xy\) \/ uLFr\.zw\); (float fl_ = [^;]+;\s*reflectedLight\.directDiffuse \+= uWarm \* lf_\.r[^;]+;)/g, '{ if (uLFOn > .001) { vec4 lf_ = texture2D(uLF, (vWP.xz - uLFr.xy) / uLFr.zw); $1 }');
  rule('light through leaves', /float b_ = pow\(clamp\(dot\(vd2_, uSunD\) \* \.5 \+ \.5, 0\., 1\.\), 3\.\);/g, 'float b_ = dot(vd2_, uSunD) * .5 + .5; b_ *= b_ * b_;');
  /* snow lies nowhere before a fifteenth of it has fallen, and a first pass that only looks what is in front (12_front.js) needs none */
  rule('snow', /\{ float n_ = texture2D\(uNoise, vWP\.xz \* \.21 \+ vWP\.y \* \.13\)\.g; float u_ = /g, (a, at, all) => `if (uSnow > .069${all.includes('uniform float vrPre;') ? ' && vrPre < .5' : ''}) ${a}`);
  rule('falling leaves', /if \(diffuseColor\.r > \.3 && texture2D\(uNoise, vWP\.xz \* 1\.3 \+ vWP\.y\)\.g/g, 'if (uSnow > .047 && diffuseColor.r > .3 && texture2D(uNoise, vWP.xz * 1.3 + vWP.y).g');
  /* the hole the flat page cuts in front of him; here nobody ever opens it (uSeen.z is nought) */
  rule('hole', /if \(uSeen\.z > 0\. && [^{]*\{ float r_ = [^}]*\}/g, '');
  /* --- Three.js's lamps: one that is out, too far off or behind the surface adds nothing, so it is not asked --- */
  rule('lamps', /(pointLight = pointLights\[ \d+ \];)(\s*getPointLightInfo\( pointLight, geometryPosition, directLight \);[\s\S]*?RE_Direct\( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight \);)/g,
    '$1 { vec3 pl_ = pointLight.position - geometryPosition; if ( pointLight.color.r + pointLight.color.g > 0. && ( pointLight.distance == 0. || dot( pl_, pl_ ) < pointLight.distance * pointLight.distance ) && dot( geometryNormal, pl_ ) > 0. ) {$2 } }');
  /* --- Krampus's village: a torch counts as far as it is seen to, and one that is out not at all (kn: VK_LEAN in 30_kn.js holds the rest) --- */
  rule('torches', /(vec3 d = uPL\[i\]\.xyz - \w+; float (q|r2) = dot\(d, d\);)/g, '$1 if ($2 * .0015 >= uPL[i].w) continue;', 'kn');
  VR.spare = t => { if (!t.includes('vr_main_')) return t; for (const r of R) { const u = t.replace(r.re, r.to); if (u !== t) { r.n++; t = u; } } return t; };
  VR.spareOn = () => VR.light() && VR.q.get('spare') !== '0';
  const f0 = VR.init; VR.init = c => { f0(c); if (!VR.spareOn()) return; const gl = VR.gl, src = gl.shaderSource.bind(gl); gl.shaderSource = (s, t) => src(s, VR.spare(t)); };
}
