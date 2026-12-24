#!/usr/bin/env python3
"""stringset: the little things that hang on the evidence wall and the marks he makes with a red marker.
Anchors: the pin at the tip of its needle, everything else at its centre."""
import numpy as np

import scenes_lib as L
import pixelize as px

RED = np.array([255, 59, 78], np.float32) / 255

PIN = {".": None, "o": "#3a0d16", "d": "#a81f32", "r": "#ff3b4e", "l": "#ff7a80", "w": "#ffe3df", "s": "#dfe5ec", "g": "#7d8696"}
PIN_ART = [
    "...oooo...",
    "..orrrro..",
    ".orlwrrro.",
    ".orwlrrdo.",
    ".orrrrrdo.",
    ".orrrrddo.",
    "..orrddo..",
    "...oooo...",
    "..sg......",
    "..sg......",
    ".sg.......",
    ".g........"]


def art(rows, colours):
    im = np.zeros((len(rows), len(rows[0]), 4), np.float32)
    for j, row in enumerate(rows):
        for i, c in enumerate(row):
            if colours[c]:
                im[j, i] = [int(colours[c][k:k + 2], 16) / 255 for k in (1, 3, 5)] + [1]
    return im


def take(src, box, w, h, thr=0.45, n=14, sharp=0.4):
    im = px.trim(px.cut(src, box), 0.4)
    im = px.hard_alpha(px.shrink(im, w, h, sharp), thr)
    return px.snap(im, px.palette([im], n), 0)


def marker(src, box, w, h, thr=0.42):
    """A marker stroke: keep the shape, repaint it in string red with a few darker, drier streaks."""
    im = px.trim(px.cut(src, box), 0.4)
    im = px.shrink(im, w, h, 0)
    a = im[..., 3] >= thr
    lum = im[..., :3] @ np.array([0.5, 0.4, 0.1], np.float32)
    lo, hi = np.percentile(lum[a], [8, 85])
    t = np.clip((lum - lo) / max(hi - lo, 1e-3), 0, 1)
    k = np.select([t > 0.55, t > 0.22], [1.0, 0.94], 0.86)
    rim = im[..., 3] < 0.75                              # dry, thin edge
    k = np.where(rim, 0.76, k)
    return np.dstack([RED[None, None, :] * k[..., None] * a[..., None], a]).astype(np.float32)


def build():
    s = L.raw("stringset_a")
    # white scrap: 60 px wide, so its two ragged ends are joined over a soft seam
    a, b = s[78:246, 440:556].copy(), s[78:246, 640:744].copy()
    t = np.linspace(0, 1, 30)[None, :, None]
    white = np.concatenate([a[:, :-30], a[:, -30:] * (1 - t) + b[:, :30] * t, b[:, 30:]], 1)
    # arrow: a shorter shaft
    arrow = np.concatenate([s[318:412, 790:836], s[318:412, 918:1024]], 1)
    whole = (0, 0, 10000, 10000)
    parts = {
        "polaroid": take(s, (30, 66, 196, 254), 60, 68, n=22),
        "note_y": take(s, (228, 78, 400, 248), 52, 48, n=16),
        "note_w": take(white, whole, 60, 48, n=16),
        "note_wide": take(s, (434, 78, 748, 246), 96, 48, n=16),
        "new_tag": take(s, (784, 120, 952, 208), 34, 16, n=10),
        "tape": take(s, (994, 126, 1178, 212), 34, 12, n=8),
        "clip": take(s, (1220, 92, 1288, 234), 10, 28, thr=0.36, n=8, sharp=0.8),
        "pin": art(PIN_ART, PIN),
        "scribble_ring": marker(s, (30, 290, 352, 430), 96, 40),
        "underline": marker(s, (390, 348, 746, 408), 90, 10),
        "arrow": marker(arrow, whole, 40, 24),
        "cross": marker(s, (1072, 290, 1200, 422), 24, 24),
        "check": marker(s, (1256, 290, 1404, 426), 24, 24),
    }
    # the flag and the photo corner in the game's red; the photo area a deep, empty blue-black
    f = parts["new_tag"]
    lum = f[..., 0] / np.median(f[..., 0][f[..., 3] > 0.5])
    f[..., :3] = np.clip(RED * (0.92 * np.clip(lum, 0.25, 1.12))[..., None], 0, 1) * f[..., 3:]
    p = parts["polaroid"]
    lab = px.oklab(p[..., :3])
    win = (p[..., 3] > 0.5) & (lab[..., 0] > 0.25) & (lab[..., 0] < 0.52) & (lab[..., 2] < -0.008)
    xs, ys = np.flatnonzero(win.mean(0) > 0.4), np.flatnonzero(win.mean(1) > 0.4)
    x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
    p[y0:y1, x0:x1, :3] = np.array([24, 27, 42]) / 255
    p[y0, x0:x1, :3] = p[y0:y1, x0, :3] = np.array([11, 10, 20]) / 255
    p[y1 - 1, x0 + 1:x1, :3] = np.array([40, 46, 66]) / 255

    rows = [["polaroid", "note_y", "note_w", "new_tag", "tape"], ["note_wide", "scribble_ring", "clip", "pin"], ["underline", "arrow", "cross", "check"]]
    W = 256
    y, place, cells = 1, {}, []
    for r in rows:
        x, hh = 1, 0
        for name in r:
            im = parts[name]
            h, w = im.shape[:2]
            assert x + w < W, name
            place[name] = (x, y)
            cells.append((name, im))
            x += w + 3
            hh = max(hh, h)
        y += hh + 3
    out = np.zeros((y, W, 4), np.float32)
    meta = {}
    for name, im in cells:
        x, y = place[name]
        h, w = im.shape[:2]
        out[y:y + h, x:x + w] = im
        meta[name] = [x, y, w, h] + ([1, 11] if name == "pin" else [w // 2, h // 2])
    out[..., :3] *= out[..., 3:]
    L.save(out, "stringset", {"type": "parts", "parts": meta, "windows": {"polaroid": [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]}})


if __name__ == "__main__":
    build()
