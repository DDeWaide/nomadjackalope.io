// ---------------------------------------------------------------------------
// Theme: a data hall that watches itself, with all its lights on. That is the
// problem. Every little window in the far wall has an eye in it, and it is on
// him. Behind the glass stand rows of dead monitors; those he passes wake up
// for a moment and show a man in a pointed hat.
// Where things are in the pictures (eyes, screens, lights) stands in the JSON
// beside them, written by art/lost_a3.py.
// ---------------------------------------------------------------------------
(function () {
  const FAR = 1200, MID = 2400, FF = 0.12, MF = 0.42, NONE = {}, L = [];          // how wide the two layers are, how fast they pass; nothing, and a list of nothing
  const NEAR = { img: 'bg_watch_mid', f: MF, y: 0 }, SHEET = 'props_watch';
  const LID = ['#8f5a86', '#75507a', '#5f4668', '#50405c', '#463a52'], LED = ['#bba6ff', '#ff8cc3', '#efe6ff'];
  let AGE = null, WAS = null, GX = null, GY = null, last = 0;          // monitors: seconds awake, was he near; windows: where each one looks
  const HIM = { on: false, x: 0, y: 0 };

  // Where he is on the screen. The theme is also drawn where there is no level, so everything here is a maybe.
  function find(cam) {
    const s = G.scene, st = s && s.st, p = st && st.p;
    HIM.on = !!(p && s.A && s.V && p.x !== undefined && p.dead <= 0 && hasSheet(heroArt()));
    if (HIM.on) { HIM.x = p.x * S - cam; HIM.y = p.y * S; }
    return HIM.on;
  }
  // Him as a camera sees him: one small dark shape in three sizes, made twenty times a second while a screen needs it.
  const CELL = [[12, 24, 0.215], [41, 34, 0.29], [84, 52, 0.43]];                                   // middle, width, how much smaller
  let TINY = null, TG = null, tinyAt = -1;
  const TO = { flip: false, sx: 1, sy: 1, frame: undefined };
  function tiny(t) {
    if (!TINY) { TINY = makeCanvas(110, 34); TG = TINY.getContext('2d'); }
    const f = Math.floor(t * 20);
    if (tinyAt === f) return TINY;
    tinyAt = f;
    const s = G.scene, h = heroPose(s.st, s.A);
    TG.globalCompositeOperation = 'source-over'; TG.clearRect(0, 0, 110, 34); TG.imageSmoothingEnabled = true;
    TO.flip = s.st.p.face < 0; TO.frame = h.frame;
    for (let k = 0; k < 3; k++) { TO.sx = TO.sy = CELL[k][2]; drawSpr(TG, heroArt(), h.anim, h.t, CELL[k][0], 31, TO); if (k < 2) drawSpr(TG, heroArt(), h.anim, h.t, CELL[k][0], 31, TO); }
    TG.globalCompositeOperation = 'source-in'; R(TG, 0, 0, 110, 34, '#150b24');
    return TINY;
  }
  // His shape in a window of w x h at (x, y), its feet at the height `foot` in it, its middle at c; nothing sticks out.
  function shape(g, t, k, x, y, w, h, c, foot) {
    const q = CELL[k], l = c - (q[1] >> 1), a = Math.max(0, -l), b = Math.min(q[1], w - l), top = foot - 31, u = Math.max(0, -top), v = Math.min(34, h - top);
    if (b > a && v > u) g.drawImage(tiny(t), q[0] - (q[1] >> 1) + a, u, b - a, v - u, x + l + a, y + top + u, b - a, v - u);
  }
  // The picture on one screen: the empty corridor, and him in it, further left or right the further he is from this screen.
  function feed(g, part, x, y, w, h, t, i) {
    const im = Assets.img(SHEET), m = Assets.meta(SHEET), q = im && m && m.parts[part], k = h < 16 ? 0 : (h < 22 ? 1 : 2);
    if (!q) return;
    g.drawImage(im, q[0] + ((q[2] - w) >> 1), q[1] + Math.max(0, q[3] - h), w, h, x, y, w, h);
    if (HIM.on) shape(g, t, k, x, y, w, h, Math.round(w * 0.52 + (HIM.x - x - w / 2) * (k > 1 ? 0.34 : 0.2)), h - 1 + Math.round(Math.min(0, HIM.y - 256) * 0.16));
    if (REDUCED) return;
    const ga = g.globalAlpha;                                            // a line of snow runs through it
    g.globalAlpha = ga * 0.3; R(g, x, y + Math.floor(hash01(Math.floor(t * 16) + i * 7) * h), w, 1, '#ffffff'); g.globalAlpha = ga;
    if (mod(t, 1) < 0.6) R(g, x + w - 4, y + 1, 2, 2, '#ff4fa0');
  }

  // The service lights throw a slanting pool into the dusty air. Painted once, laid on thinly.
  let SHAFT = null;
  function shaft() {
    if (SHAFT) return SHAFT;
    const w = 160, h = 116, c = makeCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const half = 33 + y * 0.4, e = clamp((half - Math.abs(x + 0.5 - w / 2)) / (7 + y * 0.16), 0, 1), f = e * Math.pow(1 - y / h, 1.35) * 7, b = Math.floor(f), up = (f - b) * 16 > LDITHER[(x & 3) + ((y & 3) << 2)] ? 1 : 0, i = (y * w + x) * 4;
      d[i] = 255; d[i + 1] = 96; d[i + 2] = 176; d[i + 3] = Math.round((b + up) / 7 * 255);
    }
    g.putImageData(im, 0, 0);
    return (SHAFT = c);
  }
  function tubeOn(i, t) { return REDUCED || i !== 2 || hash01(Math.floor(t * 14)) > (mod(t, 11) < 2.4 ? 0.55 : 0.03); }       // one of them is dying
  function tubesAt(cam) {                                               // screen x of every tube in sight, and its number
    const T = (Assets.meta('bg_watch_mid') || NONE).tubes || L, m0 = -mod(Math.round(cam * MF), MID);
    let n = 0;
    for (let ox = m0; ox < W; ox += MID) for (let i = 0; i < T.length; i++) { const x = ox + T[i]; if (x > -90 && x < W + 90) { TUBE[n++] = x; TUBE[n++] = i; } }
    return n;
  }
  const TUBE = [];

  // The wall. Each window follows him at its own pace, and now and then one blinks.
  function eyes(g, cam, t, dt) {
    const E = (Assets.meta('bg_watch_far') || NONE).eyes || L, x0 = -mod(Math.round(cam * FF), FAR);
    if (!GX || GX.length !== E.length) { GX = new Float32Array(E.length); GY = new Float32Array(E.length); }
    const q = G.scene && G.scene.st && G.scene.st.x, red = !!(q && q.red > 0), seen = q && q.seen > 0 ? Math.min(1, q.seen) : 0;
    for (let ox = x0; ox < W; ox += FAR) for (let i = 0; i < E.length; i++) {
      const e = E[i], x = ox + e[0];
      if (x < -12 || x > W + 12) continue;
      const h = hash01(i * 3 + 11), free = e[2], tx = HIM.on ? clamp((HIM.x - x) * 0.035, -5, 5) : 5 * Math.sin(t * 0.3 + h * 6), ty = HIM.on ? clamp((HIM.y - 30 - e[1]) * 0.03, -2, 2) : 0, k = Math.min(1, dt * (2.5 + h * 7));
      GX[i] += (tx - GX[i]) * k; GY[i] += (ty - GY[i]) * k;
      const row = Math.max(0, Math.min(4, Math.round((e[1] - 78) / 30)));
      if (!REDUCED && mod(t + h * 29, 5 + h * 6) < 0.13) { R(g, x - 8, e[1] - (free >> 1), 17, free, LID[row]); R(g, x - 8, e[1] + (free >> 1) - 1, 17, 1, '#1a1324'); continue; }
      const px = Math.round(x + GX[i]), lim = Math.max(0, (free >> 1) - 3), py = Math.round(e[1] + clamp(GY[i], -lim, lim)), big = seen > 0.25 && free > 8 ? 1 : 0;
      R(g, px - 1 - big, py - 2 - big, 3 + big * 2, 5 + big * 2, '#0c0714'); R(g, px - 2 - big, py - 1 - big, 5 + big * 2, 3 + big * 2, '#0c0714');
      R(g, px, py - 1, 1, 1, red ? '#ff5a68' : (row < 2 ? '#ffd9ee' : '#c9b3d9'));
      if (red) R(g, px - 1, py, 2, 1, '#ff3b4e');
    }
  }
  // Rows of dead screens that wake when he comes by.
  function screens(g, cam, t, dt) {
    const M = (Assets.meta('bg_watch_mid') || NONE).mons || L, n = M.length, off = mod(Math.round(cam * MF), MID);
    if (!AGE || AGE.length !== n) { AGE = new Float32Array(n).fill(9); WAS = new Uint8Array(n); }
    for (let i = 0; i < n; i++) {
      const q = M[i], h = hash01(i * 5 + 3);
      let x = q[0] - off;
      if (x + q[2] < 0) x += MID;
      AGE[i] += dt;
      if (x > W) { WAS[i] = 0; continue; }
      const d = Math.abs(x + q[2] / 2 - HIM.x), near = HIM.on && h > 0.26 && d < 30 + h * 80 ? 1 : 0;
      if (near && (!WAS[i] || AGE[i] > 4 + h * 5)) AGE[i] = -h * 0.35;                 // not all of them at once
      WAS[i] = near;
      const a = AGE[i], end = 1.5 + h * 1.4;
      if (a < 0 || a > end + 0.2) continue;
      if (a > end) { const k = (a - end) / 0.2, l = Math.round(q[2] * k / 2); g.globalAlpha = 1 - k * 0.6; R(g, x + l, q[1] + (q[3] >> 1), q[2] - l * 2, 1, '#f4ecff'); g.globalAlpha = 1; continue; }
      if (a < 0.1 && !REDUCED) { const l = a < 0.05 ? 1 : q[3] >> 1; g.globalAlpha = a < 0.05 ? 0.9 : 0.45; R(g, x, q[1] + ((q[3] - l) >> 1), q[2], l, '#e6d9ff'); g.globalAlpha = 1; continue; }       // a line, then a picture
      const back = clamp(d / 52, 0.5, 1);                                               // right behind him they stay dim
      g.globalAlpha = 0.95 * back; feed(g, 'feed', x, q[1], q[2], q[3], t, i); g.globalAlpha = 1;
      if (d > 24) glow(g, x + q[2] / 2, q[1] + q[3] / 2, 18, '#8f6bff', 0.24 * back);
    }
  }
  // What shows in the openings of the props: they are cut out of the sheet, so this lies behind them and he can stand in front.
  function openings(g, cam, t) {
    const s = G.scene, V = s && s.V, m = Assets.meta(SHEET), O = m && m.open;
    if (!V || !V.props || !O) return;
    const vy = Math.round(s.vy || 0) + shakeY();
    for (let i = 0; i < V.props.length; i++) {
      const p = V.props[i], o = O[p.part];
      if (!o || p.x - cam < -70 || p.x - cam > W + 70) continue;
      const q = m.parts[p.part], w = o[3], h = o[4], x = Math.round(p.x) - cam + (p.flip ? q[4] - o[1] - w : o[1] - q[4]), y = GROUND_Y + 2 - q[5] + o[2] + vy;
      if (p.part === 'box') {                                             // somebody is in there
        const near = HIM.on && Math.abs(HIM.x - x - 16) < 120;
        R(g, x, y, w, h, '#07050b');
        if (near && mod(t + i, 3.4) > 0.16) { const k = clamp(Math.round((HIM.x - x - 16) * 0.05), -2, 2); for (let e = 0; e < 2; e++) { const ex = x + (e ? 24 : 4) + k + (p.flip ? 2 : 0), ey = y + 3 + (e !== (p.flip ? 1 : 0) ? 1 : 0); R(g, ex, ey, 3, 2, '#f4ecff'); R(g, ex + 1 + Math.sign(k), ey, 1, 2, '#1a1024'); } }
      } else if (p.part === 'mirror') {
        drawPart(g, SHEET, 'mirror_in', x + (w >> 1), y + h);
        if (HIM.on) { const d = HIM.x - x - w / 2; shape(g, t, Math.abs(d) < 64 ? 2 : (Math.abs(d) < 150 ? 1 : 0), x + 2, y + 2, w - 4, h - 6, Math.round(w / 2 - 2 + clamp(d * 0.1, -11, 11)), h - 9); }
      } else if (p.part === 'cooler') {
        drawPart(g, SHEET, 'cooler_in', x + (w >> 1), y + h);
        for (let k = 0; k < 3; k++) { const u = mod(t * (0.35 + k * 0.12) + k * 0.4 + i, 2.6); if (u < 1) R(g, x + 5 + k * 3 + Math.round(Math.sin(t * 5 + k)), y + h - 2 - Math.round(u * (h - 5)), k === 1 ? 2 : 1, k === 1 ? 2 : 1, '#f4ecff'); }
      } else feed(g, o[0], x, y, w, h, t, i + 90);
    }
  }

  // Where this place differs from the others in how its ground is put together (03_tiles.js).
  HOLD.watch = ['rod', '#17111f', '#5d5058']; CLIFF.watch = ['#c9a9c0', 0.3]; ONE_WAY_ART.watch = 1; ROW_FALL.watch = [0.15, 0.34, 0.42];
  START_CLEAR.watch = ['tapes', 'plant', 'box', 'chair', 'printer'];

  THEMES.watch = {
    assets: ['bg_watch_far', 'bg_watch_mid', 'fg_watch', 'tiles_watch', 'props_watch'],
    layers: [{ img: 'bg_watch_far', f: FF }],                             // the nearer layer is drawn in back(), over the eyes
    front: [{ img: 'fg_watch', f: 1.3, y: 0, a: 1 }],
    ambient: '#968c9e',
    weather: null,
    surface: 'metal',
    props: [
      { part: 'lamp', every: 30, light: { dx: 0, dy: -92, r: 98, col: '#ff5fae', p: 0.95, flicker: 0.02 } },
      { part: 'desk', every: 44, light: { dx: -32, dy: -50, r: 52, col: '#a98cff', p: 0.7, flicker: 0.05 } },
      { part: 'tvcart', every: 41, light: { dx: -1, dy: -75, r: 62, col: '#a98cff', p: 0.75, flicker: 0.07 } },
      { part: 'mirror', every: 43 }, { part: 'box', every: 41 }, { part: 'tapes', every: 36 }, { part: 'files', every: 42 }, { part: 'crts', every: 39 },
      { part: 'ladder', every: 46 }, { part: 'plant', every: 41 }, { part: 'printer', every: 50 }, { part: 'knot', every: 37 }, { part: 'chair', every: 48 }, { part: 'cooler', every: 52 }, { part: 'waste', every: 45 },
    ],
    back(ctx, cam, t) {
      const dt = clamp(t - last, 0, 0.1);
      last = t;
      find(cam);
      eyes(ctx, cam, t, dt);
      const F = Assets.meta('bg_watch_far') || NONE, N = Assets.meta('bg_watch_mid') || NONE, far = F.leds || L, lamps = F.lamps || L, x0 = -mod(Math.round(cam * FF), FAR), m0 = -mod(Math.round(cam * MF), MID);
      for (let ox = x0; ox < W; ox += FAR) {
        for (let i = 0; i < far.length; i++) {                             // the cabinets far back breathe
          const x = ox + far[i][0];
          if (x < 0 || x > W) continue;
          const k = 0.5 + 0.5 * Math.sin(far[i][0] * 0.03 - far[i][1] * 0.05 - (REDUCED ? 0 : t * 0.9));
          if (k > 0.35) { ctx.globalAlpha = 0.25 + k * 0.45; R(ctx, x, far[i][1], 1, 2, '#a792d6'); }
        }
        ctx.globalAlpha = 1;
        for (let i = 0; i < lamps.length; i++) {                           // and down the long aisle a light keeps coming nearer
          const q = lamps[i], x = ox + q[0], k = REDUCED ? 0 : mod(t * 1.3 + i, 7);
          if (x < -30 || x > W + 30 || k > 1) continue;
          R(ctx, x, q[1], q[2], q[3], '#ffe3f2'); glow(ctx, x + q[2] / 2, q[1] + 1, 10 + (lamps.length - i) * 5, '#ff5fae', 0.6 * Math.sin(k * Math.PI));
        }
      }
      drawLoop(ctx, NEAR, cam, 0);
      ctx.drawImage(shade('watchBand', W, 156, '#0a0613', (u, v) => (v < 0.32 ? v / 0.32 : 1) * 0.3334), 0, 100);          // the wall steps back where he runs: some of the three wear dark clothes
      const n = tubesAt(cam);
      for (let i = 0; i < n; i += 2) {
        const x = TUBE[i];
        if (!tubeOn(TUBE[i + 1], t)) { R(ctx, x - 32, 67, 64, 7, '#2b1626'); R(ctx, x - 30, 69, 60, 2, '#4d2440'); continue; }
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.17; ctx.drawImage(shaft(), x - 80, 73);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        glow(ctx, x, 70, 48, '#ff4fa0', 0.3);
      }
      const near = N.leds || L, D = N.domes || L;                          // status lights: slow waves that run through all the racks
      for (let ox = m0; ox < W; ox += MID) {
        for (let i = 0; i < near.length; i++) {
          const q = near[i], x = ox + q[0];
          if (x < -2 || x > W) continue;
          const k = 0.5 + 0.5 * Math.sin(q[0] * 0.024 + q[1] * 0.034 - (REDUCED ? 0 : t * 1.15));
          if (k > 0.3) { ctx.globalAlpha = 0.2 + k * 0.75; R(ctx, x, q[1], 2, 1, LED[q[2]]); }
        }
        ctx.globalAlpha = 1;
        for (let i = 0; i < D.length; i++) {
          const q = D[i], x = ox + q[0];
          if (x < -8 || x > W + 8) continue;
          if (REDUCED || mod(t + i * 0.7, 2.6) < 1.7) { R(ctx, x, q[1], 2, 1, '#ff3b4e'); glow(ctx, x + 1, q[1] + 1, 6, '#ff2f3f', 0.45); } else R(ctx, x, q[1], 2, 1, '#4a1420');
        }
      }
      screens(ctx, cam, t, dt);
      openings(ctx, cam, t);
    },
    lights(cam) {                                                          // the tubes behind also reach the floor he runs on, a little
      const n = tubesAt(cam);
      for (let i = 0; i < n; i += 2) Light.point(TUBE[i], 236, 130, '#ff4fa0', 0.13);
    },
    frontFx(ctx, cam, t) {
      const n = tubesAt(cam);                                              // dust, only where light falls on it
      for (let i = 0; i < 90; i++) {
        const h = hash01(i + 5100), h2 = hash01(i + 5300), x = mod(h * 900 + (REDUCED ? 0 : t * (3 + h2 * 6)) - cam * 0.5, W + 8) - 4, y = 78 + mod(h2 * 170 + (REDUCED ? 0 : t * (1.5 + h * 3)), 165);
        let b = 0;
        for (let k = 0; k < n; k += 2) b = Math.max(b, 1 - Math.abs(x - TUBE[k]) / (33 + (y - 73) * 0.4));
        b *= 1 - (y - 78) / 185;
        if (b < 0.05) continue;
        ctx.globalAlpha = Math.min(0.85, b * 1.5) * (0.6 + 0.4 * Math.sin(t * 1.7 + i)); R(ctx, Math.round(x), Math.round(y), h > 0.8 ? 2 : 1, 1, '#ffd0e6');
      }
      ctx.globalAlpha = 1;
    },
    arena: null,
  };
})();
