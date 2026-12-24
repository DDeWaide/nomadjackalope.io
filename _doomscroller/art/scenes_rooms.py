#!/usr/bin/env python3
"""scene_wall, scene_monitor, scene_lineup, scene_crawl: full-screen backdrops the engine writes on.
Run with names to rebuild only some of them: scenes_rooms.py wall crawl"""
import sys

import numpy as np

import scenes_lib as L

X, Y = L.grid()


def pieces(points):
    """Piecewise linear map from final px to painting px: [(final, painting), ...]."""
    a, b = np.array(points, np.float64).T
    return lambda t: np.interp(t, a, b)


def blur(im, r):
    """Small box blur on colour, twice."""
    out = im.copy()
    for _ in range(2):
        p = np.pad(out[..., :3], ((r, r), (r, r), (0, 0)), mode="edge")
        c = np.pad(p.cumsum(0).cumsum(1), ((1, 0), (1, 0), (0, 0)))
        n = 2 * r + 1
        out[..., :3] = (c[n:, n:] - c[:-n, n:] - c[n:, :-n] + c[:-n, :-n]) / (n * n)
    return out


def rect_mask(x0, y0, x1, y1, soft):
    return L.ramp(X, x0, x0 + soft) * (1 - L.ramp(X, x1 - soft, x1)) * L.ramp(Y, y0, y0 + soft) * (1 - L.ramp(Y, y1 - soft, y1))


def wall():
    im = L.sharpen(L.remap(L.raw("wall_a"), lambda x, y: (x * 3, y * 3)), 0.45)
    # quieter, slightly darker cork where the cards go: the grain is halved, the bulb stays the brightest thing
    cork = rect_mask(62, 34, 402, 275, 4)
    for x0, y0, x1, y1 in ((0, 0, 104, 99), (0, 208, 101, 320), (0, 240, 168, 320), (344, 0, 480, 64), (334, 230, 480, 320), (225, 0, 247, 50)):
        cork = np.minimum(cork, np.clip(np.maximum(np.maximum(x0 - X, X - x1), np.maximum(y0 - Y, Y - y1)) / 18, 0, 1))
    m = cork[..., None] * 0.62
    im[..., :3] = im[..., :3] * (1 - m) + blur(im, 2)[..., :3] * m
    im = L.mul(im, 1 - 0.20 * cork * rect_mask(56, 56, 410, 282, 34))
    im = L.boost(im, 0.45, width=0.30, chroma=0.10, light=1.45, sat=1.25, top=0.66)
    im = L.mul(im, 1 - 0.35 * np.clip(np.hypot((X - 240) / 330, (Y - 130) / 235) - 0.62, 0, 1))
    im = L.tidy(L.finish(im, n=96, dither=0.22))
    L.save_scene(im, "scene_wall", {"cards": [66, 50, 334, 222], "bulb": [225, 24, 21, 26]})


def his_reflection(src):
    """The painter gave the reflection a plain cone. Swap in his real hat from the basement painting: mirrored,
    because it is a mirror image, and only a shade brighter than the glass."""
    y0, y1, x0, x1 = 376, 572, 604, 838
    lf, rt = src[y0:y1, x0 - 16:x0, :3].mean(1), src[y0:y1, x1:x1 + 16, :3].mean(1)
    t = np.linspace(0, 1, x1 - x0, dtype=np.float32)[None, :, None]
    bare = lf[:, None] * (1 - t) + rt[:, None] * t
    cone = L.poly([(x - x0, y - y0) for x, y in ((750, 382), (612, 548), (640, 552), (722, 540), (816, 572), (814, 548))], x1 - x0, y1 - y0)
    src[y0:y1, x0:x1, :3] = src[y0:y1, x0:x1, :3] * (1 - cone[..., None]) + bare * cone[..., None]
    room, _ = L.halves(L.raw("duo_basement_a"))
    hx, hy, hw, hh = 500, 362, 240, 212
    lum = (room[hy:hy + hh, hx:hx + hw, :3] @ np.array([0.35, 0.45, 0.2], np.float32))[:, ::-1]
    m = L.poly([(x - hx, y - hy) for x, y in L.HAT], hw, hh)[:, ::-1]
    k, px0, py0 = 0.98, 598, 377
    yy, xx = np.mgrid[0:int(hh * k), 0:int(hw * k)]
    i, j = np.clip((yy + 0.5) / k, 0, hh - 1).astype(int), np.clip((xx + 0.5) / k, 0, hw - 1).astype(int)
    a, v = m[i, j][..., None], lum[i, j][..., None]
    ghost = np.array([0.030, 0.050, 0.070]) + v * np.array([0.105, 0.150, 0.185])
    box = src[py0:py0 + yy.shape[0], px0:px0 + yy.shape[1], :3]
    box[:] = box * (1 - a) + ghost * a
    return src


def monitor():
    src = his_reflection(L.raw("monitor_a"))
    # The glass has to hold a 400 px wide feed. It is widened where it is empty (painting x 980..1240), the row
    # of knobs under the groove at y 838 is widened in its plain middle, and both side margins lose 12 px.
    glass = pieces([(0, 36), ((980 - 36) / 3, 980), ((1240 + 39) / 3, 1240), (480, 1401)])
    knobs = pieces([(0, 36), ((600 - 36) / 3, 600), ((790 + 39) / 3, 790), (480, 1401)])
    im = L.remap(src, lambda x, y: (np.where(y * 3 < 838, glass(x), knobs(x)), y * 3))
    im = L.sharpen(im, 0.45)
    inside = L.ramp(X, 38, 44) * (1 - L.ramp(X, 440, 446)) * L.ramp(Y, 24, 30) * (1 - L.ramp(Y, 258, 264))
    # window glare and reflection step back so that text stays on top
    im = L.mul(im, 1 - 0.55 * inside * (1 - L.ramp(X, 60, 190)) * (1 - L.ramp(Y, 60, 130)))
    im = L.mul(im, 1 - 0.12 * inside)
    im = L.curve(im, black=0.012, gamma=1.0, sat=1.05)
    im = L.finish_focus(im, inside < 0.5, n=36, n_focus=72, dither=0.35, clean=False)
    L.save_scene(im, "scene_monitor", {"tube": [40, 27, 403, 232], "led": [440, 288, 13, 13], "pin": [453, 18, 14, 16]})


def lineup():
    left, _ = L.halves(L.raw("duo_lineup_crawl_a"))
    # The painted height lines do not sit on the pixel grid: take them out here, draw them again below.
    painted = [198, 231, 265, 298, 330, 361, 394, 428, 462, 497, 531]
    for y in painted:
        x0, x1 = 66, 1376
        up, dn = left[y - 9:y - 6, x0:x1].mean(0), left[y + 7:y + 10, x0:x1].mean(0)
        t = np.linspace(0, 1, 13)[:, None, None]
        left[y - 6:y + 7, x0:x1] = up * (1 - t) + dn * t
    kx, ky = left.shape[1] / 480, left.shape[0] / 320
    im = L.sharpen(L.remap(left, lambda x, y: (x * kx, y * ky)), 0.45)
    k = 1 - 0.30 * np.clip(np.hypot((X - 240) / 330, (Y - 140) / 230) - 0.55, 0, 1)
    im = L.mul(im, k)
    im = L.curve(im, black=0.03, white=0.93, gamma=0.94, sat=1.05)
    for i in range(11):
        y, major = 66 + 11 * i, i % 2 == 0
        im[y, 26:456, :3] *= 0.22 if major else 0.42
        im[y + 1, 26:456, :3] = np.clip(im[y + 1, 26:456, :3] * (1.10 if major else 1.05), 0, 1)
        if major:
            im[y - 1:y + 2, 24:27, :3] = im[y - 1:y + 2, 454:457, :3] = np.array([8, 13, 16]) / 255
    for cx in (96, 239, 386):                          # white tape crosses on the floor, one per lamp
        im[223:225, cx - 19:cx + 19, :3] = np.array([206, 214, 196]) / 255
        im[225, cx - 18:cx + 20, :3] *= 0.45
        im[219:229, cx - 4:cx + 5, :3] = np.array([222, 228, 210]) / 255
        im[229, cx - 3:cx + 6, :3] *= 0.45
        im[221, cx - 3:cx, :3] = im[226, cx + 1:cx + 4, :3] = np.array([172, 182, 166]) / 255
    im = L.finish(im, n=72, dither=0.12)
    L.save_scene(im, "scene_lineup", {
        "p1": [42, 34, 108, 190], "p2": [185, 34, 108, 190], "p3": [332, 34, 108, 190],
        "floor": [0, 224, 480, 1], "text": [12, 250, 456, 62]})


def crawl():
    _, right = L.halves(L.raw("duo_lineup_crawl_a"))
    kx = right.shape[1] / 480
    # The far part of the sky (small pins) is pressed together so the horizon comes up to y 128,
    # and the dark plain is drawn out to fill the lower three fifths.
    fy = pieces([(0, 15), (94, 297), (102, 408), (129, 489), (320, 958)])
    im = L.sharpen(L.remap(right, lambda x, y: (x * kx, fy(y))), 0.5)
    sky = 1 - L.ramp(Y, 112, 133)
    im = L.boost(im, 0.42, width=0.5, chroma=0.05, light=1.55, sat=1.35, mask=0.25 + 0.75 * sky, top=0.68)
    im = L.curve(im, black=0.012, white=0.90, gamma=0.90, sat=1.12)
    im = L.mul(im, 1 - 0.55 * L.ramp(Y, 131, 152))
    im = L.finish_focus(im, sky > 0.5, n=20, n_focus=84, dither=0.5, clean=False)
    L.save_scene(im, "scene_crawl", {"text": [40, 134, 400, 186], "horizon": [0, 128, 480, 1]})


if __name__ == "__main__":
    todo = sys.argv[1:] or ["wall", "monitor", "lineup", "crawl"]
    for name in todo:
        globals()[name]()
