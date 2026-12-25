#!/usr/bin/env python3
"""The lost tapes, last look: small corrections on finished pictures, pixel by pixel, after everybody else (lost_a1.py to lost_a8.py) is done.
Every step looks first whether it has been done already, so this can run again after a sheet has been made anew.
Run:  python3 lost_d1.py [step ...]
"""
import json
import pathlib
import sys

import numpy as np
from PIL import Image

OUT = pathlib.Path(__file__).parent / "out"
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0


def load(name):
    return np.asarray(Image.open(OUT / f"{name}.png").convert("RGBA")).copy()


def save(name, a):
    """Hard alpha and few colours stay a palette picture (smaller), everything else RGBA."""
    im = Image.fromarray(a, "RGBA")
    if len(im.getcolors(1 << 20) or [0] * 999) <= 255 and set(np.unique(a[..., 3])) <= {0, 255}:
        flat = a.reshape(-1, 4).copy()
        flat[flat[:, 3] == 0] = 0
        cols, idx = np.unique(flat, axis=0, return_inverse=True)
        if not (cols[0] == 0).all():
            cols, idx = np.vstack([[0, 0, 0, 0], cols]), idx + 1
        p = Image.fromarray(idx.reshape(a.shape[:2]).astype(np.uint8), "P")
        p.putpalette(sum((c[:3].tolist() for c in cols), []))
        p.save(OUT / f"{name}.png", optimize=True, transparency=0)
    else:
        im.save(OUT / f"{name}.png", optimize=True)


def rgb(h):
    return [int(h[i:i + 2], 16) for i in (1, 3, 5)]


# ---- a dark line round the paper plane ---------------------------------------------------
# The others have one. Without it, it melts into lit letters and pale fog.
def pplane():
    a = load("en_pplane")
    ink = rgb("#0d1020")
    if (a[..., :3][a[..., 3] > 0] == ink).all(-1).any():
        return "was done"
    on = a[..., 3] > 0
    cell = 48
    for x0 in range(0, a.shape[1], cell):
        m = on[:, x0:x0 + cell]
        g = np.zeros_like(m)
        g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]
        e = g & ~m
        a[:, x0:x0 + cell][e] = ink + [255]
    save("en_pplane", a)
    return "outlined"


# ---- the light boxes of the airport -----------------------------------------------------------
# One of them shows a beach (ad() in lost_a2.py). Two more pictures, so that it is not the same holiday at every gate: a mountain, a city.
PW, PH = 24, 69


def ramp(stops, y0, y1, w=PW):
    """Rows y0..y1 run through the colours of stops, one dithered step at a time."""
    out = np.zeros((y1 - y0, w, 3), np.uint8)
    cols = np.array([rgb(c) for c in stops])
    for y in range(y1 - y0):
        f = y / max(1, y1 - y0 - 1) * (len(cols) - 1)
        for x in range(w):
            k = int(f) + (1 if f - int(f) > BAYER[y & 3, x & 3] else 0)
            out[y, x] = cols[min(k, len(cols) - 1)]
    return out


def dot(im, x, y, w, h, c):
    im[max(0, y):max(0, y + h), max(0, x):max(0, x + w)] = rgb(c)


def mountain():
    im = np.zeros((PH, PW, 3), np.uint8)
    im[0:PH] = ramp(["#2b466c", "#486a8f", "#6f8aa3", "#a8938a", "#c08a6c"], 0, PH)
    peak = lambda x, cx, top, s, sd: top + abs(x - cx) * s + ((x * 7 + sd) % 5) * 0.5 + ((x * 3 + sd) % 4) * 0.4
    for x in range(PW):
        for cx, top, s, body, snow, line, sd in ((20, 27, 1.5, "#41597a", "#71879a", 9, 3), (10, 19, 2.0, "#2b4059", "#93a7b4", 13, 1)):
            t = int(peak(x, cx, top, s, sd))
            for y in range(max(0, t), 58):
                lit = x > cx - (y - t) // 6
                edge = t + line - abs(x - cx) * 0.55 + ((x * 5 + sd) % 4)
                im[y, x] = rgb(snow) if y < edge else rgb(body)
                if not lit:
                    im[y, x] = im[y, x] * 0.72
    im[56:PH] = ramp(["#33546a", "#253f55", "#1b3044"], 56, PH)
    for x in range(PW):                                                      # firs along the lake
        h = 3 + (x * 5) % 6 if x % 3 else 8 + (x * 7) % 4
        dot(im, x, 58 - h, 1, h, "#14242c")
    for k in range(7):
        dot(im, 4 + (k * 7) % 11, 60 + k * 2, 8 - k // 2, 1, "#5f8093" if k < 3 else "#3f5f74")
    return im


def city():
    im = np.zeros((PH, PW, 3), np.uint8)
    im[0:PH] = ramp(["#1a1d44", "#3a2f66", "#7a4a78", "#c06f70", "#dc9a6a"], 0, PH)
    for y in range(-4, 5):
        r = int((16 - y * y) ** 0.5)
        dot(im, 21 - r, 11 + y, 2 * r + 1, 1, "#dcd6b8")
    for y in range(-3, 3):
        r = int((9 - y * y) ** 0.5)
        dot(im, 23 - r, 10 + y, 2 * r, 1, "#23224a")
    for x0, w, top, c in ((0, 5, 38, "#4a3a66"), (6, 4, 30, "#4a3a66"), (11, 6, 42, "#4a3a66"), (18, 4, 26, "#4a3a66"), (23, 5, 36, "#4a3a66")):
        dot(im, x0, top, w, 60, c)
    for x0, w, top in ((0, 7, 50), (3, 3, 45), (8, 7, 44), (11, 1, 37), (16, 5, 53), (21, 7, 47), (24, 2, 43)):
        dot(im, x0, top, w, 60, "#16182e")
    for x in range(1, PW, 2):
        for y in range(47, 66, 3):
            if (im[y, x] == rgb("#16182e")).all() and (x * 13 + y * 7) % 5 < 3:
                im[y, x] = rgb("#e8b866" if (x + y) % 3 else "#8fb6c9")
    im[66:PH] = ramp(["#2a2a4c", "#1a1c36"], 66, PH)
    for k in range(9):
        dot(im, (k * 11) % 25, 67 + (k * 5) % 7, 3, 1, "#b98a5e" if k % 3 else "#6f86a0")
    return im


def posters():
    j = json.loads((OUT / "props_gate.json").read_text())
    a = load("props_gate")
    if "poster1" in j["parts"]:                                              # painted anew every time
        a = a[:j["parts"]["poster1"][1] - 1]
        del j["parts"]["poster1"], j["parts"]["poster2"]
    h, w = a.shape[:2]
    b = np.zeros((h + PH + 1, w, 4), np.uint8)
    b[:h] = a
    x = np.arange(PW)
    tube = np.select([x < 3, x < 10, x < 13, x < 16, x < 21], [0.86, 1.04, 0.92, 0.8, 0.72], 0.8)      # the lamps behind them are still to be seen
    for k, f in enumerate((mountain, city)):
        im = f().astype(float) * 0.94 * tube[None, :, None]
        im[0] *= 0.6; im[:, 0] *= 0.7; im[:, -1] *= 0.7
        x0 = 1 + k * (PW + 2)
        b[h + 1:h + 1 + PH, x0:x0 + PW, :3] = np.clip(np.round(im / 8.226) * 8.226, 0, 255).astype(np.uint8)
        b[h + 1:h + 1 + PH, x0:x0 + PW, 3] = 255
        j["parts"]["poster%d" % (k + 1)] = [x0, h + 1, PW, PH, 12, PH]
    save("props_gate", b)
    (OUT / "props_gate.json").write_text(json.dumps(j))
    return "two posters"


# ---- the near things in the supermarket ---------------------------------------------------------
# Black all over, a stack of baskets in front of the ice looked like a hole in it. Now their upper edges catch the cold light, and
# there is something to be seen of what they are.
def near_market():
    a = load("fg_market")
    low = a[200:]
    on = low[..., 3] > 0
    if low[..., :3][on].max() > 100:
        return "was done"
    c = low[..., :3].astype(float)
    c[on] = c[on] * 1.7 + np.array([2, 4, 6])
    up = np.zeros_like(on); up[1:] = on[:-1]
    up2 = np.zeros_like(on); up2[2:] = on[:-2]
    lf = np.zeros_like(on); lf[:, 1:] = on[:, :-1]
    top, second, side = on & ~up, on & up & ~up2, on & ~lf
    c[side] = c[side] * 0.5 + np.array(rgb("#29505f")) * 0.5
    c[second] = c[second] * 0.6 + np.array(rgb("#29505f")) * 0.4
    for x0, x1, y0, step in ((236, 298, 88, 9), (1160, 1216, 90, 8)):       # the baskets: a rim for each, and slats between the rims
        for y in range(y0, 120):
            for x in range(x0, x1 + 1):
                if on[y, x] and not top[y, x] and not side[y, x]:
                    k = (y - y0) % step
                    bow = round(((x - (x0 + x1) / 2) / 31) ** 2 * 3)         # they bulge towards us
                    k = (y - y0 - bow) % step if y - y0 - bow >= 0 else 9
                    if k < 2:
                        c[y, x] = rgb("#2b5260" if k == 0 else "#183440")
                    elif k < 9 and (x - x0) % 4 < 2:
                        c[y, x] = rgb("#112630")
    c[top] = np.array(rgb("#4f8799"))
    low[..., :3] = np.where(on[..., None], np.clip(c, 0, 255), 0).astype(np.uint8)
    save("fg_market", a)
    return "lit from above"


# ---- the ground of the server hall ---------------------------------------------------------------
# A hill is put together from its three rows of fill, and every cable that was cut at the edge of a tile could be counted. The deeper, the
# less is to be seen of them now.
def quiet_ground():
    a = load("tiles_watch")
    fill = a[48:144, :, :3].astype(float)
    base = np.median(fill, axis=1, keepdims=True)
    if np.abs(fill[40:] - base[40:]).mean() < 1.8:
        return "was done"
    y = np.arange(96)[:, None, None]
    k = np.interp(y, [0, 12, 34, 96], [1, 1, 0.5, 0.42])
    a[48:144, :, :3] = np.clip(np.round(base + (fill - base) * k), 0, 255).astype(np.uint8)
    save("tiles_watch", a)
    return "quieter"


# ---- the round mirrors of the server hall ----------------------------------------------------------
# He is in every one of them, and he should be the first thing one sees of them, not the pale ring.
def mirror_ring():
    j = json.loads((OUT / "props_watch.json").read_text())
    x, y, w, h = j["parts"]["mirror"][:4]
    a = load("props_watch")
    q = a[y:y + h, x:x + w].copy()
    on = q[..., 3] > 0
    if q[..., :3][on].max() < 180:
        return "was done"
    c = q[..., :3].astype(float)
    c[on] = c[on] * np.array([0.66, 0.64, 0.7])
    a[y:y + h, x:x + w, :3] = np.where(on[..., None], np.round(c), q[..., :3]).astype(np.uint8)
    save("props_watch", a)
    return "dimmed"


# ---- the near things in the airport ---------------------------------------------------------------
# The same here, but fainter: the light comes from far away.
def near_gate():
    a = load("fg_gate")
    low = a[200:]
    on = low[..., 3] > 0
    if low[..., :3][on].max() > 70:
        return "was done"
    c = low[..., :3].astype(float)
    c[on] = c[on] * 1.35 + np.array([1, 2, 4])
    up = np.zeros_like(on); up[1:] = on[:-1]
    lf = np.zeros_like(on); lf[:, 1:] = on[:, :-1]
    side = on & ~lf & up
    c[side] = c[side] * 0.5 + np.array(rgb("#233653")) * 0.5
    c[on & ~up] = np.array(rgb("#3a5479"))
    low[..., :3] = np.where(on[..., None], np.clip(c, 0, 255), 0).astype(np.uint8)
    save("fg_gate", a)
    return "a faint edge"


STEPS = {"pplane": pplane, "posters": posters, "near_market": near_market, "near_gate": near_gate, "quiet_ground": quiet_ground, "mirror_ring": mirror_ring}
if __name__ == "__main__":
    for n in [k for k in sys.argv[1:] if k in STEPS] or STEPS:
        print(n, STEPS[n]())
