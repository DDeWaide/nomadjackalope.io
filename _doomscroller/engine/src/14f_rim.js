// ---------------------------------------------------------------------------
// Separation: what keeps him, the enemies, the ledges and the dangers readable against a dark set, on a small phone
// too. A thin line of cool light on the lit side of whoever moves, a pool of shade behind them, and a faint glimmer
// on every edge one can stand on, fall off or be hurt by. All but the shade is drawn after the light, so it holds
// where no lamp reaches.
//   rim:    colour and strength of the light on him and the enemies
//   halo:   how much the set right behind them is darkened
//   edge:   colour and strength on the ground and the ledges
//   danger: colour and strength on spikes and wire
// ---------------------------------------------------------------------------
const SEP = {
  moon: { rim: ['#d3e4ff', 0.95], halo: 0.62, edge: ['#dfe9ff', 0.5], danger: ['#cfe6ff', 0.7] },
  closed: { rim: ['#b4cff6', 0.8], halo: 0.45, edge: ['#a9c4ee', 0.36], danger: ['#dcefff', 0.85] },
  servers: { rim: ['#9adcff', 0.85], halo: 0.5, edge: ['#6cc3ea', 0.42], danger: ['#8fe6ff', 0.85] },
  watch: { rim: ['#ffd9ec', 0.86], halo: 0.56, edge: ['#ecd6e4', 0.36], danger: ['#fff0fa', 0.85] },
  gate: { rim: ['#bcd6ff', 0.72], halo: 0.42, edge: ['#ffd694', 0.34], danger: ['#ffb09c', 0.85] },
  market: { rim: ['#b9ecf8', 0.74], halo: 0.44, edge: ['#9fe2f0', 0.34], danger: ['#e6fbff', 0.8] },
  any: { rim: ['#cfdcff', 0.34], halo: 0.24, edge: null, danger: null },
};
const VAN_EDGE = { lab: '#a4ffc8', servers: '#7fe4ff', closed: '#d3e8ff', street: '#d3e8ff', moon: '#dfe9ff', market: '#e4f6fb', testlab: '#ffe0a0' };        // the lit edge of a block that will not last
function sepOf(name) { return SEP[name] || SEP.any; }

// The rim itself: the sheet's silhouette, moved one pixel up and to the side the light comes from, minus the sheet.
// side: -1 lit from the left, 1 from the right, 0 a line all the way round.
const RIMS = {};
function rimSheet(name, col, side) {
  const key = name + col + side;
  if (RIMS[key]) return RIMS[key];
  const im = Assets.img(name), f = Assets.flat(name, col);
  if (!im || !f) return null;
  const c = makeCanvas(im.width, im.height), g = c.getContext('2d');
  if (side) { g.drawImage(f, side, 0); g.drawImage(f, 0, -1); g.drawImage(f, side, -1); }
  else { g.drawImage(f, -1, 0); g.drawImage(f, 1, 0); g.drawImage(f, 0, -1); g.drawImage(f, 0, 1); }
  g.globalCompositeOperation = 'destination-out'; g.drawImage(im, 0, 0);
  if (col !== '#ffffff') { f.width = f.height = 1; delete Assets.tint[name + col]; }          // only needed for this: phones are short of canvas memory
  RIMS[key] = c;
  return c;
}
const RO = { flip: false, sx: 1, sy: 1, rot: 0, a: 1 };
function drawRim(g, name, anim, t, x, y, o, col, a, side) {   // the same picture as drawSpr would show, only its lit edge
  const m = Assets.meta(name), im = m && m.anims && rimSheet(name, col, o.flip ? -side : side);
  if (!im) return;
  const f = animFrame(m, anim, t, o.frame), cw = m.cell[0], ch = m.cell[1], cols = m.cols || 1;
  RO.flip = o.flip; RO.sx = o.sx; RO.sy = o.sy; RO.rot = o.rot; RO.a = a;
  blitCell(g, name, im, (f % cols) * cw, Math.floor(f / cols) * ch, cw, ch, m.anchor[0], m.anchor[1], x, y, RO);
}

// The shade behind a figure: a soft dithered pool, drawn just before the figure.
function drawHalo(g, x, y, r, a) {
  const c = shade('halo' + r, r * 2, r * 2, '#04050b', (u, v) => Math.pow(Math.max(0, 1 - Math.hypot(u * 2 - 1, v * 2 - 1)), 0.8));
  const ga = g.globalAlpha;
  g.globalAlpha = ga * a; g.drawImage(c, Math.round(x - r), Math.round(y - r)); g.globalAlpha = ga;
}
function haloFigures(g, st, cam, sep) {
  if (!sep.halo) return;
  for (let i = 0; i < st.ents.length; i++) { const e = st.ents[i], x = e.x * S - cam; if (onScreen(x, 40)) drawHalo(g, x, e.y * S - e.h, e.h > 14 ? 38 : 28, sep.halo); }
  if (st.p.dead <= 0) drawHalo(g, st.p.x * S - cam, st.p.y * S - 24, 38, sep.halo * 0.8);
}
function rimFigures(g, st, A, cam, t, sep, skins, dark) {
  const p = st.p, col = sep.rim[0], a = sep.rim[1];
  for (let i = 0; i < st.ents.length; i++) {
    const e = st.ents[i], x = Math.round(e.x * S - cam);
    if (!onScreen(x, 60) || (e.life > 0 && e.life < 1.2)) continue;
    const q = enemyPose(e, i, st, t), n = enemyArt(e, skins);
    if (!q.flash) drawRim(g, n, ENEMY_AT.anim, ENEMY_AT.t, x, Math.round(e.y * S) + ENEMY_AT.dy, q, col, a, dark && p.x > e.x ? 1 : -1);        // in the dark they are lit from where he stands
  }
  if (A.hide || p.dead > 0 || !hasSheet(heroArt())) return;
  const h = heroPose(st, A), o = HO, x = Math.round(p.x * S - cam + (A.ox || 0)), y = Math.round(p.y * S + A.dy + (A.oy || 0));
  o.flip = p.face < 0; o.frame = h.frame; o.rot = 0;                              // sx, sy are still those drawHero used
  if (p.inv > 0 && A.hit > 0.09) drawRim(g, heroArt(), h.anim, h.t, x, y, o, '#ffffff', ((t * 15) | 0) % 2 ? 0.95 : 0.4, 0);          // cannot be hurt just now: a white line all round
  else if (p.frenzy <= 0) drawRim(g, heroArt(), h.anim, h.t, x, y, o, col, a, dark ? -p.face : -1);
}

// ---- edges ------------------------------------------------------------------------------
// Every run of ground or ledge he can stand on: [x0, x1, y, ledge, open on the left, open on the right], in world px.
function walkEdges(lv) {
  const out = [], at = (x, y) => (x < 0 || x >= lv.w ? T_SOLID : (y < 0 || y >= lv.h ? T_EMPTY : lv.tiles[y * lv.w + x]));
  const top = (x, y) => (at(x, y) === T_SOLID && at(x, y - 1) !== T_SOLID ? 1 : (at(x, y) === T_ONEWAY ? 2 : 0));
  for (let y = 1; y < lv.h; y++) for (let x = 0; x < lv.w;) {
    const k = top(x, y);
    if (!k) { x++; continue; }
    const a = x;
    while (x < lv.w && top(x, y) === k) x++;
    out.push([a * TPX, x * TPX, y * TPX, k === 2, at(a - 1, y) !== T_SOLID, at(x, y) !== T_SOLID]);
  }
  return out;
}
// Columns of the level whose danger lies at or under the floor: a pit, a sunken pool, a block that falls away.
function lowDanger(lv) {
  const out = new Uint8Array(lv.w);
  for (let x = 0; x < lv.w; x++) {
    if (lv.tiles[GROUND_ROW * lv.w + x] !== T_SOLID) out[x] = 1;
    for (let y = GROUND_ROW - 1; y < lv.h; y++) if (lv.tiles[y * lv.w + x] === T_VANISH) out[x] = 2;
  }
  return out;
}
function edgeTex(col) {                                    // 256 px of a worn, broken line, two rows deep
  const key = 'edge' + col;
  if (RIMS[key]) return RIMS[key];
  const c = makeCanvas(256, 2), g = c.getContext('2d');
  for (let x = 0; x < 256; x++) {
    const h = hash01(x * 7 + 3), slow = 0.62 + 0.38 * Math.sin(x * 0.0491 * 2) * Math.sin(x * 0.0245 * 6);
    if (h < 0.09) continue;
    g.globalAlpha = clamp(slow + (h - 0.5) * 0.3, 0.2, 1); R(g, x, 0, 1, 1, col); g.globalAlpha *= 0.35; R(g, x, 1, 1, 1, col);
  }
  RIMS[key] = c;
  return c;
}
function edgeLine(g, tex, x0, x1, y, cam) {
  let x = Math.max(-1, x0), end = Math.min(W + 1, x1);
  while (x < end) { const s = mod(Math.round(x + cam), 256), w = Math.min(256 - s, end - x); g.drawImage(tex, s, 0, w, 2, x, y, w, 2); x += w; }
}
function drawEdges(g, V, st, lv, cam, t, sep) {
  if (sep.edge) {
    const col = sep.edge[0], a = sep.edge[1], tex = edgeTex(col);
    for (let i = 0; i < V.edges.length; i++) {
      const e = V.edges[i], x0 = Math.round(e[0] - cam), x1 = Math.round(e[1] - cam), y = e[2];
      if (x1 < -4 || x0 > W + 4) continue;
      g.globalAlpha = e[3] ? Math.min(1, a * 1.9) : a; edgeLine(g, tex, x0, x1, y, cam);
      for (let k = 0; k < 2; k++) {                         // where the ground ends: a bright lip that runs a little way down
        if (!e[4 + k]) continue;
        const x = k ? x1 : x0, d = k ? -1 : 1;
        for (let q = 0; q < 6; q++) {
          g.globalAlpha = Math.min(1, a * 2.3) * (1 - q / 6);
          R(g, d > 0 ? x + q * 5 : x - q * 5 - 5, y, 5, 1, col);
          if (!e[3]) R(g, d > 0 ? x : x - 1, y + q * 6, 1, 6, col);
        }
      }
    }
    g.globalAlpha = 1;
  }
  if (sep.danger) {                                         // a glint that wanders along the spikes, and never quite goes out
    const rim = V.tiles && rimSheet(V.tilesName, sep.danger[0], -1), fr = Math.floor(t * 7);
    if (rim) for (let i = 0; i < V.haz.length; i++) {
      const q = V.haz[i], x = q[0] * TPX - cam;
      if (x < -TPX || x > W) continue;
      const k = Math.max(0, Math.sin((REDUCED ? 0 : t * 2.6) - q[0] * 0.8));
      g.globalAlpha = sep.danger[1] * (0.42 + 0.58 * k * k * k); g.drawImage(rim, ((fr + q[0]) & 3) * 32, 176, 31, 48, x, q[1] * TPX - 16, 31, 48);          // 31: the last column belongs to the next frame
    }
    g.globalAlpha = 1;
  }
  const vc = VAN_EDGE[V.name] || '#dfe9ff';
  for (let i = 0; i < V.van.length; i++) {                  // blocks that will not last: a lit edge, amber as soon as they give way
    const q = V.van[i], x = Math.round(q[0] * TPX - cam), y = q[1] * TPX;
    if (x < -TPX || x > W) continue;
    const v = st.van[q[1] * lv.w + q[0]];
    if (v && v.ph !== 1) continue;
    const c = v ? (((t * 18) | 0) % 2 ? '#ffffff' : '#ffb347') : vc;
    g.globalAlpha = v ? 0.95 : 0.8; R(g, x + 3, y, 26, 1, c); g.globalAlpha *= 0.55; R(g, x + 2, y + 1, 1, 9, c); R(g, x + 29, y + 1, 1, 9, c); R(g, x + 3, y + 1, 26, 1, c);
  }
  g.globalAlpha = 1;
}
function freeRims() { for (const k in RIMS) { RIMS[k].width = RIMS[k].height = 1; delete RIMS[k]; } }     // phones keep canvas memory otherwise
