// ---------------------------------------------------------------------------
// Lights out. Levels with dark: true are black except for a pool of light around
// him and a torch beam ahead. Clues, checkpoints and the exit glow by themselves;
// whatever else is out there shows only its eyes until the beam finds it.
// ---------------------------------------------------------------------------
const DARK_AMBIENT = '#0c1020', TORCH_L = 172, TORCH_H = 150, TORCH_HALF = 0.36;       // beam size in light pixels (2 screen px each)
let TORCH_SPR = null, TORCH_AIR = null;
function torchSprite(air) {                                 // air: the faint visible beam itself; otherwise the light it throws
  if (air ? TORCH_AIR : TORCH_SPR) return air ? TORCH_AIR : TORCH_SPR;
  const c = makeCanvas(TORCH_L, TORCH_H), g = c.getContext('2d'), im = g.createImageData(TORCH_L, TORCH_H), d = im.data, steps = air ? 5 : 8;
  for (let y = 0; y < TORCH_H; y++) for (let x = 0; x < TORCH_L; x++) {
    const dx = x + 2, dy = y + 0.5 - TORCH_H / 2, r = Math.sqrt(dx * dx + dy * dy) / TORCH_L, a = Math.abs(Math.atan2(dy, dx)) / TORCH_HALF;
    if (r >= 1 || a >= 1) continue;
    const side = 1 - a * a, f = (air ? 0.5 * Math.pow(1 - r, 1.4) * side : Math.pow(1 - r, 0.72) * (0.35 + 0.65 * side) * Math.min(1, (1 - a) * 5)) * steps;
    const b = Math.floor(f), up = (f - b) * 16 > LDITHER[(x & 3) + ((y & 3) << 2)] ? 1 : 0, i = (y * TORCH_L + x) * 4;
    d[i] = 255; d[i + 1] = air ? 226 : 240; d[i + 2] = air ? 168 : 206; d[i + 3] = Math.round(Math.min(1, (b + up) / steps) * 255);
  }
  g.putImageData(im, 0, 0);
  if (air) TORCH_AIR = c; else TORCH_SPR = c;
  return c;
}
// Where the torch is and which way it points. A.tilt follows his jump, so the beam swings with him.
const TORCH = { x: 0, y: 0, d: 1, a: 0, on: 1 };
function aimTorch(st, A, cam, t, dt) {
  const p = st.p, want = p.ground ? Math.sin(A.stride * 0.8) * (Math.abs(p.vx) > 10 ? 0.035 : 0) : clamp(p.vy / 900, -0.24, 0.34);
  A.tilt = (A.tilt || 0) + (want - (A.tilt || 0)) * Math.min(1, dt * 9);
  TORCH.x = p.x * S - cam + p.face * 9; TORCH.y = p.y * S - 31; TORCH.d = p.face; TORCH.a = A.tilt;
  TORCH.on = REDUCED ? 1 : (hash01(Math.floor(t * 17)) < 0.035 ? 0.55 : 1);
  if (p.dead > 0) TORCH.on *= Math.max(0, 1 - A.dead * 3);
}
function lightTorch() {
  const g = Light.g, q = TORCH;
  if (q.on <= 0) return;
  g.save();
  g.translate(Math.round(q.x / 2), Math.round(q.y / 2)); g.scale(q.d, 1); g.rotate(q.a);
  g.globalAlpha = q.on; g.drawImage(torchSprite(false), -2, -TORCH_H / 2); g.globalAlpha = q.on * 0.45; g.drawImage(torchSprite(false), -2, -TORCH_H / 2);
  g.restore();
}
function inBeam(x, y) {                                     // 0..1: how much of the beam falls on a point on the screen
  const q = TORCH, dx = (x - q.x) * q.d, dy = y - q.y;
  if (dx < 4 || dx > TORCH_L * 2) return 0;
  const a = Math.abs(Math.atan2(dy, dx) - q.a) / TORCH_HALF;
  return a >= 1 ? 0 : (1 - a) * (1 - dx / (TORCH_L * 2)) * q.on;
}
// After the light: the beam in the air, dust that drifts through it, and the eyes.
function drawTorchAir(g, cam, t) {
  const q = TORCH;
  if (q.on <= 0) return;
  g.save();
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.3 * q.on;
  g.translate(Math.round(q.x), Math.round(q.y)); g.scale(q.d * 2, 2); g.rotate(q.a); g.drawImage(torchSprite(true), -2, -TORCH_H / 2);
  g.restore();
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const h = hash01(i + 2000), h2 = hash01(i + 2100), x = mod(h * 760 + t * (3 + h2 * 9) - cam * (0.75 + h2 * 0.5), W + 8) - 4, y = 84 + h2 * 176 + Math.sin(t * (0.5 + h) + i * 1.7) * 9;
    const b = inBeam(x, y);
    if (b < 0.06) continue;
    g.globalAlpha = Math.min(0.9, b * 1.7); R(g, Math.round(x), Math.round(y), h > 0.72 ? 2 : 1, h > 0.72 ? 2 : 1, '#ffe9bd');
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function drawEyes(g, st, cam, t, skins) {
  for (let i = 0; i < st.ents.length; i++) {
    const e = st.ents[i], x = Math.round(e.x * S - cam), y = Math.round(e.y * S), L = ENEMY_LOOK[(skins && skins[e.type]) || e.type];
    if (!L || !onScreen(x, 20) || mod(t * 0.7 + i * 0.37, 3) < 0.07) continue;          // now and then, a blink
    const f = e.dir < 0 ? -1 : 1;
    for (let k = 0; k < L.eyes.length; k++) {
      const q = L.eyes[k], ex = f > 0 ? x + q[0] : x - q[0] - q[2], ey = y + q[1];
      R(g, ex, ey, q[2], q[3], L.col);
      if (k === 0) glow(g, x + f * (L.eyes.length > 1 ? (q[0] + L.eyes[1][0] + q[2]) / 2 : q[0] + q[2] / 2), ey + 1, 13, L.col, 0.5);
    }
  }
}
// Sparks and embers light themselves: drawn again over the dark.
function fxGlow(g, cam) {
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < FX.list.length; i++) {
    const p = FX.list[i], x = Math.round(p.x - cam), k = p.t / p.l;
    if (!p.add && !p.ring || x < -4 || x > W + 4) continue;
    g.globalAlpha = k > 0.7 ? 0.5 : 1;
    if (p.ring) { const r = p.s + k * p.ring; g.globalAlpha = (1 - k) * 0.7; g.strokeStyle = p.c; g.lineWidth = 2; g.beginPath(); g.ellipse(x, Math.round(p.y), r, r * 0.72, 0, 0, 6.2832); g.stroke(); } else R(g, x, Math.round(p.y), p.s, p.s, p.c);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
