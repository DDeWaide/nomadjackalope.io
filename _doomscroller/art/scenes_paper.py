#!/usr/bin/env python3
"""scene_file (the case file at night) and scene_news (the kitchen table in the morning).
Both are flat pictures from straight above with a big blank sheet the engine prints on."""
import sys

import numpy as np

import scenes_lib as L

X, Y = L.grid()


def bridge(im, x0, y0, x1, y1, axis, m=6):
    """Paint over a printed line: blend from what lies on one side of the box to what lies on the other."""
    if axis == 0:
        a, b = im[y0 - m:y0, x0:x1].mean(0), im[y1:y1 + m, x0:x1].mean(0)
        t = np.linspace(0, 1, y1 - y0)[:, None, None]
        im[y0:y1, x0:x1] = a[None] * (1 - t) + b[None] * t
    else:
        a, b = im[y0:y1, x0 - m:x0].mean(1), im[y0:y1, x1:x1 + m].mean(1)
        t = np.linspace(0, 1, x1 - x0)[None, :, None]
        im[y0:y1, x0:x1] = a[:, None] * (1 - t) + b[:, None] * t


PIN = {".": None, "o": "#2a0d12", "d": "#8f1f2c", "r": "#d8303f", "h": "#ff8d86", "s": "#c9ced6", "g": "#6f7684"}
PIN_A = ["..ooo.....", ".orrro....", "orhrrdo...", "orrrddo...", ".odddogs..", "..ooo..gs.", "........gs"]       # lying, needle to the right
PIN_B = ["...ooo.", "..orrho", "..orrro", "..odrdo", ".gsooo.", "gs.....", "g......"]


def stamp_px(im, art, x0, y0, colours):
    """Draw a little hand-made pixel picture, with a soft shadow one pixel down."""
    for j, row in enumerate(art):
        for i, c in enumerate(row):
            if colours[c]:
                im[y0 + j + 1, x0 + i + 1, :3] *= 0.55
    for j, row in enumerate(art):
        for i, c in enumerate(row):
            if colours[c]:
                im[y0 + j, x0 + i, :3] = [int(colours[c][k:k + 2], 16) / 255 for k in (1, 3, 5)]


def file():
    im, _ = L.halves(L.raw("duo_file_news_a"))
    bridge(im, 484, 84, 550, 236, 1)                     # the clip on the sheet would sit under the text
    # the painted pins came out lumpy: bare wood here, two clean ones drawn below
    wood = im[596:738, 1450:1592].copy()
    patch = np.concatenate([wood, wood[::-1]])[:196]
    hole, y0, x0 = np.ones((196, 142), np.float32), 742, 1636
    for a in range(16):
        hole[a], hole[-1 - a] = np.minimum(hole[a], a / 16), np.minimum(hole[-1 - a], a / 16)
        hole[:, a], hole[:, -1 - a] = np.minimum(hole[:, a], a / 16), np.minimum(hole[:, -1 - a], a / 16)
    patch *= im[y0:y0 + 196, x0:x0 + 142].mean() / patch.mean() * 0.95
    im[y0:y0 + 196, x0:x0 + 142] = im[y0:y0 + 196, x0:x0 + 142] * (1 - hole[..., None]) + patch * hole[..., None]
    im[..., 3] = 1
    k = 891 / 244                                        # one plain zoom: the sheet becomes 244 x 286 px
    pic = L.sharpen(L.remap(im, lambda x, y: (422 + (x - 96) * k, 108 + (y - 18) * k), ss=8), 0.45)
    sheet = L.ramp(X, 96, 99) * (1 - L.ramp(X, 337, 340)) * L.ramp(Y, 18, 21) * (1 - L.ramp(Y, 301, 304))
    pic = L.mul(pic, 1 - 0.42 * np.clip(np.hypot((X - 190) / 330, (Y - 130) / 240) - 0.60, 0, 1) * (1 - sheet))
    pic = L.boost(pic, 0.45, width=0.4, chroma=0.07, light=1.18, sat=1.2, mask=1 - sheet, top=0.62)
    pic = L.tidy(L.finish(pic, n=96, dither=0.16))
    # clean one-pixel edges for the sheet
    pic[19:304, 337:340] = pic[19:304, 334:337]
    pic[19:304, 96:98] = pic[19:304, 99:101]
    pic[18:20, 97:339] = pic[20:22, 97:339]
    pic[302:304, 97:339] = pic[299:301, 97:339]
    pic[18, 97:339, :3], pic[18:304, 96, :3] = np.array([250, 234, 202]) / 255, np.array([246, 226, 190]) / 255
    pic[17, 96:341, :3] = pic[16, 96:341, :3] * 0.85
    pic[19:305, 340, :3], pic[304, 98:341, :3] = np.array([46, 28, 20]) / 255, np.array([46, 28, 20]) / 255
    pic[20:305, 341, :3] *= 0.6
    stamp_px(pic, PIN_A, 440, 203, PIN)
    stamp_px(pic, PIN_B, 455, 218, PIN)

    def r(x0, y0, x1, y1):
        a, b = 96 + (x0 - 422) / k, 18 + (y0 - 108) / k
        c, d = min(480, 96 + (x1 - 422) / k), min(320, 18 + (y1 - 108) / k)
        a, b = max(a, 0), max(b, 0)
        return [a, b, c - a, d - b]
    L.save_scene(pic, "scene_file", {"sheet": [98, 20, 240, 282], "stamp": r(1612, 400, 1872, 684), "pad": r(1448, 28, 1812, 430)})


def news():
    _, im = L.halves(L.raw("duo_file_news_a"))
    # take every printed line off the page
    bridge(im, 200, 150, 1384, 192, 0)
    bridge(im, 200, 1102, 1384, 1124, 0)
    bridge(im, 760, 120, 790, 1170, 1)
    bridge(im, 1364, 200, 1384, 1100, 1)
    im[50:114, 130:246] = im[50:114, 250:366]                 # no leaves poking into the corner

    # the page fills x 10..376, y 8..312
    def page_map(x, y):
        return np.interp(x, [0, 10, 376, 385, 420], [145, 185, 1400, 1436, 1576]), np.interp(y, [0, 8, 312, 320], [63, 95, 1182, 1214])
    pic = L.remap(im, page_map, ss=8)

    # mug, plate and hat each get their own plain zoom in the strip beside it, and melt into each other
    def strip(k, ax, ay, fy):
        return L.remap(im, lambda x, y: (ax + (x - 387) * k, ay + (y - fy) * k), ss=8)
    side = strip(3.95, 1447, 453, 114)
    t = L.ramp(Y, 110, 115)[..., None]
    side = strip(3.70, 1447, 44, 8) * (1 - t) + side * t
    t = L.ramp(Y, 211, 217)[..., None]
    side = side * (1 - t) + strip(4.12, 1450, 866, 217) * t
    t = L.ramp(X, 384, 392)[..., None]
    pic = L.sharpen((pic * (1 - t) + side * t).astype(np.float32), 0.40)
    page = L.ramp(X, 10, 13) * (1 - L.ramp(X, 372, 376)) * L.ramp(Y, 8, 12) * (1 - L.ramp(Y, 306, 311))
    pic = L.curve(pic, black=0.04, white=0.955, gamma=0.90, sat=1.08)
    # daylight evens out over the page so that print reads the same in both columns
    lab = page[..., None] * 0.34
    pic[..., :3] = pic[..., :3] * (1 - lab) + np.array([238, 228, 212]) / 255 * lab
    pic = L.finish(pic, n=96, dither=0.10)
    ink = np.array([62, 54, 70]) / 255
    for y, a in ((34, 0.85), (35, 0.85), (38, 0.7)):
        pic[y, 20:367, :3] = pic[y, 20:367, :3] * (1 - a) + ink * a
    pic = L.finish(pic, n=100, dither=0)
    L.save_scene(pic, "scene_news", {"page": [12, 10, 362, 300], "masthead": [20, 13, 347, 19], "col1": [20, 44, 168, 260], "col2": [199, 44, 168, 260]})


if __name__ == "__main__":
    for name in sys.argv[1:] or ["file", "news"]:
        globals()[name]()
