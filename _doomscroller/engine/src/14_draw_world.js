// ---------------------------------------------------------------------------
// Everything that stands, moves or flies in a level: boxes, springs, lifts, the
// exit, checkpoints, pickups, enemies, shots, and him. World pixels = units x S;
// cam is the left edge of the screen in world pixels. The lights each thing gives
// off, and the glow drawn after the light, live beside it.
// ---------------------------------------------------------------------------
function hasSheet(n) { return !!(Assets.img(n) && Assets.meta(n)); }
function onScreen(x, m) { return x > -m && x < W + m; }
// A soft shadow on whatever ground lies below a thing that is in the air or on its feet.
function groundBelow(lv, x, y, st) {                      // units in, px out; -1 over a pit. st: to know whether a bridge of ice is there. Water counts from above; somebody in it stands on its bottom
  const tx = Math.floor(x / TILE);
  for (let ty = Math.max(0, Math.floor((y - 1) / TILE)); ty < lv.h; ty++) { const t = tileAt(lv, tx, ty); if (t === T_SOLID || t === T_ONEWAY || t === T_BOX || t === T_VANISH || (t === T_PUDDLE && y <= ty * TILE + 1) || (t === T_ICE && st && iceHolds(lv, st, tx))) return ty * TPX; }
  return -1;
}
function dropShade(g, lv, x, y, w, cam, st) {
  const gy = groundBelow(lv, x, y, st);
  if (gy < 0) return;
  const d = gy - y * S, k = clamp(1 - d / 110, 0, 1);
  if (k <= 0) return;
  const s = footShade(w * (0.6 + 0.4 * k));
  g.globalAlpha = 0.25 + 0.65 * k; g.drawImage(s, Math.round(x * S - cam - s.width / 2), gy - 1); g.globalAlpha = 1;
}

// ---- boxes, springs, lifts --------------------------------------------------------
function drawBoxes(g, lv, st, cam, t) {
  const art = hasSheet('box_q');
  for (const key in lv.boxes) {
    const k = +key, tx = k % lv.w, x = tx * TPX - cam, b = st.boxes[k];
    if (x < -TPX || x > W) continue;
    const y = ((k / lv.w) | 0) * TPX - (b && b.t > 0 ? Math.round(Math.sin((1 - b.t / 0.2) * Math.PI) * 10) : 0);
    if (art) drawSpr(g, 'box_q', b ? 'spent' : 'idle', t + tx * 0.13, x + 16, y + 32);
    else { R(g, x, y, 32, 32, '#2a1a10'); R(g, x + 2, y + 2, 28, 28, b ? '#5a3f26' : '#d99a2b'); if (!b) txt(g, '?', x + 16, y + 8, 'body', '#2a1a10', { align: 'c' }); }
  }
}
function drawSprings(g, lv, st, cam) {
  const art = hasSheet('spring');
  for (let i = 0; i < lv.springs.length; i++) {
    const q = lv.springs[i], x = Math.round(q.x * S - cam), y = q.y * S, c = st.spr[i] || 0;
    if (!onScreen(x, 24)) continue;
    if (art) drawSpr(g, 'spring', c > 0.22 ? 'down' : (c > 0 ? 'up' : 'rest'), 0, x, y, c > 0 && c < 0.22 ? { sy: 1 + c * 1.4 } : undefined);
    else { const h = c > 0.2 ? 10 : (c > 0 ? 28 : 18); R(g, x - 14, y - 5, 28, 5, '#3a3852'); R(g, x - 3, y - h, 6, h - 4, '#8a90b0'); R(g, x - 16, y - h, 32, 6, RED); }
  }
}
// A lift hangs on two cables from something above the picture.
function drawMovers(g, lv, st, cam, t) {
  const art = hasSheet('lift') && partSize('lift', 'lift')[0];
  for (let i = 0; i < lv.movers.length; i++) {
    const q = moverAt(lv.movers[i], st.t), x = Math.round(q[0] * S - cam), y = Math.round(q[1] * S);
    if (x < -100 || x > W + 4) continue;
    for (let k = 0; k < 2; k++) {
      const cx = x + (k ? 83 : 11);
      R(g, cx, 0, 2, y, '#14121c'); R(g, cx, 0, 1, y, '#4b485e');
      for (let c = mod(y, 22) - 22; c < y - 8; c += 22) R(g, cx - 1, c, 4, 3, '#2a2836');
    }
    if (art) drawPart(g, 'lift', 'lift', x + 48, y + 20 - (st.p.ride === i ? 0 : 1));
    else { R(g, x, y, 96, 14, '#16121c'); R(g, x + 1, y + 1, 94, 2, '#fff6d0'); for (let c = 0; c < 12; c++) R(g, x + 2 + c * 8, y + 4, 4, 7, '#f2c230'); }
  }
}

// ---- checkpoints and the exit --------------------------------------------------------
function drawCheckpoints(g, lv, st, cam, t) {
  const art = hasSheet('checkpoint');
  for (let i = 0; i < lv.checkpoints.length; i++) {
    const c = lv.checkpoints[i], x = Math.round(c.x * S - cam), y = c.y * S, on = i <= st.cp;
    if (!onScreen(x, 40)) continue;
    if (art) drawSpr(g, 'checkpoint', on ? 'on' : 'off', t, x, y);
    else { R(g, x - 2, y - 24, 4, 24, '#6b4a2a'); R(g, x - 18, y - 52, 36, 28, '#a9793f'); if (on) rope(g, x - 10, y - 44, x + 8, y - 36, 3, RED); }
  }
}
function isHatch(lv) { return lv.exitArt === 'hatch' && hasSheet('exit_hatch'); }
// The front of the collar again, over him, while he drops in behind it.
const HATCH_LIP = 14;                                      // px above the ground where the near edge of the opening is
function drawHatchLip(g, lv, cam, t) {
  const m = Assets.meta('exit_hatch'), im = Assets.img('exit_hatch'), f = animFrame(m, 'idle', t), y0 = m.anchor[1] - HATCH_LIP;
  g.drawImage(im, (f % m.cols) * m.cell[0], y0, m.cell[0], m.cell[1] - y0, Math.round(lv.exit.x * S - cam) - m.anchor[0], lv.exit.y * S - HATCH_LIP, m.cell[0], m.cell[1] - y0);
}
function drawExit(g, lv, cam, t, st) {
  if (!lv.exit) return;
  const x = Math.round(lv.exit.x * S - cam), y = lv.exit.y * S;
  if (!onScreen(x, 110)) return;
  if (lv.exitArt === 'rover' && hasSheet('rover')) { g.drawImage(footShade(84), x + 34, y - 1); drawSpr(g, 'rover', 'idle', t, x + 78, y); }
  if (isHatch(lv)) { drawSpr(g, 'exit_hatch', 'idle', t, x, y); return; }
  if (hasSheet('exit')) {
    drawSpr(g, 'exit', 'idle', t, x, y);
    if (Post.gl) { g.globalCompositeOperation = 'multiply'; R(g, x - 18, y - 68, 36, 69, '#86a8e8'); g.globalCompositeOperation = 'source-over'; }       // the shader makes it glow: painted white it would be a blank slab
  }
  else { R(g, x - 20, y - 60, 40, 60, '#0b1030'); R(g, x - 18, y - 58, 36, 58, '#1c3f9f'); for (let i = 0; i < 4; i++) R(g, x - 14, y - 50 + i * 12 + (((t * 6) | 0) % 6), 28, 2, '#5f9bff'); }
}
// The way out of every rabbit hole: a link.
function drawExitSign(g, lv, cam, t) {
  if (!lv.exit) return;
  const hatch = isHatch(lv), x = Math.round(lv.exit.x * S - cam) - (hatch ? 24 : 0), y = lv.exit.y * S - (hatch ? 84 : 94) + (REDUCED ? 0 : Math.round(Math.sin(t * 2.6) * 2));
  if (!onScreen(x, 90)) return;
  const w = txtW('READ MORE', 'ui') + 16;
  R(g, x - (w >> 1), y + 2, w, 17, '#05040b'); R(g, x - (w >> 1), y, w, 17, paperCol('#f8f6ee', '#c6c4bd')); R(g, x - (w >> 1), y, w, 1, paperCol('#ffffff', '#d8d6cf')); R(g, x - (w >> 1), y + 16, w, 1, '#b9b3a0');
  R(g, x - 3, y + 17, 6, 2, '#b9b3a0'); R(g, x - 1, y + 19, 2, 2, '#b9b3a0');
  const link = paperCol('#1b4fd6', '#0a34b4');
  txt(g, 'READ MORE', x, y + 3, 'ui', link, { align: 'c' }); R(g, x - (w >> 1) + 8, y + 14, w - 16, 1, link);
}

// ---- pickups -----------------------------------------------------------------------------
const PICK_GLOW = { clue: '#ff5a6a', ice: '#7fdcff', cocoa: '#ffb347', yarn: '#ff3b4e' };
function pickArt(lv, type) { return type === 'clue' ? (lv.clueArt === 'ice' ? 'pick_ice' : 'pick_clue') : 'pick_' + type; }
function pickBob(k, t) { return Math.round(Math.sin(t * 3.4 + k.x * 0.1) * 3); }
function drawPickups(g, lv, st, cam, t) {
  for (let i = 0; i < lv.pickups.length; i++) {
    const k = lv.pickups[i], x = Math.round(k.x * S - cam);
    if (st.taken[i] || !onScreen(x, 20)) continue;
    drawPickup(g, lv, k.type, x, k.y * S + pickBob(k, t), t + k.x * 0.012);
  }
}
function drawPickup(g, lv, type, x, y, t, o) {
  const n = pickArt(lv, type);
  if (hasSheet(n)) { drawSpr(g, n, 'idle', t, x, y, o); return; }
  if (type === 'clue') hudClueIcon(g, lv.clueArt, x, y);
  else { R(g, x - 9, y - 8, 18, 16, '#14121f'); R(g, x - 8, y - 7, 16, 14, type === 'cocoa' ? '#b0703a' : RED); R(g, x - 8, y - 7, 16, 3, type === 'cocoa' ? '#fffaf0' : '#ff8b96'); }
}

// ---- enemies ----------------------------------------------------------------------------
// w: how wide its shadow is. up: how far a flyer floats above its own feet anchor. eyes: [dx, dy, w, h] facing right,
// px from the feet, and their colour: what still shows in the dark.
const ENEMY_LOOK = {
  cart: { w: 38, eyes: [[13, -24, 3, 3], [17, -24, 2, 3]], col: '#ffb347' }, bag: { w: 30, eyes: [[19, -38, 3, 3]], col: '#ffb347' }, pplane: { w: 26, eyes: [[8, -11, 3, 2]], col: '#ffe27a' }, peas: { w: 24, eyes: [[-7, -15, 3, 2], [4, -15, 3, 2]], col: '#fff2c4' },
  marmot: { w: 34, eyes: [[12, -16, 3, 3]], col: '#ffe14a' }, pheasant: { w: 26, eyes: [[13, -27, 2, 2]], col: '#ffb01f' },
  minirover: { w: 32, eyes: [[13, -23, 4, 4]], col: '#4fe3ff' }, robodog: { w: 34, eyes: [[13, -18, 7, 2]], col: '#ff4326' },
  germ: { w: 20, eyes: [[-4, -14, 2, 2], [3, -14, 2, 2]], col: '#d2ffab' }, dust: { w: 22, eyes: [[-5, -14, 2, 2], [3, -14, 2, 2]], col: '#fff2c4' }, orb: { w: 20, eyes: [[-2, -15, 5, 5]], col: '#ff5a68' },
  suit: { w: 26, eyes: [[1, -39, 7, 2]], col: '#7fe4ff' }, hazmat: { w: 28, eyes: [[0, -38, 9, 3]], col: '#ffe37a' }, guard: { w: 26, eyes: [[1, -39, 8, 2]], col: '#ff5a5a' },
  drone: { w: 30, eyes: [[-1, 2, 3, 3]], col: '#ff4a4a' },
  flea: { w: 20, eyes: [[4, -14, 2, 2]], col: '#ffd0a0' }, kernel: { w: 18, eyes: [[1, -13, 2, 2], [5, -13, 2, 2]], col: '#fff2b0' }, rock: { w: 22, eyes: [[1, -10, 2, 2], [6, -10, 2, 2]], col: '#bfe6ff' }, can: { w: 18, eyes: [[1, -13, 2, 2], [5, -13, 2, 2]], col: '#ffffff' },
};
const EO = { flip: false, flash: false, rot: 0, sx: 1, sy: 1, frame: undefined };          // one set of options, used again for every enemy
function enemyArt(e, skins) { return 'en_' + ((skins && skins[e.type]) || e.type); }
const ENEMY_AT = { anim: 'walk', t: 0, dy: 0 };
function enemyPose(e, i, st, t) {                            // fills ENEMY_AT and returns the drawing options
  const o = EO, P = ENEMY_AT;
  P.anim = 'walk'; P.t = t + i * 0.31; P.dy = 0;
  o.flip = e.dir < 0; o.flash = e.flash > 0.05; o.rot = 0; o.sx = o.sy = 1; o.frame = undefined;
  if (e.kind === 'germ') { P.anim = 'float'; o.flip = Math.cos(st.t * 1.1 + e.ph) < 0; P.dy = 4;
    if (e.type === 'pplane') o.rot = 0.12 * Math.sin(t * 1.7 + i); else { const q = 1 + 0.06 * Math.sin(t * 5 + i); o.sx = q; o.sy = 2 - q; } }      // paper tilts, it does not breathe
  else if (e.kind === 'drone') { P.anim = e.cd > 1.45 ? 'drop' : 'fly'; o.rot = clamp(e.dir * 0.07, -0.1, 0.1); }
  else if (e.kind === 'suit') { if (e.wind > 0) { P.anim = 'wind'; P.t = 0.4 - e.wind; } else if (e.cd > 1.95) P.anim = 'spray'; else if (Math.abs(e.x - st.p.x) > 220) P.t = 0; }
  else if (e.kind === 'hopper') {
    if (e.air) { P.anim = 'hop'; o.frame = e.vy < 0 ? 0 : 1; o.sy = 1 + clamp(Math.abs(e.vy) / 1400, 0, 0.16); o.sx = 2 - o.sy; }
    else { P.anim = 'sit'; if (e.cd < 0.2) { o.sy = 0.78; o.sx = 1.18; } }
  }
  return o;
}
function drawEnemies(g, lv, st, cam, t, skins) {
  for (let i = 0; i < st.ents.length; i++) {
    const e = st.ents[i], x = Math.round(e.x * S - cam), y = Math.round(e.y * S);
    if (!onScreen(x, 60)) continue;
    const L = ENEMY_LOOK[e.type] || ENEMY_LOOK.marmot, n = enemyArt(e, skins), fl = e.flash > 0.05;
    if (e.life > 0 && e.life < 1.2 && ((t * 12) | 0) % 2) continue;                    // a summoned one about to fade
    dropShade(g, lv, e.x, e.y, L.w, cam, st);
    const o = enemyPose(e, i, st, t);
    if (hasSheet(n)) drawSpr(g, n, ENEMY_AT.anim, ENEMY_AT.t, x, y + ENEMY_AT.dy, o);
    else drawEnemyStub(g, e, x, y, fl);
    if (e.wind > 0) hudZoom(g, x + e.dir * 2, y - 66, 1 + e.wind, (a, b) => txt(g, '!', a, b - 8, 'head', ((t * 16) | 0) % 2 ? '#ffffff' : RED, { align: 'c', outline: '#0a0814' }));
  }
}
function drawEnemyStub(g, e, x, y, fl) {
  const w = e.w * S, h = e.h * S, c = fl ? '#ffffff' : ({ marmot: '#a9774a', germ: '#6fcf57', suit: '#5a6078', drone: '#7d859c', hopper: '#c9a35a' })[e.kind];
  R(g, x - w / 2 - 1, y - h - 1, w + 2, h + 2, '#0a0814'); R(g, x - w / 2, y - h, w, h, c); R(g, x - w / 2, y - h, w, 2, '#ffffff');
  R(g, x + (e.dir > 0 ? 3 : -7), y - h + 5, 4, 4, '#0a0814');
}
// What is left of an enemy for a moment: flattened by his slippers, or sent spinning.
function drawCorpses(g, list, cam, skins) {
  for (let i = 0; i < list.length; i++) {
    const c = list[i], x = Math.round(c.x - cam), y = Math.round(c.y), n = 'en_' + ((skins && skins[c.type]) || c.type);
    if (!onScreen(x, 60) || !hasSheet(n)) continue;
    const anim = c.kind === 'germ' ? 'float' : (c.kind === 'drone' ? 'fly' : (c.kind === 'hopper' ? 'hop' : 'walk'));
    if (c.flat) drawSpr(g, n, anim, 0, x, y, { flip: c.face < 0, sy: Math.max(0.16, 0.5 - c.t * 4), sx: 1.3 + c.t * 2, flash: c.t < 0.05 });
    else { const h = c.h; g.save(); g.translate(x, y - h); g.rotate(c.rot); drawSpr(g, n, anim, 0, 0, h, { flip: c.face < 0, flash: c.t < 0.07, a: c.t > c.l - 0.18 && ((c.t * 30) | 0) % 2 ? 0.3 : 1 }); g.restore(); }
  }
}

// ---- shots -------------------------------------------------------------------------------
const SHOT_LOOKS = {};                                       // SHOT_LOOKS.tape = (g, s, x, y, t) draws a shot that is not a printout
function drawShots(g, st, cam, t) {
  for (let i = 0; i < st.shots.length; i++) {
    const s = st.shots[i], x = Math.round(s.x * S - cam), y = Math.round(s.y * S);
    if (!onScreen(x, 60)) continue;
    if (s.look && SHOT_LOOKS[s.look]) { SHOT_LOOKS[s.look](g, s, x, y, t); continue; }
    if (s.type === 'paper') {
      const k = Math.max(0, 1.3 - s.life), n = Math.min(14, k * 90), dx = -Math.sign(s.vx);
      g.globalAlpha = 0.35; R(g, x + dx * 4 - (dx < 0 ? n : 0), y - 8, n, 1, '#ffffff'); g.globalAlpha = 0.2; R(g, x + dx * 6 - (dx < 0 ? n * 0.7 : 0), y - 4, n * 0.7, 1, '#ffffff'); g.globalAlpha = 1;
      if (hasSheet('paper')) drawSpr(g, 'paper', 'idle', t * 1.6 + i * 0.2, x, y - 6, { flip: s.vx < 0 }); else { R(g, x - 5, y - 11, 10, 10, '#0a0814'); R(g, x - 4, y - 10, 8, 8, PAPER); }
    } else if (s.type === 'bar') {
      if (!hudPart(g, 'bar', x, y - 5)) { R(g, x - 14, y - 11, 28, 12, '#ffffff'); R(g, x - 13, y - 10, 26, 10, '#07060c'); }
      g.globalAlpha = 0.3; R(g, x - 8, y - 24, 1, 10, '#ffffff'); R(g, x + 7, y - 28, 1, 12, '#ffffff'); g.globalAlpha = 1;
    } else if (s.type === 'puff') drawInk(g, x, y, 1 - s.life / 0.5, s.dir || 1);
    else if (s.type === 'bubble') drawBubble(g, x, y, s.word, t, s.vx);
    else if (s.type === 'wave') drawWave(g, x, y, t, s);
  }
}
// The cloud a suit sprays: ink that grows, hangs and thins out. k = 0..1
function drawInk(g, x, y, k, dir) {
  for (let i = 0; i < 6; i++) {
    const h = hash01(i * 7 + 3), a = Math.min(1, k * 4), px = x + dir * (-22 + (i / 5) * 40 * a), py = y - 12 + (hash01(i * 11) - 0.5) * 20 * a - k * 8, s = (0.5 + h * 0.5) * (0.5 + a * 0.6);
    g.globalAlpha = k > 0.65 ? (1 - k) / 0.35 : 1;
    if (!hudPart(g, 'ink', px, py, { sx: s, sy: s, flip: i % 2 === 1 })) ventDisc(g, px, py, 9 * s + 2, i % 2 ? '#0b0a14' : '#1d1a2e');
  }
  g.globalAlpha = 1;
}
// The shader's bloom spreads the light of white paper into thin ink on it and turns the ink grey. So with the shader on,
// paper is painted darker and glows back up to white; without it, it has to be white by itself.
function paperCol(white, dim) { return Post.gl ? dim : white; }
// A word that flies: a printed speech bubble with its tail toward whoever said it.
function drawBubble(g, x, y, word, t, vx) {
  const w = txtW(word, 'ui', 1) + 16, h = 22, x0 = Math.round(x - w / 2), y0 = y - h + (REDUCED ? 0 : Math.round(Math.sin(t * 14 + x * 0.02))), d = vx < 0 ? 1 : -1;
  g.globalAlpha = 0.25; for (let i = 1; i < 4; i++) R(g, d > 0 ? x0 + w + i * 7 : x0 - i * 7 - 6, y0 + 4 + i * 3, 6, 2, '#ffffff'); g.globalAlpha = 1;
  R(g, x0 - 1, y0 + 1, w + 2, h - 2, '#0a0814'); R(g, x0 + 1, y0 - 1, w - 2, h + 2, '#0a0814');
  const pc = paperCol('#fffaf0', '#c9c2b2');
  R(g, x0, y0 + 1, w, h - 2, pc); R(g, x0 + 1, y0, w - 2, h, pc); R(g, x0 + 2, y0 + h - 3, w - 4, 2, paperCol('#d8cba6', '#a99d80'));
  const tx = d > 0 ? x0 + w - 10 : x0 + 6;
  for (let i = 0; i < 6; i++) { R(g, tx + (d > 0 ? i : -i) - 1, y0 + h + i - 1, 7 - i, 1, '#0a0814'); R(g, tx + (d > 0 ? i : -i), y0 + h + i - 1, 5 - i, 1, pc); }
  txt(g, word, x, y0 + 6, 'ui', '#08070f', { align: 'c', sp: 1 });
}
// A shock running along the floor: whatever lies there rears up, breaks and settles. Four frames per floor, painted once.
const WAVE_RAMP = { office: ['#2c0a16', '#5c1626', '#8f2438', '#c4475a', '#f0c27a'], bunker: ['#1c1a18', '#45403a', '#7d7466', '#b9ab90', '#efe3c4'], vault: ['#141a24', '#33425a', '#5f7896', '#a5bed6', '#eaf6ff'] };
const WAVES = {};
function waveSheet(name) {
  if (WAVES[name]) return WAVES[name];
  const ramp = (WAVE_RAMP[name] || WAVE_RAMP.bunker).map(hexRgb), w = 44, h = 34, c = makeCanvas(w * 4, h), g = c.getContext('2d'), im = g.createImageData(w * 4, h), d = im.data;
  for (let f = 0; f < 4; f++) for (let x = 0; x < w; x++) {
    const u = (x - 12) / 9, v = (x - 12) / 24, lift = f === 1 || f === 2 ? 1.1 : 1, top = (x < 12 ? Math.exp(-u * u) : Math.exp(-v * v * 1.6)) * 22 * lift + (x > 14 ? Math.sin(x * 0.7 + f * 1.6) * 1.6 : 0);
    for (let y = 0; y < h; y++) {
      const up = h - y, lip = x < 12 ? 0 : clamp((x - 12) / 26, 0, 1);
      if (up > top || (lip > 0.45 && (lip - 0.45) * 26 > LDITHER[(x & 3) + ((y & 3) << 2)])) continue;
      const k = clamp((up / Math.max(4, top)) * 3.6 + (x < 14 ? 0.9 - Math.abs(x - 11) * 0.12 : -lip * 1.6) + (hash01(x * 7 + y * 91 + f * 13) - 0.5) * 0.7, 0, 4), b0 = Math.floor(k), t = Math.min(4, b0 + ((k - b0) * 16 > LDITHER[(x & 3) + ((y & 3) << 2)] ? 1 : 0)), o = (y * w * 4 + f * w + x) * 4;
      const e = up > top - 2 ? 4 : t;
      d[o] = ramp[e][0]; d[o + 1] = ramp[e][1]; d[o + 2] = ramp[e][2]; d[o + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  WAVES[name] = c;
  return c;
}
let WAVE_FLOOR = 'bunker';
function drawWave(g, x, y, t, s) {
  const c = waveSheet(WAVE_FLOOR), f = Math.floor(t * 16) % 4;
  g.save(); g.translate(x, y + 1); if (s.vx > 0) g.scale(-1, 1); g.drawImage(c, f * 44, 0, 44, 34, -14, -34, 44, 34); g.restore();
  const d = s.vx < 0 ? 1 : -1, n = Math.floor(t * 20);
  for (let i = 0; i < 5; i++) { const h = hash01(n * 3 + i), px = x + d * (4 + h * 30), py = y - 6 - hash01(n * 5 + i * 2) * 22; R(g, Math.round(px), Math.round(py), 2, 2, (WAVE_RAMP[WAVE_FLOOR] || WAVE_RAMP.bunker)[3 + (i & 1)]); }
}

// ---- him -------------------------------------------------------------------------------------
// The view remembers what the simulation does not need: his stride, how hard he landed, where he fell.
function newHeroView() {
  return { stride: 0, foot: -1, land: 9, hard: 0, sq: 9, sqd: 0.14, sx: 1, sy: 1, idle: 0, air: 0, hit: 9, dead: 0, dy: 0, dv: 0, blink: 0, tr: [], trT: 0, trI: 0, prevVx: 0, skid: 0 };
}
function squash(A, sx, sy, d) { if (REDUCED) return; A.sx = sx; A.sy = sy; A.sq = 0; A.sqd = d; }
function heroArt() { return 'hero_' + ((G.hero && G.hero.id) || 'researcher'); }
// Picks the frame. Returns through H, so nothing is allocated.
const HP = { anim: 'idle', t: 0, frame: undefined };
function heroPose(st, A) {
  const p = st.p, H0 = HP;
  H0.frame = undefined;
  if (A.pose) { H0.anim = A.pose; H0.t = A.poseT || 0; H0.frame = A.poseF; return H0; }          // a scene may direct him
  if (p.dead > 0) { H0.anim = 'die'; H0.t = A.dead; }
  else if (st.done) { H0.anim = 'win'; H0.t = A.win || 0; if (!p.ground) { H0.anim = 'fall'; H0.t = A.air; } }
  else if (p.stun > 0 && A.hit < 0.4) { H0.anim = 'hurt'; H0.t = A.hit; }
  else if (p.tossT > 0) { H0.anim = 'toss'; H0.t = 0; H0.frame = p.tossT > 0.1 ? 1 : 2; }          // the ball is in the air already, so the swing is left out
  else if (!p.ground) {
    if (p.vy < 40) { H0.anim = 'jump'; H0.frame = p.vy < -70 ? 0 : 1; H0.t = 0; } else { H0.anim = 'fall'; H0.t = A.air; }
  } else if (Math.abs(p.vx) > 10) { H0.anim = 'run'; H0.t = 0; H0.frame = Math.floor(A.stride) % 8; }
  else if (A.land < 0.1 && A.hard > 0) { H0.anim = 'land'; H0.t = 0; }
  else { H0.anim = 'idle'; H0.t = A.idle; }
  return H0;
}
function stepHeroView(A, st, lv, dt, scene) {
  const p = st.p;
  A.land += dt; A.hit += dt; A.sq += dt;
  A.air = p.ground ? 0 : A.air + dt;
  A.idle = p.ground && Math.abs(p.vx) < 10 ? A.idle + dt : 0;
  if (st.done) A.win = (A.win || 0) + dt;
  if (p.ground && Math.abs(p.vx) > 10) {
    const was = Math.floor(A.stride) % 8;
    A.stride += Math.abs(p.vx) * S * dt / 14.5;               // px of ground per drawn frame: his feet do not slide
    const f = Math.floor(A.stride) % 8;
    if (f !== was && (f === 1 || f === 5) && Math.abs(p.vx) > 50) scene.footfall(p.x * S - p.face * 4, p.y * S, f);
    if (Math.sign(p.vx) !== p.face || (Math.abs(p.vx) < Math.abs(A.prevVx) - 9 && Math.abs(p.vx) > 40)) A.skid += dt; else A.skid = 0;
  } else { A.stride = p.ground ? 0.2 : A.stride; A.skid = 0; }
  A.prevVx = p.vx;
  if (p.dead > 0) {                                          // he drops where he was hit, down to whatever is there
    const gy = groundBelow(lv, p.x, p.y, st), top = p.y * S;
    A.dead += dt; A.dv += 1500 * dt; A.dy += A.dv * dt;
    if (gy >= 0 && top + A.dy > gy) { if (A.dv > 260) scene.thump(p.x * S, gy); A.dy = Math.max(0, gy - top); A.dv = A.dv > 260 ? -A.dv * 0.28 : 0; }
  } else { A.dead = 0; A.dy = 0; A.dv = 0; }
  if (p.frenzy > 0) {                                         // after-images: a short ring of old places
    A.trT -= dt;
    if (A.trT <= 0) {
      A.trT = 0.035;
      const h = heroPose(st, A), q = A.tr[A.trI % 6] || (A.tr[A.trI % 6] = {});
      q.x = p.x * S; q.y = p.y * S; q.anim = h.anim; q.t = h.t; q.frame = h.frame; q.f = p.face; q.i = A.trI++;
    }
  } else if (A.tr.length) A.tr.length = 0;
}
const HO = { flip: false, flash: false, a: 1, sx: 1, sy: 1, rot: 0, frame: undefined, sil: undefined };
function drawHero(g, st, A, cam, t) {
  if (A.hide) return;
  const p = st.p, n = heroArt(), x = Math.round(p.x * S - cam + (A.ox || 0)), y = Math.round(p.y * S + A.dy + (A.oy || 0));
  if (!hasSheet(n)) { if (p.dead <= 0) { R(g, x - 10, y - 40, 20, 40, '#4a5a90'); hudHat(g, x, y - 46, true); } return; }
  const h = heroPose(st, A), o = HO, k = clamp(1 - A.sq / A.sqd, 0, 1);
  if (p.frenzy > 0 && !REDUCED) for (let i = 0; i < A.tr.length; i++) {
    const q = A.tr[i], age = A.trI - q.i;
    o.flip = q.f < 0; o.flash = false; o.sx = o.sy = 1; o.rot = 0; o.frame = q.frame; o.sil = age % 2 ? '#ff3b4e' : '#ff4fa0'; o.a = 0.5 - age * 0.07;
    if (o.a > 0.04) drawSpr(g, n, q.anim, q.t, Math.round(q.x - cam), Math.round(q.y), o);
  }
  o.sil = undefined; o.flip = p.face < 0; o.frame = h.frame; o.rot = 0;
  o.flash = A.hit < 0.09 || (p.dead > 0 && A.dead < 0.08);
  o.a = p.dead <= 0 && p.inv > 0 && A.hit > 0.09 && ((t * 15) | 0) % 2 ? 0.65 : 1;
  o.sx = 1 + (A.sx - 1) * k; o.sy = 1 + (A.sy - 1) * k;
  drawSpr(g, n, h.anim, h.t, x, y, o);
}

// While the yarn lasts, he connects everything on screen to everything else.
function quickRope(g, x0, y0, x1, y1, sag, col) {              // a hanging string in 3 px steps: cheap enough for a dozen a frame
  const dx = x1 - x0, dy = y1 - y0, n = Math.max(2, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 3));
  g.fillStyle = col;
  let py = y0;
  for (let i = 1; i <= n; i++) {
    const k = i / n, x = x0 + dx * k, y = y0 + dy * k + Math.sin(k * Math.PI) * sag;
    g.fillRect(Math.round(x - (dx < 0 ? 0 : 3)), Math.round(Math.min(py, y)), Math.max(2, Math.ceil(Math.abs(dx / n))), Math.max(2, Math.ceil(Math.abs(y - py))));
    py = y;
  }
}
function drawFrenzy(g, lv, st, cam, t) {
  const p = st.p;
  if (p.frenzy <= 0 || (p.frenzy < 1.4 && ((t * 10) | 0) % 2)) return;
  const px = p.x * S - cam, py = p.y * S - 26, sag = 12 + (REDUCED ? 0 : Math.sin(t * 9) * 5);
  let n = 0;
  for (let i = 0; i < st.ents.length && n < 9; i++) {
    const e = st.ents[i], x = e.x * S - cam, y = e.y * S - e.h;
    if (!onScreen(x, 12)) continue;
    quickRope(g, px, py + 1, x, y + 1, sag, '#7d1424'); quickRope(g, px, py, x, y, sag, RED); R(g, x - 3, y - 3, 6, 6, '#ffb3ba'); R(g, x - 2, y - 2, 4, 4, RED); n++;
  }
  for (let i = 0; i < lv.pickups.length && n < 15; i++) {
    const k = lv.pickups[i], x = k.x * S - cam;
    if (st.taken[i] || !onScreen(x, 0)) continue;
    quickRope(g, px, py, x, k.y * S, sag * 1.5, '#a3182a'); n++;
  }
}

// ---- lights they give off, and the glow drawn over the light ------------------------------------
function lightThings(lv, st, cam, t) {
  const p = st.p;
  for (let i = 0; i < lv.pickups.length; i++) {
    const k = lv.pickups[i], x = k.x * S - cam;
    if (st.taken[i] || !onScreen(x, 40)) continue;
    Light.point(x, k.y * S, 46, PICK_GLOW[k.type === 'clue' && lv.clueArt === 'ice' ? 'ice' : k.type], 0.6);
  }
  for (let i = 0; i < st.ents.length; i++) { const e = st.ents[i], x = e.x * S - cam; if (onScreen(x, 60)) Light.point(x, (e.y - e.h / 2) * S, 74, '#fff4e4', 0.3); }          // enemies stand out a little from the scenery
  for (let i = 0; i < lv.checkpoints.length; i++) { const c = lv.checkpoints[i], x = c.x * S - cam; if (onScreen(x, 90)) Light.point(x, c.y * S - 36, i <= st.cp ? 92 : 52, i <= st.cp ? '#9dffb0' : '#ffdca0', i <= st.cp ? 0.7 : 0.45); }
  if (lv.exit) { const x = lv.exit.x * S - cam; if (onScreen(x, 150)) {
    if (isHatch(lv)) { Light.cone(x, lv.exit.y * S - 10, -Math.PI / 2, 210, 0.55, '#ffc46a', 0.9); Light.point(x, lv.exit.y * S - 24, 130, '#ffc46a', 0.95); }
    else { Light.point(x, lv.exit.y * S - 40, 150, '#7fb0ff', 0.95); Light.point(x, lv.exit.y * S - 34, 60, '#dfeaff', 0.7); }
  } }
  for (let i = 0; i < lv.vents.length; i++) { const v = lv.vents[i], x = v.x * S - cam; if (onScreen(x, 150)) lightVent(lv.vent, x, v.y * S, v, st); }
  if (p.frenzy > 0) Light.point(p.x * S - cam, p.y * S - 26, 150, '#ff5a6a', 0.7);
}
function glowThings(g, lv, st, cam, t) {
  const p = st.p;
  for (let i = 0; i < lv.pickups.length; i++) {
    const k = lv.pickups[i], x = Math.round(k.x * S - cam), y = k.y * S + pickBob(k, t);
    if (st.taken[i] || !onScreen(x, 24)) continue;
    glow(g, x, y, k.type === 'clue' ? 17 : 24, PICK_GLOW[k.type === 'clue' && lv.clueArt === 'ice' ? 'ice' : k.type], 0.3 + 0.08 * Math.sin(t * 4 + i));
    const tw = mod(t * 0.9 + k.x * 0.013, 1.4);                // a glint walks over it now and then
    if (tw < 0.16) { const a = tw < 0.08 ? 2 : 4, sx = x + 5, sy = y - 6; R(g, sx - a, sy, a * 2 + 1, 1, '#ffffff'); R(g, sx, sy - a, 1, a * 2 + 1, '#ffffff'); }
  }
  for (let i = 0; i <= st.cp && i < lv.checkpoints.length; i++) { const c = lv.checkpoints[i], x = c.x * S - cam; if (onScreen(x, 40)) glow(g, x, c.y * S - 38, 34, '#8dff9e', 0.22 + 0.06 * Math.sin(t * 3)); }
  if (lv.exit) { const x = lv.exit.x * S - cam; if (onScreen(x, 90)) {
    if (isHatch(lv)) { lightBeam(g, x, lv.exit.y * S - 16, -Math.PI / 2, 170, 0.4, '#ffc46a', 0.12); glow(g, x, lv.exit.y * S - 20, 60, '#ffb347', 0.4 + 0.06 * Math.sin(t * 2.2)); }
    else glow(g, x, lv.exit.y * S - 34, 62, '#4f8dff', (Post.gl ? 0.24 : 0.42) + 0.06 * Math.sin(t * 2.2));
  } }
  for (let i = 0; i < lv.vents.length; i++) { const v = lv.vents[i], x = Math.round(v.x * S - cam); if (onScreen(x, 70)) drawVentJet(g, lv.vent, x, v.y * S, v, st, t); }
  if (p.frenzy > 0) glow(g, p.x * S - cam, p.y * S - 28, 60, '#ff3b4e', 0.3);
  glowEyes(g, st, cam, t);
}
// Machines have lit eyes even where it is not dark.
const LIT_EYES = { robodog: 0.55, orb: 0.3, drone: 0.5, minirover: 0.35, cart: 0.45, bag: 0.45 };
function glowEyes(g, st, cam, t) {
  for (let i = 0; i < st.ents.length; i++) {
    const e = st.ents[i], p = LIT_EYES[e.type], L = ENEMY_LOOK[e.type], x = e.x * S - cam;
    if (!p || !onScreen(x, 24)) continue;
    const q = L.eyes[0], f = e.dir < 0 ? -1 : 1;
    glow(g, x + f * (q[0] + q[2] / 2), e.y * S + q[1] + 1, 13, L.col, p * (0.8 + 0.2 * Math.sin(t * 5 + i * 2)));
  }
}
function drawVentBases(g, lv, st, cam, t) {
  for (let i = 0; i < lv.vents.length; i++) { const v = lv.vents[i], x = Math.round(v.x * S - cam); if (onScreen(x, 30)) drawVentBase(g, lv.vent, x, v.y * S, ventPhase(v, st.t), ventClock(v, st.t), t); }
}
