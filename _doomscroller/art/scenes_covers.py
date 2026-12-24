#!/usr/bin/env python3
"""ep1_art .. ep6_art: episode covers, 480x320, and ep1_card .. ep6_card, 104x72 crops of the same paintings.
A card is cropped to the one thing you must recognise, shrunk from the painting (not from the cover) and
given more contrast, because at that size light and silhouette do all the work."""
import sys

import numpy as np
from PIL import Image

import scenes_lib as L

X, Y = L.grid()

# grade of the cover: black, white, gamma, saturation; colours; crop of the card in painting px (3:2 is 1440x960);
# grade of the card
COVERS = {
    "ep1": dict(grade=(0.015, 0.97, 1.02, 1.08), n=112, card=(330, 110, 1410, 858), cgrade=(0.05, 0.86, 0.96, 1.25)),
    "ep2": dict(grade=(0.015, 1.00, 0.97, 1.05), n=112, card=(250, 90, 1220, 762), cgrade=(0.06, 0.95, 0.95, 1.12)),
    "ep3": dict(grade=(0.020, 1.00, 1.16, 1.10), n=112, card=(200, 0, 1236, 717), cgrade=(0.04, 0.94, 1.12, 1.18)),
    "ep4": dict(grade=(0.020, 1.00, 1.00, 1.05), n=120, card=(230, 0, 1310, 748), cgrade=(0.06, 0.95, 0.95, 1.12)),
    "ep5": dict(grade=(0.010, 1.00, 0.93, 1.04), n=112, card=(440, 212, 1300, 807), cgrade=(0.03, 0.92, 0.86, 1.05)),
    "ep6": dict(grade=(0.015, 0.99, 0.94, 1.06), n=128, card=(290, 0, 1330, 720), cgrade=(0.05, 0.93, 0.88, 1.12)),
}


def his_hat(raw):
    """ep5: the painter left a plain foil cone on the server room floor. Put his own hat there instead, cut from
    the basement painting, where it is lit from the right too: the screen's cyan becomes the open rack's red."""
    out = raw.copy()
    # floor: fill the cone and its mirror image from the floor on either side, keeping the streaky grain
    x0, x1 = 636, 900
    lf, rt = out[:, x0 - 26:x0 - 2, :3].mean(1), out[:, x1 + 2:x1 + 26, :3].mean(1)
    t = L.ramp(np.arange(x1 - x0, dtype=np.float32), 0, 200)[None, :, None]
    grain = out[:, x1 + 2:x1 + 34, :3] / np.maximum(rt[:, None], 1e-3)
    grain = np.tile(np.concatenate([grain, grain[:, ::-1]], 1), (1, 5, 1))[:, :x1 - x0]
    fill = (lf[:, None] * (1 - t) + rt[:, None] * t) * np.clip(grain, 0.7, 1.35)
    rows = np.arange(960, dtype=np.float32)
    k = (L.ramp(rows, 596, 616) * (1 - L.ramp(rows, 926, 950)))[:, None] * (L.ramp(np.arange(x1 - x0), 0, 14) * (1 - L.ramp(np.arange(x1 - x0), x1 - x0 - 14, x1 - x0)))[None]
    out[:, x0:x1, :3] = out[:, x0:x1, :3] * (1 - k[..., None]) + fill * k[..., None]
    im, _ = L.halves(L.raw("duo_basement_a"))
    x0, y0, x1, y1 = 500, 362, 740, 572
    hat, w, h = im[y0:y1, x0:x1, :3], x1 - x0, y1 - y0
    m = L.poly([(x - x0, y - y0) for x, y in L.HAT], w, h)
    gx, gy = np.meshgrid(np.linspace(0, 1, w, dtype=np.float32), np.linspace(0, 1, h, dtype=np.float32))
    lum = hat @ np.array([0.40, 0.40, 0.20], np.float32)
    f = np.clip((lum - 0.06) / 0.80, 0, 1)
    f = np.clip(f * (0.78 + 0.26 * L.ramp(gx, 0.15, 0.60)) + 0.06 * L.ramp(gx, 0.2, 0.5), 0, 1)
    silver = np.stack([np.interp(f, [0, 0.25, 0.55, 0.8, 1], v) for v in ([0.03, 0.22, 0.52, 0.82, 1], [0.04, 0.25, 0.57, 0.86, 1], [0.08, 0.32, 0.65, 0.92, 1])], -1)
    # red only where the light of the rack grazes it: the right rim, the brim and a few facets
    edge = np.clip(1 - (np.asarray(Image.fromarray(m).resize((w // 8, h // 8), Image.BOX).resize((w, h), Image.BILINEAR)) - 0.5) / 0.42, 0, 1) * L.ramp(gx, 0.45, 0.8)
    k = np.clip(0.75 * edge + 0.55 * L.ramp(gy, 0.80, 1.0) * L.ramp(gx, 0.3, 0.7) + 0.52 * L.ramp(gx, 0.38, 0.80), 0, 0.92)[..., None]
    lit = np.stack([np.interp(f, [0, 0.3, 0.7, 1], v) for v in ([0.12, 0.62, 1.0, 1.0], [0.02, 0.08, 0.30, 0.82], [0.04, 0.10, 0.28, 0.76])], -1)
    col = (silver * (1 - k) + lit * k).astype(np.float32)
    # stand it on the floor, a little askew
    turn, scale, n = np.radians(-7), 1.06, 300
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    pic, sm = np.zeros((n, n, 3), np.float32), np.zeros((n, n), np.float32)
    for dy in (-0.33, 0, 0.33):
        for dx in (-0.33, 0, 0.33):
            u, v = (xx + dx - n / 2) / scale, (yy + dy - n / 2) / scale
            j = np.floor(u * np.cos(turn) - v * np.sin(turn) + w / 2).astype(int)
            i = np.floor(u * np.sin(turn) + v * np.cos(turn) + h / 2).astype(int)
            ok = (i >= 0) & (i < h) & (j >= 0) & (j < w)
            i, j = np.clip(i, 0, h - 1), np.clip(j, 0, w - 1)
            a = m[i, j] * ok / 9
            pic += col[i, j] * a[..., None]
            sm += a
    pic /= np.maximum(sm[..., None], 1e-3)
    ys, xs = np.flatnonzero((sm > 0.5).any(1)), np.flatnonzero((sm > 0.5).any(0))
    box = (slice(ys[0], ys[-1] + 1), slice(xs[0], xs[-1] + 1))
    pic, sm = pic[box], sm[box]
    H2, W2 = sm.shape
    px0, base = 655, 782
    foot = np.array([np.flatnonzero(sm[:, x] > 0.5).max(initial=0) for x in range(W2)])     # the brim, column by column
    for x in range(W2):                                  # mirror image in the polished floor, fading out
        for i in range(120):
            src, y = foot[x] - int(i / 0.72), base - H2 + foot[x] + 2 + i
            if src < 0 or y >= 960:
                break
            al = sm[src, x] * 0.52 * (1 - i / 120) ** 1.1
            out[y, px0 + x, :3] = out[y, px0 + x, :3] * (1 - al) + pic[src, x] * np.array([0.90, 0.55, 0.58]) * al
    gy2, gx2 = np.mgrid[0:960, 0:1440].astype(np.float32)
    shade = np.clip(1 - np.hypot((gx2 - (px0 + W2 * 0.40)) / (W2 * 0.60), (gy2 - (base - 6)) / 15), 0, 1) ** 0.6
    out[..., :3] *= (1 - 0.85 * shade)[..., None]
    out[base - H2:base, px0:px0 + W2, :3] = out[base - H2:base, px0:px0 + W2, :3] * (1 - sm[..., None]) + pic * sm[..., None]
    return np.clip(out, 0, 1).astype(np.float32)


def cover(ep):
    c = COVERS[ep]
    raw = L.raw(ep + "_a")
    if ep == "ep5":
        raw = his_hat(raw)
    im = L.sharpen(L.remap(raw, lambda x, y: (x * 3, y * 3)), 0.45)
    b, w, g, s = c["grade"]
    im = L.curve(im, b, w, g, s)
    if ep == "ep3":                                      # moonlight: colder shadows, darker edges, the tag stays warm
        im = L.mul(im, 1 - 0.30 * np.clip(np.hypot((X - 250) / 300, (Y - 150) / 210) - 0.55, 0, 1))
    im = L.finish(im, n=c["n"], dither=0.14)
    L.save(im, ep + "_art")
    x0, y0, x1, y1 = c["card"]
    kx, ky = (x1 - x0) / 104, (y1 - y0) / 72
    card = L.sharpen(L.remap(raw, lambda x, y: (x0 + x * kx, y0 + y * ky), 104, 72, ss=12), 0.8)
    b, w, g, s = c["cgrade"]
    card = L.finish(L.curve(card, b, w, g, s), n=48, dither=0)
    L.save(card, ep + "_card")


if __name__ == "__main__":
    for ep in sys.argv[1:] or COVERS:
        cover(ep)
