// ---------------------------------------------------------------------------
// After the last level: he comes to at the desk, Mom opens the door, the paper
// sorts what is real from what he made up, and the file is closed.
// ---------------------------------------------------------------------------
const DEN_END = {
  img: 'scene_basement', screen: [[204, 126], [245, 120], [237, 194], [196, 197]], window: null, gap: [363, 81, 57, 3], mug: [257, 201], lava: [335, 151, 15, 31], led: [312, 174],
  eye: [165, 143, 7, 9], hat: [130, 98, 46, 36], hands: [134, 198, 46, 20], strings: [[24, 75, 74, 62, 8], [74, 62, 126, 56, 7], [44, 92, 104, 106, 9], [150, 88, 214, 84, 7]],
};
const DEN_MOM = Object.assign({}, DEN_END, { img: 'scene_basement_mom' });
const WHO_COL = { HIM: GREEN, MOM: AMBER, DOOR: '#c3e2ff', MARMOT: '#dda36a', CORN: '#d4d873' };       // anyone else speaks in paper white

function EndingScene() {}
EndingScene.prototype.enter = function () {
  const b = EPISODE.boss, th = b && THEMES[b.theme];
  this.t = 0; this.i = -1; this.lt = 0; this.mom = 0; this.open = false; this.go = false; this.waited = 0; this.lines = EPISODE.ending || [];
  const m = this.lines.findIndex((d) => d.who === 'MOM');
  // A boss that came apart (marmots, corn) is still in the room for the first lines. He only comes to when Mom calls.
  this.room = b && th && th.arena && b.reveal && b.reveal !== 'basement' && Assets.meta('reveal_' + b.reveal) ? b : null;
  this.momAt = m < 0 ? this.lines.length : m; this.woke = this.room ? -1 : 0;
  Assets.need(['scene_basement', 'scene_basement_mom', 'faces', 'scene_news', 'scene_file', 'boss_door'].concat(this.room ? [th.arena, 'reveal_' + b.reveal, 'hero_' + G.hero.id] : []));
  playSong('ending'); ambience(this.room ? (b.amb || null) : 'basement');
  Post.set({ bloom: this.room ? 0.2 : 0.4, vignette: 0.34 });
};
EndingScene.prototype.next = function () {
  this.i++; this.lt = 0;
  const d = this.lines[this.i];
  if (!d) { setScene('reality', new RealityScene()); flash('#fff4dc', 1, 0.7); return; }
  if (this.room && this.i >= this.momAt) { this.room = null; this.woke = this.t; ambience('basement'); uiSfx('tubeoff'); Post.set({ bloom: 0.4, vignette: 0.34 }); Post.glitch(0.8, 0.25); }
  if (d.who === 'MOM' && !this.open) { this.open = true; uiSfx('door'); kick(3, 0.2); flash('#ffd9a0', 0.4, 0.25); }
  const text = String(d.text || '');
  this.typer = new Typer(uiSay(text, 'body', 378).join('\n'), 'body', 400, 40, d.who === 'MOM' ? 'typeLow' : 'type');
  this.hold = Math.max(text.length * 0.052 + 1.1, say('end' + this.i) + 0.35) + (this.i === this.lines.length - 1 ? 0.9 : 0);      // the last word gets a longer beat
};
EndingScene.prototype.update = function (dt) {
  if (!uiReady(this, ['scene_basement'].concat(this.room ? [THEMES[this.room.theme].arena, 'reveal_' + this.room.reveal] : []))) return;
  this.t += dt;
  if (this.open) this.mom = Math.min(1, this.mom + dt / 0.22);
  if (G.press.start && this.t > 0.3) { this.i = this.lines.length; this.next(); return; }
  if (this.i < 0) { if (this.t > 0.8 || (G.press.a && this.t > 0.3)) this.next(); return; }
  this.lt += dt;
  this.typer.update(dt);
  if (G.press.a && this.lt > 0.1) { if (this.typer.done() || this.lt > 0.6) this.next(); else this.typer.finish(); } else if (this.typer.done() && this.lt > this.hold) this.next();
};
// The room where it ended, close up: him on the left, and what was inside the coat on the right.
EndingScene.prototype.drawRoom = function (g) {
  const th = THEMES[this.room.theme], t = this.t, Z = 2, cx = 236, cy = 204, X = (x) => (x - cx) * Z + 240, Y = (y) => (y - cy) * Z + 150;
  g.save(); g.translate(X(0), Y(0)); g.scale(Z, Z);
  if (!drawImg(g, th.arena, 0, 0)) R(g, 0, 0, W, H, '#0b0a14');
  if (th.back) th.back(g, 0, t);
  g.globalAlpha = 0.45; R(g, 166, 254, 52, 3, '#000000'); R(g, 238, 254, 104, 3, '#000000'); g.globalAlpha = 1;
  drawSpr(g, 'reveal_' + this.room.reveal, 'idle', t, 290, 257);
  drawSpr(g, 'hero_' + G.hero.id, 'idle', t, 192, 257);
  g.restore();
  Light.begin(th.ambient || '#8a8aa8');
  (th.lights || []).forEach((l) => Light.point(X(l.x), Y(l.y), l.r * Z, l.col, l.p));
  Light.point(X(288), Y(226), 170, '#c9b8a0', 0.6); Light.point(X(192), Y(226), 120, '#c8d0ec', 0.7);
  Light.end(g);
};
EndingScene.prototype.draw = function (g) {
  const t = this.t;
  R(g, 0, 0, W, H, '#05050a');
  if (!this.go) return;
  g.save(); g.translate(shakeX(), shakeY());
  if (this.room) this.drawRoom(g);
  else {
    drawDen(g, denPlaces(this.mom > 0.5 ? DEN_MOM : DEN_END), t + 40, 1, { still: true, mom: this.mom });
    if (this.mom > 0 && this.mom < 1) { g.globalAlpha = Math.sin(this.mom * Math.PI) * 0.6; R(g, -12, -12, W + 24, H + 24, '#ffcf8a'); g.globalAlpha = 1; }
    const wake = clamp((t - this.woke) / 0.5, 0, 1);                // his eyes open
    if (wake < 1) { const lid = Math.round((1 - ease(wake)) * 160); R(g, -12, -12, W + 24, lid + 12, '#04040a'); R(g, -12, H - lid, W + 24, lid + 12, '#04040a'); }
  }
  g.restore();
  const d = this.lines[this.i];
  if (d) this.drawLine(g, d);
};
// Name plate on the edge of the strip, portrait on the speaker's side of the room, two short rows at most.
EndingScene.prototype.drawLine = function (g, d) {
  const who = String(d.who || 'HIM'), mom = who === 'MOM', right = who !== 'HIM', col = WHO_COL[who] || PAPER, y = 257, k = uiOut(this.lt / 0.14);
  g.globalAlpha = 0.93; R(g, 0, y, W, H - y, '#07060d'); g.globalAlpha = 1; R(g, 0, y, Math.round(W * k), 2, col);
  const pic = uiFace(g, right ? W - 70 : 22, Math.round(lerp(y + 24, y + 6, k)), 48, d.face || (mom ? 'mom' : 'neutral'), this.lt, who), tx = right ? 22 : (pic ? 82 : 22), bx = [tx - 4, y + 8, 390, 46];
  const w = txtW(who, 'ui', 1) + 12;
  R(g, tx + 2, y - 5, w, 14, '#04040a'); R(g, tx, y - 7, w, 14, col); uiTxt(g, [tx, y - 7, w, 14], who, tx + 6, y - 5, 'ui', '#0b0a14', { sp: 1 });
  const n = this.typer.lines.length, ty = y + (n > 1 ? 14 : 22);
  if (UI_LOG.on) this.typer.lines.forEach((l, q) => uiLogText(l, tx, ty + q * 19, txtW(l, 'body'), 'body', bx));
  this.typer.draw(g, tx, ty, '#fff8ea', { lh: 19 });
  if (this.typer.done() && mod(this.t, 0.7) < 0.45) keycap(g, 'A', right ? W - 92 : W - 26, H - 24);
};

// ---- the paper: the only calm, bright place in the game --------------------------------------
// Ink prompts: the usual keycaps, but dark words for a light page.
function uiInkPrompt(g, list, x, y) {
  let w = 0;
  list.forEach((q) => { w += (q[0] === '<>' ? 30 : 16) + 5 + txtW(q[1], 'ui') + 12; });
  let px = Math.round(x - w + 12);
  list.forEach((q) => { px += keycap(g, q[0], px, y) + 5; px += txt(g, q[1], px, y + 3, 'ui', UI_INK) + 12; });
}
function RealityScene() {}
RealityScene.prototype.enter = function () {
  this.t = 0; this.go = false; this.waited = 0; this.lay = null;
  Assets.need(['scene_news', 'scene_file', epArt(EPISODE)]);
  playSong('reality'); ambience(null);
  Post.set({ bloom: 0.12, vignette: 0.25, scan: 0.04, grain: 0.006, sat: 1 });
};
// Two columns of unequal width, set so that both end at about the same height and the page always holds:
// first the gaps close up, then the footer, and the type stays the same size.
RealityScene.prototype.layout = function () {
  const rl = EPISODE.reality, p = uiRect('scene_news', ['page', 'paper'], [12, 10, 362, 300]), x = p[0] + 12, w = p[2] - 26, top = p[1] + 36, mid = 16, headW = txtW('WHAT HE MADE UP', 'ui') + 14;
  const wrap = (list, cw) => (list || []).map((s) => wrapTxt(s, 'ui', cw - 11)), rows = (l) => l.reduce((a, q) => a + q.length, 0);
  let best = null;
  for (let lw = 140; w - mid - lw >= headW; lw += 2) {
    const a = wrap(rl.real, lw), b = wrap(rl.fake, w - mid - lw), n = Math.max(rows(a) + a.length * 0.4, rows(b) + b.length * 0.4), sc = n * 10 + Math.abs(rows(a) - rows(b)) + Math.abs(lw - 176) * 0.05;
    if (!best || sc < best.sc) best = { sc: sc, lw: lw, rw: w - mid - lw, a: a, b: b };
  }
  const L = Object.assign(best, { x: x, w: w, top: top, p: p, mid: mid, open: wrapTxt(rl.open || '', 'ui', w - 74) });
  for (L.lh = 13; L.lh >= 12; L.lh--) {
    const foot = L.open.length * L.lh + 24;
    L.footY = p[1] + p[3] - 8 - foot;
    L.gap = Math.min(10, Math.floor((L.footY - 7 - (top + 23) - Math.max(rows(L.a), rows(L.b)) * L.lh) / Math.max(1, L.a.length - 1)));
    if (L.gap >= 3) break;
  }
  L.lh = Math.max(12, L.lh); L.gap = Math.max(1, L.gap);
  return L;
};
RealityScene.prototype.update = function (dt) {
  if (!uiReady(this, ['scene_news'])) return;
  this.t += dt;
  if ((G.press.a || G.press.start) && this.t > 0.6) { uiSfx('paper'); setScene('results', new ResultsScene()); }
};
RealityScene.prototype.draw = function (g) {
  const t = this.t;
  if (!drawImg(g, 'scene_news', 0, 0)) R(g, 0, 0, W, H, '#d9cdb4');
  if (!this.lay) this.lay = this.layout();
  const L = this.lay, p = L.p, x = L.x, box = [p[0] + 6, p[1], p[2] - 12, p[3] - 4], ink = '#1c2230', soft = '#5a5f70', a = (d) => clamp((t - d) / 0.25, 0, 1);
  if (!Assets.rect('scene_news', 'page')) { R(g, p[0], p[1], p[2], p[3], '#efeae0'); R(g, x, p[1] + 26, L.w, 2, ink); }
  denSteam(g, 442, 46, t);
  g.globalAlpha = a(0.05);
  uiTxt(g, box, niceDate(EPISODE), x, p[1] + 10, 'ui', soft);
  uiTxt(g, box, 'EPISODE ' + pad3(EPISODE.number), x + L.w, p[1] + 10, 'ui', soft, { align: 'r' });
  R(g, x + L.lw + (L.mid >> 1), L.top, 1, Math.round((L.footY - L.top - 7) * uiOut((t - 0.1) / 0.4)), '#b9b3a6');
  [['WHAT IS REAL', x, L.lw, UI_BLUE, L.a, 0.12], ['WHAT HE MADE UP', x + L.lw + L.mid, L.rw, '#a81b2c', L.b, 0.36]].forEach((c) => {
    g.globalAlpha = a(c[5]);
    R(g, c[1], L.top, Math.round(c[2] * uiOut((t - c[5]) / 0.25)), 16, c[3]);
    uiTxt(g, [c[1], L.top, c[2], 16], c[0], c[1] + 6, L.top + 3, 'ui', '#fffaf0', { sp: c[2] > 150 ? 1 : 0 });
    let y = L.top + 23;
    c[4].forEach((ls, i) => {
      g.globalAlpha = a(c[5] + 0.08 + i * 0.07);
      R(g, c[1], y + 3, 4, 4, c[3]);
      uiPara(g, [c[1] - 2, L.top + 18, c[2] + 6, L.footY - L.top - 20], ls, c[1] + 11, y, 'ui', ink, { lh: L.lh });
      y += ls.length * L.lh + L.gap;
    });
  });
  g.globalAlpha = a(0.7);
  R(g, x, L.footY, L.w, 1, ink);
  uiTxt(g, box, 'STILL UNKNOWN', x, L.footY + 6, 'ui', soft, { sp: 1 });
  uiPara(g, [x - 2, L.footY + 16, L.w - 66, p[1] + p[3] - L.footY - 16], L.open, x, L.footY + 20, 'ui', ink, { lh: L.lh });
  g.globalAlpha = a(0.8);
  uiInkPrompt(g, [['A', 'NEXT']], x + L.w, p[1] + p[3] - 30);
  g.globalAlpha = 1;
};

// ---- the file ----------------------------------------------------------------------------------
function rankFor(run) {
  const got = hasFacts(EPISODE) ? foundCount() : run.clues, tot = hasFacts(EPISODE) ? EPISODE.facts.length : run.cluesTotal;
  const pct = tot ? (got / tot) * 100 : 0;
  for (let i = 0; i < EPISODE.ranks.length; i++) if (pct < EPISODE.ranks[i].max) return EPISODE.ranks[i].name;
  return EPISODE.ranks[EPISODE.ranks.length - 1].name;
}
function shareText(run) {
  return 'DOOMSCROLLER #' + pad3(EPISODE.number) + ' | ' + run.score + ' PTS | ' + fmtTime(run.time) + ' | ' + run.clues + '/' + run.cluesTotal +
    (hasFacts(EPISODE) ? ' FACTS | ' : ' CLUES | ') + run.deaths + ' WIPEOUT' + (run.deaths === 1 ? '' : 'S') + ' | ' + rankFor(run);
}

function ResultsScene() {}
ResultsScene.prototype.enter = function () {
  this.t = 0; this.stars = 0; this.rated = myRating(EPISODE.number); this.cues = {};
  if (hasFacts(EPISODE)) { G.run.clues = foundCount(); G.run.cluesTotal = EPISODE.facts.length; }
  Assets.need(['scene_file', 'scene_wall', 'hud']);
  this.rank = rankFor(G.run); saveBest(EPISODE, G.run, this.rank);
  refreshEpisodeList();                                              // the list on the page shows the new best at once
  const copy = document.getElementById('ds-copy');
  if (copy) copy.textContent = 'Copy';                               // a new result line, not copied yet
  // the title gets two rows at most: closer letters first, a smaller face last
  this.face = [['body', 0], ['body', -1], ['ui', 1]].find((f) => uiWrap(EPISODE.title, f[0], 216, f[1]).length < 3) || ['ui', 0];
  this.title = uiWrap(EPISODE.title, this.face[0], 216, this.face[1]);
  this.stamp = uiStampArt(this.rank, '#b3142a', uiStampFont(this.rank), -0.055);
  ambience('basement');                                             // the calm song from the paper plays on
  Post.set({ bloom: 0.12, vignette: 0.25 });
  if (window.__dsDone) window.__dsDone(shareText(G.run));
};
ResultsScene.prototype.sheet = function () { return uiRect('scene_file', ['sheet', 'paper'], [106, 27, 224, 262]); };
ResultsScene.prototype.starBox = function () { const p = this.sheet(); return [Math.round(p[0] + p[2] / 2 - 88), p[1] + p[3] - 59]; };        // five stars, 36 px apart
ResultsScene.prototype.update = function (dt) {
  this.t += dt;
  [0.25, 0.45, 0.6, 0.75, 0.9].forEach((at, i) => uiCue(this, 'row' + i, at, () => sfx('type')));
  uiCue(this, 'stamp', 1.15, () => { sfx('stamp'); kick(6, 0.22); });
  if (this.t > 1.3 && !this.rated) {                                 // left and right pick one to five stars; A sends them and moves on
    this.pop = Math.max(0, (this.pop || 0) - dt / 0.16);
    if (G.press.r && this.stars < 5) { this.stars++; this.pop = 1; uiSfx('star', { rate: 0.8 + this.stars * 0.1 }); }
    if (G.press.l && this.stars > 1) { this.stars--; sfx('move'); }
    const b = this.starBox();
    if (G.tap && G.tap.y > b[1] - 10 && G.tap.y < b[1] + 52 && G.tap.x > b[0] - 14 && G.tap.x < b[0] + 190) { this.stars = clamp(Math.floor((G.tap.x - b[0] + 2) / 36) + 1, 1, 5); this.pop = 1; uiSfx('star', { rate: 0.8 + this.stars * 0.1 }); return; }
  }
  if (G.press.a && this.t > 1.2) {
    if (!this.rated && this.stars > 0) { submitRating(EPISODE.number, this.stars); this.rated = this.stars; showRated(this.stars); }
    sfx('select'); setScene('board', BoardScene);
  }
};
ResultsScene.prototype.draw = function (g) {
  const t = this.t, r = G.run, p = this.sheet(), x = p[0] + 13, x1 = p[0] + p[2] - 13, box = [p[0] + 4, p[1] + 4, p[2] - 8, p[3] - 8], ink = UI_INK, soft = '#6d5f48';
  g.save(); g.translate(shakeX(), shakeY());
  if (!drawImg(g, 'scene_file', 0, 0)) { R(g, -12, -12, W + 24, H + 24, '#1d1310'); R(g, p[0], p[1], p[2], p[3], '#e9dcc0'); }
  glow(g, 40, 24, 120, '#ffb347', REDUCED ? 0.12 : 0.1 + 0.03 * uiFlick(t, 9));
  const n = this.title.length, lh = fontLh(this.face[0]), air = n > 1 ? 0 : 6;
  uiTxt(g, box, 'FILE ' + pad3(EPISODE.number), x, p[1] + 11, 'ui', soft); uiTxt(g, box, niceDate(EPISODE).toUpperCase(), x1, p[1] + 11, 'ui', soft, { align: 'r' });
  this.title.forEach((l, i) => uiTxt(g, box, l, p[0] + p[2] / 2, p[1] + 29 + air + i * lh, this.face[0], ink, { align: 'c', sp: this.face[1] }));
  let y = p[1] + 31 + air * 2 + n * lh;
  R(g, x, y, x1 - x, 2, ink); y += 8;
  const cnt = clamp((t - 0.25) / 0.7, 0, 1), sc = String(Math.round(r.score * ease(cnt)));
  if (t > 0.25) { uiTxt(g, box, 'SCORE', x, y + 13, 'ui', soft, { sp: 1 }); uiTxt(g, box, sc, x1, y, uiFit(String(r.score), 140, ['big', 'head']), ink, { align: 'r' }); }
  y += 31;
  [['TIME', fmtTime(r.time)], [hasFacts(EPISODE) ? 'FACTS' : 'CLUES', r.clues + ' OF ' + r.cluesTotal], ['WIPEOUTS', String(r.deaths)], ['DEBUNKED', String(r.kos)]].forEach((q, i) => {
    if (t < 0.45 + i * 0.15) return;
    const a = txtW(q[0], 'ui'), b = txtW(q[1], 'ui'), yy = y + i * 14;
    uiTxt(g, box, q[0], x, yy, 'ui', soft); uiTxt(g, box, q[1], x1, yy, 'ui', ink, { align: 'r' });
    for (let k = x + a + 6; k < x1 - b - 5; k += 4) R(g, k, yy + 8, 1, 1, '#a8987a');
  });
  // the stamp has the space between the last row and the stars to itself
  const b = this.starBox(), cy = Math.round((y + 52 + b[1]) / 2), sx = Math.round(p[0] + p[2] / 2);
  if (t > 1.15) uiStampHit(g, this.stamp, sx, cy, t - 1.15);
  if (UI_LOG.on && t > 1.3) {
    const log = (s, x0, y0, w, h) => UI_LOG.list.push({ scene: 'results', ep: EPISODE.number, s: s, x0: x0, y0: y0, x1: x0 + w, y1: y0 + h, box: [p[0] - 4, p[1], p[2] + 8, p[3]], alone: true });
    log('stamp: ' + this.rank, sx - (this.stamp.width >> 1), cy - (this.stamp.height >> 1), this.stamp.width, this.stamp.height); log('stars', b[0], b[1] + 2, 176, 28);
  }
  if (t > 1.3) {
    const hot = !this.rated, n = this.rated || this.stars;
    for (let k = 0; k < 5; k++) uiBigStar(g, b[0] + k * 36, b[1], k < n, k === n - 1 ? this.pop || 0 : 0);
    uiTxt(g, box, hot ? (this.stars ? this.stars + ' OF 5' : 'RATE IT') : 'YOU RATED IT', p[0] + p[2] / 2, b[1] + 37, 'ui', soft, { align: 'c' });
    if (hot && !this.stars && mod(t, 0.8) < 0.5) { for (let k = 0; k < 4; k++) { R(g, b[0] - 14 + k, b[1] + 16 - k, 1, 1 + k * 2, UI_MARK); R(g, b[0] + 189 - k, b[1] + 16 - k, 1, 1 + k * 2, UI_MARK); } }
  }
  g.restore();
  if (t > 1.3) {                                                    // on the dark wood, clear of the paper
    g.globalAlpha = clamp((t - 1.3) / 0.2, 0, 1);
    if (!this.rated) prompts(g, [['<>', 'STARS']], W - 8, H - 42, 'r');
    prompts(g, [['A', this.rated ? 'THE WALL' : (this.stars ? 'SEND' : 'THE WALL')]], W - 8, H - 22, 'r');
    g.globalAlpha = 1;
  }
};
