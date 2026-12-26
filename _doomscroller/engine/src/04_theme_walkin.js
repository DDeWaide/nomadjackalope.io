// ---------------------------------------------------------------------------
// Theme: the walk-in cold store behind the supermarket (boss room). One bare
// bulb, two fans, a door that stays shut. The painter hit the same room twice,
// line for line, frozen and thawed: with every hit on the freezer a little more
// of the first picture melts into the second. The fight is in 08h and 16j.
// ---------------------------------------------------------------------------
(function () {
  const PIVOT = [240, 50], CABLE = 27;                       // the bulb hangs from the lower pipe
  const COLD = { amb: [136, 152, 204], bulb: [190, 212, 255] }, WARM = { amb: [172, 142, 114], bulb: [255, 190, 116] };
  const DRIPS = [112, 131, 166, 178, 221, 262, 279, 314, 338, 377, 391];         // where the lower pipe lets go of a drop
  const L = [{ x: 240, y: 78, r: 260, col: '#d6e6ff', p: 0.55 }, { x: 240, y: 236, r: 190, col: '#8fb0ff', p: 0.45 }, { x: 40, y: 120, r: 170, col: '#6f8fe0', p: 0.3 }, { x: 440, y: 120, r: 170, col: '#6f8fe0', p: 0.3 }];
  // what the room remembers between two frames: how far it has thawed, how the bulb swings, how far the fans have turned
  const V = { of: null, t: 0, thaw: 0, shade: 0, a: 0.05, v: 0, fan: 0, land: 9, breath: 0, step: -1 };
  let MELT = null, MASK = null, BITS = null, WHEN = null;

  function mixHex(a, b, k) { let s = '#'; for (let i = 0; i < 3; i++) s += ('0' + Math.round(lerp(a[i], b[i], k)).toString(16)).slice(-2); return s; }
  // Every colour of light is painted once and kept, so there are only five steps from cold to warm.
  function five(a, b) { const l = []; for (let i = 0; i < 5; i++) l.push(mixHex(a, b, i / 4)); return l; }
  const BULB = five(COLD.bulb, WARM.bulb), LAMP = five([214, 230, 255], [255, 210, 150]), POOL = five([143, 176, 255], [224, 160, 90]), SIDE = five([111, 143, 224], [138, 106, 74]), FOG = five([169, 196, 242], [201, 169, 133]);
  function dark() { const sc = G.scene, F = sc && sc.frz; return sc && sc.st ? (F ? F.off : 0) : 1; }           // its motor dies, the bulb dies with it. The last lines are spoken in that light, too
  // How warm it should be by now: a ninth for every hit, all of it when the box gives up.
  function goal(sc) { const b = sc && sc.st && sc.st.boss; return !b || b.state === 'down' ? 1 : 0.9 * (b.maxHp - b.hp) / b.maxHp; }
  function step(t) {
    const sc = G.scene, B = sc && sc.B;
    if (V.of !== sc) { if (!MELT) melt(0); V.of = sc; V.t = t; V.thaw = goal(sc); V.shade = Math.round(V.thaw * 4); V.a = 0.05; V.v = 0; V.land = 9; }
    const dt = clamp(t - V.t, 0, 4), to = goal(sc);
    V.t = t;
    if (!dt || (G.paused && sc.st)) return;
    V.thaw += clamp(to - V.thaw, -dt, dt * (to === 1 ? 0.3 : 0.09));                // it takes its time
    V.shade = Math.round(V.thaw * 4);
    const land = B ? B.land : 9;
    if (land < V.land && !REDUCED) V.v += (V.a >= 0 ? 1 : -1) * 1.5;               // something heavy has come down
    V.land = land;
    if (!REDUCED) for (let n = Math.ceil(dt * 50), h = dt / n, i = 0; i < n; i++) { V.v += (0.14 * Math.sin((t - dt + i * h) * 1.9) - 7.2 * V.a - 0.32 * V.v) * h; V.a = clamp(V.a + V.v * h, -0.6, 0.6); }
    V.fan += dt * 9 * Math.pow(1 - Math.min(1, V.thaw * 1.05), 1.4) * (1 - dark());
  }

  // ---- the thaw: which spots go first --------------------------------------------------
  // Lumps of frost, large and small, from the middle of the wall outwards; the pipes hold out longest.
  function plan() {
    const A = 26, C = 7, wa = Math.ceil(W / A) + 2, wc = Math.ceil(W / C) + 2, n = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      const ay = (y / A) | 0, cy = (y / C) | 0, fa = ease(y / A - ay), fc = ease(y / C - cy), up = y < 58 ? (58 - y) / 58 * 0.3 + 0.12 : 0;
      for (let x = 0; x < W; x++) {
        const ax = (x / A) | 0, cx = (x / C) | 0, ga = x / A - ax, gc = x / C - cx;
        const p = lerp(lerp(NA[ay * wa + ax], NA[ay * wa + ax + 1], ga), lerp(NA[(ay + 1) * wa + ax], NA[(ay + 1) * wa + ax + 1], ga), fa);
        const q = lerp(lerp(NC[cy * wc + cx], NC[cy * wc + cx + 1], gc), lerp(NC[(cy + 1) * wc + cx], NC[(cy + 1) * wc + cx + 1], gc), fc);
        const u = (x - 250) / 300, v = (y - 180) / 190;
        n[y * W + x] = clamp((0.5 * Math.sqrt(u * u + v * v) + 0.27 * p + 0.13 * q + up) * 255, 0, 250);
      }
    }
    return n;
  }
  let NA = null, NC = null;
  function melt(k) {                                             // paints the thawed room into every spot that has let go. The plan is made when he comes in, so no hit stutters
    const warm = Assets.img('arena_walkin_warm'), s = Math.round(k * 72);
    if (!warm || s === V.step) return;
    if (!MELT) {
      NA = new Float32Array(800); NC = new Float32Array(3600);
      for (let i = 0; i < 800; i++) NA[i] = hash01(i + 9100);
      for (let i = 0; i < 3600; i++) NC[i] = hash01(i + 12000);
      WHEN = plan(); MELT = makeCanvas(W, H); MASK = MELT.getContext('2d'); BITS = MASK.createImageData(W, H);
    }
    V.step = s;
    const d = BITS.data, lim = Math.pow(s / 72, 0.8) * 1.12 * 255;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) d[i * 4 + 3] = (lim - WHEN[i]) > LDITHER[(x & 3) + ((y & 3) << 2)] * 1.7 ? 255 : 0;
    MASK.globalCompositeOperation = 'copy'; MASK.putImageData(BITS, 0, 0);
    MASK.globalCompositeOperation = 'source-in'; MASK.drawImage(warm, 0, 0); MASK.globalCompositeOperation = 'source-over';
  }

  // ---- drifting frost, for the weather ---------------------------------------------------
  Weather.frost = function (g, cam, t) {
    const cold = 1 - ease(V.thaw * 1.1), n = Math.round(58 * cold);
    for (let i = 0; i < n; i++) {                                  // the fans blow it down and to the left, very fine
      const h = hash01(i + 6100), h2 = hash01(i + 6200), z = i % 5 === 0 ? 2 : 1, x = mod(h * 620 - t * (9 + h2 * 16) * z - cam * z + Math.sin(t * (0.5 + h) + i) * 8, W + 12) - 6, y = 36 + mod(h2 * 260 + t * (7 + h * 13) * z, 218);
      g.globalAlpha = (0.2 + 0.42 * (0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.3))) * (y > 230 ? (254 - y) / 24 : 1);
      R(g, Math.round(x), Math.round(y), z, 1, h > 0.6 ? '#f4f9ff' : '#b7cdf6');
    }
  };

  THEMES.walkin = {
    assets: ['arena_walkin', 'arena_walkin_warm', 'walkin_fans'],
    layers: [], front: [], props: [],
    get ambient() { return mixHex(COLD.amb, WARM.amb, V.thaw); },
    get lights() {                                               // for the light buffer, in screen px: the bulb takes its light with it when it swings
      const on = 1 - 0.85 * dark(), x = PIVOT[0] + Math.sin(V.a) * CABLE;
      L[0].x = x + Math.sin(V.a) * 60; L[0].col = LAMP[V.shade]; L[0].p = 0.55 * on;
      L[1].x = 240 + Math.sin(V.a) * 120; L[1].col = POOL[V.shade]; L[1].p = 0.45 * on;
      L[2].col = L[3].col = SIDE[V.shade]; L[2].p = (0.3 - V.a * 0.5) * on; L[3].p = (0.3 + V.a * 0.5) * on;
      return L;
    },
    weather: 'frost',
    surface: 'concrete',
    arena: 'arena_walkin',
    back(ctx, cam, t) {
      step(t);
      const k = V.thaw, off = dark(), live = G.scene && G.scene.st, bulb = BULB[V.shade];
      ctx.save(); ctx.translate(-cam, live ? shakeY() : 0);
      if (k > 0.01) { melt(k); if (MELT) ctx.drawImage(MELT, 0, 0); }
      // the fans of the cooler: they slow down as it loses
      const m = Assets.meta('walkin_fans'), f = Math.floor(V.fan) % 6;
      if (m) { drawPart(ctx, 'walkin_fans', 'cold' + f, m.at[0], m.at[1]); if (k > 0.3) { ctx.globalAlpha = clamp((k - 0.3) / 0.25, 0, 1); drawPart(ctx, 'walkin_fans', 'warm' + f, m.at[0], m.at[1]); ctx.globalAlpha = 1; } }
      // somebody walks past outside with a torch, and does not look in
      const e = mod(t, 23) - 13;
      if (e > 0 && e < 3.4) { ctx.save(); ctx.beginPath(); ctx.arc(165, 133.5, 9.5, 0, 6.2832); ctx.clip(); glow(ctx, 146 + e * 11, 134 + Math.sin(e * 6) * 2, 22, '#ffe9b8', 0.55 * Math.sin(e / 3.4 * Math.PI)); ctx.restore(); }
      // it drips from the pipes, more with every hit
      const n = Math.round(1 + k * 10);
      for (let i = 0; i < n; i++) {
        const c = 1.5 + hash01(i + 71) * 2.2 - k * 0.6, p = mod(t / c + hash01(i + 83), 1), x = DRIPS[i % DRIPS.length], ground = 210 + Math.round(hash01(i + 97) * 36), y = 54 + p * p * 330;
        if (p < 0.12) { ctx.globalAlpha = 0.8; R(ctx, x, 54, 1, 1 + Math.round(p * 18), k < 0.5 ? '#cfe4ff' : '#ffdca8'); }
        else if (y < ground) { ctx.globalAlpha = 0.7; R(ctx, x, Math.round(y), 1, 4, k < 0.5 ? '#a9c8f4' : '#e8bd84'); }
        else if (y < ground + 60) { const r = 1 + Math.round((y - ground) / 14); ctx.globalAlpha = 0.5 * (1 - (y - ground) / 60); R(ctx, x - r, ground, 1, 1, '#dcebff'); R(ctx, x + r, ground, 1, 1, '#dcebff'); R(ctx, x - 1, ground - r, 2, 1, '#dcebff'); }
      }
      ctx.globalAlpha = 1;
      // the bulb, and the light it throws about
      const bx = PIVOT[0] + Math.sin(V.a) * CABLE, by = PIVOT[1] + Math.cos(V.a) * CABLE, bad = !REDUCED && hash01(Math.floor(t * 13)) < 0.02 + 0.1 * k, on = (bad ? 0.35 : 1) * (1 - off);
      if (on > 0.02) { glow(ctx, bx + V.a * 40, by + 22, 130, bulb, 0.1 * on); glow(ctx, 240 + V.a * 110, 234, 62, bulb, 0.12 * on); }
      for (let i = 0; i < 2; i++) {                                // the shadow of the racks leans to and fro
        const q = clamp(0.2 + (i ? 1 : -1) * V.a * -1.5, 0, 0.6);
        ctx.globalAlpha = q; ctx.drawImage(shade('walkin' + i, 150, 256, '#02040c', i ? (u) => Math.pow(u, 1.3) : (u) => Math.pow(1 - u, 1.3)), i ? 330 : 0, 0);
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 24; i++) { const u = i / 24; R(ctx, Math.round(lerp(PIVOT[0], bx, u)), PIVOT[1] - 3 + i, 1, 1, '#05070d'); R(ctx, Math.round(lerp(PIVOT[0], bx, u)) + 1, PIVOT[1] - 3 + i, 1, 1, k < 0.5 ? '#46587e' : '#5a4630'); }
      const X = Math.round(bx), Y = Math.round(by);
      R(ctx, X - 2, Y - 8, 5, 5, '#0b0d14'); R(ctx, X - 2, Y - 8, 1, 5, '#4a5468'); R(ctx, X - 1, Y - 3, 3, 1, '#7c8698');
      R(ctx, X - 2, Y - 2, 5, 7, on > 0.5 ? bulb : '#5b6478'); R(ctx, X - 3, Y - 1, 7, 5, on > 0.5 ? bulb : '#4a5266'); R(ctx, X - 1, Y + 5, 3, 1, on > 0.5 ? bulb : '#3a4152');
      if (on > 0.5) { R(ctx, X - 1, Y, 3, 3, '#ffffff'); glow(ctx, X, Y + 1, 26, bulb, 0.22 * on); } else { R(ctx, X - 1, Y, 1, 2, '#8a94a8'); R(ctx, X, Y + 1, 2, 1, on > 0.1 ? '#ff9a4a' : '#2a2f3c'); }
      // the floor breathes: cold air rolls out from under the strips and from the box, in and out
      const air = 0.62 + 0.38 * Math.sin(t * 1.15), fog = FOG[V.shade];
      for (let i = 0; i < 4; i++) {
        const h = hash01(i + 5200), x = mod(h * 760 + t * (5 + i * 2.2), W + 340) - 270;
        fogBank(ctx, x, 205 + (i % 2) * 14 - air * 3, 240, 34, fog, (0.16 + 0.17 * air) * (1 - k * 0.45));
      }
      fogBank(ctx, 236, 196 - air * 2, 150, 20, fog, 0.24 * air * (1 - k * 0.7));
      if (!live) {                                                 // the last lines: the bulb is out, what light there is comes from the dish
        ctx.globalAlpha = 0.42; R(ctx, 0, 0, W, H, '#03060f'); ctx.globalAlpha = 1;
        glow(ctx, 290, 232, 110, '#ffab52', 0.3); glow(ctx, 290, 240, 50, '#ffdca0', 0.2);
      }
      ctx.restore();
    },
    frontFx(ctx, cam, t) {
      const k = V.thaw, air = 0.62 + 0.38 * Math.sin(t * 1.15 + 0.7), fog = FOG[V.shade];
      for (let i = 0; i < 4; i++) {
        const h = hash01(i + 5300);
        fogBank(ctx, mod(h * 900 - t * (4 + i * 2.4) - cam, W + 320) - 260, 239 + (i % 3) * 4, 190 + (i % 2) * 60, 20, fog, (0.11 + 0.13 * air) * (1 - k * 0.5));
      }
      const st = G.scene && G.scene.st, p = st && st.p;               // he can see his breath, for as long as it is cold
      if (p && p.dead <= 0 && k < 0.55 && !G.paused && !G.scene.card && st.boss && st.boss.state !== 'down' && t - V.breath > 1.9) {
        V.breath = t;
        for (let i = 0; i < 3; i++) fx('smoke', p.x * S + p.face * (13 + i * 3), p.y * S - 40, { n: 1, col: ['#d3e0f8', '#aebfe6'], pow: 0.35, dir: p.face });
      }
      if (V.breath > t) V.breath = t;
    },
  };
})();
