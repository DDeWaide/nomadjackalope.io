// ---------------------------------------------------------------------------
// The chest freezer: how it moves, sounds, shines and ends. It plays inside the
// common play scene through BOSS_LOOKS.freezer; its fight is in 08h_freezer_sim.js.
// It cannot speak and has no face, so everything it feels goes through its lid, its
// two hinges, its cord, the hum of its motor and one small number that keeps rising.
// ---------------------------------------------------------------------------
const FRZ_S = 'boss_freezer', FRZ_HINGE = -68, FRZ_LIDH = 53;    // its sheet; where the raised lid stands on the box, px above its feet; how tall the lid is
const FRZ_LIP = -54;                                            // the front rim of the box
const FRZ_COLD = '#7fe3ff', FRZ_WARM = '#ffb860', FRZ_AIM = '#ff8a4a';
WAVE_RAMP.walkin = ['#0d2038', '#2b5c88', '#66a9d6', '#b9e8ff', '#ffffff'];

function newFreezerView() {
  return { o: 0, ov: 0, sy: 1, syv: 0, ti: 0, tiv: 0, jx: 0, f: 0, tw: 0, hot: 0, dir: -1, sc: 1,       // lid (0 shut, 1 up) and squash and tilt, each on a spring; the frame to show
    led: '', temp: -18, was: -18, ledT: 0, warm: 0, off: 0, tick: 0, puff: 0, hush: 0, lift: 0, dish: 0, push: 0, side: -1, sing: 0,
    frost: new Float32Array(60), wet: [0, 0], drip: 0, laugh: 0 };
}
const FRZ_REST = newFreezerView();
function frzTemp(b) { return -18 + 3 * (b.maxHp - b.hp); }
function frzHeat(n) { return n <= -12 ? '#74e8ff' : (n <= -6 ? '#c4f4ff' : (n < 1 ? '#fff0c0' : (n < 6 ? '#ffc44f' : '#ff7038'))); }
function frzNum(n) { return (n > 0 ? '+' : '') + n; }

// ---- which picture of the sheet -------------------------------------------------------
function frzCell(anim, i) { const m = Assets.meta(FRZ_S), a = m && (m.anims[anim] || m.anims.idle); return a ? a.f[Math.min(i, a.f.length - 1)] : 0; }
// The lid, open by o. hot: over warm light. The painter gave the first third and the end; the stretch between is made from the end.
function frzLid(F, o, hot) {
  F.hot = hot ? 1 : 0; F.tw = 0;
  if (o < 0.04) F.f = frzCell('idle', 0);
  else if (o < 0.34) F.f = frzCell(hot ? 'warm' : 'open', o < 0.12 ? 0 : (o < 0.22 ? 1 : 2));
  else { F.f = hot ? frzCell('warm', 3) : frzCell('spit', 1); if (o < 0.93) F.tw = lerp(0.26, 1, (o - 0.34) / 0.59); }
}
const FRZ_TMP = {};
function frzTween(q, k) {                                        // q: the finished cell with the lid up. Squeeze the lid towards its hinge line, keep the ears
  const m = Assets.meta(FRZ_S), w = m.cell[0], h = m.cell[1], y0 = m.anchor[1] + FRZ_HINGE, c = FRZ_TMP.c || (FRZ_TMP.c = makeCanvas(w, y0)), p = c.getContext('2d'), top = y0 - FRZ_LIDH, n = Math.round(FRZ_LIDH * k), x0 = 30, lw = w - x0;
  p.globalCompositeOperation = 'copy'; p.drawImage(q.canvas, 0, 0, w, y0, 0, 0, w, y0);
  q.clearRect(x0, 0, lw, y0);
  q.drawImage(c, x0, top, lw, FRZ_LIDH, x0, y0 - n, lw, n);
  q.drawImage(c, x0, 0, lw, top, x0, y0 - n - top, lw, top);
}
// The freezer on a canvas of its own: the frame, turned the right way round, and the number on its front, never mirrored.
function frzCompose(F) {
  const im = Assets.img(FRZ_S), m = Assets.meta(FRZ_S), w = im ? m.cell[0] : 176, h = im ? m.cell[1] : 144, ax = im ? m.anchor[0] : 88, ay = im ? m.anchor[1] : 138;
  const c = FRZ_TMP.b || (FRZ_TMP.b = makeCanvas(w, h)), q = c.getContext('2d'), key = F.f + '/' + F.tw.toFixed(2) + '/' + F.dir + '/' + F.led + '/' + F.ledCol + (im ? '' : '-' + F.o.toFixed(2) + F.warm.toFixed(1));
  if (FRZ_TMP.k === key) return c;
  FRZ_TMP.k = key;
  q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, h); q.imageSmoothingEnabled = false;
  if (!im) { q.save(); q.translate(ax, ay); q.scale(-F.dir, 1); frzStub(q, F); q.restore(); }
  else {
    q.drawImage(im, (F.f % m.cols) * w, Math.floor(F.f / m.cols) * h, w, h, 0, 0, w, h);
    if (F.tw) frzTween(q, F.tw);
    if (F.dir > 0) { const t = FRZ_TMP.d || (FRZ_TMP.d = makeCanvas(w, h)), p = t.getContext('2d'); p.globalCompositeOperation = 'copy'; p.drawImage(c, 0, 0); q.clearRect(0, 0, w, h); q.save(); q.translate(ax * 2, 0); q.scale(-1, 1); q.drawImage(t, 0, 0); q.restore(); }
  }
  if (F.led) {
    const r = m ? (m.display ? m.display[F.f] : null) : [78, 93, 34, 13, 0];                  // from behind there is no number
    if (!r) return c;
    const x = F.dir > 0 ? ax * 2 - r[0] - r[2] : r[0], a = (F.dir > 0 ? -1 : 1) * (r[4] || 0) * 0.01745;
    q.save(); q.translate(Math.round(x + r[2] / 2), Math.round(r[1] + r[3] / 2)); if (a) q.rotate(a);
    frzLed(q, F.led, -Math.round(r[2] / 2), -Math.round(r[3] / 2), r[2], r[3], F.ledCol); q.restore();
  }
  return c;
}
// Until the painting is there: a box with a lid, in the same place and size.
function frzStub(q, F) {
  const up = Math.round(clamp(F.o, 0, 1) * 50), hot = F.warm > 0.3;
  if (up > 8) { R(q, -58, -68 - up, 118, up, '#0b0d14'); R(q, -56, -66 - up, 114, up - 2, hot ? '#e0a070' : '#9fc6d8'); }
  R(q, -66, -70, 132, 70, '#0b0d14'); R(q, -64, -56, 128, 54, '#b4ada1'); R(q, -64, -56, 10, 54, '#7a756e'); R(q, -64, -6, 128, 4, '#6b351c');
  if (up > 1) { R(q, -60, -68, 122, 14, hot ? '#ffcf80' : '#8fe8ff'); }
  if (up <= 8) { R(q, -66, -78 - up, 132, 24, '#0b0d14'); R(q, -64, -76 - up, 128, 13, '#e4e8ee'); R(q, -64, -63 - up, 128, 7, '#a9a69f'); }
  R(q, -12, -47, 38, 17, '#2b2c36'); R(q, -10, -45, 34, 13, '#07070d'); R(q, 66, -6, 14, 3, '#cfc9ba'); R(q, 78, -12, 7, 7, '#f0ecdf');
}
// Seven little bars per figure, 6 x 9 px, the dead ones just visible.
const FRZ_BARS = { a: [1, 0, 4, 1], b: [4, 1, 2, 3], c: [4, 5, 2, 3], d: [1, 8, 4, 1], e: [0, 5, 2, 3], f: [0, 1, 2, 3], g: [1, 4, 4, 1] };
const FRZ_FIG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' };
function frzLed(q, s, x, y, w, h, col) {
  const y0 = y + Math.max(1, (h - 9) >> 1), x0 = x + ((w - 26) >> 1), put = (ch, px, c) => {
    if (ch === '+') { R(q, px, y0 + 4, 5, 1, c); R(q, px + 2, y0 + 2, 1, 5, c); return; }
    const l = FRZ_FIG[ch]; if (l) for (let i = 0; i < l.length; i++) { const b = FRZ_BARS[l[i]]; R(q, px + b[0], y0 + b[1], b[2], b[3], c); }
  };
  s = ('   ' + s).slice(-3);
  for (let i = 0; i < 3; i++) { put('8', x0 + i * 7, '#10161f'); put(s[i], x0 + i * 7, col); }
  R(q, x0 + 22, y0, 3, 1, col); R(q, x0 + 22, y0 + 2, 3, 1, col); R(q, x0 + 22, y0 + 1, 1, 1, col); R(q, x0 + 24, y0 + 1, 1, 1, col);
}

// ---- its feelings, once a frame ----------------------------------------------------------
function frzSpring(F, k, v, to, st, damp, dt) { F[v] += ((to - F[k]) * st - F[v] * damp) * dt; F[k] += F[v] * dt; }
function frzUpdate(sc, dt) {
  const st = sc.st, b = st.boss, p = st.p, F = sc.frz || (sc.frz = newFreezerView()), t = G.t, ph = b.ph || 0, down = b.state === 'down', still = REDUCED ? 0 : 1, tell = b.wait > 0 ? clamp(b.t / b.wait, 0, 1) : 1, land = sc.B.land;
  let o = 0, sy = 1, ti = 0, sh = 0, warm = 0, hum = 0.5, pitch = 0.6 + ph * 0.06, led = frzNum(F.temp), blink = false, scale = 1, anim = '', ai = 0, soft = false;
  if (dt > 0.05) dt = 0.05;
  F.dir = b.dir || -1; F.ledT += dt;
  const T = frzTemp(b);
  if (T !== F.temp && !down) { F.was = F.temp; F.temp = T; F.ledT = 0; }
  switch (b.state) {
    case 'intro':                                                // it is only a freezer. Then it looks out of itself
      led = b.t < 0.35 ? '' : (b.t < 0.75 ? '888' : led); hum = 0.5 * clamp(b.t / 0.6, 0, 1);
      if (b.t > 1 && b.t < 1.75) o = 0.16 + 0.03 * Math.sin(t * 7);
      if (b.t > 2) { sh = 1.2; o = still && ((t * 15) | 0) % 2 ? 0.05 : 0; pitch = 0.75; }
      break;
    case 'idle':
      if (Math.abs(p.x - b.x) < 52) { o = 0.13 + 0.04 * Math.sin(t * 31) * still; sh = 0.8; hum = 0.8; pitch += 0.2; }          // too close: it shows its teeth
      else { anim = 'idle'; ai = Math.floor(t * 12) % 16; sy = 1 + 0.012 * Math.sin(t * 4.4); if (ph === 2) sh = 0.5; }
      break;
    case 'words':
      if (b.n === 0) { sh = 0.8; o = still ? (((t * 15) | 0) % 2 ? 0.08 : 0) : 0.05; hum = 0.35; frzTeeth(F, dt, 0.5 + 0.5 * tell); } else o = 0.06;
      break;
    case 'hop': case 'cross': {
      const leap = b.state === 'cross';
      if (b.air) {
        const up = leap ? b.t < FRZ_FLY * 0.56 : b.vy < 0, way = leap ? Math.sign(b.mark - b.from) : b.dir;
        anim = 'hop'; ai = up ? 1 : 2; sy = up ? 1.06 : 1.03; ti = leap ? way * lerp(-0.13, 0.1, clamp(b.t / FRZ_FLY, 0, 1)) : 0; pitch = up ? 1.1 : 0.7; hum = 0.7;
      } else if (b.n > 0 && land < 0.22) { anim = 'land'; ai = land < 0.11 ? 0 : 1; }
      else if (b.wait > 0.61 || b.n === 0 || b.state === 'hop') { anim = 'hop'; ai = 0; sh = 0.5 + 1.6 * tell * still; sy = lerp(1.05, 0.95, tell); ti = leap ? b.dir * -0.05 * tell : 0; pitch = 0.6 + 0.55 * tell; hum = 0.5 + 0.4 * tell; }        // it gathers itself: ears back, motor up
      else anim = 'idle';
    } break;
    case 'slam':
      if (b.n === 0) { o = ease(tell * 1.12) * (1 + 0.03 * Math.sin(t * 41) * still); soft = true; sh = 0.9 * tell; sy = 1 + 0.05 * tell; hum = 0.4; pitch = 0.6 + 0.3 * tell; }
      else { sh = 1.1; o = still ? (((t * 13) | 0) % 3 ? 0 : 0.06) : 0; sy = 0.95; hum = 0.3; if (b.t - b.wait < 0.11) { anim = 'land'; ai = 0; } }          // now it hears its own ceiling, too
      break;
    case 'peas':
      if (b.n === 0) { scale = 1 + 0.1 * ease(tell * 1.5); sh = tell > 0.35 ? 1.7 * tell : 0; hum = 0; blink = tell > 0.3; }                                // it holds its breath: no hum at all
      else { o = 0.1; pitch = 0.8; }
      break;
    case 'dizzy': warm = 1; hum = 0.35 + 0.15 * Math.sin(t * 23); pitch = 0.5 + 0.08 * Math.sin(t * 9); if (b.t > 0.07 || !still) { anim = 'jam'; ai = Math.floor(t * 8) % 4; } else o = 0.6; break;
    case 'hurt': if (b.t < 0.3) { anim = 'hurt'; ai = b.t < 0.13 ? 0 : 1; warm = 0.6; } else { sh = b.t < 0.75 ? 1.4 : 0.4; } sy = 0.97; pitch = 0.5; break;
    case 'sulk': {                                               // face to the wall, ears flat, and the number is none of his business
      const q = FRZ_SULK - 0.75;
      if (b.t < q) {
        anim = 'sulk'; ai = Math.floor(b.t * 2.4) % 2; hum = 0.2; pitch = 0.45;
        for (let i = 0; i < 2; i++) { const d = b.t - 0.5 - i * 0.75; if (d > 0 && d < 0.22) { sy = 1.07; if (F.puff !== i + 1) { F.puff = i + 1; frzPuff(sc, b, 7, 0.9); descSfx(['vent_warn', 'steam'], { vol: 0.35, rate: 1.5 }); } } }          // hmph
      }
      else { sh = 1.8; o = still && ((t * 15) | 0) % 2 ? 0.1 : 0; hum = 0.8; pitch = 0.9; F.puff = 0; }
    } break;
    default: break;
  }
  if (down) { frzEnd(sc, F, b, dt); return; }
  if (F.laugh > 0) {                                             // it got him: the lid claps
    F.laugh -= dt;
    if (!b.air && b.state !== 'dizzy' && b.state !== 'hurt' && b.state !== 'sulk' && !(b.state === 'slam' && b.n === 0)) { anim = ''; o = still ? (Math.sin(F.laugh * 34) > 0 ? 0.3 : 0) : 0.12; frzTeeth(F, dt, 0.8); }
  }
  // the number: it jumps about before it settles on the new one
  if (F.ledT < 0.55 && b.state !== 'intro') { const n = Math.floor(F.ledT * 22); led = F.ledT < 0.12 ? frzNum(F.was) : (n % 2 ? frzNum(F.was + Math.round((F.temp - F.was) * hash01(n + b.hp * 7))) : ''); if (F.ledT > 0.42) led = frzNum(F.temp); }
  if (blink && ((t * 8) | 0) % 2) led = '';
  F.led = led; F.ledCol = frzHeat(F.temp);
  // springs
  if (soft) { F.ov = 0; F.o += (o - F.o) * Math.min(1, dt * 22); } else frzSpring(F, 'o', 'ov', o, 900, 30, dt);
  if (F.o < 0) { if (F.ov < -2.5) descSfx(['tin', 'tick'], { vol: 0.25, rate: 0.7 }); F.o = 0; F.ov = Math.max(0, -F.ov * 0.2); } else if (F.o > 1.03) { F.o = 1.03; F.ov = Math.min(0, F.ov); }
  frzSpring(F, 'sy', 'syv', sy, 520, 17, dt); F.sy = clamp(F.sy, 0.6, 1.25);
  frzSpring(F, 'ti', 'tiv', ti, 300, 18, dt); F.sc += (scale - F.sc) * Math.min(1, dt * 14);
  F.jx = sh * still ? Math.round((hash01(Math.floor(t * 30) + 5) - 0.5) * 2 * Math.max(0.51, sh)) : 0;
  F.warm += (warm - F.warm) * Math.min(1, dt * (warm > F.warm ? 16 : 9)); F.off = 0;
  if (anim) { F.f = frzCell(anim, ai); F.tw = 0; F.hot = anim === 'jam' || anim === 'hurt' ? 1 : 0; } else frzLid(F, F.o, b.state === 'dizzy');
  if (hum > 0.02) sfx('lift_run', { vol: 0.5 * hum, rate: pitch, pan: clamp((b.x - 120) / 150, -0.6, 0.6) });
  frzRoom(sc, F, b, st, dt, ph);
}
function frzTeeth(F, dt, k) { F.tick -= dt; if (F.tick <= 0) { F.tick = 0.125; descSfx(['tin', 'tick'], { vol: 0.16 + 0.16 * k, rate: 1.7 }); } }          // its lid chatters
function frzPuff(sc, b, n, pow) { const x = b.x * S + b.dir * 40, y = b.y * S - 56; fx('smoke', x, y, { n: n, dir: b.dir, pow: pow, col: ['#d9f2ff', '#a9cfe6', '#eefaff'] }); }
// What it leaves in the room: frost where the waves ran, meltwater where it stands, steam while it is open.
function frzRoom(sc, F, b, st, dt, ph) {
  const thaw = [0.16, 0.3, 0.55][ph] * dt;
  for (let i = 0; i < 60; i++) if (F.frost[i] > 0) F.frost[i] = Math.max(0, F.frost[i] - thaw);
  for (let i = 0; i < st.shots.length; i++) { const s = st.shots[i]; if (s.type === 'wave') { const k = clamp(Math.floor(s.x * S / 8), 0, 59); F.frost[k] = 1; if (k > 0) F.frost[k - 1] = Math.max(F.frost[k - 1], 0.8); } }
  if (!b.air) { const i = b.x > 120 ? 1 : 0; F.wet[i] = Math.min(1, F.wet[i] + dt * [0, 0.05, 0.12][ph]); }
  if (REDUCED) return;
  F.drip -= dt;
  if (F.drip > 0) return;
  const x = b.x * S, y = b.y * S;
  if (b.state === 'dizzy') { F.drip = 0.3; fx('splash', x - 58 + hash01(Math.floor(G.t * 60)) * 116, 254, { n: 2 }); }
  else if (F.o > 0.1 && b.state !== 'slam') { F.drip = 0.07; frzPuff(sc, b, 1, 0.6); }
  else { F.drip = ph ? 0.5 / ph : 1.2; if (ph) fx('splash', x - 58 + hash01(Math.floor(G.t * 9)) * 116, 254, { n: 2 }); else fx('smoke', x + b.dir * (20 + hash01(Math.floor(G.t * 9)) * 40), y - 50, { n: 1, pow: 0.5, col: ['#bfe6fb', '#8fb9d6'] }); }
}

// ---- how it ends ---------------------------------------------------------------------------
// It rattles, its number races off, its motor dies. Nothing. Something under it gives way and the lid falls shut. Nothing, for a little longer.
// Then the lid rises by itself, and it is warm in there.
function frzEnd(sc, F, b, dt) {
  const E = FRZ_END, t = b.t, A = sc.A, still = REDUCED ? 0 : 1, side = b.dir || -1;
  if (t < E.card) sc.due = 0;                                    // the last fact waits until it is quiet
  F.side = FRZ_LAST.side = side; F.tw = 0; F.jx = 0; F.ti *= 1 - Math.min(1, dt * 8);
  frzSpring(F, 'sy', 'syv', 1, 520, 17, dt); F.sc += (1 - F.sc) * Math.min(1, dt * 10);
  const dying = clamp(t / E.hush, 0, 1);
  if (t < E.hush) {
    const fit = mod(t, 0.42) < 0.24;
    if (t < 0.3) { F.f = frzCell('hurt', t < 0.14 ? 0 : 1); F.hot = 1; } else if (t < E.hush - 0.4) { F.f = fit ? frzCell('hurt', ((t * 14) | 0) % 2) : frzCell('jam', ((t * 8) | 0) % 4); F.hot = 1; F.jx = still && fit ? (((t * 30) | 0) % 2 ? 2 : -2) : 0; } else { F.f = frzCell('dead', Math.floor((t - E.hush + 0.4) * 7.5)); F.hot = 0; }
    const n = Math.floor(t * 15), hot = Math.round(lerp(9, 50, clamp((t - 0.2) / (E.hush - 0.7), 0, 1)));          // up it goes, to what somebody did to seven hundred others
    F.led = t > E.hush - 0.15 || (t > E.hush - 0.5 && n % 2) ? '' : frzNum(hot); F.ledCol = frzHeat(hot);
    F.warm += ((t < E.hush - 0.4 ? 0.7 + 0.3 * Math.sin(t * 37) : 0) - F.warm) * Math.min(1, dt * 20);
    sfx('lift_run', { vol: 0.45 * (1 - dying * 0.6), rate: Math.max(0.12, 0.75 - 0.6 * dying + 0.06 * Math.sin(t * 31)) });
    if (still && (F.drip -= dt) <= 0) { F.drip = 0.06; const h = hash01(Math.floor(t * 60)); if (h > 0.6) fx('spark', b.x * S - side * 76, 240, { n: 3 }); }
  } else if (t < E.clunk) { F.f = frzCell('dead', 2); F.led = ''; F.warm *= 1 - Math.min(1, dt * 12); }
  else {
    const q = clamp((t - E.lid) / (E.open - E.lid), 0, 1);
    F.lift = q * q * (3 - 2 * q); F.o = F.lift; F.led = '';
    frzLid(F, F.lift, true);
    for (let i = 0; i < 3; i++) if (F.sing === 0 && t > E.clunk + 0.22 + i * 0.3 && F.hush === i) { F.hush = i + 1; if (i !== 1) descSfx(['drip'], { vol: 0.7, rate: 1 - i * 0.12, pan: 0.3 - i * 0.3 }); }          // it is so quiet that one can hear it drip
    if (t < E.lid && t > E.lid - 0.3 && still) F.jx = ((t * 24) | 0) % 2 ? 1 : 0;                                   // it trembles once
    F.warm = clamp(F.lift * 1.5, 0, 1);
    F.dish = clamp((t - E.dish) / (E.up - E.dish), 0, 1);
    if (F.lift > 0.25 && !F.sing) { F.sing = 1; playSong('ending'); if (typeof ambience === 'function') ambience('basement'); }
  }
  for (let i = 0; i < 60; i++) F.frost[i] = Math.max(0, F.frost[i] - dt * 0.35);
  F.off += ((t > E.hush - 0.25 ? 1 : 0) - F.off) * Math.min(1, dt * 4.5);
  F.push = clamp((t - E.push) / (E.near - E.push), 0, 1);
  A.pose = b.walk ? 'run' : (t > 0.9 ? 'idle' : ''); A.poseT = G.t * 0.7; A.poseF = b.walk ? mod(Math.floor(sc.st.p.x * S / 14.5) * -side, 8) : undefined;           // no cheering here
}

// ---- what it does to the senses ----------------------------------------------------------------
function frzOn(sc, e) {
  const F = sc.frz || (sc.frz = newFreezerView()), k = e[0], x = e[1] * S, y = e[2] * S, q = e[3], b = sc.st.boss, pan = clamp((x - 240) / 300, -0.7, 0.7);
  switch (k) {
    case 'hurt': case 'die': F.laugh = k === 'die' ? 1 : 0.62; return false;
    case 'tell':
      if (q === 'slam') descSfx(['lid_up', 'metal_creak'], { vol: 0.9, rate: 0.85, pan: pan });
      else if (q === 'peas') descSfx(['whoosh'], { vol: 0.45, rate: 0.55, pan: pan });
      else if (q !== 'words') descSfx(['servo', 'vent_warn'], { vol: 0.8, rate: 0.7, pan: pan });
      return true;
    case 'bossjump': F.syv += 3.2; F.frost.fill(1, Math.max(0, Math.floor(x / 8) - 6), Math.min(60, Math.floor(x / 8) + 7)); if (q) descSfx(['whoosh'], { vol: 0.9, rate: 0.7, pan: pan }); return false;
    case 'quake':
      F.syv -= 3; F.ov += 5; F.frost.fill(1, Math.max(0, Math.floor(x / 8) - 9), Math.min(60, Math.floor(x / 8) + 10));
      descSfx(['freeze', 'glass'], { vol: 0.5, rate: 0.8, pan: pan }); fx('shard', x - 60, y - 2, { n: 6, dir: -1, pow: 1.1 }); fx('shard', x + 60, y - 2, { n: 6, dir: 1, pow: 1.1 });
      if (b.state === 'cross') { kick(11, 0.5); hitStop(0.05); for (let i = 0; i < 5; i++) fx('snow', 40 + i * 100, 46, { n: 2 }); }
      return false;
    case 'slam':
      F.o = 0; F.ov = 4; F.syv -= 4.5; descSfx(['lid', 'slam']); descSfx(['quake'], { vol: 0.45, rate: 1.3 }); kick(10, 0.45); hitStop(0.055); fx('ring', x, y, { r: 84, col: '#d9f4ff' });
      for (let i = 0; i < 9; i++) fx('snow', 26 + i * 54, 44, { n: 2, pow: 0.8 });
      return true;
    case 'letgo': descSfx(['letgo', 'tick'], { pan: pan }); fx('snow', x, 46, { n: 3, pow: 0.6 }); return true;
    case 'shatter':
      descSfx(['icicle', 'glass'], { vol: q ? 1 : 0.75, pan: pan }); fx('shard', x, y - 4, { n: q ? 14 : 9, pow: q ? 1.3 : 1 }); fx('snow', x, y - 2, { n: 4 }); kick(q ? 4 : 2, 0.12);
      if (q) { F.syv -= 3; fx('ring', x, y, { r: 40, col: '#ffffff' }); } else { const c = clamp(Math.floor(x / 8), 1, 58); F.frost[c] = F.frost[c - 1] = F.frost[c + 1] = 1; }
      return true;
    case 'bubble': F.ov += 30; F.syv += 1.4; return false;
    case 'spit': F.ov += 44; F.syv -= 2.2; descSfx(['bubble', 'toss'], { rate: 0.7, vol: 1.2, pan: pan }); descSfx(['toss'], { rate: 0.8 }); fx('shard', x, y, { n: 6, dir: q, col: ['#b7ff8a', '#7ed957', '#eafff0'], pow: 0.9 }); frzPuff(sc, b, 4, 1.3); kick(2, 0.1); return true;
    case 'dizzy':
      F.o = 0.3; F.ov = 14; descSfx(['jam', 'glitch'], { vol: 1.1 }); descSfx(['lid_up'], { vol: 0.8, rate: 1.2, pan: pan }); descSfx(['steam', 'vent_steam'], { vol: 0.8, pan: pan }); sc.shout('NOW.', GOLD, 0.9); kick(3, 0.18);
      fx('spark', x + 40, b.y * S - 70, { n: 16, pow: 1.3 }); fx('ring', x, b.y * S - 62, { r: 66, col: GOLD }); return true;
    case 'shut': F.o = 0.3; F.ov = -9; descSfx(['lid', 'door'], { vol: 0.65, rate: 1.12, pan: pan }); kick(2, 0.1); return true;
    case 'bosshit': F.syv -= 3.4; F.tiv += b.dir * -2.6; fx('shard', x + b.dir * 20, b.y * S - 60, { n: 14, pow: 1.4 }); descSfx(['melt', 'steam'], { vol: 0.7, pan: pan }); return false;
    case 'score':                                                // what counts here is degrees
      if (q === '500') { const n = -18 + 3 * (b.maxHp - b.hp); Pops.pop(x, b.y * S - 112, frzNum(n) + '\u00b0', frzHeat(n), 2); return true; }
      return q === '5000';
    case 'sulk': descSfx(['lid', 'door'], { vol: 0.4, rate: 1.35, pan: pan }); return true;
    case 'phase':
      descSfx(['power_up'], { rate: 0.8 + 0.15 * q, vol: 0.9 }); sfx('bossjump', { rate: 0.7 }); Post.glitch(0.5, 0.3); kick(6, 0.45); flash('#bfefff', 0.2, 0.35); fx('ring', x, y, { r: 100, col: '#bfefff' });
      if (Post.set) Post.set({ bloom: 0.36, sat: 1.04 + 0.03 * q, tint: q > 1 ? [1.05, 1, 0.95] : [1.02, 1, 0.98] }); return true;
    case 'lidhop': F.syv -= 5; descSfx(['tin'], { rate: 0.55, vol: 1.3 }); frzPuff(sc, b, 5, 1); return true;
    case 'bossdown': Pops.pop(x, b.y * S - 112, '+50\u00b0', '#ff7038', 2); return false;
    case 'hush': descSfx(['power_down'], { vol: 1.1 }); if (typeof ambience === 'function') ambience(null); Post.set({ bloom: 0.42, vignette: 0.55, sat: 0.9 }); return true;
    case 'lastcard': sc.checkBossFacts(); return true;
    case 'clunk': descSfx(['lid', 'slam'], { vol: 0.6, rate: 0.85 }); kick(3, 0.2); F.syv -= 3; fx('shard', x - b.dir * 44, 252, { n: 8 }); fx('dust', x, 254, { n: 6, col: ['#a9cfe6', '#6f93ad'] }); return true;
    case 'lidup': descSfx(['lid_up', 'metal_creak'], { rate: 0.75, vol: 0.9 }); Post.set({ bloom: 0.26, vignette: 0.42, sat: 1.05, tint: [1.04, 1, 0.95] }); return true;
    case 'dish': descSfx(['whoosh'], { rate: 0.5, vol: 0.35 }); return true;
    case 'ding': descSfx(['ding'], { vol: 0.9 }); fx('star', x, y, { n: 10, col: ['#ffffff', '#ffe2a8', '#ffd35a'] }); return true;
    default: return false;
  }
}

// ---- the world layer --------------------------------------------------------------------------------
// Frost and meltwater on the floor, and the dark after its motor stops.
function frzBack(g, st, cam, sc) {
  const F = sc.frz;
  if (!F) return;
  if (F.off > 0.01) { g.globalAlpha = 0.6 * F.off * (1 - 0.35 * F.warm); R(g, 0, 0, W, H, '#03060f'); g.globalAlpha = 1; }
  for (let i = 0; i < 2; i++) if (F.wet[i] > 0.02) {              // it stands in what it was
    const x = FRZ_X[i] * S - cam, w = Math.round(28 + 62 * F.wet[i]);
    g.globalAlpha = 0.5; R(g, x - w, 257, w * 2, 5, '#0a1626'); R(g, x - w + 8, 256, w * 2 - 16, 7, '#0a1626');
    g.globalAlpha = 0.55; for (let k = 0; k < 5; k++) { const q = hash01(k + i * 9), px = Math.round(x - w + 10 + q * (w * 2 - 30)); R(g, px, 258 + (k % 3), 8 + Math.round(q * 9), 1, F.warm > 0.3 ? '#ffcf90' : '#9fd6f2'); }
    g.globalAlpha = 1;
  }
  for (let i = 0; i < 60; i++) {
    const v = F.frost[i], x = i * 8 - cam, h = hash01(i * 5 + 3);
    if (v <= 0.03) continue;
    g.globalAlpha = Math.min(1, v * 1.3) * 0.8; R(g, x, 256, 8, 1, '#e9f8ff'); g.globalAlpha *= 0.6; R(g, x + (h > 0.5 ? 1 : 0), 257, 7, 1, '#a9d8f2'); R(g, x + Math.round(h * 4), 258, 3, 1, '#7fb6da');
    if (v > 0.4) { const n = Math.round(v * 3 * h) + 1; R(g, x + Math.round(h * 6), 256 - n, 1, n, '#f4fcff'); }
  }
  g.globalAlpha = 1;
}
function frzDraw(g, st, def, B, cam, t, sc) {
  const b = st.boss, F = (sc && sc.frz) || FRZ_REST, x = Math.round(b.x * S - cam) + F.jx, y = Math.round(b.y * S), up = clamp((256 - y) / 150, 0, 1), sh = footShade(144 - 50 * up);
  if (b.state === 'cross' && (b.air || b.t < b.wait) && b.n < (b.ph === 2 ? 2 : 1)) { const k = b.air ? clamp(b.t / FRZ_FLY, 0, 1) : 0.25 * clamp(b.t / b.wait, 0, 1), s = footShade(60 + 84 * k), mx = Math.round(b.mark * S - cam); g.globalAlpha = 0.3 + 0.6 * k; g.drawImage(s, mx - (s.width >> 1), 255); g.globalAlpha = 1; }
  g.globalAlpha = 1 - 0.55 * up; g.drawImage(sh, x - (sh.width >> 1), 255); if (!up) g.drawImage(sh, x - (sh.width >> 1), 256); g.globalAlpha = 1;
  frzBody(g, F, x, y, b.flash > 0.15);
  if (b.ph > 0 && !b.air && b.state !== 'down' && b.state !== 'sulk') for (let i = 0; i < 2 + b.ph * 3; i++) {          // it has begun to thaw: drops run down its front
    const k = mod(t * (0.3 + hash01(i + 5) * 0.3) + hash01(i + 9), 1), dx = -50 + Math.round(hash01(i + 21) * 108); if (Math.abs(dx - 7) < 22) continue;
    g.globalAlpha = 0.85; R(g, x - b.dir * dx, y - 48 + Math.round(k * k * 44), 1, 2 + Math.round(k * 3), '#e6f6ff'); g.globalAlpha = 0.35; R(g, x - b.dir * dx, y - 48, 1, Math.round(k * k * 44), '#8fb0c4'); g.globalAlpha = 1;
  }
  // what has just come out of it is still in front of its lid
  if (b.state === 'peas') for (let i = 0; i < st.ents.length; i++) { const e = st.ents[i]; if (e.life > FRZ_THAW - 0.55 && e.air && hasSheet('en_' + e.type)) { g.save(); g.beginPath(); g.rect(0, 0, W, y + FRZ_LIP); g.clip(); drawSpr(g, 'en_' + e.type, 'hop', 0, Math.round(e.x * S - cam), Math.round(e.y * S), { flip: e.dir < 0, frame: e.vy < 0 ? 0 : 1 }); g.restore(); } }
  if (!b.air) for (let i = 0; i < 2; i++) fogBank(g, x - 104 + i * 34 + Math.sin(t * 0.7 + i * 2) * 8, 241 + i * 4, 176, 22, F.warm > 0.4 ? '#ffdcae' : '#c4e6ff', 0.16 + 0.05 * Math.sin(t * 1.1 + i));
}
function frzBody(g, F, x, y, white) {
  const c = frzCompose(F), m = Assets.meta(FRZ_S), ax = m ? m.anchor[0] : 88, ay = m ? m.anchor[1] : 138;
  let s = c;
  if (F.off > 0.02) {                                            // the only light now comes out of the box: its front lies in the shade
    s = FRZ_TMP.s || (FRZ_TMP.s = makeCanvas(c.width, c.height)); const q = s.getContext('2d');
    if (!FRZ_TMP.g) { const v = FRZ_TMP.g = q.createLinearGradient(0, ay + FRZ_LIP, 0, ay); v.addColorStop(0, 'rgba(12,14,34,0)'); v.addColorStop(0.12, 'rgba(12,14,34,0.35)'); v.addColorStop(0.5, 'rgba(12,14,34,0.72)'); v.addColorStop(1, 'rgba(8,9,24,0.86)'); }
    q.globalCompositeOperation = 'copy'; q.globalAlpha = 1; q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = F.off; q.fillStyle = FRZ_TMP.g; q.fillRect(0, ay + FRZ_LIP, s.width, s.height); q.globalAlpha = 1;
  }
  if (white) { s = FRZ_TMP.w || (FRZ_TMP.w = makeCanvas(c.width, c.height)); const q = s.getContext('2d'); q.globalCompositeOperation = 'copy'; q.globalAlpha = 1; q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.36; q.fillStyle = '#fff6e8'; q.fillRect(0, 0, s.width, s.height); q.globalAlpha = 1; }          // it is too big to go all white: one still sees that it is a freezer
  const sy = F.sy * F.sc, sx = (2 - F.sy) * F.sc;
  if (Math.abs(sy - 1) < 0.008 && Math.abs(F.ti) < 0.006) { g.drawImage(s, x - ax, y - ay); return; }
  g.save(); g.translate(x, y); if (Math.abs(F.ti) >= 0.006) g.rotate(F.ti); g.scale(sx, sy); g.drawImage(s, -ax, -ay); g.restore();
}

// ---- things it throws ----------------------------------------------------------------------------------
// Ice, painted once per shape: a taper with a white core between two blue edges. w, h its size; up: it stands (a spike) instead of hanging.
const FRZ_ICE = {};
function frzIce(w, h, n, up) {
  const key = w + '/' + h + '/' + n + (up ? 'u' : '');
  if (FRZ_ICE[key]) return FRZ_ICE[key];
  const W0 = w + 8, c = FRZ_ICE[key] = makeCanvas(W0, h + 1), g = c.getContext('2d'), mid = W0 / 2, lean = (n - 1) * (up ? 2.2 : 0.8);
  const row = (y, x0, x1) => {
    R(g, x0 - 1, y, x1 - x0 + 2, 1, '#0c1d38');
    for (let x = x0; x < x1; x++) { const u = (x - x0 + 0.5) / (x1 - x0); R(g, x, y, 1, 1, u < 0.16 ? '#6fb0d2' : (u < 0.38 ? '#bfe4f4' : (u < 0.6 ? '#f6fdff' : (u < 0.82 ? '#8ec6e0' : '#3d7ba0')))); }
  };
  for (let y = 0; y < h; y++) {                                  // y counts from the thick end
    const k = y / (h - 1), knot = Math.sin(y * 0.7 + n * 2.3) * 0.7 * (1 - k), half = Math.max(0.6, (w / 2) * Math.pow(1 - k, up ? 0.95 : 1.12) + knot), x = mid + lean * k, a = Math.round(x - half);
    row(up ? h - y : y, a, Math.max(a + 1, Math.round(x + half)));
  }
  if (!up) [[-w / 2 - 1, 5 + n * 2], [w / 2 - 1, 9 - n * 2], [-w / 2 + 2, 11]].forEach((q) => { for (let y = 0; y < q[1]; y++) { const x = Math.round(mid + q[0]), z = y < q[1] - 3 ? 2 : 1; R(g, x, y, z, 1, z > 1 ? '#a5d3e8' : '#d9f1fb'); } });          // smaller ones beside it
  return c;
}
// An icicle pushes out of the frost on the pipes, shivers, lets go. s.y is its tip.
SHOT_LOOKS.icicle = function (g, s, x, y, t) {
  const c = frzIce(11, 42, Math.abs(Math.round(s.x)) % 3), hang = s.wait > 0, grow = clamp((s.full - s.wait) / 0.3, 0, 1), j = hang && s.wait < 0.42 && !REDUCED ? (((t * 34) | 0) % 2 ? 1 : -1) : 0, h = Math.round(43 * (hang ? grow : 1)), w = c.width;
  if (!s.own) { const k = hang ? 0.55 * (1 - s.wait / s.full) : clamp(0.55 + 0.45 * (s.y - FRZ_ROOF) / 92, 0, 1), c2 = footShade(12 + 24 * k); g.globalAlpha = 0.35 + 0.6 * k; g.drawImage(c2, x - (c2.width >> 1), 253); g.drawImage(c2, x - (c2.width >> 1), 255); g.globalAlpha = 1; }          // its shadow comes first
  if (hang) { if (h > 0) g.drawImage(c, 0, 43 - h, w, h, x - (w >> 1) + j, FRZ_ROOF * S - 43, w, h); return; }
  g.globalAlpha = 0.35; R(g, x - 4, y - 70, 1, 28, '#dff5ff'); R(g, x + 3, y - 64, 1, 24, '#dff5ff'); g.globalAlpha = 1;
  g.drawImage(c, x - (w >> 1), y - 43);
};
// Frost that runs along the floor: spikes shoot up where the wave is and sink back behind it. They stand still; only the wave moves.
SHOT_LOOKS.frost = function (g, s, x, y, t) {
  const d = s.vx < 0 ? -1 : 1, cam = Math.round(s.x * S) - x, front = Math.round(s.x * S) + d * 9;
  for (let i = 8; i >= 0; i--) {
    const wx = Math.floor((front - d * i * 7) / 7) * 7, age = (front - wx) * d, h0 = hash01(wx * 3 + 1), h = Math.round((age < 5 ? 15 : 34 * Math.exp(-(age - 5) / 21)) * (0.62 + 0.55 * h0) / 3) * 3;
    if (h < 3) continue;
    const c = frzIce(h > 20 ? 9 : 7, h, Math.floor(h0 * 2.99), true);
    g.drawImage(c, wx - cam - (c.width >> 1), 257 - c.height);
  }
  for (let i = 0; i < 4; i++) { const n = Math.floor(t * 18) + i * 7, h = hash01(n), h2 = hash01(n + 91); R(g, Math.round(x + d * 8 - d * h * 30), Math.round(250 - h2 * 28), 2, 2, h > 0.5 ? '#ffffff' : '#a9dcf8'); }
};
SHOT_LOOKS.frzword = function () { /* drawn after the light, in frzGlow */ };
// A word, frozen into a slab: snow on its upper edge, small teeth of ice below. Light letters on dark ice survive the tube.
const FRZ_WORDS = {};
function frzWord(g, s, cam, t) {
  const word = s.word;
  let c = FRZ_WORDS[word];
  if (!c) {
    const w = txtW(word, 'ui', 1) + 20, h = 24, q = (c = FRZ_WORDS[word] = makeCanvas(w + 2, h + 12)).getContext('2d'), rim = '#8fdcff';
    R(q, 1, 2, w, h + 1, '#040a14'); R(q, 0, 3, w + 2, h - 1, '#040a14'); R(q, 2, 3, w - 2, h - 1, rim); R(q, 1, 4, w, h - 3, rim); R(q, 3, 5, w - 4, h - 5, '#0d2742'); R(q, 3, 5, w - 4, 7, '#163c60');
    for (let i = 0; i < w - 14; i += 17) { q.globalAlpha = 0.25; for (let k = 0; k < 8; k++) R(q, 8 + i + k, h - 3 - k, 2, 1, '#cfeeff'); q.globalAlpha = 1; }
    for (let x = 1; x < w + 1; x++) { const k = 1 + Math.round(hash01(x * 0.34 + word.length * 13) * 2.4); R(q, x, 4 - k, 1, k, '#f4fcff'); }
    for (let i = 0; i < 4 + (w >> 5); i++) { const x = 4 + Math.round(hash01(i * 7 + w) * (w - 8)), n = 2 + Math.round(hash01(i * 3 + w * 5) * 6); R(q, x, h + 2, 2, n, '#c9efff'); R(q, x, h + 2 + n, 1, 1, '#ffffff'); }
    txt(q, word, (w + 2) / 2, 9, 'ui', '#eafaff', { align: 'c', sp: 1 });
  }
  const x = Math.round(s.x * S - cam - c.width / 2), y = Math.round(s.y * S) - 25 + (REDUCED ? 0 : Math.round(Math.sin(t * 14 + s.x * S * 0.02))), d = s.vx < 0 ? 1 : -1;
  for (let i = 0; i < 5; i++) { const n = Math.floor(t * 15) + i * 11, h = hash01(n), h2 = hash01(n + 37); g.globalAlpha = 0.8 - h * 0.6; R(g, Math.round(s.x * S - cam + d * (c.width / 2 + 3 + h * 22)), y + 5 + Math.round(h2 * 18), 2, 2, '#dff6ff'); }
  g.globalAlpha = 1; g.drawImage(c, x, y);
  glow(g, s.x * S - cam, y + 14, 38, '#4fc4ff', 0.2);
}

// Steam from the open box: soft puffs that rise, spread and thin out, warm below and grey above.
const FRZ_PUFFS = [[18, 13, '#ffd9a4'], [28, 19, '#ffe6c6'], [38, 25, '#f1e6de'], [50, 31, '#d5d3dc']];
function frzSteam(g, x, y, t, k) {
  if (k <= 0.03) return;
  for (let i = 0; i < 10; i++) {
    const ph = mod(t * 0.72 + i * 0.1 + hash01(i + 41) * 0.05, 1), q = FRZ_PUFFS[Math.min(3, Math.floor(ph * 4))], px = x - 46 + hash01(i + 57) * 92 + Math.sin(t * 1.9 + i * 1.7) * 9 * ph, py = y - 58 - ph * 84;
    fogBank(g, px - q[0] / 2, py - q[1] / 2, q[0], q[1], q[2], k * 0.62 * Math.min(1, ph * 7) * Math.pow(1 - ph, 0.8));
  }
}

// ---- light, and what shines by itself --------------------------------------------------------------------
function frzLight(st, cam, sc) {
  const F = sc.frz || FRZ_REST, b = st.boss, x = b.x * S - cam, y = b.y * S, cold = F.hot ? 0 : clamp(F.o * 2.2, 0, 1);
  Light.point(x + b.dir * 14, y - 46, 150, '#dcecff', 0.5 * (1 - 0.9 * F.off));
  if (F.led) Light.point(x + b.dir * -4, y - 34, 56, F.ledCol, 0.4);
  if (cold > 0.05) { Light.point(x, y - 70, 150, FRZ_COLD, 0.8 * cold); Light.point(x, y - 60, 70, '#d9f8ff', 0.6 * cold); }
  if (F.warm > 0.02) { const k = F.warm * (REDUCED ? 1 : 0.94 + 0.06 * Math.sin(G.t * 17)); Light.point(x, y - 70, 300, FRZ_WARM, 0.8 * k); Light.point(x + F.dir * 40, y - 40, 170, '#ffa850', (0.6 - 0.35 * F.off) * k); Light.point(x, y - 66, 90, '#ffe9c0', 0.8 * k); }
  if (F.warm > 0.02 && b.state === 'down') { const p = st.p; Light.point(p.x * S - cam - F.side * 20, p.y * S - 34, 96, '#ffb45a', 0.95 * F.warm); }
  for (let i = 0; i < st.shots.length; i++) if (st.shots[i].type === 'icicle') Light.point(st.shots[i].x * S - cam, Math.max(FRZ_ROOF, st.shots[i].y) * S - 18, 52, '#cfefff', 0.4);
  if (b.state === 'cross') Light.point(b.mark * S - cam, 240, 130, '#ff7a4a', 0.35);
}
// The aim on the floor, where something is going to land: a ring in the floor's perspective that fills as the time runs out, a post at each end.
const FRZ_RINGS = {};
function frzRing(half, k) {                                      // half its width, and how far it has filled, in eighths
  const key = half + '/' + k;
  if (FRZ_RINGS[key]) return FRZ_RINGS[key];
  const ry = Math.max(3, Math.round(half * 0.13)), c = FRZ_RINGS[key] = makeCanvas(half * 2, ry * 2 + 2), g = c.getContext('2d');
  for (let y = 0; y < ry * 2; y++) {
    const v = (y + 0.5 - ry) / ry, w = Math.round(half * Math.sqrt(Math.max(0, 1 - v * v))), f = Math.round(w * k / 8);
    g.globalAlpha = 0.16; R(g, half - w, y, w * 2, 1, FRZ_AIM); if (f > 0) { g.globalAlpha = 0.3; R(g, half - f, y, f * 2, 1, '#ff5a2a'); }
    const e = Math.max(2, Math.round(half * (Math.abs(v) > 0.7 ? 0.3 : 0.07))); g.globalAlpha = y < ry ? 0.6 : 1; R(g, half - w, y, Math.min(e, w), 1, FRZ_AIM); R(g, half + w - Math.min(e, w), y, Math.min(e, w), 1, FRZ_AIM);
  }
  return c;
}
function frzAim(g, x, half, k, t) {
  const on = REDUCED || k < 0.55 || ((t * 13) | 0) % 2, c = frzRing(half, Math.round(clamp(k, 0, 1) * 8)), h = half > 30 ? 9 : 5;
  g.globalAlpha = on ? 1 : 0.5; g.drawImage(c, x - half, 256 - (c.height >> 1));
  R(g, x - half, 256 - h, 2, h + 1, FRZ_AIM); R(g, x + half - 2, 256 - h, 2, h + 1, FRZ_AIM); g.globalAlpha = 1;
}
function frzGlow(g, st, cam, sc) {
  const F = sc.frz || FRZ_REST, b = st.boss, t = G.t, x = Math.round(b.x * S - cam), y = b.y * S, down = b.state === 'down';
  if (F.led) glow(g, x - b.dir * 4, y - 38, 30, F.ledCol, 0.3);
  if (!F.hot && F.o > 0.08) glow(g, x, y - 62, 40 + 40 * Math.min(1, F.o), FRZ_COLD, 0.34 * Math.min(1, F.o * 2));
  if (F.warm > 0.02) {
    const k = F.warm * (REDUCED ? 1 : 0.92 + 0.08 * Math.sin(t * 13));
    glow(g, x, y - 72, 104, '#ff8a2a', (down ? 0.26 : 0.17) * k); if (down) glow(g, x, y - 66, 46, '#ffd890', 0.16 * k);
    if (down) lightBeam(g, x, y - 58, -Math.PI / 2, 230, 0.5, '#ffc67a', 0.2 * F.lift);
    frzSteam(g, x, y, t, F.warm * (F.lift > 0 ? 0.5 : 1));
  }
  if (b.state === 'dizzy') for (let i = 0; i < 4; i++) { const q = t * 1.8 + i * 1.571, r = 80 + Math.sin(t * 9) * 3, sx = Math.round(x + Math.cos(q) * r), s2 = Math.round(y - 62 + Math.sin(q) * r * 0.72); if (s2 < 254) { R(g, sx - 4, s2 - 1, 9, 2, GOLD); R(g, sx - 1, s2 - 4, 2, 9, GOLD); } }
  if (b.state === 'cross' && b.n < (b.ph === 2 ? 2 : 1)) frzAim(g, Math.round(b.mark * S - cam), 70, b.air ? 0.45 + 0.55 * b.t / FRZ_FLY : 0.45 * clamp(b.t / b.wait, 0, 1), t);
  for (let i = 0; i < st.shots.length; i++) {
    const s = st.shots[i], sx = Math.round(s.x * S - cam);
    if (s.type === 'bubble') frzWord(g, s, cam, t);
    else if (s.type === 'icicle') { if (!s.own) { const k = s.wait > 0 ? 0.62 * clamp(1 - s.wait / s.full, 0, 1) : clamp(0.62 + 0.38 * (s.y - FRZ_ROOF) / 92, 0, 1); frzAim(g, sx, 13, k, t); } if (s.wait <= 0) glow(g, sx, s.y * S - 20, 26, '#7fd0ff', 0.16); }
    else if (s.type === 'wave') glow(g, sx, 246, 30, '#8fdcff', 0.3);
  }
  if (down && F.warm > 0.02) { frzFace(g, sc, cam, F.warm, F.side); if (F.dish > 0) frzDish(g, F, x, y, t); frzMotes(g, F, x, t); }
}

// ---- the last picture ------------------------------------------------------------------------------------
// The light of the open box on his front: he is painted once more in its colour, strongest towards the box, with a bright edge.
let FRZ_RIM = null;
function frzFace(g, sc, cam, k, side) {
  const st = sc.st, n = 128, x = Math.round(st.p.x * S - cam) - 64, y = Math.round(st.p.y * S) - 108;
  if (!FRZ_RIM) FRZ_RIM = [-1, 1].map((d) => { const v = makeCanvas(n, n), f = v.getContext('2d'), q = f.createLinearGradient(d < 0 ? 44 : 84, 0, d < 0 ? 84 : 44, 0); q.addColorStop(0, '#6d5a68'); q.addColorStop(1, '#ffc070'); f.fillStyle = q; f.fillRect(0, 0, n, n); return v; }).concat([makeCanvas(n, n), makeCanvas(n, n)]);
  const a = FRZ_RIM[2], b = FRZ_RIM[3], p = a.getContext('2d'), q = b.getContext('2d');
  p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'source-over'; p.clearRect(0, 0, n, n); p.translate(-x, -y); drawHero(p, st, sc.A, cam, G.t); p.setTransform(1, 0, 0, 1, 0, 0);
  q.globalCompositeOperation = 'copy'; q.drawImage(a, 0, 0);
  p.globalCompositeOperation = 'multiply'; p.drawImage(FRZ_RIM[side < 0 ? 0 : 1], 0, 0); p.globalCompositeOperation = 'destination-in'; p.drawImage(b, 0, 0);
  g.save(); g.globalAlpha = 0.85 * k; g.drawImage(a, x, y);
  p.globalCompositeOperation = 'copy'; p.drawImage(b, 0, 0);
  q.globalCompositeOperation = 'destination-out'; q.drawImage(a, side * 2, 1); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#ffa848'; q.fillRect(0, 0, n, n);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.75 * k; g.drawImage(b, x, y);
  g.restore();
}
// It comes up on the steam, slowly turning out of the shade, and stays there. Until it is over the rim, the front of the box hides its foot.
const FRZ_L = 'reveal_lasagna';
function frzDishAt(F, y, t) { const e = ease(F.dish); return { y: y - lerp(34, 66, e) + (REDUCED ? 0 : Math.round(Math.sin(t * 1.9) * 1.5 * e)), k: lerp(0.6, 1, e) }; }
function frzDish(g, F, x, y, t) {
  const q = frzDishAt(F, y, t), e = ease(F.dish), cy = q.y - 24;
  glow(g, x, cy, 100, '#ffc878', 0.3 * e); glow(g, x, cy, 54, '#fff0cf', 0.3 * e);
  if (!REDUCED) for (let i = 0; i < 6; i++) lightBeam(g, x, cy, i * 1.047 + t * 0.09, 120, 0.16, '#ffd890', 0.1 * e);
  g.save();
  if (F.dish < 0.75) { g.beginPath(); g.rect(0, -40, W, y + FRZ_LIP + 40); g.clip(); }
  if (hasSheet(FRZ_L)) { drawSpr(g, FRZ_L, 'idle', 0, x, q.y, { sx: q.k, sy: q.k }); if (e < 1) { g.globalAlpha = 0.5 * (1 - e); drawSpr(g, FRZ_L, 'idle', 0, x, q.y, { sx: q.k, sy: q.k, sil: '#3a2010' }); g.globalAlpha = 1; } }
  else { const w = Math.round(120 * q.k), h = Math.round(44 * q.k); R(g, x - (w >> 1), q.y - h, w, 12, '#c0562a'); R(g, x - (w >> 1), q.y - h + 10, w, 3, '#eef2f6'); R(g, x - (w >> 1) + 5, q.y - h + 13, w - 10, h - 13, '#a9b0bb'); }
  g.restore();
}
// Frost that has nowhere to be: it drifts down through the light.
function frzMotes(g, F, x, t) {
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const h = hash01(i + 2700), h2 = hash01(i + 2800), px = x - 170 + mod(h * 340 + Math.sin(t * 0.5 + i) * 9 + t * (h2 - 0.5) * 9, 340), py = 84 + mod(h2 * 176 + t * (5 + h * 9), 172), near = clamp(1 - Math.abs(px - x) / 170, 0, 1);
    g.globalAlpha = F.warm * (0.12 + 0.6 * near) * (0.6 + 0.4 * Math.sin(t * 2.3 + i * 1.7)); R(g, Math.round(px), Math.round(py), h > 0.72 ? 2 : 1, h > 0.72 ? 2 : 1, near > 0.5 ? '#ffe9c4' : '#cfe6ff');
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
// The label. Frost lies on it; it draws back from the first word, and after a pause from the year.
const FRZ_LABEL = ['LASAGNA.', '2019.'];
function frzLabel(g, x, y, w, h, t) {                            // screen px, middle of the strip
  const E = FRZ_END, a = txtW(FRZ_LABEL[0], 'hand'), gap = 8, all = a + gap + txtW(FRZ_LABEL[1], 'hand'), x0 = Math.round(x - all / 2) - 1, y0 = Math.round(y - 9), u = clamp((t - E.word) / 0.42, 0, 1) * (a + 5) + clamp((t - E.ding + 0.22) / 0.22, 0, 1) * (all - a);
  const edge = Math.round(x - w / 2), wide = Math.round(w);
  g.save(); g.beginPath(); g.rect(edge, y - h, x0 + u - edge, h * 2); g.clip();
  txt(g, FRZ_LABEL[0], x0, y0, 'hand', '#a3141f'); txt(g, FRZ_LABEL[1], x0 + a + gap, y0, 'hand', '#a3141f'); g.restore();
  if (t < E.ding + 0.1) for (let i = 0; i < wide; i += 2) for (let k = 0; k < h; k += 2) {        // what is still frozen over
    const px = edge + i, on = px - x0 - u, n = hash01(i * 13 + k * 71);
    if (on < -4 || (on < 8 && n > (on + 5) / 13)) continue;
    g.fillStyle = on < 4 ? '#e9f4fc' : (n > 0.7 ? '#c3d8e8' : (n > 0.35 ? '#a3bdd1' : '#86a3ba')); g.fillRect(px, Math.round(y - h / 2) + k, 2, 2);
  }
}
// The picture moves in until there is only him and the box. The same framing as the first lines of the ending, so the cut is not seen.
const FRZ_NEAR = { k: 2, y: 204, at: 150 };
let FRZ_BIG = null;
function frzFront(g) {
  const sc = G.scene, F = sc && sc.frz, st = sc && sc.st;
  if (!F || !st || !st.boss || st.boss.state !== 'down' || !(F.push > 0)) return;
  frzZoom(g, G.buf, F, st.boss.x * S, st.boss.t);
}
function frzZoom(g, from, F, bx, t) {
  const e = ease(F.push), k = lerp(1, FRZ_NEAR.k, e), cx = lerp(240, clamp(bx + F.side * 34, 120, 360), e), cy = lerp(160, FRZ_NEAR.y, e), ty = lerp(160, FRZ_NEAR.at, e);
  if (from === g.canvas) { if (!FRZ_BIG) FRZ_BIG = makeCanvas(W, H); const q = FRZ_BIG.getContext('2d'); q.globalCompositeOperation = 'copy'; q.drawImage(from, 0, 0); from = FRZ_BIG; }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
  g.drawImage(from, Math.round(240 - cx * k), Math.round(ty - cy * k), Math.round(W * k), Math.round(H * k));
  if (F.dish >= 1 || t > FRZ_END.word - 0.6) {
    const m = Assets.meta(FRZ_L), r = (m && m.label) || [-46, -19, 92, 15], q = frzDishAt(F, 256, G.t);          // the strip of tape, px from the foot of the dish
    if (F.push > 0.96) frzLabel(g, 240 + (bx + r[0] + r[2] / 2 - cx) * k, ty + (q.y + r[1] + r[3] / 2 - cy) * k, r[2] * k, r[3] * k, t);
  }
  g.restore();
}
// While he speaks his first lines, the ending shows the same picture: the open box, the dish and what is written on it. All of it is drawn by
// the functions above, for a scene that only looks like one.
const FRZ_LAST = { side: -1 };
let FRZ_SET = null;
function frzTableau(g, t) {
  const side = FRZ_LAST.side, bx = FRZ_X[side < 0 ? 1 : 0], th = THEMES.walkin, real = G.scene;
  if (!FRZ_SET || FRZ_SET.st.boss.dir !== side) {
    const F = newFreezerView(), A = newHeroView(); Object.assign(F, { side: side, dir: side, off: 1, warm: 1, lift: 1, o: 1, dish: 1, push: 1, wet: side < 0 ? [0, 1] : [1, 0] });
    FRZ_SET = { frz: F, A: A, B: { land: 9 }, c: makeCanvas(W, H), st: { boss: { x: bx, y: FRZ_FLOOR, dir: side, state: 'down', t: 99, wait: 0, n: 0, ph: 2, hp: 0, maxHp: 9, flash: 0, air: false }, shots: [], ents: [], done: false,
      p: { x: bx + side * 48, y: FRZ_FLOOR, face: -side, vx: 0, vy: 0, ground: true, dead: 0, inv: 0, frenzy: 0, stun: 0, tossT: 0 } } };
  }
  const sc = FRZ_SET, st = sc.st, F = sc.frz, q = sc.c.getContext('2d');
  frzLid(F, 1, true); sc.A.pose = 'idle'; sc.A.poseT = t * 0.7;
  G.scene = sc;                                                  // the room asks the scene how dark and how warm it is
  try {
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.imageSmoothingEnabled = false; R(q, 0, 0, W, H, '#05060c');
    drawImg(q, th.arena, 0, 0); if (th.back) th.back(q, 0, t);
    worldLayer();
    const w = WORLD_G; w.setTransform(1, 0, 0, 1, 0, 0); w.globalCompositeOperation = 'source-over'; w.globalAlpha = 1; w.clearRect(0, 0, W, H);
    frzBack(w, st, 0, sc); frzDraw(w, st, null, sc.B, 0, t, sc); drawHero(w, st, sc.A, 0, t);
    SHAPE_G.globalCompositeOperation = 'copy'; SHAPE_G.drawImage(WORLD_C, 0, 0);
    Light.begin(th.ambient || '#ffffff'); (Array.isArray(th.lights) ? th.lights : []).forEach((l) => Light.point(l.x, l.y, l.r, l.col, l.p)); Light.point(st.p.x * S, 228, 104, '#ffe6c4', 0.42); frzLight(st, 0, sc);
    w.globalCompositeOperation = 'destination-over'; R(w, 0, 0, W, H, '#000000'); Light.end(w);
    w.globalCompositeOperation = 'destination-in'; w.drawImage(SHAPE_C, 0, 0); w.globalCompositeOperation = 'source-over';
    q.drawImage(WORLD_C, 0, 0); frzGlow(q, st, 0, sc);
    if (FRZ_FRONT) FRZ_FRONT.call(th, q, 0, t);
  } finally { G.scene = real; }
  frzZoom(g, sc.c, F, bx * S, 99);
}
const FRZ_FRONT = THEMES.walkin.frontFx;
{ const enter = EndingScene.prototype.enter; EndingScene.prototype.enter = function () { enter.call(this); if (this.room && this.room.look === 'freezer') ambience('basement'); }; }          // it is his own cellar he hears, not a shop
{ const next = EndingScene.prototype.next; EndingScene.prototype.next = function () { next.call(this); if (this.i === this.lines.length - 1 && EPISODE.boss && EPISODE.boss.look === 'freezer') this.hold = Math.max(this.hold, 3); }; }          // what he says last is left standing for a while
{ const room = EndingScene.prototype.drawRoom; EndingScene.prototype.drawRoom = function (g) { if (this.room && this.room.look === 'freezer' && hasSheet(FRZ_S)) frzTableau(g, this.t); else room.call(this, g); }; }
{ const T = THEMES.walkin, was = T.frontFx; T.frontFx = function (g, cam, t) { if (was) was.call(T, g, cam, t); frzFront(g); }; }

Object.assign(BOSS_LOOKS.freezer, { draw: frzDraw, down: frzDraw, back: frzBack, light: frzLight, glow: frzGlow, on: frzOn, update: frzUpdate });
