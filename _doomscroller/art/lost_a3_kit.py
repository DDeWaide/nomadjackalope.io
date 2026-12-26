#!/usr/bin/env python3
"""The painter's kit behind lost_a3.py (the place `watch` of episode 008): recolouring in OKLab, layers that wrap around,
and small painters for cables, monitors and cameras. Pictures are float32 HxWx4 in 0..1 with straight alpha, as in
tools/pixelize.py.

Raw paintings are not in the repo. They live in GEN (default /home/claude/work/gen, or set DS_GEN_ROOT) and come from the
ElevenLabs flow 6itEwJpdR17ZXVRCvYaq; nothing new was painted for this place.
"""
import json
import os
import pathlib
import sys

import numpy as np
from scipy import ndimage as ndi

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "tools"))
import pixelize as px  # noqa: E402
from pixelize import bbox, from_oklab, hard_alpha, load, oklab, palette, save, shrink, snap  # noqa: E402,F401

GEN = pathlib.Path(os.environ.get("DS_GEN_ROOT", "/home/claude/work/gen"))
_raw = {}


# ---- reading and recolouring --------------------------------------------------------------------
def crop(name, x0, y0, x1, y1):
    if name not in _raw:
        _raw[name] = load(GEN / f"{name}.png")
    return _raw[name][y0:y1, x0:x1].copy()


def hx(s):
    if not isinstance(s, str):
        return np.asarray(s, np.float32)
    s = s.lstrip("#")
    return np.array([int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def remap(im, stops, keep=0.0, turn=0.0):
    """Repaint by lightness: stops [(L, '#hex')], blended in OKLab. keep = how much of the old colour stays, turned by `turn` degrees."""
    lab = oklab(im[..., :3])
    xs, cs = [s[0] for s in stops], np.array([oklab(hx(s[1])[None])[0] for s in stops])
    out = np.stack([np.interp(lab[..., 0], xs, cs[:, i]) for i in range(3)], -1)
    if keep:
        r, a, b = np.deg2rad(turn), lab[..., 1], lab[..., 2]
        out[..., 1] += keep * (a * np.cos(r) - b * np.sin(r))
        out[..., 2] += keep * (a * np.sin(r) + b * np.cos(r))
    return np.dstack([np.clip(from_oklab(out), 0, 1), im[..., 3]]).astype(np.float32)


def tone(im, ys, cs, ls=None, warm=.010):
    """Settle the colours by height: cs = how strong they stay at the rows ys, ls = how light. Lights turn warm grey, shadows
    violet; what glows by itself is left alone."""
    lab = oklab(im[..., :3])
    row = np.arange(im.shape[0])
    c = np.interp(row, ys, cs)[:, None]
    hot = np.clip((np.hypot(lab[..., 1], lab[..., 2]) - .13) / .05, 0, 1)
    c = c * (1 - hot) + hot
    L = lab[..., 0]
    u = np.clip((L - .26) / .3, 0, 1) * (1 - hot)
    lab[..., 1] *= c * (.86 + .1 * u + .14 * hot)
    lab[..., 2] = lab[..., 2] * c + warm * u - .006 * (1 - u) * (1 - hot) * np.clip(L / .2, 0, 1)
    if ls is not None:
        lab[..., 0] = L * (np.interp(row, ys, ls)[:, None] * (1 - hot) + hot)
    return np.dstack([np.clip(from_oklab(lab), 0, 1), im[..., 3]]).astype(np.float32)


# ---- layers ---------------------------------------------------------------------------------------
def q(im, k, s=.55):
    """k source pixels become one."""
    return shrink(im, max(1, round(im.shape[1] / k)), max(1, round(im.shape[0] / k)), s)


def flip(im):
    return im[:, ::-1].copy()


def blank(w, h, col=None):
    a = np.zeros((h, w, 4), np.float32)
    if col:
        a[..., :3], a[..., 3] = hx(col), 1
    return a


def paste(dst, im, x, y, wrap=True, a=1.0):
    """Lay a picture over another at the top left (x, y); with wrap it runs around the right edge."""
    H0, W0 = dst.shape[:2]
    h, w = im.shape[:2]
    x, y = int(round(x)), int(round(y))
    y0, y1 = max(0, y), min(H0, y + h)
    if y1 <= y0:
        return dst
    cols = np.arange(x, x + w)
    ok = np.ones(w, bool) if wrap else (cols >= 0) & (cols < W0)
    cx, s = (cols % W0)[ok], im[y0 - y:y1 - y][:, ok]
    d, al = dst[y0:y1][:, cx], s[..., 3:] * a
    oa = al + d[..., 3:] * (1 - al)
    rgb = (s[..., :3] * al + d[..., :3] * d[..., 3:] * (1 - al)) / np.maximum(oa, 1e-4)
    b = dst[y0:y1]
    b[:, cx] = np.dstack([rgb, oa])
    dst[y0:y1] = b
    return dst


def rect(dst, x, y, w, h, col, a=1.0, wrap=True):
    s = np.zeros((int(h), int(w), 4), np.float32)
    s[..., :3], s[..., 3] = hx(col) if isinstance(col, str) else col, 1
    return paste(dst, s, x, y, wrap, a)


def edge_box(im, x, y, w, h, face, lit, dark, a=1.0, wrap=True):
    """A plate that sticks out a little: lit on top and left, dark below and right."""
    rect(im, x, y, w, h, face, a, wrap)
    rect(im, x, y, w, 1, lit, a, wrap)
    rect(im, x, y, 1, h, lit, a * .55, wrap)
    rect(im, x, y + h - 1, w, 1, dark, a, wrap)
    rect(im, x + w - 1, y, 1, h, dark, a * .8, wrap)


def poly(im, pts, col0, col1=None, edge=None, a=1.0):
    """A filled polygon, col0 on its left side running to col1 on its right, with a bright left edge if wanted. Returns its mask."""
    p = np.array(pts, float)
    h, w = im.shape[:2]
    n = len(p)
    yy, xx = np.mgrid[:h, :w] + .5
    ins = np.ones((h, w), bool)
    turn = np.sign(sum(p[i][0] * p[(i + 1) % n][1] - p[(i + 1) % n][0] * p[i][1] for i in range(n)))
    for i in range(n):
        s, e = p[i], p[(i + 1) % n]
        ins &= ((e[0] - s[0]) * (yy - s[1]) - (e[1] - s[1]) * (xx - s[0])) * turn >= -.02
    x0, x1 = p[:, 0].min(), p[:, 0].max()
    k = np.clip((xx - x0) / max(1, x1 - x0), 0, 1)[..., None]
    c = hx(col0) * (1 - k) + hx(col0 if col1 is None else col1) * k
    im[ins, :3], im[ins, 3] = im[ins, :3] * (1 - a) + c[ins] * a, 1
    if edge is not None:
        rim = ins & ~ndi.binary_erosion(ins, border_value=0) & (xx < p[:, 0].mean() + (x1 - x0) * .05)
        im[rim, :3] = hx(edge)
    return ins


def noise(w, h, sx, sy=None, seed=0, loop=True):
    """Soft grain that loops sideways, about -2..2."""
    r = np.random.default_rng(seed)
    n = ndi.gaussian_filter(r.normal(size=(h, w)), (sy if sy is not None else sx, sx), mode=("nearest", "wrap" if loop else "nearest"))
    return (n / (n.std() + 1e-9)).astype(np.float32)


def mul(im, k):
    out = im.copy()
    out[..., :3] = np.clip(out[..., :3] * (k[..., None] if np.ndim(k) == 2 else k), 0, 1)
    return out


def add(im, col, k):
    out = im.copy()
    out[..., :3] = np.clip(out[..., :3] + hx(col) * k[..., None], 0, 1)
    return out


def mix(im, col, k):
    out = im.copy()
    k = k[..., None] if np.ndim(k) == 2 else k
    out[..., :3] = out[..., :3] * (1 - k) + hx(col) * k
    return out


def wrapdx(x, c, w):
    """Distance to c in a picture that loops after w."""
    return (x - c + w / 2) % w - w / 2


# ---- the last step ----------------------------------------------------------------------------------
def clean(im, tol=0.055, rounds=2, need=2):
    """Lone pixels that hardly differ from their surroundings join them. Lights, glints and hard edges stay."""
    out = im.copy()
    off = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    for _ in range(rounds):
        rgb = np.round(out[..., :3] * 255).astype(np.int64)
        key = np.where(out[..., 3] > 0.5, (rgb[..., 0] << 16) | (rgb[..., 1] << 8) | rgb[..., 2], -1)
        h, w = key.shape
        lab = oklab(out[..., :3])

        def around(a):
            p = np.pad(a, ((1, 1), (1, 1), (0, 0))[:a.ndim], mode="edge")
            return np.stack([p[1 + dy:1 + dy + h, 1 + dx:1 + dx + w] for dy, dx in off])
        nb, ln, rn = around(key), around(lab), around(out[..., :3])
        same = (nb == key[None]).sum(0)
        cnt = np.where(nb < 0, -1, np.stack([(nb == nb[k][None]).sum(0) for k in range(8)]))
        best = cnt.argmax(0)
        yy, xx = np.mgrid[:h, :w]
        d = np.linalg.norm(ln[best, yy, xx] - lab, axis=-1)
        fix = (key >= 0) & (same < need) & (cnt.max(0) >= 3) & (d < tol)
        out[fix, :3] = rn[best, yy, xx][fix]
    return out


def finish(im, n=56, dither=0.0, tol=0.05, thr=None):
    """Hard edges, a small palette, tidy clusters."""
    if thr is not None:
        im = hard_alpha(im, thr)
    im = snap(im, palette([im], n), dither)
    if thr is not None:
        im = hard_alpha(im, 0.5)
    return clean(im, tol) if tol else im


def marks(name, im, places):
    """A plain picture with a list of places in it that the engine brings to life (04_theme_watch.js)."""
    save(im, name)
    text = json.dumps(dict({"type": "marks"}, **places), separators=(",", ":"), default=int)
    (px.OUT / f"{name}.json").write_text(text, encoding="utf-8")


# ---- cables -------------------------------------------------------------------------------------------
CABLES = {                                                    # outline, then five steps from shade to light
    'ink': ['#06040a', '#120d1a', '#1d1628', '#2e2439', '#4a3d50', '#75657a'],
    'grey': ['#07050b', '#1b1720', '#2d2730', '#463d45', '#6a5e63', '#9a8b8b'],
    'plum': ['#08040b', '#1c1024', '#301a38', '#4b2a50', '#6f436c', '#a0688f'],
    'pink': ['#0a040a', '#2a0c1f', '#4d1536', '#7d2455', '#b63d7e', '#ff8cc3'],
    'stem': ['#140d10', '#33241f', '#4f3a2f', '#755843', '#987557', '#b8966f'],
    'sil': ['#050309', '#07050c', '#0a0711', '#0f0b17', '#17111f', '#231a2c']}


def spline(pts, step=.4):
    p = np.array(pts, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        t = np.linspace(0, 1, max(2, int(np.hypot(*(c - b)) / step)), endpoint=False)[:, None]
        out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(out + [p[-2][None]])


def cable(dst, pts, r0=2.0, r1=None, kind='ink', wrap=True, dim=1.0, line=True):
    """A round cable along a soft curve, lit from the upper left. r0 -> r1: how thick it is at its two ends."""
    r1 = r0 if r1 is None else r1
    P = spline(pts)
    H0, W0 = dst.shape[:2]
    T = np.gradient(P, axis=0)
    T /= np.maximum(np.hypot(T[:, 0], T[:, 1]), 1e-6)[:, None]
    N = np.stack([-T[:, 1], T[:, 0]], 1)
    thick = np.linspace(r0, r1, len(P))
    cols = [hx(c) for c in CABLES[kind]]

    def stamp(extra, colour):
        m = int(np.ceil((max(r0, r1) + extra) / .4))
        U = np.linspace(-1, 1, 2 * m + 1)
        X, Y = (np.round(P[:, i, None] + N[:, i, None] * U * (thick[:, None] + extra) - .5).astype(int) for i in (0, 1))
        ok = (Y >= 0) & (Y < H0)
        if not wrap:
            ok &= (X >= 0) & (X < W0)
        dst[Y[ok], X[ok] % W0, :3], dst[Y[ok], X[ok] % W0, 3] = colour(U, ok), 1

    def body(U, ok):
        light = (N[:, 0, None] * U) * -.42 + (N[:, 1, None] * U) * -.78 + np.sqrt(np.maximum(0, 1 - U ** 2)) * .46
        return (np.array(cols[1:])[np.clip(np.round((light * .62 + .42) * 4), 0, 4).astype(int)] * dim)[ok]
    if line:
        stamp(1.0, lambda U, ok: cols[0])
    stamp(0, body)


# ---- things this hall is full of ------------------------------------------------------------------------
def crt(w, h, r, tone=1.0, style=0):
    """A dead monitor from the front. Returns the picture and its screen [x, y, w, h]."""
    m = blank(w, h + 2)

    def c(s):
        return hx(s) * tone

    def box(x, y, bw, bh, col, a=1.0):
        rect(m, x, y, bw, bh, col, a, False)
    face, lit, dark = [('#4c434a', '#8a7c80', '#2a2430'), ('#373039', '#6d6068', '#1b1622'), ('#5b5050', '#9d8d88', '#332b31')][style % 3]
    box(0, 0, w, h, c(face))
    m[:h, :, :3] *= np.linspace(1.12, .72, h)[:, None, None]
    m[:h, :, :3] *= 1 + (r.random((h, w, 1)) - .5) * .09
    box(0, 0, w, 1, c(lit)); box(0, 1, 1, h - 2, c(lit), .5); box(w - 2, 1, 2, h - 1, c(dark), .8); box(0, h - 1, w, 1, c(dark))
    bz = 3 if w > 26 else 2
    sw, sh = w - bz * 2 - 1, h - bz - (6 if h > 22 else 5)
    box(bz - 1, bz - 1, sw + 2, sh + 2, c('#0f0b15')); box(bz - 1, bz + sh, sw + 2, 1, c(lit), .7)
    yy, xx = np.mgrid[:sh, :sw]
    k = np.clip(1 - np.hypot((xx - sw * .28) / sw, (yy - sh * .2) / sh) * 1.25, 0, 1)[..., None]
    s = np.dstack([(hx('#120d1b') * (1 - k) + hx('#352a45') * k) * tone, np.ones((sh, sw))]).astype(np.float32)
    for i in range(sw):                                       # the hall, bent in the glass
        j = int(1 + (i / sw) ** 2 * 3)
        if i < sw * .55 and j < sh:
            s[j, i, :3] = hx('#6a5a74') * tone * (1 - i / sw)
    for a, b in ((0, 0), (0, sw - 1), (sh - 1, 0), (sh - 1, sw - 1)):
        s[a, b, :3] = c('#0f0b15')
    paste(m, s, bz, bz, False)
    for i in range(3):
        box(bz + 2 + i * 3, bz + sh + 2, 1, 1, c('#15101b'))
    box(w - bz - 4, bz + sh + 2, 1, 1, c('#c9a3d6'))
    m[0, 0, 3] = m[0, w - 1, 3] = 0
    box(3, h, w - 6, 2, c('#1a1520'))
    return m, [bz, bz, sw, sh]


def dome(im, x, y):
    """A dome camera under the ceiling, 15 px wide. Returns where its little red light is."""
    rect(im, x - 1, y - 6, 3, 6, '#241c2c'); rect(im, x - 1, y - 6, 1, 6, '#5a4d57')
    edge_box(im, x - 7, y, 15, 4, '#4b4149', '#8f8084', '#1c1622')
    for j, (a, b, c) in enumerate(((-6, 13, '#1b1424'), (-6, 13, '#150f1d'), (-5, 11, '#120d19'), (-4, 9, '#0e0a14'), (-2, 5, '#0a0710'))):
        rect(im, x + a, y + 4 + j, b, 1, c)
    rect(im, x - 4, y + 5, 2, 1, '#7d6c86'); rect(im, x - 5, y + 6, 1, 1, '#55475f'); rect(im, x + 1, y + 6, 2, 2, '#2f2540')
    rect(im, x + 4, y + 1, 2, 1, '#ff3b4e')
    return x + 4, y + 1
