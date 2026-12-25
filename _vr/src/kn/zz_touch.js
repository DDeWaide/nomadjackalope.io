/* What the village does when the giant's stick or lantern touches it (15_touch.js) */
{
  const S = [0, 1].map(() => ({ low: false, x: 0, z: 0, thing: null, house: null, wait: 0, slide: 0, him: 0, folk: null, kid: null })), A = V(), UP = V(0, .4, 0), DN = V(0, -.4, 0);
  const inside = (x, z) => x > -26 && x < 26 && z > -20 && z < 20;
  /* a groove in the snow, as long as the stroke since the last one, and what flies up beside it */
  const groove = (t, s, y) => {
    const dx = t.p.x - s.x, dz = t.p.z - s.z, l = Math.hypot(dx, dz), a = s.low ? Math.atan2(dx, dz) + Math.PI : 0, w = t.lamp ? .25 : .13; if (s.low && l < w * .7) return false; const n = s.low ? Math.min(9, Math.max(1, Math.ceil(l / (w * 1.5)))) : 1;
    for (let k = 1; k <= n; k++) { const x = s.low ? s.x + dx * k / n : t.p.x, z = s.low ? s.z + dz * k / n : t.p.z; Stamps.add(G.surf, x, z, w, s.low ? Math.max(w, l / n * .8) : w * 1.15, a, 14, 0, .85); }
    const e = Math.min(5, 2 + t.spd * .25 | 0); for (let i = 0; i < e; i++) Bits.one(2, t.p.x + MR(-.06, .06), y + .05, t.p.z + MR(-.06, .06), t.v.x * .16 + MR(-.7, .7), MR(.7, 1.9), t.v.z * .16 + MR(-.7, .7), MR(.016, .044), .8); s.x = t.p.x; s.z = t.p.z; return true;
  };
  const flakes = (p, n, wide, dir = DN) => Bits.burst(2, p, dir, Math.ceil(n * 1.5), 1.4, wide, .042, 1.4);
  const roof = (h, x, z) => { const sh = VkN.SHAPE[h.kind] || VkN.SHAPE.baker, X = x - h.x, Z = z - h.z, c = Math.cos(h.r), n = Math.sin(h.r), u = c * X - n * Z, v = n * X + c * Z, jet = sh[1] > 1 ? .22 : 0; if (Math.abs(u) > h.w / 2 + .5 || Math.abs(v) > h.d / 2 + .5) return -1; const rx = sh[2] === 'x', span = (rx ? h.d : h.w) + jet * 2, over = Math.abs(rx ? v : u); return VkLand.height(h.x, h.z) + sh[0] * sh[1] + Math.max(0, span / 2 - over) * (rx ? 1.02 : 1.16) + .42; };
  /* how each kind of thing answers: sound, how loud, flakes, how it feels */
  const HOW = { greattree: ['step', .35, 26, .45], littletree: ['step', .3, 14, .35], post: ['tinkle', .35, 6, .4], pillar: ['tinkle', .3, 8, .4], pyramid: ['tinkle', .4, 8, .35], arch: ['tinkle', .3, 6, .3], stall: ['knock', .22, 14, .4], well: ['knock', .25, 14, .45], sleigh: ['tinkle', .35, 8, .4], snowman: ['step', .4, 16, .3], bridge: ['knock', .22, 10, .45], fence: ['knock', .18, 6, .35], log: ['knock', .2, 6, .4], woodpile: ['knock', .2, 6, .4], barrel: ['knock', .24, 6, .45], pot: ['tinkle', .2, 5, .3], reindeer: ['knock', .2, 8, .4], guard: ['knock', .22, 4, .4], window: ['knock', .3, 3, .5], door: ['knock', .4, 0, .6] };
  vkFirst.touch = (t, i, dt) => {
    const s = S[i], p = t.p, room = !!G.room; s.wait -= dt; s.slide -= dt; s.him -= dt; if (t.fresh) { s.low = false; s.thing = s.house = s.folk = s.kid = null; }
    /* Krampus himself does not like it */
    if (kr && Math.hypot(p.x - K.x, p.z - K.z) < .42 && p.y > K.y + .2 && p.y < K.y + 2.7) { if (s.him <= 0) { s.him = 3.2; VR.buzzHand(i, .7, 90); Snd.play('growl', { x: K.x, v: .38 }); if (!room) flakes(A.copy(p), 8, 1); } }
    /* a villager shrinks from the stick; a child that it tickles in its hiding place has to laugh */
    const wee = typeof VkWee !== 'undefined' && VkWee.on ? VkWee : null; let who = null; for (const q of foes) if (q.standing && Math.hypot(p.x - q.x, p.z - q.z) < .5 && p.y < G.floorAt(q.x, q.z) + 2.1) { who = q; break; } if (who && who !== s.folk) { VR.buzzHand(i, .4, 40); const w = wee && wee.town && wee.town.get(who); if (w) { w.shock = 1; w.sx = p.x; w.sz = p.z; } if (wee && wee.say) wee.say('gasp', who.x, G.floorAt(who.x, who.z) + 1.5, who.z, null, { v: .9, r: who.f ? 1.2 : .92 }); } s.folk = who;
    let kid = null; if (room) for (const q of G.room.kids || []) { const o = q.root && q.root.position; if (q.st === 'hid' && o && Math.hypot(p.x - o.x, p.z - o.z) < .7 && p.y < 2.2) { kid = q; break; } } if (kid && kid !== s.kid) { VR.buzzHand(i, .3, 50); if (wee && wee.say) wee.say('giggle', kid.root.position.x, .9, kid.root.position.z, kid, { v: 1 }); const w = wee && wee.of && wee.of.get(kid); if (w) w.shake = 1; } s.kid = kid;
    /* the ground */
    const f = room ? 0 : G.floorAt(p.x, p.z), low = p.y < f + .06 && (room ? Math.abs(p.x) < G.room.W / 2 && Math.abs(p.z) < G.room.D / 2 : inside(p.x, p.z) && p.y > f - 1.6);
    if (low && room) { if (!s.low) { VR.buzzHand(i, Math.min(.8, .25 + t.spd * .05), 26); if (s.wait <= 0) { s.wait = .16; Snd.play('knock', { x: p.x, v: Math.min(.4, .12 + t.spd * .02) }); } } s.low = true; }
    else if (low) { const was = s.low; if (groove(t, s, f)) { VR.buzzHand(i, was ? Math.min(.4, .10 + t.spd * .02) : .45, was ? 12 : 30); if (s.wait <= 0) { s.wait = .13; Snd.play('step', { x: p.x, v: was ? .14 : .3 }); } } s.low = true; }
    else s.low = p.y < f + .16 && s.low;
    /* things that stand about */
    let hit = null; for (const q of (room ? G.room.things : village.things) || []) { if (q.dead || q.hang || !HOW[q.k]) continue; const top = q.top || 1, r = (q.k === 'greattree' ? q.r * Math.max(.06, 1 - (p.y - f) / top) : q.r || .4) + .05; if (p.y > f + top || p.y < f - .3 || Math.abs(p.x - q.x) > r || Math.abs(p.z - q.z) > r) continue; if (Math.hypot(p.x - q.x, p.z - q.z) < r) { hit = q; break; } }
    if (hit && (hit !== s.thing || (s.slide <= 0 && t.spd > 2.2))) { const w = HOW[hit.k], k = hit === s.thing ? .45 : 1; s.slide = .34; VR.buzzHand(i, w[3] * k, 34); Snd.play(w[0], { x: p.x, v: w[1] * k }); if (!room && w[2]) flakes(A.copy(p), Math.ceil(w[2] * k), hit.k === 'greattree' ? 1.6 : 1); if (hit.shk !== undefined || hit.k !== 'greattree') { hit.shk = Math.max(hit.shk || 0, .8 * k); if (Wreck.shaking && !Wreck.shaking.includes(hit)) Wreck.shaking.push(hit); } } s.thing = hit;
    /* roofs: the snow on them slides */
    if (!room) { let on = null; for (const h of village.houses) { const y = roof(h, p.x, p.z); if (y > 0 && p.y < y && p.y > y - 1.4) { on = h; break; } } if (on && (on !== s.house || (s.slide <= 0 && t.spd > 1.6))) { const k = on === s.house ? .5 : 1; s.slide = .22; VR.buzzHand(i, .5 * k, 30); Snd.play('step', { x: p.x, v: .3 * k }); flakes(A.copy(p).setY(p.y + .1), k < 1 ? 7 : 16, 1.2, UP); } s.house = on; }
  };
}
