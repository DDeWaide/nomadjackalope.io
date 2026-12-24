#!/usr/bin/env python3
"""Shared helpers for the key art: title, story scenes, episode covers and the string set.

Raw paintings are not in the repo. They live in GEN (default /home/claude/work/gen/scenes, or set
DS_GEN) and can be fetched again from the ElevenLabs flow named in scenes_sources.py.
Everything here works on float32 HxWx4 pictures in 0..1, like tools/pixelize.py.
"""
import json
import os
import pathlib
import sys

import numpy as np
from PIL import Image, ImageDraw

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "tools"))
import pixelize as px  # noqa: E402

GEN = pathlib.Path(os.environ.get("DS_GEN", "/home/claude/work/gen/scenes"))
OUT = px.OUT
W, H = 480, 320


# ---- reading ---------------------------------------------------------------
def raw(name):
    return px.load(GEN / f"{name}.png")


def halves(im, ratio=1.5):
    """Split a two-panel painting at its black divider and trim both panels to the same 3:2 size.
    Panels keep their own top left corner so that two versions of one picture stay in register."""
    h, w = im.shape[:2]
    m = w // 2
    band = im[:, m - w // 40:m + w // 40, :3].sum(2).mean(0)
    dark = np.where(band < 0.02)[0]
    if len(dark):
        a, b = m - w // 40 + int(dark[0]), m - w // 40 + int(dark[-1]) + 1
    else:
        a, b = m, m
    left, right = im[:, :a - 1], im[:, b + 1:]
    return left, right


def sample(im, xs, ys):
    """The painting's own pixel at float positions (x = 0..w). With enough samples per final pixel this is
    exact area averaging, which keeps painted pixel edges crisper than any smooth filter."""
    h, w = im.shape[:2]
    return im[np.clip(np.floor(ys), 0, h - 1).astype(np.int32), np.clip(np.floor(xs), 0, w - 1).astype(np.int32)]


def remap(im, fn, w=W, h=H, ss=6):
    """Rebuild a picture at w x h from any mapping fn(X, Y) -> source x, y (X, Y in final px),
    averaging ss x ss samples per pixel."""
    X, Y = np.meshgrid((np.arange(w * ss) + 0.5) / ss, (np.arange(h * ss) + 0.5) / ss)
    out = np.zeros((h * ss, w * ss, im.shape[2]), np.float32)
    step = 240
    for y in range(0, h * ss, step):
        sx, sy = fn(X[y:y + step], Y[y:y + step])
        out[y:y + step] = sample(im, sx, sy)
    return out.reshape(h, ss, w, ss, -1).mean((1, 3)).astype(np.float32)


def sharpen(im, k=0.45):
    p = np.pad(im[..., :3], ((1, 1), (1, 1), (0, 0)), mode="edge")
    blur = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:] + 2 * p[1:-1, 1:-1]) / 6
    return np.dstack([np.clip(im[..., :3] + (im[..., :3] - blur) * k, 0, 1), im[..., 3]]).astype(np.float32)


# ---- cutting things out ---------------------------------------------------------
# outline of his foil hat in the basement painting (left half of duo_basement_a)
HAT = [(569, 371), (575, 373), (583, 379), (591, 386), (601, 395), (607, 402), (618, 408), (629, 419), (639, 425), (648, 434), (659, 439), (669, 450), (679, 461),
       (691, 474), (701, 483), (709, 495), (717, 509), (723, 519), (729, 532), (727, 543), (720, 537), (710, 534), (700, 534), (690, 534), (680, 537), (670, 538),
       (656, 541), (646, 543), (632, 548), (620, 551), (608, 555), (596, 557), (584, 559), (574, 562), (564, 563), (558, 559), (548, 557), (536, 556), (524, 556),
       (511, 555), (510, 549), (515, 538), (517, 525), (522, 518), (525, 506), (530, 496), (531, 488), (535, 476), (542, 467), (545, 454), (552, 445), (556, 437),
       (559, 426), (563, 416), (566, 407), (562, 400), (557, 394), (553, 388), (553, 379), (559, 372)]


def poly(points, w, h):
    m = Image.new("L", (w * 4, h * 4))
    ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in points], fill=255)
    return np.asarray(m.resize((w, h), Image.BOX), np.float32) / 255


# ---- light and colour --------------------------------------------------------
def ramp(x, a, b):
    """0 at a, 1 at b, smooth in between."""
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grid(w=W, h=H):
    return np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))


def mul(im, k):
    out = im.copy()
    out[..., :3] = np.clip(out[..., :3] * (k[..., None] if np.ndim(k) == 2 else k), 0, 1)
    return out


def add_light(im, k, col):
    """Additive light with mask k (0..1) in linear space, so it blooms the way light does."""
    c = np.array([int(col[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
    lin = px._lin(im[..., :3]) + k[..., None] * px._lin(c)
    return np.dstack([px._srgb(lin), im[..., 3]]).astype(np.float32)


def boost(im, hue, width=0.5, chroma=0.06, light=1.2, sat=1.3, mask=None, top=0.72):
    """Lift one hue (OKLab angle in radians), for example dull string back to string red."""
    lab = px.oklab(im[..., :3])
    c = np.hypot(lab[..., 1], lab[..., 2])
    d = np.abs((np.arctan2(lab[..., 2], lab[..., 1]) - hue + np.pi) % (2 * np.pi) - np.pi)
    k = np.clip(1 - d / width, 0, 1) * np.clip((c - chroma * 0.6) / (chroma * 0.6), 0, 1)
    if mask is not None:
        k = k * mask
    lab[..., 0] = np.minimum(lab[..., 0] * (1 + (light - 1) * k), np.maximum(top, lab[..., 0]))
    lab[..., 1:] *= (1 + (sat - 1) * k)[..., None]
    return np.dstack([np.clip(px.from_oklab(lab), 0, 1), im[..., 3]]).astype(np.float32)


def curve(im, black=0.0, white=1.0, gamma=1.0, sat=1.0):
    """Levels on OKLab lightness."""
    lab = px.oklab(im[..., :3])
    lab[..., 0] = np.clip((lab[..., 0] - black) / (white - black), 0, 1) ** gamma
    lab[..., 1:] *= sat
    return np.dstack([np.clip(px.from_oklab(lab), 0, 1), im[..., 3]]).astype(np.float32)


# ---- finishing ----------------------------------------------------------------
def finish(im, n=72, dither=0.25, seed=7, pal=None):
    pal = px.palette([im], n, seed) if pal is None else pal
    return px.snap(im, pal, dither)


def finish_focus(im, focus, n=56, n_focus=56, dither=0.2, seed=7, clean=True):
    """Two palettes: the subject (focus > 0.5) gets its own colours, so a face is not starved by the room.
    Stray pixels are only cleaned up outside the subject."""
    m = focus > 0.5
    a = im.copy()
    a[..., 3] = m
    b = im.copy()
    b[..., 3] = ~m
    pf, pb = px.palette([a], n_focus, seed), px.palette([b], n, seed)
    front = px.snap(im, pf, 0)
    back = px.snap(im, np.concatenate([pb, pf]), dither)
    if clean:
        back = tidy(back)
    out = np.where(m[..., None], front, back)
    out[..., 3] = im[..., 3]
    return out


def dots(im, pts):
    """Hand touch-ups: [(x, y, '#rrggbb'), ...] on the finished picture."""
    for x, y, c in pts:
        im[y, x, :3] = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return im


def tidy(im, rounds=1, same=1):
    """Remove single stray pixels: a pixel with no neighbour of its own colour takes the colour most of
    its neighbours share. Keeps lines and glints that are at least two pixels long or very bright."""
    a = (im[..., :3] * 255 + 0.5).astype(np.int32)
    key = (a[..., 0] << 16) | (a[..., 1] << 8) | a[..., 2]
    lum = im[..., :3] @ np.array([0.3, 0.6, 0.1], np.float32)
    for _ in range(rounds):
        p = np.pad(key, 1, mode="edge")
        nb = np.stack([p[1 + dy:p.shape[0] - 1 + dy, 1 + dx:p.shape[1] - 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dx or dy], -1)
        alone = (nb == key[..., None]).sum(-1) < same
        s = np.sort(nb, -1)
        best, count = s[..., 0].copy(), np.ones_like(key)
        run = np.ones_like(key)
        for i in range(1, 8):
            run = np.where(s[..., i] == s[..., i - 1], run + 1, 1)
            up = run > count
            best, count = np.where(up, s[..., i], best), np.where(up, run, count)
        lp = np.pad(lum, 1, mode="edge")
        ln = np.stack([lp[1 + dy:lp.shape[0] - 1 + dy, 1 + dx:lp.shape[1] - 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dx or dy], -1)
        glint = lum > ln.max(-1) + 0.12
        key = np.where(alone & (count >= 3) & ~glint, best, key)
    out = im.copy()
    out[..., 0], out[..., 1], out[..., 2] = ((key >> 16) & 255) / 255, ((key >> 8) & 255) / 255, (key & 255) / 255
    return out


def save(im, name, meta=None):
    """Like pixelize.save, but as an indexed PNG when that is lossless (a third of the size)."""
    p = px.save(im, name, meta)
    pic = Image.open(p)
    rgba = pic.convert("RGBA")
    cols = rgba.getcolors(256)
    if cols and len(cols) <= 256:
        arr = np.asarray(rgba)
        flat = arr.reshape(-1, 4)
        uniq, inv = np.unique(flat, axis=0, return_inverse=True)
        idx = Image.fromarray(inv.reshape(arr.shape[:2]).astype(np.uint8), "P")
        idx.putpalette(uniq[:, :3].astype(np.uint8).tobytes())
        if (uniq[:, 3] < 255).any():
            idx.info["transparency"] = bytes(uniq[:, 3].astype(np.uint8))
            idx.save(p, optimize=True, transparency=bytes(uniq[:, 3].astype(np.uint8)))
        else:
            idx.save(p, optimize=True)
        assert (np.asarray(Image.open(p).convert("RGBA")) == arr).all(), name
        print(f"   indexed, {len(uniq)} colours, {p.stat().st_size:,} bytes")
    return p


def save_scene(im, name, rects=None, quads=None):
    meta = None
    if rects:
        meta = {"type": "scene", "rects": {k: [int(round(v)) for v in r] for k, r in rects.items()}}
        if quads:
            meta["quads"] = {k: [[int(round(a)), int(round(b))] for a, b in q] for k, q in quads.items()}
    return save(im, name, meta)
