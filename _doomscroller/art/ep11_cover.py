#!/usr/bin/env python3
"""The cover of episode 011 and its card for the wall, painted by code: three glass tubes on Christmas Eve. He floats in two
of them. The third one is open, and somebody in slippers has walked out of it.

Usage: ep11_cover.py        writes ep11_art (480x320) and ep11_card (104x72) to art/out
A painting may replace it later: same names, same sizes.
"""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

from ep10_cover import H, K, W, ell, lay, mask, smooth
from ep10_road import OUT, art
from lost_a3_kit import clean, hx, palette, px, save, snap, spline

BULBS = ["#ff4a4a", "#ffc24a", "#5fd46a", "#5aa8ff", "#ff7ad0"]
FLOOR = 258.0
Y, X = np.mgrid[:H * K, :W * K].astype(np.float32) / K


def ramp(k, cols):
    k = np.clip(k, 0, 1)
    return np.stack([np.interp(k, np.linspace(0, 1, len(cols)), [hx(c)[i] for c in cols]) for i in range(3)], -1)


def him(frame, scale, turn, flip=False):
    """One pose of his sprite, as large as a man and without its pixels: a mask, and how bright he is."""
    s = art("hero_researcher")
    c = s[(frame // 8) * 72:(frame // 8) * 72 + 72, (frame % 8) * 80:(frame % 8) * 80 + 80]
    if flip:
        c = c[:, ::-1]
    lum = (c[..., :3].mean(-1) * c[..., 3])
    foil = ((c[..., :3].max(-1) - c[..., :3].min(-1)) < .16) * (c[..., :3].mean(-1) > .45) * c[..., 3] * (np.arange(72)[:, None] < 17)
    out = []
    for a, b in ((c[..., 3], .9), (lum, .8), (foil.astype(np.float32), .7)):
        im = Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)).resize((int(80 * scale * K), int(72 * scale * K)), Image.BICUBIC).rotate(turn, Image.BICUBIC)
        out.append(ndi.gaussian_filter(np.asarray(im, np.float32) / 255, scale * K * .34 * b))
    return out


def put(layer, m, cx, cy):
    h, w = m.shape
    x0, y0 = int(cx * K - w / 2), int(cy * K - h / 2)
    a, b = max(0, x0), max(0, y0)
    c, d = min(W * K, x0 + w), min(H * K, y0 + h)
    layer[b:d, a:c] = np.maximum(layer[b:d, a:c], m[b - y0:d - y0, a - x0:c - x0])


def metal(im, x0, x1, y0, y1, dark="#0b1016", mid="#2c3743", lit="#8b9aaa", warm=0.0):
    """A band of steel round a tube, lit from inside the glass and from the left."""
    u = (X - x0) / (x1 - x0)
    m = ((X >= x0) & (X < x1) & (Y >= y0) & (Y < y1)).astype(np.float32)
    k = np.exp(-((u - .2) / .1) ** 2) * .8 + np.exp(-((u - .82) / .07) ** 2) * .3 + .28 * np.sin(np.clip(u, 0, 1) * np.pi)
    col = ramp(k, [dark, mid, lit])
    lay(im, m, np.clip(col + hx("#ffab4a") * warm * np.exp(-((u - .5) / .3) ** 2)[..., None], 0, 1))
    for y, c, a in ((y0, lit, .8), (y1 - 1, dark, .9)):
        lay(im, ((X >= x0) & (X < x1) & (Y >= y) & (Y < y + 1)).astype(np.float32), c, a)
    for i in range(7):
        bx = x0 + (i + .5) * (x1 - x0) / 7
        lay(im, ell(bx, (y0 + y1) / 2, 1.5, 1.5), lit, .55)


def tube(im, cx, r, top, bot, body=None, seed=1, empty=False):
    u = (X - cx) / r
    inside = ((np.abs(u) < 1) & (Y > top) & (Y < bot)).astype(np.float32)
    round_ = np.sqrt(np.clip(1 - u * u, 0, 1))
    v = (Y - top) / (bot - top)
    if not empty:
        n = smooth(H * K, W * K, 26, 40, seed) * .6 + smooth(H * K, W * K, 9, 14, seed + 1) * .4
        k = .20 + .42 * round_ ** 1.4 * (1.05 - .55 * np.abs(v - .32)) + (n - .5) * .24 + np.exp(-((v - .03) / .12) ** 2) * .42 + np.exp(-((v - 1) / .1) ** 2) * .22
        lay(im, inside, ramp(k, ["#1c0c04", "#5c2c08", "#a85a10", "#e6962a", "#ffd374", "#fff4c8"]))
        if body:
            fr, sc, turn, flip, dy = body
            A, L, F = him(fr, sc, turn, flip)
            a, l, f = (np.zeros((H * K, W * K), np.float32) for _ in range(3))
            for dst, src in ((a, A), (l, L), (f, F)):
                put(dst, src, cx, (top + bot) / 2 + dy)
            halo = np.clip(ndi.gaussian_filter(a, 9 * K) * 1.3, 0, 1)
            lay(im, inside * halo, "#ffd88a", .30)                                    # the liquid glows round him
            hard = np.clip((a - .44) / .12, 0, 1) * inside
            l = np.round(np.clip(l * 1.25 - .1, 0, 1) * 4) / 4                               # only the big shapes: through this much liquid nobody has buttons
            lay(im, hard, ramp(ndi.gaussian_filter(l, 1.2 * K), ["#0e0a0c", "#1a1210", "#2c1c14", "#45301c"]), .96)
            lay(im, np.clip((f - .42) / .16, 0, 1) * hard, ramp(.1 + l * .95, ["#8a6630", "#dcb46c", "#fff2cc"]), .9)
            edge = np.clip(ndi.gaussian_gradient_magnitude(a, 1.1 * K) * K * 4.2 - .32, 0, 1) * hard
            lay(im, edge, "#ffcf7a", .55)
        r_ = np.random.default_rng(seed)
        for _ in range(26):                                                          # air on its way up
            bx, by, q = cx + r_.uniform(-.82, .82) * r, r_.uniform(top + 8, bot - 6), r_.uniform(.7, 2.3)
            lay(im, ell(bx, by, q, q) * inside, "#ffeeb8", .55); lay(im, ell(bx - q * .3, by - q * .3, q * .4, q * .4) * inside, "#ffffff", .9)
    else:
        lay(im, inside, ramp(.2 + .3 * round_ + .2 * v, ["#070b10", "#101923", "#1d2a36"]), .82)
        low = bot - 16
        lay(im, inside * (Y > low), ramp(.3 + .5 * round_, ["#3a1c06", "#a85a10", "#ffc860"]))
        lay(im, inside * (np.abs(Y - low) < .8), "#ffe6a0")
        for i in range(3):
            lay(im, inside * (np.abs(u - (-.5 + i * .46) - .02 * np.sin(Y * .2 + i)) < .014) * (Y > top + 20 + i * 24) * (Y < low), "#c87a24", .6)        # it still runs down
    # the glass: a bright left edge, a long reflection, a cold right edge
    for c, w, col, a in ((-.95, .035, "#ffe9b8" if not empty else "#8fa6ba", .75), (-.72, .05, "#fff6dc" if not empty else "#a8bccd", .28), (-.60, .014, "#ffffff", .22), (.93, .05, "#4a6a88", .65)):
        lay(im, inside * np.exp(-((u - c) / w) ** 2), col, a)


def prints(im):
    """Two wet slippers, again and again, out of the third tube and past us."""
    path = spline([(372, 276), (352, 283), (322, 292), (284, 304), (232, 318), (190, 330)], .5)
    d = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(path, axis=0).T))])
    s, i = 6.0, 0
    while s < d[-1] - 6:
        j = np.searchsorted(d, s)
        x, y = path[j]
        k = (y - 250) / 42
        t = path[min(len(path) - 1, j + 6)] - path[j]
        t = t / np.hypot(*t)
        side = (1 if i % 2 else -1) * 5.2 * k
        cx, cy = x - t[1] * side, y + t[0] * side * .5
        a = np.arctan2(t[1], t[0])
        for off, rx, ry in ((2.4, 5.6, 1.75), (-5.2, 2.5, 1.45)):
            dx, dy = X - cx - np.cos(a) * off * k, Y - cy - np.sin(a) * off * k
            p, q = dx * np.cos(a) + dy * np.sin(a), (-dx * np.sin(a) + dy * np.cos(a))
            m = (np.hypot(p / (rx * k), q / (ry * k)) < 1).astype(np.float32)
            lay(im, m, "#4a2c0e", .85)
            lay(im, m * (q < -.5 * k), "#d8963c", .8)
        s += 15.5 * k
        i += 1


def scene():
    h, w = H * K, W * K
    # --- a tiled wall at night, paler toward the tubes
    light = sum(np.exp(-((X - c) / 82) ** 2) * a for c, a in ((84, .5), (236, 1.0))) * np.exp(-((Y - 150) / 150) ** 2) + .25 * np.exp(-((X - 392) / 60) ** 2) * (Y < 200)
    n = smooth(h, w, 44, 30, 3) * .6 + smooth(h, w, 5, 5, 4) * .4
    im = ramp(.16 + .26 * light + (n - .5) * .16 - (Y > 176) * .06, ["#04070c", "#0c141d", "#18242f", "#2b3a45", "#4b5a60"]).astype(np.float32)
    im += hx("#ff9a3a") * (light * .07)[..., None]
    row = np.floor(Y / 15)
    joint = ((Y % 15) < .8) | (((X + (row % 2) * 9) % 18) < .8)
    im[joint & (Y < 176)] *= .66
    tile = np.random.default_rng(8).random((40, 60))[(row % 40).astype(int), (((X + (row % 2) * 9) // 18) % 60).astype(int)]
    im *= (1 + (tile - .5) * .16 * (Y < 176))[..., None]
    im[(Y > 174) & (Y < 177)] = im[(Y > 174) & (Y < 177)] * .5 + hx("#3c4c58") * .4
    # --- pipes under the ceiling
    for y0, y1, a in ((-6, 15, 1), (21, 27, .9)):
        k = np.clip((Y - y0) / (y1 - y0), 0, 1)
        lay(im, ((Y > y0) & (Y < y1)).astype(np.float32), ramp(np.exp(-((k - .3) / .22) ** 2) * .8 + .1, ["#05080c", "#1a242d", "#4e5c68"]), a)
    # --- the floor: wet, and the tubes stand in it upside down
    f = np.clip((Y - FLOOR) / (H - FLOOR), 0, 1)
    im = np.where((Y > FLOOR)[..., None], ramp(.35 - f * .3, ["#03060a", "#0e1720", "#22303a"]), im).astype(np.float32)
    tex = smooth(h, w, 34, 2.2, 12)
    for c, a, r in ((84, .8, 46), (236, 1.1, 58)):
        g = np.exp(-((X - c) / (r * (.72 + f * .5))) ** 2) * np.exp(-f * 1.7) * (Y > FLOOR)
        im += hx("#f08a24") * (g * a * (.20 + np.clip((tex - .36) * 2.6, 0, 1) * .62))[..., None]
    return im


def strings(im):
    r = np.random.default_rng(2)
    xs, k = [-14, 66, 158, 262, 352, 440, 500], 0
    for i in range(len(xs) - 1):
        a, b, sag = xs[i], xs[i + 1], 22 + r.uniform(-3, 5)
        line = spline([(a, 30), (a + (b - a) * .28, 30 + sag * .82), ((a + b) / 2, 30 + sag), (a + (b - a) * .72, 30 + sag * .82), (b, 30)], .3)
        p = np.round(line * K).astype(int)
        ok = (p[:, 0] >= 1) & (p[:, 0] < W * K - 2)
        for dx in range(3):
            for dy in range(4):
                im[p[ok, 1] + dy, np.clip(p[ok, 0] + dx, 0, W * K - 1)] = hx("#070b0c")
        d = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line, axis=0).T))])
        for s in np.arange(7, d[-1], 14.5):
            x, y = line[np.searchsorted(d, s)]
            c = hx(BULBS[k % 5])
            k += 1
            dd = np.hypot(X - x, Y - y - 4)
            im += c * (np.exp(-dd / 5.5) * .55 + np.exp(-dd / 17) * .16)[..., None]
            lay(im, ell(x, y + 1.6, 1.3, 1.5), "#20281e"); lay(im, ell(x, y + 5, 2.2, 3.4), np.clip(c * 1.05, 0, 1)); lay(im, ell(x - .6, y + 4, .8, 1.5), "#fff8ea")


def broken(im, cx, r, top, bot):
    """A hole in the glass, in the shape of somebody in a hurry, and what fell out of it."""
    s = np.random.default_rng(14)
    a = np.linspace(0, 2 * np.pi, 15)[:-1]
    pts = [(cx - 5 + np.cos(t) * (27 + (i % 2) * 9 + s.uniform(-3, 3)), 168 + np.sin(t) * (52 + (i % 2) * 13 + s.uniform(-4, 4))) for i, t in enumerate(a)]
    lay(im, mask(pts), ramp(.1 + .25 * np.clip((Y - 120) / 120, 0, 1), ["#020406", "#0a1118", "#1a2530"]))
    m = mask(pts)
    rimm = np.clip(m - ndi.grey_erosion(m, size=(4, 4)), 0, 1)
    lay(im, rimm, "#d8ecf8", .9)
    for i, p in enumerate(pts):                                                        # cracks run on from every corner
        if i % 2:
            d = np.array(p) - (cx - 5, 168)
            d /= np.hypot(*d)
            q, e = np.array(p, float), np.array(p) + d * s.uniform(9, 26) + s.uniform(-4, 4, 2)
            e[0] = np.clip(e[0], cx - r + 2, cx + r - 2)
            nx = np.array([-d[1], d[0]]) * .5
            lay(im, mask([tuple(q - nx), tuple(q + nx), tuple(e)]), "#b8d0e0", .85)
    wob = (smooth(H * K, W * K, 11, 3.2, 21) - .5) * .95                                  # a puddle has no compasses
    for rx, ry, dy, col, al in ((74, 15, 274, "#3a200a", .9), (66, 12.5, 274, "#8a4f14", .92), (58, 9, 273.4, "#c87c22", .92)):
        lay(im, ((np.hypot((X - cx + 16) / rx, (Y - dy) / ry) + wob) < .86).astype(np.float32) * (Y > FLOOR + 3), col, al)
    lay(im, ((np.hypot((X - cx + 30) / 34, (Y - 271.5) / 3.6) + wob * 1.3) < .8).astype(np.float32), "#ffd684", .85)
    for _ in range(26):
        x, y, q = s.uniform(cx - 74, cx + 46), s.uniform(262, 290), s.uniform(1.6, 5)
        t = s.uniform(0, 6.3)
        lay(im, mask([(x + np.cos(t) * q, y + np.sin(t) * q * .5), (x + np.cos(t + 2.2) * q, y + np.sin(t + 2.2) * q * .5), (x + np.cos(t + 4) * q * .7, y + np.sin(t + 4) * q * .35)]), s.choice(["#dff0fa", "#8fb0c4", "#ffd898"]), .9)


def main():
    im = scene()
    for cx, r, a, b, kind in ((84, 46, 50, 240, dict(body=(1, 2.15, -5, True, 10), seed=5)), (236, 60, 44, 244, dict(body=(0, 2.62, 4, False, 8), seed=9)), (392, 50, 50, 240, dict(seed=13, empty=True))):
        tube(im, cx, r, a, b, **kind)
        if kind.get("empty"):
            broken(im, cx, r, a, b)
        w = 0 if kind.get("empty") else .22
        metal(im, cx - r - 5, cx + r + 5, a - 15, a + 3, warm=w)
        metal(im, cx - r - 2, cx + r + 2, a - 30, a - 14, mid="#1c2630", lit="#5a6876")
        metal(im, cx - r - 6, cx + r + 6, b - 3, b + 12, warm=w)
        metal(im, cx - r - 11, cx + r + 11, b + 12, b + 25, mid="#202b36", lit="#74838f")
    strings(im)
    prints(im)
    # a keycard on the floor: it opened everything
    q = [(300, 279), (318, 275.5), (322, 282), (304, 286)]
    lay(im, mask([(x + 1.5, y + 2) for x, y in q]), "#03060a", .8); lay(im, mask(q), "#e6ecf2"); lay(im, mask([(301, 280.6), (319, 277.2), (319.9, 278.8), (302, 282.3)]), "#3f7ad8"); lay(im, mask([(306, 283), (311, 282), (312, 283.6), (307, 284.6)]), "#9aa8b6")
    vig = np.clip(1.14 - (((X - 236) / 320) ** 2 + ((Y - 160) / 230) ** 2) * .42, .42, 1)[..., None]
    im = np.clip(im * vig, 0, 1).astype(np.float32)
    full = np.dstack([im, np.ones(im.shape[:2], np.float32)])
    a = px.grade(px.shrink(full, W, H, .7), .96, 1.06)
    out = clean(snap(a, palette([a], 80), .22), .03, 1)
    out[..., 3] = 1
    save(out, "ep11_art")
    # the card for the wall: the middle tube, and a little of the others
    x0, y0, cw = 120, 24, 300
    c = px.grade(px.shrink(full[y0 * K:(y0 + int(cw * 72 / 104)) * K, x0 * K:(x0 + cw) * K], 104, 72, .9), .92, 1.1)
    c = snap(c, palette([c], 44), .12)
    c[..., 3] = 1
    save(c, "ep11_card")


if __name__ == "__main__":
    main()
