// ---------------------------------------------------------------------------
// The doorman: how the last door moves, sounds and ends. It plays inside the
// common play scene through BOSS_LOOKS.door. Its fight is in 08d_door_sim.js,
// its body and its eye are painted in 04_theme_vault.js.
// ---------------------------------------------------------------------------
// What stands on its plate. The pack brings its own words as boss.says; these are the fallback.
const DOOR_SAYS = { hello: 'GOOD EVENING, SIR.', stomp: 'MIND YOUR HEAD.', summon: 'SENDING A COLLEAGUE.', scan: 'ONE MOMENT, SIR.', sorry: 'SO TERRIBLY SORRY.', phase: ['YOU ARE VALUED.', 'YOU ARE NOT VALUED.'],
  update: 'UPDATING. 1 OF 1.', dead: 'THANK YOU. GOODBYE.' };
const DOOR_COL = { calm: '#5fe3ff', angry: '#cf7bff', stare: '#ffd35a' };

function newDoorView() {
  return { lid: 0, slant: 0, gx: 0, gy: 0, ir: 13, col: DOOR_COL.calm, spin: 0, jam: 0, led: '', ledT: 0, bolts: 0, boltT: 9, roll: 0, open: 0, off: 0, warm: 0, port: 0, crack: 0, red: 0, dead: 0, shake: 0, lit: 1,
    blink: 2, hit: 0, spark: 0, steam: 0, push: 0 };
}
// A line stays until the next one, so that every courtesy can be read. i picks one of several.
function doorSay(sc, k, i) {
  const D = sc.D, q = (sc.bossDef.says && sc.bossDef.says[k]) || DOOR_SAYS[k] || '', w = Array.isArray(q) ? q[Math.min(q.length - 1, i || 0)] : q;
  doorShow(D, w);
}
function doorShow(D, w) { if (D.led !== w) { D.led = w; D.ledT = 0; } }

// ---- its feelings, once a frame ---------------------------------------------------------
function doorUpdate(sc, dt) {
  const st = sc.st, b = st.boss, p = st.p, D = sc.D || (sc.D = newDoorView()), ph = b.ph || 0, down = b.state === 'down', k = Math.min(1, dt * 9);
  D.ledT += dt; D.boltT += dt; D.hit = Math.max(0, D.hit - dt); D.shake = Math.max(0, D.shake - dt * 5);
  let lid = 0.62, ir = 14, slant = 0, col = DOOR_COL.calm, spin = 0.25, gx = p.x * S - VAULT_X, gy = (p.y - 12) * S - VAULT_Y;
  const l = Math.max(1, Math.hypot(gx, gy)), reach = Math.min(1, l / 110);
  gx = gx / l * 11 * reach; gy = gy / l * 9 * reach;
  if (b.state === 'intro') { lid = b.t < 0.7 ? 0 : (b.t < 1 ? 0.3 : (b.t < 1.15 ? 0.05 : 0.66)); if (b.t > 0.7) doorSay(sc, 'hello'); ir = 16; }
  else if (b.state === 'idle') lid = 0.6 - ph * 0.06;
  else if (b.state === 'bubbles') { lid = 0.42 + (sc.B.shout > 0 ? 0.16 : 0); ir = sc.B.shout > 0 ? 17 : 13; slant = 0.05 * ph; doorShow(D, sc.bossDef.taunts[b.taunt % sc.bossDef.taunts.length] + '.'); }
  else if (b.state === 'stomp') { lid = 0.3; ir = 10; slant = 0.1; col = ph ? DOOR_COL.angry : col; gy = 9; }
  else if (b.state === 'germs') { lid = 0.5; ir = 12; gx = -10; gy = -2; doorSay(sc, 'summon'); }
  else if (b.state === 'scan') { lid = 0.72; ir = 9; col = DOOR_COL.angry; slant = 0.14; gx = clamp((b.sx * S - VAULT_X) * 0.06, -13, 13); gy = 11; spin = 1.6; }
  else if (b.state === 'dizzy') { lid = 1.05; ir = 21 + Math.sin(G.t * 11); col = DOOR_COL.stare; spin = 3; gx *= 0.5; gy *= 0.5; }
  else if (b.state === 'calm') { lid = 0.24 + 0.2 * Math.abs(Math.sin(G.t * 9)); col = DOOR_COL.angry; ir = 12; slant = 0.16; doorSay(sc, 'phase', ph - 1); }
  if (ph === 2 && b.state !== 'dizzy' && !down) { col = DOOR_COL.angry; slant += 0.05; }
  if (D.hit > 0 && !down) { lid = 0; }
  // it blinks when it is only being polite
  if (b.state === 'idle' || b.state === 'bubbles') { D.blink -= dt; if (D.blink < 0) { lid = 0; if (D.blink < -0.11) D.blink = 1.4 + hash01(Math.floor(G.t * 10)) * 2.4; } }
  D.jam = b.state === 'dizzy' ? 1 : (down && b.t < DOOR_END.roll ? 0.35 : 0);
  D.crack = down ? 2 : (ph === 2 ? 2 : (ph === 1 ? 1 : 0));
  D.port += ((b.state === 'germs' && b.t < 1.4 ? 1 : 0) - D.port) * Math.min(1, dt * 11);
  D.red += ((!down && (ph === 2 || b.state === 'calm') ? 1 : 0) - D.red) * Math.min(1, dt * 4);
  if (down) {
    const E = DOOR_END, t = b.t;
    sc.due = t < E.card ? 0 : sc.due;                              // the last fact waits until the bolts are back
    if (t < E.update) { lid = 1; ir = 20; col = DOOR_COL.stare; spin = 2; }
    else if (t < E.dead) {                                         // the eye spins round in its socket, faster and faster
      const q = (t - E.update) / (E.dead - E.update), a = G.t * (6 + q * 22);
      lid = 0.55 + 0.45 * Math.abs(Math.sin(t * 13)); ir = 16 - q * 5; col = ((t * 7) | 0) % 3 ? DOOR_COL.calm : DOOR_COL.stare; spin = 6 + q * 14;
      gx = Math.cos(a) * 13; gy = Math.sin(a) * 11;
      doorSay(sc, 'update');
      if (!REDUCED && ((G.t * 20) | 0) % 5 === 0) fx('spark', VAULT_X - 20 + hash01(Math.floor(G.t * 20)) * 40, VAULT_Y - 30, { n: 2 });
    } else { lid = 0.34; gx = 0; gy = 8; spin = 0; if (t < E.dead + 2.6) doorSay(sc, 'dead'); else doorShow(D, ''); }
    D.lit = t < E.dead ? 1 : Math.max(0, 1 - (t - E.dead) / 0.22);
    D.dead = t >= E.dead ? 1 : 0;
    D.off += ((t >= E.dead ? 1 : 0) - D.off) * Math.min(1, dt * 5);
    const r = clamp((t - E.roll) / (E.open - E.roll), 0, 1);
    D.roll = r * r * (3 - 2 * r); D.open = clamp((t - E.roll - 1) / 2.2, 0, 1);
    D.warm += (clamp((t - E.roll - 0.3) / 2.2, 0, 1) - D.warm) * Math.min(1, dt * 6);
    if (r > 0 && r < 1) { D.shake = 1; if (!REDUCED) kick(2.2, 0.15); if (((G.t * 16) | 0) % 3 === 0) fx('dust', VAULT_X - 60 + hash01(Math.floor(G.t * 16)) * 260, 250, { n: 2, pow: 0.9, col: ['#8a8478', '#5f5a52', '#b8b09c'] }); }
    D.push = clamp((t - E.push) / (E.over - E.push - 0.25), 0, 1);
    const A = sc.A;                                                // no cheering here: he looks, then he walks
    A.pose = b.walk ? 'run' : (t > 1.2 ? 'idle' : ''); A.poseT = G.t; A.poseF = b.walk ? Math.floor(p.x * S / 14.5) % 8 : undefined;
  }
  D.gx += (gx - D.gx) * (down && b.t < DOOR_END.dead ? 1 : Math.min(1, dt * 7)); D.gy += (gy - D.gy) * (down && b.t < DOOR_END.dead ? 1 : Math.min(1, dt * 7));
  D.lid += (lid - D.lid) * Math.min(1, dt * (b.state === 'dizzy' || D.hit > 0 || lid === 0 ? 26 : 10));
  D.ir += (ir - D.ir) * k; D.slant += (slant - D.slant) * k; D.col = col; D.spin += spin * dt;
  // sparks fall from the sprung lid
  if (b.state === 'dizzy' && !REDUCED) { D.spark -= dt; if (D.spark <= 0) { D.spark = 0.13; fx('spark', VAULT_X - 34 + hash01(Math.floor(G.t * 31)) * 30, VAULT_Y - 34, { n: 3, pow: 0.8 }); } }
}

// ---- what it does to the senses ------------------------------------------------------------
function doorOn(sc, e) {
  const D = sc.D || (sc.D = newDoorView()), k = e[0], x = e[1] * S, y = e[2] * S, q = e[3], b = sc.st.boss;
  switch (k) {
    case 'dizzy':
      descSfx(['jam', 'glitch'], { vol: 1.2 }); descSfx(['deflect']); sc.shout('NOW.', GOLD, 0.9); D.jam = 1; D.spark = 0; doorSay(sc, 'sorry');
      kick(3, 0.18); fx('spark', VAULT_X - 14, VAULT_Y - 38, { n: 18, pow: 1.3 }); fx('ring', VAULT_X, VAULT_Y, { r: 58, col: GOLD }); return true;
    case 'shut': descSfx(['iris', 'eye']); kick(1.5, 0.1); return true;
    case 'bosshit': D.hit = 0.42; D.shake = 5; fx('shard', VAULT_X + D.gx, VAULT_Y + D.gy, { n: 14, pow: 1.4 }); return false;
    case 'deflect': descSfx(['iris', 'deflect'], { vol: 0.5 }); fx('ring', x, y - 6, { r: 16, col: '#bfe9ff' }); return false;
    case 'phase': sfx('alarm'); Post.glitch(0.7, 0.4); kick(6, 0.5); D.shake = 4; flash('#ff2a3f', 0.25, 0.4); fx('dust', VAULT_X, 26, { n: 14, pow: 1.6, col: ['#8a8478', '#5f5a52'] }); if (Post.set) Post.set({ bloom: 0.6 + 0.03 * q, sat: 1.04 + 0.05 * q, warp: q > 1 ? 0.18 : 0 }); return true;
    case 'piston': descSfx(['steam', 'vent_steam'], { vol: 0.8, pan: (x - 240) / 300 }); doorSay(sc, 'stomp'); [1, 2].forEach((m) => { if (q & m) fx('smoke', DOOR_PIST[m - 1] * S, 34, { n: 5, col: ['#aab0c4', '#7d8498', '#cfd4e2'] }); }); return true;
    case 'slam':
      descSfx(['slam', 'quake']); kick(9, 0.4); hitStop(0.04); D.shake = 3;
      [1, 2].forEach((m) => { if (!(q & m)) return; const px = DOOR_PIST[m - 1] * S; fx('ring', px, 252, { r: 64, col: '#e8d9b0' }); fx('spark', px, 254, { n: 12, pow: 1.4 }); sc.kickUp(px + 34, 256, 1, 8, 1.8); sc.kickUp(px - 34, 256, -1, 8, 1.8); }); return true;
    case 'aim': descSfx(['laser_on', 'vent_warn']); doorSay(sc, 'scan'); return true;
    case 'scan': descSfx(['scan', 'laser'], { rate: q > 0 ? 1.15 : 0.95 }); return true;
    case 'summon': fx('ring', x, y, { r: 36, col: '#8fe8ff' }); return false;
    case 'update': descSfx(['update', 'glitch']); Post.glitch(0.6, 0.5); return true;
    case 'dead': descSfx(['power_down', 'crt_off'], { vol: 1.2 }); Post.glitch(0.5, 0.25); flash('#000000', 0.6, 0.3); Post.set({ bloom: 0.55, vignette: 0.6, sat: 0.85, warp: 0 }); return true;
    case 'bolt': {
      const c = ((Assets.meta('boss_door') || {}).caps || [])[VAULT_ORDER[q]] || [0, 0];
      D.bolts = q + 1; D.boltT = 0; descSfx(['bolt', 'bosshit'], { rate: 0.7 + q * 0.035, vol: 0.55 }); kick(2.5, 0.12); fx('spark', VAULT_X + c[0], VAULT_Y + c[1], { n: 7 }); return true;
    }
    case 'lastcard': sc.checkBossFacts(); return true;
    case 'roll': descSfx(['door_roll', 'door_big'], { vol: 1.1 }); if (typeof ambience === 'function') ambience('basement'); Post.set({ bloom: 0.75, vignette: 0.5, sat: 1.05, tint: [1.05, 1, 0.94] }); return true;
    case 'open': kick(3, 0.3); sfx('land', { vol: 0.8 }); return true;
    case 'push': return true;
    default: return false;
  }
}

// ---- pistons and rope, on the world layer -------------------------------------------------------
function doorPistons(g, st, t) {
  const b = st.boss;
  for (let i = 0; i < 2; i++) {
    const o = b.state === 'stomp' ? doorPiston(b, i) : 0, x = DOOR_PIST[i] * S, aim = b.state === 'stomp' && (b.who & (1 << i)) && b.t < b.wind, sh = aim && !REDUCED ? Math.round(Math.sin(t * 70)) : 0, y = Math.round(lerp(12, 259, o)) + (aim ? 12 : 0);
    R(g, x - 21, 0, 42, 9, '#04050a'); R(g, x - 21, 9, 42, 1, '#c9983a');
    for (let r = y - 62; r > -24; r -= 24) drawPart(g, 'boss_door', 'rod', x + sh, r - 24);
    if (o > 0.02 || aim) { const k = aim ? b.t / b.wind : 1; g.globalAlpha = 0.25 + 0.4 * k; R(g, x - Math.round(38 * k), 257, Math.round(76 * k), 3, '#000000'); g.globalAlpha = 1; }
    drawPart(g, 'boss_door', 'piston', x + sh, y);
  }
}
// The rope sways by a pixel or two, so five pictures of it are enough.
const DOOR_ROPE_PIC = [];
function doorRope(g, t) {
  const xs = [306, 362, 418], x0 = 284, y0 = 196, y = 259, f = REDUCED ? 2 : Math.round(2 + Math.sin(t * 1.3) * 2);
  if (!DOOR_ROPE_PIC[f]) {
    const c = DOOR_ROPE_PIC[f] = makeCanvas(160, 68), q = c.getContext('2d');
    q.translate(-x0, -y0);
    for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) rope(q, xs[i] + 3, y - 49 + k, xs[i + 1] - 3, y - 49 + k, 15.6 + f * 0.7 + i * 0.6, k === 0 ? '#ff5a68' : (k === 1 ? '#c8283c' : '#8f1a2c'), 1);
    for (let i = 0; i < 3; i++) { q.globalAlpha = 0.45; R(q, xs[i] - 17, y - 1, 34, 3, '#000000'); q.globalAlpha = 1; drawPart(q, 'boss_door', 'post', xs[i], y); }
  }
  g.drawImage(DOOR_ROPE_PIC[f], x0, y0);
}
function doorDraw(g, st, def, B, cam, t) { doorRope(g, t); doorPistons(g, st, t); }
function doorLight(st, cam, sc) {
  const D = sc.D || VAULT_REST, b = st.boss;
  Light.point(VAULT_X, VAULT_Y + 30, 260, D.col, 0.34 * D.lit * (1 - D.off));
  if (b.state === 'dizzy') Light.point(VAULT_X, VAULT_Y, 220, '#ffe9a8', 0.6);
  if (b.state === 'stomp') for (let i = 0; i < 2; i++) if (b.who & (1 << i)) Light.point(DOOR_PIST[i] * S, 230, 120, b.t < b.wind ? '#ff6a4a' : '#ffe9cf', b.t < b.wind ? 0.3 + 0.5 * (b.t / b.wind) : 0.8);
  if (b.state === 'scan') Light.point(b.sx * S, 236, 90, '#ff3a3a', 0.9);
  if (D.port > 0.1) Light.point(VAULT_PORT[0], VAULT_PORT[1], 90, '#5fe3ff', 0.6 * D.port);
  if (D.red > 0) { const a = REDUCED ? 0.5 : 0.5 + 0.5 * Math.sin(G.t * 5.2); Light.point(100, 30, 240, '#ff3a3a', 0.35 * D.red * a); Light.point(330, 30, 260, '#ff3a3a', 0.35 * D.red * a); }
  for (let i = 0; i < st.ents.length; i++) if (st.ents[i].kind === 'germ') Light.point(st.ents[i].x * S, st.ents[i].y * S - 8, 60, '#ff8a96', 0.5);
}
// The lamp light of the open door on his front: he is painted once more in the colour of that light, stronger towards the door,
// and his outline moved two pixels aside leaves a bright edge.
let DOOR_RIM = null;
function doorRim(g, sc, cam, k) {
  const st = sc.st, n = 128, x = Math.round(st.p.x * S - cam) - 64, y = Math.round(st.p.y * S) - 108;
  if (!DOOR_RIM) { const v = makeCanvas(n, n), f = v.getContext('2d'), q = f.createLinearGradient(44, 0, 84, 0); q.addColorStop(0, '#8a6a72'); q.addColorStop(1, '#ffb868'); f.fillStyle = q; f.fillRect(0, 0, n, n); DOOR_RIM = [makeCanvas(n, n), makeCanvas(n, n), v]; }
  const a = DOOR_RIM[0], b = DOOR_RIM[1], p = a.getContext('2d'), q = b.getContext('2d');
  p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'source-over'; p.clearRect(0, 0, n, n); p.translate(-x, -y); drawHero(p, st, sc.A, cam, G.t); p.setTransform(1, 0, 0, 1, 0, 0);
  q.globalCompositeOperation = 'copy'; q.drawImage(a, 0, 0);
  p.globalCompositeOperation = 'multiply'; p.drawImage(DOOR_RIM[2], 0, 0); p.globalCompositeOperation = 'destination-in'; p.drawImage(b, 0, 0);
  g.save(); g.globalAlpha = 0.85 * k; g.drawImage(a, x, y);
  p.globalCompositeOperation = 'copy'; p.drawImage(b, 0, 0);
  q.globalCompositeOperation = 'destination-out'; q.drawImage(a, -2, 1); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#ffa040'; q.fillRect(0, 0, n, n);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7 * k; g.drawImage(b, x, y);
  g.restore();
}
// His words fly as little lit plates, like the one above the door: light letters on black glass survive the tube, ink on white does not.
// Drawn after the light, over the paper bubble of the common world (same place, a little larger).
const DOOR_WORDS = {};
function doorWord(g, s, t, red) {
  const word = s.word, key = word + (red ? '!' : '') + (s.vx < 0 ? '<' : '>');
  let c = DOOR_WORDS[key];
  if (!c) {
    const w = txtW(word, 'ui', 1) + 22, h = 27, q = (c = DOOR_WORDS[key] = makeCanvas(w + 2, h + 8)).getContext('2d'), rim = red ? '#c0503a' : '#c9983a', hi = red ? '#ff9a80' : '#ffe2a0', tx = s.vx < 0 ? w - 15 : 7;
    R(q, 1, 0, w, h + 1, '#050408'); R(q, 0, 1, w + 2, h - 1, '#050408');
    for (let i = 0; i < 7; i++) R(q, tx + (s.vx < 0 ? i : -i) + 1, h + i, 10 - i, 1, '#050408');
    R(q, 2, 1, w - 2, h - 2, rim); R(q, 1, 2, w, h - 4, rim); R(q, 2, 1, w - 2, 1, hi);
    for (let i = 0; i < 5; i++) R(q, tx + (s.vx < 0 ? i : -i) + 3, h - 2 + i, 6 - i, 1, rim);
    R(q, 3, 3, w - 4, h - 6, '#120c0c'); R(q, 3, 3, w - 4, 1, '#050408');
    txt(q, word, (w + 2) / 2, 9, 'ui', red ? '#ffb09a' : '#ffd98a', { align: 'c', sp: 1 });
  }
  const x = Math.round(s.x * S - c.width / 2), y = Math.round(s.y * S) - 25 + (REDUCED ? 0 : Math.round(Math.sin(t * 14 + s.x * S * 0.02)));
  g.drawImage(c, x, y);
  glow(g, s.x * S, s.y * S - 11, 40, red ? '#ff6a4a' : '#ffb347', 0.22);
}
// What shines by itself: the aim of a piston, the scanning light, the glow of his words.
function doorGlow(g, st, cam, sc) {
  const b = st.boss, D = sc.D || VAULT_REST, t = G.t;
  if (D.warm > 0.03) doorRim(g, sc, cam, D.warm);
  for (let i = 0; i < st.shots.length; i++) if (st.shots[i].type === 'bubble') doorWord(g, st.shots[i], t, D.red > 0.4);
  if (b.state === 'stomp' && b.t < b.wind) for (let i = 0; i < 2; i++) {
    if (!(b.who & (1 << i))) continue;
    const x = DOOR_PIST[i] * S, on = REDUCED || ((t * 12) | 0) % 2;
    g.globalAlpha = on ? 0.95 : 0.4;
    for (let k = -38; k < 38; k += 10) { R(g, x + k, 255, 6, 2, '#ff8a4a'); }
    R(g, x - 40, 246, 2, 11, '#ff8a4a'); R(g, x + 38, 246, 2, 11, '#ff8a4a'); g.globalAlpha = 1; glow(g, x, 254, 46, '#ff6a3a', 0.35);
  }
  if (b.state === 'scan') {
    const x = Math.round(b.sx * S), tell = b.sn === 0 ? 1.05 : 0.42, hot = b.t > tell, ex = VAULT_X + D.gx, ey = VAULT_Y + D.gy;
    g.globalCompositeOperation = 'lighter'; g.fillStyle = D.col;
    for (let k = 0; k < 3; k++) { g.globalAlpha = hot ? 0.07 : 0.04; g.beginPath(); g.moveTo(ex, ey); g.lineTo(x - 3 - k * 3, 228); g.lineTo(x + 3 + k * 3, 257); g.closePath(); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (!hot) { g.globalAlpha = ((t * 20) | 0) % 2 ? 0.85 : 0.35; for (let y = 230; y < 257; y += 5) R(g, x, y, 1, 3, '#ff6a5a'); g.globalAlpha = 1; glow(g, x, 246, 18, '#ff3a3a', 0.6); }
    else { const j = REDUCED ? 0 : ((t * 40) | 0) % 2; glow(g, x, 244, 34, '#ff2a3a', 0.65); R(g, x - 3, 229 - j, 7, 29 + j, '#ff2a3a'); R(g, x - 2, 230, 5, 28, '#ff8b7a'); R(g, x - 1, 231, 3, 27, '#fff4e8'); if (!REDUCED && ((t * 24) | 0) % 2) fx('spark', x, 256, { n: 1, dir: -b.sd }); }
  }
  if (b.state === 'dizzy') { const a = 0.35 + 0.2 * Math.sin(t * 12); glow(g, VAULT_X, VAULT_Y, 88, '#ffb347', a * 0.42); for (let i = 0; i < 4; i++) { const q = t * 1.8 + i * 1.571, r = 62 + Math.sin(t * 9) * 3, x = Math.round(VAULT_X + Math.cos(q) * r), y = Math.round(VAULT_Y + Math.sin(q) * r); R(g, x - 4, y - 1, 9, 2, GOLD); R(g, x - 1, y - 4, 2, 9, GOLD); } }
}
// The last seconds: the picture moves through the opening until there is only the basement.
let DOOR_TMP = null;
function drawVaultFront(g) {
  const sc = G.scene, D = sc && sc.D;
  if (!D || !(D.push > 0)) return;
  const z = D.push, e = z * z * (3 - 2 * z), k = 1 + e * 4.4, r = VAULT_R * k;
  if (!DOOR_TMP) DOOR_TMP = makeCanvas(W, H);
  const q = DOOR_TMP.getContext('2d');
  q.globalCompositeOperation = 'copy'; q.drawImage(G.buf, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
  g.drawImage(DOOR_TMP, VAULT_X - VAULT_X * k, VAULT_Y - VAULT_Y * k, W * k, H * k);
  g.save(); g.beginPath(); g.arc(VAULT_X, VAULT_Y, r, 0, 6.2832); g.clip();
  g.globalAlpha = clamp(z * 3, 0, 1); R(g, 0, 0, W, H, '#05050a'); g.globalAlpha = clamp(z * 3, 0, 1) * (0.72 + 0.28 * e); drawImg(g, 'scene_basement', 0, 0);
  g.globalAlpha = 1; g.restore(); g.restore();
}

Object.assign(BOSS_LOOKS.door, { draw: doorDraw, down: doorDraw, light: doorLight, glow: doorGlow, on: doorOn, update: doorUpdate });
