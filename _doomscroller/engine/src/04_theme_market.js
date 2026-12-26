// ---------------------------------------------------------------------------
// Theme: a supermarket at three in the morning, closed, all its freezers thawing.
// Half the tubes are dead and one stutters; fog rolls out of the cabinets; the wet
// floor mirrors what light is left. Nothing is written on the signs. One window
// upstairs is still lit, and somebody up there parts the blind now and then.
// Pictures: art/lost_a1.py, which also measured the places of the lamps below.
// ---------------------------------------------------------------------------
(function () {
  const FAR = 864, MID = 2610, FF = 0.12, MF = 0.42, NEAR = { img: 'bg_market_mid', f: MF };
  // on the middle layer, x and y in its own pixels
  const DOORS = [[68, 13, 8.2], [233, 21, 15.5]];                              // freezer doors that give up for a while: left edge, seconds a round, when
  const DEAD = [121, 124, 46, 104];                                             // the door that is out for good: its picture covers the others
  const TUBES = [[148, 37], [1933, 32]], LIT = [92, 22, 111, 19], STUTTER = [1232, 25];
  const PANES = [[13, 40], [69, 40], [179, 40], [234, 40], [1571, 37], [1620, 44]];      // lit glass, y 128 to 224: left edge, width
  const AMBER = [[407, 114], [1448, 114]], ALARM = [990, 118];
  const EIGHT = [454, 45];                                                      // the middle of the last sign that still has a number on it
  // light that falls out of the cabinets: x, y, radius, strength, how much of it reaches the floor he runs on
  const COLD = [[66, 172, 84, 0.13, 0.5], [226, 172, 84, 0.13, 0.5], [1632, 172, 96, 0.17, 0.62], [2144, 192, 96, 0.13, 0.5], [1180, 189, 74, 0.13, 0.42], [1318, 189, 74, 0.13, 0.42], [2428, 189, 88, 0.14, 0.45]];
  // fog that creeps out over an edge: from x, to x, y of the edge, y of the floor, how many, how thick
  const SPILL = [[14, 274, 230, 242, 7, 0.24], [1618, 1684, 206, 243, 6, 0.36], [1122, 1380, 206, 243, 7, 0.17], [2344, 2512, 206, 243, 5, 0.17], [2050, 2238, 221, 243, 6, 0.18]];

  const GUARD = { sil: '#0a1d26', sx: 0.56, sy: 0.56, a: 1 };
  const MIRROR = [2, 17, 3, 11, 6, 13, 9, 8, 11, 10, 15, 6, 18, 7, 23, 4];      // a lamp upside down in the wet tiles: row, width

  // A dying tube: a burst of tries, two and a half seconds of light, and out again.
  function stutter(t) {
    if (REDUCED) return 1;
    const k = mod(t, 8.6), h = hash01(Math.floor(t * 17));
    if (k < 1) return h > 0.56 ? 0.7 : 0;
    if (k < 3.5) return h > 0.07 ? 1 : 0.2;
    return k > 5.6 && k < 5.9 && h > 0.5 ? 0.5 : 0;
  }
  function doorOut(d, t) {                                                      // 1 = this freezer door is dark just now
    if (REDUCED) return 0;
    const k = mod(t, d[1]) - d[2];
    return k < 0 || k > 3.6 ? 0 : (k < 0.5 || k > 3.2 ? (hash01(Math.floor(t * 19) + d[0]) < 0.5 ? 1 : 0) : 1);
  }
  // Where a drop from the ceiling lands at x (world px): a shelf, a box, the floor, the water, or nothing.
  function landing(x) {
    const s = G.scene, lv = s && s.lv;
    if (!lv || !lv.tiles) return 256;
    const tx = Math.floor(x / TPX);
    for (let ty = 2; ty < lv.h; ty++) { const c = tileAt(lv, tx, ty); if (c === T_PUDDLE) return ty * TPX + 4; if (c !== T_EMPTY && c !== T_HAZARD && c !== T_ICE) return ty * TPX; }
    return -1;
  }

  // A wall of three tiles and more is a shelf unit: painted once over the finished strips, with the floor running on under it.
  function buildRacks(V, lv) {
    const n = lv.w, m = Assets.meta('props_market'), p = m && m.parts.rack, im = Assets.img('props_market'), bays = [];
    const high = (x) => { let h = 0; while (h < GROUND_ROW && lv.tiles[(GROUND_ROW - 1 - h) * n + x] === T_SOLID) h++; return h; };
    for (let x = 0; x < n;) { const h = high(x), a = x; while (x < n && high(x) === h) x++; if (h > 2) bays.push([a, x - a, h]); }
    if (!p || !im || !V.tiles) return;
    V.strips.forEach((c, i) => {
      const g = c.getContext('2d');
      g.setTransform(1, 0, 0, 1, STRIP_PAD - i * STRIP_W, 0); g.globalAlpha = 1;
      for (let k = 0; k < bays.length; k++) {
        const b = bays[k], w = b[1], h = b[2], X = b[0] * TPX, Y = (GROUND_ROW - h) * TPX;
        for (let cx = 0; cx < w; cx++) {
          const x = X + cx * TPX, sx = p[0] + (cx === 0 ? 0 : (cx === w - 1 ? 4 : 1 + (cx - 1) % 3)) * 32;
          for (let cy = 0; cy < h; cy++) g.drawImage(im, sx, p[1] + (cy === 0 ? 0 : (cy === h - 1 ? 4 : 1 + (cy - 1) % 3)) * 32, 32, 32, x, Y + cy * TPX, 32, 32);
          if (w === 1) for (let cy = 0; cy < h; cy++) g.drawImage(im, p[0] + 144, p[1] + (cy === 0 ? 0 : (cy === h - 1 ? 4 : 1 + (cy - 1) % 3)) * 32, 16, 32, x + 16, Y + cy * TPX, 16, 32);
          g.drawImage(V.tiles, mod(x, 256), 16, 32, 32, x, GROUND_Y, 32, 32); g.drawImage(V.tiles, mod(x, 256), 48, 32, 32, x, GROUND_Y + TPX, 32, 32);
        }
        g.drawImage(footShade(144), X - 6, GROUND_Y, w * TPX + 12, 7);
        g.globalAlpha = 0.5; R(g, X, Y, 1, h * TPX, '#9fd2e0'); g.globalAlpha = 0.25; R(g, X + w * TPX - 1, Y, 1, h * TPX, '#9fd2e0'); g.globalAlpha = 1;
      }
    });
  }

  THEMES.market = {
    assets: ['bg_market_far', 'bg_market_mid', 'fg_market', 'tiles_market', 'props_market'],
    layers: [{ img: 'bg_market_far', f: FF }],                                  // the middle layer is drawn in back(): there is water and fog between the two
    front: [{ img: 'fg_market', f: 1.3, y: 0, a: 1 }],
    ambient: '#86a5bd',
    weather: null,
    surface: 'tile', platSurface: 'metal',
    props: [
      { part: 'cooler', every: 23, light: { dx: 6, dy: -61, r: 88, col: '#58d2ec', p: 0.72, flicker: 0.03 } },
      { part: 'lamp', every: 29, light: { dx: 1, dy: -73, r: 80, col: '#ffb347', p: 0.95, flicker: 0.04 } },
      { part: 'chest', every: 35, light: { dx: 0, dy: -50, r: 60, col: '#58d2ec', p: 0.62, flicker: 0.02 } },
      { part: 'kiosk', every: 39, light: { dx: 0, dy: -92, r: 36, col: '#ffb347', p: 0.75, flicker: 0 } },
      { part: 'wet', every: 39 }, { part: 'display', every: 33 }, { part: 'compressor', every: 38 }, { part: 'pallet', every: 37 }, { part: 'baskets', every: 34 }, { part: 'tins', every: 37 },
      { part: 'box', every: 36 }, { part: 'crates', every: 41 }, { part: 'ladder', every: 46 }, { part: 'mop', every: 47 }, { part: 'tube', every: 52 }, { part: 'rocket', every: 62 },
    ],
    back(ctx, cam, t) {
      const view = G.scene && G.scene.V;
      if (view && view.T === THEMES.market && !view.racks) { view.racks = true; buildRacks(view, G.scene.lv); }
      const x0 = -mod(Math.round(cam * FF), FAR), m0 = -mod(Math.round(cam * MF), MID), far = Assets.img('bg_market_far'), mid = Assets.img('bg_market_mid'), st = REDUCED ? 0 : t;
      for (let ox = x0; ox < W; ox += FAR) {
        // the floor back there is under water: its reflections waver, more the nearer they are
        if (far && !REDUCED) for (let y = 224; y < 262; y += 2) {
          const d = Math.round((y - 214) * 0.05 * Math.sin(t * 1.25 + y * 0.52) + 0.6 * Math.sin(t * 0.6 + y * 0.19));
          if (d) ctx.drawImage(far, 0, y, FAR, 2, ox + d, y, FAR, 2);
        }
        glow(ctx, ox + 425, 178, 74, '#48c4e0', 0.13); glow(ctx, ox + 597, 178, 52, '#48c4e0', 0.12);        // the freezers at the end of the aisles
        glow(ctx, ox + 372, 25, 30, '#9fecff', 0.42); glow(ctx, ox + 744, 28, 30, '#9fecff', 0.42);
        glow(ctx, ox + 648, 150, 26, '#ff3040', 0.34 + 0.08 * Math.sin(st * 1.7));                          // the way out
        glow(ctx, ox + 211, 54, 30, '#ff9d3a', 0.3);
        const q = mod(t + 9, 27);                                               // two slats of the blind move apart. somebody looks down. then they close.
        if (q > 11 && q < 15.5) { const o = q < 11.2 || q > 15.3 ? 1 : 2; R(ctx, ox + 214, 55, 6, o, '#1c0f08'); if (o > 1 && mod(q, 1.9) > 0.12) { R(ctx, ox + 215, 55, 1, 1, '#e8d2b0'); R(ctx, ox + 218, 55, 1, 1, '#e8d2b0'); } }
        const k = mod(t + 18, 47);                                              // far away the night guard does his round. he does not look this way. yet.
        if (k < 9.4 && ox + 379 < W && ox + 472 > 0) {
          const x = ox + 366 + k * 12.5;
          ctx.save(); ctx.beginPath(); ctx.rect(ox + 379, 140, 93, 100); ctx.clip();
          GUARD.sy = 0.56; GUARD.a = 0.94; drawSpr(ctx, 'en_guard', 'walk', t * 0.62, x, 203, GUARD);
          GUARD.sy = -0.5; GUARD.a = 0.4; drawSpr(ctx, 'en_guard', 'walk', t * 0.62, x, 204, GUARD);
          glow(ctx, x + 9, 188, 12, '#ffd08a', 0.75); glow(ctx, x + 24, 206, 18, '#ffd08a', 0.22);
          ctx.restore();
        }
      }
      for (let i = 0; i < 5; i++) {                                             // cold air lies in the aisles
        const h = hash01(i + 520), w = 150 + (i % 3) * 50;
        fogBank(ctx, mod(h * 1200 + st * (3 + h * 5) - cam * 0.2, W + w) - w, 196 + (i % 3) * 6, w, 22, '#8fd3e4', 0.13);
      }
      drawLoop(ctx, NEAR, cam, 0);
      if (m0 === -Math.round(cam * MF) && m0 + EIGHT[0] > -20) { ctx.globalAlpha = 0.9; txt(ctx, '8', m0 + EIGHT[0], EIGHT[1] - (fontCap('head') >> 1), 'head', '#7fb4c2', { align: 'c' }); ctx.globalAlpha = 1; }          // the signs stop at eight, as he says
      const on = stutter(t);
      for (let ox = m0; ox < W; ox += MID) {
        if (mid && !REDUCED) for (let y = 250; y < 262; y += 2) { const d = Math.round(1.7 * Math.sin(t * 1.5 + y * 0.9)); if (d) ctx.drawImage(mid, 0, y, MID, 2, ox + d, y, MID, 2); }
        for (let i = 0; i < DOORS.length; i++) {                                // a door goes dark, thinks about it, comes back
          const x = ox + DOORS[i][0] - 2;
          if (mid && x > -50 && x < W && doorOut(DOORS[i], t)) ctx.drawImage(mid, DEAD[0], DEAD[1], DEAD[2], DEAD[3], x, DEAD[1], DEAD[2], DEAD[3]);
        }
        for (let i = 0; i < PANES.length; i++) {                                // the glass sweats: beads creep, stop, let go
          const x = ox + PANES[i][0];
          if (x < -50 || x > W) continue;
          for (let k = 0; k < 3; k++) {
            const h = hash01(i * 11 + k * 3 + 1), q = mod(st / (7 + h * 8) + h, 1) * 5, y = Math.round(128 + 92 * (Math.floor(q) + ease(Math.min(1, (q % 1) * 2.4))) / 5), bx = Math.round(x + 2 + hash01(i * 5 + k * 13) * (PANES[i][1] - 4));
            const l = 4 + Math.round(h * 11); ctx.globalAlpha = 0.22; R(ctx, bx, Math.max(127, y - l), 1, l, '#a9ecf8'); ctx.globalAlpha = 0.6; R(ctx, bx, y - 1, 1, 2, '#dcfaff');
          }
          ctx.globalAlpha = 1;
        }
        for (let i = 0; i < COLD.length; i++) { const c = COLD[i], x = ox + c[0]; if (x > -c[2] && x < W + c[2]) glow(ctx, x, c[1], c[2], '#3fc0de', c[3] * (0.88 + 0.12 * Math.sin(st * 0.8 + i * 1.9))); }
        for (let i = 0; i < TUBES.length; i++) { const x = ox + TUBES[i][0]; glow(ctx, x - 24, TUBES[i][1], 44, '#a9ecff', 0.26); glow(ctx, x + 24, TUBES[i][1], 44, '#a9ecff', 0.26); }
        const sx = ox + STUTTER[0];
        if (mid && sx > -190 && sx < W + 90) {
          if (on > 0) {
            ctx.globalAlpha = on; ctx.drawImage(mid, LIT[0], LIT[1], LIT[2], LIT[3], sx, STUTTER[1], LIT[2], LIT[3]); ctx.globalAlpha = 1;
            glow(ctx, sx + 32, 40, 48, '#b8f0ff', 0.4 * on); glow(ctx, sx + 80, 40, 48, '#b8f0ff', 0.4 * on); glow(ctx, sx + 56, 120, 110, '#7fd8f0', 0.12 * on);
          } else { R(ctx, sx + 9, 39, 3, 2, '#a5532a'); R(ctx, sx + 100, 39, 3, 2, '#a5532a'); }           // only its ends still glow
        }
        for (let i = 0; i < AMBER.length; i++) { const x = ox + AMBER[i][0]; glow(ctx, x, AMBER[i][1], 30, '#ffa53a', REDUCED ? 0.42 : 0.38 + 0.08 * hash01(Math.floor(t * 9) + i)); }
        const ax = ox + ALARM[0];                                               // somebody should be looking at this lamp
        if (ax > -50 && ax < W + 50) {
          const k = REDUCED ? 1 : ease(clamp(Math.sin(t * 3.4) * 1.6 + 0.5, 0, 1));
          glow(ctx, ax, ALARM[1], 38, '#ff2f3f', 0.6 * k);
          if (k < 0.95) { ctx.globalAlpha = 0.6 * (1 - k); R(ctx, ax - 5, ALARM[1] - 4, 11, 10, '#12080b'); ctx.globalAlpha = 1; }
        }
        for (let i = 0; i < SPILL.length; i++) {
          const s = SPILL[i];
          if (ox + s[1] < -110 || ox + s[0] > W + 110) continue;
          for (let k = 0; k < s[4]; k++) {                                      // it comes over the edge, falls, lies down and thins out
            const h = hash01(i * 17 + k * 5 + 3), p = mod(st * (0.055 + h * 0.03) + k / s[4] + h * 0.1, 1), side = k % 2 ? 1 : -1, w = k % 3 ? 96 : 132;
            const x = lerp(s[0], s[1], (k + 0.5) / s[4]) + side * p * p * 44, y = lerp(s[2], s[3], Math.min(1, p * 1.9));
            fogBank(ctx, ox + x - w / 2, y - 8, w, 18, '#a9dcea', s[5] * Math.sin(p * Math.PI));
          }
        }
      }
    },
    // The cabinets and the bad tube light up the floor he runs on, and him.
    lights(cam, t) {
      const m0 = -mod(Math.round(cam * MF), MID), on = stutter(t);
      for (let ox = m0; ox < W; ox += MID) {
        for (let i = 0; i < COLD.length; i++) Light.point(ox + COLD[i][0], 236, 150, '#3fa9c4', COLD[i][4]);
        for (let i = 0; i < TUBES.length; i++) Light.point(ox + TUBES[i][0], 120, 230, '#7fb6c8', 0.34);
        if (on > 0) { Light.point(ox + 1288, 70, 240, '#a8dcea', 0.42 * on); Light.point(ox + 1288, 236, 200, '#7fc4d8', 0.34 * on); }
        Light.point(ox + ALARM[0], 190, 130, '#ff3b4e', REDUCED ? 0.2 : 0.3 * Math.max(0, Math.sin(t * 3.4)));
      }
    },
    frontFx(ctx, cam, t) {
      const s = G.scene, V = s && s.V, st = REDUCED ? 0 : t;
      if (V && V.edges) {
        // wet tiles: every lamp stands on its head in them, and wavers
        const op = ctx.globalCompositeOperation;
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < V.lights.length; i++) {
          const l = V.lights[i], x = l.x - cam;
          if (x < -20 || x > W + 20 || l.r < 50) continue;
          for (let k = 0; k < MIRROR.length; k += 2) { const w = MIRROR[k + 1] + Math.round(2 * Math.sin(st * 1.1 + k * 2.3 + l.s)); ctx.globalAlpha = 0.34 * (1 - k / 18); R(ctx, Math.round(x - w / 2 + (1 + k * 0.12) * Math.sin(st * 1.7 + k * 0.9 + l.s)), 256 + MIRROR[k], w, 1, l.col); }
        }
        // a slow gleam runs along the edge of the floor
        for (let i = 0; i < V.edges.length; i++) {
          const e = V.edges[i], a = Math.max(e[0], cam), b = Math.min(e[1], cam + W);
          if (e[3] || b - a < 8) continue;
          for (let q = Math.ceil(a / 26) * 26; q < b - 10; q += 26) {
            const h = hash01(q), k = Math.sin(st * 0.7 - q * 0.0125 + h);
            if (k > 0.25) { ctx.globalAlpha = 0.5 * (k - 0.25); R(ctx, q - cam + Math.round(h * 8), e[2] + (h > 0.5 ? 1 : 0), 5 + Math.round(h * 9), 1, '#d9f8ff'); }
          }
        }
        ctx.globalCompositeOperation = op; ctx.globalAlpha = 1;
        for (let i = 0; i < V.props.length; i++) {                              // the cabinets down here smoke too
          const p = V.props[i], x = p.x - cam;
          if ((p.part !== 'chest' && p.part !== 'cooler') || x < -120 || x > W + 120) continue;
          for (let k = 0; k < 3; k++) { const q = mod(st * 0.09 + k / 3 + i * 0.37, 1), d = k % 2 ? 1 : -1; fogBank(ctx, x - 48 + d * q * 34, 239 - (p.part === 'chest' ? 26 * (1 - Math.min(1, q * 2)) : 0), 96, 18, '#a9dcea', 0.22 * Math.sin(q * Math.PI)); }
        }
      }
      for (let i = 0; i < 6; i++) {                                             // and all of it ends up around his ankles
        const h = hash01(i + 830), h2 = hash01(i + 870), w = 150 + (i % 3) * 50;
        fogBank(ctx, mod(h2 * 1200 + st * (4 + h * 7) - cam * (0.92 + (i % 3) * 0.1), W + w) - w, 239 + (i % 3) * 4, w, 22, '#8fd3e4', 0.13 + 0.05 * Math.sin(st * 0.5 + i));
      }
      for (let i = 0; i < 20; i++) {                                            // frost hangs in the air and catches the light
        const h = hash01(i + 910), h2 = hash01(i + 950), k = 0.5 + 0.5 * Math.sin(t * (0.9 + h) + i * 2.1);
        if (k < 0.35) continue;
        ctx.globalAlpha = 0.5 * (k - 0.3);
        R(ctx, Math.round(mod(h * 760 + st * (3 + h2 * 7) - cam * (0.55 + h2 * 0.5), W + 8) - 4), Math.round(74 + h2 * 172 + 7 * Math.sin(st * 0.5 + i)), 1, 1, '#d5f4fc');
      }
      ctx.globalAlpha = 1;
      // the ceiling drips
      for (let n = Math.floor(cam / 118) - 1; n * 118 < cam + W; n++) {
        const h = hash01(n * 3 + 11), x = Math.round(n * 118 + h * 90), T = 2.1 + hash01(n * 7 + 5) * 2.8, q = mod(t + h * T, T), gy = landing(x), px = x - cam;
        if (gy < 0 || px < -14 || px > W + 14) continue;
        const y = 420 * q * q;
        if (y < gy - 5) { ctx.globalAlpha = 0.8; R(ctx, px, Math.round(y), 1, 5, '#a8e2ee'); R(ctx, px, Math.round(y) + 4, 1, 1, '#f0feff'); continue; }
        const k = (q - Math.sqrt(gy / 420)) / 0.42;
        if (k > 1) continue;
        ctx.globalAlpha = 0.9 * (1 - k);                                        // a crown, then a ring that runs out on the wet floor
        const r = Math.round(2 + k * 11), up = Math.round(6 * Math.sin(Math.min(1, k * 1.8) * Math.PI));
        R(ctx, px - r, gy, 4, 1, '#d9f8ff'); R(ctx, px + r - 3, gy, 4, 1, '#d9f8ff');
        if (k < 0.55) { R(ctx, px - 2 - Math.round(k * 6), gy - 1 - up, 1, 1, '#f0feff'); R(ctx, px + 2 + Math.round(k * 6), gy - 1 - up, 1, 1, '#f0feff'); R(ctx, px, gy - 2 - up, 1, 2, '#a8e2ee'); }
      }
      ctx.globalAlpha = 1;
    },
    arena: null,
  };

  // How the level builder treats this place: shelves stand on uprights, the tiles run one way, cliffs catch cold light.
  HOLD.market = ['post', '#0d171d', '#41606d'];
  CLIFF.market = ['#7fc4d8', 0.3];
  ONE_WAY_ART.market = 1;
  ROW_FALL.market = [0, 0.34, 0.36];
  START_CLEAR.market = ['crates', 'rocket', 'compressor', 'pallet', 'ladder'];
})();
