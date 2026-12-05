// ---------------------------------------------------------------------------
// The crawl (his sensational retelling) and the hero select.
// ---------------------------------------------------------------------------
const CrawlScene = {
  enter() {
    this.t = 0; this.scroll = -10;
    playSong('crawl');
    const r = rng(77);
    this.stars = [];
    for (let i = 0; i < 80; i++) this.stars.push([(r() * VW) | 0, (r() * VH) | 0, r()]);
    // Pre-render the text at 2x so the perspective pass has detail to sample.
    const lines = [];
    const push = (s, col) => lines.push({ s: s, col: col || '#f2c230' });
    push('EPISODE ' + pad3(EPISODE.number), '#ffffff'); push('');
    wrapText(EPISODE.title, 20).forEach((l) => push(l, '#ffffff'));
    push(''); push('');
    EPISODE.crawl.forEach((para) => { wrapText(para, 22).forEach((l) => push(l)); push(''); });
    this.SW = 22 * 12 + 8; this.LH = 20;
    this.SH = lines.length * this.LH;
    const src = makeCanvas(this.SW, this.SH), g = src.getContext('2d');
    lines.forEach((l, i) => { if (l.s) drawText(g, l.s, this.SW / 2, i * this.LH, l.col, { scale: 2, align: 'center' }); });
    this.src = src;
    this.horizon = -40; this.bottomScale = 226 / this.SW;
    this.k = (VH - this.horizon) / this.bottomScale;
    this.end = this.SH + this.k * (1 / 0.55 - 1);
  },
  update(dt) {
    this.t += dt;
    if (this.t > 6.2) this.scroll += dt * 17 * (G.inp.j && this.held > 0.35 ? 5 : 1);
    this.held = G.inp.j ? (this.held || 0) + dt : 0;
    if (G.tap && this.t > 0.5) { if (this.t < 6.2) this.t = 6.2; else this.scroll += this.LH * 4; }
    if (G.press.start || this.scroll > this.end) { sfx('select'); setScene('select', SelectScene); }
  },
  draw(ctx) {
    R(ctx, 0, 0, VW, VH, '#05040c');
    this.stars.forEach((s) => {
      if (Math.sin(this.t * (1 + s[2] * 3) + s[2] * 40) > -0.7) R(ctx, s[0], s[1], 1, 1, s[2] > 0.6 ? '#ffffff' : '#6b7190');
    });
    const t = this.t;
    if (t < 3.2) {
      ctx.globalAlpha = Math.max(0, Math.min(1, t / 0.6, (3.2 - t) / 0.6));
      drawText(ctx, EPISODE.crawlLead[0], VW / 2, 66, '#4de3ff', { align: 'center' });
      drawText(ctx, EPISODE.crawlLead[1], VW / 2, 80, '#4de3ff', { align: 'center' });
      ctx.globalAlpha = 1;
      return;
    }
    if (t < 6.2) {                                   // the logo falls away into the distance
      const f = (t - 3.2) / 3.0, sc = 3.2 * Math.pow(1 - f, 1.6) + 0.02;
      const w = textWidth(EPISODE.brand, 1), tmp = this.logo || (this.logo = makeCanvas(w + 2, 9));
      const g = tmp.getContext('2d');
      g.clearRect(0, 0, tmp.width, tmp.height);
      drawText(g, EPISODE.brand, 1, 1, '#f2c230');
      ctx.drawImage(tmp, Math.round(VW / 2 - (tmp.width * sc) / 2), Math.round(76 - (9 * sc) / 2), tmp.width * sc, 9 * sc);
      return;
    }
    ctx.imageSmoothingEnabled = true;
    for (let y = 0; y < VH; y++) {
      const v = (y - this.horizon) / (VH - this.horizon);
      const row = Math.floor(this.scroll - this.k * (1 / v - 1));
      if (row < 0 || row >= this.SH) continue;
      const w = this.SW * this.bottomScale * v;
      ctx.globalAlpha = Math.max(0, Math.min(1, (v - 0.3) / 0.16));
      ctx.drawImage(this.src, 0, row, this.SW, 1, VW / 2 - w / 2, y, w, 1);
    }
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;
    drawText(ctx, 'TAP: AHEAD  HOLD A: FAST  START: SKIP', VW - 4, 3, '#3a3a5a', { align: 'right' });
  },
};

const SelectScene = {
  enter() { this.t = 0; this.sel = 0; this.picked = -1; this.pt = 0; playSong('crawl'); },
  cardX(i) { return 8 + i * 76; },
  update(dt) {
    this.t += dt;
    if (this.picked >= 0) {
      this.pt += dt;
      if (this.pt > 0.9) {
        G.hero = EPISODE.heroes[this.picked];
        G.heroSpr = G.heroSprites[G.hero.id];
        G.run = newRun();
        setScene('stageintro', new StageIntroScene(0));
      }
      return;
    }
    const n = EPISODE.heroes.length;
    if (G.press.l) { this.sel = (this.sel + n - 1) % n; sfx('move'); }
    if (G.press.r) { this.sel = (this.sel + 1) % n; sfx('move'); }
    let confirm = (G.inp.j && !G.tap && G.press.a) || G.press.start;
    if (G.tap) {
      for (let i = 0; i < n; i++) {
        if (G.tap.x >= this.cardX(i) && G.tap.x < this.cardX(i) + 72 && G.tap.y > 20 && G.tap.y < 130) {
          if (this.sel === i) confirm = true; else { this.sel = i; sfx('move'); }
        }
      }
      if (G.tap.y >= 130) confirm = true;
    }
    if (confirm && this.t > 0.3) { this.picked = this.sel; sfx('select'); sfx('frenzy'); }
  },
  draw(ctx) {
    R(ctx, 0, 0, VW, VH, '#0a0818');
    drawText(ctx, EPISODE.selectTitle, VW / 2, 6, '#ffffff', { align: 'center' });
    drawText(ctx, '(IN HIS MIND)', VW / 2, 16, '#6b7190', { align: 'center' });
    EPISODE.heroes.forEach((h, i) => {
      const x = this.cardX(i), on = i === this.sel;
      const flash = this.picked === i && ((this.pt * 16) | 0) % 2 === 0;
      box(ctx, x, 27, 72, 100, flash ? '#f2c230' : (on ? '#1d1a3a' : '#121027'), on ? '#f2c230' : '#2a2850');
      const spr = G.heroSprites[h.id];
      const fr = on ? ['run0', 'run1', 'run2', 'run3'][((this.t * 9) | 0) % 4] : 'idle0';
      ctx.globalAlpha = on ? 1 : 0.55;
      ctx.drawImage(spr.r[fr], x + 12, 30, 48, 72);
      ctx.globalAlpha = 1;
      drawText(ctx, h.short, x + 36, 106, on ? '#ffffff' : '#6b7190', { align: 'center' });
      const hw = h.hp * 8 - 1;
      for (let k = 0; k < h.hp; k++) ctx.drawImage(SPR.heart, x + 36 - (hw >> 1) + k * 8, 117);
    });
    const h = EPISODE.heroes[this.sel];
    drawText(ctx, h.name + ' - ' + h.perk, VW / 2, 132, '#f2c230', { align: 'center' });
    drawText(ctx, h.tag, VW / 2, 142, '#b9c6ea', { align: 'center' });
    if ((this.t * 2) % 2 < 1.3) drawText(ctx, '< >  CHOOSE     A  GO', VW / 2, 151, '#6b7190', { align: 'center' });
  },
};

