// ---------------------------------------------------------------------------
// The nine copies (episode 011): what the wall of screens shows when its skin is
// 'copies' (16k_boss_screens.js), how the one that climbs out looks and sounds
// (its rules are in 08l_copy_sim.js), and the last picture: a door with five
// locks, and somebody who has a key for every one of them.
// ---------------------------------------------------------------------------
// ---- nine tubes, and he is in all of them --------------------------------------------------------------
// Each does what he does, a little later than the one before. Two do it the other way round, and one hangs upside down.
const TUBE_LAG = [0.15, 0.5, 0.95, 0.3, 0, 0.7, 1.2, 0.4, 0.85], TUBE_FLIP = [0, 1, 0, 0, 0, 1, 0, 0, 0], TUBE_OVER = 2;
let TUBE_BACK = null;
function tubeBack(w, h) {                                        // the glass from the front, lit from above
  if (TUBE_BACK && TUBE_BACK.width === w) return TUBE_BACK;
  const c = TUBE_BACK = makeCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, R5 = ['#140a04', '#4a2408', '#8a4a10', '#d08828', '#ffcf78', '#fff2c4'].map(hexRgb);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5 - w / 2) / (w * 0.43), i = (y * w + x) * 4, th = LDITHER[(x & 3) + ((y & 3) << 2)] / 16 - 0.5;
    let v = Math.abs(u) > 1 ? 0.1 + 0.2 * (Math.abs(u) < 1.05 ? 1 : 0) : 0.9 + 1.9 * Math.pow(1 - u * u, 0.6) * (1.1 - y / h * 0.55) + 1.5 * Math.exp(-y / 5);
    v = clamp(v + th * 0.6, 0, 4.99); const k = Math.floor(v);
    for (let j = 0; j < 3; j++) d[i + j] = R5[k][j];
    d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const a = Math.round(w / 2 - w * 0.43);
  g.globalAlpha = 0.5; R(g, a + 3, 0, 2, h, '#fff0c8'); g.globalAlpha = 0.25; R(g, a + 8, 0, 1, h, '#fff8e0'); R(g, w - a - 5, 0, 2, h, '#8fb0d0'); g.globalAlpha = 1;
  return c;
}
function paintTube(n, g, V, w, h, t, sc) {
  const b = sc.st.boss, out = b.cl > 0 && b.ci === n, k = scrAgo(V, 0.06 + TUBE_LAG[n]), over = n === TUBE_OVER;
  g.drawImage(tubeBack(w, h), 0, 0);
  if (out) {                                                     // nobody at home
    g.globalAlpha = 0.66; R(g, 0, 0, w, h, '#0a0f14'); g.globalAlpha = 1; R(g, Math.round(w * 0.07), h - 13, Math.round(w * 0.86), 1, '#ffcf78');
    if (((t * 3) | 0) % 3) txt(g, 'OUT', w / 2, 20, 'ui', '#ff6a5a', { align: 'c', sp: 2 });
  } else {
    const bob = REDUCED ? 0 : Math.round(Math.sin(t * 0.9 + n * 1.3) * 2), up = (128 - V.y[k]) * 0.1;
    g.save();
    if (over) { g.translate(0, h); g.scale(1, -1); }
    scrHim(g, V, k, copySheet(), 1, 1, w / 2 + (TUBE_FLIP[n] ? -1 : 1) * clamp((V.x[k] - VW / 2) * 0.06, -6, 6), h + 9 - up + bob, !!TUBE_FLIP[n]);
    g.restore();
  }
  for (let i = 0; i < 6; i++) {
    const p = mod(t * (0.16 + 0.04 * (i % 3)) + hash01(i * 7 + n * 13), 1), x = Math.round(w * (0.16 + 0.68 * hash01(i * 11 + n * 5)) + Math.sin(t * 2 + i) * 2), y = Math.round(h * (1 - p));
    g.globalAlpha = out ? 0.25 : 0.8; R(g, x, y, 2, 2, '#ffe2a0'); R(g, x, y, 1, 1, '#ffffff'); g.globalAlpha = 1;
  }
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = out ? 0.05 : 0.2; R(g, 0, 0, w, h, '#c87820'); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;       // a tube of liquid light is brighter than a room
  R(g, 3, 3, 15, 13, '#1a0e04'); txt(g, String(n + 1), 11, 5, 'ui', '#ffd88a', { align: 'c' });
}
for (let n = 0; n < 9; n++) SCR_FEED['tube' + n] = (g, V, w, h, t, sc) => paintTube(n, g, V, w, h, t, sc);

// ---- the one that is out ---------------------------------------------------------------------------------
// His own sheet, soaked: everything takes the colour of the tube, and only the foil stays bright.
function copySheet() {
  const n = heroArt(), im = Assets.img(n);
  return scrSmall(n + '/copy', im, im ? im.width : 0, im ? im.height : 0, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0);
    try {
      const m = g.getImageData(0, 0, w, h), d = m.data, R4 = ['#1a0c06', '#5a2c0c', '#a85e18', '#eaa040', '#ffe6a8'].map(hexRgb);
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 90) { d[i + 3] = 0; continue; }
        const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, v = clamp(l * 4.3 + 0.35, 0, 3.999), k = Math.floor(v), q = v - k;
        for (let j = 0; j < 3; j++) d[i + j] = d[i + j] * 0.22 + (R4[k][j] + (R4[k + 1][j] - R4[k][j]) * q) * 0.78;
        d[i + 3] = 255;
      }
      const solid = new Uint8Array(w * h); for (let i = 0; i < solid.length; i++) solid[i] = d[i * 4 + 3] ? 1 : 0;          // a dark line round him, or he would be amber on amber
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!solid[i] && (solid[i - 1] || solid[i + 1] || solid[i - w] || solid[i + w])) { d[i * 4] = 22; d[i * 4 + 1] = 9; d[i * 4 + 2] = 6; d[i * 4 + 3] = 255; } }
      g.putImageData(m, 0, 0);
    } catch (err) { /* a browser may refuse to read pixels: then the copy is a very good one */ }
  });
}
function copyDraw(g, st, def, B, cam, t, sc) {
  const b = st.boss, V = sc.D;
  if (!V || !(b.cl > 0)) return;
  const x = Math.round(b.cx * S - cam), y = Math.round(b.cy * S), down = b.ct < COPY.fall, k = clamp(b.ct / COPY.fall, 0, 1), last = b.cl < 0.7 && !REDUCED && ((t * 16) | 0) % 2;
  const a = scrAgo(V, COPY.lag[b.ph]), im = copySheet();
  if (!down) { g.globalAlpha = 0.8; g.drawImage(footShade(28), x - 14, 128 * S - 1); g.globalAlpha = 1; }
  const soft = copyIsSoft(b);                                     // it cannot touch him yet: then it is only half there
  g.globalAlpha = (down ? 0.6 + 0.4 * k : (soft && !REDUCED && ((t * 12) | 0) % 2 ? 0.45 : 1)) * (last ? 0.45 : 1);
  if (down) {                                                    // he comes as a fall of amber with a hat on
    g.save(); g.translate(x, y); g.scale(1, 1.5 - 0.5 * k); g.translate(-x, -y); scrHim(g, V, a, im, 1, 1, x, y); g.restore();
  } else scrHim(g, V, a, im, 1, 1, x, y);
  g.globalAlpha = 1;
  txt(g, String(b.ci + 1), x, y - 74, 'ui', '#ffd88a', { align: 'c', shadow: '#1a0e04' });
  if (!REDUCED && !down && ((t * 30) | 0) % 5 === 0) fx('ink', b.cx * S + (hash01(Math.floor(t * 30)) - 0.5) * 16, y - 14 - hash01(Math.floor(t * 30) + 7) * 30, { n: 1, pow: 0.25, col: ['#ffb44a', '#c87820', '#ffe0a0'] });       // it drips
}
function copyGlow(g, st, sc) {
  const b = st.boss;
  if (sc.D && b.cl > 0) glow(g, b.cx * S, b.cy * S - 28, 46, '#ffae3c', 0.3 + 0.06 * Math.sin(G.t * 7));
}
function copyOn(sc, V, e, x, y, pan) {
  const k = e[0], i = e[3];
  if (k === 'copysoon') {                                        // the first time he says what is going to happen, later a word will do
    descSfx(['drip'], { vol: 1.2 }); for (let n = 0; n < 9; n++) if (V.tape[n] < 0) V.fuzz[n] = Math.max(V.fuzz[n], 0.5);
    if (!i) sc.say('ONE CLIMBS OUT. HE RUNS WHERE I RAN. KEEP MOVING, OR JUMP HIM.', 'alarmed'); else sc.shout('KEEP MOVING.', GOLD, 1.3);
    return true;
  }
  if (k === 'copy') {
    V.fuzz[i] = 1; descSfx(['glass', 'tear'], { vol: 0.7, pan: pan }); sfx('drip', { pan: pan }); kick(2.5, 0.16);
    fx('shard', x, y, { n: 10, col: ['#ffe6a8', '#ffb44a', '#dfe8f4'] }); fx('ink', x, y, { n: 8, col: ['#ffb44a', '#c87820', '#ffe0a0'] }); fx('ring', x, y, { r: 40, col: '#ffcf78' });
  } else if (k === 'copyland') { sfx('land', { rate: 0.85, pan: pan }); fx('ink', x, y - 2, { n: 7, col: ['#ffb44a', '#c87820', '#ffe0a0'] }); } else if (k === 'copyhome') {
    descSfx(['melt', 'drop'], { vol: 0.7, pan: pan }); fx('ink', x, y - 22, { n: 14, col: ['#ffb44a', '#c87820', '#ffe0a0'] }); fx('ring', x, y - 24, { r: 30, col: '#ffcf78' }); if (i >= 0) V.fuzz[i] = 0.8;
  }
  return true;
}
{ const was = BOSS_LOOKS.screens.glow; BOSS_LOOKS.screens.glow = function (g, st, cam, sc) { was(g, st, cam, sc); copyGlow(g, st, sc); }; }

// ---- the last picture ---------------------------------------------------------------------------------------
// In seconds since the picture cleared. The places stand in art/ep11_key.py too.
const KEY = { steps: 0.15, light: 0.5, feet: 1.25, keys: 2.75, lock: 3.45, each: 0.34, knob: 5.45, open: 5.85, full: 7.4, x0: 92, x1: 404, sill: 292, locks: [62, 108, 154, 200, 246], lx: 128 };
function keyReveal(sc, V, t) {                                   // the sounds, once each
  const was = V.keyT === undefined ? -1 : V.keyT, at = (q) => was < q && t >= q;
  V.keyT = t; V.sleep = clamp(t / 1.1, 0, 1);
  if (at(KEY.steps)) sfx('stairs', { vol: 1.2 });
  if (at(KEY.keys)) descSfx(['bells'], { vol: 0.5, rate: 1.5 });
  for (let i = 0; i < 5; i++) if (at(KEY.lock + i * KEY.each)) { sfx(i % 2 ? 'lockB' : 'lockA', { vol: 2.2, rate: 0.9 + i * 0.05 }); kick(1.2, 0.07); }
  if (at(KEY.knob)) sfx('tick', { vol: 1.2, rate: 0.7 });
  if (at(KEY.open)) descSfx(['metal_creak', 'door'], { vol: 1.3, rate: 0.9 });
}
function drawKey(g, w, h, t) {
  const im = Assets.img('reveal_key'), u = w / W, v = h / H, B = (x, y, bw, bh, c) => R(g, x * u, y * v, Math.max(1, bw * u), Math.max(1, bh * v), c);
  if (im) g.drawImage(im, 0, 0, W, H, 0, 0, w, h); else { R(g, 0, 0, w, h, '#14121a'); B(KEY.x0, 18, 312, 276, '#33282a'); }
  // one lock after the other
  for (let i = 0; i < 5; i++) if (im && t >= KEY.lock + i * KEY.each) {
    const y = KEY.locks[i];
    g.drawImage(im, 0, H + i * 36, 72, 36, (KEY.lx - 48) * u, (y - 18) * v, 72 * u, 36 * v);
    const k = t - KEY.lock - i * KEY.each; if (k < 0.16) { g.globalAlpha = 1 - k / 0.16; B(KEY.lx - 21, y - 16, 42, 32, '#fff4cc'); g.globalAlpha = 1; }
  }
  // somebody has switched on the light up there, and is standing in it
  const on = clamp((t - KEY.light) / 0.12, 0, 1), feet = clamp((t - KEY.feet) / 0.5, 0, 1), op = clamp((t - KEY.open) / (KEY.full - KEY.open), 0, 1), e = op * (2 - op);
  if (on > 0) {
    g.globalAlpha = on; B(KEY.x0, KEY.sill, 312, 4, '#ffdf9a');
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { g.globalAlpha = on * (0.16 - i * 0.024); B(KEY.x0 - i * 5, KEY.sill + 4 + i * 4, 312 + i * 10, 4, '#ffb45a'); } g.globalCompositeOperation = 'source-over';
    if (feet > 0) for (let i = 0; i < 2; i++) { const x = 250 - (1 - feet) * 90 + i * 27 + (i ? 0 : Math.round(Math.sin(t * 2.4) * 0.6)); g.globalAlpha = 0.94 * on; B(x, KEY.sill, 18, 4, '#120a08'); g.globalAlpha = 0.5 * on; B(x - 3, KEY.sill + 4, 22, 12, '#08060a'); }
    g.globalAlpha = 1;
  }
  if (e > 0) {                                                   // the door gives way, a hand's breadth: who it is he learns in the next scene
    const wide = 2 + e * 26, f = 1 - wide / 312, dx = KEY.x0 + wide;
    B(KEY.x0, 18, 312, 274, '#fff2cc');
    if (im) {                                                    // it swings away from us, and everything that is screwed to it goes along
      g.drawImage(im, KEY.x0, 18, 312, 274, dx * u, 18 * v, 312 * f * u, 274 * v);
      for (let i = 0; i < 5; i++) g.drawImage(im, 12, H + i * 36, 60, 36, dx * u, (KEY.locks[i] - 18) * v, 60 * f * u, 36 * v);
      g.globalAlpha = 0.12 * op; B(dx, 18, 312 * f, 274, '#0a0608'); g.globalAlpha = 1; B(dx, 18, 2, 274, '#ffe2a0');
    }
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) { g.globalAlpha = 0.11 * (1 - i / 9) * (0.4 + e); B(KEY.x0 + wide + i * 15, 18, 15, 274, '#ffb45a'); B(KEY.x0 - 8 - i * 9, 8, 9, 300, '#ffa040'); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
}
function scrPaintKey(V, i, t) {
  const c = V.c[i], g = c.getContext('2d'), w = c.width, h = c.height;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true;
  R(g, 0, 0, w, h, '#0b0a0e'); drawKey(g, w, h, t);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.imageSmoothingEnabled = false;          // small, it has to shine a little more
  const n = REDUCED ? 3 : Math.floor(G.t * 30), f = V.fuzz[i]; if (f > 0.02) { g.globalAlpha = f; g.drawImage(scrFuzz(), Math.floor(hash01(n) * 170), Math.floor(hash01(n + 50) * 72), w, h, 0, 0, w, h); g.globalAlpha = 1; }
}
