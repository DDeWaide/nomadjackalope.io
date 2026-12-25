/* ---------- The Christmas trimmings of the forest answer when they are touched ----------
   In god mode the tip of the hazel stick and the foot of the lantern (15_touch.js), in first person his own hands. A glass ball swings on its
   thread and rings, each a little higher or lower; a garland sways, rustles and lets go of some snow. All of it is in the shaders already
   (trMove, trHang): here only four numbers change, where it was touched and which way and how hard it is swinging. Nothing of it counts. */
{
  const TR = vkTrim, T4 = TR.u.uTrT.value, S = [0, 1].map(() => ({ ball: -1, swag: null, wait: 0, t: 9, x: 0, z: 0, fall: 5 })), at = V(), DOWN = V(0, -.3, 0); let tings = null, L4 = null;
  /* a thin glass, struck: four partials that die away, the high ones first */
  const ting = (x, y, z, v, n) => {
    const N = VR.soundAt && VR.soundAt(x, y, z, { v, ref: 1.8, hold: 1 }); if (!N || !N.context) return; const c = N.context; if (!tings) tings = [2350, 2790, 3140, 3520, 4180].map(f => { const m = c.sampleRate * .8 | 0, b = c.createBuffer(1, m, c.sampleRate), D = b.getChannelData(0); for (const [k, a, d] of [[1, .50, 7], [2.32, .30, 11], [4.25, .16, 19], [6.63, .07, 34]]) if (f * k < 17000) for (let i = 0; i < m; i++) { const t = i / c.sampleRate; D[i] += Math.sin(6.28318 * f * k * t) * a * Math.exp(-t * d) * Math.min(1, t * 2500) * .5; } return b; });
    const s = c.createBufferSource(); s.buffer = tings[n % 5]; s.playbackRate.value = .94 + (n * .618 % 1) * .14; s.connect(N); s.start(); };
  const swing = (s, i, p, v, k, fall) => { const l = Math.hypot(v.x, v.z) || 1, a = Math.min(1, .35 + l * .16) * k; T4[i * 2].set(p.x, p.y, p.z, fall); s.x = v.x / l * a; s.z = v.z / l * a; s.t = 0; };
  const probe = (s, i, t, dt) => {
    s.wait -= dt; const p = t.p, G4 = TR.balls; if (p.y > 9 || p.y < .1) { s.ball = -1; s.swag = null; return; } let b = -1; for (let j = 0, e = G4.length; j < e; j += 5) { const x = p.x - G4[j], y = p.y - G4[j + 1], z = p.z - G4[j + 2], r = G4[j + 3] + .13; if (x * x + y * y + z * z < r * r && G4[j + 4] < U.uXmas.value - .05) { b = j; break; } }
    if (b >= 0 && b !== s.ball && s.wait <= 0) { s.wait = .09; at.set(G4[b], G4[b + 1] + .15, G4[b + 2]); swing(s, i, at, t.v, .62, 5); ting(G4[b], G4[b + 1], G4[b + 2], .20 + Math.min(.25, t.spd * .05), b / 5); VR.buzzHand(i, .22, 14); } s.ball = b;
    let g = null; if (b < 0) for (const R of L4) { const q = clamp(((p.x - R.a.x) * R.dx + (p.z - R.a.z) * R.dz) / R.l2), x = p.x - R.a.x - R.dx * q, z = p.z - R.a.z - R.dz * q, y = p.y - mix(R.a.y, R.b.y, q) + R.sag * 4 * q * (1 - q); if (x * x + y * y + z * z < .085 && mix(R.t0, R.t1, q) < U.uXmas.value - .05) { g = R; break; } }
    if (g && (g !== s.swag || t.spd > 2.5) && s.wait <= 0) { s.wait = .28; swing(s, i, p, t.v, 1, .8); VR.buzzHand(i, .3, 26); Snd.play('step', { snow: .4, v: .5 }); if (U.uSnow.value > .45) Bits.burst(2, at.copy(p), 9, .8, { s: .028, t: 1.1, dir: DOWN, wide: .8 }); } s.swag = g;
  };
  TR.feel = dt => {
    if (!L4) L4 = TR.ropes.filter(R => R.posts).map(R => { const dx = R.b.x - R.a.x, dz = R.b.z - R.a.z; return { ...R, dx, dz, l2: dx * dx + dz * dz }; }); const god = VR.persp === 'god';
    for (let i = 0; i < 2; i++) { const s = S[i], t = god ? VR.touch && VR.touch[i] : VR.hand3[i]; if (t && t.on && G.mode === 'play') probe(s, i, t, dt); else { s.ball = -1; s.swag = null; } s.t += dt; const k = s.t > 5 ? 0 : Math.sin(s.t * 7.2) * Math.exp(-s.t * 1.25); T4[i * 2 + 1].set(s.x * k, s.z * k, 0, 0); }
  };
}
