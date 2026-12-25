/* ---------- The camp fire of Fliegenpilz ----------
   The flames under the pot burn in the round (17_fire.js), in autumn as in the winter of the trip. The logs, the coals and the steam over
   the kettle are those of woods2_camp.js; its flat tongues, its glow and its sparks give way. In the trip the flames change colour from
   the foot up, and stay flames. The light of the fire on the snow is turned down to what an eye can stand: it glows, it is not paper. */
{
  const rich = () => !!(VR.tier && VR.tier.id === 'high'); let f = null;
  const HEAD = 'uniform float uTrip, uGent; vec3 fiPal(float t) { return .5 + .5 * cos(6.2832 * (t + vec3(0., .33, .67))); }',
    HEAT = 'float tr_ = uTrip * uTrip * uGent; if (tr_ > .01) { float m_ = max(c.r, max(c.g, c.b)); vec3 r_ = fiPal(uTime * .07 + y * .75 + .05); r_ = r_ / max(r_.r, max(r_.g, r_.b)); c = mix(c, mix(r_, vec3(1., .96, .86), smoothstep(.75, 1.05, m_) * .55) * m_, tr_ * .72); }';
  const make = () => {
    if (f || !rich()) return; const old = forest.scene.getObjectByName('fire'); if (!old) return; f = VR.fire.make({ n: 3, sparks: 40, noise: U.uNoise, time: U.uTime, smoke: [.10, .11, .14], head: HEAD, heat: HEAT, uniforms: { uTrip: U.uTrip, uGent: U.uGent } }); f.body.userData.vkR = f.bits.userData.vkR = -1; forest.scene.add(f.body, f.bits);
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
