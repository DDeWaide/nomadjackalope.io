// ---------------------------------------------------------------------------
// Opening scenes: title, station ident (the jingle), and the cold open where
// the theorist reads the feed and slips.
// ---------------------------------------------------------------------------
function drawLogo(ctx, cx, y, scale, t) {
  const s = EPISODE.brand;
  const j = (Math.sin(t * 9) > 0.93) ? 1 : 0;           // occasional glitch twitch
  drawText(ctx, s, cx - scale - j, y, '#4de3ff', { scale: scale, align: 'center' });
  drawText(ctx, s, cx + scale + j, y, '#ff4d9a', { scale: scale, align: 'center' });
  drawText(ctx, s, cx, y, '#ffffff', { scale: scale, align: 'center' });
}

const TitleScene = {
  enter() { this.t = 0; stopSong(); },
  update(dt) {
    this.t += dt;
    if (G.press.a && this.t > 0.25) {
      audioInit(); sfx('select');
      setScene('board', BoardScene);
    }
  },
  draw(ctx) {
    BG.feed.draw(ctx, this.t * 14, this.t);
    dim(ctx, 0.45);
    drawLogo(ctx, VW / 2, 30, 2, this.t);
    drawText(ctx, "THE NEWS IS REAL, OR IS IT...", VW / 2, 50, '#b9c6ea', { align: 'center' });
    const spr = G.heroSprites.researcher;
    ctx.drawImage(spr.r[(this.t * 2) % 2 < 1 ? 'idle0' : 'idle1'], VW / 2 - 24, 62, 48, 72);
    const latest = EPISODES[EPISODES.length - 1];
    const ep = 'TONIGHT: EPISODE ' + pad3(latest.number) + ' - ' + latest.date, ew = textWidth(ep) + 12;
    box(ctx, Math.round(VW / 2 - ew / 2), 136, ew, 11, '#16132c', '#2a2850');
    drawText(ctx, ep, VW / 2, 138, '#f2c230', { align: 'center' });
    if ((this.t * 2) % 2 < 1.3) drawText(ctx, 'PRESS A OR TAP TO GO DEEPER', VW / 2, 151, '#ffffff', { align: 'center' });
  },
};

const IdentScene = {
  enter() {
    this.t = 0; this.ended = false;
    playSong('title', () => { this.ended = true; });
  },
  update(dt) {
    this.t += dt;
    if ((this.ended && this.t > 2) || this.t > 7.5 || (G.press.a && this.t > 0.8)) setScene('coldopen', ColdOpenScene);
  },
  draw(ctx) {
    R(ctx, 0, 0, VW, VH, '#0a0818');
    const t = this.t;
    for (let i = 0; i < 12; i++) {                        // sweeping bars, like a news ident
      const w = Math.max(0, Math.min(VW, (t * 260 - i * 26)));
      R(ctx, i % 2 ? VW - w : 0, 18 + i * 11, w, 5, i % 3 === 0 ? '#ff4d9a' : (i % 3 === 1 ? '#4de3ff' : '#2a2850'));
    }
    if (t > 0.9) {
      box(ctx, 20, 52, 200, 56, '#0a0818', '#ffffff');
      drawLogo(ctx, VW / 2, 62, 2, t);
      drawText(ctx, 'EPISODE ' + pad3(EPISODE.number), VW / 2, 84, '#f2c230', { align: 'center' });
      drawText(ctx, EPISODE.date, VW / 2, 95, '#b9c6ea', { align: 'center' });
    }
    if (t > 2.2) { R(ctx, 0, 123, VW, 12, '#0a0818'); drawText(ctx, 'REAL HEADLINE. UNREAL CONCLUSIONS.', VW / 2, 126, '#ffffff', { align: 'center' }); }
  },
};


// The basement. Reused at the end when Mom calls down.
const BOARD = { x: 96, y: 10 };
const PINS = [[10, 10], [66, 8], [38, 24], [18, 38], [64, 40], [48, 12], [26, 20], [70, 26]];
let glowLayer = null;
function monitorGlow() {
  if (glowLayer) return glowLayer;
  glowLayer = makeCanvas(VW, VH);
  const g = glowLayer.getContext('2d');
  for (let y = 30; y < 126; y++) {
    for (let x = 8; x < 150; x++) {
      const d = Math.sqrt((x - 104) * (x - 104) + (y - 88) * (y - 88) * 1.4);
      const k = Math.max(0, 1 - d / 84);
      if (k * 16 > BAYER[(x & 3) + ((y & 3) << 2)] + 1) R(g, x, y, 1, 1, '#9fe8ff');
    }
  }
  return glowLayer;
}
function drawBasement(ctx, t, o) {
  R(ctx, 0, 0, VW, VH, '#15121f');
  for (let y = 6; y < 132; y += 8) {
    for (let x = (y % 16 ? 0 : 10); x < VW; x += 20) R(ctx, x, y, 12, 1, '#1c1830');
  }
  R(ctx, 0, 132, VW, 28, '#0e0c16'); R(ctx, 0, 132, VW, 1, '#231d33');
  // little basement window
  box(ctx, 12, 10, 34, 20, '#0b1030', '#2a2540');
  R(ctx, 34, 15, 5, 5, '#f1ecd8'); R(ctx, 28, 11, 1, 18, '#2a2540');
  // clock
  box(ctx, 54, 14, 31, 13, '#07060c', '#2a2540');
  drawText(ctx, o.clock || '3:07', 58, 17, '#e02f3f');
  // corkboard
  const bx = BOARD.x, by = BOARD.y;
  box(ctx, bx, by, 82, 52, '#a9793f', '#6b4a2a');
  [[6, 6, 12, 9, '#f4f1e8'], [22, 4, 9, 12, '#ffe9a8'], [36, 18, 14, 10, '#f4f1e8'], [58, 6, 14, 9, '#cfd8ff'],
    [10, 32, 12, 12, '#f4f1e8'], [60, 34, 12, 10, '#ffe9a8'], [44, 6, 10, 8, '#22303a'], [28, 34, 12, 9, '#22303a']
  ].forEach((q) => R(ctx, bx + q[0], by + q[1], q[2], q[3], q[4]));
  PINS.forEach((q) => R(ctx, bx + q[0], by + q[1], 2, 2, '#e02f3f'));
  const n = o.strings || 0;
  for (let i = 0; i < n; i++) {
    const a = PINS[i % PINS.length], b = PINS[(i * 3 + 2) % PINS.length];
    line(ctx, bx + a[0], by + a[1], bx + b[0], by + b[1], '#e02f3f');
  }
  // stairs and the door to upstairs
  for (let i = 0; i < 7; i++) R(ctx, 190 + i * 8, 132 - (i + 1) * 9, 56, 9, i % 2 ? '#1f1a2e' : '#262038');
  box(ctx, 214, 22, 24, 47, o.mom ? '#ffe9a8' : '#1a1626', '#3a3050');
  if (o.mom) {
    ctx.globalAlpha = 0.2; R(ctx, 186, 22, 54, 110, '#ffe9a8'); ctx.globalAlpha = 1;
    R(ctx, 221, 34, 9, 9, '#3a2a22'); R(ctx, 219, 43, 13, 26, '#3a2a22');     // Mom, in silhouette
  }
  // chair, the man himself, then the desk in front of him
  R(ctx, 22, 66, 7, 62, '#2a2540'); R(ctx, 22, 66, 26, 6, '#2a2540'); R(ctx, 24, 128, 30, 3, '#2a2540');
  const spr = G.heroSprites.researcher;
  const bob = Math.sin(t * 1.4) > 0.6 ? 1 : 0;
  ctx.drawImage(spr.r.idle0, 24, 44 + bob, 48, 72);
  R(ctx, 10, 112, 140, 5, '#7a5230'); R(ctx, 10, 117, 140, 2, '#3a240f');
  R(ctx, 14, 119, 5, 16, '#5a3a1c'); R(ctx, 140, 119, 5, 16, '#5a3a1c');
  // monitor, keyboard, cans, mug
  const flick = (Math.sin(t * 23) > 0.2) ? '#9fe8ff' : '#8fdcf5';
  box(ctx, 88, 70, 50, 38, '#b8b39c', '#8a866f'); R(ctx, 104, 108, 18, 4, '#8a866f');
  R(ctx, 93, 75, 40, 27, flick);
  for (let y = 79; y < 99; y += 4) R(ctx, 96, y, 14 + ((y * 7 + ((t * 3) | 0) * 5) % 18), 1, '#22303a');
  R(ctx, 129, 104, 3, 2, '#7ed957');
  R(ctx, 62, 109, 22, 3, '#cfd3e6'); R(ctx, 62, 109, 22, 1, '#ffffff');
  [[14, '#7ed957'], [20, '#cfd3e6'], [142, '#7ed957']].forEach((c) => { R(ctx, c[0], 104, 4, 8, c[1]); R(ctx, c[0], 104, 4, 1, '#ffffff'); });
  ctx.drawImage(SPR.cocoa, 74, 100);
  // monitor glow on him and the desk
  ctx.globalAlpha = 0.17 + 0.03 * Math.sin(t * 17);
  ctx.drawImage(monitorGlow(), 0, 0);
  ctx.globalAlpha = 1;
}

const STRINGS = [[10, 26, 226, 60], [226, 30, 16, 120], [40, 150, 220, 24], [8, 90, 232, 100], [120, 16, 60, 152], [200, 150, 30, 20]];

const ColdOpenScene = {
  enter() {
    this.beat = 0; this.bt = 0; this.heart = 0; this.slide = 0; this.zoom = 0;
    this.intro = new Typer("CAN'T SLEEP. JUST ONE MORE SCROLL.", 34, 20, 'blipLow');
    this.head = null; this.think = null; this.hold = 0;
    playSong('coldopen');
  },
  startFeed(i) {
    const f = EPISODE.feed[i];
    this.head = new Typer(f.head, 32, 40, 'blipHead');
    this.think = new Typer('> ' + f.think, 36, 24, 'blip');
    this.hold = 0; this.slide = 0.28;
  },
  next() {
    if (this.beat === 0 && this.zoom === 0) { this.zoom = 0.0001; sfx('fall'); return; }
    this.beat = Math.floor(this.beat) + 1; this.bt = 0;
    const n = EPISODE.feed.length;
    if (this.beat >= 1 && this.beat <= n) {
      if (this.beat > 1) { sfx('string'); G.shake = 0.25; }
      this.startFeed(this.beat - 1);
      Sound.rate = 1 + (this.beat - 1) * 0.11;
    } else if (this.beat === n + 1) { sfx('string'); sfx('glitch'); G.shake = 1.4; }
    else setScene('crawl', CrawlScene);
  },
  update(dt) {
    this.bt += dt;
    if (this.zoom > 0 && this.beat === 0) {          // falling into the screen
      this.zoom += dt;
      if (this.zoom > 0.75) { this.beat = 0.5; this.next(); }
      return;
    }
    if (this.slide > 0) this.slide -= dt;
    const n = EPISODE.feed.length;
    if (G.press.start && this.bt > 0.2) { setScene('crawl', CrawlScene); return; }
    if (this.beat >= 1) {
      this.heart -= dt;
      if (this.heart <= 0) { sfx('heart'); this.heart = Math.max(0.42, 1.25 - this.beat * 0.13); }
    }
    if (this.beat === 0) {
      if (this.bt > 1.0) this.intro.update(dt);
      if (G.press.a && this.bt > 0.4) { if (!this.intro.done()) this.intro.finish(); else this.next(); }
      else if (this.intro.done() && this.bt > 6.5) this.next();
    } else if (this.beat <= n) {
      if (this.slide <= 0) {
        if (!this.head.done()) this.head.update(dt);
        else if (!this.think.done()) { this.hold += dt; if (this.hold > 0.45) this.think.update(dt); }
        else { this.hold += dt; if (this.hold > 6.0) this.next(); }
      }
      if (G.press.a) {
        if (!this.head.done()) this.head.finish();
        else if (!this.think.done()) { this.think.finish(); this.hold = 0.5; }
        else this.next();
      }
    } else if (this.bt > 2.3 || (G.press.a && this.bt > 0.6)) this.next();
  },
  draw(ctx) {
    const n = EPISODE.feed.length;
    if (this.beat === 0) {
      if (this.zoom > 0) {
        if (!this.off) this.off = makeCanvas(VW, VH);
        const og = this.off.getContext('2d');
        og.imageSmoothingEnabled = false;
        drawBasement(og, this.bt, { strings: 0 });
        const k = Math.min(1, this.zoom / 0.7), e = k * k * k;
        const sx = 93 * e, sy = 75 * e, sw = VW + (40 - VW) * e, sh = VH + (26.7 - VH) * e;
        ctx.drawImage(this.off, sx, sy, sw, sh, 0, 0, VW, VH);
        if (k > 0.7) { ctx.globalAlpha = (k - 0.7) / 0.3; R(ctx, 0, 0, VW, VH, '#0b1226'); ctx.globalAlpha = 1; }
        return;
      }
      drawBasement(ctx, this.bt, { strings: 0 });
      box(ctx, 8, 138, 224, 18, '#07060c', '#3a3050');
      this.intro.draw(ctx, 14, 144, '#7ed957');
      return;
    }
    // inside the monitor: the feed
    R(ctx, 0, 0, VW, VH, '#0b1226');
    R(ctx, 0, 0, VW, 14, '#16213f');
    drawText(ctx, 'THE FEED', 8, 4, '#ffffff');
    R(ctx, 176, 5, 5, 5, (G.t * 2) % 2 < 1 ? '#e02f3f' : '#5a1520');
    drawText(ctx, 'LIVE', 184, 4, '#ffffff');
    drawText(ctx, '3:0' + Math.min(9, 7 + ((this.beat / 3) | 0)), 214, 4, '#b9c6ea');
    const strings = Math.min(STRINGS.length, this.beat - 1 + (this.beat > n ? 1 : 0));
    for (let i = 0; i < strings; i++) {
      const s = STRINGS[i];
      line(ctx, s[0], s[1], s[2], s[3], '#e02f3f');
      R(ctx, s[0] - 1, s[1] - 1, 3, 3, '#ff8a8a'); R(ctx, s[2] - 1, s[3] - 1, 3, 3, '#ff8a8a');
    }
    if (this.beat <= n) {
      const off = this.slide > 0 ? Math.round((this.slide / 0.28) * 120) : 0;
      const h = 22 + this.head.lines.length * 9;
      for (let i = 0; i < 2; i++) {                        // the next cards, waiting below
        const cy = 124 + i * 20 + off;
        if (cy < VH) { box(ctx, 10, cy, 220, 16, '#16213f', '#22305a'); R(ctx, 16, cy + 5, 120 - i * 22, 2, '#2f4070'); R(ctx, 16, cy + 10, 70 + i * 16, 2, '#2f4070'); }
      }
      box(ctx, 10, 24 + off, 220, h, '#e8ecf5', '#ffffff');
      R(ctx, 16, 29 + off, 51, 9, '#e02f3f');
      drawText(ctx, 'BREAKING', 18, 30 + off, '#ffffff');
      drawText(ctx, (this.beat * 2 + 1) + ' MIN AGO', 224, 30 + off, '#6b7190', { align: 'right' });
      this.head.draw(ctx, 16, 43 + off, '#101426');
      if (this.head.done() && this.hold > 0.45) {
        const ty = 24 + h + 9;
        R(ctx, 8, ty - 4, 224, this.think.lines.length * 10 + 7, '#0b1226');
        this.think.draw(ctx, 12, ty, '#7ed957', { lineHeight: 10 });
      }
    }
    for (let y = 0; y < VH; y += 2) { ctx.globalAlpha = 0.14; R(ctx, 0, y, VW, 1, '#000000'); }
    ctx.globalAlpha = 1;
    if (this.beat > n) {
      const inv = !REDUCED && ((this.bt * 14) | 0) % 2 === 0 && this.bt < 0.5;
      box(ctx, 12, 52, 216, 50, inv ? '#e02f3f' : '#07060c', '#e02f3f');
      const parts = EPISODE.snap.split(' ');
      drawText(ctx, parts.slice(0, 2).join(' '), VW / 2, 60, '#ffffff', { scale: 2, align: 'center' });
      drawText(ctx, parts.slice(2).join(' '), VW / 2, 80, '#ffffff', { scale: 2, align: 'center' });
      if (this.bt > 1.7) { ctx.globalAlpha = Math.min(1, (this.bt - 1.7) / 0.5); R(ctx, 0, 0, VW, VH, '#ffffff'); ctx.globalAlpha = 1; }
    }
    if (this.beat <= n) drawText(ctx, 'TAP OR A: NEXT   START: SKIP', VW - 6, VH - 9, (this.head && this.head.done() && this.think.done() && ((this.bt * 2) | 0) % 2) ? '#7ed957' : '#3a4a7a', { align: 'right' });
  },
};

