// ---------------------------------------------------------------------------
// The crawl (his overture, sinking into the sky), the line-up where a hero is
// picked, and the card before every level.
// ---------------------------------------------------------------------------

// ---- crawl ---------------------------------------------------------------------------
// The text is set once at double size, then drawn row by row on a leaning plane. Smaller copies serve the far rows so they stay clean.
const CRAWL = { hy: -60, depth: 300, mag: 1.24, col: 324, fade0: 112, fade1: 168, gold: '#eb9f27', start: 0.7 };       // a deep gold: the tube's bloom lifts it
const CRAWL_ROPES = [[12, 229], [111, 285], [382, 276], [467, 225]];
const CrawlScene = {
  enter() {
    this.t = 0; this.held = 0; this.cues = {}; this.wait = 0;
    Assets.need(['scene_crawl', 'scene_lineup', 'hud'].concat(EPISODE.heroes.map((h) => 'hero_' + h.id)));
    playSong('crawl'); ambience(null); needAudio(['wall']);
    Post.set({ bloom: 0.5, vignette: 0.5 });
    const lh = 27, rows = [];
    this.paras = [];
    (EPISODE.crawl || []).forEach((p) => { this.paras.push({ at: rows.length * lh, said: false }); wrapTxt(p, 'head', CRAWL.col).forEach((l) => rows.push(l)); rows.push(''); });
    rows.pop();
    this.rows = rows.length * lh;
    const c = makeCanvas((CRAWL.col + 8) * 2, (this.rows + 8) * 2), g = c.getContext('2d');
    rows.forEach((l, i) => { if (l) uiTxt(g, [0, 0, CRAWL.col * 2 + 16, (this.rows + 8) * 2], l, CRAWL.col + 8, (i * lh + 3) * 2, 'head', CRAWL.gold, { align: 'c', scale: 2 }); });
    this.mips = [c];
    for (let k = 1; k < 4; k++) { const p = this.mips[k - 1], m = makeCanvas(p.width / 2, p.height / 2), mg = m.getContext('2d'); mg.imageSmoothingEnabled = true; mg.drawImage(p, 0, 0, m.width, m.height); this.mips.push(m); }
    const letters = rows.join('').length;
    this.scroll = 4; this.end = this.rows + 128;
    // he reads it aloud where there is a voice; the words keep his pace
    const v = VOICE['ep' + EPISODE.number], said = soundLive() && !Sound.muted && v && v.lines ? this.paras.reduce((a, q, i) => a + (v.lines['crawl' + i] ? v.lines['crawl' + i][1] + 0.12 : 0), 0) : 0;
    this.speed = (this.end - this.scroll) / Math.min(26, Math.max(said, clamp(letters / 21, 8, 17)));
    // This scene is one object for the whole visit: everything that shows the episode is made again here, never kept.
    const L = uiWrap(EPISODE.title, 'big', 440), q = (this.plate = makeCanvas(460, L.length * 30 + 26)).getContext('2d');
    uiTxt(q, [0, 0, 460, 14], 'EPISODE ' + pad3(EPISODE.number), 230, 2, 'ui', '#ff8a94', { align: 'c', sp: 2 });
    L.forEach((l, i) => uiTxt(q, [2, 18, 456, L.length * 30 + 2], l, 230, 22 + i * 30, 'big', '#f2a92e', { align: 'c', shadow: '#5a2a08' }));
  },
  update(dt) {
    this.t += dt;
    const down = G.inp.j || G.inp.t, fast = down && this.held > 0.28;
    if (down) this.held += dt;
    const tapped = (!down && this.held > 0 && this.held <= 0.28) || !!G.tap;         // a short press skips, a long one hurries
    if (!down) this.held = 0;
    if (this.t > CRAWL.start) this.scroll += dt * this.speed * (fast ? 5 : 1);
    this.paras.forEach((p, i) => { if (!p.said && this.t > CRAWL.start && this.scroll > p.at + 6 && this.t > this.wait) { p.said = true; if (!fast) this.wait = this.t + say('crawl' + i) + 0.12; } });
    if ((this.t > 0.35 && (G.press.start || tapped)) || (this.scroll > this.end && (fast || this.t > this.wait))) { sfx('select'); setScene('select', SelectScene); }
  },
  leave() { if (typeof sayStop === 'function') sayStop(); },
  draw(g) {
    const t = this.t, van = [239, uiRect('scene_crawl', 'horizon', [0, 128, 480, 1])[1] + 6], up = Math.round(Math.min(26, t * 1.5));
    R(g, 0, 0, W, H, '#04050c');
    drawImg(g, 'scene_crawl', 0, -up);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) {                                  // the pinheads twinkle, and the sky is full of them
      const x = Math.round(hash01(i * 3 + 1) * W), y = Math.round(hash01(i * 7 + 2) * 128) - up, k = 0.5 + 0.5 * Math.sin(t * (1 + hash01(i) * 3) + i * 9);
      g.globalAlpha = k * k * 0.8; R(g, x, y, 1, 1, i % 4 ? '#cfe4ff' : '#ff6a78');
    }
    CRAWL_ROPES.forEach((r, i) => {                                 // light runs down the ropes, away from him
      for (let j = 0; j < 3; j++) { const k = mod(t * 0.34 + j / 3 + i * 0.17, 1), e = 1 - (1 - k) * (1 - k); g.globalAlpha = 0.9 * (1 - k); R(g, Math.round(lerp(r[0], van[0], e)), Math.round(lerp(r[1], van[1], e)) - up, k < 0.4 ? 2 : 1, k < 0.4 ? 2 : 1, '#ff8a94'); }
    });
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    glow(g, van[0], van[1] - up, 120, '#ff3b6a', 0.12 + 0.03 * Math.sin(t * 0.9));
    if (t < 2.6) { g.globalAlpha = 0.5 * clamp((2.6 - t) * 1.6, 0, 1); R(g, 0, 0, W, 150, '#03040c'); g.globalAlpha = 1; }       // the sky holds its breath for the title
    if (t > CRAWL.start) this.drawPlane(g);
    if (t < 3.2) this.drawTitle(g, t);
    if (t > 0.3 && t < 1.5) { g.globalAlpha = clamp((1.5 - t) * 3, 0, 0.9); prompts(g, [['A', 'SKIP. HOLD: FASTER']], W / 2, 226, 'c'); g.globalAlpha = 1; }
    // afterwards a small one beside the far rows, where the text is narrow
    if (t > 1.5) { g.globalAlpha = clamp((t - 1.5) * 3, 0, 0.6); prompts(g, [['A', 'SKIP']], W - 8, 178, 'r'); g.globalAlpha = 1; }
  },
  drawPlane(g) {
    const hy = CRAWL.hy, span = H - hy;
    g.globalAlpha = 0.34; R(g, 0, 170, W, H - 170, '#020308'); g.globalAlpha = 1;
    g.imageSmoothingEnabled = true;
    for (let y = CRAWL.fade0; y < H; y++) {
      const v = (y - hy) / span, row = this.scroll - CRAWL.depth * (1 / v - 1) , step = CRAWL.depth / (v * v * span);
      if (row < -2 || row > this.rows + 4) continue;
      const s = CRAWL.mag * v, k = s > 1 ? 0 : (s > 0.62 ? 1 : 2), m = this.mips[k], q = 2 / (1 << k), w = (CRAWL.col + 8) * s, sy = clamp(row * q, 0, m.height - 1), sh = Math.min(m.height - sy, Math.max(1, step * q));
      g.globalAlpha = clamp((y - CRAWL.fade0) / (CRAWL.fade1 - CRAWL.fade0), 0, 1);
      g.drawImage(m, 0, sy, m.width, sh, W / 2 - w / 2, y, w, 1);
    }
    g.globalAlpha = 1; g.imageSmoothingEnabled = false;
  },
  drawTitle(g, t) {                                                 // the title stands in the sky, then falls away to the horizon
    const p = this.plate, k = clamp((t - 1.25) / 1.7, 0, 1), s = k ? Math.pow(1 - k, 2.2) : lerp(1.25, 1, uiOut(t / 0.35)), w = Math.round(p.width * s), h = Math.round(p.height * s), cy = lerp(92, 141, k);
    if (w < 6) return;
    g.globalAlpha = Math.min(clamp(t / 0.25, 0, 1), clamp((1 - k) * 5, 0, 1)); g.drawImage(p, Math.round(W / 2 - w / 2), Math.round(cy - h / 2), w, h); g.globalAlpha = 1;
  },
};

// ---- the line-up ------------------------------------------------------------------------
const SelectScene = {
  enter() {
    this.t = 0; this.picked = -1; this.pt = 0; this.sel = Math.max(0, EPISODE.heroes.indexOf(G.hero)); this.fwd = [0, 0, 0]; this.lampT = 0;
    this.fwd[this.sel] = 1;
    // the question, in red marker on the wall: another one in every episode
    const s = EPISODE.select || '', f = uiFit(s, 400, ['scrawl', 'hand']), w = txtW(s, f), c = makeCanvas(w + 6, fontLh(f) + 6), q = c.getContext('2d');
    txt(q, s, 3, 4, f, '#2a0008', { shadow: '#2a0008' }); txt(q, s, 2, 2, f, UI_MARK);
    this.sign = uiTilt(c, -0.03);
    if (UI_LOG.on) uiLogText(s, 240, 40, w, f, [20, 30, 440, 60], { align: 'c' });
    Assets.need(['scene_lineup', 'hud'].concat(EPISODE.heroes.map((h) => 'hero_' + h.id), levelAssets(0)));
    playSong('wall'); ambience('basement');
    Post.set({ bloom: 0.36, vignette: 0.5 });
  },
  spot(i) { const r = uiRect('scene_lineup', 'p' + (i + 1), [42 + i * 145, 34, 108, 190]); return [Math.round(r[0] + r[2] / 2), r[1] + r[3]]; },        // where the feet go
  turn(d) { const n = EPISODE.heroes.length; this.sel = (this.sel + n + d) % n; this.lampT = 0.2; sfx('move'); uiSfx('lamp', { vol: 0.7 }); },
  update(dt) {
    this.t += dt; this.lampT = Math.max(0, this.lampT - dt); FX.step(dt);
    this.fwd = this.fwd.map((v, i) => clamp(v + (i === this.sel ? dt : -dt) / 0.16, 0, 1));
    if (this.picked >= 0) {
      this.pt += dt;
      if (this.pt > 0.75 || (G.press.a && this.pt > 0.2)) { G.hero = EPISODE.heroes[this.picked]; G.run = newRun(); setScene('stageintro', new StageIntroScene(0)); }
      return;
    }
    if (G.press.l) this.turn(-1);
    if (G.press.r) this.turn(1);
    let go = (G.press.a && !G.tap) || G.press.start || G.press.b;
    if (G.tap) {
      const hit = EPISODE.heroes.findIndex((h, i) => Math.abs(G.tap.x - this.spot(i)[0]) < 68 && G.tap.y < 246);
      if (hit < 0) go = G.tap.y >= 246; else if (hit === this.sel) go = true; else this.turn(hit - this.sel);
    }
    if (go && this.t > 0.25) { this.picked = this.sel; uiSfx('shutter'); sfx('select'); flash('#fffdf0', 0.95, 0.3); Post.glitch(0.4, 0.15); }
    if (this.fwd[this.sel] === 1 && !REDUCED && mod(this.t, 0.28) < dt) { const p = this.spot(this.sel); fx('dust', p[0] - 16, p[1] + 10, { n: 2, dir: -1 }); }
  },
  draw(g) {
    const t = this.t, n = EPISODE.heroes.length, picked = this.picked >= 0;
    R(g, 0, 0, W, H, '#06070b');
    drawImg(g, 'scene_lineup', 0, 0);
    if (mod(t, 1.4) < 0.7) glow(g, 29, 21, 9, '#ff2030', 0.8);
    const order = EPISODE.heroes.map((h, i) => i).sort((a, b) => this.fwd[a] - this.fwd[b]);
    order.forEach((i) => this.drawHero(g, i, t, picked));
    FX.draw(g, 0);
    Light.begin(picked ? '#2a2d38' : '#737a88');
    for (let i = 0; i < n; i++) {
      const p = this.spot(i), on = i === this.sel, buzz = on && this.lampT > 0 && hash01(Math.floor(t * 40)) > 0.5 ? 0.3 : 1, v = picked ? (on ? 1 : 0) : (on ? 1 : 0.16);
      Light.cone(p[0], 18, Math.PI / 2, 250, 0.36, '#fff4da', v * buzz * 1.2); Light.point(p[0], p[1] - 40, 130, '#fff0d8', v * buzz);
    }
    Light.end(g);
    const sp = this.spot(this.sel);
    glow(g, sp[0], 26, 30, '#fff2cc', 0.5); glow(g, sp[0], sp[1] + 6, 60, '#ffdf9a', 0.16);
    this.drawText(g, t, picked);
  },
  drawHero(g, i, t, picked) {
    const h = EPISODE.heroes[i], p = this.spot(i), f = ease(this.fwd[i]), on = i === this.sel, y = p[1] + 2 + Math.round(f * 11), sheet = 'hero_' + h.id;
    g.globalAlpha = 0.5; R(g, p[0] - 26, y - 2, 52, 4, '#000000'); R(g, p[0] - 20, y + 2, 40, 2, '#000000'); R(g, p[0] - 20, y - 4, 40, 2, '#000000'); g.globalAlpha = 1;
    const anim = picked && on ? 'win' : (on && f > 0.5 ? 'run' : 'idle');
    if (!drawSpr(g, sheet, anim, t + i * 0.3, p[0], y, { sx: 2, sy: 2 })) { R(g, p[0] - 14, y - 96, 28, 96, '#232738'); }
    // his number: held at the chest, dropped when he steps up
    const drop = clamp((f - 0.3) / 0.7, 0, 1), cy = Math.round(lerp(y - 62, y - 1, drop * drop)), hgt = drop > 0.95 ? 5 : 19, cx = Math.round(p[0] + lerp(0, -46, drop));
    R(g, cx - 18, cy - hgt + 1, 37, hgt + 1, '#0b0a14'); R(g, cx - 17, cy - hgt + 2, 35, hgt - 1, drop > 0.95 ? '#b9b094' : '#efe7cf');
    if (hgt > 6) txt(g, pad3(i + 1), cx + 1, cy - 14, 'ui', UI_INK, { align: 'c' });
  },
  drawText(g, t, picked) {
    const r = uiRect('scene_lineup', 'text', [8, 244, 464, 74]), h = EPISODE.heroes[this.sel], cx = r[0] + r[2] / 2, y = 243, box = [6, 238, 468, 80];
    g.drawImage(this.sign, Math.round(240 - this.sign.width / 2), 34);
    uiTxt(g, box, h.name, cx, y, 'head', picked ? '#ffffff' : '#f4b341', { align: 'c', shadow: '#000000' });
    uiTxt(g, box, h.tag, cx, y + 24, 'ui', PAPER, { align: 'c' });
    const pw = txtW(h.perk, 'ui') + 12, tot = pw + 12 + h.hp * 18, x = Math.round(cx - tot / 2), py = y + 38;
    R(g, x, py, pw, 15, '#2a2440'); R(g, x, py, pw, 1, '#5d5488'); uiTxt(g, [x, py, pw, 15], h.perk, x + 6, py + 3, 'ui', CYAN);
    for (let k = 0; k < h.hp; k++) uiHat(g, x + pw + 12 + k * 18, py, true);
    if (!picked) prompts(g, [['<>', 'PICK'], ['A', 'THAT IS HIM']], cx, H - 19, 'c');
  },
};

// ---- the card before a level ----------------------------------------------------------------
// Hints per mode. A mode can bring its own: LEVEL_MODES.stamp.hints = [['A', 'REAL'], ...] or a function of the level.
const LEVEL_HINTS = {
  platform: (d) => [['<>', 'RUN'], ['A', d.phys ? 'JUMP. HOLD: FLOAT' : 'JUMP'], ['B', 'THROW']],
  boss: () => [['<>', 'DODGE'], ['A', 'JUMP'], ['B', 'THROW']],
  feed: () => [['<>', 'SLIDE'], ['B', 'FLAG SCAMS']],
  stamp: (d) => [['A', (d.stamp && d.stamp.yes) || 'REAL'], ['B', (d.stamp && d.stamp.no) || 'SHRED']],
  signal: () => [['<>', 'TUNE'], ['A', 'LOG IT'], ['B', 'CUT IT']],
  descent: () => [['<>', 'MOVE'], ['A', 'JUMP'], ['B', 'THROW']],
};
function levelHints(i) {
  const d = levelDef(i), m = levelMode(i), own = LEVEL_MODES[m] && LEVEL_MODES[m].hints, h = d.hints || own || LEVEL_HINTS[m] || LEVEL_HINTS.platform;
  return typeof h === 'function' ? h(d) : h;
}
function StageIntroScene(i) { this.i = i; }
StageIntroScene.prototype.enter = function () {
  this.def = levelDef(this.i); this.t = 0; this.cues = {};
  if (!this.i) markTape(EPISODE);                                    // from here on a lost tape counts as played
  this.need = levelAssets(this.i); Assets.need(this.need.concat([epArt(EPISODE)]));
  needAudio([this.def.music, this.def.amb ? 'amb_' + this.def.amb : null].filter(Boolean));
  this.name = uiWrap(this.def.name || '', 'big', 326);
  this.typer = new Typer(uiSay(this.def.line, 'body', 330).join('\n'), 'body', 340, 44, 'typeLow');
  this.hints = levelHints(this.i);
  stopSong(); ambience(this.def.amb || null); uiSfx('card');
  Post.set({ bloom: 0.32, vignette: 0.6 }); kick(4, 0.18);
};
StageIntroScene.prototype.update = function (dt) {
  this.t += dt;
  if (this.t > 0.35) this.typer.update(dt);
  const ready = Assets.ready(this.need) || this.t > 14;
  if (G.press.a && this.t > 0.15) { this.typer.finish(); this.skip = true; }
  if (ready && (this.t > 2.4 || this.skip)) { const s = makeLevelScene(this.i); setScene(s[0], s[1]); }
};
StageIntroScene.prototype.draw = function (g) {
  const t = this.t, n = levelCount(), i = this.i, boss = isBossLevel(i), k = uiOut(t / 0.22), x0 = 136, col = boss ? '#d8263c' : '#dd8a26';
  g.save(); g.translate(shakeX(), shakeY());
  uiCover(g, EPISODE, t, i, 0.78);
  g.globalCompositeOperation = 'multiply'; R(g, 0, 0, W, H, boss ? '#b8606c' : '#8f96c0'); g.globalCompositeOperation = 'source-over';
  uiVeil(g, 196, H, '#04030a', 0, 0.92); uiVeil(g, 0, 70, '#04030a', 0.7, 0);
  for (let s = 0; s < 24; s++) { g.globalAlpha = 0.74 * (1 - s / 24); R(g, s * 20, 0, 20, H, '#04030a'); } g.globalAlpha = 1;       // dark where the words are, open to the right
  // the string with one pin per level: where he is, and how far it goes
  rope(g, 26, -6, 26, H + 6, REDUCED ? 0 : Math.sin(t * 7) * 3 * Math.exp(-t * 2), RED, 2);
  for (let q = 0; q < n; q++) { const y = 60 + q * (200 / Math.max(1, n - 1)); if (q === i) glow(g, 27, y, 22, '#ff5a68', 0.55 + 0.2 * Math.sin(t * 6)); if (q > i) { g.globalAlpha = 0.75; R(g, 22, y - 5, 10, 10, '#120f1c'); g.globalAlpha = 1; R(g, 24, y - 3, 6, 6, '#4a2230'); } else uiPin(g, 27, y); }
  const num = String(i + 1), nx = Math.round(lerp(-90, 46, k));
  txt(g, num, nx + 4, 100, 'big', '#000000', { scale: 4 }); txt(g, num, nx, 95, 'big', col, { scale: 4 });
  const bx = [x0 - 2, 88, 338, 142], sl = Math.round((1 - uiOut((t - 0.06) / 0.24)) * 420), lab = boss ? 'LAST LINK' : 'LINK ' + num + ' OF ' + n;
  uiTxt(g, bx, lab, x0 + sl, 96, 'ui', boss ? '#ff8b96' : '#ffd98a', { sp: 1, shadow: '#000000' });
  this.name.forEach((l, q) => uiTxt(g, bx, l, x0 + sl, 113 + q * 30, 'big', PAPER, { shadow: '#000000' }));
  const ly = 119 + this.name.length * 30;
  R(g, x0, ly - 5, Math.round(300 * uiOut((t - 0.2) / 0.3)), 1, col);
  if (UI_LOG.on) this.typer.lines.forEach((l, q) => uiLogText(l, x0, ly + 4 + q * 19, txtW(l, 'body'), 'body', bx));
  this.typer.draw(g, x0, ly + 4, GREEN, { shadow: '#000000' });
  if (t > 0.5) { const a = uiOut((t - 0.5) / 0.25), w = prompts(g, this.hints, W / 2, Math.round(lerp(H + 4, 284, a)), 'c'); if (UI_LOG.on) uiLogText('hints', W / 2, 284, w, 'body', [8, 278, 464, 30], { align: 'c' }); }
  g.restore();
  if (t > 1.2 && !Assets.ready(this.need)) { const p = Assets.progress(this.need); R(g, 0, H - 4, W, 4, '#14221b'); R(g, 0, H - 4, Math.round(W * p), 4, GREEN); if (t > 2.6) txt(g, 'BUFFERING', W - 10, H - 18, 'ui', GREEN, { align: 'r' }); }
};
