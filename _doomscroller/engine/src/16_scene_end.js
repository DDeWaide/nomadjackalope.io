// ---------------------------------------------------------------------------
// Ending: the reveal dialogue, Mom, the reality check, and the results card.
// ---------------------------------------------------------------------------

function EndingScene() {}
EndingScene.prototype.enter = function () {
  this.i = 0; this.t = 0; this.hold = 0;
  this.layer = EPISODE.boss ? renderLevelLayer(buildLevel({ theme: EPISODE.boss.theme, chunks: ['arena'] }), EPISODE.boss.theme) : null;
  this.load();
  playSong('ending');
};
EndingScene.prototype.load = function () {
  const d = EPISODE.ending[this.i];
  this.typer = new Typer(d.text, 36, 34, d.who === 'MOM' ? 'blipLow' : 'blip');
  this.hold = 0;
};
EndingScene.prototype.update = function (dt) {
  this.t += dt;
  if (!this.typer.update(dt)) this.hold += dt;
  let next = this.hold > 3.0;
  if (G.press.a && this.t > 0.3) { if (!this.typer.done()) this.typer.finish(); else next = true; }
  if (next) {
    this.i++;
    if (this.i >= EPISODE.ending.length) { setScene('reality', new RealityScene()); return; }
    this.load();
  }
};
EndingScene.prototype.draw = function (ctx) {
  const d = EPISODE.ending[this.i];
  const basement = !EPISODE.boss || d.who === 'MOM' || (this.i > 0 && EPISODE.ending[this.i - 1].who === 'MOM');
  if (basement) {
    drawBasement(ctx, this.t, { strings: 8, mom: d.who === 'MOM' || !!EPISODE.boss, clock: '4:00' });
  } else {
    BG[EPISODE.boss.theme].draw(ctx, 0, G.t);
    ctx.drawImage(this.layer, 0, 0);
    drawPile(ctx, 196, 128);
    const img = SPR.reveal[EPISODE.boss.reveal];
    for (let k = 0; k < 3; k++) {
      const yawn = d.who === EPISODE.boss.revealWho && k === 1 ? Math.round(Math.sin(this.t * 3) * 1.5) : 0;
      ctx.drawImage(img, 122 + k * 20, 115 + yawn);
    }
    ctx.drawImage(G.heroSpr.r[((this.t * 2) | 0) % 2 ? 'idle1' : 'idle0'], 60, 104);
  }
  const w = EPISODE.cast[d.who];
  const by = basement ? 120 : 10;                  // keep the characters in view
  box(ctx, 4, by, 232, 36, '#07060c', w[1]);
  box(ctx, 10, by - 5, textWidth(w[0]) + 8, 11, w[1]);
  drawText(ctx, w[0], 14, by - 3, '#07060c');
  this.typer.draw(ctx, 12, by + 11, '#ffffff');
  if (this.typer.done() && ((this.t * 3) | 0) % 2) drawText(ctx, 'A', 226, by + 26, w[1]);
};

function RealityScene() {}
RealityScene.prototype.enter = function () {
  this.p = 0; this.t = 0;
  this.pages = EPISODE.reality.pages.slice();
  if (hasFacts(EPISODE)) {                              // first: how much of the record he actually dug up
    const items = ['YOU UNCOVERED ' + foundCount() + ' OF ' + EPISODE.facts.length + ' FACTS.'];
    EPISODE.stages.forEach((s) => {
      const fs = s.facts || [];
      if (fs.length) items.push(s.name + ': ' + fs.filter((k) => factFound(k)).length + '/' + fs.length);
    });
    items.push('ALL OF THEM, WITH SOURCES, ARE UNDER THE SCREEN.');
    this.pages.unshift({ label: 'FACTS YOU UNCOVERED', color: '#7ed957', items: items });
  }
};
RealityScene.prototype.update = function (dt) {
  this.t += dt;
  if (G.press.a && this.t > 0.7) {
    sfx('move'); this.p++; this.t = 0;
    if (this.p >= this.pages.length) setScene('results', new ResultsScene());
  }
};
RealityScene.prototype.draw = function (ctx) {
  const rl = EPISODE.reality, pg = this.pages[Math.min(this.p, this.pages.length - 1)];
  R(ctx, 0, 0, VW, VH, '#f4f1e8');
  R(ctx, 0, 0, VW, 26, '#101426');
  drawText(ctx, rl.header, 8, 5, '#ffffff');
  drawText(ctx, rl.asOf, 8, 15, '#b9c6ea');
  box(ctx, 8, 32, textWidth(pg.label) + 8, 11, pg.color);
  drawText(ctx, pg.label, 12, 34, '#101426');
  let y = 50;
  pg.items.forEach((it) => {
    R(ctx, 10, y + 2, 3, 3, '#101426');
    const lines = wrapText(it, 35);
    drawTextBlock(ctx, lines, 18, y, '#101426');
    y += lines.length * 9 + 6;
  });
  R(ctx, 0, 144, VW, 16, '#101426');
  drawText(ctx, (this.p + 1) + '/' + this.pages.length, 8, 149, '#b9c6ea');
  if (this.t > 0.7 && ((this.t * 2) | 0) % 2 === 0) drawText(ctx, 'A: NEXT', VW - 8, 149, '#ffffff', { align: 'right' });
};

function rankFor(run) {
  const got = hasFacts(EPISODE) ? foundCount() : run.clues, tot = hasFacts(EPISODE) ? EPISODE.facts.length : run.cluesTotal;
  const pct = tot ? (got / tot) * 100 : 0;
  for (let i = 0; i < EPISODE.ranks.length; i++) if (pct < EPISODE.ranks[i].max) return EPISODE.ranks[i].name;
  return EPISODE.ranks[EPISODE.ranks.length - 1].name;
}
function shareText(run) {
  return EPISODE.brand + ' #' + pad3(EPISODE.number) + ' | ' + run.score + ' PTS | ' + fmtTime(run.time) + ' | ' + run.clues + '/' + run.cluesTotal +
    (hasFacts(EPISODE) ? ' FACTS | ' : ' CLUES | ') + run.deaths + ' WIPEOUT' + (run.deaths === 1 ? '' : 'S') + ' | ' + rankFor(run);
}

function ResultsScene() {}
ResultsScene.prototype.enter = function () {
  this.t = 0; this.stars = 0; this.rated = myRating(EPISODE.number);
  if (hasFacts(EPISODE)) { G.run.clues = foundCount(); G.run.cluesTotal = EPISODE.facts.length; }
  sfx('exit');
  saveBest(EPISODE, G.run, rankFor(G.run));
  if (window.__dsDone) window.__dsDone(shareText(G.run));
};
ResultsScene.prototype.update = function (dt) {
  this.t += dt;
  if (this.t > 1.5 && !this.rated) {                    // < > picks 1-5 stars; A sends them and moves on
    if (G.press.r && this.stars < 5) { this.stars++; sfx('move'); }
    if (G.press.l && this.stars > 1) { this.stars--; sfx('move'); }
    if (G.tap && G.tap.y > 107 && G.tap.y < 124) { const k = Math.floor((G.tap.x - 87) / 14) + 1; if (k >= 1 && k <= 5) { this.stars = k; sfx('move'); return; } }
  }
  if (G.press.a && this.t > 1.2) {
    if (!this.rated && this.stars > 0) { submitRating(EPISODE.number, this.stars); this.rated = this.stars; showRated(this.stars); }
    sfx('select'); setScene('board', BoardScene);
  }
};
ResultsScene.prototype.draw = function (ctx) {
  const r = G.run;
  BG.feed.draw(ctx, this.t * 14, this.t);
  dim(ctx, 0.6);
  drawText(ctx, 'EPISODE ' + pad3(EPISODE.number) + ' COMPLETE', VW / 2, 10, '#ffffff', { align: 'center' });
  box(ctx, 36, 21, 168, 76, '#0a0818', '#2a2850');
  const rows = [['SCORE', String(r.score)], ['TIME', fmtTime(r.time)], [hasFacts(EPISODE) ? 'FACTS' : 'CLUES', r.clues + '/' + r.cluesTotal],
    ['WIPEOUTS', String(r.deaths)], ['DEBUNKED', String(r.kos)]];
  rows.forEach((row, i) => {
    if (this.t > 0.3 + i * 0.22) {
      drawText(ctx, row[0], 48, 27 + i * 11, '#b9c6ea');
      drawText(ctx, row[1], 192, 27 + i * 11, i === 0 ? '#ffffff' : '#f2c230', { align: 'right' });
    }
  });
  if (this.t > 1.5) {
    R(ctx, 48, 83, 144, 1, '#2a2850');
    drawText(ctx, rankFor(r), VW / 2, 89, '#ff4d9a', { align: 'center' });
  }
  if (this.t > 1.5) {
    if (this.rated) {
      drawText(ctx, 'YOU RATED IT', VW / 2, 102, '#b9c6ea', { align: 'center' });
      drawStars(ctx, VW / 2 - 15, 113, this.rated, '#6b7190');
    } else {
      drawText(ctx, 'RATE THIS EPISODE', VW / 2, 101, '#b9c6ea', { align: 'center' });
      for (let k = 0; k < 5; k++) drawStar(ctx, 87 + k * 14, 111, k < this.stars ? 2 : 0, '#f2c230', '#6b7190', 2);
      drawText(ctx, '< > PICK STARS', VW / 2, 125, '#6b7190', { align: 'center' });
    }
  }
  drawText(ctx, 'NEW ONE WHEN THE NEWS GETS WEIRD', VW / 2, 136, '#7ed957', { align: 'center' });
  if (this.t > 1.2 && ((this.t * 2) | 0) % 2 === 0) drawText(ctx, this.rated || !this.stars ? 'A: BACK TO THE WALL' : 'A: SEND STARS, BACK TO THE WALL', VW / 2, 147, '#ffffff', { align: 'center' });
};

