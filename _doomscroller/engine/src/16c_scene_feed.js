// ---------------------------------------------------------------------------
// FEED levels. The feed pours down the screen: move with the pad, catch what
// is true, flag the scams with B before they reach you. Three scrolls, then the
// one listing the episode is about. The step function is pure state so the
// test bot can replay it. A pack can rename everything on screen through its
// feed block: title, search, wheelShort, found, wheelNote, icon ('plane' or 'shield'),
// factLabel, popHurt, popFalse, waveWord, hint, flaggedLabel and missThought.
// ---------------------------------------------------------------------------
const FEED_W = 64, FEED_H = 20, FEED_Y = 132, FEED_REACH = 12;

function feedRng(st) {
  st.seed = (st.seed + 0x6D2B79F5) | 0;
  let t = Math.imul(st.seed ^ (st.seed >>> 15), 1 | st.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function newFeedState(def, hero, seed) {
  return {
    t: 0, seed: seed | 0, wave: 0, waveT: 0, phase: 'wave', spawnT: 0.8, rest: 0, said: -1,
    p: { x: VW / 2, hp: hero.hp, maxHp: hero.hp, inv: 0, cd: 0, face: 1, frenzy: 0, pt: false, moving: 0 },
    speed: hero.speed, tossCd: hero.tossCd, items: [], flags: [],
    score: 0, kos: 0, deaths: 0, hits: 0, done: false, sim: false, ev: [],
    facts: (def.facts || []).slice(), tries: {}, got: {}, wheelOut: false, wheelMiss: 0,
  };
}
function emitF(st, name, x, y, extra) { if (!st.sim) st.ev.push([name, x, y, extra]); }

function feedSpawn(st, def, kind, label) {
  const cfg = def.feed, w = cfg.waves[Math.min(st.wave, cfg.waves.length - 1)];
  const cw = kind === 'wheel' ? 104 : (kind === 'cocoa' || kind === 'yarn' ? 24 : FEED_W);
  const ch = kind === 'wheel' ? 28 : FEED_H;
  let x = 4;
  for (let k = 0; k < 8; k++) {                        // keep fresh cards from stacking on each other
    x = 4 + Math.floor(feedRng(st) * (VW - cw - 8));
    if (!st.items.some((it) => it.y < 24 && x < it.x + it.w + 4 && x + cw + 4 > it.x)) break;
  }
  const v = kind === 'wheel' ? 22 : (kind === 'fact' ? w.speed * 0.85 : w.speed * (0.9 + feedRng(st) * 0.3));
  const it = { kind: kind, label: label || '', x: x, y: -ch - 2, w: cw, h: ch, v: v, fact: null, t: 0 };
  st.items.push(it);
  return it;
}
function pickLabel(st, list) { return list[Math.floor(feedRng(st) * list.length) % list.length]; }

function stepFeed(def, st, inp, dt) {
  const cfg = def.feed, p = st.p;
  st.t += dt;
  if (st.done) return;
  const want = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
  p.x = Math.max(10, Math.min(VW - 10, p.x + want * 132 * st.speed * (p.frenzy > 0 ? 1.2 : 1) * dt));
  if (want) p.face = want;
  p.moving = want;
  if (p.inv > 0) p.inv -= dt;
  if (p.cd > 0) p.cd -= dt;
  if (p.frenzy > 0) p.frenzy -= dt;
  const tp = inp.t && !p.pt; p.pt = !!inp.t;
  if (tp && p.cd <= 0) { st.flags.push({ x: p.x, y: FEED_Y - 4 }); p.cd = st.tossCd * 1.4; emitF(st, 'toss', p.x, FEED_Y); }
  if (st.rest > 0) st.rest -= dt;

  // ---- the scrolls, then the listing itself ----
  if (st.phase === 'wave') {
    const w = cfg.waves[st.wave];
    if (st.said !== st.wave) { st.said = st.wave; emitF(st, 'wave', 0, 0, st.wave); if (cfg.thoughts[st.wave]) emitF(st, 'thought', 0, 0, cfg.thoughts[st.wave]); }
    if (st.rest <= 0) st.waveT += dt;
    const fi = st.facts[st.wave];
    if (fi !== undefined && !st.got[fi]) {               // one true detail per scroll, with one second chance
      const tries = st.tries[fi] || 0;
      if ((tries === 0 && st.waveT > w.dur * 0.42) || (tries === 1 && st.waveT > w.dur * 0.78 && !st.items.some((it) => it.kind === 'fact'))) {
        st.tries[fi] = tries + 1;
        const it = feedSpawn(st, def, 'fact', cfg.factLabel || 'TRUE|DETAIL'); it.fact = fi;
      }
    }
    if (st.waveT < w.dur && st.rest <= 0) {
      st.spawnT -= dt;
      if (st.spawnT <= 0) {
        st.spawnT = w.every * (0.8 + feedRng(st) * 0.4);
        const r = feedRng(st);
        if (r < 0.05 && p.hp < p.maxHp) feedSpawn(st, def, 'cocoa', 'COCOA');
        else if (r < 0.08 && st.wave > 0) feedSpawn(st, def, 'yarn', 'YARN');
        else if (r < 0.52) feedSpawn(st, def, 'scam', pickLabel(st, cfg.scams));
        else feedSpawn(st, def, 'junk', pickLabel(st, cfg.junk));
      }
    } else if (st.waveT >= w.dur && !st.items.some((it) => it.kind === 'fact')) {
      st.wave++; st.waveT = 0; st.spawnT = 1.2; st.rest = 1.4;
      if (st.wave >= cfg.waves.length) { st.phase = 'wheel'; st.wave = cfg.waves.length - 1; emitF(st, 'thought', 0, 0, cfg.thoughts[cfg.waves.length]); }
    }
  } else if (st.phase === 'wheel') {
    if (!st.wheelOut && st.rest <= 0) { const it = feedSpawn(st, def, 'wheel', cfg.wheel); it.x = Math.round(VW / 2 - it.w / 2 + (feedRng(st) - 0.5) * 80); st.wheelOut = true; }
    st.spawnT -= dt;
    if (st.spawnT <= 0) { st.spawnT = 1.5 + feedRng(st) * 0.6; feedSpawn(st, def, 'scam', pickLabel(st, cfg.scams)); }
  }

  // ---- cards fall; the catcher meets them at the bottom ----
  const keep = [];
  for (let i = 0; i < st.items.length; i++) {
    const it = st.items[i];
    it.y += it.v * dt; it.t += dt;
    const caught = it.y + it.h >= FEED_Y + 2 && it.y <= FEED_Y + 14 && it.x < p.x + FEED_REACH && it.x + it.w > p.x - FEED_REACH;
    if (caught) {
      const cx = Math.round(it.x + it.w / 2);
      if (it.kind === 'scam') {
        if (p.inv > 0) { keep.push(it); continue; }
        p.hp--; p.inv = 1.2; st.hits++; emitF(st, 'hurt', cx, FEED_Y);
      } else if (it.kind === 'junk') { st.score = Math.max(0, st.score - 20); emitF(st, 'junk', cx, FEED_Y); }
      else if (it.kind === 'fact') { st.got[it.fact] = true; st.score += 300; emitF(st, 'fact', cx, FEED_Y, it.fact); }
      else if (it.kind === 'cocoa') { p.hp = Math.min(p.maxHp, p.hp + 2); emitF(st, 'cocoa', cx, FEED_Y); }
      else if (it.kind === 'yarn') { p.frenzy = 6; emitF(st, 'frenzy', cx, FEED_Y); }
      else if (it.kind === 'wheel') { st.score += 1000; st.done = true; emitF(st, 'wheel', cx, FEED_Y); }
      continue;
    }
    if (it.y > VH + 2) {
      if (it.kind === 'wheel') { st.wheelOut = false; st.wheelMiss++; st.rest = 0.8; emitF(st, 'thought', 0, 0, cfg.missThought || 'GONE. NO. I REFRESHED. IT IS STILL THERE.'); }
      continue;
    }
    keep.push(it);
  }
  st.items = keep;

  // ---- flags fly up and hit the first card in their way ----
  const flags = [];
  for (let i = 0; i < st.flags.length; i++) {
    const f = st.flags[i];
    f.y -= 230 * dt;
    let hit = -1;
    for (let k = 0; k < st.items.length; k++) {
      const it = st.items[k];
      if (f.x >= it.x && f.x <= it.x + it.w && f.y <= it.y + it.h && f.y >= it.y - 4) { hit = k; break; }
    }
    if (hit >= 0) {
      const it = st.items[hit], cx = Math.round(it.x + it.w / 2);
      if (it.kind === 'scam') { st.items.splice(hit, 1); st.kos++; st.score += 150; emitF(st, 'flagged', cx, it.y + 8); if (p.frenzy <= 0) continue; }
      else if (it.kind === 'junk') { st.items.splice(hit, 1); st.score = Math.max(0, st.score - 40); emitF(st, 'falseflag', cx, it.y + 8); continue; }
    }
    if (f.y > 10) flags.push(f);
  }
  st.flags = flags;

  if (p.hp <= 0) {                                      // wiped out: this scroll starts over, found facts stay found
    st.deaths++; p.hp = p.maxHp; p.inv = 2; st.items = []; st.flags = []; st.rest = 1.6;
    if (st.phase === 'wave') { st.waveT = 0; st.facts.forEach((k) => { if (!st.got[k]) st.tries[k] = 0; }); }
    else st.wheelOut = false;
    emitF(st, 'die', p.x, FEED_Y);
  }
}

function FeedScene(i) { this.i = i; }
FeedScene.prototype.enter = function () {
  this.def = EPISODE.stages[this.i];
  this.st = newFeedState(this.def, G.hero, (EPISODE.number * 7919 + this.i * 104729) | 0);
  this.acc = 0; this.time = 0; this.endT = 0; this.pops = []; this.toast = null; this.msg = null; this.card = null;
  this.jingled = false; this.hintT = this.i === 0 ? 7 : 4;
  G.paused = false;
  playSong(this.def.music || 'feed');
};
FeedScene.prototype.pop = function (x, y, text, col) { this.pops.push({ x: x, y: y, t: 0, text: text, col: col }); };
FeedScene.prototype.onEvent = function (e) {
  const x = e[1], y = e[2], cfg = this.def.feed;
  switch (e[0]) {
    case 'toss': sfx('toss'); break;
    case 'hurt': sfx('hurt'); G.shake = 0.3; burst(x, y, 8, ['#e02f3f', '#ffffff'], 70, 0.4); this.pop(x, y - 8, cfg.popHurt || 'SCAMMED!', '#ff4d9a'); break;
    case 'flagged': sfx('poof'); burst(x, y, 10, ['#e02f3f', '#ffffff', '#f2c230'], 70, 0.45); this.pop(x, y - 6, 'FLAGGED +150', '#f2c230'); break;
    case 'falseflag': sfx('bump'); this.pop(x, y - 6, cfg.popFalse || 'THAT WAS A COUCH -40', '#b9c6ea'); break;
    case 'junk': sfx('bump'); this.pop(x, y - 8, 'NOPE -20', '#b9c6ea'); break;
    case 'fact': sfx('clue'); burst(x, y, 12, ['#f2c230', '#ffffff'], 60, 0.5, 0); this.pop(x, y - 8, '+300', '#f2c230'); this.card = uncoverFact(e[3]); break;
    case 'cocoa': sfx('cocoa'); burst(x, y, 10, ['#ffffff', '#7a4a2a'], 50, 0.5, 0); break;
    case 'frenzy': sfx('frenzy'); this.msg = { text: "IT'S ALL CONNECTED! FLAGS PIERCE!", t: 1.8 }; break;
    case 'wheel': sfx('exit'); G.shake = 0.4; burst(x, y, 24, ['#f2c230', '#ffffff', '#4de3ff'], 110, 0.9); this.pop(x, y - 10, 'GOT IT +1000', '#ffffff'); break;
    case 'die': sfx('die'); G.shake = 0.6; this.msg = { text: 'WIPEOUT. BACK TO THE TOP OF THE FEED.', t: 2.2 }; break;
    case 'wave': if (e[3] > 0) { sfx('select'); this.msg = { text: (cfg.waveWord || 'SCROLL') + ' ' + (e[3] + 1) + ' OF ' + cfg.waves.length, t: 1.4 }; } break;
    case 'thought': this.toast = { typer: new Typer(e[3], 31, 44, 'blip'), life: 0 }; break;
    default: break;
  }
};
FeedScene.prototype.finish = function () {
  const r = G.run, st = this.st;
  r.deaths += st.deaths; r.kos += st.kos; r.hits += st.hits; r.time += this.time; r.score += st.score;
  nextLevel(this.i);
};
FeedScene.prototype.update = function (dt) {
  if (this.card) { if (!this.card.update(dt)) this.card = null; return; }
  const st = this.st;
  if (G.press.start && !st.done) { G.paused = !G.paused; sfx('move'); }
  if (G.paused) return;
  this.acc = Math.min(this.acc + dt, 0.1);
  while (this.acc >= PHYS.dt - 1e-9) {
    this.acc -= PHYS.dt;
    stepFeed(this.def, st, G.inp, PHYS.dt);
    for (let k = 0; k < st.ev.length; k++) this.onEvent(st.ev[k]);
    st.ev.length = 0;
    if (!st.done) this.time += PHYS.dt;
    if (this.card) { this.acc = 0; break; }               // a fact stops the feed until it has been read
  }
  stepParticles(dt);
  for (let k = 0; k < this.pops.length; k++) this.pops[k].t += dt;
  this.pops = this.pops.filter((q) => q.t < 0.9);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt);
  if (this.hintT > 0) this.hintT -= dt;
  if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
  if (this.toast) { const tp = this.toast; if (!tp.typer.update(dt)) { tp.life += dt; if (tp.life > 2.8) this.toast = null; } }
  if (st.done) {
    this.endT += dt;
    if (!this.jingled) { this.jingled = true; stopSong(); playSong('clear'); }
    if (this.endT > 3.2 || (G.press.a && this.endT > 1.0)) this.finish();
  }
};

function drawWheelIcon(ctx, cx, cy, r, t) {
  for (let a = 0; a < 48; a++) {                        // the tread ring
    const ang = (a / 48) * 6.2832;
    R(ctx, Math.round(cx + Math.cos(ang) * r), Math.round(cy + Math.sin(ang) * r), 1, 1, a % 4 < 2 ? '#3a3f4a' : '#8a909d');
  }
  for (let s = 0; s < 6; s++) {                         // spokes, turning
    const ang = (s / 6) * 6.2832 + t * 2;
    line(ctx, cx, cy, cx + Math.cos(ang) * (r - 2), cy + Math.sin(ang) * (r - 2), '#b9bfcb');
  }
  R(ctx, cx - 1, cy - 1, 3, 3, '#16121c');
}
function drawFeedCard(ctx, it, sh, cfg) {
  const x = Math.round(it.x) + sh, y = Math.round(it.y), lines = it.label.split('|');
  if (it.kind === 'wheel') {
    const blink = ((it.t * 3) | 0) % 2 === 0;
    box(ctx, x, y, it.w, it.h, '#fff6dc', blink ? '#f2c230' : '#ffffff');
    if (cfg && cfg.icon === 'plane') ctx.drawImage(SPR.plane, x + 6, y + 10 + Math.round(Math.sin(it.t * 4)));
    else if (cfg && cfg.icon === 'shield') ctx.drawImage(SPR.shield, x + 8, y + 8 + Math.round(Math.sin(it.t * 4)));
    else drawWheelIcon(ctx, x + 14, y + 14, 9, it.t);
    drawText(ctx, lines[0], x + 28, y + 4, '#101426');
    drawText(ctx, lines[1] || '', x + 28, y + 12, '#c4202f');
    drawText(ctx, (cfg && cfg.wheelNote) || 'DELETING...', x + 28, y + 20, blink ? '#6b6450' : '#b9b09a');
    return;
  }
  if (it.kind === 'cocoa' || it.kind === 'yarn') {
    box(ctx, x, y, it.w, it.h, '#e8ecf5', it.kind === 'cocoa' ? '#7a4a2a' : '#e02f3f');
    ctx.drawImage(it.kind === 'cocoa' ? SPR.cocoa : SPR.yarn, x + 7, y + 5);
    return;
  }
  if (it.kind === 'fact') {
    box(ctx, x, y, it.w, it.h, '#fff6dc', '#f2c230');
    R(ctx, x + 3, y + 3, 12, 14, '#7ed957'); R(ctx, x + 7, y + 6, 4, 4, '#e02f3f'); R(ctx, x + 8, y + 10, 2, 5, '#cfd3e6');
    drawText(ctx, lines[0], x + 19, y + 3, '#101426');
    drawText(ctx, lines[1] || '', x + 19, y + 11, '#3b8f6b');
    if (((it.t * 6) | 0) % 6 === 0) R(ctx, x + it.w - 4, y + 2, 2, 2, '#ffffff');
    return;
  }
  const scam = it.kind === 'scam';
  box(ctx, x, y, it.w, it.h, '#e8ecf5', scam ? '#e02f3f' : '#9aa3bd');
  R(ctx, x + 3, y + 3, 13, 14, scam ? '#ffdfdf' : '#d8dce8');
  if (scam) { R(ctx, x + 8, y + 5, 3, 7, '#e02f3f'); R(ctx, x + 8, y + 13, 3, 2, '#e02f3f'); }
  else { R(ctx, x + 5, y + 7, 9, 6, '#9aa3bd'); R(ctx, x + 6, y + 5, 7, 2, '#b9bfcb'); }
  drawText(ctx, lines[0], x + 19, y + 3, '#101426');
  drawText(ctx, lines[1] || '', x + 19, y + 11, scam ? '#c4202f' : '#4b5160');
}
FeedScene.prototype.draw = function (ctx) {
  const st = this.st, p = st.p, cfg = this.def.feed;
  const sh = G.shake > 0 && !REDUCED ? Math.round(Math.sin(G.t * 90) * Math.min(3, G.shake * 5)) : 0;
  R(ctx, 0, 0, VW, VH, '#0b1226');
  for (let x = 20; x < VW; x += 40) R(ctx, x + sh, 24, 1, VH - 24, '#101a36');
  const off = (st.t * (st.phase === 'wheel' ? 18 : 30)) % 20;
  for (let y = 24 + off; y < VH; y += 20) R(ctx, 0, Math.round(y), VW, 1, '#0e1730');
  for (let k = 0; k < st.items.length; k++) drawFeedCard(ctx, st.items[k], sh, cfg);
  for (let k = 0; k < st.flags.length; k++) {
    const f = st.flags[k], fx = Math.round(f.x) + sh, fy = Math.round(f.y);
    R(ctx, fx, fy, 1, 9, '#cfd3e6'); R(ctx, fx + 1, fy, 5, 4, ((G.t * 12) | 0) % 2 ? '#e02f3f' : '#ff4d4d');
  }
  R(ctx, 0, 156, VW, 4, '#16213f');
  if (!(p.inv > 0 && ((G.t * 18) | 0) % 2)) {                   // him, at the bottom of the feed
    const set = G.heroSpr[p.face > 0 ? 'r' : 'l'];
    const fr = p.moving ? ['run0', 'run1', 'run2', 'run3'][((G.t * 10) | 0) % 4] : (((G.t * 2) | 0) % 2 ? 'idle1' : 'idle0');
    if (p.frenzy > 0) { ctx.globalAlpha = 0.35; ctx.drawImage(G.heroSpr.white[p.face > 0 ? 'r' : 'l'], Math.round(p.x) - 8 - p.face * 5 + sh, 134); ctx.globalAlpha = 1; }
    ctx.drawImage(set[fr], Math.round(p.x) - 8 + sh, 134);
    R(ctx, Math.round(p.x) - FEED_REACH + sh, 157, FEED_REACH * 2, 1, '#2f6bff');
  }
  drawParticles(ctx, 0);
  for (let k = 0; k < this.pops.length; k++) {
    const q = this.pops[k];
    if (q.t > 0.6 && ((G.t * 16) | 0) % 2) continue;
    drawText(ctx, q.text, Math.max(30, Math.min(VW - 30, Math.round(q.x))), Math.round(q.y - 10 - q.t * 22), q.col, { align: 'center', shadow: '#07060c' });
  }
  // header and HUD
  R(ctx, 0, 0, VW, 13, '#16213f'); R(ctx, 0, 13, VW, 1, '#22305a');
  drawText(ctx, cfg.title || 'MARKETPLACE', 6, 3, '#ffffff');
  box(ctx, 78, 2, 74, 9, '#0b1226', '#2f4070'); drawText(ctx, st.phase === 'wheel' ? (cfg.wheelShort || 'MOON WHEEL') : (cfg.search || 'SEARCH...'), 82, 3, '#6b7190');
  drawText(ctx, st.phase === 'wheel' ? (cfg.found || 'FOUND IT') : (cfg.waveWord || 'SCROLL') + ' ' + (st.wave + 1) + '/' + cfg.waves.length, VW - 5, 3, '#b9c6ea', { align: 'right' });
  R(ctx, 0, 14, VW, 10, 'rgba(7,6,12,0.55)');
  for (let k = 0; k < p.maxHp; k++) ctx.drawImage(k < p.hp ? SPR.heart : SPR.heartEmpty, 4 + k * 8, 15);
  const fs = this.def.facts || [];
  drawText(ctx, 'FACTS ' + fs.filter((k) => factFound(k)).length + '/' + fs.length, VW / 2, 16, '#7ed957', { align: 'center' });
  drawText(ctx, ('00000' + ((G.run ? G.run.score : 0) + st.score)).slice(-6), VW - 4, 16, '#ffffff', { align: 'right' });
  if (this.toast) {
    ctx.globalAlpha = 0.8; R(ctx, 4, 26, 232, 31, '#07060c'); ctx.globalAlpha = 1;
    R(ctx, 4, 26, 232, 1, '#7ed957');
    ctx.drawImage(G.heroSpr.portrait, 0, 0, 16, 10, 4, 31, 32, 20);
    this.toast.typer.draw(ctx, 40, 30, '#d2ffab');
  }
  if (this.hintT > 0 && !this.toast) drawText(ctx, cfg.hint || 'CATCH TRUE STUFF   B: FLAG SCAMS', VW / 2, 64, '#ffffff', { align: 'center', shadow: '#07060c' });
  if (this.msg) drawText(ctx, this.msg.text, VW / 2, 74, ((G.t * 8) | 0) % 2 ? '#ffffff' : '#f2c230', { align: 'center', shadow: '#07060c' });
  if (st.done && this.endT > 0.5) {
    dim(ctx, 0.55);
    box(ctx, 44, 44, 152, 70, '#0a0818', '#2f6bff');
    drawText(ctx, 'LINK FOLLOWED', VW / 2, 52, '#ffffff', { align: 'center' });
    R(ctx, 60, 63, 120, 1, '#2f6bff');
    drawText(ctx, 'FACTS', 60, 70, '#b9c6ea'); drawText(ctx, fs.filter((k) => factFound(k)).length + '/' + fs.length, 180, 70, '#f2c230', { align: 'right' });
    drawText(ctx, cfg.flaggedLabel || 'SCAMS FLAGGED', 60, 82, '#b9c6ea'); drawText(ctx, String(st.kos), 180, 82, '#f2c230', { align: 'right' });
    drawText(ctx, 'TIME', 60, 94, '#b9c6ea'); drawText(ctx, fmtTime(this.time), 180, 94, '#f2c230', { align: 'right' });
  }
  if (G.paused) {
    dim(ctx, 0.6);
    drawText(ctx, 'PAUSED', VW / 2, 64, '#ffffff', { scale: 2, align: 'center' });
    drawText(ctx, 'START TO RESUME', VW / 2, 90, '#b9c6ea', { align: 'center' });
  }
  if (this.card) this.card.draw(ctx);
};
