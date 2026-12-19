// ---------------------------------------------------------------------------
// Stage intro card and the play scene (stages 1-3 and the boss room).
// ---------------------------------------------------------------------------
// Levels come in modes: 'platform' (the side-scroller), 'feed' and 'deduce'. A boss room
// follows only in episodes that have one; newer episodes are exactly three levels.
function isBossLevel(i) { return !!EPISODE.boss && i >= EPISODE.stages.length; }
const MODE_HINT = { feed: 'PAD: MOVE   B: FLAG SCAMS   CATCH THE TRUTH', deduce: 'PAD: PICK A CARD   A: STRING IT, IN ORDER',
  signal: 'PAD: TUNE   A: LOG IT   B: CUT IT' };
function makeLevelScene(i) {
  const def = EPISODE.stages[i], mode = (def && def.mode) || 'platform';
  if (mode === 'feed') return ['feed', new FeedScene(i)];
  if (mode === 'deduce') return ['deduce', new DeduceScene(i)];
  if (mode === 'signal') return ['signal', new SignalScene(i)];
  return ['play', new PlayScene(i)];
}
function nextLevel(i) {
  if (i + 1 < EPISODE.stages.length || isBossLevel(i + 1)) setScene('stageintro', new StageIntroScene(i + 1));
  else setScene('ending', new EndingScene());
}

function StageIntroScene(i) { this.i = i; }
StageIntroScene.prototype.enter = function () {
  const boss = isBossLevel(this.i);
  this.def = boss ? EPISODE.boss : EPISODE.stages[this.i];
  this.boss = boss; this.t = 0; this.hold = 0;
  this.typer = new Typer(this.def.intro.join('\n'), 36, 30, 'blipLow');
  stopSong();
};
StageIntroScene.prototype.update = function (dt) {
  this.t += dt;
  if (this.t > 0.9) this.typer.update(dt);
  if (this.typer.done()) this.hold += dt;
  if (G.press.a && this.t > 0.4) { if (!this.typer.done()) this.typer.finish(); else this.hold = 99; }
  if (this.hold > 2.2) { const s = makeLevelScene(this.i); setScene(s[0], s[1]); }
};
StageIntroScene.prototype.draw = function (ctx) {
  R(ctx, 0, 0, VW, VH, '#07060c');
  const n = EPISODE.stages.length;
  drawText(ctx, this.boss ? 'FINAL LINK' : 'LINK ' + (this.i + 1) + ' OF ' + n, VW / 2, 22, '#4de3ff', { align: 'center' });
  const name = wrapText(this.def.name, 18);
  name.forEach((l, k) => drawText(ctx, l, VW / 2, 38 + k * 18, '#ffffff', { scale: 2, align: 'center' }));
  const y = 44 + name.length * 18;
  R(ctx, 60, y, 120, 1, '#2a2850');
  const lines = this.typer.lines;
  let left = this.typer.n;
  for (let k = 0; k < lines.length && left > 0; k++) {
    drawText(ctx, lines[k].slice(0, left), VW / 2 - Math.round(textWidth(lines[k]) / 2), y + 12 + k * 11, '#7ed957');
    left -= lines[k].length;
  }
  const hint = !this.boss && (this.def.hint || MODE_HINT[this.def.mode] ||
    (this.def.phys ? 'LOW GRAVITY. HOLD A TO FLOAT HIGHER.' : (this.def.dark ? 'LIGHTS OUT. FOLLOW THE BEAM.' : '')));
  if (hint && this.typer.done()) drawText(ctx, hint, VW / 2, 146, '#f2c230', { align: 'center' });
};

const POOF = { flea: ['#8a5a32', '#c98a5a', '#ffffff'], kernel: ['#fff6dc', '#f2c230', '#ffffff'], germ: ['#7ed957', '#d2ffab'], marmot: ['#c9975a', '#ffffff'], suit: ['#cfd3e6', '#3a3852'], drone: ['#cfd3e6', '#3a3852'],
  pheasant: ['#b5652a', '#2f7a6a', '#f4f1e8'], dust: ['#9aa0ad', '#d8dce4'] };

function PlayScene(i) { this.i = i; }
PlayScene.prototype.enter = function () {
  const boss = isBossLevel(this.i);
  this.isBoss = boss;
  this.def = boss ? { theme: EPISODE.boss.theme, music: EPISODE.boss.music, chunks: ['arena'], slots: {},
    thoughts: [{ at: 0, text: EPISODE.boss.thought }] } : EPISODE.stages[this.i];
  this.bossDef = boss ? EPISODE.boss : null;
  this.lv = buildLevel(this.def);
  this.st = newState(this.lv, G.hero, this.bossDef);
  this.layer = renderLevelLayer(this.lv, this.def.theme);
  this.camX = 0; this.acc = 0; this.time = 0; this.endT = 0; this.toast = null; this.msg = null;
  this.hintT = this.i === 0 ? 8 : 0; this.jingled = false; this.pops = []; this.sq = null; this.card = null;
  this.facts = (!boss && this.def.facts) || [];
  this.lv.factsTotal = this.facts.length; this.lv.factsSeen = 0;
  this.tickT = 0.6;
  G.paused = false;
  this.snapCam();
  playSong(this.def.music);
};
PlayScene.prototype.camTarget = function () {
  const p = this.st.p;
  return Math.max(0, Math.min(this.lv.w * TILE - VW, p.x - 84 + p.face * 10));
};
PlayScene.prototype.snapCam = function () { this.camX = this.camTarget(); };

PlayScene.prototype.onEvent = function (e) {
  const name = e[0], x = e[1], y = e[2];
  switch (name) {
    case 'jump': sfx('jump'); this.sq = { t: 0.12, k: 'jump' }; break;
    case 'stomp': sfx('stomp'); burst(x, y, 6, ['#ffffff', '#f2c230'], 60, 0.3);
      if (this.st.combo > 1) sfx('combo'); break;
    case 'land': sfx('land'); this.sq = { t: 0.12, k: 'land' };
      burst(x - 4, y - 1, 3, ['#cfd3e6', '#8a90b0'], 28, 0.3, 30); burst(x + 4, y - 1, 3, ['#cfd3e6', '#8a90b0'], 28, 0.3, 30); break;
    case 'step': if (!REDUCED) burst(x, y - 1, 2, ['#8a90b0', '#cfd3e6'], 14, 0.25, 0); break;
    case 'spring': sfx('spring'); this.sq = { t: 0.12, k: 'jump' }; burst(x, y, 6, ['#ffffff', '#e02f3f'], 50, 0.3); break;
    case 'thud': sfx('bump'); break;
    case 'box': sfx('bump'); sfx('box'); burst(x, y, 6, ['#f2c230', '#ffffff'], 50, 0.35);
      if (e[3] > 0) {
        this.pops.push({ x: x, y: y - 12, t: 0, text: BOX_WORDS[(e[3] - 1) % BOX_WORDS.length], col: '#ffffff' });
        this.pops.push({ x: x, y: y - 2, t: 0, text: '200', col: '#f2c230' });
      } break;
    case 'boxheal': sfx('cocoa'); break;
    case 'score': this.pops.push({ x: x, y: y, t: 0, text: e[3], col: '#f2c230' }); break;
    case 'hurt': sfx('hurt'); G.shake = 0.3; burst(x, y - 10, 8, ['#e02f3f', '#ffffff'], 70, 0.4); break;
    case 'die': sfx('die'); G.shake = 0.6; burst(x, y - 10, 22, ['#e02f3f', '#ffffff', '#f2c230'], 110, 0.9);
      this.msg = { text: 'WIPEOUT. THAT IS WHAT THEY WANT.', t: 2.2 }; break;
    case 'fall': sfx('fall'); G.shake = 0.2; break;
    case 'clue': sfx('clue'); burst(x, y, 5, this.lv.clueArt === 'ice' ? ['#9fe8ff', '#ffffff'] : ['#e02f3f', '#ff9a9a'], 40, 0.3, 0);
      this.checkFacts(); break;
    case 'cocoa': sfx('cocoa'); burst(x, y, 10, ['#ffffff', '#7a4a2a'], 50, 0.5, 0); break;
    case 'frenzy': sfx('frenzy'); this.msg = { text: "IT'S ALL CONNECTED!", t: 1.8 }; Sound.rate = 1.2; break;
    case 'frenzyEnd': Sound.rate = 1; break;
    case 'toss': sfx('toss'); break;
    case 'poof': sfx('poof');
      burst(x, y, 10, POOF[e[3]] || POOF.suit, 70, 0.45); break;
    case 'hit': sfx('hit'); break;
    case 'tick': sfx('tick'); burst(x, y, 3, ['#f4f1e8'], 30, 0.2); break;
    case 'checkpoint': sfx('checkpoint'); burst(x, y - 20, 12, ['#7ed957', '#ffffff'], 60, 0.6, 0);
      this.msg = { text: 'PROGRESS PINNED', t: 1.6 }; break;
    case 'crumble': sfx('crumble'); break;
    case 'drop': sfx('drop'); break;
    case 'spray': sfx('spray'); break;
    case 'thought': this.toast = { typer: new Typer(e[3], 31, 44, 'blip'), life: 0 }; break;
    case 'exit': sfx('exit'); break;
    case 'deflect': sfx('tick'); burst(x, y, 3, ['#f4f1e8'], 30, 0.2);
      if (!this.msg) this.msg = { text: 'NO EFFECT. WAIT FOR THE BAR TO SLIP.', t: 1.4 }; break;
    case 'dizzy': sfx('drop'); this.msg = { text: 'NOW!', t: 0.9 }; break;
    case 'bosshit': sfx('bosshit'); G.shake = 0.25; burst(x, y, 8, ['#ffffff', '#c9a86a'], 80, 0.4); break;
    case 'bossdown': sfx('bossdown'); G.shake = 1.2; stopSong(); burst(x, y, 30, ['#c9a86a', '#ffffff', '#3a2a22'], 130, 1.0); break;
    case 'bossjump': sfx('bossjump'); break;
    case 'quake': sfx('quake'); G.shake = 0.5; burst(x, y, 10, ['#7a2a3a', '#ffffff'], 80, 0.4); break;
    case 'bubble': sfx('bubble'); break;
    case 'summon': sfx('summon'); break;
    default: break;
  }
};

// Clues shake the level's facts loose: the first at a quarter of the clues, the last at about two thirds.
PlayScene.prototype.checkFacts = function () {
  const F = this.facts.length, N = this.lv.cluesTotal;
  if (!F || this.card) return;
  const k = this.lv.factsSeen;
  if (k >= F) return;
  const need = Math.max(1, Math.ceil(N * (0.25 + (F > 1 ? 0.4 * k / (F - 1) : 0))));
  if (this.st.clues >= need) { this.lv.factsSeen++; this.card = uncoverFact(this.facts[k]); }
};

PlayScene.prototype.finish = function () {
  const r = G.run, st = this.st;
  r.clues += st.clues; r.cluesTotal += this.lv.cluesTotal; r.deaths += st.deaths; r.kos += st.kos;
  r.hits += st.hits; r.time += this.time; r.score += st.score;
  if (this.isBoss) setScene('ending', new EndingScene());
  else nextLevel(this.i);
};

PlayScene.prototype.update = function (dt) {
  if (this.st) { const want = this.st.p.frenzy > 0 ? 1.2 : 1; if (Sound.rate !== want) Sound.rate = want; }
  const st = this.st;
  if (this.card) { if (!this.card.update(dt)) { this.card = null; this.checkFacts(); } return; }
  if (G.press.start && !st.done) { G.paused = !G.paused; sfx('move'); }
  if (G.paused) return;
  this.acc = Math.min(this.acc + dt, 0.1);
  while (this.acc >= PHYS.dt - 1e-9) {
    this.acc -= PHYS.dt;
    stepWorld(this.lv, st, G.inp, this.bossDef);
    for (let i = 0; i < st.ev.length; i++) this.onEvent(st.ev[i]);
    st.ev.length = 0;
    if (!st.done) this.time += PHYS.dt;
  }
  const tgt = this.camTarget();
  this.camX += (tgt - this.camX) * Math.min(1, dt * 7);
  if (this.def.dark && !st.done && st.p.dead <= 0) {       // in the dark his counter ticks faster near a clue
    this.tickT -= dt;
    if (this.tickT <= 0) {
      let near = 1e9;
      for (let k = 0; k < this.lv.pickups.length; k++) {
        const q = this.lv.pickups[k];
        if (!st.taken[k] && q.type === 'clue') near = Math.min(near, Math.hypot(q.x - st.p.x, q.y - (st.p.y - 10)));
      }
      sfx('geiger');
      this.tickT = (near > 150 ? 1.1 : 0.07 + (near / 150) * 0.6) * (0.75 + ((G.t * 997) % 1) * 0.5);
    }
  }
  stepParticles(dt);
  if (this.sq) { this.sq.t -= dt; if (this.sq.t <= 0) this.sq = null; }
  for (let i = 0; i < this.pops.length; i++) this.pops[i].t += dt;
  this.pops = this.pops.filter((q) => q.t < 0.9);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt);
  if (this.hintT > 0) this.hintT -= dt;
  if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
  if (this.toast) {
    const tp = this.toast;
    if (!tp.typer.update(dt)) { tp.life += dt; if (tp.life > 2.8) this.toast = null; }
  }
  if (st.done) {
    this.endT += dt;
    if (this.isBoss) { if (this.endT > 3.4) this.finish(); }
    else {
      if (!this.jingled) { this.jingled = true; stopSong(); playSong('clear'); }
      if (this.endT > 3.2 || (G.press.a && this.endT > 1.0)) this.finish();
    }
  }
};

PlayScene.prototype.draw = function (ctx) {
  const lv = this.lv, st = this.st, theme = this.def.theme;
  const sh = G.shake > 0 && !REDUCED ? Math.round(Math.sin(G.t * 90) * Math.min(3, G.shake * 5)) : 0;
  const cam = Math.round(this.camX) + sh;
  BG[theme].draw(ctx, cam, G.t);
  const sx = Math.max(0, Math.min(this.layer.width - VW, cam));
  ctx.drawImage(this.layer, sx, 0, VW, VH, sx - cam, 0, VW, VH);
  drawDynamicTiles(ctx, lv, st, theme, cam);
  drawMovers(ctx, lv, st, theme, cam);
  drawBoxes(ctx, lv, st, cam);
  drawSprings(ctx, lv, st, cam);
  drawExit(ctx, lv, cam);
  drawCheckpoints(ctx, lv, st, cam);
  drawPickups(ctx, lv, st, cam);
  drawEnemies(ctx, st, cam, this.def.skins);
  drawBoss(ctx, st, cam);
  drawFrenzy(ctx, lv, st, cam);
  drawPlayer(ctx, st, cam, this.sq);
  drawShots(ctx, st, cam);
  drawParticles(ctx, cam);
  for (let i = 0; i < this.pops.length; i++) {
    const q = this.pops[i];
    if (q.t > 0.6 && ((G.t * 16) | 0) % 2) continue;
    drawText(ctx, q.text, Math.round(q.x - cam), Math.round(q.y - 10 - q.t * 22), q.col, { align: 'center', shadow: '#07060c' });
  }
  BG[theme].drawFront(ctx, cam, G.t);
  if (this.def.dark) {
    drawDarkness(ctx, lv, st, cam);
    if (BG[theme].drawGlow) BG[theme].drawGlow(ctx, cam, G.t);       // a theme's own lights show through
  }
  drawHud(ctx, lv, st, this.time);

  if (this.toast) {
    ctx.globalAlpha = 0.86; R(ctx, 4, 22, 232, 31, '#07060c'); ctx.globalAlpha = 1;
    R(ctx, 4, 22, 232, 1, '#7ed957');
    ctx.drawImage(G.heroSpr.portrait, 0, 0, 16, 10, 4, 27, 32, 20);
    this.toast.typer.draw(ctx, 40, 26, '#d2ffab');
  }
  if (this.hintT > 0) {
    drawText(ctx, 'MOVE: PAD   JUMP: A   THROW: B', VW / 2, 58, '#ffffff', { align: 'center', shadow: '#07060c' });
  }
  if (this.msg) drawText(ctx, this.msg.text, VW / 2, 68, ((G.t * 8) | 0) % 2 ? '#ffffff' : '#f2c230', { align: 'center', shadow: '#07060c' });
  if (st.p.dead > 0) dim(ctx, Math.min(0.5, (1 - st.p.dead) * 0.7));

  if (st.done && !this.isBoss && this.endT > 0.5) {
    dim(ctx, 0.55);
    box(ctx, 44, 44, 152, 70, '#0a0818', '#2f6bff');
    drawText(ctx, 'LINK FOLLOWED', VW / 2, 52, '#ffffff', { align: 'center' });
    R(ctx, 60, 63, 120, 1, '#2f6bff');
    drawText(ctx, 'CLUES', 60, 70, '#b9c6ea'); drawText(ctx, st.clues + '/' + lv.cluesTotal, 180, 70, '#f2c230', { align: 'right' });
    drawText(ctx, 'TIME', 60, 82, '#b9c6ea'); drawText(ctx, fmtTime(this.time), 180, 82, '#f2c230', { align: 'right' });
    drawText(ctx, 'WIPEOUTS', 60, 94, '#b9c6ea'); drawText(ctx, String(st.deaths), 180, 94, '#f2c230', { align: 'right' });
  }
  if (G.paused) {
    dim(ctx, 0.6);
    drawText(ctx, 'PAUSED', VW / 2, 64, '#ffffff', { scale: 2, align: 'center' });
    drawText(ctx, 'START TO RESUME', VW / 2, 90, '#b9c6ea', { align: 'center' });
  }
  if (this.card) this.card.draw(ctx);
};

