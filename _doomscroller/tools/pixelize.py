#!/usr/bin/env python3
"""Turn painted source art into true game pixels for Doomscroller.

The game screen is 480x320. Source art is generated large, shrunk by area
averaging to its real size, snapped to a small palette chosen in OKLab (small
bright accents are protected), then given hard alpha edges.

Use as a library (from pixelize import *) or from the shell:
  pixelize.py bg  IN.png NAME W H [--n 56] [--dither 0.5] [--loop 96] [--crop x0 y0 x1 y1] [--gamma 1.0] [--sat 1.0]
  pixelize.py cut IN.png NAME H   [--n 32] [--thr 0.45] [--outline]      one transparent object, trimmed, H px tall
  pixelize.py view NAME.png OUT.png [--scale 3] [--bg 181628]
NAME is written to art/out/NAME.png.
"""
import argparse
import json
import pathlib

import numpy as np
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent / "art" / "out"


# ---- colour ---------------------------------------------------------------
def _lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def _srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


_M1 = np.array([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]])
_M2 = np.array([[0.2104542553, 0.7936177850, -0.0040720468], [1.9779984951, -2.4285922050, 0.4505937099], [0.0259040371, 0.7827717662, -0.8086757660]])


def oklab(rgb):
    return np.cbrt(_lin(rgb) @ _M1.T) @ _M2.T


def from_oklab(lab):
    lms = (lab @ np.linalg.inv(_M2).T) ** 3
    return _srgb(lms @ np.linalg.inv(_M1).T)


# ---- images are float32 HxWx4 in 0..1, straight alpha ----------------------
def load(path):
    return np.asarray(Image.open(path).convert("RGBA"), dtype=np.float32) / 255.0


def cut(im, box):
    x0, y0, x1, y1 = box
    return im[y0:y1, x0:x1].copy()


def bbox(im, thr=0.25):
    m = im[..., 3] > thr
    ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]
    return (int(xs[0]), int(ys[0]), int(xs[-1]) + 1, int(ys[-1]) + 1) if len(xs) else (0, 0, im.shape[1], im.shape[0])


def trim(im, thr=0.25):
    return cut(im, bbox(im, thr))


def islands(im, thr=0.25, gap=12, min_w=20):
    """Split a row of separate poses: [(x0, x1), ...] where columns hold something."""
    cols = (im[..., 3] > thr).any(0)
    out, s, blank = [], None, 0
    for x, c in enumerate(cols):
        if c:
            if s is None:
                s = x
            blank = 0
        elif s is not None:
            blank += 1
            if blank >= gap:
                if x - blank - s >= min_w:
                    out.append((s, x - blank + 1))
                s = None
    if s is not None:
        out.append((s, len(cols)))
    return out


def key_out(im, hexcol="ff00ff", tol=0.18):
    """Make a flat key colour transparent (for models without real alpha)."""
    k = oklab(np.array([[int(hexcol[i:i + 2], 16) / 255 for i in (0, 2, 4)]]))[0]
    d = np.linalg.norm(oklab(im[..., :3]) - k, axis=-1)
    out = im.copy()
    out[..., 3] *= np.clip((d - tol) / 0.06, 0, 1)
    return out


def shrink(im, w, h, sharpen=0.5):
    """Area-average to w x h with premultiplied alpha, then a light unsharp so small features survive."""
    pm = im.copy()
    pm[..., :3] *= pm[..., 3:]
    ch = [np.asarray(Image.fromarray(pm[..., i]).resize((int(w), int(h)), Image.BOX)) for i in range(4)]
    a = np.clip(ch[3], 0, 1)
    rgb = np.stack(ch[:3], -1) / np.maximum(a[..., None], 1e-3)
    rgb = np.where(a[..., None] > 0.01, rgb, 0)
    if sharpen:
        pad = np.pad(rgb, ((1, 1), (1, 1), (0, 0)), mode="edge")
        blur = (pad[:-2, 1:-1] + pad[2:, 1:-1] + pad[1:-1, :-2] + pad[1:-1, 2:] + 2 * pad[1:-1, 1:-1]) / 6
        rgb = rgb + (rgb - blur) * sharpen
    return np.dstack([np.clip(rgb, 0, 1), a]).astype(np.float32)


def grade(im, gamma=1.0, sat=1.0, gain=1.0, tint=None):
    lab = oklab(im[..., :3])
    lab[..., 0] = np.clip(lab[..., 0], 0, 1) ** gamma * gain
    lab[..., 1:] *= sat
    rgb = from_oklab(lab)
    if tint is not None:
        rgb = rgb * np.array(tint)
    return np.dstack([np.clip(rgb, 0, 1), im[..., 3]]).astype(np.float32)


def palette(ims, n=48, seed=7, iters=14):
    """k-means palette in OKLab over one or more images; saturated and bright accents count extra."""
    pts = np.concatenate([oklab(i[..., :3])[i[..., 3] > 0.4] for i in ims])
    rng = np.random.default_rng(seed)
    if len(pts) > 60000:
        pts = pts[rng.choice(len(pts), 60000, replace=False)]
    ch = np.hypot(pts[:, 1], pts[:, 2])
    wt = 1 + 14 * ch + 2.5 * np.clip(pts[:, 0] - 0.6, 0, 1)
    cen = [pts[rng.choice(len(pts), p=wt / wt.sum())]]
    d = np.full(len(pts), 1e9)
    for _ in range(n - 1):
        d = np.minimum(d, ((pts - cen[-1]) ** 2).sum(1))
        p = d * wt
        if p.sum() <= 0:
            break
        cen.append(pts[rng.choice(len(pts), p=p / p.sum())])
    cen = np.array(cen)
    for _ in range(iters):
        lab = _nearest(pts, cen)
        for k in range(len(cen)):
            m = lab == k
            if m.any():
                cen[k] = np.average(pts[m], axis=0, weights=wt[m])
    return cen


def _nearest(pts, cen, chunk=40000):
    out = np.empty(len(pts), np.int32)
    for i in range(0, len(pts), chunk):
        q = pts[i:i + chunk]
        out[i:i + chunk] = (((q[:, None, :] - cen[None]) ** 2).sum(-1)).argmin(1)
    return out


BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0 - 0.47


def snap(im, pal, dither=0.0):
    """Snap to a palette. dither 0..1 adds an ordered pattern in soft gradients (skies, fog)."""
    lab = oklab(im[..., :3])
    if dither:
        h, w = lab.shape[:2]
        b = np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w]
        lab = lab.copy()
        lab[..., 0] += b * 0.055 * dither
    idx = _nearest(lab.reshape(-1, 3), pal)
    rgb = np.clip(from_oklab(pal), 0, 1)[idx].reshape(im.shape[0], im.shape[1], 3)
    return np.dstack([rgb, im[..., 3]]).astype(np.float32)


def hard_alpha(im, thr=0.45):
    out = im.copy()
    out[..., 3] = (im[..., 3] >= thr).astype(np.float32)
    out[..., :3] *= out[..., 3:]
    return out


def outline(im, color="0b0a14"):
    """One dark pixel around the silhouette (adds 1 px on every side)."""
    p = np.pad(im, ((1, 1), (1, 1), (0, 0)))
    a = p[..., 3] > 0.5
    n = np.zeros_like(a)
    n[1:] |= a[:-1]; n[:-1] |= a[1:]; n[:, 1:] |= a[:, :-1]; n[:, :-1] |= a[:, 1:]
    e = n & ~a
    p[e, :3] = [int(color[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    p[e, 3] = 1
    return p


def loop_x(im, overlap):
    """Make a horizontal loop: the last `overlap` columns are cross-dissolved into the first ones
    with an ordered pattern (no see-through double images). Result is `overlap` px narrower."""
    w = im.shape[1]
    out = im[:, :w - overlap].copy()
    t = np.linspace(0, 1, overlap, endpoint=False)[None, :]
    h = im.shape[0]
    b = np.tile(BAYER + 0.47, (h // 4 + 1, overlap // 4 + 1))[:h, :overlap]
    keep_new = t > b
    tail = im[:, w - overlap:]
    out[:, :overlap] = np.where(keep_new[..., None], out[:, :overlap], tail)
    return out


def fit(im, cw, ch, ax=None, ay=None):
    """Paste a sprite into a cw x ch cell with its bottom centre on (ax, ay)."""
    ax = cw // 2 if ax is None else ax
    ay = ch - 2 if ay is None else ay
    h, w = im.shape[:2]
    cell = np.zeros((ch, cw, 4), np.float32)
    x0, y0 = int(round(ax - w / 2)), int(round(ay - h))
    sx0, sy0 = max(0, -x0), max(0, -y0)
    sx1, sy1 = min(w, cw - x0), min(h, ch - y0)
    cell[y0 + sy0:y0 + sy1, x0 + sx0:x0 + sx1] = im[sy0:sy1, sx0:sx1]
    return cell


def sheet(frames, cols):
    ch, cw = frames[0].shape[:2]
    rows = (len(frames) + cols - 1) // cols
    out = np.zeros((rows * ch, cols * cw, 4), np.float32)
    for i, f in enumerate(frames):
        out[(i // cols) * ch:(i // cols + 1) * ch, (i % cols) * cw:(i % cols + 1) * cw] = f
    return out


def to_img(im):
    a = np.clip(im * 255 + 0.5, 0, 255).astype(np.uint8)
    return Image.fromarray(a, "RGBA") if (a[..., 3] < 255).any() else Image.fromarray(a[..., :3], "RGB")


def save(im, name, meta=None):
    OUT.mkdir(parents=True, exist_ok=True)
    p = OUT / f"{name}.png"
    to_img(im).save(p)
    if meta is not None:
        (OUT / f"{name}.json").write_text(json.dumps(meta, indent=1), encoding="utf-8")
    print(f"{p.name}: {im.shape[1]}x{im.shape[0]}, {p.stat().st_size:,} bytes")
    return p


def view(path, out, scale=3, bg="181628"):
    im = Image.open(path).convert("RGBA")
    b = Image.new("RGBA", im.size, "#" + bg)
    b.alpha_composite(im)
    b.convert("RGB").resize((im.width * scale, im.height * scale), Image.NEAREST).save(out)


def make_bg(src, w, h, n=56, dither=0.5, loop=0, crop=None, gamma=1.0, sat=1.0, gain=1.0, thr=None):
    im = load(src)
    if crop:
        im = cut(im, crop)
    im = shrink(im, w, h, 0.45)
    im = grade(im, gamma, sat, gain)
    if thr is not None:
        im = hard_alpha(im, thr)
    im = snap(im, palette([im], n), dither)
    if thr is not None:
        im = hard_alpha(im, 0.5)
    return loop_x(im, loop) if loop else im


def main():
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest="cmd", required=True)
    b = sp.add_parser("bg")
    b.add_argument("src"); b.add_argument("name"); b.add_argument("w", type=int); b.add_argument("h", type=int)
    b.add_argument("--n", type=int, default=56); b.add_argument("--dither", type=float, default=0.5); b.add_argument("--loop", type=int, default=0)
    b.add_argument("--crop", type=int, nargs=4); b.add_argument("--gamma", type=float, default=1.0); b.add_argument("--sat", type=float, default=1.0)
    b.add_argument("--gain", type=float, default=1.0); b.add_argument("--thr", type=float, default=None)
    c = sp.add_parser("cut")
    c.add_argument("src"); c.add_argument("name"); c.add_argument("h", type=int); c.add_argument("--n", type=int, default=32)
    c.add_argument("--thr", type=float, default=0.45); c.add_argument("--outline", action="store_true")
    v = sp.add_parser("view")
    v.add_argument("src"); v.add_argument("out"); v.add_argument("--scale", type=int, default=3); v.add_argument("--bg", default="181628")
    a = ap.parse_args()
    if a.cmd == "bg":
        save(make_bg(a.src, a.w, a.h, a.n, a.dither, a.loop, a.crop, a.gamma, a.sat, a.gain, a.thr), a.name)
    elif a.cmd == "cut":
        im = trim(load(a.src))
        w = max(1, round(im.shape[1] * a.h / im.shape[0]))
        im = hard_alpha(shrink(im, w, a.h), a.thr)
        im = snap(im, palette([im], a.n))
        save(outline(im) if a.outline else im, a.name)
    else:
        view(a.src, a.out, a.scale, a.bg)


if __name__ == "__main__":
    main()
