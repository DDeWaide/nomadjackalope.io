// ---------------------------------------------------------------------------
// Theme: an American road at three in the morning, the week after Christmas. A
// filling station with all its lights on, a motel, a house that kept its lights
// up, and a billboard that is nothing but a pair of eyes. They follow him. The
// signals change for nobody, and what they show runs down the wet road.
// Where the lights are in the pictures stands in the JSON beside them (art/ep10_road.py).
// The plate cameras (rule 'cams') get poles of their own here: see camPost.
// ---------------------------------------------------------------------------
(function () {
  const FAR = 864, MID = 1728, FF = 0.12, MF = 0.42, BASE = 240, NONE = {}, L = [], SHEET = 'props_road';
  const NEAR = { img: 'bg_road_mid', f: MF, y: 0 };
  const XMAS = ['#ff4a4a', '#5fe08a', '#ffcf5a', '#5fb4ff'], SIG = ['#ff3b3b', '#ffb43a', '#3dffa0'];
  const EYE = { x: 0, y: 0, shut: 0 };
  // Red, yellow, green: which one is on, for signal number i. Every crossing keeps its own time, and nobody is there to obey it.
  function sig(i, t) { const u = mod((REDUCED ? 0 : t) + i * 4.7, 13); return u < 5.6 ? 2 : (u < 7.2 ? 1 : 0); }
  function him() { const s = G.scene, p = s && s.st && s.st.p; return p && s.V && p.x !== undefined ? p : null; }
  // A light in the wet road: a broken streak below it, never quite still.
  function wet(g, x, w, col, a, seed, t) {
    if (x + w < 0 || x > W || a <= 0) return;
    g.globalCompositeOperation = 'lighter';
    for (let r = 0; r < 13; r += 1) {
      const z = hash01(seed * 31 + r * 7 + (REDUCED ? 0 : Math.floor(t * 5 + r * 0.4)));
      if (z < 0.24) continue;
      const q = Math.max(1, Math.round(w * (0.55 + 0.45 * z))), sh = Math.round((z - 0.5) * 5);
      g.globalAlpha = a * (0.35 + 0.65 * z) * (1 - r / 17); R(g, Math.round(x + (w - q) / 2 + sh), BASE + 3 + r, q, 1, col);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  // Fireworks behind the town. It is far too early for them.
  function rockets(g, cam, t) {
    if (REDUCED) return;
    for (let k = 0; k < 2; k++) {
      const every = 7.3 + k * 4.1, n = Math.floor(t / every + k * 0.4), u = mod(t / every + k * 0.4, 1) * every, h = hash01(n * 13 + k * 71), h2 = hash01(n * 29 + k * 37);
      const x = Math.round(30 + h * 420), y = Math.round(84 + h2 * 50), col = ['#ffd27a', '#ff6a6a', '#7affc0', '#8fb4ff'][Math.floor(hash01(n * 7 + k) * 4)];
      if (u < 0.7) { const q = u / 0.7, yy = Math.round(lerp(200, y, 1 - (1 - q) * (1 - q))); R(g, x, yy, 1, 3, '#ffe9b8'); g.globalAlpha = 0.35; R(g, x, yy + 3, 1, 9, '#ffb45a'); g.globalAlpha = 1; continue; }
      const a = u - 0.7;
      if (a > 1.7) continue;
      const r = (16 + h * 12) * (1 - Math.pow(1 - Math.min(1, a / 0.9), 3)), f = clamp(1.7 - a, 0, 1);
      glow(g, x, y, 46 + r, col, 0.42 * f * (a < 0.1 ? 1.8 : 1));
      for (let i = 0; i < 26; i++) {
        const an = i * 2.399, d = r * (0.45 + 0.55 * hash01(i + n * 3)), px = x + Math.cos(an) * d, py = y + Math.sin(an) * d * 0.9 + a * a * 9;
        if (f < 0.6 && hash01(i + Math.floor(t * 18)) < 0.5) continue;
        g.globalAlpha = f; R(g, Math.round(px), Math.round(py), a < 0.5 ? 2 : 1, a < 0.5 ? 2 : 1, a < 0.25 ? '#ffffff' : col);
      }
      g.globalAlpha = 1;
    }
  }
  // The billboard. Two irises between painted lids; they look where he is, and now and then both of them shut.
  function eyes(g, ox, E, t) {
    const p = him(), q = G.scene && G.scene.st && G.scene.st.x, red = !!(q && q.red > 0), blink = !REDUCED && mod(t, 6.7) < 0.16;
    for (let i = 0; i < E.length; i++) {
      const cx = ox + E[i][0], cy = E[i][1];
      if (cx < -40 || cx > W + 40) continue;
      const tx = p ? clamp((p.x * S - G.scene.camX - cx) * 0.05, -11, 11) : 8 * Math.sin(t * 0.4), ty = p ? clamp((p.y * S - 60 - cy) * 0.03, -1, 4) : 0;
      if (i === 0) { EYE.x += (tx - EYE.x) * 0.07; EYE.y += (ty - EYE.y) * 0.07; }
      const ix = Math.round(EYE.x), iy = Math.round(EYE.y), up = (d) => Math.round(15 * (1 - (d / 27) * (d / 27))), dn = (d) => Math.round(12 * (1 - (d / 27) * (d / 27)));
      if (blink) { for (let d = -26; d <= 26; d++) { R(g, cx + d, cy - up(d), 1, up(d) + dn(d), '#c9b183'); R(g, cx + d, cy + dn(d) - 1, 1, 2, '#33262a'); } continue; }
      for (let d = -10; d <= 10; d++) {
        const X = clamp(ix + d, -26, 26), h = Math.round(Math.sqrt(100 - d * d) + 0.2), a = Math.max(iy - h, -up(X) + 2), b = Math.min(iy + h, dn(X));
        if (b <= a) continue;
        R(g, cx + X, cy + a, 1, b - a, red ? (Math.abs(d) > 7 ? '#5a0f18' : '#c4202e') : (Math.abs(d) > 7 ? '#1d3f4e' : '#4d8c96'));
        if (Math.abs(d) < 8 && b - a > 3) R(g, cx + X, cy + Math.max(a, iy + 3), 1, Math.max(0, Math.min(b, iy + 7) - Math.max(a, iy + 3)), red ? '#ff5a5a' : '#86c4bf');
        if (Math.abs(d) < 5) { const k = Math.round(Math.sqrt(25 - d * d)), a1 = Math.max(a, iy - k), b1 = Math.min(b, iy + k); if (b1 > a1) R(g, cx + X, cy + a1, 1, b1 - a1, '#0a0810'); }
      }
      R(g, cx + ix - 4, cy + iy - 5, 3, 3, '#ffffff');
    }
  }
  // The motel's sign: a crescent and a star in glass tubes, one of them dying, and an arrow that insists.
  function neon(g, ox, N, t) {
    const m = N.moon, B = N.bulb || L;
    if (!m) return;
    const x = ox + m[0], y = m[1];
    if (x < -90 || x > W + 60) return;
    const bad = !REDUCED && hash01(Math.floor(t * 13)) < (mod(t, 8) < 1.4 ? 0.6 : 0.03), a = bad ? 0.25 : 1;
    glow(g, x + 6, y, 44, '#ff4f9a', 0.42 * a);
    g.globalAlpha = a;
    for (let k = -13; k <= 13; k++) { const o = Math.round(Math.sqrt(169 - k * k)), q = Math.abs(k) < 11 ? Math.round(Math.sqrt(121 - k * k)) + 5 : -99, r = o; R(g, x - r, y + k, 2, 1, '#ff9ac4'); if (q > -99 && 5 - Math.round(Math.sqrt(121 - k * k)) + 1 > -r + 2) R(g, x + 6 - Math.round(Math.sqrt(121 - k * k)), y + k, 1, 1, '#ff6aa8'); }
    g.globalAlpha = 1;
    const sx = x + 24, sy = y - 6;
    glow(g, sx, sy, 16, '#7ad8ff', 0.6); for (let k = -5; k <= 5; k++) { R(g, sx + k, sy, 1, 1, '#d6f4ff'); R(g, sx, sy + k, 1, 1, '#d6f4ff'); } R(g, sx - 2, sy - 2, 5, 5, '#7ad8ff'); R(g, sx - 1, sy - 1, 3, 3, '#ffffff');
    const on = Math.floor(t * 9);
    for (let i = 0; i < B.length; i++) {
      const lit = REDUCED || mod(i - on, 4) < 2, bx = ox + B[i][0], by = B[i][1];
      R(g, bx - 1, by - 1, 3, 3, lit ? '#fff0b8' : '#5a4030'); if (lit) glow(g, bx, by, 9, '#ffb03a', 0.55);
    }
  }
  // A car on the far lane, now and then. It does not slow down for the cameras either.
  function traffic(g, cam, t) {
    if (REDUCED) return;
    const every = 9.5, n = Math.floor(t / every), u = mod(t, every), d = hash01(n * 17) < 0.5 ? 1 : -1, x = Math.round(d > 0 ? -140 + u * 260 : W + 140 - u * 260), y = 255;
    if (x < -150 || x > W + 150) return;
    drawPart(g, SHEET, 'sedan', x, y, { flip: d < 0 });
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 5; k++) { g.globalAlpha = 0.1; g.fillStyle = '#ffe9b0'; g.beginPath(); g.moveTo(x + d * 36, y - 9); g.lineTo(x + d * (90 + k * 14), y - 15 + k); g.lineTo(x + d * (90 + k * 14), y + 1); g.fill(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    glow(g, x + d * 37, y - 9, 22, '#fff0c0', 0.8); glow(g, x - d * 37, y - 9, 13, '#ff2a36', 0.7);
    wet(g, x + (d > 0 ? 30 : -90), 60, '#e9d29a', 0.35, 5, t); wet(g, x - d * 38 - 3, 7, '#ff2a36', 0.5, 9, t);
  }

  HOLD.road = ['post', '#1b1a26', '#6a6474']; CLIFF.road = ['#c9a27a', 0.3]; ROW_FALL.road = [0.2, 0.3, 0.3];
  START_CLEAR.road = ['wagon', 'bus', 'bins', 'tree', 'snowman'];

  THEMES.road = {
    assets: ['bg_road_far', 'bg_road_mid', 'fg_road', 'tiles_road', 'props_road'],
    layers: [{ img: 'bg_road_far', f: FF }],                              // the nearer layer is drawn in back(), over the town's lights
    front: [{ img: 'fg_road', f: 1.3, y: 0, a: 1 }],
    ambient: '#8c86a8',
    weather: null,
    surface: 'concrete',
    props: [
      { part: 'lamp', every: 22, light: { dx: 27, dy: -164, r: 128, col: '#ffa64a', p: 1, flicker: 0.03 } },
      { part: 'bus', every: 58, light: { dx: 0, dy: -72, r: 66, col: '#c4ecff', p: 0.75, flicker: 0.12 } },
      { part: 'blink', every: 47, light: { dx: 0, dy: -43, r: 44, col: '#ffa23a', p: 0.8, flicker: 0.4 } },
      { part: 'signal', every: 36 }, { part: 'wagon', every: 44 }, { part: 'snowman', every: 57 }, { part: 'tree', every: 38 }, { part: 'mail', every: 41 }, { part: 'stop', every: 45 },
      { part: 'bins', every: 36 }, { part: 'news', every: 43 }, { part: 'hydrant', every: 31 },
    ],
    back(g, cam, t) {
      const F = Assets.meta('bg_road_far') || NONE, N = Assets.meta('bg_road_mid') || NONE, x0 = -mod(Math.round(cam * FF), FAR), m0 = -mod(Math.round(cam * MF), MID);
      rockets(g, cam, t);
      for (let ox = x0; ox < W; ox += FAR) {
        const B = F.beacon || L, D = F.win || L, Q = F.road || L;
        for (let i = 0; i < B.length; i++) {                              // the red lights up there never agree
          const x = ox + B[i][0], y = B[i][1];
          if (x < -12 || x > W + 12) continue;
          if (REDUCED || mod(t + i * 0.83, 2.2 + i * 0.13) < 1) { glow(g, x, y, 11, '#ff3346', 0.7); R(g, x, y, 1, 1, '#ffd0c8'); } else R(g, x, y, 1, 1, '#6a1c30');
        }
        for (let i = 0; i < D.length; i++) if (hash01(i * 5 + Math.floor(t / 9 + hash01(i) * 5)) < 0.2) R(g, ox + D[i][0], D[i][1], D[i][2], D[i][3], '#221c30');          // somebody goes to bed
        for (let i = 0; i < Q.length; i++) glow(g, ox + Q[i][0], Q[i][1], 6, '#ffb050', 0.5);
      }
      for (let i = 0; i < 9; i++) {                                       // the highway: white ones come, red ones go
        const h = hash01(i + 820), a = Math.round(mod(h * 900 + (REDUCED ? 0 : t * (13 + h * 9)) - cam * FF, W + 40) - 20), b = Math.round(W + 20 - mod(h * 700 + (REDUCED ? 0 : t * (11 + h * 8)) + cam * FF, W + 40));
        R(g, a, 206, 2, 1, '#ffe9c0'); R(g, b, 208, 2, 1, '#ff4a4a');
      }
      drawLoop(g, NEAR, cam, 0);
      for (let ox = m0; ox < W; ox += MID) {
        const T = N.tube || L, V = N.win || L, X = N.xmas || L, P = N.porch || L, U = N.up || L, Q = N.sign || L;
        if (T.length && ox + T[0][0] < W + 120 && ox + T[T.length - 1][0] > -120) {      // the station: far too bright
          for (let i = 0; i < T.length; i++) glow(g, ox + T[i][0], T[i][1] + 2, 34, '#fff0cc', 0.24);
          glow(g, ox + 330, 200, 74, '#ffe9c0', 0.16); glow(g, ox + 420, 200, 74, '#ffe9c0', 0.16);
          wet(g, ox + 272, 206, '#e6c894', 0.36, 1, t); wet(g, ox + 300, 9, '#c43a34', 0.4, 3, t); wet(g, ox + 446, 9, '#c43a34', 0.4, 4, t);
        }
        for (let i = 0; i < V.length; i++) { const q = V[i], x = ox + q[0]; if (x > W + 30 || x + q[2] < -30) continue; glow(g, x + q[2] / 2, q[1] + q[3] / 2, q[2] * 1.3, '#ffb45a', 0.24); wet(g, x, q[2], '#c98a4a', 0.34, i + 20, t); }
        if (Q.length) { const x = ox + Q[0][0]; if (x > -60 && x < W + 30) { glow(g, x + 16, 90, 52, '#fff0c0', 0.3); wet(g, x + 2, 28, '#e6d2a4', 0.3, 40, t); } }
        for (let i = 0; i < X.length; i++) {                              // red, green, gold, blue; one string has a loose contact
          const x = ox + X[i][0], y = X[i][1];
          if (x < -8 || x > W + 8) continue;
          const c = XMAS[i & 3], lit = REDUCED || mod(t * 0.9 + (i & 3) * 0.5, 2) < 1.5;
          R(g, x, y, 2, 2, lit ? c : '#3a2c3c'); if (lit) glow(g, x + 1, y + 1, 7, c, 0.55);
        }
        for (let i = 0; i < P.length; i++) { const x = ox + P[i][0]; if (x > -20 && x < W + 20) glow(g, x, P[i][1], 17, '#ffd08a', 0.45); }
        for (let i = 0; i < U.length; i++) {                              // lamps that look up at the billboard
          const x = ox + U[i][0], y = U[i][1];
          if (x < -50 || x > W + 50) continue;
          glow(g, x, y - 10, 38, '#ffe2a0', 0.13); glow(g, x, y, 9, '#fff0c0', 0.6);
        }
        eyes(g, ox, N.eye || L, t); neon(g, ox, N, t);
        if (N.moon) { const x = ox + N.moon[0]; wet(g, x - 12, 28, '#ff4f9a', 0.42, 50, t); }
      }
      traffic(g, cam, t);
      const V = G.scene && G.scene.V, vy = Math.round((G.scene && G.scene.vy) || 0);
      if (V && V.props) for (let i = 0; i < V.props.length; i++) {        // what stands on his side and shines
        const p = V.props[i], x = Math.round(p.x - cam);
        if (p.part !== 'signal' || x < -70 || x > W + 40) continue;
        const k = sig(i, t); glow(g, x + 42, 107 + k * 14 + vy, 44, SIG[k], 0.4);
      }
      for (let i = 0; i < 5; i++) {                                       // cold mist over the road
        const h = hash01(i + 830), h2 = hash01(i + 860);
        fogBank(g, mod(h2 * 1300 + t * (3 + h * 5) - cam * 0.5, W + 460) - 380, 222 + (i % 3) * 8, 240 + (i % 3) * 60, 24, '#a99ab4', 0.12 + 0.04 * Math.sin(t * 0.4 + i));
      }
    },
    lights(cam, t) {
      const V = G.scene && G.scene.V;
      if (V && V.props) for (let i = 0; i < V.props.length; i++) { const p = V.props[i], x = p.x - cam; if (p.part === 'signal' && x > -160 && x < W + 160) { const k = sig(i, t); Light.point(x + 42, 118 + k * 14, 96, SIG[k], 0.75); Light.point(x + 42, 250, 60, SIG[k], 0.3); } }
      Light.point(W / 2, 130, 330, '#a88a9c', 0.16);
    },
    frontFx(g, cam, t) {
      const V = G.scene && G.scene.V;
      if (V && V.props) for (let i = 0; i < V.props.length; i++) {        // the lamp that is on, over the light buffer, so it burns
        const p = V.props[i], x = Math.round(p.x - cam) + 42;
        if (p.part !== 'signal' || x < -40 || x > W + 40) continue;
        const k = sig(i, t), y = 107 + k * 14;
        ventDisc(g, x, y, 4, SIG[k]); R(g, x - 2, y - 2, 2, 2, '#ffffff'); glow(g, x, y, 15, SIG[k], 0.75);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.3; R(g, x - 13, 256, 26, 1, SIG[k]); g.globalAlpha = 0.14; R(g, x - 9, 257, 18, 2, SIG[k]); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      }
      for (let i = 0; i < 13; i++) {                                      // strips of paper on the wind. Somebody has already begun
        const h = hash01(i + 900), h2 = hash01(i + 930), v = 34 + h * 50, x = Math.round(mod(h2 * 1200 - (REDUCED ? 0 : t * v) - cam, W + 40) - 20), y = Math.round(mod(h * 260 + (REDUCED ? 0 : t * (9 + h2 * 12)), 236) + 20 + Math.sin(t * 1.7 + i * 2) * 7), a = Math.floor(mod(t * (3 + h2 * 4) + i, 4));
        g.globalAlpha = 0.75;
        if (a === 0) R(g, x, y, 9, 2, '#f3ead2'); else if (a === 2) { R(g, x, y, 9, 2, '#b9c9b0'); R(g, x + 2, y, 3, 1, '#7a8a72'); } else { R(g, x + 1, y, 4, 1, '#dfe6d4'); R(g, x + 5, y + 1, 3, 1, '#dfe6d4'); }
      }
      g.globalAlpha = 1;
      for (let i = 0; i < 4; i++) { const h = hash01(i + 960); fogBank(g, mod(hash01(i + 990) * 1000 + t * (5 + h * 7) - cam, W + 320) - 250, 242 + (i % 2) * 4, 170, 16, '#c9b6c4', 0.1 + 0.04 * Math.sin(t * 0.5 + i)); }
    },
    // A camera out here stands on its own black pole, with a battery and a little roof that drinks daylight. Under a bridge it just hangs.
    camPost(g, lv, c, x, y) {
      const cx = Math.floor(c.x / TILE), cy = Math.floor(c.y / TILE);
      if (cy > 0 && tileAt(lv, cx, cy - 1) !== T_EMPTY) { R(g, x - 3, cy * TPX - 14, 6, y - cy * TPX + 6, '#14131d'); R(g, x - 3, cy * TPX - 14, 1, y - cy * TPX + 6, '#6a6474'); return; }
      const px = x - 17, col = Math.floor((c.x - 8.5) / TILE);
      let bot = H;
      for (let ty = cy + 1; ty < lv.h; ty++) { const q = tileAt(lv, col, ty); if (q === T_SOLID || q === T_ONEWAY) { bot = ty * TPX + (q === T_SOLID ? 2 : 0); break; } }
      const P = (Assets.meta(SHEET) || NONE).parts, im = Assets.img(SHEET);
      if (!P || !im) { R(g, px - 2, y - 40, 4, bot - y + 40, '#2a2834'); return; }
      const q = P.post, top = y - 10;
      for (let b = bot - 6; b > top; b -= q[3]) { const h = Math.min(q[3], b - top); g.drawImage(im, q[0], q[1] + q[3] - h, q[2], h, px - 2, b - h, q[2], h); }
      drawPart(g, SHEET, 'foot', px, bot); drawPart(g, SHEET, 'head', px, top + 2);
      R(g, px, y - 14, 20, 4, '#07070f'); R(g, px + 1, y - 13, 18, 2, '#4a4756'); R(g, px + 1, y - 13, 18, 1, '#8a8494');          // the arm it hangs on
    },
    arena: null,
  };
})();
