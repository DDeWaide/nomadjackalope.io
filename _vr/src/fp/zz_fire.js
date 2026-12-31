/* ---------- The camp fire of Fliegenpilz ----------
   The flames under the pot burn in the round (17_fire.js), in autumn as in the winter of the trip. The logs, the coals and the steam over
   the kettle are those of woods2_camp.js; its flat tongues, its glow and its sparks give way. In the trip the flames change colour from
   the foot up, and stay flames. (Nearly all of their own orange goes then: mixed with the trip's blue and green it made them grey.) The light of the fire on the snow is turned down to what an eye can stand: it glows, it is not paper. */
{
  const rich = () => !!(VR.tier && VR.tier.id === 'high'); let f = null;
  const HEAD = 'uniform float uTrip, uGent; vec3 fiPal(float t) { float x = cos(6.2832 * t); return mix(vec3(1., .55, .10), x > 0. ? vec3(1., .02, .025) : vec3(.015, .50, .07), smoothstep(.08, .62, abs(x))); }',
    HEAT = 'float tr_ = uTrip * uTrip * uGent; if (tr_ > .01) { float m_ = max(c.r, max(c.g, c.b)); vec3 r_ = fiPal(uTime * .07 + y * .75 + .05); r_ = r_ / max(r_.r, max(r_.g, r_.b)); c = mix(c, mix(r_, vec3(1., .96, .86), smoothstep(.75, 1.05, m_) * .55) * m_, tr_ * .95); }';
  /* the candles on trees and in lanterns: the same drop as in the other game (kn/zz_wick.js), smaller when he is close, coloured by the trip and never white paper */
  const DROP = `vec2 p = vec2(vU.x * 2. - 1., vU.y); float t = uTime + vS.x * 31., le = (sin(t * 2.1) + .5 * sin(t * 5.3) + .4 * sin(t * 1.3 + vS.x * 9.)) * .07, S = 0., Y = 0.; vec2 q = vec2(p.x * .4, p.y - .06) / .86;
        if (abs(q.x) < .40) for (int i = 0; i < 8; i++) { float k = (float(i) + .5) / 8., r = .014 + .262 * sqrt(k) * pow(1. - k, .8), w = q.x - le * k * k, u = q.y - k, g = exp(-w * w / (r * r) - u * u / .0096) * mix(.6, 1., smoothstep(0., .22, k)) * mix(1., .62, smoothstep(.75, 1., k)); S += g; Y += g * k; }
        float y = Y / max(S, .001), I = 1. - exp(-S * S * 1.7), hot = smoothstep(.55, 1.55, S) * smoothstep(.14, .36, y) * smoothstep(1., .62, y); if (I < .01) discard; vec3 c = mix(mix(vec3(1., .40, .07), vec3(1., .74, .27), smoothstep(.20, .95, S)), vec3(1., .95, .74), hot); c = mix(c, rb / max(rb.r, max(rb.g, max(rb.b, .2))) * (.55 + .45 * smoothstep(.2, .9, S)), tr * .66 * (1. - hot * .75)); c = mix(vec3(.10, .24, .95) * .8, c, smoothstep(.06, .20, y)); gl_FragColor = vec4(c * I, I * .92); }`;
  const drops = sc => sc.traverse(o => { const m = o.material, F_ = m && m.isShaderMaterial && m.fragmentShader, i = F_ ? F_.indexOf('vec2 p = vec2(vU.x * 2. - 1., vU.y); float t = uTime + vS.x * 31.;') : -1, a = '* aP.w * on;'; if (i < 0 || !/vS\.y > \.5/.test(F_) || !m.vertexShader.includes(a)) return; m.fragmentShader = F_.slice(0, i) + DROP; m.vertexShader = m.vertexShader.replace(a, '* aP.w * on * (aS.y > .5 ? 1. : mix(.55, 1., smoothstep(1.5, 9., -c.z)));'); m.blending = T.CustomBlending; m.blendEquation = T.AddEquation; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.userData.vr = Object.assign({}, m.userData.vr, { add: true, grade: false }); m.needsUpdate = true; });
  vkW2.drops = drops;
  const make = () => {
    if (f || !rich()) return; const old = forest.scene.getObjectByName('fire'); if (!old) return; f = VR.fire.make({ n: 3, sparks: 40, noise: U.uNoise, time: U.uTime, smoke: [.10, .11, .14], head: HEAD, heat: HEAT, uniforms: { uTrip: U.uTrip, uGent: U.uGent } }); f.body.userData.vkR = f.bits.userData.vkR = -1; forest.scene.add(f.body, f.bits);
    drops(forest.scene); drops(village.scene);
    /* of the old cards only the steam is left (kind 3) */
    const g = old.geometry, P = g.attributes.aP, S = g.attributes.aS; let n = 0; for (let i = 0; i < S.count; i++) if (S.getZ(i) > 2.5) { P.setXYZW(n, P.getX(i), P.getY(i), P.getZ(i), P.getW(i)); S.setXYZW(n++, S.getX(i), S.getY(i), S.getZ(i), S.getW(i)); } g.instanceCount = n; P.needsUpdate = S.needsUpdate = true;
  };
  const step = () => {
    if (scene !== forest.scene) return; if (!f) make(); if (!f) return; const t = U.uTime.value, S = Math.sin, air = VR.airOf('fp'), w = air.wind || 0, wx = -S(air.from) * w, wz = -Math.cos(air.from) * w, b = .93 + .07 * S(t * 9) * S(t * 5.3), y = groundH(FIRE.x, FIRE.z), H = 1.16; f.begin(); f.u.uWi.value.set(wx * .5, wz * .5, 0, 0); f.u.uFi.value.y = 1 + (b - .93) * 2.4;
    f.flame(FIRE.x, y + .08, FIRE.z, H, .43, .43, .43, 1, wx * .22, wz * .22, .02); for (let i = 0; i < 20; i++) f.spark(FIRE.x, y + .18, FIRE.z, H, .30, i / 20, 0, .9); for (let i = 0; i < 4; i++) f.spark(FIRE.x, y + .1, FIRE.z, 1.15, .32, i / 4 + .05, 1, .5); f.end();
  };
  { const d0 = draw; draw = dt => { d0(dt); step(); }; }
  { const m0 = mood; mood = () => { m0(); if (f) fireL.intensity *= mix(1, .42, sstep(.35, .95, clamp(G.winter))); }; }
  vkFirst.early = vkFirst.early || []; vkFirst.early.push(w => { if (w === 'wood') make(); return []; });
}
