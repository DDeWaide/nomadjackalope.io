// ---------------------------------------------------------------------------
// Theme: the room before the last door. Brushed steel, gold trim, one orchid,
// an umbrella stand for a place with no weather. The door itself is painted
// here too: its disc, its bolts, its one eye with steel lids, its lit panel.
// The room is invented. The fight is in 08d_door_sim.js and 16i_boss_door.js.
// ---------------------------------------------------------------------------
const VAULT_X = 325, VAULT_Y = 136, VAULT_R = 97;                 // the round opening, screen px
const VAULT_LED = [118, 62];                                      // middle of the lit plate
const VAULT_PORT = [176, 122];                                    // middle of the porthole

THEMES.vault = {
  assets: ['arena_vault', 'tiles_vault', 'boss_door', 'scene_basement'],
  layers: [], front: [], props: [], weather: null, surface: 'tile', arena: 'arena_vault',
  get ambient() { const D = vaultView(); return D.off > 0.01 ? vaultMix([180, 179, 204], [52, 52, 84], D.off) : '#b4b3cc'; },          // when the door dies the room goes dark
  lights(cam, t) {                                                // for the light buffer, screen px
    const D = vaultView(), k = 1 - 0.85 * D.off;
    [[40, 0.7], [110, 0.7], [180, 0.7], [262, 0.45], [329, 0.5], [401, 0.45]].forEach((q) => Light.point(q[0], 40, 120, '#ffdca0', q[1] * k));
    Light.point(37, 100, 120, '#ffc873', 0.75 * k);
    if (D.warm > 0) { Light.point(VAULT_X, 170, 330, '#ffb866', D.warm); Light.point(VAULT_X - 40, 214, 230, '#ffa850', 0.9 * D.warm); Light.point(VAULT_X - 10, 200, 120, '#ffe0b0', 0.7 * D.warm); if (G.scene && G.scene.st) Light.point(G.scene.st.p.x * S + 26, G.scene.st.p.y * S - 34, 80, '#ffb050', 1.1 * D.warm); }
    if (D.off > 0 && D.led) Light.point(VAULT_LED[0], VAULT_LED[1] + 40, 170, '#ffb347', 0.55 * D.off);
  },
  back(g, cam, t) { drawVaultBack(g, -cam, shakeY(), t); },
  frontFx(g, cam, t) { if (typeof drawVaultFront === 'function') drawVaultFront(g, cam, t); },
};
// What the scene knows about the door's looks. Without a fight going on it is simply shut and awake.
const VAULT_REST = { lid: 0.6, slant: 0, gx: -4, gy: 3, ir: 14, col: '#5fe3ff', spin: 0, jam: 0, led: '', ledT: 0, bolts: 0, boltT: 9, roll: 0, open: 0, off: 0, warm: 0, port: 0, crack: 0, red: 0, dead: 0, shake: 0, lit: 1 };
function vaultMix(a, b, k) { let s = '#'; for (let i = 0; i < 3; i++) s += ('0' + Math.round(lerp(a[i], b[i], k)).toString(16)).slice(-2); return s; }
function vaultView() { return (G.scene && G.scene.D) || VAULT_REST; }

// ---- the eye ---------------------------------------------------------------------
// One iris per colour, radius and quarter turn of its blades, made on first use, so it can look round, narrow and spin in crisp pixels.
const IRIS = {};
function irisSprite(col, r, f) {
  const key = col + r + '/' + f;
  if (IRIS[key]) return IRIS[key];
  const n = r * 2 + 4, c = makeCanvas(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data, q = hexRgb(col);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x + 0.5 - n / 2, dy = y + 0.5 - n / 2, l = Math.sqrt(dx * dx + dy * dy), i = (y * n + x) * 4;
    if (l > r + 0.4) continue;
    let v, w = 0;
    if (l > r - 2.4) { v = 1; w = dy < 0 ? 0.45 : 0.1; }
    else if (l > r - 3.6) v = 0.1;
    else if (l > r * 0.52) { const b = mod(Math.atan2(dy, dx) / 6.2832 * 11 + f / 4 + l * 0.03, 1); v = b < 0.16 ? 0.04 : 0.14 + 0.34 * b * (l / r); }
    else if (l > r * 0.52 - 1.3) { v = 0.8; w = 0.2; }
    else v = 0.03;
    for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, q[k] * v + 255 * w * v);
    d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  IRIS[key] = c;
  return c;
}
let VAULT_EYE = null, VAULT_DISC = null;                          // the eye is put together on a small canvas and cut round there: no clipping on the big one
function vaultDisc(r) {                                           // a round stencil
  const c = makeCanvas(r * 2, r * 2), g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  for (let y = 0; y < r * 2; y++) { const h = Math.sqrt(Math.max(0, r * r - (y + 0.5 - r) * (y + 0.5 - r))), w = Math.round(h); g.fillRect(r - w, y, w * 2, 1); }
  return c;
}
function drawVaultEye(g, x, y, rot, D, t) {
  drawPart(g, 'boss_door', 'eye', x, y, rot ? { rot: rot } : undefined);
  const n = 74, m = 37;
  if (!VAULT_EYE) { VAULT_EYE = makeCanvas(n, n); VAULT_DISC = vaultDisc(m); }
  const e = VAULT_EYE.getContext('2d'), wob = D.jam && !REDUCED ? Math.round(Math.sin(t * 47)) : 0, ix = Math.round(m + D.gx) + wob, iy = Math.round(m + D.gy), r = clamp(Math.round(D.ir), 5, 24);
  e.setTransform(1, 0, 0, 1, 0, 0); e.globalCompositeOperation = 'source-over'; e.globalAlpha = 1; e.clearRect(0, 0, n, n); drawPart(e, 'boss_door', 'eye', m, m, rot ? { rot: rot } : undefined);
  if (D.lit > 0.05) {
    const c = irisSprite(D.col, r, Math.floor(mod(D.spin, 1) * 4) & 3), h = Math.max(1, Math.round(c.height * D.lit));         // dying, it folds into a line like an old tube
    glow(e, ix, iy, r + 26, D.col, 0.45 * D.lit);
    e.drawImage(c, ix - (c.width >> 1), iy - (h >> 1), c.width, h);
    if (D.lit > 0.6) { R(e, ix - Math.round(r * 0.44), iy - Math.round(r * 0.5), 3, 3, '#ffffff'); R(e, ix + Math.round(r * 0.3), iy + Math.round(r * 0.34), 2, 1, '#cfe9ff'); }
    glow(e, ix, iy, Math.max(8, r * 0.7), D.col, 0.4 * D.lit);
  }
  e.globalAlpha = 0.5;                                            // the window's reflection lies on top of everything in the glass
  for (let i = 0; i < 7; i++) R(e, m - 27 + i, m - 17 - i * 2, 9 - i, 1, '#dfe9f5');
  e.globalAlpha = 1;
  if (D.crack) drawPart(e, 'boss_door', D.crack > 1 ? 'crack2' : 'crack1', m, m);
  // the lids: two steel plates that slide out of the ring
  const up = Math.round(D.lid * 38), low = Math.round(Math.min(1, D.lid * 1.12) * 38);
  if (!D.jam) drawPart(e, 'boss_door', 'lid_up', m, m - up + (D.lid < 0.1 ? 2 : 0), D.slant ? { rot: D.slant } : undefined);
  drawPart(e, 'boss_door', 'lid_low', m, m + low, D.slant ? { rot: -D.slant * 0.5 } : undefined);
  if (D.lid < 0.98 && !D.jam) { e.globalAlpha = 0.5; R(e, 0, m - up + 3, n, 3, '#05060c'); e.globalAlpha = 1; }        // the shadow the upper lid throws on the glass
  e.globalCompositeOperation = 'destination-in'; e.drawImage(VAULT_DISC, 0, 0);
  g.drawImage(VAULT_EYE, x - m, y - m);
  if (D.jam) {                                                    // sprung: one lid hangs from a last screw, a spring and two wires dangle
    const a = REDUCED ? 0.1 : 0.12 + Math.sin(t * 31) * 0.05 * D.jam + Math.sin(t * 5) * 0.05;
    drawPart(g, 'boss_door', 'lid_bad', x - 6, y - 38, { rot: a - 0.2 });
  }
}

// ---- the disc, its bolts, and what lies behind ---------------------------------------
function drawVaultDoor(g, D, t, ox, oy) {
  const roll = D.roll, x = VAULT_X + ox + Math.round(roll * 236) + (D.shake && !REDUCED ? Math.round(Math.sin(t * 61) * D.shake) : 0), y = VAULT_Y + oy, rot = roll * 236 / 105;
  drawPart(g, 'boss_door', 'door', x, y, rot ? { rot: rot } : undefined);
  const caps = (Assets.meta('boss_door') || {}).caps || [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < D.bolts && i < caps.length; i++) {          // a drawn bolt leaves a dark hole and sits a little closer to the hub
    const q = caps[VAULT_ORDER[i]], k = i === D.bolts - 1 ? clamp(D.boltT / 0.12, 0, 1) : 1, px = x + q[0] * c - q[1] * s, py = y + q[0] * s + q[1] * c, l = Math.hypot(q[0], q[1]), ux = (px - x) / l, uy = (py - y) / l;
    for (let r = 0; r < 19; r++) { const hw = Math.floor(Math.sqrt(Math.max(0, 90 - (r - 9) * (r - 9)))); R(g, Math.round(px - hw), Math.round(py - 9 + r), hw * 2, 1, r < 3 ? '#020308' : '#070a11'); }
    drawPart(g, 'boss_door', 'cap', px - ux * 10 * k, py - uy * 10 * k, { sx: 1 - 0.18 * k, sy: 1 - 0.18 * k, rot: rot });
  }
  drawVaultEye(g, x, y, rot, D, t);
}
const VAULT_ORDER = [0, 2, 4, 6, 8, 9, 7, 5, 3, 1];               // clockwise from the top
// Behind the door: his basement, a little cleaner than he remembers it.
function drawVaultInside(g, x, y, r, k, t) {
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.clip();
  R(g, x - r, y - r, r * 2, r * 2, '#05050a');
  g.globalAlpha = k; drawImg(g, 'scene_basement', x - VAULT_X, y - VAULT_Y); g.globalAlpha = 1;
  const ox = x - VAULT_X, oy = y - VAULT_Y, f = shaftFlick(t, 5, 0.06);
  glow(g, 392 + ox, 111 + oy, 60, '#ffb04a', 0.6 * k * f); glow(g, 350 + ox, 166 + oy, 44, '#ff4fd0', 0.4 * k * (0.9 + 0.1 * Math.sin(t * 1.7))); glow(g, 224 + ox, 158 + oy, 60, '#5fffe0', 0.4 * k * f);
  g.restore();
}
let VAULT_PC = null, VAULT_PD = null, VAULT_PK = -1;
function drawVaultBack(g, ox, oy, t) {
  const D = vaultView();
  if (D.roll > 0) {
    drawVaultInside(g, VAULT_X + ox, VAULT_Y + oy, VAULT_R, 0.35 + 0.5 * D.open, t);
    for (let i = 0; i < 12; i++) { g.globalAlpha = 0.5 * (1 - i / 12) * (1 - D.open * 0.5); g.strokeStyle = '#000000'; g.lineWidth = 2; g.beginPath(); g.arc(VAULT_X + ox, VAULT_Y + oy, VAULT_R - 1 - i * 1.6, 0, 6.2832); g.stroke(); }          // the thickness of the wall
    g.globalAlpha = 1;
  }
  // the porthole with its own small shutters
  const px = VAULT_PORT[0] + ox, py = VAULT_PORT[1] + oy;
  drawPart(g, 'boss_door', 'port', px, py);
  if (!VAULT_PC) { VAULT_PC = makeCanvas(40, 40); VAULT_PD = vaultDisc(20); }
  if (VAULT_PK !== Math.round(D.port * 21)) {                     // its shutters are painted again only when they move
    const q = VAULT_PC.getContext('2d'), o = VAULT_PK = Math.round(D.port * 21);
    q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, 40, 40);
    if (o > 1) { R(q, 0, 0, 40, 40, '#050c14'); glow(q, 20, 20, 26, '#3f9fc8', 0.55 * D.port); }
    drawPart(q, 'boss_door', 'lid_up', 20, 20 - o, { sx: 0.56, sy: 0.56 }); drawPart(q, 'boss_door', 'lid_low', 20, 20 + o, { sx: 0.56, sy: 0.56 });
    q.globalCompositeOperation = 'destination-in'; q.drawImage(VAULT_PD, 0, 0);
  }
  g.drawImage(VAULT_PC, px - 20, py - 20);
  const sh = G.scene && G.scene.st ? G.scene.st.shots : [];       // the light of a flying word falls on the wall behind it
  for (let i = 0; i < sh.length; i++) if (sh[i].type === 'bubble') glow(g, sh[i].x * S + ox, sh[i].y * S - 11 + oy, 60, '#ffb347', 0.3);
  drawVaultPanel(g, VAULT_LED[0] + ox, VAULT_LED[1] + oy, D, t);
  drawVaultDoor(g, D, t, ox, oy);
  if (D.off > 0) { g.globalAlpha = 0.62 * D.off * (1 - 0.6 * D.warm); R(g, 0, 0, W, H, '#04050c'); g.globalAlpha = 1; if (D.led) drawVaultPanel(g, VAULT_LED[0] + ox, VAULT_LED[1] + oy, D, t, true); if (D.roll > 0) drawVaultInsideGlow(g, ox, oy, D, t); }
  if (D.red > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = D.red * (REDUCED ? 0.07 : 0.05 + 0.06 * Math.max(0, Math.sin(t * 5.2))); R(g, 0, 0, W, H, '#ff2030'); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
}
// The warm light of the opening falls out over the mat and the floor.
function drawVaultInsideGlow(g, ox, oy, D, t) {
  const k = D.warm;
  if (D.roll > 0.02) { const cut = Math.min(1, D.roll * 1.6); g.save(); g.beginPath(); g.rect(0, 0, VAULT_X + ox - 105 + D.roll * 236, H); g.clip(); drawVaultInside(g, VAULT_X + ox, VAULT_Y + oy, VAULT_R, (0.35 + 0.5 * D.open) * cut, t); g.restore(); }
  g.globalCompositeOperation = 'lighter'; g.fillStyle = '#ffb860';
  glow(g, VAULT_X + ox, VAULT_Y + 60 + oy, 200, '#ff9a3a', 0.16 * k);
  g.globalCompositeOperation = 'lighter'; g.fillStyle = '#ffb860';
  for (let i = 0; i < 4; i++) { g.globalAlpha = 0.1 * k; g.beginPath(); g.moveTo(VAULT_X - 60 + i * 6 + ox, 232 + oy); g.lineTo(VAULT_X + 60 - i * 6 + ox, 232 + oy); g.lineTo(VAULT_X + 90 - i * 20 + ox, 268 + oy); g.lineTo(VAULT_X - 250 + i * 40 + ox, 268 + oy); g.closePath(); g.fill(); }
  for (let i = 0; i < 26; i++) { const h = hash01(i + 700), h2 = hash01(i + 760), x = VAULT_X - 130 + mod(h * 300 + t * (6 + h2 * 9), 300), y = 70 + h2 * 176 + Math.sin(t * 0.7 + i) * 8; g.globalAlpha = k * (0.2 + 0.4 * h); R(g, Math.round(x), Math.round(y), h > 0.7 ? 2 : 1, 1, '#ffe2b0'); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
// ---- the panel: amber letters on black glass; what does not fit runs through ---------------
let VAULT_LC = null, VAULT_LK = '';
function drawVaultPanel(g, x, y, D, t, lit) {
  if (!lit) drawPart(g, 'boss_door', 'panel', x, y);
  const s = D.led || '', x0 = x - 83, y0 = y - 9, w = 167, dead = D.dead && !s;
  if (dead || !s) return;
  const n = Math.min(s.length, Math.floor(D.ledT * 26)), col = D.red > 0.4 ? '#ff6a4a' : '#ffb347', key = s + n + col, tw = txtW(s, 'mono'), wide = tw > w - 6;
  if (!VAULT_LC) VAULT_LC = makeCanvas(w, 18);
  if (VAULT_LK !== key || wide) {
    const q = VAULT_LC.getContext('2d'); VAULT_LK = key; q.clearRect(0, 0, w, 18);
    txt(q, s, wide ? 4 - Math.round(Math.min(Math.max(0, D.ledT - 0.9) * 46, tw - w + 10)) : Math.round((w - tw) / 2), 3, 'mono', col, { n: n });
    q.globalAlpha = 0.22; for (let i = 0; i < 18; i += 2) R(q, 0, i, w, 1, '#000000'); q.globalAlpha = 1;
  }
  g.globalAlpha = REDUCED ? 1 : 0.86 + 0.14 * hash01(Math.floor(t * 20)); g.drawImage(VAULT_LC, x0, y0); g.globalAlpha = 1;
  glow(g, x, y, 60, col, 0.13); if (lit) glow(g, x, y, 130, col, 0.2);
}
