/* ---------- Blows, seen by the one who strikes ----------
   The flat game shows Krampus from above: he leaps at people, spins and jumps, and his arms are not the player's. For someone who
   stands in him that was strange: his hands kept still while bodies came apart. Here a blow belongs to a hand. A real swing carries
   his long arm on to whoever stands there, a pull of the trigger plays one out: drawn back, thrown, followed through, starting and
   ending in the hand he holds. Harm, sounds and who can be hit are the game's own; he is not pushed and nothing shakes. */
const VkB = { arm: [null, null], next: 0, turn: 0, held: null, hold: V(), stop: 0, seen: [] };
{
  /* right, up and forward from his eyes, then the way a rod in that hand points. 1 at the end: as far out as the one who is hit */
  const TR = {
    lash: [[.13, .46, .02, .34, .46, .80, -.22, 0], [.17, .50, .08, .30, .62, .72, -.30, 0], [.235, .34, -.36, 0, -.40, -.16, .90, 1], [.31, -.16, -.70, .62, -.86, -.34, .38, 0], [.41, -.24, -.74, .48, -.82, -.20, .54, 0]],
    back: [[.12, -.20, -.06, .42, -.88, .46, .10, 0], [.16, -.24, -.02, .38, -.94, .34, -.02, 0], [.23, -.12, -.36, 0, .36, -.14, .92, 1], [.31, .46, -.60, .58, .88, -.28, .38, 0], [.41, .48, -.62, .46, .74, -.18, .64, 0]],
    over: [[.14, .24, .16, .34, .06, .92, -.38, 0], [.19, .26, .22, .30, .06, .78, -.62, 0], [.26, .12, -.30, 0, -.06, -.26, .96, 1], [.34, .06, -.86, .66, 0, -.80, .60, 0], [.44, .10, -.84, .52, 0, -.50, .86, 0]],
    claw: [[.11, -.46, .04, .36, -.20, .94, .26, 0], [.15, -.50, .08, .32, -.26, .95, .10, 0], [.215, -.12, -.50, 0, .22, -.06, .97, 1], [.30, .24, -.80, .64, .60, -.50, .62, 0], [.40, .16, -.78, .50, .45, -.34, .82, 0]],
    rendL: [[.18, -.34, .10, .50, 0, .97, .22, 0], [.28, -.38, .16, .47, .02, .99, .05, 0], [.37, -.20, -.46, 0, .08, -.22, .97, 1], [.47, -.14, -.96, .62, .05, -.80, .6, 0], [.58, -.16, -.92, .50, 0, -.55, .83, 0]],
    rendR: [[.18, .30, .16, .34, .06, .88, -.46, 0], [.28, .32, .22, .30, .06, .74, -.66, 0], [.38, .18, -.32, 0, -.12, -.28, .95, 1], [.47, .10, -.90, .64, 0, -.82, .56, 0], [.58, .14, -.88, .50, 0, -.55, .83, 0]],
    take: [[.10, -.22, -.30, .42, .05, -.10, .99, 0], [.17, 0, -.86, 0, .05, -.22, .97, 1], [.46, -.20, -.14, 1.02, .10, .12, .98, 0], [.62, -.70, .10, .88, -.30, .72, .55, 0], [.76, .02, -.02, 1.12, .06, .10, .99, 0], [.94, .06, -.46, .74, .10, -.35, .93, 0]],
    keep: [[.10, -.22, -.30, .42, .05, -.10, .99, 0], [.17, 0, -.86, 0, .05, -.22, .97, 1], [.42, -.30, -.30, 1.12, .12, .10, .98, 0], [1.02, -.32, -.28, 1.13, .12, .12, .98, 0], [1.14, -.36, -.40, .86, .0, -.30, .95, 0], [1.26, -.32, -.50, .62, 0, -.3, .95, 0]],
    whirl: [[.14, -.44, .22, .36, -.4, .60, .60, 0], [.24, -.38, .30, .42, -.2, .50, .80, 0], [.60, -.30, .30, .46, .2, .50, .80, 0], [.92, -.38, .16, .46, .1, .30, .90, 0], [1.04, -.34, -.16, .44, 0, 0, 1, 0]]
  };
  const K0 = [[.2, {}], [.3, {}]], fp = (dur, hits, keys, o) => ({ dur, hits, win: .01, fp: 1, keys, ...o }); /* what others see of him, and his shadow, keeps the flat game's poses */
  ATK.vkLash = fp(.50, [.235], ATK.birch.keys.slice(0, 2)); ATK.vkClaw = fp(.50, [.215], ATK.rakeL.keys); ATK.vkRend = fp(.68, [.375], ATK.rend.keys); ATK.vkWhirl = fp(1.06, [.99], ATK.chain.keys.map(([t, p]) => [t, { ...p, b: [0, 0, 0] }])); ATK.vkStamp = fp(.86, [.40], K0); ATK.vkHurl = fp(1.02, [], ATK.hurl.keys, { grab: 1, at: .745 }); ATK.vkMaul = fp(1.30, [], ATK.tear.keys, { grab: 1, at: .56 });
  const p0 = V(), p1 = V(), p2 = V(), d0 = V(), d1 = V(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), m0 = new T.Matrix4(), UP = V(0, 1, 0), rgt = V(), fwd = V(), HITS = ['armL', 'armR', 'head', 'armR'];
  const gap = f => Math.hypot(f.x - K.x, f.z - K.z), before = (f, c = .35) => { const l = VR.me.flat, d = gap(f); return d < 1.2 || ((f.x - K.x) * l.x + (f.z - K.z) * l.z) / d > c; };
  const pickFoe = (r, c) => { let b = null, bs = 1e9; for (const f of foes) if (f.standing) { const d = gap(f); if (d > r || !before(f, c)) continue; const l = VR.me.flat, a = 1 - ((f.x - K.x) * l.x + (f.z - K.z) * l.z) / Math.max(d, .1), s = d + a * 2.4; if (s < bs) { bs = s; b = f; } } return b; };
  /* the arm's own clock runs on when the game has already let go of the blow */
  const play = (i, tr, foe, T_, o) => { VkB.arm[i] = { tr: TR[tr], name: tr, t: 0, T: T_, foe, real: 0, w: 0, yaw: null, r: 1, ...o }; };
  const go = (k, foe, by) => { begin(k, foe); K.lunge = 0; K.atk.by = by; K.rot = VR.me.yaw + Math.PI; if (!K.atk.a.grab && k !== 'vkStamp') Snd.play('lash', { v: k === 'vkLash' ? .8 : .35, delay: Math.max(0, K.atk.a.hits[0] - .07) }); return K.atk; };

  /* --- a pull of the trigger --- */
  VkB.pull = (h, both) => {
    const A = K.atk; if (G.mode !== 'play' || G.fade) return; if (A) { const a = A.a; if (a.fp && !a.grab && A.k !== 'vkWhirl' && A.t > a.hits[0] + .13 && (VkB.arm[h] ? VkB.arm[h].t > .36 : true)) K.atk = null; else { if (A.t > a.dur * .35) VkB.next = both ? 3 : h + 1; return; } }
    VkB.next = 0; const free = !VkC.st || VkC.st === 5; if (!h && !free) h = 1; if (both && !free) both = 0; const f = pickFoe(2.9, .2), round = foes.filter(q => q.standing && gap(q) < 3.6).length, r = Math.random();
    if (both) { go('vkRend', f, 2); play(0, 'rendL', f, .68); play(1, 'rendR', f, .68); return; }
    if (round >= 3 && r < .30 && free && !G.room) { go('vkWhirl', null, 0); play(0, 'whirl', null, 1.10); VkC.whirl(); Snd.play('chain', { v: 1 }); Snd.play('whip', { delay: .20 }); Snd.play('whip', { delay: .52 }); return; }
    if (round >= 2 && r > .84 && foes.some(q => q.standing && gap(q) < 1.8)) { go('vkStamp', null, 3); return; }
    if (f && free && gap(f) < 2.7 && (f.st === 'stun' ? r < .55 : r < (h ? .16 : .32))) { if (Math.random() < .5) { go('vkHurl', f, 0); play(0, 'take', f, 1.0, { r: 0 }); } else { go('vkMaul', f, 0); play(0, 'keep', f, 1.30, { r: 0 }); } K.atk.side = 1; return; }
    if (h) { go('vkLash', f, 1); VkB.turn = (VkB.turn + 1 + (Math.random() * 2 | 0)) % 3; const n = ['lash', 'back', 'over'][VkB.turn]; K.atk.how = n; play(1, n, f, .52); } else { go('vkClaw', f, 0); play(0, 'claw', f, .52); }
  };
  /* --- a real swing: his own hand leads, the giant's arm reaches on --- */
  VkB.swing = (h, v) => { const A = K.atk; if (G.mode !== 'play' || G.fade) return; if (A) { if (A.a.grab || A.k === 'vkWhirl' || !A.a.fp || A.t < A.a.hits[0] + .06) return; K.atk = null; } const f = pickFoe(3.1, .1); go(h ? 'vkLash' : 'vkClaw', f, h); K.atk.real = 1; K.atk.t = .06; VkB.arm[h] = { real: 1, t: 0, T: .34, foe: f, w: 0, v: V().copy(v), r: 1 }; };

  /* --- the hit --- */
  const land = A => {
    const by = A.by, l = VR.me.flat, S = VkB.arm[by === 0 ? 0 : 1] || {}, how = A.how; if (A.k === 'vkStamp') { resolve0(Object.assign(A, { k: 'stomp' })); A.k = 'vkStamp'; if (VR.buzzHand) { VR.buzzHand(0, 1, 160); VR.buzzHand(1, 1, 160); } foes.forEach(f => { if (f.st === 'stun') { f.vx *= .45; f.vz *= .45; react(f, p0.set(f.x - K.x, 0, f.z - K.z).normalize(), 1.1); } }); return; }
    if (A.k === 'vkWhirl') return; const ax = -l.z, az = l.x; let sx = by === 0 ? .75 : how === 'back' ? .8 : how === 'over' ? .1 : -.75; if (A.k === 'vkRend') sx = MR(-.3, .3); d0.set(l.x * .62 + ax * sx, 0, l.z * .62 + az * sx); if (A.real && S.v) { p0.set(S.v.x, 0, S.v.z); if (p0.length() > .6) d0.copy(p0.normalize()).multiplyScalar(.8).addScaledVector(l, .45); } d0.normalize();
    A.k = by === 2 ? 'rend' : 'rake'; Wreck.blow(A); A.k = by === 2 ? 'vkRend' : by === 0 ? 'vkClaw' : 'vkLash'; const first = S.foe && S.foe.standing && gap(S.foe) < 3.3 ? S.foe : null, wide = by === 2 ? .45 : .50; let n = 0; const all = foes.filter(f => f.standing && f !== first && gap(f) < 2.85 && before(f, wide)).sort((a, b) => gap(a) - gap(b)); if (first) all.unshift(first);
    for (const f of all) { if (n >= 4) break; n++; const pow = by === 2 ? 5.5 : 4.6; hitOne(f, A.k === 'vkRend' ? 3 : 2, d0, pow, A.k === 'vkRend' ? [mpick(['armL', 'armR']), 'head'] : HITS, A.k === 'vkRend' ? .95 : .72, by); }
    if (n) { VkB.stop = .055; const k = by === 2 ? [0, 1] : [by]; for (const i of k) if (VR.buzzHand) VR.buzzHand(i, 1, 85); }
  };
  /* one villager is struck: the game's own strike(), a burst where the weapon is, and a body that takes the blow */
  const hitOne = (f, dmg, d, pow, limbs, chance, by, high) => {
    const e = Math.atan2(K.x - f.x, K.z - f.z), tip = VkMe.arm[by === 0 ? 0 : 1] ? VkMe.arm[by === 0 ? 0 : 1].tip : p1, y = high ? G.floorAt(f.x, f.z) + high : clamp(tip.y - .1, G.floorAt(f.x, f.z) + .95, G.floorAt(f.x, f.z) + 1.62); p1.set(f.x + Math.sin(e) * .20, y, f.z + Math.cos(e) * .20); d1.copy(d).setY(.32).normalize(); Bits.burst(0, p1, d1, 22, 6.2, .34, .015, 2.2); if (!G.room) Bits.burst(2, p2.set(f.x, G.floorAt(f.x, f.z) + .05, f.z), d1, 7, 2.2, .7, .022, .6);
    const was = f.st; strike(f, dmg, d, pow, limbs, chance); if (f.st === 'stun' && was !== 'dead') { f.vx = d.x * pow * .62; f.vz = d.z * pow * .62; react(f, d, 1); }
  };
  /* knocked: he leans away about his feet, turns with the blow and catches himself, or not */
  const react = (f, d, k) => { const s = d.x * (f.z - K.z) - d.z * (f.x - K.x); f.vkR = { t: 0, T: .62, x: d.x, z: d.z, a: .50 * k * MR(.8, 1.15), s: clamp(-s, -1, 1) * 2.6 }; if (!VkB.seen.includes(f)) VkB.seen.push(f); };
  VkB.hitOne = hitOne;

  /* --- with the game's clock --- */
  VkB.step = dt => {
    const A = K.atk; if (VkB.stop > 0) VkB.stop -= dt; for (let i = 0; i < 2; i++) { const S = VkB.arm[i]; if (!S) continue; S.t += VkB.stop > 0 ? dt * .15 : dt; if (S.t >= S.T) VkB.arm[i] = null; } VkMe.left = VkB.arm[0] ? 1 : 0;
    /* a real swing lands when the weapon is there, at the latest a tenth of a second after it began */
    if (A && A.real && !A.i) { const S = VkB.arm[A.by], f = S && S.foe, a = VkMe.arm[A.by]; let now = !S || S.t > .13; if (S && f && f.standing && a) { const dx = f.x - a.tip.x, dz = f.z - a.tip.z, ex = f.x - a.tip0.x, ez = f.z - a.tip0.z; if (S.t > .03 && Math.min(Math.hypot(dx, dz), Math.hypot(ex, ez), Math.hypot((dx + ex) / 2, (dz + ez) / 2)) < .42) now = true; } A.t = now ? A.a.hits[0] : Math.min(A.t, A.a.hits[0] - .02); }
    if (A && A.k === 'vkMaul' && A.foe && A.foe.st !== 'dead') { const f = A.foe; if (A.n === undefined) A.n = 0; if (A.n === 0 && A.t > .36) { A.n = 1; play(1, 'lash', f, .52); VkB.arm[1].r = .55; Snd.play('lash', { v: .9, delay: .16 }); } if (A.n === 1 && A.t > .74) { A.n = 2; play(1, 'over', f, .52); VkB.arm[1].r = .55; Snd.play('lash', { v: .9, delay: .19 }); } if (A.n === 2 && A.t > 1.0) { A.n = 3; maul(f, 2); } }
    for (let i = VkB.seen.length - 1; i >= 0; i--) { const f = VkB.seen[i], r = f.vkR, tip = f.b.tip; if (!r || !f.standing) { tip.quaternion.identity(); f.vkR = null; VkB.seen.splice(i, 1); continue; } r.t += dt; const u = clamp(r.t / r.T), k = Math.sin(Math.PI * Math.pow(u, .62)), c = Math.cos(f.rot), s = Math.sin(f.rot), lx = r.x * c - r.z * s, lz = r.x * s + r.z * c; tip.quaternion.setFromAxisAngle(p0.set(lz, 0, -lx).normalize(), r.a * k); f.rot += r.s * dt * (1 - u); f.b.head.rotation.x += -.5 * k * lz * dt * 8; if (u >= 1) { tip.quaternion.identity(); f.vkR = null; VkB.seen.splice(i, 1); } }
    if (VkB.next) { const n = VkB.next; VkB.next = 0; VkB.pull(n === 1 ? 0 : 1, n === 3); }
  };
  const maul = (f, n) => { const l = VR.me.flat, s = n === 1 ? .9 : .15; d0.set(l.x * .4 - l.z * s, 0, l.z * .4 + l.x * s).normalize(); const q = ['armL', 'armR', 'legL', 'legR'].filter(k => !f.lost[k]); p1.copy(f.b.root.position); p1.y += .35; Bits.burst(0, p1, d1.copy(d0).setY(.3).normalize(), 30, 6.6, .4, .016, 2.4); Snd.play('flesh'); VkB.stop = .06; if (VR.buzzHand) { VR.buzzHand(1, 1, 90); VR.buzzHand(0, .6, 70); } if (n === 1) { sever(f, mpick(q) || 'head', d0, 4); cry(f, 'long'); } else { sever(f, Math.random() < .6 ? 'head' : mpick(q) || 'head', d0, 4.4); kill(f, d0.clone().multiplyScalar(2.6).setY(1.0)); if (K.atk) K.atk.foe = null; } };

  /* --- the game's own functions, for the time he looks through his own eyes --- */
  const resolve0 = resolveHit; resolveHit = A => { if (A.a.fp) land(A); else resolve0(A); };
  { const g0 = grabMoment; grabMoment = A => { if (!A.a.fp) return g0(A); const f = A.foe; if (!f || f.st === 'dead') return; if (A.k === 'vkHurl') { f.st = 'air'; Snd.play('roar', { v: .6 }); Snd.play('swing'); const l = VR.me.look; kill(f, V(l.x * 14, 2.4 + Math.max(-1, l.y * 6), l.z * 14), { thrown: 1 }); A.foe = null; if (VR.buzzHand) VR.buzzHand(0, .9, 90); } else { maul(f, 1); A.release = 9; } }; }
  { const k0 = kill; kill = (f, vel, o) => { if (VkMe.on && f.st !== 'dead' && !(o && o.thrown)) { const h = Math.hypot(vel.x, vel.z), m = h > 5 ? 5 / h : 1; vel.set(vel.x * m * .86, Math.min(vel.y * .5, 2.3), vel.z * m * .86); const was = f.st; k0(f, vel, o); const l = loose[loose.length - 1]; if (was !== 'dead' && l && l.foe === f) { l.w.multiplyScalar(.8); l.w.y -= Math.sign(vel.x * (f.z - K.z) - vel.z * (f.x - K.x) || 1) * MR(1.5, 4.5); } return; } return k0(f, vel, o); }; }
  /* a body that leans when it goes limp keeps its lean */
  { const l0 = limp; limp = f => { const q = f.b.tip.quaternion, was = f.isLimp || f.st === 'dead'; l0(f); if (!was && Math.abs(q.w) < .99999) { f.b.root.quaternion.multiply(q); q.identity(); f.b.root.updateMatrixWorld(true); } f.vkR = null; }; }
  /* the one he holds hangs from his own left hand; and when he stamps it is one hoof, not a leap past his own eyes */
  { let up = 0; const a0 = animKrampus; animKrampus = (dt, real) => { const L = kr.leg.R; if (up) { L.rotation.x += 1.15 * up; L.fore.rotation.x -= .95 * up; L.fore.fore.rotation.x += .2 * up; up = 0; } a0(dt, real); if (!VkMe.on) return; const A = K.atk; if (kr.body.position.y > .2) { kr.body.position.y = 0; kr.root.updateMatrixWorld(true); }
    if (A && A.k === 'vkStamp') { const t = A.t; up = sstep(0, .24, t) * (1 - sstep(.33, .40, t)); L.rotation.x -= 1.15 * up; L.fore.rotation.x += .95 * up; L.fore.fore.rotation.x -= .2 * up; kr.root.updateMatrixWorld(true); }
    if (A && A.a.fp && A.foe && A.foe.st === 'held') { const f = A.foe, r = f.b.root, u = sstep(.13, .20, A.t), y = G.floorAt(f.from.x, f.from.z) + .87; p0.set(f.from.x, y, f.from.z); if (VkB.held !== f) { VkB.held = f; VkB.hold.copy(p0); } r.position.copy(p0).lerp(VkB.hold, u); const face = f.rot + vkTurnTo(VR.me.yaw - f.rot) * u; r.rotation.set(-.10 * u, face + Math.sin(U.uTime.value * 9) * .05, Math.sin(U.uTime.value * 11) * .06 * u); f.x = r.position.x; f.z = r.position.z; } else if (!(A && A.foe)) VkB.held = null; }; }
  { const s0 = step; step = real => { s0(real); if (VkMe.on && G.mode !== 'pause') VkB.step(Math.min(real, .05) * G.scale); }; }

  /* --- where his arm is shown. Fills p and q with the hand's place in the world; false: the hand he really holds --- */
  const frame = yaw => { rgt.set(Math.cos(yaw), 0, -Math.sin(yaw)); fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw)); };
  VkB.pose = (i, h, A, dt, p, q) => {
    const S = VkB.arm[i]; if (!S) return false; const e = VR.me.eye, f = S.foe, len = i ? .70 : .30;
    if (S.real) { S.w = sstep(0, .07, S.t) * (1 - sstep(.15, S.T, S.t)); if (f && !S.e) S.e = V(); if (f) { d1.set(f.x - e.x, 0, f.z - e.z); const l = d1.length() || 1; d1.divideScalar(l); p0.set(0, 0, -len).applyQuaternion(h.q).add(h.p); const reach = clamp((f.x - p0.x) * d1.x + (f.z - p0.z) * d1.z - .10, 0, 1.0); S.e.copy(d1).multiplyScalar(reach); } p.copy(h.p); if (S.e) p.addScaledVector(S.e, S.w); else p.addScaledVector(VR.me.flat, .30 * S.w); q.copy(h.q); return true; }
    /* the way of the blow, in the direction of the one who is meant, or of his eyes */
    let yaw = VR.me.yaw, d = 1.7; if (f && (f.standing || f.st === 'held')) { const y = Math.atan2(-(f.x - e.x), -(f.z - e.z)); d = Math.hypot(f.x - e.x, f.z - e.z); const a = vkTurnTo(y - yaw); if (S.r || S.t < .2) yaw += clamp(a, -.9, .9); } S.yaw = S.yaw === null ? yaw : S.yaw + vkTurnTo(yaw - S.yaw) * (1 - Math.exp(-dt * 18)); frame(S.yaw);
    const k = S.tr; let n = 0; while (n < k.length && k[n][0] <= S.t) n++; const b = k[Math.min(n, k.length - 1)], a = k[Math.max(0, Math.min(n - 1, k.length - 1))], span = b[0] - a[0]; let u = span > 0 ? clamp((S.t - a[0]) / span) : 1; if (n === 0) u = 1; u = b[7] && S.name !== 'take' && S.name !== 'keep' ? Math.pow(u, 1.7) : a[7] ? 1 - Math.pow(1 - u, 1.6) : u * u * (3 - 2 * u);
    const far = K_ => K_[7] ? clamp(d - (i ? .72 : .34), .40, 1.28) : K_[3]; const r = mix(a[1], b[1], u), y = mix(a[2], b[2], u), z = mix(far(a), far(b), u); p1.copy(e).addScaledVector(rgt, r).addScaledVector(UP, y).addScaledVector(fwd, z); d1.set(0, 0, 0).addScaledVector(rgt, mix(a[4], b[4], u)).addScaledVector(UP, mix(a[5], b[5], u)).addScaledVector(fwd, mix(a[6], b[6], u)).normalize();
    p2.copy(d1).negate(); d0.copy(rgt).addScaledVector(p2, -rgt.dot(p2)).normalize(); p0.crossVectors(p2, d0); m0.makeBasis(d0, p0, p2); q1.setFromRotationMatrix(m0); if (S.name === 'whirl') { p1.x += Math.cos(VkC.w) * .12; p1.z += Math.sin(VkC.w) * .12; }
    S.w = sstep(0, .085, S.t) * (1 - sstep(S.T - .15, S.T, S.t)); if (!h.on) S.w = 1; p.copy(h.p).lerp(p1, S.w); q.copy(h.q).slerp(q1, S.w); if (i === 0 && (S.name === 'take' || S.name === 'keep')) { d0.set(0, 0, -.20).applyQuaternion(q).add(p); VkB.hold.set(d0.x, d0.y - .40, d0.z); } return true;
  };
  VkB.reset = () => { VkB.arm[0] = VkB.arm[1] = null; VkB.next = VkB.stop = 0; VkB.held = null; for (const f of VkB.seen) { f.b.tip.quaternion.identity(); f.vkR = null; } VkB.seen.length = 0; };
}
