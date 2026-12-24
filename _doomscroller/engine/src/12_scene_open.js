// ---------------------------------------------------------------------------
// Opening scenes: the basement at 3 a.m. (title), the station ident, and the
// cold open, where he reads four real headlines and goes through the glass.
// ---------------------------------------------------------------------------

// ---- his den, alive ---------------------------------------------------------------
// The painting stands still; everything here moves over it. The numbers are places in the painting.
const TITLE_ART = ['scene_title', 'logo'];
const DEN_TITLE = {
  img: 'scene_title', screen: [[255, 147], [283, 144], [281, 193], [252, 195]], window: [[15, 74], [66, 84], [66, 115], [15, 109]],
  gap: [407, 116, 37, 4], mug: [294, 198], lava: [367, 159, 14, 26], led: [341, 177], eye: [229, 160, 6, 6], hat: [212, 130, 26, 24], hands: [212, 193, 30, 13],
  strings: [[103, 114, 178, 110, 7], [83, 168, 153, 138, 9], [165, 129, 202, 134, 5], [202, 134, 242, 123, 6], [248, 137, 278, 119, 5], [147, 176, 172, 152, 6]],
};
// One slanted row of the feed crawling up the tube. u0, u1 run 0..1 across the glass.
function denGlassRow(g, q, v, u0, u1, th, col) {
  const lx = lerp(q[0][0], q[3][0], v), ly = lerp(q[0][1], q[3][1], v), rx = lerp(q[1][0], q[2][0], v), ry = lerp(q[1][1], q[2][1], v);
  for (let i = 0; i < th; i++) line(g, lerp(lx, rx, u0), lerp(ly, ry, u0) + i, lerp(lx, rx, u1), lerp(ly, ry, u1) + i, col);
}
function denFeed(g, q, t) {
  for (let i = 0; i < 12; i++) {
    const n = i + Math.floor(t * 1.6), v = (i + 1 - mod(t * 1.6, 1)) / 13, k = mod(n, 5);
    if (v < 0.06 || v > 0.93 || k === 4) continue;
    denGlassRow(g, q, v, 0.2, k === 0 ? 0.55 : 0.5 + 0.34 * hash01(n * 3), k === 0 ? 2 : 1, k === 0 ? '#0a8f86' : '#14c4b4');
  }
}
function denRain(g, w, t) {
  const x0 = w[0][0], x1 = w[1][0];
  for (let i = 0; i < 20; i++) {
    const h = hash01(i + 71), x = x0 + 2 + Math.floor(h * (x1 - x0 - 5)), k = (x - x0) / (x1 - x0), a = lerp(w[0][1], w[1][1], k) + 2, b = lerp(w[3][1], w[2][1], k) - 4;
    const fast = i % 3, y = a + mod(hash01(i + 9) * 60 + t * (fast ? 58 + h * 40 : 7 + h * 6), b - a);
    g.globalAlpha = fast ? 0.32 : 0.75;
    R(g, x, Math.round(y), 1, fast ? 4 : 2, fast ? '#8db6ff' : '#d8ecff');
  }
  g.globalAlpha = 1;
}
function denSteam(g, x, y, t) {
  for (let i = 0; i < 14; i++) {
    const a = mod(t * 0.3 + i / 14, 1), sx = x + Math.sin(a * 7 + t * 0.9 + (i % 2) * 2.4) * (1 + a * 4) + (i % 2 ? 2 : -2);
    g.globalAlpha = (1 - a) * 0.3 * Math.min(1, a * 6);
    R(g, Math.round(sx), Math.round(y - a * 30), a > 0.55 ? 2 : 1, 2, '#c9f5ec');
  }
  g.globalAlpha = 1;
}
function denLava(g, r, t) {
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const c = mod(t * (0.05 + i * 0.013) + i * 0.27, 1), up = c < 0.5 ? ease(c * 2) : 1 - ease(c * 2 - 1), y = r[1] + r[3] - 5 - up * (r[3] - 8), half = 2 + (y - r[1]) / r[3] * 4;
    const x = r[0] + r[2] / 2 + Math.sin(i * 2.4 + t * 0.3) * (half - 2), s = 2 + (i % 2);
    g.globalAlpha = 0.5; R(g, Math.round(x - s / 2), Math.round(y - s / 2), s, s + 1, '#ff8ae6');
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
// Somebody stands behind the door sometimes. Returns how much of the light they take.
function denFeet(g, d, t) {
  const p = mod(t - 5.5, 15);
  if (t < 5.5 || p > 5.2) return 0;
  const x = p < 1.3 ? lerp(1.25, 0.52, ease(p / 1.3)) : (p < 3.7 ? 0.52 : lerp(0.52, -0.35, ease((p - 3.7) / 1.4))), px = Math.round(d[0] + d[2] * x);
  let hid = 0;
  [px - 9, px + 3].forEach((f, i) => {
    const step = (p < 1.3 || p > 3.7) && Math.floor(p * 6 + i) % 2 ? 1 : 0, a = Math.max(d[0], f), b = Math.min(d[0] + d[2], f + 7);
    if (b <= a) return;
    hid += (b - a) / d[2];
    R(g, a, d[1] + step, b - a, d[3] - step, '#1b0c06'); g.globalAlpha = 0.5; R(g, a, d[1] + d[3], b - a, 9, '#0c0603'); g.globalAlpha = 1;
  });
  return hid;
}
function denGlint(g, r, t) {                                        // light finds a new crease in the foil every few seconds
  const n = Math.floor(t / 2.3), p = mod(t, 2.3);
  if (p > 0.42) return;
  const x = Math.round(r[0] + 6 + hash01(n * 7) * (r[2] - 8)), y = Math.round(r[1] + 5 + hash01(n * 11) * (r[3] - 7)), k = Math.sin((p / 0.42) * Math.PI), l = Math.round(5 * k);
  R(g, x - l, y, l * 2 + 1, 1, '#ffffff'); R(g, x, y - l, 1, l * 2 + 1, '#ffffff'); if (l > 2) R(g, x - 1, y - 1, 3, 3, '#ffffff');
  glow(g, x, y, 12, '#bffff2', 0.5 * k);
}
function denStrike(t) { const p = mod(t - 8.6, 17); return REDUCED || t < 8.6 ? 0 : (p < 0.06 ? 1 : (p < 0.12 ? 0.25 : (p < 0.2 ? 0.85 : (p < 0.6 ? 0.85 * (1 - (p - 0.2) / 0.4) : 0)))); }
// The measured places, corrected by the names the painting carries.
function denPlaces(D) {
  if (D.fixed || !Assets.got[D.img]) return D;
  const m = Assets.meta(D.img) || {}, q = m.quads || {}, r = m.rects || {}, P = Object.assign({}, D, { fixed: true });
  if (q.screen) P.screen = q.screen;
  if (r.gap) P.gap = [r.gap[0], r.gap[1], r.gap[2], Math.min(5, r.gap[3])];
  if (r.mug) P.mug = [r.mug[0] + (r.mug[2] >> 1) - 2, r.mug[1]];
  if (r.lamp) P.lava = [r.lamp[0] + 1, r.lamp[1] + 9, r.lamp[2] - 2, r.lamp[3] - 18];
  if (r.hat) P.hat = [r.hat[0] + 5, r.hat[1] + 4, r.hat[2] - 8, r.hat[3] - 8];
  return P;
}
// power: 0..1, how warm the tube is. o.mom: the door stands open and warm light owns the right half.
function drawDen(g, D, t, power, o) {
  const mom = (o && o.mom) || 0, c = [(D.screen[0][0] + D.screen[2][0]) / 2, (D.screen[0][1] + D.screen[2][1]) / 2], gx = D.gap[0] + D.gap[2] / 2;
  if (!drawImg(g, D.img, 0, 0)) R(g, 0, 0, W, H, '#05060b');
  const fl = uiFlick(t, 3), strike = D.window ? denStrike(t) : 0;
  denFeed(g, D.screen, t);
  if (D.window) denRain(g, D.window, t);
  D.strings.forEach((s, i) => rope(g, s[0], s[1], s[2], s[3], s[4] + (REDUCED ? 0 : Math.sin(t * (6.1 + i) + i * 2) * 0.9 * (0.5 + 0.5 * Math.sin(t * 0.7 + i))), i % 2 ? '#8f1d30' : '#b3263a', 1));
  if (D.hands && !(o && o.still) && mod(t, 3.4) < 2.1 && !REDUCED && hash01(Math.floor(t * 13)) > 0.5) drawImg(g, D.img, D.hands[0], D.hands[1] + 1, { src: D.hands });
  const e = D.eye, b = mod(t, 4.7);
  if (e && (b < 0.11 || (b > 0.24 && b < 0.32))) { R(g, e[0], e[1], e[2], e[3], '#a8623f'); R(g, e[0], e[1] + (e[3] >> 1), e[2], 1, '#2a120e'); }       // he does blink. Rarely
  const hid = mom ? 0 : denFeet(g, D.gap, t);
  denLava(g, D.lava, t);
  if (mod(t, 1.1) < 0.12) R(g, D.led[0], D.led[1], 3, 1, '#2a0f06');
  // light: the painting is as bright as it gets, so the lamps can only take light away
  const p = power * fl, lx = D.lava[0] + D.lava[2] / 2, ly = D.lava[1] + D.lava[3] / 2;
  Light.begin(power < 0.4 ? '#1c1f2c' : '#a9adbb');
  Light.point(c[0], c[1], 250, '#a8fff0', p); Light.point(c[0], c[1], 120, '#ffffff', p);
  Light.point(gx, D.gap[1] + 6, 150 + mom * 130, '#ffc890', 0.95 - hid * 1.1); Light.point(lx, ly, 74, '#ff9be8', 0.8 + 0.1 * Math.sin(t * 1.7));
  if (mom) Light.point(gx, D.gap[1] - 20, 260, '#ffe6c0', mom);
  if (D.window) Light.point(40, 94, 110, strike ? '#e8f0ff' : '#a8c0ff', 0.7 + strike);
  Light.end(g);
  glow(g, c[0], c[1], 78, '#2fe8cf', (0.13 + 0.05 * fl) * power); glow(g, gx, D.gap[1] + 2, 34, '#ff9a3c', 0.3 * (1 - hid)); glow(g, lx, ly + 2, 30, '#ff3fc0', 0.2 + 0.05 * Math.sin(t * 1.7));
  if (strike) { glow(g, 40, 94, 120, '#9fbcff', 0.55 * strike); g.globalAlpha = 0.12 * strike; R(g, 0, 0, W, H, '#b9cbff'); g.globalAlpha = 1; }
  denSteam(g, D.mug[0], D.mug[1], t);
  denGlint(g, D.hat, t);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) {                                    // dust in the light of the tube
    const h = hash01(i + 33), h2 = hash01(i + 88), x = c[0] - 82 + mod(h * 130 + t * (2 + h2 * 4), 130), y = c[1] - 40 + mod(h2 * 90 - t * (1 + h * 2), 90);
    g.globalAlpha = 0.1 + 0.2 * Math.abs(Math.sin(t * 0.8 + i)); R(g, Math.round(x), Math.round(y), 1, 1, '#9ffff0');
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}

// ---- title --------------------------------------------------------------------------
// The logo arrives like a dropped slab, then hums. Now and then a slice of it loses its place.
function drawTitleLogo(g, t) {
  const im = Assets.img('logo'), r = uiRect('scene_title', 'logo', [70, 3, 336, 82]), cx = r[0] + r[2] / 2;
  if (t < 0) return;
  if (!im) { uiLogo(g, cx, 20, false); return; }
  const y0 = r[1] + Math.round((r[3] - im.height) / 2), k = clamp(t / 0.12, 0, 1), breath = REDUCED ? 0 : Math.round(Math.sin(t * 1.15) * 1.4);
  glow(g, cx, y0 + im.height / 2, 168, RED, (0.1 + 0.05 * Math.sin(t * 1.15)) * k);
  if (k < 1) {
    const s = lerp(2.3, 1, k * k), w = Math.round(im.width * s), h = Math.round(im.height * s);
    g.globalAlpha = 0.3 + 0.7 * k; g.drawImage(im, Math.round(cx - w / 2), Math.round(y0 + im.height / 2 - h / 2), w, h); g.globalAlpha = 1;
    return;
  }
  const x = Math.round(cx - im.width / 2), y = y0 + breath, late = t - 0.12, burst = REDUCED ? 0 : Math.max(0, 1 - late / 0.4), n = Math.floor(t * 15), wild = !REDUCED && mod(t, 4.3) < 0.18;
  const sp = Math.round(burst * 9 + (wild ? 3 : 0));
  if (sp) {
    g.globalCompositeOperation = 'lighter'; uiFlat(g, 'logo', '#c01030', x - sp, y); uiFlat(g, 'logo', '#1090b0', x + sp, y); g.globalCompositeOperation = 'source-over';
  }
  if (!wild && burst < 0.2) { drawImg(g, 'logo', x, y); drawLogoEye(g, x, y, t); return; }
  for (let sy = 0, i = 0; sy < im.height; i++) {                    // torn into bands
    const h = Math.min(im.height - sy, 4 + Math.floor(hash01(i * 5 + n) * 13)), off = hash01(i * 9 + n * 3) > 0.62 ? Math.round((hash01(i + n * 7) - 0.5) * (18 * burst + (wild ? 14 : 0))) : 0;
    drawImg(g, 'logo', x + off, y + sy, { src: [0, sy, im.width, h] });
    sy += h;
  }
}

// The eye in the second O looks about: at him, at the door, at you. Then it blinks.
function drawLogoEye(g, x, y, t) {
  const e = Assets.rect('logo', 'eye'), p = Assets.rect('logo', 'pupil');
  if (!e || !p || REDUCED) return;
  const n = Math.floor(t / 1.9), look = [[0, 0], [3, 2], [-3, 1], [0, 4], [0, 0], [3, -2], [-2, 4], [0, 0]][n % 8], k = clamp(mod(t, 1.9) / 0.07, 0, 1), was = [[0, 0], [3, 2], [-3, 1], [0, 4], [0, 0], [3, -2], [-2, 4], [0, 0]][(n + 7) % 8];
  const dx = Math.round(lerp(was[0], look[0], k)), dy = Math.round(lerp(was[1], look[1], k)), blink = mod(t - 2.7, 5.3);
  if (dx || dy) {
    R(g, x + p[0] + 1, y + p[1], p[2] - 1, p[3], '#8f1820'); R(g, x + p[0] + 2, y + p[1] + 1, p[2] - 4, 2, '#6a1016');
    drawImg(g, 'logo', x + p[0] + 1 + dx, y + p[1] + 1 + dy, { src: [p[0] + 1, p[1] + 1, p[2] - 2, p[3] - 2] });
    drawImg(g, 'logo', x + p[0] + 1, y + p[1] - 4, { src: [p[0] + 1, p[1] - 4, 5, 5] });
  }
  if (t > 2.7 && blink < 0.13) { R(g, x + e[0] + 1, y + e[1] + 3, e[2] - 2, e[3] - 6, '#e6dac0'); R(g, x + e[0] + 1, y + e[1] + 3, e[2] - 2, 3, '#b9ad95'); R(g, x + e[0] + 1, y + e[1] + 25, e[2] - 2, 3, '#14121f'); R(g, x + e[0] + 3, y + e[1] + 28, e[2] - 6, 2, '#8f7f68'); }
}

const TitleScene = {
  enter() {
    this.t = 0; this.go = false; this.waited = 0; this.cues = {}; this.den = DEN_TITLE;
    Assets.need(TITLE_ART); stopSong(); ambience('basement');
    Post.set({ bloom: 0.26, vignette: 0.55 });
  },
  update(dt) {
    if (!uiReady(this, TITLE_ART)) return;
    uiCue(this, 'more', 0, () => { this.den = denPlaces(DEN_TITLE); Assets.need(['scene_wall', 'stringset', 'hud', 'faces'].concat(boardEpisodes().map(epCard))); });
    this.t += dt;
    uiCue(this, 'hum', 0.1, () => { uiSfx('tube'); Post.glitch(0.5, 0.2); });
    uiCue(this, 'slam', 0.7, () => { uiSfx('slam'); kick(7, 0.32); Post.glitch(0.95, 0.34); flash('#ffe9d8', 0.45, 0.12); });
    if (!REDUCED && mod(this.t, 4.3) < dt && this.t > 1.5) { Post.glitch(0.3, 0.16); sfx('glitch', { vol: 0.25 }); }
    const strike = denStrike(this.t) === 1;
    if (strike && !this.struck) sfx('thunder', { vol: 0.7 });
    this.struck = strike;
    if ((G.press.a || G.press.b) && this.t > 0.2) { audioInit(); sfx('select'); setScene('board', BoardScene); }
  },
  draw(g) {
    if (!this.go) { R(g, 0, 0, W, H, '#05040a'); Weather.draw(g, 'static', 0, G.t); return; }
    const t = this.t, warm = t < 0.1 ? 0 : (t < 0.17 ? 0.9 : (t < 0.24 ? 0.25 : clamp(0.3 + (t - 0.24) * 2.2, 0, 1)));
    g.save(); g.translate(shakeX(), shakeY());
    drawDen(g, this.den, t, warm * (t > 0.7 && t < 0.78 ? 0.55 : 1));
    if (warm < 1) dim(g, 0.82 * (1 - warm), '#04040a');
    uiVeil(g, 0, 100, '#030308', 0.6, 0);
    drawTitleLogo(g, t - 0.7);
    g.restore();
    if (t < 0.95) return;
    const ep = EPISODES[EPISODES.length - 1], k = clamp((t - 0.95) / 0.25, 0, 1), s = 'EP ' + pad3(ep.number) + '  ' + ep.title, w = txtW('TONIGHT', 'ui') + 10, all = w + 8 + txtW(s, 'ui'), x = Math.round(W / 2 - all / 2) + 1;
    g.globalAlpha = k;
    R(g, x, 88, w, 14, '#c01a30'); uiTxt(g, [x, 88, w, 14], 'TONIGHT', x + 5, 90, 'ui', '#fff1e4');
    uiTxt(g, [x + w, 86, W - x - w - 8, 18], s, x + w + 8, 90, 'ui', '#ffd98a', { shadow: '#000000' });
    const r = uiRect('scene_title', 'prompt', [60, 287, 360, 26]);
    g.globalAlpha = k * (0.72 + 0.28 * Math.sin(t * 3.6));
    prompts(g, [['A', 'ONE MORE SCROLL']], r[0] + r[2] / 2, r[1] + 5, 'c');
    g.globalAlpha = 1;
  },
};

// ---- the ident: a news channel that does not exist ------------------------------------
// The cuts fall on the hits of the jingle (150 beats a minute: beats 1, 1.5, 2.5 and 4). The last chord holds the title.
const IDENT_CUTS = [0.4, 0.6, 1.0, 1.6, 2.8];
const IDENT_TYPE = [['big', 4], ['head', 5], ['big', 3], ['head', 4], ['head', 3], ['big', 2], ['head', 2], ['big', 1]];
const IdentScene = {
  enter() {
    this.t = 0; this.cut = 0; this.ep = EPISODE;
    this.words = EPISODE.title.split(' ').filter((w) => !/^(THE|A|AN|OF|AND)$/.test(w)).map((w) => w.replace(/,$/, ''));
    Assets.need([epArt(EPISODE), 'logo_small', 'scene_monitor', 'stringset'].concat(levelAssets(0), ['scene_crawl', 'scene_lineup']));
    needAudio(['coldopen', 'crawl', 'vo_ep' + EPISODE.number]);
    ambience(null); playSong('ident', () => {});
    Post.set({ bloom: 0.3, vignette: 0.3 });
  },
  update(dt) {
    this.t += dt;
    if (this.cut < 4 && this.t >= IDENT_CUTS[this.cut]) { const last = ++this.cut === 4; kick(last ? 8 : 4, last ? 0.3 : 0.16); Post.glitch(last ? 0.7 : 0.4, 0.14); flash('#ffffff', last ? 0.7 : 0.3, 0.1); if (!SONGS.ident) uiSfx('cut'); }
    if (this.t > IDENT_CUTS[4] || (G.press.a && this.t > 0.15)) setScene('coldopen', ColdOpenScene);
  },
  draw(g) {
    const t = this.t, num = pad3(this.ep.number), art = Assets.got[epArt(this.ep)], full = (col) => R(g, -12, -12, W + 24, H + 24, col), since = this.cut ? t - IDENT_CUTS[this.cut - 1] : t;
    g.save(); g.translate(shakeX(), shakeY());
    if (this.cut === 0) {
      full('#c3142c');
      for (let i = 0; i < 11; i++) { const s = hash01(i * 3), w = 120 + s * 300; g.globalAlpha = 0.16 + 0.2 * hash01(i); R(g, Math.round(mod(s * 900 + t * (1500 + s * 900), W + w) - w), 14 + i * 28, w, 4 + (i % 4) * 5, i % 2 ? '#7d0a1c' : '#ff5468'); }
      g.globalAlpha = 1;
      txt(g, num, W / 2 - 24 + t * 80, 102, 'big', '#12060c', { align: 'c', scale: 5 }); txt(g, num, W / 2 - 32 + t * 80, 96, 'big', '#fff1e4', { align: 'c', scale: 5 });
    } else if (this.cut === 1) {
      full('#0b0a14');
      if (art) { const q = uiCoverSpot(this.ep, 0); g.drawImage(art, clamp(q[0] + 40 + Math.round(since * 60), 0, 318), clamp(q[1] + 26, 0, 210), 160, 107, -12, -12, W + 24, H + 24); g.globalCompositeOperation = 'multiply'; full('#ff4a5e'); g.globalCompositeOperation = 'source-over'; }
      for (let i = 0; i < 5; i++) { g.globalAlpha = 0.85; R(g, Math.round(-W + since * 4200 - i * 90), 40 + i * 52, W, 16, i % 2 ? '#0b0a14' : '#fff1e4'); }
      g.globalAlpha = 1;
    } else if (this.cut === 2) {
      const x = W / 2 + 10 - since * 60;
      full('#07060d');
      txt(g, 'TONIGHT', x - 5, 122, 'big', '#c3142c', { align: 'c', scale: 3 }); txt(g, 'TONIGHT', x + 5, 122, 'big', '#17a0c0', { align: 'c', scale: 3 }); txt(g, 'TONIGHT', x, 122, 'big', '#fff1e4', { align: 'c', scale: 3 });
      R(g, -8, 102, Math.round(since * 2400), 5, '#fff1e4'); R(g, W + 8 - Math.round(since * 2400), 214, Math.round(since * 2400), 5, '#fff1e4');
    } else if (this.cut === 3) {                                    // the title, a word at a time, as large as it goes
      const n = this.words.length, k = Math.min(n - 1, Math.floor(since / 0.6 * n)), w = this.words[k], z = IDENT_TYPE.find((q) => txtW(w, q[0]) * q[1] <= 452) || IDENT_TYPE[7], h = fontCap(z[0]) * z[1], odd = k % 2;
      full(odd ? '#fff1e4' : '#c3142c');
      for (let i = 0; i < 9; i++) { g.globalAlpha = 0.14; R(g, Math.round(mod(hash01(i + k * 9) * 700 - since * 2200, W + 260) - 260), i * 38, 260, 10, '#12060c'); } g.globalAlpha = 1;
      txt(g, w, W / 2 + 3, Math.round(H / 2 - h / 2) + 5, z[0], odd ? '#c3142c' : '#12060c', { align: 'c', scale: z[1] }); txt(g, w, W / 2, Math.round(H / 2 - h / 2), z[0], odd ? '#12060c' : '#fff1e4', { align: 'c', scale: z[1] });
    } else this.lockup(g, since, num);
    g.restore();
  },
  lockup(g, k, num) {                                               // the cover, the number, the title: hold
    R(g, -12, -12, W + 24, H + 24, '#07060d');
    if (!drawImg(g, epArt(this.ep), 0, 0)) drawImg(g, epCard(this.ep), 0, 0, { w: W, h: H });
    uiVeil(g, 172, H + 12, '#05040a', 0, 0.92); uiVeil(g, 0, 52, '#05040a', 0.55, 0);
    const lines = uiWrap(this.ep.title, 'big', 440), n = lines.length, y = 298 - n * 30, inn = uiOut(k / 0.22), s = 'EPISODE ' + num, w = txtW(s, 'body') + 20, x = Math.round(-w + inn * (w + 20));
    R(g, x, y - 29, w, 22, '#c3142c'); uiTxt(g, [x, y - 29, w, 22], s, x + 10, y - 25, 'body', '#fff1e4');
    lines.forEach((l, i) => uiTxt(g, [16, y - 2, 452, n * 30], l, Math.round(20 + (1 - uiOut((k - 0.05 - i * 0.06) / 0.2)) * 500), y + i * 30, 'big', PAPER, { shadow: '#000000' }));
    R(g, 0, 308, Math.round(W * clamp(k / 1.1, 0, 1)), 2, '#c3142c');
    drawImg(g, 'logo_small', 14, 10, { a: inn });
    const cw = txtW('3:07', 'ui');
    if (mod(k, 0.6) < 0.42) R(g, 460 - cw - 13, 16, 7, 7, RED);
    uiTxt(g, [400, 10, 72, 18], '3:07', 460, 14, 'ui', PAPER, { align: 'r', shadow: '#000000' });
  },
};

// ---- the cold open ---------------------------------------------------------------------
const COLD_T = [3.5, 3.0, 2.6, 2.2], COLD_X = [-3, 6, -5, 4], COLD_TILT = [-0.022, 0.026, -0.03, 0.018];
// One headline, cut out of a paper, with his ring and his note ready to be drawn on it.
function coldClip(c, i) {
  const w = 376, font = wrapTxt(c.head, 'head', w - 36).length > 3 ? 'body' : 'head', lh = fontLh(font) + 2, lines = uiWrap(c.head, font, w - 36);
  const nf = uiSay(c.note, 'scrawl', 400).length < 3 ? 'scrawl' : 'hand', note = uiSay(c.note, nf, nf === 'scrawl' ? 400 : 372), nh = fontLh(nf), y0 = 20 + lines.length * lh;
  const h = y0 + note.length * nh + 12, src = uiPaper(w, h, { torn: 4, seed: 5 + i * 7, greek: [18, y0 + 4, w - 36, note.length * nh - 2, 3] }), g = src.getContext('2d');
  R(g, 16, 10, w - 32, 2, UI_INK);
  uiPara(g, [14, 14, w - 28, lines.length * lh + 2], lines, 18, 19, font, UI_INK, { lh: lh });
  const card = { c: uiTilt(src, COLD_TILT[i % 4]), w: w, h: h, x: 0, y: 0, i: i };
  card.g = card.c.getContext('2d');
  card.rings = uiPhrase(lines, c.ring, font, 18, 19, lh).map((b, k) => uiRing(b[0], b[1], b[2], b[3], i * 3 + k).map((p) => uiTiltPt(card.c, p[0], p[1])));
  card.notes = note.map((l, k) => {
    const nw = txtW(l, nf), n = makeCanvas(nw + 8, nh + 10), ng = n.getContext('2d');
    txt(ng, l, 4, 4, nf, '#e2d7b9', { outline: '#e2d7b9' }); txt(ng, l, 4, 4, nf, UI_MARK);
    return { c: uiTilt(n, -0.035), len: l.length, dy: y0 + k * nh + nh / 2 - h / 2, dx: k % 2 ? 10 : -8 };
  });
  card.letters = note.reduce((a, l) => a + l.length, 0);
  card.pin = uiTiltPt(card.c, w / 2 + (i % 2 ? 34 : -30), 7);
  return card;
}
// Cracks run out from the pin in jagged rays.
function coldCracks(x, y) {
  const r = rng(4242), rays = [], n = 11;
  for (let i = 0; i < n; i++) {
    let a = (i / n) * 6.283 + (r() - 0.5) * 0.4, px = x, py = y;
    const pts = [[px, py]];
    for (let s = 0; s < 8; s++) { const l = 14 + r() * 40 + s * 8; a += (r() - 0.5) * 0.5; px += Math.cos(a) * l; py += Math.sin(a) * l; pts.push([px, py]); }
    rays.push(pts);
  }
  return rays;
}
function coldShards(rays, src) {                                    // every cell between two rays and two rings is a piece of glass
  const out = [], n = rays.length, rings = [0, 2, 4, 7], r = rng(99);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    const a = rays[i], b = rays[(i + 1) % n], p = k ? [a[rings[k]], a[rings[k + 1]], b[rings[k + 1]], b[rings[k]]] : [a[0], a[rings[1]], b[rings[1]]];
    let cx = 0, cy = 0;
    p.forEach((q) => { cx += q[0] / p.length; cy += q[1] / p.length; });
    if (cx < -60 || cx > W + 60 || cy < -60 || cy > H + 60) continue;
    out.push({ p: p, cx: cx, cy: cy, vx: (cx - W / 2) * (0.6 + r()), vy: -40 - r() * 120 + (cy - 100) * 0.3, w: (r() - 0.5) * 5, src: src });
  }
  return out;
}
let coldEdge = null;                                                // red creeping in from the sides on every heartbeat
function drawColdPulse(g, a) {
  if (!coldEdge) {
    const w = W / 4, h = H / 4;
    coldEdge = makeCanvas(w, h);
    const c = coldEdge.getContext('2d'), im = c.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const e = Math.max(Math.abs(x / (w / 2) - 1), Math.abs(y / (h / 2) - 1)), v = clamp((e - 0.62) / 0.38, 0, 1) * 5, up = (v - Math.floor(v)) * 16 > LDITHER[(x & 3) + ((y & 3) << 2)] ? 1 : 0, i = (y * w + x) * 4;
      d[i] = 214; d[i + 1] = 16; d[i + 2] = 40; d[i + 3] = Math.min(5, Math.floor(v) + up) * 44;
    }
    c.putImageData(im, 0, 0);
  }
  if (a <= 0.01) return;
  g.globalAlpha = Math.min(0.8, a); g.imageSmoothingEnabled = false; g.drawImage(coldEdge, 0, 0, W, H); g.globalAlpha = 1;
}
// The slip fills the screen: every way of breaking the line is tried, each row as large as whole pixels allow.
const COLD_SIZES = [['scrawl', 4], ['hand', 5], ['scrawl', 3], ['hand', 4], ['hand', 3], ['scrawl', 2], ['hand', 2], ['scrawl', 1]];       // tallest first
function coldPoster(text) {
  const words = String(text || '').split(' '), n = words.length, small = /^(A|AN|AND|AT|IN|IS|IT|OF|ON|THE|TO)$/, cap = (z) => fontCap(z[0]) * z[1];
  let best = null;
  for (let m = 0; m < 1 << (n - 1); m++) {
    const rows = [[words[0]]];
    for (let i = 1; i < n; i++) if (m & (1 << (i - 1))) rows.push([words[i]]); else rows[rows.length - 1].push(words[i]);
    const L = rows.map((r) => { const s = r.join(' '); let k = r.length === 1 && small.test(r[0]) ? 5 : 0; while (k < COLD_SIZES.length - 1 && txtW(s, COLD_SIZES[k][0]) * COLD_SIZES[k][1] > 446) k++; return { ws: r, s: s, k: k }; });
    const tall = () => L.reduce((a, l) => a + cap(COLD_SIZES[l.k]) * 1.2, 0);
    while (tall() > 286) { const big = L.reduce((a, l) => (l.k < a.k ? l : a), L[0]); if (big.k >= COLD_SIZES.length - 1) break; big.k++; }
    const score = L.reduce((a, l) => { const z = COLD_SIZES[l.k]; return a + txtW(l.s, z[0]) * z[1] * cap(z); }, 0);
    if (!best || score > best.score) best = { score: score, L: L, h: tall() };
  }
  const out = [];
  let y = Math.round(H / 2 - best.h / 2) + 4;
  best.L.forEach((l) => {
    const z = COLD_SIZES[l.k];
    let x = Math.round(W / 2 - txtW(l.s, z[0]) * z[1] / 2);
    l.ws.forEach((w) => { out.push({ w: w, x: x, y: y, f: z[0], s: z[1], at: 0.16 + out.length * 0.24 }); x += txtW(w + ' ', z[0]) * z[1]; });
    y += Math.round(cap(z) * 1.2);
  });
  return out;
}

const ColdOpenScene = {
  enter() {
    this.t = 0; this.mode = 'fall'; this.pt = 0; this.beat = -1; this.cards = []; this.made = []; this.ropes = []; this.pulse = 0; this.pulseT = 0.5; this.zoom = 1; this.cues = {}; this.shards = null; this.voice = 0; this.words = null;
    this.cold = EPISODE.cold || [];
    Assets.need(['scene_monitor', 'scene_title', 'stringset']);
    playSong('coldopen'); ambience('basement'); sfx('fall');
    Post.set({ bloom: 0.1, vignette: 0.45 });                       // pale paper fills the frame: keep it from glowing
  },
  leave() { Sound.rate = 1; },
  go(next) { this.mode = next; this.pt = 0; this.cues = {}; if (next === 'snap') Post.set({ bloom: 0.6, vignette: 0.35 }); },
  startBeat(i) {
    this.beat = i; this.go('beat'); this.voice = 0; this.zoom = 1 + i * 0.12; Sound.rate = 1 + i * 0.05;
    while (this.made.length <= i) this.made.push(coldClip(this.cold[this.made.length], this.made.length));
    const c = this.made[i];
    c.x = c.tx = 240 + COLD_X[i % 4]; c.y = c.ty = 104 + Math.max(0, (150 - c.h) / 3) + c.h / 2;
    this.cards.forEach((o, k) => { const back = i - k; o.tx = 240 + (k % 2 ? 1 : -1) * (14 + back * 9); o.ty = 30 + o.h / 2 - (back - 1) * 24; });       // the older ones slide up behind it, whole
    this.cards.push(c);
    uiSfx('paper'); uiSfx('slam', { vol: 0.8, rate: 1 + i * 0.06 }); kick(5 + i, 0.24); Post.glitch(0.25 + i * 0.1, 0.12);
    for (let k = 0; k < 2; k++) fx('paper', c.x + (k ? 150 : -150), c.y - 20, { n: 5, dir: k ? 1 : -1 });
  },
  update(dt) {
    this.t += dt; this.pt += dt; FX.step(dt);
    if (this.pulse > 0) this.pulse = Math.max(0, this.pulse - dt * 2.6);
    this.pulseT -= dt;
    if (this.pulseT <= 0 && this.mode !== 'fall') { const b = Math.max(0, this.beat); sfx('heart', { vol: 0.75 + b * 0.08 }); this.pulse = 0.42 + b * 0.12; this.pulseT = Math.max(0.42, 1.05 - b * 0.2); }
    const k = Math.min(1, dt * 14);
    this.cards.forEach((c) => { c.x += (c.tx - c.x) * k; c.y += (c.ty - c.y) * k; });
    if (G.press.start && this.t > 0.15) { setScene('crawl', CrawlScene); return; }
    const a = G.press.a && this.pt > 0.12;
    if (this.mode === 'fall') {
      if (this.made.length < this.cold.length) this.made.push(coldClip(this.cold[this.made.length], this.made.length));       // one a frame, so nothing hitches later
      if (this.pt > 0.95 || a) { if (this.cold.length) this.startBeat(0); else this.go('snap'); }
    } else if (this.mode === 'beat') this.updateBeat(a);
    else if (this.mode === 'crack') { if (this.pt > 0.5) this.shatter(); } else this.updateSnap(dt, a);
  },
  cue(id, at, fn) { if (this.pt >= at && !this.cues[id]) { this.cues[id] = 1; fn(); } },
  updateBeat(a) {
    const i = this.beat, c = this.cards[i], q = Math.pow(0.86, i), t = this.pt, T = Math.max(COLD_T[i] || 2.3, this.voice), ringT = 0.42 * q, noteT = 0.85 * q, noteL = 0.03 * c.letters * q, ropeT = noteT + noteL + 0.12;
    const tie = () => { sfx('string', { rate: 0.9 + i * 0.12 }); this.ropes.push({ i: i, t: this.t }); };
    this.cue('ring', ringT, () => uiSfx('marker'));
    c.rings.forEach((r, k) => uiStroke(c.g, r, (t - ringT) / (0.34 * q) * c.rings.length - k, UI_MARK, 3));
    this.cue('note', noteT, () => { uiSfx('marker', { rate: 1.1 }); const d = say('cold' + i); if (d) this.voice = noteT + d + 0.25; });
    c.shown = clamp((t - noteT) / noteL, 0, 1) * c.letters;
    this.cue('rope', ropeT, tie);
    if (!a && t <= T) return;
    c.shown = c.letters; c.rings.forEach((r) => uiStroke(c.g, r, 1, UI_MARK, 3)); this.cue('rope', 0, tie);
    if (i + 1 < this.cold.length) { this.startBeat(i + 1); return; }
    const p = this.pinAt(c);
    this.go('crack'); this.cracks = coldCracks(p[0], p[1]); uiSfx('crack'); kick(6, 0.3); this.pulse = 1;
  },
  shatter() {
    const c = makeCanvas(W, H);
    c.getContext('2d').drawImage(G.buf, 0, 0);
    this.shards = coldShards(this.cracks, c); this.go('snap');
    uiSfx('glass'); kick(11, 0.5); Post.glitch(1, 0.4); flash('#ffffff', 0.7, 0.12); stopSong(true);
  },
  updateSnap(dt, a) {
    if (!this.words) {
      this.words = coldPoster(EPISODE.snap);
      const v = VOICE['ep' + EPISODE.number], m = v && v.lines.snap && v.lines.snap[3];
      this.lead = 0;
      if (m && m.length === this.words.length && soundLive() && !Sound.muted) { this.lead = m[0]; this.words.forEach((w, k) => { w.at = 0.16 + m[k]; }); }      // each word lands as he says it
      this.end = this.words[this.words.length - 1].at + 1.05;
    }
    const from = Math.max(0, this.words[0].at - this.lead);
    this.cue('voice', from, () => { const d = say('snap'); if (d) this.end = Math.max(this.end, from + d + 0.2); });
    if (this.shards) this.shards.forEach((s) => { s.vy += 900 * dt; });
    this.words.forEach((w, k) => this.cue(k, w.at, () => {
      uiSfx('slam', { rate: 0.86 }); kick(7, 0.2); flash(RED, 0.35, 0.09); Post.glitch(0.5, 0.1);
    }));
    this.cue('tear', this.end, () => { uiSfx('tear'); uiSfx('whoosh'); kick(9, 0.4); Post.glitch(1, 0.4); });
    if (this.pt > this.end + 0.42 || (a && this.pt > 0.3)) { setScene('crawl', CrawlScene); flash('#ffffff', 1, 0.5); }
  },
  pinAt(c) { return [Math.round(c.x - c.c.width / 2) + c.pin[0], Math.round(c.y - c.c.height / 2) + c.pin[1]]; },

  draw(g) {
    g.save(); g.translate(shakeX(), shakeY());
    if (this.mode === 'fall') this.drawFall(g);
    else if (this.mode === 'snap') this.drawSnap(g);
    else {
      this.drawGlass(g); this.drawCards(g); this.drawRopes(g); FX.draw(g, 0);
      if (this.mode === 'crack') this.drawCracks(g, clamp(this.pt / 0.3, 0, 1));
      drawColdPulse(g, this.pulse);
    }
    g.restore();
    if (this.mode === 'beat') { g.globalAlpha = 0.8; prompts(g, [['START', 'SKIP']], W - 8, H - 22, 'r'); g.globalAlpha = 1; }
  },
  drawFall(g) {                                                     // out of his chair and into the tube
    const im = Assets.img('scene_title'), q = denPlaces(DEN_TITLE).screen, k = clamp(this.pt / 0.62, 0, 1), e = k * k * k, cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2;
    R(g, -12, -12, W + 24, H + 24, '#35f4e2');
    if (k < 1) {
      if (im) g.drawImage(im, (cx - 7) * e, (cy - 5) * e, W + (15 - W) * e, H + (10 - H) * e, 0, 0, W, H);
      if (k > 0.8) { g.globalAlpha = (k - 0.8) * 5; R(g, -12, -12, W + 24, H + 24, '#d8fff8'); g.globalAlpha = 1; }
      return;
    }
    this.drawGlass(g);
    const f = clamp((this.pt - 0.62) / 0.2, 0, 1);
    if (f < 1) { g.globalAlpha = 1 - f; R(g, -12, -12, W + 24, H + 24, '#d8fff8'); g.globalAlpha = 1; R(g, 0, Math.round(160 - 160 * f), W, 2, '#ffffff'); R(g, 0, Math.round(160 + 160 * f), W, 2, '#ffffff'); }
  },
  drawGlass(g) {
    R(g, -12, -12, W + 24, H + 24, '#04060c');
    const im = Assets.img('scene_monitor'), z = this.zoom + this.pulse * 0.012, w = Math.round(W * z), h = Math.round(H * z);
    if (im) g.drawImage(im, Math.round(240 - w * 0.5), Math.round(147 - h * 0.46), w, h);
    if (this.beat > 0) { g.globalAlpha = 0.12 * this.beat; R(g, -12, -12, W + 24, H + 24, '#000000'); g.globalAlpha = 1; }
    Weather.draw(g, 'static', 0, G.t);
  },
  drawCards(g) {
    this.cards.forEach((c, k) => {
      const back = this.beat - k, age = back || this.mode !== 'beat' ? 9 : this.pt, s = age < 0.1 ? lerp(1.22, 1, (age / 0.1) * (age / 0.1)) : 1, x0 = Math.round(c.x - c.c.width / 2), y0 = Math.round(c.y - c.c.height / 2);
      uiPut(g, c.c, c.x, c.y, { s: s, sh: age < 0.1 ? 16 : 6, sa: 0.55 });
      let left = c.shown || 0;                                      // his note runs over the edge of the paper
      if (age > 0.1) c.notes.forEach((n) => {
        const f = clamp(left / n.len, 0, 1), nw = Math.ceil(n.c.width * f);
        left -= n.len;
        if (nw > 0) g.drawImage(n.c, 0, 0, nw, n.c.height, Math.round(c.x + n.dx - n.c.width / 2), Math.round(c.y + n.dy - n.c.height / 2), nw, n.c.height);
      });
      if (back) { if (!c.dark) c.dark = uiShade(c.c, '#04040c'); g.globalAlpha = Math.min(0.62, 0.3 + back * 0.14); g.drawImage(c.dark, x0, y0); g.globalAlpha = 1; }
    });
  },
  drawRopes(g) {
    this.ropes.forEach((r) => {
      const a = this.pinAt(this.cards[r.i]), b = r.i ? this.pinAt(this.cards[r.i - 1]) : [454, 33], age = this.t - r.t, k = clamp(age / 0.13, 0, 1);
      rope(g, a[0], a[1], lerp(a[0], b[0], k), lerp(a[1], b[1], k), k < 1 ? 0 : 12 + Math.sin(age * 34) * 13 * Math.exp(-age * 4.5), RED, 2);
    });
    this.cards.forEach((c) => { const p = this.pinAt(c); uiPin(g, p[0], p[1]); });
  },
  drawCracks(g, k) {
    this.cracks.forEach((r, i) => {
      const n = r.length - 1, m = n * k, o = this.cracks[(i + 1) % this.cracks.length];
      for (let j = 0; j < m; j++) { const f = Math.min(1, m - j), x = lerp(r[j][0], r[j + 1][0], f), y = lerp(r[j][1], r[j + 1][1], f); line(g, r[j][0] + 1, r[j][1] + 1, x + 1, y + 1, '#0a1420'); line(g, r[j][0], r[j][1], x, y, '#e8fbff'); }
      [2, 4].forEach((q) => { if (m > q && (i + q) % 3) line(g, r[q][0], r[q][1], o[q][0], o[q][1], '#a9dcf0'); });
    });
    glow(g, this.cracks[0][0][0], this.cracks[0][0][1], 60, '#ffffff', 0.5 * (1 - k) + 0.12);
  },
  drawSnap(g) {
    const t = this.pt, black = '#08050a';
    R(g, -12, -12, W + 24, H + 24, black);
    if (!this.words) return;
    const jit = REDUCED ? 0 : Math.floor(t * 12), body = (dx) => {
      this.words.forEach((w, k) => {
        if (t < w.at) return;
        const jx = jit ? Math.round((hash01(jit * 7 + k) - 0.5) * 3) : 0, jy = jit ? Math.round((hash01(jit * 11 + k) - 0.5) * 3) : 0, f = { scale: w.s };
        if (UI_LOG.on) uiLogText(w.w, w.x, w.y, txtW(w.w, w.f) * w.s, w.f, [4, 4, W - 8, H - 8], f);
        txt(g, w.w, w.x + dx + jx - w.s, w.y + jy + w.s, w.f, '#5a0a18', f); txt(g, w.w, w.x + dx + jx, w.y + jy, w.f, t - w.at < 0.07 ? '#ffffff' : RED, f);
      });
    };
    if (t <= this.end) body(0);
    else {                                                          // the picture tears across the middle, and there is light behind it
      const k = clamp((t - this.end) / 0.42, 0, 1), e = k * k, off = Math.round(e * 220), gap = Math.round(e * 190), mid = H / 2;
      R(g, -12, -12, W + 24, H + 24, '#ffffff');
      [-1, 1].forEach((d) => {
        g.save(); g.beginPath(); g.moveTo(-20, mid + d * 400);
        for (let x = -20; x <= W + 20; x += 12) g.lineTo(x, mid + d * gap + (hash01(x + 40) - 0.5) * 22);
        g.lineTo(W + 20, mid + d * 400); g.closePath(); g.clip();
        g.translate(0, d * gap); R(g, -20, -260, W + 40, H + 520, black); body(d * off); g.restore();
      });
    }
    if (this.shards && t < 1.1) this.shards.forEach((s) => {
      g.save(); g.translate(s.cx + s.vx * t, s.cy + s.vy * t * 0.55 + 260 * t * t); g.rotate(s.w * t); g.globalAlpha = clamp(1.5 - t * 1.5, 0, 1);
      g.beginPath(); s.p.forEach((p, i) => { if (i) g.lineTo(p[0] - s.cx, p[1] - s.cy); else g.moveTo(p[0] - s.cx, p[1] - s.cy); }); g.closePath();
      g.save(); g.clip(); g.drawImage(s.src, -s.cx, -s.cy); g.restore();
      g.strokeStyle = '#dff6ff'; g.lineWidth = 1; g.stroke(); g.restore();
    });
    drawColdPulse(g, this.pulse * 0.6);
  },
};
