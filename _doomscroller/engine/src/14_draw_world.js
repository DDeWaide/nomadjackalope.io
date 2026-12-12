// ---------------------------------------------------------------------------
// World rendering: tiles that move, pickups, enemies, the boss, the player.
// ---------------------------------------------------------------------------
function drawDynamicTiles(ctx, lv, st, theme, cam) {
  const set = TILES[theme];
  const fr = ((G.t * 4) | 0) % 2;
  const x0 = Math.max(0, Math.floor(cam / TILE)), x1 = Math.min(lv.w - 1, Math.floor((cam + VW) / TILE));
  for (let ty = 0; ty < lv.h; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const t = lv.tiles[ty * lv.w + tx];
      const x = tx * TILE - cam, y = ty * TILE;
      if (t === T_HAZARD) ctx.drawImage(set.hazard[fr], x, y);
      else if (t === T_VANISH) {
        const v = st.van[ty * lv.w + tx];
        const capL = tileAt(lv, tx - 1, ty) !== T_VANISH, capR = tileAt(lv, tx + 1, ty) !== T_VANISH;
        if (v && v.ph === 2) {                       // deleted: a dotted ghost of the post
          for (let i = 0; i < TILE; i += 3) R(ctx, x + i, y, 1, 1, '#3a3a6a');
          continue;
        }
        const sh = v ? (((G.t * 40) | 0) % 2 ? 1 : -1) : 0;
        const col = v ? (((G.t * 14) | 0) % 2 ? '#ffb3b3' : '#e8ecf5') : '#e8ecf5';
        R(ctx, x, y + sh, TILE, 6, col); R(ctx, x, y + 6 + sh, TILE, 1, '#8a90b0');
        R(ctx, x + (capL ? 6 : 1), y + 2 + sh, capR ? 7 : 13, 1, '#6b7190');
        R(ctx, x + (capL ? 6 : 1), y + 4 + sh, capR ? 4 : 9, 1, '#a9b0c8');
        if (capL) { R(ctx, x, y + sh, 1, 6, '#8a90b0'); R(ctx, x + 2, y + 1 + sh, 3, 3, '#ff4d9a'); }
        if (capR) R(ctx, x + TILE - 1, y + sh, 1, 6, '#8a90b0');
      }
    }
  }
}

const BOX_WORDS = ['WHO?', 'WHY?', 'SOURCE?', 'HMM.', 'WAKE UP', 'DO RESEARCH', 'JUST ASKING', 'COINCIDENCE?'];
function drawBoxes(ctx, lv, st, cam) {
  for (const key in lv.boxes) {
    const k = +key, tx = k % lv.w, ty = (k / lv.w) | 0;
    const x = tx * TILE - cam;
    if (x < -TILE || x > VW) continue;
    const b = st.boxes[k];
    const y = ty * TILE - (b && b.t > 0 ? Math.round(Math.sin((1 - b.t / 0.2) * Math.PI) * 4) : 0);
    if (b) {                                        // spent: a plain riveted crate
      R(ctx, x, y, TILE, TILE, '#2a1a10'); R(ctx, x + 1, y + 1, TILE - 2, TILE - 2, '#7a5530');
      R(ctx, x + 1, y + 1, TILE - 2, 1, '#9a7448'); R(ctx, x + 1, y + TILE - 3, TILE - 2, 2, '#5a3a20');
      [[2, 2], [12, 2], [2, 12], [12, 12]].forEach((q) => R(ctx, x + q[0], y + q[1], 2, 2, '#3a2414'));
      continue;
    }
    const glow = ((G.t * 3 + tx * 0.4) | 0) % 4;
    R(ctx, x, y, TILE, TILE, '#3a2410');
    R(ctx, x + 1, y + 1, TILE - 2, TILE - 2, glow === 0 ? '#ffd65a' : '#f2c230');
    R(ctx, x + 1, y + 1, TILE - 2, 1, '#fff0b0'); R(ctx, x + 1, y + 1, 1, TILE - 2, '#fff0b0');
    R(ctx, x + 1, y + TILE - 2, TILE - 2, 1, '#b98f1c'); R(ctx, x + TILE - 2, y + 1, 1, TILE - 2, '#b98f1c');
    [[2, 2], [12, 2], [2, 12], [12, 12]].forEach((q) => R(ctx, x + q[0], y + q[1], 2, 2, '#b98f1c'));
    drawText(ctx, '?', x + 6, y + 5, '#7a3f1c');
    R(ctx, x + 7, y + 4, 2, 1, '#7a3f1c');
  }
}
function drawSprings(ctx, lv, st, cam) {
  for (let i = 0; i < lv.springs.length; i++) {
    const sp = lv.springs[i], x = Math.round(sp.x - cam);
    if (x < -16 || x > VW + 16) continue;
    const c = st.spr[i] || 0;
    const hgt = c > 0.2 ? 5 : (c > 0 ? 13 : 9);
    const top = sp.y - hgt;
    R(ctx, x - 7, sp.y - 3, 14, 3, '#3a3852'); R(ctx, x - 7, sp.y - 3, 14, 1, '#6b7190');
    for (let k = 0; k < 3; k++) {
      const yy = top + 3 + Math.round(((sp.y - 3 - top - 3) * k) / 3);
      R(ctx, x - 5, yy, 10, 1, k % 2 ? '#8a90b0' : '#cfd3e6');
    }
    R(ctx, x - 1, top + 3, 2, sp.y - 3 - top - 3, '#6b7190');
    R(ctx, x - 8, top, 16, 3, '#e02f3f'); R(ctx, x - 8, top, 16, 1, '#ff9a9a'); R(ctx, x - 8, top + 2, 16, 1, '#8f1524');
  }
}
function drawMovers(ctx, lv, st, theme, cam) {
  const set = TILES[theme];
  for (let i = 0; i < lv.movers.length; i++) {
    const q = moverAt(lv.movers[i], st.t), x = Math.round(q[0] - cam), y = Math.round(q[1]);
    if (x < -MOVER_W || x > VW) continue;
    // a hazard-striped lift that reads the same in every theme
    R(ctx, x, y, MOVER_W, 7, '#16121c');
    R(ctx, x + 1, y + 1, MOVER_W - 2, 1, '#fff6d0');
    for (let r = 2; r < 5; r++) for (let i = 1; i < MOVER_W - 1; i++) {
      R(ctx, x + i, y + r, 1, 1, (((i + r + ((q[0] | 0) & 7)) >> 2) & 1) ? '#f2c230' : '#2a2418');
    }
    R(ctx, x + 1, y + 5, MOVER_W - 2, 1, '#8a6a1c');
    ctx.globalAlpha = 0.35; R(ctx, x + 2, y + 9, MOVER_W - 4, 2, '#000000'); ctx.globalAlpha = 1;
    R(ctx, x + 6, y + 7, 4, 3, '#16121c'); R(ctx, x + MOVER_W - 10, y + 7, 4, 3, '#16121c');
    const sp = ((G.t * 10) | 0) % 2;
    R(ctx, x + 7 + sp, y + 8, 1, 1, '#cfd3e6'); R(ctx, x + MOVER_W - 9 - sp, y + 8, 1, 1, '#cfd3e6');
  }
}

function drawExit(ctx, lv, cam) {
  if (!lv.exit) return;
  const x = Math.round(lv.exit.x - cam), y = lv.exit.y;
  if (x < -40 || x > VW + 40) return;
  if (lv.exitArt === 'rover') { drawRoverExit(ctx, x, y); return; }
  box(ctx, x - 10, y - 28, 20, 28, '#0b1030', '#2f6bff');
  const g = ((G.t * 6) | 0) % 3;
  for (let i = 0; i < 4; i++) R(ctx, x - 7, y - 24 + i * 6 + g, 14, 1, '#2f6bff');
  R(ctx, x + 5, y - 14, 2, 2, '#9fc0ff');
  const by = y - 44 + Math.round(Math.sin(G.t * 3) * 2);
  box(ctx, x - 30, by, 60, 12, '#ffffff', '#2f6bff');
  drawText(ctx, 'READ MORE', x, by + 2, '#1b4fd6', { align: 'center' });
  R(ctx, x - 26, by + 10, 53, 1, '#1b4fd6');
}

function drawCheckpoints(ctx, lv, st, cam) {
  lv.checkpoints.forEach((c, i) => {
    const x = Math.round(c.x - cam), y = c.y;
    if (x < -20 || x > VW + 20) return;
    const on = i <= st.cp;
    R(ctx, x - 1, y - 12, 2, 12, '#6b4a2a');
    box(ctx, x - 9, y - 26, 18, 14, '#a9793f', '#6b4a2a');
    R(ctx, x - 6, y - 23, 4, 3, '#f4f1e8'); R(ctx, x + 2, y - 22, 4, 4, '#ffe9a8'); R(ctx, x - 3, y - 17, 5, 3, '#f4f1e8');
    if (on) {
      line(ctx, x - 5, y - 22, x + 4, y - 20, '#e02f3f'); line(ctx, x + 4, y - 20, x - 1, y - 16, '#e02f3f');
      line(ctx, x - 1, y - 16, x - 5, y - 22, '#e02f3f');
      if (((G.t * 3) | 0) % 2) R(ctx, x - 1, y - 30, 2, 2, '#7ed957');
    }
  });
}

function drawPickups(ctx, lv, st, cam) {
  for (let i = 0; i < lv.pickups.length; i++) {
    if (st.taken[i]) continue;
    const k = lv.pickups[i];
    const x = k.x - cam;
    if (x < -12 || x > VW + 12) continue;
    const bob = Math.round(Math.sin(G.t * 4 + k.x * 0.1) * 2);
    if (k.type === 'clue') {
      const w = Math.max(2, Math.round(Math.abs(Math.cos(G.t * 3.5 + k.x * 0.05)) * 8));
      ctx.drawImage(lv.clueArt === 'ice' ? SPR.ice : SPR.pin, Math.round(x - w / 2), k.y - 5 + bob, w, 9);
      const tw = (G.t * 1.3 + k.x * 0.013) % 1;
      if (tw < 0.12) {
        const sx = Math.round(x) + 4, sy = k.y - 6 + bob, a = tw < 0.06 ? 1 : 2;
        R(ctx, sx, sy - a, 1, a * 2 + 1, '#ffffff'); R(ctx, sx - a, sy, a * 2 + 1, 1, '#ffffff');
      }
    } else {
      const img = k.type === 'cocoa' ? SPR.cocoa : SPR.yarn;
      if (((G.t * 5) | 0) % 6 === 0) R(ctx, Math.round(x) - 7, k.y - 7 + bob, 14, 14, '#ffffff');
      ctx.drawImage(img, Math.round(x - 5), k.y - 5 + bob);
    }
  }
}

// skins (optional) swaps an enemy's look for one stage: { suit: 'hazmat' }.
function drawEnemies(ctx, st, cam, skins) {
  for (let i = 0; i < st.ents.length; i++) {
    const e = st.ents[i];
    const x = Math.round(e.x - cam), y = Math.round(e.y);
    if (x < -24 || x > VW + 24) continue;
    const fl = e.flash > 0;
    if (e.kind === 'marmot') {
      const set = SPR[e.type], f = ((G.t * 8 + i) | 0) % 2;
      const img = fl ? set.white : (e.dir > 0 ? set.r[f] : set.l[f]);
      ctx.drawImage(img, x - 8, y - img.height);
    } else if (e.kind === 'germ') {
      const set = SPR[e.type], f = ((G.t * 5 + i) | 0) % 2;
      if (e.life > 0 && e.life < 1.2 && ((G.t * 12) | 0) % 2) continue;
      ctx.drawImage(fl ? set.white : set.f[f], x - 7, y - 13);
    } else if (e.kind === 'hopper') {
      const set = SPR[e.type], f = e.air ? 1 : 0;
      const img = fl ? set.white : (e.dir > 0 ? set.r[f] : set.l[f]);
      if (!e.air && e.cd < 0.18) ctx.drawImage(img, x - 7, y - img.height + 2, 14, img.height - 2);
      else ctx.drawImage(img, x - 6, y - img.height);
    } else if (e.type === 'suit') {
      const set = (skins && skins.suit && SPR[skins.suit]) || SPR.suit, f = e.wind > 0 ? 0 : ((G.t * 5 + i) | 0) % 2;
      const img = fl ? (e.dir > 0 ? set.whiteR : set.whiteL) : (e.dir > 0 ? set.r[f] : set.l[f]);
      ctx.drawImage(img, x - 8, y - 18);
      if (e.wind > 0) drawText(ctx, '!', x - 2, y - 28, ((G.t * 16) | 0) % 2 ? '#ffffff' : '#e02f3f');
    } else if (e.type === 'drone') {
      const f = ((G.t * 14) | 0) % 2;
      ctx.drawImage(fl ? SPR.drone.white : SPR.drone.f[f], x - 8, y - 8);
      if (e.cd < 0.35 && e.cd > 0) R(ctx, x - 1, y, 2, 2, '#ffb0b0');
    }
  }
}

// ---- lights out -------------------------------------------------------------
// A stage with dark: true is black except for a pool of light around him and a
// torch beam ahead. Pickups, checkpoints and the exit glow when they are near;
// whatever else is out there shows only its eyes.
let DARK_C = null;
function darkDisc(g, cx, cy, r, a) {
  g.globalAlpha = a;
  for (let dy = -r; dy <= r; dy++) {
    const hw = Math.floor(Math.sqrt(r * r - dy * dy));
    g.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1);
  }
}
function drawDarkness(ctx, lv, st, cam) {
  if (!DARK_C) DARK_C = makeCanvas(VW, VH);
  const g = DARK_C.getContext('2d'), p = st.p;
  const px = Math.round(p.x - cam), py = Math.round(p.y) - 11;
  const fl = REDUCED ? 0 : (((G.t * 9) | 0) % 7 === 0 ? 1 : 0);           // the torch flickers
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.fillStyle = '#03040a'; g.fillRect(0, 0, VW, VH);
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000000';
  if (p.dead <= 0) {
    darkDisc(g, px, py, 40 - fl, 0.4); darkDisc(g, px, py, 31 - fl, 0.6); darkDisc(g, px, py, 23, 1);
    for (let d = 10; d < 122; d++) {                                      // the beam
      const hh = Math.round(5 + d * 0.27);
      g.globalAlpha = d < 66 ? 0.85 : (d < 94 ? 0.55 : 0.28);
      g.fillRect(px + p.face * d, py - hh, 1, hh * 2 + 1);
    }
  }
  for (let i = 0; i < lv.pickups.length; i++) {
    if (st.taken[i]) continue;
    const k = lv.pickups[i], x = Math.round(k.x - cam);
    if (x < -10 || x > VW + 10 || Math.abs(k.x - p.x) > 130) continue;
    darkDisc(g, x, k.y - 1, 9, 0.35); darkDisc(g, x, k.y - 1, 6, 0.9);
  }
  lv.checkpoints.forEach((c) => { const x = Math.round(c.x - cam); if (x > -20 && x < VW + 20) darkDisc(g, x, c.y - 18, 13, 0.75); });
  if (lv.exit) { const x = Math.round(lv.exit.x - cam); if (x > -40 && x < VW + 40) darkDisc(g, x, lv.exit.y - 24, 36, 0.8); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  ctx.globalAlpha = 0.9; ctx.drawImage(DARK_C, 0, 0); ctx.globalAlpha = 1;
  for (let i = 0; i < st.ents.length; i++) {                              // eyes in the dark
    const e = st.ents[i], x = Math.round(e.x - cam), y = Math.round(e.y);
    if (x < -8 || x > VW + 8) continue;
    if (((G.t * 2 + i * 0.37) % 3) < 0.12) continue;                       // a blink
    if (e.type === 'suit') R(ctx, x - 3 + (e.dir > 0 ? 1 : 0), y - 15, 5, 1, '#7fd3ff');
    else if (e.type === 'drone') R(ctx, x - 1, y - 1, 2, 2, ((G.t * 6) | 0) % 2 ? '#ff5a5a' : '#8a1f1f');
    else if (e.kind === 'germ') { R(ctx, x - 3, y - 8, 1, 1, '#d8dce4'); R(ctx, x + 1, y - 8, 1, 1, '#d8dce4'); }
    else { R(ctx, x - 2, y - 6, 1, 1, '#ffb0b0'); R(ctx, x + 1, y - 6, 1, 1, '#ffb0b0'); }
  }
}

function drawShots(ctx, st, cam) {
  for (let i = 0; i < st.shots.length; i++) {
    const s = st.shots[i];
    const x = Math.round(s.x - cam), y = Math.round(s.y);
    if (s.type === 'paper') {
      ctx.save(); ctx.translate(x, y - 3);
      if (((G.t * 16) | 0) % 2) ctx.scale(-1, 1);
      ctx.drawImage(SPR.paper, -3, -3); ctx.restore();
    } else if (s.type === 'bar') {
      R(ctx, x - 7, y - 6, 14, 7, '#ffffff'); R(ctx, x - 6, y - 5, 12, 5, '#07060c');
    } else if (s.type === 'puff') {
      const a = s.life / 0.5;
      for (let k = 0; k < 9; k++) {
        const px = x + (((k * 37) % 20) - 10) * (1.2 - a * 0.4), py = y - 7 + (((k * 53) % 12) - 6);
        R(ctx, Math.round(px) - 2, Math.round(py) - 2, k % 2 ? 4 : 3, k % 2 ? 4 : 3, k % 3 ? '#16121c' : '#3a3852');
      }
    } else if (s.type === 'bubble') {
      const w = s.word.length * 6 + 5;
      box(ctx, x - (w >> 1), y - 11, w, 11, '#ffffff', '#16121c');
      drawText(ctx, s.word, x - (w >> 1) + 3, y - 9, '#16121c');
    } else if (s.type === 'wave') {
      const f = ((G.t * 14) | 0) % 2;
      R(ctx, x - 4, y - 5 - f * 3, 8, 5 + f * 3, '#ffffff'); R(ctx, x - 2, y - 9, 4, 4, '#f2c230');
    }
  }
}

function heroFrame(p) {
  if (p.tossT > 0) return p.ground ? 'toss' : 'tossAir';
  if (!p.ground) return p.vy < 0 ? 'jump' : 'fall';
  if (Math.abs(p.vx) > 10) return 'run' + (((p.runT * 11) | 0) % 4);
  return ((G.t * 2) | 0) % 2 ? 'idle1' : 'idle0';
}
function drawPlayer(ctx, st, cam, sq) {
  const p = st.p;
  if (p.dead > 0) return;
  if (p.inv > 0 && ((G.t * 18) | 0) % 2) return;
  const x = Math.round(p.x - cam) - 8, y = Math.round(p.y) - 24;
  ctx.globalAlpha = 0.3;                            // a soft shadow keeps feet readable on busy floors
  if (p.ground) R(ctx, x + 3, Math.round(p.y) - 1, 10, 1, '#000000');
  ctx.globalAlpha = 1;
  const set = G.heroSpr, side = p.face > 0 ? 'r' : 'l';
  if (p.frenzy > 0) {
    ctx.globalAlpha = 0.35;
    ctx.drawImage(set.white[side], x - p.face * 5, y); ctx.drawImage(set.white[side], x - p.face * 10, y);
    ctx.globalAlpha = 1;
  }
  const img = set[side][heroFrame(p)];
  if (sq && sq.t > 0 && !REDUCED) {
    const k = sq.t / 0.12, w = sq.k === 'land' ? Math.round(16 + 4 * k) : Math.round(16 - 3 * k);
    const h = sq.k === 'land' ? Math.round(24 - 4 * k) : Math.round(24 + 3 * k);
    ctx.drawImage(img, x + 8 - (w >> 1), y + 24 - h, w, h);
  } else ctx.drawImage(img, x, y);
}

// While the yarn lasts, he connects everything on screen to everything else.
function drawFrenzy(ctx, lv, st, cam) {
  const p = st.p;
  if (p.frenzy <= 0) return;
  if (p.frenzy < 1.5 && ((G.t * 10) | 0) % 2) return;
  const px = p.x - cam, py = p.y - 12;
  let n = 0;
  st.ents.forEach((e) => {
    const x = e.x - cam;
    if (x > -10 && x < VW + 10 && n++ < 8) line(ctx, px, py, x, e.y - e.h / 2, '#e02f3f');
  });
  for (let i = 0; i < lv.pickups.length && n < 14; i++) {
    const k = lv.pickups[i], x = k.x - cam;
    if (!st.taken[i] && x > 0 && x < VW) { line(ctx, px, py, x, k.y, '#8f1524'); n++; }
  }
}

function drawBoss(ctx, st, cam) {
  const b = st.boss;
  if (!b) return;
  const x = Math.round(b.x - cam), y = Math.round(b.y);
  if (b.state === 'down') { drawBossDown(ctx, b, x, y); return; }
  const L = EPISODE.boss.look;
  const white = b.flash > 0;
  const C = (c) => (white ? '#ffffff' : c);
  const squash = b.state === 'stomp' && !b.air && b.n === 0 ? Math.min(4, Math.round(b.t * 8)) : 0;
  const top = y - b.h + squash;
  const wob = Math.round(Math.sin(G.t * 5) * 1);
  // something peeking out at the hem, coat, lumps
  R(ctx, x + 9, y - 5, 7, 3, C(L.tail));
  R(ctx, x - 13, top + 14, 26, b.h - 14 - squash, C(L.coat));
  R(ctx, x - 13, top + 14, 4, b.h - 14 - squash, C(L.coatLo));
  R(ctx, x - 14 + wob, top + 22, 3, 6, C(L.coat)); R(ctx, x + 12 - wob, top + 34, 3, 6, C(L.coat));
  R(ctx, x - 1, top + 14, 2, b.h - 16 - squash, C(L.coatLo));
  R(ctx, x - 13, top + 30, 26, 3, C(L.belt)); R(ctx, x - 2, top + 29, 5, 5, C(L.buckle));
  for (let i = 0; i < 3; i++) R(ctx, x + 4, top + 18 + i * 5, 2, 2, C(L.belt));
  // sleeves and whatever is in them
  R(ctx, x - 17, top + 16, 5, 14, C(L.sleeve)); R(ctx, x + 12, top + 16, 5, 14, C(L.sleeve));
  R(ctx, x - 17, top + 30, 4, 3, C(L.paw)); R(ctx, x + 13, top + 30, 4, 3, C(L.paw));
  // collar, shadowed face, redaction bar, hat (the disguise comes apart as it takes hits)
  const phase = bossPhase(b), dizzy = b.state === 'dizzy';
  R(ctx, x - 9, top + 4, 18, 11, C('#16121c'));
  R(ctx, x - 12, top + 11, 24, 4, C(L.collar));
  if (dizzy) {                                     // the bar has slipped: two worried eyes
    R(ctx, x - 6, top + 5, 4, 4, C('#ffffff')); R(ctx, x + 2, top + 5, 4, 4, C('#ffffff'));
    const e = ((G.t * 8) | 0) % 2;
    R(ctx, x - 5 + e, top + 6, 2, 2, C('#07060c')); R(ctx, x + 3 + e, top + 6, 2, 2, C('#07060c'));
    R(ctx, x - 9, top + 11, 18, 4, C('#ffffff')); R(ctx, x - 8, top + 12, 16, 2, C('#07060c'));
    for (let i = 0; i < 3; i++) {
      const a = G.t * 7 + i * 2.09;
      R(ctx, Math.round(x + Math.cos(a) * 13) - 1, Math.round(top - 9 + Math.sin(a) * 4), 2, 2, '#f2c230');
    }
  } else {
    R(ctx, x - 9, top + 6, 18, 5, C('#ffffff')); R(ctx, x - 8, top + 7, 16, 3, C('#07060c'));
  }
  if (phase === 0) {
    R(ctx, x - 15, top + 2, 30, 3, C(L.hat)); R(ctx, x - 9, top - 4, 18, 6, C(L.hat));
    R(ctx, x - 9, top, 18, 2, C(L.hatBand));
  } else {                                         // hat gone: suspicious up there
    R(ctx, x - 8, top, 16, 5, C(L.top)); R(ctx, x - 9, top - 2, 4, 4, C(L.topTip)); R(ctx, x + 5, top - 2, 4, 4, C(L.topTip));
    if (L.kernels) for (let k = 0; k < 4; k++) R(ctx, x - 6 + k * 4, top + 1 + (k % 2) * 2, 2, 1, C(L.kernels));
  }
  if (phase === 2) {                               // someone is looking out between the buttons
    R(ctx, x - 6, top + 22, 9, 5, C('#16121c'));
    R(ctx, x - 5, top + 23, 2, 2, C('#ffffff')); R(ctx, x - 1, top + 23, 2, 2, C('#ffffff'));
  }
  R(ctx, x - 10, y - 2, 8, 2, C('#16121c')); R(ctx, x + 2, y - 2, 8, 2, C('#16121c'));
}

// the empty disguise on the floor; shared by the boss fight and the ending
function drawPile(ctx, x, y) {
  const L = EPISODE.boss.look;
  R(ctx, x - 18, y - 4, 36, 4, L.coat); R(ctx, x - 14, y - 6, 20, 2, L.coatLo);
  R(ctx, x + 14, y - 5, 16, 2, L.hat); R(ctx, x + 17, y - 9, 10, 4, L.hat);
}

function drawBossDown(ctx, b, x, y) {
  const t = b.t, L = EPISODE.boss.look;
  if (t < 0.9) {                                   // shudder before it comes apart
    const sh = ((G.t * 40) | 0) % 2 ? 2 : -2;
    R(ctx, x - 13 + sh, y - 38, 26, 38, ((G.t * 20) | 0) % 2 ? '#ffffff' : L.coat);
    R(ctx, x - 15 + sh, y - 50, 30, 3, L.hat); R(ctx, x - 9 + sh, y - 56, 18, 6, L.hat);
    return;
  }
  // disguise on the floor, three of them revealed
  drawPile(ctx, x, y);
  const img = SPR.reveal[EPISODE.boss.reveal];
  const fall = Math.min(1, Math.max(0, (t - 2.0) / 0.5));
  for (let i = 0; i < 3; i++) {
    const stackY = y - 4 - i * 12, stackX = x - 8 + Math.round(Math.sin(G.t * 6 + i) * (i + 1) * 0.7);
    const landX = x - 34 + i * 22, landY = y;
    const mx = Math.round(stackX + (landX - stackX) * fall), my = Math.round(stackY + (landY - stackY) * fall - Math.sin(fall * 3.14) * 14);
    ctx.drawImage(img, mx, my - 13);
  }
}

function drawHud(ctx, lv, st, time) {
  const p = st.p;
  for (let i = 0; i < p.maxHp; i++) ctx.drawImage(i < p.hp ? SPR.heart : SPR.heartEmpty, 4 + i * 8, 3);
  drawText(ctx, ('00000' + ((G.run ? G.run.score : 0) + st.score)).slice(-6), 4, 12, '#ffffff', { shadow: '#07060c' });
  if (st.combo > 1) drawText(ctx, 'X' + st.combo, 44, 12, ((G.t * 10) | 0) % 2 ? '#f2c230' : '#ff4d9a', { shadow: '#07060c' });
  if (p.frenzy > 0) { R(ctx, 4, 21, 42, 3, '#07060c'); R(ctx, 5, 22, Math.round((p.frenzy / 7) * 40), 1, '#e02f3f'); }
  const b = st.boss;
  if (!b) drawText(ctx, fmtTime(time), VW / 2, 3, '#ffffff', { align: 'center', shadow: '#07060c' });
  if (lv.cluesTotal > 0) {
    drawText(ctx, st.clues + '/' + lv.cluesTotal, VW - 4, 3, '#ffffff', { align: 'right', shadow: '#07060c' });
    ctx.drawImage(lv.clueArt === 'ice' ? SPR.ice : SPR.pin, VW - 14 - textWidth(st.clues + '/' + lv.cluesTotal), 2);
  }
  if (lv.factsTotal) drawText(ctx, 'FACTS ' + lv.factsSeen + '/' + lv.factsTotal, VW - 4, 12, '#7ed957', { align: 'right', shadow: '#07060c' });
  if (b && b.state !== 'down') {
    drawText(ctx, EPISODE.boss.bar, VW - 4, 3, '#ffffff', { align: 'right', shadow: '#07060c' });
    const seg = 7, bx = VW - 10 - textWidth(EPISODE.boss.bar) - b.maxHp * (seg + 1);
    R(ctx, bx - 1, 3, b.maxHp * (seg + 1) + 1, 7, '#07060c');
    for (let i = 0; i < b.maxHp; i++) {
      R(ctx, bx + i * (seg + 1), 4, seg, 5, i < b.hp ? (b.state === 'dizzy' ? '#f2c230' : '#e02f3f') : '#3a3852');
    }
  }
}


// The rover itself, waiting at the end of the moon stage. Count the wheels.
function drawRoverExit(ctx, x, y) {
  const bob = Math.round(Math.sin(G.t * 2) * 1);
  R(ctx, x - 16, y - 20 + bob, 28, 3, '#4a6fd8'); R(ctx, x - 16, y - 20 + bob, 28, 1, '#9fc0ff');      // solar panel
  box(ctx, x - 17, y - 17 + bob, 32, 9, '#f4f1e8', '#b9b6aa');                                         // body
  R(ctx, x - 12, y - 14 + bob, 6, 3, '#3a3f4a'); R(ctx, x + 2, y - 14 + bob, 8, 1, '#e02f3f');
  R(ctx, x + 10, y - 30 + bob, 2, 13, '#3a3f4a'); box(ctx, x + 7, y - 33 + bob, 8, 5, '#16121c', '#3a3f4a'); // mast
  R(ctx, x + 12, y - 31 + bob, 2, 1, ((G.t * 3) | 0) % 2 ? '#f2c230' : '#7a5a10');
  const spin = ((G.t * 6) | 0) % 2;
  [x - 13, x - 3, x + 7].forEach((wx) => {                                                               // three wheels
    box(ctx, wx - 3, y - 7, 7, 7, '#3a3f4a', '#16121c'); R(ctx, wx + (spin ? 0 : -1), y - 5, 1, 3, '#8a909d');
  });
  R(ctx, x + 15, y - 3, 1, 1, ((G.t * 9) | 0) % 2 ? '#f2c230' : '#e02f3f');                            // where the fourth one was
  const by = y - 52 + Math.round(Math.sin(G.t * 3) * 2);
  box(ctx, x - 34, by, 68, 12, '#ffffff', '#2f6bff');
  drawText(ctx, 'READ MORE', x, by + 2, '#1b4fd6', { align: 'center' });
  R(ctx, x - 26, by + 10, 53, 1, '#1b4fd6');
}
