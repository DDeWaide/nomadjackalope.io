// ---------------------------------------------------------------------------
// Backgrounds: parallax layers painted once per theme, plus a few live bits.
// ---------------------------------------------------------------------------
const VW = 240, VH = 160;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const BG = {};

function ditherGradient(g, w, h, stops) {
  for (let y = 0; y < h; y++) {
    const f = (y / (h - 1)) * (stops.length - 1);
    const i = Math.min(stops.length - 2, f | 0);
    const fr = f - i;
    for (let x = 0; x < w; x++) {
      const th = (BAYER[(x & 3) + ((y & 3) << 2)] + 0.5) / 16;
      g.fillStyle = fr > th ? stops[i + 1] : stops[i];
      g.fillRect(x, y, 1, 1);
    }
  }
}
function drawLooped(ctx, img, offset, y) {
  const w = img.width;
  let x = -(((offset % w) + w) % w);
  for (; x < VW; x += w) ctx.drawImage(img, Math.round(x), y || 0);
}

function buildBackgrounds() {
  // ---- street ---------------------------------------------------------------
  (function () {
    const r = rng(11);
    const sky = makeCanvas(VW, VH), sg = sky.getContext('2d');
    ditherGradient(sg, VW, VH, ['#070a24', '#0f1236', '#1a1846', '#27204f', '#372657', '#4a2f5e']);
    for (let i = 0; i < 70; i++) {
      R(sg, (r() * VW) | 0, (r() * 100) | 0, 1, 1, ['#ffffff', '#b9c6ea', '#7f86b8'][(r() * 3) | 0]);
    }
    const far = makeCanvas(480, VH), fg = far.getContext('2d');
    let x = 0;
    while (x < 480) {
      const w = 16 + ((r() * 28) | 0), h = 34 + ((r() * 44) | 0);
      R(fg, x, 136 - h, w, h + 24, '#15143a');
      const kind = r();
      if (kind < 0.3 && w > 18) {            // onion dome
        const cx = x + (w >> 1), top = 136 - h;
        for (let dy = 0; dy < 12; dy++) {
          const hw = [1, 1, 2, 3, 5, 6, 7, 7, 6, 5, 4, 3][dy];
          R(fg, cx - hw, top - 12 + dy, hw * 2, 1, '#15143a');
        }
        R(fg, cx - 1, top - 17, 1, 5, '#15143a');
      } else if (kind < 0.45) {              // smokestack
        R(fg, x + 3, 136 - h - 22, 4, 22, '#15143a');
        R(fg, x + 4, 136 - h - 23, 2, 1, '#e02f3f');
      }
      x += w + ((r() * 6) | 0);
    }
    const mid = makeCanvas(480, VH), mg = mid.getContext('2d');
    x = 4;
    while (x < 470) {
      const w = 36 + ((r() * 28) | 0), h = 36 + ((r() * 30) | 0), top = 142 - h;
      const ww = Math.min(w, 476 - x);
      R(mg, x, top, ww, h + 18, '#201f4a'); R(mg, x, top, 2, h + 18, '#2b2a5c');
      R(mg, x, top - 1, ww, 2, '#cfd8ff');
      for (let wy = top + 6; wy < 138; wy += 8) {
        for (let wx = x + 5; wx < x + ww - 4; wx += 7) {
          const q = r();
          R(mg, wx, wy, 3, 4, q < 0.24 ? '#ffd97a' : (q < 0.32 ? '#7fd3ff' : '#17163a'));
        }
      }
      x += ww + 12 + ((r() * 30) | 0);
    }
    const near = makeCanvas(480, VH), ng = near.getContext('2d');
    for (let i = 0; i < 9; i++) {
      const tx = 20 + i * 52 + ((r() * 20) | 0);
      if (i % 3 === 1) {                      // streetlamp with a cone of light
        ng.globalAlpha = 0.13;
        for (let dy = 0; dy < 44; dy++) { const hw = 3 + (dy >> 2); R(ng, tx + 6 - hw, 100 + dy, hw * 2, 1, '#ffd97a'); }
        ng.globalAlpha = 1;
        R(ng, tx, 96, 2, 50, '#2a2d42'); R(ng, tx, 95, 9, 2, '#2a2d42');
        R(ng, tx + 5, 97, 4, 2, '#fff2b8');
      } else {                                // birch
        const th = 46 + ((r() * 26) | 0), top = 146 - th;
        R(ng, tx, top, 3, th, '#e9ecf5'); R(ng, tx + 2, top, 1, th, '#b9c0d8');
        for (let m = top + 4; m < 144; m += 5 + ((r() * 5) | 0)) R(ng, tx, m, 2, 1, '#1b1826');
        for (let b = 0; b < 5; b++) {
          const by = top + 4 + b * 7, dir = b % 2 ? 1 : -1, len = 8 + ((r() * 8) | 0);
          for (let k = 0; k < len; k++) R(ng, tx + 1 + dir * k, by - (k >> 1), 1, 1, '#c9cee0');
        }
      }
    }
    const flakes = [];
    for (let i = 0; i < 46; i++) flakes.push({ x: r() * VW, y: r() * VH, s: 14 + r() * 26, d: r() * 6.28 });
    BG.street = {
      draw(ctx, camX, t) {
        ctx.drawImage(sky, 0, 0);
        const mx = 190, my = 30;                 // the moon. It watches.
        for (let dy = -13; dy <= 13; dy++) {
          const hw = Math.round(Math.sqrt(169 - dy * dy));
          R(ctx, mx - hw, my + dy, hw * 2, 1, '#f1ecd8');
        }
        R(ctx, mx - 7, my - 5, 3, 2, '#d6cfb4'); R(ctx, mx + 3, my + 5, 4, 3, '#d6cfb4');
        if ((t % 9) < 1.6) {
          R(ctx, mx - 6, my - 2, 12, 5, '#ffffff'); R(ctx, mx - 4, my - 3, 8, 7, '#ffffff');
          const look = Math.round(Math.sin(t * 2) * 2);
          R(ctx, mx - 2 + look, my - 2, 4, 5, '#3f9b3a'); R(ctx, mx - 1 + look, my - 1, 2, 3, '#0b0a12');
        }
        drawLooped(ctx, far, camX * 0.12);
        drawLooped(ctx, mid, camX * 0.32);
        drawLooped(ctx, near, camX * 0.6);
      },
      drawFront(ctx, camX, t) {
        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          const fx = (((f.x - camX * 0.9 + Math.sin(t * 1.3 + f.d) * 6) % VW) + VW) % VW;
          const fy = (f.y + t * f.s) % VH;
          R(ctx, fx | 0, fy | 0, 1, 1, i % 3 ? '#ffffff' : '#b9c6ea');
        }
      },
    };
  })();

  // ---- lab ------------------------------------------------------------------
  (function () {
    const wall = makeCanvas(320, VH), g = wall.getContext('2d');
    R(g, 0, 0, 320, 88, '#35575c'); R(g, 0, 88, 320, 72, '#22403f');
    for (let x = 0; x < 320; x += 16) { R(g, x, 0, 1, 88, '#2d4b50'); R(g, x, 88, 1, 72, '#1c3534'); }
    for (let y = 0; y < 88; y += 16) R(g, 0, y, 320, 1, '#2d4b50');
    for (let y = 88; y < VH; y += 16) R(g, 0, y, 320, 1, '#1c3534');
    R(g, 0, 86, 320, 3, '#5f8a86');
    R(g, 0, 5, 320, 5, '#7a8f94'); R(g, 0, 5, 320, 1, '#b5c7cb'); R(g, 0, 13, 320, 2, '#4f6469');
    const vats = [];
    for (let i = 0; i < 2; i++) {
      const wx = 40 + i * 160;
      R(g, wx - 3, 37, 70, 44, '#7a8f94'); R(g, wx, 40, 64, 38, '#0e1a1c');
      for (let v = 0; v < 2; v++) {
        const vx = wx + 8 + v * 30;
        R(g, vx, 46, 18, 32, '#1f4a2c'); R(g, vx + 2, 48, 14, 30, '#2f7a3a');
        R(g, vx + 3, 49, 2, 26, '#7ed957'); R(g, vx - 1, 44, 20, 3, '#9fb0b8');
        vats.push({ x: vx + 4, y: 50 });
      }
      R(g, wx + 110, 30, 3, 58, '#4f6469');
      R(g, wx + 75, 52, 42, 14, '#f2c230'); R(g, wx + 76, 53, 40, 12, '#1d1d24');
      drawText(g, i ? 'ZONE 4' : 'NOPE', wx + 96, 56, '#f2c230', { align: 'center' });
    }
    for (let x = 30; x < 320; x += 80) {
      R(g, x, 21, 22, 3, '#eef6f8');
      for (let dy = 0; dy < 26; dy++) {
        const hw = 11 + (dy >> 1);
        for (let dx = -hw; dx <= hw; dx++) {
          if (BAYER[((x + dx) & 3) + ((dy & 3) << 2)] < 2) R(g, x + 11 + dx, 24 + dy, 1, 1, '#4f7f80');
        }
      }
    }
    BG.lab = {
      draw(ctx, camX, t) {
        drawLooped(ctx, wall, camX * 0.5);
        const off = (((camX * 0.5) % 320) + 320) % 320;
        for (let rep = 0; rep < 2; rep++) {
          vats.forEach((v, i) => {
            for (let b = 0; b < 3; b++) {
              const by = v.y + 26 - (((t * (9 + b * 4) + i * 7 + b * 9) % 26) | 0);
              R(ctx, Math.round(v.x - off + rep * 320 + ((b * 4 + i) % 9)), by, 1, 1, '#d2ffab');
            }
          });
        }
      },
      drawFront() {},
    };
  })();

  // ---- feed -----------------------------------------------------------------
  (function () {
    const r = rng(33);
    const far = makeCanvas(240, 240), fg = far.getContext('2d');
    for (let col = 0; col < 3; col++) {
      for (let y = 4; y < 236;) {
        const h = 22 + ((r() * 22) | 0), x = 6 + col * 78;
        if (y + h > 236) break;
        R(fg, x, y, 70, h, '#16132c');
        R(fg, x + 3, y + 3, 5, 5, '#2a2850');
        R(fg, x + 11, y + 4, 26, 2, '#2a2850');
        for (let ly = y + 12; ly < y + h - 3; ly += 5) R(fg, x + 3, ly, 30 + ((r() * 32) | 0), 2, '#221f3d');
        y += h + 5;
      }
    }
    const mid = makeCanvas(360, 240), mg = mid.getContext('2d');
    const stamps = ['[REMOVED]', '404', 'POST DELETED', '[REMOVED]', 'GONE', 'NO RESULTS'];
    for (let i = 0; i < 6; i++) {
      const x = 10 + (i % 3) * 120 + ((r() * 20) | 0), y = 14 + ((i / 3) | 0) * 118 + ((r() * 24) | 0);
      R(mg, x, y, 92, 54, '#1b1836'); R(mg, x, y, 92, 8, '#2f2c5a');
      R(mg, x + 2, y + 2, 3, 3, '#ff4d9a'); R(mg, x + 7, y + 2, 3, 3, '#4de3ff');
      for (let ly = y + 14; ly < y + 30; ly += 5) R(mg, x + 5, ly, 40 + ((r() * 40) | 0), 2, '#2a2850');
      drawText(mg, stamps[i], x + 46, y + 38, '#8a2f4a', { align: 'center' });
    }
    BG.feed = {
      draw(ctx, camX, t) {
        R(ctx, 0, 0, VW, VH, '#0a0818');
        const fy = (t * 8) % 240;
        for (let k = -1; k < 1; k++) {
          const ox = ((((camX * 0.15) % 240) + 240) % 240);
          ctx.drawImage(far, -ox, -fy - k * 240); ctx.drawImage(far, 240 - ox, -fy - k * 240);
        }
        const my = (t * 15) % 240;
        const ox2 = ((((camX * 0.45) % 360) + 360) % 360);
        for (let k = -1; k < 1; k++) {
          ctx.drawImage(mid, -ox2, -my - k * 240); ctx.drawImage(mid, 360 - ox2, -my - k * 240);
        }
        const gl = (t * 37) % 400;
        if (gl < VH) R(ctx, 0, gl | 0, VW, 1, '#2a2850');
      },
      drawFront() {},
    };
  })();

  // ---- office (boss room) ---------------------------------------------------
  (function () {
    const r = rng(44);
    const room = makeCanvas(320, VH), g = room.getContext('2d');
    R(g, 0, 0, 320, 96, '#3a2a44'); R(g, 0, 96, 320, 64, '#4a3020');
    for (let x = 0; x < 320; x += 20) R(g, x, 96, 1, 64, '#38230f');
    R(g, 0, 94, 320, 3, '#6b4a2a');
    R(g, 96, 18, 128, 66, '#6b4a2a'); R(g, 100, 22, 120, 58, '#0b0f2e');
    for (let x = 102; x < 218;) {
      const w = 8 + ((r() * 12) | 0), h = 10 + ((r() * 30) | 0);
      R(g, x, 80 - h, w, h, '#15143a');
      for (let wy = 82 - h; wy < 78; wy += 5) if (r() < 0.5) R(g, x + 2 + ((r() * (w - 4)) | 0), wy, 2, 2, '#ffd97a');
      x += w + 1;
    }
    R(g, 159, 22, 2, 58, '#6b4a2a'); R(g, 100, 50, 120, 2, '#6b4a2a');
    [30, 250].forEach((px) => {                 // framed portraits. Of whom?
      R(g, px, 30, 34, 40, '#c98a3a'); R(g, px + 3, 33, 28, 34, '#22303a');
      R(g, px + 11, 42, 12, 10, '#9a6b3a'); R(g, px + 9, 52, 16, 15, '#9a6b3a');
      R(g, px + 12, 39, 3, 3, '#6e4a2a'); R(g, px + 19, 39, 3, 3, '#6e4a2a');
      R(g, px + 14, 45, 2, 2, '#16121c'); R(g, px + 19, 45, 2, 2, '#16121c');
    });
    R(g, 120, 104, 80, 6, '#8a5a2a'); R(g, 124, 110, 72, 34, '#5a3a1c'); R(g, 128, 114, 64, 2, '#3a240f');
    BG.office = {
      draw(ctx, camX) { drawLooped(ctx, room, camX * 0.5); },
      drawFront() {},
    };
  })();

  // ---- farm: flat night, grain elevators, a water tower that looks back ------
  (function () {
    const r = rng(21);
    const sky = makeCanvas(VW, VH), sg = sky.getContext('2d');
    ditherGradient(sg, VW, VH, ['#060a1e', '#0c1430', '#16203f', '#24294a', '#3a3150', '#5a3e52']);
    for (let i = 0; i < 80; i++) R(sg, (r() * VW) | 0, (r() * 96) | 0, 1, 1, ['#ffffff', '#b9c6ea', '#7f86b8'][(r() * 3) | 0]);
    const far = makeCanvas(480, VH), fg = far.getContext('2d');
    R(fg, 0, 118, 480, 42, '#111433');
    for (let x = 0; x < 480;) {                        // tree lines along the section roads
      const w = 12 + ((r() * 30) | 0);
      if (r() < 0.55) for (let k = 0; k < w; k++) { const h = 3 + ((Math.sin((x + k) * 0.7) + 1) * 2 + r() * 3) | 0; R(fg, x + k, 118 - h, 1, h, '#111433'); }
      x += w + ((r() * 24) | 0);
    }
    [70, 330].forEach((ex) => {                         // grain elevators
      R(fg, ex, 80, 22, 40, '#111433'); R(fg, ex + 22, 92, 14, 28, '#111433'); R(fg, ex + 6, 70, 10, 10, '#111433');
      R(fg, ex + 36, 102, 10, 18, '#111433'); R(fg, ex + 9, 66, 4, 4, '#111433');
      R(fg, ex + 10, 72, 2, 1, '#e02f3f');
    });
    const mid = makeCanvas(480, VH), mg = mid.getContext('2d');
    for (let i = 0; i < 3; i++) {                       // farmsteads
      const bx = 20 + i * 160 + ((r() * 30) | 0);
      for (let dy = 0; dy < 12; dy++) { const hw = Math.round(18 - dy * 1.3); R(mg, bx + 17 - hw, 108 - dy, hw * 2, 1, '#3a1f2e'); }
      R(mg, bx, 108, 34, 24, '#3a1f2e'); R(mg, bx + 12, 116, 10, 16, '#26141f');
      line(mg, bx + 12, 116, bx + 21, 131, '#4f2a3a'); line(mg, bx + 21, 116, bx + 12, 131, '#4f2a3a');
      R(mg, bx + 38, 90, 10, 42, '#2a2a46'); for (let dy = 0; dy < 5; dy++) R(mg, bx + 39 + dy, 85 + dy, 8 - dy * 2 > 0 ? 8 - dy * 2 : 1, 1, '#2a2a46');
      R(mg, bx + 38, 89, 10, 1, '#4a4a6a');
      for (let dy = 0; dy < 8; dy++) R(mg, bx + 62 + 11 - (11 - dy), 114 - dy, (11 - dy) * 2, 1, '#22223e');
      R(mg, bx + 62, 114, 22, 18, '#22223e');
      R(mg, bx + 66, 119, 4, 4, r() < 0.7 ? '#ffd97a' : '#17163a'); R(mg, bx + 76, 119, 4, 4, '#17163a');
    }
    const near = makeCanvas(480, VH), ng = near.getContext('2d');
    for (let y = 138; y < 152; y += 3) {                 // stubble rows
      for (let x = (y % 2) * 2; x < 480; x += 4) R(ng, x, y, 1, 2, y > 146 ? '#6b5338' : '#4a3a2a');
    }
    const poles = [];
    for (let i = 0; i < 4; i++) {
      const px = 40 + i * 120;
      poles.push(px);
      R(ng, px, 70, 2, 70, '#1a1424'); R(ng, px - 8, 74, 18, 2, '#1a1424');
    }
    for (let i = 0; i < 4; i++) {                       // sagging wires between poles
      const a = poles[i], b = i < 3 ? poles[i + 1] : poles[0] + 480;
      for (let x = a; x < b; x++) {
        const k = (x - a) / (b - a), sag = Math.round(Math.sin(k * Math.PI) * 9);
        R(ng, x % 480, 75 + sag, 1, 1, '#2a2440'); R(ng, (x + 3) % 480, 78 + sag, 1, 1, '#2a2440');
      }
    }
    for (let x = 6; x < 480; x += 30) {                 // fence posts and wire
      R(ng, x, 128, 2, 12, '#2a1e18');
    }
    for (let x = 0; x < 480; x++) { R(ng, x, 131, 1, 1, '#3a3040'); R(ng, x, 135, 1, 1, '#3a3040'); }
    const frost = [];
    for (let i = 0; i < 26; i++) frost.push({ x: r() * VW, y: r() * VH, s: 6 + r() * 10, d: r() * 6.28 });
    BG.farm = {
      draw(ctx, camX, t) {
        ctx.drawImage(sky, 0, 0);
        drawLooped(ctx, far, camX * 0.12);
        // the water tower. It watches.
        const wx = Math.round((((150 - camX * 0.22) % 560) + 560) % 560) - 60, wy = 46;
        R(ctx, wx - 9, wy + 14, 2, 46, '#1a1c3e'); R(ctx, wx + 8, wy + 14, 2, 46, '#1a1c3e'); R(ctx, wx - 1, wy + 14, 2, 46, '#1a1c3e');
        line(ctx, wx - 8, wy + 22, wx + 8, wy + 40, '#1a1c3e'); line(ctx, wx + 8, wy + 22, wx - 8, wy + 40, '#1a1c3e');
        R(ctx, wx - 15, wy, 31, 15, '#2a2e58'); R(ctx, wx - 13, wy - 3, 27, 3, '#2a2e58'); R(ctx, wx - 7, wy - 6, 15, 3, '#2a2e58');
        R(ctx, wx - 15, wy + 14, 31, 1, '#3a3f72');
        drawText(ctx, 'IOWA', wx + 1, wy + 4, '#6f78b0', { align: 'center' });
        R(ctx, wx, wy - 8, 1, 2, ((t * 1.3) % 2) < 1 ? '#ff3b3b' : '#5a1520');
        if ((t % 8) < 1.4) {
          R(ctx, wx - 9, wy + 3, 20, 9, '#ffffff');
          const look = Math.round(Math.sin(t * 2) * 3);
          R(ctx, wx - 2 + look, wy + 4, 5, 7, '#3f6bd6'); R(ctx, wx - 1 + look, wy + 6, 3, 3, '#0b0a12');
        }
        drawLooped(ctx, mid, camX * 0.32);
        drawLooped(ctx, near, camX * 0.6);
      },
      drawFront(ctx, camX, t) {
        for (let i = 0; i < frost.length; i++) {
          const f = frost[i];
          const fx = (((f.x - camX * 0.8 + Math.sin(t + f.d) * 8) % VW) + VW) % VW;
          const fy = (f.y + t * f.s) % VH;
          R(ctx, fx | 0, fy | 0, 1, 1, i % 2 ? '#dfe7f2' : '#8f9bc4');
        }
      },
    };
  })();

  // ---- moon: black sky, Earth hanging over the ridge, dust in the air -------
  (function () {
    const r = rng(77);
    const sky = makeCanvas(VW, VH), sg = sky.getContext('2d');
    ditherGradient(sg, VW, VH, ['#020208', '#04050d', '#070914', '#0b0d1c']);
    for (let i = 0; i < 140; i++) R(sg, (r() * VW) | 0, (r() * 120) | 0, 1, 1, ['#ffffff', '#b9c6ea', '#7f86b8', '#d8dce4'][(r() * 4) | 0]);
    const far = makeCanvas(480, VH), fg = far.getContext('2d');
    for (let x = 0; x < 480; x++) {                    // a long crater ridge
      const h = 18 + Math.round(Math.sin(x * 0.021) * 8 + Math.sin(x * 0.067 + 1.3) * 4 + Math.sin(x * 0.19) * 1.5);
      R(fg, x, 120 - h, 1, h + 40, '#161823');
      if (r() < 0.04) R(fg, x, 120 - h, 1, 1, '#2a2d3a');
    }
    const mid = makeCanvas(480, VH), mg = mid.getContext('2d');
    for (let x = 0; x < 480; x++) {
      const h = 10 + Math.round(Math.sin(x * 0.034 + 2) * 5 + Math.sin(x * 0.11) * 2);
      R(mg, x, 132 - h, 1, h + 30, '#20232e');
    }
    for (let i = 0; i < 6; i++) {                       // crater rims
      const cx = 30 + i * 80 + ((r() * 30) | 0), w = 18 + ((r() * 14) | 0);
      for (let k = 0; k < w; k++) { const e = Math.round(Math.sin((k / w) * Math.PI) * 3); R(mg, cx + k, 124 - e, 1, 1, '#3a3d4a'); }
    }
    const near = makeCanvas(480, VH), ng = near.getContext('2d');
    for (let i = 0; i < 70; i++) R(ng, (r() * 480) | 0, 140 + ((r() * 16) | 0), 2, 1, '#2e3140');
    const dust = [];
    for (let i = 0; i < 18; i++) dust.push({ x: r() * VW, y: r() * VH, s: 2 + r() * 4, d: r() * 6.28 });
    BG.moon = {
      draw(ctx, camX, t) {
        ctx.drawImage(sky, 0, 0);
        const ex = 176 - Math.round(camX * 0.03) % 40, ey = 26;     // Earth, very far away and very blue
        for (let y = -9; y <= 9; y++) {
          const w = Math.round(Math.sqrt(81 - y * y));
          R(ctx, ex - w, ey + y, w * 2 + 1, 1, '#2f6bd6');
          if (y > -6 && y < 3) R(ctx, ex - w + 3 + ((y * 7) & 3), ey + y, Math.max(1, w - 4), 1, '#3f9a5a');
        }
        R(ctx, ex - 9, ey - 1, 3, 2, '#ffffff'); R(ctx, ex + 2, ey + 4, 5, 1, '#ffffff');
        for (let y = -9; y <= 9; y++) { const w = Math.round(Math.sqrt(81 - y * y)); R(ctx, ex + w - 3, ey + y, 3, 1, '#0b1a3a'); }
        if ((t % 9) < 0.5) {                                          // a meteor, now and then
          const k = (t % 9) / 0.5, mx = 40 + k * 90, my = 12 + k * 30;
          R(ctx, mx | 0, my | 0, 3, 1, '#ffffff'); R(ctx, (mx - 4) | 0, (my - 1) | 0, 3, 1, '#7f86b8');
        }
        drawLooped(ctx, far, camX * 0.1);
        drawLooped(ctx, mid, camX * 0.3);
        drawLooped(ctx, near, camX * 0.6);
      },
      drawFront(ctx, camX, t) {
        for (let i = 0; i < dust.length; i++) {
          const f = dust[i];
          const fx = (((f.x - camX * 0.7 + Math.sin(t * 0.5 + f.d) * 6) % VW) + VW) % VW;
          const fy = (((f.y - t * f.s) % VH) + VH) % VH;
          R(ctx, fx | 0, fy | 0, 1, 1, i % 3 ? '#8a909d' : '#d8dce4');
        }
      },
    };
  })();

  // ---- plant: earth-covered bunkers, fence, floodlights, misting -----------
  (function () {
    const r = rng(52);
    const sky = makeCanvas(VW, VH), sg = sky.getContext('2d');
    ditherGradient(sg, VW, VH, ['#080b14', '#0e1420', '#16202c', '#1f2a36', '#2c3440']);
    for (let i = 0; i < 30; i++) R(sg, (r() * VW) | 0, (r() * 70) | 0, 1, 1, '#7f86b8');
    const far = makeCanvas(480, VH), fg = far.getContext('2d');
    for (let x = 0; x < 480; x++) { const h = 14 + Math.round(Math.sin(x * 0.013) * 6 + Math.sin(x * 0.041) * 3); R(fg, x, 112 - h, 1, h + 48, '#121a1e'); }
    const mid = makeCanvas(480, VH), mg = mid.getContext('2d');
    for (let i = 0; i < 4; i++) {                       // the igloo magazines
      const cx = 50 + i * 120 + ((r() * 16) | 0);
      for (let dy = 0; dy < 26; dy++) {
        const hw = Math.round(Math.sqrt(1 - (dy / 26) * (dy / 26)) * 44);
        R(mg, cx - hw, 128 - dy, hw * 2, 1, dy > 22 ? '#3a4a30' : '#1f2b1e');
      }
      for (let k = 0; k < 30; k++) R(mg, cx - 40 + ((r() * 80) | 0), 104 + ((r() * 20) | 0), 1, 1, '#2f3f28');
      R(mg, cx - 16, 106, 32, 24, '#5b5d58'); R(mg, cx - 16, 106, 32, 2, '#8a8c84');
      R(mg, cx - 8, 112, 16, 18, '#07060c');                 // the opening. No door.
      drawText(mg, String(i + 3), cx, 99, '#8a8c84', { align: 'center' });
      if (i % 2 === 0) {                                     // sand barrier out front
        for (let dy = 0; dy < 10; dy++) { const hw = 30 - dy * 2; R(mg, cx + 10 - hw, 134 - dy, hw * 2, 1, dy > 7 ? '#c9b27a' : '#8a7448'); }
      }
    }
    const near = makeCanvas(480, VH), ng = near.getContext('2d');
    for (let x = 0; x < 480; x += 24) R(ng, x, 108, 2, 40, '#454b52');
    for (let y = 110; y < 146; y++) for (let x = 0; x < 480; x++) if (((x + y) % 6 === 0) || ((x - y + 600) % 6 === 0)) R(ng, x, y, 1, 1, '#2e343c');
    for (let x = 0; x < 480; x++) { R(ng, x, 108, 1, 1, '#5a6068'); if (x % 4 < 2) R(ng, x, 105 + (x % 8 < 4 ? 0 : 1), 1, 1, '#5a6068'); }
    [60, 300].forEach((sx) => {
      R(ng, sx, 120, 52, 12, '#e8e4d4'); R(ng, sx + 1, 121, 50, 10, '#c8402e');
      drawText(ng, 'KEEP OUT', sx + 26, 123, '#ffffff', { align: 'center' });
    });
    [170, 410].forEach((lx) => {                         // floodlights
      ng.globalAlpha = 0.1;
      for (let dy = 0; dy < 70; dy++) { const hw = 3 + (dy >> 1); R(ng, lx + 4 - hw, 72 + dy, hw * 2, 1, '#e8f0ff'); }
      ng.globalAlpha = 1;
      R(ng, lx, 66, 2, 82, '#2a2d42'); R(ng, lx - 3, 66, 10, 5, '#2a2d42'); R(ng, lx - 2, 70, 8, 2, '#f4f8ff');
    });
    const mist = [];
    for (let i = 0; i < 40; i++) mist.push({ x: r() * VW, y: 112 + r() * 46, s: 4 + r() * 8, d: r() * 6.28 });
    BG.plant = {
      draw(ctx, camX, t) {
        ctx.drawImage(sky, 0, 0);
        drawLooped(ctx, far, camX * 0.12);
        drawLooped(ctx, mid, camX * 0.32);
        drawLooped(ctx, near, camX * 0.6);
      },
      drawFront(ctx, camX, t) {                          // soil misting, as promised
        ctx.globalAlpha = 0.35;
        for (let i = 0; i < mist.length; i++) {
          const m = mist[i];
          const mx = (((m.x - camX * 0.9 + t * m.s) % VW) + VW) % VW;
          R(ctx, mx | 0, (m.y + Math.sin(t + m.d) * 3) | 0, 3, 1, '#9fb3c8');
        }
        ctx.globalAlpha = 1;
      },
    };
  })();

  // ---- docket: filings scrolling past, stamped -------------------------------
  (function () {
    const r = rng(63);
    const far = makeCanvas(240, 240), fg = far.getContext('2d');
    for (let col = 0; col < 3; col++) {
      for (let y = 4; y < 236;) {
        const h = 26 + ((r() * 22) | 0), x = 6 + col * 78;
        if (y + h > 236) break;
        R(fg, x, y, 70, h, '#151a2c'); R(fg, x + 4, y + 4, 30, 2, '#283050');
        for (let ly = y + 10; ly < y + h - 3; ly += 4) R(fg, x + 4, ly, 34 + ((r() * 28) | 0), 1, '#1f2640');
        y += h + 5;
      }
    }
    const mid = makeCanvas(360, 240), mg = mid.getContext('2d');
    const stamps = ['STAYED', 'LIFTED', 'EXEMPT', 'PERMIT', 'FILED', 'URGENT'];
    for (let i = 0; i < 6; i++) {
      const x = 10 + (i % 3) * 120 + ((r() * 20) | 0), y = 14 + ((i / 3) | 0) * 118 + ((r() * 24) | 0);
      R(mg, x, y, 92, 58, '#d8d2bc'); R(mg, x, y, 92, 8, '#b9b09a');
      drawText(mg, 'NO. ' + (24 + i) + '-' + (3100 + i * 7), x + 4, y + 1, '#6b6450');
      for (let ly = y + 13; ly < y + 34; ly += 4) R(mg, x + 5, ly, 44 + ((r() * 36) | 0), 1, '#9a927c');
      R(mg, x + 18, y + 38, 58, 13, '#c8402e'); R(mg, x + 19, y + 39, 56, 11, '#d8d2bc');
      drawText(mg, stamps[i], x + 47, y + 41, '#c8402e', { align: 'center' });
    }
    BG.docket = {
      draw(ctx, camX, t) {
        R(ctx, 0, 0, VW, VH, '#0b0d18');
        const fy = (t * 8) % 240;
        for (let k = -1; k < 1; k++) {
          const ox = ((((camX * 0.15) % 240) + 240) % 240);
          ctx.drawImage(far, -ox, -fy - k * 240); ctx.drawImage(far, 240 - ox, -fy - k * 240);
        }
        const my = (t * 15) % 240;
        const ox2 = ((((camX * 0.45) % 360) + 360) % 360);
        ctx.globalAlpha = 0.55;
        for (let k = -1; k < 1; k++) {
          ctx.drawImage(mid, -ox2, -my - k * 240); ctx.drawImage(mid, 360 - ox2, -my - k * 240);
        }
        ctx.globalAlpha = 1;
      },
      drawFront() {},
    };
  })();

  // ---- bunker interior (boss room) -------------------------------------------
  (function () {
    const r = rng(74);
    const room = makeCanvas(320, VH), g = room.getContext('2d');
    R(g, 0, 0, 320, 100, '#3a3833'); R(g, 0, 100, 320, 60, '#2b2a28');
    for (let x = 0; x < 320; x += 20) R(g, x, 0, 2, 100, '#33312d');
    for (let x = 0; x < 320; x++) {                       // the curved roof of the magazine
      const k = (x - 160) / 160, ay = Math.round(6 + k * k * 46);
      R(g, x, 0, 1, ay, '#191816'); R(g, x, ay, 1, 1, '#55524a');
    }
    for (let y = 30; y < 100; y++) for (let x = 132; x < 188; x++) {
      const yy = y - 30, xx = x - 160;
      if (yy < 8 && xx * xx > (28 * 28) * (1 - ((8 - yy) / 8) * ((8 - yy) / 8)) + 0) continue;
      R(g, x, y, 1, 1, '#0b1030');
    }
    for (let i = 0; i < 16; i++) R(g, 136 + ((r() * 48) | 0), 34 + ((r() * 40) | 0), 1, 1, '#b9c6ea');
    R(g, 130, 30, 2, 70, '#6f6a5e'); R(g, 188, 30, 2, 70, '#6f6a5e');
    drawText(g, 'DOOR REMOVED', 160, 19, '#c9b27a', { align: 'center' });
    for (let dy = 0; dy < 30; dy++) {                    // sand barrier, two stories (in his mind)
      const hw = 40 - Math.round(dy * 1.2);
      R(g, 50 - hw, 100 - dy, hw * 2, 1, dy > 26 ? '#d8bf86' : (dy % 4 === 0 ? '#a88a52' : '#b99a5e'));
    }
    for (let i = 0; i < 3; i++) {                        // the water wall
      const wx = 228 + i * 28;
      R(g, wx, 58, 24, 42, '#1f4f8a'); R(g, wx + 2, 60, 20, 38, '#2f6bb0');
      R(g, wx + 4, 62, 3, 30, '#7fb6e8'); R(g, wx, 58, 24, 2, '#9fc8f0');
    }
    drawText(g, 'WATER WALL', 270, 47, '#7fb6e8', { align: 'center' });
    [80, 250].forEach((lx) => {
      R(g, lx, 0, 1, 26, '#16151a'); R(g, lx - 3, 26, 7, 4, '#2a2d42'); R(g, lx - 2, 29, 5, 2, '#ffe9a8');
      g.globalAlpha = 0.08;
      for (let dy = 0; dy < 60; dy++) { const hw = 3 + dy; R(g, lx - hw, 31 + dy, hw * 2, 1, '#ffe9a8'); }
      g.globalAlpha = 1;
    });
    for (let k = 0; k < 6; k++) {                        // foam blobs at the foot of the walls
      const fx = 96 + k * 22 + ((r() * 8) | 0);
      R(g, fx, 94, 10, 6, '#cfe3f0'); R(g, fx + 2, 92, 6, 2, '#eef7fb');
    }
    BG.bunker = {
      draw(ctx, camX) { drawLooped(ctx, room, camX * 0.5); },
      drawFront() {},
    };
  })();

  // ---- closed: a fenced city at night, a few lit windows, snow ----------------
  (function () {
    const r = rng(91);
    const sky = makeCanvas(VW, VH), sg = sky.getContext('2d');
    ditherGradient(sg, VW, VH, ['#04060c', '#070a14', '#0b101c', '#101624', '#161d2c']);
    for (let i = 0; i < 24; i++) R(sg, (r() * VW) | 0, (r() * 60) | 0, 1, 1, '#5a6388');
    const far = makeCanvas(480, VH), fg = far.getContext('2d');           // slab blocks, mostly dark
    let x = 0;
    while (x < 480) {
      const w = 34 + ((r() * 30) | 0), h = 30 + ((r() * 34) | 0), top = 122 - h, ww = Math.min(w, 480 - x);
      R(fg, x, top, ww, h + 40, '#0d111b'); R(fg, x, top, ww, 1, '#1a2030');
      for (let wy = top + 5; wy < 118; wy += 7) for (let wx = x + 4; wx < x + ww - 4; wx += 6) R(fg, wx, wy, 3, 3, r() < 0.07 ? '#e8c860' : '#111724');
      x += ww + 4 + ((r() * 14) | 0);
    }
    const mid = makeCanvas(480, VH), mg = mid.getContext('2d');           // long sheds, a stack with a red lamp
    for (let i = 0; i < 3; i++) {
      const bx = 20 + i * 160 + ((r() * 30) | 0);
      R(mg, bx, 100, 96, 46, '#151b28'); R(mg, bx, 100, 96, 2, '#273042');
      for (let k = 0; k < 6; k++) for (let dy = 0; dy < 8; dy++) R(mg, bx + k * 16 + dy, 92 + dy, 16 - dy, 1, '#151b28');
      for (let k = 0; k < 5; k++) R(mg, bx + 8 + k * 18, 112, 8, 12, k === 2 ? '#3a4660' : '#0c1018');
      R(mg, bx + 110, 62, 6, 84, '#151b28'); R(mg, bx + 109, 62, 8, 2, '#273042'); R(mg, bx + 112, 58, 2, 2, '#e02f3f');
    }
    const near = makeCanvas(480, VH), ng = near.getContext('2d');         // the fence: posts, mesh, wire on top
    for (let px = 0; px < 480; px += 30) R(ng, px, 100, 2, 48, '#3a404c');
    for (let y = 106; y < 146; y++) for (let fx = 0; fx < 480; fx++) if (((fx + y) % 7 === 0) || ((fx - y + 700) % 7 === 0)) R(ng, fx, y, 1, 1, '#262c36');
    for (let fx = 0; fx < 480; fx++) { R(ng, fx, 104, 1, 1, '#4a505c'); if (fx % 5 === 0) { R(ng, fx, 101, 1, 1, '#6a707c'); R(ng, fx + 1, 102, 1, 1, '#6a707c'); } }
    [[70, 'RESTRICTED'], [300, 'NO ENTRY']].forEach((s) => {
      const w = textWidth(s[1]) + 8;
      R(ng, s[0], 118, w, 11, '#d8d2bc'); R(ng, s[0] + 1, 119, w - 2, 9, '#8a1f1f');
      drawText(ng, s[1], s[0] + 4, 120, '#f4f1e8');
    });
    const snow = [];
    for (let i = 0; i < 46; i++) snow.push({ x: r() * VW, y: r() * VH, s: 10 + r() * 16, d: r() * 6.28 });
    BG.closed = {
      draw(ctx, camX) {
        ctx.drawImage(sky, 0, 0);
        drawLooped(ctx, far, camX * 0.1);
        drawLooped(ctx, mid, camX * 0.28);
        drawLooped(ctx, near, camX * 0.6);
      },
      drawFront(ctx, camX, t) {                             // snow, seen only where the light falls
        for (let i = 0; i < snow.length; i++) {
          const m = snow[i];
          const sx = (((m.x - camX * 0.8 + Math.sin(t * 0.7 + m.d) * 6) % VW) + VW) % VW, sy = (m.y + t * m.s) % VH;
          R(ctx, sx | 0, sy | 0, 1, 1, i % 3 ? '#dfe8f2' : '#9fb0c8');
        }
      },
    };
  })();

  // ---- servers: rows of racks in the dark, status lights, cable trays ----------
  // drawGlow runs after the darkness on a lights-out stage, so the status lights
  // still blink where nothing else can be seen.
  (function () {
    const r = rng(97);
    const sky = makeCanvas(VW, VH), sg = sky.getContext('2d');
    ditherGradient(sg, VW, VH, ['#05070c', '#070a11', '#0a0e17', '#0d121c', '#10161f']);
    const far = makeCanvas(480, VH), fg = far.getContext('2d');            // distant rack rows
    for (let x = 0; x < 480; x += 20) {
      const h = 64 + ((r() * 20) | 0), top = 126 - h;
      R(fg, x, top, 17, h + 30, '#0b1018'); R(fg, x, top, 17, 1, '#151c28');
      for (let y = top + 4; y < 122; y += 5) if (r() < 0.25) R(fg, x + 3 + ((r() * 11) | 0), y, 1, 1, r() < 0.7 ? '#1f4a33' : '#4a3a1f');
    }
    const mid = makeCanvas(480, VH), mg = mid.getContext('2d');            // nearer racks, vents, blank panels
    const leds = [];
    for (let i = 0; i < 12; i++) {
      const x = 6 + i * 40, top = 34 + ((r() * 8) | 0);
      R(mg, x, top, 30, 130 - top, '#111824'); R(mg, x, top, 30, 1, '#232d3d'); R(mg, x, top, 1, 130 - top, '#1a2230');
      for (let y = top + 4; y < 124; y += 6) {
        R(mg, x + 3, y, 24, 4, r() < 0.15 ? '#0c1119' : '#18202d');
        R(mg, x + 3, y + 4, 24, 1, '#0d121a');
        if (r() < 0.75) leds.push({ x: x + 5 + ((r() * 3) | 0) * 3, y: y + 1, c: r(), ph: r() * 6.28, sp: 1.5 + r() * 5 });
        if (r() < 0.35) leds.push({ x: x + 22, y: y + 1, c: r(), ph: r() * 6.28, sp: 0.6 + r() * 2 });
      }
    }
    const near = makeCanvas(480, VH), ng = near.getContext('2d');          // the cable tray overhead
    R(ng, 0, 6, 480, 3, '#1a212c'); R(ng, 0, 6, 480, 1, '#2c3645');
    for (let x = 0; x < 480; x += 24) R(ng, x, 0, 2, 9, '#222a36');
    for (let k = 0; k < 7; k++) {
      const x0 = (r() * 470) | 0, sag = 6 + ((r() * 10) | 0), len = 30 + ((r() * 40) | 0);
      const col = ['#2a3a5a', '#3a2a4a', '#24404a'][k % 3];
      for (let x = 0; x < len && x0 + x < 480; x++) {
        const y = 9 + Math.round(Math.sin((x / len) * 3.1416) * sag);
        R(ng, x0 + x, y, 1, 1, col);
      }
    }
    const ledCol = (l, on) => {
      if (!on) return '#0f1a14';
      return l.c < 0.62 ? '#4dff88' : (l.c < 0.82 ? '#4de3ff' : (l.c < 0.95 ? '#ffb347' : '#ff4d4d'));
    };
    function drawLeds(ctx, camX, t, dim) {
      const off = (((camX * 0.45) % 480) + 480) % 480;
      for (let i = 0; i < leds.length; i++) {
        const l = leds[i];
        let sx = l.x - off;
        if (sx < -2) sx += 480;
        if (sx > VW) continue;
        const on = REDUCED ? l.c < 0.7 : Math.sin(t * l.sp + l.ph) > -0.2;
        if (dim && (!on || i % 3)) continue;
        R(ctx, sx | 0, l.y, 1, 1, ledCol(l, on));
      }
    }
    BG.servers = {
      draw(ctx, camX, t) {
        ctx.drawImage(sky, 0, 0);
        drawLooped(ctx, far, camX * 0.15);
        drawLooped(ctx, mid, camX * 0.45);
        drawLeds(ctx, camX, t, false);
        drawLooped(ctx, near, camX * 0.7);
      },
      drawFront() {},
      drawGlow(ctx, camX, t) { drawLeds(ctx, camX, t, true); },
    };
  })();
}

