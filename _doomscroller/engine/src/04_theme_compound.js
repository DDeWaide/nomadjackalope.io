// ---------------------------------------------------------------------------
// Theme: a billionaire's private island at three in the morning, in the rain.
// Searchlights turn on the towers, a crane stands over the pit, somebody is
// still up at the house.
// ---------------------------------------------------------------------------
(function () {
  const FAR = 864, MID = 3080, FF = 0.12, MF = 0.42;
  const BEACONS = [[574, 73, 0], [529, 85, 0.8], [625, 88, 0.8]];                 // the crane: far x, y, phase
  const REDS = [[12, 156, 0], [212, 156, 1.1], [231, 156, 2.2], [2126, 155, 0.6]];   // wall lamps and the radar dome: middle layer x, y, phase
  // steady lamps on the middle layer: x, y, radius, strength (hut, hut window, digger cab, pavilion, hatch, containers)
  const WARM = [[469, 197, 30, 0.42], [439, 218, 34, 0.2], [734, 209, 14, 0.3], [1339, 207, 24, 0.34], [1892, 187, 52, 0.34], [2537, 224, 28, 0.36], [2689, 164, 24, 0.34]];
  const FIRE = [1274, 229], PAD = [[2148, 243], [2218, 256], [2326, 258], [2398, 255], [2442, 246]];     // the fire bowl by the pool, the helipad's edge lights
  // palms and the digger's arm stand in front of the house now and then: [left, right] on the middle layer
  const TREES = [[500, 668], [792, 832], [1024, 1120], [1338, 1422], [1468, 1682], [2008, 2186], [2450, 2576], [2698, 2834], [3008, 3080]];
  function veiled(x, cam) {
    const m = mod(x + Math.round(cam * MF), MID);
    for (let i = 0; i < TREES.length; i++) if (m >= TREES[i][0] && m < TREES[i][1]) return true;
    return false;
  }

  // One beam, painted once: brightest at the lamp, gone at the far end.
  let BEAM = null;
  function beam() {
    if (BEAM) return BEAM;
    const w = 340, h = 112, c = makeCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    for (let x = 0; x < w; x++) {
      const hw = 2 + x * 0.15, along = Math.pow(1 - x / w, 1.25);
      for (let y = 0; y < h; y++) {
        const q = Math.abs(y - h / 2) / hw, i = (y * w + x) * 4;
        if (q >= 1) continue;
        d[i] = 196; d[i + 1] = 226; d[i + 2] = 255; d[i + 3] = Math.round(along * (1 - q * q) * (q < 0.35 ? 1 : 0.74) * 212);
      }
    }
    g.putImageData(im, 0, 0);
    BEAM = c;
    return c;
  }
  function shine(ctx, x, y, ang, p) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(ang);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = p;
    ctx.drawImage(beam(), 0, -56);
    ctx.restore();
  }

  THEMES.compound = {
    assets: ['bg_compound_far', 'bg_compound_mid', 'fg_compound', 'tiles_compound', 'props_compound'],
    layers: [{ img: 'bg_compound_far', f: FF }, { img: 'bg_compound_mid', f: MF, y: 0 }],
    front: [{ img: 'fg_compound', f: 1.3, y: 0, a: 1 }],
    ambient: '#8f9fcb',
    weather: 'rain',
    surface: 'dirt',
    props: [
      { part: 'mast', every: 28, light: { dx: -4, dy: -130, r: 150, col: '#ffe0ae', p: 1, flicker: 0.02 } },
      { part: 'lantern', every: 19, light: { dx: 0, dy: -19, r: 46, col: '#ffb347', p: 0.95, flicker: 0.03 } },
      { part: 'campole', every: 39, light: { dx: 0, dy: -134, r: 40, col: '#ff3b4e', p: 0.8, flicker: 0 } },
      { part: 'bollard', every: 33, light: { dx: 0, dy: -20, r: 34, col: '#ff4a4a', p: 0.8, flicker: 0 } },
      { part: 'barrier', every: 36, light: { dx: 26, dy: -36, r: 38, col: '#ff9a2e', p: 0.85, flicker: 0.2 } },
      { part: 'palm', every: 23 }, { part: 'hedge', every: 26 }, { part: 'sign', every: 38 }, { part: 'crate', every: 32 },
      { part: 'tarp', every: 39 }, { part: 'mixer', every: 49 }, { part: 'bucket', every: 52 }, { part: 'hose', every: 41 }, { part: 'cans', every: 42 },
    ],
    back(ctx, cam, t) {
      const x0 = -mod(Math.round(cam * FF), FAR), m0 = -mod(Math.round(cam * MF), MID), st = REDUCED ? 0 : t;
      // far lightning, a long way out: the sky lifts twice and falls back
      const k = mod(t, 19);
      if (!REDUCED && k < 0.7) {
        const a = k < 0.08 ? 0.16 : (k < 0.16 ? 0.04 : 0.2 * (1 - (k - 0.16) / 0.54));
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, a);
        R(ctx, 0, 0, W, 256, '#7fb0d8');
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
      for (let ox = x0; ox < W; ox += FAR) {
        // the two towers sweep the water and the clouds
        if (ox + 275 > -340 && ox + 275 < W + 60) { shine(ctx, ox + 275, 101, -0.34 + 0.42 * Math.sin(st * 0.21), 0.62); glow(ctx, ox + 275, 101, 14, '#dff0ff', 0.7); }
        if (ox + 781 > -60 && ox + 781 < W + 340) { shine(ctx, ox + 781, 104, -2.72 + 0.44 * Math.sin(st * 0.17 + 1.3), 0.62); glow(ctx, ox + 781, 104, 14, '#dff0ff', 0.7); }
        glow(ctx, ox + 585, 156, 44, '#ff8f33', 0.2 + (REDUCED ? 0 : 0.04 * Math.sin(t * 7) + 0.03 * Math.sin(t * 17)));       // the pit
        glow(ctx, ox + 425, 117, 40, '#ffa24a', 0.16);                                                                         // the house
        for (let i = 0; i < BEACONS.length; i++) {
          const b = BEACONS[i], x = ox + b[0];
          if (x < -14 || x > W + 14) continue;
          if (REDUCED || mod(t + b[2], 2.4) < 1) { glow(ctx, x + 1, b[1] + 1, 9, '#ff2626', 0.55); R(ctx, x, b[1], 2, 2, '#ff8a78'); } else R(ctx, x, b[1], 2, 2, '#6d1a26');
        }
        // the owner comes to the window, looks out, goes back to bed
        const wx = ox + 431, q = mod(t + 6, 26);
        if (wx > -10 && wx < W && q > 9 && q < 20 && !veiled(wx, cam)) { const s = q < 9.6 ? -3 : (q > 19.4 ? 3 : 0); R(ctx, wx + s, 115, 2, 2, '#20140f'); R(ctx, wx - 1 + s, 117, 3, 5, '#20140f'); }
      }
      for (let ox = m0; ox < W; ox += MID) {
        // a third light stands behind the wall and searches the clouds
        if (ox + 336 > -330 && ox + 336 < W + 330) shine(ctx, ox + 336, 164, -1.5 + 0.5 * Math.sin(st * 0.26 + 2), 0.5);
        for (let i = 0; i < REDS.length; i++) {
          const q = REDS[i], x = ox + q[0];
          if (x < -40 || x > W + 40) continue;
          glow(ctx, x, q[1], 26, '#ff2f3f', REDUCED ? 0.4 : 0.16 + 0.42 * Math.max(0, Math.sin(t * 2.6 + q[2])));
        }
        for (let i = 0; i < WARM.length; i++) { const q = WARM[i], x = ox + q[0]; if (x > -60 && x < W + 60) glow(ctx, x, q[1], q[2], '#ffa640', q[3]); }
        const fx0 = ox + FIRE[0];
        if (fx0 > -170 && fx0 < W + 170) {                                    // nobody by the fire; its light runs over the pool
          const f = REDUCED ? 0.5 : hash01(Math.floor(t * 11));
          glow(ctx, fx0, FIRE[1], 34, '#ff8a2e', 0.3 + 0.14 * f);
          R(ctx, fx0 - 1, FIRE[1] - 5 - Math.round(f * 2), 2, 3, '#ffd98a');
          for (let i = 0; i < 6; i++) { const k = Math.sin(t * (1.1 + i * 0.23) + i * 2.3); if (k > 0) { ctx.globalAlpha = 0.5 * k; R(ctx, Math.round(fx0 - 34 + i * 13 + k * 4), 243 + (i % 3) * 3, 4 + (i % 3), 1, '#ffb868'); } }
          ctx.globalAlpha = 1;
        }
        for (let i = 0; i < PAD.length; i++) {                                // the pad stays lit, in case somebody has to leave quickly
          const x = ox + PAD[i][0], on = REDUCED || mod(t * 1.6 - i, 5) < 1.4;
          if (x > -12 && x < W + 12) glow(ctx, x, PAD[i][1], 12, '#ffa640', on ? 0.75 : 0.22);
        }
      }
    },
    frontFx(ctx, cam, t) {
      // warm rain steams off the red earth
      for (let i = 0; i < 6; i++) {
        const h = hash01(i + 610), h2 = hash01(i + 650), w = 170 + (i % 3) * 60;
        fogBank(ctx, mod(h2 * 1300 - t * (4 + h * 9) - cam * (0.9 + (i % 3) * 0.1), W + w) - w, 238 + (i % 3) * 3, w, 20, '#a9c8dc', 0.13 + 0.05 * Math.sin(t * 0.6 + i * 1.7));
      }
    },
    arena: null,
  };
})();
