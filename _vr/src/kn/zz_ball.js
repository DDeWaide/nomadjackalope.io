/* ---------- Snow in the hand, in the village (18_snowball.js) ----------
   What the snow looks like in this night's light, how his claws hold it, and what the village says to a snowball: roofs and firs let go of their
   snow, things knock and tinkle, a villager looks round, children giggle behind the shutters, Krampus growls at the giant. It is all look and
   sound. No blow, no fright that counts, no number of the game is touched. */
{
  const SN = VR.snow, A = V(), B = V(), UP = V(0, .4, 0), DN = V(0, -.4, 0), S = Math.sin, C = Math.cos; let at = null, him = 0, kidT = 0, bellT = 0, told = 0, tellT = 0;
  const inside = (x, z) => x > -26 && x < 26 && z > -20 && z < 20, floor = (x, z) => inside(x, z) || !VkLand.at ? groundH(x, z) : VkLand.at(x, z);
  const icy = (x, z) => { const p = DATA.village.POND; return ((x - p.x) / p.rx) ** 2 + ((z - p.z) / p.rz) ** 2 < 1; };

  /* ---------- how it is painted: moon, lamps, torches and the great fire, as on the snow of the firs ---------- */
  const HEAD = `uniform sampler2D uNoise, uKM; uniform vec4 uER, uPL[4], vrLamp, vrLampC; uniform vec3 uFl, uMoonC, uHL, uHF, uSun; ${VkN.glsl}
vec3 sbWarm(vec3 P, vec3 N, float all) { float lamp = uFl.y * (1. - textureLod(uKM, (P.xz - uER.xy) * uER.zw, 0.).r); vec4 nv = vknAt(P + N * .10) * lamp; vec3 w = uHL * mix(max(dot(N, nv.xyz), 0.) * .78 + nv.w * (.07 + .05 * max(N.y, 0.)), length(nv.xyz) * .30 + nv.w * .12, all);
  { vec3 d = vec3(5.4, .9, 2.8) - P; float r2 = dot(d, d); w += uHF * uFl.z * 2.6 / (1. + r2 * .42) * mix(clamp(dot(N, d) / sqrt(r2 + .01) * .75 + .25, 0., 1.), .5, all); } for (int i = 0; i < 4; i++) { vec3 d = uPL[i].xyz - P; float r2 = dot(d, d); w += uHF * uPL[i].w * .8 / (1. + r2 * .9) * mix(clamp(dot(N, d) / sqrt(r2 + .001) * .7 + .3, 0., 1.), .5, all); } return w; }
vec3 sbMoon(vec3 N) { float md = max(dot(N, uSun), 0.), up = N.y * .5 + .5; float m4 = md * md; m4 *= m4; return uMoonC * uFl.x * mix(.32 * up + .82 * md * md, (.30 * up + .85 * m4) * .74, uNight.x); }
/* snow lets light through: a good part of what falls on its far side comes out on this one */
vec3 sbLit(vec3 P, vec3 N, vec3 C) { return C * (sbMoon(N) + vec3(.020, .023, .032)) + vknSnow(C * sbWarm(P, N, .42) * 1.75, .75); }
`;
  const mat = (name, vertexShader, fragmentShader, o = {}) => { const m = new T.ShaderMaterial({ uniforms: { ...Stage.u, ...VkN.u, vrLamp: VR.u.vrLamp, vrLampC: VR.u.vrLampC }, vertexShader, fragmentShader, ...o }); m.name = name; m.userData.vr = { cut: false }; return m; };
  const paint = {
    lump: () => mat('snowball', `${SN.VERT} varying vec3 vP, vN; void main() { ${SN.BODY} vec4 w = instanceMatrix * vec4(sbP_, 1.); vP = w.xyz; vN = mat3(instanceMatrix) * objectNormal; gl_Position = projectionMatrix * viewMatrix * w; }`,
      `${HEAD}${SN.FRAG} varying vec3 vP, vN; void main() { vec3 E = normalize(cameraPosition - vP), N0 = normalize(vN); float pit, sp; vec3 N = sbGrain(N0, E, uSun, pit, sp), C = mix(vec3(.58, .66, .84), vec3(.88, .92, .98), pit); vec3 c = sbLit(vP, N, C); c += ${SN.LAMP('vP', 'N', 'C')}; c += C * uMoonC * pow(1. - max(dot(N0, E), 0.), 3.) * .10; c += sp * (dot(c, vec3(1.3)) + .10) * vec3(.92, .96, 1.); gl_FragColor = vec4(c, 1.); }`),
    crumb: () => mat('snow crumb', 'varying vec3 vP, vN; void main() { vec4 w = instanceMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }', `${HEAD} varying vec3 vP, vN; void main() { vec3 N = normalize(vN), C = vec3(.84, .90, .98); gl_FragColor = vec4(sbLit(vP, N, C) + ${SN.LAMP('vP', 'N', 'C')}, 1.); }`),
    air: () => { const s = SN.AIR(`${HEAD} vec3 sbAir(vec3 P, float steam) { vec3 C = mix(vec3(.84, .90, .98), vec3(.60, .62, .66), steam); return C * uMoonC * uFl.x * .46 + vknSnow(C * sbWarm(P, vec3(0., 1., 0.), 1.) * 1.5, .8 * (1. - steam)) + ${SN.LAMP('P', 'vec3(0., 1., 0.)', 'C')}; }`); return mat('snow powder', s.vertexShader, s.fragmentShader, { transparent: true, depthWrite: false }); }
  };

  /* ---------- what a ball meets: the game's own list of things, houses and people ---------- */
  const roof = (h, x, z) => { const sh = VkN.SHAPE[h.kind] || VkN.SHAPE.baker, X = x - h.x, Z = z - h.z, c = C(h.r), n = S(h.r), u = c * X - n * Z, v = n * X + c * Z, jet = sh[1] > 1 ? .22 : 0, rx = sh[2] === 'x', span = (rx ? h.d : h.w) + jet * 2, over = Math.abs(rx ? v : u); return VkLand.height(h.x, h.z) + sh[0] * sh[1] + Math.max(0, span / 2 - over) * (rx ? 1.02 : 1.16) + .30; };
  const SKIP = { string: 1, arch: 1, window: 1, door: 1 }, THIN = { post: .13, pillar: .34, guard: .32 };
  const outOf = (o, dx, dy, dz) => { o.n.set(dx, dy, dz); if (o.n.lengthSq() < 1e-8) o.n.set(0, 1, 0); o.n.normalize(); };
  const box = (o, x, z, r, hw, hd) => { const c = C(r), n = S(r), X = o.p.x - x, Z = o.p.z - z, u = c * X - n * Z, v = n * X + c * Z; if (Math.abs(u) > hw || Math.abs(v) > hd) return false; const s = hw - Math.abs(u) < hd - Math.abs(v) ? [Math.sign(u) || 1, 0] : [0, Math.sign(v) || 1]; outOf(o, c * s[0] + n * s[1], 0, -n * s[0] + c * s[1]); o.flat = 1; return true; };
  const hit = o => {
    const p = o.p, r = o.r, x = p.x, y = p.y, z = p.z; o.house = o.foe = null;
    for (const q of foes) { if (!q.standing) continue; const dx = x - q.x, dz = z - q.z, R = .27 + r; if (dx * dx + dz * dz > R * R) continue; const f = G.floorAt(q.x, q.z); if (y < f - .1 || y > f + 1.80 + r) continue; outOf(o, dx, .12, dz); { const R_ = y - f < .8 ? .27 : .19; p.x = q.x + o.n.x * R_; p.z = q.z + o.n.z * R_; } o.on_ = 'body'; o.foe = q; o.who = { get x() { return q.x; }, get z() { return q.z; }, get y() { return G.floorAt(q.x, q.z); }, get rot() { return q.rot; }, gone_: () => !q.standing }; return true; }
    if (!vkFirst.on && Math.hypot(x - K.x, z - K.z) < .40 + r && y > K.y + .1 && y < K.y + 2.6) { outOf(o, x - K.x, .15, z - K.z); p.x = K.x + o.n.x * .33; p.z = K.z + o.n.z * .33; o.on_ = 'body'; o.foe = K; o.who = { get x() { return K.x; }, get z() { return K.z; }, get y() { return K.y; }, get rot() { return K.rot; } }; return true; }
    const f = floor(x, z); if (Math.hypot(x - 5.4, z - 2.8) < .95 && y < f + 1.3) { o.on_ = 'fire'; return true; }
    { const b = DATA.village.bell; if (b && Math.hypot(x - b[0], y - b[1], z - b[2]) < .9 + r) { outOf(o, x - b[0], y - b[1], z - b[2]); o.on_ = 'wall'; o.thing = BELL; return true; } }
    if (y < f + 12) for (const q of village.things) {
      if (q.dead || q.hang || SKIP[q.k]) continue; const top = q.top || 1, dx = x - q.x, dz = z - q.z, R0 = (q.r || .4) + r; if (Math.abs(dx) > R0 || Math.abs(dz) > R0 || y > f + top + r) continue;
      if (q.k === 'greattree' || q.k === 'littletree') { const R = q.r * Math.max(.05, 1 - (y - f) / top) + r * .5; if (Math.hypot(dx, dz) < R) { outOf(o, dx, .5, dz); o.on_ = 'boughs'; o.thing = q; return true; } continue; }
      const l = Math.hypot(dx, dz), thin = THIN[q.k]; if (thin) { const R = (q.k === 'post' && y > f + 2.4 ? .24 : thin) + r; if (l > R) continue; outOf(o, dx, 0, dz); }
      else { let in_ = false; if (q.cols && q.cols.length) for (const c of q.cols) { if (c.t === 'c') { const X = x - c.x, Z = z - c.z; if (Math.hypot(X, Z) < c.r + r) { outOf(o, X, 0, Z); in_ = true; break; } } else if (box(o, c.x, c.z, c.r, c.hw + r, c.hd + r)) { in_ = true; break; } } else if (l < R0 * .8) { outOf(o, dx, 0, dz); in_ = true; } if (!in_) continue; if (o.was.y - r * .6 > f + top) o.n.set(0, 1, 0); }
      o.on_ = 'wall'; o.thing = q; return true; }
    for (const h of village.houses) { const X = x - h.x, Z = z - h.z; if (X * X + Z * Z > 40) continue; const c = C(h.r), n = S(h.r), u = c * X - n * Z, v = n * X + c * Z, w2 = h.w / 2, d2 = h.d / 2, a = Math.abs(u), b = Math.abs(v); if (a > w2 + .45 || b > d2 + .45) continue; const y1 = roof(h, x, z), wall = a < w2 + r && b < d2 + r; if (y > y1 + r || (!wall && y < y1 - .4)) continue;
      o.house = h; o.thing = null; const W_ = o.was, Xw = W_.x - h.x, Zw = W_.z - h.z, uw = Math.abs(c * Xw - n * Zw), vw_ = Math.abs(n * Xw + c * Zw); if (!wall || W_.y > roof(h, W_.x, W_.z) - .1) { const e = .15, gx = (roof(h, x + e, z) - roof(h, x - e, z)) / (2 * e), gz = (roof(h, x, z + e) - roof(h, x, z - e)) / (2 * e); outOf(o, -gx, 1, -gz); p.y = Math.max(y, y1 - .02); o.flat = 1; o.on_ = 'wall'; o.roof = 1; return true; }
      o.roof = 0; const side = uw - w2 > vw_ - d2 ? [Math.sign(u) || 1, 0] : [0, Math.sign(v) || 1], pu = side[0] ? side[0] * (w2 + .04) : u, pv = side[1] ? side[1] * (d2 + .04) : v; p.x = h.x + c * pu + n * pv; p.z = h.z - n * pu + c * pv; outOf(o, c * side[0] + n * side[1], 0, -n * side[0] + c * side[1]); o.flat = 1; o.on_ = 'wall'; return true; }
    if (y - r * .55 < f) { const e = .2; outOf(o, floor(x - e, z) - floor(x + e, z), 2 * e, floor(x, z - e) - floor(x, z + e)); p.y = f + r * .3; o.on_ = 'ground'; return true; } return false;
  };
  const BELL = { k: 'bell', dead: false };

  /* ---------- the answers ---------- */
  const HOW = { greattree: ['step', .35, 34], littletree: ['step', .3, 18], post: ['tinkle', .32, 7], pillar: ['tinkle', .25, 8], pyramid: ['tinkle', .34, 8], stall: ['knock', .2, 14], well: ['knock', .22, 14], sleigh: ['tinkle', .34, 8], snowman: ['step', .3, 16], bridge: ['knock', .2, 9], fence: ['knock', .16, 6], log: ['knock', .16, 6], woodpile: ['knock', .18, 6], barrel: ['knock', .22, 6], pot: ['tinkle', .2, 5], reindeer: ['knock', .18, 8], guard: ['knock', .2, 4], bell: ['tinkle', .3, 3] };
  const flakes = (p, n, wide, dir = DN) => Bits.burst(2, p, dir, n, 1.4, wide, .042, 1.4), wee = () => typeof VkWee !== 'undefined' && VkWee.on ? VkWee : null;
  const look = (q, x, z, k) => { const w = wee(), t = w && w.town && w.town.get(q); if (t && t.shock < k) { t.shock = k; t.sx = x; t.sz = z; } return w; };
  const land = o => {
    const p = o.p, big = o.big, now = U.uTime.value; A.copy(p);
    if (o.foe === K) { if (now > him) { him = now + 3; Snd.play('growl', { x: K.x, v: big ? .7 : .5 }); } return; }
    if (o.foe) { const q = o.foe, w = look(q, q.x - o.v.x, q.z - o.v.z, 1); if (w && w.say) w.say('gasp', q.x, G.floorAt(q.x, q.z) + 1.5, q.z, null, { v: .9, r: q.f ? 1.2 : .92 }); }
    if (o.thing) { const t = o.thing, h = HOW[t.k]; if (h) { Snd.play(h[0], { x: p.x, v: h[1] * (big ? 1.4 : 1) }); if (h[2]) flakes(A, h[2] * (big ? 2 : 1) | 0, t.k === 'greattree' ? 1.7 : 1); if (t.k === 'bell') { if (now > bellT) { bellT = now + 4; Snd.clip('bell', { v: .28, r: 1.02 }); } } else { t.shk = Math.max(t.shk || 0, big ? .9 : .6); if (Wreck.shaking && !Wreck.shaking.includes(t)) Wreck.shaking.push(t); } } }
    if (o.house) { const h = o.house; if (o.roof) { Snd.play('step', { x: p.x, v: .25 }); flakes(A.setY(p.y + .1), big ? 30 : 12, 1.3, UP); }
      else { let win = null, d = .85; for (const t of village.things) if ((t.k === 'window' || t.k === 'door') && !t.dead) { const l = Math.hypot(t.x - p.x, t.z - p.z); if (l < d) { d = l; win = t; } } Snd.play('knock', { x: p.x, v: (win ? .30 : .13) * (big ? 1.5 : 1) }); if (win) { win.shk = Math.max(win.shk || 0, .5); if (Wreck.shaking && !Wreck.shaking.includes(win)) Wreck.shaking.push(win); }
        /* whoever lies awake in there has to laugh */ const R_ = rooms[h.idx], w = wee(); if (w && w.say && now > kidT && R_ && R_.kids.some(k => k.st !== 'gone' && k.st !== 'grab')) { kidT = now + 2.2; setTimeout(() => { if (G.mode === 'play' && !G.room) w.say('giggle', p.x - o.n.x * .8, p.y, p.z - o.n.z * .8, null, { v: 1, dull: win ? .25 : .5 }); }, 420); } } }
    /* those who stand near turn their heads */
    for (const q of foes) if (q.standing && q !== o.foe && Math.hypot(q.x - p.x, q.z - p.z) < (big ? 4.2 : 2.6)) look(q, p.x, p.z, big ? .8 : .4);
  };

  /* ---------- his hands ---------- */
  const qz = new T.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI), sc = V(), lists = [null, null], curl = [0, 0];
  vkFirst.snow = { paint, size: .060, floor, hit, land, kind: () => 'snow', scene: () => scene, where: () => G.mode === 'pause' ? at : at = G.mode === 'play' && !G.room ? village : null,
    may(h, god) { const p = h.p; const a = K.atk; if (G.mode !== 'play' || G.fade || G.room || icy(p.x, p.z) || (a && (god || a.a.grab || a.foe || a.kid))) return false; /* an arm that goes down fast is a blow to the game; at nobody it may still end in the snow */ if (god) { /* beside a villager the squeeze is the game's */ for (const q of foes) if (q.standing && Math.hypot(q.x - K.x, q.z - K.z) < 2.7) return false; return true; }
      if (!VkMe.root || (h.i === 0 && VkC.st && VkC.st !== 5)) return false; const f = floor(p.x, p.z), e = VR.me.eye; return p.y - f < .45 * (e.y - f) || e.y - p.y > .80; },
    scoop(x, z, w) { if (inside(x, z)) Stamps.add(G.surf, x, z, w, w * 1.1, MR(TAU), 14, 0, .85); },
    palm(h, r, p, q) { const a = VkMe.arm[h.i]; a.hand.matrixWorld.decompose(p, q, sc); p.set(-a.s * (.030 + r * .90), .000, -.062).applyMatrix4(a.hand.matrixWorld); if (a.s > 0) q.multiply(qz); },
    skin(i) { const a = VkMe.arm[i]; if (!a) return null; return lists[i] || (lists[i] = [0, 0, 1, 3, 5, 7, 9].map(k => a.skin[k]).filter(m => m && m.geometry && m.geometry.attributes.normal).map(m => [m, -a.s, 0, 0])); } };
  /* the claws close round it as far as it lets them; the birch waits behind his back while its hand is full */
  { const P = vkFirst.by.play, h0 = P.hands; P.hands = (H, dt) => { h0(H, dt); if (!SN || !SN.hands) return; for (const h of H) { const s = SN.hands[h.i], a = VkMe.arm[h.i], k = s.st ? Math.max(s.k, .02) : sstep(0, .22, s.after); if (!(k > .01) || !a || !h.on) { curl[h.i] = a ? a.curl : 0; continue; } /* open for a moment after a throw */ curl[h.i] += ((s.st ? mix(.34, .435, s.press) : .16) - curl[h.i]) * (1 - Math.exp(-dt * 30)); const c = mix(a.curl, curl[h.i], k), i = a.s;
      a.joints.forEach(([u, v, q]) => { u.rotation.set(q * (1 - c) * mix(1, .5, k), i * (.08 + c * 1.22), 0); v.rotation.y = i * (.20 + c * 1.42); }); a.thumb[0].rotation.set(.72 - c * .55, i * (.42 + c * .62), 0); a.thumb[1].rotation.y = i * (.18 + c * .85); a.hand.updateMatrixWorld(true);
      if (h.i === 1 && a.twig && (s.st || s.after > .1)) { const r = VkMe.rigs[2]; r.meshes.forEach((m, n) => { let u = m.parent; while (u && u !== a.rod && u !== a.root) u = u.parent; if (u === a.rod) r.gone[n] = 1; }); if (VkMe.trail) VkMe.trail[1].m.visible = false; } } }; }
  vkFirst.early.push(w => w === 'out' && SN && SN.early ? SN.early(vkFirst.snow) : []);

  /* one line about it, once in an evening, when nothing else is being said */
  { const s0 = step; step = real => { s0(real); if (told || !VR.im || VR.tier.id !== 'high' || G.mode !== 'play' || G.room || G.fade || vkS.hintT > 0 || vkS.sayT > 0) return; if (SN.thrown) { told = 1; return; } if ((tellT += real) > 9) { told = 1; hint(VR.persp === 'first' ? 'Let a hand hang down and squeeze its grip: snow to throw' : 'The stick in the snow, and squeeze its grip: a snowball'); } }; }
}
