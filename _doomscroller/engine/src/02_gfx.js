// ---------------------------------------------------------------------------
// Drawing: pictures, sprites, panels and key prompts, the light buffer, glow,
// particles and weather. Everything is in screen pixels on the 480x320 canvas.
// ---------------------------------------------------------------------------
function drawImg(g, name, x, y, o) {
  const im = Assets.img(name);
  if (!im) return false;
  const q = o || {}, s = q.src, w = q.w || (s ? s[2] : im.width), h = q.h || (s ? s[3] : im.height);
  const ga = g.globalAlpha;
  if (q.a !== undefined) g.globalAlpha = ga * q.a;
  x = Math.round(x); y = Math.round(y);
  if (q.flip) { g.save(); g.translate(x + w, y); g.scale(-1, 1); x = 0; y = 0; }
  if (s) g.drawImage(im, s[0], s[1], s[2], s[3], x, y, w, h); else g.drawImage(im, x, y, w, h);
  if (q.flip) g.restore();
  g.globalAlpha = ga;
  return true;
}
// One rectangle of a sheet, placed by its anchor, with optional flip, squash, spin, flash or silhouette.
function blitCell(g, name, im, sx, sy, w, h, ax, ay, x, y, q) {
  const ga = g.globalAlpha;
  if (q.a !== undefined) g.globalAlpha = ga * q.a;
  const src = q.flash ? (Assets.flat(name, '#ffffff') || im) : (q.sil ? (Assets.flat(name, q.sil) || im) : im);
  x = Math.round(x); y = Math.round(y);
  if (q.flip || q.sx || q.sy || q.rot) {
    g.save(); g.translate(x, y);
    if (q.rot) g.rotate(q.rot);
    g.scale((q.flip ? -1 : 1) * (q.sx || 1), q.sy || 1);
    g.drawImage(src, sx, sy, w, h, -ax, -ay, w, h);
    g.restore();
  } else g.drawImage(src, sx, sy, w, h, x - ax, y - ay, w, h);
  g.globalAlpha = ga;
}
const NO_OPTS = {};
function drawPart(g, name, part, x, y, o) {
  const im = Assets.img(name), m = Assets.meta(name), p = m && m.parts && m.parts[part];
  if (!im || !p) return false;
  blitCell(g, name, im, p[0], p[1], p[2], p[3], p.length > 4 ? p[4] : p[2] >> 1, p.length > 5 ? p[5] : p[3], x, y, o || NO_OPTS);
  return true;
}
function partSize(name, part) { const m = Assets.meta(name), p = m && m.parts && m.parts[part]; return p ? [p[2], p[3]] : [0, 0]; }
function animFrame(m, anim, t, frame) {
  const a = m.anims[anim] || m.anims.idle || m.anims[Object.keys(m.anims)[0]];
  let i = frame !== undefined ? frame : Math.floor(Math.max(0, t) * (a.fps || 8));
  i = a.loop === false ? Math.min(i, a.f.length - 1) : i % a.f.length;
  return a.f[i];
}
function drawSpr(g, name, anim, t, x, y, o) {
  const im = Assets.img(name), m = Assets.meta(name);
  if (!im || !m || !m.anims) return false;
  const q = o || NO_OPTS, f = animFrame(m, anim, t, q.frame), cw = m.cell[0], ch = m.cell[1], cols = m.cols || 1;
  blitCell(g, name, im, (f % cols) * cw, Math.floor(f / cols) * ch, cw, ch, m.anchor[0], m.anchor[1], x, y, q);
  return true;
}
function animLen(name, anim) { const m = Assets.meta(name), a = m && m.anims && m.anims[anim]; return a ? a.f.length / (a.fps || 8) : 0; }
function animDone(name, anim, t) { return t >= animLen(name, anim); }

// ---- panels and prompts --------------------------------------------------------
const PANEL = {
  dark: { fill: '#0d0b18', edge: '#3a3558', hi: '#575081', lo: '#05040b', a: 0.93 },
  paper: { fill: '#efe5cb', edge: '#8d7f5e', hi: '#fffaf0', lo: '#cbbd98', a: 1 },
  crt: { fill: '#04140d', edge: '#1f6b45', hi: '#3bb277', lo: '#020806', a: 0.95 },
  card: { fill: '#1a1730', edge: '#4d4878', hi: '#6f69a6', lo: '#0c0a18', a: 1 },
  alert: { fill: '#2a0a12', edge: '#ff3b4e', hi: '#ff8b96', lo: '#12040a', a: 0.96 },
};
function panel(g, x, y, w, h, style) {
  const p = PANEL[style || 'dark'];
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const ga = g.globalAlpha;
  g.globalAlpha = ga * 0.45; R(g, x + 3, y + 4, w, h, '#000000');
  g.globalAlpha = ga * p.a;
  R(g, x + 1, y, w - 2, h, p.edge); R(g, x, y + 1, w, h - 2, p.edge);        // clipped corners
  R(g, x + 2, y + 2, w - 4, h - 4, p.fill);
  R(g, x + 2, y + 2, w - 4, 1, p.hi); R(g, x + 2, y + h - 3, w - 4, 1, p.lo);
  if (style === 'crt') { g.globalAlpha = ga * 0.25; for (let k = y + 4; k < y + h - 3; k += 3) R(g, x + 2, k, w - 4, 1, '#000000'); }
  g.globalAlpha = ga;
}
// Control hints always look the same: a red A, a bone-coloured B and arrows, like the keys under the screen.
function keycap(g, k, x, y) {
  const wide = k.length > 1 && k !== '<>', w = wide ? txtW(k, 'ui') + 10 : (k === '<>' ? 30 : 16), h = 16;
  const parts = k === '<>' ? [['<', 0], ['>', 16]] : [[k, 0]];
  parts.forEach((p) => {
    const cw = k === '<>' ? 14 : w, px = x + p[1], red = k === 'A';
    R(g, px + 1, y + 2, cw - 2, h - 1, red ? '#7d1424' : '#8f876c'); R(g, px, y + 3, cw, h - 4, red ? '#7d1424' : '#8f876c');
    R(g, px + 1, y, cw - 2, h - 2, red ? '#e2283f' : '#efead9'); R(g, px, y + 1, cw, h - 4, red ? '#e2283f' : '#efead9');
    R(g, px + 2, y + 1, cw - 4, 1, red ? '#ff8b96' : '#ffffff');
    if (p[0] === '<' || p[0] === '>') {
      for (let i = 0; i < 4; i++) R(g, px + (p[0] === '<' ? 5 + i : cw - 6 - i), y + 6 - i, 1, 1 + i * 2, '#2a2d42');
    } else txt(g, p[0], px + cw / 2, y + 2, 'ui', red ? '#ffffff' : '#2a2d42', { align: 'c' });
  });
  return w;
}
function prompts(g, list, x, y, align, col) {
  const gap = 14;
  let w = 0;
  list.forEach((q, i) => { w += (q[0] === '<>' ? 30 : (q[0].length > 1 ? txtW(q[0], 'ui') + 10 : 16)) + 5 + txtW(q[1], 'ui') + (i ? gap : 0); });
  let px = Math.round(align === 'c' ? x - w / 2 : (align === 'r' ? x - w : x));
  list.forEach((q) => { px += keycap(g, q[0], px, y) + 5; px += txt(g, q[1], px, y + 3, 'ui', col || PAPER, { shadow: '#000000' }) + gap; });
  return w;
}

// ---- light ---------------------------------------------------------------------
// Half-size buffer, so light falls in chunky two-pixel steps with a dithered edge.
const LW = W / 2, LH = H / 2, LDITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const LIGHT_SPR = {};
function hexRgb(c) { const v = parseInt(c.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; }
function lightSprite(r, col) {                            // r in light pixels
  const k = r + col;
  if (LIGHT_SPR[k]) return LIGHT_SPR[k];
  const n = r * 2, c = makeCanvas(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data, q = hexRgb(col), steps = 9;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (x + 0.5 - r) / r, dy = (y + 0.5 - r) / r, m = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
    const f = m * m * (3 - 2 * m) * steps, base = Math.floor(f), up = (f - base) * 16 > LDITHER[(x & 3) + ((y & 3) << 2)] ? 1 : 0;
    const v = Math.min(1, (base + up) / steps), i = (y * n + x) * 4;
    d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = Math.round(v * 255);
  }
  g.putImageData(im, 0, 0);
  LIGHT_SPR[k] = c;
  return c;
}
const LIGHT_R = [6, 10, 16, 24, 34, 48, 64, 88, 120];
function lightBucket(r) { let b = LIGHT_R[0]; for (let i = 0; i < LIGHT_R.length; i++) if (LIGHT_R[i] <= r * 1.15) b = LIGHT_R[i]; return b; }
const Light = {
  c: null, g: null,
  begin(ambient) {
    if (!Light.c) { Light.c = makeCanvas(LW, LH); Light.g = Light.c.getContext('2d'); }
    const g = Light.g;
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.imageSmoothingEnabled = false;
    R(g, 0, 0, LW, LH, ambient);
    g.globalCompositeOperation = 'lighter';
  },
  point(x, y, r, col, p) {
    if (x < -r || x > W + r || y < -r || y > H + r) return;
    const b = lightBucket(r / 2), n = r;                 // drawn n x n light px, from the nearest sprite
    Light.g.globalAlpha = Math.min(1, p === undefined ? 1 : p);
    Light.g.drawImage(lightSprite(b, col), Math.round(x / 2 - n / 2), Math.round(y / 2 - n / 2), Math.round(n), Math.round(n));
  },
  cone(x, y, ang, len, half, col, p) {                    // a torch or searchlight beam in five steps
    const g = Light.g, X = x / 2, Y = y / 2, L = len / 2;
    g.fillStyle = col;
    for (let i = 0; i < 5; i++) {
      const l = L * (1 - i * 0.16), h = half * (1 - i * 0.13);
      g.globalAlpha = Math.min(1, (p === undefined ? 1 : p) * 0.24);
      g.beginPath(); g.moveTo(X, Y);
      g.lineTo(X + Math.cos(ang - h) * l, Y + Math.sin(ang - h) * l);
      g.lineTo(X + Math.cos(ang) * l * 1.06, Y + Math.sin(ang) * l * 1.06);
      g.lineTo(X + Math.cos(ang + h) * l, Y + Math.sin(ang + h) * l);
      g.closePath(); g.fill();
    }
  },
  end(ctx) {
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(Light.c, 0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  },
};
function glow(g, x, y, r, col, p) {
  if (x < -r || x > W + r || y < -r || y > H + r) return;
  const op = g.globalCompositeOperation, ga = g.globalAlpha;
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, p === undefined ? 0.5 : p);
  g.drawImage(lightSprite(lightBucket(r / 2), col), Math.round(x - r), Math.round(y - r), Math.round(r * 2), Math.round(r * 2));
  g.globalCompositeOperation = op; g.globalAlpha = ga;
}

// ---- particles -------------------------------------------------------------------
// Positions are world pixels (world units x S). kind: speed, life, gravity, sizes, colours, drag, additive.
const FX_KIND = {
  dust: { n: 5, v: 46, up: 18, l: 0.42, g: -20, s: [2, 3], c: ['#8b86a3', '#6a6580', '#b7b2c8'], drag: 4 },
  snow: { n: 6, v: 52, up: 34, l: 0.5, g: 150, s: [1, 2], c: ['#f4f8ff', '#c9d6f5', '#9fb2de'], drag: 2 },
  spark: { n: 8, v: 170, up: 60, l: 0.38, g: 380, s: [1, 2], c: ['#fff6c8', '#ffd35a', '#ff8a3a'], drag: 1, add: 1 },
  paper: { n: 9, v: 120, up: 90, l: 0.9, g: 210, s: [2, 4], c: ['#f3ead2', '#d8cba6', '#fffaf0'], drag: 2.4, flat: 1 },
  shard: { n: 8, v: 150, up: 90, l: 0.6, g: 520, s: [2, 3], c: ['#cfe9ff', '#8fc4ee', '#ffffff'], drag: 0.6 },
  smoke: { n: 6, v: 34, up: 26, l: 0.9, g: -46, s: [3, 6], c: ['#3b3850', '#55516c', '#2a273b'], drag: 2, grow: 5 },
  ember: { n: 6, v: 50, up: 60, l: 1.1, g: -60, s: [1, 2], c: ['#ffb347', '#ff6a3a', '#ffd98a'], drag: 1.4, add: 1 },
  ring: { n: 1, v: 0, up: 0, l: 0.36, g: 0, s: [4, 4], c: ['#ffffff'], ring: 1 },
  ink: { n: 14, v: 110, up: 50, l: 0.6, g: 240, s: [2, 5], c: ['#0b0a14', '#1d1a2e', '#2c2844'], drag: 2.2 },
  gold: { n: 10, v: 130, up: 110, l: 0.8, g: 420, s: [2, 3], c: ['#ffd35a', '#fff2b0', '#d99a2b'], drag: 0.8, add: 1 },
  star: { n: 7, v: 96, up: 0, l: 0.45, g: 0, s: [1, 2], c: ['#ffffff', '#8dff9e', '#ffd35a'], drag: 3.2, add: 1 },
  splash: { n: 5, v: 60, up: 80, l: 0.34, g: 520, s: [1, 1], c: ['#a9d4e8', '#6fa3bd', '#e6f6ff'], drag: 0.4 },
  blood: { n: 9, v: 130, up: 80, l: 0.55, g: 460, s: [2, 3], c: ['#ff3b4e', '#a3182a', '#ff8b96'], drag: 1 },
};
const FX = { list: [], seq: 0,
  clear() { FX.list.length = 0; },
  step(dt) {
    const L = FX.list;
    let k = 0;
    for (let i = 0; i < L.length; i++) {
      const p = L[i];
      p.t += dt;
      if (p.t >= p.l) continue;
      const d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vy = p.vy * d + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      L[k++] = p;
    }
    L.length = k;
  },
  draw(g, cam) {
    const L = FX.list;
    for (let i = 0; i < L.length; i++) {
      const p = L[i], x = Math.round(p.x - cam), y = Math.round(p.y), k = p.t / p.l;
      if (x < -40 || x > W + 40) continue;
      if (p.ring) {
        const r = p.s + k * p.ring;
        g.globalAlpha = (1 - k) * 0.9; g.strokeStyle = p.c; g.lineWidth = Math.max(1, Math.round(3 * (1 - k)));
        g.beginPath(); g.ellipse(x, y, r, r * 0.72, 0, 0, 6.2832); g.stroke();
        g.globalAlpha = 1;
        continue;
      }
      const s = p.grow ? Math.round(p.s + k * p.grow) : (k > 0.6 ? Math.max(1, p.s - 1) : p.s);
      if (p.add) g.globalCompositeOperation = 'lighter';
      g.globalAlpha = p.grow ? (1 - k) * 0.6 : (k > 0.75 ? 0.6 : 1);
      if (p.flat) { const w = Math.max(1, Math.round(Math.abs(Math.cos(p.t * 9 + p.x * 0.05)) * p.s)); R(g, x, y, w, p.s, p.c); }
      else if (p.grow && s > 3) {                            // smoke: soft corners, in three parts that do not overlap
        const h = s >> 1, c = s > 7 ? 2 : 1;
        R(g, x - h + c, y - h, s - c * 2, s, p.c); R(g, x - h, y - h + c, c, s - c * 2, p.c); R(g, x - h + s - c, y - h + c, c, s - c * 2, p.c);
      } else R(g, x - (s >> 1), y - (s >> 1), s, s, p.c);
      if (p.add) g.globalCompositeOperation = 'source-over';
    }
    g.globalAlpha = 1;
  },
};
// o: n (count), col ('#hex' or list), dir (-1, 1: mostly that way), pow (speed), r (ring size)
function fx(kind, x, y, o) {
  const K = FX_KIND[kind], q = o || NO_OPTS;
  if (!K) return;
  const n = q.n || K.n, cols = q.col ? (Array.isArray(q.col) ? q.col : [q.col]) : K.c, pow = q.pow || 1;
  if (FX.list.length > 320) FX.list.splice(0, FX.list.length - 320);
  for (let i = 0; i < n; i++) {
    const h = hash01(++FX.seq * 31 + i), h2 = hash01(FX.seq * 17 + 5), h3 = hash01(FX.seq * 7 + 11);
    const a = q.dir ? (q.dir > 0 ? 0 : Math.PI) + (h - 0.5) * 1.7 : h * 6.2832, v = K.v * pow * (0.35 + h2 * 0.75);
    FX.list.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - K.up * pow * (0.5 + h3 * 0.6), t: 0, l: K.l * (0.65 + h3 * 0.6),
      g: K.g, s: K.s[0] + Math.round((K.s[1] - K.s[0]) * h2), c: cols[(FX.seq + i) % cols.length], drag: K.drag || 0, add: K.add, grow: K.grow, flat: K.flat,
      ring: K.ring ? (q.r || 26) : 0 });
  }
}

// ---- weather ----------------------------------------------------------------------
// Stateless: every flake's place is a function of its index, the time and the camera.
const Weather = {
  draw(g, kind, cam, t) {
    if (!kind) return;
    const f = Weather[kind];
    if (f) f(g, cam, t);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  },
  snow(g, cam, t) {
    for (let i = 0; i < 96; i++) {
      const z = i % 3, sp = [26, 44, 72][z], sz = [1, 2, 3][z], h = hash01(i), h2 = hash01(i + 500);
      const x = mod(h * 700 - t * (14 + z * 12) - cam * [0.3, 0.7, 1.25][z] + Math.sin(t * (0.7 + h2) + i) * 9, W + 20) - 10;
      const y = mod(h2 * 400 + t * sp * (0.8 + h * 0.5), H + 12) - 6;
      g.globalAlpha = [0.45, 0.75, 0.55][z];
      R(g, Math.round(x), Math.round(y), sz, sz, z === 0 ? '#aebde6' : '#f4f8ff');
    }
  },
  rain(g, cam, t) {
    for (let i = 0; i < 110; i++) {
      const z = i % 3, h = hash01(i), h2 = hash01(i + 900), v = [430, 560, 720][z], len = [7, 11, 17][z];
      const y = mod(h2 * 700 + t * v, H + 40) - 20, x = mod(h * 900 - cam * [0.35, 0.8, 1.2][z] - y * 0.22, W + 30) - 15;
      g.globalAlpha = [0.2, 0.3, 0.26][z];
      g.fillStyle = z === 2 ? '#cfe8f4' : '#8fb7c9';
      const X = Math.round(x), Y = Math.round(y);
      for (let k = 0; k < len; k += 4) g.fillRect(X - Math.round(k * 0.22), Y + k, 1, 4);
    }
    g.globalAlpha = 0.5;
    for (let i = 0; i < 22; i++) {                       // drops bursting on the ground
      const ph = mod(t * 2.4 + hash01(i + 40), 1), x = mod(hash01(i + Math.floor(t * 2.4 + hash01(i + 40)) * 37) * 900 - cam, W);
      if (ph < 0.3) { const s = 1 + Math.round(ph * 14); R(g, Math.round(x - s), 255 - Math.round(ph * 8), 1, 1, '#cfe8f4'); R(g, Math.round(x + s), 255 - Math.round(ph * 8), 1, 1, '#cfe8f4'); }
    }
  },
  dust(g, cam, t) {
    for (let i = 0; i < 34; i++) {
      const h = hash01(i + 60), h2 = hash01(i + 160), x = mod(h * 800 + t * (6 + h2 * 12) - cam * (0.4 + h * 0.7), W + 10) - 5, y = 60 + h2 * 200 + Math.sin(t * 0.6 + i) * 10;
      g.globalAlpha = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 2));
      R(g, Math.round(x), Math.round(y), h2 > 0.7 ? 2 : 1, 1, '#d9cfae');
    }
  },
  embers(g, cam, t) {
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const h = hash01(i + 260), h2 = hash01(i + 360), y = H - mod(h2 * 400 + t * (24 + h * 40), H + 20), x = mod(h * 700 - cam * 0.8 + Math.sin(t * 1.4 + i) * 14, W);
      g.globalAlpha = 0.35 + 0.5 * hash01(i + Math.floor(t * 9));
      R(g, Math.round(x), Math.round(y), h > 0.7 ? 2 : 1, h > 0.7 ? 2 : 1, h2 > 0.5 ? '#ff8a3a' : '#ffd98a');
    }
  },
  drips(g, cam, t) {
    for (let i = 0; i < 9; i++) {
      const c = 1.6 + hash01(i + 7) * 2.2, n = Math.floor(t / c + hash01(i)), ph = mod(t / c + hash01(i), 1), x = mod(hash01(i * 13 + n * 7) * 1400 - cam, W);
      const y = 20 + ph * ph * 520;
      if (y < 254) { g.globalAlpha = 0.7; R(g, Math.round(x), Math.round(y), 1, 4, '#9fe8d2'); }
      else if (y < 300) { g.globalAlpha = 0.5; R(g, Math.round(x - 3), 254, 1, 1, '#9fe8d2'); R(g, Math.round(x + 3), 253, 1, 1, '#9fe8d2'); }
    }
  },
  moondust(g, cam, t) {
    for (let i = 0; i < 26; i++) {
      const h = hash01(i + 410), h2 = hash01(i + 510), x = mod(h * 800 - cam * (0.6 + h2 * 0.5) + t * 3, W + 6) - 3, y = 180 + h2 * 74 - mod(t * (2 + h * 5) + h * 40, 60);
      g.globalAlpha = 0.12 + h * 0.3;
      R(g, Math.round(x), Math.round(y), 1, 1, '#cfd4e2');
    }
  },
  static(g, cam, t) {
    const n = Math.floor(t * 24);
    for (let i = 0; i < 46; i++) {
      const h = hash01(i * 3 + n * 91), h2 = hash01(i * 5 + n * 57);
      g.globalAlpha = 0.05 + h * 0.12;
      R(g, Math.round(h * W), Math.round(h2 * H), 2 + Math.round(h2 * 14), 1, h > 0.5 ? '#8fdcff' : '#ffffff');
    }
  },
};
