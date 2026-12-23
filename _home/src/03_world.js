/* 3. The road. Where everything stands, from the first cactus to the campfire. Distances are in stops: 2.5 is half way from stop 2 to stop 3. */
const STOPS = 10;
// what lies in the distance and what is underfoot at each stop
const FAR = ['mesa', 'alps', 'mesa', 'mesa', 'woods', 'farm', 'mesa', 'mesa', 'mesa', 'mesa'];
const MID = ['dune', 'pines', 'dune', 'dune', '', '', 'dune', 'dune', 'dune', 'dune'];
const TALL = { trailer: 178, drivein: 178, yard: 196, meter: 168, board: 200, site: 196 };        // on a short screen these step closer so their tops stay in view
const FOOT = { mesa: 20, alps: 14, woods: 24, farm: 22, dune: 37, pines: 27 };      // how far each strip reaches behind the ground
const SOIL = [[-9, 'sand'], [.485, 'snow'], [1.5, 'sand'], [3.5, 'forest'], [4.5, 'grass'], [5.5, 'sand'], [99]];
// the big scene at each stop
const SCENE = { 2: 'trailer', 3: 'drivein', 5: 'yard', 6: 'meter', 7: 'board', 8: 'site', 9: 'camp' };
// [where, what, how far behind the path in art pixels (below 0 = in front of him), 1 = only where there is room]
const THINGS = [
  [-.50, 'joshua', 36], [-.40, 'sage1', 12], [-.31, 'sag1', 34], [-.22, 'prickly', 16], [-.12, 'sage2', 38], [-.36, 'rock2', 4], [.09, 'agave', 32], [.215, 'signpost', 14], [.26, 'rock1', 30], [.35, 'sag3', 38], [.30, 'barrel', 3], [.41, 'sage1', 12], [.15, 'skull', -9], [.47, 'dead', 28],
  [.54, 'rock2', 10], [.57, 'snowrock', 26], [.61, 'pine3', 36], [.66, 'pine1', 40], [.69, 'fence', 12], [.76, 'pine2', 30], [.925, 'lamp', 14], [1.13, 'snowman', 20], [1.22, 'pine2', 42], [1.30, 'krampus', 9], [1.36, 'pine1', 38], [1.41, 'snowrock', 8], [1.44, 'pine4', 42], [1.50, 'pine3', 24],
  [1.56, 'rock2', 8], [1.60, 'dead', 32], [1.66, 'sage1', 10], [1.71, 'sag2', 38], [1.60, 'skull', -8], [2.42, 'sag1', 40], [2.36, 'rock1', 22], [2.47, 'sage2', 6], [2.55, 'joshua', 34], [2.60, 'agave', 6], [2.67, 'prickly', 16], [2.73, 'sag2', 36],
  [3.33, 'rock2', 10], [3.40, 'sage1', 14], [3.45, 'sag2', 36], [3.54, 'oak2', 38], [3.57, 'bush', 12], [3.64, 'birch2', 26], [3.70, 'log', 4], [3.77, 'oak1', 42], [3.72, 'f_mushrooms', 22], [3.62, 'f_porcini', 5], [3.50, 'f_wood_blewit', 14],
  [3.89, 'birch1', 34], [3.945, 'f_herb_ramps', 22, 1], [4.07, 'f_mushrooms', 18], [4.12, 'log', 9, 1], [4.01, 'f_chanterelle', 4, 1], [4.19, 'f_morel', 3], [4.16, 'birch2', 34], [4.29, 'f_forest_friend', 9], [4.26, 'oak2', 42], [4.385, 'f_char_mushling', 14], [4.36, 'birch1', 32], [4.47, 'f_reishi', 6], [4.45, 'stump', 16, 1], [4.54, 'f_lions_mane', 8, 1], [4.62, 'f_fruit_black_raspberry', 6],
  [4.50, 'oak1', 40], [4.56, 'bush', 14], [4.66, 'oak2', 38], [4.70, 'bush', 6], [5.40, 'oak1', 40], [5.44, 'bush', 10], [5.51, 'birch2', 32],
  [5.58, 'sage2', 10], [5.64, 'rock2', 14], [5.68, 'pole', 42], [5.76, 'sag2', 34], [5.96, 'pole', 42], [6.33, 'sage1', 8], [6.40, 'sag3', 36], [6.27, 'pole', 42], [6.56, 'pole', 42], [6.55, 'prickly', 14], [6.62, 'skull', -9], [6.66, 'rock1', 26], [6.75, 'sage2', 6],
  [7.32, 'agave', 6], [7.39, 'joshua', 36], [7.48, 'rock2', 12], [7.55, 'sag1', 38], [7.60, 'barrel', 4], [7.66, 'sage1', 14], [7.72, 'dead', 30], [8.33, 'sage2', 8], [8.40, 'sag2', 38], [8.48, 'rock1', 26], [8.55, 'prickly', 10], [8.62, 'sag3', 40], [8.70, 'agave', 4], [9.36, 'sag1', 38], [9.44, 'rock2', 10], [9.30, 'sage1', 34], [9.55, 'joshua', 34]
];
// dark shapes close to the eye, on a faster layer
const CLOSE = [[-.55, 'rock1'], [-.1, 'sage1'], [.42, 'prickly'], [.8, 'snowrock'], [1.25, 'pine3'], [1.7, 'rock1'], [2.2, 'sage1'], [2.7, 'agave'], [3.2, 'rock2'], [3.7, 'bush'], [4.15, 'f_herb_wild_garlic'], [4.45, 'bush'], [5.0, 'bush'], [5.7, 'sage1'], [6.2, 'rock1'], [6.8, 'prickly'], [7.3, 'sage1'], [7.9, 'rock2'], [8.5, 'agave'], [9.1, 'rock1'], [9.5, 'sage1']];

const wrap = (n, k) => ((n % k) + k) % k;
const World = {
  gap: 560, path: 190, back: 144, cap: 230, lead: .27, since: {}, 
  layout(w, h, capTop) {                // capTop = where the words begin
    V.w = w; V.h = h; this.gap = Math.round(clamp(w * 1.16, 330, 800)); this.path = Math.round(capTop - (h < 300 ? 13 : 17)); this.back = this.path - 46; this.cap = capTop;
    this.lead = w < 240 ? .25 : .27; const thin = w < 240, side = n => thin ? { trailer: 12, drivein: 2, yard: 24, meter: 34, board: 4, site: 20, camp: 4 }[n] : Math.round(Math.min(n === 'camp' ? 24 : 58, w * (n === 'camp' ? .05 : .115)));
    this.off = Math.round(376 - .45 * w - 16);          // puts the gap between the mesas, and so the sun, right behind him at the start
    // on a short screen the tall cacti stand closer too
    this.poles = THINGS.filter(t => t[1] === 'pole').map(t => t[0] * this.gap);
    this.list = THINGS.filter(t => !t[3] || w > 300).map(t => ({ x: Math.round(t[0] * this.gap), n: t[1], d: /^(sag\d|joshua)/.test(t[1]) ? clamp(this.path - MAP.k[t[1]][5] - 5, Math.min(6, t[2]), t[2]) : t[2] })).concat(Object.entries(SCENE).map(([i, n]) => ({ x: Math.round(i * this.gap + side(n)), n, d: n === 'trailer' || n === 'camp' ? 30.5 : 31, scene: +i }))).sort((a, b) => b.d - a.d);
  },
  // the distant hills change by sinking out of sight and rising again
  layer(names, s) { const i = Math.min(Math.floor(s), STOPS - 2), f = s - i, a = names[i], b = names[i + 1]; return a === b ? [a, 1] : f < .5 ? [a, 1 - step01(.22, .5, f)] : [b, step01(.5, .78, f)]; },
  walker(s) { return Math.round(V.w * (s < 1 ? mix(.5, this.lead, step01(0, .75, s)) : s > 8 ? mix(this.lead, V.w < 240 ? .46 : .49, step01(8.35, 9, s)) : this.lead)); },
  sprite(name, x, y, L, z = 0, f = 1) { const r = MAP.k[name]; if (r) Q.rect(x - r[4], y - r[5], r[2], r[3], r[0], r[1], r[2], r[3], L[0], L[1], L[2], z, f); },
  glow(name, x, y, g, c) { const r = MAP.l[name]; if (r && g > .01) Q.rect(x - r[4], y - r[5], r[2], r[3], r[0], r[1], r[2], r[3], g * (c ? c[0] : 1), g * (c ? c[1] : 1), g * (c ? c[2] : 1)); },
  dot(x, y, w, h, c, f = 1) { const r = MAP.k._px; Q.rect(Math.round(x), Math.round(y), w, h, r[0] + .5, r[1] + .5, .5, .5, c[0], c[1], c[2], 0, f); },
  draw(s, t) {
    const D = Day.now, cam = Math.round(s * this.gap - V.w / 2), L = D.light, y0 = this.back; this.cam = cam;
    // sky
    Q.whole('sky', u => {
      gl.uniform2f(u.V, V.w, V.h); gl.uniform1f(u.y0, y0 + 4); gl.uniform1f(u.tm, t); gl.uniform1f(u.stars, D.stars); gl.uniform1f(u.milk, D.milk); gl.uniform1f(u.sx, -Math.floor(cam * .02));
      D.sky.forEach((c, i) => gl.uniform3fv(u['S' + i], c)); gl.uniform3fv(u.sunC, D.sunC); gl.uniform3fv(u.glowC, D.glow);
      gl.uniform4f(u.sun, Math.round(V.w * D.sun[0] + 14), Math.round(Math.max(18, y0 + D.sun[1])), D.sun[2], D.sun[3]); gl.uniform4f(u.moon, Math.round(V.w * (V.w < 240 ? .80 : .235)), Math.round(clamp(y0 * .17, 20, 60)), 12, D.moon);
    });
    if (!PIC.near || !PIC.far) return; const rise = n => ease(clamp((t - (this.since[n] = this.since[n] === undefined ? t : this.since[n])) / .7)), r0 = rise('far');
    // clouds
    const cl = (row, p, y, sp, f) => { const r = MAP.near[row]; Q.rect(0, Math.round(y), V.w, r[1], wrap(Math.floor(cam * p + t * sp), 1024), r[0], V.w, r[1], 1, 1, 1, f); };
    Q.use('cloud', PIC.near, false, u => { gl.uniform3fv(u.lo, D.cloud[0]); gl.uniform3fv(u.md, D.cloud[1]); gl.uniform3fv(u.hi, D.cloud[2]); });
    const ca = D.stars > .7 ? .6 : 1; cl('cloudB', .03, y0 * .10 - 26, 1.1, ca * .85); cl('cloudA', .06, y0 * .74 - 116, 2.2, ca); Q.flush();
    // distance
    Q.use('sprite', PIC.far, false);
    const strip = (nm, p, z, k, off = 0) => { let [n, up] = this.layer(nm, s); up *= r0; if (!n || up <= 0) return; const r = MAP.far[n], y = y0 + FOOT[n] - r[1] + Math.round((1 - up) * (r[1] + 6)); Q.rect(0, y, V.w, r[1], wrap(Math.floor(cam * p) + off, 1024), r[0], V.w, r[1], L[0] * k, L[1] * k, L[2] * k, z); };
    strip(FAR, .10, D.far, 1, this.off);
    // the Krampusnacht village, down in its valley
    if (PIC.village && s > .3 && s < 1.7) { const up = s < 1 ? step01(.42, .78, s) : 1 - step01(1.24, 1.56, s), P = PIC.village; if (up > 0) { Q.use('sprite', P, false); Q.rect(Math.round(V.w / 2 - P.w / 2 + (V.w < 240 ? 22 : 34) + (1 - s) * this.gap * .5), y0 + 34 - P.h + Math.round((1 - up) * (P.h - 20)), P.w, P.h, 0, 0, P.w, P.h, 1, 1, 1); Q.use('sprite', PIC.far, false); } }
    strip(MID, .30, D.far * .45, 1); Q.flush();
    // ground, with ragged seams where one kind meets the next
    Q.use('sprite', PIC.near, false); const gh = 120, g = this.gap;
    for (let i = 0; i < SOIL.length - 1; i++) {
      const a = SOIL[i][0] * g - cam, b = SOIL[i + 1][0] * g - cam; if (b < -60 || a > V.w + 60) continue; const r = MAP.near[SOIL[i][1]];
      const x0 = Math.max(0, Math.round(a) + 44), x1 = Math.min(V.w, Math.round(b) + 44); if (x1 > x0) Q.rect(x0, y0, x1 - x0, gh, wrap(cam + x0, 512), r[0], x1 - x0, gh, L[0], L[1], L[2], D.near);
      if (a > -60) for (let y = 0; y < gh; y += 3) { const n = Math.sin(y * .31) * 13 + Math.sin(y * .93 + 2) * 9 + Math.sin(y * 2.7) * 6, X = Math.round(a + n), w = Math.round(a) + 44 - X; if (w > 0) Q.rect(X, y0 + y, w, 3, wrap(cam + X, 512), r[0] + y, w, 3, L[0], L[1], L[2], D.near); }
    }
    Q.flush();
    if (!PIC.k) return;
    // everything that stands behind him, farthest first
    let kOn = false; const on = k => { if (k !== kOn) { Q.use('sprite', k ? PIC.k : PIC.l, !k); kOn = k; } };
    if (this.poles.length) {             // wires hang between the poles
      on(true); const c = [.05, .05, .09]; for (let i = 0; i < this.poles.length - 1; i++) for (const [dx, h] of [[-30, 144], [30, 144], [-24, 121], [24, 121]]) {
        const a = Math.round(this.poles[i]) + dx - cam, b = Math.round(this.poles[i + 1]) + dx - cam, x1 = Math.min(V.w, b); let x0 = Math.max(0, a); if (x1 <= x0) continue; const at = x => { const u = (x - a) / (b - a); return Math.round(44 * u * (1 - u)); };
        for (let x = x0 + 1, y = at(x0); x <= x1; x++) { const n = at(x); if (n !== y || x === x1) { this.dot(x0, this.path - 42 - h + y, x - x0, 1, c, .75); x0 = x; y = n; } }
      }
    }
    for (const o of this.list) {
      const x = o.x - cam; if (x < -200 || x > V.w + 200 || o.d < 0) continue; const y = this.path + (o.scene ? clamp((TALL[o.n] || 0) - this.path, 0, 22) : -o.d), z = D.near + o.d * .0009;
      on(true); this.sprite(o.n, x, y, L, z); if (o.scene || o.n === 'lamp' || o.n === 'krampus') { on(false); this.glow(o.n, x, y, D.lamps * (o.n === 'camp' ? .86 + .14 * Math.sin(t * 9) * Math.sin(t * 5.3) : 1)); }
      if (o.scene) Cast.at(o.scene, x, y, s, t, on);
    }
    Cast.walker(s, t, on);
    on(true); for (const o of this.list) { const x = o.x - cam; if (o.d < 0 && x > -80 && x < V.w + 80) this.sprite(o.n, x, this.path - o.d, L, 0); }
    Cast.weather(s, t, on);
    on(true); const cc = Math.round(s * g * 1.42 - V.w / 2); for (const [p, n] of CLOSE) { const x = Math.round(p * g * 1.42) - cc; if (x > -110 && x < V.w + 110) this.sprite(n, x, this.path + 50, [L[0] * .16, L[1] * .13, L[2] * .2], 0); }
    Q.flush();
  }
};
