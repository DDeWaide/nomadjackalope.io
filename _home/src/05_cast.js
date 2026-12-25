/* 5. Who you meet: the walker himself, and whoever is waiting at each stop. */
const Letters = { // five by seven, for the drive-in boards
  D: '1111010001100011000110001100011111 0', O: '01110100011000110001100011000101110', M: '10001110111010110101100011000110001', A: '01110100011000111111100011000110001', W: '10001100011000110101101011101110001', N: '10001110011010110011100011000110001', '.': '00000000000000000000000000110001100', '%': '11001110010001000100010001001110011', ' ': '0',
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111', 3: '11111000100010000010000011000101110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100'
};
const Cast = {
  phase: 0, dir: 1, still: 1, enter: null, hop: 0, hv: 0, last: 0, flakes: [], bugs: [], birds: [], sparks: [], ufo: 1,
  board(str, x, y, c) { x = Math.round(x - str.length * 3); for (const ch of str) { const g = (Letters[ch] || '0').replace(/ /g, '0'); for (let i = 0; i < 35; i++) if (g[i] === '1') World.dot(x + i % 5, y + (i / 5 | 0), 1, 1, c); x += 6; } },
  shadow(x, y, w, f = .34) { for (let i = 0; i < 5; i++) { const k = Math.round(w * [.62, .88, 1, .88, .62][i]); World.dot(x - k / 2, y - 2 + i, k, 1, [0, 0, 0], f); } },
  // something that is not really there: every third line of it is missing
  ghost(name, x, y, a, slip, c) { const r = MAP.k[name]; if (!r || a < .02) return; const X = Math.round(x) - r[4], Y = Math.round(y) - r[5]; for (let i = 0; i < r[3]; i++) Q.rect(X + (slip ? Math.round(Math.sin(i * 1.7 + slip * 40) * slip * 9) : 0), Y + i, r[2], 1, r[0], r[1] + i, r[2], 1, c[0], c[1], c[2], 0, a * (i % 3 === 2 ? .30 : .92)); },
  // whoever belongs to a scene, drawn just after it
  at(id, x, y, s, t, on) {
    const L = Day.now.light, W = World, u = s - where(id), lit = (a, b, c) => [L[0] + a, L[1] + b, L[2] + c];
    if (id === 'vr') {                         // a bison with a headset on, and what he sees in it: the great agate, a sleigh, and Krampus on his own back
      if (Math.abs(u) > .6) this.saw = undefined; else if (this.saw === undefined) this.saw = t;
      const T = still.matches ? 3 : t - (this.saw || t), n = Math.floor(T / 6.4) % 3, q = T % 6.4, a = step01(.7, 1.3, q) * (1 - step01(5.4, 5.8, q)), slip = q < 1.5 ? 1.5 - q : q > 5.3 ? q - 5.3 : 0, by = y - 6, up = h => Math.max(h, by - 62);
      let px = x - 60, py = Math.max(24, by - 134) + Math.sin(t * 1.3) * 3, f = q < .8 || q > 5.7 ? 0 : q > 3.4 && q < 4.2 ? 3 : 1;
      if (n === 1) { const k = clamp((q - .7) / 5); px = x + 74 - k * 178; py = Math.max(52, by - 112 - Math.sin(k * Math.PI) * 26) + Math.sin(t * 3) * 2; f = a < .1 ? 0 : k < .5 ? 3 : 1; }
      if (n === 2) { px = x - 13; py = by - 95; f = a < .1 ? 2 : q > 4.4 ? 2 : 3; }
      on(true); this.shadow(x - 2, by + 1, 112); W.sprite('bl_bison' + f, x, by, lit(.12, .06, .02)); this.ghost(['bl_agate', 'bl_sleigh', 'bl_krampus'][n], px, py, a, slip, n ? [.80, 1.08, 1.30] : [1.12, 1.04, 1.12]);
      on(false); W.glow('bl_bison' + f, x, by, .78 + .22 * Math.sin(t * 2.6)); W.glow('glow', px, py - (n === 2 ? 34 : 0), a * .22, [.25, .8, 1]); if (n === 0) W.glow('bl_agate', px, py, a * (.42 + .20 * Math.sin(t * 5))); on(true);
    }
    if (id === 'fliegenpilz') {                // he eats a mushroom, and another, and by the fifth picture he is Santa Claus. Then it all wears off
      if (Math.abs(u) > .5) this.ate = undefined; else if (this.ate === undefined) this.ate = t;
      const T = t - (this.ate || t), q = still.matches ? 5.4 : T % 13.4, k = q < 1.8 ? 0 : Math.min(4, 1 + Math.floor((q - 1.8) / 1.7)), ago = k ? q - 1.8 - (k - 1) * 1.7 : T > 9 ? q : 9, dx = V.w < 240 ? 78 : 84, hue = p => [0, .33, .67].map(o => .5 + .5 * Math.cos(6.28 * (p + o)));
      on(true); this.shadow(x + dx, y - 12, 62); W.sprite(u > -.12 && u < .45 ? 'fp_deer0' : 'fp_deer1', x + dx, y - 12, lit(.24, .18, .06));       // the reindeer looks up when somebody comes
      if (ago < 1.4) { on(false); const g = (1 - ago / 1.4) ** 2; W.glow('glow', x - 2, y - 58, g * .9, hue(k * .23 + t * .2)); on(true); }
      this.shadow(x, y - 1, 34); W.sprite('fp_man' + k + (ago < .9 && Math.floor(t * 9) % 2 ? 'b' : 'a'), x, y - 1 - (ago < .22 ? Math.round(Math.sin(ago / .22 * Math.PI) * 5) : 0), lit(.52, .30, .06));
      if (ago < 1.1) for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 10 + ago * (34 + (i * 13) % 30); W.dot(x + Math.cos(a) * r, y - 56 + Math.sin(a) * r * .8 + ago * ago * 26, i % 3 ? 1 : 2, i % 3 ? 1 : 2, hue(i / 9 + t * .4).map(v => .35 + v), 1 - ago / 1.1); }
    }
    if (id === 'doomscroller') {
      const mx = x + 74; on(true); this.shadow(mx, y - 7, 26); W.sprite(u > -.07 ? 'man1' : 'man0', mx, y - 6, lit(.34, .36, .12));
      const go = step01(.22, .62, u), come = step01(-.38, -.08, u), ux = x + (V.w < 240 ? 44 : 58) + go * 190 + (1 - come) * 130, uy = W.path - Math.min(160, W.path - 46) - go * Math.max(120, W.path - 100) - (1 - come) * 60 + Math.sin(t * 1.3) * 3; W.sprite('ufo', ux, uy, lit(.12, .2, .2)); on(false);
      if (go < .2 && come > .9) W.glow('beam', ux, uy + 2, (.8 + .2 * Math.sin(t * 7)) * (1 - go * 5)); W.glow('ufo', ux, uy, .75 + .25 * Math.sin(t * 5));
    }
    if (id === 'pdoom') {                      // the two screens, and today's numbers over them
      const k = .5 + .5 * Day.now.lamps, f = .96 + .04 * Math.sin(t * 21) * Math.sin(t * 3); on(true); const pc = v => Today.fresh ? ` ${v}%` : ''; this.board('DOOM' + pc(Today.doom), x - 49, y - 164, [.62, .07, .04]); this.board('DAWN' + pc(Today.dawn), x + 50, y - 164, [.45, .27, .02]);
      for (const [n, dx] of [['doom', -94], ['dawn', 5]]) if (PIC[n]) { Q.use('sprite', PIC[n], false); Q.rect(x + dx, y - 148, PIC[n].w, PIC[n].h, 0, 0, PIC[n].w, PIC[n].h, f, f, f); } Q.use('sprite', PIC.k, false); on(false); on(true);
    }
    if (id === 'uh-oh-log') {                      // the dog did something
      const me = W.walker(s), dx = x - 34, d = dx - me, look = Math.abs(d) < 74; on(true); for (const [a, b, w] of [[-27, -1, 15], [-31, 0, 23], [-33, 1, 27], [-31, 2, 25], [-26, 3, 14]]) W.dot(dx + a, y + b, w, 1, [.98 * L[0], .80 * L[1], .22 * L[2]], .92); W.dot(dx - 27, y, 7, 1, [1.1, 1, .6], .9);
      this.shadow(dx + 3, y - 2, 30); const wag = Math.floor(t * 7) % 2, blink = (t % 4.3) < .13; W.sprite(blink ? 'dog2' : look ? (wag ? 'dog1' : 'dog3') : 'dog0', dx, y - 1, L);
    }
    if (id === 'emojitap' && Math.floor(t * 1.6) % 2) { on(false); W.glow('glow2', x - 40, y - 47, .5, [1, .55, .1]); W.glow('glow2', x + 22, y - 47, .5, [1, .55, .1]); }
    if (id === 'camp') {                      // the fire
      on(false); const fx = x + 42, fy = y - 21; W.glow('glow', fx, fy - 18, .30 + .05 * Math.sin(t * 11) * Math.sin(t * 4.1), [1, .5, .18]); W.glow('fire' + (Math.floor(t * 11) % 16), fx, fy, 1);
      if (this.sparks.length < 14 && Math.random() < .10) this.sparks.push({ x: fx + W.cam + (Math.random() - .5) * 16, y: fy - 26, v: 14 + Math.random() * 20, a: 1, p: Math.random() * 9 });
      on(true); for (const q of this.sparks) W.dot(q.x - W.cam, q.y, 1, 1, [1, .62 + .3 * q.a, .2], q.a);
    }
  },
  // the jackalope. The ground he covers sets how fast his legs go; a hard scroll makes him bound.
  walker(s, t, on) {
    if (!PIC.jack) return; const M = MAP.jack, W = World, D = Day.now, dt = Math.min(.1, Math.max(.001, t - (this.pt || t - .016))); this.pt = t;
    if (this.enter === null) this.enter = still.matches || s > .3 ? 0 : -96; else if (this.enter < 0) this.enter = Math.min(0, this.enter + 78 * dt);      // he strolls in
    const x = Math.round(W.walker(s) + this.enter), wx = s * W.gap - V.w / 2 + W.walker(s) + this.enter;
    const v = (wx - (this.wx === undefined ? wx : this.wx)) / dt; this.wx = wx; const sp = Math.abs(v); if (sp > 3) { this.dir = v > 0 ? 1 : -1; this.still = 0; } else this.still += dt;
    this.phase = (this.phase + Math.min(sp / 33, 2.7) * dt * this.dir * this.dir + 1) % 1; if (this.hop > 0 || this.hv > 0) { this.hop += this.hv * dt; this.hv -= 620 * dt; if (this.hop <= 0) { this.hop = 0; this.hv = 0; } }
    const idle = this.still > .14 && !this.hop, bound = sp > 130 ? Math.abs(Math.sin(this.phase * Math.PI * 2)) * Math.min(9, (sp - 130) / 22) : 0, up = Math.round(this.hop + bound), y = W.path + 4, fr = idle ? M[2] : this.hop ? 0 : Math.floor(this.phase * M[2]) % M[2];
    on(true); this.shadow(x + 2, y - 1, 44 - up * .4, .36 * (1 - clamp(up / 60))); Q.flush();
    const L = D.light, camp = where('camp'), fire = s > camp - .6 ? step01(camp - .5, camp, s) * (.9 + .1 * Math.sin(t * 9)) : 0, tv = clamp(1 - Math.abs(s - where('doomscroller') - .02) * 3), dim = 1.06 + D.cold * .45, c = [L[0] * dim + fire * .55 + tv * .05, L[1] * dim + fire * .24 + tv * .22, L[2] * dim + fire * .06 + tv * .10];
    Q.use('walk', PIC.jack, false); const w = M[0], h = M[1], X = this.dir > 0 ? x - M[3] : x + M[3] - w, Y = y - M[4] - up, u = fr * w, cold = D.cold * (1 - fire * .8), br = idle && (t % 2.6) < 1.3 ? 1 : 0, cut = 74;
    const part = (a, b, dy) => { if (this.dir > 0) Q.rect(X, Y + a + dy, w, b - a, u, a, w, b - a, c[0], c[1], c[2], cold); else Q.rect(X, Y + a + dy, w, b - a, u + w, a, -w, b - a, c[0], c[1], c[2], cold); };
    part(cut, h, 0); part(0, cut, br); Q.flush(); this.box = [X, Y, w, h]; Q.use('sprite', PIC.k, false); on(false); on(true);
  },
  jump() { if (!this.hop) this.hv = 165; },
  weather(s, t, on) {
    const W = World, dt = Math.min(.05, t - (this.wt || t)); this.wt = t; const D = Day.now, cam = s * W.gap;
    const snow = during('snow', s, -.60, -.28, .30, .62); on(true);
    if (snow > 0) { const n = Math.round(V.w * V.h / 760); while (this.flakes.length < n) this.flakes.push({ x: Math.random() * V.w, y: Math.random() * W.cap, z: Math.random(), p: Math.random() * 7 }); for (const q of this.flakes) { q.y += (12 + q.z * 26) * dt; const x = ((q.x + Math.sin(t * .8 + q.p) * 5 - t * 7 - cam * (.3 + q.z * .9)) % V.w + V.w) % V.w; if (q.y > W.path + 40) { q.y = -3; q.x = Math.random() * V.w; } const k = q.z > .82 ? 2 : 1; W.dot(x, q.y, k, k, [.86, .92, 1], snow * (.45 + q.z * .5)); } }
    const wood = during('beams', s, -.5, -.2, .3, .6), wi = STOP.findIndex(q => q.beams); if (wood > 0) { on(false); const gx = Math.round(wi * W.gap - cam + V.w / 2 + 20); W.glow('rays', gx, W.path + 6, wood * (.9 + .1 * Math.sin(t * .7))); on(true); for (let i = 0; i < 16; i++) { const a = i * 2.4, x = (i * 53.7 + Math.sin(t * .5 + a) * 14 - cam * .8 + 4000) % (V.w + 20) - 10, y = W.path - 20 - (i * 37) % 90 + Math.sin(t * .9 + a * 2) * 6; W.dot(x, y, 1, 1, [1, .96, .62], wood * (.35 + .45 * Math.sin(t * 1.7 + a))); } }
    const day = during('birds', s, -.8, -.3, .2, .7); if (day > 0) { for (let i = 0; i < 5; i++) { const x = (t * (9 + i) + i * 97 - cam * .16 + 9000) % (V.w + 160) - 80, y = W.back * .34 + i * 7 + Math.sin(t * .8 + i) * 4, f = Math.floor(t * 5 + i * 1.7) % 2, c = [.10, .12, .22]; W.dot(x - 2, y - f, 2, 1, c, day); W.dot(x, y + 1 - f, 1, 1, c, day); W.dot(x + 1, y - f, 2, 1, c, day); } }
    const fall = (t % 11) / .9; if (D.stars > .7 && fall < 1) for (let i = 0; i < 12; i++) W.dot(V.w * .25 + fall * 120 - i * 2, W.back * .16 + fall * 38 - i * .64, 1, 1, [.9, .95, 1], (1 - i / 12) * (1 - fall) * D.stars);
    for (const q of this.sparks) { q.y -= q.v * dt; q.x += Math.sin(t * 3 + q.p) * 6 * dt; q.a -= dt * .55; } this.sparks = this.sparks.filter(q => q.a > 0);
  }
};
