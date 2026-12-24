// ---------------------------------------------------------------------------
// Shared by the theme files: soft banks of fog (one dithered picture per size and
// colour, made on first use, then drawn very thin) and beams of light.
// ---------------------------------------------------------------------------
const FOG_SPR = {};
function fogBank(g, x, y, w, h, col, a) {
  if (x > W || x + w < 0 || a <= 0) return;
  const k = w + 'x' + h + col;
  let c = FOG_SPR[k];
  if (!c) {
    c = FOG_SPR[k] = makeCanvas(w, h);
    const q = c.getContext('2d'), im = q.createImageData(w, h), d = im.data, rgb = hexRgb(col);
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const u = (px + 0.5) / w * 2 - 1, v = (py + 0.5) / h * 2 - 1, lump = 0.16 * Math.sin(px * 0.071 + w) + 0.1 * Math.sin(px * 0.17 + h);
      let f = clamp((1 + lump - Math.sqrt(u * u + v * v)) * 1.35, 0, 1);
      f = f * f * (3 - 2 * f) * 5;
      const b = Math.floor(f), up = (f - b) * 16 > LDITHER[(px & 3) + ((py & 3) << 2)] ? 1 : 0, i = (py * w + px) * 4;
      d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = Math.round((b + up) / 5 * 255);
    }
    q.putImageData(im, 0, 0);
  }
  const ga = g.globalAlpha;
  g.globalAlpha = ga * a; g.drawImage(c, Math.round(x), Math.round(y)); g.globalAlpha = ga;
}
// A searchlight beam that adds light: one soft wedge per kind of beam, made on first use, turned to its angle. It ends on the ground (y 256).
const BEAM_SPR = {};
function lightBeam(g, x, y, ang, len, half, col, a) {
  const k = len + '/' + half + col;
  let c = BEAM_SPR[k];
  if (!c) {
    const w = Math.ceil(len), h = Math.ceil(Math.sin(half) * len) * 2;
    c = BEAM_SPR[k] = makeCanvas(w, h);
    const q = c.getContext('2d'), im = q.createImageData(w, h), d = im.data, rgb = hexRgb(col);
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const dy = py + 0.5 - h / 2, r = Math.sqrt(px * px + dy * dy) / len, e = 1 - Math.abs(Math.atan2(dy, px + 0.5)) / half;
      if (e <= 0 || r >= 1) continue;
      const i = (py * w + px) * 4, s = Math.min(1, e * 1.8);
      d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = Math.round(255 * s * s * (3 - 2 * s) * Math.pow(1 - r, 0.8) * (0.55 + 0.45 * e));
    }
    q.putImageData(im, 0, 0);
  }
  g.save();
  g.beginPath(); g.rect(0, 0, W, 256); g.clip();
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); g.imageSmoothingEnabled = true;
  g.translate(x, y); g.rotate(ang); g.drawImage(c, 0, -c.height / 2);
  g.restore();
}
