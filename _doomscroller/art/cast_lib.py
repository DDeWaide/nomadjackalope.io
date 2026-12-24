#!/usr/bin/env python3
"""Shared helpers for the character sheets (cast_heroes.py, cast_enemies.py, cast_bosses.py, cast_props.py).

The painter delivers big pictures with several poses. Here they are cut into cells, freed of soft
glow, moved so that hips and ground line agree from frame to frame, shrunk to their real size and
snapped to ONE palette per character, so nothing flickers while he moves.
"""
import json
import pathlib
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "tools"))
from pixelize import (OUT, from_oklab, hard_alpha, load, oklab, palette, save, sheet, snap, to_img)  # noqa: E402

RAW = pathlib.Path("/home/claude/work/gen/cast")     # the painter's pictures (not in the repo)
TMP = pathlib.Path("/home/claude/work/tmp_cast")     # previews


# ---- cutting --------------------------------------------------------------
def solid(im, thr=0.5, min_area=60):
    """Hard alpha at source size: drops the painter's soft glow and stray specks."""
    a = im[..., 3] >= thr
    lab, n = ndi.label(a, np.ones((3, 3)))
    if n:
        size = ndi.sum(a, lab, range(1, n + 1))
        keep = np.zeros(n + 1, bool)
        keep[1:] = size >= min_area
        a = keep[lab]
    out = im.copy()
    out[..., 3] = a
    out[..., :3] *= out[..., 3:]
    return out


def cells(name, cols, rows, thr=0.5):
    """Cut a painted sheet into its grid cells. Parts that lean over a cell border go with the figure they belong to."""
    im = load(RAW / f"{name}.png") if isinstance(name, str) else name
    H, W = im.shape[:2]
    cw, ch = W / cols, H / rows
    a = im[..., 3] >= thr
    lab, n = ndi.label(a, np.ones((3, 3)))
    out = [None] * (cols * rows)
    com = ndi.center_of_mass(a, lab, range(1, n + 1)) if n else []
    size = ndi.sum(a, lab, range(1, n + 1)) if n else []
    masks = [np.zeros_like(a) for _ in out]
    for i, (c, s) in enumerate(zip(com, size)):
        if s < 60:
            continue
        k = min(rows - 1, int(c[0] // ch)) * cols + min(cols - 1, int(c[1] // cw))
        masks[k] |= lab == i + 1
    pad = 220
    big = np.pad(im, ((pad, pad), (pad, pad), (0, 0)))
    for k in range(cols * rows):
        m = np.pad(masks[k], pad)
        y0, x0 = int((k // cols) * ch), int((k % cols) * cw)
        f = big[y0:y0 + int(ch) + 2 * pad, x0:x0 + int(cw) + 2 * pad].copy()
        mm = m[y0:y0 + int(ch) + 2 * pad, x0:x0 + int(cw) + 2 * pad]
        f[..., 3] = mm
        f[..., :3] *= f[..., 3:]
        out[k] = f                                  # the cell's own top left is at (pad, pad)
    return out, pad


def box(im):
    ys, xs = np.where(im[..., 3] > 0.5)
    return (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1) if len(xs) else (0, 0, 1, 1)


# ---- placing and shrinking -------------------------------------------------
def place(im, ax, ay, s, cell, anchor, sharpen=0.5, thr=0.5):
    """Shrink so that source point (ax, ay) lands exactly on the anchor of the cell (sub-pixel safe)."""
    cw, ch = cell
    x0, y0 = ax - anchor[0] / s, ay - anchor[1] / s
    x1, y1 = x0 + cw / s, y0 + ch / s
    H, W = im.shape[:2]
    p = int(max(0, -x0, -y0, x1 - W, y1 - H)) + 2
    pm = np.pad(im, ((p, p), (p, p), (0, 0)))
    pm = pm.copy()
    pm[..., :3] *= pm[..., 3:]
    b = (x0 + p, y0 + p, x1 + p, y1 + p)
    chs = [np.asarray(Image.fromarray(pm[..., i].astype(np.float32)).resize((cw, ch), Image.BOX, box=b)) for i in range(4)]
    a = np.clip(chs[3], 0, 1)
    rgb = np.stack(chs[:3], -1) / np.maximum(a[..., None], 1e-3)
    rgb = np.where(a[..., None] > 0.02, rgb, 0)
    if sharpen:
        w = a[..., None]                             # unsharp that never mixes in the empty background
        k = np.array([[0, 1, 0], [1, 2, 1], [0, 1, 0]], np.float32)
        num = np.stack([ndi.convolve(rgb[..., i] * a, k, mode="constant") for i in range(3)], -1)
        den = ndi.convolve(a, k, mode="constant")[..., None]
        blur = np.where(den > 1e-3, num / np.maximum(den, 1e-3), rgb)
        rgb = np.where(w > 0.02, rgb + (rgb - blur) * sharpen, rgb)
    return hard_alpha(np.dstack([np.clip(rgb, 0, 1), a]).astype(np.float32), thr)


# ---- pixel clean-up --------------------------------------------------------
def snap_all(frames, n=32, pal=None, seed=7):
    pal = palette(frames, n, seed=seed) if pal is None else pal
    return [hard_alpha(snap(f, pal), 0.5) for f in frames], pal


def despeckle(im, dist=0.10):
    """Lone pixels that differ a little from all their neighbours join the majority. Strong accents (eyes, glints) stay."""
    lab = oklab(im[..., :3])
    a = im[..., 3] > 0.5
    out = im.copy()
    H, W = a.shape
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            if not a[y, x]:
                continue
            nb = [(y + dy, x + dx) for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)) if a[y + dy, x + dx]]
            if len(nb) < 3 or any((im[p] == im[y, x]).all() for p in nb):
                continue
            d = [np.linalg.norm(lab[p] - lab[y, x]) for p in nb]
            if max(d) < dist * 2 and min(d) < dist:
                out[y, x] = im[nb[int(np.argmin(d))]]
    return out


def lone_edges(im):
    """Remove single pixels that hang on the outline by one corner only."""
    a = im[..., 3] > 0.5
    k = np.array([[0, 1, 0], [1, 0, 1], [0, 1, 0]])
    n = ndi.convolve(a.astype(int), k, mode="constant")
    out = im.copy()
    out[a & (n == 0)] = 0
    return out


def rim(im, col="9fe8ff", p=0.45, dx=1, dy=-1, only_dark=True):
    """Light from the upper right: outline pixels that look into the light are pulled towards the rim colour."""
    a = im[..., 3] > 0.5
    H, W = a.shape
    up = np.zeros_like(a); up[1:] = a[:-1]
    rt = np.zeros_like(a); rt[:, :-1] = a[:, 1:]
    e = a & (~rt | ~up)
    corner = a & ~rt & ~up
    c = oklab(np.array([[int(col[i:i + 2], 16) / 255 for i in (0, 2, 4)]]))[0]
    lab = oklab(im[..., :3])
    w = np.where(corner, p, np.where(e & ~rt, p * 0.8, np.where(e, p * 0.6, 0)))
    if only_dark:
        w = w * np.clip((0.85 - lab[..., 0]) / 0.35, 0, 1)
    lab = lab * (1 - w[..., None]) + c * w[..., None]
    out = im.copy()
    out[..., :3] = np.where(a[..., None], np.clip(from_oklab(lab), 0, 1), 0)
    return out.astype(np.float32)


# ---- output ----------------------------------------------------------------
def write(name, anims, cell, anchor, cols=8):
    """anims: {name: (frames, fps, loop)}. Same frames may be listed twice; they are stored once."""
    store, meta = [], {}
    for an, (frs, fps, loop) in anims.items():
        idx = []
        for f in frs:
            hit = next((i for i, g in enumerate(store) if g is f), None)
            if hit is None:
                hit = len(store)
                store.append(f)
            idx.append(hit)
        meta[an] = {"f": idx, "fps": fps, "loop": loop}
    cols = min(cols, len(store))
    save(sheet(store, cols), name, {"type": "sprite", "cell": list(cell), "cols": cols, "anchor": list(anchor), "anims": meta})


def view_frames(frames, out, scale=4, cols=8, bg="181628", grid=True, anchor=None):
    sh = to_img(sheet(frames, cols)).convert("RGBA")
    b = Image.new("RGBA", sh.size, "#" + bg)
    b.alpha_composite(sh)
    b = b.convert("RGB").resize((sh.width * scale, sh.height * scale), Image.NEAREST)
    if grid:
        d = ImageDraw.Draw(b)
        ch, cw = frames[0].shape[:2]
        for x in range(0, b.width, cw * scale):
            d.line((x, 0, x, b.height), fill="#34305a")
        for y in range(0, b.height, ch * scale):
            d.line((0, y, b.width, y), fill="#34305a")
        if anchor:
            for y in range(0, b.height, ch * scale):
                d.line((0, y + anchor[1] * scale, b.width, y + anchor[1] * scale), fill="#5a2a3a")
    b.save(out)


def gif(frames, out, fps=14, scale=4, bg="181628"):
    fs = []
    for f in frames:
        i = to_img(np.dstack([f[..., :3], f[..., 3:]])).convert("RGBA")
        b = Image.new("RGBA", i.size, "#" + bg)
        b.alpha_composite(i)
        fs.append(b.convert("RGB").resize((i.width * scale, i.height * scale), Image.NEAREST))
    fs[0].save(out, save_all=True, append_images=fs[1:], duration=round(1000 / fps), loop=0)


# ---- materials: every source pixel gets a material number, so a game pixel is always made of ONE material
#      (crisp borders) and a recolour can never bleed from the robe into a leg or a hand -------------------
def lch(rgb, blur=1.0):
    q = np.stack([ndi.gaussian_filter(rgb[..., i], blur) for i in range(3)], -1) if blur else rgb
    lab = oklab(np.clip(q, 0, 1))
    return lab[..., 0], np.hypot(lab[..., 1], lab[..., 2]), np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) % 360


def polygon(shape, pts):
    m = Image.new("L", (shape[1], shape[0]), 0)
    ImageDraw.Draw(m).polygon([(float(x), float(y)) for x, y in pts], fill=255)
    return np.asarray(m) > 0


def fill_unknown(lab, alpha):
    """Outlines and other undecided pixels (0) take the number of the nearest decided one."""
    known = (lab > 0) & alpha
    if not known.any():
        return np.where(alpha, 1, 0).astype(np.uint8)
    idx = ndi.distance_transform_edt(~known, return_distances=False, return_indices=True)
    return np.where(alpha, lab[idx[0], idx[1]], 0).astype(np.uint8)


def drop_small(lab, alpha, areas):
    """Specks of a material (rust stains that look like skin) smaller than areas[label] become undecided, then are filled."""
    out = lab.copy()
    for k, mn in areas.items():
        cc, n = ndi.label(lab == k, np.ones((3, 3)))
        if n:
            size = ndi.sum(lab == k, cc, range(1, n + 1))
            bad = np.zeros(n + 1, bool)
            bad[1:] = size < mn
            out[bad[cc]] = 0
    return fill_unknown(out, alpha)


def place_mat(im, lab, ax, ay, s, cell, anchor, weight=None, sharpen=0.5, thr=0.5):
    """Like place(), but each game pixel takes the average colour of its dominant material only. Returns (image, labels)."""
    cw, ch = cell
    x0, y0 = ax - anchor[0] / s, ay - anchor[1] / s
    x1, y1 = x0 + cw / s, y0 + ch / s
    H, W = im.shape[:2]
    p = int(max(0, -x0, -y0, x1 - W, y1 - H)) + 2
    pm = np.pad(im, ((p, p), (p, p), (0, 0)))
    lb = np.pad(lab, p)
    b = (x0 + p, y0 + p, x1 + p, y1 + p)

    def avg(a):
        return np.asarray(Image.fromarray(a.astype(np.float32)).resize((cw, ch), Image.BOX, box=b))
    ks = [k for k in np.unique(lb) if k > 0]
    best, col, out = np.zeros((ch, cw)), np.zeros((ch, cw, 3), np.float32), np.zeros((ch, cw), np.uint8)
    total = np.zeros((ch, cw))
    for k in ks:
        m = (lb == k) & (pm[..., 3] > 0.5)
        cov = avg(m)
        total += cov
        w = cov * (weight or {}).get(int(k), 1.0)
        c = np.stack([avg(pm[..., i] * m) for i in range(3)], -1) / np.maximum(cov[..., None], 1e-4)
        t = w > best
        best = np.where(t, w, best)
        col = np.where(t[..., None], c, col)
        out = np.where(t, k, out)
    a = total >= thr
    if sharpen:
        k3 = np.array([[0, 1, 0], [1, 2, 1], [0, 1, 0]], np.float32)
        af = a.astype(np.float32)
        den = ndi.convolve(af, k3, mode="constant")[..., None]
        blur = np.stack([ndi.convolve(col[..., i] * af, k3, mode="constant") for i in range(3)], -1) / np.maximum(den, 1e-3)
        col = np.where(a[..., None], col + (col - blur) * sharpen, 0)
    res = np.dstack([np.clip(col, 0, 1) * a[..., None], a]).astype(np.float32)
    return res, np.where(a, out, 0).astype(np.uint8)


def ramp_of(hexes):
    return oklab(np.array([[int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)] for h in hexes]))


def map_ramp(im, lab, k, ramp, lo, hi, gamma=1.0, clean=True):
    """Gradient map: brightness of material k picks a step of the ramp (dark to light). Lone pixels join their neighbours."""
    m = lab == k
    if not m.any():
        return im
    L = oklab(im[..., :3])[..., 0]
    t = np.clip((L - lo) / max(hi - lo, 1e-3), 0, 1) ** gamma
    q = np.clip(np.round(t * (len(ramp) - 1)), 0, len(ramp) - 1).astype(int)
    if clean:
        q2 = q.copy()
        H, W = m.shape
        for y, x in zip(*np.where(m)):
            nb = [q[y + dy, x + dx] for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1))
                  if 0 <= y + dy < H and 0 <= x + dx < W and m[y + dy, x + dx]]
            if len(nb) >= 3 and all(v != q[y, x] for v in nb):
                q2[y, x] = int(np.median(nb))
        q = q2
    out = im.copy()
    out[..., :3] = np.where(m[..., None], np.clip(from_oklab(ramp[q]), 0, 1), out[..., :3])
    return out.astype(np.float32)


def paste(dst, src, ref, at, k=1.0, rot=0.0, flip=False):
    """Draw src over dst so that its point ref lands on at, scaled by k and turned by rot degrees (counter-clockwise)."""
    im = Image.fromarray((np.clip(src, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")
    if flip:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
        ref = (im.width - ref[0], ref[1])
    w, h = im.size
    R = int(np.hypot(w, h) * k) + 8
    th = np.radians(rot)
    c, s = np.cos(th) / k, np.sin(th) / k
    cx, cy = R + at[0] % 1, R + at[1] % 1
    a = (c, -s, ref[0] - c * cx + s * cy, s, c, ref[1] - s * cx - c * cy)
    o = np.asarray(im.transform((2 * R, 2 * R), Image.AFFINE, a, resample=Image.BICUBIC)).astype(np.float32) / 255
    X, Y = int(np.floor(at[0])) - R, int(np.floor(at[1])) - R
    H, W = dst.shape[:2]
    x0, y0, x1, y1 = max(0, X), max(0, Y), min(W, X + 2 * R), min(H, Y + 2 * R)
    q = o[y0 - Y:y1 - Y, x0 - X:x1 - X]
    m = (q[..., 3:] > 0.5).astype(np.float32)
    out = dst.copy()
    r = out[y0:y1, x0:x1]
    r[:] = r * (1 - m) + np.dstack([q[..., :3], np.ones(q.shape[:2])]) * m
    return out


def find_shift(a, b, bx, r=24):
    """How far the patch bx of picture a has moved in picture b: (dx, dy)."""
    x0, y0, x1, y1 = bx
    t = a[y0:y1:2, x0:x1:2]
    best = (9, 0, 0)
    for dy in range(-r, r + 1):
        for dx in range(-r - 14, r + 15):
            u = b[y0 + dy:y1 + dy:2, x0 + dx:x1 + dx:2]
            if u.shape == t.shape:
                best = min(best, (float(np.abs(u - t).mean()), dx, dy))
    return best[1], best[2]
