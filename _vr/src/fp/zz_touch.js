/* What the forest and the camp do when the giant's stick or lantern touches them (15_touch.js) */
{
  const S = [0, 1].map(() => ({ low: false, x: 0, z: 0, tree: null, deer: null, wait: 0, slide: 0, him: 0, fire: 0, sled: 0 })), A = V(), FALL = V(0, -.3, 0), RUST = [0xc8641c, 0xd88a24, 0xa8401c, 0xe0a83a, 0x8a5a28], leaf = () => RUST[Math.random() * 5 | 0];
  /* leaves in autumn, powder in winter */
  const puff = (p, n, sp, s, dir) => { const w = U.uSnow.value > .45; Bits.burst(w ? 2 : 3, p, n, sp, { s: w ? s * .8 : s * 1.5, t: w ? 1.1 : 2.2, dir, wide: .9, c: w ? undefined : leaf }); };
  vkFirst.touch = (t, i, dt) => {
    if (G.mode !== 'play' || scene !== forest.scene) return; const s = S[i], p = t.p, snow = U.uSnow.value; s.wait -= dt; s.slide -= dt; s.him -= dt; s.fire -= dt; s.sled -= dt; if (t.fresh) { s.low = false; s.tree = s.deer = null; }
    const f = groundH(p.x, p.z), low = p.y < f + .07 && p.y > f - 1.6 && Math.hypot(p.x, p.z) < EDGE + 6;
    if (low) { const dx = p.x - s.x, dz = p.z - s.z, l = Math.hypot(dx, dz), w = t.lamp ? .24 : .12, was = s.low; if (!was || l > w * .7) { const n = was ? Math.min(9, Math.max(1, Math.ceil(l / w))) : 1; for (let k = 1; k <= n; k++) Stamps.add(was ? s.x + dx * k / n : p.x, was ? s.z + dz * k / n : p.z, w, w, 0, 3, .85); puff(A.set(p.x, f + .06, p.z), was ? 2 : 6, 1.2 + Math.min(2, t.spd * .12), .034, _v.set(t.v.x * .12, 1, t.v.z * .12)); s.x = p.x; s.z = p.z; VR.buzzHand(i, was ? Math.min(.4, .10 + t.spd * .02) : .45, was ? 12 : 30); if (s.wait <= 0) { s.wait = .13; Snd.play('step', { snow, v: was ? .22 : .5 }); } } s.low = true; }
    else s.low = p.y < f + .18 && s.low;
    /* a tree shakes and lets go of what it holds */
    let hit = null; for (const q of forest.trees) { if (q.st) continue; const h = 5.2 * q.s, y = p.y - q.y; if (y < .3 || y > h) continue; const r = (q.kind && q.kind[0] === 'b' ? .9 : 1.5 * (1 - y / h) + .12) * q.s, dx = p.x - q.x, dz = p.z - q.z; if (dx * dx + dz * dz < r * r) { hit = q; break; } }
    if (hit && (hit !== s.tree || (s.slide <= 0 && t.spd > 2.4))) { const k = hit === s.tree ? .5 : 1; s.slide = .3; hit.shake = Math.max(hit.shake || 0, .7 * k); VR.buzzHand(i, .4 * k, 34); Snd.play('step', { snow, v: .7 * k }); puff(A.copy(p), Math.ceil(16 * k), 1.5, .045, FALL); if (k === 1 && Math.random() < .3) Snd.play('squirrel'); } s.tree = hit;
    /* the reindeer turn an ear */
    let d = null; for (const q of DEER.list) if (!q.gone && Math.hypot(p.x - q.x, p.z - q.z) < .7 && p.y < q.y + 2.1 && p.y > q.y) { d = q; break; } if (d && d !== s.deer) { VR.buzzHand(i, .35, 40); Snd.play(Math.random() < .5 ? 'snort' : 'bells', { v: .4 }); } s.deer = d;
    if (s.fire <= 0 && Math.hypot(p.x - FIRE.x, p.z - FIRE.z) < .8 && p.y < f + 2) { s.fire = .5; VR.buzzHand(i, .3, 60); Bits.burst(1, A.copy(p), 9, 1.8, { s: .02, t: 1.4, c: 0xffa040 }); }
    if (s.sled <= 0 && sleigh.root.parent === scene && Math.hypot(p.x - sleigh.root.position.x, p.z - sleigh.root.position.z) < 1.3 && p.y < sleigh.root.position.y + 1.7) { s.sled = 1.1; VR.buzzHand(i, .4, 40); Snd.play('bells', { v: .5 }); }
    if (s.him <= 0 && Math.hypot(p.x - K.x, p.z - K.z) < .45 && p.y > K.y + .2 && p.y < K.y + 2) { s.him = 3; VR.buzzHand(i, .5, 60); Snd.play('grunt', { v: .5 }); puff(A.copy(p), 5, 1, .03, FALL); }
  };
}
