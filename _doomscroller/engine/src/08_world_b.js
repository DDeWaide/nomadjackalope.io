// ---------------------------------------------------------------------------
// World simulation, part B: enemies, projectiles, pickups, boss, main step.
// ---------------------------------------------------------------------------
function overlap(ax, ay, aw, ah, bx, by, bw, bh) {      // bottom-centre boxes
  return Math.abs(ax - bx) * 2 < aw + bw && ay > by - bh && ay - ah < by;
}

// by: 'stomp', 'paper', 'yarn', 'box'. dir: which way it is knocked. The scene pops it accordingly.
function damageEnemy(st, e, n, by, dir) {
  e.hp -= n; e.flash = 0.12;
  if (e.hp <= 0) { e.gone = true; st.kos++; }
  if (!st.sim) st.ev.push([e.hp <= 0 ? 'poof' : 'hit', e.x, e.y - e.h / 2, { type: e.type, kind: e.kind, y: e.y, face: e.dir || 1, dir: dir || 1, by: by }]);
}
function bossPhase(b) { return b.hp > b.maxHp * 0.67 ? 0 : (b.hp > b.maxHp * 0.34 ? 1 : 2); }
// The boss only takes a hit while dizzy: one hit per opening.
function damageBoss(st, n) {
  const b = st.boss;
  if (!b || b.state !== 'dizzy' || b.inv > 0) return false;
  b.hp -= n; b.inv = 0.7; b.flash = 0.2;
  if (b.hp <= 0) { b.hp = 0; b.state = 'down'; b.t = 0; st.done = true; st.shots = []; emit(st, 'bossdown', b.x, b.y - 30); addScore(st, 5000, b.x, b.y - 60); }
  else { b.state = 'idle'; b.t = -0.25; emit(st, 'bosshit', b.x, b.y - 30); addScore(st, 500, b.x, b.y - 60); }
  return true;
}

function stepEnemies(lv, st, inp, dt) {
  const p = st.p;
  for (let i = 0; i < st.ents.length; i++) {
    const e = st.ents[i];
    if (e.flash > 0) e.flash -= dt;
    if (Math.abs(e.x - p.x) > 220 && e.kind !== 'germ') continue;      // sleep off-screen
    if (e.kind === 'marmot') {
      const fx = e.x + e.dir * 8;
      const wall = solidT(tileAt(lv, Math.floor(fx / TILE), Math.floor((e.y - 4) / TILE)));
      const floor = standable(lv, st, Math.floor(fx / TILE), Math.floor((e.y + 2) / TILE));
      if (wall || !floor) e.dir = -e.dir; else e.x += e.dir * 26 * dt;
    } else if (e.kind === 'hopper') {
      if (e.air) {
        e.vy = Math.min(e.vy + 900 * dt, 400);
        const nx = e.x + e.vx * dt;
        if (e.vx && solidT(tileAt(lv, Math.floor((nx + Math.sign(e.vx) * 6) / TILE), Math.floor((e.y - 4) / TILE)))) {
          e.vx = -e.vx; e.dir = -e.dir;
        } else e.x = nx;
        const ny = e.y + e.vy * dt;
        if (e.vy < 0) {
          if (solidT(tileAt(lv, Math.floor(e.x / TILE), Math.floor((ny - e.h) / TILE)))) e.vy = 0; else e.y = ny;
        } else {
          const ty = Math.floor(ny / TILE);
          if (e.y <= ty * TILE + 0.01 && standable(lv, st, Math.floor(e.x / TILE), ty)) {
            e.y = ty * TILE; e.air = false; e.vx = 0; e.vy = 0; e.cd = 0.8;
          } else e.y = ny;
        }
        if (e.y > lv.h * TILE + 24) e.gone = true;
      } else {
        if (!standable(lv, st, Math.floor(e.x / TILE), Math.floor((e.y + 2) / TILE))) { e.air = true; e.vy = 0; e.vx = 0; }
        else if ((e.cd -= dt) <= 0) {
          const dx = p.x - e.x;
          if (Math.abs(dx) < 150) e.dir = dx < 0 ? -1 : 1;
          const ok = (d) => standable(lv, st, Math.floor((e.x + d * 26) / TILE), Math.floor((e.y + 2) / TILE)) &&
            !solidT(tileAt(lv, Math.floor((e.x + d * 14) / TILE), Math.floor((e.y - 4) / TILE)));
          if (!ok(e.dir)) e.dir = -e.dir;
          e.vx = ok(e.dir) ? e.dir * 48 : 0; e.vy = -250; e.air = true;
        }
      }
    } else if (e.kind === 'germ') {
      e.x = e.ox + Math.sin(st.t * 1.1 + e.ph) * 18;
      e.y = e.oy + Math.sin(st.t * 1.7 + e.ph * 2) * 8;
      if (e.life > 0) { e.life -= dt; if (e.life <= 0) { e.gone = true; emit(st, 'poof', e.x, e.y - 6, st.sim ? null : { type: e.type, kind: e.kind, y: e.y, face: 1, dir: 1, by: 'fade' }); } }
    } else if (e.kind === 'suit') {
      const dx = p.x - e.x;
      if (e.cd > 0) e.cd -= dt;
      if (e.wind > 0) {
        e.wind -= dt;
        if (e.wind <= 0) {
          st.shots.push({ type: 'puff', x: e.x + e.dir * 17, y: e.y - 3, vx: 0, vy: 0, life: 0.5, w: 22, h: 14, dir: e.dir });
          e.cd = 2.4; emit(st, 'spray', e.x, e.y, st.sim ? null : { dir: e.dir, type: e.type });
        }
      } else {
        const near = Math.abs(dx) < 110 && Math.abs(p.y - e.y) < 40;
        if (near) e.dir = dx < 0 ? -1 : 1;
        if (near && Math.abs(dx) < 46 && e.cd <= 0) e.wind = 0.4;
        else {
          const fx = e.x + e.dir * 8;
          const wall = solidT(tileAt(lv, Math.floor(fx / TILE), Math.floor((e.y - 4) / TILE)));
          const floor = standable(lv, st, Math.floor(fx / TILE), Math.floor((e.y + 2) / TILE));
          if (wall || !floor) { if (!near) e.dir = -e.dir; }
          else e.x += e.dir * (near ? 24 : 14) * dt;
        }
      }
    } else if (e.kind === 'drone') {
      e.x += e.dir * 36 * dt;
      if (Math.abs(e.x - e.ox) > 52) { e.dir = e.x > e.ox ? -1 : 1; }
      e.y = e.oy + Math.sin(st.t * 3 + e.ox) * 3;
      if (e.cd > 0) e.cd -= dt;
      if (e.cd <= 0 && Math.abs(p.x - e.x) < 12 && p.y > e.y + 10) {
        st.shots.push({ type: 'bar', x: e.x, y: e.y + 6, vx: 0, vy: 30, life: 3, w: 12, h: 5 });
        e.cd = 1.7; emit(st, 'drop', e.x, e.y);
      }
    }
    // contact with the player
    if (!e.gone && p.dead <= 0 && overlap(p.x, p.y, PW, PH, e.x, e.y, e.w, e.h)) {
      if (p.frenzy > 0) { damageEnemy(st, e, 9, 'yarn', p.face); addScore(st, 200, e.x, e.y - e.h - 4); }
      else if (p.vy > 30 && p.y - p.vy * dt <= e.y - e.h + 7) {
        damageEnemy(st, e, 1, 'stomp', p.face);
        st.combo++;
        addScore(st, STOMP_PTS[Math.min(STOMP_PTS.length - 1, st.combo - 1)], e.x, e.y - e.h - 4);
        p.vy = inp.j ? -(lv.phys || PHYS).jumpV : -200 * Math.sqrt((lv.phys || PHYS).g / PHYS.g); p.jumping = !!inp.j; p.hold = 0; p.ground = false;
        emit(st, 'stomp', e.x, e.y - e.h, st.sim ? null : { type: e.type, combo: st.combo, dir: p.face });
      } else hurtPlayer(lv, st, 1, e.x, e.type);
    }
  }
  st.ents = st.ents.filter((e) => !e.gone);
}

function stepShots(lv, st, dt) {
  const p = st.p;
  for (let i = 0; i < st.shots.length; i++) {
    const s = st.shots[i];
    s.life -= dt;
    if (s.life <= 0) { s.gone = true; continue; }
    if (s.type === 'paper') {
      s.vy += (lv.toss || TOSS).g * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (solidT(tileAt(lv, Math.floor(s.x / TILE), Math.floor((s.y - 3) / TILE)))) {
        s.gone = true; emit(st, 'tick', s.x, s.y); continue;
      }
      for (let k = 0; k < st.ents.length; k++) {
        const e = st.ents[k];
        if (!e.gone && overlap(s.x, s.y, 6, 6, e.x, e.y, e.w + 2, e.h + 2)) {
          damageEnemy(st, e, 1, 'paper', s.vx < 0 ? -1 : 1); s.gone = true;
          if (e.gone) addScore(st, 100, e.x, e.y - e.h - 4);
          break;
        }
      }
      const b = st.boss;
      if (!s.gone && b && b.state !== 'down' && overlap(s.x, s.y, 6, 6, b.x, b.y, b.w, b.h)) {
        if (!damageBoss(st, 1)) emit(st, b.state === 'dizzy' ? 'tick' : 'deflect', s.x, s.y);
        s.gone = true;
      }
      for (let k = 0; k < lv.rules.length && !s.gone; k++) if (lv.rules[k].shot && lv.rules[k].shot(lv, st, s)) s.gone = true;
    } else if (s.type === 'bar') {
      s.vy = Math.min(s.vy + 520 * dt, 210); s.y += s.vy * dt;
      if (solidT(tileAt(lv, Math.floor(s.x / TILE), Math.floor(s.y / TILE)))) { s.gone = true; emit(st, 'tick', s.x, s.y); continue; }
      if (overlap(p.x, p.y, PW - 2, PH - 2, s.x, s.y, s.w, s.h)) { hurtPlayer(lv, st, 1, s.x, 'bar'); s.gone = true; }
    } else {                                   // puff, bubble, wave: plain moving hurtboxes
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (overlap(p.x, p.y, PW - 2, PH - 2, s.x, s.y, s.w, s.h)) hurtPlayer(lv, st, 1, s.x, s.type);
    }
  }
  st.shots = st.shots.filter((s) => !s.gone);
  st.ents = st.ents.filter((e) => !e.gone);
}

// The boss: words fly out of it as bubbles, it hops and sends waves along the floor, it calls for help. After words or
// hops the bar slips and it is dizzy for a moment. Reusable parts for other looks: bossBubble, bossWaves, bossSummon.
const BOSS_ATTACKS = ['bubbles', 'stomp', 'germs', 'bubbles', 'stomp'];
const BOSS_DIZZY = [1.7, 1.45, 1.25];
function bossBubble(st, bossDef, x, y, vx, n) {     // word n of the current taunt
  const b = st.boss, words = bossDef.taunts[b.taunt % bossDef.taunts.length].split(' '), word = words[n % words.length];
  st.shots.push({ type: 'bubble', x: x, y: y, vx: vx, vy: 0, life: 3.2, w: Math.min(34, word.length * 6 + 5), h: 11, word: word });
}
function bossWaves(st, x, y, f) {                   // one toward him, a short one the other way
  st.shots.push({ type: 'wave', x: x - 16, y: y, vx: -118 * f, vy: 0, life: 2.6, w: 10, h: 9 });
  st.shots.push({ type: 'wave', x: x + 16, y: y, vx: 118 * f, vy: 0, life: 1.0, w: 10, h: 9 });
}
function bossSummon(st, bossDef, count) {
  const b = st.boss;
  for (let i = 0; i < count; i++) {
    const g = makeEnemy(bossDef.summon || 'germ', 40 + i * 52 + ((b.seq * 17) % 20), 70 + (i % 2) * 22);
    g.life = 6.5;
    st.ents.push(g);
  }
}
function stepBoss(lv, st, inp, dt, bossDef) {
  const b = st.boss, p = st.p;
  if (!b) return;
  if (b.inv > 0) b.inv -= dt;
  if (b.flash > 0) b.flash -= dt;
  if (b.state === 'down') { b.t += dt; return; }
  const phase = bossPhase(b), L = bossLook(bossDef), moves = L.attacks || BOSS_ATTACKS, walk = L.targets || [160, 204];
  const f = [1, 1.18, 1.36][phase];
  b.t += dt;
  if (b.state === 'intro') {
    if (b.t > 1.4) { b.state = 'idle'; b.t = 0; }
  } else if (b.state === 'idle') {
    if (Math.abs(b.x - b.target) > 1) b.x += Math.sign(b.target - b.x) * 20 * f * dt;
    if (b.t > 1.1 / f) {
      b.state = moves[b.seq % moves.length]; b.seq++; b.t = 0; b.n = 0;
      b.target = b.target > (walk[0] + walk[1]) / 2 - 2 ? walk[0] : walk[1];
    }
  } else if (b.state === 'dizzy') {
    if (b.t > BOSS_DIZZY[phase]) { b.state = 'idle'; b.t = 0; }
  } else if (b.state === 'bubbles') {
    const count = 3 + phase, gap = 0.62 / f;
    if (b.n < count && b.t > 0.4 + b.n * gap) {
      const low = b.n % 2 === 0 || (phase > 0 && b.n === 3);
      bossBubble(st, bossDef, b.x - 18, low ? b.y - 1 : b.y - 23, -132 * f, b.n);
      b.n++; emit(st, 'bubble', b.x, low ? b.y - 6 : b.y - 28);
    }
    if (b.t > 0.4 + count * gap + 0.35) { b.state = 'dizzy'; b.t = 0; b.taunt++; emit(st, 'dizzy', b.x, b.y - 50); }
  } else if (b.state === 'stomp') {
    const hops = phase > 0 ? 2 : 1;
    if (!b.air && b.n < hops && b.t > 0.5) { b.air = true; b.vy = -250; emit(st, 'bossjump', b.x, b.y); }
    if (b.air) {
      b.vy += 900 * dt; b.y += b.vy * dt;
      if (b.y >= 128) {
        b.y = 128; b.air = false; b.vy = 0; b.n++; b.t = 0.2;
        bossWaves(st, b.x, 128, f);
        emit(st, 'quake', b.x, b.y);
      }
    } else if (b.n >= hops && b.t > 0.75) { b.state = 'dizzy'; b.t = 0; emit(st, 'dizzy', b.x, b.y - 50); }
  } else if (b.state === 'germs') {
    if (b.n === 0 && b.t > 0.4) {
      bossSummon(st, bossDef, phase === 0 ? 2 : 3);
      b.n = 1; emit(st, 'summon', b.x, b.y - 40);
    }
    if (b.t > 1.3) { b.state = 'idle'; b.t = 0; }
  }
  // body contact
  if (p.dead <= 0 && overlap(p.x, p.y, PW, PH, b.x, b.y, b.w, b.h)) {
    if (p.vy > 30 && p.y - p.vy * dt <= b.y - b.h + 8) {
      if (!damageBoss(st, 1)) emit(st, 'tick', p.x, p.y);
      p.vy = -250; p.jumping = false; p.ground = false; p.vx = (p.x < b.x ? -1 : 1) * 80;
      emit(st, 'stomp', b.x, b.y - b.h, st.sim ? null : { type: 'boss', combo: 0, dir: p.face });
    } else hurtPlayer(lv, st, 1, b.x, 'boss');
  }
}

function stepWorld(lv, st, inp, bossDef) {
  const dt = PHYS.dt;
  const p = st.p;
  st.t += dt;
  for (const k in st.van) {
    const v = st.van[k];
    v.t -= dt;
    if (v.t <= 0) { if (v.ph === 1) { v.ph = 2; v.t = 2.6; } else delete st.van[k]; }
  }
  for (const k in st.boxes) { const b = st.boxes[k]; if (b.t > 0) b.t = Math.max(0, b.t - dt); }
  for (let i = 0; i < st.spr.length; i++) if (st.spr[i] > 0) st.spr[i] = Math.max(0, st.spr[i] - dt);
  for (let i = 0; i < lv.rules.length; i++) if (lv.rules[i].before) lv.rules[i].before(lv, st, inp, dt);
  if (p.ride >= 0 && p.dead <= 0) {                 // ride the lift we stood on last frame
    const m = lv.movers[p.ride], a = moverAt(m, st.t - dt), q = moverAt(m, st.t);
    const nx = p.x + (q[0] - a[0]), dir = Math.sign(q[0] - a[0]);
    const wtx = Math.floor((nx + dir * PW / 2) / TILE);
    if (!dir || !solidT(tileAt(lv, wtx, Math.floor((q[1] - 4) / TILE)))) p.x = nx;
    p.y = q[1];
  }
  stepPlayer(lv, st, inp, dt);
  if (p.dead > 0) { stepShots(lv, st, dt); return; }
  stepEnemies(lv, st, inp, dt);
  stepShots(lv, st, dt);
  if (st.boss) (bossLook(bossDef).step || stepBoss)(lv, st, inp, dt, bossDef);
  for (let i = 0; i < lv.rules.length; i++) if (lv.rules[i].after) lv.rules[i].after(lv, st, inp, dt);

  for (let i = 0; i < lv.pickups.length; i++) {
    if (st.taken[i]) continue;
    const k = lv.pickups[i];
    if (Math.abs(k.x - p.x) < 10 && Math.abs(k.y - (p.y - 10)) < 17) {
      st.taken[i] = true;
      if (k.type === 'clue') { st.clues++; st.score += 100; emit(st, 'clue', k.x, k.y, i); }
      else if (k.type === 'cocoa') { p.hp = Math.min(p.maxHp, p.hp + 2); emit(st, 'cocoa', k.x, k.y, i); addScore(st, 300, k.x, k.y - 8); }
      else if (k.type === 'yarn') { p.frenzy = 7; emit(st, 'frenzy', k.x, k.y, i); }
    }
  }
  for (let i = st.cp + 1; i < lv.checkpoints.length; i++) {
    const c = lv.checkpoints[i];
    if (Math.abs(c.x - p.x) < 12 && Math.abs(c.y - p.y) < (lv.saveUp || 26)) {
      st.cp = i; p.hp = p.maxHp; emit(st, 'checkpoint', c.x, c.y, i);
    }
  }
  while (st.thought < lv.thoughts.length && p.x >= lv.thoughts[st.thought].x) {
    emit(st, 'thought', p.x, p.y, lv.thoughts[st.thought]);
    st.thought++;
  }
  if (lv.exit && !st.done && p.ground && Math.abs(p.x - lv.exit.x) < 9 && Math.abs(p.y - lv.exit.y) < 4) {
    st.done = true; emit(st, 'exit', p.x, p.y); addScore(st, 1000, p.x, p.y - 30, 'LINK +1000');
  }
}

